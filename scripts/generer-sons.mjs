// Synthétise tous les sons du jeu (aucun fichier externe, donc aucune licence).
// Usage : node scripts/generer-sons.mjs
import fs from 'node:fs';
const SR = 32000, OUT = 'public/audio';
fs.mkdirSync(OUT, { recursive: true });
let seed = 1054;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const noise = () => rnd() * 2 - 1;
const buf = (s) => new Float32Array(Math.round(s * SR));
const lp = (fc) => { let y = 0; const a = 1 - Math.exp(-2 * Math.PI * fc / SR); return (x) => (y += a * (x - y)); };
const hp = (fc) => { const l = lp(fc); return (x) => x - l(x); };
/** Filtre résonant (biquad passe-bande). */
const bp = (f, q) => {
  const w = 2 * Math.PI * f / SR, al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => { const y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
};
/** Réverbération simple (Schroeder) pour donner de l'espace. */
function reverb(x, mix = 0.3, size = 1, tail = 0) {
  const n = new Float32Array(x.length + Math.round(tail * SR)); n.set(x);
  const wet = new Float32Array(n.length);
  for (const [d, g] of [[1117, .82], [1301, .8], [1493, .78], [1699, .76]]) {
    const L = Math.round(d * size), l = lp(3200), b = new Float32Array(n.length);
    for (let i = 0; i < n.length; i++) { b[i] = n[i] + (i >= L ? l(b[i - L]) * g : 0); wet[i] += b[i] * .25; }
  }
  for (const d of [241, 83]) { const c = wet.slice(); for (let i = d; i < n.length; i++) wet[i] = -.6 * c[i] + c[i - d] + .6 * wet[i - d]; }
  return n.map((v, i) => v * (1 - mix) + wet[i] * mix);
}
/** Rend une boucle sans raccord audible : fondu de la fin sur le début. */
function loop(x, f = 1) {
  const F = Math.round(f * SR), o = x.slice(0, x.length - F);
  for (let i = 0; i < F; i++) { const t = i / F; o[i] = x[i] * Math.sqrt(t) + x[o.length + i] * Math.sqrt(1 - t); }
  return o;
}
function save(name, x, peak = 0.8) {
  let m = 0; for (const v of x) m = Math.max(m, Math.abs(v));
  const b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  x.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v / m * peak)) * 32767), 44 + i * 2));
  fs.writeFileSync(`${OUT}/${name}.wav`, b);
}
const tone = (o, t0, f, dur, a, dec = 4) => { const s = Math.round(t0 * SR); for (let i = 0; i < dur * SR && s + i < o.length; i++) { const t = i / SR; o[s + i] += Math.sin(2 * Math.PI * f * t) * a * Math.exp(-dec * t) * Math.min(1, t * 400); } };
const burst = (o, t0, dur, a, filt, dec = 30) => { const s = Math.round(t0 * SR); for (let i = 0; i < dur * SR && s + i < o.length; i++) { const t = i / SR; o[s + i] += filt(noise()) * a * Math.exp(-dec * t) * Math.min(1, t * 900); } };

