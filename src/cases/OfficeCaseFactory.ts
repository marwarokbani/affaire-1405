import * as THREE from 'three';
import { affaire2 } from '../data/affaire2';
import { model, part, pbr } from '../engine/Assets';
import { beam, dust, rainWindow } from '../engine/atmosphere';
import { at, block, cylinder, lathe, noRaycast } from '../engine/geometry';
import type { RigDef } from '../engine/LightRig';
import { Container } from '../search/Container';
import type { Searchable } from '../search/Searchable';
import gsap from 'gsap';
import { chalkOutline, hinge, ROOM, shell, slide } from '../world/kit';
import { M } from '../world/props';
import { skyline } from '../world/skyline';
import { CaseFactory, flat, Furniture, type ViewDef } from './CaseFactory';

const { w: W, d: D } = ROOM;

/** Affaire 2 : bureau moderne au sommet d'une tour, nuit bleue et pluie. */
export class OfficeCaseFactory extends CaseFactory {
  readonly models = ['metal_office_desk', 'modern_arm_chair_01', 'modern_coffee_table_01', 'classic_laptop', 'potted_plant_04', 'pachira_aquatica_01', 'drawer_cabinet', 'stationery_supplies', 'modern_wooden_cabinet', 'mid_century_lounge_chair', 'clipboard', 'side_table_01', 'desk_lamp_arm_01', 'cardboard_box_01', 'fancy_picture_frame_01', 'fancy_picture_frame_02'];
  readonly view: ViewDef = { eye: [0.1, 1.62, 3.0], look: [0, 1.0, -2.2], fov: 58 };
  readonly ambience = { pluie: 0.3, ambiance_bureau: 0.35 };
  protected readonly portraitTone = '#a9c4e6';

  constructor() { super(affaire2); }

