import sys,os,time;sys.path.insert(0,'/tmp/w/b')
from scene import *
import numpy as np
hid=sys.argv[1];mode=sys.argv[2];RES=int(sys.argv[3]);SPP=int(sys.argv[4]);TH=int(sys.argv[5]);O='/tmp/w/b/out/';os.makedirs(O,exist_ok=True)
t0=time.time();s,h,sh,fu=setup(hid);me=sh.data
import bmesh
def split(cond,name):
    n=me.copy();bm=bmesh.new();bm.from_mesh(n);bmesh.ops.delete(bm,geom=[f for f in bm.faces if not cond(n.materials[f.material_index].name)],context='FACES');bm.to_mesh(n);bm.free();o=bpy.data.objects.new(name,n);s.collection.objects.link(o);return o
sk=lambda n:n.endswith('@g')
gl=split(sk,'glass');ob=split(lambda n:not sk(n),'room');bpy.data.objects.remove(sh);gl.hide_render=True
m=ob.data;m.uv_layers.new(name='LM');m.uv_layers['LM'].active=True
bpy.context.view_layer.objects.active=ob;ob.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0012,area_weight=0,correct_aspect=True,scale_to_bounds=False)
bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.uv.pack_islands(margin=.0012,rotate=True)
bpy.ops.object.mode_set(mode='OBJECT')
print('uv',time.time()-t0,flush=True)
if 1:
    for o in (ob,gl):
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True)
        bpy.ops.export_scene.gltf(filepath=O+f'{hid}_{o.name}X.glb',use_selection=True,export_format='GLB',export_materials='EXPORT',export_image_format='NONE',export_yup=True,export_normals=True,export_texcoords=True,export_animations=False)
    json.dump(dict(id=hid,H=h.H,items=h.items,tables=h.tables,block=h.block,fire=h.fire,cam=h.cam,terr=getattr(h,'terr',False),side=getattr(h,'side',False)),open(O+hid+'.json','w'))
