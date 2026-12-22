from lib import *
def sq(cx,cy,rx,ry,z,n=24,e=3.2):
    r=[]
    for k in range(n):
        a=2*pi*k/n;c,s=cos(a),sin(a);r.append((cx+rx*(abs(c)**(2/e))*(1 if c>=0 else -1),cy+ry*(abs(s)**(2/e))*(1 if s>=0 else -1),z))
    return r
def cushion(b,cx,cy,rx,ry,z0,h,mt,n=24,e=3.2):
    b.loft([sq(cx,cy,rx*.96,ry*.96,z0,n,e),sq(cx,cy,rx,ry,z0+h*.3,n,e),sq(cx,cy,rx,ry,z0+h*.65,n,e),sq(cx,cy,rx*.95,ry*.95,z0+h*.92,n,e),sq(cx,cy,rx*.7,ry*.7,z0+h*1.04,n,e)],mt,True,True,True)
def shell(b,A,rx,ry,zb,arm,back,t,mt,lean=.06,pw=1.6,cy=0,n=22,mt_out=None):
    R=[]
    for i in range(n+1):
        th=-A+2*A*i/n;u=abs(th)/A;top=arm+(back-arm)*(1-u**pw);dx,dy=sin(th),-cos(th)
        def P(o,z): l=lean*max(0,(z-zb))/(back-zb);return (dx*(rx+o+l),cy+dy*(ry+o+l),z)
        e=t*.5;R.append([P(e,zb),P(e,zb+(top-zb)*.5),P(e,top-e*.8),P(e*.6,top-e*.2),P(0,top),P(-e*.6,top-e*.2),P(-e,top-e*.8),P(-e,zb+(top-zb)*.5),P(-e,zb)])
    b.loft(R,mt,True,True,True)
    if mt_out:
        b.loft([[ (p[0]*1.012,cy+(p[1]-cy)*1.012,p[2]) for p in (r[0],r[1],r[2])] for r in R],mt_out,False)
def legs(b,w,d,z,mt,r=.017,sp=.05,cy=0,rt=.024):
    for sx in(-1,1):
        for sy in(-1,1): b.tube([(sx*w,cy+sy*d,z),(sx*(w+sp*.5),cy+sy*(d+sp*.5),z*.5),(sx*(w+sp),cy+sy*(d+sp),0)],r,mt,7,[rt,(rt+r)/2,r*.75])
def leaf(b,p,az,el,L,W,mt,droop=.6,seg=3):
    x,y,z=p;R=[];l=L/seg;e=el
    for i in range(seg+1):
        t=i/seg;w=W*sin(pi*min(1,.12+t*.88))**.8*.5 if i<seg else W*.02;sx,sy=-sin(az)*w,cos(az)*w;R.append([(x+sx,y+sy,z+w*.25),(x,y,z),(x-sx,y-sy,z+w*.25)])
        x+=l*cos(e)*cos(az);y+=l*cos(e)*sin(az);z+=l*sin(e);e-=droop/seg*1.6
    b.loft(R,mt,False)
I={}
def item(f): b=B();f(b);I[f.__name__]=b;return f
@item
def chair_barrel(b): shell(b,1.95,.27,.25,.34,.62,.83,.075,'fab');cushion(b,0,.01,.245,.25,.36,.13,'fab');legs(b,.19,.19,.38,'wood_dark')
@item
def chair_duo(b):  # maroon orange w/ woven outer shell and dark wood edge
    shell(b,1.9,.265,.25,.36,.63,.86,.07,'fab',mt_out='cane');cushion(b,0,.015,.24,.25,.37,.13,'fab');legs(b,.19,.19,.38,'wood_dark')
    P=[]
    for i in range(23):
        th=-1.9+3.8*i/22;u=abs(th)/1.9;top=.63+.23*(1-u**1.6);l=.06*(top-.36)/.5;P.append((sin(th)*(.303+l),-cos(th)*(.288+l),top-.02))
    b.tube(P,.011,'wood_dark',6);b.tube([(p[0]*.93,p[1]*.93,.36) for p in P],.013,'wood_dark',6)
@item
def chair_open(b):
    shell(b,1.25,.25,.25,.40,.66,.86,.055,'fab',.05,2.2);cushion(b,0,.02,.25,.25,.38,.11,'fab');legs(b,.21,.2,.40,'wood_dark')
    for s in(-1,1): b.tube([(s*.27,-.2,.70),(s*.31,-.02,.69),(s*.31,.16,.66),(s*.29,.22,.55),(s*.26,.2,.38)],.015,'wood_dark',7)
@item
def chair_cane(b):
    cushion(b,0,.02,.24,.24,.42,.07,'fab',24,4);legs(b,.21,.2,.44,'black',.013,.03,0,.019)
    n=18
    def rim(z0,z1):
        P=[]
        for i in range(n+1):
            th=-1.75+3.5*i/n;u=abs(th)/1.75;P.append((sin(th)*.275,-cos(th)*.265-.03,z0+(z1-z0)*(1-u**2)))
        return P
    t,m=rim(.64,.83),rim(.60,.60);b.tube(t,.015,'black',7);b.tube(m,.010,'black',6)
    uv=[];b.loft([[tuple(p[k]+(q[k]-p[k])*f for k in range(3)) for f in(.1,.5,.93)] for p,q in zip(m,t)],'cane',False)
    for i in(0,5,13,18): b.tube([(m[i][0]*.95,m[i][1]*.95,.44),m[i],t[i]],.011,'black',6)
