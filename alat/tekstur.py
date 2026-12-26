"""Bikin tekstur permukaan dunia dari nol (tanpa aset luar) lalu simpan ke js/tekstur-data.js.

Tiap lapis 512x512 dan bisa diulang tanpa sambungan. Empat bidang abu-abu per lapis:
kemiringan x, kemiringan y, terang (128 = tetap), dan topeng warna (lumut, karat, bunga, dsb).
Pakai: python3 alat/tekstur.py [folder-pratinjau]
"""
import base64, io, sys, os
import numpy as np
from PIL import Image

S = 512
R = np.random.default_rng(7)
Y, X = np.mgrid[0:S, 0:S] / S
fx = np.fft.fftfreq(S)[None, :] * S
fy = np.fft.fftfreq(S)[:, None] * S


def nz(lo, hi, p=1.0, ax=1.0, ay=1.0):
    """noise berulang, frekuensi lo..hi per ubin; ax/ay > 1 = memanjang di sumbu itu"""
    f = np.hypot(fx * ax, fy * ay)
    amp = np.where((f >= lo) & (f <= hi), 1 / np.maximum(f, 1) ** p, 0)
    n = np.fft.ifft2(np.fft.fft2(R.normal(size=(S, S))) * amp).real
    return n / (n.std() + 1e-9)


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(h, r):
    return np.fft.ifft2(np.fft.fft2(h) * np.exp(-2 * (np.pi * r) ** 2 * ((fx / S) ** 2 + (fy / S) ** 2))).real


def ao(h, r=6):
    return np.clip((h - blur(h, r)), -1, 1)


def voro(n, jit=.9, ax=1, ay=1):
    """jarak ke titik terdekat dan kedua, plus nomor sel; n x n sel berulang"""
    P = (np.stack(np.meshgrid(np.arange(n), np.arange(n), indexing='ij'), -1).reshape(-1, 2) + .5 + (R.random((n * n, 2)) - .5) * jit) / n
    d1 = np.full((S, S), 9.0); d2 = d1.copy(); ident = np.zeros((S, S), int)
    for i, (py, px) in enumerate(P):
        dx = np.abs(X - px); dx = np.minimum(dx, 1 - dx); dy = np.abs(Y - py); dy = np.minimum(dy, 1 - dy)
        d = np.hypot(dx * ax, dy * ay) * n
        m = d < d1
        d2 = np.where(m, d1, np.minimum(d2, d)); d1 = np.where(m, d, d1); ident = np.where(m, i, ident)
    return d1, d2, ident


def stamp(count, size, draw, order=True):
    """tempel bentuk kecil berulang; draw(u, v, rng) -> (tinggi, topeng) dengan u,v dalam -1..1"""
    H = np.zeros((S, S)); I = np.zeros((S, S))
    for i in range(count):
        s = int(size * R.uniform(.7, 1.3)); cy, cx = R.integers(0, S, 2); a = R.uniform(0, 2 * np.pi)
        g = np.mgrid[-s:s + 1, -s:s + 1] / s; u = g[1] * np.cos(a) + g[0] * np.sin(a); v = -g[1] * np.sin(a) + g[0] * np.cos(a)
        h, m = draw(u, v, i / count)
        yy = (np.arange(-s, s + 1) + cy) % S; xx = (np.arange(-s, s + 1) + cx) % S; ix = np.ix_(yy, xx)
        H[ix] = np.where(m, h, H[ix]); I[ix] = np.where(m, R.random(), I[ix])
    return H, I


def pack(h, k, alb, mask, rata=.94):
    alb = alb * rata / alb.mean()
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    l = np.sqrt(gx * gx + gy * gy + 1)
    f = lambda v: np.clip(v, 0, 255).astype(np.uint8)
    return [f(127.5 - gx / l * 127), f(127.5 - gy / l * 127), f(alb * 128), f(mask * 255)]


def noise():
    f = lambda n: np.clip(127.5 + n * 48, 0, 255).astype(np.uint8)
    return [f(nz(2, 10, 1)), f(nz(12, 90, 1)), f(nz(3, 14, .6)), f(nz(30, 200, .5))]


