import * as THREE from 'three';
import { noRaycast } from './geometry';

/** Horloge partagée par tous les shaders d'ambiance. */
export const uTime = { value: 0 };

/** Poussière en suspension dans un volume. */
export function dust(size: [number, number, number], count: number, color = 0xffe2b8, opacity = 0.5): THREE.Points {
  const pos = new Float32Array(count * 3), rnd = new Float32Array(count);
  for (let i = 0; i < count; i++) { for (let k = 0; k < 3; k++) pos[i * 3 + k] = (Math.random() - 0.5) * size[k]; rnd[i] = Math.random(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
    vertexShader: `attribute float aRnd; uniform float uTime; varying float vA;
      void main(){ vec3 p = position; float t = uTime*(.12+aRnd*.2)+aRnd*40.;
        p += vec3(sin(t),sin(t*.7+aRnd*9.),cos(t*.83))*.22;
        vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv;
        vA = (.35+.65*sin(t*2.+aRnd*30.)*.5+.3) * smoothstep(.4,1.4,-mv.z);
        gl_PointSize = min((1.+aRnd*aRnd*3.)*4./max(-mv.z,.6), 7.); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying float vA;
      void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(uColor, pow(smoothstep(.5,.0,d),1.6)*vA*uOpacity*.42); }`,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  return noRaycast(p);
}

/** Faisceau de lumière visible, du point « from » vers « to ». */
export function beam(from: THREE.Vector3Like, to: THREE.Vector3Like, r1: number, r2: number, color: number, opacity: number): THREE.Mesh {
  const a = new THREE.Vector3().copy(from as THREE.Vector3), b = new THREE.Vector3().copy(to as THREE.Vector3), len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r1, r2, len, 48, 1, true);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uTime, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-mv.xyz; vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity,uTime; varying vec2 vUv; varying vec3 vN,vV,vP;
      void main(){ float edge = pow(abs(dot(normalize(vN),normalize(vV))),2.4);
        float n = .78+.22*sin(vP.x*2.3+uTime*.25)*sin(vP.y*1.9-uTime*.18)*sin(vP.z*2.1+uTime*.21);
        float near = smoothstep(.2,1.6,length(vV));
        // vUv.y peut passer un peu sous zéro au bord : pow() donnerait un pixel invalide.
        gl_FragColor = vec4(uColor, edge*n*near*uOpacity*pow(max(vUv.y,0.),1.25)); }`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize());
  return noRaycast(mesh);
}

const NOISE = `float h21(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+7.1; a*=.5; } return s; }`;

/** Vitre sous la pluie, avec une vue floue derrière. */
export function rainWindow(w: number, h: number, view: THREE.Texture, o: { uv?: [number, number, number, number]; brightness?: number; tint?: number; rain?: number } = {}): THREE.Mesh {
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime, uMap: { value: view }, uRect: { value: new THREE.Vector4(...(o.uv ?? [0, 0, 1, 1])) }, uB: { value: o.brightness ?? 1 }, uTint: { value: new THREE.Color(o.tint ?? 0xffffff) }, uSize: { value: new THREE.Vector2(w, h) }, uRain: { value: o.rain ?? 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D uMap; uniform vec4 uRect; uniform float uTime,uB,uRain; uniform vec3 uTint; uniform vec2 uSize; varying vec2 vUv; ${NOISE}
      vec3 drops(vec2 uv,float t){ vec2 g=vec2(9.,2.6); vec2 u=uv*g; float col=floor(u.x); u.y+=t*(.25+h21(vec2(col,3.))*.5)+h21(vec2(col,1.))*9.; vec2 id=floor(u); vec2 f=fract(u)-.5; float r=h21(id);
        float x=(r-.5)*.6+sin(uv.y*22.+r*20.)*.05; float y=(fract(r*7.3)-.5)*.5; vec2 d=(f-vec2(x,y))/vec2(1.,g.x/g.y*.55); float drop=smoothstep(.13,.05,length(d*vec2(1.,3.4)));
        float trail=smoothstep(.06,.0,abs(f.x-x))*smoothstep(y-.02,y+.45,f.y)*.35; return vec3((f-vec2(x,y))*drop, max(drop,trail)*step(.35,r)); }
      void main(){ vec2 m=vUv*uSize; vec3 a=drops(m*1.1,uTime*.55), b=drops(m*2.3+4.7,uTime*.4);
        float beads=smoothstep(.72,.8,vn(m*42.))*.5; vec2 off=(a.xy*a.z*1.1+b.xy*b.z*.8)*uRain; vec2 uv=uRect.xy+(vUv+off*.35)*(uRect.zw-uRect.xy);
        float blur=mix(3.2,1.2,clamp(a.z+b.z,0.,1.)); vec3 c=textureLod(uMap,uv,blur).rgb; c=pow(c,vec3(1.35))*uB*uTint;
        c+=uTint*(a.z*.05+b.z*.03+beads*.022)*uRain; gl_FragColor=vec4(c,1.); }`,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}

/** Flammes procédurales : plusieurs plans croisés. */
export function fire(w: number, h: number): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime, uSeed: { value: i * 13.7 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float uTime,uSeed; varying vec2 vUv; ${NOISE}
        void main(){ vec2 p=vUv; float t=uTime*1.25; float n=fbm(vec2(p.x*4.2+uSeed,p.y*2.4-t*1.7)); float n2=fbm(vec2(p.x*9.+uSeed*2.,p.y*5.-t*2.9));
          float x=(p.x-.5)*2.+(n-.5)*1.1*p.y; float tongues=.62+.38*sin(p.x*13.+uSeed+sin(t+uSeed)*.8); float body=1.-abs(x)*1.12-p.y*1.25/tongues+(n*.95+n2*.45-.55);
          float a=smoothstep(.0,.55,body)*smoothstep(0.,.07,p.y); vec3 c=mix(vec3(.75,.07,.01),vec3(1.,.38,.05),smoothstep(.1,.6,body)); c=mix(c,vec3(1.,.83,.42),smoothstep(.55,1.15,body));
          gl_FragColor=vec4(c*a*1.5,a*.8); }`,
    });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w * (1 - i * 0.12), h * (1 - i * 0.1)), m);
    p.position.set((i % 2 ? 0.05 : -0.05) * i, (h * (1 - i * 0.1)) / 2, -0.1 + i * 0.07);
    p.rotation.y = (i % 2 ? 1 : -1) * 0.25 * i;
    g.add(p);
  }
  return noRaycast(g);
}
