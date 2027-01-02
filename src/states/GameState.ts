import type { Intersection } from 'three';
import type { GameContext } from '../core/GameContext';

export interface Point { x: number; y: number }

/**
 * PATRON STATE
 * Chaque phase du jeu est une classe. La même action du joueur (cliquer, glisser,
 * appuyer sur Échap) produit un effet différent selon l'état courant, sans
 * aucun « if (phase === ...) » dans le reste du code.
 * Par défaut, un état ignore les entrées : il ne redéfinit que ce qui le concerne.
 */
export abstract class GameState {
  constructor(protected readonly ctx: GameContext) {}

  abstract readonly name: string;
  abstract enter(): void;
  abstract exit(): void;

  update(_dt: number): void {}
  onHover(_hits: Intersection[], _at: Point): void {}
  onClick(_hits: Intersection[], _at: Point): void {}
  onDrag(_dx: number, _dy: number): void {}
  onWheel(_delta: number): void {}
  /** Flèches du clavier ou de l'écran, de -1 à 1 sur chaque axe. */
  onSteer(_x: number, _y: number): void {}
  onEscape(): void {}
  /** Fenêtre redimensionnée ou téléphone tourné. */
  onResize(): void {}
}
