import textes from '../data/textes.json';
import type { SuspectData } from '../data/types';
import { portraitSVG } from './portrait';

/** Un suspect et sa photo, tirée dans la teinte de l'affaire.
 * Le SVG est placé dans une image pour isoler ses identifiants internes. */
export class Suspect {
  readonly portrait: string;
  constructor(readonly data: SuspectData, tone: string) { this.portrait = `<img alt="${textes.photoOf} ${data.name}" src="data:image/svg+xml,${encodeURIComponent(portraitSVG(data.id, data.portrait, tone))}">`; }
  get id(): string { return this.data.id; }
}
