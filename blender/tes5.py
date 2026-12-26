import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from gerak import *; import ekspor as E
rig = rangka(); L = []
for j, k in (('kepala', 'm'), ('rambut', 'spiky'), ('atasan', 'hoodie'), ('bawahan', 'pants'), ('sepatu', 'sneaker'), ('lain', 'tangan'), ('lain', 'leher')): L += E.satu(j, k, 1.8)
for l in L:
    if len(l) > 3: bpy.data.objects.remove(l[3])
kulit(rig, [l[:3] for l in L]); G = semua(rig); print(tulis(G, os.path.join(E.SINI, '../js/gerak-data.js')))
studio(500, 6); s = bpy.context.scene; n = 0
for k, F in (('jalan', (0, 4, 9, 13, 17)), ('lari', (0, 3, 6, 9, 11)), ('lempar', (0, 4, 9, 13, 24))):
    rig.animation_data.action = G[k].a
    for f in F: s.frame_set(f); foto(f'/tmp/a{n:02d}.png', (3.2, -3.4, 1.1), (0, 0, .7), 95, (300, 420)); n += 1
