import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { Quality, SettingsData } from './Settings';
import { WorldPass } from './WorldPass';

/** Everything the "worn camera" look needs, in one pass to keep it cheap. */
const LensShader = {
  uniforms: {
    tDiffuse: { value: null },
    aspect: { value: 1 },
    time: { value: 0 },
    fisheye: { value: 0 },
    vignette: { value: 0 },
    grain: { value: 0 },
    blur: { value: new THREE.Vector2() },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float aspect, time, fisheye, vignette, grain; uniform vec2 blur;
    varying vec2 vUv;
    float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    void main(){
      vec2 c = vUv - .5;
      vec2 a = vec2(c.x*aspect, c.y);
      float r2 = dot(a,a);
      float corner = .25*(aspect*aspect+1.);
      // Dividing by the corner value keeps every sample inside the picture.
      vec2 uv = .5 + c*(1.+fisheye*r2)/(1.+fisheye*corner);
      vec3 col = texture2D(tDiffuse, uv).rgb;
      if (dot(blur,blur) > 1e-7) {
        for (int i=1;i<7;i++) col += texture2D(tDiffuse, clamp(uv + blur*(float(i)/6.-.5), .001, .999)).rgb;
        col /= 7.;
      }
      // Like a print: a little more bite, cool in the shade and warm in the light.
      float l0 = dot(col, vec3(.3,.59,.11));
      col = mix(vec3(l0), col, 1.1);
      col = mix(col, col*col*(3.-2.*col), .28);
      col += mix(vec3(-.004,.004,.014), vec3(.016,.006,-.014), smoothstep(.1,.75,l0));
      float edge = smoothstep(.25, 1.05, sqrt(r2/corner));
      col *= 1. - vignette*.75*edge;
      float lum = dot(col, vec3(.3,.59,.11));
      col += (hash(gl_FragCoord.xy + fract(time)*431.) - .5) * grain * .11 * (1.-.6*lum);
      gl_FragColor = vec4(col, 1.);
    }`,
};

export const QUALITY: Record<Quality, { maxDpr: number; samples: number; sunMap: number; torchShadow: boolean; lampShadow: boolean; /** Percent of grass drawn. */ grass: number; /** Shade in corners and under things, 0 to 1. */ shade: number; bloom: number; clouds: boolean }> = {
  low: { maxDpr: 1, samples: 0, sunMap: 1024, torchShadow: false, lampShadow: false, grass: 30, shade: 0, bloom: 0, clouds: false },
  medium: { maxDpr: 1.25, samples: 4, sunMap: 2048, torchShadow: true, lampShadow: false, grass: 70, shade: 0.85, bloom: 0.2, clouds: true },
  high: { maxDpr: 2, samples: 4, sunMap: 4096, torchShadow: true, lampShadow: true, grass: 100, shade: 0.9, bloom: 0.22, clouds: true },
};

export class Renderer {
  readonly gl: THREE.WebGLRenderer;
  /** Slow auto-exposure target set by the level: higher in dark rooms. */
  exposure = 1;
  private composer!: EffectComposer;
  private lens!: ShaderPass;
  private quality: Quality | null = null;
  private world!: WorldPass;
  private reflections: THREE.WebGLRenderTarget | null = null;
  private pmrem!: THREE.PMREMGenerator;
  private s!: SettingsData;
  private eyeAdapt = 1;
  /** 1 under a roof, where little of the sky's light gets in. */
  sheltered = 0;
  private shelter = 0;

  constructor(canvas: HTMLCanvasElement, private scene: THREE.Scene, private camera: THREE.PerspectiveCamera) {
    this.gl = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
    this.gl.shadowMap.enabled = true;
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.info.autoReset = false;
    this.pmrem = new THREE.PMREMGenerator(this.gl);
    addEventListener('resize', () => this.resize());
  }

  apply(s: SettingsData): void {
    this.s = s;
    if (s.quality !== this.quality) {
      this.quality = s.quality;
      const q = QUALITY[s.quality];
      this.composer?.passes.forEach((p) => p.dispose());
      this.composer?.dispose();
      this.composer = new EffectComposer(this.gl, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }));
      this.lens = new ShaderPass(LensShader);
      this.world = new WorldPass(this.scene, this.camera, q.samples);
      this.world.shade = q.shade;
      this.composer.addPass(this.world);
      if (q.bloom) this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), q.bloom, 0.55, 1.05));
      this.composer.addPass(new OutputPass());
      this.composer.addPass(this.lens);
    }
    this.lens.uniforms.fisheye.value = s.fisheye * 0.4;
    this.lens.uniforms.vignette.value = s.vignette;
    this.lens.uniforms.grain.value = s.filmGrain;
    this.resize();
  }

  resize(): void {
    if (!this.s) return;
    const w = Math.max(1, innerWidth);
    const h = Math.max(1, innerHeight);
    // A phone's screen is small but dense: spend about a desktop window's worth of pixels on it, never more.
    const dense = Math.min(1.75, Math.sqrt(9e5 / (w * h)));
    const dpr = Math.min(devicePixelRatio, Math.max(dense, QUALITY[this.s.quality].maxDpr)) * this.s.resolutionScale;
    this.gl.setPixelRatio(dpr);
    this.gl.setSize(w, h, false);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.lens.uniforms.aspect.value = w / h;
  }

  /** What shiny things mirror: the sky as it is now. */
  reflect(sky: THREE.Mesh): void {
    const around = new THREE.Scene();
    const dome = new THREE.Mesh(sky.geometry, sky.material);
    dome.frustumCulled = false;
    around.add(dome);
    const next = this.pmrem.fromScene(around, 0.02, 1, 400);
    this.scene.environment = next.texture;
    this.reflections?.dispose();
    this.reflections = next;
  }

  render(time: number, dt: number, turn: THREE.Vector2): void {
    this.eyeAdapt += (this.exposure - this.eyeAdapt) * (1 - Math.exp(-1.4 * dt));
    this.shelter += (this.sheltered - this.shelter) * (1 - Math.exp(-2.5 * dt));
    this.scene.environmentIntensity = 0.6 - 0.42 * this.shelter;
    this.gl.toneMappingExposure = this.eyeAdapt * this.s.brightness * 0.86;
    this.lens.uniforms.time.value = time;
    const blur = this.lens.uniforms.blur.value as THREE.Vector2;
    if (this.s.motionBlur) blur.set(turn.x * -0.35, turn.y * 0.35).clampLength(0, 0.045);
    else blur.set(0, 0);
    this.gl.info.reset();
    this.composer.render(dt);
  }
}
