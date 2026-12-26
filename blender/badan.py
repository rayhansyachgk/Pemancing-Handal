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

def hoodie(h=.0032):
    K = Kisi((-.42, .47, -.24), (.42, 1.04, .24), h); hem, E = .505, UA + FA
    def f(x, y, z):
        t, u, fi = armT(x, y), armU(x, y), np.arctan2(x, z); n1 = noise(x * 9, y * 9, z * 9, 1); n2 = noise(x * 22, y * 22, z * 22, 2)
        # badan: menggembung di atas karet bawah, lipatan miring dari ketiak
        gemb = .014 * np.exp(-((y - .575) / .035) ** 2) - .012 * smooth(.548, .53, y); mir = y * 38 + np.abs(fi) * 3.2 + n1 * 1.6
        am = .0105 * smooth(.74, .58, y) * (.5 + .5 * np.sin(fi * 3 + 1) ** 2) + .004 * np.exp(-((y - .8) / .06) ** 2) * smooth(.5, 1.2, np.abs(fi)) * smooth(2.7, 2, np.abs(fi))
        d = np.maximum(torso(x, y, z, .03 + gemb + am * lipat(mir) + .003 * n1), y - .955)
        rib = np.where(y < .538, .0014 * np.sin(fi * 70), 0); d = np.maximum(d - rib, hem - y)
        # lengan: numpuk di atas manset
        tt = clamp(t, 0, E); r = np.interp(tt, [0, .06, UA, .235, .272, .295, .302, E], [.066, .063, .06, .064, .063, .05, .043, .042]); pa = np.arctan2(z, u)
        fl = .011 * lipat(tt * 88 + 1.4 * np.sin(pa + .6) + n1 * 1.2, 1.2) * (np.exp(-((tt - UA) / .05) ** 2) * (.55 + .45 * np.cos(pa + 2.6)) + .95 * smooth(.2, .25, tt) * smooth(.3, .285, tt)) + .0055 * lipat(tt * 46 + pa * 1.2 + n1) * smooth(.02, .08, tt) * smooth(.3, .2, tt)
        rb = np.where(tt > .3, .0013 * np.sin(pa * 26), 0); L = ln(u, z, np.where(t < 0, t, 0)) - r - fl - rb - .0025 * n1; L = np.maximum(L, t - E + .004); d = smin(d, L, .035)
        # tudung di punggung dan kerah
        q = ln(x, z * .98); a = np.arctan2(x, z); th = .026 + .016 * smooth(.3, -1, np.cos(a)); yy = .962 - .02 * smooth(.3, 1, np.cos(a)) + .012 * smooth(0, -1, np.cos(a)); ker = ln(q - .088, (y - yy) * .85) - th - .003 * lipat(a * 5 + n1); ker = smin(ker, ell(x, y - .885, z + .128, .108, .088, .05) - .004 * lipat(y * 45 + x * x * 60 + n1), .035); d = smin(d, ker, .009)
        d = smax(d, -(ln(x, z) - .061 - .02 * smooth(.95, 1.0, y)), .008)
        # kantong depan
        hw = .098 - .034 * smooth(.6, .665, y); pk = np.maximum(np.maximum(np.abs(x) - hw, np.abs(y - .605) - .062), -z); return smin(d, np.maximum(d - .0065, pk), .003)
    o = K.isi(f).mesh('Hoodie', 2); p = titik(o); x, y, z = p.T; t = armT(x, y); c = rgb('#1d3260') * np.ones((len(p), 1)); rib = (y < .54) | (t > .3); c[rib] *= .8; c *= (1 + .06 * noise(x * 60, y * 60, z * 60, 4))[:, None]; hw = .098 - .034 * smooth(.6, .665, y); tep = np.abs(np.maximum(np.abs(x) - hw + .008, np.abs(y - .605) - .054)) < .0013; c[tep & (z > .05)] *= 1.6; warna(o, c); bahan(o, 'Kain', .85)
    for s in (1, -1):
        L = []
        for yy in (.945, .9, .85, .795): v = .2
        zs = lambda xx, yy: .2
        def permukaan(xx, yy):
            zz = .24
            for _ in range(70): zz -= max(float(f(*[np.array([[[v]]]) for v in (xx, yy, zz)]).item()) * .7, -.01)
            return zz
        L = [[s * .034, .955, permukaan(s * .034, .955) + .003], [s * .04, .915, permukaan(s * .04, .915) + .006], [s * .042, .86, permukaan(s * .042, .86) + .007], [s * .039, .8, permukaan(s * .039, .8) + .007]]; q = pipa('Tali' + ('L' if s > 0 else 'R'), L, lambda u: .0066 + .0025 * (u > .9), 10, n=14, luar=(0, 0, 1)); warna(q, '#e9eef2'); bahan(q, 'Tali', .7)
    return o

