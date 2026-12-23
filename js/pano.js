// Круговая панорама без видеокарты: куб из шести граней считается по точкам. Обычно работает в отдельном потоке (Worker),
// поэтому страница не замирает; если потоки недоступны, lite.js вызывает draw() прямо на странице.
const G = 1024;
export function toPixels(bitmap, make) { // картинка 3072×2048 в массив точек
  const c = make(G * 3, G * 2), x = c.getContext('2d', { willReadFrequently: true, alpha: false }); x.drawImage(bitmap, 0, 0); return new Uint32Array(x.getImageData(0, 0, G * 3, G * 2).data.buffer);
}
const mix = (a, b, t) => { const s = 256 - t; return ((((a & 0xff00ff) * s + (b & 0xff00ff) * t) >>> 8) & 0xff00ff) | ((((a >>> 8) & 0xff00ff) * s + ((b >>> 8) & 0xff00ff) * t) & 0xff00ff00); };
// v: yaw, pitch, fov, w, h, n (доля вечера), fine (сглаживание между точками)
export function draw(out, eve, day, v) {
  const { w, h, fine } = v, f = h / 2 / Math.tan(v.fov * Math.PI / 360), cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch), t = day ? Math.round((1 - v.n) * 256) : 0, S = G * 3, H = G / 2, M = G - 1.001;
  for (let r = 0, i = 0; r < h; r++) {
    const b = (h / 2 - r - 0.5) / f, dy = b * cp - sp, z = -cp - b * sp, ay = Math.abs(dy); let a = (0.5 - w / 2) / f; const s = 1 / f;
    for (let c = 0; c < w; c++, a += s) {
      const dx = a * cy + z * sy, dz = z * cy - a * sy, ax = Math.abs(dx), az = Math.abs(dz); let x, y, o;
      if (ay >= ax && ay >= az) { x = dx / ay; if (dy > 0) { y = dz / ay; o = G * S + G; } else { y = -dz / ay; o = G * S + 2 * G; } }
      else if (az >= ax) { y = -dy / az; if (dz < 0) { x = dx / az; o = 0; } else { x = -dx / az; o = 2 * G; } }
      else { y = -dy / ax; if (dx > 0) { x = dz / ax; o = G; } else { x = -dz / ax; o = G * S; } }
      let u = (x + 1) * H, q = (y + 1) * H;
      if (!fine) { u = u > M ? G - 1 : u | 0; q = q > M ? G - 1 : q | 0; const k = o + q * S + u; out[i++] = t ? mix(eve[k], day[k], t) : eve[k]; continue; }
      u -= 0.5; q -= 0.5; if (u < 0) u = 0; else if (u > M - 1) u = M - 1; if (q < 0) q = 0; else if (q > M - 1) q = M - 1;
      const ui = u | 0, qi = q | 0, fu = (u - ui) * 256 | 0, fq = (q - qi) * 256 | 0, k = o + qi * S + ui; let p = mix(mix(eve[k], eve[k + 1], fu), mix(eve[k + S], eve[k + S + 1], fu), fq);
      if (t) p = mix(p, mix(mix(day[k], day[k + 1], fu), mix(day[k + S], day[k + S + 1], fu), fq), t); out[i++] = p;
    }
  }
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let eve = null, day = null, key = ''; const make = (w, h) => new OffscreenCanvas(w, h);
  const get = async u => { for (let i = 0; ; i++) { try { const r = await fetch(u); if (r.ok) return toPixels(await createImageBitmap(await r.blob()), make); if (i > 3 || (r.status < 500 && r.status !== 429)) throw new Error(u + ' ' + r.status); } catch (e) { if (i > 3) throw e; } await new Promise(q => setTimeout(q, 350 * 2 ** i)); } };
  self.onmessage = async ({ data: m }) => {
    if (m.load) { const k = key = m.load; try { const e = await get(m.eve); if (key !== k) return; eve = e; day = null; postMessage({ ready: k }); if (m.day) { const d = await get(m.day); if (key === k) { day = d; postMessage({ day: k }); } } } catch (e) { postMessage({ fail: k, why: String(e) }); } return; }
    if (!eve) { postMessage({ skip: 1 }); return; }
    const t = performance.now(), a = new Uint32Array(m.buf || m.v.w * m.v.h * 4 >> 2); draw(a, eve, day && m.v.n < 0.996 ? day : null, m.v); postMessage({ buf: a.buffer, v: m.v, ms: performance.now() - t }, [a.buffer]);
  };
}