  createRoom(): THREE.Group {
    const dark = pbr('metal_plate_02', { color: 0x30363c, rough: 0.7 });
    const g = shell({
      floor: pbr('dirty_carpet', { color: 0x7b8794 }), floorUV: 1.4, wall: pbr('grey_plaster', { color: 0x5c6c82 }), wallUV: 2.4, trim: dark,
      back: { x: 0, y: 0.22, w: 7.4, h: 2.78 },
    });
    g.add(at(noRaycast(rainWindow(7.4, 2.78, skyline(), { brightness: 1.5, tint: 0xcfdcff })), 0, 1.61, -D / 2 - 0.09));
    for (let i = 0; i <= 5; i++) g.add(at(block(0.07, 2.8, 0.14, dark), -3.7 + i * 1.48, 1.61, -D / 2 - 0.02));
    g.add(at(block(7.5, 0.07, 0.14, dark), 0, 0.22, -D / 2 - 0.02), at(block(7.5, 0.07, 0.14, dark), 0, 3.0, -D / 2 - 0.02), at(block(7.5, 0.04, 0.1, dark), 0, 0.85, -D / 2 - 0.02));
    // Lambris en bois précieux et ligne lumineuse
    const veneer = pbr('rosewood_veneer1', { color: 0x8a6750, rough: 1.4, env: 0.25 });
    for (let i = 0; i < 4; i++) g.add(at(block(0.03, 2.9, 1.5, veneer, { uv: 1.6, turn: true }), W / 2 - 0.02, 1.62, -2.55 + i * 1.53));
    const strip = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffc58a, emissiveIntensity: 1.7 });
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.02, 6.2), strip), W / 2 - 0.05, 3.06, 0));
    return g;
  }

  createFurniture(): Furniture {
    const g = new THREE.Group(), f = new Furniture(g);
    const desk = f.register('bureau', at(model('metal_office_desk'), 0.55, 0, -1.25, 0.12)); g.add(desk);
    desk.add(at(model('classic_laptop', { exclude: /stand/, height: 0.24 }), -0.05, 0.79, -0.12, Math.PI - 0.15), at(model('desk_lamp_arm_01', { height: 0.6 }), 0.78, 0.79, -0.15, -2.4), at(model('stationery_supplies', { height: 0.15 }), 0.55, 0.79, 0.2));
    g.add(at(model('modern_arm_chair_01'), 1.35, 0, -2.45, 0.7));
    g.add(at(this.sofa(), -W / 2 + 0.52, 0, 1.2, Math.PI / 2), at(model('fancy_picture_frame_01', { height: 0.95 }), -W / 2 + 0.03, 1.45, 1.2, Math.PI / 2));
    const table = f.register('table', at(model('modern_coffee_table_01'), -2.15, 0, 1.15)); g.add(table);
    table.add(at(model('potted_plant_04', { height: 0.24 }), 0.05, 0.39, -0.42));
    g.add(at(model('mid_century_lounge_chair', { height: 1.0 }), -1.7, 0, -2.0, 0.7));
    const cab = f.register('classeur', at(model('drawer_cabinet', { height: 1.55 }), -W / 2 + 0.27, 0, -1.15, Math.PI / 2)); g.add(cab);
    const low = f.register('buffet', at(model('modern_wooden_cabinet'), W / 2 - 0.33, 0, -1.2, -Math.PI / 2)); g.add(low);
    low.add(at(this.printer(), -0.35, 0.68, 0.0), at(model('fancy_picture_frame_01', { height: 0.3 }), 0.55, 0.68, -0.05, 0.2, -0.12));
    g.add(at(model('pachira_aquatica_01', { only: /_a$|_a_|_a /, height: 1.75 }), 3.3, 0.28, -2.95), at(lathe([[0.0001, 0], [0.2, 0], [0.25, 0.4], [0.23, 0.4], [0.21, 0.34], [0.0001, 0.34]], M.black), 3.3, 0, -2.95));
    const post = f.register('poste', at(model('side_table_01', { height: 0.62 }), 3.35, 0, 1.3, -Math.PI / 2)); g.add(post);
    post.add(at(model('clipboard', { height: 0.025 }), -0.02, 0.62, 0));
    g.add(f.register('carton', at(model('cardboard_box_01', { height: 0.32 }), 2.65, 0, 0.35, 0.5)));
    // Corbeille
    const bin = f.register('corbeille', at(new THREE.Group(), -0.95, 0, -0.95));
    bin.add(lathe([[0.0001, 0.006], [0.115, 0.006], [0.15, 0.33], [0.156, 0.335], [0.15, 0.34], [0.144, 0.332], [0.109, 0.014], [0.0001, 0.014]], M.darkSteel, 48)); g.add(bin);
    // Traces de lutte : silhouette et éclats de verre
    g.add(at(chalkOutline(), 1.05, 0.006, 0.25, 0, -Math.PI / 2, -0.9));
    const shard = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.014), M.glass, 46), o = new THREE.Object3D();
    for (let i = 0; i < 46; i++) { const a = Math.random() * 6.3, r = 0.12 + Math.random() ** 2 * 0.55; o.position.set(-0.45 + Math.cos(a) * r, 0.006, 0.35 + Math.sin(a) * r); o.rotation.set(Math.random() * 6, Math.random() * 6, 0); o.scale.set(1, 0.25, 0.4 + Math.random() * 1.8); o.updateMatrix(); shard.setMatrixAt(i, o.matrix); }
    g.add(noRaycast(shard));
    g.add(beam({ x: 0.9, y: 3.4, z: -0.9 }, { x: 0.6, y: 0, z: -0.9 }, 0.12, 1.25, 0xffd9ae, 0.035), at(dust([7, 2.8, 6], 300, 0xbfd4ff, 0.32), 0, 1.5, 0));
    // Suspension au-dessus du bureau
    const shade = new THREE.Group(); shade.add(lathe([[0.03, 0.2], [0.05, 0.19], [0.24, 0.02], [0.245, 0], [0.235, 0], [0.04, 0.17]], M.black, 56), at(cylinder(0.006, 0.006, 3, M.black, 8), 0, 1.7, 0), at(new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffcf9a, emissiveIntensity: 8 })), 0, 0.06, 0));
    g.add(at(noRaycast(shade), 0.7, 2.5, -1.1));
    return f;
  }

  /** Canapé bas en cuir : piètement acier, coussins galbés. */
  private sofa(): THREE.Group {
    const g = new THREE.Group(), leather = pbr('brown_leather', { color: 0x6d5a50, rough: 0.7 }), o = { bevel: 0.055, uv: 0.9 };
    g.add(at(block(2.3, 0.05, 0.84, M.darkSteel), 0, 0.17, 0), at(block(2.24, 0.16, 0.8, leather, { bevel: 0.03, uv: 0.9 }), 0, 0.27, 0));
    for (const x of [-0.7, 0, 0.7]) g.add(at(block(0.69, 0.17, 0.66, leather, o), x, 0.42, 0.06), at(block(0.68, 0.42, 0.18, leather, o), x, 0.66, -0.29, 0, -0.16));
    for (const x of [-1.11, 1.11]) { g.add(at(block(0.15, 0.4, 0.82, leather, { bevel: 0.045, uv: 0.9 }), x, 0.42, 0)); for (const z of [-0.34, 0.34]) g.add(at(cylinder(0.012, 0.012, 0.16, M.steel, 16), x * 0.94, 0.08, z)); }
    return g;
  }

  private printer(): THREE.Group {
    const g = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: 0x2b2f33, roughness: 0.5, metalness: 0.1 }), light = new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: 0.55 });
    g.add(at(block(0.56, 0.24, 0.42, body, { bevel: 0.02 }), 0, 0.14, 0), at(block(0.58, 0.05, 0.44, light, { bevel: 0.016 }), 0, 0.28, 0), at(block(0.4, 0.05, 0.03, M.black, { bevel: 0.008 }), 0, 0.17, 0.205), at(block(0.34, 0.012, 0.2, light, { bevel: 0.004 }), 0, 0.13, 0.28, 0, 0.12), at(block(0.5, 0.09, 0.015, light, { bevel: 0.006 }), 0, 0.06, 0.212));
    for (let i = 0; i < 4; i++) g.add(at(block(0.21, 0.0012, 0.17, M.white, { bevel: 0.0004 }), (i - 2) * 0.006, 0.14 + i * 0.0016, 0.29, i * 0.04 - 0.05, 0.12));
    return g;
  }

  createLighting(): RigDef {
    return {
      hdri: 'modern_buildings_night', envIntensity: 0.32, fog: { color: 0x060c16, density: 0.02 }, exposure: 1,
      spots: [
        { pos: [0.7, 2.62, -1.1], target: [0.6, 0, -0.95], color: 0xffc88c, intensity: 19, angle: 1.0, penumbra: 0.85 },
        { pos: [-1.6, 4.6, -6.2], target: [0.2, 0, 0.6], color: 0x5f8fe6, intensity: 42, angle: 0.5, penumbra: 0.5 },
        { pos: [2.0, 3.2, 0.2], target: [3.9, 0.7, -1.2], color: 0xffc58c, intensity: 9, angle: 0.7, penumbra: 0.9 },
        { pos: [-1.4, 3.2, 1.2], target: [-2.6, 0.2, 0.6], color: 0xa8c4ff, intensity: 13, angle: 0.72, penumbra: 0.95 },
      ],
      points: [
        { pos: [0, 1.6, -3.1], color: 0x3f74e0, intensity: 5, distance: 8 },
        { pos: [1.2, 1.15, -1.3], color: 0xffc48a, intensity: 0.9, distance: 2.6 },
        { pos: [-3.3, 2.2, -1.2], color: 0x6d9cf0, intensity: 2.2, distance: 4 },
        { pos: [3.4, 2.7, -0.4], color: 0xffb070, intensity: 1.6, distance: 4 },
      ],
      grade: { shadows: 0x030813, highlights: 0xf2f6ff, saturation: 0.88, contrast: 1.06 },
    };
  }

  createClues(f: Furniture): Searchable[] {
    const mv = this.onMove, cab = f.get('classeur'), dr = part(cab, /drawer_01$/);
    // Le tiroir est un nœud du modèle : on le glisse vers l'avant, avec le dossier posé dedans.
    const tray = new THREE.Group(), db = new THREE.Box3().setFromObject(dr, true), c = db.getCenter(new THREE.Vector3());
    f.group.updateWorldMatrix(true, true);
    cab.add(tray); tray.position.copy(cab.worldToLocal(c)); tray.updateWorldMatrix(true, false); tray.attach(dr);
    const classeur = new Container('كلاسور العرف', tray, slide(tray, 'z', 0.36, mv));
    classeur.add(this.place('audit', tray, [0, 0.13, 0.03], [-1.15, 0, 0.04]));

    const bin = f.get('corbeille');
    const corbeille = new Container('سلّة الزبلة', bin, (open) => { gsap.to(bin.rotation, { x: open ? 0.42 : 0, duration: 0.6, ease: 'back.out(1.6)', onUpdate: mv }); });
    corbeille.add(this.place('demission', bin, [0, 0.33, 0.0], [-0.75, 0.2, 0.25]));

    const box = f.get('carton'), frame = at(model('potted_plant_04', { height: 0.2 }), 0, 0.2, 0); box.add(frame);
    const flap = at(block(0.36, 0.006, 0.48, pbr('dark_wood', { color: 0xc09a70 }), { bevel: 0.002 }), 0, 0.33, 0); box.add(flap);
    const carton = new Container('كردونة المساعد', box, hinge(flap, 'left', 2.2, mv));
    carton.add(this.ordinary('نبتة المكتب', frame, 'نبتة، فنجان، وثلاثة سنين خدمة. أنيس بوزيد كان لمّ دبشو من قبل.'));

    const desk = f.get('bureau'), table = f.get('table');
    return [
      classeur, corbeille, carton,
      this.place('horloge', f.group, [-0.45, 0.024, 0.35], [-Math.PI / 2 + 0.06, 0, 0.5]),
      this.place('imprimante', f.get('buffet'), [0.13, 0.83, 0.02], [-0.22, -0.12, 0]),
      this.place('bouton', f.group, [0.3, 0.012, -0.55], [-0.9, 0.3, 0.2], 0.09),
      this.place('deposition', table, [0.02, 0.396, 0.12], flat(0.2)),
      this.place('courriel', desk, [-0.55, 0.797, 0.16], flat(0.14)),
      this.place('ronde', f.get('poste'), [-0.02, 0.652, 0.01], flat(0.05)),
    ];
  }
}
