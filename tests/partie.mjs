// Joue une affaire entière avec de vrais mouvements et clics de souris.
// Usage : node tests/partie.mjs study|office|museum|bank [perdre]
import { ouvrir, versEntrepot, versSalle, etat } from './outils.mjs';

const [salle, mode] = process.argv.slice(2);
const { browser, page, erreurs } = await ouvrir({ w: 1280, h: 720 });
const controles = [];
const ok = (nom, v) => { controles.push([nom, !!v]); if (!v) console.log(`  ÉCHEC ${salle} : ${nom}`); };
const texte = (s) => page.textContent(s);
const progres = () => page.evaluate((id) => ({ ...window.jeu.game.getProgress(id) }), salle);
const pause = (ms) => page.waitForTimeout(ms);

/** Point réellement cliquable de l'objet (ou du contenant ouvert qui le porte), sinon le glisser à faire. */
const viser = (clueId, parent) => page.evaluate(([id, clue, viaParent]) => {
  const { engine, warehouse } = window.jeu, scene = warehouse.cases[id], cam = engine.camera;
  let cible = null;
  for (const s of scene.searchables) cible ??= s.locate(clue);
  if (viaParent && cible.parent) cible = cible.parent;
  const pts = [];
  cible.object.updateWorldMatrix(true, true);
  cible.object.traverse((o) => {
    if (!o.isMesh) return;
    for (let p = o; p && p !== cible.object; p = p.parent) if (p.userData.searchable) return;
    o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox;
    for (const fx of [0.5, 0.25, 0.75]) for (const fy of [0.5, 0.2, 0.8]) for (const fz of [0.5, 0, 1]) pts.push(b.min.clone().set(b.min.x + (b.max.x - b.min.x) * fx, b.min.y + (b.max.y - b.min.y) * fy, b.min.z + (b.max.z - b.min.z) * fz).applyMatrix4(o.matrixWorld));
  });
  for (const w of pts) {
    const p = w.clone().project(cam), x = ((p.x + 1) / 2) * innerWidth, y = ((1 - p.y) / 2) * innerHeight;
    if (p.z > 1 || x < 5 || y < 5 || x > innerWidth - 5 || y > innerHeight - 5 || document.elementFromPoint(x, y)?.id !== 'scene') continue;
    if (window.jeu.game.state.resolve(engine.pick(x, y, scene.root)) === cible) return { x, y };
  }
  const c = pts.reduce((s, p) => s.add(p), pts[0].clone().set(0, 0, 0)).divideScalar(pts.length), d = c.sub(cam.position).normalize();
  const e = cam.rotation.clone().reorder('YXZ'), k = 0.0048 * (cam.fov / 58);
  let yaw = Math.atan2(-d.x, -d.z) - e.y; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
  return { dx: yaw / k, dy: (Math.asin(d.y) - e.x) / k };
}, [salle, clueId, parent]);

const borne = (v, m) => Math.max(-m, Math.min(m, v));
async function trouver(clue) {
  for (let essai = 0; essai < 10; essai++) {
    const v = await viser(clue.id, essai % 4 === 3);
    if (v.x === undefined) {
      if (essai === 2 && await page.locator('.step.on').count()) { await page.click('.step'); await pause(1700); continue; }
      await page.mouse.move(640, 300); await page.mouse.down();
      await page.mouse.move(640 + borne(v.dx, 600), 300 + borne(v.dy, 280), { steps: 5 }); await page.mouse.up(); await pause(650);
      continue;
    }
    await page.mouse.click(v.x, v.y);
    await pause(150);
    if (await page.evaluate(() => window.jeu.game.state.name) === 'examination') return true;
    await pause(1700); // contenant ouvert : la caméra s'approche
  }
  return false;
}

await versEntrepot(page);
await versSalle(page, salle);
const clues = await page.evaluate((id) => window.jeu.warehouse.cases[id].factory.data.clues.map((c) => ({ id: c.id, essential: c.essential, back: !!c.backNote })), salle);
const suspects = await page.evaluate((id) => { const d = window.jeu.warehouse.cases[id].factory.data; return { coupable: d.culprit, tous: d.suspects.map((s) => s.id) }; }, salle);

await page.click('.tools .red');
ok("accusation refusée sans preuves", (await page.evaluate(() => window.jeu.game.state.name)) === 'investigation');

if (mode !== 'perdre') {
  await page.click('.tools .tag:nth-child(2)');
  ok('un indice est décompté', (await progres()).hintsUsed === 1);
  await pause(1200); await page.screenshot({ path: `captures/${salle}-indice.jpg`, type: 'jpeg', quality: 80 });
}

