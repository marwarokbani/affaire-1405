import type { Object3D } from 'three';
import textes from '../data/textes.json';
import type { ClueData } from '../data/types';
import { Clue } from './Clue';

/**
 * PATRON DÉCORATEUR
 * Un décorateur EST un indice et CONTIENT un indice. Il délègue tout à l'objet
 * emballé et ne change que ce qu'il ajoute. On évite ainsi une classe par
 * combinaison (DocumentRéversible, ObjetÀLaLoupe, DocumentRéversibleÀLaLoupe...).
 */
export abstract class ClueDecorator extends Clue {
  constructor(protected readonly inner: Clue) { super(); }
  get id(): string { return this.inner.id; }
  get title(): string { return this.inner.title; }
  get note(): string { return this.inner.note; }
  get essential(): boolean { return this.inner.essential; }
  get label(): string { return this.inner.label; }
  get sound(): string { return this.inner.sound; }
  get examSize(): number { return this.inner.examSize; }
  override get examTilt(): number { return this.inner.examTilt; }
  override get backNote(): string | null { return this.inner.backNote; }
  createModel(): Object3D { return this.inner.createModel(); }
}

/** Ajoute un verso : le joueur doit retourner l'indice pour lire la suite. */
export class ReversibleClue extends ClueDecorator {
  constructor(inner: Clue, private readonly verso: string) { super(inner); }
  override get backNote(): string { return this.verso; }
  override get label(): string { return `${this.inner.label}، ${textes.labelTwoSided}`; }
}

/** Ajoute un examen à la loupe : l'objet minuscule est présenté bien plus grand. */
export class MagnifiedClue extends ClueDecorator {
  override get examSize(): number { return this.inner.examSize * 1.15; }
  override get label(): string { return `${this.inner.label}، ${textes.labelMagnified}`; }
}

/** Empile les décorateurs demandés par les données. */
export function decorateClue(clue: Clue, data: ClueData): Clue {
  let result = clue;
  if (data.backNote) result = new ReversibleClue(result, data.backNote);
  if (data.type === 'object' && data.size < 0.06) result = new MagnifiedClue(result);
  return result;
}
