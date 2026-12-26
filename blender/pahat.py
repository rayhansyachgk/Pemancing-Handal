"""Alat pahat dasar buat Blender 5.3. Koordinat rancangan sama dengan game: x = kiri badan, y = atas, z = depan.
Bentuk ditulis sebagai fungsi jarak (numpy), dijadikan mesh, lalu dirapikan, dipasangi warna, UV, dan bobot tulang."""
import bpy, math, numpy as np
from mathutils import Vector

TAU = math.tau
clamp = lambda v, a=0., b=1.: np.minimum(b, np.maximum(a, v))
def smooth(a, b, x): t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t)
lerp = lambda a, b, t: a + (b - a) * t
ln = lambda *v: np.sqrt(sum(q * q for q in v))
def smin(a, b, k): h = clamp(.5 + .5 * (b - a) / k); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(x, y, z, a, b, c): k0 = ln(x / a, y / b, z / c); k1 = ln(x / a ** 2, y / b ** 2, z / c ** 2); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def box(x, y, z, a, b, c, r): qx, qy, qz = np.abs(x) - a + r, np.abs(y) - b + r, np.abs(z) - c + r; return ln(np.maximum(qx, 0), np.maximum(qy, 0), np.maximum(qz, 0)) + np.minimum(np.maximum(qx, np.maximum(qy, qz)), 0) - r
def cap(x, y, z, A, B, ra, rb):
    bx, by, bz = B[0] - A[0], B[1] - A[1], B[2] - A[2]; px, py, pz = x - A[0], y - A[1], z - A[2]; h = clamp((px * bx + py * by + pz * bz) / max(bx * bx + by * by + bz * bz, 1e-9)); return ln(px - bx * h, py - by * h, pz - bz * h) - lerp(ra, rb, h)

def h3(i, j, k, s): q = np.sin(i * 127.1 + j * 311.7 + k * 74.7 + s * 19.19) * 43758.5453; return q - np.floor(q)
def noise(x, y, z, s=0):
    i, j, k = np.floor(x), np.floor(y), np.floor(z); u, v, w = x - i, y - j, z - k; u, v, w = u * u * (3 - 2 * u), v * v * (3 - 2 * v), w * w * (3 - 2 * w); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + h3(i + a, j + b, k + c, s) * (u if a else 1 - u) * (v if b else 1 - v) * (w if c else 1 - w)
    return r * 2 - 1

class Kisi:
    """kisi jarak; tiap bentuk cuma dihitung di kotaknya sendiri supaya cepat"""
    def __init__(s, lo, hi, h):
        s.lo, s.h = np.array(lo, float), h; s.n = np.ceil((np.array(hi, float) - s.lo) / h).astype(int) + 1; s.d = np.full(s.n, .05)
    def ax(s, a, i0, i1): return s.lo[a] + np.arange(i0, i1) * s.h
    def isi(s, f): X, Y, Z = np.meshgrid(*[s.ax(a, 0, s.n[a]) for a in range(3)], indexing='ij'); s.d = np.asarray(f(X, Y, Z), float) * np.ones(s.n); return s
    def tambah(s, f, lo, hi, k=.004, cara='gabung'):
        a = np.maximum(np.floor((np.array(lo) - s.lo) / s.h).astype(int), 0); b = np.minimum(np.ceil((np.array(hi) - s.lo) / s.h).astype(int) + 1, s.n)
        if (b <= a).any(): return s
        X, Y, Z = np.meshgrid(*[s.ax(q, a[q], b[q]) for q in range(3)], indexing='ij'); w = tuple(slice(p, q) for p, q in zip(a, b)); v = f(X, Y, Z)
        s.d[w] = smin(s.d[w], v, k) if cara == 'gabung' else smax(s.d[w], -v, k); return s
    def mesh(s, nama, halus=0):
        d = s.d.copy()
        for q in range(3): d[(slice(None),) * q + (0,)] = .05; d[(slice(None),) * q + (-1,)] = .05
        try:
            import openvdb as vdb
            g = vdb.FloatGrid(1.0); g.copyFromArray(d.astype('f')); p, f = g.convertToQuads(0.); f = f[:, ::-1]
        except ImportError:
            from skimage.measure import marching_cubes
            p, f, _, _ = marching_cubes(d, 0.); f = f[:, ::-1]
        p = np.asarray(p, float) * s.h + s.lo; return buat(nama, p, f, halus)

