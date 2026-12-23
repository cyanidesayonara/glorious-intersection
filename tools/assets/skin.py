"""Paints skin onto a head in UV space: colour, roughness and a normal map with pores, lines and stubble.

Everything is computed from the 3D position of each texel, so nothing breaks at UV seams.
"""
import numpy as np
from numba import njit, prange
from PIL import Image
from scipy.ndimage import gaussian_filter


@njit(parallel=False, cache=True)
def raster(uv, attr, tris, tuv, size):
    out = np.zeros((size, size, attr.shape[1]), np.float32); hit = np.zeros((size, size), np.uint8)
    for k in range(len(tris)):
        ax, ay = uv[tuv[k, 0]] * size; bx, by = uv[tuv[k, 1]] * size; cx, cy = uv[tuv[k, 2]] * size
        den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(den) < 1e-9: continue
        x0, x1 = max(0, int(min(ax, bx, cx)) - 2), min(size - 1, int(max(ax, bx, cx)) + 2)
        y0, y1 = max(0, int(min(ay, by, cy)) - 2), min(size - 1, int(max(ay, by, cy)) + 2)
        pad = 2.0 / np.sqrt(abs(den) + 1e-6)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                px, py = x + .5, y + .5
                a = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den
                b = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den
                c = 1 - a - b
                inside = a >= 0 and b >= 0 and c >= 0
                if inside or (hit[y, x] == 0 and a > -pad and b > -pad and c > -pad):
                    if hit[y, x] == 2: continue
                    for j in range(attr.shape[1]):
                        out[y, x, j] = a * attr[tris[k, 0], j] + b * attr[tris[k, 1], j] + c * attr[tris[k, 2], j]
                    hit[y, x] = 2 if inside else 1
    return out, hit


@njit(inline='always')
def _h(x, y, z, s):
    n = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffffff) / 16777215.0


@njit(parallel=True, cache=True)
def cells(P, freq, seed):
    """Distance to nearest and second nearest random point, and that point's random id."""
    H, W = P.shape[:2]; out = np.zeros((H, W, 3), np.float32)
    for y in prange(H):
        for x in range(W):
            p0, p1, p2 = P[y, x, 0] * freq, P[y, x, 1] * freq, P[y, x, 2] * freq
            i0, i1, i2 = int(np.floor(p0)), int(np.floor(p1)), int(np.floor(p2)); d1 = 9.; d2 = 9.; r = 0.
            for a in range(-1, 2):
                for b in range(-1, 2):
                    for c in range(-1, 2):
                        q0, q1, q2 = i0 + a, i1 + b, i2 + c
                        dx = q0 + _h(q0, q1, q2, seed) - p0; dy = q1 + _h(q0, q1, q2, seed + 1) - p1; dz = q2 + _h(q0, q1, q2, seed + 2) - p2
                        d = dx * dx + dy * dy + dz * dz
                        if d < d1: d2 = d1; d1 = d; r = _h(q0, q1, q2, seed + 3)
                        elif d < d2: d2 = d
            out[y, x, 0] = np.sqrt(d1); out[y, x, 1] = np.sqrt(d2); out[y, x, 2] = r
    return out


@njit(parallel=True, cache=True)
def fbm(P, freq, octaves, seed):
    H, W = P.shape[:2]; out = np.zeros((H, W), np.float32)
    for y in prange(H):
        for x in range(W):
            s = 0.; amp = .5; f = freq
            for o in range(octaves):
                p0, p1, p2 = P[y, x, 0] * f, P[y, x, 1] * f, P[y, x, 2] * f
                i0, i1, i2 = int(np.floor(p0)), int(np.floor(p1)), int(np.floor(p2)); u, v, w = p0 - i0, p1 - i1, p2 - i2
                u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); t = 0.
                for a in range(2):
                    for b in range(2):
                        for c in range(2):
                            t += (u if a else 1 - u) * (v if b else 1 - v) * (w if c else 1 - w) * _h(i0 + a, i1 + b, i2 + c, seed + o * 7)
                s += (t - .5) * 2 * amp; amp *= .5; f *= 2.03
            out[y, x] = s
    return out


