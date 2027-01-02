import * as THREE from 'three';
import type { PaperData, ScreenData } from '../data/types';
import { block } from './geometry';

/** Attend les polices : un canvas dessiné trop tôt utiliserait une police par défaut. */
export async function loadFonts(): Promise<void> {
  await Promise.all(['40px "Plex Arabic"', 'bold 40px "Plex Arabic"', '40px "Playpen Arabic"', '80px "Aref Ruqaa"', 'bold 80px "Aref Ruqaa"'].map((f) => document.fonts.load(f, '1405 قضية')));
}

/** Texte imprimé et écriture à la main : deux polices choisies pour leur lisibilité. */
const TYPED = '"Plex Arabic"', HAND = '"Playpen Arabic"';

export function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.round(w); c.height = Math.round(h);
  const g = c.getContext('2d')!;
  g.direction = 'rtl'; // tout le texte du jeu est en arabe
  return [c, g];
}
export function toTexture(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const rand = (a: number, b: number) => a + Math.random() * (b - a);

function agedPaper(g: CanvasRenderingContext2D, w: number, h: number, base: [number, number, number]): void {
  g.fillStyle = `rgb(${base.join()})`;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) {
    const x = rand(0, w), y = rand(0, h), r = rand(w * 0.1, w * 0.45), gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${i % 2 ? '120,82,38' : '255,246,220'},${rand(0.03, 0.09)})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }
  // Bords brunis
  const edge = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.56);
  edge.addColorStop(0, 'rgba(90,55,20,0)'); edge.addColorStop(1, 'rgba(90,55,20,.38)');
  g.fillStyle = edge; g.fillRect(0, 0, w, h);
  // Fibres
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() > 0.5 ? '60,40,20' : '255,250,235'},${rand(0.02, 0.09)})`; g.fillRect(rand(0, w), rand(0, h), rand(1, 5), 1); }
  // Plis
  for (const y of [h / 3, (2 * h) / 3]) { const f = g.createLinearGradient(0, y - 7, 0, y + 7); f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(0.45, 'rgba(255,250,235,.28)'); f.addColorStop(0.55, 'rgba(50,30,10,.22)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(0, y - 7, w, 14); }
}

function stamp(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color = '150,28,24'): void {
  g.save();
  g.translate(x, y); g.rotate(-0.16);
  g.font = `bold ${size}px ${TYPED}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width + size * 0.9;
  g.globalCompositeOperation = 'multiply';
  g.strokeStyle = g.fillStyle = `rgba(${color},.72)`;
  g.lineWidth = size * 0.09; g.strokeRect(-w / 2, -size * 0.85, w, size * 1.6);
  g.fillText(text, 0, size * 0.06);
  g.restore();
}

/** Ajuste la taille de police pour que chaque ligne tienne dans la page. */
function fit(g: CanvasRenderingContext2D, lines: string[], font: string, size: number, max: number): number {
  let s = size;
  for (; s > 12; s--) { g.font = `${s}px ${font}`; if (lines.every((l) => g.measureText(l).width <= max)) break; }
  return s;
}

/** Coupe une ligne trop longue entre deux mots. */
function wrap(g: CanvasRenderingContext2D, line: string, max: number): string[] {
  const out: string[] = [];
  let cur = '';
  for (const word of line.split(' ')) { const next = cur ? `${cur} ${word}` : word; if (cur && g.measureText(next).width > max) { out.push(cur); cur = word; } else cur = next; }
  return [...out, cur];
}

