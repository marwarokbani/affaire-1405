import textes from '../data/textes.json';
import * as THREE from 'three';
import { BankCaseFactory } from '../cases/BankCaseFactory';
import type { CaseFactory } from '../cases/CaseFactory';
import { CaseScene } from '../cases/CaseScene';
import { MuseumCaseFactory } from '../cases/MuseumCaseFactory';
import { OfficeCaseFactory } from '../cases/OfficeCaseFactory';
import { StudyCaseFactory } from '../cases/StudyCaseFactory';
import { CASE_IDS, type CaseId } from '../data/types';
import { model, pbr, preload } from '../engine/Assets';
import { beam, dust } from '../engine/atmosphere';
import { at, block } from '../engine/geometry';
import { DETAIL_LAYER } from '../engine/Engine';
import type { RigDef } from '../engine/LightRig';
import { createSheet } from '../engine/paper';
import { hangingLamp, ROOM } from './kit';

const PROPS = ['wooden_crate_01', 'wooden_crate_02', 'old_military_crate', 'cardboard_box_01', 'steel_frame_shelves_01', 'hanging_industrial_lamp', 'wooden_ladder', 'vintage_suitcase', 'vintage_oil_lamp', 'hand_truck', 'industrial_storage_cart'];
const SPOTS: Record<CaseId, [number, number]> = { study: [-5.0, -4.3], office: [5.0, -4.3], museum: [-5.0, 4.3], bank: [5.0, 4.3] };
const LAMP_Y = 7.6;

/** L'entrepôt : quatre pièces sans toit, vues du plafond. */
export class Warehouse {
  readonly root = new THREE.Group();
  readonly cases: Record<CaseId, CaseScene>;
  readonly topView = { eye: new THREE.Vector3(0, 21.5, 7.2), look: new THREE.Vector3(0, 0, 0.55) };
  /** Recule la caméra du plafond jusqu'à voir les quatre pièces, même sur un écran étroit. */
  fitTop(aspect: number): { eye: THREE.Vector3; look: THREE.Vector3; fov: number; far: number } {
    const { eye, look } = this.topView, fov = aspect < 1 ? 58 : 48, base = eye.distanceTo(look);
    const need = 10.2 / (aspect * Math.tan((fov / 2) * (Math.PI / 180))), d = Math.max(base, need);
    return { eye: look.clone().add(eye.clone().sub(look).multiplyScalar(d / base)), look, fov, far: d / base };
  }
  readonly deskView = { eye: new THREE.Vector3(0.75, 1.75, 15.0), look: new THREE.Vector3(-0.1, 1.28, 11.4) };
  private zones = new THREE.Group();
  private lamps: THREE.Group[] = [];
  private decor = new THREE.Group();

  constructor(scene: THREE.Scene) {
    // Une fabrique par affaire : la seule ligne qui connaît les classes concrètes.
    const factories: Record<CaseId, CaseFactory> = { study: new StudyCaseFactory(), office: new OfficeCaseFactory(), museum: new MuseumCaseFactory(), bank: new BankCaseFactory() };
    this.cases = Object.fromEntries(CASE_IDS.map((id) => [id, new CaseScene(factories[id], new THREE.Vector3(SPOTS[id][0], 0, SPOTS[id][1]))])) as Record<CaseId, CaseScene>;
    this.root.add(this.zones, this.decor);
    scene.add(this.root);
  }

