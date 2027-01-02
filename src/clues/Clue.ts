import type { Object3D } from 'three';
import type { ClueData } from '../data/types';

/** Ce que tout indice sait faire, décoré ou non. */
export abstract class Clue {
  abstract readonly id: string;
  abstract readonly title: string;
  abstract readonly note: string;
  abstract readonly essential: boolean;
  /** Étiquette affichée dans le carnet. */
  abstract readonly label: string;
  /** Son joué quand on prend l'indice en main. */
  abstract readonly sound: string;
  /** Taille de l'objet devant la caméra pendant l'examen. */
  abstract readonly examSize: number;
  /** Inclinaison de départ, pour voir l'intérieur d'une tasse ou d'un verre. */
  get examTilt(): number { return 0; }
  /** Texte révélé au verso ; null si l'indice n'a rien au dos. */
  get backNote(): string | null { return null; }
  /** Objet posé dans la pièce, à taille réelle. */
  abstract createModel(): Object3D;
}

/** Base commune des indices concrets : lit ses textes dans les données. */
export abstract class BaseClue<T extends ClueData> extends Clue {
  constructor(protected readonly data: T) { super(); }
  get id(): string { return this.data.id; }
  get title(): string { return this.data.title; }
  get note(): string { return this.data.note; }
  get essential(): boolean { return this.data.essential; }
}