def kayu():
    n = 4; u = X * n; pl = np.floor(u).astype(int); f = u - pl
    off = R.random(n); sh = np.array([.9, 1.06, .98, 1.1])
    warp = nz(1, 5, 1.2, 1, 3) * .05
    grain = nz(6, 200, .7, 1, 26); fine = nz(60, 250, .3, 1, 40)
    ring = np.zeros((S, S)); knot = np.zeros((S, S))
    for i in range(n):
        for c in range(2):
            ky = (off[i] + c * .5 + R.uniform(-.1, .1)) % 1; kx = i + R.uniform(.3, .7)
            dy = np.abs(Y - ky); dy = np.minimum(dy, 1 - dy); d = np.hypot((u - kx) * 1.0, dy * 5.5)
            on = pl == i; ring = np.where(on, np.maximum(ring, np.exp(-d * 2.2)), ring); knot = np.where(on, np.maximum(knot, ss(.16, .07, d)), knot)
    line = np.sin((f * 5 + warp * 9 + ring * 7 + pl * 1.7) * 6.28) * .5 + .5
    seam = ss(0, .035, f) * ss(1, .965, f); jy = np.abs(((Y - off[pl]) + .5) % 1 - .5); butt = ss(.0015, .006, jy); seam *= butt
    nail = np.zeros((S, S))
    for fx0 in (.18, .82):
        nail = np.maximum(nail, ss(.034, .022, np.hypot(f - fx0, (jy - .022) * n)))
    h = seam * 1.6 + line * .12 + grain * .05 + fine * .03 - knot * .3 - nail * .3
    alb = (sh[pl] + .1 * (line - .5) + .055 * grain + .03 * fine - .34 * knot - .1 * ring) * (.42 + .58 * seam) * (1 - .5 * nail)
    return pack(h, 1.5, alb, np.clip(ss(.4, 2, nz(1, 7, 1, 1, 3)) * .8, 0, 1), .95)


def batu():
    r = 4; v = Y * r; row = np.floor(v).astype(int); u = X * 4 + .5 * (row % 2); u = u + .02 * nz(3, 9, 1); v2 = v + .018 * nz(3, 9, 1)
    row = np.floor(v2).astype(int) % r; u = X * 4 + .5 * (row % 2) + .016 * nz(3, 9, 1); col = np.floor(u).astype(int) % 4; f = u % 1; g = v2 % 1
    dx = np.minimum(f, 1 - f) * .625; dy = np.minimum(g, 1 - g) * .417; rr = .07
    qx = np.maximum(rr - dx + .012, 0); qy = np.maximum(rr - dy + .012, 0); d = rr - np.hypot(qx, qy)
    face = ss(0, .05, d); tone = R.uniform(.84, 1.12, (r, 4))[row, col]; tilt = R.normal(0, .4, (r, 4))[row, col] * (f - .5) + R.normal(0, .3, (r, 4))[row, col] * (g - .5)
    rough = nz(5, 60, .9); pit = ss(1.3, 2.4, nz(25, 120, .4)); chip = ss(1.2, 2.2, nz(6, 30, .8))
    h = face * 2.6 + (tilt * .7 + rough * .17 - pit * .3 - chip * .35) * face + nz(40, 200, .3) * .06
    alb = (tone + .05 * rough - .12 * pit - .05 * chip) * (.5 + .5 * face) + .14 * ss(.035, .06, d) * ss(.09, .06, d)
    return pack(h, 1.25, alb, np.clip(ss(.1, 1.5, nz(2, 12, 1)) * (1.15 - .75 * face), 0, 1), .9)


def kain():
    n = 32; a = X * n; b = Y * n; ca = np.floor(a).astype(int); cb = np.floor(b).astype(int); over = (ca + cb) % 2 == 0
    fa = np.abs(np.sin(np.pi * a)); fb = np.abs(np.sin(np.pi * b)); bump = np.where(over, fb ** .5 * (.55 + .45 * fa), fa ** .5 * (.55 + .45 * fb))
    slub = nz(4, 30, .6, 1, 8) + nz(4, 30, .6, 8, 1)
    h = bump * 1.1 + slub * .06; alb = .82 + .22 * bump + .025 * slub
    return pack(h, .8, alb, np.clip(.5 + .2 * nz(2, 9, 1), 0, 1))