function drawPaper(p: PaperData, wm: number, hm: number): HTMLCanvasElement {
  const k = 1100 / Math.max(wm, hm), w = wm * k, h = hm * k;
  const [c, g] = canvas(w, h);
  if (p.style === 'photo') return drawPhoto(p, c, g, w, h);
  const tones: Record<string, [number, number, number]> = { manuscrit: [226, 208, 172], machine: [222, 211, 186], registre: [212, 205, 178], etiquette: [230, 226, 212], billet: [214, 190, 142] };
  agedPaper(g, w, h, tones[p.style]);
  const m = w * 0.095, hand = p.style === 'manuscrit';
  const font = hand ? HAND : TYPED, ink = hand ? '#131a3a' : '#17110c';
  let y = h * 0.115;
  if (p.style === 'registre') { g.strokeStyle = 'rgba(70,95,110,.32)'; g.lineWidth = 1.5; for (let ly = h * 0.2; ly < h * 0.94; ly += h * 0.052) { g.beginPath(); g.moveTo(m * 0.6, ly); g.lineTo(w - m * 0.6, ly); g.stroke(); } g.strokeStyle = 'rgba(160,50,40,.4)'; g.beginPath(); g.moveTo(m * 0.75, 0); g.lineTo(m * 0.75, h); g.stroke(); }
  if (p.style === 'billet') { g.strokeStyle = 'rgba(80,40,20,.7)'; g.lineWidth = 5; g.strokeRect(m * 0.5, m * 0.5, w - m, h - m); g.setLineDash([12, 9]); g.lineWidth = 2; g.strokeRect(m * 0.7, m * 0.7, w - m * 1.4, h - m * 1.4); g.setLineDash([]); }
  if (p.style === 'etiquette') { g.fillStyle = '#1c3d5a'; g.fillRect(0, 0, w, h * 0.2); }
  g.textBaseline = 'middle';
  if (p.heading) {
    const s = fit(g, [p.heading], font, w * 0.082, w - m * 2) * (hand ? 1 : 0.96);
    g.font = `bold ${s}px ${font}`; g.fillStyle = p.style === 'etiquette' ? '#f1ece0' : ink; g.textAlign = hand ? 'right' : 'center';
    g.fillText(p.heading, hand ? w - m : w / 2, p.style === 'etiquette' ? h * 0.105 : y);
    y += h * 0.1;
    if (p.style === 'machine') { g.fillRect(m, y - h * 0.045, w - m * 2, 2); }
  }
  g.textAlign = 'right'; g.fillStyle = ink;
  const room = h * (p.signature || p.stamp ? 0.82 : 0.9) - y;
  // Le plus gros texte possible : on coupe les lignes longues, puis on réduit jusqu'à tenir dans la page.
  let size = w * 0.07, lines = p.lines;
  const whole = fit(g, lines, font, size, w - m * 2);
  if (p.style === 'registre' || whole >= w * 0.054) size = Math.min(whole, room / lines.length / 1.4);
  else for (; size > 14; size--) { g.font = `${size}px ${font}`; lines = p.lines.flatMap((l) => wrap(g, l, w - m * 2)); if (lines.length * size * 1.45 <= room) break; }
  const step = Math.min(size * 1.75, room / lines.length);
  g.font = `${size}px ${font}`;
  lines.forEach((l, i) => g.fillText(l, w - m, y + step * (i + 0.5)));
  if (p.signature) { g.save(); g.font = `${w * 0.062}px ${HAND}`; g.fillStyle = '#1a2348'; g.textAlign = 'left'; g.translate(m, h * 0.885); g.rotate(-0.05); g.fillText(p.signature, 0, 0); g.restore(); }
  if (p.stamp) stamp(g, p.stamp, w * (p.signature ? 0.75 : 0.36), h * 0.88, w * (p.signature ? 0.045 : 0.06));
  return c;
}

