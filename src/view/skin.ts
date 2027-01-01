// Skin: three's physical material with light scattering under the surface, two layers of sheen and optional sweat.
import * as THREE from 'three';

/** The colour the textures were painted for (linear). Other tones are reached by re-tinting, so one painting serves every face. */
const PAINTED = new THREE.Vector3(0.6, 0.405, 0.315);
export interface SkinLook { tone: THREE.Color; age: number; stubble: number; hair?: THREE.Color }

export function patch(m: THREE.Material, edits: [string, string][], uniforms: Record<string, THREE.IUniform>, key: string, vertex: [string, string][] = []) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    for (const [a, b] of edits) { if (!s.fragmentShader.includes(a)) throw new Error(`${key}: fragment has no ${a}`); s.fragmentShader = s.fragmentShader.replace(a, b); }
    for (const [a, b] of vertex) { if (!s.vertexShader.includes(a)) throw new Error(`${key}: vertex has no ${a}`); s.vertexShader = s.vertexShader.replace(a, b); }
  };
  m.customProgramCacheKey = () => key;
}

/** three's light loop, keeping the sun's shadow so the scattering above can soften it. */
const SHADOW_LINE = /directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (getShadow\( directionalShadowMap[^;]*\)) : 1\.0;/;
if (!SHADOW_LINE.test(THREE.ShaderChunk.lights_fragment_begin)) throw new Error('three changed its light loop; update skin.ts');
const SHADOWED = THREE.ShaderChunk.lights_fragment_begin.replace(SHADOW_LINE, '{ float s_ = ( directLight.visible && receiveShadow ) ? $1 : 1.0; if ( UNROLLED_LOOP_INDEX == 0 ) gShadow = s_; directLight.color *= s_; }');

