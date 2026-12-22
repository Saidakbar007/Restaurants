# Свет на мебели: каждая вершина каждого предмета получает свой просчитанный свет. vbake.py <зал> <day|lamp> <сэмплы> <нити>
import sys,os,time;sys.path.insert(0,'/tmp/w/b')
from scene import *
import numpy as np,struct
hid,mode,SPP,TH=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);O='/tmp/w/b/out/';t0=time.time()
s,h,sh,fu=setup(hid);lights(s,h,mode);emis(mode!='day')
for f in list(sh.data.materials): pass
import bmesh
bm=bmesh.new();bm.from_mesh(sh.data);bmesh.ops.delete(bm,geom=[f for f in bm.faces if sh.data.materials[f.material_index].name.endswith('@g')],context='FACES');bm.to_mesh(sh.data);bm.free()
for mt in bpy.data.materials:  # светят лампы сцены, светящиеся детали не дают шума
    b=mt.get('b','')
    if b[:2]=='e_' or b=='onyx': mt.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0 if mode=='day' or b not in('e_arch','onyx','e_white') else .9
b=open('/tmp/w/site/data/lib.bin','rb').read();n=struct.unpack('<I',b[:4])[0];L=dict(json.loads(b[4:4+n]));o0=4+n;C={}
def prim(k,j):
    if (k,j) not in C:
        e=L[k][j];p=np.frombuffer(b,'<u2',e['n']*3,o0+e['p']).reshape(-1,3)/65535*np.array(e['sz'])+np.array(e['lo']);q=np.frombuffer(b,'i1',e['n']*3,o0+e['q']).reshape(-1,3)/127.;C[k,j]=(np.stack([p[:,0],-p[:,2],p[:,1]],1),np.stack([q[:,0],-q[:,2],q[:,1]],1))
    return C[k,j]
P=[];N=[];TS=[];ONLY=[q for q in os.environ.get('ONLY','').split(',') if q];KP=[]
for m,x,y,z,r,k,c in h.items:
    R=np.array([[cos(r),-sin(r),0],[sin(r),cos(r),0],[0,0,1]])
    for j in range(len(L[m])): p,q=prim(m,j);KP.append(np.full(len(p),not ONLY or m in ONLY));P.append(p@R.T*k+np.array([x,y,z]));N.append(q@R.T);e=MAT[L[m][j]['m']][7];TS.append(np.full(len(p),bool(e.get('cut') or e.get('two'))))
P=np.concatenate(P).astype(np.float32);N=np.concatenate(N).astype(np.float32);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6);TS=np.concatenate(TS);KP=np.concatenate(KP);NA=len(P);P=P[KP];N=N[KP];TS=TS[KP];n=len(P)
# тонкие листы (листья, плетение) видны с двух сторон: берём ту, что смотрит в свободное место
from mathutils.bvhtree import BVHTree
dg=bpy.context.evaluated_depsgraph_get();vv=[];ff=[];k0=0
for o in fu.objects:
    M=np.array(o.matrix_world);m=o.data;a=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',a);a=a.reshape(-1,3)@M[:3,:3].T+M[:3,3];vv.append(a);ff+=[[i+k0 for i in p.vertices] for p in m.polygons if MAT[m.materials[p.material_index]['b']][7].get('glass') is None];k0+=len(a)
bv=BVHTree.FromPolygons(np.concatenate(vv).tolist(),ff);rg=np.random.default_rng(1);D=rg.normal(size=(6,3))*.6;fl=0
for i in np.nonzero(TS)[0]:
    s_=[0,0]
    for k in(0,1):
        q=N[i]*(1-2*k)
        for d in D[:4]: h_=bv.ray_cast((P[i]+q*.004).tolist(),(q+d*.8).tolist(),.6);s_[k]+=.6 if h_[0] is None or (q+d*.8)@q<=0 else h_[3]
    if s_[1]>s_[0]*1.15 or (abs(s_[1]-s_[0])<=.15*s_[0] and N[i][2]<0): N[i]*=-1;fl+=1
