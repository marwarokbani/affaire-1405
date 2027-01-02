import * as THREE from 'three';
import { affaire3 } from '../data/affaire3';
import { model, pbr } from '../engine/Assets';
import { beam, dust } from '../engine/atmosphere';
import { at, block, lathe, noRaycast } from '../engine/geometry';
import type { RigDef } from '../engine/LightRig';
import { Container } from '../search/Container';
import type { Searchable } from '../search/Searchable';
import { drawer, hinge, ROOM, shell, slide, woodBox } from '../world/kit';
import { M } from '../world/props';
import { CaseFactory, flat, Furniture, type ViewDef } from './CaseFactory';

const { w: W, d: D } = ROOM;

/** Affaire 3 : galerie de marbre, projecteurs blancs sur fond noir. */
export class MuseumCaseFactory extends CaseFactory {
  readonly models = ['marble_bust_01', 'antique_ceramic_vase_01', 'horse_statue_01', 'lion_head', 'gothic_statue', 'brass_vase_01', 'fancy_picture_frame_01', 'fancy_picture_frame_02', 'security_camera_01', 'metal_toolbox', 'industrial_microscope', 'magnifying_glass_01', 'modified_thermos', 'dining_chair_02', 'side_table_01', 'wooden_crate_02'];
  readonly view: ViewDef = { eye: [0, 1.62, 3.0], look: [0, 1.15, -2.2], fov: 58 };
  readonly ambience = { ambiance_musee: 0.45, pluie: 0.06 };
  protected readonly portraitTone = '#e2ddd2';

  constructor() { super(affaire3); }

  createRoom(): THREE.Group {
    const marble = pbr('marble_01', { color: 0xb9b2a8, rough: 0.45 }), g = shell({
      floor: pbr('marble_tiles', { color: 0x9a948c, rough: 0.35 }), floorUV: 2.4, wall: pbr('grey_plaster', { color: 0x3a2026 }), wallUV: 2.2, trim: marble,
      dado: { mat: pbr('marble_01', { color: 0x3b3836, rough: 0.4 }), h: 0.7, uv: 1.8 },
    });
    // Pilastres et niche du fond
    for (const x of [-3.75, -1.75, 1.75, 3.75]) g.add(at(block(0.36, 2.9, 0.16, marble, { bevel: 0.015, turn: true }), x, 1.45, -D / 2 + 0.07), at(block(0.48, 0.16, 0.24, marble, { bevel: 0.02 }), x, 2.92, -D / 2 + 0.1), at(block(0.46, 0.2, 0.22, marble, { bevel: 0.02 }), x, 0.1, -D / 2 + 0.1));
    return g;
  }

  /** Socle de marbre à moulures. */
  private plinth(w: number, h: number): THREE.Group {
    const g = new THREE.Group(), m = pbr('marble_01', { color: 0xcfc8bc, rough: 0.5 });
    g.add(at(block(w, h - 0.14, w, m, { bevel: 0.006 }), 0, h / 2, 0), at(block(w + 0.1, 0.1, w + 0.1, m, { bevel: 0.014 }), 0, 0.05, 0), at(block(w + 0.07, 0.05, w + 0.07, m, { bevel: 0.012 }), 0, h - 0.025, 0));
    return g;
  }

