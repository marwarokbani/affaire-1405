import type * as THREE from 'three';
import { ClueFactory } from '../clues/ClueFactory';
import { decorateClue } from '../clues/ClueDecorator';
import type { Clue } from '../clues/Clue';
import type { LoopName } from '../audio/SoundPlayer';
import type { CaseData } from '../data/types';
import type { RigDef } from '../engine/LightRig';
import { at, hitZone } from '../engine/geometry';
import type { Searchable } from '../search/Searchable';
import { SearchableItem } from '../search/SearchableItem';
import { Suspect } from '../suspects/Suspect';

export interface ViewDef { eye: [number, number, number]; look: [number, number, number]; fov: number }
/** Meubles d'une pièce ; les parties utiles à la fouille sont accessibles par leur nom. */
export class Furniture {
  private parts = new Map<string, THREE.Object3D>();
  constructor(readonly group: THREE.Group) {}
  register<T extends THREE.Object3D>(name: string, o: T): T { this.parts.set(name, o); return o; }
  get(name: string): THREE.Object3D {
    const o = this.parts.get(name);
    if (!o) throw new Error(`Meuble introuvable : ${name}`);
    return o;
  }
}

/**
 * PATRON ABSTRACT FACTORY
 * Chaque affaire a sa fabrique, qui crée une FAMILLE complète d'éléments assortis :
 * pièce, meubles, lumière, indices et suspects. Le reste du jeu ne connaît que cette
 * classe abstraite : ajouter une affaire = ajouter une fabrique et ses données.
 * (ClueFactory, elle, ne crée qu'UN type de produit : un indice.)
 */
export abstract class CaseFactory {
  protected readonly clueFactory = new ClueFactory();
  /** Appelé pendant les animations d'ouverture pour rafraîchir les ombres. */
  onMove: () => void = () => {};

  constructor(readonly data: CaseData) {}

  abstract readonly models: readonly string[];
  abstract readonly view: ViewDef;
  abstract readonly ambience: Partial<Record<LoopName, number>>;
  protected abstract readonly portraitTone: string;

  // ---------- La famille de produits ----------
  abstract createRoom(): THREE.Group;
  abstract createFurniture(): Furniture;
  abstract createLighting(): RigDef;
  abstract createClues(furniture: Furniture): Searchable[];
  createSuspects(): Suspect[] { return this.data.suspects.map((s) => new Suspect(s, this.portraitTone)); }

  // ---------- Aides communes aux fabriques ----------
  /** Fabrique l'indice (Factory), puis lui ajoute ses options (Décorateur). */
  protected clue(id: string): Clue {
    const data = this.data.clues.find((c) => c.id === id);
    if (!data) throw new Error(`Indice inconnu : ${id}`);
    return decorateClue(this.clueFactory.create(data), data);
  }

  /** Pose un indice dans la pièce ou dans un contenant. */
  protected place(id: string, parent: THREE.Object3D, pos: [number, number, number], rot: [number, number, number] = [0, 0, 0], zone = 0): SearchableItem {
    const clue = this.clue(id), object = clue.createModel();
    at(object, ...pos, rot[1], rot[0], rot[2]);
    if (zone) hitZone(object, zone);
    parent.add(object);
    return new SearchableItem(clue.title, object, clue);
  }

  /** Objet ordinaire : il répond, mais ne prouve rien. */
  protected ordinary(name: string, object: THREE.Object3D, remark: string): SearchableItem {
    return new SearchableItem(name, object, remark);
  }
}

/** Feuille posée à plat, vue depuis +Z, avec un angle. */
export const flat = (angle = 0): [number, number, number] => [-Math.PI / 2, 0, angle];
