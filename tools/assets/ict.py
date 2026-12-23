"""Loads the ICT-FaceKit morphable face (MIT licence) and caches it as one npz.

Set ICT_FACEKIT to a clone of https://github.com/ICT-VGL/ICT-FaceKit.
Units are centimetres, Y up, face towards +Z.
"""
import glob, json, os
from concurrent.futures import ProcessPoolExecutor
import numpy as np

ROOT = os.environ.get('ICT_FACEKIT', 'ICT-FaceKit') + '/FaceXModel/'
CACHE = os.environ.get('ASSET_CACHE', '/tmp') + '/ict.npz'


def _verts(path):
    return np.array([l.split()[1:4] for l in open(path) if l.startswith('v ')], dtype=np.float32)


def load():
    if not os.path.exists(CACHE):
        n, uv, f, fuv, mat, mats = _verts(ROOT + 'generic_neutral_mesh.obj'), [], [], [], [], []
        for l in open(ROOT + 'generic_neutral_mesh.obj'):
            if l.startswith('vt '): uv.append([float(x) for x in l.split()[1:3]])
            elif l.startswith('usemtl'): mats.append(l.split()[1])
            elif l.startswith('f '):
                t = [x.split('/') for x in l.split()[1:]]
                a, b = [int(x[0]) - 1 for x in t], [int(x[1]) - 1 for x in t]
                f.append(a + [-1] * (4 - len(a))); fuv.append(b + [-1] * (4 - len(b))); mat.append(len(mats) - 1)
        ids = sorted(glob.glob(ROOT + 'identity*.obj'))
        ex = sorted(p for p in glob.glob(ROOT + '*.obj') if 'identity' not in p and 'generic' not in p)
        with ProcessPoolExecutor() as e: I, E = list(e.map(_verts, ids)), list(e.map(_verts, ex))
        np.savez(CACHE, n=n, uv=np.array(uv, np.float32), f=np.array(f), fuv=np.array(fuv), mat=np.array(mat), mats=mats,
                 I=np.array(I) - n, E=np.array(E) - n, en=[os.path.basename(p)[:-4] for p in ex],
                 lm=json.load(open(ROOT + 'vertex_indices.json'))['idx_to_landmark_verts'])
    return dict(np.load(CACHE))


def identity(d, seed, low=1.5, high=.8):
    """A random blend of the scan components: nobody in particular."""
    w = np.random.default_rng(seed).normal(size=100) * np.where(np.arange(100) < 40, low, high)
    return d['n'] + np.tensordot(w.astype(np.float32), d['I'], 1)


def triangles(quads):
    q = quads[quads[:, 3] >= 0]
    return np.concatenate([quads[:, :3], q[:, [0, 2, 3]]])