def genteng():
    n = 4; u = X * n; v = Y * n; c = np.floor(u).astype(int); r = np.floor(v).astype(int); f = u % 1; g = v % 1
    # gelombang S: punggung bulat dan lembah lebar; tiap baris numpuk di atas baris bawahnya (y naik = ke bubungan)
    wave = np.where(f < .42, np.sin(f / .42 * np.pi) * 1.0, -.34 * np.sin((f - .42) / .58 * np.pi)); lip = .035 * np.cos(f * 6.28)
    e = (g + lip) % 1; step = (1 - e) * .5; edge = ss(0, .05, e); shade = ss(1, .8, e)
    tone = R.uniform(.86, 1.12, (n, n))[r, c]
    h = wave * 9 + step * 7 + nz(20, 120, .6) * .12
    alb = (tone * (.8 + .22 * (wave > 0) * np.sin(np.clip(f / .42, 0, 1) * np.pi)) + .03 * nz(8, 60, .7)) * (.6 + .4 * shade) * (.78 + .22 * edge) + .1 * ss(.03, .07, e) * ss(.16, .08, e)
    alb *= .8 + .2 * ss(.0, .06, np.minimum(np.abs(f - .42), np.minimum(f, 1 - f)))
    return pack(h, .22, alb * 1.08, np.clip(ss(.7, 2.2, nz(2, 14, .9)), 0, 1), .84)


def plester():
    tr = nz(3, 40, 1.1, 1, 2.4) + .6 * nz(3, 40, 1.1, 2.4, 1); fine = nz(50, 250, .2); d1, d2, _ = voro(3, .95); crack = ss(.02, .0, d2 - d1 + .012 * nz(6, 60, .8)) * ss(.5, 1.4, nz(1, 5, .8))
    h = tr * .16 + fine * .045 - crack * .4; alb = 1 + .022 * tr + .016 * fine - .16 * crack
    return pack(h, 1.1, alb, np.clip(ss(.4, 2, nz(1, 8, 1)) * .8, 0, 1), 1.0)


def rumput():
    def d(u, v, t):
        w = .17 * (1 - np.clip((u + 1) / 2, 0, 1) ** 1.6) + .015; m = np.abs(v - .16 * (u * u - .5)) < w
        return t * 1.2 + .35 * (1 - np.abs(v) / w) + .35 * (u + 1) / 2, m
    h, i = stamp(2600, 26, d); cl = nz(2, 12, .9)
    alb = .5 + .4 * np.clip(h / 1.7, 0, 1) + .18 * (i - .5) + .06 * cl + .1 * ao(h, 5)
    return pack(blur(h, .8), 1.3, alb * 1.25, np.clip(ss(.6, 2, nz(3, 16, .7)), 0, 1))


def tanah():
    base = nz(3, 60, 1); fine = nz(50, 220, .3)
    def d(u, v, t):
        r = np.hypot(u, v * 1.25); m = r < .8; return .4 + np.sqrt(np.clip(1 - (r / .8) ** 2, 0, 1)), m
    p, i = stamp(150, 10, d); q, j = stamp(420, 4, d); p = np.maximum(p, q * .5); i = np.where(p > q * .5, i, j); m = p > .01
    h = base * .3 + fine * .07 + p * 1.5; alb = np.where(m, .92 + .4 * (i - .3), .94 + .07 * base + .05 * fine) + .1 * ao(h, 5)
    return pack(blur(h, .7), .9, alb, np.where(m, .9, np.clip(ss(.8, 2, nz(4, 18, .8)) * .35, 0, 1)))


def aspal():
    d1, d2, i = voro(44, 1); peb = ss(.75, .2, d1); tone = R.uniform(.72, 1.28, 44 * 44)[i]; big = nz(1, 6, 1)
    a1, a2, _ = voro(2, .9); crack = ss(.03, .004, a2 - a1 + .02 * nz(6, 50, .8)) * ss(.2, .9, nz(1, 4, .8))
    h = peb * .55 + big * .1 - crack * 1.3 + nz(60, 240, .2) * .05; alb = (.94 + .16 * (tone - 1) * peb + .035 * big + .025 * nz(60, 240, .2)) * (1 - .4 * crack)
    return pack(h, .9, alb, np.clip(ss(1, 2.1, nz(2, 9, .9)), 0, 1))


def ubin():
    n = 4; v = Y * n; r = np.floor(v).astype(int); u = X * n / 2 + .5 * (r % 2); c = np.floor(u).astype(int) % 2; f = u % 1; g = v % 1
    d = np.minimum(np.minimum(f, 1 - f) * 2, np.minimum(g, 1 - g)); face = ss(.015, .06, d); tone = R.uniform(.88, 1.1, (n, 2))[r, c]; tilt = R.normal(0, .5, (n, 2))[r, c] * (f - .5) + R.normal(0, .35, (n, 2))[r, c] * (g - .5)
    sp = nz(60, 250, .1); rough = nz(5, 50, 1)
    h = face * 1.8 + tilt * face + rough * .08 + sp * .04; alb = (tone + .03 * rough + .03 * sp) * (.62 + .38 * face) + .06 * ss(.05, .07, d) * ss(.11, .08, d)
    return pack(h, 1.1, alb, np.clip(ss(.2, 1.6, nz(2, 12, .9)) * (1.1 - .85 * face), 0, 1))


