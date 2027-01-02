import type { AccusationResult } from '../core/GameManager';
import { FinalState } from './FinalState';
import { GameState } from './GameState';
import { InvestigationState } from './InvestigationState';
import { WarehouseState } from './WarehouseState';

/** Verdict : explication, erreur ou affaire perdue. */
export class VerdictState extends GameState {
  readonly name = 'verdict';
  constructor(ctx: GameState['ctx'], private readonly from: InvestigationState, private readonly result: AccusationResult, private readonly accused: string) { super(ctx); }

  enter(): void {
    const { ui, sound, game } = this.ctx, scene = this.from.scene, suspect = scene.suspects.find((s) => s.id === this.accused)!;
    sound.play(this.result === 'correct' ? 'resolu' : 'echec', 0.7);
    if (this.result === 'correct') sound.play('sting', 0.35);
    ui.verdict.show(scene.factory.data, suspect, this.result, game.getProgress(this.from.caseId), {
      resume: () => game.changeState(this.from),
      restart: () => this.restart(),
      warehouse: () => game.changeState(this.result === 'correct' && game.allSolved ? new FinalState(this.ctx) : new WarehouseState(this.ctx)),
    });
  }
  private restart(): void {
    const { game } = this.ctx, scene = this.from.scene;
    game.restartCase(this.from.caseId);
    scene.reset();
    this.from.camera.release();
    game.changeState(this.from);
  }
  exit(): void { this.ctx.ui.verdict.hide(); }
}
