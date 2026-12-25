// Everything between the scene and the screen: sun, sky, wet-road mirror, the two cameras, glow and film look.
// The game may draw two views at once, so all of it goes into one high-range picture that is developed at the end.
import * as THREE from 'three';
import type { Mirror } from './materials';
import { skyMaterial, SUN } from './sky';

export type Quality = 'low' | 'medium' | 'high';
export interface Rect { x: number; y: number; w: number; h: number }
const TIERS: Record<Quality, { ratio: number; samples: number; mirror: number; shadow: number; glow: boolean }> = { low: { ratio: 1, samples: 0, mirror: 0, shadow: 1024, glow: true }, medium: { ratio: 1.25, samples: 4, mirror: 0.35, shadow: 2048, glow: true }, high: { ratio: 2, samples: 4, mirror: 0.6, shadow: 4096, glow: true } };
export const PEOPLE = 1; // layer for the conductor and the bee: all the face camera needs to draw

export class Stage {
  readonly scene = new THREE.Scene(); readonly sun = new THREE.DirectionalLight(0xffdfb4, 4.4); readonly mirror: Mirror = { texture: { value: null }, matrix: { value: new THREE.Matrix4() }, on: { value: 0 } };
  private sky = skyMaterial(); private hdr!: THREE.WebGLRenderTarget; private mir!: THREE.WebGLRenderTarget; private glow: THREE.WebGLRenderTarget[] = []; private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private mcam = new THREE.PerspectiveCamera();
  private down: THREE.ShaderMaterial; private up: THREE.ShaderMaterial; private develop: THREE.ShaderMaterial; private blurred: THREE.Texture | null = null; private w = 1; private h = 1; private scale = 1; private slow = 0; private ring = 0; quality: Quality = 'medium'; adapt = true;
  readonly film; private road: THREE.Object3D | null = null;
  constructor(readonly renderer: THREE.WebGLRenderer) {
    const r = renderer; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.autoClear = false; r.info.autoReset = false; const s = this.scene; s.fog = new THREE.FogExp2(0xbdb4a8, 0.0052);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), this.sky); dome.frustumCulled = false; dome.renderOrder = -1; dome.name = 'sky'; s.add(dome); this.sun.castShadow = true; this.sun.layers.enable(PEOPLE); s.add(this.sun, this.sun.target);
    const pass = (frag: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 u; uniform sampler2D a,b; uniform vec2 px; ${frag}` });
    // One pixel that is not a number would spread over the whole face here, so none gets in.
    this.down = pass('uniform float first; vec3 s(vec2 o){ vec3 v=texture2D(a,u+o*px).rgb; return any(isnan(v))?vec3(0.):clamp(v,0.,30.); } void main(){ vec3 c=s(vec2(0.))*4.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)); c/=8.; if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.1,2.6,l); } gl_FragColor=vec4(c,1.); }', { a: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.up = pass('vec3 s(vec2 o){ return texture2D(a,u+o*px).rgb; } void main(){ vec3 c=s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.))+2.*(s(vec2(-1.,1.))+s(vec2(1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.))); gl_FragColor=vec4(c/12.*.92,1.); }', { a: { value: null }, px: { value: new THREE.Vector2() } }); this.up.blending = THREE.AdditiveBlending; this.up.transparent = true;
    this.film = { t: { value: 0 }, press: { value: 0 }, fade: { value: 0 }, red: { value: 0 }, exposure: { value: 0.92 }, glow: { value: 0.16 } };
    this.develop = pass(`uniform float t,press,fade,red,exposure,glow; float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 aces(vec3 c){ const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); c=A*(c*exposure/.6); c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(B*c,0.,1.); }
