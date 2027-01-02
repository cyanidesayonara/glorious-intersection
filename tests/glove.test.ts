import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Glove } from '../src/view/limbs';

const buf = readFileSync('public/assets/hand.bin'), file = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
describe('the gloves', () => {
  for (const left of [true, false]) it(`${left ? 'left' : 'right'}: thumb on the thumb side, and the fingers close on the palm`, () => {
    const g = new Glove(file, left, new THREE.MeshBasicMaterial()), bones = g.mesh.skeleton.bones, at = (i: number) => { g.mesh.updateMatrixWorld(true); return new THREE.Vector3().setFromMatrixPosition(bones[i]!.matrixWorld); }, back = left ? 1 : -1;
    // Fingers hang along -Y and the back of the hand is outward, so the thumb of either hand is in front.
    expect(at(2).z).toBeGreaterThan(1); expect(at(13).z).toBeLessThan(0); const open = at(6); g.curl(1); expect((at(6).x - open.x) * back).toBeLessThan(-1);
  });
});
