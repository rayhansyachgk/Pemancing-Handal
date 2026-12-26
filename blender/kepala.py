"""Kepala, mata, mulut, alis, dan rambut."""
import os, sys; sys.path.insert(0, os.path.dirname(__file__)) if '__file__' in globals() else None
from pahat import *

HC, EX, EY, EZ, ER = 1.158, .069, -.008, .105, .061; DEG = math.pi / 180

def dasar(x, y, z, t='m'):
    """bentuk muka tanpa mata dan mulut. t: m cowok, f cewek, k anak, o tua"""
    a = np.abs(x); f = t == 'f'; k = t == 'k'; o = t == 'o'
    d = ell(x, y - .03, z + .012, .177, .17, .176)
    d = smin(d, ell(x, y + .072, z - .012, .15 if f else .16 if k else .163, .108, .136), .075)
    d = smin(d, ell(a - .082, y + .078, z - .084, .06 + (.006 if k else 0), .052, .052), .055)
    d = smin(d, ell(x, y + .15, z - .08, .045 if f or k else .058, .03, .044), .06)
    d = smin(d, ell(x, y - .075, z - .09, .11, .06, .075), .07)
    s = 1.2 if o else .84 if f or k else 1
    nose = smin(ell(x, y + .05, z - .176, .027 * s, .0235 * s, .027 * s), ell(a - .017 * s, y + .055, z - .164, .014 * s, .0125 * s, .016 * s), .012)
    return smin(d, nose, .012)

def sudut(x, y, z):
    ex, ey, ez = np.abs(x) - EX, y - EY, z - EZ; r = ln(ex, ey, ez) + 1e-9; return np.arctan2(ex, ez), np.arcsin(clamp(ey / r, -1, 1)), r
def tepi(a, atas, t='m', lipat=0):
    """garis kelopak: a ke arah luar positif"""
    q = np.sqrt(np.maximum(0, 1 - (a / 1.14) ** 2)); up = {'m': .86, 'f': .9, 'k': .95, 'o': .6}[t]
    return up * q + .1 * a * (a > 0) - .02 + lipat if atas else -(.74 if t != 'o' else .6) * q ** .85 + .1 * a * (a > 0) - .03 - lipat
MW, MY, MH = .056, -.1, .046
def mulut(x, y, w=MW, h=MH):
    """garis mulut senyum: negatif di dalam"""
    u = x / w; atas = MY + .017 * u * u + .003 * np.cos(u * 3.1); bawah = atas - h * np.sqrt(np.maximum(0, 1 - np.abs(u) ** 2.3)); mid = (atas + bawah) / 2; hh = (atas - bawah) / 2 + 1e-4
    return np.maximum((np.abs(y - mid) - hh), (np.abs(x) - w) * .8)
def telinga(x, y, z):
    a = np.abs(x); c, s = math.cos(.5), math.sin(.5); X, Y, Z = a - .176, y + .034, z + .002; X, Z = X * c + Z * s, -X * s + Z * c; Y, Z = Y * .99 + Z * .1, Z * .99 - Y * .1
    d = ell(X, Y, Z, .017, .05, .037); rim = np.abs(ln(Y / .046, Z / .033) - 1) * .036 - .0075; d = smin(d, ln(np.maximum(rim, 0), X - .009) - .006 + np.minimum(rim, 0) * 0, .008)
    d = smax(d, -ell(X - .017, Y - .004, Z - .004, .013, .029, .019), .008); return smin(d, ell(X - .006, Y + .012, Z - .02, .01, .011, .008), .008)

def kepala(t='m', h=.0026, nama='Kepala'):
    K = Kisi((-.235, -.2, -.2), (.235, .215, .215), h)
    def f(x, y, z):
        d = dasar(x, y, z, t); a, e, r = sudut(x, y, z)
        kelopak = np.maximum(r - (ER + .0075), -(z - .05)); d = smin(d, kelopak, .02)
        buka = np.maximum(np.maximum((e - tepi(a, 1, t, .1)) * ER, (tepi(a, 0, t) - e) * ER), np.maximum((np.abs(a) - 1.12) * ER, np.abs(r - ER) - .06)); d = smax(d, -buka, .0045)
        d = np.maximum(d, -(r - ER + .0045))
        m = mulut(x, y); d = smin(d, np.maximum(np.abs(m) - .0045, np.abs(d) - .0035), .008) if True else d
        d = smax(d, -np.maximum(m, .06 - z), .005); return smin(d, telinga(x, y, z), .012)
    o = K.isi(f).mesh(nama, 2); p = titik(o); x, y, z = p.T; a, e, r = sudut(x, y, z)
    # warna: 0 kulit, dicampur merona, bibir, dan rongga mulut
    W = {}; ax = np.abs(x); d0 = dasar(x, y, z, t); m = mulut(x, y)
    W['rona'] = clamp(np.exp(-((ax - .104) / .036) ** 2 - ((y + .068) / .028) ** 2) * (z > 0) * (.95 if t in 'fk' else .8) + np.exp(-(x / .024) ** 2 - ((y + .054) / .02) ** 2) * (z > .15) * .75 + .55 * smooth(.172, .2, ax) + .25 * np.exp(-(x / .04) ** 2 - ((y + .165) / .02) ** 2) * (z > 0))
    W['rongga'] = ((m < .001) & (z > .05) & (d0 < -.006)).astype(float); W['bibir'] = clamp(1 - np.abs(m - .003) / .008) * (z > .08) * (1 - W['rongga'])
    W['lipat'] = np.exp(-((e - tepi(a, 1, t, .1)) / .1) ** 2) * (np.abs(r - ER) < .02) * (np.abs(a) < 1.2) * .5
    # bobot: rahang bawah ikut tulang mulut, sisanya kepala
    W['mulut'] = clamp(np.maximum(smooth(.03, .0, m) * smooth(MY + .004, MY - .012, y) * (z > .02), W['rongga'] * 1.)); return o, W

