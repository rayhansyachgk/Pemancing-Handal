import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
import ekspor as E
t0 = time.time(); pilih = sys.argv[1:]
import pickle; F = '/tmp/gudang.pkl'
if pilih: E.GUDANG.update(pickle.load(open(F, 'rb')))
for j, k, t in E.DAFTAR:
    if pilih and not any((j + '_' + k).startswith(q) for q in pilih): continue
    L = E.satu(j, k, 1.45); print(E.simpan(j + '_' + k, L, t), len(L), round(time.time() - t0, 1)); [E.bpy.data.objects.remove(o) for o in list(E.bpy.data.objects)]
print(E.bungkus(os.path.join(E.SINI, '../js/orang-data.js')))
pickle.dump(E.GUDANG, open(F, 'wb'))
