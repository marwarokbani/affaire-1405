import { GameState } from './GameState';
import { WarehouseState } from './WarehouseState';

/** Écran final, une fois les quatre affaires résolues. */
export class FinalState extends GameState {
  readonly name = 'final';
  enter(): void {
    const { ui, game, sound } = this.ctx;
    sound.ambience({ ambiance_entrepot: 0.3 }, 4000);
    ui.final.show(game, () => game.changeState(new WarehouseState(this.ctx)));
  }
  exit(): void { this.ctx.ui.final.hide(); }
}
