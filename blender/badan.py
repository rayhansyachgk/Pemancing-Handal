"""Badan, baju, celana, tangan, dan sepatu. Ukuran ikut rangka game."""
from kepala import *
SY, UA, FA, PHI, HX, HY, KY, AY, AX = .885, .165, .155, .6, .074, .5, .275, .075, .082; sP, cP = math.sin(PHI), math.cos(PHI); SW = .117
PM = np.array([[.3, .139, .114], [.5, .139, .114], [.6, .131, .114], [.7, .125, .111], [.8, .126, .106], [.885, .117, .09], [.925, .084, .07], [.955, .054, .052], [1.05, .05, .05]])
prof = lambda y: (np.interp(y, PM[:, 0], PM[:, 1]), np.interp(y, PM[:, 0], PM[:, 2]))
armT = lambda x, y: (np.abs(x) - SW) * sP - (y - SY) * cP
armU = lambda x, y: (np.abs(x) - SW) * cP + (y - SY) * sP
lengan = lambda t, u, z, s=1: np.array([s * (SW + t * sP + u * cP), SY - t * cP + u * sP, z])
lipat = lambda v, p=1.4: (1 - np.abs(np.sin(v))) ** p   # punggung lipatan tajam
def torso(x, y, z, pad):
    rx, rz = prof(y); k = ln(x / (rx + pad), z / (rz + pad)); return (k - 1) * (rz + pad) * .96

LONG = ('hoodie', 'puffer', 'jacket', 'suit', 'labcoat', 'jersey', 'overalltop'); RIB = ('hoodie', 'jacket', 'puffer'); BUKA = ('suit', 'labcoat'); LILIT = ('jinbei', 'happi')
PAD = dict(tee=.015, jinbei=.02, happi=.024, vest=.013, hoodie=.03, puffer=.032, jacket=.026, suit=.018, labcoat=.02, jersey=.018, overalltop=.014); HEM = dict(happi=.43, labcoat=.33, jinbei=.46, suit=.46, hoodie=.505, puffer=.505, jacket=.51)
def depan(f, x, y):
    z = .26
    for _ in range(80): z -= max(float(np.asarray(f(*[np.array([[[v]]]) for v in (x, y, z)])).item()) * .7, -.01)
    return z
