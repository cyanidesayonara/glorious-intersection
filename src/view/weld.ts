// Models are built from hundreds of small parts because that is easy to write. The graphics card prefers a few large ones.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Marks something that moves on its own. Its insides are still welded, but not into its parent. */
export const live = <T extends THREE.Object3D>(o: T): T => { o.userData.live = true; return o; };

/** Joins all still parts of a model that share a material. Looks the same, costs a fraction. `frozen` also joins what would normally move. */
export function weld(root: THREE.Object3D, frozen = false) {
  const sets = new Map<string, THREE.Mesh[]>(), moving: THREE.Object3D[] = []; root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert();
  const visit = (o: THREE.Object3D) => {
    for (const c of o.children) {
      if (c.userData.live && !frozen) { moving.push(c); continue; } const m = c as THREE.Mesh;
      if (m.isMesh && m.visible && !(m as THREE.SkinnedMesh).isSkinnedMesh && !(m as THREE.InstancedMesh).isInstancedMesh && !(m.geometry as THREE.InstancedBufferGeometry).isInstancedBufferGeometry && !Array.isArray(m.material) && !m.name) { const k = `${m.material.uuid}|${m.castShadow}|${m.receiveShadow}|${m.renderOrder}|${m.layers.mask}|${m.frustumCulled}`; if (!sets.has(k)) sets.set(k, []); sets.get(k)!.push(m); } visit(c);
    }
  }; visit(root);
  for (const list of sets.values()) {
    if (list.length < 2 || list.some(m => m.children.length)) continue; const first = list[0]!, colors = (first.material as THREE.MeshStandardMaterial).vertexColors, keep = ['position', 'normal', 'uv', ...(colors ? ['color'] : [])];
    const g = mergeGeometries(list.map(m => { const s = m.geometry, q = new THREE.BufferGeometry(), n = s.getAttribute('position').count, M = inv.clone().multiply(m.matrixWorld); for (const k of keep) { const a = s.getAttribute(k); q.setAttribute(k, a ? new THREE.BufferAttribute(Float32Array.from({ length: n * a.itemSize }, (_, i) => a.getComponent(Math.floor(i / a.itemSize), i % a.itemSize)), a.itemSize) : new THREE.BufferAttribute(new Float32Array(n * (k === 'uv' ? 2 : 3)), k === 'uv' ? 2 : 3)); }
      const ix = s.index ? Array.from(s.index.array) : Array.from({ length: n }, (_, i) => i), { start, count } = s.drawRange, part = ix.slice(start, count === Infinity ? undefined : start + count); if (M.determinant() < 0) for (let i = 0; i < part.length; i += 3) [part[i], part[i + 1]] = [part[i + 1]!, part[i]!]; q.setIndex(part); q.applyMatrix4(M); return q; })); if (!g) continue;
    const o = new THREE.Mesh(g, first.material); o.castShadow = first.castShadow; o.receiveShadow = first.receiveShadow; o.renderOrder = first.renderOrder; o.layers.mask = first.layers.mask; o.frustumCulled = first.frustumCulled; for (const m of list) m.removeFromParent(); root.add(o);
  }
  // Empty groups left behind still cost a matrix each.
  const tidy = (o: THREE.Object3D) => { for (const c of [...o.children]) { if (c.userData.live && !frozen) continue; tidy(c); if (!c.children.length && c.type === 'Group' && !c.name) c.removeFromParent(); } }; tidy(root); for (const m of moving) weld(m); return root;
}

/** For things seen only from far away: points that would share a pixel become one point, and triangles left without a surface go. `cell` is in the mesh's own units. */
export function coarsen(m: THREE.Mesh, cell: number) {
  const g = m.geometry, P = g.getAttribute('position'), N = g.getAttribute('normal'), U = g.getAttribute('uv'), { start, count } = g.drawRange, n = g.index ? g.index.count : P.count, last = Math.min(n, start + (count === Infinity ? n : count));
  const ids = new Map<string, number>(), to = new Map<number, number>(), p: number[] = [], q: number[] = [], u: number[] = [], w: number[] = [], out: number[] = [];
  const find = (i: number) => {
    let k = to.get(i); if (k !== undefined) return k; const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = N.getX(i), b = N.getY(i), c = N.getZ(i);
    // Which way it faces is part of the name, or the two sides of a thin coat would meet.
    const name = `${Math.round(x / cell)},${Math.round(y / cell)},${Math.round(z / cell)},${Math.round(a)},${Math.round(b)},${Math.round(c)}`; k = ids.get(name); if (k === undefined) { k = w.length; ids.set(name, k); w.push(0); p.push(0, 0, 0); q.push(0, 0, 0); u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); }
    to.set(i, k); w[k]!++; p[k * 3]! += x; p[k * 3 + 1]! += y; p[k * 3 + 2]! += z; q[k * 3]! += a; q[k * 3 + 1]! += b; q[k * 3 + 2]! += c; return k;
  };
  for (let i = start; i + 2 < last; i += 3) { const [a, b, c] = [0, 1, 2].map(j => find(g.index ? g.index.getX(i + j) : i + j)) as [number, number, number]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
  w.forEach((k, i) => { const l = Math.hypot(q[i * 3]!, q[i * 3 + 1]!, q[i * 3 + 2]!) || 1; for (let j = 0; j < 3; j++) { p[i * 3 + j]! /= k; q[i * 3 + j]! /= l; } });
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); r.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); r.setIndex(out); m.geometry = r;
}
