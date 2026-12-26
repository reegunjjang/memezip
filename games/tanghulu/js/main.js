/* 입력, 화면 전환, 저장 */
'use strict';
const $ = id => document.getElementById(id), won = n => Math.round(n).toLocaleString('ko-KR') + '원';
const KEY = 'tanghulu-craft-v1';
const Save = (() => {
  const d = { stars: Array(10).fill(0), best: Array(10).fill(0), wallet: 0, up: { pot: 0, ice: 0, wifi: 0, wrist: 0 }, sold: 0, perfect: 0, runny: 0, lumpy: 0, burnt: 0, left: 0, combo: 0, endBest: 0, endDay: 0, name: '', muted: false, taught: 0 };
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.stars)) { Object.keys(d).forEach(k => { if (typeof o[k] === typeof d[k]) d[k] = k === 'up' ? Object.assign(d.up, o.up) : o[k]; }); for (let i = 0; i < 10; i++) { d.stars[i] = clamp(d.stars[i] | 0, 0, 3); d.best[i] = +d.best[i] || 0; } } } catch (e) { /* 저장소가 막혀도 게임은 됩니다 */ }
  d.write = () => { try { const o = Object.assign({}, d); delete o.write; localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* 무시 */ } };
  return d;
})();
let G = null, scene = 'title', cur = 0, last = 0, acc = 0, now = 0, chatT = 0, viewers = 0, speed = 1, slow = 0;
const unlocked = i => i === 0 || Save.stars[i - 1] > 0, endlessOpen = () => Save.stars[2] > 0;
const say = t => { $('say').textContent = t; };

function show(id) {
  scene = id; ['title', 'map', 'shop', 'ready', 'pause', 'result', 'cert'].forEach(s => { $(s).hidden = s !== id; });
  $('hud').hidden = !(id === 'play' || id === 'pause'); if (id !== 'play' && id !== 'pause') $('live').hidden = true;
  if (id === 'title') renderTitle(); if (id === 'map') renderMap(); if (id === 'shop') renderShop(); if (id === 'cert') renderCert();
  if (id === 'title' || id === 'map' || id === 'shop' || id === 'cert') G = null;
  const h = id !== 'play' && $(id).querySelector('.btn.red, .x, button:not([disabled])'); if (h && !V.touch) h.focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur();
}
const nextStage = () => { const i = Save.stars.findIndex(s => !s); return i < 0 ? 9 : i; };
function renderTitle() {
  const any = Save.stars.some(Boolean), all = Save.stars.every(Boolean); $('bStart').textContent = all ? '10단계 다시 도전' : any ? (nextStage() + 1) + '단계 영업 시작' : '영업 시작';
  $('bEndless').setAttribute('aria-disabled', !endlessOpen()); $('bEndless').textContent = endlessOpen() ? '무한 영업' : '무한: 3단계 후';
}
const icons = {};
function icon(i, coat) { const k = i + (coat || ''); if (icons[k]) return icons[k]; const v = document.createElement('canvas'); v.width = v.height = 120; const c = v.getContext('2d'); c.__d = 1; fruit(c, FRUITS[i].id, 60, 60, 40, coat, -0.25); return icons[k] = v.toDataURL(); }
const starRow = n => '<span class="st" role="img" aria-label="별 ' + n + '개">' + [0, 1, 2].map(i => '<i' + (i < n ? ' class="on"' : '') + '></i>').join('') + '</span>';
function renderMap() {
  const n = nextStage(); $('stages').innerHTML = STAGES.map((s, i) => { const ok = unlocked(i); return '<li><button type="button" data-s="' + i + '"' + (ok ? '' : ' disabled') + (i === n && ok ? ' class="now"' : '') + '><img alt="" src="' + icon(s.boss ? 0 : Math.min(i, s.fruits - 1) % 6, s.boss ? 'lump' : 'glass') + '"><span><em>' + (i + 1) + '. ' + s.name + '</em><span>' + (!ok ? i + '단계에서 별 1개를 따면 열려요' : Save.best[i] ? '최고 ' + won(Save.best[i]) : s.boss ? '보스 손님 등장' : '아직 장사 전') + '</span></span>' + starRow(Save.stars[i]) + '</button></li>'; }).join('');
  const el = $('stages').querySelector('.now'); if (el) el.scrollIntoView({ block: 'center' });
}
function renderShop() {
  $('wallet').textContent = won(Save.wallet);
  $('ups').innerHTML = UPGRADES.map(u => { const l = Save.up[u.id], max = l >= 3, cost = UP_COST[l]; return '<li><em>' + u.name + ' ' + (l ? l + '단' : '') + '</em><p>' + u.desc + '. ' + (max ? '최고 단계: ' + u.unit[2] : '다음: ' + u.unit[l]) + '</p><button type="button" class="btn" data-u="' + u.id + '"' + (max || Save.wallet < cost ? ' disabled' : '') + '>' + (max ? '완성' : won(cost)) + '</button></li>'; }).join('');
}
$('ups').addEventListener('click', e => { const b = e.target.closest('[data-u]'); if (!b) return; const id = b.dataset.u, c = UP_COST[Save.up[id]]; if (!(Save.wallet >= c)) return; Save.wallet -= c; Save.up[id]++; Save.write(); Sound.stamp(); renderShop(); });
$('stages').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b && !b.disabled) { Sound.click(); prep(+b.dataset.s); } });

