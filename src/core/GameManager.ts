import { CASES } from '../data';
import { CASE_IDS, type CaseId } from '../data/types';
import type { GameState } from '../states/GameState';

export const MAX_HINTS = 3;
export const MAX_ACCUSATIONS = 2;
const SAVE_KEY = 'affaire-1405';

export type CaseStatus = 'ouverte' | 'resolue' | 'perdue';
export interface CaseProgress {
  found: string[];
  hintsUsed: number;
  wrongAccusations: number;
  status: CaseStatus;
  stars: number;
}
export type AccusationResult = 'correct' | 'wrong' | 'lost';

const emptyProgress = (): CaseProgress => ({ found: [], hintsUsed: 0, wrongAccusations: 0, status: 'ouverte', stars: 0 });

/**
 * PATRON SINGLETON
 * Une seule partie existe : tout le jeu doit lire la même progression.
 * Le constructeur est privé, on passe toujours par GameManager.getInstance().
 * Il contient aussi l'état courant (patron State).
 */
export class GameManager {
  private static instance: GameManager | null = null;

  static getInstance(): GameManager {
    if (!GameManager.instance) GameManager.instance = new GameManager();
    return GameManager.instance;
  }

  private progress: Record<CaseId, CaseProgress>;
  private current: GameState | null = null;

  private constructor() {
    this.progress = this.load();
  }

  // ---------- Phases du jeu (patron State) ----------
  get state(): GameState | null { return this.current; }

  changeState(next: GameState): void {
    this.current?.exit();
    this.current = next;
    next.enter();
  }

  // ---------- Progression ----------
  getProgress(id: CaseId): Readonly<CaseProgress> { return this.progress[id]; }

  /** Renvoie true si l'indice est nouveau. */
  addClue(id: CaseId, clueId: string): boolean {
    const p = this.progress[id];
    if (p.found.includes(clueId)) return false;
    p.found.push(clueId);
    this.save();
    return true;
  }

  canAccuse(id: CaseId): boolean {
    const p = this.progress[id];
    return p.status === 'ouverte' && CASES[id].clues.filter((c) => c.essential).every((c) => p.found.includes(c.id));
  }

  hintsLeft(id: CaseId): number { return MAX_HINTS - this.progress[id].hintsUsed; }

  useHint(id: CaseId): boolean {
    if (this.hintsLeft(id) <= 0) return false;
    this.progress[id].hintsUsed++;
    this.save();
    return true;
  }

  accusationsLeft(id: CaseId): number { return MAX_ACCUSATIONS - this.progress[id].wrongAccusations; }

  accuse(id: CaseId, suspectId: string): AccusationResult {
    if (!this.canAccuse(id)) throw new Error("L'accusation n'est pas encore autorisée.");
    const p = this.progress[id];
    let result: AccusationResult;
    if (suspectId === CASES[id].culprit) {
      p.status = 'resolue';
      p.stars = GameManager.computeStars(p.hintsUsed, p.wrongAccusations);
      result = 'correct';
    } else {
      p.wrongAccusations++;
      result = p.wrongAccusations >= MAX_ACCUSATIONS ? 'lost' : 'wrong';
      if (result === 'lost') p.status = 'perdue';
    }
    this.save();
    return result;
  }

  /** Une erreur coûte autant que deux indices. 0-1 point : 3 étoiles, 2-3 : 2 étoiles, 4 et plus : 1. */
  static computeStars(hints: number, wrong: number): number {
    const penalty = hints + wrong * 2;
    return penalty <= 1 ? 3 : penalty <= 3 ? 2 : 1;
  }

  restartCase(id: CaseId): void { this.progress[id] = emptyProgress(); this.save(); }

  resetAll(): void { for (const id of CASE_IDS) this.progress[id] = emptyProgress(); this.save(); }

  get allSolved(): boolean { return CASE_IDS.every((id) => this.progress[id].status === 'resolue'); }
  get totalStars(): number { return CASE_IDS.reduce((n, id) => n + this.progress[id].stars, 0); }
  get hasSave(): boolean { return CASE_IDS.some((id) => this.progress[id].found.length > 0 || this.progress[id].hintsUsed > 0); }

  // ---------- Sauvegarde locale (aucun serveur) ----------
  private save(): void {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.progress)); } catch { /* stockage indisponible : on joue sans sauvegarde */ }
  }

  private load(): Record<CaseId, CaseProgress> {
    const fresh = Object.fromEntries(CASE_IDS.map((id) => [id, emptyProgress()])) as Record<CaseId, CaseProgress>;
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}');
      for (const id of CASE_IDS) if (Array.isArray(saved?.[id]?.found)) fresh[id] = { ...fresh[id], ...saved[id] };
    } catch { /* sauvegarde illisible : nouvelle partie */ }
    return fresh;
  }
}
