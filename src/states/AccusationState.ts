import { GameState } from './GameState';
import type { InvestigationState } from './InvestigationState';
import { VerdictState } from './VerdictState';

/** Accusation : la pièce s'efface, il reste quatre visages et une signature. */
export class AccusationState extends GameState {
  readonly name = 'accusation';
  constructor(ctx: GameState['ctx'], private readonly from: InvestigationState) { super(ctx); }

  enter(): void {
    const { ui, game, sound } = this.ctx, id = this.from.caseId;
    sound.play('papier', 0.5);
    ui.accusation.show(this.from.scene.suspects, game.accusationsLeft(id), (s) => this.accuse(s), () => this.onEscape());
  }
  private accuse(suspectId: string): void {
    const { game, sound } = this.ctx;
    sound.play('tampon', 0.8);
    const result = game.accuse(this.from.caseId, suspectId);
    game.changeState(new VerdictState(this.ctx, this.from, result, suspectId));
  }
  override onEscape(): void { this.ctx.game.changeState(this.from); }
  exit(): void { this.ctx.ui.accusation.hide(); }
}
