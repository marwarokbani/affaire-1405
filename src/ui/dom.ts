import textes from '../data/textes.json';
type Child = Node | string | null | false | undefined;
/** Petit assistant pour construire l'interface sans framework. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') e.className = String(v);
    else if (k === 'html') e.innerHTML = String(v); // réservé à nos propres SVG
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else if (v !== false && v !== undefined) e.setAttribute(k, v === true ? '' : String(v));
  }
  e.append(...children.filter((c): c is Node | string => !!c));
  return e;
}

/** Base de tous les panneaux : apparition et disparition en fondu. */
export abstract class Panel {
  readonly el: HTMLElement;
  constructor(cls: string) { this.el = h('section', { class: `panel ${cls}` }); this.el.inert = true; }
  protected open(...content: Child[]): void {
    if (content.length) this.el.replaceChildren(...content.filter((c): c is Node | string => !!c));
    this.el.inert = false;
    requestAnimationFrame(() => this.el.classList.add('on'));
  }
  hide(): void { this.el.inert = true; this.el.classList.remove('on'); }
}

export const stars = (n: number, total = 3): HTMLElement => h('span', { class: 'stars', role: 'img', 'aria-label': `${n} ${textes.starsOf} ${total}` }, ...Array.from({ length: total }, (_, i) => h('i', { class: i < n ? 'won' : '', html: '<svg viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z"/></svg>' })));
