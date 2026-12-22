# новые полотна: сюзане (вышивка) и две абстракции
import numpy as np,math,random
from PIL import Image,ImageDraw,ImageFilter
T='/tmp/w/b/tex/'
def cloth(im,k=9,sd=1):
    a=np.asarray(im).astype(np.float32);r=np.random.default_rng(sd);h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w];n=r.normal(0,1,(h,w));a+=(((xx+yy)%4<2)*2-1)[...,None]*k*.5+n[...,None]*k*.6
    return Image.fromarray(a.clip(0,255).astype(np.uint8))
def suz(name,bg,cols,line,sd):
    W,H=900,1270;S=2;im=Image.new('RGB',(W*S,H*S),bg);d=ImageDraw.Draw(im);R=random.Random(sd);c2=lambda x,y,r,f:d.ellipse([(x-r)*S,(y-r)*S,(x+r)*S,(y+r)*S],fill=f)
    def petal(x,y,a,r0,r1,w,f):
        P=[];Q=[]
        for i in range(17):
            t=i/16;q=r0+(r1-r0)*t;o=w*math.sin(math.pi*t)**.7;P.append(((x+q*math.cos(a)-o*math.sin(a))*S,(y+q*math.sin(a)+o*math.cos(a))*S));Q.append(((x+q*math.cos(a)+o*math.sin(a))*S,(y+q*math.sin(a)-o*math.cos(a))*S))
        d.polygon(P+Q[::-1],fill=f)
    def ros(x,y,r):
        n=16;c2(x,y,r*1.08,line)
        for k in range(n): petal(x,y,2*math.pi*k/n,r*.55,r*1.02,r*.13,cols[k%2])
        c2(x,y,r*.66,bg)
        for k in range(12): petal(x,y,2*math.pi*k/12,r*.25,r*.64,r*.12,cols[(k+1)%3])
        c2(x,y,r*.3,line);c2(x,y,r*.24,cols[2]);c2(x,y,r*.12,bg)
    def vine(pts):
        for (x,y),(x2,y2) in zip(pts,pts[1:]): d.line([x*S,y*S,x2*S,y2*S],fill=line,width=5*S)
        for i,(x,y) in enumerate(pts[2:-1:3]): a=R.random()*6.28;petal(x,y,a,4,48,13,cols[2]);petal(x,y,a+2.4,4,48,13,line)
    for cx in(225,450,675):
        for cy in(260,480,790,1010):vine([(cx+60*math.sin(t*.55+cx),cy-130+t*11) for t in range(25)])
    b=92;d.rectangle([0,0,W*S,b*S],fill=line);d.rectangle([0,(H-b)*S,W*S,H*S],fill=line);d.rectangle([0,0,b*S,H*S],fill=line);d.rectangle([(W-b)*S,0,W*S,H*S],fill=line)
    ny=9;nx=6
    for i in range(nx+1):
        for y in(b/2,H-b/2): ros(b/2+(W-b)*i/nx,y,36)
    for i in range(ny+1):
        for x in(b/2,W-b/2): ros(x,b/2+(H-b)*i/ny,36)
    ros(W/2,H/2,205)
    for x,y in((250,275),(650,275),(250,H-275),(650,H-275)): ros(x,y,112)
    for x,y in((450,215),(450,H-215),(190,H/2),(710,H/2)): ros(x,y,62)
    cloth(im.resize((W,H),3),9,sd).save(T+name,quality=88)
suz('suz_red.jpg','#e8dcc2',['#a3121f','#c9462a','#d99a3a'],'#3c1a1c',3);suz('suz_ink.jpg','#e4d9c3',['#1f3f57','#b0402a','#c79a4a'],'#16222e',5)
def canv(name,pal,sd,W=1280,H=820):
    r=np.random.default_rng(sd);yy,xx=np.mgrid[0:H,0:W].astype(np.float32);a=np.zeros((H,W,3),np.float32)+np.array(pal[0],np.float32)
    def noise(sx,sy): return np.asarray(Image.fromarray(r.random((max(2,H//sy),max(2,W//sx))).astype(np.float32)).resize((W,H),3))
    for i in range(34):
        c=np.array(pal[1+i%(len(pal)-1)],np.float32)*(.8+.4*r.random());cx,cy=r.random()*W,H*(.15+.7*r.random());w,h=W*(.12+.3*r.random()),H*(.03+.13*r.random());t=(r.random()-.5)*.5
        u=(xx-cx)*math.cos(t)+(yy-cy)*math.sin(t);v=-(xx-cx)*math.sin(t)+(yy-cy)*math.cos(t)+18*noise(160,90)*3;n=noise(90,5)
        m=np.clip((1-(np.abs(u)/w)**4)*3,0,1)*np.clip((1-(np.abs(v)/h)**2)*2.4,0,1)*np.clip(n*2.6-.7,0,1);a=a*(1-m[...,None]*.88)+c*m[...,None]*.88
    a*=(.93+.14*noise(60,3))[...,None];cloth(Image.fromarray(a.clip(0,255).astype(np.uint8)),6,sd).save(T+name,quality=88)
canv('canvas_a.jpg',[(222,205,180),(150,36,26),(196,92,34),(30,26,28),(226,190,130),(120,60,40)],7);canv('canvas_b.jpg',[(214,206,192),(40,72,84),(176,120,58),(24,30,36),(198,170,130),(110,132,128)],11)
