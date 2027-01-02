import type { GameManager } from '../core/GameManager';
import { isTouch } from '../core/device';
import textes from '../data/textes.json';
import type { CaseData } from '../data/types';
import { h, Panel } from './dom';

export interface HudActions { back(): void; stepBack(): void; hint(): void; notebook(): void; accuse(): void; turn(x: number): void }

/** Grosse flèche : on tourne tant qu'on appuie. */
const arrow = (side: string, label: string, x: number, turn: (x: number) => void) => h('button', {
  class: `turn ${side}`, 'aria-label': label, title: label, html: '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg>',
  onpointerdown: (e: PointerEvent) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); turn(x); },
  onpointerup: () => turn(0), onpointercancel: () => turn(0), onlostpointercapture: () => turn(0),
});

export class Hud extends Panel {
  private count = h('b'); private hints = h('b');
  private accuse = h('button', { class: 'tag red' }, textes.accuse);
  private step = h('button', { class: 'tag small step' }, textes.stepBack);
  private data: CaseData | null = null; private game: GameManager | null = null;
  constructor() { super('hud'); }

  show(data: CaseData, game: GameManager, a: HudActions): void {
    this.data = data; this.game = game;
    this.accuse = h('button', { class: 'tag red', onclick: a.accuse }, textes.accuse);
    this.step = h('button', { class: 'tag small step', onclick: a.stepBack }, textes.stepBack);
    this.open(
      h('header', { class: 'case-head' }, h('button', { class: 'tag small', onclick: a.back }, `→ ${textes.back}`), h('div', {}, h('span', {}, `${textes.case} ${data.number}`), h('h2', {}, data.title))),
      arrow('left', textes.turnLeft, -1, a.turn), arrow('right', textes.turnRight, 1, a.turn),
      this.step,
      h('footer', { class: 'tools' }, h('button', { class: 'tag', onclick: a.notebook }, `${textes.notebook} `, this.count), h('button', { class: 'tag', onclick: a.hint }, `${textes.hint} `, this.hints), this.accuse),
      h('p', { class: 'look-help' }, isTouch ? textes.lookHelpTouch : textes.lookHelp));
    this.refresh();
  }
  refresh(): void {
    if (!this.data || !this.game) return;
    const p = this.game.getProgress(this.data.id), ok = this.game.canAccuse(this.data.id);
    this.count.textContent = `${p.found.length}/${this.data.clues.length}`;
    this.hints.textContent = `${this.game.hintsLeft(this.data.id)}`;
    this.accuse.classList.toggle('locked', !ok);
    this.accuse.title = ok ? textes.accuseReady : textes.accuseLocked;
  }
  setFocused(on: boolean): void { this.step.classList.toggle('on', on); }
}