def baju(K, h=.0032):
    """semua atasan dari satu resep; mix 1 = warna kedua"""
    pad, hem, E0 = PAD[K], HEM.get(K, .495), UA + FA; rib = K in RIB; E = E0 if K in LONG else .2 if K in LILIT else .14
    kr = {'long': [.064, .06, .057, .053, .05, .047, .045, .044], 'tee': [.062, .064, .067, .068, .068, .068, .068, .068], 'lilit': [.066, .072, .082, .088, .09, .09, .09, .09], 'rib': [.066, .063, .06, .064, .063, .05, .043, .042]}['rib' if rib else 'long' if K in LONG else 'lilit' if K in LILIT else 'tee']
    G = Kisi((-.42, hem - .035, -.25), (.42, 1.04, .25), h); dalam = .7 if K == 'labcoat' else .68
    def f(x, y, z):
        t, u, fi = armT(x, y), armU(x, y), np.arctan2(x, z); n1 = noise(x * 9, y * 9, z * 9, 1); lebar = smooth(.62, hem, y) * (.0 if rib else .016 if K in LILIT + BUKA else .006) * (1.6 if K == 'labcoat' else 1)
        gemb = .014 * np.exp(-((y - .575) / .035) ** 2) - .012 * smooth(.548, .53, y) if rib else lebar
        am = (.0105 if rib else .0065) * smooth(.76, .58, y) * (.4 + .6 * np.sin(fi * 3 + 1) ** 2) + .004 * np.exp(-((y - .8) / .06) ** 2) * smooth(.5, 1.2, np.abs(fi)) * smooth(2.7, 2, np.abs(fi))
        if K == 'puffer': am = am * .3
        d = torso(x, y, z, pad + gemb + am * lipat(y * 38 + np.abs(fi) * 3.2 + n1 * 1.6) + .003 * n1 + (.011 * np.abs(np.sin((y - hem) * 34)) ** .6 if K == 'puffer' else 0)); d = np.maximum(d, y - .955)
        if rib: d = d - np.where(y < .538, .0014 * np.sin(fi * 70), 0)
        d = smax(d, hem - y, .004)
        tt = clamp(t, 0, E); r = np.interp(tt, [0, .06, UA, .235, .272, .295, .302, E0], kr) + (pad - .03 if rib else pad - .015); pa = np.arctan2(z, u); j = 1. if K in LONG else .35
        fl = .010 * j * lipat(tt * 88 + 1.4 * np.sin(pa + .6) + n1 * 1.2, 1.2) * (np.exp(-((tt - UA) / .05) ** 2) * (.55 + .45 * np.cos(pa + 2.6)) + .9 * smooth(.2, .25, tt) * smooth(.3, .285, tt)) + .005 * lipat(tt * 46 + pa * 1.2 + n1) * smooth(.02, .08, tt) * smooth(E, E - .1, tt)
        if K == 'puffer': fl = .012 * np.abs(np.sin(tt * 42)) ** .6 * smooth(.302, .29, tt)
        rb = np.where(tt > .3, .0013 * np.sin(pa * 26), 0) if rib else -.0025 * (np.abs(tt - E + .016) < .0014)
        L = ln(u, z, np.where(t < 0, t, 0)) - r - fl - rb - .0025 * n1; L = smax(L, t - E + .004, .005); d = smin(d, L, .035); q = ln(x, z * .98); a = np.arctan2(x, z)
        if K == 'hoodie':
            th = .026 + .016 * smooth(.3, -1, np.cos(a)); yy = .962 - .02 * smooth(.3, 1, np.cos(a)) + .012 * smooth(0, -1, np.cos(a)); ker = ln(q - .088, (y - yy) * .85) - th - .003 * lipat(a * 5 + n1); ker = smin(ker, ell(x, y - .885, z + .128, .108, .088, .05) - .004 * lipat(y * 45 + x * x * 60 + n1), .035); d = smin(d, ker, .009); d = smax(d, -(q - .061 - .02 * smooth(.95, 1.0, y)), .008)
            hw = .098 - .034 * smooth(.6, .665, y); pk = np.maximum(np.maximum(np.abs(x) - hw, np.abs(y - .605) - .062), -z); d = smin(d, np.maximum(d - .0065, pk), .003)
        elif K in ('jacket', 'puffer'): d = smin(d, smax(np.abs(q - .072) - .013, np.abs(y - .968) - .024, .012) - .0012 * np.sin(a * 40), .01); d = smax(d, -(q - .058), .004); d = d + .004 * np.exp(-(x / .003) ** 2) * (z > 0)
        elif K in BUKA:
            V = (np.abs(x) - .062 * clamp((y - dalam) / (.95 - dalam))) * .9; bk = np.maximum(np.maximum(V, dalam - y), -z); d = smax(d, -np.maximum(bk, -(d + .012)), .003); kl = np.maximum(np.maximum(V - .034 * smooth(dalam, .86, y) * smooth(.97, .9, y) - .004, dalam - .01 - y), -z); d = smin(d, np.maximum(d - .0065, np.maximum(kl, -V)), .002); d = smin(d, smax(ln(q - .068, (y - .958)) - .017, (z - .03), .01), .008); d = smax(d, -(q - .057), .004); d = d + .003 * np.exp(-(x / .003) ** 2) * (z > 0) * (y < dalam)
        elif K in LILIT:
            g = x + (y - .955) * .29 + .058; g2 = -x + (y - .955) * .29 + .058   # garis kerah silang
            leh = np.minimum(g, g2); d = smax(d, -np.maximum(np.maximum(-leh, .7 - y), -z), .003); s1 = np.abs(np.abs(x) - (.058 + (y - .955) * .29)) - .015; bdn = np.where(x > 0, s1, np.abs(-x - (.058 + (y - .955) * .29)) - .015); lanjut = np.abs(x - (.058 + (y - .955) * .29)) - .015; pita = np.where(y > .755, bdn, lanjut); d = smin(d, np.maximum(d - .0075, np.maximum(np.maximum(pita, -z), hem + .01 - y)), .002); d = smin(d, smax(ln(q - .064, y - .965) - .016, z - .0, .01), .006); d = smax(d, -(q - .052), .004)
            d = smin(d, np.maximum(torso(x, y, z, pad + .012), np.abs(y - .63) - .02), .003)
        else: d = smin(d, ln(q - .06, y - .957 + .012 * np.cos(a)) - .0105 - .0008 * np.sin(a * 50), .004); d = smax(d, -(q - .052), .003)
        return d
    o = G.isi(f).mesh('Baju ' + K, 2); p = titik(o); x, y, z = p.T; t = armT(x, y); q = ln(x, z); a = np.arctan2(x, z); mx = np.zeros(len(p)); sh = 1 + .05 * noise(x * 60, y * 60, z * 60, 4); lp = (1 if K in ('jacket', 'jersey') else 0)
    if rib: rr = (y < .54) | (t > .3); sh = np.where(rr, sh * (.82 if K != 'jacket' else 1), sh); mx = np.where(rr & (K == 'jacket'), 1, mx)
    if K in ('tee', 'overalltop', 'jersey'): mx = np.maximum(mx, (np.abs(y - .957 + .012 * np.cos(a)) < .0115) & (np.abs(q - .06) < .0135)); sh = np.where(np.abs(t - E + .016) < .0022, sh * .75, sh)
    if K in ('jacket', 'puffer'): mx = np.maximum(mx, (y > .947) & (q < .09) & (K == 'jacket'))
    if K in LILIT: s1 = np.abs(np.abs(x) - (.058 + (y - .955) * .29)) - .0155; lanjut = np.abs(x - (.058 + (y - .955) * .29)) - .0155; pt = np.where(y > .755, s1, lanjut); d0 = torso(x, y, z, pad); mx = np.maximum(mx, ((pt < 0) & (z > 0) & (y > hem + .008)) | ((y > .945) & (q < .083))); belt = (np.abs(y - .63) < .0205) & (np.abs(x) < .2) & (t < .1); sh = np.where(belt, .45, sh); mx = np.where(belt, 0, mx); mx = np.maximum(mx, (t > E - .03) & (K == 'happi') & (np.abs(x) > .2) & (np.abs(armU(x, y)) < .115))
    if K == 'hoodie': hw = .098 - .034 * smooth(.6, .665, y); tep = np.abs(np.maximum(np.abs(x) - hw + .008, np.abs(y - .605) - .054)) < .0016; sh = np.where(tep & (z > .05), sh * 1.5, sh)
    catat(o, 'baju', sh, mx, 4 if K not in ('suit', 'labcoat', 'vest') else 3); L = [(o, 'badan')]
    dep = lambda xx, yy, e=.004: [xx, yy, depan(f, xx, yy) + e]
    if K == 'hoodie':
        for s in (1, -1): q1 = pipa('Tali' + str(s), [dep(s * .034, .952), dep(s * .04, .915, .006), dep(s * .042, .86, .007), dep(s * .039, .8, .007)], lambda u: .0066 + .0025 * (u > .9), 8, n=12, luar=(0, 0, 1)); catat(q1, 'putih', .95, 0, 3); L.append((q1, 'badan'))
    if K in ('jacket', 'puffer'): q1 = pipa('Zip', [dep(0, v, .009) for v in np.linspace(.985, hem + .004, 12)], lambda u: .005, 6, .8, n=16, luar=(0, 0, 1)); catat(q1, 'logam', 1, 0, 11); L.append((q1, 'badan'))
    if K in BUKA:
        q1 = Kisi((-.09, dalam - .02, 0), (.09, .97, .16), h).isi(lambda x, y, z: smax(np.maximum(np.maximum(torso(x, y, z, .004), y - .957), np.maximum(np.abs(x) - .075, -z)), -(ln(x, z) - .05), .003)).mesh('Kemeja', 1); catat(q1, 'baju', 1, 1, 3); L.append((q1, 'badan'))
        if K == 'suit': q1 = pipa('Dasi', [[0, .94, .062], [0, .925, depan(lambda x, y, z: torso(x, y, z, .004), 0, .925) + .006], [0, .85, depan(lambda x, y, z: torso(x, y, z, .004), 0, .85) + .007], [0, dalam, depan(lambda x, y, z: torso(x, y, z, .004), 0, dalam) + .004]], lambda u: .012 if u < .15 else .009 + .011 * u, 8, .4, n=14, luar=(0, 0, 1)); catat(q1, 'aksen', 1, 0, 3); L.append((q1, 'badan'))
        for yy in (dalam - .035, dalam - .1): q1 = Kisi((-.02, yy - .015, .08), (.02, yy + .015, .2), .002).isi(lambda x, y, z: ell(x - .004, y - yy, z - depan(f, .004, yy) - .001, .009, .009, .005)).mesh('Kancing', 0); catat(q1, 'gelap', 1, 0, 11); L.append((q1, 'badan'))
    if K == 'vest':
        def v(x, y, z):
            t, u, fi = armT(x, y), armU(x, y), np.arctan2(x, z); d = torso(x, y, z, .034 + .004 * lipat(y * 30 + np.abs(fi) * 2)); d = np.maximum(np.maximum(d, .485 - y), y - .955); d = smax(d, -(torso(x, y, z, .013)), .003); d = smax(d, -np.maximum(np.abs(x) - .016 - .055 * smooth(.8, .95, y), -z), .008); d = smax(d, -np.maximum(ln(u, z) - .074, -.02 - t), .01); d = smax(d, -(ln(x, z) - .07), .008)
            for yy, a in ((.79, .036), (.6, .043)): hb = np.maximum(np.maximum(np.abs(np.abs(x) - .078) - a, np.abs(y - yy) - a * .95), -z); d = smin(d, np.maximum(d - .012, hb), .005); tt = np.maximum(np.maximum(np.abs(np.abs(x) - .078) - a - .004, np.abs(y - yy - a * .62) - a * .33), -z); d = smin(d, np.maximum(d - .006, tt), .003)
            return d
        q1 = Kisi((-.22, .46, -.21), (.22, .98, .22), h).isi(v).mesh('Rompi', 2); catat(q1, 'baju', 1 + .06 * noise(*(titik(q1).T * 70), 3), 0, 3); catat(o, 'baju', sh, 1, 3); L.append((q1, 'badan'))
    return L

