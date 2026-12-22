import bpy, math, json, random, mathutils
from math import pi,sin,cos,sqrt
T='/tmp/w/b/tex/'
# name:(tex,color,rough,metal,uv_metres,normal,nscale,extra)
MAT={
'fl_walnut':('fl_walnut.jpg','#ffffff',.34,0,2.4,'fl_walnut_n.jpg',.5,{}),
'fl_dark':('fl_dark.jpg','#ffffff',.3,0,2.4,'fl_dark_n.jpg',.5,{}),
'fl_oak':('fl_oak.jpg','#ffffff',.42,0,2.4,'fl_oak_n.jpg',.5,{}),
'fl_tile':('fl_tile.jpg','#ffffff',.36,0,3.2,None,0,{}),
'marble_w':('marble_w.jpg','#ffffff',.16,0,2.2,None,0,{}),
'marble_g':('marble_g.jpg','#ffffff',.2,0,1.8,None,0,{}),
'marble_b':('marble_b.jpg','#ffffff',.14,0,1.6,None,0,{}),
'stone':('stone.jpg','#ffffff',.7,0,3,None,0,{}),
'plaster':('plaster.jpg','#efe6d8',.9,0,4,None,0,{}),
'plaster_sand':('plaster.jpg','#cdb497',.9,0,3,None,0,{}),
'plaster_pink':('ribs.jpg','#dcae90',.9,0,.9,'ribs_n.jpg',.35,{}),
'plaster_dark':('plaster.jpg','#1d1816',.85,0,3,None,0,{}),
'ceil_w':('plaster.jpg','#f3ece1',.95,0,5,None,0,{}),
'ceil_dark':('plaster.jpg','#3a2c25',.8,0,4,None,0,{}),
'gold_wall':('plaster.jpg','#b9793f',.5,.35,2.5,None,0,{}),
'ribs_red':('ribs.jpg','#a30f1c',.42,0,.62,'ribs_n.jpg',.9,{}),
'ribs_rose':('ribs.jpg','#5b1c12',.3,0,.5,'ribs_n.jpg',.9,{}),
'ribs_beige':('ribs.jpg','#d6b48a',.6,0,.9,'ribs_n.jpg',.8,{}),
'ribs_grey':('ribs.jpg','#8f867b',.6,0,1.5,'ribs_n.jpg',.9,{}),
'ribs_brown':('ribs.jpg','#6e4f39',.6,0,1.6,'ribs_n.jpg',1,{}),
'wood_walnut':('wood_walnut.jpg','#ffffff',.42,0,1.1,None,0,{}),
'wood_oak':('wood_oak.jpg','#ffffff',.5,0,1.2,None,0,{}),
'wood_dark':('wood_dark.jpg','#ffffff',.4,0,1.2,None,0,{}),
'wood_rose':('wood_rose.jpg','#ffffff',.16,0,1.4,None,0,{}),
'black':(None,'#141211',.45,.3,1,None,0,{}),
'steel':(None,'#b9b6b0',.28,1,1,None,0,{}),
'brass':(None,'#c4924a',.26,1,1,None,0,{}),
'brass_dk':(None,'#7d5a30',.35,1,1,None,0,{}),
'copper':(None,'#b8683d',.3,1,1,None,0,{}),
'frame':(None,'#4b4a48',.45,.6,1,None,0,{}),
'kt_tile':('kt_tile.jpg','#ffffff',.18,0,1.6,None,0,{}),
'brick_o':('brick_o.jpg','#ffffff',.75,0,1.3,None,0,{}),
'rug_red':('rug_red.jpg','#ffffff',.95,0,0,None,0,{}),
'rug_br':('rug_br.jpg','#ffffff',.95,0,0,None,0,{}),
'rug_dk':('rug_dk.jpg','#ffffff',.95,0,0,None,0,{}),
'art_gold':('art_gold.jpg','#ffffff',.7,0,0,None,0,{}),
'art_sea':('art_sea.jpg','#ffffff',.7,0,0,None,0,{}),
'art_maroon':('art_maroon.jpg','#ffffff',.8,0,0,None,0,{}),
'suz_red':('suz_red.jpg','#ffffff',.95,0,0,None,0,{}),
'suz_ink':('suz_ink.jpg','#ffffff',.95,0,0,None,0,{}),
'canvas_a':('canvas_a.jpg','#ffffff',.75,0,0,None,0,{}),
'canvas_b':('canvas_b.jpg','#ffffff',.75,0,0,None,0,{}),
'crust':(None,'#b9793a',.7,0,1,None,0,{}),
'fruit':('fruit.jpg','#ffffff',.8,0,0,None,0,{}),
'girih_wood':('girih.png','#8a5529',.55,0,1.1,None,0,{'cut':1}),
'girih_white':('girih.png','#efe7d8',.6,0,.8,None,0,{'cut':1}),
'hexl_brass':('hexl.png','#b98645',.35,.7,1.3,None,0,{'cut':1}),
'scale_white':('scale.png','#efeae0',.7,0,.9,None,0,{'cut':1}),
'mesh_brass':('girih.png','#caa468',.35,.8,.22,None,0,{'cut':1}),
'cane':('cane.png','#e2bd8c',.6,0,.12,None,0,{'cut':1}),
'cur_red':('ribs.jpg','#7d0b16',.9,0,1.1,'ribs_n.jpg',1.2,{}),
'cur_dark':('ribs.jpg','#3c3532',.9,0,1.1,'ribs_n.jpg',1.2,{}),
'cur_sheer':('ribs.jpg','#ece6da',.9,0,1.1,'ribs_n.jpg',1,{}),
'fab':('fabric.jpg','#ffffff',.92,0,.35,'fabric_n.jpg',.5,{'sheen':1}),
'fab_lea':('leather.jpg','#ffffff',.42,0,.6,None,0,{}),
'f_beige':('fabric.jpg','#c4b19a',.92,0,.35,'fabric_n.jpg',.5,{}),
'f_ochre':('fabric.jpg','#bf8132',.85,0,.35,'fabric_n.jpg',.5,{}),
'f_blue':('fabric.jpg','#4a5a70',.9,0,.35,'fabric_n.jpg',.5,{}),
'f_cream':('fabric.jpg','#ddd2c0',.92,0,.35,'fabric_n.jpg',.5,{}),
'f_red':('fabric.jpg','#b2101d',.9,0,.35,'fabric_n.jpg',.5,{}),
'f_dgrey':('fabric.jpg','#4b4744',.92,0,.35,'fabric_n.jpg',.5,{}),
'l_brown':('leather.jpg','#7a5a45',.4,0,.6,None,0,{}),
'ikat':('ikat.jpg','#ffffff',.9,0,.5,None,0,{}),
'wicker':('cane.png','#8d7458',.8,0,.16,None,0,{'cut':1}),
'leaf':(None,'#2f5a22',.5,0,1,None,0,{'two':1}),
'leaf2':(None,'#47732c',.5,0,1,None,0,{'two':1}),
'leaf3':(None,'#24482a',.42,0,1,None,0,{'two':1}),
'bark':(None,'#5b4634',.9,0,1,None,0,{}),
'soil':(None,'#241a13',1,0,1,None,0,{}),
'pot_clay':('stone.jpg','#e0c9a6',.8,0,1,None,0,{}),
'pot_dark':(None,'#2b2725',.6,0,1,None,0,{}),
'china':(None,'#f2efe8',.12,0,1,None,0,{}),
'terra':(None,'#d9553a',.18,0,1,None,0,{}),
'placemat':('fabric.jpg','#54565a',.9,0,.12,'fabric_n.jpg',1,{}),
'napkin_w':('fabric.jpg','#e8e2d6',.95,0,.3,None,0,{}),
'napkin_r':('fabric.jpg','#b3121f',.95,0,.3,None,0,{}),
'pattern':('ikat.jpg','#ffffff',.2,0,.12,None,0,{}),
'g_red':(None,'#a80d16',.06,0,1,None,0,{'glass':.62}),
'g_clear':(None,'#e8eef0',.03,0,1,None,0,{'glass':.22}),
'g_amber':(None,'#c07a1c',.05,0,1,None,0,{'glass':.5}),
'g_blue':(None,'#1b5f7d',.05,0,1,None,0,{'glass':.6}),
'b_green':(None,'#16301a',.07,0,1,None,0,{'glass':.86}),
'b_amber':(None,'#8a4210',.07,0,1,None,0,{'glass':.8}),
'b_clear':(None,'#cfd9d6',.05,0,1,None,0,{'glass':.45}),
'label':(None,'#e9dfc8',.7,0,1,None,0,{}),
'yellow':(None,'#d8c21a',.35,0,1,None,0,{}),
'tomato':(None,'#c7371b',.25,0,1,None,0,{}),
'lemon':(None,'#e0b02a',.4,0,1,None,0,{}),
'petal':(None,'#e9a9b4',.7,0,1,None,0,{'two':1}),
'e_warm':(None,'#ffd7a0',.6,0,1,None,0,{'em':5}),
'e_lamp':(None,'#ffe3b8',.6,0,1,None,0,{'em':2.6}),
'e_led':(None,'#ffc98a',.6,0,1,None,0,{'em':6}),
'e_red':(None,'#ff2a1c',.6,0,1,None,0,{'em':3}),
'e_white':(None,'#fff1dc',.6,0,1,None,0,{'em':3.2}),
'e_fire':(None,'#ff8a2a',.6,0,1,None,0,{'em':7}),
'e_arch':(None,'#ffd9ae',.6,0,1,None,0,{'em':1.5}),
'mirror':(None,'#c8c4bd',.03,1,1,None,0,{}),
'onyx':('marble_w.jpg','#ffd9a8',.2,0,2.2,None,0,{'em':1.6}),
'oven':(None,'#0d0907',.9,0,1,None,0,{}),
'navy':(None,'#16283a',.35,.2,1,None,0,{}),
'glasspane':(None,'#cfe0e6',.02,0,1,None,0,{'pane':.10}),
'frost':(None,'#e9e4d8',.5,0,1,None,0,{'glass':.75}),
}
def lin(h): 
    r=[int(h[i:i+2],16)/255 for i in(1,3,5)];return [c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in r]
