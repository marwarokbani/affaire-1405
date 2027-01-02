import type { Object3D } from 'three';
import type { Clue } from '../clues/Clue';
import { Searchable, type SearchResult } from './Searchable';

/** Anime l'ouverture (true) ou la fermeture (false) d'un contenant. */
export type OpenAnimation = (open: boolean) => void;

/**
 * COMPOSITE (composite) : tiroir, coffre, boîte... Il contient des Searchable,
 * donc des objets simples OU d'autres contenants, sans limite de profondeur.
 */
export class Container extends Searchable {
  private readonly children: Searchable[] = [];
  private opened = false;

  constructor(name: string, object: Object3D, private readonly animate: OpenAnimation) { super(name, object); }

  add(...items: Searchable[]): this {
    for (const item of items) {
      item.parent = this;
      item.object.visible = this.opened;
      this.children.push(item);
    }
    return this;
  }

  override get isOpen(): boolean { return this.opened; }

  search(): SearchResult {
    const again = this.opened; // déjà ouvert : on se penche de nouveau dessus
    if (!again) {
      this.opened = true;
      this.animate(true);
      for (const c of this.children) c.object.visible = true;
    }
    return { kind: 'opened', name: this.name, again };
  }

  // Les opérations se propagent récursivement aux enfants.
  override reachable(): Searchable[] { return this.opened ? this.children.flatMap((c) => c.reachable()) : [this]; }
  getClues(): Clue[] { return this.children.flatMap((c) => c.getClues()); }

  locate(clueId: string): Searchable | null {
    for (const c of this.children) {
      const found = c.locate(clueId);
      // Contenant fermé : c'est lui qu'il faut ouvrir d'abord.
      if (found) return this.opened ? found : this;
    }
    return null;
  }

  reset(): void {
    this.setHint(0);
    this.children.forEach((c) => { c.reset(); c.object.visible = false; });
    if (this.opened) { this.opened = false; this.animate(false); }
  }
}
