from items import *
class Hall:
    def __init__(s,id,H): s.id=id;s.H=H;s.b=B();s.items=[];s.lights=[];s.tables=[];s.block=[];s.fire=[];s.spots=[]
    def put(s,m,x,y,z=0,r=0,k=1,c=None): s.items.append([m,round(x,3),round(y,3),round(z,3),round(r,4),k,c])
    def L(s,kind,x,y,z,p,c='#ffc58a',size=.2,rot=None,size2=None): s.lights.append((kind,x,y,z,p,c,size,rot,size2))
    def wall(s,x0,y0,x1,y1,z0,z1,mt,g,uv=None): s.b.quad((x0,y0,z0),(x1,y1,z0),(x1,y1,z1),(x0,y0,z1),mt+'@'+g,uv)
    def box(s,x0,y0,z0,x1,y1,z1,mt,g='b',skip=''): s.b.box(x0,y0,z0,x1,y1,z1,mt+'@'+g,skip)
    def solid(s,x0,y0,x1,y1): s.block.append([x0,y0,x1,y1])
    def art(s,cx,cy,cz,w,h,mt,face,g):
        dx,dy={'s':(1,0),'n':(-1,0),'w':(0,-1),'e':(0,1)}[face];nx,ny=dy,-dx  # picture looks toward face
        for o,m,k in((.0,'wood_dark',1.07),(.03,mt,1)):
            a,b=w/2*k,h/2*(k if k==1 else 1.1);px,py=cx+nx*(.03+o),cy+ny*(.03+o);s.b.quad((px-dx*a,py-dy*a,cz-b),(px+dx*a,py+dy*a,cz-b),(px+dx*a,py+dy*a,cz+b),(px-dx*a,py-dy*a,cz+b),m+'@'+g,1 if k==1 else None)
    def table(s,id,m,x,y,n,ch,cols,st,cen,zone,note,rot=0,bench='',ends=False,view=None):
        D={'t_city2':(.8,.8),'t_city4':(1.3,.85),'t_city8':(3,1),'t_city12':(4.8,1.05),'t_ember2':(.8,.75),'t_ember4':(1.3,.9),'t_ember8':(2.8,1),'t_mar2':(.8,.8),'t_mar4':(1.35,.9),'t_mar8':(2.7,1),'t_set2':(.8,.8),'t_set4':(1.35,.85),'t_set14':(5.2,1.15),'t_wine8':(2.8,1),'t_round4':(1.1,),'t_round6':(1.5,),'t_em_round':(1.1,),'t_ci_round':(1.0,),'low_a':(.76,),'low_b':(.6,),'low_c':(.84,)}[m]
        s.put(m,x,y,0,rot);z=.747 if m[0]=='t' else .47;S=[];c,t=cos(rot),sin(rot);W=lambda a,b:(x+a*c-b*t,y+a*t+b*c)
        if len(D)==1:
            r=D[0]/2
            for i in range(n):
                a=2*pi*i/n+rot;out=r+(.22 if m[0]=='t' else .55);S.append((x+out*cos(a),y+out*sin(a),a+pi/2,'c'));
                if st: s.put(st,x+(r-.17)*cos(a),y+(r-.17)*sin(a),z,a+pi/2)
        else:
            w,d=D;e=2 if ends else 0;k=(n-e)//2
            for sd in(-1,1):
                kk=k if sd<0 or (n-e)%2==0 else n-e-k
                for i in range(kk):
                    a=(-w/2+w*(i+.5)/kk);p=W(a,sd*(d/2+.2));rr=rot+(0 if sd<0 else pi);b=bench and ((sd>0)==(bench=='+'))
                    S.append((*p,rr,'b' if b else 'c'))
                    if st: q=W(a,sd*(d/2-.17));s.put(st,*q,z,rr)
            if ends:
                for sd in(-1,1):
                    p=W(sd*(w/2+.2),0);rr=rot+(pi/2 if sd>0 else -pi/2);S.append((*p,rr,'c'))
                    if st: q=W(sd*(w/2-.17),0);s.put(st,*q,z,rr)
        for i,(a,b,r,k) in enumerate(S):
            if k=='c': s.put(ch,a,b,0,r+(random.random()-.5)*.12,1,cols[i%len(cols)])
        if cen:
            if len(D)==2 and D[0]>2.5:
                for i in range(int(D[0]/1.3)): p=W(-D[0]/2+D[0]*(i+.5)/int(D[0]/1.3),0);s.put(cen if i%2==0 else 'flowers' if D[0]>4 else cen,*p,z,rot)
            else: s.put(cen,x,y,z,rot+.4)
        if m[0]=='t' and st:
            k=len(s.tables);sv=('srv_bread','srv_wine','srv_salad',None)[k%4]
            if len(D)==2 and 1.2<D[0]<2.5 and sv: s.put(sv,*W(.44 if k%2 else -.44,0),z,rot+.3*(k%3))
            elif len(D)==2 and D[0]>2.5:
                for i,q in enumerate(('srv_bread','srv_salad','srv_wine','srv_bread')[:int(D[0]/1.3)]): s.put(q,*W(-D[0]/2+D[0]*(i+1)/int(D[0]/1.3)-.12,.0),z,rot+.2*i)
        s.tables.append(dict(id=id,x=round(x,2),y=round(y,2),seats=n,zone=zone,note=note,size=D,rot=rot,seat=[[round(a,2),round(b,2),round(r,3)] for a,b,r,k in S],view=view))
        r=max(D)/2;ww,dd=(D[0]/2,D[-1]/2) if abs(cos(rot))>.7 else (D[-1]/2,D[0]/2);s.solid(x-ww-.12,y-dd-.12,x+ww+.12,y+dd+.12)
    def plant(s,m,x,y,k=1,z=0): s.put(m,x,y,z,random.random()*6,k);z==0 and s.solid(x-.3,y-.3,x+.3,y+.3)
    def bench(s,x0,y0,x1,y1,face,fm,h=1.0,g='b',back=None,base='wood_dark'):
        back=back or fm;d=.17
        s.box(x0,y0,0,x1,y1,.12,'black',g);s.box(x0,y0,.12,x1,y1,.36,base,g);sx0,sy0,sx1,sy1=x0,y0,x1,y1
        if face=='s': s.b.box(x0,y1-d,.36,x1,y1,h,back+'@'+g,bev=.05);sy1-=d
        if face=='n': s.b.box(x0,y0,.36,x1,y0+d,h,back+'@'+g,bev=.05);sy0+=d
        if face=='w': s.b.box(x1-d,y0,.36,x1,y1,h,back+'@'+g,bev=.05);sx1-=d
        if face=='e': s.b.box(x0,y0,.36,x0+d,y1,h,back+'@'+g,bev=.05);sx0+=d
        L=max(sx1-sx0,sy1-sy0);n=max(1,round(L/1.1))
        for i in range(n):
            if sx1-sx0>sy1-sy0: s.b.box(sx0+L*i/n+.004,sy0-.02,.36,sx0+L*(i+1)/n-.004,sy1,.47,fm+'@'+g,bev=.04)
            else: s.b.box(sx0,sy0+L*i/n+.004,.36,sx1,sy0+L*(i+1)/n-.004,.47,fm+'@'+g,bev=.04)
        s.solid(x0,y0,x1,y1)
    def shelf(s,x0,x1,y,z0,z1,nx,nz,mt,g,back=None,fill=(),dep=.28,sgn=-1):
        # shelves on wall facing -y (sgn=-1): back at y
        ya,yb=(y-dep,y) if sgn<0 else (y,y+dep)
        if back: s.b.quad((x0,yb-.01,z0),(x1,yb-.01,z0),(x1,yb-.01,z1),(x0,yb-.01,z1),back+'@'+g) if sgn<0 else s.b.quad((x1,ya+.01,z0),(x0,ya+.01,z0),(x0,ya+.01,z1),(x1,ya+.01,z1),back+'@'+g)
        for i in range(nz+1): z=z0+(z1-z0)*i/nz;s.box(x0,ya,z-.015,x1,yb,z+.015,mt,g)
        for i in range(nx+1): x=x0+(x1-x0)*i/nx;s.box(x-.015,ya,z0,x+.015,yb,z1,mt,g)
        c=0
        for i in range(nx):
            for j in range(nz):
                if fill:
                    f=fill[(i*5+j*3+c)%len(fill)];c+=1
                    if f: w=(x1-x0)/nx;s.put(f,x0+w*(i+.5),(ya+yb)/2,z0+(z1-z0)*j/nz+.016,0 if sgn<0 else pi,min(1,w/1.02))
    def frame_glass(s,H,step=2.0,col='black',sill=.0,hs=(2.7,),y=-8,x0=-12,x1=12):
        n=int(round((x1-x0)/step))
        for i in range(n+1): x=x0+(x1-x0)*i/n;s.box(x-.045,y-.08,sill,x+.045,y+.05,H,col,'s')
        for z in(sill+.05,*hs,H-.05): s.box(x0,y-.07,z-.04,x1,y+.04,z+.04,col,'s')
        s.b.quad((x1,y,sill),(x0,y,sill),(x0,y,H),(x1,y,H),'glasspane@g')
    def curtain(s,x,y,w,z1,mt,g='s',ax='x',z0=.02):
        n=int(w*16);A=[]
        for i in range(n+1): a=-w/2+w*i/n;o=.07*sin(i*1.55)+.02*sin(i*.7);A.append((x+a,y+o) if ax=='x' else (x+o,y+a))
        s.b.loft([[(p[0],p[1],z0) for p in A],[(p[0]*1,p[1],(z0+z1)/2) for p in A],[(p[0],p[1],z1) for p in A]],mt+'@'+g,False);s.b.loft([[(p[0],p[1]+.012,z1) for p in A],[(p[0],p[1]+.012,z0) for p in A]],mt+'@'+g,False)
    def daylight(s,H,w=24,y=-8.25,p=1.): s.day=dict(H=H,w=w,y=y,p=p)
