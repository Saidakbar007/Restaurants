import json,struct,numpy as np,sys,os
from PIL import Image
O='/tmp/w/site/data/';os.makedirs(O,exist_ok=True)
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4)
def glb(p):
    d=open(p,'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);b=d[28+n:]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);t=CT[a['componentType']];k=NC[a['type']];st=v.get('byteStride',0)
        r=np.frombuffer(b,t,a['count']*k,o).reshape(-1,k) if not st or st==k*t().nbytes else np.stack([np.frombuffer(b,t,k,o+q*st) for q in range(a['count'])])
        return r
    out=[]
    for nd in j['nodes']:
        if 'mesh' not in nd: continue
        P=[]
        for p in j['meshes'][nd['mesh']]['primitives']:
            P.append(dict(m=j['materials'][p['material']]['name'],idx=acc(p['indices'])[:,0].astype(np.uint32),**{k:acc(v) for k,v in p['attributes'].items()}))
        out.append((nd['name'],P))
    return out
def pack(meshes,path):
    buf=bytearray();H=[]
    def put(a):
        while len(buf)%4: buf.append(0)
        o=len(buf);buf.extend(a.tobytes());return o
    for name,P in meshes:
        L=[]
        for p in P:
            v=p['POSITION'];lo=v.min(0);sz=np.maximum(v.max(0)-lo,1e-5);uv=p['TEXCOORD_0'];ul=uv.min(0);us=np.maximum(uv.max(0)-ul,1e-5)
            e=dict(m=p['m'],n=len(v),i=len(p['idx']),lo=[round(float(x),5) for x in lo],sz=[round(float(x),5) for x in sz],ul=[round(float(x),4) for x in ul],us=[round(float(x),4) for x in us])
            e['p']=put(np.round((v-lo)/sz*65535).astype(np.uint16));e['q']=put(np.round(np.clip(p['NORMAL'],-1,1)*127).astype(np.int8));e['u']=put(np.round((uv-ul)/us*65535).astype(np.uint16))
            if 'TEXCOORD_1' in p: e['l']=put(np.round(np.clip(p['TEXCOORD_1'],0,1)*65535).astype(np.uint16))
            if 'COLOR_0' in p:
                c=p['COLOR_0'][:,0];c=(c/65535 if c.dtype==np.uint16 else c/255 if c.dtype==np.uint8 else c);e['a']=put(np.round(np.clip(c,0,1)*255).astype(np.uint8))
            e['x']=put(p['idx'].astype(np.uint16 if len(v)<65536 else np.uint32));e['w']=2 if len(v)<65536 else 4;L.append(e)
        H.append([name,L])
    h=json.dumps(H,separators=(',',':')).encode();h+=b' '*((-len(h))%4);open(path,'wb').write(struct.pack('<I',len(h))+h+bytes(buf));print(path,len(buf)//1024,'KB')
def smooth(v,h,J):  # сглаживаем шум вдоль рёбер внутри одного предмета
    b=open(O+'lib.bin','rb').read();n=struct.unpack('<I',b[:4])[0];L=dict(json.loads(b[4:4+n]));o0=4+n;C={};k=0
    for it in J['items']:
        for e in L[it[0]]:
            key=(it[0],e['p'])
            if key not in C:
                x=np.frombuffer(b,'<u2' if e['w']==2 else '<u4',e['i'],o0+e['x']).reshape(-1,3).astype(np.int64);C[key]=np.concatenate([x[:,[0,1]],x[:,[1,2]],x[:,[2,0]]])
            E=C[key];w=v[k:k+e['n']]
            for _ in range(2):
                d=np.exp(-np.abs(w[E[:,0]]-w[E[:,1]]).sum(1)/(.35*(w[E[:,0]]+w[E[:,1]]).sum(1)+.02))[:,None];a=w.copy();c=np.ones((len(w),1),np.float32)
                for i,j in((0,1),(1,0)):
                    for q in range(3): a[:,q]+=np.bincount(E[:,i],w[E[:,j],q]*d[:,0]*.5,len(w)).astype(np.float32)
                    c[:,0]+=np.bincount(E[:,i],d[:,0]*.5,len(w)).astype(np.float32)
                w=a/c
            v[k:k+e['n']]=w;k+=e['n']
    assert k==len(v),(k,len(v));return v
def drop(r):  # старая скульптура из оболочки Ember заменена отдельным предметом
    for p in r[0][1]:
        if p['m'].split('@')[0] in('brass','black'):
            x=p['idx'].reshape(-1,3);c=p['POSITION'][x].mean(1);k=np.zeros(len(x),bool)
            for X,Y in((5.2,-.2),(-3.3,-.2)): k|=(abs(c[:,0]-X)<.34)&(abs(-c[:,2]-Y)<.3)&(c[:,1]<1.9)
            p['idx']=x[~k].reshape(-1);print('убрано',p['m'],k.sum())
def den(a):
    import pyoidn
    try: return np.asarray(pyoidn.denoise(a,filter_type='RTLightmap'))
    except Exception as x: print('oidn',x);raise
if __name__=='__main__':
    if sys.argv[1]=='lib':
        M=glb('/tmp/w/b/out/lib.glb')
        for k,P in M:  # вывернутые наизнанку замкнутые детали поворачиваем наружу, порядок вершин не меняется
            for p in P:
                if p['m'] in('leaf','leaf2','leaf3','petal','cane','wicker'): continue
                x=p['idx'].reshape(-1,3).copy();v=p['POSITION'];u,w=np.unique(np.round(v/2e-4).astype(np.int64),axis=0,return_inverse=True);w=w.reshape(-1);c=np.arange(len(u))
                for _ in range(400):
                    t=c[w[x]].min(1);n=c.copy();[np.minimum.at(n,w[x[:,i]],t) for i in range(3)];n=n[n]
                    if (n==c).all(): break
                    c=n
                f=c[w[x[:,0]]];T=v[x].astype(np.float64);T-=T.mean((0,1));vol=np.bincount(f,np.einsum('ij,ij->i',T[:,0],np.cross(T[:,1],T[:,2])),len(u))
                # открытые детали: объём относительно своей середины
                cen=np.stack([np.bincount(f,T.mean(1)[:,i],len(u))/np.maximum(np.bincount(f,minlength=len(u)),1) for i in range(3)],1);T-=cen[f][:,None];vol=np.bincount(f,np.einsum('ij,ij->i',T[:,0],np.cross(T[:,1],T[:,2])),len(u))
                fl=vol<-1e-9;b=fl[f]
                if b.any(): x[b]=x[b][:,[0,2,1]];p['idx']=x.reshape(-1).astype(np.uint32);q=p['NORMAL'].copy();vb=fl[c[w]];q[vb]*=-1;p['NORMAL']=q;print(k,p['m'],int(b.sum()),end='; ')
        pack(M,O+'lib.bin')
    else:
        import cv2,pyoidn
        for h in sys.argv[1:]:
            r=glb(f'/tmp/w/b/out/{h}_roomX.glb');drop(r) if h=='ember' else None;g=glb(f'/tmp/w/b/out/{h}_glassX.glb');pack([('room',r[0][1]),('glass',g[0][1])],O+h+'.bin')
            J=json.load(open(f'/tmp/w/b/out/{h}.json'));J['lm']={}
            for m in('day','lamp'):
                a=np.load(f'/tmp/w/b/out/{h}_{m}.npy').astype(np.float32);a=np.ascontiguousarray(np.nan_to_num(a))
                a=den(a);sc=float(np.percentile(a.max(2),99.7));sc=min(sc,12 if m=='day' else 9)
                e=np.sqrt(np.clip(a/sc,0,1))*255;cv2.imwrite(f'{O}{h}_{m}.jpg',cv2.cvtColor(e.round().astype(np.uint8),cv2.COLOR_RGB2BGR),[cv2.IMWRITE_JPEG_QUALITY,90,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,0x111111])
                v=np.load(f'/tmp/w/b/out/{h}_{m}_v.npy').astype(np.float32);v=smooth(v,h,J);vs=float(np.percentile(v.max(1),99.6));vs=min(vs,9);W=1024;H=-(-len(v)//W);q=np.zeros((W*H,3),np.float32);q[:len(v)]=v
                Image.fromarray((np.sqrt(np.clip(q/vs,0,1))*255).round().astype(np.uint8).reshape(H,W,3)).save(f'{O}{h}_{m}_v.webp',quality=93,method=6)
                J['lm'][m]=[round(sc,3),round(vs,3)]
            json.dump(J,open(O+h+'.json','w'),separators=(',',':'),ensure_ascii=False);print(h,J['lm'],os.path.getsize(O+h+'_day.jpg')//1024,os.path.getsize(O+h+'_lamp.jpg')//1024)
