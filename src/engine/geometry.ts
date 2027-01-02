import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Projette les UV en mètres selon l'orientation de chaque face : textures jamais étirées. */
export function boxUV(g: THREE.BufferGeometry, scale = 1, turn = false): THREE.BufferGeometry {
  const p = g.attributes.position, n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u: number, v: number;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); } else if (ax >= az) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); }
    if (turn) [u, v] = [v, u];
    uv[i * 2] = u / scale; uv[i * 2 + 1] = v / scale;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Bloc aux arêtes biseautées : les bords accrochent la lumière comme de vrais meubles. */
export function block(w: number, h: number, d: number, mat: THREE.Material, o: { bevel?: number; uv?: number; turn?: boolean } = {}): THREE.Mesh {
  const r = Math.min(o.bevel ?? 0.008, w / 2.1, h / 2.1, d / 2.1);
  const m = new THREE.Mesh(boxUV(new RoundedBoxGeometry(w, h, d, 2, r), o.uv ?? 1.2, o.turn), mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function cylinder(r1: number, r2: number, h: number, mat: THREE.Material, seg = 32): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function lathe(points: [number, number][], mat: THREE.Material, seg = 40): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Place un objet et le renvoie, pour écrire les décors de façon lisible. */
export function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0): T {
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  return o;
}

/** Zone de clic invisible, plus généreuse que les tout petits objets. */
export function hitZone(target: THREE.Object3D, radius: number): void {
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 6), new THREE.MeshBasicMaterial());
  m.material.visible = false;
  m.userData.noGlow = true;
  target.add(m);
}

/** L'objet est ignoré par la souris (poussière, faisceaux, vitres). */
export function noRaycast<T extends THREE.Object3D>(o: T): T {
  o.traverse((n) => { n.raycast = () => {}; });
  return o;
}