TAU=2*pi
def ringpts(cx,cy,r,z,n=64,a0=0,a1=TAU): return [(cx+r*cos(a0+(a1-a0)*k/n),cy+r*sin(a0+(a1-a0)*k/n),z) for k in range(n)]
def ring(h,cx,cy,prof,mt,g='b',n=64): h.b.loft([ringpts(cx,cy,r,z,n) for r,z in prof],mt+'@'+g,True,uv=None)
def disc(h,cx,cy,r,z,mt,g='b',n=64,up=True): p=ringpts(cx,cy,r,z,n);h.b.face(p if up else p[::-1],mt+'@'+g)
# ============================================================ CITY 21
def city():
    random.seed(1);h=Hall('city',4.8);H=4.8;b=h.b
    arc=lambda x,o=0:-8-2.2*(1-(x/12)**2)+o
    xs=[-12+24*i/32 for i in range(33)]
    b.loft([[(x,8,0) for x in xs][::-1],[(x,arc(x,1.05),0) for x in xs][::-1]],'fl_walnut@b',False)
    b.loft([[(x,arc(x,1.05),0) for x in xs][::-1],[(x,arc(x),0) for x in xs][::-1]],'marble_w@b',False)
    for i in range(0,32,2): x0,x1=xs[i]+.12,xs[i+1]+.35;b.face([(x0,arc(x0,.32),.004),(x1,arc(x1,.32),.004),(x1,arc(x1,.62),.004),(x0,arc(x0,.62),.004)],'black@b')
    b.loft([[(x,arc(x),H) for x in xs][::-1],[(x,8,H) for x in xs][::-1]],'ceil_w@c',False)
    lean=.55
    for i in range(0,33,2):
        x=xs[i];y=arc(x);b.tube([(x,y+.03,0),(x,y+.03-lean,H)],.075,'frame@s',4)
    for z in(.06,1.05,3.35,H-.06): b.tube([(x,arc(x,.03)-lean*z/H,z) for x in xs],.05,'frame@s',4)
    b.loft([[(x,arc(x),0) for x in xs][::-1],[(x,arc(x)-lean,H) for x in xs][::-1]],'glasspane@g',False)
    for X,g in((-12,'w'),(12,'e')):
        for i in range(9): y=8-16*i/8;h.box(X-.06,y-.06,0,X+.06,y+.06,H,'frame',g)
        for z in(.06,1.05,3.35,H-.06): h.box(X-.05,-8,z-.05,X+.05,8,z+.05,'frame',g)
        p=[(X,-8,0),(X,8,0),(X,8,H),(X,-8,H)];b.face(p if X<0 else p[::-1],'glasspane@g')
    h.wall(-12,8,12,8,0,H,'plaster_sand','n')
    h.box(-12,7.92,0,12,8,.14,'wood_walnut','n')
    # slatted bulkhead over banquettes
    b.quad((-12,2.4,H-.02),(-12,5.4,3.35),(2.4,5.4,3.35),(2.4,2.4,H-.02),'ribs_brown@c',[(0,0),(0,2.2),(9,2.2),(9,0)]);b.v[-4:]=b.v[-4:]
    b.quad((-12,5.4,3.35),(-12,8,3.35),(2.4,8,3.35),(2.4,5.4,3.35),'ceil_w@c');b.face([(2.4,2.4,H),(2.4,5.4,3.35),(2.4,8,3.35),(2.4,8,H)],'plaster_sand@c')
    b.tube([(-12,5.42,3.38),(2.4,5.42,3.38)],.018,'e_led@c',6)
    # ceiling ribbons
    for k,(a,w,p) in enumerate(((1.1,.22,0),(.9,.2,1.7),(1.2,.18,3.4))):
        P=[(-11+22*i/60,-4.2+a*1.4*sin(i/60*7+p)+k*.3) for i in range(61)]
        b.loft([[(x,y+w,H) for x,y in P],[(x,y+w,H-.13-.035*k) for x,y in P],[(x,y-w,H-.13-.035*k) for x,y in P],[(x,y-w,H) for x,y in P]],'ceil_w@c',False)
        b.tube([(x,y-w-.02,H-.015) for x,y in P],.014,'e_led@c',5)
        for i in range(4,60,8): h.put("spot",P[i][0],P[i][1],H-.1-.035*k);h.spots.append((P[i][0],P[i][1]))
    # banquettes
    for i in range(3):
        x0=-11.6+i*4.6;h.bench(x0+.12,7.15,x0+4.3,7.95,'s','f_beige',1.25,'b','ribs_grey')
        for x in(x0,x0+4.36): b.loft([[(x+o,7.95,0),(x+o,7.95,1.75),(x+o,7.7,1.75),(x+o,7.45,1.55),(x+o,7.2,1.05),(x+o,6.95,.85),(x+o,6.9,0)] for o in(0,.14)],'f_cream@b',True,True,True)
    # branch relief
    for cx in(-9.3,-.2):
        rr=random.Random(3);P=[(cx-1.5+3*i/12,7.94,2.25+.25*sin(i*.7)) for i in range(13)];b.tube(P,.03,'stone@n',6,[.035-.002*i for i in range(13)])
        for i in range(46):
            q=P[rr.randrange(13)];x,z=q[0]+rr.uniform(-.35,.35),q[2]+rr.uniform(-.33,.33);a=rr.random()*6.28;L=.15
            b.loft([[(x+L*t*cos(a)-w*sin(a),7.93-.05*sin(pi*t)-(.03 if w==0 else 0),z+L*t*sin(a)+w*cos(a)) for w in(-.05*sin(pi*t),0,.05*sin(pi*t))] for t in(.02,.3,.6,.98)][::-1],'stone@n',False)
    h.box(-6.6,7.7,1.7,-2.8,7.98,3.05,'wood_walnut','n');h.shelf(-6.5,-2.9,7.7,1.75,3.0,4,2,'wood_walnut','n','e_arch',('vase','books','jars','dishes','vase'),.26)
    # columns
    for x,y in((-7.2,-5.2),(.4,-5.9),(8,-5.0)): ring(h,x,y,((.45,0),(.45,H)),'plaster_sand','b',32);ring(h,x,y,((.48,0),(.48,.12),(.45,.12)),'copper','b',32);h.solid(x-.5,y-.5,x+.5,y+.5)
    # ROUND BAR
    X,Y=6.4,1.2;disc(h,X,Y,3.75,.006,'marble_b');disc(h,X,Y,3.45,.009,'marble_w')
    ring(h,X,Y,((2.12,.02),(2.12,.12),(2.3,.14),(2.3,1.0)),'brass');ring(h,X,Y,((2.1,.03),(2.16,.1)),'e_led')
    for k in range(18): a=TAU*k/18;b.box(X+2.31*cos(a)-.03,Y+2.31*sin(a)-.03,.14,X+2.31*cos(a)+.03,Y+2.31*sin(a)+.03,1.0,'wood_walnut@b')
    ring(h,X,Y,((2.3,1.02),(2.62,1.02),(2.64,1.05),(2.62,1.08),(1.75,1.08),(1.75,1.0)),'marble_b');ring(h,X,Y,((1.75,1.0),(1.75,0)),'wood_dark')
    ring(h,X,Y,((.42,0),(.42,H)),'wood_walnut','b',32);ring(h,X,Y,((1.0,0),(1.0,.9),(.42,.9)),'marble_b','b',32);ring(h,X,Y,((.9,1.35),(.9,1.38),(.43,1.38)),'brass','b',32)
    ring(h,X,Y,((4.6,H-.01),(3.4,4.05),(2.45,4.05))[::-1],'ribs_grey','c')
    ring(h,X,Y,((2.44,4.06),(2.48,3.95),(2.44,3.84)),'brass_dk','b');ring(h,X,Y,((2.3,3.84),(2.3,3.02)),'e_white','b');ring(h,X,Y,((2.36,3.84),(2.36,3.02)),'mesh_brass','b')
    for k in range(12): a=TAU*k/12;b.box(X+2.4*cos(a)-.035,Y+2.4*sin(a)-.035,3.0,X+2.4*cos(a)+.035,Y+2.4*sin(a)+.035,3.9,'brass_dk@b')
    ring(h,X,Y,((2.2,2.94),(2.75,2.94),(2.78,2.99),(2.75,3.04),(2.3,3.04)),'brass','b');ring(h,X,Y,((2.2,2.94),(1.2,2.94),(1.2,3.04)),'wood_dark','b');ring(h,X,Y,((2.25,2.93),(2.5,2.93)),'e_led','b')
    for k in range(12):
        a=TAU*(k+.5)/12;h.put('bot_a' if k%2 else 'bot_b',X+2.58*cos(a),Y+2.58*sin(a),3.04,a+pi/2,.95);h.put('gls_hang',X+1.75*cos(a),Y+1.75*sin(a),2.93,a+pi/2)
        if k%2: h.put('bot_b',X+.75*cos(a),Y+.75*sin(a),.9,a+pi/2,.45);h.put('gls_row',X+.68*cos(a),Y+.68*sin(a),1.38,a+pi/2,.4)
    for k in range(14):
        a=TAU*(k+.25)/14;h.put('stool',X+2.95*cos(a),Y+2.95*sin(a),0,a+pi/2,1,'#6b625a')
        if k%2==0: h.put('candle',X+2.3*cos(a),Y+2.3*sin(a),1.08)
    h.solid(X-2.7,Y-2.7,X+2.7,Y+2.7)
    be,gr,sa=['#cbb69d'],['#6d7565','#7a8070'],['#b9a184','#cbb69d']
    for i,x in enumerate((-10.4,-8.6,-5.8,-4.0,-1.2,.6)): h.table(f'B{i+1}','t_city4' ,x,6.55,4,'chair_barrel',be,'set_city','cen_city','У диванов','Мягкий диван, рядом витрина с керамикой',bench='+')
    for i,x in enumerate((-10.2,-8.1,-5.2,-2.9,3.0,5.4,10.3)): h.table(f'W{i+1}','t_city4' if i%2 else 't_ci_round',x,arc(x)+2.0,4,'chair_barrel',gr if i%2 else sa,'set_city','cen_city','У панорамы','Первая линия у окна, весь Ташкент внизу',rot=0 if i%2 else pi/4,view=[x*1.2,-40,1])
    h.table('C1','t_city12',-5.6,-1.6,12,'chair_barrel',['#4d5145','#3c4a5a'],'set_city','cen_city','Центр зала','Длинный стол для компании и праздника',ends=True)
    for i,(x,y) in enumerate(((-10,2.0),(-7.2,2.6),(-4.4,2.0),(-1.4,2.6))): h.table(f'C{i+2}','t_city4' if i%2 else 't_ci_round',x,y,4,'chair_barrel',gr if i%2 else be,'set_city','cen_city','Центр зала','Видно и бар, и город',rot=pi/4 if i%2==0 else 0)
    h.table('C6','t_ci_round',.6,-2.2,4,'chair_barrel',gr,'set_city','cen_city','Центр зала','Рядом с круглым баром',rot=pi/4)
    h.table('C7','t_city4',4.0,-4.3,4,'chair_barrel',be,'set_city','cen_city','Центр зала','Между баром и окном');h.table('C8','t_ci_round',10.2,-3.3,4,'chair_barrel',sa,'set_city','cen_city','У панорамы','Угол с видом на две стороны города',rot=pi/4,view=[40,-20,1])
    h.table('C9','t_city8',-3.2,-4.5,8,'chair_barrel',gr,'set_city','cen_city','Центр зала','Стол на восьмерых между колоннами');h.table('C10','t_ci_round',-10.3,-3.6,4,'chair_barrel',be,'set_city','cen_city','У панорамы','Тихий край зала у западного окна',rot=pi/4,view=[-40,-10,1])
    # lounge NE
    b.quad((7.0,4.6,.01),(11.6,4.6,.01),(11.6,7.7,.01),(7.0,7.7,.01),'rug_dk@b',[(0,0),(0,1),(1,1),(1,0)])
    h.put('sofa3',9.2,7.35,0,pi,1,'#a8937c');h.solid(8,6.9,10.4,7.9)
    for k,c in enumerate(('#6b625a','#d8cbb8','#8e8377','#d8cbb8')): h.put('pillow',8.4+k*.5,7.45,.44,pi+.1*k,.9,c)
    h.table('L1','low_a',9.2,6.0,3,'armchair',['#8a7964','#6d7565'],None,'candle','Лаунж','Диван и кресла у подвесного камина',rot=-pi/2)
    h.put('flamp',7.4,7.4);h.put('flamp',11.4,7.4);h.put('books',10.9,7.88,1.2)
    ring(h,11,5.2,((.0,.62),(.3,.66),(.52,.85),(.56,.98),(.5,.98),(.3,.8),(.0,.76)),'black','b',28);ring(h,11,5.2,((.56,1.28),(.5,1.45),(.2,1.75),(.16,1.9),(.16,H)),'black','b',28);h.box(11.0,5.62,.9,11.03,5.74,1.35,'black');h.box(10.98,4.66,.9,11.02,4.78,1.35,'black');h.solid(10.4,4.6,11.6,5.8);h.fire.append([11,5.2,.8,.5])
    for x,y,m in((-11.3,-6.9,'ficus_d'),(-7.2,-4.0,'drac_d'),(-6.1,-5.2,'drac_d'),(.4,-4.7,'palm_b'),(1.7,-5.9,'drac_d'),(8,-3.8,'ficus_d'),(11.3,-6.4,'palm_b'),(2.6,7.3,'ficus_d'),(-11.5,4.4,'drac_d'),(5.2,7.4,'palm_b')): h.plant(m,x,y)
    h.box(3.4,7.5,0,4.9,7.98,1.1,'wood_walnut','n');h.put('vase',3.9,7.7,1.1);h.put('tlamp',4.5,7.7,1.1)
    for i,x in enumerate((-10,-8,-6,-4,-2,0,2)): h.L('spot',x,6.4,3.3,42,'#ffcf9a',.08)
    for x,y in h.spots: h.L('spot',x,y,H-.3,55,'#ffd0a0',.08)
    for k in range(6): a=TAU*k/6;h.L('point',X+2.05*cos(a),Y+2.05*sin(a),2.7,26,'#ffd6a6',.12);h.L('point',X+2.55*cos(a),Y+2.55*sin(a),.12,5,'#ffb469',.05);h.L('point',X+2.9*cos(a),Y+2.9*sin(a),3.5,14,'#ffe2c0',.15)
    h.L('point',11,5.2,1.0,22,'#ff7a2a',.12);h.L('point',7.4,7.4,1.5,16);h.L('point',11.4,7.4,1.5,16);h.L('area',-4.7,5.3,3.42,60,'#ffc480',14,(pi,0,0),.1);h.L('point',-4.7,7.4,2.4,12)
    h.art(4.9,7.98,2.35,2.6,1.5,'canvas_b','s','n');h.L('spot',4.9,6.9,H-.3,46,'#ffd2a0',.07);h.put('host',3.6,4.6,0,pi+.25);h.solid(3.1,4.2,4.1,5.0)
    for x in(3.3,6.5): h.put('sconce',x,7.96,2.4);h.L('point',x,7.6,2.3,9,'#ffc78a',.08)
    for x,y in((-11.4,3.6),(-11.4,-.6)): h.put('planter',x,y,0,pi/2,1);h.solid(x-.3,y-.65,x+.3,y+.65)
    for x,y in((2.7,6.9),(-11.5,-5.6),(11.5,-5.2)): h.put('flantern',x,y,0,.3,1.1);h.L('point',x,y,.4,5,'#ffb060',.08)
    h.daylight(H,25,-10.6,1.25);h.side=True
    h.cam=dict(orbit=[2,-18,15],tgt=[-.5,-.6,.6],eye=[-10.9,-.4,1.62,6,1.2,1.7]);return h
