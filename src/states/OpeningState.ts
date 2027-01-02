import gsap from 'gsap';
import { WarehouseState } from './WarehouseState';
import { GameState } from './GameState';

/** Ouverture : noir, pluie, une lampe qui hésite, puis le titre. */
export class OpeningState extends GameState {
  readonly name = 'opening';
  private timeline: gsap.core.Timeline | null = null;
  private leaving = false;

  enter(): void {
    const { engine, warehouse, ui, sound, game } = this.ctx;
    const cam = engine.camera, v = warehouse.deskView;
    cam.fov = 42; cam.updateProjectionMatrix();
    cam.position.copy(v.eye).add({ x: 0.5, y: 0.25, z: 0.9 });
    cam.lookAt(v.look);
    sound.ambience({ pluie: 0.5, ambiance_entrepot: 0.4 });
    ui.opening.show(game.hasSave, () => this.leave(false), () => this.leave(true));
    void engine.transitionTo(warehouse.deskRig, warehouse.root.position, 0.02).then(() => this.play());
  }

  private play(): void {
    const { engine, warehouse, ui, sound } = this.ctx, level = engine.rig.level;
    level.value = 0; engine.scene.environmentIntensity = 0;
    const flick = (v: number, t: number) => ({ value: v, duration: t, ease: 'none' });
    this.timeline = gsap.timeline()
      .call(() => sound.play('tonnerre', 0.5), [], 0.6)
      .call(() => sound.play('lampe', 0.5), [], 2.2)
      .to(level, flick(0.7, 0.04), 2.25).to(level, flick(0.05, 0.09)).to(level, flick(0.5, 0.05)).to(level, flick(0, 0.12))
      .to(level, flick(0, 0.45)).to(level, flick(0.85, 0.05)).to(level, flick(0.2, 0.1)).to(level, flick(1, 0.3))
      .to(engine.scene, { environmentIntensity: 0.22, duration: 1 }, '<')
      .call(() => { ui.opening.reveal(); sound.play('sting', 0.4); }, [], '+=0.5');
    gsap.to(engine.camera.position, { x: warehouse.deskView.eye.x, y: warehouse.deskView.eye.y, z: warehouse.deskView.eye.z, duration: 14, ease: 'power1.out' });
  }

  override update(): void { this.ctx.warehouse.setDeskBulb(this.ctx.engine.rig.level.value); }

  /** Cliquer pendant la cinématique la fait avancer jusqu'au titre. */
  override onClick(): void { if (this.timeline && this.timeline.progress() < 1) this.timeline.progress(1); }

  private leave(reset: boolean): void {
    if (this.leaving) return;
    this.leaving = true;
    if (reset) this.ctx.game.resetAll();
    this.ctx.sound.play('porte', 0.45);
    this.ctx.game.changeState(new WarehouseState(this.ctx));
  }

  exit(): void {
    this.timeline?.kill();
    gsap.killTweensOf(this.ctx.engine.camera.position);
    this.ctx.warehouse.setDeskBulb(1);
    this.ctx.ui.opening.hide();
  }
}