for (const c of clues) {
  if (mode === 'perdre' && !c.essential) continue;
  const vu = await trouver(c);
  ok(`indice atteignable à la souris : ${c.id}`, vu);
  if (!vu) { await page.screenshot({ path: `captures/${salle}-introuvable-${c.id}.jpg`, type: 'jpeg', quality: 80 }); continue; }
  await pause(mode === 'perdre' ? 100 : 750);
  if (mode !== 'perdre') {
    await page.screenshot({ path: `captures/examen-${salle}-${c.id}.jpg`, type: 'jpeg', quality: 80 });
    if (c.back) { await page.click('.examine .tools .tag:first-child'); await pause(1000); ok(`verso révélé : ${c.id}`, await page.locator('.back-note.on').count()); await page.screenshot({ path: `captures/examen-${salle}-${c.id}-dos.jpg`, type: 'jpeg', quality: 80 }); }
    else { const r0 = await page.evaluate(() => window.jeu.game.state.spin.rotation.y); await page.mouse.move(350, 350); await page.mouse.down(); await page.mouse.move(500, 380, { steps: 4 }); await page.mouse.up(); await pause(250); ok(`rotation : ${c.id}`, Math.abs((await page.evaluate(() => window.jeu.game.state.spin.rotation.y)) - r0) > 0.1); }
  }
  await page.click('.examine .tools .tag:last-child'); await etat(page, 'investigation');
}
const p = await progres();
ok('tous les indices au dossier', mode === 'perdre' ? clues.filter((c) => c.essential).every((c) => p.found.includes(c.id)) : p.found.length === clues.length);

if (mode !== 'perdre') {
  await page.click('.tools .tag:first-child'); await page.waitForSelector('.notebook.on'); await pause(550);
  ok('carnet complet', (await page.locator('.clue-list button').count()) === clues.length);
  await page.screenshot({ path: `captures/${salle}-carnet.jpg`, type: 'jpeg', quality: 85 });
  await page.click('.folder nav button:last-child'); ok('quatre fiches suspects', (await page.locator('.suspect-list article').count()) === 4);
  await pause(200); await page.screenshot({ path: `captures/${salle}-suspects.jpg`, type: 'jpeg', quality: 85 });
  await page.keyboard.press('Escape'); await pause(600);
}

async function accuser(id) {
  await page.click('.tools .red'); await page.waitForSelector('.accusation.on'); await pause(600);
  await page.locator('.card').nth(suspects.tous.indexOf(id)).click(); await pause(400);
  if (id === suspects.coupable) await page.screenshot({ path: `captures/${salle}-accusation.jpg`, type: 'jpeg', quality: 85 });
  await page.click('.accusation footer .red'); await page.waitForSelector('.verdict.on'); await pause(1200);
}
const innocents = suspects.tous.filter((s) => s !== suspects.coupable);
if (mode === 'perdre') {
  await accuser(innocents[0]); ok('première erreur : enquête toujours ouverte', (await progres()).status === 'ouverte');
  await page.click('.verdict footer .tag'); await etat(page, 'investigation'); await pause(600);
  await accuser(innocents[1]); ok('seconde erreur : affaire perdue', (await progres()).status === 'perdue');
  await page.screenshot({ path: `captures/${salle}-perdu.jpg`, type: 'jpeg', quality: 85 });
  await page.click('.verdict footer .red'); await etat(page, 'investigation'); await pause(1600);
  const r = await progres(); ok('recommencer remet tout à zéro', r.found.length === 0 && r.status === 'ouverte' && r.wrongAccusations === 0);
  ok('les contenants sont refermés', await page.evaluate((id) => window.jeu.warehouse.cases[id].searchables.every((s) => !s.isOpen), salle));
  ok('on peut retrouver un indice', await trouver(clues[0]));
} else {
  // Quitter puis revenir ne doit rien effacer.
  await page.click('.case-head .tag'); await page.waitForSelector('.warehouse.on', { timeout: 15000 }); await versSalle(page, salle);
  ok("retour à l'entrepôt sans perte", (await progres()).found.length === clues.length);
  await accuser(suspects.coupable);
  const f = await progres(); ok('affaire résolue', f.status === 'resolue'); ok('trois étoiles avec un seul indice', f.stars === 3);
  await page.screenshot({ path: `captures/${salle}-verdict.jpg`, type: 'jpeg', quality: 85 });
  await page.click('.verdict footer .tag'); await page.waitForSelector('.warehouse.on', { timeout: 15000 }); await pause(500);
  ok('tampon « تحلّت »', (await texte(`.case-label:nth-of-type(${['study', 'office', 'museum', 'bank'].indexOf(salle) + 1})`)).includes('تحلّت'));
}
const vraies = [...new Set(erreurs)].filter((e) => !e.includes('X3595'));
ok('aucune erreur dans la console', vraies.length === 0);
if (vraies.length) console.log(vraies);
console.log(`${salle}${mode ? ` (${mode})` : ''} : ${controles.filter((c) => c[1]).length}/${controles.length} contrôles réussis`);
await browser.close();