/* ── 영업 준비와 시작 ───────────────────────── */
function prep(i) {
  cur = i; const S = i < 0 ? ENDLESS : STAGES[i]; G = new Kitchen({ stage: i, up: Save.up, emit: onEvent }); resize(G.cfgFruits());
  $('rNo').textContent = i < 0 ? '별점 5.0으로 시작' : (i + 1) + '단계'; $('rName').textContent = S.name; $('rTip').textContent = i < 0 ? '가게 별점이 3.0 아래로 떨어지면 폐업입니다.' : S.tip;
  $('rGoal').innerHTML = i < 0 ? '<span>최고 매출<b>' + (Save.endBest ? won(Save.endBest) : '기록 없음') + '</b></span>' : G.goals.map((g, k) => '<span>' + starRow(k + 1) + won(g) + '</span>').join('');
  const c = $('rArt').getContext('2d'); c.__d = 1; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 560, 170);
  if (S.boss) { c.save(); c.beginPath(); c.rect(0, 0, 560, 170); c.clip(); person(c, 'bj', 110, 78, 42, null, 0); c.restore(); skewer(c, 370, 90, 30, [0, 1, 2, 3], 'glass'); }
  else { const n = S.fruits, r = Math.min(62, 262 / n); for (let k = 0; k < n; k++) { const x = 280 + (k - (n - 1) / 2) * r * 2.1; fruit(c, FRUITS[k].id, x, 82, r * 0.88, 'glass', -0.2); if (k === S.fresh) { c.font = '22px ' + FD; const w = 58; rr(c, x - w / 2, 134, w, 30, 15); c.fillStyle = '#d3213d'; c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('입고', x, 150); } } }
  show('ready');
}
function open() { V.floats = []; V.parts = []; V.fly = []; V.drag = null; V.press = {}; V.shake = 0; hold = null; acc = 0; $('chat').innerHTML = ''; $('live').hidden = true; show('play'); hud(true); say(cur < 0 ? '무한 영업 시작' : (cur + 1) + '단계 영업 시작'); Sound.door(); }
function retry() { const i = cur; G = new Kitchen({ stage: i, up: Save.up, emit: onEvent }); resize(G.cfgFruits()); open(); }
function pause() { if (scene !== 'play' || !G || G.over) return; G.panUp(); hold = null; V.drag = null; show('pause'); }

