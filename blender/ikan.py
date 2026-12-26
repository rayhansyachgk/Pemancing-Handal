"""Ikan dari beberapa bentuk dasar, plus alat pancing. Ikan menghadap +z, panjang badan 1; game yang ngatur tinggi, lebar, corak, dan warnanya."""
from ekspor import *

def profil(jenis):
    def f(t):
        t = clamp(t, .0005, .9995)
        if jenis == 'belut': return clamp((t * 9) ** .5) * (1 - .72 * t ** 2.2)
        if jenis == 'buntal': return np.sin(np.pi * clamp(t * .97 + .015) ** .75) ** .8 * np.where(t > .72, lerp(1, .5, (t - .72) / .28), 1)
        if jenis == 'lele': return clamp((t * 7) ** .5) * (1 - .78 * t ** 1.4)
        if jenis == 'pipih': return np.sin(np.pi * clamp(t * .96 + .02) ** .8) ** .85
        return np.maximum(np.sin(np.pi * clamp(t * .985 + .004) ** .66) ** .82, np.where(t > .5, .2, 0))
    return f
DASAR = dict(ramping=(.26, .14), dalam=(.42, .165), lele=(.24, .24), belut=(.11, .1), pipih=(.12, .5), buntal=(.42, .36), hiu=(.2, .17), todak=(.24, .17))
def ukuran(j): h, w = DASAR[j]; return (.06 if j == 'pipih' else h * .54), (w * .48 if j == 'pipih' else w * .64)

def sirip(nama, A, B, tebal=.011, ruas=8, nu=30, nv=6):
    """lembar sirip: A pangkal, B ujung; jari-jari sirip timbul, tepinya bergerigi halus"""
    A, B = np.array(A, float), np.array(B, float); at = lambda L, u: catmull(L, nu + 1)[int(round(u * nu))] if len(L) > 2 else L[0] + (L[1] - L[0]) * u
    ca, cb = (catmull(L, nu + 1) if len(L) > 2 else np.linspace(L[0], L[1], nu + 1) for L in (A, B)); P = np.zeros((nv + 1, nu + 1, 3)); R = np.zeros((nv + 1, nu + 1))
    for v in range(nv + 1):
        for u in range(nu + 1): U, V = u / nu, v / nv; r = abs(math.cos(U * math.pi * ruas)); k = V * (.74 + .32 * max(0, 1 - abs(U * 2 - 1) ** 3.5) ** .5) * (1 - .1 * V * (1 - r)); P[v, u] = ca[u] + (cb[u] - ca[u]) * k; R[v, u] = r
    du, dv = np.gradient(P, axis=1), np.gradient(P, axis=0); N = np.cross(du, dv); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9
    vv, uu = np.meshgrid(np.linspace(0, 1, nv + 1), np.linspace(0, 1, nu + 1), indexing='ij'); H = tebal * np.sqrt(np.maximum(0, 1 - vv ** 4) * np.maximum(0, 1 - np.abs(uu * 2 - 1) ** 6)) * (.55 + .45 * R); a, b = P + N * H[..., None], P - N * H[..., None]; m = (nv + 1) * (nu + 1); F = []; I = lambda v, u: v * (nu + 1) + u
    for v in range(nv):
        for u in range(nu): F += [[I(v, u), I(v, u + 1), I(v + 1, u + 1), I(v + 1, u)], [m + I(v, u), m + I(v + 1, u), m + I(v + 1, u + 1), m + I(v, u + 1)]]
    o = buat(nama, np.concatenate([a.reshape(-1, 3), b.reshape(-1, 3)]), F); s = (lerp(.72, 1.22, vv) * (.8 + .22 * R)).reshape(-1); catat(o, 'sirip', np.concatenate([s, s]), 0, 0); return (o, 'badan')
