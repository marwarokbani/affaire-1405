import type { Engine } from '../engine/Engine';
import type { UI } from '../ui/UI';
import type { SoundPlayer } from '../audio/SoundPlayer';
import type { Warehouse } from '../world/Warehouse';
import type { GameManager } from './GameManager';

/** Services partagés, transmis à chaque état. */
export interface GameContext {
  game: GameManager;
  engine: Engine;
  ui: UI;
  sound: SoundPlayer;
  warehouse: Warehouse;
}