def gigi(t='m', h=.002):
    K = Kisi((-.07, -.17, .06), (.07, -.07, .2), h); o = K.isi(lambda x, y, z: smax(np.maximum(np.maximum(mulut(x, y) - .003, (MY + .017 * (x / MW) ** 2 - .0165) - y), np.abs(dasar(x, y, z, t) + .0135) - .0045), .0005 - np.abs((np.abs(x) + .008) % .016 - .008) - np.maximum(0, (z - .0) * 0), .003)).mesh('Gigi', 2); return o
def lidah(t='m', h=.0025):
    return Kisi((-.06, -.18, .04), (.06, -.09, .19), h).isi(lambda x, y, z: smax(smin(ell(x, y + .146, z - .092, .034, .02, .036), ell(x, y + .142, z - .108, .027, .016, .026), .01) + .002 * np.exp(-(x / .004) ** 2), np.maximum(mulut(x, y) + .002, dasar(x, y, z, t) + .013), .004)).mesh('Lidah', 1)

def mata(s, warna_iris='#6b3a1c'):
    """bola mata: pupil, iris bergaris, putih, dan pantulan"""
    n, sudutnya = 48, [0, .12, .24, .36, .365, .43, .52, .62, .7, .74, .77, .84, 1.0, 1.25, 1.6]; P, C = [], []; ic = rgb(warna_iris); gelap, terang = ic * .25, ic * 1.35 + rgb('#b8702a') * .5
    for a in sudutnya:
        for j in range(n):
            q = j / n * TAU; P.append([math.cos(q) * math.sin(a) * ER, math.sin(q) * math.sin(a) * ER, math.cos(a) * ER]); v = math.sin(q)
            if a <= .36: c = rgb('#0b0706')
            elif a <= .705: k = clamp(.36 - v * .62 + (a - .36) * .4); c = lerp(gelap, terang, k) * (.85 + .3 * (math.sin(j * 7.3) * .5 + .5))
            elif a <= .745: c = gelap * .5
            else: c = rgb('#fbf8f3') * (1 - .34 * smooth(.02, .06, P[-1][1])) * (1 - .12 * smooth(.9, 1.3, a))
            C.append(c)
    F = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(len(sudutnya) - 1) for j in range(n)]; P = np.array(P); ry = s * .06; P = np.stack([P[:, 0] * math.cos(ry) + P[:, 2] * math.sin(ry), P[:, 1], P[:, 2] * math.cos(ry) - P[:, 0] * math.sin(ry)], 1) + [s * EX, EY, EZ]
    o = buat('Mata' + ('L' if s > 0 else 'R'), P, F); warna(o, np.array(C)); bahan(o, 'Mata', .12, coat=1); return o
def kilau(s):
    P, F = [], []
    for el, az, r in ((.34, .26, .16), (-.36, -.3, .07)):
        d = np.array([math.sin(az) * math.cos(el), math.sin(el), math.cos(az) * math.cos(el)]); u = np.cross([0, 1, 0], d); u /= np.linalg.norm(u); v = np.cross(d, u); b = len(P); P.append(d * (ER + .0016))
        for j in range(16): q = j / 16 * TAU; e = d + u * math.cos(q) * r + v * math.sin(q) * r; P.append(e / np.linalg.norm(e) * (ER + .0012))
        F += [[b, b + 1 + j, b + 1 + (j + 1) % 16] for j in range(16)]
    o = buat('Kilau' + ('L' if s > 0 else 'R'), np.array(P) + [s * EX, EY, EZ], F); warna(o, '#ffffff'); m = bahan(o, 'Kilau', 1).data.materials[0]; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (1, 1, 1, 1); b.inputs['Emission Strength'].default_value = 1; return o

