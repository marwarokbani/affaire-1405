// Mesure le chargement et les images figées. Usage : URL_JEU=http://localhost:4173/ node tests/chargement.mjs
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--mute-audio'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }), erreurs = [];
p.on('pageerror', (e) => erreurs.push(e.message)); p.on('response', (r) => { if (r.status() >= 400) erreurs.push(`${r.status()} ${r.url()}`); });
await p.addInitScript(() => { window.gels = []; let a = performance.now(); const f = () => { const n = performance.now(); if (n - a > 150) window.gels.push([Math.round(a), Math.round(n - a)]); a = n; requestAnimationFrame(f); }; f(); });
const now = () => p.evaluate(() => Math.round(performance.now()));
await p.goto(process.env.URL_JEU ?? 'http://localhost:5174/'); await p.waitForSelector('#loader.ready', { timeout: 60000 }); console.log('prêt', await now(), 'ms');
await p.waitForTimeout(500); const clic = await now(); await p.click('#loader'); await p.waitForSelector('.opening.title', { timeout: 30000 }); console.log('titre après', (await now()) - clic, 'ms');
await p.waitForTimeout(1300); await p.click('.opening-actions .tag'); await p.waitForSelector('.warehouse.on', { timeout: 20000 }); await p.waitForTimeout(500); await p.screenshot({ path: 'captures/prod-entrepot.jpg', type: 'jpeg', quality: 88 });
for (const i of [0, 1, 2, 3]) { await p.locator('.case-label').nth(i).click(); await p.waitForSelector('.hud.on', { timeout: 20000 }); await p.waitForTimeout(700); await p.screenshot({ path: `captures/prod-${i + 1}.jpg`, type: 'jpeg', quality: 88 }); await p.click('.case-head .tag'); await p.waitForSelector('.warehouse.on', { timeout: 20000 }); }
console.log('images figées après le clic [instant, durée ms]', JSON.stringify((await p.evaluate(() => window.gels)).filter(([t]) => t >= clic).map(([t, d]) => [t - clic, d])), 'erreurs', erreurs);
await b.close();
