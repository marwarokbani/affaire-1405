import * as THREE from 'three';
import type { CaseScene } from '../cases/CaseScene';
import type { Clue } from '../clues/Clue';
import type { Searchable } from '../search/Searchable';
import { isTouch } from '../core/device';
import textes from '../data/textes.json';
import { AccusationState } from './AccusationState';
import { ExaminationState } from './ExaminationState';
import { GameState, type Point } from './GameState';
import { RoomCamera } from './RoomCamera';
import { WarehouseState } from './WarehouseState';

/** Enquête : regarder, fouiller, ouvrir. */
export class InvestigationState extends GameState {
  readonly name = 'investigation';
  readonly camera: RoomCamera;
  private hovered: Searchable | null = null;
  private entered = false;
  private ready = false;
  /** Objets ordinaires déjà regardés : leur repère s'efface. */
  private readonly seen = new Set<Searchable>();
  private spots: { target: Searchable; x: number; y: number }[] = [];

  constructor(ctx: GameState['ctx'], readonly scene: CaseScene) {
    super(ctx);
    this.camera = new RoomCamera(ctx.engine.camera, scene.factory.view, scene.origin);
  }
  get caseId() { return this.scene.factory.data.id; }

  enter(): void {
    if (this.entered) { this.showHud(); return; } // retour d'un examen ou d'une accusation
    this.entered = true;
    const { engine, warehouse, sound, ui, game } = this.ctx;
    // Affaire terminée : on la rouvre comme une nouvelle enquête.
    if (game.getProgress(this.caseId).status !== 'ouverte') { game.restartCase(this.caseId); this.scene.reset(); this.seen.clear(); }
    sound.ambience(this.scene.factory.ambience, 3000);
    sound.play('pas', 0.35);
    void engine.transitionTo(this.scene.lighting, this.scene.origin, 3.2, () => undefined);
    void this.camera.flyIn(3.2).then(() => {
      if (game.state !== this) return;
      warehouse.showOnly(this.caseId);
      engine.refreshShadows(0.3);
      this.showHud();
      ui.caption(this.scene.factory.data.intro, 9000);
    });
  }

  private showHud(): void {
    this.ready = true;
    const { ui, game } = this.ctx, data = this.scene.factory.data;
    ui.hud.show(data, game, {
      back: () => this.leave(), stepBack: () => this.stepBack(), hint: () => this.giveHint(),
      notebook: () => this.openNotebook(), accuse: () => this.accuse(), turn: (x) => this.onSteer(x, 0),
    });
    ui.hud.setFocused(this.camera.focused);
  }

  override update(dt: number): void { this.camera.update(dt); if (this.ready) this.placeMarkers(); }
  override onSteer(x: number, y: number): void { this.camera.steer(x, y); }
  override onDrag(dx: number, dy: number): void { this.camera.drag(dx, dy); }
  override onWheel(d: number): void { this.camera.zoom(d); }

  /**
   * L'objet visé par la souris. Un contenant ouvert laisse passer le clic vers
   * ce qu'il contient ; un mur ou un meuble ordinaire l'arrête.
   */
  private resolve(hits: THREE.Intersection[]): Searchable | null {
    let fallback: Searchable | null = null;
    for (const h of hits) {
      let s: Searchable | null = null;
      for (let o: THREE.Object3D | null = h.object; o && !s; o = o.parent) s = (o.userData.searchable as Searchable) ?? null;
      if (!s) return fallback;
      if (!s.isOpen) return s;
      fallback ??= s;
    }
    return fallback;
  }

  /** Un repère par élément accessible, projeté à l'écran. */
  private placeMarkers(): void {
    const { engine, game, ui } = this.ctx, found = game.getProgress(this.caseId).found, v = new THREE.Vector3();
    engine.camera.updateMatrixWorld();
    this.spots = this.scene.searchables.flatMap((s) => s.reachable()).flatMap((target) => {
      v.copy(target.worldCenter()).project(engine.camera);
      const x = ((v.x + 1) / 2) * innerWidth, y = ((1 - v.y) / 2) * innerHeight;
      return v.z < 1 && x > 0 && y > 0 && x < innerWidth && y < innerHeight ? [{ target, x, y }] : [];
    });
    if (isTouch) this.spread();
    ui.markers.show(this.spots.map(({ target, x, y }) => {
      const clues = target.getClues();
      return { x, y, name: target.name, hot: target === this.hovered, done: clues.length ? clues.every((c) => found.includes(c.id)) : this.seen.has(target) };
    }));
  }

