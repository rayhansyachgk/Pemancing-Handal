import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from badan import *
t0 = time.time(); X = 0
A = [('tee', 'short'), ('jinbei', 'wide'), ('happi', 'short'), ('vest', 'pants'), ('hoodie', 'pants'), ('puffer', 'skirt'), ('jacket', 'long'), ('suit', 'pants'), ('labcoat', 'pants'), ('jersey', 'short'), ('overalltop', 'overall')]
for i, (a, b) in enumerate(A):
    L = baju(a, .0045) + (rok(b) if b in ('skirt', 'long') else celana(b, .0045)); 
    if a in ('tee', 'jinbei', 'happi', 'vest'): L += lengan_kulit(.005)
    if b in ('short', 'skirt', 'long'): L += kaki_kulit(.005)
    for o, w in L: o.location = ((i % 6) * .78, 0, -(i // 6) * 1.05); o.name = f'{i}_{o.name}'
print(time.time() - t0); studio(700, 16)
s = bpy.context.scene; bpy.data.objects['Kunci'].location = (0, -5, 4); bpy.data.objects['Kunci'].data.energy = 400; bpy.data.objects['Kunci'].data.size = 4; bpy.data.objects['Isi'].location = (4, -5, 1); bpy.data.objects['Isi'].data.energy = 120
foto('/tmp/k1.png', (1.95, -9, .3), (1.95, 0, .05), 68, (1700, 800))
