// Запасной режим для браузеров без WebGL. Полёт и обзор залов: обычные картинки <img>, видеокарта им не нужна.
// Прогулка и вид с места: круговые панорамы на canvas, который Chrome держит в памяти процессора (willReadFrequently).
import { T, camera } from './engine.js?v=12231106';
import { FLOORS } from './world.js?v=12231106';
import { S } from './hall.js?v=12231106';
import { draw as paintPano, toPixels } from './pano.js?v=12231106';
const FW = 1280, FH = 720, NF = 599, NO = 60, NR = 3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), V = (x, y, z) => new T.Vector3(x, y, z), ease = t => t * t * (3 - 2 * t);
let el, cv, ctx, pins, on = {}, P = 0, tw = null, dirty = true, wait = 0;
const data = {}, keys = {}, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const json = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
let turnOf = 0; // смена зала останавливает прежнюю загрузку кадров
async function pull(list, alive = () => true) { // качаем кадры по порядку, восемь потоков
  let i = 0; const one = async () => { while (i < list.length && alive()) { const [k, u] = list[i++]; if (raw.has(k)) continue; for (let t = 0; t < 2; t++) try { const r = await fetch(u); if (!r.ok) break; raw.set(k, await r.blob()); dirty = true; break; } catch { await new Promise(q => setTimeout(q, 600)); } } }; await Promise.all(Array.from({ length: 8 }, one));
}
const spread = (n, st) => { const o = []; for (let g = st; g >= 1; g /= 2) for (let i = 0; i < n; i += g) if (g === st || i % (g * 2)) o.push(i); return o; }; // сначала редкие кадры, потом промежуточные

// ---------- кадры: сжатые лежат в памяти, картинок одновременно не больше 40
const raw = new Map(), pics = new Map(); let tick = 0;
function frame(k) {
  const e = pics.get(k); if (e) { e.t = ++tick; return e.ok ? e : null; } if (!raw.has(k)) return null;
  const i = new Image(FW, FH), n = { t: ++tick, k, i, ok: false, url: URL.createObjectURL(raw.get(k)) }; i.alt = ''; i.draggable = false; i.src = n.url; pics.set(k, n); const done = () => { n.ok = true; dirty = true; }; i.decode().then(done, () => { if (i.complete && i.naturalWidth) done(); else { URL.revokeObjectURL(n.url); pics.delete(k); } });
  if (pics.size > 40) { const o = [...pics.values()].filter(x => x.ok && !x.i.isConnected).sort((a, c) => a.t - c.t)[0]; if (o) { URL.revokeObjectURL(o.url); pics.delete(o.k); } } return null;
}
function near(k, i, n, wrap) { //нужный кадр, а пока он распаковывается, ближайший готовый
  const f = j => wrap ? (j % n + n) % n : j; let asked = false; for (let d = 0; d < 20; d++) for (const s of d ? [d, -d] : [0]) { const q = k + f(i + s); if (!raw.has(q)) continue; if (!asked) { asked = true; const b = frame(q); if (b) return b; } else if (pics.get(q)?.ok) return pics.get(q); } return null;
}
let shown = [];
function lay(list, c) { // раскладываем картинки слоями; старые убираем, только когда новая уже на месте
  list = list.filter(l => l[0]); if (!list.length) return; const base = list[0][0]; const keep = new Set(list.map(l => l[0]));
  list.forEach(([e, a], z) => { const s = e.i.style; s.opacity = a; s.zIndex = z + 2; s.transform = `translate(${c.ox}px,${c.oy}px) scale(${c.s})`; if (!e.i.isConnected) el.append(e.i); });
  for (const e of shown) if (!keep.has(e)) { if (e.gone || e.t0 !== base) { e.i.style.zIndex = 1; if (e.gone) { e.i.remove(); e.gone = false; } else { e.gone = true; keep.add(e); dirty = true; } } }
  for (const [e] of list) e.gone = false; shown = [...keep];
}
const clear = () => { for (const e of shown) { e.i.remove(); e.gone = false; } shown = []; };

