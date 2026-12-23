import { initRenderer, resize, render, loadBase, loadHall, probe, detail, pace, captureCalm, progress, U, touch, camera, hallOf } from './engine.js?v=12231106';
import { buildWorld } from './world.js?v=12231106';
import { applyIntro, MARKS, level } from './intro.js?v=12231106';
import * as H3 from './hall.js?v=12231106';
import { R, ORDER, MENU, CREDITS } from './data.js?v=12231106';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], S = H3.S;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), sum = n => n.toLocaleString('ru-RU').replace(/,/g, '\u00a0') + '\u00a0сум', clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('tv3d-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('tv3d-' + k, JSON.stringify(v)); } catch { /* хранилище недоступно */ } } };
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
let H = H3, lite = null; // lite: запасной режим без WebGL
document.body.classList.toggle('touch', touch);

// ---------- страница
$('#marks').innerHTML = MARKS.map(k => k.id ? `<div class="mk"><h2>${R[k.id].name}</h2><p>${R[k.id].line}</p><button class="btn main" data-go="${k.id}">Войти в зал</button></div>` : `<div class="mk"><h2>${k.t}</h2><p>${k.s}</p></div>`).join('');
$('#lift').innerHTML = [...ORDER].reverse().map(id => `<button data-go="${id}"><b>${R[id].level}</b><div><span>${R[id].name}</span><small>${R[id].kitchen}</small></div><em>Войти</em></button>`).join('');
$('#halls').innerHTML = ORDER.map(id => { const r = R[id]; return `<article class="hl" id="r-${id}"><img src="./img/${id}${r.hero}.jpg" alt="Зал ресторана ${r.name}" loading="lazy"><div class="in"><div><h2>${r.name}</h2><p>${r.line}</p></div><div><p style="margin-bottom:16px">${r.text}</p><dl><dt>Где</dt><dd>${r.place}</dd><dt>Кухня</dt><dd>${r.kitchen}</dd></dl><div class="row"><button class="btn main" data-go="${id}">Войти в 3D-зал</button><button class="btn" data-menu="${id}">Меню</button></div></div><div class="strip">${Array.from({ length: r.photos }, (_, i) => `<button data-ph="${id},${i}" aria-label="Открыть фото ${i + 1}"><img src="./img/${id}${i}.jpg" alt="" loading="lazy"></button>`).join('')}</div></div></article>`; }).join('');
$('#credits').textContent = CREDITS + ' 3D-залы собраны по фотографиям, людей в них нет.';

// ---------- меню и предзаказ
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, dishes = n => `${n} ${plural(n, 'блюдо', 'блюда', 'блюд')}`, norm = s => s.toLowerCase().replace(/ё/g, 'е');
const cart = store.get('cart', {}); let mrest = 'maroon';
const cartOf = id => (cart[id] ||= {}), flat = id => MENU[id].flatMap(c => c[2]);
const cartSum = id => Object.entries(cartOf(id)).reduce((a, [n, k]) => { const d = flat(id).find(x => x.n === n); return [a[0] + k, a[1] + (d ? d.p * k : 0)]; }, [0, 0]);
const qty = (id, n) => { const k = cartOf(id)[n] || 0; return `<div class="qty" data-r="${id}" data-n="${esc(n)}">${k ? `<button data-q="-1" aria-label="Убрать ${esc(n)}">−</button><span>${k}</span>` : ''}<button data-q="1" aria-label="Добавить ${esc(n)}">+</button></div>`; };
const menuHtml = (id, s = '') => { s = norm(s.trim()); const o = MENU[id].map(([t, ph, l]) => { const f = l.filter(d => !s || norm(d.n + ' ' + d.d).includes(s)); return f.length ? `<div class="cat"><figure><img src="./img/f_${ph}.jpg" alt="${t}" loading="lazy"></figure><div><h3>${t}</h3>${f.map(d => `<div class="di"><div><b>${d.n}</b><p>${d.d}</p></div><em>${sum(d.p)}</em>${qty(id, d.n)}</div>`).join('')}</div></div>` : ''; }).join(''); return o || '<p style="padding:30px 0">Ничего не нашлось. Попробуйте другое слово.</p>'; };
const drawCt = () => $$('.ct').forEach(e => { const id = e.dataset.c, [n, s] = cartSum(id); e.hidden = !n; e.innerHTML = n ? `<span role="status">${dishes(n)} на <b>${sum(s)}</b></span>${e.closest('#drawer') ? '<button class="btn main sm" data-done>Готово</button>' : `<button class="btn main sm" data-go="${id}">Выбрать стол</button>`}` : ''; });
const menuBox = (id, el) => { el.innerHTML = `<div class="mt"><input type="search" id="${el.id}-q" placeholder="Найти блюдо" aria-label="Найти блюдо"></div><p class="demo">${flat(id).length} ${plural(flat(id).length, 'позиция', 'позиции', 'позиций')}. Меню и цены придуманы для демо. Плюс добавляет блюдо к брони.</p><div class="ml">${menuHtml(id)}</div><div class="ct" data-c="${id}"></div>`; drawCt(); el.querySelector('input').oninput = e => { el.querySelector('.ml').innerHTML = menuHtml(id, e.target.value); }; };
function drawMenu() { $('#mr').innerHTML = ORDER.map(id => `<button data-mr="${id}" aria-pressed="${id === mrest}">${R[id].short}</button>`).join(''); menuBox(mrest, $('#mroot')); }
drawMenu();

// ---------- дата, время, занятость (условная, но постоянная для выбранного часа)
const DN = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'], days = Array.from({ length: 10 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return { k: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, t: i === 0 ? 'Сегодня' : i === 1 ? 'Завтра' : `${DN[d.getDay()]} ${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')}` }; });
$('#fd').innerHTML = days.map((d, i) => `<option value="${i}" ${i === 1 ? 'selected' : ''}>${d.t}</option>`).join('');
const fillTime = () => { // на сегодня показываем только часы, которые ещё не прошли
  const [a, b] = R[S.id].open, v = $('#ft').value || '19:00', now = new Date().getHours(), all = Array.from({ length: b - a - 1 }, (_, i) => a + i), left = all.filter(h => h > now), fd = $('#fd');
  fd.options[0].disabled = !left.length; if (!left.length && fd.value === '0') fd.value = '1';
  $('#ft').innerHTML = (fd.value === '0' ? left : all).map(h => `<option ${`${h}:00` === v ? 'selected' : ''}>${h}:00</option>`).join(''); };
let books = store.get('books', []);
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
const slot = () => days[+$('#fd').value].k + ' ' + $('#ft').value;
const mine = t => books.some(b => b.r === S.id && b.t === t.id && b.slot === slot()), busy = t => mine(t) || hash(S.id + t.id + slot()) < 0.3;
const guests = () => +$('#fg').value, fits = t => t.seats >= guests();
S.filter = t => fits(t) && !busy(t);
const paint = () => { H.paint(t => busy(t) ? 'busy' : fits(t) ? '' : 'few'); card(); if (S.h && meEl) paintPlan(); };
['fd', 'ft', 'fg'].forEach(i => { $('#' + i).onchange = () => { if (i === 'fd') fillTime(); paint(); }; });

// ---------- карточка стола
let form = false;
function card() {
  const t = S.table, c = $('#card'); c.hidden = !t || !S.id; document.body.classList.toggle('carded', !c.hidden); if (!t) return; const b = busy(t), f = fits(t), [n, s] = cartSum(S.id), seat = S.mode === 'seat';
  c.innerHTML = `<div class="ch"><h3>Стол ${t.id}</h3><button class="ib" data-a="prev" aria-label="Предыдущий свободный стол"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button class="ib" data-a="next" aria-label="Следующий свободный стол"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button><button class="ib" data-a="close" aria-label="Закрыть"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><p>${t.zone}, до ${t.seats} ${plural(t.seats, 'гостя', 'гостей', 'гостей')}. ${t.note}.</p><p class="st ${(b || !f) && !mine(t) ? 'no' : ''}">${mine(t) ? `Ваша бронь на ${$('#ft').value}` : b ? `Занят на ${$('#ft').value}` : f ? `Свободен на ${$('#ft').value}` : `Мало мест для ${guests()} гостей`}</p>` +
    (form && !b && f ? `<form id="bf"><div class="flds"><label class="fld">Имя<input id="b-name" required pattern=".*\\S.*" maxlength="40" autocomplete="given-name"></label><label class="fld">Телефон<input id="b-tel" type="tel" required pattern="[0-9+ \\(\\)\\-]{7,20}" title="Только цифры, от 7 знаков" placeholder="+998" autocomplete="tel"></label></div><div class="sum"><div><span>${days[+$('#fd').value].t}, ${$('#ft').value}</span><span>${guests()} ${plural(guests(), 'гость', 'гостя', 'гостей')}</span></div>${n ? `<div><span>Предзаказ, ${dishes(n)}</span><span>${sum(s)}</span></div>` : ''}</div><p class="demo">Демо: бронь не уйдёт в ресторан.</p><div class="pair wide"><button type="button" class="btn" data-a="noform">Назад</button><button class="btn main">Подтвердить</button></div></form>`
      : `<div class="acts ${seat ? 'seat' : ''}">${seat ? '<button class="btn" data-a="ps">Другое место</button><button class="btn" data-a="stand">Встать</button>' : '<button class="btn" data-a="sit">Сесть за стол</button>'}${mine(t) ? '<button class="btn main" data-a="books">Мои брони</button>' : `<button class="btn main" data-a="book" ${b || !f ? 'disabled' : ''}>Забронировать</button>`}<button class="btn pre" data-a="menu">${n ? `${dishes(n)} на ${sum(s)}` : 'Добавить блюда'}</button></div>`);
  const bf = $('#bf'); if (bf) { const me = store.get('me', {}); $('#b-name').value = me.n || ''; $('#b-tel').value = me.p || ''; bf.onsubmit = e => { e.preventDefault(); const me2 = { n: $('#b-name').value.trim(), p: $('#b-tel').value.trim() }; store.set('me', me2);
    const bk = { id: 'TV-' + String(Date.now() % 1e5).padStart(5, '0'), r: S.id, t: t.id, z: t.zone, slot: slot(), day: days[+$('#fd').value].t, dk: days[+$('#fd').value].k, time: $('#ft').value, g: guests(), name: me2.n, items: { ...cartOf(S.id) }, sum: s }; books.unshift(bk); store.set('books', books); cart[S.id] = {}; store.set('cart', cart); form = false; H.paint(t => busy(t) ? 'busy' : fits(t) ? '' : 'few'); drawBooks(); drawMenu();
    c.innerHTML = `<div class="ch"><h3 tabindex="-1">Стол ваш</h3><button class="ib" data-a="close" aria-label="Закрыть"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><p>${R[bk.r].name}, стол ${bk.t}. ${bk.day}, ${bk.time}, ${bk.g} ${plural(bk.g, 'гость', 'гостя', 'гостей')}.</p><div class="sum"><div><span>Номер брони</span><span>${bk.id}</span></div>${s ? `<div><span>Предзаказ</span><span>${sum(s)}</span></div>` : ''}</div><p class="demo">Это демо: бронь сохранена только в вашем браузере, в ресторан она не отправлена.</p><div class="pair wide"><button class="btn" data-a="books">Мои брони</button><button class="btn main" data-a="close">Остаться в зале</button></div>`; c.scrollTop = 0; $('#card h3').focus({ preventScroll: true }); }; }
}
$('#card').onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; ({ close() { form = false; if (S.mode === 'seat') H.mode('walk'); S.table = null; paint(); }, sit() { H.sit(0); }, ps() { H.sit(S.seat + 1); }, stand() { H.mode('walk'); card(); }, book() { form = true; card(); if (!touch) $('#b-name')?.focus({ preventScroll: true }); }, books() { location.hash = 'bookings'; }, noform() { form = false; card(); }, menu() { drawer('menu'); }, prev() { H.step(-1); }, next() { H.step(1); } })[a]?.(); if (document.activeElement === document.body) $(`#card [data-a=${a}]`)?.focus({ preventScroll: true }); };
function drawBooks() { $('#bcount').textContent = books.length || ''; $('#blist').innerHTML = books.length ? books.map((b, i) => `<div class="bk"><time>${esc(b.time)}</time><div><h3>${R[b.r].name}, стол ${esc(b.t)}</h3><p>${esc(b.dk.split('-').reverse().map(x => x.padStart(2, '0')).join('.'))}, ${b.g} ${plural(b.g, 'гость', 'гостя', 'гостей')}, ${esc(b.name)}. Номер ${b.id}${b.sum ? `. Предзаказ: ${dishes(Object.values(b.items).reduce((a, k) => a + k, 0))} на ${sum(b.sum)}` : ''}</p></div><button class="btn sm" data-del="${i}">Отменить</button></div>`).join('') : '<p>Пока пусто. Войдите в зал и выберите стол, тогда бронь появится здесь.</p>'; }
drawBooks();

