/**
 * Fluidité sur une machine faible : puce graphique intégrée et processeur ralenti 4 fois.
 * Ce n'est qu'une approximation d'un téléphone moyen.
 *   node tests/perf-mobile.mjs        (serveur « npx vite --port 5174 » lancé)
 */
import { chromium } from 'playwright';
const navigateur = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_low_power_gpu', '--mute-audio'] });
const contexte = await navigateur.newContext({ viewport: { width: 390, height: 780 }, screen: { width: 390, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await contexte.newPage();
await page.goto(process.env.URL_JEU ?? 'http://localhost:5174/');
await page.waitForSelector('#loader.ready', { timeout: 60000 });
const cdp = await contexte.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.RALENTI ?? 4) });

/** Images affichées pendant chaque seconde, et plus longue attente entre deux images. */
const mesure = (secondes) => page.evaluate((s) => new Promise((fin) => {
  const compte = Array(s).fill(0), debut = performance.now();
  let avant = debut, pire = 0;
  const image = () => {
    const t = performance.now();
    pire = Math.max(pire, t - avant); avant = t;
    const i = Math.floor((t - debut) / 1000);
    if (i >= s) return fin(`${compte.join(' ')} images/s, pire attente ${Math.round(pire)} ms, netteté ${window.jeu?.engine.renderer.getPixelRatio().toFixed(2) ?? '?'}`);
    compte[i]++;
    requestAnimationFrame(image);
  };
  image();
}), secondes);

await page.tap('#loader');
await page.waitForSelector('.opening.title', { timeout: 30000 });
console.log('titre     ', await mesure(3));
await page.tap('.opening-actions .tag');
await page.waitForSelector('.warehouse.on', { timeout: 30000 });
console.log('entrepôt  ', await mesure(9));
for (const i of [0, 2]) {
  await page.locator('.case-label').nth(i).tap();
  await page.waitForSelector('.hud.on', { timeout: 30000 });
  console.log(`pièce ${i + 1}   `, await mesure(5));
  await page.tap('.case-head .tag');
  await page.waitForSelector('.warehouse.on', { timeout: 30000 });
  console.log('retour    ', await mesure(3));
}
await navigateur.close();
