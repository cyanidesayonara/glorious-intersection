// Hair as real strands. Each strand is one instance: a root on the face, a direction and a bend, thinning to a point.
import * as THREE from 'three';
import { rng } from './cloth';

/** Anything hair can grow on. */
export interface Surface { position: Float32Array; normal: Float32Array }

export interface Strand { vert: number; offset: THREE.Vector3; dir: THREE.Vector3; bend: THREE.Vector3; length: number; width: number; tint: number; color?: THREE.Color }

export class Strands {
  readonly mesh: THREE.Mesh; readonly uniforms = { uColor: { value: new THREE.Color(0x14100e) }, uGrey: { value: 0.25 } };
  private root: THREE.InstancedBufferAttribute; private twist: THREE.InstancedBufferAttribute; private n0: Float32Array; private verts: Uint32Array; private offs: Float32Array;
  constructor(private face: Surface, strands: Strand[], segments = 5, opts: { opacity?: number; follow?: number; grey?: number; keep?: number; shade?: number; spec?: number; wrap?: number; /** How much of the sky's light reaches it. Without any, fair hair goes black in the shade. */ fill?: number } = {}) {
    // In random order, so that drawing only the first part of the list thins it evenly.
    const list = [...strands], dice = rng(5); for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [list[i], list[j]] = [list[j]!, list[i]!]; }
    this.greyScale = opts.grey ?? 1;
    const g = new THREE.InstancedBufferGeometry(), pos: number[] = [], idx: number[] = [], N = list.length; this.follow = opts.follow ?? 1;
    for (let i = 0; i <= segments; i++) pos.push(-1, i / segments, 0, 1, i / segments, 0);
    for (let i = 0; i < segments; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.instanceCount = N;
    const inst = (n: number, f: (s: Strand, i: number) => number[]) => new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap(f)), n);
    this.root = inst(3, () => [0, 0, 0]).setUsage(THREE.DynamicDrawUsage); this.twist = inst(4, () => [0, 0, 0, 1]).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iRoot', this.root); g.setAttribute('iTwist', this.twist);
    g.setAttribute('iDir', inst(4, s => [s.dir.x, s.dir.y, s.dir.z, s.length])); g.setAttribute('iBend', inst(4, s => [s.bend.x, s.bend.y, s.bend.z, s.width])); g.setAttribute('iTint', inst(1, s => [s.tint])); g.setAttribute('iCol', inst(3, s => s.color ? [s.color.r, s.color.g, s.color.b] : [1, 1, 1]));
    this.verts = Uint32Array.from(list, q => q.vert); this.offs = Float32Array.from(list.flatMap(q => [q.offset.x, q.offset.y, q.offset.z]));
    this.n0 = Float32Array.from(list.flatMap(s => [0, 1, 2].map(k => face.normal[s.vert * 3 + k]!)));
    g.setAttribute('iNorm', new THREE.InstancedBufferAttribute(this.n0, 3));
    const m = new THREE.ShaderMaterial({
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uOpacity: { value: opts.opacity ?? 1 }, uKeep: { value: opts.keep ?? 1 }, uShade: { value: opts.shade ?? 1 }, uSpec: { value: opts.spec ?? 1 }, uWrap: { value: opts.wrap ?? 0.45 }, uFill: { value: 0 } }, lights: true, fog: true, side: THREE.DoubleSide, transparent: true, depthWrite: (opts.opacity ?? 1) > 0.5,
      vertexShader: `#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
attribute vec3 iRoot, iNorm; attribute vec4 iTwist, iDir, iBend; attribute float iTint; attribute vec3 iCol; varying vec3 vCol; varying vec3 vT, vV, vN; varying float vA, vTint, vCover; uniform vec2 uPixel; uniform float uThick;
vec3 rot(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
void main(){ float t=position.y; vec3 p=iRoot+rot(iTwist, iDir.xyz*iDir.w*t + iBend.xyz*iDir.w*t*t); vec3 T=rot(iTwist, iDir.xyz+iBend.xyz*2.*t); vec3 N=rot(iTwist, iNorm);
 vec4 mv=modelViewMatrix*vec4(p,1.); vec3 Tv=normalize(normalMatrix*T); vec3 side=normalize(cross(Tv,normalize(-mv.xyz))); float sc=length(modelMatrix[0].xyz); float w=iBend.w*uThick*sc*(1.-.85*t*t);
 float px=-mv.z*uPixel.x; vCover=clamp(w/(px*.75),.0,1.); w=max(w,px*.75); mv.xyz+=side*position.x*w*.5; vT=Tv; vV=normalize(-mv.xyz); vN=normalize(normalMatrix*N); vA=t; vTint=iTint; vCol=iCol; vec4 mvPosition=mv; gl_Position=projectionMatrix*mv;
 #include <fog_vertex>
 vec4 worldPosition=modelMatrix*vec4(p,1.); vec3 transformedNormal=vN;
 #include <shadowmap_vertex>
}`,
      fragmentShader: `#include <common>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
#include <fog_pars_fragment>
varying vec3 vT, vV, vN, vCol; varying float vA, vTint, vCover; uniform vec3 uColor; uniform float uGrey, uOpacity, uKeep, uShade, uSpec, uWrap, uFill;
// A strand is thinner than a pixel, so with antialiasing its values are often read a little outside it. Cover then drops
// below zero and directions grow longer than one: pull both back, or pow() has no answer and some cards burn the face white.
void main(){ vec3 along=normalize(vT), view=normalize(vV); float cover=clamp(vCover,0.,1.); vec3 base=mix(uColor*vCol*(.7+.6*fract(vTint*7.)), vec3(.22,.21,.20), step(1.-uGrey,vTint)); vec3 c=base*(ambientLightColor*.35 + uFill*(.72+.28*normalize(vN).y));
 #if NUM_HEMI_LIGHTS > 0
 c+=base*mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,.6)*.32;
 #endif
 #if NUM_DIR_LIGHTS > 0
 vec3 L=directionalLights[0].direction; float tl=dot(along,L), tv=dot(along,view); float sl=sqrt(max(0.,1.-tl*tl)), sv=sqrt(max(0.,1.-tv*tv)); float sp=clamp(sl*sv-tl*tv,0.,1.);
 float lit=mix(1.,getShadowMask(),uShade)*smoothstep(-uWrap,.28,dot(normalize(vN),L));
 c+=lit*directionalLights[0].color*(base*sl*.28 + (vec3(.05)*pow(sp,60.) + base*.7*pow(sp,14.))*uSpec);
 #endif
 gl_FragColor=vec4(c, pow(cover,uKeep)*uOpacity*smoothstep(1.02,.75,vA)*smoothstep(0.,.08,vA+.04));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}`,
    });
    m.uniforms.uColor = this.uniforms.uColor; m.uniforms.uGrey = this.uniforms.uGrey; const pixel = { value: new THREE.Vector2() }; m.uniforms.uPixel = pixel; const thick = { value: 1 }; m.uniforms.uThick = thick; const wide = list.reduce((a, q) => a + q.width, 0) / Math.max(1, N), at = new THREE.Vector3(), eye = new THREE.Vector3();
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; const size = new THREE.Vector2();
    const fill = opts.fill ?? 0; this.mesh.onBeforeRender = (r, sc0, cam) => { m.uniforms.uFill!.value = fill * (sc0 as THREE.Scene).environmentIntensity; r.getCurrentViewport(tmp4); size.set(tmp4.z, tmp4.w); const c = cam as THREE.PerspectiveCamera; pixel.value.x = 2 * Math.tan(c.fov * Math.PI / 360) / c.zoom / size.y;
      // Seen from across the road, draw fewer and thicker strands. Same cover, a fifth of the work.
      const e = this.mesh.matrixWorld.elements, sc = Math.hypot(e[0]!, e[1]!, e[2]!), d = at.setFromMatrixPosition(this.mesh.matrixWorld).distanceTo(eye.setFromMatrixPosition(c.matrixWorld)), k = Math.min(1, Math.max(0.2, ((wide * sc) / (d * pixel.value.x * 0.02)) ** 2)); g.instanceCount = Math.ceil(N * k); thick.value = 1 / k; m.uniformsNeedUpdate = true; };
    this.update();
  }
  readonly greyScale: number; private follow: number;
  update() {
    const p = this.face.position, n = this.face.normal, r = this.root.array as Float32Array, q = this.twist.array as Float32Array, n0 = this.n0, at = this.verts, off = this.offs, k = this.follow;
    // Tens of thousands of these every frame: plain numbers in rows, nothing to look up.
    for (let i = 0, a = 0, b = 0; i < at.length; i++, a += 3, b += 4) {
      const v = at[i]! * 3, x0 = n0[a]!, y0 = n0[a + 1]!, z0 = n0[a + 2]!, x = n[v]!, y = n[v + 1]!, z = n[v + 2]!;
      // Shortest turn from the resting normal to the current one.
      const qx = (y0 * z - z0 * y) * k, qy = (z0 * x - x0 * z) * k, qz = (x0 * y - y0 * x) * k, qw = 1 + x0 * x + y0 * y + z0 * z, l = 1 / Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
      q[b] = qx * l; q[b + 1] = qy * l; q[b + 2] = qz * l; q[b + 3] = qw * l; r[a] = p[v]! + off[a]!; r[a + 1] = p[v + 1]! + off[a + 1]!; r[a + 2] = p[v + 2]! + off[a + 2]!;
    }
    this.root.needsUpdate = true; this.twist.needsUpdate = true;
  }
}
const tmp4 = new THREE.Vector4();
