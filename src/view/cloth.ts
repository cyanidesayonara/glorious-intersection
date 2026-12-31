// Procedural fabric and metal, drawn once at start-up. Nothing to download.
import * as THREE from 'three';

export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Turns a height function over a tile into a repeating normal map. */
export function normalTile(size: number, strength: number, height: Float32Array): THREE.DataTexture {
  const out = new Uint8Array(size * size * 4), at = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)]!;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const nx = (at(x - 1, y) - at(x + 1, y)) * strength, ny = (at(x, y - 1) - at(x, y + 1)) * strength, l = 127.5 / Math.hypot(nx, ny, 1), i = (y * size + x) * 4;
    out[i] = 127.5 + nx * l; out[i + 1] = 127.5 + ny * l; out[i + 2] = 127.5 + l; out[i + 3] = 255;
  }
  const t = new THREE.DataTexture(out, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

function twill(size: number, threads: number) {
  const h = new Float32Array(size * size), r = rng(4), jitter = Array.from({ length: threads * threads }, () => r()), step = size / threads;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = Math.floor(x / step), j = Math.floor(y / step), u = (x / step) % 1 - 0.5, v = (y / step) % 1 - 0.5, over = (i + j) % 4 < 2;
    const across = over ? u : v, along = over ? v : u; h[y * size + x] = Math.sqrt(Math.max(0, 1 - 3.4 * across * across)) * (over ? 1 : 0.72) - along * along * 0.5 + jitter[j * threads + i]! * 0.25 + 0.12 * Math.sin((along + across) * 25);
  }
  return h;
}
function felt(size: number) {
  const h = new Float32Array(size * size), r = rng(9);
  for (let k = 0; k < size * 9; k++) { let x = r() * size, y = r() * size, a = r() * 6.3; const n = 12 + r() * 26, v = 0.25 + r() * 0.5; for (let i = 0; i < n; i++) { a += (r() - 0.5) * 0.35; x += Math.cos(a); y += Math.sin(a); const q = ((Math.floor(y) + size * 4) % size) * size + ((Math.floor(x) + size * 4) % size); h[q] = Math.max(h[q]!, v); } }
  return h;
}
let made: { twill: THREE.DataTexture; felt: THREE.DataTexture } | undefined;
export function weaves() { return (made ??= { twill: normalTile(256, 1.1, twill(256, 32)), felt: normalTile(512, 1.0, felt(512)) }); }

export function cloth(color: THREE.ColorRepresentation, kind: 'twill' | 'felt', repeat: number, bump = 0.8) {
  const n = weaves()[kind].clone(); n.repeat.set(repeat, repeat); n.needsUpdate = true; const c = new THREE.Color(color);
  return new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.92, normalMap: n, normalScale: new THREE.Vector2(bump, bump), sheen: 0.55, sheenRoughness: 0.55, sheenColor: c.clone().lerp(new THREE.Color(1, 1, 1), 0.35) });
}
export const brass = () => new THREE.MeshStandardMaterial({ color: 0xd8a441, metalness: 1, roughness: 0.27 });
export const patent = () => new THREE.MeshPhysicalMaterial({ color: 0x08080a, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06 });

/** A twisted cord along a curve: three strands wound round each other. */
export function cord(curve: THREE.Curve<THREE.Vector3>, radius: number, turns: number, mat: THREE.Material, segments = 260) {
  const g = new THREE.Group(), frames = curve.computeFrenetFrames(segments, curve instanceof THREE.CatmullRomCurve3 && curve.closed);
  for (let s = 0; s < 3; s++) {
    const pts: THREE.Vector3[] = []; for (let i = 0; i <= segments; i++) { const a = (i / segments) * turns * Math.PI * 2 + (s * Math.PI * 2) / 3; pts.push(curve.getPointAt(i / segments).addScaledVector(frames.normals[i]!, Math.cos(a) * radius * 0.52).addScaledVector(frames.binormals[i]!, Math.sin(a) * radius * 0.52)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segments, radius * 0.56, 8), mat); m.castShadow = m.receiveShadow = true; g.add(m);
  }
  return g;
}

/** Builds a surface from a function of two parameters. */
export function surface(nu: number, nv: number, f: (u: number, v: number, out: THREE.Vector3) => void, uvScale: [number, number] = [1, 1], outward = false) {
  const p: number[] = [], uv: number[] = [], ix: number[] = [], v3 = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { f(i / nu, j / nv, v3); p.push(v3.x, v3.y, v3.z); uv.push((i / nu) * uvScale[0], (j / nv) * uvScale[1]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1; ix.push(a, b, c, b, c + 1, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  // A mirrored piece of clothing is inside out, and would then shade itself.
  if (outward) { const n = g.getAttribute('normal'); let k = 0; for (let i = 0; i < n.count; i++) k += n.getX(i) * p[i * 3]! + n.getZ(i) * (p[i * 3 + 2]! + 2); if (k < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1]!, ix[i]!]; g.setIndex(ix); g.computeVertexNormals(); } }
  return g;
}