void main(){ vec3 c=texture2D(a,u).rgb+texture2D(b,u).rgb*glow; vec2 q=u-.5; c*=1.-dot(q,q)*.55; c=mix(c,c*vec3(1.25,.72,.72),red*dot(q,q)*2.2); c=aces(c); c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.3,.55,.15)); c=mix(vec3(l),c,1.04); c=mix(c,c*c*(3.-2.*c),.22); c+=(h(u*vec2(913.,711.)+fract(t))-.5)*.022; c*=1.-fade;
 if(press>.5){ c=vec3(l); } gl_FragColor=vec4(c,1.); }`, { a: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, ...this.film });
    this.quad.frustumCulled = false; this.setQuality(this.guess());
  }
  private guess(): Quality { const small = Math.min(innerWidth, innerHeight) < 520 || /Android|iPhone|iPad/.test(navigator.userAgent); return small ? 'low' : (navigator.hardwareConcurrency ?? 4) >= 8 ? 'high' : 'medium'; }
  setQuality(q: Quality) { this.quality = q; this.scale = 1; this.sun.shadow.mapSize.setScalar(TIERS[q].shadow); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; this.resize(); }
  resize(w = innerWidth, h = innerHeight) {
    const q = TIERS[this.quality], r = Math.min(devicePixelRatio || 1, q.ratio) * this.scale; this.renderer.setPixelRatio(r); this.renderer.setSize(w, h); this.w = Math.max(2, Math.floor(w * r)); this.h = Math.max(2, Math.floor(h * r)); const f = { type: THREE.HalfFloatType, depthBuffer: false } as const;
    for (const t of [this.hdr, this.mir, ...this.glow]) t?.dispose(); this.hdr = new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, samples: q.samples }); this.mir = new THREE.WebGLRenderTarget(Math.max(2, Math.floor(this.w * (q.mirror || 0.01))), Math.max(2, Math.floor(this.h * (q.mirror || 0.01))), { type: THREE.HalfFloatType }); this.mirror.texture.value = this.mir.texture; this.mirror.on.value = q.mirror ? 1 : 0; this.glow = []; for (let i = 1; i <= 6; i++) this.glow.push(new THREE.WebGLRenderTarget(Math.max(1, this.w >> i), Math.max(1, this.h >> i), f));
  }

  /** Photographs the finished city once: it lights and is reflected by everything, and becomes the blurred backdrop of the close-up. */
  survey(hide: THREE.Object3D[]) {
    const seen = hide.map(o => o.visible); for (const o of hide) o.visible = false; const cube = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: true }), c = new THREE.CubeCamera(0.3, 1500, cube), pm = new THREE.PMREMGenerator(this.renderer), boot = new THREE.Scene(), dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), this.sky); boot.add(dome); this.renderer.autoClear = true; this.scene.environment = pm.fromScene(boot, 0.01, 0.1, 100).texture; this.aim(null); this.renderer.shadowMap.needsUpdate = true; c.position.set(0, 2.2, 0); this.scene.add(c); c.update(this.renderer, this.scene); this.scene.remove(c);
    this.blurred = pm.fromCubemap(cube.texture).texture; this.scene.environment = this.blurred; pm.dispose(); cube.dispose(); this.renderer.autoClear = false; hide.forEach((o, i) => { o.visible = seen[i]!; }); this.road = this.scene.getObjectByName('road') ?? null;
  }
  /** Weather and electricity. All are 0 to 1, and all are officially 0. */
  mood(fog: number, night: number, rain = 0) {
    const f = this.scene.fog as THREE.FogExp2, u = this.sky.uniforms, day = 1 - night; f.density = 0.0052 + fog * 0.05 + night * 0.006 + rain * 0.007; f.color.setHex(0xbdb4a8).lerp(new THREE.Color(0xc9c7c2), fog).lerp(new THREE.Color(0x88949e), rain * 0.65).multiplyScalar(1 - night * 0.965); if (night) f.color.lerp(new THREE.Color(0x0a1020), night * 0.6);
    u.uDim!.value = Math.max(0.02, day ** 2) * (1 + fog * 0.1) * (1 - rain * 0.25); u.uFog!.value = Math.min(1, fog * 1.1 + rain * 0.35); (u.uFogC!.value as THREE.Color).copy(f.color); this.dusk = 1 - 0.955 * night; this.haze = (1 - fog * 0.72) * (1 - rain * 0.32); this.scene.environmentIntensity = (1 - 0.93 * night) * (1 + fog * 0.1) * (1 - rain * 0.15);
  }
  private dusk = 1; private haze = 1;
  /** The sun belongs to the city, except in the close-up, where it belongs to the portrait photographer. */
  private aim(face: { at: THREE.Vector3; yaw: number } | null) {
    const s = this.sun, c = s.shadow.camera; if (face) { const d = new THREE.Vector3(0.62, 0.34, -0.74).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), face.yaw); s.target.position.copy(face.at); s.position.copy(face.at).addScaledVector(d, 6); Object.assign(c, { left: -0.5, right: 0.5, top: 0.5, bottom: -0.5, near: 1, far: 12 }); s.shadow.bias = -0.0003; s.shadow.normalBias = 0.0015; s.shadow.radius = 2.4; s.intensity = 4.4 * (0.3 + 0.7 * this.dusk) * (0.6 + 0.4 * this.haze); }
    else { s.target.position.set(0, 0, -14); s.position.copy(SUN).multiplyScalar(150).add(s.target.position); Object.assign(c, { left: -72, right: 72, top: 62, bottom: -52, near: 20, far: 330 }); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.06; s.shadow.radius = 1.6; s.intensity = 4.4 * this.dusk * this.haze; s.color.setHex(this.dusk < 0.5 ? 0x9fb8ff : 0xffdfb4); }
    s.updateMatrixWorld(); s.target.updateMatrixWorld(); c.updateProjectionMatrix();
  }
  private view(cam: THREE.PerspectiveCamera, r: Rect | null) { const k = this.w / innerWidth, t = this.hdr; if (r) { t.viewport.set(r.x * k, this.h - (r.y + r.h) * k, r.w * k, r.h * k); t.scissor.copy(t.viewport); t.scissorTest = true; } this.renderer.setRenderTarget(t); if (r && cam.layers.mask === 1 << PEOPLE) this.renderer.clearDepth(); this.renderer.render(this.scene, cam); }
  private reflect(cam: THREE.PerspectiveCamera) {
    const m = this.mcam, p = cam.getWorldPosition(new THREE.Vector3()), d = cam.getWorldDirection(new THREE.Vector3()); m.fov = cam.fov; m.aspect = cam.aspect; m.near = 0.3; m.far = cam.far; m.position.set(p.x, -p.y, p.z); m.up.set(0, -1, 0); m.lookAt(p.x + d.x, -(p.y + d.y), p.z + d.z); m.updateMatrixWorld(); m.updateProjectionMatrix();
    this.mirror.matrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse); if (this.road) this.road.visible = false; this.renderer.setRenderTarget(this.mir); this.renderer.clear(); this.renderer.render(this.scene, m); if (this.road) this.road.visible = true;
  }
  render(main: { cam: THREE.PerspectiveCamera; rect: Rect }, face: { cam: THREE.PerspectiveCamera; rect: Rect; at: THREE.Vector3; yaw: number } | null, only: 'main' | 'press' = 'main') {
    const r = this.renderer; r.info.reset(); r.toneMapping = THREE.NoToneMapping; this.hdr.scissorTest = false; this.hdr.viewport.set(0, 0, this.w, this.h); r.setRenderTarget(this.hdr); r.clear(); this.scene.background = null; this.aim(null); r.shadowMap.needsUpdate = true;
    main.cam.updateMatrixWorld(); if (this.mirror.on.value) this.reflect(main.cam); this.view(main.cam, main.rect);
    if (face) { this.aim(face); r.shadowMap.needsUpdate = true; this.scene.background = this.blurred; this.scene.backgroundBlurriness = 0.16; this.scene.backgroundIntensity = this.dusk; const env = this.scene.environmentIntensity; this.scene.environmentIntensity = 0.35 + 0.65 * env; const f = this.scene.fog; this.scene.fog = null; face.cam.layers.set(PEOPLE); this.view(face.cam, face.rect); this.scene.fog = f; this.scene.background = null; this.scene.environmentIntensity = env; }
    this.hdr.scissorTest = false; this.hdr.viewport.set(0, 0, this.w, this.h); this.post(only === 'press');
  }
  private blit(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.renderer.setRenderTarget(to); this.renderer.render(this.quad, this.flat); }
  private post(press: boolean) {
    let src: THREE.WebGLRenderTarget = this.hdr; this.glow.forEach((g, i) => { this.down.uniforms.a!.value = src.texture; (this.down.uniforms.px!.value as THREE.Vector2).set(1 / src.width, 1 / src.height); this.down.uniforms.first!.value = i ? 0 : 1; this.blit(this.down, g); src = g; });
    for (let i = this.glow.length - 1; i > 0; i--) { const g = this.glow[i]!; this.up.uniforms.a!.value = g.texture; (this.up.uniforms.px!.value as THREE.Vector2).set(1 / g.width, 1 / g.height); this.blit(this.up, this.glow[i - 1]!); }
    this.develop.uniforms.a!.value = this.hdr.texture; this.develop.uniforms.b!.value = this.glow[0]!.texture; this.film.press.value = press ? 1 : 0; this.film.t.value = (performance.now() / 1000) % 7; this.blit(this.develop, null);
  }
  /** Keeps it smooth: if frames run late for a while, draw fewer pixels; if there is time to spare, bring them back. */
  pace(ms: number) {
    if (!this.adapt || document.hidden || ms > 250) return; this.slow += ((ms > 21 ? 1 : ms < 17.4 ? -0.35 : 0) - this.slow * 0.01) * 0.02; if (++this.ring < 90) return; const want = this.slow > 0.45 ? this.scale * 0.85 : this.slow < -0.25 && this.scale < 1 ? this.scale * 1.08 : this.scale, next = Math.min(1, Math.max(0.5, want)); if (Math.abs(next - this.scale) > 0.01) { this.scale = next; this.slow = 0; this.ring = 0; this.resize(); }
  }
}
