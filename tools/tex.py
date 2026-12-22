import numpy as np, cv2, math
R=np.random.default_rng(7); O='/tmp/w/b/tex/'
def noise(h,w,fy,fx,oct=5,seed=0,p=.5):
    r=np.random.default_rng(seed);a=np.zeros((h,w),np.float32);amp=1;t=0
    for o in range(oct):
        ny,nx=max(1,int(fy*2**o)),max(1,int(fx*2**o))
        if ny>h or nx>w: break
        g=r.random((ny,nx)).astype(np.float32);g=np.pad(g,((2,2),(2,2)),'wrap')
        big=cv2.resize(g,(int(w*(nx+4)/nx),int(h*(ny+4)/ny)),interpolation=cv2.INTER_CUBIC)
        y0,x0=int(2*h/ny),int(2*w/nx);a+=amp*big[y0:y0+h,x0:x0+w];t+=amp;amp*=p
    return a/t
def ramp(v,cols):
    v=np.clip(v,0,1)*(len(cols)-1);i=np.clip(v.astype(int),0,len(cols)-2);f=(v-i)[...,None];c=np.array(cols,np.float32);return c[i]*(1-f)+c[i+1]*f
def hexc(s): return tuple(int(s[i:i+2],16) for i in(1,3,5))
def save(n,a,q=90): cv2.imwrite(O+n+'.jpg',cv2.cvtColor(np.clip(a,0,255).astype(np.uint8),cv2.COLOR_RGB2BGR),[cv2.IMWRITE_JPEG_QUALITY,q])
def nrm(n,h,s): 
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*s;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*s
    v=np.dstack([-gx,gy,np.ones_like(h)]);v/=np.linalg.norm(v,axis=2,keepdims=True);save(n,(v*.5+.5)*255,92)
def grain(h,w,seed):  # along x
    warp=noise(h,w,3,1,2,seed)*0.05
    yy=(np.arange(h)[:,None]/h+warp)
    rings=.5+.5*np.sin(yy*95+noise(h,w,4,1,3,seed+1)*9)
    fine=noise(h,w,128,4,3,seed+2,.7);pore=noise(h,w,256,12,2,seed+3)
    return np.clip(.2*rings+.52*fine+.33*(noise(h,w,2,2,3,seed+4)),0,1)-(pore>.72)*.12
S=1024
W={'walnut':['#3a2014','#5d3520','#7c4a2c','#98603a'],'oak':['#a87f52','#c29a68','#d3ae7d','#e0c194'],'dark':['#17100c','#251912','#33231a','#46301f'],'rose':['#1c0806','#3d120b','#5e1f12','#7f3220']}
for k,c in W.items():
    g=grain(S,S,hash(k)%97 if False else {'walnut':3,'oak':11,'dark':23,'rose':41}[k]);save('wood_'+k,ramp(g,[hexc(x) for x in c]))
# planks: 8 rows of planks along x, tile 2.4m
def planks(name,cols,rows,seed,H=.16):
    src=ramp(grain(2048,2048,seed),[hexc(x) for x in cols]);out=np.zeros((2048,2048,3),np.float32);h=np.ones((2048,2048),np.float32);r=np.random.default_rng(seed)
    ph=2048//rows;rough=np.zeros((2048,2048),np.float32)
    for i in range(rows):
        off=int(r.integers(0,2048));cuts=sorted([off,(off+int(r.integers(850,1200)))%2048]);segs=[(cuts[0],cuts[1]),(cuts[1],cuts[0]+2048)]
        for a,b in segs:
            sy=int(r.integers(0,2048-ph));sx=int(r.integers(0,2048));t=.78+.4*r.random();xs=np.arange(a,b)%2048
            pc=src[sy:sy+ph][:,(xs+sx)%2048]*t*np.array([1,1-.04*r.random(),1-.08*r.random()]);out[i*ph:(i+1)*ph,xs]=pc;rough[i*ph:(i+1)*ph,xs]=r.random()
            out[i*ph:(i+1)*ph,[a%2048,(a+1)%2048]]*=.35;h[i*ph:(i+1)*ph,[a%2048,(a+1)%2048]]=.2
        out[i*ph:i*ph+2]*=.35;h[i*ph:i*ph+3]=.2
    save(name,cv2.resize(out,(1024,1024),interpolation=cv2.INTER_AREA));nrm(name+'_n',cv2.resize(cv2.GaussianBlur(h,(0,0),1.2),(1024,1024),interpolation=cv2.INTER_AREA)+noise(1024,1024,128,8,2,seed)*.12,1.6)
