import type { CaseProgress } from '../core/GameManager';
import textes from '../data/textes.json';
import type { CaseData } from '../data/types';
import type { Suspect } from '../suspects/Suspect';
import { h, Panel } from './dom';

/** Carnet : une page de preuves, une page par suspect. */
export class Notebook extends Panel {
  isOpen = false;
  constructor() { super('notebook'); this.el.addEventListener('click', (e) => { if (e.target === this.el) this.close(); }); }

  show(data: CaseData, p: Readonly<CaseProgress>, suspects: Suspect[], examine: (id: string) => void): void {
    this.isOpen = true;
    const body = h('div', { class: 'pages' });
    const tabs = h('nav', {});
    const show = (i: number) => { [...tabs.children].forEach((t, k) => t.classList.toggle('on', k === i)); body.replaceChildren(i === 0 ? this.clues(data, p, examine) : this.suspects(suspects)); };
    tabs.append(h('button', { onclick: () => show(0) }, `${textes.tabClues} ${p.found.length}/${data.clues.length}`), h('button', { onclick: () => show(1) }, textes.tabSuspects));
    show(0);
    this.open(h('div', { class: 'folder' }, tabs, h('button', { class: 'close', onclick: () => this.close() }, textes.close), h('div', { class: 'paper sheet' }, h('header', {}, h('span', {}, `${textes.case} ${data.number} - ${data.kind}`), h('h2', {}, data.title)), body)));
  }
  private clues(data: CaseData, p: Readonly<CaseProgress>, examine: (id: string) => void): HTMLElement {
    return h('ol', { class: 'clue-list' }, ...data.clues.map((c) => p.found.includes(c.id)
      ? h('li', {}, h('button', { onclick: () => examine(c.id) }, h('h3', {}, c.title), h('p', {}, c.note), c.backNote && h('p', { class: 'verso' }, c.backNote)))
      : h('li', { class: 'missing' }, h('h3', {}, textes.unknownClue))));
  }
  private suspects(list: Suspect[]): HTMLElement {
    return h('div', { class: 'suspect-list' }, ...list.map((s) => h('article', {}, h('div', { class: 'photo', html: s.portrait }), h('div', {}, h('h3', {}, s.data.name), h('p', { class: 'job' }, s.data.job), h('p', {}, h('b', {}, `${textes.link}: `), s.data.link), h('p', { class: 'said' }, `«${s.data.statement}»`)))));
  }
  close(): void { this.isOpen = false; this.hide(); }
}
