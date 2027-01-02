import * as THREE from 'three';
import gsap from 'gsap';
import { model, pbr } from '../engine/Assets';
import { at, block, cylinder } from '../engine/geometry';
import { canvas, toTexture } from '../engine/paper';
import type { OpenAnimation } from '../search/Container';
import { M } from './props';

export const ROOM = { w: 8, d: 7, h: 3.3, t: 0.16 };

export interface Hole { x: number; y: number; w: number; h: number }
/** Mur vertical dans le plan XY, percé d'une ouverture éventuelle. */
export function wall(len: number, h: number, mat: THREE.Material, uv: number, hole?: Hole, t = ROOM.t): THREE.Group {
  const g = new THREE.Group();
  const add = (x0: number, x1: number, y0: number, y1: number) => { if (x1 - x0 > 0.005 && y1 - y0 > 0.005) { const b = block(x1 - x0, y1 - y0, t, mat, { bevel: 0.003, uv }); const a = b.geometry.attributes.uv; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) + cx / uv, a.getY(i) + cy / uv); g.add(at(b, cx, cy, 0)); } };
  const L = len / 2;
  if (!hole) add(-L, L, 0, h);
  else { const l = hole.x - hole.w / 2, r = hole.x + hole.w / 2, b = hole.y, u = hole.y + hole.h; add(-L, l, 0, h); add(r, L, 0, h); add(l, r, 0, b); add(l, r, u, h); }
  return g;
}

export interface ShellDef { floor: THREE.Material; floorUV: number; wall: THREE.Material; wallUV: number; trim: THREE.Material; back?: Hole; left?: Hole; right?: Hole; dado?: { mat: THREE.Material; h: number; uv: number } }
/** Sol, quatre murs, plinthes, corniches et soubassement. */
export function shell(d: ShellDef): THREE.Group {
  const g = new THREE.Group(), { w, d: dp, h, t } = ROOM;
  g.add(at(block(w + t * 2, 0.12, dp + t * 2, d.floor, { uv: d.floorUV, bevel: 0.003 }), 0, -0.06, 0));
  const sides: [Hole | undefined, number, number, number, number][] = [[d.back, w + t * 2, 0, -dp / 2 - t / 2, 0], [undefined, w + t * 2, 0, dp / 2 + t / 2, Math.PI], [d.left, dp, -w / 2 - t / 2, 0, Math.PI / 2], [d.right, dp, w / 2 + t / 2, 0, -Math.PI / 2]];
  for (const [hole, len, x, z, ry] of sides) {
    const s = at(new THREE.Group(), x, 0, z, ry);
    s.add(wall(len, h, d.wall, d.wallUV, hole));
    const strip = (y: number, sh: number, depth: number, mat: THREE.Material, uv = 1.2) => {
      const parts: [number, number][] = hole && y - sh / 2 < hole.y + hole.h && y + sh / 2 > hole.y + 0.02 ? [[-len / 2, hole.x - hole.w / 2 - 0.02], [hole.x + hole.w / 2 + 0.02, len / 2]] : [[-len / 2, len / 2]];
      for (const [a, b] of parts) if (b - a > 0.03) s.add(at(block(b - a, sh, depth, mat, { bevel: 0.008, uv, turn: false }), (a + b) / 2, y, t / 2 + depth / 2 - 0.004));
    };
    if (d.dado) { strip(d.dado.h / 2, d.dado.h, 0.025, d.dado.mat, d.dado.uv); strip(d.dado.h + 0.02, 0.05, 0.055, d.trim); }
    strip(0.07, 0.14, 0.045, d.trim); strip(h - 0.05, 0.1, 0.09, d.trim); strip(h - 0.13, 0.04, 0.05, d.trim);
    g.add(s);
  }
  return g;
}

