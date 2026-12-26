"""Ringankan tiap bagian, hitung bayangan sudut, lalu bungkus jadi satu modul JS buat game."""
import os, json, base64, struct
from orang1 import *; from badan import *
from mathutils import kdtree, bvhtree
SINI = os.path.dirname(os.path.abspath(__file__)); GUDANG = {}

# gudang disimpan ke file, jadi revisi berikutnya cukup bangun ulang bagian yang berubah
def simpan_gudang():
    import pickle
    with open(os.path.join(SINI, 'gudang.pkl'), 'wb') as f: pickle.dump(GUDANG, f)
def buka_gudang():
    import pickle
    p = os.path.join(SINI, 'gudang.pkl')
    if not os.path.exists(p): return {}
    with open(p, 'rb') as f: return pickle.load(f)
TANDA = dict(badan=0, kaki=1, rok=2, celemek=3, kepala=4, mata=5, mulut=6, alis=7, ekor=8, tangan=9, sepatu=10, leher=11, rahang=12)

def segitiga(o):
    m = o.data; m.calc_loop_triangles(); a = np.empty(len(m.loop_triangles) * 3, int); m.loop_triangles.foreach_get('vertices', a); return a.reshape(-1, 3)
def peran(o):
    a = np.empty(len(o.data.vertices) * 4); o.data.color_attributes['Peran'].data.foreach_get('color', a); return a.reshape(-1, 4)
def ringan(o, target):
    q = o.copy(); q.data = o.data.copy(); bpy.context.scene.collection.objects.link(q); n = len(segitiga(q))
    if n > target: ubah(q, 'DECIMATE', ratio=max(.004, target / n), use_collapse_triangulate=True)
    p, t = titik(q), segitiga(q); d = q.data; bpy.data.objects.remove(q); bpy.data.meshes.remove(d); return p, t
