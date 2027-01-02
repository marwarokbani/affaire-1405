import { h } from './dom';

export interface Marker { x: number; y: number; name: string; done: boolean; hot: boolean }

/** Points dorés posés sur tout ce qui se fouille : on voit tout de suite où cliquer. */
export class Markers {
  readonly el = h('div', { class: 'markers' });
  private pool: HTMLElement[] = [];

  show(list: Marker[]): void {
    while (this.pool.length < list.length) { const m = h('div', { class: 'marker' }, h('i'), h('span')); this.pool.push(m); this.el.append(m); }
    this.pool.forEach((m, i) => {
      const d = list[i];
      m.hidden = !d;
      if (!d) return;
      m.style.transform = `translate(${d.x.toFixed(1)}px, ${d.y.toFixed(1)}px)`;
      m.classList.toggle('done', d.done); m.classList.toggle('hot', d.hot);
      const label = m.lastElementChild!;
      if (label.textContent !== d.name) label.textContent = d.name;
    });
  }
  clear(): void { this.show([]); }
}