def bolamata(c, d, R):
    """mata kartun: putih, iris, pupil, dan kilau; menghadap arah d"""
    d = np.array(d, float); d /= np.linalg.norm(d); u = np.cross([0, 1, 0], d); u /= np.linalg.norm(u) + 1e-9; v = np.cross(d, u); P, C, n = [], [], 16; S = [0, .3, .56, .57, .8, .86, 1.1, 1.5, 1.9]
    for a in S:
        for j in range(n): q = j / n * TAU; P.append(np.array(c) + (d * math.cos(a) + (u * math.cos(q) + v * math.sin(q)) * math.sin(a)) * R); C.append((13, 1, 0) if a <= .56 else (12, .75 + .5 * float(clamp(.5 - math.sin(q))), 1) if a <= .8 else (12, 1 - .25 * max(0, math.sin(q)) * (a > 1), 0))
    F = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(len(S) - 1) for j in range(n)]; o = buat('Mata ikan', np.array(P), F); C = np.array(C); catat(o, C[:, 0], C[:, 1], C[:, 2], 0); L = [(o, 'mata')]
    e = d + u * .3 + v * .42; e /= np.linalg.norm(e); w = np.cross(e, u); w /= np.linalg.norm(w); x = np.cross(w, e); Q = [np.array(c) + e * R * 1.03] + [np.array(c) + (lambda g: g / np.linalg.norm(g))(e + (w * math.cos(j / 10 * TAU) + x * math.sin(j / 10 * TAU)) * .24) * R * 1.02 for j in range(10)]; k = buat('Mata kilau', np.array(Q), [[0, 1 + j, 1 + (j + 1) % 10] for j in range(10)]); catat(k, 'kilau', 1, 0, 0); return L + [(k, 'mata')]
def badan_ikan(j, h=.0042):
    H, W = ukuran(j); pr = profil(j); ptr = j == 'pipih'; hd = .23 if j in ('ramping', 'dalam', 'todak') else .2; mr = max(H, W) + .04
    def f(x, y, z):
        t = .5 - z; k = pr(t); perut = 1 - (0 if ptr else .22) * clamp(-y / (H * k + 1e-6)); rx, ry = W * k * perut + 1e-4, H * k * np.where((y < 0) & (j == 'lele'), .72, 1) + 1e-4
        q = ln(x / rx, y / ry); d = (q - 1) * np.minimum(rx, ry) * .92; d = smax(d, np.abs(z) - .5, .02); yy, sd = y / (H + 1e-6), np.abs(x) / (rx + 1e-6)
        if j not in ('belut', 'hiu', 'pipih'): g = t - hd - .035 * np.sqrt(np.maximum(0, 1 - (yy * 1.15) ** 2)); d = d - .006 * smooth(-.05, 0, g) * smooth(.004, -.004, g) * smooth(.3, .6, sd) * (np.abs(yy) < .85) + .003 * np.exp(-((g - .006) / .004) ** 2) * (np.abs(yy) < .85)   # tutup insang
        if j == 'hiu':
            for i in range(5): d = d + .006 * np.exp(-((t - .24 - i * .016) / .0035) ** 2) * (np.abs(yy) < .45) * (sd > .4)
        d = d + .0016 * np.exp(-((yy - .12 + .1 * np.sin(t * 3)) / .035) ** 2) * smooth(hd + .04, hd + .08, t) * (sd > .5) * (not ptr)   # garis samping
        # mulut kebuka sedikit dengan bibir
        my = -H * (.16 if j != 'hiu' else .42); a = ln((y - my - (.5 - z) * -.12) / .011, np.maximum(0, .43 - z) / .02); mul = (a - 1) * .009; bib = (z > .4) & (np.abs(y - my) < .05); d = np.where(bib, d - .006 * np.exp(-((a - 1.7) / .8) ** 2) * smooth(.4, .44, z), d); return d if ptr else smax(d, -mul, .004)
    lo, hi = (-W - .03, -H - .03, -.53), (W + .03, H + .03, .53); o = Kisi(lo, hi, h * (1.25 if mr > .2 else 1)).isi(f).mesh('Ikan ' + j, 1); p = titik(o); x, y, z = p.T; t = .5 - z; my = -H * (.16 if j != 'hiu' else .42); dl = (np.abs(y - my + (.5 - z) * .12) < .0075) & (z > .425) & (not ptr); lp = 1 - .22 * np.exp(-((t - hd - .045) / .012) ** 2) * (np.abs(y / H) < .8) * (j not in ('belut', 'pipih', 'hiu'))
    catat(o, np.where(dl, 25, 23), np.where(dl, .8, lp), 0, 1); return o, H, W, pr
