// Запасной режим для браузеров без WebGL. Полёт и обзор залов: обычные картинки <img>, видеокарта им не нужна.
// Прогулка и вид с места: круговые панорамы на canvas, который Chrome держит в памяти процессора (willReadFrequently).
import { T, camera } from './engine.js?v=12222116';
import { FLOORS } from './world.js?v=12222116';
import { S } from './hall.js?v=12222116';
const FW = 1280, FH = 720, NF = 300, NO = 60, NR = 3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), V = (x, y, z) => new T.Vector3(x, y, z), ease = t => t * t * (3 - 2 * t);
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
  const f = j => wrap ? (j % n + n) % n : j; let asked = false; for (let d = 0; d < 14; d++) for (const s of d ? [d, -d] : [0]) { const q = k + f(i + s); if (!raw.has(q)) continue; if (!asked) { asked = true; const b = frame(q); if (b) return b; } else if (pics.get(q)?.ok) return pics.get(q); } return null;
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
  cv?.remove(); cv = document.createElement('canvas'); cv.hidden = true; el.append(cv); ctx = cv.getContext('2d', { alpha: false, willReadFrequently: true }); const me = cv; me.addEventListener('contextlost', e => { e.preventDefault(); if (cv === me) { old = null; board(); dirty = true; } });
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
  const l = spread(NF, 8).map(i => ['f' + i, `./lite/fly/${i}.webp`]), n = Math.ceil(NF / 8); const t = setInterval(() => cb?.(Math.min(1, raw.size / n)), 120); await pull(l.slice(0, n)); clearInterval(t); cb?.(1); if (!raw.size) throw new Error('нет кадров полёта'); fly = l.slice(n); pull(fly, () => !S.id);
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

