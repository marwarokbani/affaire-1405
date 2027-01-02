import type { GameManager } from '../core/GameManager';
import { CASES } from '../data';
import textes from '../data/textes.json';
import { CASE_IDS, type CaseId } from '../data/types';
import { h, Panel, stars } from './dom';

/** Étiquettes de carton posées au pied de chaque pièce. */
export class WarehouseLabels extends Panel {
  private labels = new Map<CaseId, HTMLElement>();
  constructor() { super('warehouse'); }
  show(game: GameManager, open: (id: CaseId) => void, hover: (id: CaseId | null) => void): void {
    this.labels.clear();
    const items = CASE_IDS.map((id) => {
      const c = CASES[id], p = game.getProgress(id);
      const el = h('button', { class: `case-label ${p.status}`, onclick: () => open(id), onmouseenter: () => hover(id), onmouseleave: () => hover(null), onfocus: () => hover(id), onblur: () => hover(null) },
        h('span', { class: 'num' }, `${textes.case} ${c.number}`), h('strong', {}, c.title), h('span', { class: 'kind' }, c.kind),
        p.status === 'resolue' ? h('span', { class: 'stamp' }, textes.solved) : p.status === 'perdue' ? h('span', { class: 'stamp lost' }, textes.lost) : p.found.length > 0 && h('span', { class: 'count' }, `${textes.cluesFound} ${p.found.length}/${c.clues.length}`),
        p.status === 'resolue' && stars(p.stars));
      this.labels.set(id, el);
      return el;
    });
    this.open(h('header', { class: 'place' }, h('h2', {}, textes.warehouse), h('p', {}, textes.warehouseHelp)), ...items);
  }
  place(id: CaseId, x: number, y: number): void { this.labels.get(id)?.style.setProperty('transform', `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -62%)`); }
  highlight(id: CaseId | null): void { this.labels.forEach((el, k) => el.classList.toggle('hot', k === id)); }
}