// ---------- шторка и просмотр фото
let opener = null;
function drawer(k) { opener = document.activeElement; const d = $('#drawer'), b = $('#dbody'); d.hidden = false; b.scrollTop = 0; b.innerHTML = `<h2>${k === 'menu' ? 'Меню' : 'Фото'} ${R[S.id].short}</h2><div id="dm"></div>`; if (k === 'menu') menuBox(S.id, $('#dm')); else $('#dm').innerHTML = `<div class="ph">${Array.from({ length: R[S.id].photos }, (_, i) => `<img src="./img/${S.id}${i}.jpg" alt="Зал ${R[S.id].name}" loading="lazy">`).join('')}</div>`; $('#dclose').focus({ preventScroll: true }); }
const closeDrawer = () => { $('#drawer').hidden = true; card(); drawMenu(); (opener?.isConnected && opener !== document.body ? opener : $('#card [data-a=menu]') || $('#omenu')).focus({ preventScroll: true }); };
$('#hall').addEventListener('keydown', e => { if (e.key === 'Escape' && e.target.tagName === 'INPUT') { e.target.blur(); if (!$('#drawer').hidden) closeDrawer(); else if (form) { form = false; card(); } } }); $('#dclose').onclick = closeDrawer; $('#omenu').onclick = () => drawer('menu'); $('#ophoto').onclick = () => drawer('photo');
let vw = null, vfrom = null; const vclose = () => { vw.remove(); vw = null; vfrom?.focus?.({ preventScroll: true }); };
function viewer(id, i) { if (!vw) vfrom = document.activeElement; vw?.remove(); const n = R[id].photos; i = (i + n) % n; vw = document.createElement('div'); vw.id = 'view'; vw.tabIndex = -1; vw.setAttribute('role', 'dialog'); vw.setAttribute('aria-label', 'Просмотр фото'); vw.innerHTML = `<img src="./img/${id}${i}.jpg" alt="${R[id].name}, фото ${i + 1}"><button class="ib c" aria-label="Закрыть"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><button class="ib l" aria-label="Предыдущее"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button class="ib r" aria-label="Следующее"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>`; document.body.append(vw); vw.focus(); vw.onclick = e => { if (e.target.closest('.l')) viewer(id, i - 1); else if (e.target.closest('.r')) viewer(id, i + 1); else vclose(); }; vw.onkeydown = e => { if (e.key === 'ArrowLeft') viewer(id, i - 1); if (e.key === 'ArrowRight') viewer(id, i + 1); if (e.key === 'Escape') vclose(); }; }

