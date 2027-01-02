import type { PortraitData } from '../data/types';

const grey = (v: number) => { const n = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${n},${n},${n})`; };

/**
 * Portrait façon photo de police : une seule source de lumière à gauche, moitié
 * droite du visage dans l'ombre, contours fondus, grain argentique.
 */
export function portraitSVG(id: string, p: PortraitData, tone: string): string {
  const u = `p-${id}`, f = p.feminine;
  const jw = (f ? 44 : 50) + p.jaw * 9, chin = (f ? 231 : 238) + p.jaw * 4, cw = (f ? 13 : 19) + p.jaw * 13;
  const cx = 150, hairC = 0.05 + p.hairTone * 0.62, top = 92;
  const face = `M${cx - 53} 150 C${cx - 56} ${top + 14} ${cx - 34} ${top} ${cx} ${top} C${cx + 34} ${top} ${cx + 56} ${top + 14} ${cx + 53} 150 C${cx + 53} 176 ${cx + jw} 192 ${cx + jw - 7} 208 C${cx + jw - 16} 226 ${cx + cw + 6} ${chin} ${cx} ${chin + 1} C${cx - cw - 6} ${chin} ${cx - jw + 16} 226 ${cx - jw + 7} 208 C${cx - jw} 192 ${cx - 53} 176 ${cx - 53} 150Z`;
  const eye = (x: number, dark: number) => `
    <g transform="translate(${x} 157)">
      <path d="M-13 1 Q-3 ${f ? -9 : -7} 13 0 Q2 6 -13 1Z" fill="${grey(0.74 - dark * 0.45)}"/>
      <circle r="5.1" cy="-1" fill="${grey(0.16)}"/><circle r="2.3" cy="-1" fill="#000"/><circle r="1.4" cx="-2" cy="-3" fill="${grey(1 - dark * 0.35)}"/>
      <path d="M-14 1 Q-3 ${f ? -11 : -8.5} 14 0" fill="none" stroke="#050505" stroke-width="${f ? 3 : 2.2}" stroke-linecap="round"/>
      <path d="M-13 -5 Q-2 -14 13 -6" fill="none" stroke="${grey(0.2)}" stroke-width="1.3" opacity=".6"/>
      <path d="M-11 5 Q1 10 12 4" fill="none" stroke="${grey(0.22)}" stroke-width="${1 + p.age * 1.6}" opacity="${0.25 + p.age * 0.5}" filter="url(#${u}s)"/>
    </g>`;
  const brow = (s: number) => `<path d="M${cx + s * 11} ${143 + (f ? 0 : 2)} Q${cx + s * 26} ${f ? 133 : 136} ${cx + s * 41} ${144}" fill="none" stroke="${grey(Math.min(0.42, hairC))}" stroke-width="${f ? 3 : 5.6}" stroke-linecap="round" opacity=".92"/>`;
  const strands = (n: number, path: (t: number) => string, w = 1.1) => Array.from({ length: n }, (_, i) => `<path d="${path(i / (n - 1))}" fill="none" stroke="${grey(hairC + (i % 3 ? 0.13 : -0.04) + (i / n < 0.42 ? 0.16 : -0.03))}" stroke-width="${w}" opacity=".6"/>`).join('');
  const cap = `M${cx - 57} 158 C${cx - 68} 88 ${cx - 38} 62 ${cx} 62 C${cx + 40} 62 ${cx + 68} 88 ${cx + 57} 158`;
  const hairs: Record<PortraitData['hair'], [string, string]> = {
    court: ['', `<path d="${cap} C${cx + 54} 134 ${cx + 48} 121 ${cx + 40} 114 C${cx + 14} 121 ${cx - 16} 104 ${cx - 40} 117 C${cx - 50} 126 ${cx - 53} 140 ${cx - 57} 158Z" fill="${grey(hairC)}"/>${strands(26, (t) => `M${cx - 48 + t * 96} ${116 - Math.sin(t * 3.14) * 6} Q${cx - 56 + t * 104} ${88 - Math.sin(t * 3.14) * 14} ${cx - 36 + t * 80} ${76 - Math.sin(t * 3.14) * 10}`)}`],
    gomine: ['', `<path d="${cap} C${cx + 56} 132 ${cx + 52} 112 ${cx + 38} 103 C${cx + 8} 90 ${cx - 14} 92 ${cx - 30} 106 C${cx - 48} 116 ${cx - 53} 136 ${cx - 57} 158Z" fill="${grey(hairC)}"/>${strands(24, (t) => `M${cx - 32 + t * 74} ${106 - Math.sin(t * 3) * 10} C${cx - 36 + t * 84} ${82 - t * 5} ${cx + t * 58} ${66 + t * 10} ${cx + 28 + t * 30} ${78 + t * 34}`, 1.4)}<path d="M${cx - 34} 88 Q${cx - 10} 70 ${cx + 20} 74" stroke="${grey(hairC + 0.42)}" stroke-width="5" fill="none" opacity=".5" filter="url(#${u}s)"/>`],
    degarni: ['', `<path d="M${cx - 56} 168 C${cx - 64} 134 ${cx - 58} 112 ${cx - 46} 104 C${cx - 50} 124 ${cx - 50} 140 ${cx - 52} 166Z M${cx + 56} 168 C${cx + 64} 134 ${cx + 58} 112 ${cx + 46} 104 C${cx + 50} 124 ${cx + 50} 140 ${cx + 52} 166Z" fill="${grey(hairC)}"/><path d="M${cx - 46} 104 C${cx - 32} 84 ${cx + 32} 84 ${cx + 46} 104" stroke="${grey(hairC)}" stroke-width="3" fill="none" opacity=".35" filter="url(#${u}s)"/>`],
    chignon: [`<ellipse cx="${cx + 4}" cy="60" rx="29" ry="24" fill="${grey(hairC * 0.8)}"/>`, `<path d="${cap} C${cx + 54} 130 ${cx + 44} 110 ${cx + 2} 98 C${cx - 40} 108 ${cx - 54} 130 ${cx - 57} 158Z" fill="${grey(hairC)}"/>${strands(30, (t) => `M${cx - 55 + t * 110} ${144 - Math.sin(t * 3.14) * 42} Q${cx - 44 + t * 90} ${100 - Math.sin(t * 3.14) * 26} ${cx - 10 + t * 24} 66`)}`],
    long: [`<path d="M${cx - 60} 118 C${cx - 82} 190 ${cx - 76} 262 ${cx - 90} 312 L${cx + 90} 312 C${cx + 76} 262 ${cx + 82} 190 ${cx + 60} 118Z" fill="${grey(hairC * 0.72)}"/>`, `<path d="M${cx - 50} 236 C${cx - 74} 170 ${cx - 74} 66 ${cx} 62 C${cx + 74} 66 ${cx + 74} 170 ${cx + 50} 236 C${cx + 57} 180 ${cx + 56} 128 ${cx - 8} 94 C${cx - 46} 112 ${cx - 56} 160 ${cx - 50} 236Z" fill="${grey(hairC)}"/>${strands(16, (t) => `M${cx - 10 - t * 6} ${92 - t * 22} C${cx - 48 - t * 10} ${108 - t * 20} ${cx - 58 - t * 12} 160 ${cx - 50 - t * 22} 262`)}${strands(16, (t) => `M${cx - 6 + t * 8} ${92 - t * 22} C${cx + 46 + t * 12} ${108 - t * 20} ${cx + 57 + t * 12} 160 ${cx + 51 + t * 22} 262`)}`],
    carre: [`<path d="M${cx - 58} 110 C${cx - 74} 160 ${cx - 70} 214 ${cx - 64} 232 L${cx + 64} 232 C${cx + 70} 214 ${cx + 74} 160 ${cx + 58} 110Z" fill="${grey(hairC * 0.74)}"/>`, `<path d="M${cx - 49} 226 C${cx - 78} 214 ${cx - 78} 66 ${cx} 62 C${cx + 78} 66 ${cx + 78} 214 ${cx + 49} 226 C${cx + 58} 180 ${cx + 55} 130 ${cx + 40} 118 C${cx + 14} 124 ${cx - 14} 124 ${cx - 40} 118 C${cx - 55} 130 ${cx - 58} 180 ${cx - 49} 226Z" fill="${grey(hairC)}"/>${strands(34, (t) => `M${cx - 62 + t * 124} ${206 - Math.sin(t * 3.14) * 88} C${cx - 68 + t * 136} ${140 - Math.sin(t * 3.14) * 40} ${cx - 40 + t * 80} 84 ${cx - 6 + t * 12} 64`)}`],
  };
  const [hairBack, hairFront] = hairs[p.hair];
  const body = `M18 384 C20 322 52 300 ${cx - 34} 284 L${cx + 34} 284 C248 300 280 322 282 384Z`;
  const cloth = { costume: 0.13, robe: 0.1, blouse: 0.62, uniforme: 0.2, col: 0.42 }[p.outfit];
  const outfits: Record<PortraitData['outfit'], string> = {
    costume: `<path d="M${cx - 29} 280 L${cx} 344 L${cx + 29} 280 L${cx + 20} 268 L${cx - 20} 268Z" fill="${grey(0.78)}"/>${f ? '' : `<path d="M${cx - 8} 300 L${cx + 8} 300 L${cx + 12} 384 L${cx - 12} 384Z M${cx - 11} 288 L${cx + 11} 288 L${cx + 7} 303 L${cx - 7} 303Z" fill="${grey(0.09)}"/>`}<path d="M${cx - 34} 276 L${cx - 66} 312 L${cx - 44} 322 L${cx - 4} 384 L${cx - 30} 384 L18 384 L40 318Z" fill="${grey(0.2)}"/><path d="M${cx + 34} 276 L${cx + 66} 312 L${cx + 44} 322 L${cx + 4} 384 L282 384 L260 318Z" fill="${grey(0.07)}"/>`,
    robe: `<path d="M${cx - 40} 288 Q${cx} 340 ${cx + 40} 288 L${cx + 22} 266 L${cx - 22} 266Z" fill="${grey(0.6)}"/>${Array.from({ length: 13 }, (_, i) => { const t = i / 12, x = cx - 34 + t * 68; return `<circle cx="${x}" cy="${290 + Math.sin(t * 3.14) * 24}" r="3.6" fill="${grey(0.92 - t * 0.5)}"/>`; }).join('')}`,
    blouse: `<path d="M${cx - 30} 278 L${cx} 326 L${cx + 30} 278 L${cx + 20} 266 L${cx - 20} 266Z" fill="${grey(0.16)}"/><path d="M${cx - 32} 274 L${cx - 60} 306 L${cx - 8} 366 L${cx} 326Z" fill="${grey(0.76)}"/><path d="M${cx + 32} 274 L${cx + 60} 306 L${cx + 8} 366 L${cx} 326Z" fill="${grey(0.34)}"/>`,
    uniforme: `<path d="M${cx - 34} 272 L${cx - 46} 296 L${cx - 5} 310 L${cx} 296 L${cx + 5} 310 L${cx + 46} 296 L${cx + 34} 272 L${cx} 292Z" fill="${grey(0.3)}"/><path d="M${cx} 306 V384" stroke="#000" stroke-width="2"/><circle cx="${cx + 7}" cy="330" r="3" fill="${grey(0.6)}"/><circle cx="${cx + 7}" cy="358" r="3" fill="${grey(0.6)}"/><path d="M64 330 h42 v26 h-42z" fill="${grey(0.26)}" stroke="${grey(0.42)}"/><path d="M196 322 l12 -5 l12 5 v12 q0 9 -12 14 q-12 -5 -12 -14z" fill="${grey(0.62)}"/>`,
    col: `<path d="M${cx - 26} 272 L${cx - 42} 300 L${cx - 4} 318 L${cx} 296 L${cx + 4} 318 L${cx + 42} 300 L${cx + 26} 272 L${cx} 294Z" fill="${grey(0.82)}"/><path d="M${cx} 316 V384" stroke="${grey(0.16)}" stroke-width="1.6"/><circle cx="${cx + 5}" cy="342" r="2.6" fill="${grey(0.75)}"/><circle cx="${cx + 5}" cy="368" r="2.6" fill="${grey(0.75)}"/>`,
  };
  const beard = p.beard === 'barbe'
    ? `<path d="M${cx - jw + 3} 186 C${cx - 38} 204 ${cx - 28} 196 ${cx - 18} 197 Q${cx} 189 ${cx + 18} 197 C${cx + 28} 196 ${cx + 38} 204 ${cx + jw - 3} 186 C${cx + jw} 226 ${cx + cw + 10} ${chin + 10} ${cx} ${chin + 11} C${cx - cw - 10} ${chin + 10} ${cx - jw} 226 ${cx - jw + 3} 186Z" fill="${grey(hairC * 0.8)}" opacity=".5" filter="url(#${u}s)"/>${Array.from({ length: 150 }, (_, i) => { const t = (i * 0.618) % 1, a = Math.PI * (0.04 + t * 0.92), k = 0.62 + ((i * 0.377) % 1) * 0.42, x = cx - Math.cos(a) * jw * k, y = 199 + Math.sin(a) * (chin - 196) * k; return y < 224 && Math.abs(x - cx) < 23 && y > 206 ? '' : `<path d="M${x} ${y} q${(x - cx) * 0.05} 5 ${(x - cx) * 0.02} 10" stroke="${grey(hairC * (i % 4 ? 0.55 : 1.5))}" stroke-width="1.5" fill="none" opacity=".8"/>`; }).join('')}<path d="M${cx - 24} 206 Q${cx} 196 ${cx + 24} 206" stroke="${grey(hairC * 0.6)}" stroke-width="6" fill="none" opacity=".75" filter="url(#${u}x)"/>`
    : p.beard === 'moustache' ? `<path d="M${cx - 27} 208 Q${cx - 14} 193 ${cx} 197 Q${cx + 14} 193 ${cx + 27} 208 Q${cx + 12} 204 ${cx} 204 Q${cx - 12} 204 ${cx - 27} 208Z" fill="${grey(hairC)}" filter="url(#${u}x)"/>` : '';
  const wrinkles = p.age > 0.35 ? `<g fill="none" stroke="${grey(0.14)}" opacity="${p.age * 0.55}" filter="url(#${u}x)" stroke-width="2"><path d="M${cx - 30} 118 Q${cx} 112 ${cx + 28} 118"/><path d="M${cx - 26} 127 Q${cx} 122 ${cx + 24} 127"/><path d="M${cx - 18} 186 Q${cx - 31} 197 ${cx - 31} 211"/><path d="M${cx + 18} 186 Q${cx + 31} 197 ${cx + 31} 211"/><path d="M${cx - 45} 160 l-7 -4 M${cx - 45} 164 l-7 3"/></g>` : '';
  const glasses = p.glasses ? `<g fill="rgba(255,255,255,.07)" stroke="#060606" stroke-width="3"><rect x="${cx - 45}" y="143" width="38" height="29" rx="12"/><rect x="${cx + 7}" y="143" width="38" height="29" rx="12"/><path d="M${cx - 7} 154 Q${cx} 149 ${cx + 7} 154 M${cx - 45} 152 L${cx - 55} 149 M${cx + 45} 152 L${cx + 55} 149" fill="none"/></g><path d="M${cx - 40} 165 L${cx - 24} 146 L${cx - 16} 146 L${cx - 33} 168Z" fill="#fff" opacity=".2"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 380" preserveAspectRatio="xMidYMid slice" role="img">
  <defs>
    <linearGradient id="${u}k" x1="0" x2="1"><stop offset="0" stop-color="${grey(0.6)}"/><stop offset=".2" stop-color="${grey(0.86)}"/><stop offset=".47" stop-color="${grey(0.62)}"/><stop offset=".64" stop-color="${grey(0.27)}"/><stop offset="1" stop-color="${grey(0.09)}"/></linearGradient>
    <linearGradient id="${u}b" x1="0" x2="1"><stop offset="0" stop-color="${grey(cloth + 0.13)}"/><stop offset=".55" stop-color="${grey(cloth * 0.7)}"/><stop offset="1" stop-color="${grey(cloth * 0.22)}"/></linearGradient>
    <radialGradient id="${u}g" cx=".78" cy=".34" r=".85"><stop offset="0" stop-color="${grey(0.42)}"/><stop offset=".5" stop-color="${grey(0.19)}"/><stop offset="1" stop-color="${grey(0.05)}"/></radialGradient>
    <linearGradient id="${u}n" x1="0" x2="1"><stop offset=".42" stop-color="#000" stop-opacity="0"/><stop offset=".78" stop-color="#000" stop-opacity=".62"/></linearGradient>
    <filter id="${u}s" x="-2" y="-2" width="5" height="5"><feGaussianBlur stdDeviation="3.2"/></filter><filter id="${u}m" x="-2" y="-2" width="5" height="5"><feGaussianBlur stdDeviation="6"/></filter><filter id="${u}x" x="-2" y="-2" width="5" height="5"><feGaussianBlur stdDeviation="1.1"/></filter><filter id="${u}o"><feGaussianBlur stdDeviation=".55"/></filter>
    <filter id="${u}t" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="${id.length * 7}"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  1.5 0 0 0 -.52"/></filter>
    <clipPath id="${u}c"><path d="${face}"/></clipPath>
  </defs>
  <rect width="300" height="380" fill="url(#${u}g)"/>
  <g filter="url(#${u}o)" transform="rotate(${p.tilt ?? 0} 150 260)">
    <g transform="translate(-19.5 -14) scale(1.13)">${hairBack}</g>
    <g transform="translate(0 -6)"><path d="M${cx - 31} 212 L${cx - 35} 290 Q${cx} 322 ${cx + 35} 290 L${cx + 31} 212Z" fill="url(#${u}k)"/>
    <path d="M${cx - 34} 226 Q${cx} 262 ${cx + 40} 220 L${cx + 38} 300 L${cx + 4} 300 Q${cx - 10} 262 ${cx - 34} 246Z" fill="#000" opacity=".62" filter="url(#${u}m)"/>
    <path d="${body}" fill="url(#${u}b)"/>${outfits[p.outfit]}</g>
    <g transform="translate(-19.5 -14) scale(1.13)"><ellipse cx="${cx - 55}" cy="166" rx="8" ry="16" fill="${grey(0.62)}"/><ellipse cx="${cx + 55}" cy="166" rx="8" ry="16" fill="${grey(0.1)}"/>
    <path d="${face}" fill="url(#${u}k)"/>
    <g clip-path="url(#${u}c)">
      <ellipse cx="${cx - 26}" cy="153" rx="22" ry="13" fill="#000" opacity="${0.3 + p.age * 0.12}" filter="url(#${u}s)"/><ellipse cx="${cx + 26}" cy="153" rx="25" ry="16" fill="#000" opacity=".62" filter="url(#${u}s)"/>
      <path d="M${cx + 2} 146 L${cx + 4} 184 L${cx + 17} 190 L${cx + 46} 240 L${cx + 70} 150Z" fill="#000" opacity=".34" filter="url(#${u}m)"/>
      <path d="M${cx - 52} 178 Q${cx - 34} 192 ${cx - 28} 216 L${cx - 52} 226Z" fill="#000" opacity="${0.16 + p.age * 0.22}" filter="url(#${u}m)"/>
      <ellipse cx="${cx - 29}" cy="177" rx="14" ry="8" fill="#fff" opacity=".2" filter="url(#${u}m)"/><ellipse cx="${cx - 14}" cy="117" rx="22" ry="12" fill="#fff" opacity=".17" filter="url(#${u}m)"/>
      <path d="M${cx - 3} 146 Q${cx - 7} 172 ${cx - 5} 184" stroke="#fff" stroke-width="5" opacity=".34" fill="none" filter="url(#${u}s)"/>
      <path d="M${cx + 5} 150 Q${cx + 4} 172 ${cx + 13} 187" stroke="#000" stroke-width="6" opacity=".5" fill="none" filter="url(#${u}s)"/>
      <path d="M${cx - 13} 187 Q${cx - 6} 194 ${cx} 191 Q${cx + 7} 194 ${cx + 13} 186" fill="none" stroke="#050505" stroke-width="2.4" opacity=".7" filter="url(#${u}x)"/>
      <ellipse cx="${cx + 2}" cy="198" rx="17" ry="5" fill="#000" opacity=".34" filter="url(#${u}s)"/>
      ${eye(cx - 26, 0)}${eye(cx + 26, 1)}${brow(-1)}${brow(1)}${wrinkles}
      <path d="M${cx - 21} 212 Q${cx - 7} ${f ? 204 : 207} ${cx} 209 Q${cx + 7} ${f ? 204 : 207} ${cx + 21} 212 Q${cx} ${f ? 224 : 219} ${cx - 21} 212Z" fill="${grey(f ? 0.17 : 0.3)}"/><path d="M${cx - 21} 212 Q${cx} 215 ${cx + 21} 211" stroke="#000" stroke-width="1.8" fill="none" opacity=".8"/><path d="M${cx - 9} 218 Q${cx - 3} 220 ${cx + 3} 218" stroke="#fff" stroke-width="2" opacity=".25" fill="none" filter="url(#${u}x)"/>
      <ellipse cx="${cx}" cy="225" rx="13" ry="4" fill="#000" opacity=".3" filter="url(#${u}s)"/>${beard}
      <path d="M${cx - 55} 128 Q${cx} 92 ${cx + 55} 128 L${cx + 55} 84 L${cx - 55} 84Z" fill="#000" opacity="${p.hair === 'degarni' ? 0.05 : 0.42}" filter="url(#${u}s)"/>
    </g>
    ${hairFront}${glasses}</g>
    <rect x="0" y="0" width="300" height="384" fill="url(#${u}n)"/>
  </g>
  <rect width="300" height="380" filter="url(#${u}t)" opacity=".34" style="mix-blend-mode:overlay"/>
  <rect width="300" height="380" fill="${tone}" style="mix-blend-mode:multiply"/>
</svg>`;
}