# ============================================================ EMBER
def ember():
    random.seed(2);h=Hall('ember',4.3);H=4.3;b=h.b
    b.quad((-12,-8,0),(12,-8,0),(12,8,0),(-12,8,0),'fl_dark@b',None);b.quad((-12,8,H),(12,8,H),(12,-8,H),(-12,-8,H),'ceil_dark@c',None)
    h.wall(-12,8,12,8,0,H,'wood_rose','n');h.wall(12,8,12,-8,0,H,'ribs_red','e');h.wall(-12,-8,-12,8,0,H,'ribs_red','w')
    h.box(-12,7.9,0,12,8,.2,'black','n');h.box(11.93,-8,0,12,8,1.0,'wood_rose','e');h.box(-12,-8,0,-11.93,8,1.0,'wood_rose','w')
    h.frame_glass(H,2.4,'black',.45,(3.3,));h.box(-12,-8.1,0,12,-7.75,.45,'wood_rose','s')
    for x in(-11.4,-7.2,-2.4,2.4,7.2,11.4): h.curtain(x,-7.6,1.0,H-.05,'cur_dark')
    h.box(-12,-7.5,H-.16,12,-7.45,H,'black','c')
    # slatted centre ceiling
    for i in range(46): x=-11.5+i*.5;h.box(x,-1.2,H-.2,x+.09,3.6,H-.08,'wood_rose','c','t')
    for y in(-1.25,3.65): h.box(-11.6,y-.05,H-.26,11.6,y+.05,H,'brass_dk','c','t');b.tube([(-11.5,y,H-.27),(11.5,y,H-.27)],.012,'e_led@c',5)
    # BAR north
    h.box(-7.5,5.0,.1,4.5,5.55,1.05,'onyx','b','t');h.box(-7.6,4.8,1.05,4.6,5.75,1.12,'marble_b');h.box(-7.5,5.05,0,4.5,5.5,.1,'black');b.tube([(-7.5,4.78,.22),(4.5,4.78,.22)],.022,'brass@b',8);h.box(-7.5,5.55,.1,4.5,5.6,1.05,'wood_dark')
    h.solid(-7.7,4.7,4.7,8)
    h.box(-7.5,7.35,0,4.5,7.95,.95,'wood_dark','n');h.box(-7.55,7.3,.95,4.55,7.95,1.0,'marble_b','n')
    # arch
    cx,r=-1.5,1.7;A=[(cx+r*cos(pi*k/24),7.93,2.35+r*sin(pi*k/24)*.98) for k in range(25)];b.face([(cx-r,7.93,1.0),(cx+r,7.93,1.0)]+A,'e_arch@n')
    for q,m,w in((r+.02,'brass',.07),(r+.14,'brass_dk',.05)): b.tube([(cx-q,7.9,1.0)]+[(cx-q*cos(pi*k/24),7.9,2.35+q*sin(pi*k/24)*.98) for k in range(25)]+[(cx+q,7.9,1.0)],w,m+'@n',6)
    for dx in(-.85,0,.85): b.box(cx+dx-.025,7.86,1.0,cx+dx+.025,7.92,2.35+sqrt(max(0,r*r-dx*dx))*.97,'black@n')
    b.box(cx-r,7.86,2.3,cx+r,7.92,2.36,'black@n')
    for x0,x1 in((-7.4,-3.5),(.5,4.4)): h.shelf(x0,x1,7.95,1.05,3.75,4,5,'wood_dark','n','e_red' if 0 else 'ribs_red',('bot_a','bot_b','gls_row','bot_a'),.3);[b.tube([(x0,7.9,1.09+.54*i),(x1,7.9,1.09+.54*i)],.012,'e_red@n',4) for i in range(5)]
    for i in range(12): h.put('bot_a' if i%2 else 'bot_b',-7+i*1.0,7.55,1.0,0,.9)
    for i in range(7): h.put('lantern',-6.9+i*1.8,5.2,H,0,1.12);h.L('point',-6.9+i*1.8,5.2,2.7,30,'#ffcf95',.14)
    for i in range(10):
        h.put('stool',-6.9+i*1.2,4.35,0,(random.random()-.5)*.3,1,'#c9b596');
        if i%2: h.put('candle',-6.6+i*1.2,5.0,1.12)
    for i in range(4): h.L('area',-6+i*3,4.7,.6,8,'#ffd9a8',2.8,(pi/2,0,0),.8)
    for x in(-5.4,2.4): h.L('area',x,7.4,2.4,26,'#ff3a20',3.6,(-pi/2,0,0),2.4)
    h.L('area',-1.5,7.7,2.6,45,'#ffd3a0',3,(-pi/2,0,0),2.6)
    # red partitions with art and banquettes
    for x0,x1,y,a in((-7.2,-4.0,-.1,'art_gold'),(1.2,4.4,-.1,'art_sea')):
        h.box(x0,y-.28,1.0,x1,y+.28,H,'ribs_red');h.box(x0-.03,y-.31,0,x1+.03,y+.31,1.0,'wood_rose');h.box(x0-.03,y-.32,1.0,x1+.03,y+.32,1.05,'brass_dk');h.solid(x0,y-.3,x1,y+.3)
        cx=(x0+x1)/2;h.art(cx,y-.28,2.45,1.7,1.15,a,'s','b');h.art(cx,y+.28,2.45,1.7,1.15,'art_gold' if a=='art_sea' else 'art_sea','n','b')
        for s in(-1.25,1.25): h.put('sconce',cx+s,y-.28,2.5);h.put('sconce',cx+s,y+.28,2.5,pi);h.L('point',cx+s,y-.55,2.35,11,'#ffc78a',.08);h.L('point',cx+s,y+.55,2.35,11,'#ffc78a',.08)
        h.bench(x0+.1,y-1.1,x1-.1,y-.33,'s','f_cream',.95)
        for k in range(5): h.put('pillow',x0+.5+k*.55,y-.6,.46,.1*(k-2),.95,'#b2101d' if k!=2 else '#7a0d16')
        h.L('spot',cx,y-1.6,H-.3,60,'#ffc890',.06);h.L('spot',cx,y+1.6,H-.3,50,'#ffc890',.06)
    or_,cr,ca=['#b4511f','#a8481b'],['#d9ccb6'],['#8b2016','#c9b596']
    for i,x in enumerate((-6.5,-4.8,1.9,3.6)): h.table(f'R{i+1}','t_ember4' if 0 else 't_ember2',x,-1.65,2,'chair_cane',cr,'set_ember','cen_ember','Красная стена','Диван с алыми подушками под картиной',bench='+')
    for i,x in enumerate((-10.3,-7.9,-5.1,-.9,1.5,4.4,7.0,9.9)): h.table(f'W{i+1}','t_ember4',x,-6.05,4,'chair_tub' if i%3==1 else 'chair_cane',or_ if i%3==1 else cr,'set_ember','cen_ember','У окна','Мраморный стол у высокого окна, вид на город',view=[x*1.2,-40,1])
    for i,x in enumerate((-9.6,-2.6,-.2,6.4,9.6)): h.table(f'C{i+1}','t_ember4' if i!=4 else 't_em_round',x,-3.6,4,'chair_tub' if i%2 else 'chair_cane',or_ if i%2 else cr,'set_ember','cen_ember','Зал','Под люстрой из матовых сфер')
    h.table('C6','t_em_round',2.9,-3.9,4,'chair_cane',cr,'set_ember','cen_ember','Зал','Круглый мраморный стол');h.table('C7','t_ember4',-5.9,-3.8,4,'chair_tub',or_,'set_ember','cen_ember','Зал','Кожаные кресла, центр зала')
    h.table('G1','t_ember8',8.4,-.4,8,'chair_tub',or_,'set_ember','cen_ember','Зал','Большой стол для компании',rot=0)
    # lounge west by bar
    b.quad((-11.6,1.2,.01),(-7.4,1.2,.01),(-7.4,6.4,.01),(-11.6,6.4,.01),'rug_dk@b');
    for i,(x,y) in enumerate(((-10.2,4.7),(-9.6,2.2),(-5.6,2.4),(-1.2,2.3),(3.0,2.4))): h.table(f'L{i+1}','low_c',x,y,4 if i<2 else 3,'armchair',or_ if i%2==0 else ['#3d3330','#5a2a1c'],None,'cen_ember','Лаунж у бара','Кожаные кресла, коктейли и барная стойка рядом',rot=.5+i)
    # mirror on west
    M=[(-11.9,4.4+.75*cos(a)*(1 if 1 else 1),2.5+(.55 if sin(a)>0 else -.55)+.75*sin(a)) for a in[TAU*k/40 for k in range(40)]];b.face(M,'mirror@w');b.tube(M+[M[0]],.03,'brass@w',6)
    for y in(-4.5,-1.5): h.art(-11.95,y,2.4,1.6,1.1,'art_gold','e','w')
    for y in(2.6,6.2,-3): h.put('sconce',-11.95,y,2.5,pi/2);h.L('point',-11.6,y,2.35,10,'#ffc78a',.08)
    # open kitchen east
    h.box(6.6,3.6,.1,11.0,4.3,1.05,'navy');h.box(6.5,3.45,1.05,11.1,4.45,1.13,'marble_b');[h.box(6.6+i*.55,3.57,.15,6.63+i*.55,3.6,1.0,'brass') for i in range(9)];h.solid(6.4,3.4,12,8)
    h.box(6.4,7.3,0,11.9,7.95,.95,'steel','n');h.shelf(6.5,11.8,7.96,1.5,3.1,5,3,'brass_dk','n','kt_tile' if 0 else 'marble_w',('dishes','jars','dishes',None),.3)
    h.box(6.6,4.0,3.0,11,4.05,3.03,'brass');b.tube([(6.6,4.0,3.0),(6.6,4.0,H)],.015,'brass@b',6);b.tube([(11,4.0,3.0),(11,4.0,H)],.015,'brass@b',6)
    for i in range(5): h.put('pend',7+i*.95,4.0,H-.1);h.L('spot',7+i*.95,4.0,2.9,26,'#ffd9b0',.05)
    h.L('area',9,5.8,3.9,110,'#ffe9cf',4,(0,0,0),1.6);b.ball(8,3.9,1.2,.3,'g_red@b',20,.9);h.put('pizza',9.3,3.85,1.13);h.put('tomat',10.2,3.9,1.13);h.put('dishes',7.2,3.95,1.13)
    for x,y in((-9.6,-4.2),(-2.6,-3.9),(-.2,-3.9),(6.4,-3.9),(9.6,-3.9),(8.4,-.4)): h.put('globes',x,y,H,random.random(),1.15);h.L('point',x,y,3.1,42,'#ffcfa0',.35)
    for x in(-10,-6,-1.5,3,8): h.L('spot',x,-6,H-.2,48,'#ffc488',.06)
    for x,y in((-10,4.6),(-9.6,2.2),(-5.6,2.4),(-1.2,2.3),(3,2.4)): h.L('spot',x,y,H-.3,46,'#ffb878',.06)
    # golden sculptures + plants
    for x,y in((5.2,-.2),(-3.3,-.2)): h.solid(x-.2,y-.2,x+.2,y+.2)
    for x,y,m in((-11.3,-6.8,'drac_d'),(11.3,-6.8,'ficus_d'),(11.4,1.6,'palm_b'),(5.4,3.4,'drac_d'),(-11.3,.4,'ficus_d'),(-3.2,-7.1,'drac_d'),(5.8,-7.1,'drac_d')): h.plant(m,x,y)
    for y,a in((-5.2,'canvas_a'),(-1.9,'art_sea')): h.art(11.95,y,2.35,1.7,1.25,a,'w','e');h.L('spot',10.7,y,H-.3,44,'#ffc890',.06)
    for y in(-6.9,-3.55,-.3): h.put('sconce',11.95,y,2.45,-pi/2);h.L('point',11.6,y,2.35,10,'#ffc78a',.08)
    h.put('host',6.0,1.4,0,-.5);h.solid(5.5,1.0,6.5,1.8)
    for x,y in((-11.5,-7.2),(11.5,-7.2),(-11.5,7.4),(5.6,-.9)): h.put('flantern',x,y,0,.4,1.15);h.L('point',x,y,.42,6,'#ffb060',.08)
    for x,y in((5.2,-.2),(-3.3,-.2)): h.put('sculpt',x,y,0,.4)
    h.daylight(H,24,-8.3,.9);h.cam=dict(orbit=[3,-19,14],tgt=[0,-.3,.6],eye=[-10.8,-2.6,1.62,2,.5,1.8]);return h
