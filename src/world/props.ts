import * as THREE from 'three';
import { pbr } from '../engine/Assets';
import { at, block, cylinder, lathe } from '../engine/geometry';
import { canvas, toTexture } from '../engine/paper';

/** Matériaux simples partagés. */
const std = (color: number, roughness: number, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
export const M = {
  brass: std(0xb58a45, 0.3, 1), gold: std(0xe0b25a, 0.22, 1), steel: std(0x9aa1a6, 0.34, 1), darkSteel: std(0x3c4247, 0.36, 1),
  black: std(0x0c0d0e, 0.45, 0.2), rubber: std(0x101112, 0.9), porcelain: std(0xe9e2d4, 0.2), white: std(0xd8d6cf, 0.55), felt: std(0x2a0d12, 0.95),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xdfeef0, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.07, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide }),
};

function key(): THREE.Object3D {
  const g = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0032, 14, 36), M.brass);
  ring.scale.x = 1.25; ring.position.y = 0.074; ring.castShadow = true;
  g.add(ring, at(new THREE.Mesh(new THREE.TorusGeometry(0.0062, 0.002, 10, 24), M.brass), 0, 0.074, 0));
  g.add(at(lathe([[0.0001, 0], [0.0036, 0], [0.0036, 0.05], [0.0058, 0.052], [0.0058, 0.056], [0.004, 0.058], [0.0001, 0.061]], M.brass), 0, 0, 0));
  g.add(at(block(0.015, 0.0042, 0.003, M.brass, { bevel: 0.0005 }), 0.009, 0.004, 0), at(block(0.011, 0.0042, 0.003, M.brass, { bevel: 0.0005 }), 0.007, 0.0115, 0), at(block(0.004, 0.011, 0.003, M.brass, { bevel: 0.0005 }), 0.0145, 0.008, 0));
  return g;
}

function teaGlass(): THREE.Object3D {
  const g = new THREE.Group();
  const glass = lathe([[0.0001, 0.008], [0.024, 0.008], [0.027, 0.014], [0.023, 0.045], [0.026, 0.08], [0.032, 0.104], [0.0308, 0.104], [0.0248, 0.08], [0.0218, 0.045], [0.0255, 0.016], [0.0001, 0.012]], Object.assign(M.glass.clone(), { depthWrite: true, side: THREE.FrontSide, opacity: 0.16, envMapIntensity: 0.9 }));
  glass.castShadow = false; glass.renderOrder = 2;
  const tea = lathe([[0.0001, 0.0125], [0.025, 0.0165], [0.0216, 0.045], [0.0228, 0.058], [0.0001, 0.058]], std(0x7a2f0a, 0.08));
  const residue = new THREE.Mesh(new THREE.TorusGeometry(0.0232, 0.0011, 8, 40), std(0xe8e2cf, 0.95)); residue.rotation.x = Math.PI / 2; residue.position.y = 0.0605;
  g.add(glass, tea, residue, lathe([[0.0001, 0], [0.03, 0], [0.052, 0.009], [0.0525, 0.011], [0.03, 0.0035], [0.0001, 0.0035]], M.porcelain));
  const gold = new THREE.Mesh(new THREE.TorusGeometry(0.0522, 0.0008, 8, 60), M.gold); gold.rotation.x = Math.PI / 2; gold.position.y = 0.0104; g.add(gold);
  for (let i = 0; i < 26; i++) { const a = Math.random() * 6.3, r = 0.03 + Math.random() * 0.014; g.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(0.0006 + Math.random() * 0.0009), std(0xf4efe0, 1)), Math.cos(a) * r, 0.006, Math.sin(a) * r)); }
  return g;
}

function clock(): THREE.Object3D {
  const [c, x] = canvas(1024, 1024); x.translate(512, 512);
  x.fillStyle = '#e8e3d6'; x.beginPath(); x.arc(0, 0, 512, 0, 7); x.fill();
  x.fillStyle = x.strokeStyle = '#1a1816';
  for (let i = 0; i < 60; i++) { x.save(); x.rotate((i * Math.PI) / 30); x.fillRect(i % 5 ? -2 : -7, -470, i % 5 ? 4 : 14, i % 5 ? 22 : 48); x.restore(); }
  x.font = 'bold 92px "Plex Arabic"'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) { const a = (i * Math.PI) / 6; x.fillText(String(i), Math.sin(a) * 360, -Math.cos(a) * 360); }
  const hand = (a: number, l: number, w: number) => { x.save(); x.rotate(a); x.fillRect(-w / 2, -l, w, l + 60); x.restore(); };
  hand(((8 + 40 / 60) * Math.PI) / 6, 235, 26); hand((40 * Math.PI) / 30, 385, 16); // 20 h 40
  x.beginPath(); x.arc(0, 0, 26, 0, 7); x.fill();
  // Éclats du verre
  x.strokeStyle = 'rgba(70,80,88,.85)'; x.shadowColor = '#fff'; x.shadowBlur = 3; x.shadowOffsetX = 3;
  for (let i = 0; i < 17; i++) { let a = (i / 17) * 6.28 + Math.random() * 0.3, px = 120, py = -90; x.lineWidth = 1.5 + Math.random() * 3; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 7; k++) { a += (Math.random() - 0.5) * 0.45; px += Math.cos(a) * 110; py += Math.sin(a) * 110; x.lineTo(px, py); } x.stroke(); }
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.135, 64), new THREE.MeshStandardMaterial({ map: toTexture(c), roughness: 0.22 })); face.position.z = 0.016; face.receiveShadow = true;
  const rim = lathe([[0.0001, -0.018], [0.143, -0.018], [0.152, -0.008], [0.152, 0.014], [0.146, 0.024], [0.137, 0.024], [0.134, 0.016]], M.darkSteel, 72); rim.rotation.x = Math.PI / 2;
  g.add(face, rim);
  return g;
}