planks('fl_walnut',['#4a2616','#6d3a20','#8a4e2c','#a5653b'],12,5)
planks('fl_dark',['#33190f','#4d2515','#66331d','#7d4428'],12,6)
planks('fl_oak',['#a47a4b','#bd9360','#cda676','#dbb98c'],12,8)
# marble
def marble(n,base,vein,seed,k=1.):
    a=noise(S,S,3,3,7,seed);b=noise(S,S,4,4,6,seed+1);v=1-np.abs(a-.5)*2;v2=1-np.abs(b-.5)*2
    m=np.clip((v**34)*.55*k+(v2**50)*.4*k+noise(S,S,6,6,6,seed+2)*.35-.1,0,1)[...,None];save(n,np.array(hexc(base))*(1-m)+np.array(hexc(vein))*m)
marble('marble_w','#e9e2d6','#8d7a66',3);marble('marble_g','#b9aea0','#5e4c40',9,1.2);marble('marble_b','#2a2625','#a08d78',14,.8)
save('stone',np.array(hexc('#c9b9a2'))*(.8+.35*noise(S,S,8,8,7,21,.7))[...,None])
# plaster
p=noise(S,S,6,6,7,31,.62);save('plaster',np.array([255,250,242])*(.84+.2*p)[...,None])
# encaustic tiles: 1 repeat = 8x8 tiles panel w/ terracotta diagonal bands
def tile(seedpal,T=256):
    I=np.zeros((T,T,3),np.uint8);I[:]=(226,216,198);c=T//2
    blue,ink,och,wh=(84,124,160),(38,44,58),(190,128,74),(236,228,212)
    def star(cx,cy,r1,r2,n,col,rot=0):
        pts=[(cx+(r1 if i%2==0 else r2)*math.cos(rot+i*math.pi/n),cy+(r1 if i%2==0 else r2)*math.sin(rot+i*math.pi/n)) for i in range(2*n)];cv2.fillPoly(I,[np.array(pts,np.int32)],col,cv2.LINE_AA)
    star(c,c,T*.50,T*.40,8,ink);star(c,c,T*.465,T*.37,8,blue);star(c,c,T*.40,T*.30,8,wh);star(c,c,T*.33,T*.20,8,och,math.pi/8);star(c,c,T*.22,T*.15,8,ink);star(c,c,T*.17,T*.10,8,wh,math.pi/8);cv2.circle(I,(c,c),int(T*.05),och,-1,cv2.LINE_AA)
    for x in(0,T):
        for y in(0,T): star(x,y,T*.23,T*.16,4,ink);star(x,y,T*.19,T*.13,4,wh);star(x,y,T*.13,T*.07,4,blue,math.pi/4);cv2.circle(I,(x,y),int(T*.035),och,-1,cv2.LINE_AA)
    for a in(0,1):
        for s in(0,T):
            q=(c,s) if a else (s,c);star(*q,T*.09,T*.05,4,ink);cv2.circle(I,q,int(T*.028),wh,-1,cv2.LINE_AA)
    I[:2]=I[-2:]=(120,110,98);I[:,:2]=I[:,-2:]=(120,110,98);return I
N=8;t1=tile(0);P=np.tile(t1,(N,N,1)).astype(np.float32);Q=P.shape[0]
P*=(np.repeat(np.repeat(.86+.22*R.random((N,N)),256,0),256,1))[...,None]
yy,xx=np.mgrid[0:Q,0:Q].astype(np.float32)/Q;d1=np.abs(((xx+yy)%1)-.0);d1=np.minimum(d1,1-d1);d2=np.abs((xx-yy)%1);d2=np.minimum(d2,1-d2);d=np.minimum(d1,d2)
ter=ramp(noise(Q,Q,8,8,6,51),[hexc('#8c4526'),hexc('#a95a33'),hexc('#bf6f45')]);
along=np.where(d1<d2,(xx-yy),(xx+yy));joint=(np.abs(((along*8)%1)-.5)>.485)
ter[joint]*=.55;m=d<.052;P[m]=ter[m];e=np.abs(d-.052)<.0025;P[e]=(70,48,36)
P=cv2.resize(P,(2048,2048),interpolation=cv2.INTER_AREA);save('fl_tile',P*(.92+.14*noise(2048,2048,5,5,6,77))[...,None],86)
# teal kitchen tiles, brick
g=np.zeros((S,S,3),np.float32)
for i in range(16):
    for j in range(16):
        base=np.array(hexc('#2f9aa3')) if (i+j)%2 else np.array(hexc('#d9eae6'));g[i*64:i*64+64,j*64:j*64+64]=base*(.82+.3*R.random())
        g[i*64:i*64+3,j*64:]=(205,205,196);g[i*64:,j*64:j*64+3]=(205,205,196)
