// Внешний мир: башня с ресторанами, город, небо, фонари и машины. Всё рисуется своими шейдерами, без источников света three.js.
import { T, scene, U, low } from './engine.js?v=12231106';

export const W = { tod: U.uTod, uT: U.uT };
export const FLOORS = { maroon: 0.15, sette: 10.4, ember: 44.4, city: 78 };
export const world = new T.Group(); export const tower = new T.Group(); world.add(tower);

const COMMON = `
uniform float tod,uT;
float h1(float n){return fract(sin(n*127.1)*43758.5453);} float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 k3(vec3 a,vec3 b,vec3 c){return tod<.5?mix(a,b,tod*2.):mix(b,c,tod*2.-1.);}
float day(){return 1.-smoothstep(.1,.75,tod);} float night(){return smoothstep(.22,.72,tod);}
vec3 sunD=normalize(vec3(-.46,.56,.69));
vec3 sky(vec3 d){ float y=max(d.y,0.);
  vec3 z=k3(vec3(.16,.36,.74),vec3(.10,.17,.42),vec3(.008,.016,.05)), h=k3(vec3(.60,.74,.93),vec3(1.05,.46,.22),vec3(.055,.07,.15)), m=k3(vec3(.30,.52,.86),vec3(.36,.27,.47),vec3(.018,.03,.085));
  vec3 c=mix(h,m,smoothstep(0.,.22,y)); c=mix(c,z,smoothstep(.12,.75,y));
  float s=max(dot(d,normalize(vec3(-.8,mix(.5,.02,smoothstep(0.,.5,tod)),-.45))),0.); c+=k3(vec3(1.,.85,.6),vec3(1.5,.55,.18),vec3(0.))*(pow(s,60.)*.7+pow(s,6.)*.22);
  return c; }
vec3 fogc(vec3 c,vec3 w){ vec3 v=w-cameraPosition; float f=1.-exp(-pow(length(v)*.00072,1.5)); vec3 d=normalize(v); d.y=.015; return mix(c,sky(d)*.95,f)*mix(.62,.76,night()); }
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float shd(vec3 w){vec3 a=(vec3(-12.9,0.,-8.7)-w)/sunD,b=(vec3(12.9,85.,8.7)-w)/sunD;vec3 mn=min(a,b),mx=max(a,b);float n=max(max(max(mn.x,mn.y),mn.z),0.),f=min(min(mx.x,mx.y),mx.z);return 1.-smoothstep(0.,2.5,f-n);} // тень башни
vec3 amb(vec3 n){ return k3(vec3(.20,.27,.40),vec3(.21,.20,.33),vec3(.030,.040,.085))*(.62+.38*n.y); }
vec3 sun(vec3 n){ return k3(vec3(2.7,2.15,1.45),vec3(1.5,.68,.3),vec3(0.))*max(dot(n,sunD),0.); }`;
const V = `varying vec3 vw,vn,vo;varying vec4 vi;
#ifdef INST
attribute vec4 inst;
#endif
void main(){vec4 p=vec4(position,1.);vo=position;vn=normal;vi=vec4(0);
#ifdef USE_INSTANCING
p=instanceMatrix*p;vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vn=mat3(instanceMatrix)*(normal/(sc*sc));vo=position*sc;
#endif
#ifdef INST
vi=inst;
#endif
p=modelMatrix*p;vw=p.xyz;vn=normalize(mat3(modelMatrix)*vn);gl_Position=projectionMatrix*viewMatrix*p;}`;
const mk = (frag, o = {}, inst) => new T.ShaderMaterial({ uniforms: { ...W, ...(o.uniforms || {}) }, defines: inst ? { INST: 1 } : {}, vertexShader: V, fragmentShader: COMMON + 'varying vec3 vw,vn,vo;varying vec4 vi;' + frag, side: o.side || T.FrontSide, transparent: !!o.transparent, depthWrite: o.depthWrite !== false });

const lampGlow = `vec3 glow(vec3 w,vec3 n){ // тёплый свет у входа
  vec3 g=vec3(0.);for(int i=0;i<5;i++){vec3 L=vec3(-10.+float(i)*5.+1.,6.3,10.8)-w;float d=dot(L,L);g+=vec3(1.,.62,.3)*max(dot(n,normalize(L)),0.)*30./(d+12.);}return g*(.18+.95*night());}`;
const plain = (c, k = 0) => mk(`uniform vec3 col;${lampGlow} void main(){vec3 n=normalize(vn);vec3 c=col*(amb(n)+sun(n)${k ? '+glow(vw,n)' : ''});c*=.94+.10*h2(floor(vec2(vw.x+vw.z,vw.y)/vec2(3.44,.5)));if(n.y<-.5)c*=.55;gl_FragColor=vec4(fogc(c,vw),1.);}`, { uniforms: { col: { value: new T.Color(c) } } });
const stone = mk(`${lampGlow} void main(){vec3 n=normalize(vn);vec2 q=abs(n.y)>.5?vw.xz:abs(n.x)>.5?vw.zy:vw.xy;vec2 g=q/vec2(1.6,.8);vec2 f=fract(g);float j=step(.985,f.x)+step(.97,f.y);vec3 col=vec3(.60,.545,.465)*(.88+.16*h2(floor(g)))*(1.-.35*min(j,1.));
  gl_FragColor=vec4(fogc(col*(amb(n)+sun(n)+glow(vw,n)),vw),1.);}`);
