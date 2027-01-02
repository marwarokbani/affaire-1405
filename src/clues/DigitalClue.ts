import textes from '../data/textes.json';
import type { Object3D } from 'three';
import type { DigitalClueData } from '../data/types';
import { createTerminal } from '../engine/paper';
import { BaseClue } from './Clue';

/** Relevé affiché sur un écran : journal d'alarme, vidéo, badges. */
export class DigitalClue extends BaseClue<DigitalClueData> {
  readonly label = textes.labelDigital;
  readonly sound = 'ecran';
  readonly examSize = 0.24;
  createModel(): Object3D { return createTerminal(this.data.screen); }
}