  /** Au doigt, deux repères collés seraient impossibles à viser : on les écarte. */
  private spread(): void {
    const GAP = 46;
    for (let n = 0; n < 4; n++) for (let i = 0; i < this.spots.length; i++) for (let j = i + 1; j < this.spots.length; j++) {
      const a = this.spots[i], b = this.spots[j], dx = b.x - a.x || 0.01, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= GAP) continue;
      const k = (GAP - d) / 2 / d;
      a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k;
    }
  }

  /** Clic indulgent : le repère sous la souris, sinon l'objet visé, sinon le repère le plus proche. */
  private aim(hits: THREE.Intersection[], at: Point): Searchable | null {
    const near = (radius: number) => this.spots.map((s) => ({ s, d: Math.hypot(s.x - at.x, s.y - at.y) })).filter((o) => o.d < radius).sort((a, b) => a.d - b.d)[0]?.s.target ?? null;
    return near(isTouch ? 26 : 20) ?? this.resolve(hits) ?? near(60);
  }

  override onHover(hits: THREE.Intersection[], at: Point): void {
    if (!this.ready) return;
    const target = this.aim(hits, at);
    if (target === this.hovered) return;
    this.hovered?.setHover(false);
    this.hovered = target;
    target?.setHover(true);
    this.ctx.ui.cursor(!!target);
  }

  /** Un seul appel, search(), que l'objet soit simple ou contenant (Composite). */
  override onClick(hits: THREE.Intersection[], at: Point): void {
    const target = this.ready ? this.aim(hits, at) : null;
    if (!target) return;
    const { ui, sound } = this.ctx, result = target.search();
    this.seen.add(target);
    switch (result.kind) {
      case 'clue': this.examine(result.clue, target); break;
      case 'opened':
        if (!result.again) sound.play('ouvrir', 0.55);
        ui.caption(target.getClues().length === 0 ? `${result.name}. ${textes.empty}` : result.name, 2600);
        this.camera.focus(new THREE.Box3().setFromObject(target.object).getCenter(new THREE.Vector3()));
        ui.hud.setFocused(true);
        this.hovered?.setHover(false); this.hovered = null;
        break;
      case 'remark': sound.play('clic', 0.3); ui.caption(result.text, 4500); break;
    }
  }

  examine(clue: Clue, source: Searchable | null): void {
    this.ctx.game.changeState(new ExaminationState(this.ctx, this, clue, source));
  }

  private openNotebook(): void {
    const { ui, game, sound } = this.ctx;
    sound.play('papier', 0.5);
    ui.notebook.show(this.scene.factory.data, game.getProgress(this.caseId), this.scene.suspects, (id) => {
      const clue = this.scene.searchables.flatMap((s) => s.getClues()).find((c) => c.id === id);
      if (clue) { ui.notebook.close(); this.examine(clue, null); }
    });
  }

  private giveHint(): void {
    const { game, ui, sound } = this.ctx, target = this.scene.nextHint(game.getProgress(this.caseId).found);
    if (!target) return ui.caption(textes.allFound, 3000);
    if (!game.useHint(this.caseId)) return ui.caption(textes.noHints, 3000);
    if (this.camera.focused) this.stepBack();
    sound.play('indice', 0.5);
    this.camera.lookToward(target.worldCenter());
    this.scene.glow(target);
    ui.caption(textes.hintGiven, 4500);
    ui.hud.refresh();
  }

  private accuse(): void {
    if (!this.ctx.game.canAccuse(this.caseId)) return this.ctx.ui.caption(textes.accuseLocked, 3200);
    this.ctx.game.changeState(new AccusationState(this.ctx, this));
  }

  private stepBack(): void { this.camera.release(); this.ctx.ui.hud.setFocused(false); }
  private leave(): void { this.ctx.sound.play('pas', 0.35); this.ctx.game.changeState(new WarehouseState(this.ctx)); }

  override onResize(): void { this.camera.resize(); }
  override onEscape(): void {
    if (this.ctx.ui.notebook.isOpen) this.ctx.ui.notebook.close();
    else if (this.camera.focused) this.stepBack();
  }

  exit(): void {
    this.ready = false;
    this.camera.steer(0, 0); this.ctx.ui.markers.clear();
    this.hovered?.setHover(false); this.hovered = null;
    this.ctx.ui.hud.hide(); this.ctx.ui.notebook.close(); this.ctx.ui.cursor(false); this.ctx.ui.clearCaption();
  }
}