document.addEventListener('click', e => {
  const t = e.target.closest('[data-go],[data-menu],[data-ph],[data-mr],[data-q],[data-del],[data-sw],[data-done]'); if (!t) return; const d = t.dataset;
  if (d.go || d.sw) location.hash = d.go || d.sw;
  if ('done' in d) closeDrawer();
  if (d.menu) { mrest = d.menu; drawMenu(); $('#menu').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); }
  if (d.mr) { mrest = d.mr; drawMenu(); }
  if (d.ph) { const [a, b] = d.ph.split(','); viewer(a, +b); }
  if (d.q) { const w = t.closest('.qty'), c = cartOf(w.dataset.r), n = w.dataset.n; c[n] = (c[n] || 0) + +d.q; if (c[n] <= 0) delete c[n]; store.set('cart', cart); const p = w.parentNode; w.outerHTML = qty(w.dataset.r, n); (p.querySelector(`[data-q="${d.q}"]`) || p.querySelector('[data-q]')).focus({ preventScroll: true }); drawCt(); if (S.id) card(); }
  if (d.del) { books.splice(+d.del, 1); store.set('books', books); drawBooks(); ($('#blist [data-del]') || $('#bookings h2')).focus?.({ preventScroll: true }); }
});

// ---------- зал
const TIPS = { orbit: touch ? 'Крутите пальцем, двумя приближайте и двигайте. Нажмите на стол' : 'Крутите мышью, колесо приближает. Нажмите на стол', walk: touch ? 'Смотрите пальцем, идите джойстиком или нажмите на пол' : 'Смотрите мышью, идите WASD, стрелками или кликом по полу', seat: 'Осмотритесь: так зал видно с этого места' };
let tipT; const tip = t => { const e = $('#tip'); e.textContent = t; e.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => e.classList.remove('on'), 5200); };
const hooks = {
  mode(m) { $$('.modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); document.body.classList.toggle('walk', m === 'walk'); tip(TIPS[m]); card(); },
  table() { form = false; $('#tip').classList.remove('on'); paint(); }, seat() { card(); }, pins() { paint(); }, time(t) { $('#tod').value = t * 100; },
  esc() { if (!$('#drawer').hidden) closeDrawer(); else if (S.mode === 'seat') H.mode('walk'); else if (S.table) { S.table = null; paint(); } else location.hash = 'halls'; },
};
H3.setHooks(hooks);
$$('.modes button').forEach(b => { b.onclick = () => { const m = b.dataset.m; if (m === 'seat') { if (!S.table) { const a = S.h.J.tables.filter(S.filter); S.table = a.find(t => t.view) || a[0] || S.h.J.tables[0]; } H.sit(0); paint(); } else H.mode(m); }; });
$('#tod').oninput = e => H.time(e.target.value / 100); $('#tod').onpointerup = e => e.target.blur(); $('#zi').onclick = () => H.zoom(-8); $('#zo').onclick = () => H.zoom(8); $('#back').onclick = () => { location.hash = 'halls'; };
const st = $('#stick'), kn = st.firstElementChild; const mv = e => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - 56) / 44, y = (e.clientY - r.top - 56) / 44; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } kn.style.transform = `translate(${x * 34}px,${y * 34}px)`; H.setStick(x, y); };
st.onpointerdown = e => { st.setPointerCapture(e.pointerId); mv(e); }; st.onpointermove = e => { if (st.hasPointerCapture(e.pointerId)) mv(e); }; st.onpointerup = st.onpointercancel = () => { kn.style.transform = ''; H.setStick(0, 0); };

