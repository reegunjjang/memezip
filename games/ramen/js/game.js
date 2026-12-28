import { ITEMS, STAGES, ZONES, BOIL, SAY, rankOf, menuName } from './data.js?v=0c357962';
import { Shop } from './engine.js?v=0c357962';
import * as A from './art.js?v=0c357962';
import { sfx, unlock, setMuted, isMuted, suspend, resume, boiling, setMusic, musicTick } from './audio.js?v=0c357962';
import { makeCard } from './card.js?v=0c357962';

const $ = (id) => document.getElementById(id);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const won = (n) => n.toLocaleString('ko-KR') + '원';
const clamp = (a, x, b) => Math.max(a, Math.min(b, x));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const STAR = '<svg viewBox="0 0 24 24" class="CLS" aria-hidden="true"><path d="m12 2 3 6.700 7.200.800-5.400 4.900 1.500 7.200L12 18l-6.300 3.600 1.500-7.200L1.800 9.500 9 8.700z"/></svg>'.replace(/(\d\.\d)00/g, '$1');
const stars = (n) => [0, 1, 2].map((i) => STAR.replace('CLS', i < n ? 'on' : '')).join('');

/* ---------- 저장 ---------- */
const blank = () => ({ stars: Array(10).fill(0), best: Array(10).fill(0), bowls: 0, sales: 0, perfect: 0, burnt: 0, review: '아직 손님이 없어요' });
export const save = (() => {
  const s = blank();
  try {
    const p = JSON.parse(localStorage.getItem('ramen.save')) || {};
    for (const k of ['stars', 'best']) if (Array.isArray(p[k])) s[k] = s[k].map((_, i) => clamp(0, Math.floor(Number(p[k][i])) || 0, k === 'stars' ? 3 : 1e9));
    for (const k of ['bowls', 'sales', 'perfect', 'burnt']) if (Number.isFinite(p[k])) s[k] = Math.max(0, p[k]);
    if (typeof p.review === 'string') s.review = p.review.slice(0, 40);
  } catch {}
  return s;
})();
const store = () => { try { localStorage.setItem('ramen.save', JSON.stringify(save)); } catch {} };
const opened = () => { let i = 0; while (i < 9 && save.stars[i] > 0) i++; return i; };
const totalStars = () => save.stars.reduce((a, b) => a + b, 0);
const topStage = () => save.stars.reduce((a, s, i) => (s > 0 ? i : a), -1);

/* ---------- 상태 ---------- */
export const app = { phase: 'title', stage: opened(), shop: null, held: null };
const cv = $('view'), g = cv.getContext('2d'), bg = document.createElement('canvas');
let L = {}, clock = 0, last = 0, shake = 0, parts = [], flies = [], floats = [], says = [], potEls = [], serveEls = [], coachUntil = 0, runId = 0;

