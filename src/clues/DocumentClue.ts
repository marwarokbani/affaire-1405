import textes from '../data/textes.json';
import type { Object3D } from 'three';
import type { DocumentClueData } from '../data/types';
import { createSheet } from '../engine/paper';
import { BaseClue } from './Clue';

/** Lettre, registre, photo : une feuille imprimée, parfois des deux côtés. */
export class DocumentClue extends BaseClue<DocumentClueData> {
  readonly label = textes.labelDocument;
  readonly sound = 'papier';
  readonly examSize = 0.235;
  createModel(): Object3D { return createSheet(this.data.paper, this.data.back, ...this.data.size); }
}
