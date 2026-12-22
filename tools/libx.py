import sys;sys.path.insert(0,'/tmp/w/b')
import bpy;bpy.ops.wm.read_factory_settings(use_empty=True)
from items import *
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=48;s.render.bake.target='VERTEX_COLORS'
o=build(s.collection);w=bpy.data.worlds.new('w');s.world=w;w.light_settings.distance=.6
hang={'lantern','globes','moroc','track','spot','pend','crystal','sconce','gls_hang'}
g=B();g.quad((-5,-5,-.001),(5,-5,-.001),(5,5,-.001),(-5,5,-.001),'plaster');gr=g.obj('gr',s.collection)
for q in o.values(): q.hide_render=True
for k,q in o.items():
    q.hide_render=False;gr.hide_render=k in hang
    q.data.color_attributes.new('Col','BYTE_COLOR','CORNER' if 0 else 'POINT');q.data.color_attributes.active_color_index=0
    bpy.ops.object.select_all(action='DESELECT');q.select_set(True);bpy.context.view_layer.objects.active=q;bpy.ops.object.bake(type='AO');q.hide_render=True
bpy.ops.object.select_all(action='SELECT');gr.select_set(False)
bpy.ops.export_scene.gltf(filepath='/tmp/w/b/out/lib.glb',use_selection=True,export_format='GLB',export_materials='EXPORT',export_image_format='NONE',export_normals=True,export_texcoords=True,export_animations=False,export_vertex_color='ACTIVE',export_all_vertex_colors=False)
json.dump({k:dict(tex=v[0],c=v[1],r=v[2],m=v[3],n=v[5],ns=v[6],**v[7]) for k,v in MAT.items()},open('/tmp/w/b/out/mats.json','w'))