/** Photo de presse : silhouette sur scène, projecteurs, horodatage. */
function drawPhoto(p: PaperData, c: HTMLCanvasElement, g: CanvasRenderingContext2D, w: number, h: number): HTMLCanvasElement {
  g.fillStyle = '#e4dccb'; g.fillRect(0, 0, w, h);
  const b = w * 0.035, iw = w - b * 2, ih = h - b * 4;
  g.save(); g.beginPath(); g.rect(b, b, iw, ih); g.clip();
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#15110e'); bg.addColorStop(1, '#3a2f26'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { const x = (i / 25) * w, f = g.createLinearGradient(x, 0, x + w / 25, 0); f.addColorStop(0, 'rgba(0,0,0,.5)'); f.addColorStop(0.5, 'rgba(120,90,70,.22)'); f.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = f; g.fillRect(x, 0, w / 25 + 1, h * 0.72); }
  for (const x of [0.2, 0.78]) { const f = g.createRadialGradient(w * x, 0, 0, w * x, 0, h * 1.1); f.addColorStop(0, 'rgba(255,235,195,.6)'); f.addColorStop(1, 'rgba(255,235,195,0)'); g.fillStyle = f; g.beginPath(); g.moveTo(w * x, -20); g.lineTo(w * 0.36, h * 0.85); g.lineTo(w * 0.66, h * 0.85); g.fill(); }
  g.fillStyle = '#5a4838'; g.fillRect(0, h * 0.72, w, h);
  g.filter = 'blur(2px)';
  const cx = w * 0.51;
  // Robe, buste, tête, chignon
  g.fillStyle = '#0f0c0c'; g.beginPath(); g.moveTo(cx - w * 0.035, h * 0.36); g.bezierCurveTo(cx - w * 0.07, h * 0.5, cx - w * 0.035, h * 0.55, cx - w * 0.09, h * 0.84); g.lineTo(cx + w * 0.09, h * 0.84); g.bezierCurveTo(cx + w * 0.035, h * 0.55, cx + w * 0.07, h * 0.5, cx + w * 0.035, h * 0.36); g.fill();
  g.fillStyle = '#c9a98c'; g.beginPath(); g.ellipse(cx, h * 0.275, w * 0.021, h * 0.047, 0, 0, 7); g.fill(); g.fillRect(cx - w * 0.009, h * 0.3, w * 0.018, h * 0.055);
  g.fillStyle = '#17100d'; g.beginPath(); g.ellipse(cx, h * 0.247, w * 0.024, h * 0.03, 0, 0, 7); g.ellipse(cx + w * 0.006, h * 0.21, w * 0.012, h * 0.019, 0, 0, 7); g.fill();
  // Pupitre et micro
  g.fillStyle = '#241a14'; g.fillRect(cx - w * 0.055, h * 0.52, w * 0.11, h * 0.32); g.strokeStyle = '#a58a60'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + w * 0.02, h * 0.52); g.lineTo(cx + w * 0.012, h * 0.37); g.stroke();
  // Public
  g.fillStyle = '#080606'; for (let i = 0; i < 17; i++) { const x = (i + 0.5) * (w / 17) + rand(-8, 8), y = h * rand(0.83, 0.88); g.beginPath(); g.ellipse(x, y, w * 0.021, h * 0.045, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y + h * 0.1, w * 0.043, h * 0.07, 0, 0, 7); g.fill(); }
  g.filter = 'none';
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() > 0.5 ? 255 : 0},${Math.random() > 0.5 ? 235 : 0},200,.055)`; g.fillRect(rand(0, w), rand(0, h), 2, 2); }
  g.font = `bold ${w * 0.05}px ${TYPED}`; g.textAlign = 'right'; g.fillStyle = '#ff9a3c'; g.shadowColor = '#ff5a00'; g.shadowBlur = 10; g.fillText(p.lines[1], w - b * 2, h - b * 4.6);
  g.restore();
  g.font = `${w * 0.045}px ${HAND}`; g.fillStyle = '#2a2430'; g.textAlign = 'right'; g.fillText(`${p.heading} - ${p.lines[0]}`, w - b * 1.4, h - b * 1.3);
  return c;
}

const paperMaterial = (c: HTMLCanvasElement) => new THREE.MeshStandardMaterial({ map: toTexture(c), roughness: 0.88, metalness: 0, envMapIntensity: 0.6 });

/** Feuille légèrement gondolée, face vers +Z, éventuellement imprimée au dos. */
export function createSheet(front: PaperData, back: PaperData | undefined, w: number, h: number): THREE.Group {
  const group = new THREE.Group();
  const curl = (g: THREE.PlaneGeometry, side: number) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w, y = p.getY(i) / h; p.setZ(i, side * (0.004 * Math.abs(x * 2) ** 2.4 * w * 5 + 0.0025 * Math.sin(y * 7) * w * 2) + 0.0004); }
    g.computeVertexNormals();
    return g;
  };
  const f = new THREE.Mesh(curl(new THREE.PlaneGeometry(w, h, 12, 12), 1), paperMaterial(drawPaper(front, w, h)));
  const backCanvas = back ? drawPaper(back, w, h) : blank(w, h);
  const b = new THREE.Mesh(curl(new THREE.PlaneGeometry(w, h, 12, 12), -1), paperMaterial(backCanvas));
  b.rotation.y = Math.PI;
  for (const m of [f, b]) { m.receiveShadow = m.castShadow = true; group.add(m); }
  return group;
}
function blank(w: number, h: number): HTMLCanvasElement { const k = 512 / Math.max(w, h); const [c, g] = canvas(w * k, h * k); agedPaper(g, w * k, h * k, [205, 188, 154]); return c; }

export function screenTexture(s: ScreenData): THREE.CanvasTexture {
  const [c, g] = canvas(1024, 700);
  g.fillStyle = '#04100c'; g.fillRect(0, 0, 1024, 700);
  g.fillStyle = '#0c3a2a'; g.fillRect(0, 0, 1024, 86);
  g.textBaseline = 'middle'; g.fillStyle = '#b8ffdc'; g.font = `${fit(g, [s.title], TYPED, 48, 940)}px ${TYPED}`; g.textAlign = 'right'; g.fillText(s.title, 982, 44);
  const size = fit(g, s.lines, TYPED, 50, 930);
  s.lines.forEach((l, i) => {
    const y = 160 + i * 84;
    if (i === s.highlight) { g.fillStyle = 'rgba(255,170,60,.16)'; g.fillRect(24, y - 38, 976, 72); g.fillStyle = '#ffc070'; } else g.fillStyle = '#7fdcae';
    g.font = `${size}px ${TYPED}`; g.fillText(l, 982, y);
  });
  g.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 0; y < 700; y += 4) g.fillRect(0, y, 1024, 1.6);
  return toTexture(c);
}

/** Terminal de contrôle : boîtier métallique et écran lumineux, face vers +Z. */
export function createTerminal(s: ScreenData): THREE.Group {
  const g = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.42, metalness: 0.55 });
  g.add(block(0.36, 0.26, 0.035, shell, { bevel: 0.01 }));
  const t = screenTexture(s);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.325, 0.222), new THREE.MeshStandardMaterial({ color: 0x050505, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.95, roughness: 0.6, envMapIntensity: 0.2 }));
  screen.position.z = 0.0182;
  g.add(screen);
  return g;
}