// ---------- подготовка
function board() { // холст для панорам; если браузер его потеряет, ставим новый
  cv?.remove(); cv = document.createElement('canvas'); cv.hidden = true; el.append(cv); ctx = cv.getContext('2d', { alpha: false, willReadFrequently: true }); const me = cv; me.addEventListener('contextlost', e => { e.preventDefault(); if (cv === me) { veil(null); board(); dirty = true; } });
}
export function init(canvas, layer) {
  el = document.createElement('div'); el.id = 'gl'; canvas.replaceWith(el); board(); pins = layer; document.body.classList.add('lite');
  const pts = new Map(); let moved = 0, pinch = 0;
  const down = e => { if (!S.id) return; pts.set(e.pointerId, [e.clientX, e.clientY]); e.currentTarget.setPointerCapture?.(e.pointerId); moved = 0; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } };
  const move = e => {
    if (!S.id || !pts.has(e.pointerId)) return; const p = pts.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); pts.set(e.pointerId, [e.clientX, e.clientY]); if (tw) return;
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (S.mode === 'orbit') { zoomAt(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); O.x += dx / 2; O.y += dy / 2; } else zoom((pinch - d) * 0.12); pinch = d; return; }
    if (S.mode === 'orbit') { if (e.buttons === 2) O.x += dx; else O.va = -dx * 0.022 * (1 / O.z), O.a += O.va, O.r = clamp(O.r + dy * 0.006, -0.4, NR - 0.6), O.z > 1.02 && (O.y += dy * 0.35); } else { const k = 0.0042 * E.fov / 60; E.yaw += dx * k; E.pitch = clamp(E.pitch + dy * k, -1.2, 1.2); lastTurn = performance.now(); }
    dirty = true;
  };
  const up = e => { if (!S.id) return; const n = pts.size; pts.delete(e.pointerId); if (e.type === 'pointerup' && moved < 8 && n === 1 && !tw) tap(e.clientX, e.clientY); };
  for (const q of [el]) { q.addEventListener('pointerdown', down); q.addEventListener('pointermove', move); q.addEventListener('pointerup', up); q.addEventListener('pointercancel', up); q.addEventListener('contextmenu', e => S.id && e.preventDefault()); q.addEventListener('wheel', e => { if (!S.id) return; e.preventDefault(); const d = clamp(e.deltaY, -60, 60); if (S.mode === 'orbit') zoomAt(Math.exp(-d * 0.004), e.clientX, e.clientY); else zoom(d * 0.06); }, { passive: false }); }
  addEventListener('keydown', e => { if (!S.id || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; keys[e.code] = 1; if (/Arrow|Space/.test(e.code) && e.target === document.body) e.preventDefault(); if (e.code === 'Escape') on.esc?.(); });
  addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; }); addEventListener('resize', () => { dirty = true; });
}
export const setHooks = o => { on = o; };
export async function loadFly(cb) {
  const l = spread(NF, 16).map(i => ['f' + i, `./lite/fly2/${i}.webp`]), n = Math.ceil(NF / 16); const t = setInterval(() => cb?.(Math.min(1, raw.size / n)), 120); await pull(l.slice(0, n)); clearInterval(t); cb?.(1); if (!raw.size) throw new Error('нет кадров полёта'); fly = l.slice(n); pull(fly, () => !S.id);
}
let fly = [];
export const has = id => !!data[id];
async function load(id) {
  const me = ++turnOf, ring = (m, r) => spread(NO, 4).map(i => [`${id}${m}${r}_${i}`, `./lite/${id}/${m}${r}_${i}.webp`]), first = ring('e', 1); let h = data[id];
  if (!h) { const [J, m] = await Promise.all([json(`./data/${id}.json`), json(`./lite/${id}.json`)]); for (const t of J.tables) { t.r = Math.max(...t.size) / 2; t.seat = [t.seat[0]]; } h = { J, y: FLOORS[id], m, id }; }
  await pull(first.slice(0, NO / 4)); if (!raw.has(first[0][0])) throw new Error('нет кадров зала'); data[id] = h;
  pull([...first.slice(NO / 4), ...ring('d', 1), ...ring('e', 0), ...ring('e', 2), ...ring('d', 0), ...ring('d', 2)], () => me === turnOf); return h;
}