lx = lambda y: np.interp(y, [.07, .5], [AX, HX])
def celana(K, h=.0032):
    ye, r0, r1, amp = dict(short=(.27, .078, .088, .5), pants=(.1, .08, .063, 1.), overall=(.1, .082, .068, 1.), wide=(.078, .078, .1, .6))[K]; G = Kisi((-.22, ye - .025, -.19), (.22, .84 if K == 'overall' else .68, .19), h); cf = K in ('pants', 'overall')
    def f(x, y, z):
        a = np.abs(x); n1 = noise(x * 11, y * 11, z * 11, 5); d = np.maximum(torso(x, y, z, 0), .47 - y); d = np.maximum(d, y - .65); q = a - lx(y); fi = np.arctan2(q, z); r = np.interp(y, [ye, .5], [r1, r0]) + (.004 * np.exp(-((y - .27) / .06) ** 2) if cf else 0)
        fl = amp * (.0085 * lipat(y * 58 + .9 * np.sin(fi + .5) + n1 * 1.5, 1.2) * (np.exp(-((y - .275) / .05) ** 2) * (.5 - .5 * np.cos(fi)) + .9 * smooth(.24, .19, y) * cf) + .007 * lipat(y * 38 - q * 30 + n1) * np.exp(-((y - .45) / .06) ** 2) * (z > 0)) + (.007 * np.abs(np.sin(fi * 3)) * smooth(.5, .2, y) if K == 'wide' else 0)
        L = np.maximum(ln(q, z * .96) - r - fl - .002 * n1, y - .55); d = smin(d, L, .03); d = smax(d, ye - y, .004)
        if K in ('short', 'wide'): d = smax(d, -np.maximum(ln(q, z) - r + .008, y - ye - .05), .003); d = d + .0022 * (np.abs(y - ye - .022) < .0018)
        if cf: d = smin(d, smax(np.abs(ln(q, z) - .067) - .009, np.abs(y - .128) - .027 - .002 * np.sin(fi * 3), .008), .003)
        if K == 'overall': bb = np.maximum(np.maximum(np.abs(x) - np.interp(y, [.62, .68, .8], [.13, .085, .078]), np.abs(y - .71) - .09), -z); T = torso(x, y, z, .02 + .002 * n1); d = smin(d, np.maximum(np.abs(T) - .006, bb), .006); pk = np.maximum(np.maximum(np.abs(x) - .046, np.abs(y - .715) - .038), -z); d = smin(d, np.maximum(T - .012, pk), .002); d = smin(d, np.maximum(np.abs(torso(x, y, z, .018)) - .006, np.abs(y - .6) - .045), .008)
        return d
    o = G.isi(f).mesh('Bawahan ' + K, 2); p = titik(o); x, y, z = p.T; q = np.abs(x) - lx(y); rr = ln(q, z); fi = np.arctan2(q, z); aus = clamp(np.exp(-((y - .31) / .06) ** 2) * (z > 0) * .4 + .2 * noise(x * 30, y * 8, z * 30, 3)) * cf; mx = aus * .5; sh = 1 + .06 * noise(x * 90, y * 40, z * 90, 6)
    if cf: c = (y < .157) & (rr > .0625); mx = np.where(c, 1., mx)
    sh = np.where((np.abs(np.abs(fi) - 1.5) < .035) & (y < .5) & (y > .16), sh * .72, sh); catat(o, 'celana', sh, mx, 12 if K == 'pants' else 3); L = [(o, 'kaki')]
    if K == 'overall':
        F = lambda x, y, z: torso(x, y, z, .03)
        for s in (1, -1): b = lambda yy: -(float(prof(yy)[1]) + .03) * .86; q1 = pipa('Selempang' + str(s), [[s * .06, .785, depan(F, .06, .785)], [s * .066, .9, depan(F, .066, .9)], [s * .064, .975, .02], [s * .05, .92, b(.92)], [s * .036, .78, b(.78)], [s * .05, .63, b(.63)]], lambda u: .0155, 8, .42, n=26); catat(q1, 'celana', .95, 0, 3); L.append((q1, 'badan')); q2 = Kisi((s * .06 - .02, .76, .08), (s * .06 + .02, .8, .2), .002).isi(lambda x, y, z: ell(x - s * .06, y - .779, z - depan(F, .06, .779) - .007, .0105, .0105, .006)).mesh('Kancing o', 0); catat(q2, 'emas', 1, 0, 11); L.append((q2, 'badan'))
    return L
