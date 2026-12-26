"""Bangun semua bagian di scene Pemancing Handal, satu per detak timer supaya kelihatan muncul di layar."""
import bpy, os, time, traceback, ekspor as E, ikan as I
ANTRI, LOG = [], []
def pajang(j, k, L, i):
    KOL = dict(kepala=0, rambut=1, atasan=2, bawahan=3, sepatu=4, lain=5, ikan=6, ekor=7, alat=8); b = KOL[j]
    for l in L:
        o = l[0]
        if len(l) > 3: bpy.data.objects.remove(l[3])
        E.ubah(o, 'DECIMATE', ratio=.3) if len(o.data.vertices) > 9000 else None
        if b > 5: k_ = 3 if b == 8 and k != 'ruas_bambu' else .3 if b == 8 else 1; o.scale = (k_,) * 3; o.rotation_euler = (0, 0, 1.2 if b < 8 else .5); o.location = (-2.2 - (i % 4) * 1.2, 0, {6: 3.0, 7: .95, 8: .3}[b] - i // 4 * .75)
        else: o.location = (1.2 + i * .75, b * .5, {0: 3.2, 1: 2.4, 2: .9, 3: .5, 4: -.1, 5: -1.2}[b])
        o.name = f'{j}_{k}_{o.name}'
def mulai(pilih=None, path='orang-data.js'):
    s = bpy.data.scenes['Pemancing Handal']; bpy.context.window.scene = s
    if not pilih:
        for o in [o for o in s.objects if o.type == 'MESH']: bpy.data.objects.remove(o)
    n = {}; ANTRI[:] = []; LOG[:] = []
    for j, k, t in E.DAFTAR + I.DAFTAR_IKAN: n[j] = n.get(j, -1) + 1; (not pilih or j + '_' + k in pilih) and ANTRI.append((j, k, t, n[j]))
    def detak():
        if not ANTRI: E.simpan_gudang(); LOG.append(('SELESAI', E.bungkus(os.path.join(E.SINI, path)))); return None
        j, k, t, i = ANTRI.pop(0); t0 = time.time()
        try: L = I.satu_ikan(j, k) if j in ('ikan', 'ekor', 'alat') else E.satu(j, k, 1.); r = E.simpan(j + '_' + k, L, t, .015 if j == 'alat' else .03 if j in ('ikan', 'ekor') else .05); pajang(j, k, L, i); LOG.append((r, round(time.time() - t0, 1)))
        except Exception: LOG.append((j, k, traceback.format_exc()[-500:]))
        return .15
    bpy.app.timers.register(detak, first_interval=.3); return len(ANTRI)
