import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

/** Contact shade: how much of the half-sphere over each point is filled by things close by. */
const SHADE = `
  uniform sampler2D tDepth; uniform mat4 inv; uniform vec2 texel; uniform float focal; varying vec2 vUv;
  vec3 at(vec2 uv){ vec4 p = inv*vec4(vec3(uv, texture2D(tDepth, uv).r)*2.-1., 1.); return p.xyz/p.w; }
  void main(){
    float depth = texture2D(tDepth, vUv).r;
    if (depth >= .99999) { gl_FragColor = vec4(1.); return; }
    vec3 p = at(vUv);
    // The nearer neighbour on each axis, so edges do not smear the surface direction.
    vec3 r = at(vUv+vec2(texel.x,0.))-p, l = p-at(vUv-vec2(texel.x,0.));
    vec3 u = at(vUv+vec2(0.,texel.y))-p, d = p-at(vUv-vec2(0.,texel.y));
    vec3 n = normalize(cross(abs(r.z)<abs(l.z)?r:l, abs(u.z)<abs(d.z)?u:d));
    float spin = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))))*6.2831;
    float reach = clamp(focal*.55/-p.z, 3.*texel.y, .22);
    float sum = 0.;
    for (int i=0;i<12;i++) {
      float k = (float(i)+.5)/12.;
      float a = spin + float(i)*2.39996;
      vec2 o = vec2(cos(a),sin(a))*k*reach; o.x *= texel.x/texel.y;
      vec3 v = at(vUv+o)-p;
      float vv = dot(v,v);
      float fall = max(0., 1.-vv/.45);
      sum += fall*max(0., dot(v,n)-.012+p.z*.0015)/(sqrt(vv)+.02);
    }
    gl_FragColor = vec4(vec3(clamp(1.-sum/12.*2.1, 0., 1.)), 1.);
  }`;

const JOIN = `
  uniform sampler2D tColor, tDepth, tShade; uniform mat4 inv; uniform vec2 texel; uniform float strength; varying vec2 vUv;
  float deep(vec2 uv){ vec4 p = inv*vec4(vec3(uv, texture2D(tDepth, uv).r)*2.-1., 1.); return -p.z/p.w; }
  void main(){
    vec4 c = texture2D(tColor, vUv);
    if (strength > 0.) {
      float d = deep(vUv), sum = 0., w = 0.;
      for (int x=-2;x<2;x++) for (int y=-2;y<2;y++) {
        vec2 uv = vUv+(vec2(x,y)+.5)*texel;
        float k = max(.0001, 1.-abs(deep(uv)-d)/(.04+d*.03));
        sum += texture2D(tShade, uv).r*k; w += k;
      }
      float shade = mix(1., sum/w, strength*exp(-d*.035));
      // Shade never goes fully black: some light always gets round.
      c.rgb *= mix(vec3(1.), mix(vec3(.10,.09,.11), vec3(1.), shade), 1.);
    }
    gl_FragColor = c;
  }`;

/** Draws the world, then darkens corners and the ground under things. */
export class WorldPass extends Pass {
  shade = 0;
  private target: THREE.WebGLRenderTarget;
  private half = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  private shadeQuad = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { tDepth: { value: null }, inv: { value: new THREE.Matrix4() }, texel: { value: new THREE.Vector2() }, focal: { value: 1 } },
    vertexShader: VERT, fragmentShader: SHADE, depthTest: false, depthWrite: false,
  }));
  private joinQuad = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { tColor: { value: null }, tDepth: { value: null }, tShade: { value: null }, inv: { value: new THREE.Matrix4() }, texel: { value: new THREE.Vector2() }, strength: { value: 0 } },
    vertexShader: VERT, fragmentShader: JOIN, depthTest: false, depthWrite: false,
  }));

  constructor(private scene: THREE.Scene, private camera: THREE.PerspectiveCamera, samples: number) {
    super();
    this.target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
  }

  override setSize(w: number, h: number): void {
    this.target.setSize(w, h);
    const [x, y] = [Math.ceil(w / 2), Math.ceil(h / 2)];
    this.half.setSize(x, y);
    (this.shadeQuad.material as THREE.ShaderMaterial).uniforms.texel.value.set(1 / x, 1 / y);
    (this.joinQuad.material as THREE.ShaderMaterial).uniforms.texel.value.set(1 / x, 1 / y);
  }

  override render(gl: THREE.WebGLRenderer, out: THREE.WebGLRenderTarget): void {
    gl.setRenderTarget(this.target);
    gl.clear();
    gl.render(this.scene, this.camera);
    if (this.shade) {
      const u = (this.shadeQuad.material as THREE.ShaderMaterial).uniforms;
      u.tDepth.value = this.target.depthTexture;
      u.inv.value.copy(this.camera.projectionMatrixInverse);
      u.focal.value = this.camera.projectionMatrix.elements[5] * 0.5;
      gl.setRenderTarget(this.half);
      this.shadeQuad.render(gl);
    }
    const u = (this.joinQuad.material as THREE.ShaderMaterial).uniforms;
    u.tColor.value = this.target.texture;
    u.tDepth.value = this.target.depthTexture;
    u.tShade.value = this.half.texture;
    u.inv.value.copy(this.camera.projectionMatrixInverse);
    u.strength.value = this.shade;
    gl.setRenderTarget(this.renderToScreen ? null : out);
    this.joinQuad.render(gl);
  }

  override dispose(): void {
    this.target.depthTexture?.dispose();
    this.target.dispose();
    this.half.dispose();
    for (const q of [this.shadeQuad, this.joinQuad]) {
      (q.material as THREE.Material).dispose();
      q.dispose();
    }
  }
}