const dip = (v, ms) => $('#dip').animate([{ opacity: getComputedStyle($('#dip')).opacity }, { opacity: v }], { duration: ms, fill: 'forwards' }).finished;
let back = 0, routing = false;
async function route() {
  const id = location.hash.slice(1); if (routing || !ready) return;
  if (R[id]) {
    if (S.id === id) return; routing = true; stopPlay(); if (!S.id) back = scrollY; $('#dip').style.zIndex = 40; await dip(1, 350);
    if (!(lite ? lite.has(id) : hallOf(id)?.loaded)) { $('#load').classList.remove('off'); $('#loadt').textContent = 'Готовим зал ' + R[id].short; }
    try {
      document.body.classList.add('inhall'); $('#hall').hidden = false; const first = !S.id; await H.enter(id, first ? 0.8 : S.tod);
      $('#hn').textContent = R[id].name; $('#hp').textContent = R[id].place; $('#sw').innerHTML = ORDER.map(k => `<button data-sw="${k}" aria-pressed="${k === id}">${R[k].short}</button>`).join(''); $('#tod').value = S.tod * 100; fillTime(); drawPlan(); paint(); $('#drawer').hidden = true;
    } catch (err) { console.error(err); $('#load').classList.remove('off'); $('#loadt').textContent = `Зал ${R[id].short} не загрузился. Возвращаем к списку`; await new Promise(r => setTimeout(r, 2200)); H.leave(); $('#hall').hidden = true; document.body.classList.remove('inhall', 'walk', 'carded'); history.replaceState(null, '', '#halls'); scrollTo(0, back); }
    $('#load').classList.add('off'); routing = false; dip(0, 900);
  } else if (S.id) { stopTour(); routing = true; await dip(1, 300); H.leave(); $('#hall').hidden = true; document.body.classList.remove('inhall', 'walk', 'carded'); $('#card').hidden = true; if (id && id !== 'halls') $('#' + CSS.escape(id))?.scrollIntoView(); else scrollTo(0, back); routing = false; dip(0, 600); }
}
addEventListener('hashchange', route);