@item
def chair_tub(b): shell(b,1.75,.265,.25,.06,.60,.90,.085,'fab_lea',.05,1.3);cushion(b,0,.02,.245,.26,.08,.40,'fab_lea')
@item
def chair_sette(b):
    cushion(b,0,.01,.235,.235,.42,.075,'fab_lea',24,6)
    for s in(-1,1):
        b.tube([(s*.22,-.28,0),(s*.225,-.23,.44),(s*.225,-.29,.97)],.02,'wood_walnut',6);b.tube([(s*.23,.22,0),(s*.225,.21,.44),(s*.225,.2,.66)],.019,'wood_walnut',6);b.tube([(s*.225,-.25,.66),(s*.235,0,.67),(s*.225,.23,.66)],.02,'wood_walnut',6)
        b.tube([(s*.225,-.24,.40),(s*.225,.21,.40)],.017,'wood_walnut',4)
    b.tube([(-.225,.21,.4),(.225,.21,.4)],.017,'wood_walnut',4);b.tube([(-.235,-.29,.96),(.235,-.29,.96)],.02,'wood_walnut',6)
    b.loft([[(x*.2,-.25-(z-.5)*.09+o,z) for x,o in((-1,-.025),(1,-.025),(1,.035),(.6,.05),(-.6,.05),(-1,.035))] for z in(.54,.56,.75,.92,.935)],'fab_lea',True,True,True)
@item
def chair_wicker(b):
    shell(b,1.8,.31,.3,.24,.62,.80,.05,'pot_clay',.1,2,mt_out='wicker');cushion(b,0,.02,.27,.27,.34,.13,'fab');legs(b,.22,.22,.34,'black',.011,.05,0,.014);cushion(b,0,-.19,.2,.06,.5,.27,'fab',20,3)
@item
def armchair(b): shell(b,1.85,.36,.34,.2,.60,.84,.13,'fab',.05,1.8);cushion(b,0,.04,.31,.33,.22,.22,'fab');legs(b,.26,.26,.22,'wood_dark')
@item
def wing(b): shell(b,1.6,.33,.32,.2,.75,1.12,.11,'fab',.12,2.6);cushion(b,0,.05,.29,.32,.24,.2,'fab');legs(b,.24,.24,.24,'wood_dark')
@item
def stool(b):
    shell(b,1.5,.21,.2,.72,.86,1.04,.055,'fab',.04,1.8);cushion(b,0,.01,.2,.2,.69,.09,'fab');legs(b,.15,.15,.71,'wood_dark',.014,.06,0,.02);b.tube([(.19*sin(2*pi*k/16),.19*cos(2*pi*k/16),.26) for k in range(17)],.009,'brass',6)
@item
def stool_cane(b):
    cushion(b,0,.01,.2,.19,.74,.06,'fab_lea',20,4);legs(b,.17,.16,.75,'black',.013,.05,0,.018);P=[(sin(t)*.2,-cos(t)*.19,1.08-.04*abs(t)) for t in[(-1.2+2.4*i/10) for i in range(11)]];Q=[(p[0],p[1],.86) for p in P];b.tube(P,.014,'black',6);b.tube(Q,.01,'black',6);b.loft([[tuple(q[k]+(p[k]-q[k])*f for k in range(3)) for f in(.08,.5,.92)] for p,q in zip(P,Q)],'cane',False)
    for i in(0,10): b.tube([(P[i][0],P[i][1],.75),P[i]],.012,'black',6)
    for s in(-1,1): b.tube([(-.2,s*.19,.3),(.2,s*.19,.3)],.009,'black',5)
def top(b,w,d,mt,z=.745,t=.04):  # столешница; верх сеткой, чтобы на ней лежали просчитанные тени посуды
    b.box(-w/2,-d/2,z-t,w/2,d/2,z,mt,bev=.012);b.f.pop();b.m.pop();b.uv.pop()
    X,Y=w/2-.0084,d/2-.0084;n,m=max(4,round(w/.065)),max(4,round(d/.065));i=len(b.v)
    b.v+=[(-X+2*X*k/n,-Y+2*Y*j/m,z) for j in range(m+1) for k in range(n+1)]
    for j in range(m):
        for k in range(n): q=i+j*(n+1)+k;b.f.append((q,q+1,q+n+2,q+n+1));b.m.append(mt);b.uv.append(None)
def tbl(nm,f): b=B();f(b);I[nm]=b
def ped(b,x=0,y=0,mt='black',r=.045,br=.24,z=.71): b.lathe(x,y,0,[(0,.0),(br,0),(br,.015),(br*.9,.028),(r*1.3,.05),(r,.09),(r,z-.03),(r*2.6,z)],mt,20)
def brassped(b,x=0,y=0):
    b.lathe(x,y,0,[(.0,0),(.25,0),(.25,.02),(.2,.035),(.06,.1),(.045,.3)],'copper',20)
    for k in range(6): a=2*pi*k/6;b.tube([(x+.07*cos(a),y+.07*sin(a),.06),(x+.035*cos(a+.8),y+.035*sin(a+.8),.36),(x+.15*cos(a+1.6),y+.15*sin(a+1.6),.7)],.013,'copper',6)