def rok(K):
    """rok lipit atau panjang, dua sisi"""
    e = .09 if K == 'long' else .29; np_, seg, n = 16, 96, 12; P, F, sh = [], [], []
    for sisi in (0, 1):
        for i in range(n + 1):
            t = i / n; y = lerp(.645, e, t); rx, rz = prof(max(y, .53)); fl = (.06 if K == 'long' else .105) * float(smooth(.56, e - .1, y)) + .003 - (.006 if sisi else 0); pl = (.02 if K == 'skirt' else .009) * float(smooth(.56, .42, y))
            for j in range(seg): a = j / seg * TAU; s = (j / seg * np_) % 1; d = pl * (s / .75 if s < .75 else (1 - s) * 4) - pl * .5; P.append([math.cos(a) * (rx + fl + d), y, math.sin(a) * (rz + fl + d)]); sh.append((.45 if sisi else 1) * (.74 + .3 * (s / .75 if s < .75 else 0) if K == 'skirt' else .95))
    M = (n + 1) * seg
    for i in range(n):
        for j in range(seg): a, b = i * seg + j, i * seg + (j + 1) % seg; F += [[a, b, b + seg, a + seg], [M + a, M + a + seg, M + b + seg, M + b]]
    for j in range(seg): a, b = n * seg + j, n * seg + (j + 1) % seg; F.append([a, b, M + b, M + a])
    o = buat('Bawahan ' + K, np.array(P), F); aktif(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); catat(o, 'celana', np.array(sh), 0, 3); return [(o, 'rok')]

