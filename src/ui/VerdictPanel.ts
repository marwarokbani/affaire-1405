import type { AccusationResult, CaseProgress } from '../core/GameManager';
import textes from '../data/textes.json';
import type { CaseData } from '../data/types';
import type { Suspect } from '../suspects/Suspect';
import { h, Panel, stars } from './dom';

export class VerdictPanel extends Panel {
  constructor() { super('verdict'); }
  show(data: CaseData, accused: Suspect, result: AccusationResult, p: Readonly<CaseProgress>, a: { resume(): void; restart(): void; warehouse(): void }): void {
    const ok = result === 'correct';
    this.open(h('article', { class: `paper sheet ${result}` },
      h('div', { class: 'photo', html: accused.portrait }),
      h('div', { class: 'text' },
        h('span', { class: 'kind' }, `${textes.case} ${data.number} - ${data.title}`),
        h('h2', {}, ok ? textes.solvedTitle : result === 'wrong' ? textes.wrongTitle : textes.lostTitle),
        h('h3', {}, accused.data.name),
        ok ? h('p', {}, data.verdict.story) : h('p', {}, accused.data.cleared),
        ok ? h('div', {}, h('h4', {}, textes.proofs), h('ul', {}, ...data.verdict.proofs.map((t) => h('li', {}, t)))) : h('p', {}, h('b', {}, result === 'wrong' ? textes.wrongOnce : textes.lostText)),
        ok && stars(p.stars),
        h('footer', {}, result === 'wrong' ? h('button', { class: 'tag', onclick: a.resume }, textes.reconsider) : h('button', { class: 'tag', onclick: a.warehouse }, textes.toWarehouse), result === 'lost' && h('button', { class: 'tag red', onclick: a.restart }, textes.restart))),
      h('span', { class: 'stamp big' }, ok ? textes.guilty : result === 'wrong' ? textes.wrongTitle : textes.lost)));
  }
}