// ---------- план зала: столы, занятость, где вы стоите
const NS = 'http://www.w3.org/2000/svg', plan = $('#plan'); let meEl = null;
function drawPlan() {
  const J = S.h.J, s = J.terr ? 13 : S.id === 'city' ? 10.2 : 8, bow = S.id === 'city' ? `M-12-8H12V8Q0 12.4-12 8Z` : `M-12-8H12V8H-12Z`;
  plan.setAttribute('viewBox', `-12.6 -8.6 25.2 ${s + 9.2}`);
  plan.innerHTML = `<path class="fl" d="${bow}"/>${J.terr ? '<path class="fl t" d="M-12 8.2H12V13H-12Z"/>' : ''}` + J.block.filter(b => !J.tables.some(t => t.x > b[0] && t.x < b[2] && t.y > b[1] && t.y < b[3])).map(b => `<rect class="bl" x="${b[0]}" y="${-b[3]}" width="${b[2] - b[0]}" height="${b[3] - b[1]}" rx=".15"/>`).join('') +
    J.tables.map(t => { const r = t.size.length === 1, a = r ? t.size[0] : Math.abs(Math.cos(t.rot)) > 0.7 ? t.size[0] : t.size[1], b = r ? a : a === t.size[0] ? t.size[1] : t.size[0]; return `<g data-t="${t.id}"><circle class="ht" cx="${t.x}" cy="${-t.y}" r="1.15"/><rect class="tb" x="${t.x - a / 2 - 0.12}" y="${-t.y - b / 2 - 0.12}" width="${a + 0.24}" height="${b + 0.24}" rx="${r ? 9 : 0.18}"/></g>`; }).join('') + '<g id="mep"><path d="M0 0L-2-3.4A4 4 0 0 1 2-3.4Z"/><circle r=".5"/></g>';
  meEl = $('#mep'); paintPlan();
}
const paintPlan = () => { for (const g of plan.querySelectorAll('[data-t]')) { const t = S.h.J.tables.find(q => q.id === g.dataset.t); if (!t) continue; g.setAttribute('class', busy(t) ? 'busy' : fits(t) ? '' : 'few'); g.classList.toggle('on', t === S.table); } };
const movePlan = () => { const m = H.me(); if (!meEl) return; meEl.style.display = m ? '' : 'none'; if (m) meEl.setAttribute('transform', `translate(${m.x.toFixed(2)} ${(-m.y).toFixed(2)}) rotate(${(-m.a * 57.2958).toFixed(1)})`); };
plan.onclick = e => { const g = e.target.closest('[data-t]'); if (g) { H.select(S.h.J.tables.find(t => t.id === g.dataset.t)); return; } const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(plan.getScreenCTM().inverse()); H.walkTo(q.x, -q.y); };
$('#oplan').onclick = () => { const o = document.body.classList.toggle('noplan'); $('#oplan').setAttribute('aria-pressed', !o); };
if (innerWidth < 1100) document.body.classList.add('noplan'); $('#oplan').setAttribute('aria-pressed', innerWidth >= 1100);