def lengan_kulit(h=.0036):
    o = Kisi((-.36, .56, -.07), (.36, .9, .07), h).isi(lambda x, y, z: np.maximum(np.maximum(ln(armU(x, y), z) - np.interp(armT(x, y), [.08, .165, .235, .275, .33], [.042, .038, .0355, .0305, .024]), armT(x, y) - .33), .09 - armT(x, y))).mesh('Lengan kulit', 1); catat(o, 'kulit', 1, 0, 6); return [(o, 'tangan')]
def kaki_kulit(h=.0036):
    o = Kisi((-.17, .04, -.09), (.17, .5, .09), h).isi(lambda x, y, z: np.maximum(ln(np.abs(x) - lx(y), z + .004 * smooth(.24, .12, y)) - np.interp(y, [.05, .1, .14, .19, .24, .28, .34, .5], [.036, .037, .044, .052, .049, .053, .058, .066]) - .004 * np.exp(-((y - .275) / .02) ** 2) * (z > 0), np.maximum(.05 - y, y - .48))).mesh('Kaki kulit', 1); y = titik(o)[:, 1]; catat(o, 'kulit', 1, .2 * np.exp(-((y - .275) / .025) ** 2), 6); return [(o, 'kaki')]

def tangan(s, h=.0021):
    q = UA + FA; K = Kisi((-.06, q - .05, -.07), (.06, q + .15, .08), h)   # u, t, z
    def f(u, t, z):
        d = ell(u, t - q - .042, z + .001, .022, .042, .036); d = smin(d, cap(u, t, z, (0, q - .045, 0), (0, q + .015, 0), .031, .028), .02); d = smin(d, ell(u + .006, t - q - .03, z - .024, .019, .028, .018), .014)
        for i in range(4):
            a = -.0285 + i * .0192; l = [.033, .045, .044, .035][3 - i]; b = [.014, .012, .012, .013][i]; r = [.0112, .0122, .0124, .012][i]; A, B, C = (.003, q + .068 - abs(i - 1.6) * .003, a), (-.006, q + .068 + l * .55, a * 1.06), (-.022 - b * .3, q + .066 + l * .98, a * 1.05); g = np.minimum(cap(u, t, z, A, B, r, r * .98), cap(u, t, z, B, C, r * .98, r * .9)); d = smin(d, g, .005)
        A, B, C = (-.004, q + .02, .026), (-.012, q + .05, .05), (-.021, q + .074, .054); return smin(d, np.minimum(cap(u, t, z, A, B, .0155, .0138), cap(u, t, z, B, C, .0138, .0118)), .012)
    o = K.isi(f).mesh('Tangan' + ('L' if s > 0 else 'R'), 1); p = titik(o); u, t, z = p.T; P = np.stack([s * (SW + t * sP + u * cP), SY - t * cP + u * sP, z], 1); taruh(o, P)
    if s > 0: o.data.flip_normals()
    # arah muka dicek dari volume
    sk = rgb('#f7b795'); k = clamp(smooth(q + .085, q + .115, t) * .55 + .3 * np.exp(-((t - q - .07) / .01) ** 2) * (u > 0)); catat(o, 'kulit', 1, k * .6, 6); return o