def T_(w,d,mt,base,z=.745):
    def f(b):
        top(b,w,d,mt,z)
        n=1 if w<1.6 else (2 if w<3.3 else 3);xs=[0] if n==1 else [(-w/2+.45)+(w-.9)*i/(n-1) for i in range(n)]
        for x in xs: base(b,x)
    return f
def trest(b,x):
  for x in ([-.42,.42] if x==0 else [x]):
    for y in(-1,1): b.box(x-.05,y*.3-.035,0,x+.05,y*.3+.035,.05,'wood_oak');b.tube([(x,y*.32,.03),(x,y*.2,.38),(x,y*.34,.7)],.045,'wood_oak',4)
    b.box(x-.04,-.2,.33,x+.04,.2,.4,'wood_oak')
tbl('t_city2',T_(.8,.8,'wood_walnut',brassped));tbl('t_city4',T_(1.3,.85,'wood_walnut',brassped));tbl('t_city8',T_(3.0,1.0,'wood_walnut',brassped));tbl('t_city12',T_(4.8,1.05,'wood_walnut',brassped))
tbl('t_ember2',T_(.8,.75,'marble_g',ped));tbl('t_ember4',T_(1.3,.9,'marble_g',ped));tbl('t_ember8',T_(2.8,1.0,'marble_g',ped))
tbl('t_mar2',T_(.8,.8,'wood_oak',ped));tbl('t_mar4',T_(1.35,.9,'wood_oak',trest));tbl('t_mar8',T_(2.7,1.0,'wood_oak',trest))
def sbase(b,x=0): b.box(x-.06,-.06,0,x+.06,.06,.71,'wood_dark');b.box(x-.3,-.3,0,x+.3,.3,.03,'black');b.box(x-.3,-.04,.68,x+.3,.04,.71,'wood_dark')
tbl('t_set2',T_(.8,.8,'wood_dark',sbase));tbl('t_set4',T_(1.35,.85,'wood_dark',sbase));tbl('t_set14',T_(5.2,1.15,'marble_g',lambda b,x:b.box(x-.16,-.42,0,x+.16,.42,.705,'wood_dark')));tbl('t_wine8',T_(2.8,1.0,'wood_walnut',lambda b,x:b.box(x-.04,-.4,0,x+.04,.4,.705,'black')))
def rnd(r,mt,fl):
    def f(b):
        n=40;b.lathe(0,0,0,[(0,.70),(r*.98,.70),(r,.712),(r,.733),(r*.985,.745),(r*.86,.745),(r*.72,.745),(r*.58,.745),(r*.44,.745),(r*.3,.745),(r*.15,.745),(0,.745)],mt,n)
        if fl:
            b.loft([[((q*(1+.09*(k%2)))*cos(2*pi*k/32),(q*(1+.09*(k%2)))*sin(2*pi*k/32),z) for k in range(32)] for q,z in((.30,0),(.24,.25),(.21,.45),(.26,.7))],'wood_oak',True)
        else: ped(b,0,0,'brass_dk' if fl is None else 'black',.05,.3)
    return f
tbl('t_round4',rnd(.55,'wood_oak',1));tbl('t_round6',rnd(.75,'wood_oak',1));tbl('t_em_round',rnd(.55,'marble_w',0));tbl('t_ci_round',rnd(.5,'wood_walnut',None))
def low(r,mt,z):
    def f(b): b.lathe(0,0,0,[(0,z-.035),(r*.98,z-.035),(r,z-.02),(r*.985,z),(r*.7,z),(r*.4,z),(0,z)],mt,32);b.lathe(0,0,0,[(0,0),(r*.6,0),(r*.6,.015),(.03,.03),(.03,z-.04)],'brass',20)
    return f
tbl('low_a',low(.38,'marble_w',.46));tbl('low_b',low(.3,'wood_walnut',.5));tbl('low_c',low(.42,'marble_b',.44))
# ---- table settings (origin on table surface, diner at -y)
PL=[(0,.006),(.085,.006),(.1,.012),(.132,.021),(.135,.018),(.1,.006),(0,.002)]
def cut(b,x,mt='steel',fork=False):
    b.box(x-.007,-.10,.001,x+.007,.0,.006,mt)
    if fork: b.box(x-.011,.0,.001,x+.011,.02,.006,mt);[b.box(x-.011+i*.008,.02,.001,x-.006+i*.008,.065,.005,mt) for i in range(3)]
    else: b.box(x-.010,.0,.001,x+.009,.11,.004,mt)