def ikan(j):
    o, H, W, pr = badan_ikan(j); L = [(o, 'badan')]; q = lambda t: float(pr(np.array(t)))
    if j == 'pipih':
        for s in (1, -1): T = np.linspace(.12, .9, 11); L.append(sirip('Sirip', [[s * q(t) * W * .93, 0, .5 - t] for t in T], [[s * (q(t) * W + .062), 0, .49 - t] for t in T], .009, 16, 48))
        L.append(sirip('Ekor', [[-.05, 0, -.45], [0, 0, -.45], [.05, 0, -.45]], [[-.13, 0, -.62], [0, 0, -.64], [.13, 0, -.62]], .01, 6))
        for x in (-.035, .065): L += bolamata((x, H * .8, .39), (.0, 1, .25), .036)
        return L
    if j == 'belut': T = np.linspace(.18, .985, 14); L += [sirip('Punggung', [[0, q(t) * H * .85, .5 - t] for t in T], [[0, q(t) * H + .026, .48 - t] for t in T], .006, 30, 70, 4), sirip('Bawah', [[0, -q(t) * H * .85, .5 - t] for t in T[4:]], [[0, -q(t) * H - .02, .48 - t] for t in T[4:]], .006, 22, 60, 4)]
    elif j == 'hiu':
        L.append(sirip('Punggung', [[0, H * .85, .13], [0, H * .84, .03], [0, H * .72, -.07]], [[0, H + .12, -.03], [0, H + .135, -.06], [0, H + .11, -.1]], .014, 1))
        for s in (1, -1): L.append(sirip('Dada', [[s * W * .6, -H * .4, .2], [s * W * .6, -H * .42, .12], [s * W * .55, -H * .4, .05]], [[s * (W + .17), -H * 1.0, .0], [s * (W + .19), -H * 1.05, -.03], [s * (W + .13), -H * .95, -.07]], .013, 1))
    else:
        big = j == 'todak'; T = np.linspace(.16 if big else .3, .9 if j == 'lele' else .8, 9); tg = .16 if big else .05 if j == 'lele' else .085; L.append(sirip('Punggung', [[0, q(t) * H * .88, .5 - t] for t in T], [[0, q(t) * H + tg * (1 - .62 * i / 8) * float(smooth(-1.2, 1.2, i)), .455 - t] for i, t in enumerate(T)], .01, 11, 44)); T = np.linspace(.64, .86, 5); L.append(sirip('Dubur', [[0, -q(t) * H * .88, .5 - t] for t in T], [[0, -q(t) * H - .07 * (1 - .5 * i / 4), .445 - t] for i, t in enumerate(T)], .009, 5, 20))
        for s in (1, -1): y = -H * .3; L.append(sirip('Dada', [[s * W * .82, y + .03, .235], [s * W * .84, y, .23], [s * W * .8, y - .03, .225]], [[s * (W + .085), y + .01, .07], [s * (W + .095), y - .05, .055], [s * (W + .07), y - .1, .09]], .008, 5, 20)); L.append(sirip('Perut', [[s * W * .4, -H * .76, .12], [s * W * .4, -H * .8, .08], [s * W * .38, -H * .78, .04]], [[s * W * .62, -H * 1.2, .02], [s * W * .66, -H * 1.27, -.01], [s * W * .55, -H * 1.12, -.04]], .008, 4, 16))
        if big: b = pipa('Paruh', [[0, .01, .44], [0, .014, .6], [0, .02, .86]], lambda u: .024 * (1 - u * .85), 10, n=14); catat(b, 'ikan', .8, 0, 1); L.append((b, 'badan'))
        if j == 'lele':
            for s in (1, -1):
                for k in (0, 1): b = pipa('Kumis', [[s * W * .5, -.02, .46], [s * (W * .8 + .05), -.03 + (0 if k else .04), .5], [s * (W + .12 + k * .03), -.11 if k else .03, .47 - k * .1]], lambda u: .0085 * (1 - u * .75), 6, n=12); catat(b, 'ikan', .7, 0, 0); L.append((b, 'badan'))
    te = .1 if j in ('ramping', 'dalam', 'todak') else .085; R = dict(ramping=.031, dalam=.037, buntal=.044, lele=.02, belut=.014, hiu=.021, todak=.03)[j]; k = q(te)
    if j == 'ramping': te = .115; k = q(te)
    for s in (1, -1): ey = H * k * .3; ex = W * k * math.sqrt(max(.1, 1 - .3 ** 2)) - R * .42; L += bolamata((s * ex, ey, .5 - te), (s, .08, .38), R)
    return L