ARAH = np.array([[math.cos(i * 2.39996) * math.sqrt(1 - ((i + .5) / 14) ** 2), math.sin(i * 2.39996) * math.sqrt(1 - ((i + .5) / 14) ** 2), (i + .5) / 14] for i in range(14)])
def sudut_gelap(P, N, T, jauh=.05):
    b = bvhtree.BVHTree.FromPolygons(P.tolist(), T.tolist()); A = np.ones(len(P))
    for i, (p, n) in enumerate(zip(P, N)):
        u = np.cross(n, [0, 1, 0] if abs(n[1]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u) + 1e-9; v = np.cross(n, u); s = 0; o = p + n * .0025
        for d in ARAH:
            h = b.ray_cast(Vector(o), Vector(u * d[0] + v * d[1] + n * d[2]), jauh)
            if h[0] is not None: s += 1 - h[3] / jauh
        A[i] = 1 - .62 * s / len(ARAH)
    return A
def simpan(nama, L, target, ao=.05):
    """L: [(objek, tanda, bobot per titik atau None)]; target: jumlah segitiga dekat dan jauh"""
    out = []; L0 = L
    for v, tg in enumerate(target):
        L = [(l[3],) + tuple(l[1:3]) if v and len(l) > 3 else l for l in L0]; T0 = np.array([len(segitiga(l[0])) for l in L]); w = T0 ** .6; w[[l[0].name.startswith('Mata') for l in L]] = 1e6
        mt = w > 1e5; w = np.where(mt, 0, w); jt = np.where(mt, T0, np.minimum(np.maximum((tg - T0[mt].sum()) * w / w.sum(), 24), T0)); jt = np.minimum(jt * max(1, (tg - jt[jt >= T0].sum()) / max(1, jt[jt < T0].sum())), T0)
        Ps, Ns, Ts, Cs, Gs = [], [], [], [], []; off = 0
        for l, j in zip(L, jt):
            o, tanda, bb = (list(l) + [None])[:3]; j = len(segitiga(o)) if o.name.startswith('Mata') else j; p, t = ringan(o, int(j)); hp, hn, hc = titik(o), normal(o), peran(o); k = kdtree.KDTree(len(hp))
            for i, v in enumerate(hp): k.insert(v, i)
            k.balance(); ix = np.array([k.find(v)[1] for v in p]); n, c = hn[ix], hc[ix]
            fn = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
            if (fn * n[t[:, 0]]).sum() < 0: t = t[:, ::-1]
            Ps.append(p); Ns.append(n); Ts.append(t + off); Cs.append(c); Gs.append(np.stack([np.full(len(p), TANDA[tanda]), 255 * (bb[ix] if bb is not None else np.ones(len(p)))], 1)); off += len(p)
        P, N, T, C, G = map(np.concatenate, (Ps, Ns, Ts, Cs, Gs)); A = sudut_gelap(P, N, T, ao); mata_ = np.isin(C[:, 3], (8, 9)); A[mata_] = 1; A = np.where(np.isin(C[:, 0], (0, 1)), 1 - (1 - A) * .5, A)
        C[:, 1] *= A; ix = T.reshape(-1); assert len(P) < 65536
        out.append(struct.pack('<II', len(P), len(T)) + np.round(clamp(P, -1.6, 1.6) * 20000).astype('<i2').tobytes() + b'\0' * (len(P) * 6 % 4) + np.round(N * 127).astype('i1').tobytes()
                   + np.round(clamp(C[:, 1], 0, 2) * 127).astype('u1').tobytes() + np.round(clamp(C[:, 2]) * 255).astype('u1').tobytes() + C[:, 0].astype('u1').tobytes() + C[:, 3].astype('u1').tobytes() + G[:, 0].astype('u1').tobytes() + G[:, 1].astype('u1').tobytes() + b'\0' * (len(P) * 9 % 2) + ix.astype('<u2').tobytes())
        out.append((len(P), len(T)))
    GUDANG[nama] = out[0::2]; return nama, out[1::2]

def satu(jenis, k, h=1.):
    """bangun satu bagian; balikin daftar objek buat disimpan"""
    if jenis == 'kepala': o, W = tahap_kepala(k, .0032 * h); return [(o, 'rahang', W['mulut'])] + tahap_muka(k)
    if jenis == 'rambut': return tahap_rambut(.0036 * h) if k == 'spiky' else gaya(k, .0036 * h)
    if jenis == 'atasan': return [(o, 'badan') for o, _ in baju(k, .0032 * h)]
    if jenis == 'bawahan': return rok(k) if k in ('skirt', 'long') else celana(k, .0032 * h)
    if jenis == 'sepatu': return [(o, 'sepatu') for s in (1, -1) for o in (sepatu(s, h=.0026 * h) if k == 'sneaker' else sepatu_lain(s, k, .0028 * h))]
    return {'tangan': lambda: [(tangan(s, .0021 * h), 'tangan') for s in (1, -1)], 'lengan': lambda: lengan_kulit(.0036 * h), 'kaki': lambda: kaki_kulit(.0036 * h), 'leher': lambda: [(leher(.004 * h), 'leher')], 'celemek': lambda: celemek(.0034 * h), 'kacamata': lambda: [(o, 'kepala') for o in kacamata()], 'janggut': lambda: [(janggut(), 'kepala')]}[k]()
DAFTAR = [('kepala', k, (3900, 1750)) for k in 'mfko'] + [('rambut', k, (3000, 1050)) for k in ('spiky', 'pendek', 'belah', 'cepak', 'ikal', 'ponytail', 'bob', 'panjang', 'twintail', 'bun')] \
    + [('atasan', k, (2700, 900)) for k in ('tee', 'jinbei', 'happi', 'vest', 'hoodie', 'puffer', 'jacket', 'suit', 'labcoat', 'jersey', 'overalltop')] + [('bawahan', k, (1500, 520)) for k in ('short', 'pants', 'overall', 'wide', 'skirt', 'long')] \
    + [('sepatu', k, (2400, 620)) for k in ('sneaker', 'boots', 'sandal', 'geta')] + [('lain', k, t) for k, t in (('tangan', (1500, 440)), ('lengan', (560, 200)), ('kaki', (560, 240)), ('leher', (160, 80)), ('celemek', (900, 360)), ('kacamata', (900, 420)), ('janggut', (900, 360)))]
def bungkus(path):
    N = list(PERAN); kep = {}; buf = b''
    for n, l in GUDANG.items():
        kep[n] = []
        for b in l: kep[n].append(len(buf)); buf += b + b'\0' * (-len(b) % 4)
    open(path, 'w').write('// Dibuat otomatis dari Blender lewat blender/ekspor.py. Jangan diedit tangan.\nexport const PERAN = ' + json.dumps(N) + ';\nexport const LETAK = ' + json.dumps(kep) + ';\nexport const ISI = "' + base64.b64encode(buf).decode() + '";\n'); return len(buf)