def tumbler(b,x,y,mt,r=.036,h=.095): b.lathe(x,y,0,[(0,.004),(r*.85,.004),(r,.03),(r*1.03,h),(r*.93,h),(r*.9,.02),(0,.014)],mt,14)
def wine(b,x,y): b.lathe(x,y,0,[(0,.003),(.034,.003),(.034,.006),(.005,.012),(.004,.09),(.025,.115),(.039,.15),(.036,.19),(.032,.215)],'g_clear',14)
@item
def set_city(b): b.box(-.22,-.15,.0005,.22,.15,.004,'placemat');b.lathe(0,0,.003,PL,'terra',24);tumbler(b,.17,.17,'g_red');b.box(-.21,-.09,.005,-.15,.1,.018,'napkin_w',bev=.006);cut(b,.175);wine(b,.08,.2)
@item
def set_ember(b): b.lathe(0,0,0,PL,'china',24);b.tube([(-.19,-.12,.018),(-.19,.0,.02),(-.18,.12,.018)],.02,'napkin_r',8);cut(b,.165);cut(b,.19);tumbler(b,.14,.18,'g_amber',.038,.08);wine(b,.05,.21)
@item
def set_maroon(b): b.lathe(0,0,0,PL,'china',24);b.lathe(0,0,.0005,[(0,.0075),(.084,.0075),(.099,.0135),(.12,.0195)],'pattern',24);b.box(-.23,-.1,.001,-.15,.1,.014,'napkin_r',bev=.006);cut(b,-.2,'steel',True);cut(b,.17);tumbler(b,.14,.17,'g_amber',.037,.1)
@item
def set_sette(b): b.box(-.2,-.14,.0005,.2,.14,.003,'napkin_w');b.lathe(0,0,.002,PL,'china',24);b.lathe(0,0,.01,[(0,.004),(.04,.004),(.07,.035),(.074,.045),(.068,.042),(.04,.012),(0,.01)],'china',20);cut(b,-.165,'steel',True);cut(b,.165);tumbler(b,.14,.17,'g_blue',.04,.085);wine(b,.05,.2)
def mill(b,x,y,mt,h=.17): b.lathe(x,y,0,[(0,0),(.026,0),(.027,.02),(.019,h*.45),(.025,h*.7),(.018,h*.78),(.022,h*.88),(.012,h),(0,h)],mt,12)
@item
def candle(b): b.lathe(0,0,0,[(0,.003),(.034,.003),(.04,.03),(.034,.075),(.031,.07),(.034,.03),(0,.01)],'g_amber',14);b.cyl(0,0,.01,.04,.024,'e_warm',10)
@item
def cen_mar(b):
    mill(b,-.05,.03,'brass',.16);mill(b,.02,.06,'wood_walnut',.14);b.lathe(.1,-.04,0,[(0,.01),(.06,.01),(.11,.03),(.112,.027),(.06,.004),(0,.004)],'china',20)
    for x,y,r,m in((.07,-.06,.032,'tomato'),(.13,-.05,.034,'tomato'),(.1,.0,.031,'tomato'),(.1,-.045,.03,'lemon')): b.ball(x,y,.014+r+(.035 if m=='lemon' else 0),r,m,12,.9)
    b.lathe(-.12,-.06,0,[(0,0),(.035,0),(.045,.05),(.041,.05),(0,.045)],'pot_dark',12);rr=random.Random(3)
    for k in range(16): a=rr.random()*6.28;q=.035*rr.random();leaf(b,(-.12+q*cos(a),-.06+q*sin(a),.045),a,1.1,.04,.02,'leaf2')
@item
def cen_city(b): candle(b);mill(b,.09,.02,'copper',.13);mill(b,-.09,.02,'steel',.13)
@item
def cen_ember(b): candle(b);b.lathe(.12,.0,0,[(0,0),(.05,0),(.05,.008),(.006,.014),(.006,.15),(.05,.16),(.032,.23),(.028,.23)],'e_lamp',14)
@item
def cen_sette(b):
    mill(b,-.05,.03,'wood_walnut',.2);mill(b,.02,.05,'wood_dark',.17);b.lathe(.1,0,0,[(0,0),(.034,0),(.041,.085),(.037,.085),(0,.07)],'yellow',14);b.lathe(-.13,-.03,0,[(0,0),(.034,0),(.041,.06),(.037,.06),(0,.05)],'yellow',14);rr=random.Random(4)
    for k in range(18): a=rr.random()*6.28;leaf(b,(.1+.02*cos(a),.02*sin(a),.08),a,.9+.5*rr.random(),.07,.018,'leaf2')
@item
def flowers(b):
    b.lathe(0,0,0,[(0,0),(.05,0),(.065,.07),(.04,.17),(.05,.22),(.044,.22),(0,.2)],'china',16);rr=random.Random(5)
    for k in range(20):
        a=rr.random()*6.28;t=.1+.55*rr.random();h=.2+.16*rr.random();p=(h*.7*sin(t)*cos(a),h*.7*sin(t)*sin(a),.2+h*cos(t)*.9);b.tube([(0,0,.18),p],.0025,'leaf',4)
        for q in range(6): leaf(b,p,q*1.05,.5,.045,.034,'petal')
        leaf(b,(p[0]*.6,p[1]*.6,.2+h*.5),a,.6,.09,.03,'leaf2')
# ---- plants
def pot(b,r,h,kind='pot_clay'):
    if kind=='pot_clay':
        b.lathe(0,0,0,[(0,0),(r*.72,0),(r*.95,h*.35),(r,h*.62),(r*.93,h*.78),(r*1.04,h*.8),(r*1.06,h),(r*.92,h),(r*.9,h*.9)],'pot_clay',24)
        for z,m in((.79,'bark'),(.5,'bark')): b.lathe(0,0,h*z,[(r*1.012,0),(r*1.02,h*.012),(r*1.012,h*.025)],m,24)
        for k in range(16):
            a,a2=2*pi*k/16,2*pi*(k+1)/16;am=(a+a2)/2;q=r*1.012;b.tube([(q*.985*cos(a),q*.985*sin(a),h*.54),(q*cos(am),q*sin(am),h*.74),(q*.985*cos(a2),q*.985*sin(a2),h*.54)],r*.012,'bark',4)
    else: b.lathe(0,0,0,[(0,0),(r*.7,0),(r,h),(r*.9,h),(r*.88,h*.92)],kind,24)
    b.cyl(0,0,h*.88,h*.9,r*.9,'soil',20)
