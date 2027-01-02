import * as THREE from 'three';
import { affaire1 } from '../data/affaire1';
import { model, part, pbr } from '../engine/Assets';
import { beam, dust, fire, rainWindow } from '../engine/atmosphere';
import { at, block, cylinder, lathe, noRaycast } from '../engine/geometry';
import type { RigDef } from '../engine/LightRig';
import { canvas, toTexture } from '../engine/paper';
import { Container } from '../search/Container';
import type { Searchable } from '../search/Searchable';
import { bookcase, chalkOutline, curtain, drawer, hinge, ROOM, rug, shell, slide, woodBox } from '../world/kit';
import { M } from '../world/props';
import { CaseFactory, flat, Furniture, type ViewDef } from './CaseFactory';

const { w: W, d: D } = ROOM;

/** Affaire 1 : bureau ancien, boiseries, cheminée, lumière ambrée. */
export class StudyCaseFactory extends CaseFactory {
  readonly models = ['ArmChair_01', 'fancy_picture_frame_02', 'fancy_picture_frame_01', 'mantel_clock_01', 'brass_candleholders', 'vintage_grandfather_clock_01', 'tea_set_01', 'side_table_01', 'marble_bust_01', 'treasure_chest', 'desk_lamp_arm_01', 'medical_box', 'chinese_console_table', 'book_encyclopedia_set_01', 'GothicCommode_01', 'brass_vase_01'];
  readonly view: ViewDef = { eye: [-0.35, 1.62, 3.0], look: [0.25, 1.05, -2.2], fov: 58 };
  readonly ambience = { pluie: 0.16, feu: 0.5 };
  protected readonly portraitTone = '#e9c08a';

  constructor() { super(affaire1); }

  createRoom(): THREE.Group {
    const wood = pbr('dark_wood', { color: 0x9a7358, rough: 0.8 });
    const g = shell({
      floor: pbr('herringbone_parquet', { color: 0xa8866a, rough: 1.0 }), floorUV: 1.6,
      wall: pbr('quatrefoil_jacquard_fabric', { color: 0x5f7a5c, rough: 0.95 }), wallUV: 0.75, trim: wood,
      dado: { mat: pbr('dark_paneled_wood', { color: 0xb08a6c, rough: 0.75 }), h: 1.05, uv: 1.5 },
      right: { x: -1.1, y: 0.95, w: 1.5, h: 1.9 },
    });
    this.addWindow(g, wood);
    this.addDoor(g, wood);
    g.add(at(rug(4.4, 3.1, ['#3a0f10', '#b08a4e', '#16202a']), 0.1, 0.008, -0.5));
    return g;
  }