function cufflink(): THREE.Object3D {
  const [c, x] = canvas(512, 512);
  x.fillStyle = '#d8ab55'; x.fillRect(0, 0, 512, 512); x.strokeStyle = '#3d2608'; x.lineWidth = 9; x.beginPath(); x.arc(256, 256, 214, 0, 7); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(256, 256, 194, 0, 7); x.stroke();
  x.fillStyle = '#2c1a05'; x.font = 'bold 170px "Aref Ruqaa"'; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('م.ر', 256, 268);
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.0082, 48), std(0xffffff, 0.3, 0.85, { map: toTexture(c) })); top.position.z = 0.0026;
  const rim = lathe([[0.0001, -0.001], [0.0088, -0.001], [0.0096, 0.0005], [0.0094, 0.0026], [0.0082, 0.003], [0.008, 0.0024]], M.gold, 48); rim.rotation.x = Math.PI / 2;
  const post = cylinder(0.0015, 0.0015, 0.013, M.gold); post.rotation.x = Math.PI / 2; post.position.z = -0.0075;
  const bar = cylinder(0.0022, 0.0022, 0.014, M.gold); bar.rotation.z = Math.PI / 2; bar.position.z = -0.014;
  g.add(top, rim, post, bar);
  return g;
}

function gem(): THREE.Object3D {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x0b3fb0, roughness: 0.03, metalness: 0.1, clearcoat: 1, flatShading: true, envMapIntensity: 4, transparent: true, opacity: 0.82, emissive: 0x04184e, emissiveIntensity: 0.8 });
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.012, 0.0045, 8), mat), 0, 0.0125, 0), at(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.0008, 0.0105, 8), mat), 0, 0.005, 0));
  for (let i = 0; i < 9; i++) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.0003 + Math.random() * 0.0005, 10, 8), std(0xcfe4ff, 0.1, 0, { emissive: 0x9fc4ff, emissiveIntensity: 0.35 })), (Math.random() - 0.5) * 0.009, 0.0142 + Math.random() * 0.0004, (Math.random() - 0.5) * 0.009));
  g.children.forEach((m) => { m.castShadow = true; });
  g.rotation.set(0.5, 0.3, 0.25);
  const w = new THREE.Group(); w.add(g); return w;
}

function cup(): THREE.Object3D {
  const g = new THREE.Group();
  g.add(lathe([[0.0001, 0.006], [0.026, 0.006], [0.031, 0.012], [0.039, 0.075], [0.0405, 0.078], [0.0375, 0.077], [0.029, 0.014], [0.0001, 0.011]], M.porcelain, 56));
  g.add(at(cylinder(0.0355, 0.0345, 0.002, std(0x1b0c05, 0.08), 48), 0, 0.058, 0));
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0045, 14, 32, Math.PI * 1.15), M.porcelain); h.position.set(0.035, 0.042, 0); h.rotation.z = -Math.PI / 2 - 0.2; h.castShadow = true; g.add(h);
  g.add(lathe([[0.0001, 0], [0.035, 0], [0.066, 0.011], [0.067, 0.0135], [0.036, 0.004], [0.0001, 0.004]], M.porcelain, 56));
  return g;
}

