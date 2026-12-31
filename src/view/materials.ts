// City materials, all fed by the seamless tiles from tools/assets/build_tiles.py.
import * as THREE from 'three';
import { picture } from './fetching';
import { patch } from './skin';

export interface Tiles { asphalt: THREE.Texture; asphaltN: THREE.Texture; asphaltM: THREE.Texture; concrete: THREE.Texture; concreteN: THREE.Texture; facade: THREE.Texture; facadeN: THREE.Texture; facadeM: THREE.Texture }
export async function loadTiles(base: string, r: THREE.WebGLRenderer): Promise<Tiles> {
  const l = new THREE.TextureLoader(), t = async (n: string, srgb = false) => { const x = await picture(l, `${base}${n}.webp`); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy()); if (srgb) x.colorSpace = THREE.SRGBColorSpace; return x; };
  const [asphalt, asphaltN, asphaltM, concrete, concreteN, facade, facadeN, facadeM] = await Promise.all([t('asphalt_color', true), t('asphalt_normal'), t('asphalt_mask'), t('concrete_color', true), t('concrete_normal'), t('facade_color', true), t('facade_normal'), t('facade_mask')]);
  return { asphalt, asphaltN, asphaltM, concrete, concreteN, facade, facadeN, facadeM } as Tiles;
}
export interface Mirror { texture: { value: THREE.Texture | null }; matrix: { value: THREE.Matrix4 }; on: { value: number }; /** How much of the picture is in use. */ part: { value: THREE.Vector2 } }

/** Uses world position for texture coordinates, so any box can be concrete without unwrapping. */
export function concrete(t: Tiles, color: THREE.ColorRepresentation = 0xffffff, scale = 0.16, extra: { metalness?: number; roughness?: number; patina?: boolean; env?: number } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, map: t.concrete, normalMap: t.concreteN, roughness: extra.roughness ?? 0.88, metalness: extra.metalness ?? 0, envMapIntensity: extra.env ?? 1 });
  patch(m, [
    ['#include <common>', '#include <common>\nvarying vec3 vW, vWn; vec2 gUv; float gPat;'],
    ['#include <map_fragment>', `vec3 an=abs(normalize(vWn)); gUv = (an.y>.7 ? vW.xz : an.x>an.z ? vW.zy : vW.xy)*${scale.toFixed(3)}; vec3 cc=texture2D(map,gUv).rgb; float macro=texture2D(map,gUv*.13+.3).g;
${extra.patina ? `float st=texture2D(map,vec2(gUv.x*1.7,gUv.y*.18)).g; gPat=clamp(smoothstep(.36,.20,st*.6+macro*.4)*1.1+smoothstep(.2,-.8,normalize(vWn).y)*.25,0.,1.); diffuseColor.rgb=mix(diffuseColor.rgb*(.55+cc*1.2), vec3(.20,.34,.28)*(.5+cc), gPat*.8);` : 'diffuseColor.rgb *= cc*(.55+macro*1.25); gPat=0.;'}`],
    ['#include <normal_fragment_maps>', 'vec3 mapN=texture2D(normalMap,gUv).xyz*2.-1.; mapN.xy*=normalScale; mat3 T2=getTangentFrame(-vViewPosition,normal,gUv); normal=normalize(T2*mapN);'],
    ['#include <metalnessmap_fragment>', 'float metalnessFactor = metalness*(1.-gPat*.85); roughnessFactor = mix(roughnessFactor*(.85+.3*texture2D(map,gUv*.7).g), .9, gPat);'],
  ], {}, `concrete${scale}${extra.patina ? 'p' : ''}`, [['#include <common>', '#include <common>\nvarying vec3 vW, vWn;'], ['#include <project_vertex>', `#include <project_vertex>
vec4 wp4=vec4(transformed,1.); vec3 wn4=objectNormal;
#ifdef USE_INSTANCING
wp4=instanceMatrix*wp4; wn4=mat3(instanceMatrix)*wn4;
#endif
vW=(modelMatrix*wp4).xyz; vWn=mat3(modelMatrix)*wn4;${extra.patina ? ' vW=transformed*.11; vWn=mat3(modelMatrix)*wn4;' : ''}`]]);
  return m;
}