// ---------- обзор: три высоты по 60 кадров, день и вечер накладываются
const O = { a: 0, va: 0, r: 1, z: 1, x: 0, y: 0 }, cam = new T.PerspectiveCamera(42, FW / FH, 0.1, 300);
const cover = () => { const W = innerWidth, H = innerHeight, s = Math.max(W / FW, H / FH) * O.z; const mx = Math.max(0, (FW * s - W) / 2), my = Math.max(0, (FH * s - H) / 2); O.x = clamp(O.x, -mx, mx); O.y = clamp(O.y, -my, my); return { s, ox: (W - FW * s) / 2 + O.x, oy: (H - FH * s) / 2 + O.y }; };
const ringOf = () => { const w = clamp(Math.round(O.r), 0, NR - 1); return raw.has(S.id + 'e' + w + '_0') ? w : 1; };
const idx = () => ((Math.round(O.a) % NO) + NO) % NO;
function orbCam() { const h = S.h, m = h.m.orb, a = idx() * 2 * Math.PI / NO, [x, y, z] = m.r[ringOf()]; cam.fov = m.fov; cam.aspect = FW / FH; cam.position.set(m.t[0] + x * Math.cos(a) + z * Math.sin(a), m.t[1] + y, m.t[2] - x * Math.sin(a) + z * Math.cos(a)); cam.lookAt(...m.t); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
function zoomAt(k, x, y) { const z = clamp(O.z * k, 1, 3.2), q = z / O.z, cx = x - innerWidth / 2, cy = y - innerHeight / 2; O.x = cx - (cx - O.x) * q; O.y = cy - (cy - O.y) * q; O.z = z; cover(); dirty = true; }
export function zoom(d) { if (S.mode === 'orbit') { const z = clamp(O.z * Math.exp(-d * 0.045), 1, 3.2), a = { ...O }, q = z / O.z; run(260, k => { O.z = a.z + (z - a.z) * k; const r = 1 + (q - 1) * k; O.x = a.x * r; O.y = a.y * r; }); } else { E.fov = clamp(E.fov + d, 30, 84); dirty = true; } }
function run(ms, step, done) { if (still) ms = 1; tw = { t: 0, ms, step, done }; }

// ---------- панорама: точки считает pano.js в отдельном потоке, здесь показываем готовый кадр
const E = { yaw: 0, pitch: 0, fov: 70, p: V(0, 0, 0), q: null }, G = 1024; let cube = null, cubeKey = '', old = null, fade = 1, stepIn = 1; // stepIn: при переходе старый вид наплывает, как шаг вперёд
let host = null, token = 0, waiting = null, busy = 0, spare = null, speed = 4e-5; // speed: сколько мс уходит на одну точку
function panoHost() {
  if (host) return host; const local = () => { // потоков нет: считаем прямо здесь
    let eve = null, day = null, key = ''; const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return toPixels(await createImageBitmap(await r.blob()), make); };
    return { postMessage: async m => { if (m.load) { const k = key = m.load; try { const e = await get(m.eve); if (key !== k) return; eve = e; day = null; answer({ ready: k }); if (m.day) { const d = await get(m.day); if (key === k) { day = d; answer({ day: k }); } } } catch { answer({ fail: k }); } return; } if (!eve) return answer({ skip: 1 }); const t = performance.now(), a = new Uint32Array(m.v.w * m.v.h); paintPano(a, eve, day && m.v.n < 0.996 ? day : null, m.v); answer({ buf: a.buffer, v: m.v, ms: performance.now() - t }); } };
  };
  try {
    if (typeof OffscreenCanvas === 'undefined') throw 0; const w = new Worker(new URL('./pano.js' + new URL(import.meta.url).search, import.meta.url), { type: 'module' }); w.onmessage = e => answer(e.data);
    w.onerror = e => { e.preventDefault(); if (host !== w) return; console.warn('Поток панорам не запустился'); w.terminate(); host = local(); busy = 0; if (waiting) host.postMessage(waiting.m); dirty = true; }; host = w;
  } catch { host = local(); }
  return host;
}
function answer(m) {
  if (m.ready || m.fail) { if (waiting?.m.load === (m.ready || m.fail)) { const w = waiting; waiting = null; w.ok(!!m.ready); } return; }
  if (m.day) { if (cube?.key === m.day) { cube.day = true; dirty = true; } return; }
  busy = 0; if (m.skip) return; const { v } = m; if (v.w * v.h > 60000) speed += (m.ms / (v.w * v.h) - speed) * 0.35; spare = m.buf;
  if (v.token !== token || !cube || S.mode === 'orbit' || !S.id) return;
  if (cv.width !== v.w || cv.height !== v.h) { cv.width = v.w; cv.height = v.h; } ctx.putImageData(new ImageData(new Uint8ClampedArray(m.buf), v.w, v.h), 0, 0);
  if (cv.hidden) { cv.hidden = false; clear(); } cube.seen = true; placePins(v);
}
async function show(name, dayToo) {
  const url = m => new URL(`./lite/${S.id}/${name}_${m}.webp`, document.baseURI).href, key = S.id + name; cubeKey = key; document.body.classList.add('busy'); waiting?.ok(false);
  const ok = await new Promise(ok => { waiting = { ok, m: { load: key, eve: url('e'), day: dayToo ? url('d') : null } }; panoHost().postMessage(waiting.m); }); if (cubeKey === key || !cubeKey) document.body.classList.remove('busy'); if (!ok || cubeKey !== key) return false;
  veil(null); if (!cv.hidden && cv.width) { const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; o.getContext('2d', { alpha: false, willReadFrequently: true }).drawImage(cv, 0, 0); fade = still ? 1 : 0; if (!still) veil(o); } token++; cube = { key, day: false, seen: false }; dirty = true; return true;
}
function veil(o) { old?.remove(); old = o; if (o) { o.style.zIndex = 4; el.append(o); } } // прежний вид поверх нового, тает при шаге
function drop() { cube = null; token++; }
const look = (from, to) => { const d = to.clone().sub(from).normalize(); return [Math.atan2(-d.x, -d.z), -Math.asin(d.y)]; }, L = (x, y, z) => V(x, S.h.y + z, -y);
const spots = () => S.h.m.w, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
async function go(i, face) { const w = spots()[i], ax = w[0] - E.p.x, az = w[2] - E.p.z; stepIn = -ax * Math.sin(E.yaw) - az * Math.cos(E.yaw) > 0 ? 1 : 0; E.q = i; const [y, p] = face ? look(V(...w), face) : [E.yaw, E.pitch]; if (await show('w' + i, true)) { E.p.set(...w); E.yaw = y; E.pitch = p; dirty = true; } }
const nearest = (x, z, skip) => { let b = -1, bd = 1e9; spots().forEach((w, i) => { if (i === skip) return; const d = Math.hypot(w[0] - x, w[2] - z); if (d < bd) { bd = d; b = i; } }); return b; };
function step1(fx, fy) { // шаг в сторону взгляда: ближайшая точка в этом направлении
  const s = Math.sin(E.yaw), c = Math.cos(E.yaw), dx = -s * fy + c * fx, dz = -c * fy - s * fx, l = Math.hypot(dx, dz) || 1; let b = -1, bs = 1e9; spots().forEach((w, i) => { if (i === E.q) return; const x = w[0] - E.p.x, z = w[2] - E.p.z, d = Math.hypot(x, z), k = (x * dx + z * dz) / l / d; if (k > 0.45 && d / k < bs) { bs = d / k; b = i; } }); wait = 0.7; if (b >= 0) go(b);
}
let stick = { x: 0, y: 0 }; export const setStick = (x, y) => { stick = { x, y }; };

