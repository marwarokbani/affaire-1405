// Joue une affaire entière au doigt sur un téléphone simulé.
// Usage : node tests/mobile.mjs portrait|paysage [study|office|museum|bank]
import { chromium } from 'playwright';
import { SALLES } from './outils.mjs';
const mode = process.argv[2] ?? 'portrait', salle = process.argv[3] ?? 'study', [w, h] = mode === 'portrait' ? [390, 780] : [780, 360];
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--mute-audio'] });
const c = await b.newContext({ viewport: { width: w, height: h }, screen: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage(), erreurs = [], lourds = [];
p.on('pageerror', (e) => erreurs.push(e.message)); p.on('response', (r) => { if (r.status() >= 400) erreurs.push(r.url()); if (/\/(textures|models)\//.test(r.url()) && !r.url().includes('/mobile/')) lourds.push(r.url()); });
const cdp = await c.newCDPSession(p), pause = (ms) => p.waitForTimeout(ms);
const doigts = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
async function glisser(x0, y0, x1, y1) { await doigts('touchStart', [[x0, y0]]); for (let i = 1; i <= 6; i++) { await doigts('touchMove', [[x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6]]); await pause(16); } await doigts('touchEnd', []); }
let n = 0, bon = 0; const ok = (nom, v) => { n++; if (v) bon++; else console.log(`  ÉCHEC ${mode} ${salle} : ${nom}`); };
const photo = (nom) => p.screenshot({ path: `captures/tel-${mode}-${nom}.jpg`, type: 'jpeg', quality: 85 });
/** Rien ne dépasse de l'écran et aucun bouton n'est trop petit pour un doigt. */
const mesurer = async (nom) => { const r = await p.evaluate(() => [...document.querySelectorAll('.panel.on button, .settings button, .panel.on h2')].filter((e) => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.opacity !== '0' && !e.closest('.sheet'); }).flatMap((e) => { const r = e.getBoundingClientRect(), t = (e.textContent || e.className).slice(0, 25); return r.left < -2 || r.right > innerWidth + 2 || r.top < -2 || r.bottom > innerHeight + 2 ? [`${t} dépasse (${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)})`] : e.tagName === 'BUTTON' && (r.height < 40 || r.width < 40) ? [`${t} trop petit ${Math.round(r.width)}x${Math.round(r.height)}`] : []; })); ok(`mise en page ${nom} ${r.join(' ; ')}`, !r.length); };

await p.goto(process.env.URL_JEU ?? 'http://localhost:5174/'); await p.waitForSelector('#loader.ready', { timeout: 60000 }); ok('ressources légères seulement', !lourds.length);
await p.tap('#loader'); await p.waitForSelector('.opening.title', { timeout: 20000 }); await pause(2800); await mesurer('ouverture'); await photo('1ouverture');
await p.tap('.opening-actions .tag'); await p.waitForSelector('.warehouse.on', { timeout: 20000 }); await pause(700); await mesurer('entrepôt'); await photo('2entrepot');
await p.locator('.case-label').nth(SALLES.indexOf(salle)).tap(); await p.waitForSelector('.hud.on', { timeout: 20000 }); await pause(800); await mesurer('pièce'); await photo('3piece');
if (!(await p.evaluate(() => !!window.jeu))) { console.log(`${mode} : ${bon}/${n}`, erreurs); await b.close(); process.exit(); } // version compilée : on s'arrête ici
const regard = () => p.evaluate(() => ({ yaw: window.jeu.game.state.camera.target.yaw, fov: window.jeu.game.state.camera.target.fov }));
const r0 = await regard(); await glisser(w * 0.7, h * 0.3, w * 0.45, h * 0.3); await pause(400); const r1 = await regard(); ok('glisser tourne la vue', Math.abs(r1.yaw - r0.yaw) > 0.1);
await doigts('touchStart', [[w / 2 - 20, h * 0.35], [w / 2 + 20, h * 0.35]]); for (let i = 1; i < 6; i++) await doigts('touchMove', [[w / 2 - 20 - i * 10, h * 0.35], [w / 2 + 20 + i * 10, h * 0.35]]); await doigts('touchEnd', []); await pause(300); ok('pincer zoome', (await regard()).fov < r1.fov - 2);
await p.tap('.tools .tag:nth-child(2)'); await pause(1300); ok('le regard se tourne vers l\'indice', await p.evaluate((id) => { const s = window.jeu.game.state, t = s.scene.nextHint(window.jeu.game.getProgress(id).found); return s.spots.some((a) => a.target === t); }, salle)); await photo('4indice');

const clues = await p.evaluate((id) => window.jeu.warehouse.cases[id].factory.data.clues.map((x) => ({ id: x.id, back: !!x.backNote })), salle);
for (const k of clues) {
  let vu = false;
  for (let essai = 0; essai < 14 && !vu; essai++) {
    const v = await p.evaluate(([id, clue]) => {
      const st = window.jeu.game.state; let t = null; for (const s of st.scene.searchables) t ??= s.locate(clue);
      const a = st.spots.find((q) => q.target === t);
      if (a && document.elementFromPoint(a.x, a.y)?.id === 'scene') return { x: a.x, y: a.y };
      const q = t.worldCenter().sub(window.jeu.engine.camera.position), e = window.jeu.engine.camera.rotation.clone().reorder('YXZ'); let d = Math.atan2(-q.x, -q.z) - e.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      return { d, e: Math.asin(q.normalize().y) - e.x };
    }, [salle, k.id]);
    if (v.x === undefined) {
      if (essai === 5 && await p.locator('.step.on').count()) { await p.tap('.step'); await pause(1300); continue; }
      const dx = Math.max(-w * 0.4, Math.min(w * 0.4, v.d * 150)), dy = Math.max(-h * 0.2, Math.min(h * 0.2, v.e * 130)); await glisser(w / 2 - dx / 2, h * 0.4 - dy / 2, w / 2 + dx / 2 + 13 * Math.sign(dx), h * 0.4 + dy / 2); await pause(650); continue;
    }
    await p.touchscreen.tap(v.x, v.y); await pause(200); vu = await p.evaluate(() => window.jeu.game.state.name === 'examination'); if (!vu) await pause(1300);
  }
  ok(`indice trouvé au doigt : ${k.id}`, vu); if (!vu) { await photo(`introuvable-${k.id}`); continue; }
  await pause(900); if (['testament', 'lettre', 'audit', 'alarme', 'sceau', 'gala', 'porte'].includes(k.id)) { await mesurer(`examen ${k.id}`); await photo(`5examen-${k.id}`); }
  if (k.back) { await p.tap('.examine .tools .tag:first-child'); await pause(900); ok(`verso : ${k.id}`, await p.locator('.back-note.on').count()); await photo('5verso'); }
  await p.tap('.examine .tools .tag:last-child'); await pause(250);
}
await p.tap('.tools .tag:first-child'); await p.waitForSelector('.notebook.on'); await pause(600); await mesurer('carnet'); await photo('6carnet');
await p.tap('.folder nav button:last-child'); await pause(300); await photo('7suspects'); await p.tap('.folder .close'); await pause(600);
await p.tap('.tools .red'); await p.waitForSelector('.accusation.on'); await pause(600);
const i = await p.evaluate((id) => { const d = window.jeu.warehouse.cases[id].factory.data; return d.suspects.findIndex((s) => s.id === d.culprit); }, salle);
await p.locator('.card').nth(i).tap(); await pause(450); await mesurer('accusation'); await photo('8accusation');
await p.tap('.accusation footer .red'); await p.waitForSelector('.verdict.on'); await pause(1300); await photo('9verdict');
await p.locator('.verdict footer .tag').scrollIntoViewIfNeeded(); await p.tap('.verdict footer .tag'); await p.waitForSelector('.warehouse.on', { timeout: 20000 }); await pause(600);
await p.setViewportSize({ width: h, height: w }); await pause(700); await mesurer('téléphone tourné'); await photo('10tourne');
ok(`aucune erreur ${erreurs}`, !erreurs.length); console.log(`${mode} ${salle} : ${bon}/${n} contrôles réussis`); await b.close();