def kelopak(s, t='m'):
    """kelopak atas terpisah, muter di tulang mata waktu kedip, plus bulu mata"""
    nu, nv, R = 26, 9, ER + .0042; P, F = [], []
    for sisi in (0, 1):
        for i in range(nv + 1):
            for j in range(nu + 1): a = lerp(-1.3, 1.3, j / nu); e = lerp(1.75, float(tepi(np.array(clamp(a, -1.13, 1.13)), 1, t)), (i / nv) ** .8); r = R - (.0036 if sisi else 0) - (.003 if abs(a) > 1.15 else 0); P.append([s * (math.sin(a) * math.cos(e) * r) + s * EX, math.sin(e) * r + EY, math.cos(a) * math.cos(e) * r + EZ])
    C = nu + 1; M = (nv + 1) * C
    for i in range(nv):
        for j in range(nu): a = i * C + j; F += [[a, a + 1, a + C + 1, a + C], [M + a, M + a + C, M + a + C + 1, M + a + 1]]
    for j in range(nu): a = nv * C + j; F.append([a, a + 1, M + a + 1, M + a])
    o = buat('Kelopak' + ('L' if s > 0 else 'R'), np.array(P), F); bpy.context.view_layer.objects.active = o; aktif(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    # bulu mata: pita tebal di tepi kelopak
    f = t == 'f'; L = []
    for j in range(25):
        a = lerp(-1.12, 1.12 + (.2 if f else .04), j / 24); e = float(tepi(np.array(clamp(a, -1.13, 1.13)), 1, t)) + (.12 * smooth(1.0, 1.32, a) if f else 0); r = R + .001 + (.007 * smooth(.7, 1.3, a) if f else 0); L.append([s * math.sin(a) * math.cos(e) * r + s * EX, math.sin(e) * r + EY, math.cos(a) * math.cos(e) * r + EZ])
    l = pipa('Lentik' + ('L' if s > 0 else 'R'), L, lambda q: (.0062 if f else .0044) * math.sin(math.pi * float(clamp(q, .05, .95))) ** .55 * (.55 + .75 * q if f else 1), 8); warna(l, '#1c100c'); bahan(l, 'Bulu mata', .6); return o, l

def catmull(P, n):
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); m = len(P) - 1; o = []
    for i in range(n + 1):
        t = i / n * m; k = min(int(t), m - 1); u = t - k; a, b, c, d = Q[k:k + 4]; o.append(.5 * ((2 * b) + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(o)
def pipa(nama, P, r, m=8, pipih=1., n=None, luar=None):
    P = catmull(P, n or len(P) * 2); N = len(P); V, F = [], []
    for i, p in enumerate(P):
        T = P[min(i + 1, N - 1)] - P[max(i - 1, 0)]; T /= np.linalg.norm(T) + 1e-9; O = np.array(luar if luar is not None else p, float); S = np.cross(T, O); S /= np.linalg.norm(S) + 1e-9; O = np.cross(S, T); R = max(r(i / (N - 1)), 1e-4)
        for j in range(m): q = j / m * TAU; V.append(p + S * math.cos(q) * R + O * math.sin(q) * R * pipih)
    for i in range(N - 1):
        for j in range(m): a, b = i * m + j, i * m + (j + 1) % m; F.append([a, b, b + m, a + m])
    F += [list(range(m))[::-1], [(N - 1) * m + j for j in range(m)]]; return buat(nama, np.array(V), F)

def muka_z(x, y, t='m'):
    z = .26
    for _ in range(60): z -= float(dasar(np.array(x), np.array(y), np.array(z), t)) * .8
    return z
def alis(s, t='m', c='#2a1810'):
    """alis tebal: beberapa helai tumpuk mengikuti lengkung dahi"""
    K = Kisi((-.15, .03, .06), (.15, .14, .21), .002); f = t == 'f'
    L = [[s * lerp(.026, .122, u), .083 + .021 * math.sin(u * math.pi * .8) - .012 * u, 0] for u in np.linspace(0, 1, 9)]; L = np.array([[a, b, muka_z(a, b, t) + .001] for a, b, _ in L]); w0 = .0085 if f else .0135
    for i in range(8):
        k = w0 * (math.sin(math.pi * float(clamp(.12 + i / 7 * .84))) ** .6); A, B = L[i], L[i + 1]; K.tambah(lambda x, y, z: cap(x, y, z, A, B, k, w0 * (math.sin(math.pi * float(clamp(.12 + (i + 1) / 7 * .8))) ** .6)) + .0006 * np.sin((y * 1.5 - s * x * .8) * 700), np.minimum(A, B) - .02, np.maximum(A, B) + .02, .002)
    o = K.mesh('Alis' + ('L' if s > 0 else 'R'), 1); warna(o, c); bahan(o, 'Alis', .7); return o

arah = lambda az, el: np.array([math.sin(az) * math.cos(el), math.sin(el), math.cos(az) * math.cos(el)])
def jari(az, el):
    d = arah(az, el); r = .34
    for _ in range(50): r -= float(smin(ell(*[np.array(v) for v in (d[0] * r, d[1] * r - .032, d[2] * r + .012)], .178, .17, .18), ell(*[np.array(v) for v in (d[0] * r, d[1] * r + .07, d[2] * r + .02)], .148, .11, .138), .07)) * .9
    return r

class Rambut:
    def __init__(s, seed=3, h=.0028): s.R = np.random.default_rng(seed); s.K = Kisi((-.31, -.3, -.33), (.31, .36, .31), h); s.nada = []; s.pusat = np.array([0, .01, -.01])
    def dasar(s, tebal=.016, garis=None):
        g = garis or (lambda q: np.interp(q, [0, 45, 75, 100, 125, 180], [44, 44, 14, 8, -36, -46]))
        def f(x, y, z):
            az = np.degrees(np.abs(np.arctan2(x, z))); el = np.degrees(np.arctan2(y, np.hypot(x, z))); d = smin(ell(x, y - .032, z + .012, .178, .17, .18), ell(x, y + .07, z + .02, .148, .11, .138), .07) - tebal
            return smax(d, (g(az) - el) * DEG * .19, .02)
        s.K.isi(f); return s
    def helai(s, P, w=.036, t=.024, k=.0045, alur=3, runcing=1., n=12):
        """satu kelompok rambut: penampang pipih, beralur, ujung lancip"""
        P = catmull(P, n); a = s.R.uniform(.0014, .0024); fz = s.R.uniform(0, 6)
        prof = lambda u: (.62 + 1.35 * u * (1 - u)) * max(0., 1 - u ** 3.2) ** (.62 * runcing) + .03
        lo, hi = P.min(0) - w * 1.3, P.max(0) + w * 1.3; seg = []
        for i in range(n):
            A, B = P[i], P[i + 1]; T = B - A; L = np.linalg.norm(T) + 1e-9; T = T / L; O = (A + B) / 2 - s.pusat; O -= T * O.dot(T); O /= np.linalg.norm(O) + 1e-9; S = np.cross(T, O); seg.append((A, T, L, O, S, prof(i / n), prof((i + 1) / n), i / n))
        def f(x, y, z):
            d = np.full(np.shape(x), .05)
            for A, T, L, O, S, p0, p1, u in seg:
                X, Y, Z = x - A[0], y - A[1], z - A[2]; h = clamp((X * T[0] + Y * T[1] + Z * T[2]) / L); X, Y, Z = X - T[0] * h * L, Y - T[1] * h * L, Z - T[2] * h * L; p = p0 + (p1 - p0) * h; q, r = X * S[0] + Y * S[1] + Z * S[2], X * O[0] + Y * O[1] + Z * O[2]; ww, tt = w * p, t * p * np.where(r > 0, 1., .55); v = (X * T[0] + Y * T[1] + Z * T[2]) / np.minimum(ww, tt); e = ln(q / ww, r / tt, v); g = a * np.cos(q / ww * math.pi * alur + fz) * smooth(.2, .8, p) * (r > 0)
                d = np.minimum(d, (e - 1) * np.minimum(ww, tt) * .9 + g)
            return d
        s.K.tambah(f, lo, hi, k); s.nada.append((P, s.R.uniform(-.07, .1))); return s
    def lok(s, az0, el0, az1, el1, lift=.03, jentik=.02, w=.036, t=.024, naik=0, **k):
        P = []
        for i in range(6):
            u = i / 5; az = lerp(az0, az1, u ** 1.3) * DEG; el = lerp(el0, el1, u) * DEG; r = jari(az, el) + .008 + lift * math.sin(math.pi * min(1, .15 + u * .78)) + jentik * u ** 3; d = arah(az, el) * r; d[1] += naik * u * u; P.append(d)
        return s.helai(P, w, t, **k)
    def jadi(s, nama='Rambut', c='#3a2118', halus=1):
        o = s.K.mesh(nama, halus); p = titik(o); n = normal(o); best = np.full(len(p), 9.); ton = np.zeros(len(p)); ujung = np.zeros(len(p))
        for P, v in s.nada:
            for i in range(0, len(P), 2): d = ((p - P[i]) ** 2).sum(1); m = d < best; best[m] = d[m]; ton[m] = v; ujung[m] = i / len(P)
        r = ln(p[:, 0], p[:, 1] - .02, p[:, 2] + .01); C = rgb(c)[None] * ((.5 + .62 * smooth(.175, .25, r) + ton + .35 * ujung ** 2)[:, None]); warna(o, C); o['nada'] = 1; bahan(o, 'Rambut', .5); return o
