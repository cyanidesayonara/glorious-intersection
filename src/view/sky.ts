// The sky over the capital: high thin cloud and a low sun. Also lights everything else, through a pre-filtered copy.
import * as THREE from 'three';

export const SUN = new THREE.Vector3(-0.62, 0.52, 0.58).normalize();
export function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uSun: { value: SUN.clone() }, uWarm: { value: 1 }, uDim: { value: 1 }, uFog: { value: 0 }, uFogC: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vD; void main(){ vD=(modelMatrix*vec4(position,0.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uSun; uniform float uWarm,uDim,uFog; uniform vec3 uFogC;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
void main(){ vec3 d=normalize(vD); float e=max(d.y,0.); vec3 c=mix(vec3(.86,.80,.72),vec3(.30,.44,.62),pow(e,.55)); float s=max(dot(d,uSun),0.);
 vec2 q=d.xz/(e+.16); float cl=smoothstep(.36,.80,fb(q*1.15)+.16*fb(q*4.+3.)); vec3 cc=mix(vec3(.60,.63,.68),vec3(1.18,1.08,.95),smoothstep(.9,.35,fb(q*1.15+uSun.xz*.25))); c=mix(c,cc,cl*smoothstep(.0,.16,e)*.85);
 c+=vec3(1.,.72,.42)*(pow(s,8.)*.35+pow(s,60.)*.9)*uWarm; c+=vec3(1.,.86,.66)*smoothstep(.9985,.9994,s)*14.; if(d.y<0.) c=mix(c,vec3(.30,.285,.27),smoothstep(0.,-.12,d.y)); c*=mix(vec3(1.),vec3(.55,.75,1.25),step(uDim,.5)); gl_FragColor=vec4(mix(c*uDim,uFogC,uFog*smoothstep(.75,.0,d.y)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
  });
}
export function buildSky(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const m = skyMaterial(), dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), m); dome.frustumCulled = false; dome.renderOrder = -1;
  const env = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer); env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), m));
  // Dark blocks round the horizon and a dark road: without them every reflection is an even grey and nothing looks wet.
  const dark = new THREE.MeshBasicMaterial({ color: 0x23211f }), box = new THREE.BoxGeometry(1, 1, 1), put = (a: number, w: number, h: number) => { const b = new THREE.Mesh(box, dark); b.scale.set(w, h, 1); b.position.set(Math.sin(a) * 20, h / 2 - 1, Math.cos(a) * 20); b.lookAt(0, b.position.y, 0); env.add(b); };
  for (const [a, w, h] of [[0.5, 6, 9], [1.15, 9, 7], [1.9, 7, 12], [2.6, 10, 8], [3.5, 8, 11], [4.3, 9, 7], [5.9, 6, 8]]) put(a!, w!, h!); const road = new THREE.Mesh(new THREE.CircleGeometry(40, 32), new THREE.MeshBasicMaterial({ color: 0x2e2c2a })); road.rotation.x = -Math.PI / 2; road.position.y = -1.2; env.add(road); scene.environment = pm.fromScene(env, 0.01, 0.1, 100).texture; pm.dispose(); scene.add(dome);
  const sun = new THREE.DirectionalLight(0xffe2ba, 4.2); sun.position.copy(SUN).multiplyScalar(60); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target); return { sun, dome };
}