/** Suspend une partie à une charnière calculée depuis sa boîte englobante. */
export function hinge(part: THREE.Object3D, edge: 'back' | 'front' | 'left' | 'right', angle: number, onMove: () => void): OpenAnimation {
  const parent = part.parent!;
  parent.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(part, true), c = box.getCenter(new THREE.Vector3());
  const p = edge === 'back' ? new THREE.Vector3(c.x, box.min.y, box.min.z) : edge === 'front' ? new THREE.Vector3(c.x, box.min.y, box.max.z) : new THREE.Vector3(edge === 'left' ? box.min.x : box.max.x, c.y, c.z);
  const pivot = new THREE.Group();
  parent.add(pivot);
  pivot.position.copy(parent.worldToLocal(p));
  pivot.updateMatrixWorld();
  pivot.attach(part);
  const axis = edge === 'back' || edge === 'front' ? 'x' : 'y', sign = edge === 'back' || edge === 'right' ? -1 : 1;
  return (open) => { gsap.to(pivot.rotation, { [axis]: open ? angle * sign : 0, duration: 1, ease: 'power2.inOut', onUpdate: onMove }); };
}
export function slide(part: THREE.Object3D, axis: 'x' | 'y' | 'z', distance: number, onMove: () => void): OpenAnimation {
  const start = part.position[axis];
  return (open) => { gsap.to(part.position, { [axis]: start + (open ? distance : 0), duration: 0.9, ease: 'power2.inOut', onUpdate: onMove }); };
}

/** Coffret en bois à couvercle articulé. L'origine est au fond, au centre. */
export function woodBox(w: number, h: number, d: number, mat: THREE.Material): { group: THREE.Group; lid: THREE.Object3D } {
  const g = new THREE.Group(), t = 0.012;
  g.add(at(block(w, t, d, mat, { uv: 0.6 }), 0, t / 2, 0), at(block(w, h, t, mat, { uv: 0.6, bevel: 0.003 }), 0, h / 2, d / 2 - t / 2), at(block(w, h, t, mat, { uv: 0.6, bevel: 0.003 }), 0, h / 2, -d / 2 + t / 2), at(block(t, h, d, mat, { uv: 0.6, bevel: 0.003 }), w / 2 - t / 2, h / 2, 0), at(block(t, h, d, mat, { uv: 0.6, bevel: 0.003 }), -w / 2 + t / 2, h / 2, 0));
  const lid = new THREE.Group();
  lid.add(at(block(w + 0.012, 0.022, d + 0.012, mat, { uv: 0.6, bevel: 0.006 }), 0, h + 0.011, 0), at(block(0.035, 0.035, 0.006, M.brass, { bevel: 0.002 }), 0, h - 0.004, d / 2 + 0.005));
  g.add(lid);
  return { group: g, lid };
}

/** Tiroir : caisse ouverte vers le haut et façade tournée vers +Z. */
export function drawer(w: number, h: number, d: number, mat: THREE.Material, knob: THREE.Material = M.brass): THREE.Group {
  const g = new THREE.Group(), t = 0.012;
  g.add(at(block(w, h, 0.022, mat, { uv: 0.8, bevel: 0.005 }), 0, 0, d / 2), at(block(w - 0.03, t, d, mat, { uv: 0.8 }), 0, -h / 2 + 0.012, 0), at(block(t, h * 0.75, d, mat, { uv: 0.8 }), -w / 2 + 0.02, -h * 0.08, 0), at(block(t, h * 0.75, d, mat, { uv: 0.8 }), w / 2 - 0.02, -h * 0.08, 0), at(block(w - 0.03, h * 0.75, t, mat, { uv: 0.8 }), 0, -h * 0.08, -d / 2));
  for (const x of w > 0.4 ? [-w * 0.28, w * 0.28] : [0]) { const k = cylinder(0.014, 0.009, 0.022, knob, 24); k.rotation.x = Math.PI / 2; g.add(at(new THREE.Group().add(k), x, 0, d / 2 + 0.02)); }
  return g;
}

