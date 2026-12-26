import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from orang1 import *; from badan import *
t0 = time.time(); S = ['spiky', 'pendek', 'belah', 'cepak', 'ikal', 'ponytail', 'bob', 'panjang', 'twintail', 'bun', 'botak']; T = 'mmkmkffffko'
for i, st in enumerate(S):
    t = T[i]; o, W = kepala(t, .0046); L = [(o, 0)] + tahap_muka(t) + ([] if st == 'botak' else tahap_rambut(.005) if st == 'spiky' else gaya(st, .005)) + ([(janggut(), 0)] if t == 'o' else [])
    for q, w in L: q.location = ((i % 6) * .62, 0, -(i // 6) * .85)
for j, k in enumerate(('boots', 'sandal', 'geta')):
    for s in (1, -1):
        for o in sepatu_lain(s, k, .0035): o.location = (3.1 + .0, 0, -.85 + .25 - j * .27)
print(time.time() - t0); studio(700, 16)
bpy.data.objects['Kunci'].location = (0, -5, 4); bpy.data.objects['Kunci'].data.energy = 400; bpy.data.objects['Kunci'].data.size = 4; bpy.data.objects['Isi'].location = (4, -5, 1); bpy.data.objects['Isi'].data.energy = 120
foto('/tmp/k1.png', (1.9, -9, .1), (1.55, 0, -.45), 80, (1700, 850))
