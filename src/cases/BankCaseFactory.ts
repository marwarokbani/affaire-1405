import * as THREE from 'three';
import { affaire4 } from '../data/affaire4';
import { model, part, pbr } from '../engine/Assets';
import { beam, dust } from '../engine/atmosphere';
import { at, block, cylinder, lathe, noRaycast } from '../engine/geometry';
import type { RigDef } from '../engine/LightRig';
import { Container } from '../search/Container';
import type { Searchable } from '../search/Searchable';
import { SearchableItem } from '../search/SearchableItem';
import { drawer, hinge, ROOM, shell, slide } from '../world/kit';
import { M, vaultDoor } from '../world/props';
import { CaseFactory, flat, Furniture, type ViewDef } from './CaseFactory';

const { w: W, d: D } = ROOM;

/** Affaire 4 : salle du coffre, acier froid et néons verdâtres. */
export class BankCaseFactory extends CaseFactory {
  readonly models = ['security_camera_02', 'metal_stool_01', 'plastic_broom', 'fire_alarm', 'WetFloorSign_01', 'utility_box_01', 'vintage_suitcase', 'modern_arm_chair_01', 'industrial_storage_cart', 'hand_truck', 'binder_notebook'];
  readonly view: ViewDef = { eye: [0, 1.62, 3.0], look: [0.1, 1.15, -2.2], fov: 58 };
  readonly ambience = { ambiance_banque: 0.45 };
  protected readonly portraitTone = '#b9d6c6';

  constructor() { super(affaire4); }

  createRoom(): THREE.Group {
    const steel = pbr('metal_plate', { color: 0x7d878a, rough: 0.75, metal: 0.45 }), g = shell({
      floor: pbr('large_grey_tiles', { color: 0x77807e, rough: 0.45 }), floorUV: 2.2, wall: pbr('concrete_wall_006', { color: 0x7e8a86 }), wallUV: 2.6, trim: pbr('metal_plate_02', { color: 0x4a5356, rough: 0.7 }),
      dado: { mat: steel, h: 1.0, uv: 1.3 },
    });
    // Encadrement de la porte ronde
    const frame = pbr('metal_plate', { color: 0x8a9699, rough: 0.6, metal: 0.55 }), wallZ = -D / 2;
    g.add(at(block(3.0, 2.95, 0.12, frame, { uv: 1.4, bevel: 0.02 }), 0, 1.48, wallZ + 0.06));
    const collar = lathe([[1.04, 0.02], [1.08, 0.2], [1.16, 0.24], [1.28, 0.24], [1.34, 0.2], [1.36, 0.02]], pbr('metal_plate_02', { color: 0x9aa4a6, rough: 0.5 }), 110); collar.rotation.x = Math.PI / 2; g.add(at(new THREE.Group().add(collar), 0, 1.42, wallZ + 0.1));
    for (let i = 0; i < 28; i++) { const x = i < 14 ? -1.42 : 1.42, y = 0.16 + (i % 14) * 0.205, r = lathe([[0.0001, 0.014], [0.014, 0.012], [0.02, 0.004], [0.02, 0]], M.steel, 16); r.rotation.x = Math.PI / 2; g.add(at(new THREE.Group().add(r), x, y, wallZ + 0.12)); }
    // Bande de sécurité au sol
    g.add(at(block(2.6, 0.004, 0.09, new THREE.MeshStandardMaterial({ color: 0xa98a1c, roughness: 0.7 }), { bevel: 0.001 }), 0, 0.002, -1.75));
    return g;
  }

