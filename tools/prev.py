import sys;sys.path.insert(0,'/tmp/w/b')
from scene import *
hid=sys.argv[1];s,h,sh,fu=setup(hid);mode=sys.argv[2] if len(sys.argv)>2 else 'day';which=sys.argv[3] if len(sys.argv)>3 else 'eye'
lights(s,h,mode);emis(mode!='day')
if mode=='day':
    for l in h.lights: pass
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));s.collection.objects.link(cam);s.camera=cam
if which=='eye': e=h.cam['eye'];p=mathutils.Vector(e[:3]);t=mathutils.Vector(e[3:]);cam.data.lens=20
else:
    p=mathutils.Vector(h.cam['orbit']);t=mathutils.Vector(h.cam['tgt']);cam.data.lens=30
    me=sh.data;import bmesh;bm=bmesh.new();bm.from_mesh(me);kill=[f for f in bm.faces if me.materials[f.material_index].name.split('@')[1] in('c','s','g')];bmesh.ops.delete(bm,geom=kill,context='FACES');bm.to_mesh(me)
cam.location=p;cam.rotation_euler=(t-p).to_track_quat('-Z','Y').to_euler()
s.cycles.samples=14;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.08;s.cycles.use_denoising=True;s.cycles.max_bounces=5;s.render.threads_mode='FIXED';s.render.threads=2;s.render.resolution_x=800;s.render.resolution_y=500;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=float(sys.argv[4]) if len(sys.argv)>4 else 0
s.render.image_settings.file_format='JPEG';s.render.filepath=f'/tmp/w/b/p_{hid}_{mode}_{which}.jpg'
print(hid,'shell tris',sum(len(p.vertices)-2 for p in sh.data.polygons),'items',len(h.items),'inst tris',sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in fu.objects),'tables',len(h.tables),'lights',len(h.lights),flush=True)
bpy.ops.render.render(write_still=True)
