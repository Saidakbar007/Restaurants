import json,struct,numpy as np
f='/tmp/w/site/data/maroon.json';J=json.load(open(f));b=open('/tmp/w/site/data/maroon.bin','rb').read();n=struct.unpack('<I',b[:4])[0];H=dict(json.loads(b[4:4+n]));o=4+n
P=[];print([e['m'] for e in H['room'] if e['m'].endswith('@c')])
for e in H['room']:
    if e['m'].endswith('@c') and e['n']>300:
        q=np.frombuffer(b,'u2',e['n']*3,o+e['p']).reshape(-1,3)/65535*np.array(e['sz'])+np.array(e['lo']);P.append(q)
P=np.concatenate(P)
for i in J['items']:
    if i[0]=='spot':
        d=np.hypot(P[:,0]-i[1],-P[:,2]-i[2]);k=np.argsort(d)[:6];z=P[k,1];i[3]=round(float(z.min()),3);print(i[1:4],d[k][:3].round(2),z.round(2))
json.dump(J,open(f,'w'),ensure_ascii=False,separators=(',',':'))