let hudKey = '';
function hud(force) {
  const k = G; if (!k) return; const left = k.endless ? k.rating.toFixed(1) : k.queue.length + k.seats.filter(g => g && g.state !== 'out').length, key = k.money + '|' + left + '|' + k.day; if (key === hudKey && !force) return; hudKey = key;
  $('hStage').textContent = k.endless ? k.day + '일차 영업' : V.W > 520 ? (k.stage + 1) + '. ' + k.cfg.name : (k.stage + 1) + '단계'; $('hMoney').textContent = won(k.money); $('hLeft').textContent = left; $('hLeftL').textContent = k.endless ? '가게 별점' : '남은 손님';
  const bs = $('hBar').querySelectorAll('b'); if (k.endless) { $('hFill').style.width = (k.stat.sold % 7) / 7 * 100 + '%'; bs.forEach(b => { b.style.display = 'none'; }); }
  else { const max = k.goals[2] * 1.04; $('hFill').style.width = Math.min(100, k.money / max * 100) + '%'; bs.forEach((b, i) => { b.style.display = ''; b.style.left = k.goals[i] / max * 100 + '%'; b.className = k.money >= k.goals[i] ? 'on' : ''; }); }
}

/* ── 게임에서 올라오는 사건 ───────────────────── */
const pick = a => a[Math.floor(Math.random() * a.length)], buzz = p => { if (navigator.vibrate && !Save.muted && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(p); };
function chat(kind) { const b = $('chat'); if ($('live').hidden) return; const li = document.createElement('li'); li.textContent = pick(CHAT[kind]); b.appendChild(li); while (b.children.length > 3) b.firstChild.remove(); }
function placeLive() { const L = V.L; const lx = L.seatX[2] + Math.min(L.seatW - 8, 240) / 2 + 14, side = L.wide && V.W - lx > 176; $('live').style.left = (side ? lx : L.x0 + 8) + 'px'; $('live').style.top = (side ? L.top + 26 : L.yC - 18) + 'px'; $('live').className = side ? '' : 'row'; }
function onEvent(n, d) {
  const L = V.L, P = L.pan;
  if (n === 'fruit') { V.popT = 0.14; Sound.stick(d.n); if (d.state === 'wrong') { V.handShake = 0.25; Sound.nope(); } }
  else if (n === 'full') { V.handShake = 0.25; Sound.nope(); }
  else if (n === 'pop') Sound.pop();
  else if (n === 'fire') Sound.fire(d.on);
  else if (n === 'nodip') { Sound.nope(); V.handShake = 0.25; floatText(P.x, P.y, d.state === 'empty' ? '과일부터 꽂으세요' : d.state === 'wrong' ? '주문이랑 순서가 달라요' : '아직 덜 꽂았어요', '#4a0d1c', 16); }
  else if (n === 'dip') { if (!V.drag || !V.drag.on) V.dipT = G.pan && G.pan.th < 0.03 ? 0 : 1; else V.dipT = 1; Sound.dip(); }
  else if (n === 'lift') { Sound.lift(); const w = { perfect: ['바삭!', '#2f7d42'], good: ['괜찮아요', '#a86a00'], runny: ['덜 묻었어요', '#1c6f93'], lumpy: ['너무 두꺼워요', '#a3480c'], burnt: ['탔어요', '#3a1a10'] }[d.grade]; V.floats = V.floats.filter(f => !f.pan); floatText(P.x, P.y - P.ry * 1.6, w[0], w[1], d.grade === 'perfect' ? 26 : 18, 0.8); V.floats[V.floats.length - 1].pan = 1; if (d.grade === 'perfect') { shards(P.x, P.y - P.ry, 10, ['#ffe9b0', '#fff', '#f6b94c']); buzz(12); } }
  else if (n === 'ice') Sound.ice();
  else if (n === 'icefull') { Sound.nope(); floatText(L.ice.x + L.ice.w / 2, L.ice.y + L.ice.h / 2, '얼음물이 꽉 찼어요', '#4a0d1c', 16); }
  else if (n === 'notready') { Sound.nope(); const b = L.slots[d.slot]; floatText(b.x + b.w / 2, b.y + b.h / 2, '굳는 중', '#1c6f93', 14, 0.6); }
  else if (n === 'ready') Sound.ready();
  else if (n === 'soggy') { const b = L.slots[d.slot]; floatText(b.x + b.w / 2, b.y + b.h / 2, '눅눅해졌어요', '#1c6f93', 14); }
  else if (n === 'dump') { Sound.coin(0); const b = L.slots[d.slot]; floatText(b.x + b.w / 2, b.y + b.h / 2, '떨이 +500원', '#4a0d1c', 14); }
  else if (n === 'guest') { if (d.g.boss) { Sound.boss(); viewers = d.g.orders.length > 3 ? 1000000 : 12000; $('live').hidden = false; placeLive(); floatText(V.W / 2, L.yC - 30, '오도독 생방송 시작!', '#8a1c5b', Math.min(24, V.W * 0.055), 2); say('보스 손님 오도독 등장'); } else Sound.door(); }
  else if (n === 'event') { d.type === 'wind' ? Sound.wind() : Sound.surge(); say(d.type === 'wind' ? '찬바람 주의' : '가스 폭주 주의'); }
  else if (n === 'day') { floatText(V.W / 2, L.yC + 20, d.day + '일차, 손님이 늘어요', '#8a1c5b', 18, 1.6); if (G.cfgFruits() !== V.bins) resize(G.cfgFruits()); }
  else if (n === 'left') { Sound.angry(); V.shake = 0.5; buzz(60); const sp = SPECIAL[d.g.type]; floatText(L.seatX[d.seat], L.headY + L.head * 1.1, (sp && sp.leave) || pick(LINES.leave), '#4a0d1c', 15, 1.5); }
  else if (n === 'sold') sold(d);
  else if (n === 'over') { slow = 0.9; }
}
function sold(d) {
  const L = V.L, b = L.slots[d.slot], x = L.seatX[d.seat], y = L.headY; V.fly.push({ x0: b.x + b.w / 2, y0: b.y + b.h / 2, x1: x, y1: y + L.head * 0.5, t: 0, dur: 0.2, list: d.sk.fruits, coat: COAT_OF[d.grade] });
  const sp = SPECIAL[d.g.type], line = (sp && sp[d.grade] && (d.g.boss || Math.random() < 0.6)) ? sp[d.grade] : pick(LINES[d.grade]);
  floatText(x, y + L.head * 1.35, line, { perfect: '#2f7d42', good: '#a86a00', runny: '#1c6f93', lumpy: '#a3480c', burnt: '#3a1a10' }[d.grade], 15, 1.5);
  floatText(x, y - L.head * 1.35, '+' + (d.pay + d.tip).toLocaleString('ko-KR') + (d.combo > 1 ? ' · ' + d.combo + '연속' : ''), '#d3213d', 17, 1.2);
  if (d.grade === 'perfect') { Sound.crunch(); shards(x, y + L.head * 0.4, 14, ['#ffe9b0', '#fff', '#f6b94c', FRUITS[d.sk.fruits[0]].juice]); buzz([10, 25, 10]); }
  else if (d.grade === 'good') Sound.munch(); else if (d.grade === 'lumpy') { Sound.clonk(); V.shake = 0.45; shards(x, y + L.head * 0.4, 8, ['#fff', '#f1f1ea', '#f9bf52']); buzz(90); } else if (d.grade === 'runny') Sound.drip(); else Sound.burnt();
  Sound.coin(d.combo); if (d.g.boss) { viewers = Math.round(viewers * ({ perfect: 1.18, good: 1.04 }[d.grade] || 0.86)); chat(d.grade); chat(d.grade); }
}

/* ── 안내 말풍선 ───────────────────────────── */
function hint() {
  const k = G, L = V.L; if (!k || k.endless || k.over) return null; const teach = k.stage === 0 && k.stat.sold < 4, fire = k.stage === 2 && k.t < 60;
  if (fire && (!k.pan || k.pan.state !== 'dip')) { const f = L.fire, x = f.x + f.w / 2, y = f.y - 16; if (k.T < 149 && !k.flame) return { txt: '식어요! 눌러서 강불', x, y }; if (k.T > 161 && k.flame) return { txt: '뜨거워요! 눌러서 약불', x, y }; }
  if (!teach) return null; const p = k.pan, open = k.openOrders();
  if (p && p.state === 'dip') return p.th > 0.18 ? { txt: '초록 칸에 오면 손 떼기', x: L.gauge.x + L.gauge.w / 2, y: L.gauge.y + L.gauge.h + 24, dir: -1 } : null;
  if (p) return { txt: '얼음물을 톡', x: L.slots[1].x + L.slots[1].w / 2, y: L.wide ? L.ice.y - 6 : L.ice.y - 8 };
  const s = k.ice.findIndex(q => q && q.ready && open.some(o => o.key === q.key)); if (s >= 0) { const b = L.slots[s]; return { txt: '톡 누르면 판매', x: b.x + b.w / 2, y: b.y - 10 }; }
  const st = k.handState(), h = L.hand; if (st === 'wrong') return { txt: '꼬치를 눌러 과일 빼기', x: h.x + h.w * 0.45, y: h.y - 8 };
  if (st === 'ready') return { txt: '냄비를 꾹 누르고 계세요', x: L.pan.x, y: L.pan.y - 8, pan: 1 };
  const hk = k.hand.join(''), o = k.freeOrders().find(q => q.key.startsWith(hk)); if (!o) return null; const b = L.bins[o.q[hk.length]]; return { txt: '주문서 왼쪽부터 꽂기', x: b.x + b.w / 2, y: b.y - 12, fruit: o.q[hk.length] };
}

/* ── 손가락과 마우스 ───────────────────────── */
let hold = null; const inb = (b, x, y, m) => x >= b.x - m && x <= b.x + b.w + m && y >= b.y - m && y <= b.y + b.h + m;
function serveAny() { const open = G.openOrders(); let s = -1; for (const o of open) { s = G.ice.findIndex(q => q && q.ready && q.key === o.key); if (s >= 0) break; } if (s < 0) s = G.ice.findIndex(q => q && q.ready); if (s >= 0) G.serve(s); else Sound.nope(); }
function tapIce(i) { const s = G.ice[i]; if (s && s.ready) G.serve(i); else if (G.pan && G.pan.state === 'lift') G.toIce(); else if (s) G.serve(i); }
cv.addEventListener('pointerdown', e => {
  Sound.init(); if (scene !== 'play' || !G || G.over || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); const x = e.clientX, y = e.clientY, L = V.L;
  for (let i = 0; i < L.bins.length; i++) if (inb(L.bins[i], x, y, 3)) { V.press['b' + i] = 0.1; G.addFruit(i); return; }
  if (G.cfg.fire && inb(L.fire, x, y, 6)) { V.press.fire = 0.12; G.toggleFire(); return; }
  for (let i = 0; i < 3; i++) if (inb(L.slots[i], x, y, 6)) { tapIce(i); return; }
  if (inb(L.panBox, x, y, 0) && !inb(L.hand, x, y, 0)) { if (G.panDown()) { hold = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (q) { /* 합성 입력 */ } } return; }
  if (inb(L.hand, x, y, 0)) { V.drag = { id: e.pointerId, x0: x, y0: y, x, y, on: false }; return; }
  if (y < L.yC) { const i = L.seatX.findIndex(s => Math.abs(s - x) < L.seatW / 2); const g = G.seats[i]; if (g) { const s = G.ice.findIndex(q => q && q.ready && g.orders.some((o, k) => !g.done[k] && o.join('') === q.key)); if (s >= 0) G.serve(s); } }
});
cv.addEventListener('pointermove', e => {
  const d = V.drag; if (!d || d.id !== e.pointerId || !G) return; d.x = e.clientX; d.y = e.clientY; if (!d.on && Math.hypot(d.x - d.x0, d.y - d.y0) > 22 && G.hand.length) d.on = true;
  if (d.on && inb(V.L.panBox, d.x, d.y, -6) && !inb(V.L.hand, d.x, d.y, 0)) { if (G.panDown()) hold = e.pointerId; V.drag = null; }
});
function up(e) {
  if (hold === e.pointerId) { hold = null; if (G) G.panUp(); } const d = V.drag; if (d && d.id === e.pointerId) { V.drag = null; if (!d.on && G && G.hand.length && e.type === 'pointerup') { const L = V.L, r = L.handR, x0 = L.hand.x + L.hand.w * 0.42 - skewerLenU(5) * r / 2, i = Math.floor((d.x - x0) / r / PITCH - 1.55 / PITCH); G.popFruit(clamp(i, 0, G.hand.length - 1) === i ? i : null); } }
}
addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('contextmenu', e => { if (e.target === cv) e.preventDefault(); });
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return; if (e.key === 'm' || e.key === 'M' || e.key === 'ㅡ') { toggleMute(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code;
  if (scene === 'pause' && (c === 'Escape' || c === 'KeyP')) { $('bResume').click(); return; }
  if (scene === 'result' && c === 'KeyR') { Sound.init(); retry(); return; }
  if (scene === 'map' || scene === 'shop' || scene === 'cert') { if (c === 'Escape') show('title'); return; }
  if (scene !== 'play' || !G) return; Sound.init(); if (c === 'Escape' || c === 'KeyP') { pause(); return; } const m = /^(?:Digit|Numpad)([1-6])$/.exec(c);
  if (m || c === 'Space' || c === 'Enter' || c === 'Backspace') e.preventDefault(); if (e.repeat && c !== 'Backspace') return;
  if (m) { V.press['b' + (m[1] - 1)] = 0.1; G.addFruit(m[1] - 1); } else if (c === 'Space') { if (G.panDown()) hold = 'key'; } else if (c === 'Backspace') G.popFruit(); else if (c === 'KeyF') { V.press.fire = 0.12; G.toggleFire(); } else if (c === 'Enter') { if (G.pan && G.pan.state === 'lift') G.toIce(); else serveAny(); } else if (c === 'KeyR') retry();
});
addEventListener('keyup', e => { if (e.code === 'Space' && hold === 'key') { hold = null; if (G) G.panUp(); } });
addEventListener('blur', () => { if (hold != null && G) { hold = null; G.panUp(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); Sound.suspend(); } else Sound.resume(); });
let rz; const refit = () => { resize(); placeLive(); hud(true); if (G) drawGame(G, now, null); else drawTitle(now); };
addEventListener('resize', () => { refit(); clearTimeout(rz); rz = setTimeout(refit, 150); });

/* ── 정산 ─────────────────────────────────── */
function finish() {
  const k = G, o = k.over, s = k.stat, first = !k.endless && !Save.stars[k.stage] && o.stars > 0; ['sold', 'perfect', 'runny', 'lumpy', 'burnt', 'left'].forEach(n => { Save[n] += s[n]; }); Save.combo = Math.max(Save.combo, k.bestCombo); Save.wallet += k.money;
  let rec = false; if (k.endless) { rec = k.money > Save.endBest; Save.endBest = Math.max(Save.endBest, k.money); Save.endDay = Math.max(Save.endDay, k.day); } else { rec = k.money > Save.best[k.stage]; Save.best[k.stage] = Math.max(Save.best[k.stage], k.money); Save.stars[k.stage] = Math.max(Save.stars[k.stage], o.stars); } Save.write();
  const ok = o.stars > 0; $('oNo').textContent = k.endless ? k.day + '일차까지 영업' : (k.stage + 1) + '단계 · ' + k.cfg.name;
  $('oHead').textContent = k.endless ? '별점 ' + k.rating.toFixed(1) + ', 폐업했습니다' : o.why === 'boss' ? '방송 사고! 오도독이 떠났어요' : ok ? (k.stage === 9 ? '탕후루 장인 탄생' : ['간신히 흑자', '줄 서는 집', '바삭의 경지'][o.stars - 1]) : '오늘은 적자예요';
  $('oStars').hidden = k.endless; $('oStars').setAttribute('aria-label', '별 ' + o.stars + '개'); $('oStars').innerHTML = [0, 1, 2].map(i => '<i' + (i < o.stars ? ' class="on" style="animation-delay:' + (0.25 + i * 0.28) + 's"' : '') + '></i>').join('');
  $('oMoney').textContent = won(k.money); $('oNext').textContent = k.endless ? (rec ? '무한 영업 최고 매출이에요' : '최고 매출 ' + won(Save.endBest)) : o.why === 'boss' ? '오도독 주문을 먼저 챙겨 보세요' : o.stars < 3 ? '별 ' + (o.stars + 1) + '개까지 ' + won(k.goals[o.stars] - k.money) + ' 남았어요' : rec ? '새 최고 매출이에요' : '최고 매출 ' + won(Save.best[k.stage]);
  $('oNums').innerHTML = [['바삭', s.perfect], ['이 깨짐', s.lumpy], ['줄줄·탐', s.runny + s.burnt], ['떠난 손님', s.left]].map(a => '<li><b>' + a[1] + '</b>' + a[0] + '</li>').join('');
  const used = new Set(), rv = []; k.reviews.slice().sort(() => Math.random() - 0.5).sort((a, b) => ({ lumpy: 0, burnt: 0, runny: 1, leave: 1, perfect: 2, good: 3 })[a[0]] - ({ lumpy: 0, burnt: 0, runny: 1, leave: 1, perfect: 2, good: 3 })[b[0]]).forEach(r => { if (rv.length > 2) return; const q = REVIEWS[r[0]].filter(x => !used.has(x[1])); if (!q.length || rv.filter(x => x[2] === r[0]).length > (k.reviews.some(z => z[0] !== r[0]) ? 1 : 2)) return; const x = pick(q); used.add(x[1]); rv.push([x[0], x[1], r[0], r[1]]); });
  $('oRevs').innerHTML = rv.map(r => '<li><span class="st" role="img" aria-label="리뷰 별점 ' + r[0] + '점">' + [1, 2, 3, 4, 5].map(i => '<i' + (i <= r[0] ? ' class="on"' : '') + '></i>').join('') + '</span><span>' + r[1] + '<small>' + GUEST_NAME[r[3]] + '</small></span></li>').join('');
  $('bNext').textContent = k.endless || !ok ? '바로 재도전' : k.stage < 9 ? (k.stage + 2) + '단계로' : '인증서 받기'; $('bNext').dataset.a = k.endless || !ok ? 'retry' : k.stage < 9 ? 'next' : 'cert'; $('bAgain').hidden = k.endless || !ok; $('bAgain').parentNode.style.gridTemplateColumns = $('bAgain').hidden ? '1fr' : '';
  show('result'); say($('oHead').textContent + ' ' + won(k.money)); if (ok) { Sound.win(); if (!k.endless) for (let i = 0; i < o.stars; i++) setTimeout(() => scene === 'result' && Sound.star(i), 330 + i * 280); } else Sound.lose();
  if (first && k.stage === 2) $('oNext').textContent = '무한 영업이 열렸어요';
}

/* ── 인증서 ───────────────────────────────── */
let blobUrl = '', blob = null, certN = 0;
function renderCert() { const n = ++certN; $('cName').value = Save.name; $('cNote').textContent = ''; const v = drawCard(Save, Save.name); v.toBlob(b => { if (n !== certN || !b) return; blob = b; if (blobUrl) URL.revokeObjectURL(blobUrl); blobUrl = URL.createObjectURL(b); $('cImg').src = blobUrl; }, 'image/png'); }
let nt; $('cName').addEventListener('input', () => { Save.name = $('cName').value.slice(0, 12); Save.write(); clearTimeout(nt); nt = setTimeout(() => { const p = $('cName').selectionStart; renderCert(); try { $('cName').setSelectionRange(p, p); } catch (e) { /* 무시 */ } }, 250); });
function saveCard() { if (!blobUrl) return; const a = document.createElement('a'); a.href = blobUrl; a.download = '탕후루-장인-인증서.png'; document.body.appendChild(a); a.click(); a.remove(); Sound.stamp(); $('cNote').textContent = '인증서를 저장했어요'; }
$('bSave').onclick = saveCard;
$('bShare').onclick = async () => { const f = blob && window.File ? new File([blob], 'tanghulu-master.png', { type: 'image/png' }) : null, data = f ? { files: [f], title: '탕후루 장인 인증서', text: '나는 ' + rankOf(Save.stars.reduce((a, b) => a + b, 0)) + '. 0.3초 늦으면 손님 이가 나가는 탕후루 가게' } : null; if (data && navigator.canShare && navigator.canShare(data)) { try { await navigator.share(data); } catch (e) { if (e.name !== 'AbortError') saveCard(); } } else { saveCard(); $('cNote').textContent = '이 기기는 바로 공유가 안 돼서 PNG로 저장했어요'; } };

/* ── 버튼 ─────────────────────────────────── */
function toggleMute() { Save.muted = !Save.muted; Sound.mute(Save.muted); Save.write(); muteUi(); } function muteUi() { $('bMute').setAttribute('aria-pressed', Save.muted); $('bMute').setAttribute('aria-label', Save.muted ? '소리 켜기' : '소리 끄기'); }
addEventListener('click', e => { Sound.init(); const b = e.target.closest('[data-go]'); if (b) { Sound.click(); show(b.dataset.go); } });
$('bMute').onclick = () => { toggleMute(); $('bMute').blur(); }; $('bStart').onclick = () => { Sound.init(); Sound.click(); prep(nextStage()); };
$('bEndless').onclick = () => { if (!endlessOpen()) { $('bEndless').textContent = '3단계를 먼저!'; Sound.nope(); return; } Sound.click(); prep(-1); };
$('bOpen').onclick = () => { Sound.init(); open(); }; $('bPause').onclick = pause; $('bResume').onclick = () => { last = 0; show('play'); }; $('bRetryP').onclick = retry; $('bQuit').onclick = () => show('title'); $('bAgain').onclick = retry; $('bCertR').onclick = () => show('cert');
$('bNext').onclick = () => { const a = $('bNext').dataset.a; Sound.click(); if (a === 'retry') retry(); else if (a === 'next') prep(cur + 1); else show('cert'); };

/* ── 매 프레임 ─────────────────────────────── */
function frame(ts) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016); last = ts; now += dt;
  if (scene === 'play' && G) {
    if (!G.over) { acc += dt * speed; while (acc >= 1 / 120 && !G.over) { G.step(1 / 120); acc -= 1 / 120; if (QA) QA(1 / 120); } }
    else if ((slow -= dt) <= 0) { drawGame(G, now, null); finish(); return; }
    if (!$('live').hidden) { const b = G.seats.find(g => g && g.boss && g.state !== 'out'); if (!b) $('live').hidden = true; else if ((chatT -= dt) < 0) { chatT = 1.3 + Math.random(); viewers += Math.round(viewers * 0.004 * Math.random()); $('viewers').textContent = viewers.toLocaleString('ko-KR') + '명 시청'; chat('idle'); } }
    hud();
  }
  tickView(dt); Sound.ambience(G ? G.T : 0, !!(G && G.pan && G.pan.state === 'dip'), scene === 'play' && G && !G.over);
  if (G && (scene === 'play' || scene === 'pause' || scene === 'ready' || scene === 'result')) { if (scene !== 'result' || V.W) drawGame(G, now, scene === 'play' ? hint() : null); } else drawTitle(now);
}
let QA = null;
Sound.mute(Save.muted); muteUi(); resize(2); show('title');
(document.fonts && document.fonts.load ? Promise.all([document.fonts.load('20px Bagel', '탕후루'), document.fonts.load('600 14px PlexKR', '손님')]) : Promise.resolve()).catch(() => {}).then(() => { V.back = null; V.tile = null; });
requestAnimationFrame(frame);
