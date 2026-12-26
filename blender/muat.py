"""Dipanggil dari MCP for Blender: muat ulang modul lalu jalankan satu tahap di scene Pemancing Handal."""
import bpy, sys, importlib, time
P = r'C:\Users\rayhansyach\Claude\pemancing-handal-blender'
if P not in sys.path: sys.path.insert(0, P)
import pahat, kepala, orang1, badan, ekspor, ikan, pabrik, gerak
SIMPANAN = dict(ekspor.GUDANG)
for m in (pahat, kepala, orang1, badan, ekspor, ikan, pabrik, gerak): importlib.reload(m)
ekspor.GUDANG.update(SIMPANAN or ekspor.buka_gudang())
bpy.context.window.scene = bpy.data.scenes['Pemancing Handal']
def arahkan(ke=(0, 0, .7), jarak=3.2, putar=.4, naik=1.45):
    from mathutils import Euler
    for w in bpy.context.window_manager.windows:
        for a in w.screen.areas:
            if a.type == 'VIEW_3D':
                sp = a.spaces.active; sp.shading.type = 'MATERIAL'; sp.overlay.show_extras = False; sp.overlay.show_outline_selected = False; r = sp.region_3d; r.view_perspective = 'PERSP'; r.view_location = ke; r.view_distance = jarak; r.view_rotation = Euler((naik, 0, putar)).to_quaternion(); a.tag_redraw()