// ---------- экскурсия: камера сама показывает зал и переходит в следующий
let tour = null;
const stopTour = () => { if (!tour) return; tour.stop = true; tour = null; $('#tour').setAttribute('aria-pressed', false); $('#tour').textContent = 'Экскурсия'; };
async function runTour() {
  const me = tour = { spin: 0 }, rest = ms => new Promise(r => setTimeout(r, ms)), hold = async (ms, spin) => { me.spin = spin; await rest(ms); me.spin = 0; }; $('#tour').setAttribute('aria-pressed', true); $('#tour').textContent = 'Стоп';
  for (let i = 0; i < ORDER.length && !me.stop; i++) {
    const id = S.id, T = S.h.J.tables; S.table = null; paint(); if (S.mode !== 'orbit') H.mode('orbit'); await rest(2300); if (me.stop) return; await hold(7000, 0.2); if (me.stop) return;
    H.mode('walk'); await rest(2000); if (me.stop) return; await hold(4500, -0.16); if (me.stop) return;
    for (const [x, y] of [[-3, -5], [6, -4.6]]) { H.walkTo(x, y); await rest(2700); if (me.stop) return; await hold(3800, 0.2); if (me.stop) return; }
    const t = T.find(q => q.view && S.filter(q)) || T[0]; S.table = t; H.sit(0); paint(); await rest(2000); if (me.stop) return; await hold(5500, 0.12); if (me.stop) return;
    S.table = null; paint(); if (i < ORDER.length - 1) { me.go = true; location.hash = ORDER[(ORDER.indexOf(id) + 1) % ORDER.length]; for (let k = 0; k < 300 && (S.id === id || !S.mode || routing); k++) { await rest(100); if (me.stop) return; } me.go = false; }
  }
  if (!me.stop) { H.mode('orbit'); tip('Экскурсия закончена. Нажмите на любой стол'); } stopTour();
}
$('#tour').onclick = () => { if (tour) stopTour(); else runTour(); };
for (const k of ['pointerdown', 'wheel', 'keydown']) addEventListener(k, e => { if (tour && !e.target.closest?.('#tour')) stopTour(); }, { passive: true, capture: true });