# ============================================================ MAROON
def maroon():
    random.seed(3);h=Hall('maroon',6.2);H=6.2;b=h.b
    b.quad((-12,-8,0),(12,-8,0),(12,8,0),(-12,8,0),'fl_tile@b',None)
    f=lambda t:sqrt(max(0,1-t*t*.985))
    n=16
    for bx in range(3):
        for by in range(2):
            x0,y0=-12+8*bx,-8+8*by
            Z=[[3.9+2.25*max(f(2*i/n-1),f(2*j/n-1))**1.15 for i in range(n+1)] for j in range(n+1)]
            for j in range(n):
                for i in range(n):
                    q=[(i,j),(i,j+1),(i+1,j+1),(i+1,j)];p=[(x0+8*a/n,y0+8*c/n,Z[c][a]) for a,c in q];ew=abs(2*(i+.5)/n-1)>abs(2*(j+.5)/n-1)
                    b.face(p,'plaster_pink@c',[((v[0] if ew else v[1])/.9,(v[1] if ew else v[0])/.9) for v in p])
            cx,cy=x0+4,y0+4;ring(h,cx,cy,((1.25,6.13),(1.2,6.03),(1.05,6.03)),'plaster','c',40);disc(h,cx,cy,1.06,6.06,'e_arch','c',40,False);disc(h,cx,cy,1.06,6.035,'girih_white','c',40,False)
            for a in range(6): X,Y=cx+2.3*cos(a*pi/3+.5),cy+2.3*sin(a*pi/3+.5);h.put('spot',X,Y,5.75);h.L('spot',X,Y,5.55,60,'#ffd2a0',.07)
    for x in(-4,4): h.box(x-.42,-.42,0,x+.42,.42,4.2,'plaster');h.box(x-.46,-.46,0,x+.46,.46,.2,'wood_oak');h.solid(x-.5,-.5,x+.5,.5);[b.lathe(x,0,0,[(.0,0)],'brass@b',4) for _ in()]
    for x in(-12,-4,4,12):
        for y in(-8,8): h.box(x-.4,y-.4,0,x+.4,y+.4,4.1,'plaster','n' if y>0 else 's')
    # north wall: 3 bays
    h.wall(-12,8,12,8,0,H,'ribs_beige','n')
    def arch(cx,y,w,z0,zs,mt,g,off,rows=20): 
        P=[(cx-w,y-off,z0),(cx+w,y-off,z0)]+[(cx+w*cos(pi*k/rows),y-off,zs+w*sin(pi*k/rows)) for k in range(rows+1)];b.face(P,mt+'@'+g);return P
    arch(0,8,1.55,.6,3.3,'e_arch','n',.02);arch(0,8,1.5,.6,3.3,'girih_wood','n',.16);P=arch(0,8,1.5,.6,3.3,'mirror','n',.03) if 0 else None
    E=[(-1.58,7.86,.6)]+[(-1.58*cos(pi*k/24),7.86,3.3+1.58*sin(pi*k/24)) for k in range(25)]+[(1.58,7.86,.6)];b.tube(E,.03,'e_led@n',6);b.tube([(p[0]*1.05,p[1],p[2]+(.05 if p[2]>1 else 0)) for p in E],.05,'wood_oak@n',6)
    for cx,m in((-2.75,'rug_red'),(2.75,'rug_br')): b.quad((cx-.72,7.93,1.7),(cx+.72,7.93,1.7),(cx+.72,7.93,3.9),(cx-.72,7.93,3.9),m+'@n')
    for bx in(-8,8):
        arch(bx,8,2.6,.0,2.4,'plaster_sand','n',.03);arch(bx,8,2.6,.0,2.4,'girih_wood','n',.09);E=[(bx-2.62*cos(pi*k/24),7.9,2.4+2.62*sin(pi*k/24)) for k in range(25)];b.tube([(bx-2.62,7.9,0)]+E+[(bx+2.62,7.9,0)],.05,'wood_oak@n',6)
    # curved ochre banquettes centre north
    for cx in(-2.05,2.05):
        for r0,r1,z0,z1,m in((1.35,1.95,0,.16,'wood_oak'),(1.32,1.95,.16,.46,'f_ochre'),(1.75,2.0,.46,1.05,'f_ochre')):
            A=[pi*.02+pi*.96*k/28 for k in range(29)];e=.05
            b.loft([[(cx+q*cos(a),5.7+q*sin(a),z) for q,z in((r0+e,z0),(r1,z0),(r1,z1-e),(r1-e,z1),(r0+e,z1),(r0,z1-e),(r0,z0+e))] for a in A][::-1],m+'@b',True,True,True)
        for k in range(6): a=.45+k*.45;h.put('pillow_i' if k%2 else 'pillow',cx+1.63*cos(a),5.7+1.63*sin(a),.46,a-pi/2+pi,.85,['#8f1420','#d8cbb5','#6d0f1a'][k%3])
        h.solid(cx-2,5.9,cx+2,7.7)
    ora,wh,bl=['#cf7d4c','#c8754a'],['#ddd3c4'],['#5d6b7e','#66707c'];mix=['#cf7d4c','#5d6b7e']
    for i,cx in enumerate((-2.05,2.05)):
        h.table(f'D{i+1}','t_round6',cx,5.75,6,'chair_duo',ora,'set_maroon','cen_mar','У арки','Полукруглый диван под резной аркой',rot=0)
        T=h.tables[-1];h.items=[q for q in h.items if not(q[0]=='chair_duo' and q[2]>5.8 and abs(q[1]-cx)<1.4)]
        h.put('arc',cx+(-2.25 if i==0 else 2.25),6.6,0,-.5 if i==0 else pi+.5);h.L('point',cx+(-1.35 if i==0 else 1.35),6.1,1.5,16,'#ffcb8c',.08)
    # east: painting wall and cream banquette
    h.wall(12,8,12,-8,0,H,'gold_wall','e');h.box(11.75,-3.2,0,12,3.2,.95,'plaster','e');h.box(11.82,-2.5,1.35,11.97,2.5,3.35,'plaster','e');h.art(11.84,0,2.35,4.6,1.8,'art_maroon','w','e')
    A=[(11.93,-3.1*cos(pi*k/24),3.4+1.9*sin(pi*k/24)) for k in range(25)];b.face(A[::-1],'e_arch@e');b.face([(p[0]-.1,p[1],p[2]) for p in A[::-1]],'girih_wood@e');b.tube([(p[0]-.12,p[1]*1.02,p[2]) for p in A],.045,'wood_oak@e',6);b.tube([(11.78,-3.15,3.4),(11.78,3.15,3.4)],.05,'wood_oak@e',6)
    h.bench(10.75,-3.2,11.6,3.2,'w','f_cream',1.0,'b')
    for k in range(6): h.put('shrub',11.72,-2.6+k*1.05,.95,pi/2);
    for k in range(9): h.put('pillow_i',11.25,-2.8+k*.7,.46,-pi/2,.95)
    for y in(-2.9,2.9): h.put('sconce',11.9,y,2.4,-pi/2);h.L('point',11.4,y,2.3,12,'#ffc78a',.08)
    for i,y in enumerate((-2.1,0,2.1)): h.table(f'P{i+1}','t_mar4',10.2,y,4,'chair_duo',ora,'set_maroon','cen_mar','У картины','Диван под большой картиной',rot=-pi/2,bench='+')
    # west: open kitchen + mezzanine
    h.wall(-12,-8,-12,8,0,3.1,'kt_tile','w');h.wall(-12,-8,-12,8,3.1,H,'plaster_sand','w')
    h.box(-12,-7.6,3.0,-9.0,7.6,3.25,'plaster','w');h.box(-9.12,-7.6,2.75,-9.0,7.6,3.3,'gold_wall','w');b.tube([(-8.98,-7.6,4.25),(-8.98,7.6,4.25)],.03,'black@w',6);b.tube([(-8.98,-7.6,3.4),(-8.98,7.6,3.4)],.018,'black@w',5)
    for i in range(77): y=-7.6+i*.2;b.tube([(-8.98,y,3.3),(-8.98+.07*(i%2),y+.04,3.8),(-8.98,y,4.25)],.009,'black@w',4)
    for i in range(12): h.put('shrub',-9.35,-6.9+i*1.25,3.3,pi/2,1.1)
    h.box(-9.9,-6.5,0,-9.2,4.5,1.0,'wood_oak');h.box(-10.0,-6.6,1.0,-9.1,4.6,1.07,'marble_w');h.box(-12,-6.5,0,-11.3,4.5,.92,'steel','w');h.solid(-12,-7.6,-9.0,4.8)
    h.box(-11.9,-3.4,2.0,-10.9,1.2,2.9,'copper','w');b.tube([(-10.9,-3.4,2.0),(-10.9,1.2,2.0)],.03,'brass@w',6)
    for z in(1.75,2.2):
        for y0 in(-6.4,1.6): h.box(-11.95,y0,z,-11.65,y0+2.8,z+.03,'wood_oak','w');[h.put(('dishes','jars')[k%2],-11.8,y0+.6+k*1.3,z+.03,pi/2) for k in range(2)]
    for i in range(5): h.put(('pizza','tomat','dishes','jars','tomat')[i],-9.55,-5.6+i*2.2,1.07,pi/2)
    for i in range(7): h.put('lantern',-9.5,-5.8+i*1.65,3.0,0,.62);h.L('point',-9.5,-5.8+i*1.65,2.35,14,'#ffcf95',.1)
    h.L('area',-10.6,-1,2.95,120,'#fff0dc',10,(0,0,pi/2),1.2)
    for i in range(3): h.put('spot',-10.3,-5+i*4,3.0)
    for i,y in enumerate((-4.6,-1.0,2.6)): h.table(f'K{i+1}','t_round4',-7.2,y,4,'chair_duo',bl if i%2 else ora,'set_maroon','cen_mar','У открытой кухни','Видно, как повара собирают блюда',rot=pi/4)
    h.table('K4','t_mar8',-8.6,6.3,8,'chair_open',wh,'set_maroon','cen_mar','Семейный угол','Большой стол в тихой нише')
    # centre
    h.bench(-3.2,-1.0,-.4,-.25,'n','f_blue',.95,'b',None,'wood_oak');h.bench(-3.2,-1.78,-.4,-1.03,'s','f_blue',.95,'b',None,'wood_oak') if 0 else None
    for i,x in enumerate((-2.5,-1.1)): h.table(f'C{i+1}','t_mar2',x,.45,2,'chair_duo',ora,'set_maroon','cen_mar','Среди пальм','Синий диван, вокруг зелень',bench='-')
    h.table('C3','t_round6',1.6,1.6,6,'chair_duo',mix,'set_maroon','cen_mar','Среди пальм','Круглый дубовый стол в центре зала',rot=.3)
    h.table('C4','t_round4',5.9,4.6,4,'chair_open',wh,'set_maroon','cen_mar','Среди пальм','Светлые кресла под люстрой',rot=pi/4);h.table('C5','t_round4',8.2,5.9,4,'chair_duo',bl,'set_maroon','cen_mar','Среди пальм','Уголок с синими креслами',rot=.2);h.table('C6','t_round6',6.8,1.0,6,'chair_duo',mix,'set_maroon','cen_mar','Среди пальм','Стол на шестерых',rot=.1)
    h.table('C7','t_mar4',-4.4,-3.4,4,'chair_open',wh,'set_maroon','cen_mar','Среди пальм','Между колонной и окном');h.table('C8','t_round4',1.0,-2.8,4,'chair_duo',ora,'set_maroon','cen_mar','Среди пальм','Под марокканской люстрой',rot=pi/4)
    for i,x in enumerate((-6.6,-1.7,1.7,6.6,9.6)): h.table(f'W{i+1}','t_mar4',x,-6.1,4,'chair_open' if i%2 else 'chair_duo',wh if i%2 else bl,'set_maroon','cen_mar','У окна','Алые шторы и много света',view=[x*1.2,-40,1])
    h.table('C9','t_mar4',5.2,-3.2,4,'chair_open',wh,'set_maroon','cen_mar','Среди пальм','Светлый стол у колонны')
    # south windows
    h.frame_glass(3.7,2.0,'wood_dark',0,(2.6,));h.box(-12,-8.1,3.7,12,-7.95,3.9,'gold_wall','s');h.wall(12,-8,-12,-8,3.9,H,'e_arch' if 0 else 'plaster','s');b.quad((12,-7.9,3.85),(-12,-7.9,3.85),(-12,-7.9,5.6),(12,-7.9,5.6),'girih_wood@s',[(0,0),(21,0),(21,1.6),(0,1.6)])
    for x in(-11.2,-4.8,-3.2,3.2,4.8,11.2): h.curtain(x,-7.55,1.0,5.7,'cur_red')
    for x in(-8,0,8): h.curtain(x-1.9,-7.75,.8,3.7,'cur_sheer')
    for x,y,z in((0,0,5.9),(-6,-3.6,5.2),(6,-3.4,5.2),(5.8,3.4,5.4),(-6,3.4,5.4)): h.put('moroc',x if x else -.2,y,z-.25,random.random(),1.45);h.L('point',x if x else -.2,y,z-2.1,62,'#ffcd95',.4);b.tube([(x if x else -.2,y,z-.3),(x if x else -.2,y,6.1)],.01,'black@c',4)
    for x,y,m,k in((-4.0,-1.0,'palm_a',1.1),(-.1,-.6,'palm_a',1.15),(-3.6,1.0,'palm_a',1),(4,1.0,'palm_a',1.1),(4,-1.1,'drac',1.15),(3.2,-.2,'palm_a',.95),(-5.1,.1,'ficus',1),(-1.8,-1.4,'palm_a',.95),(0,7.4,'palm_a',.95),(-4.7,7.1,'ficus',1.1),(4.7,7.1,'ficus',1.1),(11.2,5.4,'palm_a',1.1),(11.2,7.2,'ficus',1.2),(11.2,-5.2,'drac',1.2),(-8.4,-7.0,'ficus',1),(-4,-6.9,'palm_a',1.05),(4,-6.9,'palm_a',1.05),(11.3,-7.0,'palm_a',1),(3.2,-3.6,'ficus',.9),(-11.3,7.0,'palm_a',1),(8.6,-3.6,'drac',1),(-5.6,-5.0,'drac',.95),(3.7,3.6,'ficus',.95)): h.plant(m,x,y,k)
    for x in(-2.75,0,2.75): h.L('spot',x,6.8,4.6,46,'#ffcf98',.06)
    for y in(-1.5,1.5): h.L('spot',10.6,y,4.6,46,'#ffcf98',.06)
    for y,a in((-5.4,'suz_red'),(5.4,'suz_ink')): h.b.quad((11.93,y+.85,1.35),(11.93,y-.85,1.35),(11.93,y-.85,3.75),(11.93,y+.85,3.75),a+'@e');h.b.tube([(11.9,y-1,3.8),(11.9,y+1,3.8)],.022,'brass@e',8);h.L('spot',10.6,y,4.6,44,'#ffcf98',.06)
    for y in(-6.7,-4.1,4.1,6.7): h.put('sconce',11.93,y,2.5,-pi/2);h.L('point',11.5,y,2.35,10,'#ffc78a',.08)
    for x in(-10.9,-5.1,5.1,10.9): h.put('sconce',x,7.9,2.7);h.L('point',x,7.5,2.6,9,'#ffc78a',.08)
    for x,y in((-3.3,6.0),(3.3,6.0),(-4.8,-1.2),(4.8,-1.2),(-.4,-6.9),(2.6,-6.9),(11.3,3.9),(11.3,-4.0)): h.put('flantern',x,y,0,.35,1.2 if x>0 else 1.0);h.L('point',x,y,.42,7,'#ffb060',.08)
    h.put('host',3.0,-5.0,0,.5);h.solid(2.5,-5.4,3.5,-4.6)
    h.daylight(3.7,24,-8.3,1.5);h.cam=dict(orbit=[2,-20,16],tgt=[0,-.4,.8],eye=[10.4,-5.0,1.62,-2,4,2.1]);return h