/* ---------- 배치 ---------- */
const UNLOCK = { egg: 2, pa: 3, cheese: 5, mandu: 7 };
const BURNER_AT = [0, 0, 3, 6];
function layout() {
  const root = $('app'), W = root.clientWidth, H = root.clientHeight; if (!W || !H) return;
  const wide = W / H > 0.95, short = H <= 500 && W >= 600; root.classList.toggle('wide', wide);
  $('shelf').style.setProperty('--ih', (short ? 44 : wide ? clamp(62, H * 0.115, 98) : clamp(50, H * 0.084, 76)).toFixed(0) + 'px');
  const top = $('hud').offsetHeight, bottom = H - $('shelf').offsetHeight, R = bottom - top, cw = Math.min(W, 1120), cx = (W - cw) / 2;
  const counterY = Math.round(top + R * (wide ? 0.47 : R < 480 ? 0.36 : 0.41)), stoveY = Math.round(counterY + clamp(12, R * 0.05, 30)), cols = wide ? 4 : 2, rows = wide ? 1 : 2;
  const cellW = cw / cols, cellH = (bottom - stoveY) / rows, sh = short || H < 620 ? 32 : W >= 900 && H >= 560 ? 44 : 38, gh = clamp(15, cellH * 0.115, 26);
  const r = Math.min(cellW * 0.355, (cellH - gh - 22 - sh) / (cellH < 135 ? 1.05 : 1.36));
  const cells = Array.from({ length: 4 }, (_, i) => { const x = cx + (i % cols) * cellW, y = stoveY + Math.floor(i / cols) * cellH, spare = Math.max(0, cellH - gh - 22 - sh - r * 1.62), gy = y + 13 + spare * 0.4, py = gy + gh + 7 + r * 0.44; return { x, y, w: cellW, h: cellH, px: x + cellW / 2, gy, py, sy: Math.min(y + cellH - sh - 6, py + r * 1.1 + 10) }; });
  const d = Math.min(devicePixelRatio || 1, 2);
  L = { W, H, top, bottom, counterY, stoveY, cx, cw, cells, r, gh, sh, d, wide };
  for (const c of [cv, bg]) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
  g.setTransform(d, 0, 0, d, 0, 0); drawBg(); placeButtons();
  $('coach').style.top = Math.round(counterY - 22) + 'px';
}
function drawBg() { const b = bg.getContext('2d'); b.setTransform(L.d, 0, 0, L.d, 0, 0); b.lineJoin = b.lineCap = 'round'; A.room(b, L, !!STAGES[app.stage].day);
  const n = STAGES[app.stage].burners;
  L.cells.forEach((c, i) => { if (i < n) return; const w = c.w - 22, h = Math.min(c.h - 16, L.r * 2.1), y = c.y + (c.h - h) / 2; A.box(b, c.px - w / 2, y, w, h, 14, '#7f8c8f', 3); A.box(b, c.px - w / 2 + 8, y + 7, w - 16, h - 14, 9, '#95a2a4', 2); A.item(b, 'lock', c.px, y + h * 0.38, Math.min(46, h * 0.4)); A.text(b, `${BURNER_AT[i] + 1}단계에 개통`, c.px, y + h * 0.76, clamp(12, h * 0.15, 20)); });
}
function placeButtons() {
  potEls.forEach((el, i) => { const c = L.cells[i], w = Math.min(c.w - 8, L.r * 2.9), s = serveEls[i], sw = Math.min(c.w - 22, 190); Object.assign(el.style, { left: c.px - w / 2 + 'px', top: c.y + 3 + 'px', width: w + 'px', height: c.sy - c.y - 6 + 'px' }); Object.assign(s.style, { left: c.px - sw / 2 + 'px', top: c.sy + 'px', width: sw + 'px' }); });
}
function seat(k) {
  const n = STAGES[app.stage].seats, sw = Math.min(L.cw / n, 270), z = L.counterY - L.top, x = L.W / 2 + (k - (n - 1) / 2) * sw, side = z < 190 && sw > 170;
  if (side) { const tw = Math.min(sw * 0.5, 118); return { x: x - tw / 2 + 4, s: z / 118, tx: Math.min(x + tw / 2 + 2, L.W - tw / 2 - 5), ty: L.top + 4, tw, th: Math.min(z - 12, tw * 0.8) }; }
  const tw = Math.min(sw - 6, z * 0.6, 170), th = tw * 0.76; return { x, s: Math.min((z - th * 0.95) / 96, sw / 92), tx: x, ty: L.top + 5, tw, th };
}

