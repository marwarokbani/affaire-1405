import * as THREE from 'three';
import gsap from 'gsap';
import { preload } from '../engine/Assets';
import type { RigDef } from '../engine/LightRig';
import type { Searchable } from '../search/Searchable';
import type { Suspect } from '../suspects/Suspect';
import type { CaseFactory, Furniture } from './CaseFactory';

/**
 * Une affaire montée dans l'entrepôt. C'est le CLIENT de l'Abstract Factory :
 * il assemble les produits sans savoir de quelle affaire il s'agit.
 * Le décor est créé d'abord ; indices, lumière et suspects le sont ensuite, toujours
 * derrière l'écran de chargement.
 */
export class CaseScene {
  readonly root = new THREE.Group();
  lighting!: RigDef;
  suspects: Suspect[] = [];
  searchables: Searchable[] = [];
  private furniture!: Furniture;
  private prepared = false;

  constructor(readonly factory: CaseFactory, readonly origin: THREE.Vector3) { this.root.position.copy(origin); }

  async build(): Promise<void> {
    await preload(this.factory.models);
    this.root.add(this.factory.createRoom());
    this.furniture = this.factory.createFurniture();
    this.root.add(this.furniture.group);
    this.root.updateMatrixWorld(true);
  }

  prepare(onMove: () => void): void {
    if (this.prepared) return;
    this.prepared = true;
    this.factory.onMove = onMove;
    this.lighting = this.factory.createLighting();
    this.suspects = this.factory.createSuspects();
    this.searchables = this.factory.createClues(this.furniture);
    this.root.updateMatrixWorld(true);
  }

  /** Premier indice non trouvé, et l'élément à fouiller pour l'atteindre. */
  nextHint(found: readonly string[]): Searchable | null {
    const missing = this.searchables.flatMap((s) => s.getClues()).filter((c) => !found.includes(c.id)).sort((a, b) => Number(b.essential) - Number(a.essential))[0];
    if (!missing) return null;
    for (const s of this.searchables) { const hit = s.locate(missing.id); if (hit) return hit; }
    return null;
  }

  glow(target: Searchable): void {
    const v = { a: 0 };
    gsap.timeline({ onUpdate: () => target.setHint(v.a), onComplete: () => target.setHint(0) })
      .to(v, { a: 0.75, duration: 1.1, ease: 'sine.inOut', repeat: 7, yoyo: true });
  }

  reset(): void { this.searchables.forEach((s) => s.reset()); }
}
