import type { GameManager } from '../core/GameManager';
import { CASES } from '../data';
import textes from '../data/textes.json';
import { CASE_IDS } from '../data/types';
import { h, Panel, stars } from './dom';

export class FinalPanel extends Panel {
  constructor() { super('final'); }
  show(game: GameManager, back: () => void): void {
    this.open(h('h1', { lang: 'ar', dir: 'rtl' }, textes.title), h('h2', {}, textes.finalTitle), h('p', {}, textes.finalText),
      h('ul', {}, ...CASE_IDS.map((id) => h('li', {}, h('span', {}, `${CASES[id].number}. ${CASES[id].title}`), stars(game.getProgress(id).stars)))),
      h('p', { class: 'total' }, `${textes.finalScore}: ${game.totalStars}/12`), h('button', { class: 'tag', onclick: back }, textes.toWarehouse));
  }
}