def polyline(P, pts):
    """Distance to a 3D polyline and how far along it (0 to 1) the nearest point is."""
    best = np.full(P.shape[:2], 99., np.float32); along = np.zeros(P.shape[:2], np.float32); n = len(pts) - 1
    for i in range(n):
        a, b = pts[i], pts[i + 1]; ab = b - a
        t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); d = np.linalg.norm(P - a - t[..., None] * ab, axis=-1)
        m = d < best; best[m] = d[m]; along[m] = (i + t[m]) / n
    return best, along


def bump(x, w): return np.exp(-(x / w) ** 2)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


SURF = None  # mirrored surface points, set by paint(); drawn paths are pulled onto them


def spline(pts, n=14):
    from scipy.interpolate import make_interp_spline
    pts = np.array(pts, float); k = min(3, len(pts) - 1)
    q = make_interp_spline(np.linspace(0, 1, len(pts)), pts, k=k)(np.linspace(0, 1, n)).astype(np.float32)
    if SURF is not None:
        for i in range(n):
            w = np.exp(-(((SURF[:, :2] - q[i, :2]) / .35) ** 2).sum(1)) * (SURF[:, 2] > q[i, 2] - 2.5) + 1e-9; q[i, 2] = (w * SURF[:, 2]).sum() / w.sum() if w.max() > 1e-3 else q[i, 2]
    return q