export class SkinMaterial extends THREE.MeshPhysicalMaterial {
  readonly u = { uTone: { value: new THREE.Vector3(0.6, 0.405, 0.315) }, uAge: { value: 1 }, uSweat: { value: 0 }, uFlush: { value: 0 }, uBeard: { value: 1 }, uThin: { value: 1 }, uHair: { value: new THREE.Vector3(0.02, 0.02, 0.02) }, uMask: { value: null as THREE.Texture | null }, uTime: { value: 0 }, /** A bee was here: how badly, and where. */ uSting: { value: 0 }, uNose: { value: new THREE.Vector3() } };
  constructor(maps: { color: THREE.Texture; normal: THREE.Texture; mask: THREE.Texture }) {
    super({ map: maps.color, normalMap: maps.normal, roughness: 1, ior: 1.42, specularIntensity: 0.85, clearcoat: 1, clearcoatRoughness: 0.34 });
    this.normalScale.set(1.15, 1.15); this.u.uMask.value = maps.mask;
    patch(this, [
      ['#include <common>', `#include <common>
uniform vec3 uTone, uHair; uniform float uAge, uSweat, uFlush, uTime, uBeard, uThin; uniform float uSting; uniform vec3 uNose; varying vec3 vSpot; uniform sampler2D uMask; vec3 gSkin; float gThin;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
// Beads of sweat: xy slope, z coverage.
vec3 beads(vec2 uv, float n, float amount){ vec2 g=uv*n, id=floor(g), f=fract(g)-.5; float r=h21(id); vec2 o=(vec2(h21(id+7.),h21(id+13.))-.5)*.5; vec2 d=f-o; float R=.10+.22*fract(r*17.); float on=step(1.-amount,r); float q=length(d)/R; return vec3(d/R*step(q,1.)*on*1.5, smoothstep(1.,.75,q)*on); }`],
      ['#include <map_fragment>', `vec4 mk4 = texture2D(uMask, vMapUv); vec3 mk = mk4.rgb; gThin = mk.b * uThin; float shadowHair = clamp((1.-mk4.a)*1.1, 0., 1.)*uBeard;
vec3 painted = texture2D(map, vMapUv).rgb; vec3 ratio = painted / vec3(${PAINTED.toArray().join(',')});
float deep = 1. - smoothstep(.10,.55, dot(uTone, vec3(.4,.4,.2)));                 // darker skin hides redness, keeps relief
ratio = mix(ratio, vec3(dot(ratio, vec3(.33))), deep*.55); ratio = mix(vec3(1.), ratio, 1.);
diffuseColor.rgb = uTone * ratio; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.16,.70,.66), uFlush*smoothstep(.0,.35,gThin)*(1.-deep*.5));
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*.28 + uHair*.5 + vec3(.022,.024,.026), shadowHair*.9);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*mix(vec3(1.22,.42,.40), vec3(1.5,.62,.62), deep), uSting*smoothstep(2.5,.7,length(vSpot-uNose)));
gSkin = diffuseColor.rgb;`],
      ['#include <roughnessmap_fragment>', `float sz = 1./max(length(fwidth(vMapUv)), 1e-6); vec3 bd = beads(vMapUv, 80., uSweat*.30)*smoothstep(80.*3.,80.*9.,sz) + beads(vMapUv+.37, 170., uSweat*.34)*smoothstep(170.*3.,170.*9.,sz); bd *= 1.-smoothstep(.25,.1,vMapUv.y)*.9; float wet = clamp(bd.z,0.,1.); float shine = uSweat*.16*(1.-mk.r);
float roughnessFactor = clamp(mix(mk.r + .02 - shine, .06, wet), .05, 1.);`],
      ['#include <normal_fragment_maps>', `vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz*2.-1.; mapN.xy *= normalScale*mix(.45,1.,uAge); vec3 softN = normalize(mix(normal, normalize(tbn*vec3(mapN.xy*.55,1.)), .8));
mapN.xy += bd.xy*.9; normal = normalize(tbn*mapN);`],
      ['#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal = normalize(mix(nonPerturbedNormal, normal, .55 + .45*wet));'],
      ['#include <clearcoat_normal_fragment_maps>', ''],
      ['#include <lights_physical_pars_fragment>', `vec3 gSoftN = vec3(0.,0.,1.);
#include <lights_physical_pars_fragment>`],
      ['#include <lights_physical_fragment>', `gSoftN = softN;
#include <lights_physical_fragment>
material.clearcoat = mix(.16 + .10*(1.-mk.r) + uSweat*.22, 1., wet); material.clearcoatRoughness = mix(mix(.34,.20,uSweat), .05, wet);`],
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ // Red light travels furthest under skin: each channel wraps round the terminator by its own distance.
  vec3 L = directionalLights[0].direction; vec3 lit = directionalLights[0].color; float nl = dot(gSoftN, L), hard = max(dot(normal, L), 0.);
  vec3 w = vec3(.42,.19,.11); vec3 soft = pow(clamp((nl + w)/(1.+w), 0., 1.), vec3(1.6,1.75,1.85)); float sh = 1.;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  sh = gShadow;
  #endif
  vec3 shade = mix(vec3(sh), pow(vec3(max(sh,1e-4)), vec3(.55,.92,1.05)), .8);
  vec3 body = (soft*shade - vec3(hard*sh)) * lit * RECIPROCAL_PI * gSkin; reflectedLight.directDiffuse = max(reflectedLight.directDiffuse + body, 0.);
  float back = pow(saturate(dot(geometryViewDir, -normalize(L + gSoftN*.35))), 3.) + .25*saturate(-nl); reflectedLight.directDiffuse += lit * back * gThin * vec3(.85,.16,.07) * .42;
}
#endif`],
      ['#include <lights_fragment_begin>', 'float gShadow = 1.;\n' + SHADOWED],
      ['#include <aomap_fragment>', `float cav = clamp(mk.g*1.25, 0., 1.); reflectedLight.indirectDiffuse *= mix(vec3(1.), pow(vec3(cav), vec3(.8,1.2,1.35)), .9); reflectedLight.indirectSpecular *= cav*cav; reflectedLight.directSpecular *= cav; clearcoatSpecularIndirect *= cav*cav;`],
    ], this.u, 'skin', [['#include <common>', '#include <common>\nvarying vec3 vSpot;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position;']]);
  }
  look(l: SkinLook) { this.u.uTone.value.set(l.tone.r, l.tone.g, l.tone.b); this.u.uAge.value = l.age; this.u.uBeard.value = l.stubble; if (l.hair) this.u.uHair.value.set(l.hair.r, l.hair.g, l.hair.b); }
}
