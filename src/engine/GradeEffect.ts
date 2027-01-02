import { BlendFunction, Effect } from 'postprocessing';
import { Color, Uniform } from 'three';

/** Étalonnage : teinte les ombres et les hautes lumières, règle contraste et saturation. */
export class GradeEffect extends Effect {
  readonly shadowTint: Color;
  readonly lightTint: Color;
  constructor() {
    const shadows = new Color(0x0a1018), lights = new Color(0xffffff);
    super('GradeEffect', /* glsl */ `
      uniform vec3 uShadow; uniform vec3 uLight; uniform float uSat; uniform float uContrast;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 c = inputColor.rgb;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, uSat);
        c += uShadow * pow(1.0 - clamp(l, 0.0, 1.0), 4.0);
        c *= mix(vec3(1.0), uLight, smoothstep(0.1, 0.9, l));
        c = 0.18 * pow(max(c, 0.0) / 0.18, vec3(uContrast)); // pivot au gris moyen : les noirs gardent leur détail
        outputColor = vec4(max(c, 0.0), inputColor.a);
      }`, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([['uShadow', new Uniform(shadows)], ['uLight', new Uniform(lights)], ['uSat', new Uniform(0.9)], ['uContrast', new Uniform(1.04)]]),
    });
    this.shadowTint = shadows;
    this.lightTint = lights;
  }
  set saturation(v: number) { this.uniforms.get('uSat')!.value = v; }
  get saturation(): number { return this.uniforms.get('uSat')!.value; }
  set contrast(v: number) { this.uniforms.get('uContrast')!.value = v; }
  get contrast(): number { return this.uniforms.get('uContrast')!.value; }
}
