import { createRequire } from 'module'; import fs from 'fs'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [,, job, lim] = process.argv; const [kind, arg] = job.split(':'); const L = +(lim || 1e9);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const pano = kind === 'pano'; const vw = pano ? 896 : 1120, vh = pano ? 896 : 630;
const p = await b.newPage({ viewport: { width: vw, height: vh } }); await p.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 16 }));
p.on('pageerror', e => console.log('PE', e.message));
await p.goto('http://localhost:8822/?gl' + (kind === 'fly' ? '' : '#' + arg)); await p.waitForFunction(k => document.querySelector('#load').classList.contains('off') && (k === 'fly' ? TV.halls() : TV.S.id && TV.S.mode), kind, { timeout: 120000 });
await p.waitForTimeout(2500);
await p.evaluate(async () => { window.requestAnimationFrame = () => 0; const E = window.E = await import('/js/engine.js'); window.I = await import('/js/intro.js'); window.shot = q => { E.U.uT.value = 3; E.render(.016); return E.renderer.domElement.toDataURL('image/webp', q).split(',')[1]; }; });
const T0 = Date.now(), save = (n, s) => fs.writeFileSync('lite/' + n + '.webp', Buffer.from(s, 'base64')); let c = 0;
if (kind === 'fly') { const [i, n] = arg.split('/').map(Number); for (let k = i; k < 300 && c < L; k += n) { save('fly_' + k, await p.evaluate(k => { E.camera.aspect = 1120 / 630; I.applyIntro(k / 299, 0, 0); return shot(.62); }, k)); c++; } }
if (kind === 'orb') { const meta = await p.evaluate(() => { for (let i = 0; i < 40; i++) TV.H.update(.1); const v = E.camera.position.clone().sub(TV.H.orb().target); window.R0 = [v.x, v.y, v.z]; const t = TV.H.orb().target; return { v: R0, t: [t.x, t.y, t.z], fov: E.camera.fov }; }); fs.writeFileSync(`lite/orb_${arg}.json`, JSON.stringify(meta));
  for (const [m, t] of [['e', .8], ['d', .08]]) for (let k = 0; k < 60 && c < L; k++) { save(`orb_${arg}_${m}${k}`, await p.evaluate(([k, t]) => { const a = k * Math.PI / 30, [x, y, z] = R0, o = TV.H.orb().target; TV.H.time(t); E.camera.position.set(o.x + x * Math.cos(a) + z * Math.sin(a), o.y + y, o.z - x * Math.sin(a) + z * Math.cos(a)); TV.H.update(.001); return shot(.66); }, [k, t])); c++; } }
if (pano) {
  const pts = await p.evaluate(() => { const H = TV.H, S = TV.S, J = S.h.J, out = []; E.grade.uniforms.k.value = 0; E.bloom.enabled = false;
    for (const t of J.tables) { S.table = t; H.mode('walk'); for (let i = 0; i < 40; i++) H.update(.1); H.sit(0); for (let i = 0; i < 40; i++) H.update(.1); const c = E.camera; out.push({ n: 's_' + t.id, p: c.position.toArray() }); }
    S.table = null; H.mode('walk'); const free = (x, y) => !H.hit(x, y, .42), W = [[J.cam.eye[0], J.cam.eye[1]]], C = []; const sz = J.terr ? -11.5 : S.id === 'city' ? -8.6 : -6.8;
    for (let x = -10.6; x <= 10.6; x += .4) for (let y = sz; y <= 6.6; y += .4) if (free(x, y)) C.push([x, y]);
    while (W.length < (J.terr ? 9 : 7)) { let b = null, bd = 0; for (const q of C) { const d = Math.min(...W.map(w => Math.hypot(w[0] - q[0], w[1] - q[1]))) - 0.12 * Math.hypot(q[0], q[1] + (J.terr ? 2 : 0)); if (d > bd) { bd = d; b = q; } } if (!b) break; W.push(b); }
    W.forEach((w, i) => out.push({ n: 'w_' + i, p: [w[0], S.h.y + 1.62, -w[1]] })); return out; });
  fs.writeFileSync(`lite/pano_${arg}.json`, JSON.stringify(pts));
  for (const q of pts) for (const [m, t] of q.n[0] === 'w' ? [['e', .8], ['d', .08]] : [['e', .8]]) { if (c >= L) break; save(`p_${arg}_${q.n}_${m}`, await p.evaluate(async ([q, t]) => { const S = TV.S, h = S.h; TV.H.time(t); (await import('/js/world.js')).world.visible = true; (await import('/js/world.js')).tower.visible = true; E.scene.background = null; for (const g in h.sides) h.sides[g].visible = true; h.dust.visible = false; h.small.visible = true;
      const c = E.camera, A = document.createElement('canvas'); A.width = 896 * 3; A.height = 896 * 2; const x = A.getContext('2d'); c.aspect = 1; c.fov = 90; c.position.set(...q.p); c.updateProjectionMatrix(); E.U.uT.value = 3;
      [[0, 0], [0, -Math.PI / 2], [0, Math.PI], [0, Math.PI / 2], [Math.PI / 2, 0], [-Math.PI / 2, 0]].forEach(([a, y], i) => { c.quaternion.setFromEuler(new E.T.Euler(a, y, 0, 'YXZ')); E.render(.016); x.drawImage(E.renderer.domElement, (i % 3) * 896, (i / 3 | 0) * 896, 896, 896); }); return A.toDataURL('image/webp', .68).split(',')[1]; }, [q, t])); c++; }
}
console.log(job, c, ((Date.now() - T0) / Math.max(1, c)).toFixed(0) + 'ms each'); await b.close();
