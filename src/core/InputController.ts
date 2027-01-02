import type { Object3D } from 'three';
import type { GameContext } from './GameContext';

const STEER: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, 1], KeyS: [0, -1] };

/** Traduit souris et clavier en actions, puis les confie à l'état courant. */
export class InputController {
  private down: { x: number; y: number } | null = null;
  private moved = false;
  private readonly touches = new Map<number, PointerEvent>();
  private readonly keys = new Set<string>();
  private pointer = { x: 0, y: 0, dirty: false };

  constructor(el: HTMLElement, private readonly ctx: GameContext) {
    el.addEventListener('pointerdown', (e) => { this.touches.set(e.pointerId, e); this.down = { x: e.clientX, y: e.clientY }; this.moved = false; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', (e) => {
      if (this.touches.size > 1) { this.pinch(e); return; }
      if (e.pointerType === 'mouse') this.pointer = { x: e.clientX, y: e.clientY, dirty: true };
      if (!this.down) return;
      if (!this.moved && Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) < (e.pointerType === 'mouse' ? 6 : 12)) return;
      this.moved = true;
      this.ctx.game.state?.onDrag(e.clientX - this.down.x, e.clientY - this.down.y);
      this.down = { x: e.clientX, y: e.clientY };
    });
    el.addEventListener('pointerup', (e) => { this.touches.delete(e.pointerId); if (this.down && !this.moved) this.ctx.game.state?.onClick(this.hits(e.clientX, e.clientY), { x: e.clientX, y: e.clientY }); this.down = null; });
    el.addEventListener('pointercancel', (e) => { this.touches.delete(e.pointerId); this.down = null; });
    addEventListener('contextmenu', (e) => e.preventDefault()); // appui long sur téléphone
    addEventListener('resize', () => this.ctx.game.state?.onResize());
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.ctx.game.state?.onWheel(e.deltaY); }, { passive: false });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') this.ctx.game.state?.onEscape(); });
    // Flèches, ou touches A/D/W/S selon leur position (donc Q/D/Z/S en AZERTY).
    addEventListener('keydown', (e) => { if (e.code in STEER) { this.keys.add(e.code); this.steer(); } });
    addEventListener('keyup', (e) => { if (this.keys.delete(e.code)) this.steer(); });
    addEventListener('blur', () => { this.keys.clear(); this.steer(); });
    // Le survol est calculé au plus une fois toutes les deux images.
    let n = 0;
    ctx.engine.onTick(() => { if (++n % 2 === 0 && this.pointer.dirty && !this.down) { this.pointer.dirty = false; this.ctx.game.state?.onHover(this.hits(this.pointer.x, this.pointer.y), this.pointer); } });
  }

  /** Deux doigts : écarter pour s'approcher, comme la molette. */
  private pinch(e: PointerEvent): void {
    const gap = () => { const [a, b] = [...this.touches.values()]; return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); };
    const before = gap();
    this.touches.set(e.pointerId, e);
    this.moved = true; this.down = { x: e.clientX, y: e.clientY };
    this.ctx.game.state?.onWheel((before - gap()) * 4);
  }

  private steer(): void {
    let x = 0, y = 0;
    for (const k of this.keys) { x += STEER[k][0]; y += STEER[k][1]; }
    this.ctx.game.state?.onSteer(Math.sign(x), Math.sign(y));
  }

  private hits(x: number, y: number) {
    const { game, warehouse, engine } = this.ctx, name = game.state?.name;
    let root: Object3D | null = null;
    if (name === 'warehouse') root = warehouse.hoverRoot;
    else if (name === 'investigation') root = Object.values(warehouse.cases).find((c) => c.root.visible)?.root ?? null;
    return root ? engine.pick(x, y, root) : [];
  }
}
