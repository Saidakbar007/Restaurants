from halls import *
from mathutils import Matrix,Euler
def setup(hid):
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;h=HALLS[hid]();s.render.engine='CYCLES'
    lib=bpy.data.collections.new('lib');o={}
    used={i[0] for i in h.items}
    for k in used: o[k]=I[k].obj(k,lib,smooth=40,out=True)
    sh=h.b.obj('shell',s.collection,smooth=28)
    fu=bpy.data.collections.new('fu');s.collection.children.link(fu)
    cache={}
    for m,x,y,z,r,k,c in h.items:
        if c and (m,c) not in cache:
            me=o[m].data.copy();cache[m,c]=me
            for i,mt in enumerate(me.materials):
                if mt['b'] in('fab','fab_lea'): me.materials[i]=mat(mt['b'],c)
        ob=bpy.data.objects.new(m,cache[m,c] if c else o[m].data);ob.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(r,4,'Z')@Matrix.Scale(k,4);fu.objects.link(ob)
    return s,h,sh,fu
def lights(s,h,mode):
    for l in [o for o in s.objects if o.type=='LIGHT']: bpy.data.objects.remove(l)
    def add(t,x,y,z,p,c,size,rot=None,size2=None):
        d=bpy.data.lights.new('l',{'spot':'SPOT','point':'POINT','area':'AREA','sun':'SUN'}[t]);d.energy=p*(2.2 if mode!='day' else 1);d.color=[q*.6+.4 for q in lin(c)] if mode!='day' else lin(c);o=bpy.data.objects.new('l',d);o.location=(x,y,z)
        if t=='area': d.shape='RECTANGLE';d.size=size;d.size_y=size2 or size
        elif t=='sun': d.angle=size
        else: d.shadow_soft_size=size
        if t=='spot': d.spot_size=2.0;d.spot_blend=.7
        if rot: o.rotation_euler=rot
        s.collection.objects.link(o);return o
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background']
    D=h.day
    if mode=='day':
        bg.inputs[0].default_value=(.55,.72,1,1);bg.inputs[1].default_value=1.3
        add('area',0,D['y']-.1,D['H']/2+.1,2900*D['p'],'#d9e8ff',D['w'],(math.radians(97),0,0),D['H'])
        if getattr(h,'side',0):
            for sx in(-1,1): add('area',sx*12.3,-1,2.5,850,'#d9e8ff',15,(pi/2,0,-sx*pi/2),4.6)
        add('sun',0,0,20,9,'#ffd9a6',.012,(math.radians(56),0,math.radians(-34)))
    else:
        bg.inputs[0].default_value=(.30,.25,.42,1);bg.inputs[1].default_value=.26
        for l in h.lights: add(*l)
def emis(on,k=1):
    for m in bpy.data.materials:
        ex=MAT.get(m.get('b',''),[0]*8)[7]
        if ex and 'em' in ex: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=ex['em']*k if on else ex['em']*.12