/** Wet road with its own mirror. Markings are drawn by formula, so they stay sharp at any distance. */
export function road(t: Tiles, mirror: Mirror, half: number, stop: number) {
  const m = new THREE.MeshStandardMaterial({ map: t.asphalt, normalMap: t.asphaltN, roughness: 0.9 });
  patch(m, [
    ['#include <common>', `#include <common>
varying vec3 vW; varying vec4 vMir; uniform sampler2D uMask, uMirror; uniform float uMirrorOn, uWet; uniform vec2 uMirrorK; float gPud, gPaint;
float band(float x,float a,float b){ float w=fwidth(x)+.004; return smoothstep(a-w,a+w,x)*smoothstep(b+w,b-w,x); }
float paint(vec2 p){ vec2 a=abs(p); float c=0.; float L=step(a.x,a.y); vec2 q=L>.5?a:a.yx; float along=q.y, across=q.x; // q: x across the avenue, y along it
 float far=step(${(stop + 0.2).toFixed(1)},along); c=max(c, far*band(across,.18,.36)); c=max(c, far*band(across,${(half - 0.7).toFixed(2)},${(half - 0.45).toFixed(2)}));
 for(int i=1;i<4;i++){ float x=float(i)*${(half / 4).toFixed(3)}; float dash=band(fract(along/7.),.0,.45); c=max(c, far*dash*band(across,x-.08,x+.08)); }
 float s2=L>.5?sign(p.x)*sign(p.y):-sign(p.x)*sign(p.y); c=max(c, band(along,${stop.toFixed(2)},${(stop + 0.55).toFixed(2)})*step(across,${(half - 0.4).toFixed(2)})*step(0.,-s2));
 float z=band(along,${(stop + 1.6).toFixed(2)},${(stop + 5.2).toFixed(2)})*band(fract(across/1.3+.25),.25,.75)*step(across,${(half - 0.6).toFixed(2)}); return max(c,z); }`],
    ['#include <map_fragment>', `vec2 uv1=vW.xz*.22; vec3 mk=texture2D(uMask,uv1).rgb; float big=texture2D(uMask,vW.xz*.011+.2).r, mid=texture2D(uMask,vW.xz*.037).r; vec3 as=texture2D(map,uv1).rgb; as*=.75+.6*texture2D(uMask,vW.xz*.05+.4).g;
float r0=length(vW.xz); float plaza=smoothstep(${(stop - 2.4).toFixed(1)},${(stop - 2.5).toFixed(1)},r0);
gPaint=paint(vW.xz)*smoothstep(.18,.62,texture2D(uMask,vW.xz*.31).g+.28*texture2D(uMask,vW.xz*1.3).b-.08); vec3 col=mix(as,vec3(.60,.585,.55)*(.7+as*1.4),gPaint*.85);
// The inlay round the podium: a sun with rather many rays.
float an=atan(vW.z,vW.x); float ray=smoothstep(-.06,.06,sin(an*24.))*band(r0,4.6,8.6+1.0*sin(an*24.)); float rings=max(band(r0,4.1,4.35),band(r0,${(stop - 3.1).toFixed(1)},${(stop - 2.6).toFixed(1)})); float ink=max(ray,rings)*smoothstep(.12,.5,texture2D(uMask,vW.xz*.4+.1).g+.1);
col=mix(col,as*.9+vec3(.03,.026,.022),plaza*.6); col=mix(col,vec3(.42,.075,.11)*(.55+as*2.6),ink*.92*plaza);
gPud=smoothstep(.545,.66,big*.62+mid*.42-(mk.b-.9)*.4)*uWet; float damp=smoothstep(.40,.60,big*.62+mid*.42)*uWet; diffuseColor.rgb=col*mix(1.,.55,damp);`],
    ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.92,.44,damp*.9)-gPaint*.12, .045, gPud);'],
    ['#include <normal_fragment_maps>', 'vec3 mapN=texture2D(normalMap,uv1).xyz*2.-1.; mapN.xy*=(1.-gPud)*1.1; normal=normalize((viewMatrix*vec4(mapN.x,mapN.z,-mapN.y,0.)).xyz);'],
    ['#include <opaque_fragment>', `if(uMirrorOn>.5){ vec2 mu=vMir.xy/vMir.w; vec3 vd=normalize(cameraPosition-vW); float fr=.03+.97*pow(1.-clamp(vd.y,0.,1.),5.); vec2 j=mapN.xy*.03*(1.-gPud); float k=(1.-gPud); vec3 rf=vec3(0.); for(int i=0;i<5;i++){ float o=(float(i)-2.); rf+=texture2D(uMirror,min((mu+j+vec2(o*.0016,o*.011)*k)*uMirrorK,uMirrorK-.001)).rgb; } rf/=5.;
 outgoingLight = totalDiffuse + reflectedLight.directSpecular*.6 + rf*fr*mix(damp*.42,1.35,gPud); }
#include <opaque_fragment>`],
  ], { uMask: { value: t.asphaltM }, uMirror: mirror.texture, uMirrorOn: mirror.on, uMirrorM: mirror.matrix, uMirrorK: mirror.part, uWet: { value: 1 } }, 'road', [['#include <common>', '#include <common>\nvarying vec3 vW; varying vec4 vMir; uniform mat4 uMirrorM;'], ['#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz; vMir=uMirrorM*vec4(vW,1.);']]);
  return m;
}

export function facade(t: Tiles) {
  const m = new THREE.MeshStandardMaterial({ map: t.facade, normalMap: t.facadeN, roughness: 0.9, normalScale: new THREE.Vector2(1.4, 1.4) });
  const night = { value: 0.35 }; m.userData.night = night; patch(m, [['#include <common>', '#include <common>\nuniform sampler2D uMask; uniform float uNight; vec3 gM; varying float vShade;'], ['#include <map_fragment>', '#include <map_fragment>\ngM=texture2D(uMask,vMapUv).rgb; diffuseColor.rgb*=vShade;'], ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.92,.08,gM.r);'], ['#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(1.,.66,.30)*gM.g*step(.5,fract(vShade*57.))*(.10+uNight*1.2);']], { uMask: { value: t.facadeM }, uNight: night }, 'facade',
    [['#include <common>', '#include <common>\nattribute float shade; varying float vShade;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvShade=shade;']]);
  return m;
}
/** Text or pictures on a flat board. */
export function board(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, opts: { px?: number; transparent?: boolean; rough?: number; double?: boolean } = {}) {
  const c = document.createElement('canvas'), px = opts.px ?? 128; c.width = Math.round(w * px); c.height = Math.round(h * px); draw(c.getContext('2d')!, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: opts.rough ?? 0.85, alphaTest: opts.transparent ? 0.5 : 0, side: opts.double ? THREE.DoubleSide : THREE.FrontSide })); m.castShadow = !!opts.transparent; m.receiveShadow = true; return m;
}
