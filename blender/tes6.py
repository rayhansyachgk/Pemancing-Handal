import sys, os, time, pickle; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
import ikan as I; E = sys.modules['ekspor']
import numpy as np
E.GUDANG.update(pickle.load(open('/tmp/gudang.pkl', 'rb'))); simpan = []
for i, (j, k, t) in enumerate(I.DAFTAR_IKAN):
    L = I.satu_ikan(j, k); print(E.simpan(j + '_' + k, L, t, .03 if j != 'alat' else .015))
    for l in L: o = l[0]; s = 1 if j != 'alat' else 4 if k != 'ruas_bambu' else .3; o.scale = (s,) * 3; o.rotation_euler = (0, 0, 1.15 if j != 'alat' else .5); o.location = ((i % 5) * 1.15, 0, -(i // 5) * .85)
pickle.dump(E.GUDANG, open('/tmp/gudang.pkl', 'wb')); print(E.bungkus(os.path.join(E.SINI, '../js/orang-data.js')))
E.studio(700, 16); d = bpy.data.objects; d['Kunci'].location = (0, -5, 4); d['Kunci'].data.energy = 400; d['Kunci'].data.size = 4; d['Isi'].location = (4, -5, 1); d['Isi'].data.energy = 120
E.foto('/tmp/k1.png', (2.3, -12, .4), (2.3, 0, -1.25), 68, (1700, 1050))
