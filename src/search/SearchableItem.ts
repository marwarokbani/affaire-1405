import type { Object3D } from 'three';
import type { Clue } from '../clues/Clue';
import { Searchable, type SearchResult } from './Searchable';

/** COMPOSITE (feuille) : un objet simple, porteur d'un indice ou tout à fait ordinaire. */
export class SearchableItem extends Searchable {
  constructor(name: string, object: Object3D, private readonly content: Clue | string) {
    super(name, object);
  }
  search(): SearchResult {
    return typeof this.content === 'string' ? { kind: 'remark', text: this.content } : { kind: 'clue', clue: this.content };
  }
  getClues(): Clue[] { return typeof this.content === 'string' ? [] : [this.content]; }
  locate(clueId: string): Searchable | null { return this.getClues().some((c) => c.id === clueId) ? this : null; }
  reset(): void { this.setHint(0); }
}