def ekor(j):
    H, z = .14, -.5; A = [[0, .045, z + .05], [0, 0, z + .055], [0, -.045, z + .05]]
    B = dict(fork=[[0, H * 1.0, z - .2], [0, H * .5, z - .13], [0, 0, z - .075], [0, -H * .5, z - .13], [0, -H * 1.0, z - .2]], round=[[0, H * .62, z - .07], [0, H * .4, z - .14], [0, 0, z - .165], [0, -H * .4, z - .14], [0, -H * .62, z - .07]], lunate=[[0, H * 1.45, z - .21], [0, H * .62, z - .09], [0, 0, z - .035], [0, -H * .62, z - .09], [0, -H * 1.35, z - .2]])[j]
    return [sirip('Ekor ' + j, A, B, .012, 9, 48, 9)]
def cumi():
    # badan memanjang ke +z
    f = lambda x, y, z: smin(ln(x, y) - np.interp(z, [-.22, -.1, .1, .3, .44, .55], [.12, .14, .142, .11, .06, .004]) * .98, ell(x, y, z + .28, .092, .088, .09), .02); o = Kisi((-.17, -.17, -.4), (.17, .17, .57), .006).isi(lambda x, y, z: np.maximum(f(x, y, z), np.abs(z - .08) - .47)).mesh('Cumi', 1); z = titik(o)[:, 2]; catat(o, 'ikan', 1 - .15 * np.exp(-((z + .2) / .015) ** 2), 0, 1); L = [(o, 'badan')]
    for s in (1, -1): L.append(sirip('Sirip', [[s * .02, 0, .52], [s * .1, 0, .36], [s * .12, 0, .16]], [[s * .1, 0, .5], [s * .29, 0, .3], [s * .17, 0, .1]], .012, 5, 24)); L += bolamata((s * .075, .02, -.28), (s, .25, .1), .044)
    for i in range(9): a = i / 9 * TAU; c, d = math.cos(a), math.sin(a); g = -.95 if i > 6 else -.66 - .04 * (i % 3); b = pipa('Tentakel', [[c * .05, d * .05, -.32], [c * .085, d * .085, -.46], [c * (.1 + .03 * (i % 2)), d * .1, -.58], [c * .05, d * .07 + .03, g]], lambda u: .021 * (1 - u * .72) + (.012 * float(smooth(.85, .95, u)) if i > 6 else 0), 8, n=18); catat(b, 'ikan', .95, 0, 1); L.append((b, 'badan'))
    return L
def kepiting():
    o = Kisi((-.36, -.16, -.3), (.36, .2, .3), .006).isi(lambda x, y, z: smin(ell(x, y, z, .3, .12, .23), smax(ell(x, y - .03, z - .02, .31, .07, .24), np.abs(y - .03) - .02, .01), .02) - .006 * smooth(.02, .06, y) * np.sin(x * 40) * np.sin(z * 40)).mesh('Kepiting', 1); y = titik(o)[:, 1]; catat(o, 'ikan', 1, y < -.02, 1); L = [(o, 'badan')]
    for s in (1, -1):
        for i in range(4): z = .1 - i * .1; b = pipa('Kaki', [[s * .25, 0, z], [s * .4, .1, z * 1.4], [s * .5, .08, z * 1.65], [s * .63, -.15, z * 2]], lambda u: .032 * (1 - u * .7), 8, n=14); catat(b, 'sirip', 1, 0, 0); L.append((b, 'badan'))
        b = pipa('Lengan', [[s * .2, 0, .16], [s * .36, .02, .24], [s * .37, .03, .36]], lambda u: .042, 8, n=8); catat(b, 'sirip', 1, 0, 0); L.append((b, 'badan'))
        c = Kisi((s * .36 - .14, -.09, .3), (s * .36 + .14, .15, .66), .006).isi(lambda x, y, z: smax(smin(ell(x - s * .36, y - .03, z - .44, .085, .068, .12), cap(x, y, z, (s * .32, .03, .5), (s * .35, .03, .62), .038, .008), .03), -ell(x - s * .375, y - .03, z - .6, .012, .09, .09), .01)).mesh('Capit', 1); catat(c, 'ikan', 1, 0, 1); L.append((c, 'badan'))
        t = pipa('Tangkai', [[s * .08, .06, .19], [s * .09, .16, .24]], lambda u: .014, 6, n=5); catat(t, 'ikan', 1, 0, 0); L += [(t, 'badan')] + bolamata((s * .09, .18, .25), (s * .3, .2, 1), .036)
    return L

