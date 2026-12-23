"""Builds the conductor's head: geometry, expressions and skin textures, into public/assets/."""
import os, struct, json, sys, time
import numpy as np
import ict, skin
OUT = os.path.join(os.path.dirname(__file__), '../../public/assets/'); os.makedirs(OUT, exist_ok=True)
SIZE = int(os.environ.get('SKIN_SIZE', 4096)); T = time.time()
def log(*a): print(f'{time.time() - T:5.1f}s', *a, flush=True)

USE = ['eyeBlink', 'eyeWide', 'eyeSquint', 'eyeLookUp', 'eyeLookDown', 'eyeLookIn', 'eyeLookOut', 'browDown', 'browOuterUp', 'cheekSquint', 'mouthFrown', 'mouthSmile', 'mouthStretch', 'mouthPress', 'mouthUpperUp', 'mouthLowerDown', 'mouthDimple', 'noseSneer', 'cheekPuff']
SOLO = ['browInnerUp_L', 'browInnerUp_R', 'jawOpen', 'jawLeft', 'jawRight', 'jawForward', 'mouthPucker', 'mouthFunnel', 'mouthRollLower', 'mouthRollUpper', 'mouthShrugLower', 'mouthShrugUpper', 'mouthLeft', 'mouthRight', 'mouthClose']
PARTS = ['face', 'back', 'mouth', 'teeth', 'scleraL', 'irisL', 'scleraR', 'irisR', 'fluid', 'occlusion', 'lashes']