def palm(b,H,n,seed,kind='pot_clay',pr=.3,ph=.5):
    pot(b,pr,ph,kind);rr=random.Random(seed)
    for k in range(4): a=k*1.7;b.tube([(.05*cos(a),.05*sin(a),ph*.85),(.09*cos(a),.09*sin(a),ph+H*.28)],.018,'bark',6)
    for k in range(n):
        az=k*2.4+rr.random()*.5;el=1.45-.95*(k/n)+rr.random()*.12;L=H*(.62+.22*rr.random());seg=9;x,y,z=.07*cos(az),.07*sin(az),ph+H*.2*rr.random();P=[];e=el;A=[]
        for i in range(seg+1):
            P.append((x,y,z));A.append(e);l=L/seg;x+=l*cos(e)*cos(az);y+=l*cos(e)*sin(az);z+=l*sin(e);e-=.17
        b.tube(P,.006,'leaf2',4,[.011-.009*i/seg for i in range(seg+1)])
        for i in range(2,seg*2+1):
            t=i/(seg*2);j=min(int(t*seg),seg-1);f=t*seg-j;p=[P[j][q]*(1-f)+P[j+1][q]*f for q in range(3)];ll=L*.36*sin(pi*(.18+.76*t))
            for s in(-1,1): leaf(b,p,az+s*(1.05-.35*t),A[j]*.35-.12,ll,.042,'leaf' if k%3 else 'leaf2',.75,2)
def tree(b,H,seed,mt,kind,pr,ph,n=420,r=.42,ls=.13):
    pot(b,pr,ph,kind);rr=random.Random(seed);c=ph+H*.68
    for s in range(3): a=s*2.1;b.tube([(.05*cos(a),.05*sin(a),ph*.85)]+[(.05*cos(a+t*3),.05*sin(a+t*3),ph+(c-ph)*t*.8) for t in(.25,.5,.75,1)],.014,'bark',6)
    for k in range(n):
        u=2*rr.random()-1;a=rr.random()*6.28;q=(rr.random()**.35);s=sqrt(1-u*u);p=(r*q*s*cos(a),r*q*s*sin(a),c+H*.33*q*u);leaf(b,p,a+rr.random()-.5,.5*u+.3*rr.random(),ls*(.7+.6*rr.random()),ls*.42,mt if k%4 else 'leaf2',.9,2)
def drac(b,H,seed,kind,pr,ph):
    pot(b,pr,ph,kind);rr=random.Random(seed)
    for s in range(5):
        a=s*1.26;h=ph+H*(.35+.6*s/5);x,y=.1*cos(a),.1*sin(a);b.tube([(x*.6,y*.6,ph*.85),(x,y,h)],.013,'bark',6)
        for k in range(38): az=k*2.4;leaf(b,(x,y,h-.06+.12*k/38),az,1.35-1.5*rr.random(),.42*(.7+.4*rr.random()),.026,'leaf3' if k%3 else 'leaf',.7,3)
tbl('palm_a',lambda b:palm(b,1.9,15,1));tbl('palm_b',lambda b:palm(b,1.5,13,2,'pot_dark',.24,.62));tbl('ficus',lambda b:tree(b,1.25,3,'leaf','pot_clay',.3,.5));tbl('ficus_d',lambda b:tree(b,1.7,4,'leaf3','pot_dark',.26,.6,460,.45,.12));tbl('drac',lambda b:drac(b,1.5,5,'pot_clay',.28,.45));tbl('drac_d',lambda b:drac(b,1.5,6,'pot_dark',.25,.6))
def shrub(b,w=1.0):
    rr=random.Random(8)
    for k in range(int(130*w)): a=rr.random()*6.28;leaf(b,(w*(rr.random()-.5),.2*(rr.random()-.5),.02),a,1.35-.9*rr.random(),.24+.2*rr.random(),.075,('leaf','leaf2','leaf3')[k%3],1.1,3)
tbl('shrub',shrub)
def lav(b):
    b.box(-.6,-.25,0,.6,.25,.42,'pot_dark',bev=.02);rr=random.Random(9)
    for k in range(260): leaf(b,(1.1*(rr.random()-.5),.4*(rr.random()-.5),.4),rr.random()*6.28,1.5-.8*rr.random(),.2+.18*rr.random(),.016,'leaf2' if k%2 else 'leaf',.5,2)
tbl('planter',lav)
# ---- lamps (hanging: origin at ceiling attach; z negative)
@item
def lantern(b):
    b.tube([(0,0,0),(0,0,-1.0)],.008,'brass',6);b.cyl(0,0,-1.02,-1.0,.05,'brass',16)
    for r,z0,z1 in((.10,-1.14,-1.02),(.15,-1.44,-1.16),(.10,-1.56,-1.46)):
        b.cyl(0,0,z0,z1,r,'e_lamp',20,cap='bt')
        for z in(z0,z1): b.lathe(0,0,z,[(r*1.03,-.008),(r*1.06,0),(r*1.03,.008),(r*.98,0)],'brass',20)
        for k in range(10): a=2*pi*k/10;b.tube([(r*1.02*cos(a),r*1.02*sin(a),z0),(r*1.02*cos(a),r*1.02*sin(a),z1)],.004,'brass',4)