save('kt_tile',g)
g=np.full((S,S,3),(150,78,48),np.float32)
for i in range(32):
    for j in range(-1,9):
        x=j*128+(64 if i%2 else 0);a,b=max(0,x+3),min(S,x+125)
        if b>a: g[i*32+3:i*32+30,a:b]=np.array(hexc('#c4612e'))*(.78+.34*R.random())
save('brick_o',g*(.85+.25*noise(S,S,20,20,5,3))[...,None])
# fabric
yy,xx=np.mgrid[0:512,0:512];wv=((np.sin(xx*math.pi/4)>0)^(np.sin(yy*math.pi/4)>0)).astype(np.float32);wv=cv2.GaussianBlur(wv,(0,0),1.3);save('fabric',np.array([255,255,255])*(.78+.14*wv+.16*noise(512,512,40,40,4,5))[...,None]);nrm('fabric_n',wv+noise(512,512,60,60,3,9)*.6,.9)
save('leather',np.array([255,255,255])*(.72+.34*noise(512,512,6,6,6,15))[...,None])
# rugs
def rug(n,cols,seed,W=512,H=768):
    r=np.random.default_rng(seed);c=[hexc(x) for x in cols];I=np.zeros((H,W,3),np.uint8);I[:]=c[0]
    for k,(m,cl) in enumerate([(0,1),(14,2),(22,0),(64,2),(72,1),(80,0)]): cv2.rectangle(I,(m,m),(W-m,H-m),c[cl],-1)
    for x in range(43,W,38):
        for y in(43,H-43): cv2.drawMarker(I,(x,y),c[2],cv2.MARKER_DIAMOND,24,6);cv2.circle(I,(x,y),4,c[3],-1)
    for y in range(43,H,38):
        for x in(43,W-43): cv2.drawMarker(I,(x,y),c[2],cv2.MARKER_DIAMOND,24,6);cv2.circle(I,(x,y),4,c[3],-1)
    for i in range(3):
        for j in range(4):
            cx,cy=int(W*(.27+.23*i)),int(H*(.2+.2*j))
            for rr,cl in((52,2),(44,1),(30,3),(18,0),(8,2)):
                pts=[(cx+(rr if a%2==0 else rr*.74)*math.cos(a*math.pi/8),cy+(rr if a%2==0 else rr*.74)*math.sin(a*math.pi/8)) for a in range(16)];cv2.fillPoly(I,[np.array(pts,np.int32)],c[cl],cv2.LINE_AA)
    I=I.astype(np.float32)*(.72+.45*noise(H,W,50,8,4,seed))[...,None]*(.9+.1*(np.arange(H)%3==0))[:,None,None];save(n,I)
rug('rug_red',['#7d1019','#4d0a10','#b8433a','#d9a066'],1);rug('rug_br',['#6b4a34','#2f2a2c','#a7764a','#c9a77a'],2);rug('rug_dk',['#2c2320','#17110f','#5b3b2b','#8c5a3a'],3)
# art
def art(n,f): save(n,f)
yy,xx=np.mgrid[0:512,0:768].astype(np.float32);xx/=768;yy/=512
n1=noise(512,768,3,4,6,61);A=ramp(np.clip(yy+(n1-.5)*.7,0,1),[hexc(c) for c in('#e0b765','#c98a3a','#4a3530','#8a5f7a','#d8a24e')]);art('art_gold',A*(.8+.4*noise(512,768,60,10,4,62))[...,None])
A=ramp(np.clip(yy+(noise(512,768,3,3,6,71)-.5)*.9,0,1),[hexc(c) for c in('#d9dde0','#8797a6','#22303f','#c8c0b2','#5f6f80')]);art('art_sea',A*(.8+.4*noise(512,768,40,14,4,72))[...,None])
A=np.zeros((512,768,3),np.float32);A[:]=hexc('#d8412f');ed=(noise(512,768,8,8,5,81)-.5)*.05
A[(xx+ed>.13)&(xx+ed<.36)&(yy+ed<.78)]=hexc('#f0b429');A[(xx+ed>.60)&(xx+ed<.86)&(yy+ed<.66)]=hexc('#f3bf35');A[(xx+ed>.36)&(xx+ed<.60)&(yy+ed>.2)]=hexc('#c9566e');A[(yy+ed>.8)]=hexc('#b93a55');A[(xx+ed>.86)]=hexc('#e2763a')
art('art_maroon',A*(.82+.32*noise(512,768,80,40,4,82))[...,None])
# fruit sketch
I=np.full((768,768,3),(222,212,196),np.uint8)
def fruit(cx,cy,r,n):
    cv2.ellipse(I,(cx,cy),(r,int(r*.84)),0,0,360,(46,40,38),4,cv2.LINE_AA)
    for k in range(n): a=int(r*(1-k*2/n));cv2.ellipse(I,(cx,cy),(abs(a),int(r*.84)),0,(-90 if a>0 else 90),(90 if a>0 else 270),(70,62,56),2,cv2.LINE_AA)
    for k in range(260):
        an=R.random()*6.28;q=r*(.55+.42*R.random());x,y=int(cx+q*math.cos(an)),int(cy+q*.84*math.sin(an))
        if x>cx: cv2.line(I,(x,y),(x-9,y+9),(90,80,72),1,cv2.LINE_AA)
    cv2.line(I,(cx,cy-int(r*.8)),(cx+12,cy-int(r*1.2)),(46,40,38),8,cv2.LINE_AA)
