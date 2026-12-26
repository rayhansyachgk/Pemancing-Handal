"""Karakter utama, dibangun bertahap supaya kelihatan muncul satu-satu di layar Blender."""
from kepala import *
mix = lambda C, c, k: C * (1 - k[:, None]) + rgb(c)[None] * k[:, None]
KULIT = '#f7b795'

def tahap_kepala(t='m', h=.0032):
    o, W = kepala(t, h); sk = rgb(KULIT); C = sk[None] * np.ones((len(W['rona']), 1)); C = mix(C, '#f0553f', W['rona'] * .5); C = mix(C, '#c0453a', W['bibir'] * .7); C = mix(C, '#dd8f74', W['lipat'] * .35); C = mix(C, '#4a0f14', W['rongga']); warna(o, C); bahan(o, 'Kulit', .5, sss=.12); return len(o.data.vertices)
def tahap_muka(t='m'):
    g = gigi(t); warna(g, '#fffaf0'); bahan(g, 'Gigi', .2); l = lidah(t); warna(l, '#e0606a'); bahan(l, 'Lidah', .35)
    for s in (1, -1): mata(s); kilau(s); k, _ = kelopak(s, t); warna(k, rgb(KULIT) * .93); bahan(k, 'Kulit', .5, sss=.12); alis(s, t)
def tahap_rambut(h=.0036, seed=5):
    r = Rambut(seed, h).dasar(.014); J = lambda k: r.R.uniform(-k, k)
    for i in range(9): r.lok(104 + i * 19 + J(4), 20, 108 + i * 19 + J(12), -36 - 8 * math.sin(i / 8 * math.pi) + J(5), .016, .022, .038, .022)
    for i in range(9): r.lok(76 + i * 26, 54, 88 + i * 26 + J(14), -6 + J(12), .034, .062 + J(.02), .05 + J(.008), .03, naik=.01)
    for i in range(8): r.lok(64 + i * 33, 86, 84 + i * 33 + J(16), 24 + J(12), .056, .075 + J(.025), .056 + J(.008), .036, naik=.03)
    for i in range(6): r.lok(i * 60 + 10, 104, i * 60 + 62 + J(18), 50 + J(10), .075, .08 + J(.02), .052, .036, naik=.05)
    # poni: gumpalan besar nyapu ke satu sisi, ujung melengkung
    for a, b, c, e, w, j in ((34, 82, 6, 27, .046, .03), (14, 86, -20, 23, .05, .034), (-6, 86, -46, 17, .048, .04), (-24, 80, -70, 8, .044, .036), (50, 78, 34, 21, .042, .034), (62, 76, 66, 8, .042, .04)): r.lok(a, b, c + J(4), e + J(3), .064, j, w, .03)
    for a, b, c, e, w, j in ((24, 80, 24, 33, .026, .05), (2, 84, 14, 36, .028, .056), (-34, 78, -30, 31, .026, .05), (44, 76, 52, 22, .024, .056)): r.lok(a, b, c, e, .08, j, w, .022)
    for s in (1, -1):
        for i, (e, j) in enumerate(((-8, .012), (0, .034), (4, .05))): r.lok(s * (62 + i * 12), 40, s * (67 + i * 16) + J(4), e + J(4), .02 + i * .008, j, .025 + i * .005, .019)
    r.lok(160, 100, 40, 78, .06, .12, .036, .026, naik=.05); r.lok(200, 96, -60, 70, .06, .13, .034, .026, naik=.06); r.lok(180, 90, 200, 62, .06, .11, .036, .026, naik=.05)
    return len(r.jadi(c='#3c2015').data.vertices)
