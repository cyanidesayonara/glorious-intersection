"""Seamless city textures: asphalt, concrete, apartment facade. Everything is computed; there are no source photographs."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
OUT = os.path.join(os.path.dirname(__file__), '../../public/assets/'); N = 1024; R = np.random.default_rng(7)


def noise(beta, seed, lo=0, hi=1e9, n=N):
    r = np.random.default_rng(seed); k = np.hypot(*np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n)); a = np.where((k > lo) & (k < hi), 1 / np.maximum(k, 1) ** beta, 0)
    f = np.fft.ifft2(a * np.exp(2j * np.pi * r.random((n, n)))).real; return f / f.std()


def cells(count, seed, n=N):
    p = np.random.default_rng(seed).random((count, 2)) * n; g = np.stack(np.meshgrid(np.arange(n) + .5, np.arange(n) + .5), -1).reshape(-1, 2); d, i = cKDTree(p, boxsize=n).query(g, 2); return d[:, 0].reshape(n, n), d[:, 1].reshape(n, n), i[:, 0].reshape(n, n)


def normal(h, s): x = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * s; y = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * s; n = np.stack([x, y, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5
def save(a, name, q=86): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(OUT + name + '.webp', quality=q, method=4)
def tint(l, c): return np.clip(l, 0, 2)[..., None] * np.array(c)


# Asphalt: stones in tar, cracks, old repairs. Alpha of the colour is height, used to decide where water stands.
a, b, i = cells(26000, 1); stone = np.clip(1 - a / 4.2, 0, 1) ** .5; shade = R.random(26000)[i]; warp = noise(1.6, 3) * 7
yy, xx = np.mgrid[0:N, 0:N]; p = R.random((16, 2)) * N; g = np.stack([(xx + warp) % N, (yy + noise(1.6, 4) * 7) % N], -1).reshape(-1, 2); d, _ = cKDTree(p, boxsize=N).query(g, 2); crack = np.exp(-((d[:, 1] - d[:, 0]).reshape(N, N) / 2.3) ** 2) * (noise(1.4, 5) > .1)
low = noise(1.9, 6, 0, 8); base = .21 + .03 * noise(1.2, 8) * .5 + .02 * low; lum = base * (.7 + .5 * shade * stone + .25 * stone) * (1 - .75 * crack); h = stone * .55 - crack * 1.5 + low * .1
save(tint(lum, (1.02, 1, .97)), 'asphalt_color'); save(normal(h, .8), 'asphalt_normal', 82); save(np.stack([np.clip(.5 + low * .17 + .05 * noise(1.3, 11), 0, 1), np.clip(.5 + .16 * noise(1.5, 12, 0, 40), 0, 1), np.clip(.93 - .1 * stone + .1 * crack, 0, 1)], -1), 'asphalt_mask')

# Cast concrete: board marks, air holes, rain streaks, tie holes on a grid.
a, _, i = cells(900, 21); hole = np.clip(1 - a / (1.2 + 3.2 * R.random(900)[i] ** 3), 0, 1) ** .5; board = np.abs((yy / N * 8) % 1 - .5) > .485; streak = gaussian_filter(R.normal(size=N), 2.5, mode='wrap'); streak = (streak / streak.std())[None] * (.5 + .5 * noise(1.2, 24, 0, 12))
cloud = noise(1.5, 25); lum = .60 + .035 * cloud + .02 * noise(.6, 26) - .045 * np.clip(streak, 0, 3) - .2 * hole - .10 * board; h = .3 * noise(1.1, 27) - 4 * hole - 2.2 * board
save(tint(lum, (1.0, .965, .91)), 'concrete_color'); save(normal(h, .35), 'concrete_normal', 82)

# Facade: 4 by 4 identical flats, unequally lived in. Mask: R glass, G lit at night.
S = 4; W = N * S // 4; im = Image.new('RGB', (N, N), (150, 143, 134)); hm = Image.new('L', (N, N), 128); mk = Image.new('RGB', (N, N), (0, 0, 0)); D, H, M = ImageDraw.Draw(im), ImageDraw.Draw(hm), ImageDraw.Draw(mk); u = N // 4
for r in range(4):
    for c in range(4):
        x, y = c * u, r * u; v = int(R.integers(-9, 10)); D.rectangle([x, y, x + u, y + u], fill=(152 + v, 145 + v, 135 + v)); D.rectangle([x, y, x + u, y + 5], fill=(84, 79, 73)); D.rectangle([x, y, x + 5, y + u], fill=(90, 85, 79)); H.rectangle([x, y, x + u, y + 5], fill=70); H.rectangle([x, y, x + 5, y + u], fill=70)
        balcony = c % 2 == 1; wx0, wy0, wx1, wy1 = x + 46, y + 56, x + u - 46, y + (u - 40 if balcony else u - 70)
        D.rectangle([wx0 - 9, wy0 - 9, wx1 + 9, wy1 + 9], fill=(202, 196, 184)); H.rectangle([wx0 - 9, wy0 - 9, wx1 + 9, wy1 + 9], fill=150); D.rectangle([wx0, wy0, wx1, wy1], fill=(26, 31, 36)); H.rectangle([wx0, wy0, wx1, wy1], fill=84); M.rectangle([wx0, wy0, wx1, wy1], fill=(255, 0, 0))
        k = R.integers(0, 6); lit = R.random() < .22; cur = [(168, 152, 120), (150, 92, 96), (112, 124, 120), (180, 172, 156)][int(R.integers(0, 4))]
        if k < 3:
            w = int(R.integers(24, 70)); D.rectangle([wx0, wy0, wx0 + w, wy1], fill=cur); D.rectangle([wx1 - w // 2, wy0, wx1, wy1], fill=cur)
            for q in range(wx0, wx0 + w, 7): D.line([q, wy0, q, wy1], fill=tuple(int(t * .78) for t in cur), width=2)
        if k == 3: D.ellipse([wx0 + 60, wy1 - 60, wx0 + 90, wy1 - 26], fill=(92, 60, 40)); D.ellipse([wx0 + 44, wy1 - 96, wx0 + 106, wy1 - 44], fill=(52, 76, 48))
        if lit: M.rectangle([wx0, wy0, wx1, wy1], fill=(255, 255, 0))
        for q in ([wx0 + (wx1 - wx0) // 2] if not balcony else [wx0 + (wx1 - wx0) // 3, wx0 + 2 * (wx1 - wx0) // 3]): D.rectangle([q - 4, wy0, q + 4, wy1], fill=(196, 190, 178)); H.rectangle([q - 4, wy0, q + 4, wy1], fill=140); M.rectangle([q - 4, wy0, q + 4, wy1], fill=(0, 0, 0))
        if balcony:
            y0 = y + u - 92; col = [(186, 176, 158), (168, 118, 112), (138, 150, 146)][int(R.integers(0, 3))]; D.rectangle([x + 22, y0, x + u - 18, y + u - 14], fill=col); M.rectangle([x + 22, y0, x + u - 18, y + u - 14], fill=(0, 0, 0)); H.rectangle([x + 22, y0, x + u - 18, y + u - 14], fill=205); D.rectangle([x + 22, y0 - 8, x + u - 18, y0], fill=(214, 208, 196)); D.rectangle([x + 22, y + u - 14, x + u - 18, y + u - 4], fill=(70, 66, 61))
            for q in range(x + 30, x + u - 22, 14): D.line([q, y0 + 4, q, y + u - 18], fill=tuple(int(t * .84) for t in col), width=3); H.line([q, y0 + 4, q, y + u - 18], fill=180, width=3)
        else: D.rectangle([wx0 - 14, wy1 + 9, wx1 + 14, wy1 + 18], fill=(120, 113, 105)); H.rectangle([wx0 - 14, wy1 + 9, wx1 + 14, wy1 + 18], fill=170)
im = np.asarray(im.filter(ImageFilter.GaussianBlur(.6)), float) / 255; dirt = 1 - .10 * np.clip(streak, 0, 3) - .05 * np.clip(cloud, -1, 2); under = gaussian_filter(np.asarray(hm, float), (9, 2), mode='wrap'); im *= (dirt * np.clip(1 - (np.roll(under, 10, 0) - np.asarray(hm, float)) / 330, .55, 1.08))[..., None]
save(im, 'facade_color', 84); save(normal(gaussian_filter(np.asarray(hm, float), .8, mode='wrap') / 18 + .12 * noise(1.1, 31), .5), 'facade_normal', 80); save(np.asarray(mk, float) / 255, 'facade_mask', 80)
