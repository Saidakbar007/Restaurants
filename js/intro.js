// Входной полёт: улица, двери, зал Maroon, подъём вдоль фасада мимо остальных залов, ночной город.
import { T, camera, scene, setTime, hallOf } from './engine.js?v=12222107';
import { setDoors, FLOORS } from './world.js?v=12222107';
const F = FLOORS;
// p, позиция, цель, время суток, двери
const K = [
  [0.00, [52, 9, 88], [-9, 36, 0], 0.420, 0],
  [0.09, [27, 6, 58], [-2, 16, 0], 0.425, 0],
  [0.17, [7, 3.2, 33], [1, 4.4, 6], 0.430, 0],
  [0.24, [1.1, 2.1, 17], [1, 2.3, 4], 0.440, 0.25],
  [0.30, [1, 1.95, 10.5], [1, 2.0, 0], 0.450, 1],
  [0.355, [1.1, 2.05, 6.2], [1.2, 2.2, -4], 0.460, 1],
  [0.42, [2.6, 2.35, 1.6], [0.2, 2.5, -8], 0.470, 1],
  [0.475, [2.2, 2.7, -1.2], [-1.6, 2.4, -9], 0.480, 1],
  [0.4751, [17, 5.5, 36], [1, 10, 2], 0.514, 0],
  [0.55, [6.5, 14.2, 25], [0, 12.2, 1], 0.559, 0],
  [0.60, [1.5, 14.0, 20], [-0.6, 12.2, -2], 0.590, 0],
  [0.66, [3, 30, 25], [0, 32, 0], 0.635, 0],
  [0.725, [-3.5, 46.6, 15.4], [-1.2, 46.1, -3], 0.696, 0],
  [0.77, [-1, 47.2, 16.5], [0.6, 46.2, -3], 0.726, 0],
  [0.83, [9, 68, 28], [1, 70, 0], 0.787, 0],
  [0.885, [5.5, 80.6, 18], [2.4, 80.0, -1], 0.848, 0],
  [0.92, [10, 82, 24], [2, 79.5, 0], 0.894, 0],
  [1.00, [62, 66, 98], [-17, 49, 0], 1.000, 0],
];
const cr = (a, b, c, d, t, k0, k1) => { // кубический Эрмит с неравномерным шагом
  const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * k0 + (-2 * t3 + 3 * t2) * c + (t3 - t2) * k1;
};
export function sample(p) {
  p = Math.min(1, Math.max(0, p)); let i = 0; while (i < K.length - 2 && K[i + 1][0] <= p) i++;
  const cut = 8, lo = i < cut ? 0 : cut, hi = i < cut ? cut - 1 : K.length - 1;
  if (i === cut - 1) i = cut - 2 + (p >= K[cut][0] ? 2 : 0);
  const a = K[Math.max(lo, i - 1)], b = K[i], c = K[Math.min(hi, i + 1)], d = K[Math.min(hi, i + 2)], h = c[0] - b[0] || 1, t = Math.min(1, (p - b[0]) / h);
  const f = (g) => { const A = g(a), Bb = g(b), C = g(c), D = g(d); const k0 = a === b ? 0 : (C - A) / (c[0] - a[0]) * h, k1 = c === d ? 0 : (D - Bb) / (d[0] - b[0]) * h; return cr(A, Bb, C, D, t, k0, k1); };
  const L = (g) => g(b) + (g(c) - g(b)) * t;
  return { pos: [0, 1, 2].map(n => f(k => k[1][n])), tgt: [0, 1, 2].map(n => f(k => k[2][n])), tod: L(k => k[3]), door: L(k => k[4]) };
}
const tv = new T.Vector3();
export function applyIntro(p, mx, my) {
  const s = sample(p), port = camera.aspect < 0.8;
  camera.position.set(...s.pos); tv.set(...s.tgt);
  if (port && (p < 0.12 || p > 0.93)) { const k = p < 0.12 ? 1 - p / 0.12 : (p - 0.93) / 0.07; tv.x += (p < 0.12 ? 9 : 17) * k; tv.y += (p < 0.12 ? -8 : -14) * k; }
  camera.fov = port ? 66 : 46; camera.updateProjectionMatrix();
  const inside = p > 0.3 && p < 0.475; const a = inside ? 0.25 : 1.1; camera.position.x += mx * a; camera.position.y -= my * a * 0.5;
  camera.lookAt(tv); setTime(s.tod); setDoors(s.door);
  for (const id in F) { const h = hallOf(id); if (!h?.loaded) continue; const dy = Math.abs(camera.position.y - F[id] - 2), d = Math.hypot(dy, camera.position.z - 6); h.group.visible = id === 'maroon' ? p < 0.56 || p > 0.95 : p < 0.2 || d < 60 && dy < 34 || p > 0.95; h.small.visible = d < 13; h.dust.visible = inside && id === 'maroon'; for (const g in h.sides) h.sides[g].visible = true; }
}
// подписи этажей: диапазон прогресса, номер этажа, текст
export const MARKS = [
  { a: 0.12, b: 0.29, lv: '1', t: 'Вход', s: 'Двери откроются сами' },
  { a: 0.33, b: 0.465, lv: '1', id: 'maroon' },
  { a: 0.53, b: 0.635, lv: '3', id: 'sette' },
  { a: 0.69, b: 0.79, lv: '12', id: 'ember' },
  { a: 0.855, b: 0.93, lv: '21', id: 'city' },
];
const LV = [[0, 1], [6, 2], [12.2, 7], [46.4, 17], [61, 19], [80, 21]];
export const level = p => { const y = sample(p).pos[1]; if (p < 0.475) return 1; let i = 0; while (i < LV.length - 2 && LV[i + 1][0] < y) i++; const [a, b] = LV[i], [c, d] = LV[i + 1]; return Math.round(Math.min(21, b + (d - b) * Math.max(0, (y - a) / (c - a)))); };