fruit(430,180,120,8);fruit(270,420,95,6)
for i in range(7):
    for j in range(7-i): x,y=480+j*34+i*17-90,400+i*36;cv2.circle(I,(x,y),20,(222,212,196),-1);cv2.circle(I,(x,y),20,(46,40,38),3,cv2.LINE_AA);cv2.ellipse(I,(x,y),(13,13),0,-20,80,(110,98,88),2,cv2.LINE_AA)
save('fruit',I)
# alpha textures png
def png(n,rgb,a): cv2.imwrite(O+n+'.png',np.dstack([np.full_like(a,rgb[2]),np.full_like(a,rgb[1]),np.full_like(a,rgb[0]),a]))
a=np.zeros((512,512),np.uint8)   # girih lattice
for k in range(-1,3):
    for l in range(-1,3):
        cx,cy=k*256+128,l*256+128
        for rr in(118,): 
            for s in(0,math.pi/4):
                pts=np.array([(cx+rr*math.cos(s+i*math.pi/2+math.pi/4),cy+rr*math.sin(s+i*math.pi/2+math.pi/4)) for i in range(4)],np.int32);cv2.polylines(a,[pts],True,255,15,cv2.LINE_AA)
        cv2.circle(a,(cx,cy),40,255,13,cv2.LINE_AA);cv2.circle(a,(cx+128,cy+128),46,255,13,cv2.LINE_AA)
        for dx,dy in((128,0),(0,128)): cv2.line(a,(cx+dx*46//64//1-0,cy+dy*46//64),(cx+dx,cy+dy),255,13,cv2.LINE_AA)
png('girih',(255,255,255),a)
a=np.zeros((512,512),np.uint8)   # hex door lattice
for k in range(-1,5):
    for l in range(-1,3):
        cx,cy=k*128+(64 if l%2 else 0),l*256+64
        for q in((0,-90,64,-38),(0,-90,-64,-38),(64,-38,64,60),(-64,-38,-64,60)): cv2.line(a,(cx+q[0],cy+q[1]),(cx+q[2],cy+q[3]),255,14,cv2.LINE_AA)
        cv2.line(a,(cx,cy+112),(cx+64,cy+60),255,14,cv2.LINE_AA);cv2.line(a,(cx,cy+112),(cx-64,cy+60),255,14,cv2.LINE_AA)
png('hexl',(255,255,255),a)
a=np.zeros((256,256),np.uint8)   # cane
for k in range(0,257,32):
    cv2.line(a,(k,0),(k,256),255,6);cv2.line(a,(0,k),(256,k),255,6);cv2.line(a,(k-256,0),(k,256),255,5);cv2.line(a,(k,0),(k+256,256),255,5);cv2.line(a,(k+256,0),(k,256),255,5);cv2.line(a,(k,0),(k-256,256),255,5)
png('cane',(214,178,128),a)
a=np.zeros((256,256),np.uint8)   # wavy balustrade
for k in range(-1,3):
    for l in range(-1,3): cv2.ellipse(a,(k*128+(64 if l%2 else 0),l*64+32),(58,30),0,0,360,255,12,cv2.LINE_AA)
png('scale',(255,255,255),a)
# ikat
g=np.zeros((512,512,3),np.float32);g[:]=(236,226,208);yy,xx=np.mgrid[0:512,0:512]
u=np.abs((xx%128)-64)+np.abs((yy%128)-64)+noise(512,512,40,40,2,4)*16
for th,c in((70,'#22242c'),(52,'#ece2d0'),(40,'#c4502e'),(24,'#22242c'),(12,'#ece2d0')): g[u<th]=hexc(c)
save('ikat',g)
# label / bottle, ribbed normal
h=np.abs(np.sin(np.arange(512)*math.pi/64))[None,:].repeat(64,0).astype(np.float32)**.5;nrm('ribs_n',h,5)
print('ok')
x=np.arange(512);c=(.42+.58*np.abs(np.sin(x*math.pi/64))**.45)[None,:].repeat(512,0);save('ribs',np.dstack([c*255]*3)*(.93+.12*noise(512,512,30,30,4,4))[...,None])