def jeans(h=.0032):
    ye = .1; K = Kisi((-.2, ye - .02, -.18), (.2, .64, .18), h)
    lx = lambda y: np.interp(y, [.07, .5], [AX, HX])
    def f(x, y, z):
        a = np.abs(x); n1 = noise(x * 11, y * 11, z * 11, 5); d = np.maximum(torso(x, y, z, -.001), .47 - y); q = a - lx(y); fi = np.arctan2(q, z); r = np.interp(y, [.1, .2, .275, .4, .5], [.063, .065, .07, .077, .08])
        fl = .0085 * lipat(y * 58 + .9 * np.sin(fi + .5) + n1 * 1.5, 1.2) * (np.exp(-((y - .275) / .05) ** 2) * (.5 - .5 * np.cos(fi)) + .9 * smooth(.24, .19, y)) + .007 * lipat(y * 38 - q * 30 + n1) * np.exp(-((y - .47) / .05) ** 2) * (z > 0)
        L = np.maximum(ln(q, z * .96) - r - fl - .002 * n1, y - .55); d = smin(d, L, .03); d = np.maximum(d, ye - y)
        ks = np.abs(ln(q, z) - .067) - .009; cuff = smax(ks, np.abs(y - .128) - .027 - .002 * np.sin(fi * 3), .008); return smin(d, cuff, .003)
    o = K.isi(f).mesh('Celana', 2); p = titik(o); x, y, z = p.T; a = np.abs(x); q = a - lx(y); rr = ln(q, z); fi = np.arctan2(q, z)
    c = rgb('#232d42') * np.ones((len(p), 1)); aus = clamp(np.exp(-((y - .31) / .06) ** 2) * (z > 0) * .5 + .25 * noise(x * 30, y * 8, z * 30, 3)); c = c * (1 - aus[:, None] * .5) + rgb('#5f7596') * aus[:, None] * .5; c *= (1 + .1 * noise(x * 240, y * 60, z * 240, 6))[:, None]
    cuff = (y < .158) & (rr > .062); c[cuff] = rgb('#8fa3bf') * (1 + .08 * noise(x[cuff] * 200, y[cuff] * 200, z[cuff] * 200, 6))[:, None]; jah = (np.abs(np.abs(fi) - 1.5) < .03) & ~cuff & (y < .5); c[jah] *= .7; warna(o, c); bahan(o, 'Denim', .85); return o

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
    sk = rgb('#f7b795'); k = clamp(smooth(q + .085, q + .115, t) * .55 + .3 * np.exp(-((t - q - .07) / .01) ** 2) * (u > 0)); warna(o, sk * (1 - k[:, None]) + rgb('#ee7a5e') * k[:, None]); bahan(o, 'Kulit', .5, sss=.12); return o