  private addWindow(g: THREE.Group, wood: THREE.Material): void {
    // Le mur droit est tourné de -90° : x local = z dans la pièce.
    const s = at(new THREE.Group(), W / 2 + 0.08, 1.9, -1.1, -Math.PI / 2);
    const [c, x] = canvas(256, 256), sky = x.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, '#5a7ba6'); sky.addColorStop(0.7, '#2a3d59'); sky.addColorStop(1, '#0c1420'); x.fillStyle = sky; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = '#0a0f16'; for (let i = 0; i < 9; i++) { let px = 30 + i * 25, py = 256, a = -1.57; x.lineWidth = 5; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 8; k++) { a += (Math.random() - 0.5) * 0.7; px += Math.cos(a) * 24; py += Math.sin(a) * 24; x.lineTo(px, py); } x.stroke(); }
    const view = toTexture(c);
    s.add(at(noRaycast(rainWindow(1.5, 1.9, view, { brightness: 1.1 })), 0, 0, -0.02));
    for (const px of [-0.75, 0, 0.75]) s.add(at(block(0.06, 1.96, 0.07, wood, { turn: true }), px, 0, 0.02));
    for (const py of [-0.95, -0.3, 0.35, 0.95]) s.add(at(block(1.56, 0.05, 0.06, wood), 0, py, 0.02));
    s.add(at(block(1.8, 0.05, 0.24, wood, { bevel: 0.012 }), 0, -0.98, 0.14), at(block(0.03, 0.09, 0.03, M.brass, { bevel: 0.004 }), 0.05, -0.1, 0.07));
    const velvet = new THREE.MeshStandardMaterial({ ...{ color: 0x5a1418, roughness: 0.95, side: THREE.DoubleSide }, normalMap: pbr('velour_velvet').normalMap });
    s.add(at(curtain(0.62, 2.75, velvet), -0.98, -0.42, 0.2), at(curtain(0.62, 2.75, velvet), 0.98, -0.42, 0.2));
    const rod = cylinder(0.02, 0.02, 2.7, M.brass, 20); rod.rotation.z = Math.PI / 2; s.add(at(new THREE.Group().add(rod), 0, 1.02, 0.2));
    g.add(s);
  }

  private addDoor(g: THREE.Group, wood: THREE.Material): void {
    const door = at(new THREE.Group(), -W / 2 + 0.03, 0, -0.75, Math.PI / 2);
    const leaf = pbr('rosewood_veneer1', { color: 0x9a6a4a, rough: 0.7 });
    door.add(at(block(1.12, 2.3, 0.07, leaf, { turn: true, uv: 1.4 }), 0, 1.15, 0));
    for (const [y, h] of [[0.62, 0.8], [1.62, 0.95]]) for (const x of [-0.26, 0.26]) door.add(at(block(0.4, h, 0.035, leaf, { bevel: 0.016, turn: true }), x, y, 0.035), at(block(0.29, h - 0.12, 0.03, leaf, { bevel: 0.013, turn: true }), x, y, 0.055));
    for (const x of [-0.64, 0.64]) door.add(at(block(0.17, 2.42, 0.12, wood, { turn: true, bevel: 0.02 }), x, 1.21, 0.01));
    door.add(at(block(1.5, 0.2, 0.14, wood, { bevel: 0.025 }), 0, 2.42, 0.01), at(block(1.62, 0.05, 0.2, wood, { bevel: 0.015 }), 0, 2.54, 0.02));
    door.add(at(block(0.07, 0.24, 0.012, M.brass, { bevel: 0.005 }), 0.47, 1.06, 0.055));
    const knob = lathe([[0.0001, 0.07], [0.022, 0.066], [0.032, 0.05], [0.026, 0.034], [0.011, 0.026], [0.011, 0]], M.brass); knob.rotation.x = Math.PI / 2; knob.position.set(0.47, 1.12, 0.06);
    door.add(knob); door.name = 'porte';
    g.add(door);
  }

  createFurniture(): Furniture {
    const g = new THREE.Group(), f = new Furniture(g);
    const wood = pbr('dark_wood', { color: 0x8a6248, rough: 0.72 }), rose = pbr('rosewood_veneer1', { color: 0x9c6844, rough: 0.6 });
    g.add(at(bookcase(1.9, 2.75, wood), -2.75, 0, -D / 2 + 0.2), at(bookcase(1.9, 2.75, wood), 2.75, 0, -D / 2 + 0.2));
    g.add(at(this.fireplace(), 0, 0, -D / 2));
    // Bureau du collectionneur
    const desk = at(new THREE.Group(), 1.45, 0, -0.75, -0.2);
    desk.add(at(block(2.0, 0.055, 0.98, rose, { bevel: 0.016 }), 0, 0.775, 0), at(block(1.6, 0.004, 0.62, pbr('brown_leather', { color: 0x4f6b4f, rough: 0.9 }), { bevel: 0.001, uv: 0.7 }), 0, 0.804, 0));
    for (const x of [-0.72, 0.72]) {
      desk.add(at(block(0.48, 0.7, 0.86, rose, { turn: true }), x, 0.4, 0), at(block(0.52, 0.09, 0.9, wood, { bevel: 0.014 }), x, 0.045, 0));
      for (let i = 0; i < 3; i++) { const k = lathe([[0.0001, 0.026], [0.013, 0.022], [0.011, 0.012], [0.006, 0]], M.brass, 24); k.rotation.x = Math.PI / 2; desk.add(at(block(0.4, 0.17, 0.02, rose, { bevel: 0.008 }), x, 0.2 + i * 0.2, 0.435), at(new THREE.Group().add(k), x, 0.2 + i * 0.2, 0.445)); }
    }
    desk.add(at(block(0.98, 0.02, 0.8, rose), 0, 0.58, 0));
    const dr = f.register('tiroir', at(drawer(0.92, 0.14, 0.62, rose), 0, 0.675, 0.12)); desk.add(dr);
    desk.add(at(model('desk_lamp_arm_01', { height: 0.62 }), 0.66, 0.8, -0.2, 2.5), at(model('book_encyclopedia_set_01', { height: 0.2 }), -0.68, 0.803, -0.28, 0.12));
    f.register('bureau', desk); g.add(desk);
    g.add(at(model('ArmChair_01'), 1.05, 0.015, 0.62, 2.7));
    // Coin lecture près du feu
    g.add(at(model('ArmChair_01'), -1.75, 0.015, -1.75, 0.75));
    const side = f.register('gueridon', at(model('side_table_01', { height: 0.56 }), -1.02, 0.015, -1.3, 0.3)); g.add(side);
    side.add(at(lathe([[0.0001, 0], [0.17, 0], [0.185, 0.014], [0.18, 0.016], [0.168, 0.004], [0.0001, 0.004]], M.brass, 60), 0, 0.56, 0));
    g.add(at(chalkOutline(), -0.55, 0.018, 0.15, 0, -Math.PI / 2, 0.5));
    // Console, horloge, commode
    const console = f.register('console', at(model('chinese_console_table', { height: 0.8 }), -W / 2 + 0.3, 0, 1.55, Math.PI / 2)); g.add(console);
    console.add(at(model('tea_set_01', { only: /teapot|sugar/, height: 0.17 }), -0.42, 0.8, 0, 0.5), at(model('brass_vase_01', { height: 0.42 }), 0.62, 0.8, -0.02));
    g.add(f.register('horloge', at(model('vintage_grandfather_clock_01'), -W / 2 + 0.3, 0, -2.05, Math.PI / 2)));
    const commode = at(model('GothicCommode_01', { height: 0.95 }), W / 2 - 0.34, 0, 1.0, -Math.PI / 2); g.add(commode);
    commode.add(at(model('marble_bust_01', { height: 0.5 }), 0.24, 0.95, 0, -0.35), at(model('brass_candleholders', { only: /_01/, height: 0.36 }), -0.3, 0.95, 0));
    g.add(at(model('fancy_picture_frame_01', { height: 0.62 }), W / 2 - 0.03, 1.75, 1.0, -Math.PI / 2), at(model('fancy_picture_frame_02', { height: 0.9 }), -W / 2 + 0.06, 1.5, 1.55, Math.PI / 2));
    // Coffre et trousse du médecin
    g.add(f.register('coffre', at(model('treasure_chest', { height: 0.5 }), 2.75, 0, -2.55, -0.25)));
    const bench = at(new THREE.Group(), W / 2 - 0.28, 0, -1.1, -Math.PI / 2);
    bench.add(at(block(1.5, 0.4, 0.44, wood), 0, 0.2, 0), at(block(1.46, 0.09, 0.44, pbr('brown_leather', { color: 0xa86a4a, rough: 0.8 }), { bevel: 0.035, uv: 0.8 }), 0, 0.44, 0));
    const bag = f.register('trousse', at(model('medical_box', { height: 0.13 }), 0.2, 0.485, 0.0, 0.1)); bench.add(bag); g.add(bench);
    // Air : rayon de lune, halo de la lampe, poussière
    g.add(beam({ x: W / 2 + 0.2, y: 2.5, z: -1.1 }, { x: 0.6, y: 0, z: -0.3 }, 0.7, 1.15, 0x7fa6e0, 0.05), at(dust([6.5, 2.8, 5.5], 420, 0xffcf96, 0.42), 0, 1.5, -0.4));
    return f;
  }

  private fireplace(): THREE.Group {
    const g = new THREE.Group(), marble = pbr('marble_01', { color: 0x8d8780, rough: 0.55 }), brick = pbr('medieval_red_brick', { color: 0x6a5148 }), soot = pbr('medieval_red_brick', { color: 0x1e1917 });
    g.add(at(block(1.9, ROOM.h - 0.12, 0.34, pbr('dark_paneled_wood', { color: 0xa8815f, rough: 0.75 }), { uv: 1.5 }), 0, (ROOM.h - 0.12) / 2 + 1.12, 0.1));
    for (const x of [-0.83, 0.83]) g.add(at(block(0.3, 1.12, 0.46, marble, { bevel: 0.012 }), x, 0.56, 0.23), at(block(0.18, 0.78, 0.03, marble, { bevel: 0.012 }), x, 0.6, 0.47), at(block(0.36, 0.13, 0.52, marble, { bevel: 0.015 }), x, 0.065, 0.25));
    g.add(at(block(1.96, 0.24, 0.48, marble, { bevel: 0.014 }), 0, 1.12, 0.24), at(block(2.14, 0.06, 0.6, marble, { bevel: 0.02 }), 0, 1.27, 0.28), at(block(0.5, 0.14, 0.03, marble, { bevel: 0.012 }), 0, 1.12, 0.485), at(block(2.1, 0.045, 0.95, marble, { bevel: 0.014 }), 0, 0.022, 0.5));
    g.add(at(block(1.36, 1.02, 0.05, soot, { uv: 0.9 }), 0, 0.51, 0.0), at(block(0.05, 1.02, 0.44, brick, { uv: 0.9 }), -0.66, 0.51, 0.22), at(block(0.05, 1.02, 0.44, brick, { uv: 0.9 }), 0.66, 0.51, 0.22), at(block(1.36, 0.03, 0.44, soot, { uv: 0.9 }), 0, 0.05, 0.22));
    const bark = new THREE.MeshStandardMaterial({ map: pbr('dark_wood').map, normalMap: pbr('dark_wood').normalMap, color: 0x3a2417, roughness: 1, emissive: 0xff3a08, emissiveIntensity: 0.12 });
    for (const [x, y, z, r, a] of [[0, 0.16, 0.3, 0.07, 0.08], [-0.05, 0.15, 0.14, 0.075, -0.1], [0.03, 0.27, 0.22, 0.062, 0.22]]) { const l = cylinder(r, r * 0.9, 0.8, bark, 16); l.rotation.set(0, a, Math.PI / 2); g.add(at(new THREE.Group().add(l), x, y, z)); }
    for (let i = 0; i < 40; i++) g.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(0.014 + Math.random() * 0.018), new THREE.MeshStandardMaterial({ color: 0x140a06, roughness: 1, emissive: 0xff4a10, emissiveIntensity: Math.random() * 2.4 })), (Math.random() - 0.5) * 0.85, 0.08, 0.1 + Math.random() * 0.26));
    for (const x of [-0.42, 0.42]) g.add(at(block(0.025, 0.24, 0.42, M.black), x, 0.16, 0.24), at(lathe([[0.0001, 0.1], [0.022, 0.085], [0.012, 0.05], [0.018, 0]], M.brass, 24), x, 0.27, 0.45));
    g.add(at(fire(0.88, 0.72), 0, 0.15, 0.22));
    g.add(at(model('fancy_picture_frame_02', { height: 1.15 }), 0, 1.58, 0.33), at(model('mantel_clock_01', { height: 0.2 }), 0, 1.3, 0.3), at(model('brass_candleholders', { only: /_03/, height: 0.42 }), -0.75, 1.3, 0.3), at(model('brass_candleholders', { only: /_03/, height: 0.42 }), 0.75, 1.3, 0.3, 1));
    return g;
  }

  createLighting(): RigDef {
    return {
      hdri: 'empty_warehouse_01', envIntensity: 0.55, fog: { color: 0x0c0705, density: 0.022 }, exposure: 1,
      spots: [
        { pos: [0.5, 3.25, 0.7], target: [0.75, 0, -1.0], color: 0xffb673, intensity: 74, angle: 0.92, penumbra: 0.9 },
        { pos: [W / 2 + 2.6, 3.9, -1.1], target: [0.4, 0.2, -0.4], color: 0x7ea4e6, intensity: 48, angle: 0.42, penumbra: 0.4 },
        { pos: [-1.2, 3.1, 0.2], target: [-3.95, 1.2, -0.75], color: 0xffc08a, intensity: 34, angle: 0.72, penumbra: 0.9 },
        { pos: [0, 0.9, -2.35], target: [0, 0.35, 1.5], color: 0xff6a22, intensity: 26, angle: 1.15, penumbra: 1, flicker: 0.42 },
      ],
      points: [
        { pos: [0, 0.6, -3.05], color: 0xff5a18, intensity: 5.5, distance: 6, flicker: 0.5 },
        { pos: [1.98, 1.12, -0.95], color: 0xffb769, intensity: 1.5, distance: 3.2 },
        { pos: [0, 2.75, -2.6], color: 0xffc58c, intensity: 7, distance: 6 },
        { pos: [3.2, 1.7, 1.3], color: 0xffa860, intensity: 3.4, distance: 5, flicker: 0.25 },
      ],
      grade: { shadows: 0x0a0503, highlights: 0xfff0dc, saturation: 0.8, contrast: 1.06 },
    };
  }

  createClues(f: Furniture): Searchable[] {
    const mv = this.onMove, box = woodBox(0.36, 0.09, 0.27, pbr('rosewood_veneer1', { color: 0x7a4426, rough: 0.5 }));
    const dr = f.get('tiroir'), desk = f.get('bureau');
    dr.add(at(box.group, 0.2, -0.05, 0.06));
    // Composite : le tiroir contient une lettre et un coffret, qui contient le testament.
    const coffret = new Container('الصندوق المقفول', box.group, hinge(box.lid, 'back', 1.9, mv));
    coffret.add(this.place('testament', box.group, [0, 0.03, 0], flat(Math.PI / 2 + 0.05)));
    const tiroir = new Container('مجر البيرو', dr, slide(dr, 'z', 0.46, mv));
    tiroir.add(coffret, this.place('lettre', dr, [-0.21, -0.04, 0.08], flat(0.12)));

    const bag = f.get('trousse');
    const trousse = new Container('شكارة الدكتور الفهري', bag, hinge(part(bag, /medical_box_lid/), 'back', 1.7, mv));
    trousse.add(this.place('dette', bag, [0, 0.115, 0], flat(Math.PI / 2 - 0.1)));

    const chest = f.get('coffre'), old = at(model('book_encyclopedia_set_01', { height: 0.17 }), 0, 0.17, 0, 0.1); chest.add(old);
    const coffre = new Container('الصندوق القديم', chest, hinge(part(chest, /treasure_chest_lid/), 'back', 1.5, mv));
    coffre.add(this.ordinary('دفاتر قديمة', old, 'كاتالوغات متاع مزادات. المنجي كان يكتب كل شي، حتى ندمو.'));

    const key = this.place('cle', f.group, [-W / 2 + 0.17, 1.0, -1.22], [0, Math.PI / 2, 0], 0.13);
    key.object.rotation.set(0, 0, -Math.PI / 2); // tige enfoncée dans la serrure
    return [
      key, tiroir, trousse, coffre,
      this.place('the', f.get('gueridon'), [0.02, 0.566, 0.02], [0, 0, 0], 0.1),
      this.place('journal', desk, [-0.12, 0.811, 0.12], flat(0.16)),
      this.place('note', f.get('console'), [0.05, 0.808, 0.03], flat(-0.12)),
      this.ordinary('المنقالة الكبيرة', f.get('horloge'), 'موخّرة ثلاثة دقايق. حتى حد ما دوّرها من وقت اللي مات المنجي.'),
    ];
  }
}
