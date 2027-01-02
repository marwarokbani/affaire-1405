import textes from '../data/textes.json';
import type { Suspect } from '../suspects/Suspect';
import { h, Panel } from './dom';

export class AccusationPanel extends Panel {
  constructor() { super('accusation'); }
  show(suspects: Suspect[], left: number, accuse: (id: string) => void, cancel: () => void): void {
    let chosen: string | null = null;
    const confirm = h('button', { class: 'tag red', disabled: true, onclick: () => { if (chosen) accuse(chosen); } }, textes.confirm);
    const cards = suspects.map((s) => h('button', { class: 'card', 'aria-pressed': 'false', onclick: (e: Event) => {
      chosen = s.id; confirm.disabled = false;
      cards.forEach((c) => { const on = c === e.currentTarget; c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); });
    } }, h('div', { class: 'photo', html: s.portrait }), h('strong', {}, s.data.name), h('span', {}, s.data.job)));
    this.open(h('h2', {}, textes.accuseTitle), h('p', { class: 'help' }, `${textes.accuseHelp} ${textes.attemptsLeft}: ${left}.`), h('div', { class: 'cards' }, ...cards), h('footer', {}, h('button', { class: 'tag', onclick: cancel }, textes.reconsider), confirm));
  }
}