def kulit_kayu():
    w = nz(2, 14, 1, 1, 2) * .055; u = (X + w) * 9; f = np.abs((u % 1) - .5) * 2; ridge = 1 - f ** 2.2; brk = ss(.5, 1.6, nz(4, 26, .8, 2.4, 1))
    g = nz(10, 160, .6, 1, 12); h = ridge * 2.4 - brk * .9 * ridge + g * .16; alb = .62 + .42 * ridge - .14 * brk + .05 * g
    return pack(blur(h, .8), 1.1, alb, np.clip(ss(.2, 1.7, nz(2, 10, 1)), 0, 1))


def pasir():
    w = nz(2, 8, 1.2) * .06; rip = .5 + .5 * np.sin((Y * 8 + w * 5) * 6.28); rip = rip ** 1.5; gr = nz(80, 255, 0)
    def d(u, v, t):
        r = np.hypot(u, v); a = np.arctan2(v, u); m = (r < .85 * (.8 + .2 * np.abs(np.cos(a * 4)))) & (u > -.55); return .8 + .5 * (1 - r) + .16 * np.cos(a * 16), m
    p, i = stamp(16, 9, d); m = p > .01
    h = rip * .9 + gr * .1 + np.where(m, p * 1.1, 0) + nz(3, 20, 1) * .2; alb = np.where(m, 1.12 + .1 * i, .93 + .1 * rip + .045 * gr)
    return pack(h, .8, alb, np.where(m, 1, np.clip(ss(1.2, 2.4, nz(10, 60, .4)) * .3, 0, 1)))


def tebing():
    w = nz(2, 14, 1.1); y = Y * 7 + w * .13; k = np.floor(y).astype(int) % 7; g = y % 1; d1, d2, i = voro(7, 1, 1, .8)
    facet = R.uniform(0, 1, 49)[i]; ln = np.clip(d2 - d1, 0, .5); led = ss(0, .16, g) * ss(1, .72, g); tone = R.uniform(.86, 1.1, 7)[k]
    ro = nz(6, 90, .9); h = led * 1.8 + facet * 1.1 + ss(0, .16, ln) * 1.1 + ro * .22; alb = tone * (.66 + .24 * led + .16 * ss(0, .14, ln)) + .08 * (facet - .5) + .05 * ro
    return pack(blur(h, .8), 1.05, alb * 1.04, np.clip(ss(.0, 1.4, nz(2, 12, 1)) * led, 0, 1))


L = [noise(), kayu(), batu(), kain(), genteng(), plester(), rumput(), tanah(), aspal(), ubin(), kulit_kayu(), pasir(), tebing()]
sheet = np.concatenate([np.concatenate(p, 1) for p in L], 0)
buf = io.BytesIO(); Image.fromarray(sheet, 'L').save(buf, 'WEBP', quality=82, method=6)
here = os.path.dirname(os.path.abspath(__file__))
b = base64.b64encode(buf.getvalue()).decode()
with open(os.path.join(here, '../js/tekstur-data.js'), 'w') as f:
    f.write('// Hasil alat/tekstur.py: %d lapis tekstur %d piksel, jangan diedit manual.\nexport const LAPIS = %d, SISI = %d;\nexport default `\n' % (len(L), S, len(L), S))
    f.write('\n'.join(b[i:i + 160] for i in range(0, len(b), 160)) + '`;\n')
print(len(L), 'lapis', len(b) // 1024, 'KB')
if len(sys.argv) > 1:
    T = []
    for p in L:
        n = [(v.astype(float) - 127.5) / 127 for v in p[:2]]; lit = np.clip((n[0] * -.5 + n[1] * -.6 + np.sqrt(np.clip(1 - n[0] ** 2 - n[1] ** 2, 0, 1)) * .75), 0, 1.4) * p[2] * 1.15
        T.append(np.clip(np.concatenate([lit[:384, :384], p[2][:384, :384]], 1), 0, 255).astype(np.uint8))
    T.append(np.zeros_like(T[0])); T.append(np.zeros_like(T[0])); T = T[:15]
    Image.fromarray(np.concatenate([np.concatenate(T[i:i + 3], 1) for i in range(0, 15, 3)], 0)[::2, ::2]).save(os.path.join(sys.argv[1], 'tekstur.png'))
