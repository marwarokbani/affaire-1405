import * as THREE from 'three';
import gsap from 'gsap';

type V3 = [number, number, number];
export interface SpotDef { pos: V3; target: V3; color: number; intensity: number; angle: number; penumbra?: number; flicker?: number }
export interface PointDef { pos: V3; color: number; intensity: number; distance?: number; flicker?: number }
export interface Grade { shadows: number; highlights: number; saturation: number; contrast: number }

/** Description complète de l'éclairage d'un lieu, en coordonnées locales. */
export interface RigDef {
  hdri: string;
  envIntensity: number;
  fog: { color: number; density: number };
  exposure: number;
  spots: SpotDef[];
  points: PointDef[];
  grade: Grade;
}

export const MAX_SPOTS = 4;
export const MAX_POINTS = 4;

/**
 * Réserve FIXE de lumières, réutilisée de pièce en pièce. Le nombre de lumières ne
 * change jamais : Three.js n'a donc pas à recompiler les matériaux, et la
 * transition entre deux lieux reste fluide.
 */
export class LightRig {
  readonly spots: THREE.SpotLight[] = [];
  readonly points: THREE.PointLight[] = [];
  private spotDefs: (SpotDef | undefined)[] = [];
  private pointDefs: (PointDef | undefined)[] = [];
  /** Niveau de chaque lumière (0 à 1), animé pendant les fondus et le survol. */
  readonly level = { value: 0 };
  readonly boost = [1, 1, 1, 1];
  private time = 0;

  constructor(private scene: THREE.Scene) {
    for (let i = 0; i < MAX_SPOTS; i++) {
      const l = new THREE.SpotLight(0xffffff, 0, 0, 0.5, 0.6, 2);
      l.castShadow = true;
      l.shadow.bias = -0.0004;
      l.shadow.normalBias = 0.02;
      l.shadow.radius = 5;
      l.shadow.camera.near = 0.15;
      l.shadow.camera.far = 16;
      scene.add(l, l.target);
      this.spots.push(l);
    }
    for (let i = 0; i < MAX_POINTS; i++) {
      const l = new THREE.PointLight(0xffffff, 0, 8, 2);
      scene.add(l);
      this.points.push(l);
    }
  }

  setShadowSize(size: number): void {
    for (const l of this.spots) {
      l.shadow.mapSize.set(size, size);
      l.shadow.map?.dispose();
      l.shadow.map = null;
    }
  }

  /** Place immédiatement les lumières ; leur niveau reste à la charge de l'appelant. */
  place(def: RigDef, origin: THREE.Vector3): void {
    this.spots.forEach((l, i) => {
      const d = (this.spotDefs[i] = def.spots[i]);
      this.boost[i] = 1;
      if (!d) return;
      l.position.set(...d.pos).add(origin);
      l.target.position.set(...d.target).add(origin);
      l.target.updateMatrixWorld();
      l.color.set(d.color);
      l.angle = d.angle;
      l.penumbra = d.penumbra ?? 0.6;
    });
    this.points.forEach((l, i) => {
      const d = (this.pointDefs[i] = def.points[i]);
      if (!d) return;
      l.position.set(...d.pos).add(origin);
      l.color.set(d.color);
      l.distance = d.distance ?? 8;
    });
    this.scene.updateMatrixWorld();
  }

  setBoost(index: number, value: number): void {
    gsap.to(this.boost, { [index]: value, duration: 0.6, overwrite: 'auto' });
  }

  update(dt: number): void {
    this.time += dt;
    const flick = (k = 0, i = 0) => {
      if (!k) return 1;
      const t = this.time * 9 + i * 17;
      return 1 - k * (0.5 + 0.5 * Math.sin(t) * Math.sin(t * 0.63 + 1.7) * Math.sin(t * 1.87 + 0.4));
    };
    this.spots.forEach((l, i) => { const d = this.spotDefs[i]; l.intensity = d ? d.intensity * this.level.value * this.boost[i] * flick(d.flicker, i) : 0; });
    this.points.forEach((l, i) => { const d = this.pointDefs[i]; l.intensity = d ? d.intensity * this.level.value * flick(d.flicker, i + 4) : 0; });
  }
}
