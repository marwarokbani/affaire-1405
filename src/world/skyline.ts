import type { CanvasTexture } from 'three';
import { canvas, toTexture } from '../engine/paper';

/** Ville de nuit vue d'une tour : trois plans d'immeubles, brume et rues lumineuses. */
export function skyline(): CanvasTexture {
  const W = 2048, H = 770, [c, g] = canvas(W, H), r = Math.random;
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0a1424'); sky.addColorStop(0.42, '#1f3350'); sky.addColorStop(0.62, '#4a5668'); sky.addColorStop(1, '#141d2a');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.filter = 'blur(22px)';
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(${i % 2 ? '120,140,170' : '8,14,26'},.16)`; g.beginPath(); g.ellipse(r() * W, r() * H * 0.42, 90 + r() * 260, 14 + r() * 34, 0, 0, 7); g.fill(); }
  g.filter = 'none';
  const layers = [{ n: 46, base: 0.5, v: 0.17, w: 40, col: [48, 62, 84], win: 0.2, s: 4 }, { n: 28, base: 0.56, v: 0.27, w: 78, col: [26, 36, 54], win: 0.32, s: 6 }, { n: 15, base: 0.72, v: 0.34, w: 150, col: [10, 15, 25], win: 0.38, s: 10 }];
  layers.forEach((l, k) => {
    for (let i = 0; i < l.n; i++) {
      const w = l.w * (0.7 + r() * 0.8), x = (i / l.n) * W + (r() - 0.5) * l.w - 20, y = H * (l.base - r() * l.v), f = g.createLinearGradient(0, y, 0, H);
      f.addColorStop(0, `rgb(${l.col.join()})`); f.addColorStop(1, `rgb(${l.col.map((v) => Math.round(v * 1.5 + 14)).join()})`);
      g.fillStyle = f; g.fillRect(x, y, w, H - y);
      if (r() > 0.55) g.fillRect(x + w * 0.2, y - 14 - r() * 20, w * 0.6, 40);
      if (r() > 0.7) { g.fillRect(x + w / 2 - 1, y - 60, 3, 60); g.fillStyle = '#ff4a38'; g.fillRect(x + w / 2 - 3, y - 64, 7, 7); }
      const cool = r() > 0.72;
      for (let wy = y + l.s * 1.5; wy < H; wy += l.s * 2.1) { const floor = r() > 0.9; for (let wx = x + l.s * 0.8; wx < x + w - l.s; wx += l.s * 1.5) if (floor || r() < l.win * 0.5) { const a = 0.35 + r() * 0.65; g.fillStyle = cool ? `rgba(196,220,255,${a * 0.8})` : `rgba(255,${190 + r() * 40},${110 + r() * 50},${a})`; g.fillRect(wx, wy, l.s * 0.85, l.s); } }
    }
    const mist = g.createLinearGradient(0, H * 0.35, 0, H); mist.addColorStop(0, 'rgba(96,120,150,0)'); mist.addColorStop(1, `rgba(110,128,150,${[0.4, 0.26, 0.05][k]})`); g.fillStyle = mist; g.fillRect(0, 0, W, H);
  });
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 44; i++) { const x = r() * W, y = H * (0.8 + r() * 0.2), s = 26 + r() * 60, f = g.createRadialGradient(x, y, 0, x, y, s); f.addColorStop(0, i % 5 ? 'rgba(255,170,80,.5)' : 'rgba(255,70,50,.4)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(x - s, y - s, s * 2, s * 2); }
  return toTexture(c);
}
