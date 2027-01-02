import textes from '../data/textes.json';
import type { Object3D } from 'three';
import type { ObjectClueData } from '../data/types';
import { createProp } from '../world/props';
import { BaseClue } from './Clue';

/** Objet physique trouvé sur les lieux. */
export class ObjectClue extends BaseClue<ObjectClueData> {
  readonly label = textes.labelObject;
  readonly sound = 'objet';
  readonly examSize = 0.16;
  override get examTilt(): number { return 0.38; }
  createModel(): Object3D { return createProp(this.data.model, this.data.size); }
}
