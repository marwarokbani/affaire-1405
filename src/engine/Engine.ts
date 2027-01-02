import * as THREE from 'three';
import gsap from 'gsap';
import { BloomEffect, DepthOfFieldEffect, EffectComposer, EffectPass, NoiseEffect, BlendFunction, RenderPass, SMAAEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { isPhone } from '../core/device';
import { hdri, setAnisotropy, texturesReady } from './Assets';
import { GradeEffect } from './GradeEffect';
import { LightRig, type RigDef } from './LightRig';

export type Quality = 'high' | 'low';
/** Calque des petits objets, invisibles à l'œil depuis le plafond. */
export const DETAIL_LAYER = 1;
/** Éclairage minimal au milieu d'un déplacement entre deux lieux. */
const DIM = { lamps: 0.16, ambient: 0.3 };
type Tick = (dt: number, time: number) => void;

/**
 * Le halo étale chaque pixel sur tout l'écran : un seul pixel invalide (NaN ou infini)
 * suffirait à noircir l'image entière. On l'écarte avant le flou.
 */
function ignoreBrokenPixels(bloom: BloomEffect): void {
  const material = bloom.luminancePass.fullscreenMaterial as THREE.ShaderMaterial, read = 'vec4 texel=texture2D(inputBuffer,vUv);';
  if (!material.fragmentShader.includes(read)) throw new Error('Shader du halo inattendu : revoir ignoreBrokenPixels.');
  material.fragmentShader = material.fragmentShader.replace(read, `${read} if (any(equal(floatBitsToUint(texel) & 0x7f800000u, uvec4(0x7f800000u)))) texel = vec4(0.0);`);
  material.needsUpdate = true;
}

/** Rendu, caméra, effets et souris. Ne connaît aucune règle du jeu. */
export class Engine {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(50, 1, 0.03, 90);
  readonly rig: LightRig;
  readonly examLight = new THREE.SpotLight(0xfff0dc, 0, 3, 0.7, 0.9, 1.4);
  quality: Quality = (localStorage.getItem('1405-qualite') as Quality) || (isPhone ? 'low' : 'high');

  private composer: EffectComposer;
  private ao: N8AOPostPass;
  private dofPass: EffectPass;
  private dof: DepthOfFieldEffect;
  private grade = new GradeEffect();
  private clock = new THREE.Timer();
  private ticks = new Set<Tick>();
  private shadowUntil = 0;
  private raycaster = new THREE.Raycaster();
  private envId = '';
  private roomLight = { level: 1, env: 0.3 };

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.toneMapping = THREE.NoToneMapping;
    setAnisotropy(Math.min(isPhone ? 2 : 8, this.renderer.capabilities.getMaxAnisotropy()));
    this.scene.background = new THREE.Color(0x020304);
    this.scene.fog = new THREE.FogExp2(0x05070a, 0.02);
    this.rig = new LightRig(this.scene);

    // Lampe de poche fixée à la caméra, utilisée seulement pendant l'examen.
    this.examLight.position.set(-0.25, 0.32, 0.12);
    this.examLight.target.position.set(-0.08, 0, -0.42);
    this.camera.add(this.examLight, this.examLight.target);
    this.scene.add(this.camera);
    this.camera.layers.enable(DETAIL_LAYER);
    this.raycaster.layers.enable(DETAIL_LAYER);

    this.composer = new EffectComposer(this.renderer, { frameBufferType: THREE.HalfFloatType });
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.ao = new N8AOPostPass(this.scene, this.camera, 16, 16);
    Object.assign(this.ao.configuration, { aoRadius: 0.5, distanceFalloff: 0.6, intensity: 2.2, halfRes: true, gammaCorrection: false, transparencyAware: false });
    this.ao.setQualityMode('Medium');
    this.composer.addPass(this.ao);
    this.dof = new DepthOfFieldEffect(this.camera, { focusDistance: 0.4, focusRange: 0.35, bokehScale: 4, resolutionScale: 0.5 });
    this.dofPass = new EffectPass(this.camera, this.dof);
    this.dofPass.enabled = false;
    this.composer.addPass(this.dofPass);
    const bloom = new BloomEffect({ intensity: 0.55, luminanceThreshold: 1.0, luminanceSmoothing: 0.3, mipmapBlur: true, radius: 0.72 });
    ignoreBrokenPixels(bloom);
    const noise = new NoiseEffect({ blendFunction: BlendFunction.OVERLAY, premultiply: false });
    noise.blendMode.opacity.value = 0.14;
    this.composer.addPass(new EffectPass(this.camera, bloom, new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }), this.grade, new VignetteEffect({ darkness: 0.5, offset: 0.3 }), noise));
    this.composer.addPass(new EffectPass(this.camera, new SMAAEffect()));

    this.setQuality(this.quality);
    addEventListener('resize', () => this.resize());
    this.renderer.setAnimationLoop((t) => this.frame(t));
  }

  // ---------- Boucle ----------
  onTick(fn: Tick): () => void { this.ticks.add(fn); return () => this.ticks.delete(fn); }
  private frame(t: number): void {
    if (!this.warm) return;
    this.clock.update(t);
    this.adapt(this.clock.getDelta());
    const dt = Math.min(this.clock.getDelta(), 0.05), time = this.clock.getElapsed();
    for (const fn of this.ticks) fn(dt, time);
    this.rig.update(dt);
    if (time < this.shadowUntil) this.renderer.shadowMap.needsUpdate = true;
    this.composer.render(dt);
  }

  /**
   * Prépare matériaux et textures derrière l'écran de chargement. Sans cela, la
   * carte graphique compile tout à la première image et l'ouverture se fige.
   */
  async prewarm(def: RigDef, origin: THREE.Vector3): Promise<void> {
    await texturesReady();
    this.scene.environment = await hdri(def.hdri); this.envId = def.hdri;
    this.scene.environmentIntensity = 0;
    this.rig.place(def, origin); this.rig.level.value = 0;
    const textures = new Set<THREE.Texture>();
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      for (const m of [o.material].flat()) for (const v of Object.values(m)) if (v instanceof THREE.Texture) textures.add(v);
    });
    // Même cible que le vrai rendu, sinon Three.js compilerait une autre variante.
    this.renderer.setRenderTarget(this.composer.inputBuffer);
    const compiled = this.renderer.compileAsync(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    await compiled;
    for (const t of textures) { this.renderer.initTexture(t); if (performance.now() - this.lastPause > 30) { await new Promise((r) => setTimeout(r)); this.lastPause = performance.now(); } }
    this.warm = true;
    this.refreshShadows(0.5);
    await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  }
  private warm = false;
  private lastPause = 0;

  /** Les ombres sont statiques ; on les recalcule seulement quand un objet bouge. */
  refreshShadows(seconds = 0.2): void { this.shadowUntil = this.clock.getElapsed() + seconds; }

  /** En qualité basse, on ne dessine pas les petits objets vus de très loin. */
  showDetails(on: boolean): void {
    if (on || this.quality === 'high') this.camera.layers.enable(DETAIL_LAYER); else this.camera.layers.disable(DETAIL_LAYER);
  }

  // ---------- Qualité ----------
  setQuality(q: Quality): void {
    this.quality = q;
    localStorage.setItem('1405-qualite', q);
    this.ao.enabled = q === 'high';
    this.rig.setShadowSize(isPhone ? (q === 'high' ? 1024 : 512) : q === 'high' ? 1536 : 768);
    this.ratioScale = 1;
    this.resize();
    this.refreshShadows(0.5);
  }
  private resize(): void {
    const ratio = isPhone ? Math.min(devicePixelRatio, this.sharp ? 2 : this.quality === 'high' ? 1.8 : 1.35) * this.ratioScale : this.quality === 'high' ? Math.min(devicePixelRatio, 1.25) : 0.75;
    this.renderer.setPixelRatio(ratio);
    this.composer.setSize(innerWidth, innerHeight);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
  }

  /** Sur téléphone, la netteté baisse d'un cran si l'image reste saccadée. */
  private ratioScale = 1;
  private sharp = false; // pleine netteté pour lire un document
  private slow = { time: 0, frames: 0 };
  private adapt(elapsed: number): void {
    if (!isPhone || elapsed > 0.5) return;
    this.slow.time += elapsed;
    if (++this.slow.frames < 60) return;
    if (this.slow.frames / this.slow.time < 27 && this.ratioScale > 0.6) { this.ratioScale *= 0.82; this.resize(); }
    this.slow = { time: 0, frames: 0 };
  }

  // ---------- Éclairage d'un lieu ----------
  /** Fondu : l'ancien éclairage s'éteint, le nouveau s'allume. */
  async transitionTo(def: RigDef, origin: THREE.Vector3, duration: number, onSwap?: () => void): Promise<void> {
    if (this.ratioScale < 1) { this.ratioScale = 1; this.resize(); } // chaque lieu a sa propre charge
    this.slow = { time: 0, frames: 0 };
    const env = await hdri(def.hdri);
    const fog = this.scene.fog as THREE.FogExp2;
    const g = def.grade;
    gsap.to(this.grade, { saturation: g.saturation, contrast: g.contrast, duration });
    const sh = new THREE.Color(g.shadows), hi = new THREE.Color(g.highlights), fc = new THREE.Color(def.fog.color);
    gsap.to(this.grade.shadowTint, { r: sh.r, g: sh.g, b: sh.b, duration });
    gsap.to(this.grade.lightTint, { r: hi.r, g: hi.g, b: hi.b, duration });
    gsap.to(fog.color, { r: fc.r, g: fc.g, b: fc.b, duration });
    gsap.to(fog, { density: def.fog.density, duration, ease: 'power2.in' });
    const fadeOut = this.rig.level.value > 0 ? duration * 0.42 : 0;
    await new Promise<void>((done) => {
      const tl = gsap.timeline({ onComplete: done });
      // On baisse la lumière sans jamais l'éteindre : le joueur garde l'image pendant le vol.
      tl.to(this.rig.level, { value: Math.min(this.rig.level.value, DIM.lamps), duration: fadeOut, ease: 'power2.in' });
      tl.to(this.scene, { environmentIntensity: Math.min(this.scene.environmentIntensity, DIM.ambient), duration: fadeOut }, 0);
      tl.call(() => {
        this.rig.place(def, origin);
        if (this.envId !== def.hdri) { this.scene.environment = env; this.envId = def.hdri; }
        onSwap?.();
        this.refreshShadows(0.6);
      });
      tl.to(this.rig.level, { value: def.exposure, duration: duration - fadeOut, ease: 'power2.out' });
      tl.to(this.scene, { environmentIntensity: def.envIntensity, duration: duration - fadeOut }, '<');
    });
  }

  // ---------- Examen rapproché ----------
  /** La pièce s'assombrit : l'objet reste lisible, même tenu juste sous une lampe. */
  setExamination(on: boolean): void {
    if (isPhone) { this.sharp = on; this.resize(); }
    this.dofPass.enabled = on && this.quality === 'high';
    if (on) this.roomLight = { level: this.rig.level.value, env: this.scene.environmentIntensity };
    gsap.to(this.rig.level, { value: this.roomLight.level * (on ? 0.1 : 1), duration: 0.5, overwrite: true });
    gsap.to(this.scene, { environmentIntensity: this.roomLight.env * (on ? 0.45 : 1), duration: 0.5, overwrite: true });
    gsap.to(this.examLight, { intensity: on ? 1.15 : 0, duration: 0.5, overwrite: true });
  }

  // ---------- Souris ----------
  pick(x: number, y: number, root: THREE.Object3D): THREE.Intersection[] {
    this.raycaster.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1), this.camera);
    return this.raycaster.intersectObject(root, true).filter((h) => { for (let o: THREE.Object3D | null = h.object; o; o = o.parent) if (!o.visible) return false; return true; });
  }
}