_im={}
def img(n,data=False):
    if n not in _im:
        _im[n]=bpy.data.images.load(T+n)
        if data:_im[n].colorspace_settings.name='Non-Color'
    return _im[n]
def mat(name,color=None):
    base=name.split('@')[0];full=name+(color or '')
    if full in bpy.data.materials: return bpy.data.materials[full]
    tex,col,ro,me,uvs,nt,ns,ex=MAT[base];col=color or col
    m=bpy.data.materials.new(full);m.use_nodes=True;nt_=m.node_tree;N=nt_.nodes;L=nt_.links;b=N['Principled BSDF'];c=lin(col)
    b.inputs['Roughness'].default_value=ro;b.inputs['Metallic'].default_value=me;b.inputs['Base Color'].default_value=(*c,1)
    if tex:
        t=N.new('ShaderNodeTexImage');t.image=img(tex);uv=N.new('ShaderNodeUVMap');uv.uv_map='UVMap';L.new(uv.outputs[0],t.inputs[0])
        if ex.get('cut'): L.new(t.outputs['Alpha'],b.inputs['Alpha'])
        else:
            mx=N.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1;L.new(t.outputs[0],mx.inputs[6]);mx.inputs[7].default_value=(*c,1);L.new(mx.outputs[2],b.inputs['Base Color'])
    if nt:
        t=N.new('ShaderNodeTexImage');t.image=img(nt,True);uv=N.new('ShaderNodeUVMap');uv.uv_map='UVMap';L.new(uv.outputs[0],t.inputs[0]);nm=N.new('ShaderNodeNormalMap');nm.uv_map='UVMap';nm.inputs[0].default_value=ns;L.new(t.outputs[0],nm.inputs[1]);L.new(nm.outputs[0],b.inputs['Normal'])
    if 'em' in ex: b.inputs['Emission Color'].default_value=(*c,1);tex and L.new(mx.outputs[2],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=ex['em']
    if 'glass' in ex: b.inputs['Alpha'].default_value=ex['glass']
    if 'pane' in ex: b.inputs['Alpha'].default_value=ex['pane']
    m['b']=base
    return m
class B:
    def __init__(s): s.v=[];s.f=[];s.m=[];s.uv=[];s.g='b'
    def face(s,pts,mt,uv=None):
        i=len(s.v);s.v+=[tuple(p) for p in pts];s.f.append(tuple(range(i,i+len(pts))));s.m.append(mt);s.uv.append(uv)
    def loft(s,rings,mt,closed=True,cap0=False,cap1=False,uv=None):
        i=len(s.v);n=len(rings[0])
        for r in rings: s.v+=[tuple(p) for p in r]
        for a in range(len(rings)-1):
            for k in range(n if closed else n-1):
                q=(k+1)%n;s.f.append((i+a*n+k,i+a*n+q,i+(a+1)*n+q,i+(a+1)*n+k));s.m.append(mt)
                s.uv.append([(k/ n*uv[0],a/(len(rings)-1)*uv[1]),((k+1)/n*uv[0],a/(len(rings)-1)*uv[1]),((k+1)/n*uv[0],(a+1)/(len(rings)-1)*uv[1]),(k/n*uv[0],(a+1)/(len(rings)-1)*uv[1])] if uv else None)
        if cap0: s.f.append(tuple(i+k for k in reversed(range(n))));s.m.append(mt);s.uv.append(None)
        if cap1: s.f.append(tuple(i+(len(rings)-1)*n+k for k in range(n)));s.m.append(mt);s.uv.append(None)
    def box(s,x0,y0,z0,x1,y1,z1,mt,skip='',bev=0):
        if bev:
            b=min(bev,(x1-x0)/2.01,(y1-y0)/2.01,(z1-z0)/2.01);R=[]
            def ring(z,o):
                r=[]
                for cx,cy,a0 in((x1-b,y1-b,0),(x0+b,y1-b,1),(x0+b,y0+b,2),(x1-b,y0+b,3)):
                    for k in range(3): a=(a0+k/2)*pi/2;r.append((cx+(b-o)*cos(a),cy+(b-o)*sin(a),z))
                return r
            s.loft([ring(z0,b*.7),ring(z0+b*.3,b*.3),ring(z0+b,0),ring(z1-b,0),ring(z1-b*.3,b*.3),ring(z1,b*.7)],mt,True,True,True);return
        p=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
        for k,q in dict(b=(3,2,1,0),t=(4,5,6,7),s=(0,1,5,4),n=(2,3,7,6),e=(1,2,6,5),w=(3,0,4,7)).items():
            if k not in skip: s.face([p[i] for i in q],mt)
    def cyl(s,x,y,z0,z1,r,mt,n=20,r2=None,cap='bt'):
        r2=r if r2 is None else r2;s.loft([[(x+q*cos(2*pi*k/n),y+q*sin(2*pi*k/n),z) for k in range(n)] for q,z in((r,z0),(r2,z1))],mt,True,'b' in cap,'t' in cap)
    def lathe(s,x,y,z,prof,mt,n=20,uv=None):
        s.loft([[(x+max(r,1e-4)*cos(2*pi*k/n),y+max(r,1e-4)*sin(2*pi*k/n),z+h) for k in range(n)] for r,h in prof],mt,uv=uv)
    def tube(s,path,r,mt,n=8,rs=None):
        P=[mathutils.Vector(p) for p in path];R=[];up=None
        for i,p in enumerate(P):
            t=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized()
            if up is None: up=mathutils.Vector((0,0,1)) if abs(t.z)<.9 else mathutils.Vector((1,0,0))
            a=t.cross(up).normalized();up=a.cross(t).normalized();q=rs[i] if rs else r
            R.append([p+(a*cos(2*pi*k/n)+up*sin(2*pi*k/n))*q for k in range(n)])
        s.loft(R,mt,True,True,True)
    def quad(s,p0,p1,p2,p3,mt,uv=1): s.face([p0,p1,p2,p3],mt,[(0,0),(1,0),(1,1),(0,1)] if uv==1 else uv)
    def ball(s,x,y,z,r,mt,n=12,sz=1):
        s.lathe(x,y,z,[(r*sin(pi*i/(n//2+1)),-r*sz*cos(pi*i/(n//2+1))) for i in range(n//2+2)],mt,n)
    def add(s,o,x=0,y=0,z=0,rot=0,sc=1):
        i=len(s.v);c,t=cos(rot),sin(rot);s.v+=[(x+sc*(a*c-b*t),y+sc*(a*t+b*c),z+sc*h) for a,b,h in o.v];s.f+=[tuple(k+i for k in f) for f in o.f];s.m+=o.m;s.uv+=o.uv
    def obj(s,name,col,groups=False,smooth=35,out=False):
        me=bpy.data.meshes.new(name);me.from_pydata(s.v,[],s.f)
        names=[];idx=[]
        for m in s.m:
            if m not in names:names.append(m)
            idx.append(names.index(m))
        for n in names: me.materials.append(mat(n))
        me.polygons.foreach_set('material_index',idx);u=me.uv_layers.new(name='UVMap').data
        for p,uv,mt in zip(me.polygons,s.uv,s.m):
            sc=MAT[mt.split('@')[0]][4] or 1
            if uv:
                for l,q in zip(p.loop_indices,uv):u[l].uv=q
            else:
                n=p.normal;ax=max(range(3),key=lambda i:abs(n[i]))
                for l in p.loop_indices:
                    c=me.vertices[me.loops[l].vertex_index].co
                    if ax==2:u[l].uv=(c.x/sc,c.y/sc)
                    else:
                        h=c.y if ax==0 else c.x
                        if mt.startswith('wood') or mt.startswith('fl_'): u[l].uv=(c.z/sc,h/sc)
                        else:u[l].uv=(h/sc,c.z/sc)
        if out:  # наружу у каждой замкнутой детали
            import bmesh
            bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=2e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(me);bm.free()
        me.validate();me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.set_sharp_from_angle(angle=math.radians(smooth))
        o=bpy.data.objects.new(name,me);col.objects.link(o);return o
