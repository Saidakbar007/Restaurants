import json,struct,numpy as np,sys,os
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
def den(a):
    import pyoidn
    try: return np.asarray(pyoidn.denoise(a,filter_type='RTLightmap'))
    except Exception as x: print('oidn',x);raise
if __name__=='__main__':
    if sys.argv[1]=='lib': pack(glb('/tmp/w/b/out/lib.glb'),O+'lib.bin')
    else:
        import cv2,pyoidn
        for h in sys.argv[1:]:
            r=glb(f'/tmp/w/b/out/{h}_roomX.glb');g=glb(f'/tmp/w/b/out/{h}_glassX.glb');pack([('room',r[0][1]),('glass',g[0][1])],O+h+'.bin')
            J=json.load(open(f'/tmp/w/b/out/{h}.json'));J['lm']={}
            for m in('day','lamp'):
                a=np.load(f'/tmp/w/b/out/{h}_{m}.npy').astype(np.float32);a=np.ascontiguousarray(np.nan_to_num(a))
                a=den(a);sc=float(np.percentile(a.max(2),99.7));sc=min(sc,12 if m=='day' else 9)
                e=np.sqrt(np.clip(a/sc,0,1))*255;cv2.imwrite(f'{O}{h}_{m}.jpg',cv2.cvtColor(e.round().astype(np.uint8),cv2.COLOR_RGB2BGR),[cv2.IMWRITE_JPEG_QUALITY,90,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,0x111111])
                g=np.load(f'/tmp/w/b/out/{h}_{m}_g.npy').astype(np.float32);g=cv2.GaussianBlur(g,(0,0),.8);gs=float(g.max());gs=min(gs,14);cv2.imwrite(f'{O}{h}_{m}_g.png',cv2.cvtColor((np.sqrt(np.clip(g/gs,0,1))*255).round().astype(np.uint8),cv2.COLOR_RGB2BGR))
                J['lm'][m]=[round(sc,3),round(gs,3)]
            json.dump(J,open(O+h+'.json','w'),separators=(',',':'),ensure_ascii=False);print(h,J['lm'],os.path.getsize(O+h+'_day.jpg')//1024,os.path.getsize(O+h+'_lamp.jpg')//1024)
