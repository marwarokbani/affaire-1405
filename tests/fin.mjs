// Écran final, sauvegarde, réglages et règles du score.
import { ouvrir, versEntrepot, versSalle } from './outils.mjs';
const { browser, page, erreurs } = await ouvrir({ w: 1280, h: 720 });
let n = 0, bon = 0; const ok = (nom, v) => { n++; if (v) bon++; else console.log('  ÉCHEC', nom); };
ok('barème des étoiles', await page.evaluate(() => { const G = window.jeu.game.constructor; return [[0, 0, 3], [1, 0, 3], [2, 0, 2], [0, 1, 2], [3, 0, 2], [2, 1, 1], [3, 1, 1]].every(([h, w, e]) => G.computeStars(h, w) === e); }));
ok('une seule instance (Singleton)', await page.evaluate(() => { const G = window.jeu.game.constructor; return G.getInstance() === G.getInstance() && G.getInstance() === window.jeu.game; }));
// Trois affaires résolues par les règles du jeu, la quatrième par l'interface
await page.evaluate(() => { const { game, warehouse } = window.jeu; for (const id of ['study', 'office', 'museum', 'bank']) { const d = warehouse.cases[id].factory.data; d.clues.forEach((c) => game.addClue(id, c.id)); if (id !== 'bank') game.accuse(id, d.culprit); } });
await versEntrepot(page); await page.waitForTimeout(500);
ok('trois tampons', (await page.locator('.case-label.resolue').count()) === 3);
await page.screenshot({ path: 'captures/entrepot-resolu.jpg', type: 'jpeg', quality: 88 });
await versSalle(page, 'bank');
// Déplacement facile : flèche à l'écran, flèche du clavier, clic à côté d'un point doré
const lacet = () => page.evaluate(() => window.jeu.game.state.camera.target.yaw);
let y0 = await lacet(); const f = await page.locator('.turn.right').boundingBox(); await page.mouse.move(f.x + 36, f.y + 36); await page.mouse.down(); await page.waitForTimeout(500); await page.mouse.up(); let y1 = await lacet(); await page.waitForTimeout(300);
ok("flèche à l'écran : tourne puis s'arrête", y1 < y0 - 0.2 && (await lacet()) === y1);
await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(500); await page.keyboard.up('ArrowLeft'); ok('flèche du clavier', (await lacet()) > y1 + 0.2);
await page.waitForTimeout(900); ok('points dorés visibles', (await page.locator('.marker:not([hidden])').count()) >= 5);
await page.screenshot({ path: 'captures/reperes.jpg', type: 'jpeg', quality: 88 });
const pt = await page.evaluate(() => { const s = window.jeu.game.state; const t = s.spots.filter((a) => a.y > 120 && a.y < 520 && a.x > 150 && a.x < 1130); return t.map((a) => ({ x: a.x, y: a.y, seul: Math.min(...s.spots.filter((b) => b !== a).map((b) => Math.hypot(a.x - b.x, a.y - b.y))) })).sort((a, b) => b.seul - a.seul)[0]; });
await page.mouse.move(pt.x + 14, pt.y + 8); ok('nom affiché au survol', await page.waitForSelector('.marker.hot', { state: 'attached', timeout: 4000 }).then(() => true, () => false));
const q0 = await page.textContent('.settings button:first-child'); await page.click('.settings button:first-child'); await page.waitForTimeout(600);
ok('réglage de qualité', q0 !== (await page.textContent('.settings button:first-child')) && (await page.evaluate(() => window.jeu.engine.quality)) === 'low');
await page.screenshot({ path: 'captures/bank-faible.jpg', type: 'jpeg', quality: 88 });
await page.click('.settings button:first-child');
await page.click('.settings button:last-child'); ok('son coupé', (await page.textContent('.settings button:last-child')).includes('مسكّر')); await page.click('.settings button:last-child');
await page.click('.tools .red'); await page.waitForSelector('.accusation.on'); await page.waitForTimeout(500); await page.locator('.card').nth(2).click(); await page.click('.accusation footer .red');
await page.waitForSelector('.verdict.on'); await page.waitForTimeout(700); await page.click('.verdict footer .tag'); await page.waitForSelector('.final.on'); await page.waitForTimeout(900);
ok('total 12/12', (await page.textContent('.final .total')).includes('12/12')); await page.screenshot({ path: 'captures/final.jpg', type: 'jpeg', quality: 88 });
await page.reload(); await page.waitForSelector('#loader.ready', { timeout: 60000 });
ok('sauvegarde conservée après rechargement', await page.evaluate(() => window.jeu.game.allSolved));
await page.click('#loader'); await page.waitForSelector('.opening.title', { timeout: 15000 }); await page.waitForTimeout(3000); await page.screenshot({ path: 'captures/ouverture.jpg', type: 'jpeg', quality: 90 });
await page.click('.opening-actions .link'); await page.waitForSelector('.warehouse.on', { timeout: 15000 }); ok('nouvelle partie', await page.evaluate(() => window.jeu.game.totalStars === 0 && !window.jeu.game.hasSave));
const v = [...new Set(erreurs)].filter((e) => !e.includes('X3595')); ok('aucune erreur', !v.length); if (v.length) console.log(v);
console.log(`fin : ${bon}/${n} contrôles réussis`); await browser.close();