def leher(h=.004):
    """leher sampai dada atas, kelihatan di kerah yang kebuka"""
    def f(x, y, z): d = np.maximum(ln(x, z + .004) - np.interp(y, [.9, .95, 1.05], [.06, .052, .056]), np.abs(y - .98) - .07); return smin(d, smax(np.maximum(torso(x, y, z, .002), np.abs(x) - .085), np.abs(y - .84) - .11, .01), .02)
    o = Kisi((-.1, .72, -.12), (.1, 1.06, .13), h).isi(f).mesh('Leher', 1); y = titik(o)[:, 1]; catat(o, 'kulit', lerp(1, .84, smooth(.94, .99, y)), 0, 6); return o

def sepatu(s, c=('#e8542e', '#2a7f9e', '#f4b13a'), h=.0026):
    """sneaker gemuk: sol karet, ujung putih, panel warna, lidah, dan tali"""
    B = ((-.085, -.015, -.12), (.085, .2, .17)); N = 'L' if s > 0 else 'R'; cs, sn = math.cos(s * .14), math.sin(s * .14); obj = []
    def pasang(o):
        p = titik(o); p[:, 0] *= s; q = p.copy(); q[:, 0] = p[:, 0] * cs + p[:, 2] * sn + s * AX; q[:, 2] = p[:, 2] * cs - p[:, 0] * sn; taruh(o, q)
        if s < 0: o.data.flip_normals()
        obj.append(o); return o
    def tapak(x, y, z, w): t = clamp((z + .04) / .13); cx = .006 * t; return ln(x - cx, z + .04 - .13 * t) - lerp(w * .84, w, smooth(0, 1, t))
    def sol(x, y, z):
        up = np.maximum(0, z - .09) ** 2 * 3.2; d = smax(tapak(x, y, z, .0625 + .003 * np.sin(y * 160)), np.abs(y - .021 - up) - .021, .01); return d - .0009 * np.sin(np.arctan2(x, z - .02) * 40) * smooth(.024, .012, y - up)
    o = pasang(Kisi(*B, h).isi(sol).mesh('Sol' + N, 1)); p = titik(o); catat(o, 'karet', np.where(p[:, 1] < .008, .55, 1), 0, 11)
    def atas(x, y, z):
        d = smin(ell(x - .004, y - .046, z - .066, .056, .05, .074), ell(x, y - .064, z + .03, .049, .064, .056), .05); d = smin(d, cap(x, y, z, (0, .07, -.022), (0, .128, -.02), .046, .049), .03); return np.maximum(np.maximum(d, .03 - y), y - .138 - .25 * np.maximum(-z - .03, 0))
    def badan(x, y, z):
        d = atas(x, y, z); pinggir = y - .05 - .95 * np.maximum(0, .062 - z) * .55; lid = np.maximum(np.abs(x) - .021, -(z - .0)); d = d + .004 * smooth(.002, -.002, lid) ; kerah = np.exp(-((y - .128) / .009) ** 2) * .005; panel = .0022 * smooth(-.002, .002, np.sin(z * 26 + y * 12 + .8)); return smax(d - kerah - panel, -(ln(x, z + .02) - .036 + np.maximum(0, .118 - y) * 2), .006)
    o = pasang(Kisi(*B, h).isi(badan).mesh('Sepatu' + N, 1)); p = titik(o); z0 = (p[:, 2]); x0 = (p[:, 0] - s * AX) * s; zz = p[:, 2]; v = np.sin(zz * 26 + p[:, 1] * 12 + .8); kr = p[:, 1] > .118; catat(o, 'sepatu', np.where(kr, .5, np.where(np.abs(v) < .12, .6, 1)), (v <= 0) & ~kr, 11)
    o = pasang(Kisi((-.075, .015, .06), (.085, .11, .165), h).isi(lambda x, y, z: smax(atas(x, y, z) - .0055, np.maximum(.093 - z + y * .32, .022 - y), .006)).mesh('Ujung' + N, 1)); catat(o, 'karet', 1, 0, 11)
    o = pasang(Kisi((-.045, .05, -.02), (.045, .175, .12), h).isi(lambda x, y, z: smax(np.abs(atas(x, np.minimum(y, .13), z) + .001) - .0055, np.maximum(np.maximum(np.abs(x) - .025, .0 - z), y - .158), .007)).mesh('Lidah sepatu' + N, 1)); catat(o, 'lidahsepatu', 1, 0, 3)
    def ata(x, z):
        y = .2
        for _ in range(60): y -= float(atas(*[np.array(v) for v in (x, y, z)])) * .7
        return y
    for i in range(4):
        z = .083 - i * .0195; P = [[-.031, ata(-.031, z) + .003, z], [-.014, ata(-.014, z) + .0095, z + .002], [.014, ata(.014, z) + .0095, z + .002], [.031, ata(.031, z) + .003, z]]; o = pasang(pipa(f'Ikat{N}{i}', P, lambda u: .0062, 10, .8, n=12, luar=(0, 1, .2))); catat(o, 'putih', 1, 0, 3)
    return obj

