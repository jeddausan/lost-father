import * as THREE from 'three';
import { seeded } from './seeded';

export interface Light {
  fog: number;
  /** Fog thickness; 0.02 hides things past about 80 m. */
  haze: number;
  high: number;
  glow: number;
  /** Direction toward the sun or moon. */
  sun: [number, number, number];
  sunColor: number;
  sunPower: number;
  above: number;
  below: number;
  ambient: number;
  stars?: number;
  /** Share of the sky under cloud, 0 to 1. */
  cloud: number;
}

/** The chapters' light, from grey morning to dawn after the longest night. */
export const LIGHTS = {
  umaga: { fog: 0xb4bcbf, haze: 0.02, high: 0x8495a3, glow: 0xd8cdb8, sun: [0.7, 0.55, 0.5], sunColor: 0xffe9cc, sunPower: 2.1, above: 0xc3d0dc, below: 0x6d6a58, ambient: 2.4, cloud: 0.62 },
  tanghali: { fog: 0xc3cfd0, haze: 0.0105, high: 0x5f8fb5, glow: 0xfff0cf, sun: [0.42, 0.85, 0.35], sunColor: 0xfff1d6, sunPower: 3.9, above: 0xbcd3e6, below: 0x7a7558, ambient: 2.3, cloud: 0.46 },
  gubat: { fog: 0x92a096, haze: 0.021, high: 0x74857f, glow: 0xb5bda4, sun: [-0.35, 0.8, 0.45], sunColor: 0xe6ecd0, sunPower: 1.9, above: 0xaebfb5, below: 0x5d6049, ambient: 2.3, cloud: 0.6 },
  takipsilim: { fog: 0xc4a48b, haze: 0.0135, high: 0x5d6d8c, glow: 0xf0a468, sun: [-0.85, 0.3, 0.35], sunColor: 0xffb070, sunPower: 4.2, above: 0xa9b4cf, below: 0x6f5f4c, ambient: 2.1, cloud: 0.5 },
  gabi: { fog: 0x1d2836, haze: 0.022, high: 0x131b2b, glow: 0x3a4a63, sun: [0.4, 0.75, 0.3], sunColor: 0x93abd0, sunPower: 0.9, above: 0x5b7296, below: 0x2a2c2c, ambient: 1.15, stars: 0.7, cloud: 0.4 },
  bukangliwayway: { fog: 0xc8a99a, haze: 0.013, high: 0x6d82a0, glow: 0xffb685, sun: [0.8, 0.25, 0.5], sunColor: 0xffc48e, sunPower: 3.4, above: 0xb3bdd3, below: 0x6d6255, ambient: 2.2, cloud: 0.48 },
} satisfies Record<string, Light>;
export type LightName = keyof typeof LIGHTS;

const SHADOW_REACH = 24;

/** Dome, fog, sun with shadows that follow the player, and rain. */
export class Sky {
  readonly sun = new THREE.DirectionalLight();
  /** Goes up whenever the light has changed enough for reflections to be redrawn. */
  changes = 0;
  clouds = true;
  private hemi = new THREE.HemisphereLight();
  private fog = new THREE.FogExp2(0, 0.01);
  readonly dome: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private rain: THREE.LineSegments;
  private drops: Float32Array;
  private toSun = new THREE.Vector3(0, 1, 0);
  private from: Light;
  private to: Light;
  private blend = 1;
  private cloudiness = 0;
  private pace = 1;
  /** 0 dry to 1 pouring. */
  raining = 0;