// ---------- то же управление, что и в 3D
export async function enter(id, tod) { S.busy = true; const h = await load(id); Object.assign(S, { id, h, table: null, busy: false, mode: null }); buildPins(); time(tod ?? S.tod); Object.assign(O, { a: 0, va: 0, r: 1, z: 1, x: 0, y: 0 }); mode('orbit'); return h; }
export function leave() { S.id = null; S.mode = null; S.table = null; S.h = null; turnOf++; pins.textContent = ''; drop(); if (fly.length) pull(fly, () => !S.id); veil(null); cubeKey = ''; tw = null; dirty = true; }
export function time(t) { S.tod = t; dirty = true; }
export function mode(m) {
  if (S.mode === m && m !== 'seat') return; S.mode = m; const c = S.h.J.cam; if (m === 'orbit') { drop(); veil(null); cubeKey = ''; } dirty = true;
  if (m === 'walk') { E.fov = innerWidth < innerHeight ? 80 : 66; if (S.table) go(nearest(S.table.x, -S.table.y), L(S.table.x, S.table.y, 0.9)); else go(0, L(c.eye[3], c.eye[4], c.eye[5])); } on.mode?.(m);
}
export function select(t) {
  S.table = t; on.table?.(t); if (!t) return;
  if (S.mode === 'orbit') { orbCam(); const v = L(t.x, t.y, 0.7).project(cam), z = 2.1, s = Math.max(innerWidth / FW, innerHeight / FH) * z, a = { ...O }, x = -v.x / 2 * FW * s, y = v.y / 2 * FH * s - (innerWidth < 700 ? innerHeight * 0.18 : 0); run(700, k => { O.z = a.z + (z - a.z) * k; O.x = a.x + (x - a.x) * k; O.y = a.y + (y - a.y) * k; }); }
  else if (S.mode === 'walk') go(nearest(t.x, -t.y), L(t.x, t.y, 0.75)); else sit();
}
export const walkTo = (x, y) => { if (S.mode !== 'walk') { S.table = null; S.mode = 'walk'; on.mode?.('walk'); } const i = nearest(x, -y); if (i >= 0) go(i); };
export const turn = a => { if (tw) return; if (S.mode === 'orbit') O.a += a / 6.2832 * NO; else { E.yaw += a; E.pitch *= 0.995; if (Math.abs(a) > 0.02) lastTurn = performance.now(); } dirty = true; };
export const me = () => S.mode === 'orbit' ? null : { x: E.p.x, y: -E.p.z, a: E.yaw };
export function sit() { const t = S.table; if (!t) return; if (S.mode !== 'seat') mode('seat'); S.seat = 0; E.fov = innerWidth < innerHeight ? 80 : 66; const p = V(...S.h.m.s[t.id]), c = L(t.x, t.y, 0.98), o = c.sub(p).setY(0).normalize(), to = p.clone().add(o.multiplyScalar(3)); to.y = p.y - 0.42; const [y, q] = look(p, to); show('s' + t.id).then(ok => { if (ok) { E.p.copy(p); E.yaw = y; E.pitch = q; dirty = true; } }); on.seat?.(0, 1); }
export function step(d) { const a = S.h.J.tables.filter(t => !S.filter || S.filter(t)); if (!a.length) return; select(a[(a.indexOf(S.table) + d + a.length) % a.length]); }
export const paint = f => { S.pins?.forEach(p => { if (p.t) p.b.className = 'pin ' + f(p.t) + (p.t === S.table ? ' on' : ''); }); dirty = true; };
function buildPins() {
  pins.textContent = ''; const mk = (cls, txt, lab, f) => { const b = document.createElement('button'); b.className = cls; b.textContent = txt; b.setAttribute('aria-label', lab); b.onclick = f; pins.append(b); return b; };
  S.pins = S.h.J.tables.map(t => ({ t, b: mk('pin', t.seats, `Стол ${t.id}, мест: ${t.seats}`, () => select(t)) })).concat(spots().map((w, i) => ({ w, i, b: mk('spot', '', 'Перейти сюда', () => go(i)) }))); on.pins?.();
}
const ray = new T.Raycaster(), plane = new T.Plane(V(0, 1, 0), 0), hp = V(), pv = V();
function eyeCam(e = E) { cam.fov = e.fov; cam.aspect = innerWidth / innerHeight; cam.position.copy(E.p); cam.rotation.set(-e.pitch, e.yaw, 0, 'YXZ'); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
function tap(x, y) {
  let nx = x / innerWidth * 2 - 1, ny = 1 - y / innerHeight * 2; if (S.mode === 'orbit') { orbCam(); const c = cover(); nx = (x - c.ox) / (FW * c.s) * 2 - 1; ny = 1 - (y - c.oy) / (FH * c.s) * 2; } else eyeCam();
  ray.setFromCamera({ x: nx, y: ny }, cam); plane.constant = -(S.h.y + 0.75); let b = null, bd = 9; if (ray.ray.intersectPlane(plane, hp)) for (const t of S.h.J.tables) { const d = Math.hypot(hp.x - t.x, -hp.z - t.y); if (d < t.r + 0.35 && d < bd) { bd = d; b = t; } }
  if (b) { if (S.mode === 'seat' && b === S.table) return; select(b); return; } if (S.mode === 'orbit') { if (S.table) { S.table = null; on.table?.(null); } return; } if (S.mode !== 'walk') return;
  plane.constant = -S.h.y; if (ray.ray.intersectPlane(plane, hp)) { const i = nearest(hp.x, hp.z, E.q); if (i >= 0) go(i); }
}
let pt = 0, mixed = false, rough = false, lastTurn = 0; export const setP = p => { if (Math.abs(p - P) > 1e-5) { dirty = true; if (Math.abs(p - P) > 1e-4) pt = performance.now(); } P = p; };
export function update(dt) {
  if (tw) { tw.t = Math.min(1, tw.t + dt * 1000 / tw.ms); tw.step(ease(tw.t)); dirty = true; if (tw.t >= 1) { const d = tw.done; tw = null; d?.(); } }
  if (old && cube?.seen) { fade = Math.min(1, fade + dt / 0.6); const k = ease(fade); old.style.opacity = 1 - k; old.style.transform = `scale(${1 + 0.22 * k * stepIn})`; if (fade >= 1) veil(null); }
  wait -= dt; let fx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), fy = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); if (Math.hypot(stick.x, stick.y) > 0.6) { fx += stick.x; fy -= stick.y; }
  if (S.mode === 'orbit') { if (fy) { O.r = clamp(O.r + fy * dt * 2.6, -0.4, NR - 0.6); dirty = true; } if (fx) { O.a += fx * dt * 14; dirty = true; } if (Math.abs(O.va) > 0.004) { O.va *= Math.exp(-dt * 5); O.a += O.va * dt * 20; dirty = true; } } else if (S.mode === 'walk' && (fx || fy) && wait <= 0) step1(fx, fy);
}
export function render() {
  const go_ = performance.now() - pt < 180; if (mixed && !go_ && !S.id) dirty = true; // стоим на месте: показываем один чистый кадр
  if (rough && performance.now() - lastTurn > 170) dirty = true; // остановились: перерисовываем чётко
  if (!dirty) return; const W = innerWidth, H = innerHeight;
  if (S.id && S.mode !== 'orbit') {
    if (!cube) { dirty = false; return; } if (busy) return; dirty = false; const turn = performance.now() - lastTurn < 160 || !!old, dpr = devicePixelRatio || 1; rough = turn; // пока зал движется, точек столько, сколько успевает процессор
    const w = Math.round(Math.min(W * dpr, turn ? clamp(Math.sqrt(20 / speed * W / H), 560, 1200) : 1700)), h = Math.round(w * H / W); busy = 1;
    const m = { v: { w, h, fine: true, yaw: E.yaw, pitch: E.pitch, fov: E.fov, n: ease(clamp((S.tod - 0.15) / 0.55, 0, 1)), token } }; if (spare?.byteLength === w * h * 4) { m.buf = spare; spare = null; host.postMessage(m, [m.buf]); } else host.postMessage(m); return;
  } else {
    dirty = false; cv.hidden = true;
    if (S.id) { const c = cover(), i = idx(), n = ease(clamp((S.tod - 0.15) / 0.55, 0, 1)), q = ringOf(); orbCam(); lay([[near(S.id + 'e' + q + '_', i, NO, true), 1], n < 1 ? [near(S.id + 'd' + q + '_', i, NO, true), 1 - n] : [null]], c); }
    else { const s = Math.max(W / FW, H / FH), c = { s, ox: (W - FW * s) / 2, oy: (H - FH * s) / 2 }; if (W < H) c.ox -= FW * s * (P < 0.12 ? 0.10 : P > 0.93 ? 0.14 * (P - 0.93) / 0.07 : 0); const f = P * (NF - 1), i = go_ ? Math.floor(f) : Math.round(f), a = go_ ? f - i : 0; mixed = a > 0.02; lay([[near('f', i, NF), 1], a > 0.02 ? [frame('f' + (i + 1)), a] : [null]], c); for (let k = 2; k < 7; k++) if (raw.has('f' + (i + k))) frame('f' + (i + k)); }
  }
  if (S.id) placePins();
}
function placePins(v) {
  const W = innerWidth, H = innerHeight, o = S.mode === 'orbit', c = o ? cover() : null; if (!o) eyeCam(v);
  for (const q of S.pins) {
    const b = q.b; let v = S.mode !== 'seat' && !(q.w && (o || q.i === E.q)); if (v) { if (q.w) pv.set(q.w[0], S.h.y + 0.05, q.w[2]); else pv.set(q.t.x, S.h.y + 1.1, -q.t.y); const d = pv.distanceTo(cam.position); if (!o && d > (q.w ? 9 : 6)) v = false; pv.project(cam); if (pv.z > 1 || Math.abs(pv.x) > 1.1 || Math.abs(pv.y) > 1.1) v = false; if (v) { let x = (pv.x + 1) / 2, y = (1 - pv.y) / 2; if (o) { x = x * FW * c.s + c.ox; y = y * FH * c.s + c.oy; } else { x *= W; y *= H; } b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${o ? 0.9 : clamp(4.5 / d, 0.7, 1).toFixed(2)})`; b.style.zIndex = 1000 - Math.round(d * 10); } }
    b.style.display = v ? '' : 'none';
  }
}