  private glassCase(w: number, h: number): THREE.Group {
    const g = new THREE.Group();
    for (const [x, z, r] of [[0, w / 2, 0], [0, -w / 2, 0], [w / 2, 0, Math.PI / 2], [-w / 2, 0, Math.PI / 2]]) g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.glass), x, h / 2, z, r));
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(at(block(0.014, h, 0.014, M.brass, { bevel: 0.003 }), (x * w) / 2, h / 2, (z * w) / 2));
    for (const y of [0.007, h]) for (const s of [-1, 1]) g.add(at(block(w, 0.014, 0.014, M.brass, { bevel: 0.003 }), 0, y, (s * w) / 2), at(block(0.014, 0.014, w, M.brass, { bevel: 0.003 }), (s * w) / 2, y, 0));
    return noRaycast(g);
  }

  createFurniture(): Furniture {
    const g = new THREE.Group(), f = new Furniture(g);
    // Vitrine brisée, au centre
    const main = at(new THREE.Group(), 0, 0, -1.15); g.add(f.register('vitrine', main));
    main.add(this.plinth(0.78, 0.95));
    const velvet = new THREE.MeshStandardMaterial({ color: 0x8a1c30, roughness: 0.9, normalMap: pbr('velour_velvet').normalMap });
    main.add(at(block(0.64, 0.05, 0.64, velvet, { bevel: 0.02 }), 0, 0.975, 0), at(lathe([[0.0001, 0.36], [0.045, 0.355], [0.055, 0.29], [0.062, 0.25], [0.13, 0.19], [0.165, 0.1], [0.12, 0.02], [0.13, 0], [0.0001, 0]], velvet, 48), 0, 1.0, 0));
    main.children[2].scale.z = 0.62;
    for (const x of [-1, 1]) for (const z of [-1, 1]) main.add(at(block(0.016, 0.62, 0.016, M.brass, { bevel: 0.003 }), x * 0.34, 1.26, z * 0.34));
    for (const y of [0.96, 1.57]) for (const s of [-1, 1]) main.add(at(block(0.696, 0.016, 0.016, M.brass, { bevel: 0.003 }), 0, y, s * 0.34), at(block(0.016, 0.016, 0.696, M.brass, { bevel: 0.003 }), s * 0.34, y, 0));
    main.add(noRaycast(this.brokenPane()));
    main.add(at(block(0.05, 0.07, 0.02, M.brass, { bevel: 0.006 }), 0.2, 0.9, 0.42));
    g.add(noRaycast(this.shards(new THREE.Vector3(0, 0, -0.45), 120)));
    // Sculptures sous projecteur
    const show = (o: THREE.Object3D, x: number, z: number, h: number, w = 0.5, ry = 0) => { const p = at(this.plinth(w, h), x, 0, z); p.add(at(o, 0, h, 0, ry)); g.add(p); return p; };
    show(model('gothic_statue', { height: 1.35 }), 2.75, -2.55, 0.6, 0.95, -0.5);
    const bust = show(model('marble_bust_01', { height: 0.66 }), -2.75, -2.65, 1.1, 0.5, 0.45); f.register('buste', bust);
    const vase = show(model('antique_ceramic_vase_01', { height: 0.5 }), 3.3, -0.7, 0.95, 0.5); vase.add(at(this.glassCase(0.46, 0.62), 0, 0.95, 0));
    const horse = show(model('horse_statue_01', { height: 0.36 }), -3.3, -1.1, 1.0, 0.46, 1.1); horse.add(at(this.glassCase(0.44, 0.52), 0, 1.0, 0));
    g.add(at(model('fancy_picture_frame_02', { height: 1.35 }), 0, 1.35, -D / 2 + 0.08), at(model('fancy_picture_frame_01', { height: 1.05 }), W / 2 - 0.03, 1.4, 0.9, -Math.PI / 2), at(model('lion_head', { height: 0.5 }), -W / 2 + 0.12, 1.6, -1.1, Math.PI / 2));
    g.add(at(model('security_camera_01', { height: 0.26 }), W / 2 - 0.3, 2.75, -D / 2 + 0.35, -0.7));
    // Cordons de velours
    for (const [x, z] of [[-1.05, -0.15], [1.05, -0.15]]) g.add(at(lathe([[0.0001, 0], [0.15, 0], [0.155, 0.02], [0.03, 0.045], [0.02, 0.08], [0.018, 0.86], [0.034, 0.88], [0.034, 0.91], [0.02, 0.93], [0.032, 0.965], [0.0001, 0.995]], M.brass, 40), x, 0, z));
    const rope = new THREE.MeshStandardMaterial({ color: 0x5a0d18, roughness: 0.9 });
    for (const s of [-1, 1]) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(s * 1.05, 0.88, -0.15), new THREE.Vector3(s * 1.15, 0.35, -1.2), new THREE.Vector3(s * 1.25, 0.88, -2.2)); const r = new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.019, 12), rope); r.castShadow = true; g.add(r); g.add(at(lathe([[0.0001, 0], [0.15, 0], [0.155, 0.02], [0.03, 0.045], [0.018, 0.86], [0.034, 0.9], [0.0001, 0.99]], M.brass, 40), s * 1.25, 0, -2.2)); }
    // Atelier mobile de la restauratrice
    const wood = pbr('dark_wood', { color: 0x9a7050, rough: 0.7 });
    const bench = f.register('etabli', at(new THREE.Group(), 2.35, 0, 0.75, -0.62));
    bench.add(at(block(1.5, 0.05, 0.72, wood, { bevel: 0.012 }), 0, 0.82, 0));
    for (const x of [-0.68, 0.68]) for (const z of [-0.3, 0.3]) bench.add(at(block(0.06, 0.8, 0.06, wood, { turn: true }), x, 0.4, z));
    bench.add(at(block(1.36, 0.1, 0.03, wood), 0, 0.74, 0.3), at(model('industrial_microscope', { height: 0.42 }), 0.5, 0.845, -0.08, -0.5));
    const loupe = at(model('magnifying_glass_01'), 0.17, 0.865, 0.17, 0.9, -Math.PI / 2); bench.add(loupe, at(model('metal_toolbox', { height: 0.26 }), -0.55, 0.845, -0.14, 0.2));
    g.add(bench);
    f.register('caisse', at(model('wooden_crate_02', { height: 0.42 }), 1.15, 0, 0.45, 1.15)); g.add(f.get('caisse'));
    // Pupitre de l'accueil
    const desk = f.register('pupitre', at(new THREE.Group(), -2.15, 0, 0.1, 0.55));
    desk.add(at(block(0.8, 0.84, 0.46, wood, { turn: true, bevel: 0.012 }), 0, 0.42, 0), at(block(0.92, 0.06, 0.58, wood, { bevel: 0.016 }), 0, 0.99, 0), at(block(0.03, 0.14, 0.46, wood), -0.385, 0.9, 0), at(block(0.03, 0.14, 0.46, wood), 0.385, 0.9, 0), at(block(0.88, 0.1, 0.54, wood, { bevel: 0.014 }), 0, 0.05, 0));
    desk.add(at(block(0.6, 0.56, 0.02, wood, { bevel: 0.014, turn: true }), 0, 0.45, 0.235));
    desk.add(f.register('tiroir', at(drawer(0.72, 0.12, 0.4, wood), 0, 0.905, 0.045))); g.add(desk);
    // Poste du gardien
    g.add(at(model('dining_chair_02'), -3.3, 0, 0.95, 1.2)); g.add(at(this.blanket(), -3.28, 0.5, 0.97, 1.2));
    g.add(f.register('gueridon', at(model('side_table_01', { height: 0.55 }), -2.95, 0, 1.75, 0.2)));
    f.get('gueridon').add(at(model('modified_thermos', { height: 0.28 }), 0.15, 0.55, -0.1, 0.7));
    // Projecteurs visibles et faisceaux
    for (const [x, z, tx, ty, tz, o] of [[0, 0.4, 0, 1, -1.15, 0.1], [-2.2, -1.2, -2.75, 1.4, -2.65, 0.055], [2.2, -1.1, 2.75, 1.2, -2.55, 0.055]]) {
      g.add(beam({ x, y: 3.6, z }, { x: tx, y: ty - 0.9, z: tz }, 0.05, 0.72, 0xfff4e2, o));
      const can = at(new THREE.Group(), x, 3.62, z); const body = lathe([[0.0001, 0.2], [0.05, 0.19], [0.06, 0], [0.052, 0], [0.045, 0.1]], M.black, 32); can.add(body, at(new THREE.Mesh(new THREE.CircleGeometry(0.045, 24), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xfff2dd, emissiveIntensity: 12 })), 0, 0.02, 0, 0, Math.PI / 2)); can.lookAt(x, 3.62, z); can.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(tx - x, ty - 3.62, tz - z).normalize()); g.add(noRaycast(can));
    }
    g.add(at(dust([7, 3, 6], 420, 0xfff1dc, 0.4), 0, 1.6, -0.5));
    return f;
  }

  /** Vitre avant : quelques grands éclats restent pris dans le cadre. */
  private brokenPane(): THREE.Group {
    const g = new THREE.Group(), pieces: [number, number][][] = [[[-0.33, 0], [-0.05, 0], [-0.16, 0.13], [-0.24, 0.09], [-0.33, 0.3]], [[0.33, 0], [0.33, 0.42], [0.25, 0.2], [0.13, 0.09], [0.06, 0]], [[-0.33, 0.6], [-0.33, 0.44], [-0.2, 0.5], [-0.02, 0.6]], [[0.33, 0.6], [0.18, 0.6], [0.28, 0.51], [0.33, 0.47]]];
    for (const p of pieces) { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.004, bevelEnabled: false }), M.glass); g.add(at(m, 0, 0.965, 0.338)); }
    for (const r of [Math.PI / 2, -Math.PI / 2, Math.PI]) { const s = new THREE.Group(); s.rotation.y = r; s.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.67, 0.6), M.glass), 0, 1.265, 0.34)); g.add(s); }
    return g;
  }

  private shards(center: THREE.Vector3, n: number): THREE.InstancedMesh {
    const mat = new THREE.MeshPhysicalMaterial({ color: 0xcfe6ea, roughness: 0.05, transparent: true, opacity: 0.5, envMapIntensity: 5, side: THREE.DoubleSide });
    const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.05, 0.012), new THREE.Vector2(0.022, 0.048)]), m = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(shape, { depth: 0.004, bevelEnabled: false }), mat, n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, r = Math.random() ** 1.6 * 0.95; o.position.set(center.x + Math.cos(a) * r, 0.004 + Math.random() * 0.006, center.z + Math.sin(a) * r * 0.75); o.rotation.set(-Math.PI / 2 + (Math.random() - 0.5) * 0.5, 0, Math.random() * 6.3); o.scale.setScalar(0.25 + Math.random() ** 3 * 2); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    m.castShadow = true;
    return m;
  }

  private blanket(): THREE.Mesh {
    const g = new THREE.PlaneGeometry(0.62, 0.95, 40, 60), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const over = Math.max(0, y - 0.05); const z = y > 0.05 ? 0.02 : 0.02; const fold = Math.sin(x * 21 + y * 6) * 0.012 + Math.sin(y * 27 + x * 9) * 0.01 + Math.sin(x * 9 - y * 14) * 0.014; if (over > 0.18) p.setXYZ(i, x * 0.94, -(over - 0.18) * 0.98 + fold, 0.23 + fold); else p.setXYZ(i, x + fold, z + fold, y); }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x47525a, roughness: 1, side: THREE.DoubleSide, normalMap: pbr('dirty_carpet').normalMap })); m.castShadow = m.receiveShadow = true;
    return m;
  }

  createLighting(): RigDef {
    return {
      hdri: 'sculpture_exhibition', envIntensity: 0.3, fog: { color: 0x050506, density: 0.024 }, exposure: 1,
      spots: [
        { pos: [0, 3.6, 0.4], target: [0, 0.7, -1.2], color: 0xfff3e0, intensity: 95, angle: 0.36, penumbra: 0.7 },
        { pos: [-2.2, 3.6, -1.2], target: [-2.75, 1.2, -2.65], color: 0xfff0dc, intensity: 48, angle: 0.36, penumbra: 0.7 },
        { pos: [2.2, 3.6, -1.1], target: [2.75, 1.0, -2.55], color: 0xfff0dc, intensity: 58, angle: 0.4, penumbra: 0.7 },
        { pos: [0.2, 3.8, 1.9], target: [0.2, 0.4, 0.4], color: 0xffe6c4, intensity: 42, angle: 1.05, penumbra: 1 },
      ],
      points: [
        { pos: [-3.2, 2.3, 0.2], color: 0xffe0b8, intensity: 2.6, distance: 4.2 },
        { pos: [3.2, 2.3, 0.4], color: 0xffe6c8, intensity: 2.8, distance: 4 },
        { pos: [0, 2.6, -3.0], color: 0xfff0dc, intensity: 1.8, distance: 3 },
        { pos: [3.0, 2.5, 0.9], color: 0xffeacb, intensity: 3.5, distance: 4 },
      ],
      grade: { shadows: 0x050508, highlights: 0xfffaf2, saturation: 0.86, contrast: 1.08 },
    };
  }

  createClues(f: Furniture): Searchable[] {
    const mv = this.onMove, crate = f.get('caisse'), bench = f.get('etabli'), desk = f.get('pupitre'), dr = f.get('tiroir');
    // Trois niveaux : caisse > coffret > bon de commande.
    const box = woodBox(0.28, 0.09, 0.3, pbr('rosewood_veneer1', { color: 0x8a5a38, rough: 0.5 })); box.group.scale.setScalar(0.92); crate.add(at(box.group, 0, 0.24, 0));
    const coffret = new Container('صندوق الحجر', box.group, hinge(box.lid, 'back', 1.9, mv));
    coffret.add(this.place('commande', box.group, [0, 0.05, 0], flat(0.03)));
    let lid: THREE.Object3D | null = null; crate.traverse((n) => { if (/lid/.test(n.name) && !lid) lid = n; });
    const caisse = new Container('صندوق الورشة', crate, slide(lid!, 'z', 0.75, mv));
    caisse.add(coffret);

    const tiroir = new Container('مجر الاستقبال', dr, slide(dr, 'z', 0.3, mv));
    tiroir.add(this.place('offre', dr, [0.05, -0.025, 0.0], flat(Math.PI / 2 - 0.1)));

    const gala = this.place('gala', f.group, [-W / 2 + 0.04, 1.42, 0.35], [0, Math.PI / 2, 0]);
    const back = at(block(0.3, 0.23, 0.02, M.black, { bevel: 0.004 }), 0, 0, -0.012); gala.object.add(back);
    return [
      caisse, tiroir, gala,
      this.place('pierre', f.group, [0.52, 0.004, -0.02], [0, 0, 0], 0.1),
      this.place('restauration', bench, [-0.1, 0.85, 0.08], flat(0.14)),
      this.place('alarme', f.group, [-1.22, 1.45, -D / 2 + 0.05]),
      this.place('cles', desk, [0, 1.028, 0.02], flat(0.06)),
      this.place('tasse', f.get('gueridon'), [-0.06, 0.55, 0.05], [0, 0.9, 0], 0.08),
      this.ordinary('تمثال قديم', f.get('buste'), 'رخام من القرن الثاني. لو كان جاء يحكي، راهو التحقيق وفى.'),
      this.ordinary('الفيترينة المكسّرة', f.get('vitrine'), 'القفل سليم ويدور عادي. علاش تكسّر بلّار تنجّم تحلّو؟'),
    ];
  }
}
