import textes from '../data/textes.json';
import { h, Panel } from './dom';

export class Opening extends Panel {
  constructor() { super('opening'); }
  show(hasSave: boolean, start: () => void, reset: () => void): void {
    this.el.classList.remove('title');
    this.open(
      h('div', { class: 'opening-title' }, h('h1', { lang: 'ar', dir: 'rtl' }, textes.title), h('p', {}, textes.subtitle)),
      h('div', { class: 'opening-actions' }, h('button', { class: 'tag', onclick: start }, hasSave ? textes.resume : textes.start), hasSave && h('button', { class: 'link', onclick: reset }, textes.newGame)),
      h('p', { class: 'skip' }, textes.skip));
  }
  reveal(): void { this.el.classList.add('title'); }
}