function hiddenCamera(): THREE.Object3D {
  const g = new THREE.Group();
  const board = std(0x0d3b22, 0.5, 0.2);
  g.add(block(0.032, 0.024, 0.003, board, { bevel: 0.0005 }), at(block(0.017, 0.017, 0.009, M.black, { bevel: 0.0012 }), -0.003, 0, 0.006));
  const lens = lathe([[0.0001, 0], [0.0062, 0], [0.0062, 0.007], [0.005, 0.008], [0.0045, 0.0062], [0.0001, 0.0056]], M.black, 40); lens.rotation.x = Math.PI / 2; lens.position.set(-0.003, 0, 0.0105);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0046, 28, 16, 0, 7, 0, 1.1), new THREE.MeshPhysicalMaterial({ color: 0x120a2c, roughness: 0.02, clearcoat: 1, envMapIntensity: 4 })); eye.rotation.x = Math.PI / 2; eye.position.set(-0.003, 0, 0.0128);
  g.add(lens, eye, at(new THREE.Mesh(new THREE.SphereGeometry(0.0012, 12, 10), std(0x300000, 0.3, 0, { emissive: 0xff1408, emissiveIntensity: 5 })), 0.0115, 0.008, 0.0025));
  for (let i = 0; i < 6; i++) g.add(at(block(0.0035, 0.002, 0.0016, i % 2 ? M.steel : M.black, { bevel: 0.0002 }), 0.0105, 0.004 - i * 0.0027, 0.0022));
  const wire = (c: number, y: number) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.015, y, 0], [-0.024, y + 0.004, 0.003], [-0.03, y - 0.005, -0.002], [-0.041, y + 0.003, 0.001]].map((p) => new THREE.Vector3(...(p as [number, number, number])))), 30, 0.0007, 8), std(c, 0.5)); m.castShadow = true; return m; };
  g.add(wire(0x9c1712, 0.005), wire(0x161616, 0.0015), wire(0xb58a1d, -0.003));
  return g;
}

/** Porte de chambre forte : disque d'acier, couronnes, verrous et volant. */
export function vaultDoor(): THREE.Group {
  const g = new THREE.Group(), plate = pbr('metal_plate', { color: 0xc3cbd0, rough: 0.6, metal: 0.7 }), ring = pbr('metal_plate_02', { color: 0xb0b9be, rough: 0.5, metal: 0.7 });
  const turn = (pts: [number, number][], m: THREE.Material) => { const o = lathe(pts, m, 96); o.rotation.x = Math.PI / 2; const uv = o.geometry.attributes.uv, p = o.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) * 0.7, p.getZ(i) * 0.7 + p.getY(i)); return o; };
  g.add(turn([[0.0001, 0.1], [0.62, 0.1], [0.64, 0.12], [0.7, 0.12], [0.72, 0.1], [0.96, 0.1], [1.0, 0.07], [1.02, 0], [1.02, -0.18], [0.0001, -0.18]], plate));
  g.add(turn([[0.74, 0.1], [0.76, 0.135], [0.9, 0.135], [0.92, 0.1]], ring), turn([[0.0001, 0.17], [0.2, 0.17], [0.24, 0.15], [0.26, 0.1]], ring));
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, b = lathe([[0.0001, 0.02], [0.017, 0.018], [0.023, 0.008], [0.023, 0]], M.steel, 20); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * 0.83, Math.sin(a) * 0.83, 0.134); g.add(b); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2, r = new THREE.Group(); r.rotation.z = a; const rod = cylinder(0.028, 0.028, 0.33, M.steel, 24); rod.rotation.z = Math.PI / 2; rod.position.set(0.45, 0, 0.13); r.add(rod, at(block(0.07, 0.1, 0.06, M.darkSteel, { bevel: 0.01 }), 0.34, 0, 0.125), at(block(0.05, 0.09, 0.06, M.darkSteel, { bevel: 0.01 }), 0.56, 0, 0.125)); g.add(r); }
  const wheel = new THREE.Group(); wheel.name = 'volant'; wheel.position.z = 0.29;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.021, 20, 72), M.steel); rim.castShadow = true; wheel.add(rim);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, s = cylinder(0.012, 0.018, 0.34, M.steel, 18); s.position.set(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0); s.rotation.z = a - Math.PI / 2; const k = new THREE.Mesh(new THREE.SphereGeometry(0.031, 24, 18), M.brass); k.position.set(Math.cos(a) * 0.345, Math.sin(a) * 0.345, 0); k.castShadow = true; wheel.add(s, k); }
  const hub = lathe([[0.0001, 0.05], [0.05, 0.045], [0.07, 0.02], [0.07, -0.13]], M.steel); hub.rotation.x = Math.PI / 2; wheel.add(hub);
  g.add(wheel);
  return g;
}

const BUILDERS: Record<string, () => THREE.Object3D> = { cle: key, the: teaGlass, horloge: clock, bouton: cufflink, pierre: gem, tasse: cup, camera: hiddenCamera, porte: vaultDoor };

/** Construit un accessoire et l'ajuste pour que sa plus grande dimension vaille size (mètres). */
export function createProp(id: string, size: number): THREE.Object3D {
  const build = BUILDERS[id];
  if (!build) throw new Error(`Accessoire inconnu : ${id}`);
  const inner = build(), s = new THREE.Box3().setFromObject(inner).getSize(new THREE.Vector3()), wrap = new THREE.Group();
  inner.scale.multiplyScalar(size / Math.max(s.x, s.y, s.z));
  wrap.add(inner);
  return wrap;
}
