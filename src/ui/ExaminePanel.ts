import type { Clue } from '../clues/Clue';
import { isTouch } from '../core/device';
import textes from '../data/textes.json';
import { h, Panel } from './dom';

export class ExaminePanel extends Panel {
  private back = h('p', { class: 'back-note' });
  constructor() { super('examine'); }
  show(clue: Clue, isNew: boolean, a: { flip(): void; close(): void }): void {
    this.back = h('p', { class: 'back-note' });
    this.open(
      h('article', { class: 'note paper' }, h('span', { class: 'kind' }, clue.label), h('h3', {}, clue.title), h('p', {}, clue.note), this.back, h('span', { class: `stamp ${isNew ? '' : 'old'}` }, isNew ? textes.newClue : textes.seenClue)),
      h('footer', { class: 'tools' }, clue.backNote !== null && h('button', { class: 'tag', onclick: a.flip }, textes.flip), h('button', { class: 'tag', onclick: a.close }, textes.putDown)),
      h('p', { class: 'look-help' }, isTouch ? textes.rotateTouch : textes.rotate));
  }
  revealBack(text: string): void { this.back.textContent = text; this.back.classList.add('on'); }
}
