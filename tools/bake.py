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
if mode=='day':
    for o in (ob,gl):
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True)
        bpy.ops.export_scene.gltf(filepath=O+f'{hid}_{o.name}.glb',use_selection=True,export_format='GLB',export_materials='PLACEHOLDER',export_yup=True,export_normals=True,export_texcoords=True,export_animations=False)
    json.dump(dict(id=hid,H=h.H,items=h.items,tables=h.tables,block=h.block,fire=h.fire,cam=h.cam,terr=getattr(h,'terr',False),side=getattr(h,'side',False)),open(O+hid+'.json','w'))
lights(s,h,mode);emis(mode!='day')
for mt in bpy.data.materials:
    b=mt.get('b','')
    if b[:2]=='e_' or b=='onyx': mt.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0 if mode=='day' or b not in('e_arch','onyx','e_white') else .9
im=bpy.data.images.new('lm',RES,RES,alpha=False,float_buffer=True)
def target(o,im):
    for sl in o.material_slots:
        n=sl.material.node_tree.nodes;t=n.get('BK') or n.new('ShaderNodeTexImage');t.name='BK';t.image=im;n.active=t
        for q in n: q.select=(q==t)
target(ob,im)
c=s.cycles;c.samples=SPP;c.use_adaptive_sampling=False;c.max_bounces=5;c.diffuse_bounces=4;c.glossy_bounces=1;c.transparent_max_bounces=6;c.sample_clamp_indirect=4;c.sample_clamp_direct=60;c.caustics_reflective=False;c.caustics_refractive=False;c.blur_glossy=1;s.render.threads_mode='FIXED';s.render.threads=TH
bk=s.render.bake;bk.use_pass_direct=True;bk.use_pass_indirect=True;bk.use_pass_color=False;bk.margin=5;bk.margin_type='EXTEND'
def bake(o):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='DIFFUSE')
bake(ob);a=np.array(im.pixels[:],dtype=np.float32).reshape(RES,RES,4)[::-1,:,:3];np.save(O+f'{hid}_{mode}.npy',a.astype(np.float16));print('lm',time.time()-t0,float(a.mean()),float(np.percentile(a,99)),flush=True)
# light grid
for o in fu.objects: o.hide_render=True
y0=-13 if getattr(h,'terr',False) else -10.3
G=B();G.quad((-12,y0,.8),(12,y0,.8),(12,8,.8),(-12,8,.8),'plaster');g=G.obj('grid',s.collection);g.visible_diffuse=g.visible_shadow=g.visible_glossy=False
im2=bpy.data.images.new('lg',96,80,alpha=False,float_buffer=True);target(g,im2);c.samples=600;g.data.uv_layers.active_index=0;bake(g)
a=np.array(im2.pixels[:],dtype=np.float32).reshape(80,96,4)[::-1,:,:3];np.save(O+f'{hid}_{mode}_g.npy',a);print('grid',time.time()-t0,float(a.mean()),flush=True)
