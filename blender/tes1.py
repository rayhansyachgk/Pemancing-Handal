import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from orang1 import *; from badan import *
tahap_kepala(); tahap_muka(); tahap_rambut(.0044); kacamata(); naikkan(); hoodie(.004); jeans(.004); leher()
for s in (1, -1): tangan(s, .0028); sepatu(s)
# proporsi anak: kepala besar, kaki pendek
for o in bpy.context.scene.objects:
    if o.type == 'MESH':
        p = titik(o)
        if o.location.z > 0: p *= 1.17; o.location.z = HC - .075 + .02
        else: y = p[:, 1]; p[:, 1] = np.where(y < .1, y, np.where(y < .5, .1 + (y - .1) * .82, y - .072))
        taruh(o, p)
studio(700, 40); foto('/tmp/k1.png', (0, -5.2, 1.0), (0, 0, .7), 105, (760, 960)); foto('/tmp/k2.png', (2.3, -4.6, 1.2), (0, 0, .7), 105, (760, 960)); foto('/tmp/k3.png', (.3, -3.2, 1.15), (0, 0, 1.1), 150, (960, 960))