// ---------- панорама: куб из шести граней рисуется треугольниками на обычном canvas
const E = { yaw: 0, pitch: 0, fov: 70, p: V(0, 0, 0), q: null }; let cube = null, cubeKey = '', old = null, fade = 1; const G = 1024, N = 14;
const getImg = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return createImageBitmap(await r.blob()); };
async function show(name, dayToo) {
  const url = m => `./lite/${S.id}/${name}_${m}.webp`, key = S.id + name; cubeKey = key; let e; document.body.classList.add('busy'); try { e = await getImg(url('e')); } catch { return false; } finally { document.body.classList.remove('busy'); } if (cubeKey !== key) { e.close(); return false; }
  if (!cv.hidden && cv.width) { old = document.createElement('canvas'); old.width = cv.width; old.height = cv.height; old.getContext('2d', { willReadFrequently: true }).drawImage(cv, 0, 0); fade = still ? 1 : 0; } drop(); cube = { e, d: null }; const c = cube; dirty = true;
  if (dayToo) getImg(url('d')).then(d => { if (cube === c) { c.d = d; dirty = true; } else d.close(); }, () => {}); return true;
}
function drop() { cube?.e.close(); cube?.d?.close(); cube = null; }
// вершины сетки: направление взгляда для каждой точки каждой грани
const DIR = [(x, y) => [x, -y, -1], (x, y) => [1, -y, x], (x, y) => [-x, -y, 1], (x, y) => [-1, -y, -x], (x, y) => [x, 1, y], (x, y) => [x, -1, -y]];
const GRID = DIR.map(f => { const a = new Float32Array((N + 1) ** 2 * 3); for (let v = 0, k = 0; v <= N; v++) for (let u = 0; u <= N; u++) for (const q of f((u / N * 2 - 1) * 1.004, (v / N * 2 - 1) * 1.004)) a[k++] = q; return a; }), PX = new Float32Array((N + 1) ** 2), PY = new Float32Array((N + 1) ** 2);
function drawCube(c, im, W, H) {
  const f = H / 2 / Math.tan(E.fov * Math.PI / 360), cy = Math.cos(E.yaw), sy = Math.sin(E.yaw), cp = Math.cos(E.pitch), sp = Math.sin(E.pitch), n = N + 1, s = G / N;
  for (let g = 0; g < 6; g++) {
    const D = GRID[g]; let any = false; for (let i = 0, k = 0; i < n * n; i++, k += 3) { const x = D[k] * cy - D[k + 2] * sy, z = D[k] * sy + D[k + 2] * cy, y = D[k + 1], q = y * cp - z * sp, w = -(z * cp + y * sp); if (w > 0.12) { PX[i] = W / 2 + x / w * f; PY[i] = H / 2 - q / w * f; any = true; } else PX[i] = NaN; }
    if (!any) continue; const ox = (g % 3) * G, oy = (g / 3 | 0) * G;
    for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) { const a = v * n + u, b = a + 1, d = a + n, e = d + 1; tri(c, im, a, b, d, ox + u * s, oy + v * s, s, 0, 0, s, W, H, ox, oy); tri(c, im, e, d, b, ox + (u + 1) * s, oy + (v + 1) * s, -s, 0, 0, -s, W, H, ox, oy); }
  }
}
function tri(c, im, i, j, k, u, v, ux, uy, vx, vy, W, H, ox, oy) { // треугольник: угол i, стороны i→j и i→k идут вдоль осей картинки
  const x0 = PX[i], x1 = PX[j], x2 = PX[k]; if (x0 !== x0 || x1 !== x1 || x2 !== x2) return; const y0 = PY[i], y1 = PY[j], y2 = PY[k]; if ((x0 < 0 && x1 < 0 && x2 < 0) || (x0 > W && x1 > W && x2 > W) || (y0 < 0 && y1 < 0 && y2 < 0) || (y0 > H && y1 > H && y2 > H)) return;
  const a = (x1 - x0) / ux, b = (y1 - y0) / ux, p = (x2 - x0) / vy, q = (y2 - y0) / vy, mx = (x0 + x1 + x2) / 3, my = (y0 + y1 + y2) / 3, o = (x, y) => { const l = Math.hypot(x - mx, y - my) || 1, m = 1 + 1.1 / l; return [mx + (x - mx) * m, my + (y - my) * m]; };
  c.save(); c.beginPath(); c.moveTo(...o(x0, y0)); c.lineTo(...o(x1, y1)); c.lineTo(...o(x2, y2)); c.closePath(); c.clip(); c.transform(a, b, p, q, x0 - a * u - p * v, y0 - b * u - q * v);
  const l = Math.max(ox, Math.min(u, u + ux) - 3), t = Math.max(oy, Math.min(v, v + vy) - 3), w = Math.min(ox + G, Math.max(u, u + ux) + 3) - l, h = Math.min(oy + G, Math.max(v, v + vy) + 3) - t; c.drawImage(im, l, t, w, h, l, t, w, h); c.restore();
}
let tmp = null, stepIn = 1; // stepIn: при переходе старый вид наплывает, как шаг вперёд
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
export function leave() { S.id = null; S.mode = null; S.table = null; S.h = null; turnOf++; pins.textContent = ''; drop(); if (fly.length) pull(fly, () => !S.id); old = null; cubeKey = ''; tw = null; dirty = true; }
export function time(t) { S.tod = t; dirty = true; }
export function mode(m) {
  if (S.mode === m && m !== 'seat') return; S.mode = m; const c = S.h.J.cam; if (m === 'orbit') { drop(); old = null; cubeKey = ''; } dirty = true;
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
function eyeCam() { cam.fov = E.fov; cam.aspect = innerWidth / innerHeight; cam.position.copy(E.p); cam.rotation.set(-E.pitch, E.yaw, 0, 'YXZ'); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
function tap(x, y) {
  let nx = x / innerWidth * 2 - 1, ny = 1 - y / innerHeight * 2; if (S.mode === 'orbit') { orbCam(); const c = cover(); nx = (x - c.ox) / (FW * c.s) * 2 - 1; ny = 1 - (y - c.oy) / (FH * c.s) * 2; } else eyeCam();
  ray.setFromCamera({ x: nx, y: ny }, cam); plane.constant = -(S.h.y + 0.75); let b = null, bd = 9; if (ray.ray.intersectPlane(plane, hp)) for (const t of S.h.J.tables) { const d = Math.hypot(hp.x - t.x, -hp.z - t.y); if (d < t.r + 0.35 && d < bd) { bd = d; b = t; } }
  if (b) { if (S.mode === 'seat' && b === S.table) return; select(b); return; } if (S.mode === 'orbit') { if (S.table) { S.table = null; on.table?.(null); } return; } if (S.mode !== 'walk') return;
  plane.constant = -S.h.y; if (ray.ray.intersectPlane(plane, hp)) { const i = nearest(hp.x, hp.z, E.q); if (i >= 0) go(i); }
}
let pt = 0, mixed = false, rough = false, lastTurn = 0; export const setP = p => { if (Math.abs(p - P) > 1e-5) { dirty = true; if (Math.abs(p - P) > 1e-4) pt = performance.now(); } P = p; };
export function update(dt) {
  if (tw) { tw.t = Math.min(1, tw.t + dt * 1000 / tw.ms); tw.step(ease(tw.t)); dirty = true; if (tw.t >= 1) { const d = tw.done; tw = null; d?.(); } }
  if (old) { fade = Math.min(1, fade + dt / 0.6); dirty = true; if (fade >= 1) old = null; }
  wait -= dt; let fx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), fy = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); if (Math.hypot(stick.x, stick.y) > 0.6) { fx += stick.x; fy -= stick.y; }
  if (S.mode === 'orbit') { if (fy) { O.r = clamp(O.r + fy * dt * 2.6, -0.4, NR - 0.6); dirty = true; } if (fx) { O.a += fx * dt * 14; dirty = true; } if (Math.abs(O.va) > 0.004) { O.va *= Math.exp(-dt * 5); O.a += O.va * dt * 20; dirty = true; } } else if (S.mode === 'walk' && (fx || fy) && wait <= 0) step1(fx, fy);
}
export function render() {
  const go_ = performance.now() - pt < 180; if (mixed && !go_ && !S.id) dirty = true; // стоим на месте: показываем один чистый кадр
  if (rough && performance.now() - lastTurn > 170) dirty = true; // остановились: перерисовываем чётко
  if (!dirty) return; dirty = false; const W = innerWidth, H = innerHeight, turn = performance.now() - lastTurn < 160, r = Math.min(devicePixelRatio || 1, (turn ? 1000 : 1700) / W), size = () => { const w = Math.round(W * r), h = Math.round(H * r); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }; rough = turn;
  if (S.id && S.mode !== 'orbit') {
    eyeCam(); size(); const w = cv.width, h = cv.height, n = ease(clamp((S.tod - 0.15) / 0.55, 0, 1)); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingQuality = 'medium';
    if (cube) { drawCube(ctx, cube.e, w, h); if (cube.d && n < 1) { tmp ||= document.createElement('canvas'); if (tmp.width !== w || tmp.height !== h) { tmp.width = w; tmp.height = h; } const c = tmp.getContext('2d', { alpha: false, willReadFrequently: true }); c.imageSmoothingQuality = 'medium'; drawCube(c, cube.d, w, h); ctx.globalAlpha = 1 - n; ctx.drawImage(tmp, 0, 0); ctx.globalAlpha = 1; } }
    if (cube && cv.hidden) { cv.hidden = false; clear(); }
    if (old && cube) { const z = 1 + 0.22 * ease(fade) * stepIn; ctx.globalAlpha = 1 - ease(fade); ctx.drawImage(old, (w - w * z) / 2, (h - h * z) / 2, w * z, h * z); ctx.globalAlpha = 1; }
  } else {
cv.hidden = true;
    if (S.id) { const c = cover(), i = idx(), n = ease(clamp((S.tod - 0.15) / 0.55, 0, 1)), q = ringOf(); orbCam(); lay([[near(S.id + 'e' + q + '_', i, NO, true), 1], n < 1 ? [near(S.id + 'd' + q + '_', i, NO, true), 1 - n] : [null]], c); }
    else { const s = Math.max(W / FW, H / FH), c = { s, ox: (W - FW * s) / 2, oy: (H - FH * s) / 2 }; if (W < H) c.ox -= FW * s * (P < 0.12 ? 0.10 : P > 0.93 ? 0.14 * (P - 0.93) / 0.07 : 0); const f = P * (NF - 1), i = go_ ? Math.floor(f) : Math.round(f), a = go_ ? f - i : 0; mixed = a > 0.02; lay([[near('f', i, NF), 1], a > 0.02 ? [frame('f' + (i + 1)), a] : [null]], c); for (let k = 2; k < 7; k++) if (raw.has('f' + (i + k))) frame('f' + (i + k)); }
  }
  if (!S.id) return; const o = S.mode === 'orbit', c = o ? cover() : null;
  for (const q of S.pins) {
    const b = q.b; let v = S.mode !== 'seat' && !(q.w && (o || q.i === E.q)); if (v) { if (q.w) pv.set(q.w[0], S.h.y + 0.05, q.w[2]); else pv.set(q.t.x, S.h.y + 1.1, -q.t.y); const d = pv.distanceTo(cam.position); if (!o && d > (q.w ? 9 : 6)) v = false; pv.project(cam); if (pv.z > 1 || Math.abs(pv.x) > 1.1 || Math.abs(pv.y) > 1.1) v = false; if (v) { let x = (pv.x + 1) / 2, y = (1 - pv.y) / 2; if (o) { x = x * FW * c.s + c.ox; y = y * FH * c.s + c.oy; } else { x *= W; y *= H; } b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${o ? 0.9 : clamp(4.5 / d, 0.7, 1).toFixed(2)})`; b.style.zIndex = 1000 - Math.round(d * 10); } }
    b.style.display = v ? '' : 'none';
  }
}
