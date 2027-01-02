import * as THREE from 'three';
import gsap from 'gsap';
import type { Clue } from '../clues/Clue';
import type { Searchable } from '../search/Searchable';
import { GameState } from './GameState';
import { adaptFov } from '../core/device';
import type { InvestigationState } from './InvestigationState';

const DIST = 0.385;

/** Examen : le même glisser qui tournait la tête fait ici tourner l'objet. */
export class ExaminationState extends GameState {
  readonly name = 'examination';
  private holder = new THREE.Group();
  private spin = new THREE.Group();
  private target = { x: 0, y: 0 };
  private backShown = false;
  private readonly front = new THREE.Vector3();
  private fov = 0;
  private width = 0;
  private turn = { x: 0, y: 0 };

  constructor(ctx: GameState['ctx'], private readonly from: InvestigationState, private readonly clue: Clue, private readonly source: Searchable | null) { super(ctx); }

  enter(): void {
    const { engine, ui, sound, game } = this.ctx;
    const obj = this.clue.createModel(), box = new THREE.Box3().setFromObject(obj, true), size = box.getSize(new THREE.Vector3());
    obj.position.sub(box.getCenter(new THREE.Vector3()));
    this.spin.add(obj);
    this.spin.scale.setScalar(this.clue.examSize / Math.max(size.x, size.y, size.z));
    this.spin.traverse((o) => { o.castShadow = false; o.receiveShadow = false; });
    this.holder.add(this.spin);
    this.width = this.clue.examSize * Math.max(size.x, size.z) / Math.max(size.x, size.y, size.z);
    const at = this.layout();
    this.holder.position.set(at.x, at.y - 0.34, at.z);
    engine.camera.add(this.holder);
    gsap.to(this.holder.position, { y: at.y, duration: 0.75, ease: 'power3.out' });
    this.spin.rotation.set(0.5, -0.9, 0);
    this.target.x = this.clue.examTilt;
    this.fov = engine.camera.fov;
    gsap.to(engine.camera, { fov: 44, duration: 0.7, ease: 'power2.out', onUpdate: () => engine.camera.updateProjectionMatrix() });
    if (this.source) this.source.object.visible = !this.isPickable();
    engine.setExamination(true);
    sound.play(this.clue.sound, 0.6);
    const isNew = game.addClue(this.from.caseId, this.clue.id);
    ui.examine.show(this.clue, isNew, { flip: () => this.flip(), close: () => this.leave() });
  }

  /** Objet à gauche de la fiche ; en portrait, objet en haut et fiche dessous. */
  private layout(): { x: number; y: number; z: number } {
    const aspect = this.ctx.engine.camera.aspect;
    if (aspect >= 1) return innerHeight <= 500 ? { x: -0.065, y: 0, z: -0.335 } : { x: -0.085, y: 0, z: -DIST };
    const t = Math.tan((44 / 2) * (Math.PI / 180)), z = Math.max(0.49, (this.width * 1.12) / (2 * t * aspect));
    return { x: 0, y: z * t * 0.38, z: -z };
  }
  override onResize(): void { this.fov = adaptFov(58, this.ctx.engine.camera.aspect); this.ctx.engine.camera.fov = 44; this.ctx.engine.camera.updateProjectionMatrix(); gsap.to(this.holder.position, { ...this.layout(), duration: 0.3, overwrite: true }); this.from.onResize(); }

  /** Les petits objets quittent leur place ; la porte du coffre, elle, reste au mur. */
  private isPickable(): boolean { return new THREE.Box3().setFromObject(this.source!.object).getSize(new THREE.Vector3()).length() < 0.8; }

  override update(dt: number): void {
    if (this.turn.x || this.turn.y) this.onDrag(this.turn.x * dt * 260, -this.turn.y * dt * 200);
    const k = 1 - Math.exp(-dt * 8), r = this.spin.rotation;
    r.x += (this.target.x - r.x) * k; r.y += (this.target.y - r.y) * k;
    if (!this.backShown && this.clue.backNote) {
      this.front.set(0, 0, 1).applyEuler(r);
      if (this.front.z < -0.55) { this.backShown = true; this.ctx.ui.examine.revealBack(this.clue.backNote); this.ctx.sound.play('papier', 0.4); }
    }
  }
  override onDrag(dx: number, dy: number): void { this.target.y += dx * 0.009; this.target.x = THREE.MathUtils.clamp(this.target.x + dy * 0.009, -1.4, 1.4); }
  override onWheel(d: number): void { gsap.to(this.holder.position, { z: THREE.MathUtils.clamp(this.holder.position.z - d * 0.0005, -0.75, -0.24), duration: 0.3 }); }
  override onSteer(x: number, y: number): void { this.turn = { x, y }; }
  override onEscape(): void { this.leave(); }
  private flip(): void { this.target.y = (Math.round(this.target.y / Math.PI) + 1) * Math.PI; this.target.x = this.clue.examTilt; }
  private leave(): void { this.ctx.sound.play('clic', 0.4); this.ctx.game.changeState(this.from); }

  exit(): void {
    const { engine, ui } = this.ctx;
    engine.setExamination(false);
    ui.examine.hide();
    gsap.killTweensOf(engine.camera);
    engine.camera.fov = this.fov; engine.camera.updateProjectionMatrix();
    engine.camera.remove(this.holder);
    this.holder.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    if (this.source) this.source.object.visible = true;
  }
}