# ---------- alat pancing ----------
def putar(nama, R, peran, mat=0, seg=20, terang=None):
    """benda bubut: R = [(y, jari-jari)]"""
    P = [[math.cos(j / seg * TAU) * r, y, math.sin(j / seg * TAU) * r] for y, r in R for j in range(seg)]; o = buat(nama, np.array(P), [[i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j] for i in range(len(R) - 1) for j in range(seg)]); aktif(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); y = titik(o)[:, 1]; catat(o, peran, terang(y) if terang else 1, 0, mat); return (o, 'badan')
def gagang():
    g = lambda y0, y1, r0, r1, n: [(y0, .001), (y0, r0 * .9)] + [(lerp(y0, y1, i / n), lerp(r0, r1, i / n) * (.93 if i % 2 else 1)) for i in range(n + 1)] + [(y1, .001)]
    return [putar('Gabus bawah', g(-.35, -.19, .0215, .019, 10), 'tiga', 0, 18, lambda y: 1 + .1 * np.sin(y * 400)), putar('Tutup', [(-.372, .001), (-.37, .016), (-.362, .0235), (-.35, .024), (-.345, .0205), (-.345, .001)], 'dua', 0), putar('Dudukan', [(-.19, .001), (-.19, .0165), (-.12, .0165), (-.115, .02), (-.105, .02), (-.1, .0165), (.05, .0165), (.055, .0205), (.068, .0205), (.073, .016), (.073, .001)], 'dua', 0), putar('Gabus atas', g(.073, .19, .019, .0145, 8), 'tiga', 0, 18, lambda y: 1 + .1 * np.sin(y * 400)), putar('Cincin gagang', [(.19, .001), (.19, .0165), (.198, .0172), (.206, .015), (.206, .001)], 'satu', 0)]
def gagang_bambu():
    o = putar('Bambu bawah', [(-.32, .001), (-.32, .019), (-.22, .018), (-.212, .0215), (-.204, .018), (0, .0168)], 'satu', 0, 14); t = pipa('Lilitan', [[math.cos(i * .9) * .0195, -.17 + i * .0021, math.sin(i * .9) * .0195] for i in range(74)], lambda u: .0032, 5, n=300); catat(t, 'tiga', 1, 0, 0); return [o, (t, 'badan')]
def ruas_bambu(): return [putar('Ruas bambu', [(0, 1.0), (.02, 1.22), (.045, 1.28), (.07, 1.12), (.09, 1.02), (.5, .93), (.93, .96), (1, 1.0)], 'satu', 0, 12, lambda y: np.where(np.abs(y - .045) < .03, .62, 1.0))]
def cincin():
    P = [[math.cos(i / 20 * TAU) * .013, 0, math.sin(i / 20 * TAU) * .013 - .017] for i in range(21)]; a = pipa('Cincin', P, lambda u: .0026, 7, n=36); catat(a, 'logam', 1, 0, 0); L = [(a, 'badan')]
    for s in (1, -1): b = pipa('Kaki cincin', [[0, s * .03, 0], [0, s * .012, -.002], [s * .004, 0, -.006]], lambda u: .0021, 6, n=8); catat(b, 'logam', .8, 0, 0); L.append((b, 'badan'))
    return L + [putar('Benang', [(-.034, .0001), (-.032, .0062), (-.012, .0066), (-.01, .0001)], 'tiga', 0, 10), putar('Benang', [(.01, .0001), (.012, .0066), (.032, .0062), (.034, .0001)], 'tiga', 0, 10)]