/* ---------- 재료 선반과 냄비 버튼 ---------- */
const shelfEls = {};
function buildShelf() {
  $('shelf').replaceChildren(...ITEMS.map(({ id, name, key }) => {
    const b = document.createElement('button'), c = document.createElement('canvas'), k = document.createElement('kbd'), s = document.createElement('span');
    b.type = 'button'; b.dataset.item = id; k.textContent = key; c.width = c.height = 128; s.textContent = name; b.append(c, s, k); shelfEls[id] = b;
    b.addEventListener('click', () => hold(id));
    // 누른 채 냄비까지 끌어다 넣을 수도 있습니다
    b.addEventListener('pointerdown', (e) => {
      if (b.disabled || app.phase !== 'play') return; hold(id);
      const sx = e.clientX, sy = e.clientY; let moved = false; const gh = $('ghost'), q = gh.getContext('2d'); q.clearRect(0, 0, 128, 128); A.item(q, id, 64, 64, 104);
      const move = (v) => { if (v.pointerId !== e.pointerId) return; if (!moved && Math.hypot(v.clientX - sx, v.clientY - sy) < 12) return; moved = true; const r = $('app').getBoundingClientRect(); gh.style.visibility = 'visible'; gh.style.transform = `translate(${v.clientX - r.left}px,${v.clientY - r.top}px)`; };
      const up = (v) => { if (v.pointerId !== e.pointerId) return; gh.style.visibility = 'hidden'; for (const [t, f] of [['pointermove', move], ['pointerup', up], ['pointercancel', up]]) removeEventListener(t, f); if (moved && v.type === 'pointerup') { const i = potEls.findIndex((p) => { const r = p.getBoundingClientRect(); return v.clientX > r.left && v.clientX < r.right && v.clientY > r.top && v.clientY < r.bottom; }); if (i >= 0) apply(i); } };
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
    return b;
  }));
}
function lockShelf() {
  for (const { id, name } of ITEMS) { const at = UNLOCK[id] || 0, off = app.stage < at, b = shelfEls[id], q = b.firstChild.getContext('2d'); b.disabled = off; q.clearRect(0, 0, 128, 128); A.item(q, off ? 'lock' : id, 64, 64, off ? 88 : 112); b.children[1].textContent = off ? `${at + 1}단계` : name; b.setAttribute('aria-label', off ? `${name}, ${at + 1}단계에 열림` : name); }
}
let before = null;
function hold(id) {
  if (app.phase !== 'play' || shelfEls[id].disabled) return;
  if (id === 'dump' && app.held !== 'dump') before = app.held;
  if (app.held !== id) sfx.pick();
  app.held = id; for (const k in shelfEls) { shelfEls[k].classList.toggle('held', k === id); shelfEls[k].setAttribute('aria-pressed', k === id); }
}
function drop() { app.held = null; for (const k in shelfEls) { shelfEls[k].classList.remove('held'); shelfEls[k].setAttribute('aria-pressed', false); } }
function buildPots() {
  const n = STAGES[app.stage].burners, press = (el, fn) => { el.addEventListener('pointerdown', (e) => { if (e.button === 0) fn(); }); el.addEventListener('click', (e) => { if (e.detail === 0) fn(); }); };
  potEls = []; serveEls = []; $('pots').replaceChildren();
  for (let i = 0; i < n; i++) {
    const p = document.createElement('button'), s = document.createElement('button'); p.type = s.type = 'button'; p.className = 'pot'; s.className = 'serve'; p.dataset.pot = s.dataset.serve = i; s.hidden = true;
    press(p, () => apply(i)); press(s, () => serve(i)); $('pots').append(p, s); potEls.push(p); serveEls.push(s);
  }
}

const NO = { full: '이미 물이 들어 있어요', needwater: '물부터 부으세요', needsoup: '스프 먼저! 면은 그다음', neednoodle: '토핑은 면을 넣은 다음에', twice: '그건 벌써 넣었어요', ruined: '탄 냄비예요. 버리기로 비우세요', already: '빈 냄비예요', nomatch: '이 조합을 시킨 손님이 없어요', nothing: '빈 냄비예요' };
function coach(text, ms = 1700, warn = false) { const c = $('coach'); if (c.textContent !== text) c.textContent = text; c.classList.toggle('warn', warn); c.classList.add('show'); coachUntil = clock + ms / 1000; }
function refuse(i, why) { sfx.no(); app.shop.pots[i].shake = 1; coach(NO[why] || '안 돼요', 1500, true); }
function apply(i) {
  if (app.phase !== 'play') return;
  if (!app.held) { coach('아래에서 재료를 먼저 고르세요', 1500, true); sfx.no(); return; }
  const no = app.shop.add(i, app.held); if (no) return refuse(i, no);
  if (app.held === 'dump') { if (before) hold(before); else drop(); }
}
function serve(i) { if (app.phase !== 'play') return; const no = app.shop.serve(i); if (no) refuse(i, no); }

/* ---------- 엔진에서 온 소식 ---------- */
const say = (k, text, ms = 2.1) => { says = says.filter((s) => s.k !== k); says.push({ k, text, until: clock + ms }); };
function burst(x, y, n, make) { for (let i = 0; i < n; i++) parts.push(make(i)); }
function on(type, e) {
  const c = e.i !== undefined ? L.cells[e.i] : null, st = e.k !== undefined ? seat(e.k) : null, cat = e.g && e.g.who === 'cat', fresh = (a) => { const b = a.filter((t) => !says.some((v) => v.text === t && v.until > clock)); return pick(b.length ? b : a); }, line = (l) => fresh(cat ? SAY.cat[l] || SAY.cat.bad : SAY[l]);
  if (type === 'add') {
    (sfx[e.item] || sfx.pick)(); const col = { water: '#a9d8e6', soup: '#d8321f', noodle: '#ffd873', egg: '#fff', pa: '#4fae4b', cheese: '#ffc62e', mandu: '#fbf0d8' }[e.item];
    burst(0, 0, e.item === 'pa' || e.item === 'soup' ? 14 : 8, () => ({ x: c.px + (Math.random() - 0.5) * L.r, y: c.py, vx: (Math.random() - 0.5) * 190, vy: -90 - Math.random() * 170, g: 620, r: 2 + Math.random() * 3.5, life: 0.55, max: 0.55, col }));
    if (e.cold) coach('아직 안 끓었는데! 찬물 맛 나겠어요', 1800, true);
  } else if (type === 'boil') sfx.boil();
  else if (type === 'zone') { const k = app.shop.match(e.i); if (k >= 0 && app.shop.seats[k].order.done === e.zone) sfx.ready(); }
  else if (type === 'burn') { sfx.burn(); shake = 1; coach(e.dry ? '물이 다 졸았어요! 버리고 다시' : '냄비가 탔어요! 버리고 다시', 2000, true); burst(0, 0, 16, () => ({ x: c.px + (Math.random() - 0.5) * L.r, y: c.py, vx: (Math.random() - 0.5) * 50, vy: -50 - Math.random() * 60, g: -20, r: 9 + Math.random() * 12, life: 1.5, max: 1.5, col: '#3a3330', soft: 1 })); }
  else if (type === 'dump') { sfx.dump(); if (e.cost) floats.push({ x: c.px, y: c.py - 20, text: '재료비 -500', col: '#ffb3a6', t: 0 }); }
  else if (type === 'enter') { if (e.g.boss) { sfx.boss(); shake = 1.4; setMusic(168); } else if (cat) sfx.cat(); else sfx.enter(); }
  else if (type === 'order') { if (e.g.boss) say(e.k, SAY.boss.in, 1.6); }
  else if (type === 'next') { if (e.g.boss) say(e.k, pick(SAY.boss.next), 0.9); }
  else if (type === 'hurry') sfx.hurry();
  else if (type === 'angry') { sfx.angry(); shake = 0.8; say(e.k, line('angry'), 1.3); floats.push({ x: st.x, y: L.counterY - 20, text: '손님 놓침', col: '#ffb3a6', t: 0 }); }
  else if (type === 'serve') {
    sfx.bell(); flies.push({ x0: c.px, y0: c.py, k: e.k, t: 0, tops: e.tops }); e.g.fly = 0.32;
    const l = e.level; if (l === 'perfect') sfx.coin(e.streak); else if (l === 'good') sfx.meh(); else sfx.bad(); sfx.slurp();
    say(e.k, e.g.boss && !e.g.orders.length ? SAY.boss.out : l === 'perfect' ? line('perfect') : cat ? line(l) : e.why ? fresh(SAY[e.why]) : line('good'), e.g.boss ? 1.4 : 2.3);
    floats.push({ x: st.x, y: L.counterY - 26, text: '+' + won(e.pay + e.tip), col: l === 'perfect' ? '#ffe27a' : l === 'good' ? '#fff' : '#ffb3a6', t: -0.3, big: l === 'perfect' });
    if (l === 'perfect' && e.streak > 1) floats.push({ x: st.x, y: L.counterY - 58, text: `${e.streak}연속 완벽!`, col: '#fff', t: -0.45 });
    if (l === 'perfect') burst(0, 0, 9, (i) => ({ x: st.x, y: L.counterY - 45, vx: Math.cos(i * 0.7) * 170, vy: Math.sin(i * 0.7) * 150 - 70, g: 300, r: 8, life: 0.7, max: 0.7, star: 1 }));
  } else if (type === 'end') finish();
  hud();
}
let hudKey = '';
function hud() {
  const s = app.shop; if (!s) return; const left = s.waiting + s.seats.filter((x) => x && (x.state === 'in' || x.state === 'wait' || x.orders.length)).length, key = s.sales + '|' + left; if (key === hudKey) return;
  const grew = $('money').textContent !== won(s.sales); hudKey = key;
  $('money').textContent = won(s.sales); $('guests').textContent = left; $('fill').style.width = Math.min(100, (s.sales / s.goals[2]) * 100) + '%';
  [...$('bar').querySelectorAll('svg')].forEach((el, i) => el.classList.toggle('on', s.sales >= s.goals[i]));
  if (grew) { const t = document.querySelector('.till'); t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop'); }
}

/* ---------- 그리기 ---------- */
function ticket(q, st, now) {
  const { tx: x, ty: y, tw: w, th: h } = st, o = q.order, r = q.left / q.wait, hurry = r < 0.3, wob = hurry && !calm.matches ? Math.sin(now * 24) * 0.03 : 0;
  g.save(); g.translate(x, y); g.rotate(wob); A.box(g, -w / 2, 0, w, h, 8, hurry ? '#ffe1d9' : '#fffaf0', 3);
  A.text(g, menuName(o), q.boss ? -14 : 0, h * 0.18, Math.min(21, w * 0.165), A.INK, 'center', q.boss ? w - 42 : w - 12);
  const z = ZONES.find((v) => v.id === o.done), tops = Object.entries(o.tops).flatMap(([k, n]) => Array(n).fill(k)), fs = clamp(10, w * 0.115, 15), pw = fs * 4.2;
  A.box(g, -pw / 2, h * 0.32, pw, fs * 1.45, 7, z.color, 2); A.text(g, z.name, 0, h * 0.32 + fs * 0.75, fs, o.done === 'mid' ? '#fff' : A.INK);
  const s = Math.min(w * 0.235, h * 0.31); if (tops.length) tops.forEach((k, i) => A.item(g, k, (i - (tops.length - 1) / 2) * s * 1.03, h * 0.69, s)); else A.text(g, '토핑 없음', 0, h * 0.69, fs, '#8a7660');
  A.box(g, -w / 2 + 7, h - 11, w - 14, 7, 3.5, '#d8cbb4', 0); if (r > 0) A.box(g, -w / 2 + 7, h - 11, Math.max(7, (w - 14) * r), 7, 3.5, r > 0.6 ? '#3fae5a' : r > 0.3 ? '#f0a22d' : '#d8321f', 0);
  if (q.boss) { A.box(g, w / 2 - 34, -7, 40, 19, 9, '#d8321f', 2.5); A.text(g, `${q.bowls + 1}/${q.size}`, w / 2 - 14, 3, 13, '#fff'); }
  g.restore();
}
function bubble(st, s) {
  const { tx: x, ty: y, tw: w, th: h } = st, size = clamp(12, w * 0.135, 18); g.font = `400 ${size}px ${A.FONT}`;
  const lines = []; let l = ''; for (const t of s.split(' ')) { const n = l ? l + ' ' + t : t; if (g.measureText(n).width > w - 14 && l) { lines.push(l); l = t; } else l = n; } lines.push(l);
  const bh = Math.max(h * 0.62, lines.length * size * 1.2 + 14), by = y + h - bh; A.box(g, x - w / 2, by, w, bh, 13, '#fff', 3);
  const side = st.x < x - 10; g.beginPath(); if (side) { g.moveTo(x - w / 2 + 2, by + bh * 0.4); g.lineTo(x - w / 2 - 9, by + bh * 0.6); g.lineTo(x - w / 2 + 2, by + bh * 0.66); } else { g.moveTo(x - 7, by + bh - 2); g.lineTo(x, by + bh + 9); g.lineTo(x + 7, by + bh - 2); } g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = A.INK; g.stroke();
  lines.forEach((t, i) => A.text(g, t, x, by + bh / 2 + (i - (lines.length - 1) / 2) * size * 1.18, size, A.INK, 'center', w - 10));
}
const puffs = {};
function puff(col) {
  if (puffs[col]) return puffs[col]; const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 64;
  const f = q.createRadialGradient(32, 32, 4, 32, 32, 32); f.addColorStop(0, col); f.addColorStop(1, 'transparent'); q.fillStyle = f; q.fillRect(0, 0, 64, 64); return (puffs[col] = c);
}
function draw(dt) {
  const s = app.shop; g.save(); if (shake > 0.02 && !calm.matches) g.translate(Math.sin(clock * 70) * shake * 5, Math.cos(clock * 57) * shake * 3); shake *= Math.exp(-dt * 6);
  g.drawImage(bg, 0, 0, L.W, L.H); g.lineJoin = g.lineCap = 'round';
  const order = s.seats.map((q, k) => k).filter((k) => s.seats[k]).sort((a, b) => (s.seats[b].boss ? 1 : 0) - (s.seats[a].boss ? 1 : 0));
  for (const k of order) {
    const q = s.seats[k], st = seat(k); if (q.fly > 0) q.fly -= dt; const slide = q.state === 'in' ? clamp(0, q.in / 0.45, 1) : q.state === 'out' ? clamp(0, 1 - q.out / 0.4, 1) : 0, eating = q.state === 'eat' && !(q.fly > 0);
    const mood = eating ? (q.eat < 0.7 ? q.mood : 'eat') : q.state === 'wait' && q.left / q.wait < 0.3 ? 'hurry' : q.state === 'out' ? q.mood : null;
    g.save(); g.beginPath(); g.rect(0, 0, L.W, L.counterY + (slide ? 0 : 16 * st.s)); g.clip(); A.guest(g, q.who, st.x, L.counterY + slide * 125 * st.s, st.s, mood, clock + k * 1.7, eating ? q.lastTops : null); g.restore();
  }
  for (const k of order) { const q = s.seats[k], st = seat(k), t = says.find((v) => v.k === k && v.until > clock); if (t && q.state !== 'in') bubble(st, t.text); else if (q.state === 'wait') ticket(q, st, clock); }
  // 화구와 냄비
  s.pots.forEach((p, i) => {
    const c = L.cells[i], z = s.zone(p), k = s.match(i), R = L.r; if (p.shake) p.shake = Math.max(0, p.shake - dt * 3.5);
    A.burner(g, c.px, c.py, R, clock + i, p.state !== 'empty', s.fire); A.pot(g, c.px, c.py, R, p, clock + i * 3, z);
    
    const hot = p.state === 'cook' || (p.state === 'water' && p.t >= BOIL); if (hot && Math.random() < dt * (p.ruined ? 9 : 5)) parts.push({ x: c.px + (Math.random() - 0.5) * R * 1.1, y: c.py - R * 0.2, vx: (Math.random() - 0.5) * 14, vy: -34 - Math.random() * 20, g: -8, r: R * (0.1 + Math.random() * 0.12), life: 1.3, max: 1.3, col: p.ruined ? '#3a3330' : '#fff', soft: 1 });
    if (p.ruined) { A.box(g, c.px - R * 0.72, c.py - R * 0.16, R * 1.44, R * 0.4, 8, '#d8321f', 3); A.text(g, '버리기!', c.px, c.py + R * 0.05, R * 0.27, '#fff'); }
    let txt = '', cls = ''; if (p.state === 'cook' && !p.ruined) { const q = k >= 0 ? s.judge(p, s.seats[k].order) : null; cls = !q ? 'bad' : q.level === 'perfect' ? 'hot' : z === 'raw' || q.why === 'early' || q.why === 'egg' || q.why === 'mandu' ? '' : 'late'; txt = !q ? '손님 없음' : q.level === 'perfect' ? '서빙!' : z === 'raw' ? '아직 생면' : q.why === 'egg' ? '계란 익는 중' : q.why === 'mandu' ? '만두 익는 중' : q.why === 'early' ? '조금 더' : '빨리 서빙'; }
    const b = serveEls[i], key = txt + cls; if (b.dataset.k !== key) { b.dataset.k = key; b.hidden = !txt; b.textContent = txt; b.className = 'serve ' + cls; b.setAttribute('aria-label', `${i + 1}번 냄비 서빙, ${txt}`); potEls[i].setAttribute('aria-label', `${i + 1}번 냄비`); }
  });
  parts = parts.filter((p) => (p.life -= dt) > 0); if (parts.length > 220) parts.splice(0, parts.length - 220);
  for (const p of parts) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const a = p.life / p.max; g.globalAlpha = p.soft ? a * 0.6 : Math.min(1, a * 2); if (p.star) A.star(g, p.x, p.y, p.r, true, 2); else if (p.soft) { const q = p.r * 1.5 * (1.9 - a); g.drawImage(puff(p.col), p.x - q, p.y - q, q * 2, q * 2); } else { g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fillStyle = p.col; g.fill(); } } g.globalAlpha = 1;
  // 막대는 김에 가리지 않게 나중에 그립니다
  s.pots.forEach((p, i) => { const c = L.cells[i], k = s.match(i), gw = Math.min(c.w - 26, 230); A.gauge(g, c.px - gw / 2, c.gy, gw, L.gh, p, k >= 0 ? s.seats[k].order.done : null); });
  flies = flies.filter((f) => (f.t += dt / 0.32) < 1); for (const f of flies) { const st = seat(f.k), y1 = L.counterY - 12, x = f.x0 + (st.x - f.x0) * f.t, y = f.y0 + (y1 - f.y0) * f.t - Math.sin(f.t * Math.PI) * 60; A.bowl(g, x, y, L.r * (0.75 - 0.3 * f.t), f.tops, 'mid', clock); }
  floats = floats.filter((f) => (f.t += dt) < 1.3); for (const f of floats) if (f.t > 0) { g.globalAlpha = clamp(0, (1.3 - f.t) * 2.5, 1); A.text(g, f.text, clamp(60, f.x, L.W - 60), f.y - f.t * 34, f.big ? 27 : 20, f.col, 'center', 0, 6); g.globalAlpha = 1; }
  g.restore();
}
function tutor() {
  const s = app.shop, a = app.stage === 0 && s.served < 2 ? s.advice() : null; let potHint = -1, itemHint = null;
  if (a && clock > coachUntil - 0.25) { const picked = a.item && a.item !== 'serve' && app.held === a.item; coach(picked ? `좋아요. 이제 ${a.pot + 1}번 냄비를 누르세요` : a.say, 400); if (a.item === 'serve') potHint = -2; else if (a.item) { if (picked) potHint = a.pot; else itemHint = a.item; } }
  potEls.forEach((el, i) => el.classList.toggle('hint', i === potHint)); for (const k in shelfEls) shelfEls[k].classList.toggle('hint', k === itemHint);
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.2, (now - last) / 1000 || 0); last = now; clock += dt; musicTick();
  if (clock > coachUntil) $('coach').classList.remove('show');
  if (app.phase === 'title' && !$('title').hidden) mascot();
  if (!app.shop || !L.W) return; const hiddenShop = app.phase === 'title' || app.phase === 'result' || app.phase === 'pause'; if (hiddenShop) { boiling(0); return; }
  if (app.phase === 'play') { for (let left = dt; left > 0 && app.phase === 'play'; left -= 0.05) app.shop.tick(Math.min(0.05, left)); if (app.phase === 'play') tutor(); }
  boiling(app.phase === 'play' ? app.shop.pots.filter((p) => p.state === 'cook' || p.t >= BOIL).length : 0); hud(); draw(dt);
}

/* ---------- 셔터와 화면 전환 ---------- */
const FACES = ['title', 'result', 'paused', 'cardView'];
let backTo = 'title';
function face(name) { for (const f of FACES) $(f).hidden = f !== name; $('shutter').scrollTop = 0; }
function shut(name) { face(name); $('shutter').classList.remove('up'); sfx.shutter(); setMusic(0); }
const bpm = () => (app.shop && app.shop.seats.some((q) => q && q.boss) ? 168 : STAGES[app.stage].day ? 150 : 96 + app.stage * 5);
function drawTitle() {
  const top = opened(), st = STAGES[app.stage], locked = app.stage > top;
  $('stages').innerHTML = STAGES.map((s, i) => `<li class="${i > top ? 'locked' : ''}"><button type="button" data-st="${i}" aria-pressed="${i === app.stage}" aria-label="${i + 1}단계 ${s.name}, ${i > top ? '잠김' : `별 ${save.stars[i]}개`}">${i + 1}<span class="row">${i > top ? '' : stars(save.stars[i])}</span></button></li>`).join('');
  $('stName').textContent = `${app.stage + 1}단계 ${st.name}`; $('stTip').textContent = locked ? `${app.stage}단계에서 별을 하나라도 따면 열립니다.` : st.tip;
  $('stGoal').textContent = `${st.time} · 손님 ${st.count + (st.boss ? 1 : 0)}명 · ${st.tag}`; $('startBtn').disabled = locked; $('startBtn').textContent = locked ? '아직 잠겨 있어요' : '영업 시작';
}
function mascot() {
  const c = $('mascot'), q = c.getContext('2d'); if (c.offsetParent === null) return; q.clearRect(0, 0, 720, 260); q.lineJoin = q.lineCap = 'round';
  A.guest(q, 'granny', 118, 250, 2, null, clock); A.guest(q, 'worker', 602, 250, 2, 'perfect', clock + 2); A.guest(q, 'cat', 262, 252, 1.45, null, clock + 1);
  for (let i = 0; i < 3; i++) { const t = (clock * 0.5 + i / 3) % 1; q.globalAlpha = (1 - t) * 0.9; const w = 24 + t * 30; q.drawImage(puff('#fff'), 400 + i * 28 - w, 130 - t * 100 - w, w * 2, w * 2); } q.globalAlpha = 1;
  A.pot(q, 428, 178, 84, { state: 'cook', soup: true, cook: 10, t: 9, tops: [{ id: 'cheese', t: 6 }, { id: 'egg', t: 6 }, { id: 'pa', t: 6 }] }, clock, 'mid');
}
function toTitle(i = opened()) { runId++; app.phase = 'title'; app.stage = i; drawTitle(); shut('title'); $('startBtn').focus({ preventScroll: true }); }
export async function start(i = app.stage) {
  if (i > opened()) return; unlock(); const id = ++runId; app.phase = 'intro'; app.stage = i; app.shop = new Shop(i, (t, e) => { if (id === runId) on(t, e); });
  parts = []; flies = []; floats = []; says = []; hudKey = ''; before = null; drop(); buildPots(); lockShelf(); layout();
  const s = app.shop; $('stageNo').textContent = `${i + 1}단계 ${L.W > 700 ? STAGES[i].name : ''}`; $('bar').querySelectorAll('svg').forEach((e) => e.remove()); s.goals.forEach((q) => { $('bar').insertAdjacentHTML('beforeend', STAR.replace('CLS', '')); $('bar').lastChild.style.left = (q / s.goals[2]) * 100 + '%'; }); hud();
  sfx.shutter(); $('shutter').classList.add('up'); setMusic(bpm()); await wait(650); if (id !== runId || app.phase !== 'intro') return; app.phase = 'play'; if (i) coach(STAGES[i].tip, 3800);
}
function pause() { if (app.phase !== 'play' && app.phase !== 'intro') return; app.phase = 'pause'; shut('paused'); $('resumeBtn').focus({ preventScroll: true }); }
async function unpause() { if (app.phase !== 'pause') return; unlock(); const id = runId; app.phase = 'intro'; $('shutter').classList.add('up'); sfx.shutter(); setMusic(bpm()); await wait(600); if (id === runId && app.phase === 'intro') app.phase = 'play'; }

function reviewOf(s, n) {
  if (!n) return pick(['라면보다 월세가 먼저 끓었어요', '간판만 심야였습니다', '물맛은 좋았어요, 물맛은']);
  if (s.lost >= 3) return '기다리다 새벽이 됐어요'; if (s.wasted >= 2) return '냄비 타는 냄새에 끌려 왔습니다';
  if (n === 3) return pick(['인생 라면 여기 있네', '눈 감고 먹다가 눈 떴어요', '혼자 알고 싶은 집']); if (n === 2) return pick(['맛있는데 사장님이 바빠 보여요', '김치가 셀프라 좋아요', '재방문 의사 있음']);
  return pick(['배고파서 다 먹긴 했어요', '면발이 그날그날 달라요', '분위기는 5점']);
}
async function finish() {
  const s = app.shop, n = s.stars, i = app.stage, wasOpen = opened(), id = runId; app.phase = 'end'; drop();
  save.stars[i] = Math.max(save.stars[i], n); const record = s.sales > save.best[i]; save.best[i] = Math.max(save.best[i], s.sales); save.bowls += s.served; save.sales += s.sales; save.perfect += s.perfect; save.burnt += s.wasted; save.review = reviewOf(s, n); store();
  await wait(700); if (id !== runId) return; app.phase = 'result';
  $('resTitle').textContent = n ? `${i + 1}단계 영업 성공!` : `${i + 1}단계 폐업 위기`; $('resMoney').textContent = won(s.sales); $('resStars').innerHTML = stars(n); $('resStars').setAttribute('aria-label', `별 ${n}개`); [...$('resStars').children].forEach((e, k) => (e.style.animationDelay = 0.5 + k * 0.28 + 's'));
  $('resGoal').textContent = !n ? `별 1개까지 ${won(s.goals[0] - s.sales)} 모자랐어요` : opened() > wasOpen ? `${opened() + 1}단계 ${STAGES[opened()].name} 해금!` : n < 3 ? `별 ${n + 1}개까지 ${won(s.goals[n] - s.sales)}` : record ? '최고 매출 기록!' : '더 바랄 게 없는 영업';
  $('resPerfect').textContent = `${s.perfect}/${s.total + (STAGES[i].boss ? STAGES[i].boss.bowls - 1 : 0)}`; $('resStreak').textContent = s.bestStreak; $('resLost').textContent = `${s.lost}명`; $('resReview').textContent = `“${save.review}”`;
  const next = n && i < 9; $('goBtn').textContent = !n ? '바로 재도전' : next ? `${i + 2}단계 영업` : '전 단계 돌파! 정산서 받기'; $('goBtn').onclick = () => (!n ? start(i) : next ? start(i + 1) : openCard('result')); $('againBtn').hidden = !n;
  $('resCardBtn').hidden = !!n && i === 9; $('listBtn').style.gridColumn = $('againBtn').hidden === $('resCardBtn').hidden ? '1/-1' : ''; shut('result'); if (!n) sfx.fail(); else for (let k = 0; k < n; k++) setTimeout(() => id === runId && sfx.star(k), 500 + k * 280); $('resTitle').focus({ preventScroll: true });
}

/* ---------- 정산서 ---------- */
let blob = null, url = null;
async function openCard(from) {
  backTo = from; unlock(); const rank = rankOf(totalStars()), best = topStage();
  const c = await makeCard({ rank, best, bowls: save.bowls, sales: save.sales, perfect: save.perfect, burnt: save.burnt, stars: save.stars, review: save.review }); blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); $('cardImg').src = url; $('saveBtn').href = url; $('cardImg').alt = `매출 정산서. ${rank.g}급 ${rank.title}, 최고 돌파 ${best + 1}단계, 끓인 라면 ${save.bowls}그릇, 총 매출 ${won(save.sales)}`;
  try { await $('cardImg').decode(); } catch {} face('cardView'); sfx.stamp(); $('saveBtn').focus({ preventScroll: true });
}
let toastT; function toast(m) { $('toast').textContent = m; $('toast').classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('show'), 2300); }
async function share() {
  const rank = rankOf(totalStars()), page = location.protocol === 'https:' ? '\n' + location.origin + location.pathname : '', text = `심야 분식집: 라면 4구 타이쿤\n${rank.g}급 ${rank.title} · ${topStage() + 1}단계 돌파\n라면 ${save.bowls}그릇, 총 매출 ${won(save.sales)}\n${save.stars.map((n) => (n ? '🍜' : '⬜')).join('')}${page}`;
  const file = new File([blob], 'ramen-receipt.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); toast('결과를 복사했어요. 단톡방에 붙여넣으세요'); } catch { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); toast(ok ? '결과를 복사했어요. 단톡방에 붙여넣으세요' : '복사가 막혀 있어요. PNG로 저장해 주세요'); }
}

/* ---------- 연결 ---------- */
$('stages').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; app.stage = +b.dataset.st; drawTitle(); $('stages').querySelector(`[data-st="${app.stage}"]`).focus(); });
$('startBtn').addEventListener('click', () => start()); $('againBtn').addEventListener('click', () => start()); $('retryBtn').addEventListener('click', () => start());
$('listBtn').addEventListener('click', () => toTitle()); $('quitBtn').addEventListener('click', () => toTitle(app.stage));
$('cardBtn').addEventListener('click', () => openCard('title')); $('resCardBtn').addEventListener('click', () => openCard('result')); $('closeCard').addEventListener('click', () => { face(backTo); });
$('shareBtn').addEventListener('click', share); $('saveBtn').addEventListener('click', () => toast('정산서를 저장했어요'));
$('pauseBtn').addEventListener('click', pause); $('resumeBtn').addEventListener('click', unpause);
const mute = () => { $('muteBtn').setAttribute('aria-pressed', isMuted()); }; $('muteBtn').addEventListener('click', () => { setMuted(!isMuted()); mute(); });
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; if (e.key === 'Escape') return app.phase === 'pause' ? unpause() : pause(); if (app.phase !== 'play') return;
  const it = ITEMS.find((x) => 'Key' + x.key === e.code), d = /^(Digit|Numpad)?([1-4])$/.exec(e.code || e.key), z = ['KeyZ', 'KeyX', 'KeyC', 'KeyV'].indexOf(e.code);
  if (it) hold(it.id); else if (d && potEls[d[2] - 1]) apply(d[2] - 1); else if (z >= 0 && potEls[z]) serve(z);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); suspend(); } else resume(); });
new ResizeObserver(layout).observe($('app'));
buildShelf(); lockShelf(); buildPots(); mute(); drawTitle(); layout(); document.fonts.load('20px Jua', '라면').then(layout, () => {}); requestAnimationFrame(frame);
