import * as THREE from 'three';
import gsap from 'gsap';
import { CASE_IDS, type CaseId } from '../data/types';
import { GameState } from './GameState';
import { InvestigationState } from './InvestigationState';

/** Entrepôt vu du plafond : survoler éclaire une pièce, cliquer y descend. */
export class WarehouseState extends GameState {
  readonly name = 'warehouse';
  private hovered: CaseId | null = null;
  private ready = false;

  enter(): void {
    const { engine, warehouse, ui, sound, game } = this.ctx, cam = engine.camera;
    warehouse.showOnly(null);
    sound.ambience({ pluie: 0.42, ambiance_entrepot: 0.45 });
    const p0 = cam.position.clone(), q0 = cam.quaternion.clone(), f0 = cam.fov, end = warehouse.fitTop(cam.aspect), rig = warehouse.topRig;
    const m = new THREE.Matrix4().lookAt(end.eye, end.look, new THREE.Vector3(0, 1, 0)), q1 = new THREE.Quaternion().setFromRotationMatrix(m);
    const path = new THREE.CatmullRomCurve3([p0, p0.clone().add(new THREE.Vector3(0, 4.5, 0.8)), end.eye.clone().lerp(p0, 0.35).setY(14), end.eye], false, 'centripetal');
    const s = { t: 0 };
    void engine.transitionTo({ ...rig, fog: { ...rig.fog, density: rig.fog.density / end.far } }, warehouse.root.position, 3);
    gsap.to(s, {
      t: 1, duration: 3.2, ease: 'power2.inOut',
      onUpdate: () => { path.getPoint(s.t, cam.position); cam.quaternion.slerpQuaternions(q0, q1, THREE.MathUtils.smoothstep(s.t, 0.05, 0.95)); cam.fov = THREE.MathUtils.lerp(f0, end.fov, s.t); cam.updateProjectionMatrix(); },
      onComplete: () => {
        if (game.state !== this) return;
        this.ready = true;
        engine.showDetails(false);
        ui.warehouse.show(game, (id) => this.open(id), (id) => this.hover(id));
        this.placeLabels();
      },
    });
  }

  override onResize(): void {
    if (!this.ready) return;
    const cam = this.ctx.engine.camera, v = this.ctx.warehouse.fitTop(cam.aspect);
    cam.position.copy(v.eye); cam.lookAt(v.look); cam.fov = v.fov; cam.updateProjectionMatrix();
  }
  override update(): void { if (this.ready) this.placeLabels(); }
  private placeLabels(): void {
    const cam = this.ctx.engine.camera, v = new THREE.Vector3();
    for (const id of CASE_IDS) {
      v.copy(this.ctx.warehouse.cases[id].origin).add(new THREE.Vector3(0, 0.6, 3.9)).project(cam);
      this.ctx.ui.warehouse.place(id, ((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight);
    }
  }

  override onHover(hits: THREE.Intersection[]): void { if (this.ready) this.hover((hits[0]?.object.userData.caseId as CaseId) ?? null); }
  override onClick(hits: THREE.Intersection[]): void { const id = hits[0]?.object.userData.caseId as CaseId | undefined; if (this.ready && id) this.open(id); }

  private hover(id: CaseId | null): void {
    if (id === this.hovered) return;
    this.hovered = id;
    CASE_IDS.forEach((k, i) => this.ctx.engine.rig.setBoost(i, !id ? 1 : k === id ? 1.9 : 0.5));
    this.ctx.ui.warehouse.highlight(id);
    if (id) this.ctx.sound.play('clic', 0.25);
  }

  private open(id: CaseId): void {
    this.ready = false;
    this.ctx.game.changeState(new InvestigationState(this.ctx, this.ctx.warehouse.cases[id]));
  }

  exit(): void { this.ready = false; this.ctx.engine.showDetails(true); this.ctx.ui.warehouse.hide(); this.ctx.ui.cursor(false); }
}