def leher(h=.004):
    o = Kisi((-.09, .9, -.09), (.09, 1.06, .09), h).isi(lambda x, y, z: np.maximum(ln(x, z + .004) - np.interp(y, [.9, .95, 1.05], [.07, .052, .056]), np.abs(y - .98) - .07)).mesh('Leher', 1); warna(o, rgb('#f7b795') * .9); bahan(o, 'Kulit', .5, sss=.12); return o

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
    o = pasang(Kisi(*B, h).isi(sol).mesh('Sol' + N, 1)); p = titik(o); cc = rgb('#fbf7ee') * np.ones((len(p), 1)); cc[np.abs(p[:, 1] - .03) < .0022] = rgb('#d8452a'); cc[p[:, 1] < .008] *= .55; warna(o, cc); bahan(o, 'Karet', .5)
    def atas(x, y, z):
        d = smin(ell(x - .004, y - .046, z - .066, .056, .05, .074), ell(x, y - .064, z + .03, .049, .064, .056), .05); d = smin(d, cap(x, y, z, (0, .07, -.022), (0, .128, -.02), .046, .049), .03); return np.maximum(np.maximum(d, .03 - y), y - .138 - .25 * np.maximum(-z - .03, 0))
    def badan(x, y, z):
        d = atas(x, y, z); pinggir = y - .05 - .95 * np.maximum(0, .062 - z) * .55; lid = np.maximum(np.abs(x) - .021, -(z - .0)); d = d + .004 * smooth(.002, -.002, lid) ; kerah = np.exp(-((y - .128) / .009) ** 2) * .005; panel = .0022 * smooth(-.002, .002, np.sin(z * 26 + y * 12 + .8)); return smax(d - kerah - panel, -(ln(x, z + .02) - .036 + np.maximum(0, .118 - y) * 2), .006)
    o = pasang(Kisi(*B, h).isi(badan).mesh('Sepatu' + N, 1)); p = titik(o); z0 = (p[:, 2]); x0 = (p[:, 0] - s * AX) * s; zz = p[:, 2]; v = np.sin(zz * 26 + p[:, 1] * 12 + .8); cc = np.where((v > 0)[:, None], rgb(c[0]), rgb(c[1])); cc = np.where((p[:, 1] > .118)[:, None], rgb('#2b2f3a'), cc); cc = np.where(((np.abs(v) < .12) & (p[:, 1] < .118))[:, None], cc * .55, cc); warna(o, cc); bahan(o, 'Sepatu', .55)
    o = pasang(Kisi((-.075, .015, .06), (.085, .11, .165), h).isi(lambda x, y, z: smax(atas(x, y, z) - .0055, np.maximum(.093 - z + y * .32, .022 - y), .006)).mesh('Ujung' + N, 1)); warna(o, '#fbf8f0'); bahan(o, 'Karet', .5)
    o = pasang(Kisi((-.045, .05, -.02), (.045, .175, .12), h).isi(lambda x, y, z: smax(np.abs(atas(x, np.minimum(y, .13), z) + .001) - .0055, np.maximum(np.maximum(np.abs(x) - .025, .0 - z), y - .158), .007)).mesh('Lidah sepatu' + N, 1)); warna(o, c[2]); bahan(o, 'Sepatu', .55)
    def ata(x, z):
        y = .2
        for _ in range(60): y -= float(atas(*[np.array(v) for v in (x, y, z)])) * .7
        return y
    for i in range(4):
        z = .083 - i * .0195; P = [[-.031, ata(-.031, z) + .003, z], [-.014, ata(-.014, z) + .0095, z + .002], [.014, ata(.014, z) + .0095, z + .002], [.031, ata(.031, z) + .003, z]]; o = pasang(pipa(f'Ikat{N}{i}', P, lambda u: .0062, 10, .8, n=12, luar=(0, 1, .2))); warna(o, '#ffffff'); bahan(o, 'Tali', .7)
    return obj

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
    for o in ob: warna(o, '#1c1a20'); bahan(o, 'Bingkai', .28, coat=.4)
    return ob
KEPALA = ('Kepala', 'Gigi', 'Lidah', 'Mata', 'Kilau', 'Kelopak', 'Lentik', 'Alis', 'Rambut', 'Bingkai', 'Gagang', 'Batang')
def naikkan():
    for o in bpy.context.scene.objects:
        if o.type == 'MESH' and o.name.startswith(KEPALA) and not o.name.startswith('Lidah sepatu') and o.location.z == 0: o.location.z = HC
