import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { isPhone } from '../core/device';
import { boxUV } from './geometry';

const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const textures = new THREE.TextureLoader();
const models = new Map<string, Promise<THREE.Group>>();
const ready = new Map<string, THREE.Group>();
const maps = new Map<string, THREE.Texture>();
const hdris = new Map<string, Promise<THREE.DataTexture>>();
const pending: Promise<unknown>[] = [];
/** Dossier des modèles et textures : version légère sur téléphone. */
const BASE = isPhone ? 'mobile/' : '';
/** Attend que toutes les textures demandées soient arrivées. */
export const texturesReady = async (): Promise<void> => { await Promise.all(pending); };
let anisotropy = 4;
export const setAnisotropy = (n: number): void => { anisotropy = n; };

/** Charge des modèles une seule fois. À attendre avant d'appeler model(). */
export async function preload(ids: readonly string[]): Promise<void> {
  await Promise.all(ids.map((id) => {
    if (!models.has(id)) models.set(id, gltf.loadAsync(`${BASE}models/${id}.glb`).then((g) => { ready.set(id, g.scene); return g.scene; }));
    return models.get(id);
  }));
}

export interface ModelOptions {
  /** hauteur voulue en mètres (sinon taille d'origine) */
  height?: number;
  /** ne garder que les nœuds dont le nom correspond */
  only?: RegExp;
  exclude?: RegExp;
  tint?: number;
}

/** Copie un modèle, le recentre et le pose sur son sol (y = 0). */
export function model(id: string, o: ModelOptions = {}): THREE.Group {
  const source = ready.get(id);
  if (!source) throw new Error(`Modèle non chargé : ${id}`);
  const copy = source.clone(true);
  copy.updateMatrixWorld(true);
  const drop: THREE.Object3D[] = [];
  copy.traverse((n) => {
    if (!(n instanceof THREE.Mesh)) return;
    // GLTFLoader découpe un maillage multi-matériaux : le nom utile est alors sur le parent.
    const names = `${n.name} ${n.parent?.name ?? ''}`;
    if ((o.only && !o.only.test(names)) || (o.exclude && o.exclude.test(names))) { drop.push(n); return; }
    n.castShadow = n.receiveShadow = true;
    // Un verre « transmission » fait dessiner toute la scène deux fois : simple transparence à la place.
    const glass = n.material as THREE.MeshPhysicalMaterial;
    if (glass.transmission > 0) { glass.transmission = 0; glass.transparent = true; glass.opacity = 0.22; glass.depthWrite = false; n.castShadow = false; }
    if (o.tint !== undefined) { n.material = (n.material as THREE.MeshStandardMaterial).clone(); (n.material as THREE.MeshStandardMaterial).color.multiply(new THREE.Color(o.tint)); }
  });
  drop.forEach((n) => n.removeFromParent());
  const box = new THREE.Box3().setFromObject(copy, true);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const wrap = new THREE.Group();
  const s = o.height ? o.height / size.y : 1;
  copy.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));
  const inner = new THREE.Group();
  inner.add(copy);
  inner.scale.setScalar(s);
  wrap.add(inner);
  wrap.name = id;
  wrap.userData.size = size.multiplyScalar(s);
  return wrap;
}

/** Retrouve un nœud d'un modèle par son nom. */
export function part(root: THREE.Object3D, name: RegExp): THREE.Object3D {
  let hit: THREE.Object3D | null = null;
  root.traverse((n) => { if (!hit && name.test(n.name)) hit = n; });
  if (!hit) throw new Error(`Partie introuvable : ${name} dans ${root.name}`);
  return hit;
}

function map(file: string, srgb: boolean): THREE.Texture {
  let t = maps.get(file);
  if (!t) {
    pending.push(new Promise((done, fail) => { t = textures.load(`${BASE}textures/${file}.jpg`, done, undefined, () => fail(new Error(`texture ${file}`))); }));
    t = t!;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = anisotropy;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    maps.set(file, t);
  }
  return t;
}

const pbrCache = new Map<string, THREE.MeshStandardMaterial>();
/** Matériau PBR complet (couleur, relief, rugosité, métal, occlusion). */
export function pbr(id: string, o: { color?: number; rough?: number; metal?: number; bump?: number; env?: number } = {}): THREE.MeshStandardMaterial {
  const key = id + JSON.stringify(o);
  let m = pbrCache.get(key);
  if (!m) {
    const arm = map(`${id}_arm`, false);
    m = new THREE.MeshStandardMaterial({
      map: map(`${id}_diff`, true), normalMap: map(`${id}_nor`, false), roughnessMap: arm, metalnessMap: arm, aoMap: arm,
      color: o.color ?? 0xffffff, roughness: o.rough ?? 1, metalness: o.metal ?? 1, envMapIntensity: o.env ?? 1,
    });
    const b = o.bump ?? 1;
    m.normalScale.set(b, b);
    pbrCache.set(key, m);
  }
  return m;
}

export function hdri(id: string): Promise<THREE.DataTexture> {
  if (!hdris.has(id)) hdris.set(id, new HDRLoader().loadAsync(`hdri/${id}.hdr`).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; return t; }));
  return hdris.get(id)!;
}

export { boxUV };
