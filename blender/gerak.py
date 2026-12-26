"""Rangka dan gerakan utama. Kunci gerak dibuat di Blender (kurva Bezier), lalu diambil contohnya buat game.
Sumbu tiap tulang disamakan dengan sumbu game, urutan putaran sama dengan 'YXZ' di three.js."""
import json, os, bpy, math, numpy as np
from badan import *
from bpy_extras import anim_utils
TULANG = ['hip', 'spine', 'chest', 'neck', 'head', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR', 'eyes', 'tail', 'mouth', 'brow']
INDUK = [None, 'hip', 'spine', 'chest', 'neck', 'chest', 'uaL', 'faL', 'chest', 'uaR', 'faR', 'hip', 'thL', 'shL', 'hip', 'thR', 'shR', 'head', 'head', 'head', 'head']
HM = (HX + AX) / 2
TEMPAT = [(0, .56, 0), (0, .64, 0), (0, .75, 0), (0, .93, 0), (0, .98, 0)] + [(s * SW, SY - q, 0) for s in (1, -1) for q in (0, UA, UA + FA)] + [(s * x, y, 0) for s in (1, -1) for x, y in ((HX, HY), (HM, KY), (AX, AY))] + [(0, HC + EY, EZ), (0, HC + .06, -.17), (0, HC - .1, .15), (0, HC + .085, .15)]
EKSPOR = TULANG[:11] + ['tail']

def rangka():
    s = bpy.context.scene
    for o in [o for o in s.objects if o.name.startswith('Pemain')]: bpy.data.objects.remove(o)
    a = bpy.data.armatures.new('Rangka'); o = bpy.data.objects.new('Pemain rangka', a); s.collection.objects.link(o); aktif(o); bpy.ops.object.mode_set(mode='EDIT')
    for n, p, i in zip(TULANG, TEMPAT, INDUK):
        b = a.edit_bones.new(n); b.head = (p[0], -p[2], p[1]); b.tail = (p[0], -p[2], p[1] + .06); b.roll = 0
        if i: b.parent = a.edit_bones[i]
    bpy.ops.object.mode_set(mode='OBJECT')
    for b in o.pose.bones: b.rotation_mode = 'ZXY'
    o.show_in_front = False; return o
def bobot(x, y, z, tanda, w):
    """bobot tulang, sama aturannya dengan js/body.js"""
    n = len(x); W = np.zeros((n, 21)); L = x > 0; r = np.arange(n); ua, th = np.where(L, 5, 8), np.where(L, 11, 14)
    def bod(k): c = smooth(.68, .76, y); h = smooth(.58, .68, y); nk = smooth(.92, .94, y) * .4; W[:, 2] += k * c * (1 - nk); W[:, 3] += k * c * nk; W[:, 1] += k * (1 - c) * h; W[:, 0] += k * (1 - c) * (1 - h)
    def arm(k): t = armT(x, y); a = smooth(UA - .035, UA + .035, t); b = smooth(UA + FA - .02, UA + FA + .025, t); W[r, ua] += k * (1 - a); W[r, ua + 1] += k * a * (1 - b); W[r, ua + 2] += k * a * b
    def leg(): k = smooth(.57, .44, y) * np.where(y > .42, smooth(-.01, .035, np.abs(x)), 1); a = smooth(.33, .22, y); b = smooth(.1, .06, y); W[:, 0] += 1 - k; W[r, th] += k * (1 - a); W[r, th + 1] += k * a * (1 - b); W[r, th + 2] += k * a * b
    if tanda == 'badan': rx, rz = prof(y); lg = .03 + .015 * smooth(.86, .76, y); dT = (ln(x / (rx + lg), z / (rz + lg)) - 1) * (rz + lg); a = smooth(-.022, .022, dT - ln(armU(x, y), z) + .06) * smooth(-.045, .05, armT(x, y)); bod(1 - a); arm(a)
    elif tanda == 'tangan': arm(np.ones(n))
    elif tanda in ('kaki', 'sepatu', 'rok'): leg()
    elif tanda == 'leher': k = smooth(.98, 1.03, y) * .6; c = smooth(.97, .9, y); W[:, 4] = k; W[:, 3] = (1 - k) * (1 - c); W[:, 2] = (1 - k) * c
    elif tanda == 'rahang': W[:, 4] = 1 - w; W[:, 19] = w
    else: W[:, dict(kepala=4, mata=17, mulut=19, alis=20, ekor=18).get(tanda, 4)] = 1
    return W
def kulit(rig, L):
    """tempel bagian ke rangka; lengan diturunin dari pose pahat ke pose gantung"""
    for l in L:
        o, tanda, w = (list(l) + [None])[:3]; p = titik(o)
        if tanda in ('kepala', 'mata', 'mulut', 'alis', 'ekor', 'rahang'): p[:, 1] += HC
        W = bobot(p[:, 0], p[:, 1], p[:, 2], tanda, w); a = W[:, 5:11].sum(1); s = np.where(p[:, 0] > 0, 1, -1); dx, dy = p[:, 0] - s * SW, p[:, 1] - SY; c, q = math.cos(PHI), math.sin(PHI) * s
        r = p.copy(); r[:, 0] = s * SW + dx * c + dy * q; r[:, 1] = SY - dx * q + dy * c; p = p + (r - p) * a[:, None]; taruh(o, p); o.location = (0, 0, 0); o.name = 'Pemain ' + o.name
        for i in range(21):
            ix = np.nonzero(W[:, i] > .004)[0]
            if len(ix):
                g = o.vertex_groups.new(name=TULANG[i]); v = np.round(W[ix, i], 2)
                for k in np.unique(v): g.add(ix[v == k].tolist(), float(k), 'REPLACE')
        m = o.modifiers.new('Rangka', 'ARMATURE'); m.object = rig; o.parent = rig

def balik(K): return [((p + .5) % 1, v) for p, v in K]
class Gerak:
    """kumpulan kunci: (tulang, sumbu) -> [(fase, nilai)]; siklus diulang ke kiri dan kanan supaya nyambung"""
    def __init__(s, nama, frame, siklus=True): s.nama, s.n, s.sik, s.K = nama, frame, siklus, {}
    def k(s, t, ax, *K): s.K[(t, 'xyz'.index(ax))] = list(K); return s
    def lengan(s, t, ax, *K):   # kiri, terus kanan dicerminkan setengah siklus
        g = -1 if ax in 'yz' else 1; s.k(t + 'L', ax, *K); s.k(t + 'R', ax, *[(p, v * g) for p, v in balik(K)]); return s
    def ganda(s, t, ax, *K):    # badan: setengah siklus kedua dicerminkan
        g = -1 if (ax in 'yz') != (t == 'off' and ax != 'x') and not (t == 'off' and ax in 'yz') else 1
        if t == 'off': g = -1 if ax == 'x' else 1
        s.k(t, ax, *(list(K) + [(p + .5, v * g) for p, v in K])); return s
    def pasang(s, rig):
        rig.animation_data_create(); a = bpy.data.actions.get(s.nama)
        if a: bpy.data.actions.remove(a)
        a = bpy.data.actions.new(s.nama); a.use_fake_user = True; rig.animation_data.action = a
        for (t, ax), K in s.K.items():
            b = rig.pose.bones['hip' if t == 'off' else t]; path = 'location' if t == 'off' else 'rotation_euler'
            for r in ((-1, 0, 1) if s.sik else (0,)):
                for p, v in K: q = getattr(b, path); q[ax] = v; b.keyframe_insert(path, index=ax, frame=(p + r) * s.n)
        bag = anim_utils.action_get_channelbag_for_slot(a, rig.animation_data.action_slot)
        for f in bag.fcurves:
            for q in f.keyframe_points: q.interpolation = 'BEZIER'; q.handle_left_type = q.handle_right_type = 'AUTO_CLAMPED' if not s.sik else 'AUTO'
            f.update()
        s.f = {(f.data_path, f.array_index): f for f in bag.fcurves}; s.a = a; return s
    def nilai(s, t, ax, fr):
        f = s.f.get(('pose.bones["%s"].%s' % (('hip', 'location') if t == 'off' else (t, 'rotation_euler')), ax)); return f.evaluate(fr) if f else 0.
    def contoh(s, N=32):
        M = N if s.sik else N - 1; return [[round(s.nilai(t, ax, i / M * s.n), 3) for t in ['off'] + EKSPOR for ax in range(3)] for i in range(N)]
    def kaki(s, rig, fn):
        """kaki dihitung dari telapak (rumusnya sama dengan game), dibakar jadi kunci per frame"""
        L1, L2 = HY - KY, KY - AY
        for fr in range(s.n + 1):
            for N, m, d in (('L', 1, 0.), ('R', -1, .5)):
                z, y, pt = fn((fr / s.n + d) % 1); dy = HY + s.nilai('off', 1, fr) - y; r = min(math.hypot(z, dy), L1 + L2 - .0015); f = math.atan2(z, dy); a = math.acos(max(-1, min(1, (L1 * L1 + r * r - L2 * L2) / (2 * L1 * r)))); k = math.pi - math.acos(max(-1, min(1, (L1 * L1 + L2 * L2 - r * r) / (2 * L1 * L2)))); tl = s.nilai('hip', 0, fr)
                for b, v in (('th', -(f + a) - tl), ('sh', k), ('ft', pt + f + a - k)): q = rig.pose.bones[b + N]; q.rotation_euler = (v, 0, 0); q.keyframe_insert('rotation_euler', frame=fr)
def langkah(run, lang):
    du = .62 + (.34 - .62) * run; E = min(lang * du / 2, .285)
    def fn(u):
        if u < du: q = u / du; z = E * (1 - 2 * q); y = 0; p = -.32 * (1 - run * .7) * max(0, 1 - q / .2) + .75 * max(0, (q - .55) / .45) ** 1.5
        else: q = (u - du) / (1 - du); v = -2 * E * (1 - du) / du * .8; z = -E * (2 * q ** 3 - 3 * q * q + 1) + v * (q ** 3 - 2 * q * q + q) + E * (3 * q * q - 2 * q ** 3) + v * (q ** 3 - q * q); y = math.sin(q ** .78 * math.pi) ** 1.15 * (.045 + .125 * run); p = float(lerp(.75 + run * .5, -.32 * (1 - run * .7), smooth(.05, .85, q)))
        return z, y + AY + (.105 * math.sin(p) if p > 0 else .05 * math.sin(-p)), p
    return fn
def semua(rig):
    G = {}
    # jalan: berat turun habis tumit napak, naik pas kaki lewat, tangan nyusul telat
    g = Gerak('Jalan', 34); G['jalan'] = g
    g.lengan('ua', 'x', (.04, .44), (.18, .34), (.52, -.4), (.64, -.46), (.78, -.24)).lengan('ua', 'z', (.0, .15), (.25, .2), (.55, .11), (.75, .19)).lengan('ua', 'y', (.05, .02), (.55, -.2)).lengan('fa', 'x', (.1, -.2), (.34, -.3), (.62, -.68), (.84, -.42)).lengan('ha', 'x', (.14, .16), (.36, .24), (.64, -.16), (.88, -.2)).lengan('ha', 'z', (.2, .08), (.7, -.06))
    g.ganda('hip', 'y', (0., -.15), (.25, 0.)).ganda('hip', 'z', (.02, -.012), (.16, .062), (.34, .045)).ganda('hip', 'x', (.1, .035), (.35, .008)).ganda('spine', 'y', (.03, .08)).ganda('spine', 'z', (.2, -.05)).ganda('spine', 'x', (.12, .035), (.38, .01)).ganda('chest', 'y', (.05, .22)).ganda('chest', 'z', (.24, -.045)).ganda('chest', 'x', (.16, .02), (.42, -.012))
    g.ganda('neck', 'y', (.05, -.07)).ganda('head', 'y', (.07, -.085)).ganda('head', 'x', (.17, .018), (.42, -.028)).ganda('head', 'z', (.28, .035)).ganda('off', 'y', (.1, -.026), (.34, .008)).ganda('off', 'x', (.27, .02)).ganda('tail', 'x', (.02, .1), (.27, -.03)).ganda('tail', 'z', (.35, .15))
    # lari: condong, siku ditekuk, bahu muter lawan pinggul, badan mental
    g = Gerak('Lari', 22); G['lari'] = g
    g.lengan('ua', 'x', (.04, .7), (.16, .5), (.5, -.82), (.6, -.86), (.78, -.2)).lengan('ua', 'z', (0., .26), (.5, .16)).lengan('ua', 'y', (.04, .12), (.55, -.38)).lengan('fa', 'x', (.06, -1.2), (.3, -1.38), (.58, -1.58), (.82, -1.38)).lengan('ha', 'x', (.1, -.1), (.6, -.3)).lengan('ha', 'z', (.1, .1), (.6, -.08))
    g.ganda('hip', 'y', (0., -.22)).ganda('hip', 'z', (.14, .06), (.36, -.01)).ganda('hip', 'x', (.1, .11), (.36, .06)).ganda('spine', 'y', (.03, .14)).ganda('spine', 'z', (.15, -.05)).ganda('spine', 'x', (.12, .11), (.38, .05)).ganda('chest', 'y', (.05, .36)).ganda('chest', 'x', (.15, .08), (.4, .02)).ganda('chest', 'z', (.18, -.04))
    g.ganda('neck', 'y', (.05, -.13)).ganda('neck', 'x', (.14, -.08), (.4, -.05)).ganda('head', 'y', (.07, -.15)).ganda('head', 'x', (.18, -.1), (.44, -.17)).ganda('head', 'z', (.2, .03)).ganda('off', 'y', (.14, -.072), (.42, .012)).ganda('off', 'x', (.17, .01)).ganda('tail', 'x', (.02, .5), (.26, .18)).ganda('tail', 'z', (.3, .24))
    # diam: napas, pindah tumpuan, bahu turun naik, kepala lihat-lihat; 6 detik
    g = Gerak('Diam', 180); G['diam'] = g; nap = lambda b, a, f=0: [(f + i / 3 + d, b + a * k) for i in range(3) for d, k in ((.0, 0), (.13, 1), (.2, .85))]
    g.k('chest', 'x', *nap(-.012, -.04)).k('spine', 'x', *nap(.012, .018)).k('neck', 'x', *nap(.01, .022, .02)).k('off', 'y', *[(.05, -.012), (.25, -.008), (.44, -.02), (.55, -.012), (.75, -.008), (.94, -.02)]).k('off', 'x', (.06, .02), (.42, .022), (.56, -.02), (.92, -.022)).k('hip', 'z', (.07, .04), (.42, .042), (.57, -.04), (.92, -.042)).k('hip', 'y', (.1, -.05), (.4, -.04), (.6, .05), (.9, .04)).k('spine', 'z', (.09, -.045), (.43, -.05), (.59, .045), (.93, .05)).k('chest', 'z', (.1, -.022), (.6, .022)).k('chest', 'y', (.12, .04), (.6, -.04))
    g.k('head', 'y', (.0, .0), (.1, .22), (.24, .24), (.33, .02), (.52, -.03), (.62, -.24), (.8, -.2), (.9, .0)).k('head', 'x', (.0, .0), (.07, .05), (.13, -.02), (.3, .0), (.57, .055), (.65, -.03), (.85, .01)).k('head', 'z', (.12, .05), (.35, -.02), (.63, -.05), (.88, .02)).k('tail', 'z', (.2, .05), (.7, -.05))
    for S, m in (('L', 1), ('R', -1)): d = 0 if m > 0 else .04; g.k('ua' + S, 'x', *[(p + d, .02 + v) for p, v in ((.1, .05), (.35, .0), (.6, -.03), (.85, .04))]).k('ua' + S, 'z', *[(p, m * v) for p, v in nap(.115, .028, .02)]).k('ua' + S, 'y', (.2, m * .1), (.7, m * .14)).k('fa' + S, 'x', *[(p + d, v) for p, v in ((.15, -.3), (.45, -.24), (.65, -.36), (.9, -.27))]).k('ha' + S, 'x', (.2 + d, -.08), (.55 + d, .06), (.8 + d, -.1)).k('ha' + S, 'z', (.3, m * .06), (.8, 0.))
    # lempar: ancang-ancang ke belakang, badan muter duluan, lengan dan pergelangan nyusul
    g = Gerak('Lempar', 24, False); G['lempar'] = g
    for t, ax, *K in (('uaR', 'x', (0, -2.5), (.14, -2.72), (.42, -1.05), (.58, -.8), (1, -1.0)), ('uaR', 'z', (0, -.32), (.4, -.06), (1, -.12)), ('faR', 'x', (0, -1.45), (.18, -1.72), (.46, -.12), (.62, -.16), (1, -.62)), ('haR', 'x', (0, .3), (.26, .55), (.5, -.5), (.7, -.3), (1, -.08)), ('uaL', 'x', (0, -.82), (.16, -.95), (.45, -.3), (1, -.62)), ('uaL', 'z', (0, .05), (.45, .3), (1, -.1)), ('faL', 'x', (0, -1.15), (.45, -.8), (1, -1.05)), ('haL', 'x', (0, -.1), (.5, .2), (1, 0)),
                      ('hip', 'y', (0, -.16), (.1, -.2), (.34, .2), (1, .05)), ('hip', 'x', (0, -.03), (.36, .1), (1, .03)), ('spine', 'x', (0, -.2), (.13, -.27), (.42, .3), (.6, .24), (1, .07)), ('spine', 'y', (0, -.22), (.12, -.28), (.4, .22), (1, .05)), ('chest', 'x', (0, -.08), (.15, -.12), (.44, .14), (1, .03)), ('chest', 'y', (0, -.2), (.14, -.26), (.43, .28), (1, .05)), ('neck', 'x', (0, .08), (.42, -.14), (1, 0)), ('head', 'x', (0, .14), (.15, .18), (.44, -.18), (1, .02)), ('head', 'y', (0, .5), (.14, .58), (.43, -.55), (1, -.1)), ('off', 'y', (0, -.02), (.12, -.03), (.4, -.05), (1, -.015)), ('off', 'z', (0, -.035), (.12, -.045), (.42, .07), (1, .02)), ('tail', 'x', (0, 0), (.2, -.3), (.5, .4), (1, 0))): g.k(t, ax, *K)
    # gulung: satu putaran engkol; tangan kiri melingkar, badan ikut goyang
    g = Gerak('Gulung', 24); G['gulung'] = g; cr = lambda b, a, f: [(i / 8, b + a * math.sin(i / 8 * TAU + f)) for i in range(8)]
    g.k('uaL', 'x', *cr(-.74, .15, 0)).k('uaL', 'z', *cr(-.3, .07, 1.3)).k('uaL', 'y', *cr(-.38, .06, .6)).k('faL', 'x', *cr(-1.3, .26, 1.57)).k('haL', 'x', *cr(-.1, .3, 2.6)).k('haL', 'z', *cr(0, .16, 1)).k('uaR', 'x', *cr(-.72, .025, 2)).k('uaR', 'z', (0, -.08)).k('faR', 'x', *cr(-1.15, .03, 2.6)).k('haR', 'x', *cr(-.06, .03, 0)).k('chest', 'y', *cr(.02, .03, .4)).k('chest', 'z', *cr(-.02, .018, 1.2)).k('spine', 'x', *cr(-.08, .012, 0)).k('head', 'x', *cr(.06, .015, 2)).k('head', 'z', *cr(.03, .012, 1)).k('off', 'y', *cr(-.02, .003, 1))
    for g in G.values(): g.pasang(rig)
    for k, r, l in (('jalan', 0, 1.02), ('lari', 1, 1.75)): rig.animation_data.action = G[k].a; G[k].kaki(rig, langkah(r, l))
    return G
def tulis(G, path):
    j = {k: g.contoh({'diam': 60, 'jalan': 32, 'lari': 32}.get(k, 24)) for k, g in G.items()}
    open(path, 'w').write('// Gerakan dari Blender (blender/gerak.py): tiap baris geser pinggul lalu putaran ' + ', '.join(EKSPOR) + '.\nexport const GERAK = ' + json.dumps(j, separators=(',', ':')) + ';\n'); return {k: len(v) for k, v in j.items()}
def pemain():
    """rakit pemain utama lengkap dengan rangka di tengah layar, terus jalanin gerakannya"""
    import ekspor as E
    rig = rangka(); L = []
    for j, k in (('kepala', 'm'), ('rambut', 'spiky'), ('atasan', 'hoodie'), ('bawahan', 'pants'), ('sepatu', 'sneaker'), ('lain', 'tangan'), ('lain', 'leher')): L += E.satu(j, k, 1.25)
    for l in L:
        if len(l) > 3: bpy.data.objects.remove(l[3])
    kulit(rig, [l[:3] for l in L]); G = semua(rig); r = tulis(G, os.path.join(E.SINI, 'gerak-data.js')); s = bpy.context.scene; rig.animation_data.action = G['jalan'].a; s.frame_start, s.frame_end = 0, 33; return r