  async build(onProgress: (ratio: number) => void): Promise<void> {
    await preload(PROPS);
    this.buildDecor();
    onProgress(0.2);
    let done = 0;
    await Promise.all(CASE_IDS.map(async (id) => {
      const c = this.cases[id];
      await c.build();
      this.root.add(c.root);
      const zone = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w + 0.3, ROOM.h, ROOM.d + 0.3), new THREE.MeshBasicMaterial());
      zone.material.visible = false;
      zone.position.set(SPOTS[id][0], ROOM.h / 2, SPOTS[id][1]);
      zone.userData.caseId = id;
      this.zones.add(zone);
      onProgress(0.2 + (0.8 * ++done) / 4);
    }));
  }

  /** Range les petits objets dans leur calque ; les ampoules, lumineuses, restent visibles. */
  markDetails(): void {
    this.root.updateMatrixWorld(true);
    this.root.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o.name === 'ampoule') return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (o.geometry.boundingSphere!.radius * o.matrixWorld.getMaxScaleOnAxis() < 0.15) o.layers.set(DETAIL_LAYER);
    });
  }

  get hoverRoot(): THREE.Object3D { return this.zones; }

  private buildDecor(): void {
    const g = this.decor, brick = pbr('factory_brick', { color: 0x4d4642 }), floor = pbr('concrete_floor_worn_001', { color: 0x6b6762, rough: 0.85 });
    g.add(at(block(46, 0.2, 40, floor, { uv: 3.2 }), 0, -0.23, 0));
    g.add(at(block(46, 9, 0.4, brick, { uv: 3 }), 0, 4.3, -11), at(block(0.4, 9, 40, brick, { uv: 3 }), -14.5, 4.3, 0), at(block(0.4, 9, 40, brick, { uv: 3 }), 14.5, 4.3, 0));
    for (const id of CASE_IDS) {
      const [x, z] = SPOTS[id], lamp = hangingLamp(0xffc88a);
      lamp.position.set(x, LAMP_Y, z); lamp.scale.setScalar(0.8); this.lamps.push(lamp);
      g.add(lamp, beam({ x, y: LAMP_Y, z }, { x, y: 0.4, z }, 0.25, 4.2, 0xffcf98, 0.016));
    }
    // Rangements et caisses le long des allées
    const put = (id: string, h: number, x: number, z: number, ry = 0, y = -0.13) => g.add(at(model(id, { height: h, tint: 0x9a8c7c }), x, y, z, ry));
    for (const s of [-1, 1]) for (const z of [-6.5, -1.5, 3.5, 8]) {
      put('steel_frame_shelves_01', 3.2, s * 11.9, z, Math.PI / 2);
      for (let k = 0; k < 3; k++) put(['cardboard_box_01', 'wooden_crate_02', 'old_military_crate'][(k + Math.abs(Math.round(z))) % 3], 0.5, s * (11.0 - (k % 2) * 0.35), z - 1.4 + k * 1.25, k * 1.7 + z);
    }
    put('wooden_crate_02', 0.75, 0.05, -6.6, 0.2); put('cardboard_box_01', 0.5, 0.1, -2.2, 0.6); put('hand_truck', 1.4, -0.2, 3.0, 0.4); put('wooden_crate_01', 0.5, 0.15, 6.3, 1.3); put('wooden_ladder', 1.4, 9.9, 0, 0.3); put('industrial_storage_cart', 1.2, -10.1, 0.2, 1.6);
    g.add(at(dust([24, 7, 18], 700, 0xffdcae, 0.5), 0, 5, 1));
    this.buildDesk();
  }

  /** Décor de l'ouverture : une caisse, une lampe, le dossier 1405. */
  private buildDesk(): void {
    const g = at(new THREE.Group(), 0, 0, 12.4), wood = pbr('dark_wood', { color: 0x8a6a50, rough: 0.8 });
    g.add(at(block(2.3, 0.07, 1.05, wood, { bevel: 0.012 }), 0, 0.82, 0));
    for (const x of [-1.02, 1.02]) for (const z of [-0.42, 0.42]) g.add(at(block(0.09, 0.95, 0.09, wood, { turn: true }), x, 0.34, z));
    const kraft = new THREE.MeshStandardMaterial({ color: 0x9b7444, roughness: 0.9, normalMap: pbr('grey_plaster').normalMap });
    g.add(at(block(0.36, 0.03, 0.27, kraft, { bevel: 0.004 }), 0.12, 0.871, 0.16, -0.24), at(createSheet({ style: 'machine', ...textes.openingPaper }, undefined, 0.2, 0.27), 0.12, 0.89, 0.16, 0, -Math.PI / 2, -0.24 + Math.PI / 2 - 1.45));
    g.add(at(model('vintage_oil_lamp', { height: 0.42 }), -0.55, 0.855, -0.14), at(model('wooden_crate_01', { height: 0.3 }), 0.72, 0.855, -0.22, -0.3), at(model('vintage_suitcase', { only: /_01/, height: 0.5 }), -0.95, -0.13, 0.75, 0.5));
    const lamp = hangingLamp(0xffb868); lamp.position.set(0.1, 2.45, -0.1); lamp.scale.setScalar(0.72); lamp.name = 'lampe-ouverture'; g.add(lamp);
    g.add(at(model('steel_frame_shelves_01', { height: 3 }), -2.6, -0.13, -2.4, 0.05), at(model('wooden_crate_02', { height: 0.8 }), 1.95, -0.13, -1.2, 0.4), at(model('cardboard_box_01', { height: 0.55 }), 1.85, 0.67, -1.2, 0.7), at(model('old_military_crate', { height: 0.5 }), 2.9, -0.13, -0.5, 1.2));
    g.add(beam({ x: 0.1, y: 2.5, z: -0.1 }, { x: 0.1, y: 0, z: -0.1 }, 0.12, 1.5, 0xffc27c, 0.07), at(dust([4, 2.8, 3], 260, 0xffd7a0, 0.6), 0, 1.6, 0.3));
    this.decor.add(g);
  }

  /** Masque les autres pièces pendant une enquête : moins d'objets à dessiner. */
  showOnly(id: CaseId | null): void {
    for (const k of CASE_IDS) this.cases[k].root.visible = !id || k === id;
    this.lamps.forEach((l) => { l.visible = !id; });
    this.decor.visible = !id;
  }

  /** Éteint ou rallume l'ampoule de la table d'ouverture. */
  setDeskBulb(level: number): void {
    const bulb = this.decor.getObjectByName('lampe-ouverture')?.getObjectByName('ampoule') as THREE.Mesh | undefined;
    if (bulb) (bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = 10 * level;
  }

  readonly topRig: RigDef = {
    hdri: 'empty_warehouse_01', envIntensity: 0.42, fog: { color: 0x07090d, density: 0.013 }, exposure: 1,
    spots: CASE_IDS.map((id) => ({ pos: [SPOTS[id][0], LAMP_Y + 0.6, SPOTS[id][1]] as [number, number, number], target: [SPOTS[id][0], 0, SPOTS[id][1]] as [number, number, number], color: { study: 0xffb469, office: 0xa9c6ff, museum: 0xfff1dd, bank: 0xc9f2de }[id], intensity: 520, angle: 0.55, penumbra: 0.75 })),
    points: [
      { pos: [-5, 0.8, -7.2], color: 0xff6a22, intensity: 7, distance: 5, flicker: 0.4 },
      { pos: [5, 1.6, -7.2], color: 0x4a80ff, intensity: 9, distance: 7 },
      { pos: [0, 6, 0], color: 0x7d95c8, intensity: 24, distance: 22 },
      { pos: [0, 5, 11], color: 0x6d86b8, intensity: 14, distance: 16 },
    ],
    grade: { shadows: 0x04070d, highlights: 0xfff6ea, saturation: 0.9, contrast: 1.05 },
  };

  readonly deskRig: RigDef = {
    hdri: 'empty_warehouse_01', envIntensity: 0.22, fog: { color: 0x05070b, density: 0.045 }, exposure: 1,
    spots: [
      { pos: [0.1, 2.55, 12.3], target: [0.1, 0, 12.3], color: 0xffb870, intensity: 48, angle: 0.95, penumbra: 0.7 },
      { pos: [-7, 6, 8], target: [0, 1, 12], color: 0x5d82c4, intensity: 90, angle: 0.4, penumbra: 0.8 },
    ],
    points: [{ pos: [-0.55, 1.18, 12.26], color: 0xff9a40, intensity: 0.35, distance: 2, flicker: 0.4 }],
    grade: { shadows: 0x040608, highlights: 0xfff0dc, saturation: 0.86, contrast: 1.08 },
  };
}