  constructor(root: THREE.Group, scene: THREE.Scene, name: LightName) {
    this.from = this.to = LIGHTS[name];
    scene.fog = this.fog;
    this.dome = new THREE.Mesh(
      new THREE.SphereGeometry(190, 48, 32),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { low: { value: new THREE.Color() }, high: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sun: { value: this.toSun }, stars: { value: 0 }, ground: { value: new THREE.Color() }, cloud: { value: 0 }, time: { value: 0 }, beam: { value: 1 } },
        vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `uniform vec3 low, high, glow, sun, ground; uniform float stars, cloud, time, beam; varying vec3 d;
          float hash(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
          float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
          float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
          float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n2(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
          void main(){ vec3 v=normalize(d); float near=max(dot(v,sun),0.);
          vec3 c=mix(low, high, smoothstep(0.,.5,v.y));
          c=mix(c, glow, .7*pow(near,5.)*(1.-smoothstep(.15,.95,v.y)));
          vec3 cell=floor(v*95.); vec3 f=fract(v*95.)-.5;
          float star=stars*step(.988,hash(cell))*smoothstep(.32,.0,length(f))*smoothstep(.12,.45,v.y);
          float disc=smoothstep(.9991,.9996,near)*beam*4.+pow(near,260.)*beam*.8+pow(near,22.)*beam*.12;
          float cover=0.;
          if (cloud>0. && v.y>.01) {
            vec2 p=v.xz/(v.y+.16)*1.15+vec2(time*.006,time*.002);
            float k=fbm(p+fbm(p*.6)*.7);
            cover=smoothstep(1.-cloud-.13,1.-cloud+.2,k)*smoothstep(.02,.2,v.y);
            // Thicker toward the side away from the sun.
            float lit=clamp((k-fbm(p+fbm(p*.6)*.7+normalize(sun.xz+.001)*.16))*2.6+.55,0.,1.);
            vec3 shadeC=mix(low,high,.45)*.86;
            vec3 light=mix(low*1.12,glow,.55)*(1.+.35*pow(near,4.));
            c=mix(c, mix(shadeC,light,lit), cover*.88);
          }
          c+=(star+glow*disc)*(1.-cover*.85);
          c=mix(c, ground, smoothstep(.0,-.12,v.y));
          gl_FragColor=vec4(c,1.); }`,
      }),
    );
    this.dome.renderOrder = -1;
    this.dome.frustumCulled = false;
    this.sun.castShadow = true;
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -SHADOW_REACH;
    cam.right = cam.top = SHADOW_REACH;
    cam.far = 110;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.04;
    this.sun.shadow.radius = 2.2;
    const rnd = seeded(3);
    this.drops = new Float32Array(1100 * 6);
    for (let i = 0; i < 1100; i++) {
      const [x, y, z] = [(rnd() - 0.5) * 24, rnd() * 12, (rnd() - 0.5) * 24];
      this.drops.set([x, y, z, x + 0.015, y + 0.32, z], i * 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.drops, 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xc9d6dc, transparent: true, opacity: 0.32 }));
    this.rain.frustumCulled = false;
    root.add(this.dome, this.hemi, this.sun, this.sun.target, this.rain);
    this.mix();
  }

  setClouds(on: boolean): void {
    this.clouds = on;
    this.dome.material.uniforms.cloud.value = on ? this.cloudiness : 0;
  }

  /** Let the light change to another time of day over some seconds. */
  shift(name: LightName, seconds: number): void {
    if (this.to === LIGHTS[name]) return;
    this.from = this.to;
    this.to = LIGHTS[name];
    this.blend = 0;
    this.pace = 1 / Math.max(0.01, seconds);
  }

  update(dt: number, eye: THREE.Vector3, sheltered: boolean): void {
    if (this.blend < 1) {
      const before = Math.floor(this.blend * 12);
      this.blend = Math.min(1, this.blend + dt * this.pace);
      if (Math.floor(this.blend * 12) !== before) this.changes++;
      this.mix();
    }
    this.dome.position.copy(eye);
    const u = this.dome.material.uniforms;
    u.time.value += dt;
    // Whole-metre steps keep shadow edges from crawling.
    const at = new THREE.Vector3(Math.round(eye.x), Math.round(eye.y), Math.round(eye.z));
    this.sun.target.position.copy(at);
    this.sun.position.copy(at).addScaledVector(this.toSun, 55);
    this.rain.visible = this.raining > 0.02 && !sheltered;
    if (!this.rain.visible) return;
    this.rain.position.set(eye.x, eye.y - 5, eye.z);
    this.rain.geometry.setDrawRange(0, Math.floor(1100 * this.raining) * 2);
    for (let i = 1; i < this.drops.length; i += 6) {
      let y = this.drops[i] - dt * 11;
      if (y < 0) y += 12;
      this.drops[i] = y;
      this.drops[i + 3] = y + 0.32;
    }
    this.rain.geometry.attributes.position.needsUpdate = true;
  }

  private mix(): void {
    const { from: a, to: b, blend: t } = this;
    const color = (k: 'fog' | 'high' | 'glow' | 'sunColor' | 'above' | 'below', out: THREE.Color) => out.set(a[k]).lerp(new THREE.Color(b[k]), t);
    const n = (k: 'haze' | 'sunPower' | 'ambient' | 'cloud') => a[k] + (b[k] - a[k]) * t;
    const u = this.dome.material.uniforms;
    color('fog', this.fog.color);
    (u.low.value as THREE.Color).copy(this.fog.color);
    color('high', u.high.value);
    color('glow', u.glow.value);
    u.stars.value = (a.stars ?? 0) * (1 - t) + (b.stars ?? 0) * t;
    this.fog.density = n('haze');
    color('sunColor', this.sun.color);
    this.sun.intensity = n('sunPower');
    color('above', this.hemi.color);
    color('below', this.hemi.groundColor);
    this.hemi.intensity = n('ambient') * 0.72; // the reflected sky gives the rest
    u.ground.value.copy(this.hemi.groundColor).multiplyScalar(0.55);
    this.cloudiness = n('cloud');
    u.cloud.value = this.clouds ? this.cloudiness : 0;
    // The moon is no lamp.
    u.beam.value = Math.min(1, this.sun.intensity / 2) ** 2;
    this.toSun.fromArray(a.sun).lerp(new THREE.Vector3().fromArray(b.sun), t).normalize();
  }
}