const glassFn = `
vec4 room(vec3 ro,vec3 rd,vec2 uv,vec2 sz,float id,float depth){ // комната за стеклом: пересечение луча с коробкой
  vec2 c=floor(uv/sz),f=(fract(uv/sz)-.5)*sz;id=floor(id*8.+.5);float r=h1(mod(id,97.)*1.7+c.x*7.3+c.y*31.7);vec3 b=vec3(sz*.5,depth);vec3 p=vec3(f,0.);vec3 d=vec3(rd.xy,max(rd.z,.02));
  vec3 t=(sign(d)*b-p)/d;t.z=depth/d.z;float m=min(min(t.x,t.y),t.z);vec3 h=p+d*m;float lit=step(mix(.95,.42,night()),r);
  vec3 wall=mix(vec3(.75,.62,.46),vec3(.50,.52,.56),h1(r*91.));vec3 col=wall;if(m>=t.y-1e-3)col=d.y>0.?vec3(.85,.8,.72):vec3(.32,.2,.12);
  if(m>=t.z-1e-3){col=wall*.9;vec2 a=abs(h.xy-vec2(sz.x*(h1(r*17.)-.5)*.5,.05));if(a.x<.55&&a.y<.38)col=mix(vec3(.5,.2,.1),vec3(.15,.25,.35),h1(r*53.));if(h.y<-sz.y*.5+.8&&abs(h.x)<sz.x*.32)col*=.35;}
  float L=1.3/(.7+length(h-vec3(0.,sz.y*.42,depth*.5)));float cur=step(sz.x*(.5-.16*h1(r*71.)),abs(f.x));
  vec3 o=col*L*vec3(1.3,.70,.29)*lit*mix(.5,2.3,night())+col*.10*day();float fold=.72+.28*sin(f.x*46.);o+=vec3(2.2,1.2,.45)*lit*night()*smoothstep(.34,.2,length((h-vec3(0.,sz.y*.5,depth*.45)).xz*vec2(1.,1.)))*step(sz.y*.5-.02,h.y);o=mix(o,fold*vec3(.75,.68,.58)*(lit*.62*vec3(1.2,.72,.36)*night()+.22*day()),cur);return vec4(o,lit);}`;
const curtain = mk(`${glassFn} void main(){vec3 n=normalize(vn),v=normalize(vw-cameraPosition);bool sd=abs(n.x)>.5;vec2 uv=sd?vec2(vw.z,vw.y):vec2(vw.x,vw.y);float flip=sd?-sign(n.x):sign(n.z);vec3 rd=sd?vec3(v.z,v.y,-v.x*n.x):vec3(v.x,v.y,-v.z*n.z);
  float base=vi.x;vec2 u=vec2(uv.x,vw.y-base);vec4 r=room(vec3(0),rd,u,vec2(3.44,3.2),base+(sd?n.x*3.:n.z),4.2);
  vec3 q=reflect(v,n);float fr=.08+.92*pow(1.-max(dot(-v,n),0.),4.);vec3 s=sky(q);if(q.y<.06)s*=.45;vec3 c=r.rgb*(1.-fr)+s*fr*mix(1.,.8,night());float ex=abs(fract(uv.x/2.117+.5)-.5)*2.117;c*=(.55+.45*smoothstep(.0,.55,3.25-u.y))*(.7+.3*smoothstep(.05,.4,ex));if(u.y<.22||abs(u.y-2.55)<.035)c=vec3(.05,.045,.04)*(amb(n)+sun(n));gl_FragColor=vec4(fogc(c,vw),1.);}`, {}, true);
