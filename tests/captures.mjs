// Usage : node tests/captures.mjs ouverture|entrepot|study|office|museum|bank
import { ouvrir, versEntrepot, versSalle } from './outils.mjs';
const quoi = process.argv[2];
const { browser, page, erreurs } = await ouvrir();
const photo = (n) => page.screenshot({ path: `captures/${n}.jpg`, quality: 88, type: 'jpeg' });
if (quoi === 'ouverture') { await page.click('#loader'); await page.waitForTimeout(8000); await photo('ouverture'); }
else {
  await versEntrepot(page);
  if (quoi === 'entrepot') { await page.waitForTimeout(800); await photo('entrepot'); console.log(await page.evaluate(() => { const g = window.jeu.engine.renderer.getContext(); const x = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(x.UNMASKED_RENDERER_WEBGL); })); }
  else {
    await versSalle(page, quoi); await photo(quoi);
    for (const [n, dx] of [['g', 330], ['d', -660]]) { await page.mouse.move(800, 450); await page.mouse.down(); await page.mouse.move(800 + dx, 450, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(900); await photo(`${quoi}-${n}`); }
    console.log('ips', await page.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(); const f = () => { n++; performance.now() - t > 2000 ? r(Math.round(n / 2)) : requestAnimationFrame(f); }; f(); })), await page.evaluate(() => { const i = window.jeu.engine.renderer.info; return JSON.stringify(i.memory); }));
  }
}
console.log(quoi, [...new Set(erreurs)].slice(0, 8));
await browser.close();