{ // Pluie : souffle filtré et gouttes proches
  const x = buf(13), a = lp(5200), b = hp(500), c = lp(260);
  for (let i = 0; i < x.length; i++) { const n = noise(); x[i] = b(a(n)) * .32 + c(n) * .5; }
  for (let k = 0; k < 900; k++) burst(x, rnd() * 12.9, .02, .12 + rnd() * .35, bp(1400 + rnd() * 4200, 5), 190);
  save('pluie', loop(x), .7);
}
{ // Feu de cheminée
  const x = buf(11), a = lp(190), g = lp(1.3);
  for (let i = 0; i < x.length; i++) x[i] = a(noise()) * (1 + g(noise()) * 60);
  for (let k = 0; k < 95; k++) { const t = rnd() * 10.9; for (let j = 0; j < 1 + rnd() * 4; j++) burst(x, t + j * .02 * rnd(), .025, .15 + rnd() * .55, bp(900 + rnd() * 3200, 2.5), 230); }
  save('feu', loop(x), .7);
}
const drone = (name, freqs, air, mod) => {
  const x = buf(13), a = lp(air), ph = freqs.map(() => rnd() * 6);
  for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] = a(noise()) * .5; freqs.forEach(([f, g], k) => { x[i] += Math.sin(2 * Math.PI * f * t + ph[k]) * g * (1 + .35 * Math.sin(2 * Math.PI * mod * (k + 1) * t)); }); }
  save(name, loop(reverb(x, .35, 1.4)), .6);
};
drone('ambiance_entrepot', [[41, .07], [61.5, .04], [82.3, .02]], 150, .06);
drone('ambiance_bureau', [[60, .05], [120, .025], [180, .01]], 420, .05);
drone('ambiance_musee', [[55, .05], [110.4, .03], [164.8, .02], [220.7, .01]], 220, .045);
drone('ambiance_banque', [[50, .08], [100, .05], [150, .02], [47, .04]], 300, .09);
{ // Papier
  const x = buf(.55), g = [[0, .16, .8], [.13, .2, 1], [.3, .2, .6]];
  for (const [t0, d, a] of g) { const f = bp(3800 + rnd() * 1600, .8), h = hp(1200); for (let i = 0; i < d * SR; i++) { const t = i / SR / d; x[Math.round(t0 * SR) + i] += h(f(noise())) * a * Math.sin(Math.PI * t) ** 2 * (.45 + .55 * Math.abs(Math.sin(t * 90 + rnd()))); } }
  save('papier', reverb(x, .1, .4), .55);
}
{ // Objet que l'on saisit
  const x = buf(.6); tone(x, 0, 2140, .5, .3, 13); tone(x, .003, 3390, .4, .2, 18); tone(x, .002, 5230, .3, .12, 25); burst(x, 0, .05, .7, lp(1700), 90); burst(x, .07, .04, .3, lp(1400), 110);
  save('objet', reverb(x, .22, .6, .3), .5);
}
{ // Écran
  const x = buf(.35); tone(x, 0, 1180, .1, .3, 22); tone(x, .09, 1570, .16, .3, 20); burst(x, 0, .02, .5, lp(2600), 200);
  save('ecran', reverb(x, .15, .5), .35);
}
{ // Ouverture de tiroir ou de couvercle : frottement du bois et butée
  const x = buf(.95), f1 = bp(320, 1.4), f2 = bp(980, 3), am = lp(28);
  for (let i = 0; i < .62 * SR; i++) { const t = i / SR; const n = noise(); x[i] = (f1(n) * 1.5 + f2(n) * .5 * (1 + am(noise()) * 14)) * Math.sin(Math.PI * Math.min(1, t / .62)) ** .7 * .6; }
  burst(x, .6, .12, 1.4, lp(420), 38); tone(x, .6, 96, .2, .5, 22);
  save('ouvrir', reverb(x, .2, .7, .3), .6);
}
{ // Porte lourde
  const x = buf(2.2); let ph = 0;
  for (let i = 0; i < 1.3 * SR; i++) { const t = i / SR; ph += (150 + 75 * Math.sin(t * 2.6) + noise() * 24) / SR; x[i] = ((ph % 1) * 2 - 1) * .16 * Math.sin(Math.PI * t / 1.3); }
  const a = bp(640, 2.5), b = bp(1250, 4), y = x.map((v) => a(v) + b(v) * .7);
  tone(y, 1.42, 58, .6, .9, 9); burst(y, 1.42, .3, 1.3, lp(300), 18); burst(y, 1.5, .05, .3, bp(2200, 3), 90);
  save('porte', reverb(y, .4, 1.5, .9), .7);
}
{ // Pas sur sol dur
  const x = buf(1.9); [0, .55, 1.1].forEach((t, k) => { burst(x, t, .1, 1 - k * .22, lp(520), 45); burst(x, t + .012, .04, .35 - k * .08, bp(2300, 1.4), 90); burst(x, t + .11, .06, .4 - k * .1, lp(900), 60); });
  save('pas', reverb(x, .35, 1.3, .6), .5);
}
{ // Clic d'interface : machine à écrire
  const x = buf(.12); burst(x, 0, .03, 1, bp(2700, 1.6), 190); burst(x, .012, .04, .6, lp(700), 110);
  save('clic', x, .4);
}
{ // Tampon
  const x = buf(.5); burst(x, 0, .2, 1.6, lp(240), 26); tone(x, 0, 74, .25, .9, 18); burst(x, .004, .03, .5, bp(1500, 1), 120);
  save('tampon', reverb(x, .2, .8, .3), .8);
}
{ // Grésillement de lampe
  const x = buf(.9), f = hp(1100);
  for (let i = 0; i < x.length; i++) { const t = i / SR, on = Math.sin(t * 47) * Math.sin(t * 19) > .15 ? 1 : .05; x[i] = f(Math.sign(Math.sin(2 * Math.PI * 100 * t)) * .5 + noise() * .3) * on * Math.exp(-1.6 * t); }
  burst(x, 0, .02, 1.4, bp(3300, 1.5), 180); burst(x, .5, .02, 1, bp(3300, 1.5), 180);
  save('lampe', reverb(x, .3, 1.2, .4), .45);
}
{ // Tonnerre lointain
  const x = buf(5.5), a = lp(110), b = lp(70), g = lp(5);
  for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] = b(a(noise())) * (1 + 25 * Math.abs(g(noise()))) * Math.min(1, t * 2.5) * Math.exp(-.75 * t); }
  save('tonnerre', reverb(x, .4, 1.8), .8);
}
const chord = (name, notes, dur, dec, sub) => {
  const x = buf(dur); notes.forEach(([t, f, a]) => { for (const [h, g] of [[1, 1], [2, .42], [3, .2], [4.02, .1], [.998, .7]]) tone(x, t, f * h, dur - t, a * g, dec * (1 + h * .25)); });
  if (sub) { tone(x, 0, sub, dur, 1.1, 1.3); burst(x, 0, .4, .9, lp(160), 9); }
  save(name, reverb(x, .5, 1.7, 1.5), .75);
};
chord('sting', [[0, 73.4, .8], [0, 110, .5], [.02, 155.6, .45], [.05, 220, .3], [.7, 311.1, .16]], 4.5, .8, 36.7);
chord('resolu', [[0, 146.8, .5], [.35, 220, .45], [.7, 261.6, .4], [1.05, 349.2, .4], [1.5, 440, .3], [1.5, 146.8, .4]], 5, .75, 73.4);
chord('echec', [[0, 130.8, .5], [.4, 123.5, .5], [.8, 116.5, .5], [1.3, 77.8, .7]], 4, .9, 38.9);
chord('indice', [[0, 587.3, .25], [.12, 880, .2], [.26, 1174.7, .12]], 1.8, 1.8, 0);
console.log(fs.readdirSync(OUT).join(' '));
