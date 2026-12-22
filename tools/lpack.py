import json,base64,shutil,os,sys
L='/tmp/w/lite/';O='/tmp/w/site/lite/';os.makedirs(O,exist_ok=True);b=lambda n:base64.b64encode(open(L+n+'.webp','rb').read()).decode();S=0
def dump(n,d):
    json.dump(d,open(O+n,'w'),separators=(',',':'))
order=[0,3,1,4,2,5]
for i,r in enumerate(order):
    k=[q for q in range(300) if q%6==r]
    if r==5: k=k
    dump(f'fly{i}.json',{'k':k,'b':[b(f'fly_{q}') for q in k]})
for h in['city','ember','maroon','sette']:
    P=json.load(open(f'{L}pano_{h}.json'));W=[q for q in P if q['n'][0]=='w'];Q=[q for q in P if q['n'][0]=='s'];r=lambda v:[round(x,3) for x in v]
    dump(h+'.json',{'orb':json.load(open(f'{L}orb_{h}.json')),'w':[r(q['p']) for q in W],'s':{q['n'][2:]:r(q['p']) for q in Q}})
    for m in'ed': dump(f'{h}_{m}.json',[b(f'orb_{h}_{m}{k}') for k in range(60)])
    os.makedirs(O+h,exist_ok=True)
    for i in range(len(W)):
        for m in'ed': shutil.copy(f'{L}p_{h}_w_{i}_{m}.webp',f'{O}{h}/w{i}_{m}.webp')
    for q in Q: shutil.copy(f'{L}p_{h}_{q["n"]}_e.webp',f'{O}{h}/s{q["n"][2:]}_e.webp')
