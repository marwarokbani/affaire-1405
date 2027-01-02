import type { SoundPlayer } from '../audio/SoundPlayer';
import textes from '../data/textes.json';
import type { Engine } from '../engine/Engine';
import { AccusationPanel } from './AccusationPanel';
import { h } from './dom';
import { ExaminePanel } from './ExaminePanel';
import { FinalPanel } from './FinalPanel';
import { Hud } from './Hud';
import { Markers } from './Markers';
import { Notebook } from './Notebook';
import { Opening } from './Opening';
import { paperTextures } from './textures';
import { VerdictPanel } from './VerdictPanel';
import { WarehouseLabels } from './WarehouseLabels';

/** Regroupe les panneaux HTML posés au-dessus de la scène 3D. */
export class UI {
  readonly opening = new Opening();
  readonly warehouse = new WarehouseLabels();
  readonly markers = new Markers();
  readonly hud = new Hud();
  readonly examine = new ExaminePanel();
  readonly notebook = new Notebook();
  readonly accusation = new AccusationPanel();
  readonly verdict = new VerdictPanel();
  readonly final = new FinalPanel();
  private captionEl = h('p', { class: 'caption', role: 'status' });
  private timer = 0;

  constructor(root: HTMLElement, engine: Engine, sound: SoundPlayer) {
    paperTextures();
    const mute = h('button', { class: 'link', onclick: () => { sound.toggleMute(); paint(); } });
    const quality = h('button', { class: 'link', onclick: () => { engine.setQuality(engine.quality === 'high' ? 'low' : 'high'); paint(); } });
    const paint = () => { mute.dataset.short = sound.muted ? 'off' : 'on'; quality.dataset.short = engine.quality === 'high' ? 'HD' : 'SD'; mute.ariaLabel = textes.mute; quality.ariaLabel = textes.quality; mute.textContent = `${textes.mute}: ${sound.muted ? textes.off : textes.on}`; quality.textContent = `${textes.quality}: ${engine.quality === 'high' ? textes.high : textes.low}`; };
    paint();
    root.append(this.markers.el, ...[this.opening, this.warehouse, this.hud, this.examine, this.notebook, this.accusation, this.verdict, this.final].map((p) => p.el), this.captionEl, h('div', { class: 'settings' }, quality, mute));
    root.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('button')) sound.play('clic', 0.35); });
  }

  caption(text: string, ms: number): void {
    clearTimeout(this.timer);
    this.captionEl.textContent = text;
    this.captionEl.classList.add('on');
    this.timer = window.setTimeout(() => this.clearCaption(), ms);
  }
  clearCaption(): void { this.captionEl.classList.remove('on'); }
  cursor(active: boolean): void { document.body.classList.toggle('can-search', active); }
}
