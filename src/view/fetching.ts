// Getting files over a bad connection: try three times, then say which file it was.
import * as THREE from 'three';

async function patiently<T>(name: string, get: () => Promise<T>): Promise<T> {
  for (let k = 1; ; k++) try { return await get(); } catch { if (k === 3) throw Error(`This file did not arrive: ${name.split('/').pop()}.`); await new Promise(f => setTimeout(f, 700 * k)); }
}

export const bytes = (url: string) => patiently(url, async () => { const r = await fetch(url); if (!r.ok) throw Error(String(r.status)); return r.arrayBuffer(); });
export const picture = (l: THREE.TextureLoader, url: string) => patiently(url, () => l.loadAsync(url));