@item
def globes(b):
    b.tube([(0,0,0),(0,0,-.75)],.01,'black',6);b.ball(0,0,-.8,.05,'brass',10)
    for k in range(10):
        a=2*pi*k/10+(.3 if k%2 else 0);L=.55 if k%2 else .38;z=-.8+(.18 if k%2 else -.16);p=(L*cos(a),L*sin(a),z);b.tube([(0,0,-.8),(p[0]*.6,p[1]*.6,-.8+(z+.8)*.4),p],.006,'brass',5);b.ball(*p,.075,'e_lamp',14)
@item
def moroc(b):
    b.tube([(0,0,0),(0,0,-.5)],.009,'black',6)
    for r,z in((.12,-.5),(.24,-.68),(.34,-.9)): b.tube([(r*cos(2*pi*k/20),r*sin(2*pi*k/20),z) for k in range(21)],.008,'black',5)
    for k in range(8): a=2*pi*k/8;b.tube([(0,0,-.42),(.12*cos(a),.12*sin(a),-.5),(.24*cos(a),.24*sin(a),-.68),(.34*cos(a),.34*sin(a),-.9)],.005,'black',4)
    rr=random.Random(2)
    for r,n,z in((.33,9,-.92),(.22,6,-.9),(.08,3,-.9)):
        for k in range(n):
            a=2*pi*k/n;d=.12+.42*rr.random()+(.2 if r<.3 else 0);x,y=r*cos(a),r*sin(a);b.tube([(x,y,z+.1),(x,y,z-d)],.003,'brass',4);b.lathe(x,y,z-d-.12,[(0,-.02),(.012,0),(.045,.04),(.05,.07),(.03,.1),(.012,.13)],'e_lamp',10);b.lathe(x,y,z-d,[(.03,-.02),(.022,.02),(.004,.03)],'brass',8)
@item
def arc(b):
    b.cyl(0,0,0,.05,.17,'marble_b',24);P=[(0,0,.05),(0,0,1.0),(.03,0,1.5),(.2,0,1.88),(.5,0,2.02),(.82,0,1.9),(.98,0,1.66)];b.tube(P,.013,'brass',8);b.lathe(1.0,0,1.36,[(.17,0),(.165,.08),(.12,.18),(.03,.24),(0,.24)],'brass',20);b.ball(1.0,0,1.42,.06,'e_warm',10)
@item
def tlamp(b): b.lathe(0,0,0,[(0,0),(.08,0),(.08,.02),(.04,.04),(.07,.14),(.085,.24),(.05,.38),(.015,.42),(.015,.5)],'brass_dk',16);b.lathe(0,0,.46,[(.19,0),(.15,.28)],'e_lamp',24)
@item
def flamp(b): b.cyl(0,0,0,.03,.15,'black',20);b.tube([(0,0,.03),(0,0,1.35)],.012,'black',6);b.lathe(0,0,1.32,[(.25,0),(.19,.36)],'e_lamp',24)
@item
def sconce(b):  # wall at y=0, projects -y
    b.cyl(0,-.03,-.05,.05,.03,'brass',10);b.tube([(-.13,-.1,0),(0,-.04,.02),(.13,-.1,0)],.009,'brass',6)
    for s in(-1,1): b.lathe(s*.13,-.1,-.17,[(0,0),(.045,.01),(.062,.07),(.055,.16),(.03,.18)],'e_lamp',12)
@item
def track(b): b.box(-.75,-.03,-.62,.75,.03,-.54,'black');b.box(-.73,-.022,-.625,.73,.022,-.619,'e_white');[b.tube([(s*.6,0,0),(s*.6,0,-.55)],.004,'black',4) for s in(-1,1)]
@item
def spot(b): b.cyl(0,0,-.16,0,.04,'ceil_w',12);b.cyl(0,0,-.165,-.16,.03,'e_warm',10)
@item
def pend(b): b.tube([(0,0,0),(0,0,-.9)],.004,'black',4);b.lathe(0,0,-1.16,[(.0,0),(.06,.01),(.115,.08),(.10,.18),(.03,.26)],'e_lamp',14);b.lathe(0,0,-.92,[(.034,0),(.02,.05),(0,.06)],'brass',10)
@item
def crystal(b):
    for k in range(26):
        a=k*2.4;r=.3*sqrt(k/26);z=-.5-.9*((k*7)%26)/26;b.tube([(r*cos(a),r*sin(a),0),(r*cos(a),r*sin(a),z)],.002,'brass',3);b.box(r*cos(a)-.03,r*sin(a)-.03,z-.22,r*cos(a)+.03,r*sin(a)+.03,z,'e_lamp')
