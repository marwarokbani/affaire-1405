// Planche des seize portraits, pour vérifier leur cohérence.
import { ouvrir } from './outils.mjs';
const { browser, page } = await ouvrir({ w: 1600, h: 900 });
await page.evaluate(() => { const g = document.createElement('div'); g.style.cssText = 'position:fixed;inset:0;z-index:99;background:#222;display:grid;grid-template-columns:repeat(8,1fr);gap:8px;padding:8px'; for (const c of Object.values(window.jeu.warehouse.cases)) for (const s of c.factory.createSuspects()) g.insertAdjacentHTML('beforeend', `<div class="photo">${s.portrait}</div>`); document.body.append(g); });
await page.waitForTimeout(800); await page.screenshot({ path: 'captures/portraits.jpg', type: 'jpeg', quality: 90 }); await browser.close();
