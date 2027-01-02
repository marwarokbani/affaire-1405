import * as THREE from 'three';
import type { Clue } from '../clues/Clue';

/** Résultat d'une fouille, interprété par l'état Investigation. */
export type SearchResult =
  | { kind: 'clue'; clue: Clue }
  | { kind: 'opened'; name: string; again: boolean }
  | { kind: 'remark'; text: string };

/**
 * PATRON COMPOSITE (composant)
 * Un objet simple et un contenant se fouillent de la même façon : search().
 * Le code qui appelle ne sait pas, et n'a pas besoin de savoir, lequel il manipule.
 */
export abstract class Searchable {
  parent: Searchable | null = null;
  private glowMaterials: THREE.MeshStandardMaterial[] = [];
  private hover = 0;
  private hint = 0;

  constructor(readonly name: string, readonly object: THREE.Object3D) {
    object.userData.searchable = this;
  }

  abstract search(): SearchResult;
  /** Tous les indices contenus ici, à n'importe quelle profondeur. */
  abstract getClues(): Clue[];
  /** L'élément à faire luire pour guider le joueur vers cet indice. */
  abstract locate(clueId: string): Searchable | null;
  /** Remet l'élément dans son état de départ (affaire recommencée). */
  abstract reset(): void;

  get isOpen(): boolean { return false; }
  /** Les éléments que le joueur peut fouiller maintenant (un contenant ouvert montre son contenu). */
  reachable(): Searchable[] { return [this]; }

  private localCenter: THREE.Vector3 | null = null;
  /** Centre de l'objet dans le monde, pour y poser un repère. */
  worldCenter(): THREE.Vector3 {
    if (!this.localCenter) {
      this.object.updateWorldMatrix(true, true);
      this.localCenter = this.object.worldToLocal(new THREE.Box3().setFromObject(this.object).getCenter(new THREE.Vector3()));
    }
    return this.object.localToWorld(this.localCenter.clone());
  }

  // ---------- Lueur (survol et indices) ----------
  setHover(on: boolean): void { this.hover = on ? 0.16 : 0; this.applyGlow(); }
  setHint(amount: number): void { this.hint = amount; this.applyGlow(); }

  private applyGlow(): void {
    if (!this.glowMaterials.length) this.prepareGlow();
    for (const m of this.glowMaterials) {
      m.emissiveIntensity = m.userData.baseEmissive + (this.hover + this.hint);
    }
  }

  /** Copie les matériaux pour que la lueur ne touche que cet objet. */
  private prepareGlow(): void {
    const visit = (o: THREE.Object3D) => {
      const owner = o.userData.searchable as Searchable | undefined;
      if (owner && owner !== this) return;
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial && !o.userData.noGlow) {
        const m = o.material.clone();
        const lit = m.emissive.getHex() !== 0;
        m.userData.baseEmissive = lit ? m.emissiveIntensity : 0;
        if (!lit) { m.emissive.set(0xffb45e); m.emissiveMap = m.map; }
        o.material = m;
        this.glowMaterials.push(m);
      }
      o.children.forEach(visit);
    };
    visit(this.object);
  }
}