def gulungan():
    """reel spinning: kaki, badan gir, rotor, spool, dan kawat bail"""
    b = Kisi((-.045, -.06, -.04), (.045, .03, .065), .0016).isi(lambda x, y, z: smin(smin(ell(x, y + .012, z, .0235, .026, .024), cap(x, y, z, (0, -.02, .004), (0, -.008, .044), .0075, .0065), .012), box(x, y + .004, z - .05, .0075, .034, .005, .004), .006)).mesh('Badan reel', 1); catat(b, 'dua', 1, 0, 0); L = [(b, 'badan')]
    L += [putar('Rotor', [(.012, .001), (.012, .022), (.02, .027), (.034, .0275), (.036, .024), (.036, .001)], 'satu', 0), putar('Spool', [(.036, .001), (.036, .0245), (.0395, .025), (.041, .019), (.064, .019), (.0655, .025), (.069, .0252), (.071, .021), (.077, .01), (.079, .001)], 'logam', 0), putar('Senar', [(.0405, .001), (.0412, .0212), (.0635, .0212), (.064, .001)], 'putih', 0, 20, lambda y: .85 + .15 * np.sin(y * 2600)), putar('Drag', [(.077, .001), (.077, .0105), (.084, .0095), (.086, .001)], 'tiga', 0, 14)]
    w = pipa('Bail', [[-.029, .028, 0], [-.031, .05, -.012], [-.012, .062, -.03], [.014, .062, -.03], [.031, .05, -.012], [.029, .028, 0]], lambda u: .0021, 7, n=28); catat(w, 'logam', 1, 0, 0); return L + [(w, 'badan')]
def engkol():
    b = pipa('Engkol', [[.012, 0, 0], [-.004, 0, 0], [-.012, .012, 0], [-.013, .05, 0]], lambda u: .0042, 8, n=14); catat(b, 'logam', 1, 0, 0); k = Kisi((-.045, .03, -.02), (.0, .075, .02), .0014).isi(lambda x, y, z: smin(ell(x + .025, y - .052, z, .013, .0135, .0135), cap(x, y, z, (-.012, .052, 0), (-.03, .052, 0), .006, .009), .004)).mesh('Kenop', 1); catat(k, 'satu', 1, 0, 0); return [(b, 'badan'), (k, 'badan')]
def pelampung():
    o = putar('Pelampung', [(lerp(-.05, .085, i / 22), max(.001, .055 * math.sin(math.pi * (i / 22) ** .85) ** .8)) for i in range(23)], 'putih', 0, 22); y = titik(o[0])[:, 1]; R = np.where(y > .02, 15, 18); catat(o[0], R, np.where(np.abs(y - .02) < .004, .3, 1), 0, 0); a = putar('Antena', [(.08, .001), (.08, .009), (.1, .0065), (.17, .005), (.172, .0085), (.186, .0085), (.19, .001)], 'emas', 0, 10); b = putar('Batang bawah', [(-.17, .001), (-.168, .004), (-.06, .006), (-.045, .012), (-.045, .001)], 'gelap', 0, 8); return [o, a, b]
def pasang_ikan(): 
    global DAFTAR_IKAN
    return DAFTAR_IKAN
DAFTAR_IKAN = [('ikan', j, (t, 700)) for j, t in (('ramping', 2700), ('dalam', 2700), ('lele', 2700), ('belut', 2600), ('pipih', 2500), ('buntal', 2700), ('hiu', 2500), ('todak', 2700), ('cumi', 2900), ('kepiting', 3000))] + [('ekor', j, (560, 200)) for j in ('fork', 'round', 'lunate')] + [('alat', j, t) for j, t in (('gagang', (900, 260)), ('gagang_bambu', (800, 260)), ('ruas_bambu', (170, 90)), ('cincin', (420, 120)), ('gulungan', (1700, 420)), ('engkol', (420, 140)), ('pelampung', (900, 260)))]
def satu_ikan(j, k): return {'ikan': lambda: cumi() if k == 'cumi' else kepiting() if k == 'kepiting' else ikan(k), 'ekor': lambda: ekor(k), 'alat': lambda: dict(gagang=gagang, gagang_bambu=gagang_bambu, ruas_bambu=ruas_bambu, cincin=cincin, gulungan=gulungan, engkol=engkol, pelampung=pelampung)[k]()}[j]()