def buat(nama, p, f, halus=0):
    """p dalam koordinat game"""
    m = bpy.data.meshes.new(nama); q = np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1); m.from_pydata(q.tolist(), [], np.asarray(f).tolist() if not isinstance(f, list) else f); m.update()
    o = bpy.data.objects.new(nama, m); o.data.name = nama; bpy.context.scene.collection.objects.link(o)
    # arah muka keluar
    c = q.mean(0); T = np.array([x[:3] for x in (f if isinstance(f, list) else f.tolist())]); A, B, D = q[T[:, 0]] - c, q[T[:, 1]] - c, q[T[:, 2]] - c; vol = (A * np.cross(B, D)).sum()
    if vol < 0: m.flip_normals()
    if halus: ubah(o, 'LAPLACIANSMOOTH' if halus < 0 else 'SMOOTH', iterations=abs(halus), **({} if halus < 0 else {'factor': .5}))
    m.shade_smooth(); return o

def aktif(o):
    for q in bpy.context.selected_objects: q.select_set(False)
    o.hide_set(False); o.select_set(True); bpy.context.view_layer.objects.active = o
def ubah(o, jenis, **k):
    aktif(o); m = o.modifiers.new('m', jenis)
    for a, b in k.items(): setattr(m, a, b)
    bpy.ops.object.modifier_apply(modifier=m.name); return o
def titik(o):
    n = len(o.data.vertices); a = np.empty(n * 3); o.data.vertices.foreach_get('co', a); a = a.reshape(-1, 3); return np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
def normal(o):
    n = len(o.data.vertices); a = np.empty(n * 3); o.data.vertices.foreach_get('normal', a); a = a.reshape(-1, 3); return np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
def taruh(o, p): o.data.vertices.foreach_set('co', np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1).ravel()); o.data.update()
def rgb(h): h = h.lstrip('#'); c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def warna(o, c, nama='Warna'):
    """c: warna tetap atau array n x 3 (linear)"""
    n = len(o.data.vertices); a = np.ones((n, 4)); a[:, :3] = rgb(c) if isinstance(c, str) else c; t = o.data.color_attributes.get(nama) or o.data.color_attributes.new(nama, 'FLOAT_COLOR', 'POINT'); t.data.foreach_set('color', a.ravel()); return o
def bahan(o, nama, kasar=.6, warna_attr='Warna', sss=0, coat=0, normal_kuat=0):
    m = bpy.data.materials.get(nama) or bpy.data.materials.new(nama); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); out = t.nodes.new('ShaderNodeOutputMaterial'); b = t.nodes.new('ShaderNodeBsdfPrincipled'); a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = warna_attr
    t.links.new(a.outputs[0], b.inputs['Base Color']); t.links.new(b.outputs[0], out.inputs[0]); b.inputs['Roughness'].default_value = kasar; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.02, .008, .005); b.inputs['Subsurface Scale'].default_value = 1
    o.data.materials.clear(); o.data.materials.append(m); return o

