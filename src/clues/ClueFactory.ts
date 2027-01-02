import type { ClueData } from '../data/types';
import type { Clue } from './Clue';
import { DigitalClue } from './DigitalClue';
import { DocumentClue } from './DocumentClue';
import { ObjectClue } from './ObjectClue';

/**
 * PATRON FACTORY
 * Une seule décision, un seul produit : à partir des données, choisir la bonne
 * classe d'indice. À ne pas confondre avec CaseFactory (Abstract Factory), qui
 * crée toute une FAMILLE d'objets assortis pour une affaire.
 */
export class ClueFactory {
  create(data: ClueData): Clue {
    switch (data.type) {
      case 'document': return new DocumentClue(data);
      case 'object': return new ObjectClue(data);
      case 'digital': return new DigitalClue(data);
    }
  }
}
