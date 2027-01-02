// Outils communs aux tests : lance Edge avec le GPU et pilote le jeu comme un joueur.
import { chromium } from 'playwright';
export const URL = process.env.URL_JEU ?? 'http://localhost:5174/';
export const SALLES = ['study', 'office', 'museum', 'bank'];
export async function ouvrir({ w = 1600, h = 900 } = {}) {
  const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(`exception : ${e.message}`));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) erreurs.push(`${m.type()} : ${m.text().slice(0, 500)}`); });
  await page.goto(URL);
  await page.waitForSelector('#loader.ready', { timeout: 60000 }).catch(async (e) => { console.log(erreurs, await page.textContent('#loader p')); await browser.close(); throw e; });
  return { browser, page, erreurs };
}
export const etat = (page, nom) => page.waitForFunction((n) => window.jeu.game.state?.name === n, nom, { timeout: 15000 });
export async function versEntrepot(page) {
  await page.click('#loader');
  await etat(page, 'opening');
  await page.waitForTimeout(500);
  await page.mouse.click(800, 300);
  await page.click('.opening-actions .tag');
  await page.waitForSelector('.warehouse.on', { timeout: 15000 });
}
export async function versSalle(page, id) {
  await page.locator('.case-label').nth(SALLES.indexOf(id)).click();
  await page.waitForSelector('.hud.on', { timeout: 20000 });
  await page.waitForTimeout(700);
}