# ---- bar bits
def bottle(b,x,y,mt,h=.3,r=.037): b.lathe(x,y,0,[(0,0),(r,0),(r,h*.58),(r*.8,h*.68),(r*.36,h*.76),(r*.36,h*.97),(r*.4,h),(0,h)],mt,10);b.lathe(x,y,0,[(r*1.02,h*.2),(r*1.02,h*.46)],'label',10);b.cyl(x,y,h*.9,h*1.01,r*.42,'brass_dk',8)
def brow(b,seed,n=10,dx=.1):
    rr=random.Random(seed)
    for i in range(n): bottle(b,(i-n/2+.5)*dx,(rr.random()-.5)*.05,rr.choice(['b_green','b_amber','b_clear','b_amber','g_red']),.25+.09*rr.random(),.034+.008*rr.random())
tbl('bot_a',lambda b:brow(b,1));tbl('bot_b',lambda b:brow(b,2))
def gls(b): [wine(b,i*.09-.36,0) for i in range(9)]
tbl('gls_row',gls)
q=B();gls(q);q.v=[(a,b_,-c) for a,b_,c in q.v];q.f=[f[::-1] for f in q.f];I['gls_hang']=q
def jars(b):
    rr=random.Random(6)
    for i in range(6):
        x=i*.16-.4;h=.16+.1*rr.random();b.lathe(x,0,0,[(0,0),(.055,0),(.06,.02),(.06,h),(.04,h+.02)],'g_clear',12);b.cyl(x,0,.005,h*.75,.052,rr.choice(['lemon','tomato','leaf2','label','wood_oak']),10);b.cyl(x,0,h+.02,h+.05,.045,'wood_walnut',10)
tbl('jars',jars)
def dishes(b):
    for i in range(4):
        for k in range(5): b.lathe(i*.27-.4,0,k*.014,[(0,.004),(.08,.004),(.115,.018),(.118,.015),(.08,0)],('china','terra','china','g_blue')[i] if i!=3 else 'china',16)
tbl('dishes',dishes)
@item
def books(b):
    rr=random.Random(7);x=-.4
    while x<.35: w=.02+.03*rr.random();h=.19+.08*rr.random();b.box(x,-.07,0,x+w,.07,h,rr.choice(['f_red','label','f_dgrey','wood_oak','f_blue']));x+=w+.002
@item
def vase(b): b.lathe(0,0,0,[(0,0),(.05,0),(.09,.1),(.07,.22),(.03,.3),(.045,.36),(.035,.36),(0,.3)],'brass_dk',16);b.lathe(.22,0,0,[(0,0),(.05,0),(.07,.07),(.04,.14),(.03,.14)],'china',14)
@item
def pizza(b):
    b.cyl(0,0,.012,.03,.16,'pot_clay',24);b.cyl(0,0,.028,.034,.145,'tomato',24);b.cyl(0,0,0,.012,.19,'wood_walnut',24);rr=random.Random(3)
    for k in range(14): a=rr.random()*6.28;r=.12*sqrt(rr.random());b.cyl(r*cos(a),r*sin(a),.034,.039,.02,rr.choice(['china','leaf2','china','lemon']),8)
@item
def tomat(b): 
    b.lathe(0,0,0,[(0,.01),(.1,.01),(.19,.05),(.195,.045),(.1,0)],'wood_walnut',20);rr=random.Random(5)
    for k in range(13): a=k*2.4;r=.13*sqrt(k/13);b.ball(r*cos(a),r*sin(a),.07+(.03 if r<.06 else 0),.04,'tomato' if k%3 else 'lemon',10,.9)
def sofa(b,w=2.0,fm='fab'):
    b.box(-w/2,-.42,.12,w/2,.42,.3,fm,bev=.04);n=2 if w<2.2 else 3
    for i in range(n): x0=-w/2+.13+(w-.26)*i/n;b.box(x0+.005,-.24,.3,x0+(w-.26)/n-.005,.42,.45,fm,bev=.05);b.box(x0+.01,-.34,.42,x0+(w-.26)/n-.01,-.14,.78,fm,bev=.07)
    b.box(-w/2,-.44,.14,w/2,-.3,.72,fm,bev=.05)
    for s in(-1,1): b.box(s*w/2-(.14 if s>0 else 0),-.44,.14,s*w/2+(0 if s>0 else .14),.42,.6,fm,bev=.05)
    legs(b,w/2-.12,.32,.13,'wood_dark',.016,.0)
tbl('sofa2',lambda b:sofa(b,1.7));tbl('sofa3',lambda b:sofa(b,2.4));tbl('sofa_l',lambda b:sofa(b,2.4,'fab_lea'))
@item
def pillow(b): 
    n=10;R=[]
    for s in(-1,1):
        g=[[( .22*(2*i/n-1)*(1-.08*(1-abs(2*j/n-1))), s*.09*((1-(2*i/n-1)**4)*(1-(2*j/n-1)**4))**.6, .22+.22*(2*j/n-1)*(1-.08*(1-abs(2*i/n-1)))) for i in range(n+1)] for j in range(n+1)]
        b.loft(g if s>0 else g[::-1],'fab',False)
@item
def pillow_i(b):
    n=10
    for s in(-1,1):
        g=[[(.2*(2*i/n-1),s*.085*((1-(2*i/n-1)**4)*(1-(2*j/n-1)**4))**.6,.2+.2*(2*j/n-1)) for i in range(n+1)] for j in range(n+1)]
        b.loft(g if s>0 else g[::-1],'ikat',False)