print('sheets',TS.sum(),'flipped',fl,round(time.time()-t0),flush=True);W=1024;H=-(-n//W)
# точка света: крошечный треугольник над вершиной, на развёртке занимает ровно свой пиксель
A=np.where(abs(N[:,2:])<.9,np.array([[0,0,1.]]),np.array([[1.,0,0]]));a=np.cross(A,N);a/=np.linalg.norm(a,axis=1,keepdims=True);t=np.cross(N,a);c0=P+N*.004;r=.002
V=np.stack([c0+a*r*1.7-t*r,c0-a*r*1.7-t*r,c0+t*r*2],1)
fl=np.einsum('ij,ij->i',np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]),N)<0;V[fl]=V[fl][:,::-1]
me=bpy.data.meshes.new('rc');me.vertices.add(n*3);me.vertices.foreach_set('co',V.reshape(-1).astype(np.float32));me.loops.add(n*3);me.loops.foreach_set('vertex_index',np.arange(n*3,dtype=np.int32));me.polygons.add(n);me.polygons.foreach_set('loop_start',np.arange(0,n*3,3,dtype=np.int32));me.update(calc_edges=True)
i=np.arange(n);px,py=(i%W).astype(np.float32),(i//W).astype(np.float32);uv=np.stack([np.stack([px-.4,py-.4],1),np.stack([px+2.4-.0,py-.4],1)*1,np.stack([px-.4,py+2.4],1)],1)
uv=np.stack([np.stack([px+.02,py+.02],1),np.stack([px+1.9,py+.02],1),np.stack([px+.02,py+1.9],1)],1)  # центр пикселя внутри; соседние перекрытия разводим двумя проходами ниже
uv=np.stack([np.stack([px+.05,py+.05],1),np.stack([px+.95,py+.05],1),np.stack([px+.5,py+.97],1)],1)
u=me.uv_layers.new(name='UVMap').data;uv=uv/np.array([W,H]);u.foreach_set('uv',uv.reshape(-1).astype(np.float32))
g=bpy.data.objects.new('rc',me);s.collection.objects.link(g);me.materials.append(mat('plaster'))
for k in('camera','diffuse','glossy','transmission','volume_scatter','shadow'): setattr(g,'visible_'+k,False)
im=bpy.data.images.new('v',W,H,alpha=False,float_buffer=True)
nt=g.data.materials[0].node_tree.nodes;q=nt.new('ShaderNodeTexImage');q.image=im;nt.active=q;[setattr(e,'select',e==q) for e in nt]
c=s.cycles;c.samples=SPP;c.use_adaptive_sampling=False;c.max_bounces=4;c.diffuse_bounces=3;c.glossy_bounces=1;c.transparent_max_bounces=6;c.sample_clamp_indirect=3;c.sample_clamp_direct=30;c.caustics_reflective=c.caustics_refractive=False;c.blur_glossy=1;s.render.threads_mode='FIXED';s.render.threads=TH
bk=s.render.bake;bk.use_pass_direct=bk.use_pass_indirect=True;bk.use_pass_color=False;bk.margin=0
print('verts',n,W,H,round(time.time()-t0),flush=True)
bpy.ops.object.select_all(action='DESELECT');g.select_set(True);bpy.context.view_layer.objects.active=g;bpy.ops.object.bake(type='DIFFUSE')
a=np.zeros(W*H*4,np.float32);im.pixels.foreach_get(a);a=a.reshape(-1,4)[:n,:3];F=O+f'{hid}_{mode}_v.npy'
if ONLY: z=np.load(F);z=np.concatenate([z,np.zeros((NA-len(z),3),z.dtype)]);z[KP]=a;a=z
np.save(F,a.astype(np.float16));print('done',round(time.time()-t0),a.mean(),np.percentile(a,[5,50,95,99]),(a.sum(1)==0).mean(),flush=True)