/** Silhouette à la craie : suggère la victime sans la montrer. */
export function chalkOutline(): THREE.Mesh {
  const [c, g] = canvas(1024, 1024);
  g.lineCap = g.lineJoin = 'round';
  const pts: [number, number][] = [[500, 110], [560, 130], [580, 190], [560, 245], [640, 290], [760, 250], [860, 170], [895, 205], [800, 330], [660, 395], [640, 520], [700, 660], [770, 830], [715, 860], [610, 710], [545, 610], [500, 720], [400, 890], [345, 860], [420, 680], [430, 510], [425, 400], [330, 450], [245, 590], [195, 565], [270, 390], [410, 290], [455, 250], [430, 190], [448, 132]];
  for (let k = 0; k < 9; k++) {
    g.strokeStyle = `rgba(240,238,228,${0.06 + Math.random() * 0.09})`; g.lineWidth = 3 + Math.random() * 7; g.setLineDash([40 + Math.random() * 70, 2 + Math.random() * 7]);
    g.beginPath(); const q = pts.map(([x, y]) => [x + (Math.random() - 0.5) * 9, y + (Math.random() - 0.5) * 9]);
    g.moveTo((q[0][0] + q[q.length - 1][0]) / 2, (q[0][1] + q[q.length - 1][1]) / 2);
    q.forEach((p, i) => { const n = q[(i + 1) % q.length]; g.quadraticCurveTo(p[0], p[1], (p[0] + n[0]) / 2, (p[1] + n[1]) / 2); }); g.stroke();
  }
  g.globalCompositeOperation = 'destination-out'; // la craie n'accroche pas partout
  for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.8})`; const s = 1 + Math.random() * 4; g.fillRect(Math.random() * 1024, Math.random() * 1024, s, s); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshStandardMaterial({ map: toTexture(c), transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  return m;
}

/** Tapis à motifs, dessiné puis posé sur une trame de tissu réelle. */
export function rug(w: number, d: number, colors: [string, string, string]): THREE.Mesh {
  const [c, g] = canvas(1024, (1024 * d) / w), W = c.width, H = c.height;
  g.fillStyle = colors[0]; g.fillRect(0, 0, W, H);
  const frame = (i: number, col: string, lw: number) => { g.strokeStyle = col; g.lineWidth = lw; g.strokeRect(i, i, W - 2 * i, H - 2 * i); };
  frame(18, colors[1], 10); frame(62, colors[2], 46); frame(62, colors[1], 3); frame(104, colors[1], 7); frame(124, colors[2], 3);
  const motif = (x: number, y: number, r: number, col: string) => { g.globalAlpha = 0.6; g.strokeStyle = col; g.lineWidth = 2.6; for (const q of [1, 0.72, 0.4]) { g.beginPath(); for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8, d = r * q * (k % 4 === 0 ? 1 : k % 2 ? 0.62 : 0.74); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.stroke(); } g.fillStyle = col; g.fillRect(x - r * 0.1, y - r * 0.1, r * 0.2, r * 0.2); };
  for (let x = 62; x < W; x += 50) { motif(x, 62, 20, colors[1]); motif(x, H - 62, 20, colors[1]); }
  for (let y = 112; y < H - 90; y += 50) { motif(62, y, 20, colors[1]); motif(W - 62, y, 20, colors[1]); }
  for (let y = 180, r = 0; y < H - 150; y += 74, r++) for (let x = 190 + (r % 2) * 42; x < W - 160; x += 84) motif(x, y, 30, r % 2 ? colors[2] : colors[1]);
  for (const r of [190, 150, 90, 44]) motif(W / 2, H / 2, r, colors[1]);
  g.globalAlpha = 0.1; for (let y = 0; y < H; y += 3) { g.fillStyle = y % 2 ? '#000' : '#fff'; g.fillRect(0, y, W, 1); }
  const base = pbr('dirty_carpet');
  const m = block(w, 0.014, d, new THREE.MeshStandardMaterial({ map: toTexture(c), normalMap: base.normalMap, roughness: 0.97 }), { bevel: 0.004 });
  const p = m.geometry.attributes.position, uv = m.geometry.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, 0.5 - p.getZ(i) / d);
  return m;
}

let spineMap: THREE.Texture | null = null;
/** Rangée de livres reliés, en une seule passe de rendu. */
export function books(length: number, count: number, maxH: number): THREE.InstancedMesh {
  if (!spineMap) {
    const [c, g] = canvas(256, 512); g.fillStyle = '#b9b4ab'; g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${Math.random() > 0.5 ? 255 : 0},${Math.random() > 0.5 ? 240 : 0},200,.05)`; g.fillRect(Math.random() * 256, Math.random() * 512, 3, 9); }
    g.fillStyle = '#ffd98a'; for (const y of [52, 66, 176, 188, 430, 444]) g.fillRect(0, y, 256, 5); for (let i = 0; i < 3; i++) g.fillRect(56, 96 + i * 24, 144 - i * 26, 8);
    spineMap = toTexture(c);
  }
  const mesh = new THREE.InstancedMesh(block(1, 1, 1, M.black, { bevel: 0.09 }).geometry.clone(), new THREE.MeshStandardMaterial({ map: spineMap, roughness: 0.58 }), count);
  const p = mesh.geometry.attributes.position, uv = mesh.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + 0.5, p.getY(i) + 0.5);
  const o = new THREE.Object3D(), col = new THREE.Color(), palette = [0x4a1a12, 0x1f2f22, 0x1d2536, 0x5a3a18, 0x2b1a14, 0x6b5a3a, 0x3a1020, 0x23201c];
  let x = -length / 2;
  for (let i = 0; i < count; i++) {
    const w = (length / count) * (0.7 + Math.random() * 0.5), h = maxH * (0.72 + Math.random() * 0.26), d = 0.17 + Math.random() * 0.05;
    o.scale.set(w * 0.96, h, d); o.position.set(x + w / 2, h / 2, (Math.random() - 0.5) * 0.02 - (0.22 - d) / 2); o.rotation.z = Math.random() > 0.93 ? 0.09 : 0; o.updateMatrix();
    mesh.setMatrixAt(i, x + w < length / 2 + 0.01 ? o.matrix : new THREE.Matrix4().makeScale(0, 0, 0)); mesh.setColorAt(i, col.set(palette[Math.floor(Math.random() * palette.length)]).multiplyScalar(0.8 + Math.random() * 0.6)); x += w;
  }
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Bibliothèque en bois sombre, remplie de livres. */
export function bookcase(w: number, h: number, mat: THREE.Material): THREE.Group {
  const g = new THREE.Group(), d = 0.34, n = 5, step = (h - 0.32) / n;
  g.add(at(block(w, h, 0.02, mat), 0, h / 2, -d / 2), at(block(0.05, h, d, mat, { turn: true }), -w / 2, h / 2, 0), at(block(0.05, h, d, mat, { turn: true }), w / 2, h / 2, 0), at(block(w + 0.14, 0.07, d + 0.08, mat, { bevel: 0.02 }), 0, h, 0.01), at(block(w + 0.08, 0.05, d + 0.04, mat, { bevel: 0.015 }), 0, h - 0.06, 0.01), at(block(w + 0.08, 0.16, d + 0.04, mat, { bevel: 0.015 }), 0, 0.08, 0.01));
  for (let i = 0; i < n; i++) { const y = 0.18 + i * step; g.add(at(block(w - 0.04, 0.026, d - 0.02, mat), 0, y, 0), at(books(w - 0.12, Math.round((w - 0.12) / 0.043), step - 0.07), 0, y + 0.013, 0.03)); }
  return g;
}

/** Lampe suspendue industrielle, avec ampoule visible. */
export function hangingLamp(color: number): THREE.Group {
  const g = new THREE.Group(), l = model('hanging_industrial_lamp', { height: 1.7 });
  l.traverse((n) => { n.castShadow = false; }); // sinon la lampe masquerait sa propre lumière
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: 9 }));
  bulb.position.y = 0.1; bulb.name = 'ampoule';
  const cable = cylinder(0.012, 0.012, 5, M.black, 8); cable.position.y = 4.1;
  g.add(l, bulb, cable);
  return g;
}

/** Tissu drapé (rideau) avec plis verticaux. */
export function curtain(w: number, h: number, mat: THREE.Material): THREE.Mesh {
  const g = new THREE.PlaneGeometry(w, h, 70, 10), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w, y = p.getY(i) / h + 0.5; p.setZ(i, Math.sin(x * 44 + Math.sin(y * 3) * 0.6) * 0.035 * (1.15 - y * 0.35) + Math.sin(x * 17) * 0.02); p.setX(i, p.getX(i) * (1 - 0.1 * Math.sin(y * Math.PI))); uv.setXY(i, x * w * 2.6, y * h); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true;
  return m;
}