def sepatu_lain(s, jenis, h=.0028):
    """boots, sandal, geta; telapak kaki dipahat sekalian buat yang terbuka"""
    N = 'L' if s > 0 else 'R'; cs, sn = math.cos(s * .14), math.sin(s * .14); obj = []; B = ((-.095, -.05, -.12), (.095, .26, .17))
    def put(f, nama, peran, terang=1, mix=0, mat=11, k=B):
        o = Kisi(*k, h).isi(f).mesh(nama + N, 1); p = titik(o); x0 = p.copy(); p[:, 0] *= s; q = p.copy(); q[:, 0] = p[:, 0] * cs + p[:, 2] * sn + s * AX; q[:, 2] = p[:, 2] * cs - p[:, 0] * sn; taruh(o, q)
        if s < 0: o.data.flip_normals()
        catat(o, peran, terang(x0) if callable(terang) else terang, mix(x0) if callable(mix) else mix, mat); obj.append(o)
    def tapak(x, y, z, w): t = clamp((z + .04) / .13); return ln(x - .006 * t, z + .04 - .13 * t) - lerp(w * .84, w, smooth(0, 1, t))
    if jenis == 'boots':
        def f(x, y, z): d = smin(ell(x - .004, y - .046, z - .06, .058, .05, .076), ell(x, y - .05, z + .028, .05, .05, .056), .05); d = smin(d, np.maximum(ln(x, z + .014) - np.interp(y, [.08, .12, .22], [.052, .058, .07]) - .003 * lipat(y * 60 + z * 20) * smooth(.17, .1, y), .06 - y), .03); d = np.maximum(np.maximum(d, .02 - y), y - .222); d = smin(d, smax(np.abs(ln(x, z + .014) - .071) - .005, np.abs(y - .214) - .009, .004), .003); return smax(d, -np.maximum(ln(x, z + .014) - .06, .2 - y), .003)
        put(f, 'Boots', 'sepatu', 1, 0); put(lambda x, y, z: smax(tapak(x, y, z, .062), np.abs(y - .018) - .018, .008) - .0015 * np.sign(np.sin(np.arctan2(x, z - .02) * 26)) * (y < .02), 'Sol', 'sepatu', .55)
    else:
        def kk(x, y, z):
            d = smin(ell(x, y - .046, z - .03, .04, .025, .075), ell(x, y - .06, z + .03, .037, .04, .04), .035); d = smin(d, cap(x, y, z, (0, .06, -.018), (0, .125, -.012), .036, .036), .03)
            for i in range(5): d = smin(d, ell(x + .031 - i * .0155, y - .036, z - [.108, .105, .1, .092, .083][i], .0135 if i == 0 else .0092, .012, .017), .005)
            return np.maximum(d, y - .125)
        put(kk, 'Kaki', 'kulit', 1, lambda p: .45 * smooth(.09, .12, p[:, 2]) , 6); g = jenis == 'geta'
        put(lambda x, y, z: smax(tapak(x, y, z, .054), np.abs(y - .011) - .012, .006), 'Alas', 'sepatu', 1 if g else .75, 0, 3)
        if g: put(lambda x, y, z: np.minimum(box(x, y + .02, z + .035, .044, .022, .014, .004), box(x, y + .02, z - .06, .044, .022, .014, .004)), 'Gigi geta', 'sepatu', .75, 0, 3)
        for q in (1, -1): o = pipa(f'Jepit{q}{N}', [[s * q * .046, .02, -.002], [s * q * .036, .064, .04], [s * -.01, .06, .088], [s * -.01, .03, .096]], lambda u: .0085, 8, .7, n=12, luar=(0, 1, .3)); p = titik(o); r = p.copy(); r[:, 0] = p[:, 0] * cs + p[:, 2] * sn + s * AX; r[:, 2] = p[:, 2] * cs - p[:, 0] * sn; taruh(o, r); catat(o, 'aksen' if g else 'sepatu', 1, 0, 3); obj.append(o)
    return obj