# ---- подача: вино в ведёрке, хлеб, салат; напольные фонари, стойка хостес, бра-люстра
@item
def srv_wine(b):
    b.lathe(0,0,0,[(0,.003),(.062,.003),(.07,.02),(.082,.15),(.088,.158),(.08,.155),(.066,.03),(0,.02)],'steel',20)
    for k in range(14): a=k*2.4;q=.055*sqrt(k/14);b.box(q*cos(a)-.014,q*sin(a)-.014,.115,q*cos(a)+.014,q*sin(a)+.014,.143,'g_clear')
    P=lambda z:(.018+.12*z,.0,z+.02);R=[(0,0),(.036,0),(.036,.17),(.03,.2),(.0135,.23),(.0135,.29),(.015,.3)]
    b.loft([[(P(h)[0]+max(q,.001)*cos(2*pi*k/12),max(q,.001)*sin(2*pi*k/12),P(h)[2]) for k in range(12)] for q,h in R],'b_green',True,False,True)
    b.loft([[(P(h)[0]+.0155*cos(2*pi*k/10),.0155*sin(2*pi*k/10),P(h)[2]) for k in range(10)] for h in(.245,.302)],'brass',True,False,True)
@item
def srv_bread(b):
    b.box(-.12,-.075,0,.12,.075,.014,'wood_oak',bev=.006)
    for i in range(4):
        x=-.075+i*.045;b.loft([[(x+o,.045*cos(2*pi*k/14),.014+.03+.032*sin(2*pi*k/14)) for k in range(14)] for o in(-.013,-.008,.008,.013)],'crust',True,True,True)
        for sd in(-1,1): b.loft([[(x+sd*.0137,q*.038*cos(2*pi*k/12),.044+q*.026*sin(2*pi*k/12)) for k in range(12)] for q in(1,.02)],'label',True)
    b.lathe(.09,.045,.014,[(0,0),(.022,0),(.026,.022),(.022,.022),(0,.015)],'china',12)
@item
def srv_salad(b):
    b.lathe(0,0,0,[(0,.004),(.045,.004),(.05,.012),(.1,.05),(.108,.062),(.1,.058),(.05,.02),(0,.018)],'china',24);rr=random.Random(12)
    for k in range(46): a=rr.random()*6.28;q=.075*sqrt(rr.random());leaf(b,(q*cos(a),q*sin(a),.035+.02*rr.random()),a+rr.random(),.5+.7*rr.random(),.05,.03,('leaf2','leaf','leaf2')[k%3],1.2,2)
    for k in range(7): a=k*2.4;q=.065*sqrt(k/7);b.ball(q*cos(a),q*sin(a),.063,.013,'tomato' if k%3 else 'lemon',8,.9)
@item
def flantern(b):  # фонарь на полу
    for z in(0,.5): b.box(-.13,-.13,z,.13,.13,z+.02,'brass_dk')
    for sx in(-1,1):
        for sy in(-1,1): b.box(sx*.12-.008,sy*.12-.008,.02,sx*.12+.008,sy*.12+.008,.5,'brass_dk')
    for sx,sy in((0,1),(0,-1),(1,0),(-1,0)):
        for k in range(-2,3): b.box(sx*.12+(k*.045 if sx==0 else 0)-.003,sy*.12+(k*.045 if sy==0 else 0)-.003,.02,sx*.12+(k*.045 if sx==0 else 0)+.003,sy*.12+(k*.045 if sy==0 else 0)+.003,.5,'brass_dk')
    b.loft([[(q*x,q*y,z) for x,y in((1,1),(-1,1),(-1,-1),(1,-1))] for q,z in((.13,.52),(.05,.62),(.02,.66))],'brass_dk',True,False,True);b.tube([(.04*cos(a),0,.69+.04*sin(a)) for a in[2*pi*k/12 for k in range(13)]],.006,'brass_dk',5)
    b.cyl(0,0,.02,.24,.045,'label',14);b.cyl(0,0,.24,.27,.03,'e_warm',10)
@item
def host(b):  # стойка хостес с планшетом и лампой
    b.box(-.5,-.24,0,.5,.24,.06,'black');b.box(-.46,-.2,.06,.46,.2,1.04,'wood_walnut');[b.box(-.44+i*.11,-.215,.08,-.41+i*.11,-.2,1.02,'brass_dk') for i in range(9)];b.box(-.52,-.26,1.04,.52,.24,1.085,'marble_b',bev=.01)
    b.box(.05,-.1,1.09,.33,.1,1.1,'black');b.box(-.08,-.12,1.087,-.0,.1,1.1,'f_red');b.lathe(-.34,.02,1.085,[(0,0),(.07,0),(.07,.012),(.008,.02),(.008,.24)],'brass',14);b.lathe(-.34,.02,1.3,[(.085,0),(.05,.11)],'e_lamp',16)
@item
def sculpt(b):  # золотая скульптура-лепесток на чёрной базе
    b.loft([[(w*(.03+.15*sin(pi*t)**.8)+.12*sin(t*2.4),d*(.3+.7*sin(pi*t)),.14+1.65*t) for w,d in((-1,0),(-.5,.035),(0,.05),(.5,.035),(1,0),(.5,-.035),(0,-.05),(-.5,-.035))] for t in[i/20 for i in range(21)]],'brass',True,True,True);b.cyl(0,0,0,.16,.15,'black',28)
def build(col):
    o={}
    for k,b in I.items(): o[k]=b.obj(k,col,smooth=40,out=True)
    return o
