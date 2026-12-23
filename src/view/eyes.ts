// Eyes: a sphere with a bulging clear cornea. The iris sits behind it and is found by bending the view ray, so it has real depth.
import * as THREE from 'three';
import { patch } from './skin';

export class Eye {
  readonly pivot = new THREE.Group();
  readonly u = { uIris: { value: new THREE.Color(0x5a3a1c) }, uPupil: { value: 0.36 }, uRed: { value: 0.35 }, uLid: { value: new THREE.Vector2(0.62, -0.62) }, uR: { value: 1.2 }, uSide: { value: 1 } };
  constructor(center: readonly number[], radius: number, side: number) {
    this.u.uR.value = radius; this.u.uSide.value = side; this.pivot.position.fromArray(center);
    const g = new THREE.SphereGeometry(radius, 96, 64); g.rotateX(Math.PI / 2);
    const m = new THREE.MeshPhysicalMaterial({ roughness: 0.06, ior: 1.46, envMapIntensity: 2.2 });
    const IRIS = 0.62;
    patch(m, [
      ['#include <common>', `#include <common>
varying vec3 vEye, vEyeView; varying float vLidY; uniform vec3 uIris; uniform float uPupil, uRed, uR, uSide; uniform vec2 uLid; float gIris;
float hh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.03)*.25+vn(p*4.1)*.125+vn(p*8.3)*.0625; }
float ridge(vec2 p){ float a=abs(vn(p)-.5), b=abs(vn(p*2.1+9.)-.5); return smoothstep(.05,.0,a)+.6*smoothstep(.045,.0,b); }
vec3 irisColor(vec2 q){ float r=length(q)/${IRIS}, a=atan(q.y,q.x); float pu=uPupil;
  float k=clamp((r-pu)/(1.-pu),0.,1.); vec2 pol=vec2(cos(a),sin(a));
  float fib=fb(pol*9.+vec2(k*1.1,-k*.7))*.6+fb(pol*24.+k*1.6)*.7; float fine=fb(pol*62.+k*2.);
  float collar=smoothstep(.12,.0,abs(k-.26-.05*fb(pol*6.)));
  vec3 c=uIris*(.35+1.5*pow(fib*1.25,1.6))*(.75+.55*fine); c=mix(c, uIris.brg*0.+vec3(.55,.33,.12)*(.4+fib), (1.-smoothstep(.0,.42,k))*.45); c+=uIris*collar*.45;
  float crypt=smoothstep(.62,.75,vn(pol*7.+k*2.4))*smoothstep(.1,.3,k)*smoothstep(.9,.6,k); c*=1.-.45*crypt;
  c*=mix(1.,.16,smoothstep(.76,1.,r)); c*=smoothstep(pu-.02,pu+.05,r); return c; }`],
      ['#include <color_fragment>', `{ vec3 p=vEye; float rr=length(p.xy); vec3 n=normalize(vec3(p.xy*mix(1.32,1.,smoothstep(.5,.75,rr)),p.z)); vec3 T=refract(-normalize(vEyeView), n, 1./1.376);
  float z0=sqrt(uR*uR-${IRIS}*${IRIS})-.045; float t=(z0-p.z)/min(T.z,-.05); vec2 q=p.xy+T.xy*t; float ir=length(q)/${IRIS};
  float edge=smoothstep(1.10,.93,ir)*step(0.,p.z); gIris=edge;
  float a=atan(p.y,p.x), out_=smoothstep(.55,1.45,abs(p.x)); vec3 sc=vec3(.74,.69,.64)*(.93+.1*fb(p.xy*3.));
  vec2 w=p.xy+.22*vec2(fb(p.xy*4.),fb(p.yx*4.+7.)); float ve=ridge(vec2(w.x*1.4,w.y*4.6)); float ve2=ridge(vec2(w.x*3.1+4.,w.y*8.));
  sc=mix(sc,vec3(.60,.12,.09),clamp((ve*.75+ve2*.4)*smoothstep(.60,1.25,rr)*uRed*1.4,0.,.8)); sc=mix(sc,vec3(.72,.38,.32),out_*(.18+.35*uRed)); sc=mix(sc,vec3(.62,.62,.68),smoothstep(.95,.66,rr)*.35);
  float inner=smoothstep(.95,1.5,-p.x*uSide); sc=mix(sc,vec3(.62,.24,.20),inner*.8); diffuseColor.rgb=mix(sc,irisColor(q),edge);
  float lid=smoothstep(uLid.x+.03,uLid.x-.40,vLidY)*mix(.45,1.,smoothstep(uLid.y-.05,uLid.y+.22,vLidY)); diffuseColor.rgb*=mix(.16,1.,lid);
  // Light pooling on the side of the iris away from the sun: the cornea acts as a lens.
  #if NUM_DIR_LIGHTS > 0
  vec3 Lw=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz; diffuseColor.rgb*=1.+edge*1.3*smoothstep(-.1,.9,dot(normalize(q+1e-4),-normalize(Lw.xy+1e-4)))*smoothstep(.3,.8,ir);
  #endif
}`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.17+.08*vn(vEye.xy*22.), .035, gIris);'],
      ['#include <normal_fragment_maps>', `{ vec3 p=vEye; float rr=length(p.xy); float k=smoothstep(.80,.56,rr); vec3 d=normalize(vec3(p.xy*.55,p.z*.0+1.)); vec2 e=vec2(.06,0.); float w=(1.-k)*.045;
  normal=normalize(normal + vec3(vn(p.xy*7.)-.5,vn(p.xy*7.+30.)-.5,0.)*w*2.); }`],
      ['#include <opaque_fragment>', `{ // A window of bright sky, always caught in the wet cornea. Without it an eye in shade looks dead.
  vec3 R=reflect(-geometryViewDir, normal); vec3 Rw=(vec4(R,0.)*viewMatrix).xyz; float win=smoothstep(.30,.36,Rw.y)*smoothstep(.80,.74,Rw.y)*smoothstep(-.52,-.46,Rw.x)*smoothstep(.02,-.04,Rw.x)*step(0.,Rw.z); outgoingLight+=vec3(.92,.96,1.)*win*mix(.12,.62,gIris); }
#include <opaque_fragment>`],
    ], this.u, 'eye' + IRIS, [
      ['#include <common>', '#include <common>\nvarying vec3 vEye, vEyeView; varying float vLidY; uniform float uR;'],
      ['#include <begin_vertex>', `vEye=position; float br=length(position.xy); float bl=smoothstep(.74,.0,br)*step(0.,position.z); vec3 transformed=position*(1.+bl*.055);
mat3 mw=mat3(modelMatrix); vec3 toCam=cameraPosition-(modelMatrix*vec4(transformed,1.)).xyz; vEyeView=toCam*mw; vLidY=(mw*position).y/length(mw[0]);`],
      ['#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(position.xy*(1.+.42*smoothstep(.78,.5,length(position.xy))*step(0.,position.z)),position.z));'],
    ]);
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; this.pivot.add(mesh);
  }
  /** Angles in radians: x is towards the subject's left (+X), y is up. */
  look(x: number, y: number) { this.pivot.rotation.set(-y, x, 0, 'YXZ'); }
}