def paint(P, N, hit, masks, lm, surf=None, age=1., tone=(.60, .405, .315), stubble=1., size=4096):
    """P: position map (cm), N: object normals, masks: dict of 0-1 maps, lm: 68 landmark positions."""
    global SURF
    SURF = np.abs(surf) * [1, 0, 0] + surf * [0, 1, 1] if surf is not None else None
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    sym = np.stack([np.abs(x), y, z], -1); R = np.array([[abs(p[0]), p[1], p[2]] for p in lm], np.float32)
    # Subject's own left side is +X; landmarks 42-47 are that eye, 22-26 that brow.
    eye_o, eye_i, mouth_c, wing, brow = R[45], R[42], R[54], R[35], R[22:27]
    warp = np.stack([fbm(P, .55, 3, 11), fbm(P, .55, 3, 12), fbm(P, .55, 3, 13)], -1)
    S = sym + warp * .26
    h = np.zeros(P.shape[:2], np.float32)   # height in cm
    lips, lids = masks['lips'], masks['lids']
    front = step(2, 6, z)

    # Forehead lines: long, broken, deeper in the middle.
    fy = S[..., 1] - (brow[:, 1].mean() + .9)
    fore = step(-.2, .7, fy) * (1 - step(3.9, 5.0, fy)) * (1 - step(4.4, 6.2, sym[..., 0])) * front
    phase = fy * 1.28 + .35 * fbm(P, .33, 2, 21)
    lines = np.abs((phase % 1.) - .5) * 2 / 1.28
    h -= age * .040 * fore * bump(lines * .5, .055) * (.45 + .55 * step(-.35, .3, fbm(P, .45, 2, 22)))
    h += age * .018 * fore * np.cos((phase % 1.) * 6.283) * -1
    # Frown lines.
    for k, off in enumerate((.42, .85)):
        d, t = polyline(S, spline([brow[0] + [off - .35, -.35, .1], brow[0] + [off - .42, .45, .1], brow[0] + [off - .30, 1.35, 0]]))
        h -= age * (.05 - .02 * k) * bump(d, .085) * np.maximum(np.sin(np.pi * np.clip(t, 0, 1)), 0) ** .6
    # Crow's feet.
    v = S - eye_o; r = np.linalg.norm(v[..., 1:] * [1, .8], axis=-1) * .0 + np.linalg.norm(v, axis=-1)
    ang = np.arctan2(v[..., 1], np.maximum(.05, np.hypot(v[..., 0], v[..., 2])))
    lateral = step(.05, .5, sym[..., 0] - eye_o[0]) * (np.abs(ang) < 1.2)
    for rate, dep, wid, r0, r1, sd in ((2.1, .020, .10, .5, 3.3, 31), (4.6, .010, .06, .35, 2.4, 32)):
        k = ang * rate + .22 * fbm(P, .9, 3, sd); fan = np.abs((k % 1) - .5); gate = step(-.3, .25, fbm(np.stack([np.floor(k) * 7.7, r * .5, r * 0], -1).astype(np.float32), 1., 2, sd + 5))
        h -= age * dep * bump(fan * r / rate, wid) * lateral * step(r0, r0 + .5, r) * (1 - step(r1 * .5, r1, r)) * (.35 + .65 * gate)
    # Eye bags: a soft pouch with a crease under it.
    low = R[[42, 47, 46, 45]]
    for drop, dep, wid in ((.62, .030, .06), (1.02, .050, .10), (1.42, .028, .12)):
        c = spline(low + np.array([[-.15, -drop * .7, .25], [0, -drop, .2], [0, -drop, .1], [.35, -drop * .55, -.1]])); d, t = polyline(S, c)
        h -= age * dep * bump(d, wid) * np.maximum(np.sin(np.pi * np.clip(t * .94 + .03, 0, 1)), 0) ** .5
    c = spline(low + np.array([[0, -.5, .2], [0, -.72, .2], [0, -.72, .1], [.1, -.4, 0]])); d, t = polyline(S, c)
    h += age * .06 * bump(d, .27) * np.maximum(np.sin(np.pi * np.clip(t, 0, 1)), 0) ** .7
    # Nose to mouth, and the line of a man who has said "yes, Marshal" for thirty years.
    c = spline([wing + [.45, .75, -.35], wing + [1.15, -.35, -.35], mouth_c + [1.0, 1.0, -.1], mouth_c + [.95, -.1, -.35]]); d, t = polyline(S, c)
    h += age * (-.062 * bump(d, .17) - .05 * bump(d, .5)) * step(0, .12, t) * (1 - step(.55, 1., t)) * 1.15
    c = spline([mouth_c + [.22, -.05, .05], mouth_c + [.42, -.9, 0], mouth_c + [.40, -1.9, -.1]]); d, t = polyline(S, c); h -= age * .05 * bump(d, .22) * step(0, .1, t) * (1 - step(.4, 1., t))
    # Fine vertical lines above and below the lips, and in them.
    a = np.arctan2(sym[..., 0], 6.0)
    near = step(.0, .5, 1 - np.abs(polyline(S, spline(R[48:55].copy() * [0, 1, 1] + [[.0, 0, 0]] * 7, 6))[0] - 1.) / 1.2)
    h -= .010 * age * bump(np.abs(((a * 19 + .2 * fbm(P, 1.1, 2, 41)) % 1) - .5), .16) * near * (1 - lips) * (sym[..., 0] < 2.6) * front
    h -= .020 * lips * bump(np.abs(((x * 3.4 + .5 * fbm(P, 1.4, 2, 42)) % 1) - .5), .15)
    # Neck rings.
    ny = S[..., 1] - (R[8, 1] - 2.6); neck = step(.5, -1., S[..., 1] - R[8, 1]) * (1 - step(6.5, 8, -ny))
    h -= age * .032 * neck * bump(np.abs(((ny * .55 + .3 * fbm(P, .4, 3, 51)) % 1) - .5) / .55, .16) * step(-2, 3, z) * step(-.3, .2, fbm(P, .3, 2, 52))

    lum = np.exp(h / .05 * .22)                                  # lines hold a little shade
    # Pores: larger on nose and cheeks; the skin between them breaks into small plates.
    big = masks['tzone']; c1, c2 = cells(P, 9.5, 61), cells(P, 17., 71)
    pore = bump(c1[..., 0], .21) * (c1[..., 2] > .25) * (.35 + .9 * big) + bump(c2[..., 0], .23) * .35
    plate = np.clip(c2[..., 1] - c2[..., 0], 0, .22) / .22
    smooth = 1 - .75 * lips - .55 * lids
    h += (-.0105 * pore + .0036 * plate) * smooth + .010 * fbm(P, 1.6, 4, 81) * (.6 + .5 * age)
    # A few moles.
    c3 = cells(P, .21, 95); mole = step(.17, .09, c3[..., 0] / .21) * (c3[..., 2] > .55) * (1 - lips) * (1 - lids); h += .05 * mole

    # Colour, painted the way a sculptor does it: yellow brow, red middle, blue jaw.
    t = np.array(tone, np.float32); col = np.ones(P.shape, np.float32) * t
    def mix(c, m): nonlocal col; col += (np.array(c, np.float32) - col) * np.clip(m, 0, 1)[..., None]
    mott = fbm(P, .9, 4, 101); fine = fbm(P, 4.5, 3, 102)
    mix((.66, .46, .33), fore * .5)
    red = masks['red'] * (.75 + .6 * mott); mix((.60, .265, .215), red * .5)
    mix((.50, .20, .17), masks['ears'] * .45)
    veins = bump(np.abs(fbm(P, 2.6, 4, 111)), .035) * masks['red']; mix((.50, .10, .11), veins * .42)
    mix((.40, .245, .25), masks['bags'] * .55 * (.8 + .4 * mott)); mix((.47, .24, .21), lids * .35)
    beard = masks['beard']; mix((.40, .335, .32), beard * .46 * stubble)
    dots = cells(P, 11.5, 121); hair = bump(dots[..., 0], .16) * (dots[..., 2] > .30) * beard * stubble
    mix((.17, .15, .145), hair * .85); h += .010 * hair
    mix((.20, .165, .15), masks['scalp'] * (.62 + .25 * mott))
    mix((.45, .215, .195), lips * .62); mix((.52, .31, .275), lips * .35 * step(.0, .6, fine))
    spots = step(.34, .16, cells(P, .85, 131)[..., 0]) * (cells(P, .85, 131)[..., 2] > .66); mix((.38, .22, .15), spots * .33 * age * (1 - lips))
    mix((.23, .12, .085), mole * .8)
    col *= (1 + .10 * mott + .05 * fine)[..., None] * lum[..., None] * (1 - .20 * pore * smooth)[..., None]

    rough = .50 - .13 * big + .05 * mott + .10 * pore + .07 * beard - .12 * lips + .06 * masks['ears'] - .08 * lids
    # Height to tangent normals, scaled by how many centimetres a texel covers.
    def grad(a, ax): return (np.roll(a, -1, ax) - np.roll(a, 1, ax)) / 2
    dPx, dPy = np.linalg.norm(grad(P, 1), axis=-1), np.linalg.norm(grad(P, 0), axis=-1)
    ok = (hit > 0) & (dPx < .2) & (dPy < .2); gx = np.where(ok, -grad(h, 1) / np.maximum(dPx, 1e-4), 0); gy = np.where(ok, -grad(h, 0) / np.maximum(dPy, 1e-4), 0)
    n = np.stack([np.clip(gx, -1.5, 1.5), np.clip(gy, -1.5, 1.5), np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    cav = np.clip(1 + (h - gaussian_filter(h, size / 512)) / .05, .35, 1.12)
    return col, np.clip(rough, .2, .9), n, cav, h


def srgb(c): c = np.clip(c, 0, 1); return np.where(c < .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)


def save(a, path, q=90, size=None):
    """Row 0 of our maps is v=0, so flip for image order."""
    im = Image.fromarray((np.clip(a[::-1], 0, 1) * 255 + .5).astype(np.uint8))
    if size: im = im.resize((size, size), Image.LANCZOS)
    im.save(path, quality=q, method=4)