# ============================================================ SETTE
def sette():
    random.seed(4);h=Hall('sette',4.3);H=4.3;b=h.b
    b.quad((-12,-8,0),(12,-8,0),(12,8,0),(-12,8,0),'fl_oak@b',None);b.quad((-12,8,H),(12,8,H),(12,-8,H),(-12,-8,H),'ceil_w@c',None)
    for i in range(29): y=-7.6+i*.42;h.box(-5.2,y,H-.42,7.6,y+.1,H-.12,'wood_dark','c','t')
    h.wall(-12,-8,-12,8,0,H,'wood_dark','w');h.wall(12,8,12,-8,0,H,'wood_dark','e');h.wall(-12,8,12,8,0,H,'wood_walnut','n')
    # pizza wall
    b.box(-3.6,7.55,0,4.0,8,H,'brick_o@n')
    for cx in(-1.7,1.9):
        A=[(cx+.95,7.53,1.05)]+[(cx+.95*cos(pi*k/20),7.53,1.35+.72*sin(pi*k/20)) for k in range(21)]+[(cx-.95,7.53,1.05)];b.face(A[::-1],'steel@n')
        A=[(cx+.55,7.51,1.12)]+[(cx+.55*cos(pi*k/20),7.51,1.3+.42*sin(pi*k/20)) for k in range(21)]+[(cx-.55,7.51,1.12)];b.face(A[::-1],'oven@n');h.box(cx-.75,7.2,1.02,cx+.75,7.54,1.1,'marble_b','n');h.fire.append([cx,7.46,1.13,.42]);h.L('point',cx,7.1,1.4,34,'#ff7a28',.15)
    h.box(-3.4,6.95,0,3.8,7.55,1.02,'steel','n')
    h.box(-3.4,4.7,0,3.8,5.6,1.02,'marble_g');h.box(-3.45,4.62,1.02,3.85,5.68,1.1,'marble_g');h.solid(-3.6,4.5,4,8)
    for i,(m,x) in enumerate((('pizza',-2.7),('tomat',-1.9),('dishes',-.9),('jars',.2),('pizza',1.2),('tomat',2.1),('cen_sette',2.8),('pizza',3.4))): h.put(m,x,5.15,1.1,.3*i)
    for i in range(6): h.put('pend',-2.8+i*1.2,5.1,H,0,1.15);h.L('spot',-2.8+i*1.2,5.1,3.0,40,'#ffd3a0',.06)
    b.quad((4.1,7.95,0),(7.2,7.95,0),(7.2,7.95,H),(4.1,7.95,H),'plaster@n',None);b.quad((4.3,7.93,.9),(7.0,7.93,.9),(7.0,7.93,3.6),(4.3,7.93,3.6),'fruit@n');h.box(4.2,7.3,0,7.1,7.95,.9,'wood_walnut','n');h.put('vase',5,7.6,.9);h.put('tlamp',6.4,7.6,.9)
    # wine room NE
    for (x0,y0,x1,y1) in((7.6,1.4,7.6,8),(7.6,1.4,12,1.4)):
        n=6 if x0==x1 else 4
        for i in range(n+1): x,y=x0+(x1-x0)*i/n,y0+(y1-y0)*i/n;h.box(x-.03,y-.03,0,x+.03,y+.03,H,'black')
        for z in(.05,2.4,H-.05): h.box(min(x0,x1)-.03,min(y0,y1)-.03,z-.03,max(x0,x1)+.03,max(y0,y1)+.03,z+.03,'black')
    b.quad((7.6,1.4,0),(7.6,8,0),(7.6,8,H),(7.6,1.4,H),'glasspane@g');b.quad((9.3,1.4,0),(12,1.4,0),(12,1.4,H),(9.3,1.4,H),'glasspane@g');h.solid(7.5,3.0,7.7,8);h.solid(8.0,1.3,12,1.5)
    def rack(x0,y0,x1,y1,g,face):
        L=max(abs(x1-x0),abs(y1-y0));n=int(L/.42);ax=x0==x1
        for i in range(n+1):
            t=i/n
            if ax: h.box(x0-.02,y0+(y1-y0)*t-.02,0,x0+.34,y0+(y1-y0)*t+.02,3.6,'wood_dark',g) if face>0 else h.box(x0-.34,y0+(y1-y0)*t-.02,0,x0+.02,y0+(y1-y0)*t+.02,3.6,'wood_dark',g)
            else: h.box(x0+(x1-x0)*t-.02,y0-.34,0,x0+(x1-x0)*t+.02,y0,3.6,'wood_dark',g)
        for k in range(10):
            z=.1+k*.38
            if ax: a,c=(x0,x0+.34) if face>0 else (x0-.34,x0);h.box(a,y0,z,c,y1,z+.02,'wood_dark',g);xx=x0+.04*face;b.tube([(xx,y0,z+.04),(xx,y1,z+.04)],.01,'e_white@'+g,4)
            else: h.box(x0,y0-.34,z,x1,y0,z+.02,'wood_dark',g);b.tube([(x0,y0-.04,z+.04),(x1,y0-.04,z+.04)],.01,'e_white@'+g,4)
            for i in range(int(L/1.05)):
                if (i+k)%4!=3:
                    c=.55+i*1.05
                    if ax: h.put('bot_a' if (i+k)%2 else 'bot_b',x0+.18*face,y0+c,z+.02,pi/2)
                    else: h.put('bot_a' if (i+k)%2 else 'bot_b',x0+c,y0-.18,z+.02)
    rack(11.95,1.6,11.95,7.9,'e',-1);rack(7.8,7.95,11.5,7.95,'n',0)
    h.table('V1','t_wine8',9.7,4.6,8,'chair_sette',['#b5642a'],'set_sette','cen_sette','Винная комната','Закрытая стеклянная комната среди полок с вином',rot=pi/2);h.put('crystal',9.7,4.6,H,0,.9);h.L('point',9.7,4.6,2.9,40,'#ffdcb0',.25)
    for y in(3,6.4): h.L('area',9.9,y,H-.1,50,'#fff0da',2.5,(0,0,0),1.5)
    # WEST bar
    h.shelf(-11.3,-5.0,7.96,1.1,3.7,6,5,'black','n','e_arch',('bot_a','bot_b','gls_row','bot_a','bot_b'),.32);h.box(-11.3,7.3,0,-5.0,7.95,1.0,'wood_dark','n')
    h.box(-11.2,5.4,0,-5.2,6.0,1.05,'wood_dark');h.box(-11.3,5.2,1.05,-5.1,6.1,1.12,'marble_b');b.tube([(-11.2,5.36,1.0),(-5.2,5.36,1.0)],.014,'e_led@b',4);h.solid(-12,5.1,-5,8)
    for i in range(6): h.put('stool_cane',-10.6+i*1.0,4.75,0,.1*(i%3-1),1,'#7a4a2c')
    for i in range(3): h.L('area',-10+i*2,7.4,2.4,30,'#ffdfb2',2,(-pi/2,0,0),2.2);h.L('spot',-10+i*2,5.3,H-.3,40,'#ffcf9a',.06)
    h.put('crystal',-8.6,1.6,H,0,1.8);h.L('point',-8.6,1.6,2.4,60,'#ffcf92',.4)
    b.quad((-11.7,-.9,.01),(-5.8,-.9,.01),(-5.8,3.9,.01),(-11.7,3.9,.01),'rug_br@b')
    tq,bg=['#3f6f74','#c9b496'],['#d3c1a6','#2f5d78']
    for i,(x,y) in enumerate(((-10.2,2.6),(-10.2,.2),(-7.0,2.7),(-7.0,.3))): h.table(f'L{i+1}','low_a' if i%2 else 'low_c',x,y,4 if i%2==0 else 3,'armchair' if i!=1 else 'wing',tq if i%2 else bg,None,'candle','Лобби-бар','Мягкие кресла под хрустальной люстрой',rot=.6*i+.4)
    # metal shelf partitions
    def part(x,y0,y1):
        n=max(2,int((y1-y0)/.8))
        for i in range(n+1): y=y0+(y1-y0)*i/n;h.box(x-.2,y-.018,0,x-.165,y+.018,3.5,'black');h.box(x+.165,y-.018,0,x+.2,y+.018,3.5,'black')
        for k in range(6): z=.05+k*.68;h.box(x-.2,y0,z,x+.2,y1,z+.025,'black')
        for i in range(n):
            y=y0+(y1-y0)*(i+.5)/n
            for k in range(5):
                f=('jars','frost','books','bot_a','shrub','frost','vase',None)[(i*3+k*5)%8]
                if f=='frost': b.box(x-.02,y-.36,.08+k*.68,x+.02,y+.36,.7+k*.68,'frost@b')
                elif f: h.put(f,x,y,.075+k*.68,pi/2,.7)
        h.solid(x-.25,y0,x+.25,y1)
    part(-5.3,-2.0,1.2);part(-5.3,-6.6,-4.0);part(4.9,.6,2.6);
    le,cr=['#b5642a','#ad5c25'],['#c9b18e']
    h.table('G1','t_set14',-.4,2.6,14,'chair_sette',le,'set_sette','cen_sette','Зал','Большой общий стол из камня, в центре зала',ends=True)
    for i,x in enumerate((-3.6,-1.2,1.2,3.6)): h.table(f'C{i+1}','t_set4',x,-.6,4,'chair_sette',le if i%2==0 else cr,'set_sette','cen_sette','Зал','Видно печи и пиццайоло')
    for i,x in enumerate((-3.6,-1.2,1.2,3.6)): h.table(f'C{i+5}','t_set4',x,-3.3,4,'chair_sette',cr if i%2==0 else le,'set_sette','cen_sette','Зал','Спокойный ряд в середине зала')
    for i,x in enumerate((-10.4,-7.8,-3.2,-.6,2.0,4.6,7.4,10.2)): h.table(f'W{i+1}','t_set4' if i%2 else 't_set2',x,-6.3,4 if i%2 else 2,'chair_sette',le,'set_sette','cen_sette','У окна','У панорамного окна, за ним терраса',view=[x*1.2,-40,1])
    for i,(x,y) in enumerate(((7.2,-1.2),(9.9,-1.2),(7.2,-3.8),(9.9,-3.8),(-7.6,-3.4),(-10.3,-3.4))): h.table(f'S{i+1}','t_set4',x,y,4,'chair_sette',cr if i%2 else le,'set_sette','cen_sette','Тихая сторона' if i<4 else 'У лобби','У винной комнаты' if i<4 else 'Между баром и окном')
    for x in(-3.6,0,3.6):
        for y in(-6.2,-3.3,-.6,2.6): h.put('track',x,y,H-.35,0 if y!=2.6 else 0);h.L('area',x,y,H-1.05,17,'#ffe0b8',1.4,(0,0,0),.1)
    for x in(7.4,10,-8,-10.5):
        for y in(-6.2,-3.6,-1.2)[:3 if x>0 else 2]: h.put('spot',x,y,H);h.L('spot',x,y,H-.3,46,'#ffd2a0',.06)
    # south window + TERRACE
    h.frame_glass(H,2.4,'black',0,(3.2,))
    for x in(-12,12): h.curtain(x*.965,-7.7,.7,H-.05,'cur_dark')
    b.quad((-12,-13,-.02),(12,-13,-.02),(12,-8.05,-.02),(-12,-8.05,-.02),'stone@b',None)
    b.quad((12,-12.92,.1),(-12,-12.92,.1),(-12,-12.92,.95),(12,-12.92,.95),'scale_white@b',[(0,0),(26,0),(26,.94),(0,.94)]);h.box(-12,-13.05,.93,12,-12.8,1.05,'plaster');h.box(-12,-13.05,-.02,12,-12.8,.12,'plaster')
    for i in range(6): x=-12+i*4.8;h.box(x-.18,-13.1,0,x+.18,-12.74,1.1,'plaster')
    for x in(-12,12): h.box(x-.12,-12.9,0,x+.12,-8.1,1.0,'plaster')
    for i,(x,y) in enumerate(((-9.6,-10.6),(-6.2,-10.6),(-2.8,-10.6),(.8,-10.6),(4.2,-10.6),(7.6,-10.6))): h.table(f'T{i+1}','t_mar4' if i%2 else 't_em_round',x,y,4,'chair_wicker',['#5fa3a0','#e4dccb'],'set_sette','cen_sette','Терраса','Открытая терраса с зеленью и видом на город',view=[x*1.2,-40,1],rot=0 if i%2 else pi/4)
    for i in range(7): h.put('planter',-10.4+i*3.4,-12.4,0,0,1)
    for x in(-11.4,-4.5,2.5,11.3): h.plant('palm_a',x,-9.0,1.1)
    for x in(-11.4,11.4): h.plant('ficus',x,-12.2,1.1)
    h.put('sofa3',10.6,-10.4,0,-pi/2+pi,1,'#cbb99c')
    for k in range(9):
        P=[(-12+24*k/9+24/9*t,-12.7+.0*t,2.75-.35*sin(pi*t)) for t in[i/8 for i in range(9)]];b.tube(P,.006,'black@b',4)
        for i in(1,3,5,7): b.ball(P[i][0],P[i][1],P[i][2]-.05,.035,'e_warm@b',8)
        b.tube([(-12+24*k/9,-12.8,1),(-12+24*k/9,-12.7,2.75)],.02,'black@b',5)
    for i in range(6): h.L('point',-10+i*4,-12.2,2.4,14,'#ffc37c',.15);h.L('point',-10+i*4,-8.9,2.6,12,'#ffcf9a',.15)
    for x,y,m in((-11.4,-7.2,'drac_d'),(11.3,-7.1,'ficus_d'),(-5.3,-3,'palm_b'),(5.2,-.4,'ficus_d'),(6.9,.8,'drac_d'),(11.4,.7,'palm_b'),(-4.4,4.4,'drac_d'),(4.6,4.2,'palm_b'),(-11.4,-1.8,'ficus_d'),(5.6,-5.0,'drac_d'),(-5.6,3.6,'palm_b')): h.plant(m,x,y)
    for y,a in((-5.4,'canvas_b'),(-1.5,'suz_ink')): h.art(11.95,y,2.3,2.2 if a=='canvas_b' else 1.3,1.35 if a=='canvas_b' else 1.8,a,'w','e');h.L('spot',10.6,y,H-.3,46,'#ffd2a0',.06)
    h.art(-11.95,-4.4,2.3,2.4,1.4,'canvas_a','e','w');h.L('spot',-10.6,-4.4,H-.3,46,'#ffd2a0',.06);h.art(-11.95,1.5,2.3,1.3,1.8,'suz_red','e','w')
    for x,y,q in((-11.95,-6.4,pi/2),(-11.95,-2.4,pi/2),(-11.95,3.4,pi/2),(11.95,-3.4,-pi/2),(11.95,.2,-pi/2)): h.put('sconce',x,y,2.4,q);h.L('point',x+(.4 if q>0 else -.4),y,2.3,10,'#ffc78a',.08)
    h.put('host',-6.4,-7.0,0,.0);h.solid(-6.9,-7.4,-5.9,-6.6)
    for x in(-8,-1,6): h.put('flantern',x,-12.4,0,.3,1.2)
    for x,y in((-11.4,-8.6),(11.4,-8.6),(-4.6,1.6)): h.put('flantern',x,y,0,.3,1.1);h.L('point',x,y,.42,6,'#ffb060',.08)
    h.daylight(H,24,-8.3,1.2);h.terr=True;h.cam=dict(orbit=[3,-21,15],tgt=[0,-1.2,.6],eye=[-4.4,-5.0,1.62,1,6,1.7]);return h
HALLS=dict(city=city,ember=ember,maroon=maroon,sette=sette)
