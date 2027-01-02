import * as THREE from 'three';
import gsap from 'gsap';
import type { ViewDef } from '../cases/CaseFactory';
import { adaptFov } from '../core/device';

const clamp = THREE.MathUtils.clamp;

/** Regard libre dans une pièce, et avancée en douceur vers un meuble fouillé. */
export class RoomCamera {
  private yaw = 0; private pitch = 0; private fov: number;
  private target = { yaw: 0, pitch: 0, fov: 58 };
  private baseYaw: number;
  private readonly eye: THREE.Vector3;
  private busy = false;
  private turn = { x: 0, y: 0 };
  focused = false;

  constructor(private camera: THREE.PerspectiveCamera, private view: ViewDef, private origin: THREE.Vector3) {
    this.eye = new THREE.Vector3(...view.eye).add(origin);
    const look = new THREE.Vector3(...view.look).add(origin);
    [this.yaw, this.pitch] = this.angles(this.eye, look);
    this.baseYaw = this.yaw;
    this.fov = this.wide(view.fov);
    this.target = { yaw: this.yaw, pitch: this.pitch, fov: this.fov };
  }

  private wide(fov: number): number { return adaptFov(fov, this.camera.aspect); }
  resize(): void { this.target.fov = this.wide(this.focused ? 46 : this.view.fov); }

  private angles(from: THREE.Vector3, to: THREE.Vector3): [number, number] {
    const d = to.clone().sub(from).normalize();
    return [Math.atan2(-d.x, -d.z), Math.asin(d.y)];
  }

  /** Vol continu du plafond jusqu'à hauteur d'homme, sans coupure. */
  flyIn(duration: number): Promise<void> {
    this.busy = true;
    const p0 = this.camera.position.clone(), q0 = this.camera.quaternion.clone(), f0 = this.camera.fov;
    const above = this.origin.clone().add(new THREE.Vector3(this.view.eye[0] * 0.5, 7.5, 3.4));
    const path = new THREE.CatmullRomCurve3([p0, p0.clone().lerp(above, 0.6).setY(12.5), above, this.eye.clone().setY(3.4), this.eye], false, 'centripetal');
    const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
    const down = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.25, this.yaw * 0.4, 0, 'YXZ'));
    const s = { t: 0 }, a = new THREE.Quaternion(), b = new THREE.Quaternion();
    return new Promise((done) => gsap.to(s, {
      t: 1, duration, ease: 'power2.inOut',
      onUpdate: () => {
        path.getPoint(s.t, this.camera.position);
        // Interpolation continue : on passe par « regarder vers le bas » sans à-coup.
        a.slerpQuaternions(q0, down, Math.min(1, s.t * 1.4)); b.slerpQuaternions(down, q1, THREE.MathUtils.smoothstep(s.t, 0.45, 1));
        this.camera.quaternion.slerpQuaternions(a, b, THREE.MathUtils.smoothstep(s.t, 0.3, 0.75));
        this.setFov(THREE.MathUtils.lerp(f0, this.fov, s.t));
      },
      onComplete: () => { this.busy = false; done(); },
    }));
  }

  private setFov(v: number): void { this.camera.fov = v; this.camera.updateProjectionMatrix(); }

  drag(dx: number, dy: number): void {
    if (this.busy) return;
    const k = 0.0048 * (this.fov / 58);
    this.look(dx * k, dy * k);
  }
  /** Rotation continue tant qu'une flèche est tenue. */
  steer(x: number, y: number): void { this.turn = { x, y }; }
  /** Tourne doucement le regard vers un point (indice demandé). */
  lookToward(point: THREE.Vector3): void {
    const [yaw, pitch] = this.angles(this.eye, point), d = yaw - this.target.yaw;
    this.look(Math.atan2(Math.sin(d), Math.cos(d)), pitch - this.target.pitch);
  }
  private look(yaw: number, pitch: number): void {
    this.target.yaw = clamp(this.target.yaw + yaw, this.baseYaw - 1.75, this.baseYaw + 1.75);
    this.target.pitch = clamp(this.target.pitch + pitch, -1.25, 0.6);
  }
  zoom(delta: number): void { this.target.fov = clamp(this.target.fov + delta * 0.03, 20, this.wide(64)); }

  /** S'approche d'un objet, légèrement en surplomb pour voir l'intérieur. */
  focus(point: THREE.Vector3): void {
    const flatDir = this.eye.clone().sub(point).setY(0).normalize();
    const pos = point.clone().addScaledVector(flatDir, point.y > 1.6 ? 1.05 : 0.8);
    pos.y = point.y > 1.6 ? point.y - 0.35 : Math.max(point.y + 0.72, 1.15);
    pos.x = clamp(pos.x, this.origin.x - 3.7, this.origin.x + 3.7);
    this.moveTo(pos, point, 46, true);
  }
  release(): void {
    this.moveTo(this.eye, new THREE.Vector3(...this.view.look).add(this.origin), this.view.fov, false);
  }
  private moveTo(pos: THREE.Vector3, look: THREE.Vector3, fov: number, focused: boolean): void {
    this.focused = focused;
    const [yaw, pitch] = this.angles(pos, look);
    this.baseYaw = yaw;
    fov = this.wide(fov);
    this.target = { yaw, pitch, fov };
    gsap.to(this.camera.position, { x: pos.x, y: pos.y, z: pos.z, duration: 1.1, ease: 'power2.inOut', overwrite: true });
    gsap.killTweensOf(this);
    gsap.to(this, { yaw, pitch, fov, duration: 1.1, ease: 'power2.inOut', onStart: () => { this.busy = true; }, onUpdate: () => this.apply(), onComplete: () => { this.busy = false; } });
  }

  update(dt: number): void {
    if (this.busy) return;
    if (this.turn.x || this.turn.y) this.look(-this.turn.x * dt * 1.5, this.turn.y * dt * 0.9);
    const k = 1 - Math.exp(-dt * 7);
    this.yaw += (this.target.yaw - this.yaw) * k;
    this.pitch += (this.target.pitch - this.pitch) * k;
    this.fov += (this.target.fov - this.fov) * k;
    this.apply();
  }
  private apply(): void {
    this.camera.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
    if (Math.abs(this.camera.fov - this.fov) > 0.001) this.setFov(this.fov);
  }
}
