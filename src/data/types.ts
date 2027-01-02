/** Types des données d'affaire. Aucune logique ici : seulement la forme des données. */
export type CaseId = 'study' | 'office' | 'museum' | 'bank';
export const CASE_IDS: CaseId[] = ['study', 'office', 'museum', 'bank'];

/** Contenu imprimé sur une feuille, dessiné sur un canvas (voir engine/paper.ts). */
export interface PaperData {
  style: 'manuscrit' | 'machine' | 'registre' | 'etiquette' | 'billet' | 'photo';
  heading?: string;
  lines: string[];
  signature?: string;
  stamp?: string;
}

export interface ScreenData { title: string; lines: string[]; highlight?: number }

interface ClueBase {
  id: string;
  title: string;
  /** Texte lu pendant l'examen. */
  note: string;
  /** Texte révélé quand le joueur retourne l'objet. */
  backNote?: string;
  /** Un indice essentiel est nécessaire pour débloquer l'accusation. */
  essential: boolean;
}
export interface DocumentClueData extends ClueBase { type: 'document'; paper: PaperData; back?: PaperData; size: [number, number] }
export interface ObjectClueData extends ClueBase { type: 'object'; model: string; /** hauteur réelle en mètres */ size: number }
export interface DigitalClueData extends ClueBase { type: 'digital'; screen: ScreenData }
export type ClueData = DocumentClueData | ObjectClueData | DigitalClueData;

export interface PortraitData {
  hair: 'court' | 'degarni' | 'chignon' | 'long' | 'carre' | 'gomine';
  hairTone: number;
  jaw: number;
  age: number;
  glasses?: boolean;
  beard?: 'moustache' | 'barbe';
  outfit: 'costume' | 'robe' | 'blouse' | 'uniforme' | 'col';
  feminine?: boolean;
  tilt?: number;
}

export interface SuspectData {
  id: string;
  name: string;
  job: string;
  link: string;
  statement: string;
  portrait: PortraitData;
  /** Explication donnée si le joueur accuse cette personne à tort. */
  cleared: string;
}

export interface CaseData {
  id: CaseId;
  number: number;
  title: string;
  kind: string;
  intro: string;
  culprit: string;
  clues: ClueData[];
  suspects: SuspectData[];
  verdict: { story: string; proofs: string[] };
}
