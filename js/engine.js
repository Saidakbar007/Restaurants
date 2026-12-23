// Рендер, материалы и сборка залов. Свет в залах заранее просчитан: карты *_day.jpg и *_lamp.jpg смешиваются в шейдере.
import * as T from '../vendor/three.module.js';
import { EffectComposer } from '../vendor/EffectComposer.js';
import { RenderPass } from '../vendor/RenderPass.js';
import { UnrealBloomPass } from '../vendor/UnrealBloomPass.js';
import { OutputPass } from '../vendor/OutputPass.js';
import { ShaderPass } from '../vendor/ShaderPass.js';

export const U = { uDay: { value: 1 }, uLamp: { value: 0.2 }, uT: { value: 0 }, uTod: { value: 0 } };
export const touch = matchMedia('(pointer:coarse)').matches;
export const low = touch || (navigator.hardwareConcurrency || 8) <= 4;
export const scene = new T.Scene();
export const camera = new T.PerspectiveCamera(50, 1, 0.08, 2600);
export let renderer, composer, bloom, grade;

export function initRenderer(canvas) {
  let err; for (const o of [{ antialias: low, powerPreference: 'high-performance' }, { antialias: false }, { antialias: false, powerPreference: 'low-power' }]) try { renderer = new T.WebGLRenderer({ canvas, ...o }); break; } catch (e) { err = e; }
  if (!renderer) throw err;
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
  renderer.toneMapping = T.AgXToneMapping;
  renderer.toneMappingExposure = 1.7;
  level = clampLevel(+localStorage.getItem('tv3d-level') || 0); const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: low ? 0 : LEVELS[level][1] });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new T.Vector2(4, 4), 0.06, 0.35, 1.8);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, k: { value: 1 } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float k;varying vec2 v;void main(){vec3 c=texture2D(tDiffuse,v).rgb;
      float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.12);c=mix(c,c*c*(3.-2.*c),.6);
      vec2 q=v-.5;c*=1.-dot(q,q)*.42*k;gl_FragColor=vec4(c,1.);}`,
  });
  composer.addPass(grade);
  resize();
  return String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
}
let ratio = 1;
export function resize() {
  const w = innerWidth, h = innerHeight;
  const cap = low ? 1.5 : 1.75;
  ratio = Math.min(devicePixelRatio || 1, cap) * LEVELS[level][0];
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
  composer.setPixelRatio(ratio); composer.setSize(w, h);
  bloom.setSize(w * ratio / 2, h * ratio / 2);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
// Нагрузка: плотность точек и сглаживание. Если компьютер не успевает, спускаемся на ступень ниже, пока движение не станет плавным.
const LEVELS = [[1, 4], [0.85, 4], [0.8, 2], [0.66, 2], [0.55, 0]], clampLevel = n => Math.min(LEVELS.length - 1, Math.max(0, n | 0));
let level = 0, times = [], before = 0, locked = false;
function setLevel(n) {
  level = clampLevel(n); times = []; try { localStorage.setItem('tv3d-level', level); } catch { /* хранилище закрыто */ }
  if (!low) for (const t of [composer.renderTarget1, composer.renderTarget2]) if (t.samples !== LEVELS[level][1]) { t.dispose(); t.samples = LEVELS[level][1]; } resize();
}
const median = a => [...a].sort((x, y) => x - y)[a.length >> 1];
// возвращает true, если даже на нижней ступени меньше 22 кадров в секунду
export function render(dt, ms) {
  composer.render(dt); if (!ms || locked || ms > 400) return false; times.push(ms); if (times.length < 36) return false;
  const m = median(times.slice(6)); times = []; if (m < 21) { before = 0; return false; }
  if (before && m > before * 0.93 && m > 30 && m < 36) { locked = true; setLevel(level - 1); return false; } // браузер сам держит 30 кадров (экономия батареи): качество снижать незачем
  if (level < LEVELS.length - 1) { before = m; setLevel(level + 1); return false; } return m > 45;
}
// замер под заставкой: рисуем улицу и ждём, пока видеокарта закончит. false: живое 3D этому компьютеру не по силам
export function probe() {
  const gl = renderer.getContext(), px = new Uint8Array(4), one = () => { const t = performance.now(); composer.render(0.016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
  const test = () => { one(); return median([one(), one(), one(), one(), one()]); }; one(); let m = test(); while (m > 15 && level < LEVELS.length - 1) { setLevel(level + (m > 40 ? 2 : 1)); m = test(); } return !gl.isContextLost() && m < 40;
}

// ---------- данные
// сервер иногда отвечает 503: повторяем запрос до четырёх раз
const fetch0 = window.fetch.bind(window), nap = i => new Promise(r => setTimeout(r, 350 * 2 ** i));
window.fetch = async (...a) => { for (let i = 0; ; i++) { try { const r = await fetch0(...a); if ((r.status < 500 && r.status !== 429) || i > 3) return r; } catch (e) { if (i > 3) throw e; } await nap(i); } };
const load0 = T.ImageLoader.prototype.load; T.ImageLoader.prototype.load = function (u, ok, pr, no, n = 0) { return load0.call(this, u, ok, pr, e => n < 4 ? nap(n).then(() => this.load(u, ok, pr, no, n + 1)) : no?.(e)); };
const get = async (u, type) => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r[type](); };
const geoFile = async u => { const s = atob((await get(u, 'json')).b), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
// pace.calm: зал догружается во время просмотра, поэтому работаем короткими кусками между кадрами
export const pace = { calm: false }; let since = 0, slice = 5; // slice: сколько мс можно занять за кадр
const frameGap = () => new Promise(r => { let d = 0; const t = performance.now(); const f = () => { if (!d) { d = 1; since = performance.now(); slice = Math.min(60, Math.max(5, (since - t) * 0.35)); r(); } }; requestAnimationFrame(() => setTimeout(f)); setTimeout(f, 120); });
const rest = () => pace.calm && performance.now() - since > slice ? frameGap() : null;
export const progress = { total: 1, done: 0, cb: null };
const track = p => { progress.total++; return p.then(v => { progress.done++; progress.cb?.(progress.done / progress.total); return v; }); };
let MATS, LIB; const texCache = {}; const loader = new T.TextureLoader();
function tex(name, data) {
  const k = name;
  if (!texCache[k]) {
    const t = texCache[k] = loader.load('./tex/' + name);
    t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = low ? 4 : 8;
    if (!data) t.colorSpace = T.SRGBColorSpace;
  }
  return texCache[k];
}
function parseBin(buf) {
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = 4 + n, out = {};
  for (const [name, prims] of head) out[name] = prims.map(e => ({
    m: e.m, n: e.n, i: e.i, lo: e.lo, sz: e.sz, ul: e.ul, us: e.us,
    p: new Uint16Array(buf, o + e.p, e.n * 3), q: new Int8Array(buf, o + e.q, e.n * 3), u: new Uint16Array(buf, o + e.u, e.n * 2),
    l: e.l != null ? new Uint16Array(buf, o + e.l, e.n * 2) : null, a: e.a != null ? new Uint8Array(buf, o + e.a, e.n) : null,
    x: e.w === 2 ? new Uint16Array(buf, o + e.x, e.i) : new Uint32Array(buf, o + e.x, e.i),
  }));
  return out;
}
export async function loadBase() {
  [MATS, LIB] = await Promise.all([track(get('./data/mats.json', 'json')), track(geoFile('./data/lib_geo.json').then(parseBin))]);
}

// ---------- шейдерные вставки
const BOX = `
uniform vec3 bMin,bMax,bPos; varying vec3 vW;
vec3 boxed(vec3 d){ vec3 p=clamp(vW,bMin+.01,bMax-.01); vec3 a=(bMax-p)/d,b=(bMin-p)/d; vec3 m=max(a,b); float t=min(min(m.x,m.y),m.z); return normalize(p+d*t-bPos); }`;
const envPars = T.ShaderChunk.envmap_physical_pars_fragment.replace(
  'vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );',
  'vec4 envMapColor = textureLod( envMap, envMapRotation * boxed( reflectVec ), roughnessToMip( roughness ) );');
const vPars = 'varying vec3 vW;\n#include <common>';
const vEnd = '#include <project_vertex>\n vW=(modelMatrix*vec4(transformed,1.)).xyz;';
function roomShader(m, h) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, h.un);
    s.vertexShader = s.vertexShader.replace('#include <common>', vPars).replace('#include <project_vertex>', vEnd);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D lmDay,lmLamp;uniform float uDay,uLamp;uniform vec2 lmS;' + BOX)
      .replace('#include <envmap_physical_pars_fragment>', envPars)
      .replace('#include <lights_fragment_maps>', `
        vec3 a_=texture2D(lightMap,vLightMapUv).rgb,b_=texture2D(lmLamp,vLightMapUv).rgb;
        vec3 E_=a_*a_*lmS.x*uDay+b_*b_*lmS.y*uLamp;E_/=1.+max(0.,max(E_.r,E_.g)-1.6)*.42;
        irradiance+=E_*PI;
        #ifdef USE_ENVMAP
        radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*smoothstep(.92,.45,material.roughness)*mix(clamp(dot(E_,vec3(.4))*1.6+.12,0.,1.),.8,smoothstep(.4,.7,metalnessFactor));
        #endif`);
  };
  m.customProgramCacheKey = () => 'room';
  return m;
}
function itemShader(m, h, key) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, h.un);
    s.vertexShader = s.vertexShader.replace('#include <common>', vPars + '\nattribute vec4 aCol,aRM;attribute vec3 aDay,aLamp;varying vec3 vDay,vLamp;varying vec4 vC;varying vec2 vRM;uniform float uT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vC=vec4(aCol.rgb*aCol.rgb,aCol.a);vRM=aRM.xy;vDay=aDay;vLamp=aLamp;
        if(aRM.z>0.){float ph=aRM.w*6.283;transformed.x+=sin(uT*.9+ph)*aRM.z*.05;transformed.z+=cos(uT*.7+ph*1.7)*aRM.z*.04;transformed.y+=sin(uT*1.9+ph+position.x*3.)*aRM.z*.008;}`)
      .replace('#include <project_vertex>', vEnd);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uDay,uLamp;uniform vec2 gS;varying vec3 vDay,vLamp;varying vec4 vC;varying vec2 vRM;' + BOX)
      .replace('#include <envmap_physical_pars_fragment>', envPars)
      .replace('#include <color_fragment>', 'diffuseColor.rgb*=vC.rgb;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness*vRM.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vRM.y;')
      .replace('#include <lights_fragment_maps>', `
        vec3 E_=vDay*vDay*gS.x*uDay+vLamp*vLamp*gS.y*uLamp;E_/=1.+max(0.,max(E_.r,E_.g)-1.6)*.42;
        irradiance+=E_*PI;
        #ifdef USE_ENVMAP
        radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*smoothstep(.92,.45,material.roughness)*mix(.3,1.,vC.a)*clamp(dot(E_,vec3(.4))*2.2+.12,0.,1.2);
        #endif`);
  };
  m.customProgramCacheKey = () => 'item' + key;
  return m;
}
const emShader = (m, em, map) => {
  m.onBeforeCompile = s => {
    s.uniforms.uLamp = U.uLamp;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamp;')
      .replace('#include <opaque_fragment>', `outgoingLight*=vec3(1.,.93,.82)*${(em * 0.5).toFixed(2)}*mix(.32,1.,uLamp);\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'em' + em + !!map;
  return m;
};
function makeMat(base, h, item) {
  const d = MATS[base], o = {};
  if (d.tex) o.map = tex(d.tex);
  if (d.em) { const m = new T.MeshBasicMaterial({ ...o, color: d.c }); if (item) m.side = T.DoubleSide; return emShader(m, d.em, d.tex); }
  Object.assign(o, { color: item ? '#fff' : d.c, roughness: item ? 1 : d.r, metalness: item ? 1 : d.m });
  if (d.n && !low) { o.normalMap = tex(d.n, true); o.normalScale = new T.Vector2(d.ns, d.ns); }
  if (d.cut) { o.alphaTest = 0.45; o.side = T.DoubleSide; }
  if (d.two) o.side = T.DoubleSide;
  if (d.glass) { o.transparent = true; o.opacity = d.glass; o.depthWrite = d.glass > 0.55; }
  if (d.pane) { o.transparent = true; o.opacity = 0.1; o.depthWrite = false; o.side = T.DoubleSide; }
  if (!item) { o.lightMap = h.un.lmDay.value; o.lightMap.channel = 1; }
  const m = new T.MeshStandardMaterial(o);
  h.std.push(m);
  if (d.pane) { m.lightMap = null; return m; }
  return item ? itemShader(m, h, (d.cut ? 'c' : '') + (d.two ? 't' : '')) : roomShader(m, h);
}
const SMALL = /^(set_|cen_|srv_|candle|bot_|gls_|jars|dishes|books|vase|pizza|tomat|flowers)/;
const HANG = /^(lantern|globes|moroc|pend|crystal)$/, PLANT = /^(palm|ficus|drac|shrub|planter)/;
const hexs = {};
const sq = c => hexs[c] ||= (() => { const k = new T.Color(c); return [k.r, k.g, k.b].map(v => Math.round(Math.sqrt(v) * 255)); })();

async function buildItems(h, items, VD, VL) { // VD, VL: просчитанный свет каждой вершины, порядок как в списке предметов
  const B = {}; let off = 0;
  for (const it of items) {
    const prims = LIB[it[0]]; if (!prims) continue;
    for (const p of prims) {
      const o0 = off; off += p.n; const d = MATS[p.m], plain = !d.tex && !d.em && !d.glass && !d.two;
      const k = (SMALL.test(it[0]) ? 's' : 'f') + '|' + (plain ? 'black' : d.two ? 'leaf' : d.glass ? (d.glass > 0.55 ? 'b_green' : 'g_clear') : p.m);
      (B[k] ||= { v: 0, i: 0, l: [] }); B[k].v += p.n; B[k].i += p.i; B[k].l.push([it, p, o0]);
    }
  }
  for (const k in B) {
    const b = B[k], base = k.slice(2), pos = new Float32Array(b.v * 3), nor = new Int8Array(b.v * 3), uv = new Float32Array(b.v * 2), col = new Uint8Array(b.v * 4), rm = new Uint8Array(b.v * 4), dl = new Uint8Array(b.v * 4), ll = new Uint8Array(b.v * 4), idx = new Uint32Array(b.i);
    let v = 0, x = 0;
    for (const [[name, X, Y, Z, r, s, c], p, o0] of b.l) {
      const w = rest(); if (w) await w;
      dl.set(VD.subarray(o0 * 4, (o0 + p.n) * 4), v * 4); ll.set(VL.subarray(o0 * 4, (o0 + p.n) * 4), v * 4);
      const co = Math.cos(r), si = Math.sin(r), d = MATS[p.m], tint = sq(c && (p.m === 'fab' || p.m === 'fab_lea') ? c : d.c), hang = HANG.test(name), pl = PLANT.test(name) && (d.two), ph = Math.abs((X * 37.7 + Y * 91.3) % 1) * 255;
      for (let i = 0; i < p.n; i++) {
        const a = i * 3, lx = p.lo[0] + p.p[a] / 65535 * p.sz[0], ly = p.lo[1] + p.p[a + 1] / 65535 * p.sz[1], lz = p.lo[2] + p.p[a + 2] / 65535 * p.sz[2], j = (v + i) * 3, q = (v + i) * 4;
        pos[j] = X + s * (lx * co + lz * si); pos[j + 1] = Z + s * ly; pos[j + 2] = -Y + s * (-lx * si + lz * co);
        const nx = p.q[a], nz = p.q[a + 2]; nor[j] = nx * co + nz * si; nor[j + 1] = p.q[a + 1]; nor[j + 2] = -nx * si + nz * co;
        uv[(v + i) * 2] = p.ul[0] + p.u[i * 2] / 65535 * p.us[0]; uv[(v + i) * 2 + 1] = p.ul[1] + p.u[i * 2 + 1] / 65535 * p.us[1];
        col[q] = tint[0]; col[q + 1] = tint[1]; col[q + 2] = tint[2]; col[q + 3] = p.a ? p.a[i] : 255;
        rm[q] = d.r * 255; rm[q + 1] = d.m * 255; rm[q + 2] = hang ? Math.min(255, -ly * 60) : pl ? Math.min(255, Math.max(0, ly - 0.5) * 90) : 0; rm[q + 3] = ph;
      }
      for (let i = 0; i < p.i; i++) idx[x + i] = p.x[i] + v;
      v += p.n; x += p.i;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3, true)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setAttribute('aCol', new T.BufferAttribute(col, 4, true)); g.setAttribute('aDay', new T.BufferAttribute(dl, 4, true)); g.setAttribute('aLamp', new T.BufferAttribute(ll, 4, true)); g.setAttribute('aRM', new T.BufferAttribute(rm, 4, true)); g.setIndex(new T.BufferAttribute(idx, 1));
    const m = new T.Mesh(g, makeMat(base, h, true));
    if (MATS[base].glass) m.renderOrder = 3;
    (k[0] === 's' ? h.small : h.furn).add(m);
  }
}
const pixels = async u => { // картинка с данными: без цветовых профилей и прозрачности
  const b = await createImageBitmap(await get(u, 'blob'), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); b.close(); return x.getImageData(0, 0, c.width, c.height).data;
};
async function lightTex(u) { // картинка распаковывается в стороне от страницы, без рывка
  const t = new T.Texture(await createImageBitmap(await get(u, 'blob'), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })); t.flipY = false; t.channel = 1; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// Подробный свет (3072 точки) держим только для зала, где вы находитесь: четыре зала сразу занимали 400 МБ видеопамяти.
let fineHall = null;
const setLight = (h, a) => { h.un.lmDay.value = a[0]; h.un.lmLamp.value = a[1]; for (const k in h.mats) if (h.mats[k].lightMap) h.mats[k].lightMap = a[0]; };
export async function detail(id) {
  const h = halls[id]; if (!h || fineHall === id) return; const was = halls[fineHall]; fineHall = id; if (was?.fine) { setLight(was, was.lm); was.fine.forEach(t => { t.dispose(); t.image.close?.(); }); was.fine = null; }
  try { const a = await Promise.all(['_day.jpg', '_lamp.jpg'].map(s => lightTex(`./data/${id}${s}`))); if (fineHall !== id) { a.forEach(t => t.image.close?.()); return; } h.fine = a; setLight(h, a); } catch (e) { console.warn(e.message); if (fineHall === id) fineHall = null; }
}
const flameMat = new T.ShaderMaterial({
  transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: U,
  vertexShader: `varying vec2 v;varying float s;void main(){v=uv;vec4 c=modelMatrix*vec4(0,0,0,1);s=c.x*7.+c.z*3.;vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));float k=length(modelMatrix[0].xyz);vec3 w=c.xyz+r*position.x*k+vec3(0,position.y*k,0);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader: `varying vec2 v;varying float s;uniform float uT;
  float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec2 p=v;float t=uT*1.7+s;float q=n(vec2(p.x*4.,p.y*3.-t*1.6))*.6+n(vec2(p.x*9.,p.y*7.-t*2.7))*.4;
  float x=abs(p.x-.5+(q-.5)*.35*p.y)*2.;float f=smoothstep(1.,.15,x+p.y*.75)*smoothstep(0.,.07,p.y)*smoothstep(1.,.3,p.y+(1.-q)*.55);
  vec3 c=mix(vec3(1.,.16,.02),vec3(1.,.72,.25),clamp(f*1.3-p.y*.3,0.,1.))*f*5.;gl_FragColor=vec4(c,f);}`,
});
const halls = {}, GAIN = { maroon: 0.68, sette: 0.97, city: 1.12 }; // общая яркость зала
export const hallOf = id => halls[id];
export function loadHall(id, y) {
  if (halls[id]) return halls[id].ready;
  const h = halls[id] = { id, y, std: [], group: new T.Group(), furn: new T.Group(), small: new T.Group(), sides: {}, loaded: false };
  h.group.position.y = y; h.group.add(h.furn, h.small); h.group.visible = false; scene.add(h.group);
  h.ready = (async () => {
    const [J, buf] = await Promise.all([track(get(`./data/${id}.json`, 'json')), track(geoFile(`./data/${id}_geo.json`))]);
    h.J = J; const geo = parseBin(buf);
    const lm = await Promise.all(['_day_s.jpg', '_lamp_s.jpg'].map(s => track(lightTex(`./data/${id}${s}`)))); h.lm = lm;
    const [VD, VL] = await Promise.all(['_day_v.webp', '_lamp_v.webp'].map(s => track(pixels(`./data/${id}${s}`))));
    const y0 = J.terr ? 13 : 10.3;
    h.un = {
      lmDay: { value: lm[0] }, lmLamp: { value: lm[1] }, 
      lmS: { value: new T.Vector2(J.lm.day[0], J.lm.lamp[0]).multiplyScalar(GAIN[id] || 1) }, gS: { value: new T.Vector2(J.lm.day[1], J.lm.lamp[1]).multiplyScalar(GAIN[id] || 1) },
      bMin: { value: new T.Vector3(-12, y, -8) }, bMax: { value: new T.Vector3(12, y + J.H, J.terr ? 8 : y0 === 13 ? 8 : J.side ? 9.6 : 8) }, bPos: { value: new T.Vector3(0.6, y + 1.7, 0.2) },
    };
    for (const p of geo.room.concat(geo.glass)) {
      const w = rest(); if (w) await w;
      const [base, g] = p.m.split('@'), n = p.n, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      for (let i = 0; i < n * 3; i++) pos[i] = p.lo[i % 3] + p.p[i] / 65535 * p.sz[i % 3];
      for (let i = 0; i < n * 2; i++) uv[i] = p.ul[i % 2] + p.u[i] / 65535 * p.us[i % 2];
      const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('normal', new T.BufferAttribute(p.q, 3, true)); G.setAttribute('uv', new T.BufferAttribute(uv, 2));
      if (p.l) G.setAttribute('uv1', new T.BufferAttribute(p.l, 2, true)); G.setIndex(new T.BufferAttribute(p.x, 1));
      h.mats ||= {}; const mt = h.mats[base] ||= makeMat(base, h, false), me = new T.Mesh(G, mt);
      if (base === 'glasspane') me.renderOrder = 5;
      if (!h.sides[g]) h.group.add(h.sides[g] = new T.Group());
      h.sides[g].add(me);
    }
    await new Promise(r => setTimeout(r));
    await buildItems(h, J.items, VD, VL);
    h.fires = J.fire.map(([x, yy, z, s]) => { const f = new T.Mesh(FG, flameMat); f.position.set(x, z - 0.02, -yy + 0.06); f.scale.setScalar(s * 1.5); f.renderOrder = 4; h.group.add(f); return f; });
    if (!low || true) addSteam(h);
    const ready = Object.values(halls).find(o => o.env); if (ready) for (const m of h.std) m.envMap = ready.env[0]; // те же шейдеры, что у готового зала: ничего не пересобирается на ходу
    renderer.setRenderTarget(composer.renderTarget1); const c = renderer.compileAsync(h.group, camera, scene); renderer.setRenderTarget(null); await c;
    h.loaded = true;
    return h;
  })();
  return h.ready;
}
const FG = new T.PlaneGeometry(1, 1.1).translate(0, 0.55, 0);
// пар над чашками и пылинки в луче света
function addSteam(h) {
  const n = 260, p = new Float32Array(n * 3), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { p[i * 3] = -11 + Math.random() * 22; p[i * 3 + 1] = 0.4 + Math.random() * 3; p[i * 3 + 2] = -7 + Math.random() * 14.5; s[i] = Math.random(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('s', new T.BufferAttribute(s, 1));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: U,
    vertexShader: 'attribute float s;uniform float uT;varying float a;void main(){vec3 q=position;q.x+=sin(uT*.13+s*40.)*.6;q.y+=sin(uT*.17+s*70.)*.4;q.z+=cos(uT*.11+s*30.)*.6;vec4 v=modelViewMatrix*vec4(q,1.);a=smoothstep(.4,1.6,-v.z)*smoothstep(9.,3.,-v.z)*(.5+.5*sin(uT*.6+s*50.));gl_PointSize=clamp(9./-v.z,1.,5.);gl_Position=projectionMatrix*v;}',
    fragmentShader: 'varying float a;uniform float uDay;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.9,.7)*(.16+.2*uDay),a*smoothstep(.5,.1,d));}' });
  h.dust = new T.Points(g, m); h.dust.renderOrder = 6; h.group.add(h.dust);
}
// отражения: снимаем зал кубической камерой один раз днём и один раз вечером
const pm = {};
const side = (h, hide, k, i) => { // одна из шести сторон снимка; всё лишнее на это время прячем и сразу возвращаем
  const keep = [U.uDay.value, U.uLamp.value, h.group.visible, h.small.visible, h.dust.visible], others = Object.values(halls).filter(o => o !== h && o.group.visible), glow = h.std.map(m => m.envMapIntensity);
  for (const m of h.std) m.envMapIntensity = 0; for (const o of others) o.group.visible = false; h.group.visible = true; h.small.visible = false; hide?.(true); h.dust.visible = false; [U.uDay.value, U.uLamp.value] = k.light;
  const tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; k.rt.texture.generateMipmaps = i === 5; renderer.setRenderTarget(k.rt, i); renderer.render(scene, k.cam.children[i]); renderer.setRenderTarget(null); renderer.toneMapping = tm;
  for (const o of others) o.group.visible = true; h.std.forEach((m, n) => { m.envMapIntensity = glow[n]; }); [U.uDay.value, U.uLamp.value, h.group.visible, h.small.visible, h.dust.visible] = keep; hide?.(false);
};
function* shoot(h, hide) {
  pm.g ||= new T.PMREMGenerator(renderer); const env = [];
  for (const light of [[1, 0.25], [0.02, 1]]) {
    const rt = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), cam = new T.CubeCamera(0.1, 400, rt), k = { rt, cam, light };
    cam.coordinateSystem = renderer.coordinateSystem; cam.updateCoordinateSystem(); cam.position.copy(h.un.bPos.value); cam.updateMatrixWorld(true);
    for (let i = 0; i < 6; i++) { side(h, hide, k, i); yield; } env.push(pm.g.fromCubemap(rt.texture).texture); rt.dispose(); yield;
  }
  if (!h.env) { h.env = env; setEnv(h, true); }
}
export function captureEnv(h, hide) { if (!h.env) for (const _ of shoot(h, hide)); }
export async function captureCalm(h, hide) { if (!h.env) for (const _ of shoot(h, hide)) { await frameGap(); if (h.env) return; } }
export function setEnv(h, force) {
  if (!h.env) return;
  const night = U.uLamp.value > 0.55 ? 1 : 0, w = 0.35 + 0.65 * Math.min(1, Math.abs(U.uLamp.value - 0.55) * 4);
  for (const m of h.std) { if (m.envMap !== h.env[night]) { const had = !!m.envMap; m.envMap = h.env[night]; if (!had) m.needsUpdate = true; } m.envMapIntensity = w; }
}
export function setTime(t) { // 0 день, 1 ночь
  U.uTod.value = t;
  const s = (a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
  U.uDay.value = 1 - 0.985 * s(0.12, 0.72); U.uLamp.value = 0.22 + 1.08 * s(0.1, 0.6);
  for (const k in halls) setEnv(halls[k]);
}
export { T, halls };