def studio(res=700, samples=24):
    """lampu dan kamera buat lihat hasil"""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.render.resolution_x = s.render.resolution_y = res; s.view_settings.view_transform = 'Standard'
    if not s.world or s.world.name != 'Studio': s.world = bpy.data.worlds.new('Studio')
    s.world.use_nodes = True; bg = s.world.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (.78, .85, .95, 1); bg.inputs[1].default_value = .75
    for n, p, e, z, c in (('Kunci', (-1.6, -2.4, 2.9), 85, 1.4, (1, .95, .88)), ('Isi', (2.2, -1.6, 1.5), 22, 2, (.85, .92, 1)), ('Tepi', (1.1, 2.4, 2.5), 90, 1, (1, 1, 1))):
        o = bpy.data.objects.get(n)
        if not o: o = bpy.data.objects.new(n, bpy.data.lights.new(n, 'AREA')); s.collection.objects.link(o)
        o.data.energy = e; o.data.size = z; o.data.color = c; o.location = p; o.rotation_euler = (Vector((0, 0, .8)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
    c = bpy.data.objects.get('Kamera')
    if not c: c = bpy.data.objects.new('Kamera', bpy.data.cameras.new('Kamera')); s.collection.objects.link(c)
    s.camera = c; return c
def foto(path, dari=(0, -4, .9), ke=(0, 0, .7), lensa=85, res=(700, 700)):
    s = bpy.context.scene; c = s.camera; c.data.lens = lensa; c.location = dari; c.rotation_euler = (Vector(ke) - Vector(dari)).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x, s.render.resolution_y = res; s.render.filepath = path; bpy.ops.render.render(write_still=True)

PERAN = dict(kulit=0, bibir=1, rongga=2, gigi=3, lidah=4, rambut=5, alis=6, baju=7, celana=8, karet=9, sepatu=10, bingkai=11, sklera=12, pupil=13, kilau=14, topi=15, aksen=16, celemek=17, putih=18, logam=19, emas=20, gelap=21, lidahsepatu=22, ikan=23, sirip=24, mulutikan=25, satu=26, dua=27, tiga=28)
PALET = dict(kulit=('#f7b795', '#f0553f'), bibir=('#f7b795', '#b8402f'), rongga=('#4a0f14',) * 2, gigi=('#fffaf0',) * 2, lidah=('#e0606a',) * 2, rambut=('#3c2015', '#3c2015'), alis=('#2a1810',) * 2, baju=('#1d3260', '#f2f4f6'), celana=('#232d42', '#8fa3bf'), karet=('#fbf7ee', '#d8452a'), sepatu=('#e8542e', '#2a7f9e'), bingkai=('#1c1a20',) * 2, sklera=('#fbf8f3', '#6b3a1c'), pupil=('#0b0706',) * 2, kilau=('#ffffff',) * 2, topi=('#d8301e', '#ffffff'), aksen=('#c8321e',) * 2, celemek=('#e8e2d0',) * 2, putih=('#f4f6f8',) * 2, logam=('#c8ced6',) * 2, emas=('#e8b93a',) * 2, gelap=('#22242c',) * 2, lidahsepatu=('#f4b13a',) * 2, ikan=('#6f8f9a', '#f2efe2'), sirip=('#d79a52',) * 2, mulutikan=('#7a2c30',) * 2, satu=('#a5432e',) * 2, dua=('#3a2a22',) * 2, tiga=('#e8c36a',) * 2)
def catat(o, peran, terang=1., campur=0., mat=3):
    """simpan peran warna, terang, dan campuran per titik; game yang ngewarnain ulang sesuai orangnya"""
    n = len(o.data.vertices); R = np.full(n, PERAN[peran] if isinstance(peran, str) else 0, float) if not isinstance(peran, np.ndarray) else peran.astype(float); T = np.ones(n) * terang; C = np.ones(n) * campur
    a = o.data.color_attributes.get('Peran') or o.data.color_attributes.new('Peran', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.stack([R, T, C, np.full(n, mat, float)], 1).ravel())
    N = list(PERAN); A = np.array([rgb(PALET[k][0]) for k in N]); B = np.array([rgb(PALET[k][1]) for k in N]); r = R.astype(int); warna(o, (A[r] * (1 - C[:, None]) + B[r] * C[:, None]) * T[:, None]); K = {6: ('Kulit', .5, .12), 7: ('Rambut', .5, 0), 8: ('Mata', .12, 0), 11: ('Keras', .35, 0), 12: ('Denim', .85, 0)}.get(mat, ('Kain', .85, 0)); bahan(o, K[0], K[1], sss=K[2], coat=1 if mat == 8 else 0); return o
