// Télécharge les ressources CC0 de Poly Haven, puis compresse les modèles.
// Usage : node scripts/telecharger.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const MODELS = `wooden_crate_01 wooden_crate_02 old_military_crate cardboard_box_01 steel_frame_shelves_01 hanging_industrial_lamp wooden_ladder
ArmChair_01 fancy_picture_frame_01 fancy_picture_frame_02 book_encyclopedia_set_01 mantel_clock_01 brass_candleholders vintage_grandfather_clock_01 tea_set_01 vintage_oil_lamp side_table_01 marble_bust_01 treasure_chest desk_lamp_arm_01 GothicCommode_01 medical_box vintage_suitcase chinese_console_table
metal_office_desk modern_arm_chair_01 modern_coffee_table_01 classic_laptop potted_plant_04 pachira_aquatica_01 drawer_cabinet binder_notebook stationery_supplies modern_wooden_cabinet mid_century_lounge_chair clipboard 
antique_ceramic_vase_01 horse_statue_01 lion_head gothic_statue brass_vase_01 security_camera_01 metal_toolbox industrial_microscope modified_thermos magnifying_glass_01
security_camera_02 metal_stool_01 plastic_broom industrial_storage_cart fire_alarm dining_chair_02 WetFloorSign_01 utility_box_01 hand_truck`.split(/\s+/);
const TEXTURES = `dark_wood dark_paneled_wood herringbone_parquet quatrefoil_jacquard_fabric marble_01 marble_tiles concrete_floor_worn_001 concrete_wall_006 factory_brick brown_leather velour_velvet metal_plate metal_plate_02 large_grey_tiles grey_plaster rosewood_veneer1 dirty_carpet medieval_red_brick`.split(/\s+/);
const HDRIS = `modern_buildings_night sculpture_exhibition bank_vault empty_warehouse_01`.split(/\s+/);

const api = async (id) => (await fetch(`https://api.polyhaven.com/files/${id}`)).json();
async function save(url, file) {
  if (fs.existsSync(file)) return;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(r.status);
      fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
      return;
    } catch (e) { if (i === 3) throw new Error(`${url}: ${e.message}`); }
  }
}
const cli = path.resolve('node_modules/@gltf-transform/cli/bin/cli.js');
const failed = [];
// Seuls les objets vus de près ou de grande taille gardent des textures 1K (mémoire vidéo).
const BIG = /ArmChair|frame_0|grandfather|console_table|desk$|arm_chair|lounge|cabinet|gothic_statue|bust|crate_02|toolbox/;

async function model(id) {
  const out = `public/models/${id}.glb`;
  if (fs.existsSync(out)) return;
  const f = (await api(id)).gltf['1k'].gltf;
  const dir = `assets-src/${id}`;
  const src = `${dir}/${path.basename(new URL(f.url).pathname)}`;
  await save(f.url, src);
  for (const [rel, inc] of Object.entries(f.include)) {
    const dest = path.resolve(dir, rel);
    if (!dest.startsWith(path.resolve(dir) + path.sep)) throw new Error('chemin suspect ' + rel);
    await save(inc.url, dest);
  }
  execFileSync(process.execPath, [cli, 'optimize', src, out, '--compress', 'meshopt', '--texture-compress', 'webp',
    '--texture-size', BIG.test(id) ? '1024' : '512', '--simplify', 'true', '--simplify-error', '0.0008', '--flatten', 'false', '--join', 'false', '--instance', 'false', '--palette', 'false'], { stdio: 'pipe' });
}
async function texture(id) {
  const f = await api(id);
  for (const [k, short] of [['Diffuse', 'diff'], ['nor_gl', 'nor'], ['arm', 'arm']]) {
    const e = f[k]?.['1k']?.jpg;
    if (e) await save(e.url, `public/textures/${id}_${short}.jpg`); else failed.push(`${id}/${k}`);
  }
}
const jobs = [
  ...MODELS.map((m) => [m, () => model(m)]),
  ...TEXTURES.map((t) => [t, () => texture(t)]),
  ...HDRIS.map((h) => [h, async () => save((await api(h)).hdri['1k'].hdr.url, `public/hdri/${h}.hdr`)]),
];
await Promise.all(Array.from({ length: 6 }, async () => {
  while (jobs.length) { const [n, j] = jobs.shift(); try { await j(); } catch (e) { failed.push(`${n}: ${String(e.message).slice(0, 200)}`); } }
}));
console.log('Échecs :', failed.length ? failed : 'aucun');