const box = new T.BoxGeometry(1, 1, 1);
function inst(list, mat, withI) {
  const m = new T.InstancedMesh(box, mat, list.length), M = new T.Matrix4(), a = new Float32Array(list.length * 4);
  list.forEach((b, i) => { M.makeScale(b[3], b[4], b[5]); M.setPosition(b[0], b[1], b[2]); m.setMatrixAt(i, M); a[i * 4] = b[6] || 0; a[i * 4 + 1] = b[7] || 0; a[i * 4 + 2] = b[8] || 0; a[i * 4 + 3] = b[9] || 0; });
  if (withI) { m.geometry = box.clone(); m.geometry.setAttribute('inst', new T.InstancedBufferAttribute(a, 4)); }
  m.frustumCulled = false; return m;
}
export const doors = [], sky = { dome: null };
export function buildWorld() {
  // небо
  const dome = new T.Mesh(new T.SphereGeometry(2200, 32, 20), new T.ShaderMaterial({ uniforms: W, side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
    fragmentShader: COMMON + `varying vec3 d;float fb(vec2 p){float a=.5,o=0.;for(int i=0;i<6;i++){o+=a*n2(p);p=mat2(1.62,1.18,-1.18,1.62)*p+3.1;a*=.5;}return o;}
    void main(){vec3 q=normalize(d);vec3 c=sky(q);
    if(q.y>.01){vec2 p=q.xz/(q.y+.14)*vec2(.62,1.05)+vec2(uT*.003,0.);p+=.35*vec2(n2(p*1.7),n2(p*1.7+9.));float f=fb(p*1.25),f2=fb(p*1.25+vec2(-.16,-.09));float k=smoothstep(.46,.74,f)*smoothstep(.01,.14,q.y)*.92;float li=clamp(.55+(f-f2)*4.5,0.,1.);float ss=pow(max(dot(q,normalize(vec3(-.8,.1,-.45))),0.),3.);
      vec3 hi=k3(vec3(1.35,1.3,1.22),vec3(1.5,.74,.42),vec3(.055,.06,.10))*(1.+ss*.9),lo=k3(vec3(.60,.68,.80),vec3(.50,.27,.36),vec3(.018,.022,.045));c=mix(c,mix(lo,hi,li),k);
      vec2 g=q.xz/(q.y+.4)*190.;vec2 ig=floor(g);float s=h2(ig);if(s>.985)c+=smoothstep(.35,.0,length(fract(g)-.5))*(.5+.5*sin(uT*2.+s*900.))*smoothstep(.6,1.,tod)*.9*(1.-k);}
    float a=atan(q.x,-q.z);float ridge=.035+.03*sin(a*7.)*sin(a*3.1+1.)+.016*sin(a*23.)+.008*sin(a*61.);if(q.z<.4&&q.y<ridge&&q.y>-.02){float sn=smoothstep(ridge-.03,ridge,q.y);c=mix(c*.72,k3(vec3(.80,.86,.95),vec3(.72,.42,.40),vec3(.04,.05,.10)),sn*.55);}
    gl_FragColor=vec4(c*.76,1.);}` }));
  sky.dome = dome; dome.renderOrder = 3; dome.material.vertexShader = dome.material.vertexShader.replace('cameraPosition,1.);}', 'cameraPosition,1.);gl_Position.z=gl_Position.w*.999999;}'); dome.frustumCulled = false; world.add(dome);
  // земля и дороги
  const ground = new T.Mesh(new T.PlaneGeometry(4400, 4400).rotateX(-Math.PI / 2), mk(`${lampGlow} void main(){vec2 p=vw.xz-vec2(0.,38.);vec2 g=vec2(64.,56.);vec2 f=abs(fract(p/g+.5)-.5)*g;vec2 c=floor(p/g+.5);float rd=min(f.x,f.y);float road=1.-smoothstep(6.8,7.2,rd);float side=1.-smoothstep(9.8,10.2,rd);
    float r=h2(floor(p/g));vec3 col=mix(vec3(.10,.17,.055)*(.55+.7*n2(vw.xz*2.3)+.5*n2(vw.xz*.21)),vec3(.36,.33,.29)*(.75+.35*n2(vw.xz*.33)),step(.45,r));vec2 sl=fract(vw.xz/1.5);col=mix(col,vec3(.46,.43,.39)*(.86+.2*h2(floor(vw.xz/1.5)))*(1.-.25*max(step(.96,sl.x),step(.96,sl.y))),side);col=mix(col,vec3(.62,.60,.56),smoothstep(7.,7.1,rd)*(1.-smoothstep(7.4,7.5,rd)));
    vec3 as=vec3(.085,.085,.095)*(.72+.35*n2(vw.xz*vec2(.35,.5))+.25*n2(vw.xz*9.));float along=f.x<f.y?p.y:p.x;as=mix(as,vec3(.7),step(abs(rd-.0),.14)*step(.5,fract(along/6.)));as=mix(as,vec3(.6),step(abs(rd-3.4),.08)*step(.35,fract(along/4.)));float zx=max(f.x,f.y);if(zx>8.2&&zx<11.4&&rd<6.4)as=mix(as,vec3(.72),step(.5,fract(rd/1.3))*.9);if(zx<8.2&&rd<6.9)as=vec3(.09,.09,.10)*(.8+.3*n2(vw.xz*3.));col=mix(col,as,road);
    bool plaza=abs(vw.x)<21.&&vw.z<30.&&vw.z>-22.;if(plaza){vec2 q=vw.xz/1.2;vec2 e=fract(q);col=vec3(.47,.43,.375)*(.86+.18*h2(floor(q)))*(1.-.3*min(1.,step(.97,e.x)+step(.97,e.y)));if(abs(vw.x-1.)<1.7&&vw.z>8.){col=vec3(.42,.03,.05)*(.8+.2*h2(floor(vw.xz*40.)));if(abs(abs(vw.x-1.)-1.55)<.05)col=vec3(.7,.5,.25);}}
    vec3 n=vec3(0,1,0);vec3 L=amb(n)+sun(n)*.9*shd(vw);vec3 o=col*L;float lp=length(vec2(fract(along/22.)-.5,(rd-8.)/14.));o+=col*vec3(1.6,.85,.36)*night()*smoothstep(.75,.0,lp)*side*1.1;o+=col*glow(vw,n)*(plaza?1.:0.);
    float sh=1.-.45*smoothstep(26.,10.,length(max(abs(vw.xz-vec2(9.,-8.))-vec2(8.,4.),0.)))*day();gl_FragColor=vec4(fogc(o*sh,vw),1.);}`));
  world.add(ground);
  // город: 3 типа высоты, дома стоят по кварталам
  const B = [], R = (a => () => (a = (a * 16807) % 2147483647) / 2147483647)(77), N = low ? 13 : 17;
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const cx = (i + 0.5) * 64, cz = 38 + (j + 0.5) * 56; if (Math.abs(cx) < 70 && cz > -30 && cz < 110 && cz > -40) { if (Math.abs(cx) < 40) continue; }
    if (R() < 0.16) continue; const far = Math.hypot(cx, cz) / 900, n = R() < 0.4 ? 4 : R() < 0.6 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      let w = n === 1 ? 26 + R() * 12 : 13 + R() * 6, d = n === 1 ? 14 + R() * 14 : 12 + R() * 6, h = (R() < 0.12 ? 38 + R() * 46 : 9 + R() * 19) * (1 - far * 0.35);
      if (Math.abs(cx) < 100 && cz > 0) h = Math.min(h, 14);
      B.push([cx + (n > 1 ? (k % 2 ? 11.5 : -11.5) : 0), h / 2, cz + (n > 2 ? (k > 1 ? 9.5 : -9.5) : 0), w, h, d, R(), R(), 0, 0]);
      if (h > 20 && R() < 0.7) B.push([cx + (n > 1 ? (k % 2 ? 11.5 : -11.5) : 0), h + 1.4, cz + (n > 2 ? (k > 1 ? 9.5 : -9.5) : 0), w * 0.4, 2.8, d * 0.4, R(), 2, 0, 0]);
    }
  }
  world.add(inst(B, mk(`void main(){vec3 n=normalize(vn);float r=floor(vi.x*512.+.5)/512.;vec3 base=r<.3?vec3(.74,.66,.54):r<.5?vec3(.66,.66,.66):r<.7?vec3(.58,.40,.28):r<.88?vec3(.84,.80,.74):vec3(.22,.30,.36);
    vec3 v=vw-cameraPosition;float dist=length(v),S=shd(vw+n*.1);vec3 L=amb(n)+sun(n)*S;float ao=.45+.55*smoothstep(0.,16.,vw.y);vec3 c=base*(.9+.14*n2(vw.xy*.4+vw.zz*.3))*L*ao;
    if(abs(n.y)<.5&&vi.y<1.5){vec2 u=abs(n.x)>.5?vec2(vo.z,vw.y):vec2(vo.x,vw.y);vec2 s=vec2(2.4+r*1.4,3.1);vec2 g=u/s,q0=fract(g)-.5,f=abs(q0);vec2 id=floor(g);float wx=r>.88?.46:.30,wy=r>.88?.40:.28;float w=(1.-smoothstep(wx,wx+.03,f.x))*(1.-smoothstep(wy,wy+.03,f.y));float det=smoothstep(620.,200.,dist);
      float bal=step(.35,h1(floor(r*31.)+id.x*3.7))*step(r,.7);float rail=bal*step(-.47,q0.y)*step(q0.y,-.12)*step(f.x,.44);float slab=smoothstep(.44,.47,f.y);float sha=smoothstep(wy+.02,wy-.10,q0.y);
      c*=mix(1.,1.-.32*slab,det);w=mix(.36,w,det);
      float hh=h2(id+r*91.);float lit=step(.56,hh)*step(hh,.985+.02*sin(uT*.1+hh*99.));lit=mix(.34,lit,det);vec3 q=reflect(normalize(v),n);vec3 gl=mix(vec3(.04,.055,.07),sky(vec3(q.x,abs(q.y)+.05,q.z)),.42)*mix(1.,.45+.55*sha,det);
      vec3 wc=mix(vec3(1.25,.55,.16),vec3(.95,.72,.42),step(.74,h1(hh*37.)));wc*=mix(1.,.55+.75*smoothstep(-.3,.3,q0.y)+.5*step(.6,h1(hh*11.))*smoothstep(.2,.0,length(q0-vec2(.05,.12))),det);float cu=det*step(.45,h1(hh*53.))*step(.16,f.x)*.55;gl=mix(gl,base*L*.7,cu);
      c=mix(c,gl,w*.92);c+=wc*w*lit*night()*(.5+.7*h1(hh*7.));c=mix(c,base*.8*L*ao,rail*det*.85);
      if(vw.y<4.2){float sx=u.x/5.2;vec2 sf=vec2(fract(sx),vw.y);float sh_=h1(floor(sx)+r*77.);float win=step(.06,sf.x)*step(sf.x,.94)*step(.4,sf.y)*step(sf.y,3.);vec3 sc=mix(vec3(1.9,1.15,.55),vec3(1.3,1.25,1.05),step(.6,sh_));vec3 gg=mix(vec3(.06),sky(vec3(q.x,.1,q.z))*.4,.6);c=mix(c,gg,win*det);c+=win*det*sc*(.25+.75*night())*step(.25,sh_)*(.45+.35*n2(vec2(u.x*1.7,vw.y*1.3)))*.8;
        float sg=step(.12,sf.x)*step(sf.x,.88)*step(3.25,sf.y)*step(sf.y,3.85);vec3 nc=sh_<.3?vec3(1.6,.25,.15):sh_<.55?vec3(.2,.9,.7):sh_<.8?vec3(1.6,1.,.4):vec3(.35,.55,1.6);c+=sg*det*nc*step(.3,fract(sh_*7.))*(.12+.9*night())*step(.35,n2(vec2(u.x*3.4,1.)));}
      c+=vec3(1.,.55,.22)*night()*.16*exp(-vw.y*.14)*base;}
    else if(n.y>.5)c*=.62+.3*n2(vw.xz*.5);
    gl_FragColor=vec4(fogc(c,vw),1.);}`, {}, true), true));
  // телебашня на горизонте
  const tv = new T.Group(); const tm = plain('#b9bcc2'); [[7, 60, 0], [5, 120, 60], [3, 190, 120], [1.1, 300, 190]].forEach(([r, y, a]) => { const m = new T.Mesh(new T.CylinderGeometry(r * 0.75, r, y - a, 12), tm); m.position.y = (y + a) / 2; tv.add(m); });
  const pod = new T.Mesh(new T.CylinderGeometry(11, 7, 14, 20), tm); pod.position.y = 105; tv.add(pod); tv.position.set(-330, 0, -640); world.add(tv);
  const red = new T.Mesh(new T.SphereGeometry(2.4, 8, 6), new T.ShaderMaterial({ uniforms: W, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uT,tod;void main(){gl_FragColor=vec4(vec3(5.,.3,.2)*(.2+smoothstep(.0,.9,sin(uT*2.)))*tod,1.);}' })); red.position.set(-330, 300, -640); world.add(red);
  // деревья
  const TR = []; for (let i = 0; i < (low ? 700 : 1500); i++) { const a = R() * 6.28, d = 34 + Math.pow(R(), 1.6) * 620, x = Math.cos(a) * d, z = Math.sin(a) * d + 20, fx = Math.abs(((x / 64 + 0.5) % 1 + 1) % 1 - 0.5) * 64, fz = Math.abs((((z - 38) / 56 + 0.5) % 1 + 1) % 1 - 0.5) * 56; if (Math.min(fx, fz) < 7.5 || (Math.abs(x) < 23 && z > -24 && z < 32)) continue; const s = 2 + R() * 3; TR.push([x, s * 1.1, z, s * 1.5, s * 1.7, s * 1.5, R()]); }
  for (const x of [-19, -14, 16, 20.5]) for (const z of [12, 19, 26]) TR.push([x, 4.2, z, 4.2, 4.8, 4.2, R()]);
  // на пути камеры деревьев нет
  const way = []; for (const [a, b] of [[[52, 88], [27, 58]], [[27, 58], [7, 33]], [[7, 33], [1, 17]]]) for (let k = 0; k <= 8; k++) way.push([a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8]);
  for (let i = TR.length - 1; i >= 0; i--) if (way.some(q => Math.hypot(q[0] - TR[i][0], q[1] - TR[i][2]) < 4 + TR[i][3] * 0.7)) TR.splice(i, 1);
  // крона: вблизи пучки листьев с прорезью, вдали гладкий объём
  const lc = document.createElement('canvas'); lc.width = lc.height = 256; const lx = lc.getContext('2d');
  for (let i = 0; i < 150; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 100, g = 90 + R() * 165 | 0; lx.save(); lx.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); lx.rotate(R() * 6.28); lx.fillStyle = `rgb(${g},${g},${g})`; lx.beginPath(); lx.moveTo(-17, 0); lx.quadraticCurveTo(0, -10, 17, 0); lx.quadraticCurveTo(0, 10, -17, 0); lx.fill(); lx.restore(); }
  const lt = new T.CanvasTexture(lc); lt.generateMipmaps = true; lt.minFilter = T.LinearMipmapLinearFilter;
  const crown = (nq, k = 1) => {
    const LB = Array.from({ length: 9 }, (_, i) => { const a = i * 2.4 + R(), y = -0.24 + 0.52 * (i / 8), q = 0.29 * Math.sqrt(Math.max(0.05, 1 - (y / 0.42) ** 2)); return [Math.cos(a) * q, y, Math.sin(a) * q, 0.17 + R() * 0.07]; });
    const P = [], N = [], Q = [], I = [], hero = nq > 60; for (let i = 0; i < nq; i++) {
      const u = R() * 2 - 1, a = R() * 6.28, r = 0.30 + 0.17 * Math.cbrt(R()), c = new T.Vector3(Math.sqrt(1 - u * u) * Math.cos(a), u, Math.sqrt(1 - u * u) * Math.sin(a)); let o = c.clone().multiplyScalar(r * (1 + 0.16 * Math.sin(a * 3 + u * 5)));
      if (hero) { const l = LB[i % 9]; o = c.clone().multiplyScalar(l[3] * (0.72 + 0.4 * R())).add(new T.Vector3(l[0], l[1], l[2])); c.multiplyScalar(0.75).add(o.clone().multiplyScalar(1.1)).normalize(); }
      const e = new T.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), f = c.clone().add(new T.Vector3(R() - 0.5, R() - 0.5, R() - 0.5)).cross(e).normalize(), g = f.clone().cross(c).normalize(), s = hero ? (0.075 + R() * 0.05) * k : 0.14 + R() * 0.08, b = P.length / 3;
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(o.x + (f.x * x + g.x * y) * s, o.y + (f.y * x + g.y * y) * s, o.z + (f.z * x + g.z * y) * s); N.push(c.x, c.y * 0.8 + 0.25, c.z); Q.push(x * 0.5 + 0.5, y * 0.5 + 0.5); } I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(Q, 2)); G.setIndex(I); return G;
  };
  const leafM = mk(`uniform sampler2D lf;varying vec2 vq; ${lampGlow} void main(){vec4 t=texture2D(lf,vq);if(t.a<.42)discard;vec3 n=normalize(vn);float r=vi.x;float in_=smoothstep(.1,.5,length(vo)/max(vi.y,.1));vec3 c=mix(vec3(.045,.115,.035),vec3(.115,.175,.045),r)*(.45+.95*t.r)*(.16+.84*in_)*(.55+.45*smoothstep(-.5,.5,vo.y/max(vi.y,.1)));gl_FragColor=vec4(fogc(c*(amb(n)*1.25+sun(n)*1.2*shd(vw)+vec3(.9,.55,.15)*pow(max(dot(normalize(vw-cameraPosition),sunD),0.),4.)*day()+glow(vw,n)*.6+vec3(.5,.28,.1)*night()*.35*max(0.,-n.y+.3)),vw),1.);}`, { side: T.DoubleSide, uniforms: { lf: { value: lt } } }, true);
  leafM.vertexShader = V.replace('void main(){', 'varying vec2 vq;uniform float uT;void main(){vq=uv;').replace('p=modelMatrix*p;', 'p.x+=sin(uT*1.1+p.y*.8+p.z)*.04;p=modelMatrix*p;');
  TR.forEach(t => { t[7] = t[4]; });
  for (const [f, n] of [[t => Math.hypot(t[0], t[2]) < 120, low ? 170 : 430], [t => Math.hypot(t[0], t[2]) >= 120, 26]]) { const l = TR.filter(f), m = inst(l, leafM, true), g = crown(n); g.setAttribute('inst', m.geometry.attributes.inst); if (n === 26) g.scale(1.15, 1.15, 1.15); m.geometry = g; world.add(m); }
  const TK = TR.filter(t => Math.hypot(t[0], t[2]) < 140).map(t => [t[0], t[4] * 0.3, t[2], 0.35, t[4] * 0.6, 0.35]); world.add(inst(TK, plain('#33291f')));
  // машины: огни по дорогам
  const nC = low ? 500 : 1100, cp = new Float32Array(nC * 3), cd = new Float32Array(nC * 4); for (let i = 0; i < nC; i++) { const ax = R() < 0.5 ? 0 : 1, l0 = Math.floor(R() * 15) - 7, ln = !ax && !l0 ? 1 : l0, dr = R() < 0.5 ? 1 : -1; cd.set([ax, ax ? 38 + ln * 56 + dr * 2.2 : ln * 64 + dr * 2.2, dr * (7 + R() * 9), R() * 900], i * 4); }
  const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.BufferAttribute(cp, 3)); cg.setAttribute('c', new T.BufferAttribute(cd, 4));
  const cars = new T.Points(cg, new T.ShaderMaterial({ uniforms: W, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute vec4 c;uniform float uT,tod;varying vec3 k;void main(){float s=mod(c.w+uT*c.z,900.)-450.;vec3 p=c.x<.5?vec3(c.y,.9,s):vec3(s,.9,c.y);vec4 v=viewMatrix*vec4(p,1.);vec3 dir=c.x<.5?vec3(0,0,sign(c.z)):vec3(sign(c.z),0,0);float f=dot(normalize(cameraPosition-p),dir);k=(f>0.?vec3(1.,.93,.75):vec3(1.,.08,.04))*(.15+1.6*smoothstep(.2,.6,tod));gl_PointSize=clamp(1250./-v.z,2.6,26.);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec3 k;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(k*3.2,pow(smoothstep(.5,.0,d),2.));}' })); cars.frustumCulled = false; world.add(cars);

  cars.material.vertexShader = cars.material.vertexShader.replace('vec4 v=viewMatrix*vec4(p,1.);vec3 dir=c.x<.5?vec3(0,0,sign(c.z)):vec3(sign(c.z),0,0);', 'vec3 dir=c.x<.5?vec3(0,0,sign(c.z)):vec3(sign(c.z),0,0);p+=dir*2.75*sign(dot(cameraPosition-p,dir));p.y=.95;vec4 v=viewMatrix*vec4(p,1.);');
  street(R, cd, nC); street.sh(TR.filter(t => Math.hypot(t[0], t[2]) < 240), B);
  { const l = street.bush.map(t => { t[7] = t[4]; return t; }), m = inst(l, leafM, true), g = crown(520, 0.62); g.setAttribute('inst', m.geometry.attributes.inst); m.geometry = g; world.add(m); }

  // ---------- башня
  const slabs = [], gl = [], fins = [], dk = [], st = [], X = 12.7, Z = 8.6;
  const gen = (y, h) => { gl.push([0, y + h / 2, 0, 24.6, h, 16.2, y]); slabs.push([0, y + h, 0, 25.6, 0.5, 17.2]); };
  gen(6.75, 3.2); for (let i = 0; i < 8; i++) gen(15.45 + i * 3.6, 3.35); for (let i = 0; i < 8; i++) gen(49 + i * 3.6, 3.35);
  slabs.push([0, 6.66, 0, 25.6, 0.5, 17.2], [0, 10.15, 0, 25.6, 0.45, 17.2], [0, 15.1, 0, 25.6, 0.6, 17.2], [0, 44.1, 0, 25.6, 0.55, 17.2], [0, 49.03, 0, 25.6, 0.5, 17.2]);
  // козырёк-подиум под террасой
  st.push([0, 8.6, 11.05, 25.6, 3.3, 4.9], [0, 0.02, 11, 25.6, 0.22, 5.4]);
  for (const x of [-11.8, -7.4, -3.2, 5.2, 8.4, 11.8]) st.push([x, 3.5, 12.6, 0.8, 6.9, 0.8]);
  for (let i = 0; i <= 12; i++) { const x = -12.7 + i * 25.4 / 12; for (const s of [1, -1]) fins.push([x, 29.5, s * 8.75, 0.16, 28.6, 0.6], [x, 63.4, s * 8.75, 0.16, 28.6, 0.6], [x, 8.4, -8.75, 0.16, 3.2, 0.6]); }
  for (let i = 0; i <= 8; i++) { const z = -8.4 + i * 2.1; for (const s of [1, -1]) fins.push([s * 12.95, 29.5, z, 0.6, 28.6, 0.16], [s * 12.95, 63.4, z, 0.6, 28.6, 0.16]); }
  // боковые и задняя стены этажей с залами
  for (const [y, h] of [[0, 6.4], [10.4, 4.5], [44.4, 4.4]]) st.push([-12.45, y + h / 2, 0, 0.5, h, 16.6], [12.45, y + h / 2, 0, 0.5, h, 16.6], [0, y + h / 2, -8.4, 25.4, h, 0.5]);
  st.push([0, 80.6, -8.4, 25.4, 5.2, 0.5]);
  slabs.push([0, 77.68, 0, 25.6, 0.5, 17.2], [0, 83.15, 0, 26, 0.6, 17.4]); dk.push([0, 84.4, -2, 15, 2.2, 8], [0, 86.6, -2, 0.25, 6, 0.25]);
  tower.add(inst(gl, curtain, true), inst(slabs, plain('#d9d2c6', 1)), inst(fins, plain('#c3a77c')), inst(dk, plain('#3a3d42')), inst(st, stone));
  // изогнутый эркер City 21
  const sh = new T.Shape(); sh.moveTo(-12.6, -8.5); for (let i = 0; i <= 24; i++) { const x = -12.6 + i * 1.05; sh.lineTo(x, 8.6 + 2.4 * (1 - (x / 12.6) ** 2)); } sh.lineTo(12.6, -8.5);
  for (const y of [77.38, 82.85]) { const g = new T.ExtrudeGeometry(sh, { depth: 0.55, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, y + 0.55, 0); g.scale(1, 1, 1); tower.add(new T.Mesh(g, plain('#d9d2c6'))); }
  // двери: две створки в проёме x 0..2
  const br = plain('#b88a4a', 1), dg = mk(`void main(){vec3 n=normalize(vn),v=normalize(vw-cameraPosition);vec3 q=reflect(v,n);float fr=.1+.6*pow(1.-abs(dot(v,n)),3.);gl_FragColor=vec4(sky(vec3(q.x,abs(q.y),q.z)),fr);}`, { transparent: true, depthWrite: false });
  for (const s of [-1, 1]) {
    const d = new T.Group(); for (const [x, y, w, h] of [[-0.47, 1.35, 0.06, 2.7], [0.47, 1.35, 0.06, 2.7], [0, 0.06, 1, 0.12], [0, 2.67, 1, 0.08]]) { const m = new T.Mesh(box, br); m.scale.set(w, h, 0.07); m.position.set(x, y, 0); d.add(m); }
    const p = new T.Mesh(box, dg); p.scale.set(0.9, 2.6, 0.02); p.position.y = 1.35; d.add(p); const hd = new T.Mesh(box, br); hd.scale.set(0.035, 0.9, 0.05); hd.position.set(-s * 0.36, 1.25, 0.08); d.add(hd);
    d.position.set(1 + s * 0.5, 0.15, 8.32); d.userData = { s, x: 1 + s * 0.5 }; doors.push(d); tower.add(d);
  }
  const fr = []; for (const x of [-0.14, 2.14]) fr.push([x, 1.6, 8.35, 0.22, 3.0, 0.3]); fr.push([1, 3.05, 8.35, 2.5, 0.22, 0.3]); tower.add(inst(fr, br));
  // светильники козырька, фонари у входа, вывеска
  const sp = []; for (let i = 0; i < 5; i++) for (const z of [9.6, 11.8]) sp.push([-9 + i * 5, 6.93, z, 0.3, 0.04, 0.3]); for (const x of [-1.2, 3.2]) sp.push([x, 1.0, 14.6, 0.34, 1.6, 0.34]); tower.add(inst(sp, em('#ffcf92', 4)));
  const ln = []; for (const y of [10.02, 14.86, 43.86, 48.8, 77.5, 82.95]) ln.push([0, y, 8.66, 25.6, 0.05, 0.05]); tower.add(inst(ln, em('#ffb867', 3)));
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const c2 = cv.getContext('2d'); c2.fillStyle = '#fff'; c2.font = '92px Forum, serif'; c2.textAlign = 'center'; c2.letterSpacing = '26px'; c2.fillText('TABLEVIEW', 512, 96);
  const sg = new T.Mesh(new T.PlaneGeometry(9.6, 1.2), new T.ShaderMaterial({ transparent: true, uniforms: { ...W, t: { value: new T.CanvasTexture(cv) } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D t;uniform float tod;varying vec2 v;void main(){float a=texture2D(t,v).r;gl_FragColor=vec4(vec3(1.,.78,.48)*(1.1+2.2*tod),a*texture2D(t,v).a);}' })); sg.position.set(1, 8.6, 13.56); tower.add(sg);
  // ближнее рисуем первым: небо, земля и дома считаются только там, где их видно
  world.traverse(o => { if (o.material && !o.material.transparent && o !== dome) o.renderOrder = o === ground ? 2 : 1; });
  scene.add(world);
}
// улица у входа: машины, фонари, кадки, стойки с канатом, мягкие тени
function street(R, cd, nC) {
  const P = [], N = [], K = [], add = (g, k, x = 0, y = 0, z = 0) => { g = g.index ? g.toNonIndexed() : g; g.translate(x, y, z); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) K.push(k); };
  const prof = (pts, w, b, k) => { const s = new T.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); s.closePath(); add(new T.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2 }).translate(0, 0, -(w - 2 * b) / 2).rotateY(-Math.PI / 2), k); };
  prof([[-2.15, 0.38], [2.15, 0.38], [2.22, 0.66], [1.95, 0.80], [0.95, 0.90], [-1.55, 0.94], [-2.2, 0.90], [-2.24, 0.6]], 1.78, 0.08, 0);
  prof([[-1.75, 0.92], [0.98, 0.90], [0.28, 1.36], [-0.95, 1.38]], 1.52, 0.06, 1); prof([[-0.98, 1.41], [0.26, 1.40], [0.2, 1.43], [-0.9, 1.45]], 1.34, 0.04, 0);
  for (const x of [-0.8, 0.8]) for (const z of [-1.36, 1.38]) { add(new T.CylinderGeometry(0.33, 0.33, 0.22, 18).rotateZ(Math.PI / 2), 2, x, 0.33, z); add(new T.CylinderGeometry(0.2, 0.2, 0.24, 10).rotateZ(Math.PI / 2), 5, x, 0.33, z); }
  for (const x of [-0.62, 0.62]) { add(new T.BoxGeometry(0.42, 0.12, 0.08), 3, x, 0.70, 2.24); add(new T.BoxGeometry(0.4, 0.12, 0.08), 4, x, 0.78, -2.27); } add(new T.BoxGeometry(0.9, 0.14, 0.06), 2, 0, 0.5, 2.3);
  const L = []; for (let i = 0; i < nC; i++) { const q = cd.slice(i * 4, i * 4 + 4); if (Math.abs(q[0] ? (q[1] - 38) / 56 : q[1] / 64) < 1.6) L.push([...q]); }
  for (let i = 0; i < 46; i++) { const x = -150 + i * 6.4; if (R() < 0.3 || Math.abs(x) < 12 || Math.abs(Math.abs(x) - 64) < 13 || Math.abs(Math.abs(x) - 128) < 13) continue; L.push([1, i % 2 ? 32.2 : 43.8, i % 2 ? -0.0001 : 0.0001, x + 450]); }
  L.push([1, 22.4, -0.0001, 450 - 8.6], [1, 27.6, -0.0001, 450 - 9.4]);
  const G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('pt', new T.Float32BufferAttribute(K, 1)); G.setAttribute('c', new T.InstancedBufferAttribute(new Float32Array(L.flat()), 4)); G.instanceCount = L.length;
  const paint = mk(`varying float vk;varying float vh;void main(){vec3 n=normalize(vn),v=normalize(vw-cameraPosition);vec3 q=reflect(v,n);float fr=.05+.95*pow(1.-max(dot(-v,n),0.),5.);vec3 env=q.y<.02?vec3(.10,.095,.09)*(amb(vec3(0,1,0))+sun(vec3(0,1,0))):sky(q);
    vec3 col=vh<.46?vec3(.72,.72,.70):vh<.62?vec3(.03,.032,.036):vh<.78?vec3(.38,.39,.41):vh<.86?vec3(.30,.025,.03):vh<.93?vec3(.03,.07,.18):vec3(.32,.28,.2);vec3 L=amb(n)+sun(n)*shd(vw);vec3 c;
    if(vk<.5)c=col*L*(.55+.45*smoothstep(.3,.8,vw.y))+env*(.05+fr*.6);else if(vk<1.5)c=vec3(.012)*L+env*(.035+fr*.55);else if(vk<2.5)c=vec3(.02)*L;else if(vk<3.5)c=vec3(.7)*L+vec3(5.,4.4,3.3)*smoothstep(.2,.6,tod);else if(vk<4.5)c=vec3(.35,.02,.02)*L+vec3(3.4,.12,.06)*smoothstep(.2,.6,tod);else c=vec3(.4)*L+env*.35;
    gl_FragColor=vec4(fogc(c,vw),1.);}`);
  paint.vertexShader = `attribute vec4 c;attribute float pt;uniform float uT;varying vec3 vw,vn,vo;varying vec4 vi;varying float vk,vh;void main(){float s=mod(c.w+uT*c.z,900.)-450.,g=sign(c.z);vec3 p=position,n=normal;p=c.x<.5?vec3(c.y+p.x*g,p.y,s+p.z*g):vec3(s+p.z*g,p.y,c.y-p.x*g);n=c.x<.5?vec3(n.x*g,n.y,n.z*g):vec3(n.z*g,n.y,-n.x*g);vo=position;vi=vec4(0);vk=pt;vh=fract(sin(c.w*12.9898+c.y)*43758.5);vw=p;vn=n;gl_Position=distance(cameraPosition.xz,p.xz)>300.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`;
  const m = new T.Mesh(G, paint); m.frustumCulled = false; world.add(m);
  // мягкие тени под машинами, деревьями и домами
  const SH = L.filter(q => Math.abs(q[2]) < 0.01).map(q => [q[3] - 450, 0.03, q[1], 5.6, 1, 2.9, 0.85]);
  const shM = mk(`varying vec2 vq;void main(){vec2 q=abs(vq-.5)*2.;float a=vi.y>.5?(1.-smoothstep(.45,1.,q.x))*(1.-smoothstep(.45,1.,q.y)):1.-smoothstep(.25,1.,length(q));gl_FragColor=vec4(vec3(.012,.014,.02),a*vi.x*mix(.72,.4,night())*smoothstep(700.,300.,distance(vw,cameraPosition)));}`, { transparent: true, depthWrite: false }, true);
  shM.vertexShader = V.replace('void main(){', 'varying vec2 vq;void main(){vq=position.xz+.5;'); shM.polygonOffset = true; shM.polygonOffsetFactor = -2; shM.polygonOffsetUnits = -2;
  street.sh = (trees, blocks) => { const l = SH.map(q => [q[0], q[1], q[2], q[3], q[4], q[5], q[6], 1]); for (const t of trees) l.push([t[0] + t[4] * 0.45, 0.03, t[2] - t[4] * 0.65, t[3] * 1.35, 1, t[3] * 1.35, 0.8, 0]); for (const b of blocks) if (b[7] < 1.5) l.push([b[0] + b[4] * 0.13, 0.02, b[2] - b[4] * 0.2, b[3] + b[4] * 0.42 + 4, 1, b[5] + b[4] * 0.55 + 4, 0.8, 1]); const g = inst(l.map(q => { q[1] = 0.03; return q; }), shM, true), pl = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); pl.setAttribute('inst', g.geometry.attributes.inst); g.geometry = pl; g.renderOrder = -5; world.add(g); };
  // фонари вдоль дорог
  const po = [], hd = []; for (let i = -9; i <= 9; i++) for (const s of [1, -1]) { const x = i * 22 + 11; if (Math.abs(((x / 64 + 0.5) % 1 + 1) % 1 - 0.5) * 64 < 11 || (s < 0 && Math.abs(x) < 34)) continue; const z = 38 + s * 8.4; po.push([x, 3.7, z, 0.13, 7.4, 0.13], [x, 7.35, z - s * 0.9, 0.09, 0.09, 1.9], [x, 0.3, z, 0.3, 0.6, 0.3]); hd.push([x, 7.27, z - s * 1.6, 0.26, 0.07, 0.7]); }
  for (let i = 1; i <= 6; i++) for (const s of [1, -1]) { const z = 45 + i * 16, x = s * 8.4; if (Math.abs(z - 94) < 12) continue; po.push([x, 3.7, z, 0.13, 7.4, 0.13], [x - s * 0.9, 7.35, z, 1.9, 0.09, 0.09]); hd.push([x - s * 1.6, 7.27, z, 0.7, 0.07, 0.26]); }
  world.add(inst(po, plain('#2c2f33')), inst(hd, em('#ffd9a0', 6)));
  // вход: кадки с самшитом, низкие клумбы, золотые стойки с канатом
  const pot = [], bed = [], gold = [], rope = [], bush = []; for (const x of [-5.3, -2.7, 4.6, 7]) { pot.push([x, 0.45, 15.2, 0.9, 0.9, 0.9]); bush.push([x, 1.55, 15.2, 1.5, 1.7, 1.5, 0.2]); }
  for (const x of [-7.6, 9.6]) { bed.push([x, 0.28, 19.5, 1.5, 0.56, 7]); for (let k = 0; k < 6; k++) bush.push([x, 0.8, 16.6 + k * 1.16, 1.7, 1.2, 1.6, 0.35 + 0.1 * (k % 3)]); }
  for (const x of [-0.95, 2.95]) for (let k = 0; k < 6; k++) { const z = 16.4 + k * 2.1; gold.push([x, 0.5, z, 0.06, 1, 0.06], [x, 0.02, z, 0.34, 0.04, 0.34], [x, 1.03, z, 0.11, 0.09, 0.11]); if (k < 5) for (let q = 0; q < 20; q++) { const u = (q + 0.5) / 20; rope.push([x, 0.92 - 0.28 * (1 - (2 * u - 1) ** 2), z + u * 2.1, 0.045, 0.055, 0.115]); } }
  world.add(inst(pot, plain('#33302d', 1)), inst(bed, plain('#8d8172', 1)), inst(gold, plain('#d8a24e', 1)), inst(rope, plain('#7a0f16', 1))); street.bush = bush;
}
const em = (c, k) => new T.ShaderMaterial({ uniforms: { ...W, c: { value: new T.Color(c).multiplyScalar(k) } }, vertexShader: 'void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p;}', fragmentShader: 'uniform vec3 c;uniform float tod;void main(){gl_FragColor=vec4(c*(.16+.84*smoothstep(.12,.6,tod)),1.);}' });
export function setDoors(k) { for (const d of doors) d.position.x = d.userData.x + d.userData.s * 0.98 * k; }
export const forShot = on => { tower.visible = sky.dome.visible = !on; }; // при съёмке отражений зала башня и небо скрыты