// ---------- полёт
let P = 0, playing = null, mx = 0, my = 0, smx = 0, smy = 0, ready = false, t0 = 0;
const introLen = () => $('#start').offsetHeight - innerHeight, stopPlay = () => { playing = null; };
$('#play').onclick = () => { playing = { from: scrollY, t: 0 }; }; ['wheel', 'touchstart', 'keydown'].forEach(k => addEventListener(k, stopPlay, { passive: true }));
$('#skip').onclick = () => { stopPlay(); scrollTo({ top: introLen(), behavior: 'instant' }); P = 0.97; };
addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
const mks = $$('.mk'), sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
function introUi(p, k0) {
  const h = $('#hero'), o = (1 - sm(0.015, 0.075, p)) * k0; h.style.opacity = o; h.style.visibility = o < 0.02 ? 'hidden' : ''; h.style.transform = `translateY(${(1 - k0) * 30 - p * 260}px)`; $('#hint').style.opacity = o; const fin = sm(0.94, 0.985, p);
  $('.stage').style.setProperty('--sh', Math.max(o * 0.95, fin * 0.9, Math.max(...MARKS.map(m => sm(m.a, m.a + 0.02, p) * (1 - sm(m.b - 0.02, m.b, p)))) * 0.7));
  MARKS.forEach((m, i) => { const v = sm(m.a, m.a + 0.025, p) * (1 - sm(m.b - 0.02, m.b, p)); mks[i].style.opacity = v; mks[i].style.visibility = v < 0.02 ? 'hidden' : ''; mks[i].classList.toggle('on', v > 0.5); mks[i].style.transform = `translateY(${(1 - v) * 24}px)`; });
  const f = sm(0.31, 0.35, p) * (1 - sm(0.93, 0.95, p)); $('#floor').style.opacity = f; const mm = MARKS.find(m => m.id && p > m.a - 0.01 && p < m.b); $('#lv').textContent = mm ? R[mm.id].level : level(p);
  const c = sm(0.08, 0.13, p) * (1 - sm(0.95, 0.98, p)); $('#clock').style.opacity = c; const mins = 17 * 60 + 10 + p * 250; $('#ck').textContent = `${Math.floor(mins / 60)}:${String(Math.floor(mins % 60 / 5) * 5).padStart(2, '0')}`; $('#clock').style.setProperty('--t', p * 100 + '%');
  $('#finale').style.opacity = fin; $('#finale').classList.toggle('on', fin > 0.4); $('#skip').classList.toggle('on', p > 0.09 && p < 0.93);
  if (!routing) $('#dip').style.opacity = 1 - sm(0.004, 0.022, Math.abs(p - 0.475));
}
let last = 0;
let gl3; const draw = (dt, ms) => { // слишком медленное 3D тоже уводит в запасной режим
  if (lite) { lite.render(); return; } if (gone) return; if (gl3 ||= $('#gl').getContext('webgl2'), gl3?.isContextLost()) return toLite('контекст потерян');
  const bad = render(dt, /[?&](gl|t)\b/.test(location.search) ? 0 : ms); if (bad) toLite('меньше 22 кадров в секунду');
};
function frame(t) {
  requestAnimationFrame(frame); const ms = t - last, dt = Math.min(0.1, ms / 1000 || 0.016); last = t; if (!ready || document.hidden) return; U.uT.value += dt;
  if (S.id) { if (tour?.spin) H.turn(tour.spin * dt); H.update(dt); movePlan(); draw(dt, routing ? 0 : ms); return; } if (routing) return;
  const L = introLen(); if (playing) { playing.t += dt; const a = playing.from / L, p = Math.min(1, a + playing.t / 30); scrollTo({ top: p * L, behavior: 'instant' }); if (p >= 1) playing = null; }
  const tp = clamp(scrollY / L, 0, 1); $('#top').classList.toggle('solid', scrollY > L + innerHeight * 0.5); if (scrollY > L + innerHeight) return;
  P += (tp - P) * (1 - Math.exp(-dt * 6)); if (Math.abs(tp - P) > 0.25) P = tp; smx += (mx - smx) * 0.05; smy += (my - smy) * 0.05; t0 = Math.min(1, t0 + dt / 2.6);
  const k = 1 - Math.pow(1 - t0, 3); applyIntro(P, touch ? 0 : smx, touch ? 0 : smy); if (k < 1) { camera.position.y += (1 - k) * 34; camera.position.z += (1 - k) * 46; } introUi(P, sm(0.35, 1, t0)); lite?.setP(P); draw(dt, ms);
}
addEventListener('resize', () => ready && !lite && resize());
async function bootLite() {
  const L = await import('./lite.js?v=12231106'); L.init($('#gl'), $('#pins')); L.setHooks(hooks); $('#bar').style.width = '40%';
  TIPS.orbit = touch ? 'Крутите пальцем, двумя приближайте. Нажмите на стол' : 'Крутите мышью, колесо приближает. Нажмите на стол'; TIPS.walk = 'Смотрите вокруг и нажимайте на круги на полу, чтобы идти';
  await L.loadFly(v => { $('#bar').style.width = 40 + v * 60 + '%'; }); lite = H = L; const n = document.createElement('p'); n.id = 'nogl'; n.innerHTML = '<b>Видеокарта не справилась с 3D, поэтому вы видите готовые кадры.</b> Залы, столы и меню работают как обычно. <a href="?3d">Попробовать 3D ещё раз</a>'; $('#body').prepend(n);
  ready = true; $('#load').classList.add('off'); requestAnimationFrame(frame); const id = location.hash.slice(1); if (R[id]) route(); else if (id && id !== 'start') $('#' + CSS.escape(id))?.scrollIntoView(); const at = store.get('at', 0); if (at) { store.set('at', 0); if (!R[id]) scrollTo({ top: at, behavior: 'instant' }); }
}
// видеокарта не справилась посреди работы: перезапускаем сайт в запасном режиме на том же месте
let gone = false;
function toLite(why) {
  if (gone || lite) return; gone = true; console.warn('Запасной режим:', why); store.set('nogl', Date.now()); store.set('at', scrollY); $('#gl').style.visibility = 'hidden'; $('#load').classList.remove('off'); $('#loadt').textContent = 'Включаем режим без видеокарты';
  const u = new URL(location.href); u.search = '?lite'; location.replace(u);
}
async function boot() {
  try {
    const force = location.search; if (/[?&]3d/.test(force)) store.set('nogl', 0);
    let gl = !/[?&]lite/.test(force) && (/[?&](gl|t)\b/.test(force) || Date.now() - store.get('nogl', 0) > 3 * 864e5);
    $('#gl').addEventListener('webglcontextlost', e => { e.preventDefault(); toLite('потерян контекст WebGL'); });
    if (gl) try { const name = initRenderer($('#gl')); if (/swiftshader|llvmpipe|basic render/i.test(name) && !/[?&](gl|t)\b/.test(force)) gl = false; } catch (e) { console.warn(e.message); gl = false; }
    if (!gl) { try { await bootLite(); } catch (e) { console.error(e); $('#loadt').innerHTML = 'Браузер не включил 3D. Откройте <a href="https://saidakbar007.github.io/Restaurants/" target="_blank" rel="noopener" style="color:#ffb867">версию для любого компьютера</a>.'; } return; }
    progress.cb = v => { $('#bar').style.width = Math.round(v * 100) + '%'; };
    await document.fonts.load('40px Forum', 'TABLEVIEW').catch(() => {}); buildWorld(); applyIntro(0.03, 0, 0);
    if (!/[?&](gl|t)\b/.test(force) && !probe()) { store.set('nogl', Date.now()); try { await bootLite(); } catch (e) { console.error(e); $('#loadt').textContent = 'Не удалось загрузить сайт. Обновите страницу.'; } return; }
    H.init($('#gl'), $('#pins')); await loadBase();
    const id = location.hash.slice(1); await loadHall(R[id] ? id : 'maroon', (await import('./world.js?v=12231106')).FLOORS[R[id] ? id : 'maroon']);
    const { FLOORS, forShot } = await import('./world.js?v=12231106'), { captureEnv } = await import('./engine.js?v=12231106');  captureEnv(hallOf(R[id] ? id : 'maroon'), forShot); if (!R[id]) await detail('maroon'); pace.calm = true;
    ready = true; $('#load').classList.add('off'); requestAnimationFrame(frame); if (R[id]) route(); else if (id && id !== 'start') $('#' + CSS.escape(id))?.scrollIntoView();
    for (const k of ORDER) if (!hallOf(k)?.loaded) { await loadHall(k, FLOORS[k]); while (S.id || routing) await new Promise(r => setTimeout(r, 400)); await captureCalm(hallOf(k), forShot); }
    for (const k of ORDER) for (const m of ['day', 'lamp']) await fetch(`./data/${k}_${m}.jpg`, { priority: 'low' }).then(r => r.blob()).catch(() => {}); // чтобы вход в любой зал был быстрым
  } catch (e) { if (gone) return; console.error(e); $('#loadt').textContent = 'Не удалось загрузить сайт. Обновите страницу.'; }
}
boot();
window.TV = { get H() { return H; }, S, camera, halls: () => ORDER.every(k => hallOf(k)?.env), set(p) { P = p; t0 = 1; }, frame: dt => { U.uT.value += dt; if (S.id) H.update(dt); else { applyIntro(P, 0, 0); introUi(P, 1); } render(dt); } };
