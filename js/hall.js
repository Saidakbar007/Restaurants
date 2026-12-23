// Режим зала: обзор сверху, прогулка от первого лица, вид из-за стола, выбор столов.
import { T, camera, scene, renderer, U, setTime, captureEnv, loadHall, hallOf, touch, detail, pace } from './engine.js?v=12231106';
import { world, tower, FLOORS, forShot } from './world.js?v=12231106';
import { OrbitControls } from '../vendor/OrbitControls.js';
const V = (x, y, z) => new T.Vector3(x, y, z), ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const S = { id: null, h: null, mode: null, table: null, seat: 0, tod: 0.05, busy: false };
let orbit, yaw = 0, pitch = 0, fov = 60, tween = null, goal = null, on = {}, el, dragging = null, pins, todAnim = null;
const keys = {}, stick = { x: 0, y: 0 }, vel = V(0, 0, 0), bgCol = new T.Color('#0c1114');
export const setHooks = o => { on = o; };
const L = (x, y, z) => V(x, S.h.y + z, -y); // из координат плана в мировые
export function init(canvas, pinLayer) {
  el = canvas; pins = pinLayer;
  orbit = new OrbitControls(camera, el); Object.assign(orbit, { enableDamping: true, dampingFactor: 0.07, minDistance: 5, maxDistance: 34, minPolarAngle: 0.12, maxPolarAngle: 1.42, rotateSpeed: 0.7, zoomSpeed: 0.9, panSpeed: 0.9, enabled: false, zoomToCursor: true });
  orbit.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN };
  ring = new T.Mesh(new T.RingGeometry(0.2, 0.27, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0, depthWrite: false })); ring.renderOrder = 8; scene.add(ring);
  mark = new T.Mesh(new T.RingGeometry(0.94, 1, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color('#ffb45e').multiplyScalar(2.2), transparent: true, opacity: 0, depthWrite: false })); mark.renderOrder = 8; scene.add(mark);
  const pts = new Map(); let moved = 0, pinch = 0;
  el.addEventListener('pointerdown', e => { if (!S.id) return; pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; dragging = true; if (S.mode !== 'orbit') el.setPointerCapture?.(e.pointerId); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  el.addEventListener('pointermove', e => {
    if (!S.id || !pts.has(e.pointerId)) return; const p = pts.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (S.mode === 'orbit' || tween) return;
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom((pinch - d) * 0.12); pinch = d; return; }
    const k = 0.0042 * fov / 60; yaw += dx * k; pitch = clamp(pitch + dy * k, -1.2, 1.2);
  });
  const up = e => { if (!S.id) return; const was = pts.size; pts.delete(e.pointerId); if (e.type === 'pointerup' && moved < 8 && was === 1 && !tween) tap(e.clientX, e.clientY); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { if (S.id && S.mode !== 'orbit') { e.preventDefault(); zoom(clamp(e.deltaY, -60, 60) * 0.06); } }, { passive: false });
  addEventListener('keydown', e => { if (!S.id || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; keys[e.code] = 1; if (/Arrow|Space/.test(e.code) && e.target === document.body) e.preventDefault(); if (e.code === 'Escape') on.esc?.(); });
  addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
}
let ring, mark;
export const setStick = (x, y) => { stick.x = x; stick.y = y; };
export function zoom(d) {
  if (S.mode === 'orbit') { const v = camera.position.clone().sub(orbit.target), l = clamp(v.length() * (1 + d * 0.035), orbit.minDistance, orbit.maxDistance); fly(orbit.target.clone().add(v.setLength(l)), null, 260, orbit.target.clone()); } else fov = clamp(fov + d, 24, 78);
}
const dirOf = (y, p) => V(-Math.sin(y) * Math.cos(p), Math.sin(-p), -Math.cos(y) * Math.cos(p));
function look(from, to) { const d = to.clone().sub(from).normalize(); return [Math.atan2(-d.x, -d.z), -Math.asin(d.y)]; }
function fly(pos, yp, ms, tgt, done, f) {
  const p0 = camera.position.clone(), q0 = camera.quaternion.clone(), t0 = orbit.target.clone(), f0 = camera.fov, end = new T.PerspectiveCamera(); end.position.copy(pos); if (tgt) end.lookAt(tgt); else end.lookAt(pos.clone().add(dirOf(...yp)));
  const arc = p0.distanceTo(pos); if (matchMedia('(prefers-reduced-motion:reduce)').matches) ms = 1;
  tween = { t: 0, ms, step(k) { const e = ms < 300 ? k : ease(k); camera.position.lerpVectors(p0, pos, e); if (ms > 500 && arc > 3 && S.mode !== 'orbit') camera.position.y += Math.sin(Math.PI * e) * Math.min(0.5, arc * 0.05); camera.quaternion.slerpQuaternions(q0, end.quaternion, e); camera.fov = f0 + ((f || fov) - f0) * e; camera.updateProjectionMatrix(); if (tgt) orbit.target.lerpVectors(t0, tgt, e); }, done };
}
export async function enter(id, tod) {
  S.busy = true; pace.calm = false; const h = hallOf(id)?.loaded ? hallOf(id) : await loadHall(id, FLOORS[id]); await detail(id); pace.calm = true; captureEnv(h, k => { world.visible = true; forShot(k); });
  for (const k in FLOORS) { const o = hallOf(k); if (o && o !== h) o.group.visible = false; } // после полёта видны были все залы сразу
  S.id = id; S.h = h; S.table = null; S.busy = false; h.group.visible = true; h.small.visible = true; h.dust.visible = true;
  for (const t of h.J.tables) { t.r = Math.max(...t.size) / 2; const c = h.J.cam.tgt, v = q => { const a = t.x - q[0], b = t.y - q[1], l = Math.hypot(a, b) || 1; return (a * (c[0] - t.x) + b * (c[1] - t.y)) / l; }; if (!t.sorted) { t.seat.sort((a, b) => v(b) - v(a)); t.sorted = 1; } }
  buildPins(); time(tod ?? S.tod); S.mode = null; mode('orbit', true); return h;
}
export function leave() { detail('maroon'); S.id = null; S.mode = null; S.table = null; if (S.h) for (const g in S.h.sides) S.h.sides[g].visible = true; S.h = null; pins.textContent = ''; orbit.enabled = false; world.visible = tower.visible = true; scene.background = null; mark.material.opacity = ring.material.opacity = 0; tween = goal = null; }
export function time(t, anim) { if (anim) { todAnim = { a: S.tod, b: t, k: 0 }; return; } S.tod = t; setTime(t); }
export function mode(m, first) {
  if (S.mode === m && m !== 'seat') return; const prev = S.mode; S.mode = m; goal = null; const c = S.h.J.cam; orbit.enabled = false;
  const outside = m === 'orbit'; world.visible = tower.visible = !outside; scene.background = outside ? bgCol : null; S.h.dust.visible = !outside;
  if (m === 'orbit') {
    const port = camera.aspect < 0.9, k = port ? 1.62 : camera.aspect < 1.4 ? 1.15 : 0.98; let tgt = L(c.tgt[0], c.tgt[1], c.tgt[2]), pos = L(c.orbit[0], c.orbit[1], c.orbit[2]); pos = tgt.clone().add(pos.sub(tgt).multiplyScalar(k)); orbit.maxDistance = port ? 46 : 34; fov = 42; if (port) tgt.z += 0.6;
    if (first) { camera.position.copy(pos).add(V(-13, 9, 6)); orbit.target.copy(tgt); camera.lookAt(tgt); camera.fov = 42; camera.updateProjectionMatrix(); }
    fly(pos, null, first ? 2200 : 1500, tgt, () => { orbit.target.copy(tgt); orbit.enabled = true; });
  } else if (m === 'walk') {
    fov = camera.aspect < 0.9 ? 74 : 62; let p, y; if (S.table && prev === 'seat') { const t = S.table; p = free(t.x, t.y - t.r - 1.1); y = look(L(p[0], p[1], 1.6), L(t.x, t.y, 0.9)); p = L(p[0], p[1], 1.62); } else { const e = c.eye; p = L(e[0], e[1], e[2]); y = look(p, L(e[3], e[4], e[5])); } [yaw, pitch] = y; fly(p, y, prev === 'orbit' ? 1900 : 900);
  }
  on.mode?.(m);
}
function buildPins() { pins.textContent = ''; S.pins = S.h.J.tables.map(t => { const b = document.createElement('button'); b.className = 'pin'; b.textContent = t.seats; b.setAttribute('aria-label', `Стол ${t.id}, мест: ${t.seats}`); b.onclick = () => select(t); pins.append(b); return { t, b }; }); on.pins?.(); }
export const paint = f => S.pins?.forEach(p => { p.b.className = 'pin ' + f(p.t) + (p.t === S.table ? ' on' : ''); });
export function select(t) {
  S.table = t; on.table?.(t); if (!t) return;
  if (S.mode === 'orbit') { const tg = L(t.x, t.y, 0.7), v = camera.position.clone().sub(orbit.target).setY(0).normalize(), pos = tg.clone().add(v.multiplyScalar(5.2)).add(V(0, 4.6, 0)); orbit.enabled = false; fly(pos, null, 1200, tg, () => { orbit.enabled = true; }); }
  else if (S.mode === 'walk') { const a = Math.atan2(-camera.position.z - t.y, camera.position.x - t.x), p = free(t.x + Math.cos(a) * (t.r + 1.5), t.y + Math.sin(a) * (t.r + 1.5)), P = L(p[0], p[1], 1.62), y = look(P, L(t.x, t.y, 0.75)); near(y); fly(P, [yaw, pitch], 1300); }
  else sit(0);
}
const near = y => { while (y[0] - yaw > Math.PI) y[0] -= 6.2832; while (y[0] - yaw < -Math.PI) y[0] += 6.2832; [yaw, pitch] = y; };
export function sit(i) {
  const t = S.table; if (!t) return; const n = t.seat.length, was = S.mode; S.seat = ((i % n) + n) % n; if (was !== 'seat') mode('seat'); fov = camera.aspect < 0.9 ? 76 : 64;
  const s = t.seat[S.seat], p = L(s[0], s[1], 1.2), c = L(t.x, t.y, 0.98); let to = c.clone();
  const out = c.clone().sub(p).setY(0).normalize(); p.add(out.clone().multiplyScalar(-0.06)); to = p.clone().add(out.multiplyScalar(3)); to.y = p.y - 0.42; near(look(p, to)); fly(p, [yaw, pitch], was === 'seat' ? 900 : 1600); on.seat?.(S.seat, n);
}
export function step(d) { const a = S.h.J.tables.filter(t => !S.filter || S.filter(t)); if (!a.length) return; const i = a.indexOf(S.table), t = a[(i + d + a.length) % a.length]; select(t); }
const lim = () => ({ x: 11.5, n: 7.5, s: S.h.J.terr ? -12.5 : S.id === 'city' ? -9.4 : -7.5 });
export const orb = () => orbit;
export const me = () => S.mode === 'orbit' || !S.h ? null : { x: camera.position.x, y: -camera.position.z, a: yaw };
export const turn = a => { if (tween) return; if (S.mode === 'orbit') { const v = camera.position.clone().sub(orbit.target).applyAxisAngle(V(0, 1, 0), a); camera.position.copy(orbit.target).add(v); } else { yaw += a; pitch *= 0.995; } };
export function walkTo(x, y) { const p = free(clamp(x, -11.4, 11.4), clamp(y, lim().s + 0.1, 7.4)); if (S.mode !== 'walk') { S.table = null; mode('walk'); } const P = L(p[0], p[1], 1.62), d = Math.hypot(P.x - camera.position.x, P.z - camera.position.z); near(look(P, L(...(d > 1 && !tween ? [2 * P.x - camera.position.x, camera.position.z - 2 * P.z] : [0, 0]), 1.2))); fly(P, [yaw, pitch], Math.min(2600, 700 + d * 170)); }
export function hit(x, y, r = 0.2) { for (const b of S.h.J.block) if (x > b[0] - r && x < b[2] + r && y > b[1] - r && y < b[3] + r) return true; const l = lim(); return Math.abs(x) > l.x || y > l.n || y < l.s; }
function free(x, y) { for (let r = 0; r < 5; r += 0.25) for (let a = 0; a < 12; a++) { const p = [x + Math.cos(a / 12 * 6.283) * r, y + Math.sin(a / 12 * 6.283) * r]; if (!hit(...p)) return p; } return [x, y]; }
const ray = new T.Raycaster(), plane = new T.Plane(V(0, 1, 0), 0), hp = V();
function tap(x, y) {
  ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: -(y / innerHeight) * 2 + 1 }, camera);
  plane.constant = -(S.h.y + 0.75); let best = null; if (ray.ray.intersectPlane(plane, hp) && hp.distanceTo(camera.position) < 40) for (const t of S.h.J.tables) { const d = Math.hypot(hp.x - t.x, -hp.z - t.y); if (d < t.r + 0.35 && (!best || d < best[1])) best = [t, d]; }
  if (best) { if (S.mode === 'seat' && best[0] === S.table) return; if (S.mode === 'seat') { S.table = best[0]; on.table?.(best[0]); sit(0); } else select(best[0]); return; }
  if (S.mode === 'orbit') { if (S.table) { S.table = null; on.table?.(null); } return; }
  if (S.mode !== 'walk') return;
  plane.constant = -S.h.y; if (!ray.ray.intersectPlane(plane, hp)) return; const p = free(clamp(hp.x, -11.4, 11.4), clamp(-hp.z, lim().s + 0.1, 7.4)); goal = V(p[0], 0, -p[1]); goal.stuck = 0; ring.position.set(p[0], S.h.y + 0.03, -p[1]); ring.material.opacity = 0.9;
}
const f3 = V(), pv = V();
export function update(dt) {
  const h = S.h; if (!h) return;
  if (todAnim) { todAnim.k = Math.min(1, todAnim.k + dt / 1.8); S.tod = todAnim.a + (todAnim.b - todAnim.a) * ease(todAnim.k); setTime(S.tod); on.time?.(S.tod); if (todAnim.k >= 1) todAnim = null; }
  if (tween) { tween.t = Math.min(1, tween.t + dt * 1000 / tween.ms); tween.step(tween.t); if (tween.t >= 1) { const d = tween.done; tween = null; d?.(); } }
  else if (S.mode === 'orbit') {
    const k = 0.12 * dt * 60; if (keys.ArrowLeft || keys.KeyA) orbit.target.x -= k, camera.position.x -= k; if (keys.ArrowRight || keys.KeyD) orbit.target.x += k, camera.position.x += k; if (keys.ArrowUp || keys.KeyW) orbit.target.z -= k, camera.position.z -= k; if (keys.ArrowDown || keys.KeyS) orbit.target.z += k, camera.position.z += k;
    orbit.update(); const o = orbit.target; const cx = clamp(o.x, -12, 12) - o.x, cz = clamp(o.z, -8, 12) - o.z, cy = clamp(o.y, h.y, h.y + 2.5) - o.y; o.x += cx; o.y += cy; o.z += cz; camera.position.x += cx; camera.position.y = Math.max(h.y + 0.6, camera.position.y + cy); camera.position.z += cz;
  } else {
    if (S.mode === 'walk') {
      let fx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x, fy = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y; const run = keys.ShiftLeft ? 1.8 : 1, want = f3.set(0, 0, 0);
      if (fx || fy) { goal = null; const s = Math.sin(yaw), c = Math.cos(yaw); want.set(-s * fy + c * fx, 0, -c * fy - s * fx); if (want.length() > 1) want.normalize(); want.multiplyScalar(2.7 * run); }
      else if (goal) { want.set(goal.x - camera.position.x, 0, goal.z - camera.position.z); const d = want.length(); if (d < 0.12) goal = null; want.setLength(Math.min(3, d * 2.4 + 0.3)); }
      vel.lerp(want, 1 - Math.exp(-dt * 9)); const x = camera.position.x, y = -camera.position.z, nx = x + vel.x * dt, ny = y - vel.z * dt; let mx = x, my = y; const inn = hit(x, y);
      if (inn || !hit(nx, y)) mx = nx; if (inn || !hit(mx, ny)) my = ny; const l = lim(); mx = clamp(mx, -l.x, l.x); my = clamp(my, l.s, l.n);
      if (goal && Math.hypot(mx - x, my - y) < Math.hypot(vel.x, vel.z) * dt * 0.55 && ++goal.stuck > 5) { // обходим препятствие по касательной
        const q = [Math.atan2(goal.z - camera.position.z, goal.x - x)]; for (const o of [0.6, -0.6, 1.2, -1.2, 1.7, -1.7]) { const a = q[0] + o, tx = x + Math.cos(a) * 0.12, ty = y - Math.sin(a) * 0.12; if (!hit(tx, ty)) { mx = x + (tx - x) * Math.min(1, dt * 20); my = y + (ty - y) * Math.min(1, dt * 20); break; } } if (goal.stuck > 140) goal = null; }
      const sp = Math.hypot(vel.x, vel.z); bob += sp * dt * 5.2; camera.position.set(mx, h.y + 1.62 + Math.sin(bob) * 0.016 * Math.min(1, sp), -my);
    }
    camera.quaternion.setFromEuler(new T.Euler(-pitch, yaw, 0, 'YXZ')); camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 10)); camera.updateProjectionMatrix();
  }
  if (!goal) ring.material.opacity *= Math.exp(-dt * 6); else ring.scale.setScalar(1 + 0.12 * Math.sin(U.uT.value * 6));
  if (S.table && S.mode !== 'seat') { mark.position.set(S.table.x, h.y + 0.035, -S.table.y); mark.scale.setScalar(S.table.r + 0.62); mark.material.opacity = 0.7 + 0.25 * Math.sin(U.uT.value * 3); } else mark.material.opacity = 0;
  const cp = camera.position, o = S.mode === 'orbit' || (tween && !world.visible), sd = h.sides;
  if (sd.c) sd.c.visible = !o || cp.y < h.y + h.J.H - 0.3; if (sd.g) sd.g.visible = !o; if (sd.s) sd.s.visible = !o || cp.z < 7.6; if (sd.n) sd.n.visible = !o || cp.z > -7.9; if (sd.e) sd.e.visible = !o || cp.x < 11.9; if (sd.w) sd.w.visible = !o || cp.x > -11.9;
  const W = innerWidth, H = innerHeight, sh = S.mode !== 'seat' && !(tween && tween.ms > 1700);
  for (const { t, b } of S.pins) {
    pv.set(t.x, h.y + (S.mode === 'orbit' ? 1.15 : 1.05), -t.y); const d = pv.distanceTo(cp); pv.project(camera); const vis = sh && pv.z < 1 && Math.abs(pv.x) < 1.05 && Math.abs(pv.y) < 1.05 && (S.mode === 'orbit' || d < 6);
    if (!vis) { if (b.style.display !== 'none') b.style.display = 'none'; continue; } b.style.display = ''; const k = S.mode === 'orbit' ? clamp(26 / d, 0.8, 1) : clamp(4.5 / d, 0.78, 1); b.style.transform = `translate(${((pv.x + 1) / 2 * W).toFixed(1)}px,${((1 - pv.y) / 2 * H).toFixed(1)}px) translate(-50%,-50%) scale(${k.toFixed(3)})`; b.style.zIndex = 1000 - Math.round(d * 10);
  }
}
let bob = 0;