def celemek(h=.0034):
    def f(x, y, z): hw = np.interp(y, [.3, .68, .84], [.13, .128, .07]); return np.maximum(np.abs(torso(x, np.maximum(y, .5), z, .036 + .03 * smooth(.55, .3, y) + .003 * np.sin(x * 70) * smooth(.5, .36, y))) - .005, np.maximum(np.maximum(np.abs(x) - hw, np.abs(y - .58) - .28), -z))
    def g(x, y, z): d = f(x, y, z); d = smin(d, np.maximum(d - .006, np.maximum(np.maximum(np.abs(x) - .06, np.abs(y - .56) - .036), -z)), .002); return smin(d, np.maximum(np.abs(torso(x, y, z, .034)) - .006, np.abs(y - .65) - .014), .004)
    o = Kisi((-.22, .27, -.2), (.22, .9, .24), h).isi(g).mesh('Celemek', 1); catat(o, 'celemek', 1, 0, 3); F = lambda x, y, z: torso(x, y, z, .036); L = [(o, 'celemek')]
    for s in (1, -1): q = pipa('Tali celemek', [[s * .06, .845, depan(F, .06, .845)], [s * .066, .93, depan(F, .066, .92)], [s * .052, .985, -.02], [s * .02, .985, -.078]], lambda u: .008, 8, .6, n=14); catat(q, 'celemek', .9, 0, 3); L.append((q, 'badan'))
    return L
def kacamata():
    ob = []
    for s in (1, -1):
        P = [[s * EX + math.cos(i / 28 * TAU) * .07, EY - .002 + math.sin(i / 28 * TAU) * .064, .183 - .03 * max(0, math.cos(i / 28 * TAU)) ** 2 * 1] for i in range(28)]
        if s < 0: P = [[s * EX - (p[0] + 0) , p[1], p[2]] for p in [[math.cos(i / 28 * TAU) * .07, EY - .002 + math.sin(i / 28 * TAU) * .064, .183 - .03 * max(0, math.cos(i / 28 * TAU)) ** 2] for i in range(28)]]
        P = np.array(P); V, F = [], []; m = 10; c = np.array([s * EX, EY, .178])
        for i in range(28):
            T = P[(i + 1) % 28] - P[i - 1]; T /= np.linalg.norm(T); O = P[i] - c; O -= T * O.dot(T); O /= np.linalg.norm(O); S = np.cross(T, O)
            for j in range(m): q = j / m * TAU; V.append(P[i] + O * math.cos(q) * .0062 + S * math.sin(q) * .0072)
        F = [[i * m + j, i * m + (j + 1) % m, ((i + 1) % 28) * m + (j + 1) % m, ((i + 1) % 28) * m + j] for i in range(28) for j in range(m)]; ob.append(buat('Bingkai' + ('L' if s > 0 else 'R'), np.array(V), F)); ob.append(pipa('Gagang' + ('L' if s > 0 else 'R'), [[s * .136, .004, .155], [s * .17, .008, .11], [s * .186, .004, .03], [s * .187, -.012, -.02]], lambda u: .0056, 8, n=10))
    ob.append(pipa('Batang', [[-.012, .012, .185], [0, .017, .189], [.012, .012, .185]], lambda u: .0058, 8, n=8, luar=(0, 1, 0)))
    for o in ob: catat(o, 'bingkai', 1, 0, 11)
    return ob
KEPALA = ('Kepala', 'Gigi', 'Lidah', 'Mata', 'Kilau', 'Kelopak', 'Lentik', 'Alis', 'Rambut', 'Bingkai', 'Gagang', 'Batang')
def naikkan():
    for o in bpy.context.scene.objects:
        if o.type == 'MESH' and o.name.startswith(KEPALA) and not o.name.startswith('Lidah sepatu') and o.location.z == 0: o.location.z = HC
