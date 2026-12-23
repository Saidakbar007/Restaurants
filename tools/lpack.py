# раскладывает снятые кадры в папку сайта: lite/fly, lite/<зал>
import json,shutil,os,glob
L='/tmp/w/lite/';O='/tmp/w/site/lite/';shutil.rmtree(O,ignore_errors=True);os.makedirs(O+'fly2');r=lambda v:[round(x,3) for x in v]
for i in range(599): shutil.copy(f'{L}fly_{i//2}.webp' if i%2==0 else f'{L}flx_{i//2}.webp',f'{O}fly2/{i}.webp')
for h in['city','ember','maroon','sette']:
    P=json.load(open(f'{L}pano_{h}.json'));W=[q for q in P if q['n'][0]=='w'];Q=[q for q in P if q['n'][0]=='s'];os.makedirs(O+h)
    json.dump({'orb':json.load(open(f'{L}orb_{h}.json')),'w':[r(q['p']) for q in W],'s':{q['n'][2:]:r(q['p']) for q in Q}},open(f'{O}{h}.json','w'),separators=(',',':'))
    for m in'ed':
        for q in range(3):
            for k in range(60): shutil.copy(f'{L}orb_{h}_{m}{q}_{k}.webp',f'{O}{h}/{m}{q}_{k}.webp')
        for i in range(len(W)): shutil.copy(f'{L}p_{h}_w_{i}_{m}.webp',f'{O}{h}/w{i}_{m}.webp')
    for q in Q: shutil.copy(f'{L}p_{h}_{q["n"]}_e.webp',f'{O}{h}/s{q["n"][2:]}_e.webp')
