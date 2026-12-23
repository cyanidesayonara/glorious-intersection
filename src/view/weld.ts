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