def normals(v, tri):
    n = np.zeros_like(v); f = np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]])
    for i in range(3): np.add.at(n, tri[:, i], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def head(d, seed, tweak=None):
    v = ict.identity(d, seed)
    if tweak: v = tweak(v, d)
    return v


def regions(d, v, n):
    """Per-vertex 0-1 masks, found from how the face moves rather than painted by hand."""
    en = list(d['en']); E = d['E']; mag = lambda *k: np.max([np.linalg.norm(E[en.index(x)], axis=1) for x in k], 0)
    lm = v[d['lm']]; x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; s = skin.step
    roll = mag('mouthRollLower', 'mouthRollUpper'); mouth = lm[48:60].mean(0); half = abs(lm[54, 0])
    ex = np.clip(1 - (x / (half * 1.02)) ** 2, 0, 1) ** .5; up, dn = lm[51, 1] - mouth[1], lm[57, 1] - mouth[1]
    lips = s(1.10, .86, np.where(y > mouth[1], (y - mouth[1]) / (up * (ex * .92 + .1) + .05), (y - mouth[1]) / (dn * (ex * .95 + .08) - .05))) * (x < half * 1.04) * (z > lm[54, 2] - 1.2) * s(.02, .12, roll)
    blink = mag('eyeBlink_L', 'eyeBlink_R'); lids = s(.12, .6, blink)
    eyec = np.abs(lm[42:48]).mean(0) * [1, 1, 1]; eyec[1] = lm[42:48, 1].mean()
    bags = np.exp(-(((x - eyec[0]) / 1.7) ** 2 + ((y - eyec[1] + 1.25) / .85) ** 2)) * (z > 3)
    nose = lm[30]; tip = np.exp(-(((v - (nose + [0, -.2, -.6])) / [1.7, 1.5, 2.2]) ** 2).sum(1))
    bridge = np.exp(-((x / 1.3) ** 2 + ((y - lm[28, 1]) / 2.2) ** 2)) * (z > 6)
    cheek = np.exp(-(((x - 4.4) / 2.3) ** 2 + ((y - nose[1] - .2) / 1.7) ** 2)) * (z > 0)
    chin = np.exp(-((x / 1.6) ** 2 + ((y - lm[8, 1] - 1.1) / 1.1) ** 2)) * (z > 3)
    jawline = np.interp(x, np.abs(lm[8:17, 0]), lm[8:17, 1]); lip_top = lm[33, 1] - .15
    beard = s(lip_top + .25, lip_top - .35, y - .75 * np.clip(x - half, 0, 9) * s(0, 2.5, x - half)) * s(-6.6, -4., y - lm[8, 1]) * s(-1.6, 1.4, z) * (1 - lips)
    side = s(6.1, 6.9, x) * s(-1.5, .3, z) * s(1.8, -.4, y - lm[45, 1]); beard = np.clip(np.maximum(beard, side * .8), 0, 1) * s(9.6, 8.2, x)
    ears = s(-1.0, -2.2, z) * s(7.0, 7.8, x) * s(-6., -4., y - lm[33, 1]) * s(5.5, 3.5, y - lm[33, 1])
    lineback = np.interp(z, [-7, -3, 1.2, 3.2], [lm[33, 1] - 3.2, lm[33, 1] + .3, lm[28, 1] - 1.6, lm[27, 1] + 4.5]); around = np.exp(-(((z + .6) / 2.0) ** 2 + ((y - lm[30, 1] - .8) / 3.3) ** 2)) * (x > 6.6)
    scalp = s(-.3, .5, y - lineback) * s(4.6, 3.2, z - .55 * np.clip(y - lm[19, 1] - 2, 0, 9) * 0) * np.where(ears + around > .35, 0, 1) * (y > lm[33, 1] - 4)
    burn = s(.9, .3, np.abs(z - 1.6)) * s(6.2, 6.7, x) * (y > lm[28, 1] - 1.2) * (y < lm[27, 1] + 6); scalp = np.clip(np.maximum(scalp, burn), 0, 1)
    fuzz = (z > -1) * (1 - lips) * (1 - lids) * (y > lm[8, 1] - 2) * (1 - scalp)
    T = lambda *a: np.clip(np.max(a, 0), 0, 1)
    return dict(lips=lips, lids=lids, bags=np.clip(bags * (1 - lids * .3), 0, 1), tzone=T(tip, bridge * .8, cheek * .8, chin * .7), red=T(tip * 1.0, cheek * .85, chin * .45), beard=beard, ears=ears, scalp=scalp, fuzz=fuzz)


def write(name, d, v, seed_expr=True):
    """Little-endian binary: JSON header, then arrays. Meshes share one vertex buffer split at UV seams."""
    mats = d['mat']; part = {0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 8, 10: 9, 11: 10}
    f, fu = d['f'], d['fuv']; order = np.argsort([part[m] for m in mats], kind='stable'); pm = np.array([part[m] for m in mats])
    corner = {}; pos, uvs, groups, idx = [], [], [], []
    for p in range(len(PARTS)):
        start = len(idx)
        for k in np.nonzero(pm == p)[0]:
            c = []
            for a, b in zip(f[k], fu[k]):
                if a < 0: continue
                key = (p, a, b)
                if key not in corner: corner[key] = len(pos); pos.append(a); uvs.append(d['uv'][b])
                c.append(corner[key])
            idx += [c[0], c[1], c[2]] + ([c[0], c[2], c[3]] if len(c) == 4 else [])
        groups.append([PARTS[p], start, len(idx) - start])
    pos = np.array(pos); en = list(d['en']); names = [f'{u}_{s}' for u in USE for s in 'LR'] + SOLO; morphs = []
    eyeball = np.isin(np.arange(len(v)), np.unique(d['f'][np.isin(mats, [4, 5, 6, 7])]))
    blob = bytearray(); hdr = dict(vertices=len(pos), indices=len(idx), groups=groups, morphs=[])
    def put(a): o = len(blob); blob.extend(a.tobytes()); blob.extend(b'\0' * (-len(blob) % 4)); return o
    hdr['position'] = put(v[pos].astype('<f4')); hdr['uv'] = put(np.array(uvs, '<f4')); hdr['index'] = put(np.array(idx, '<u4')); hdr['weld'] = put(pos.astype('<u4'))
    for n in names:
        e = d['E'][en.index(n)].copy(); e[eyeball] = 0; e = e[pos]; hitv = np.nonzero(np.abs(e).max(1) > .003)[0]; sc = float(np.abs(e).max()) / 32767
        hdr['morphs'].append(dict(name=n, count=len(hitv), scale=sc, index=put(hitv.astype('<u2')), delta=put(np.round(e[hitv] / sc).astype('<i2'))))
    for s, m in (('L', 4), ('R', 6)):
        q = v[np.unique(d['f'][mats == m][d['f'][mats == m] >= 0])]; back = q[q[:, 2] < np.quantile(q[:, 2], .85)]
        A = np.c_[2 * back, np.ones(len(back))]; c = np.linalg.lstsq(A, (back ** 2).sum(1), rcond=None)[0]; hdr['eye' + s] = [float(t) for t in c[:3]]; hdr['eyeRadius'] = float(np.sqrt(c[3] + (c[:3] ** 2).sum()))
        iris = v[np.unique(d['f'][mats == m + 1][d['f'][mats == m + 1] >= 0])].mean(0) - c[:3]; hdr['aim' + s] = [float(np.arctan2(iris[0], iris[2])), float(np.arctan2(iris[1], np.hypot(iris[0], iris[2])))]
    R = regions(d, v, normals(v, ict.triangles(d['f'][mats <= 1]))); hdr['grow'] = {k: put((np.clip(R[k][pos], 0, 1) * 255).astype('u1')) for k in ('beard', 'scalp', 'fuzz')}
    log('aim', hdr['aimL'], hdr['aimR']); hdr['landmarks'] = v[d['lm']].round(4).tolist()
    j = json.dumps(hdr).encode(); j += b' ' * (-len(j) % 4)
    open(OUT + name, 'wb').write(struct.pack('<I', len(j)) + j + bytes(blob)); return hdr


def textures(d, v, name, size, **kw):
    tile = lambda m, off: (ict.triangles(d['f'][d['mat'] == m]), ict.triangles(d['fuv'][d['mat'] == m]), d['uv'] - np.array(off, np.float32))
    allt = ict.triangles(d['f'][d['mat'] <= 1]); n = normals(v, allt); R = regions(d, v, n); keys = list(R); attr = np.concatenate([v, n, np.stack([R[k] for k in keys], 1)], 1).astype(np.float32)
    # One atlas: the face keeps the full tile; the back of the head shares a smaller one.
    for part, m, off, sz in (('face', 0, (0, 0), size), ('back', 1, (1, 0), size // 4)):
        tr, tu, uv = tile(m, off); buf, hit = skin.raster(uv.astype(np.float64), attr, tr, tu, sz); log(name, part, 'rasterised', f'{(hit > 0).mean():.0%}')
        col, ro, nm, cav, shadow = skin.paint(buf[..., :3], buf[..., 3:6], hit, {k: buf[..., 6 + i] for i, k in enumerate(keys)}, v[d['lm']], surf=v[np.unique(d['f'][d['mat'] == 0])], size=sz, **kw)
        # Bleed the edges so mip-maps never pull in black.
        from scipy.ndimage import distance_transform_edt
        ii = distance_transform_edt(hit == 0, return_distances=False, return_indices=True); fill = lambda a: a[ii[0], ii[1]]
        # The face also gets a full-size pair, loaded only by strong machines: 4096 costs four times the video memory.
        c8, n8 = skin.srgb(fill(col)), fill(nm) * .5 + .5; skin.save(c8, f'{OUT}{name}_{part}_color.webp', 88, min(sz, 2048)); skin.save(n8, f'{OUT}{name}_{part}_normal.webp', 86, min(sz, 2048))
        if part == 'face' and sz > 2048: skin.save(c8, f'{OUT}{name}_{part}_color_4k.webp', 88); skin.save(n8, f'{OUT}{name}_{part}_normal_4k.webp', 84)
        masks = {k: buf[..., 6 + i] for i, k in enumerate(keys)}
        # R roughness, G cavity, B thinness (ears, nose wings): how much light comes through, A five o'clock shadow.
        orm = np.stack([ro, cav * .8, np.clip(masks['ears'] + .35 * masks['red'] + .3 * masks['lips'], 0, 1), 1 - shadow * .9], -1); skin.save(fill(orm), f'{OUT}{name}_{part}_mask.webp', 86, min(2048, max(1024, sz // 2))); log(name, part, 'painted')


CAST = [105, 101, 107, 112, 122, 125, 118, 131]  # seeds of the faces on the application form; the first is the default


def cast(d):
    """Every selectable face as small offsets from the default one, in the same vertex order."""
    base = head(d, CAST[0]); every = np.stack([head(d, s) - base for s in CAST]); sc = float(np.abs(every).max()) / 32767
    open(OUT + 'faces.bin', 'wb').write(struct.pack('<IIf', len(CAST), base.shape[0], sc) + np.round(every / sc).astype('<i2').tobytes()); log('cast', len(CAST), os.path.getsize(OUT + 'faces.bin') // 1024, 'KB')


if __name__ == '__main__':
    d = ict.load(); log('loaded')
    v = head(d, 105); np.save(os.environ.get('ASSET_CACHE', '/tmp') + '/conductor.npy', v)
    h = write('conductor.bin', d, v); log('geometry', h['vertices'], 'vertices', os.path.getsize(OUT + 'conductor.bin') // 1024, 'KB', h['eyeL'], h['eyeRadius'])
    cast(d)
    if '--geometry' not in sys.argv: textures(d, v, 'conductor', SIZE)