  createFurniture(): Furniture {
    const g = new THREE.Group(), f = new Furniture(g), z0 = -D / 2;
    const door = f.register('porte', at(vaultDoor(), 0, 1.42, z0 + 0.28)); g.add(door);
    const arm = pbr('metal_plate_02', { color: 0x7e888b, rough: 0.5 });
    for (const y of [0.95, 1.89]) g.add(at(block(0.5, 0.17, 0.12, arm, { bevel: 0.02 }), -1.16, y, z0 + 0.36), at(cylinder(0.055, 0.055, 0.3, M.steel), -1.38, y, z0 + 0.34));
    // Clavier à code
    const pad = at(new THREE.Group(), 1.95, 1.32, z0 + 0.03); pad.add(block(0.24, 0.36, 0.06, arm, { bevel: 0.012 }), at(new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.05), new THREE.MeshStandardMaterial({ color: 0, emissive: 0x4dff9a, emissiveIntensity: 0.9 })), 0, 0.12, 0.0315));
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) pad.add(at(block(0.044, 0.036, 0.014, M.steel, { bevel: 0.005 }), (c - 1) * 0.058, 0.055 - r * 0.052, 0.034));
    f.register('clavier', pad); g.add(pad);
    // Détecteur de fumée sur potence, juste au-dessus du clavier
    const det = f.register('detecteur', at(new THREE.Group(), 1.95, 2.28, z0 + 0.36));
    g.add(at(block(0.07, 0.05, 0.36, arm, { bevel: 0.008 }), 1.95, 2.35, z0 + 0.18), at(cylinder(0.014, 0.014, 1.0, arm, 12), 1.95, 2.85, z0 + 0.03));
    const plastic = new THREE.MeshStandardMaterial({ color: 0xd9d6cb, roughness: 0.5 });
    det.add(at(lathe([[0.0001, 0.05], [0.1, 0.05], [0.115, 0.035], [0.115, 0.018], [0.0001, 0.018]], plastic, 48), 0, 0, 0));
    const cover = new THREE.Group(); cover.add(lathe([[0.0001, -0.045], [0.05, -0.043], [0.085, -0.025], [0.11, 0], [0.114, 0.016], [0.0001, 0.016]], plastic, 48), at(new THREE.Mesh(new THREE.SphereGeometry(0.005, 12, 8), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xff2010, emissiveIntensity: 4 })), 0.055, -0.04, 0.03));
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; cover.add(at(block(0.004, 0.012, 0.016, M.black, { bevel: 0.001 }), Math.cos(a) * 0.1, -0.004, Math.sin(a) * 0.1, -a + Math.PI / 2)); }
    det.add(f.register('capot', cover)); g.add(det);
    this.depositBoxes(g, f);
    // Poste de surveillance
    const top = pbr('metal_plate_02', { color: 0x7d8a90, rough: 0.65, metal: 0.4 }), desk = f.register('poste', at(new THREE.Group(), 2.75, 0, -0.35, -0.85));
    desk.add(at(block(1.8, 0.045, 0.75, top, { bevel: 0.01 }), 0, 0.77, 0), at(block(0.5, 0.72, 0.68, top, { bevel: 0.01 }), 0.6, 0.38, 0), at(block(0.05, 0.75, 0.68, top), -0.85, 0.375, 0), at(block(1.2, 0.4, 0.02, top), -0.25, 0.5, -0.3));
    const dr = f.register('tiroir', at(drawer(0.5, 0.15, 0.56, top, M.steel), 0.05, 0.665, 0.09)); desk.add(dr);
    for (const x of [-0.52, 0.02]) desk.add(at(cylinder(0.012, 0.016, 0.2, M.black), x, 0.89, -0.14), at(block(0.2, 0.012, 0.15, M.black, { bevel: 0.004 }), x, 0.8, -0.13));
    desk.add(at(model('binder_notebook', { only: /closed/, height: 0.03 }), 0.62, 0.793, 0.05, 0.3)); g.add(desk);
    g.add(at(model('modern_arm_chair_01', { height: 0.98 }), 1.75, 0, 0.75, 2.4));
    // Table centrale avec la valise du directeur
    const table = at(new THREE.Group(), -1.15, 0, 0.15, 0.22); table.add(at(block(1.35, 0.04, 0.7, pbr('metal_plate', { color: 0x98a4a6, rough: 0.6, metal: 0.5 }), { bevel: 0.01 }), 0, 0.84, 0)); for (const x of [-0.62, 0.62]) for (const z of [-0.3, 0.3]) table.add(at(cylinder(0.018, 0.018, 0.82, M.darkSteel, 16), x, 0.41, z)); g.add(table);
    const bag = f.register('valise', this.suitcase()); table.add(at(bag, 0.05, 0.86, 0, 0.12)); g.add(at(model('metal_stool_01', { height: 0.68 }), -0.35, 0, 0.95));
    // Entretien et technique
    g.add(f.register('armoire', at(model('utility_box_01', { height: 1.15 }), -2.55, 0.0, z0 + 0.3)));
    g.add(at(model('plastic_broom'), 3.55, 0, -2.75, 0.5), f.register('panneau', at(model('WetFloorSign_01'), 2.95, 0, -2.35, -0.4)));
    g.add(at(model('fire_alarm', { height: 0.2 }), -2.0, 1.6, z0 + 0.03), at(model('security_camera_02', { height: 0.24 }), W / 2 - 0.32, 2.7, z0 + 0.35, -0.7), at(model('hand_truck', { height: 1.25 }), -3.3, 0, 1.75, 1.2));
    // Néons suspendus
    for (const [x, z] of [[-1.5, -0.9], [1.5, -0.9]]) { const n = new THREE.Group(); n.add(block(0.16, 0.05, 1.7, arm, { bevel: 0.01 }), at(cylinder(0.004, 0.004, 1.6, M.black, 6), 0, 0.8, -0.7), at(cylinder(0.004, 0.004, 1.6, M.black, 6), 0, 0.8, 0.7)); for (const s of [-0.04, 0.04]) { const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 1.55, 6, 12), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xd8ffe9, emissiveIntensity: 3.4 })); t.rotation.x = Math.PI / 2; n.add(at(new THREE.Group().add(t), s, -0.035, 0)); } g.add(at(noRaycast(n), x, 3.05, z)); }
    g.add(beam({ x: 0, y: 3.5, z: -0.7 }, { x: 0, y: 0, z: -2.4 }, 0.25, 1.2, 0xc8ffe4, 0.035), at(dust([7, 2.8, 6], 260, 0xd4ffec, 0.26), 0, 1.5, 0));
    return f;
  }

  /** Mur de casiers : un seul maillage instancié, plus un casier qui s'ouvre. */
  private depositBoxes(g: THREE.Group, f: Furniture): void {
    const wallG = at(new THREE.Group(), -W / 2 + 0.16, 0, -0.75, Math.PI / 2), cw = 0.33, ch = 0.2, cols = 12, rows = 12;
    const face = pbr('metal_plate_02', { color: 0xa9b5b3, rough: 0.6, metal: 0.5 });
    wallG.add(at(block(cols * cw + 0.1, rows * ch + 0.14, 0.26, pbr('metal_plate', { color: 0x6b7679, metal: 0.4 }), { bevel: 0.01 }), 0, 0.3 + (rows * ch) / 2, -0.03));
    const n = cols * rows, doors = new THREE.InstancedMesh(block(cw - 0.012, ch - 0.012, 0.03, face, { bevel: 0.006, uv: 0.9 }).geometry, face, n), locks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.013, 0.013, 0.014, 18).rotateX(Math.PI / 2), M.brass, n * 2), plates = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.024, 0.004), M.steel, n), m = new THREE.Matrix4(), col = new THREE.Color();
    const open = 5 + 6 * cols;
    for (let i = 0; i < n; i++) {
      const x = ((i % cols) - (cols - 1) / 2) * cw, y = 0.37 + Math.floor(i / cols) * ch + ch / 2 - 0.07, hide = i === open ? 0 : 1;
      doors.setMatrixAt(i, m.makeTranslation(x, y, 0.115).scale(new THREE.Vector3(hide, hide, hide))); doors.setColorAt(i, col.setScalar(0.72 + Math.random() * 0.4));
      for (const s of [0, 1]) locks.setMatrixAt(i * 2 + s, m.makeTranslation(x + 0.055 + s * 0.045, y - 0.02, 0.135).scale(new THREE.Vector3(hide, hide, hide)));
      plates.setMatrixAt(i, m.makeTranslation(x - 0.07, y + 0.035, 0.132).scale(new THREE.Vector3(hide, hide, hide)));
      if (i === open) { const c = f.register('casier', at(new THREE.Group(), x, y, 0.1)); const leaf = new THREE.Group(); leaf.add(at(block(cw - 0.012, ch - 0.012, 0.03, face, { bevel: 0.006 }), 0, 0, 0.018), at(cylinder(0.013, 0.013, 0.02, M.brass).rotateX(Math.PI / 2), 0.09, -0.02, 0.036)); c.add(at(block(cw - 0.03, ch - 0.03, 0.004, M.black), 0, 0, 0.001), f.register('casier-porte', leaf)); wallG.add(c); }
    }
    doors.castShadow = doors.receiveShadow = locks.receiveShadow = true;
    wallG.add(doors, locks, plates);
    g.add(wallG);
  }

  private suitcase(): THREE.Group {
    const g = new THREE.Group(), leather = pbr('brown_leather', { color: 0x8a5a40, rough: 0.8 }), lining = new THREE.MeshStandardMaterial({ color: 0x3a1d20, roughness: 0.95 });
    const w = 0.56, d = 0.38, h = 0.13;
    g.add(at(block(w, 0.012, d, lining), 0, 0.012, 0));
    for (const s of [-1, 1]) g.add(at(block(w, h, 0.016, leather, { uv: 0.5, bevel: 0.006 }), 0, h / 2, (s * (d - 0.016)) / 2), at(block(0.016, h, d, leather, { uv: 0.5, bevel: 0.006 }), (s * (w - 0.016)) / 2, h / 2, 0), at(block(0.045, 0.03, 0.01, M.brass, { bevel: 0.004 }), s * 0.18, h - 0.012, d / 2 + 0.004));
    const grip = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.009, 14, 30, Math.PI), leather); grip.rotation.x = Math.PI / 2; grip.position.set(0, h * 0.6, d / 2); grip.castShadow = true; g.add(grip);
    const lid = new THREE.Group(); lid.add(at(block(w + 0.004, 0.045, d + 0.004, leather, { uv: 0.5, bevel: 0.02 }), 0, h + 0.022, 0));
    for (const x of [-0.19, 0.19]) lid.add(at(block(0.028, 0.048, d + 0.008, pbr('brown_leather', { color: 0x4d2c1e }), { bevel: 0.004 }), x, h + 0.0225, 0));
    lid.name = 'couvercle'; g.add(lid);
    return g;
  }

  createLighting(): RigDef {
    return {
      hdri: 'bank_vault', envIntensity: 0.75, fog: { color: 0x060a0a, density: 0.022 }, exposure: 1,
      spots: [
        { pos: [0.5, 3.5, -0.2], target: [0, 1.2, -3.2], color: 0xe2fff3, intensity: 85, angle: 0.62, penumbra: 0.75 },
        { pos: [-1.5, 3.0, -0.6], target: [-1.6, 0, -0.5], color: 0xd2f5e4, intensity: 44, angle: 1.15, penumbra: 0.9 },
        { pos: [1.7, 3.0, -0.4], target: [2.2, 0, -0.4], color: 0xd2f5e4, intensity: 40, angle: 1.1, penumbra: 0.9 },
        { pos: [3.4, 3.2, 1.8], target: [-0.6, 0.6, -1.2], color: 0x8fc2ff, intensity: 34, angle: 0.55, penumbra: 0.9 },
      ],
      points: [
        { pos: [1.95, 1.55, -3.0], color: 0x58ffac, intensity: 0.35, distance: 1.8 },
        { pos: [3.0, 2.3, 0.2], color: 0xa9dccb, intensity: 5, distance: 6 },
        { pos: [-3.0, 2.2, 1.2], color: 0xb4dcd6, intensity: 6, distance: 7 },
        { pos: [1.95, 2.15, -2.75], color: 0xff3018, intensity: 0.12, distance: 1.2, flicker: 0.9 },
      ],
      grade: { shadows: 0x020a08, highlights: 0xf0fff8, saturation: 0.78, contrast: 1.08 },
    };
  }

  createClues(f: Furniture): Searchable[] {
    const mv = this.onMove, det = f.get('detecteur'), bag = f.get('valise'), dr = f.get('tiroir'), desk = f.get('poste'), box = f.get('casier'), leaf = f.get('casier-porte');
    const detecteur = new Container('كاشف الدخان', det, hinge(f.get('capot'), 'back', -1.75, mv));
    detecteur.add(this.place('camera', det, [-0.035, 0.0, 0.05], [0.35, 0, 0], 0.045), this.place('sceau', det, [0.05, 0.0, 0.055], [0.35, 0, -0.08], 0.035));
    const valise = new Container('فاليجة المدير', bag, hinge(part(bag, /couvercle/), 'back', 1.75, mv));
    valise.add(this.place('code', bag, [0, 0.05, 0], flat(Math.PI / 2 + 0.06)));
    const tiroir = new Container('مجر القيشي', dr, slide(dr, 'z', 0.36, mv));
    tiroir.add(this.place('dettes', dr, [0, -0.035, 0.06], flat(0.08)));
    const casier = new Container('الخزنة رقم 78', box, hinge(leaf, 'left', -1.8, mv)); // vide : comme tous les autres
    return [
      detecteur, valise, tiroir, casier,
      new SearchableItem('الباب السليم', f.get('porte'), this.clue('porte')), // la vraie porte sert d'indice
      this.place('maintenance', f.get('armoire'), [0.02, 0.85, 0.222], [0, 0, 0.05], 0.07),
      this.place('video', desk, [-0.52, 1.07, -0.12], [-0.06, 0.12, 0]),
      this.place('badge', desk, [0.02, 1.07, -0.12], [-0.06, -0.1, 0]),
      this.ordinary('كلافيي الكود', f.get('clavier'), 'حتى زرّ ما هو مخلوع. وكاشف الدخان اللي فوقو، غريبة قدّاش جاي في بلاصتو.'),
      this.ordinary('بلاكة التنظيف', f.get('panneau'), 'القاعة كانت شايحة كي جاء الحاكم. التنظيف كان كمل عندو برشا.'),
    ];
  }
}
