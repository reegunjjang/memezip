'use strict';
const $ = id => document.getElementById(id), KEY = 'memezip-pcbang-v1', won = Slip.won;
const el = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; if (tag === 'button') e.type = 'button'; return e; };
const FRESH = { stars: Array(10).fill(0), best: Array(10).fill(0), wallet: 0, up: {}, met: {}, endless: { money: 0, t: 0 }, learn: {}, mute: false, runs: 0 };
let save = load(), G = null, raf = 0, last = 0, paused = false, mode = null, chatT = 0, guideT = 0, guided = false, result = null, dlgClose = null, teaKey = false, rub = null, tiles = [], pots = [], frys = [], slots = [];

function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.stars)) return { ...structuredClone(FRESH), ...s }; } catch (e) { /* 저장소가 막혀 있어도 게임은 된다 */ } return structuredClone(FRESH); }
function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 무시 */ } }
const stars = n => `<span class="stars" role="img" aria-label="별 ${n}개">${[0, 1, 2].map(i => `<svg viewBox="0 0 20 20" class="${i < n ? 'y' : ''}"><path d="M10 1.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L10 15l-5.300 3 1.100-6L1.400 7.800l6-.8z"/></svg>`).join('')}</span>`;
const nextStage = () => { const i = save.stars.findIndex(s => !s); return i < 0 ? 9 : i; };
const open = i => i === 0 || save.stars[i - 1] > 0;

/* ---------- 화면 이동 ---------- */
function go(s) {
  document.body.dataset.screen = s; $('modal').hidden = true; dlgClose = null;
  if (s !== 'game') { cancelAnimationFrame(raf); raf = 0; G = null; Snd.music(false); Snd.pour(false); }
  if (s === 'title') title(); if (s === 'map') map(); if (s === 'shop') shop(); if (s === 'dex') dex();
}
function title() {
  const n = nextStage(), done = save.stars.every(Boolean);
  $('startBtn').textContent = save.runs ? (done ? '10일차 다시 뛰기' : `${n + 1}일차 출근하기`) : '출근하기';
  $('titleLine').textContent = save.endless.money ? `무한 야근 최고 매출 ${won(save.endless.money)}` : '주문·자리 사수 타이쿤';
}
function titleArt() {
  const cast = [['student', 'wait', 2, 'cash'], ['vet', 'rage', 5, 'boom'], ['aunt', 'happy', 3, ''], ['streamer', 'rage', 7, 'boom'], ['kid', 'wait', 1, 'dog']], order = innerWidth > innerHeight ? cast : [['univ', 'idle', 8], ['streamer', 'rage', 7], ['night', 'sleep', 9], ['student', 'wait', 2], ['vet', 'rage', 5], ['aunt', 'happy', 3]];
  $('titleRow').innerHTML = order.map(([id, m, n]) => Art.seat(n).replace('<svg ', `<svg class="m-${m} busy ${m === 'rage' ? 'rage' : ''}" `).replace('<g class="who"></g>', `<g class="who">${Art.guest(id)}</g>`)).join('');
}
function map() {
  $('mapSum').textContent = `모은 별 ${save.stars.reduce((a, b) => a + b, 0)} / 30`; const box = $('days'), cur = nextStage(); box.textContent = '';
  STAGES.forEach((s, i) => {
    const b = el('day' + (i === cur && !save.stars[i] ? ' now' : ''), `<b class="n">${i + 1}</b><strong>${s.name}</strong><small>${open(i) ? (save.best[i] ? '최고 ' + won(save.best[i]) : s.twist) : '앞 근무를 먼저 마치세요'}</small><span class="st">${stars(save.stars[i])}</span>`, 'button');
    b.disabled = !open(i); b.onclick = () => { Snd.play('ui'); intro(i); }; box.append(b);
  });
}
function shop() {
  $('wallet').textContent = `통장 잔액 ${won(save.wallet)}`; const box = $('goods'); box.textContent = '';
  for (const g of GOODS) {
    const lv = save.up[g.id] || 0, max = lv >= g.cost.length, d = el('good', `<b>${g.name}<span class="lv" role="img" aria-label="${lv}단계">${g.cost.map((_, i) => `<i class="${i < lv ? 'y' : ''}"></i>`).join('')}</span></b><p>${g.desc[Math.min(lv, g.cost.length - 1)]}</p>`), b = el('btn', max ? '구매 완료' : won(g.cost[lv]), 'button');
    b.setAttribute('aria-label', `${g.name} ${b.textContent}`); b.disabled = max || save.wallet < g.cost[lv];
    b.onclick = () => { save.wallet -= g.cost[lv]; save.up[g.id] = lv + 1; store(); Snd.play('coin'); shop(); }; d.append(b); box.append(d);
  }
}
function dex() {
  const met = FOLKS.filter(f => save.met[f.id]).length; $('dexSum').textContent = `지금까지 만난 단골 ${met} / ${FOLKS.length}명`;
  $('folks').innerHTML = FOLKS.map(f => { const n = save.met[f.id] || 0; return `<div class="folk ${n ? '' : 'no'}">${Art.portrait(f.id, 'idle')}<div><b>${n ? f.name : '아직 못 만난 손님'}</b><p>${n ? `${f.desc}<br>${n}번 방문` : '근무하다 보면 앉아 있습니다.'}</p></div></div>`; }).join('');
}

/* ---------- 대화창 ---------- */
function dialog(head, html, btns, onClose) {
  const d = $('dialog'); d.innerHTML = `<header class="bar"><h2>${head}</h2></header><div class="dbody">${html}</div>`; d.setAttribute('aria-label', head); const body = d.lastChild;
  const row = el(btns.length > 1 ? 'two' : ''); btns.forEach(([t, f, c]) => { const b = el('btn ' + (c || ''), t, 'button'); if (c && c.includes('go') || btns.length === 1) b.style.gridColumn = '1/-1'; b.style.width = '100%'; b.onclick = () => { Snd.boot(); Snd.play('ui'); f(b); }; row.append(b); });
  body.append(row); dlgClose = onClose || null; $('modal').hidden = false; $('modal').scrollTop = 0; d.focus({ preventScroll: true });
}
const PIC = ['tea', 'dog', 'ramen', 'boom', 'cash', 'hopper', 'ramen', 'router', 'zzz', 'boss'];
const pic = k => k === 'router' ? Art.router : k === 'hopper' ? Art.portrait('hopper', 'sly') : k === 'boss' ? Art.portrait('boss', 'mad') : Art.ico(k);
function intro(i) {
  mode = i; const s = i < 0 ? ENDLESS : STAGES[i];
  dialog(i < 0 ? '무한 야근' : `${i + 1}일차 근무 안내`, `<div><h3>${s.name}</h3><p>${s.when}</p></div><div class="new">${pic(i < 0 ? 'boom' : PIC[i])}<div><b>${s.twist}</b>${s.tip}</div></div>
    <div class="goal"><span>${i < 0 ? '최고 매출' : '목표 매출'}</span><span>${i < 0 ? won(save.endless.money) : won(s.target)}</span></div>
    <p class="keys">자리는 ${s.seats === 4 ? '<kbd>Q</kbd><kbd>W</kbd> <kbd>A</kbd><kbd>S</kbd>' : '<kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd> <kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>' + (s.seats > 6 ? ' <kbd>Z</kbd><kbd>X</kbd><kbd>C</kbd>' : '')}, 주방은 <kbd>J</kbd><kbd>K</kbd><kbd>L</kbd>, 충전 시간은 숫자 키</p>`,
    [['출근 찍기', () => start(i), 'go']], () => { $('modal').hidden = true; dlgClose = null; if (!G) go(document.body.dataset.screen === 'game' ? 'title' : document.body.dataset.screen); });
}

/* ---------- 근무 시작 ---------- */
const KEYS = { 2: ['KeyQ', 'KeyW', 'KeyA', 'KeyS'], 3: ['KeyQ', 'KeyW', 'KeyE', 'KeyA', 'KeyS', 'KeyD', 'KeyZ', 'KeyX', 'KeyC'] };
function start(i) {
  go('game'); mode = i; const cfg = i < 0 ? ENDLESS : STAGES[i]; paused = false; result = null; teaKey = false; rub = null; guided = false; chatT = 0;
  G = new Shift(cfg, save.up, { emit: on }); save.runs++; store();
  $('stageName').textContent = i < 0 ? '카운터 관리: 무한 야근' : `카운터 관리: ${i + 1}일차 ${cfg.name}`; $('clockL').textContent = i < 0 ? '버틴 시간' : '교대까지';
  $('track').innerHTML = '<i id="fill"></i>' + (i < 0 ? '' : [1, STAR2, STAR3].map(k => `<u data-k="${k}" style="left:${k / STAR3 * 100}%"></u>`).join(''));
  build(cfg); $('router').hidden = true; $('router').innerHTML = Art.router + '공유기 연타!<i>인터넷이 끊겨 모두 급해졌습니다</i>'; $('patrol').hidden = true; $('floor').classList.remove('lagging');
  chat('사장', i < 0 ? '교대 알바가 잠수 탔다. 네가 해라.' : '교대까지 30분만 부탁한다.'); hud(true);
  Snd.boot(); Snd.music(true); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
function build(cfg) {
  const c = cfg.seats === 4 ? 2 : 3, f = $('floor'); f.textContent = ''; f.style.setProperty('--c', c); f.style.setProperty('--r', cfg.seats / c); f.dataset.c = c;
  tiles = G.seats.map((s, i) => {
    const t = el('tile'); t.dataset.i = i;
    t.innerHTML = `<div class="cap"><span class="no">${i + 1}번</span><span class="tm"></span><kbd>${KEYS[c][i][3]}</kbd></div><div class="scene">${Art.seat(i + 1)}</div><button class="hit" type="button"></button>`;
    f.append(t); return { t, tm: t.querySelector('.tm'), who: t.querySelector('.who'), svg: t.querySelector('svg'), hit: t.querySelector('.hit'), sig: '', ask: null, pad: null, bar: null, cust: null };
  });
  const cook = (kind, i, label) => { const b = el('cook', `<div class="pg"><i></i></div>${Art[kind]}${i ? '' : `<kbd>${kind === 'pot' ? 'J' : 'K'}</kbd>`}<span class="tx"></span>`, 'button'); b.dataset[kind] = i; b.setAttribute('aria-label', label); return { b, p: b.querySelector('.pg i'), tx: b.querySelector('.tx'), sig: '' }; };
  const fill = (box, kind, list, id, label) => {
    box.textContent = ''; if (!G.has(id)) { box.append(el('cook shut', kind === 'pot' ? '화구 준비 중<br>3일차 개시' : '튀김기 준비 중<br>2일차 개시')); return []; }
    return list.map((_, i) => { const o = cook(kind, i, label); box.append(o.b); return o; });
  };
  pots = fill($('pots'), 'pot', G.pots, 'ramen', '짜장라면 냄비'); frys = fill($('frys'), 'fry', G.frys, 'dog', '핫도그 튀김기');
  $('tea').innerHTML = `${Art.tea}<kbd>L</kbd><span class="tx">꾹 누르기</span>`; const tr = $('tray'); tr.innerHTML = '<span>쟁반</span>'; tr.style.setProperty('--n', G.trayMax);
  slots = Array.from({ length: G.trayMax }, (_, i) => { const b = el('slot', '', 'button'); b.dataset.slot = i; tr.append(b); return { b, sig: null }; });
}

/* ---------- 매 프레임 ---------- */
function loop(t) {
  raf = requestAnimationFrame(loop); const dt = Math.min(.3, Math.max(0, t - last) / 1000); last = t; if (!G || paused) return;
  /* 느린 기기에서도 시간이 늘어지지 않게 잘게 나눠 계산한다 */
  for (let r = dt; r > 0 && G && !G.over; r -= .05) G.step(Math.min(.05, r)); if (!G) return; render(); hud(); chatT -= dt; if ((guideT -= dt) <= 0) { guideT = .25; guide(); }
}
const pad2 = n => String(n).padStart(2, '0');
function hud(force) {
  const c = G.cfg, left = G.endless ? G.t : Math.max(0, 1800 * (1 - G.t / c.dur)), s = `${pad2(Math.floor(left / 60))}:${pad2(Math.floor(left % 60))}`;
  if ($('clock').textContent !== s) { $('clock').textContent = s; const hot = !G.endless && c.dur - G.t < 10; $('clock').parentNode.classList.toggle('hot', hot); }
  const m = won(G.money); if (force || $('money').textContent !== m) {
    $('money').textContent = m; $('fill').style.transform = `scaleX(${G.endless ? Math.min(1, G.money / Math.max(1, save.endless.money || 100000)) : Math.min(1, G.money / (c.target * STAR3))})`; $('track').querySelectorAll('u').forEach(u => u.classList.toggle('ok', G.money >= c.target * u.dataset.k));
  }
  const cb = G.combo > 1 ? `${G.combo}콤보` : ''; if ($('combo').textContent !== cb) $('combo').textContent = cb;
  if (force || +$('pips').dataset.n !== G.hearts) { $('pips').dataset.n = G.hearts; $('pips').innerHTML = [0, 1, 2, 3, 4].map(i => `<i class="${i < G.hearts ? 'y' : ''}"></i>`).join(''); $('pips').setAttribute('aria-label', `5칸 중 ${Math.max(0, G.hearts)}칸`); }
  if ($('queue').textContent !== String(G.queue.length)) { $('queue').textContent = G.queue.length; $('queue').parentNode.classList.toggle('full', G.queue.length >= 4); }
}
const clockOf = s => s >= 3600 ? `${Math.floor(s / 3600)}:${pad2(Math.floor(s / 60 % 60))}` : `${pad2(Math.floor(s / 60))}:${pad2(Math.floor(s % 60))}`;
function render() {
  G.seats.forEach((s, i) => {
    const o = tiles[i], n = s.need, late = n && n.pat / n.max < .35, k = n ? n.k : '';
    const mood = s.st === 'squat' ? 'sly' : k === 'rage' ? 'rage' : k === 'sleep' ? 'sleep' : n ? (late ? 'mad' : 'wait') : s.happy > G.t ? 'happy' : 'idle';
    const cls = `tile ${s.st === 'busy' ? (k === 'rage' ? 'busy rage' : late ? 'busy late' : n ? 'busy need' : 'busy') : s.st}${n || s.st === 'squat' ? ' ask-on' : ''}`;
    const sig = [s.st, k, n && n.items ? n.items.map(x => x.id + x.ok) : '', n && n.n, s.n, s.dirt, s.menu, s.cust && s.cust.f.id, mood, cls].join();
    if (sig !== o.sig) { o.sig = sig; paint(s, o, n, cls, mood); }
    if (o.bar && n) o.bar.style.transform = `scaleX(${Math.max(0, n.pat / n.max)})`;
    const tm = s.st === 'busy' ? clockOf(s.cust.left) : s.st === 'empty' ? '빈자리' : s.st === 'dirty' ? '청소' : '미결제'; if (o.tm.textContent !== tm) o.tm.textContent = tm;
  });
  const PT = { empty: '짜장라면', boil: '끓는 중', ready: '물 버려!', mix: '비벼!', over: '불었다' }, FT = { empty: '핫도그', fry: '튀기는 중', ready: '꺼내!', burnt: '숯 됐다' };
  G.pots.forEach((p, i) => { const o = pots[i]; if (o) station(o, p, PT, p.st === 'boil' ? p.t / COOK.boil : p.st === 'ready' ? 1 - p.t / COOK.boilOk : p.st === 'mix' ? 1 - p.n / COOK.mix : 0); });
  G.frys.forEach((p, i) => { const o = frys[i]; if (o) station(o, p, FT, p.st === 'fry' ? p.t / COOK.fry : p.st === 'ready' ? 1 - p.t / COOK.fryOk : 0); });
  const t = G.tea, te = $('tea'); te.style.setProperty('--l', Math.min(1, t.lvl).toFixed(3)); te.classList.toggle('pour', t.hold); te.classList.toggle('spl', t.spill > 0); te.classList.toggle('ready', t.hold && t.lvl >= COOK.teaMin);
  const tx = t.spill > 0 ? '쏟았다' : t.hold ? (t.lvl >= COOK.teaMin ? '지금 떼!' : '따르는 중') : t.lvl > 0 ? '조금만 더' : '꾹 누르기', q = te.querySelector('.tx'); if (q.textContent !== tx) q.textContent = tx;
  const rage = G.seats.some(s => s.need && s.need.k === 'rage');
  slots.forEach((o, i) => { const it = G.tray[i], cure = it && it.id === 'tea' && rage, sig = it ? it.u + (it.bin ? 'b' : '') + (cure ? 'c' : '') : ''; if (sig === o.sig) return; o.sig = sig; o.b.className = 'slot' + (it && it.bin && !cure ? ' bin' : '') + (cure ? ' cure' : ''); o.b.innerHTML = it ? Art.ico(it.id) + (it.bin && !cure ? '한 번 더<br>버리기' : '') : ''; o.b.setAttribute('aria-label', it ? MENU[it.id].name + (cure ? ' 건네서 진정시키기' : ' 버리기') : '빈 칸'); });
}
function station(o, p, names, v) { o.p.style.transform = `scaleX(${v.toFixed(3)})`; if (o.sig === p.st) return; o.sig = p.st; o.b.className = 'cook ' + p.st; o.tx.textContent = names[p.st]; }
function paint(s, o, n, cls, mood) {
  o.t.className = cls; const id = s.st === 'squat' ? 'hopper' : s.cust ? s.cust.f.id : '';
  const token = s.st === 'squat' ? 'h' : s.cust; if (o.cust !== token) { o.cust = token; o.who.innerHTML = id ? Art.guest(id) : ''; o.who.setAttribute('class', 'who' + (id ? ' in' : '')); }
  o.svg.setAttribute('class', `m-${mood} ${s.st === 'dirty' ? 'd' + s.dirt : ''}`);
  if (o.ask) o.ask.remove(); if (o.pad) o.pad.remove(); o.ask = o.pad = o.bar = null; let html = '', say = `${s.i + 1}번 자리 `;
  if (n) {
    const left = `<span class="taps">${n.n}연타</span>`;
    if (n.k === 'order') { html = `<div class="${n.items.length > 1 ? 'two' : ''}">${n.items.map(x => Art.ico(x.id, x.ok ? 'ok' : '')).join('')}</div>`; say += n.items.filter(x => !x.ok).map(x => MENU[x.id].name).join(', ') + ' 주문'; }
    else if (n.k === 'charge') { const w = n.money ? n.h + '천원' : n.h + '시간'; html = Art.ico('cash') + w; say += w + ' 충전 요청'; if (s.menu) { o.pad = el('pad', `<p>${s.i + 1}번: ${n.money ? w + '어치' : w}</p>` + [1, 2, 3, 5].map(h => `<button type="button" data-h="${h}">${h}시간</button>`).join('')); o.pad.dataset.i = s.i; place(o); } }
    else if (n.k === 'rage') { html = Art.ico('boom') + left; say += '키보드 내리치는 중, 눌러서 진정'; } else { html = Art.ico('zzz') + left; say += '자는 중, 눌러서 깨우기'; }
  } else if (s.st === 'squat') { html = `무단<br>착석<br><span class="taps">${s.n}연타</span>`; say += '무단 착석, 눌러서 쫓아내기'; } else say += s.st === 'dirty' ? '청소하기' : s.st === 'empty' ? '빈자리' : s.cust.f.name;
  if (html && !s.menu) { o.ask = el('ask', html + (n ? '<div class="pt"><i></i></div>' : '')); if (o.askK === n) o.ask.style.animation = 'none'; o.askK = n; o.t.append(o.ask); o.bar = o.ask.querySelector('.pt i'); }
  o.hit.setAttribute('aria-label', say);
}

/* 자리 칸이 작아도 충전 버튼은 손가락 크기를 지킨다 */
function place(o) {
  const f = $('floor'), t = o.t, w = Math.max(t.offsetWidth, 136), h = Math.max(t.offsetHeight, 128), p = o.pad.style, fit = (v, max) => Math.max(0, Math.min(max, v));
  p.width = w + 'px'; p.height = h + 'px'; p.left = fit(t.offsetLeft + (t.offsetWidth - w) / 2, f.clientWidth - w) + 'px'; p.top = fit(t.offsetTop + (t.offsetHeight - h) / 2, f.clientHeight - h) + 'px'; f.append(o.pad);
}

/* ---------- 말풍선, 효과 ---------- */
function chat(who, text) { chatT = 2.6; if (guided) return; const c = $('chat'); c.className = 'chat'; c.innerHTML = `<b>${who}</b><span>${text}</span>`; }
function pop(s, text, bad) { const box = s ? tiles[s.i].t : $('chat'); if (!s) return; const p = el('pop' + (bad ? ' bad' : ''), text); box.append(p); setTimeout(() => p.remove(), 900); }
function kick(node, cls, ms = 300) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); setTimeout(() => node.classList.remove(cls), ms); }
const learn = k => { if ((save.learn[k] || 0) < 3) { save.learn[k] = (save.learn[k] || 0) + 1; store(); } };
const line = (s, k) => { const c = s.cust || s.gone; if (c) chat(`${s.i + 1}번 ${c.f.name}`, c.f.say[k]); };
const talk = (s, k, p = .5) => { if (chatT <= 0 || Math.random() < p) line(s, k); };
function on(e, s, v) {
  const t = s && tiles[s.i], P = Snd.play;
  switch (e) {
    case 'pay': if (s && v) pop(s, (v > 0 ? '+' : '−') + Math.abs(v).toLocaleString('ko-KR'), v < 0); break;
    case 'door': P('door'); break; case 'full': case 'lost': chat('대기 손님', '자리가 없네, 옆 건물로 가자'); break;
    case 'sit': talk(s, 'in', .3); break;
    case 'need': P(v === 'rage' ? 'slam' : v === 'sleep' ? 'snore' : 'bell'); talk(s, v === 'sleep' ? 'bye' : v, v === 'rage' ? 1 : .4); break;
    case 'served': P('coin'); s.happy = G.t + 1.2; learn('serve'); break; case 'half': P('coin'); break;
    case 'noFood': P('nope'); kick(t.t, 'nope'); chat('카운터', `쟁반에 ${MENU[v].name}가 없어요`.replace('라면가', '라면이')); break;
    case 'menu': P('tap'); break; case 'charged': P('charge'); s.happy = G.t + 1.2; learn('charge'); break;
    case 'wrong': P('nope'); kick(t.t, 'nope'); chat(`${s.i + 1}번 ${s.cust.f.name}`, '그 시간이 아닌데요?'); break;
    case 'wipe': P('wipe'); kick(t.t, 'touch', 140); break; case 'clean': P('clean'); learn('clean'); break;
    case 'soothe': P('soothe'); kick(t.t, 'touch', 140); break; case 'nudge': P('tap'); kick(t.t, 'touch', 140); break;
    case 'calm': P('calm'); s.happy = G.t + 1.6; learn('calm'); chat(`${s.i + 1}번 ${s.cust.f.name}`, v ? '……아이스티 맛있네요' : '죄송합니다, 제가 흥분해서'); break;
    case 'woke': P('hop'); learn('wake'); chat(`${s.i + 1}번 ${s.cust.f.name}`, '안 잤어요. 눈만 감았어요'); break;
    case 'selfWake': chat(`${s.i + 1}번 ${s.cust.f.name}`, '헉, 몇 시야'); break;
    case 'broken': P('broken'); kick(t.t, 'nope'); chat('카운터', '키보드가 두 동강 났습니다'); break;
    case 'mad': P('mad'); line(s, 'mad'); pop(s, '환불!', true); break; case 'bye': talk(s, 'bye', .5); break;
    case 'hurt': kick($('pips'), 'low', 350); if (navigator.vibrate) try { navigator.vibrate(60); } catch (x) { /* 무시 */ } break;
    case 'heart': chat('사장', '요즘 알바 잘 뽑았네. 기분 한 칸 회복'); break;
    case 'squat': P('shoo'); chat('메뚜기', '저 친구 기다리는 거예요, 진짜로'); break; case 'shoo': P('shoo'); kick(t.t, 'touch', 140); break;
    case 'squatOut': P('hop'); learn('squat'); chat('메뚜기', '아 거의 다 왔었는데'); break; case 'squatWin': P('mad'); chat('카운터', '메뚜기가 공짜로 놀다 갔습니다'); break;
    case 'potOn': case 'fryOn': P('sizzle'); break; case 'potReady': case 'fryReady': P('ready'); break; case 'drain': P('drain'); break; case 'mix': P('mix'); break;
    case 'potOver': chat('카운터', '짜장라면이 불어 터졌습니다'); P('burnt'); break; case 'burnt': chat('카운터', '핫도그가 숯이 됐습니다'); P('burnt'); break;
    case 'tray': P('tray'); learn(v === 'dog' ? 'dog' : v); break; case 'trayFull': P('nope'); kick($('tray'), 'full'); chat('카운터', '쟁반이 꽉 찼어요. 먼저 갖다 주세요'); break;
    case 'trash': P('trash'); break; case 'binAsk': P('tap'); break; case 'early': P('nope'); break;
    case 'pour': Snd.pour(true); break; case 'pourEnd': Snd.pour(false); break; case 'spill': Snd.pour(false); P('spill'); chat('카운터', '아이스티가 넘쳤습니다'); break; case 'teaPerfect': P('ready'); break;
    case 'lag': P('lag'); $('router').hidden = false; $('floor').classList.add('lagging'); chat('전체 손님', '야 나만 렉 걸려?'); break;
    case 'routerHit': P('tap'); kick($('router'), 'hitt', 150); break;
    case 'lagEnd': $('router').hidden = true; $('floor').classList.remove('lagging'); if (v) { P('net'); learn('lag'); chat('전체 손님', '오 살아났다'); } break;
    case 'bossWarn': P('boss'); patrol('5초 뒤 사장님 순찰'); chat('사장', '건물 앞이다. 매장 깨끗하지?'); break; case 'bossHere': patrol('순찰 중! 치워!'); break;
    case 'bossGo': $('patrol').hidden = true; if (v) { P('mad'); chat('사장', `문제 있는 자리 ${v}곳. 벌금이다`); } else { P('calm'); chat('사장', '웬일로 깨끗하네. 보너스다'); } break;
    case 'over': end(v); break;
  }
  if (e === 'lag' || e === 'routerHit') $('router').querySelectorAll('.rl').forEach((c, i) => c.classList.toggle('y', G.lag && i < Math.floor((6 - G.lag.n) * 4 / 6)));
}
function patrol(text) { const p = $('patrol'); if (p.hidden) { p.innerHTML = `<div class="guy">${Art.portrait('boss', 'mad', { box: '-40 22 80 92' })}<b></b></div>`; p.hidden = false; } p.querySelector('b').textContent = text; }

/* 처음 만나는 일은 할 때까지 콕 집어 알려 준다 */
function guide() {
  document.querySelectorAll('.pulse').forEach(x => x.classList.remove('pulse')); const need = k => (save.learn[k] || 0) < 2, find = f => G.seats.find(f); let g = null;
  const r = find(s => s.need && s.need.k === 'rage'), sq = find(s => s.st === 'squat'), z = find(s => s.need && s.need.k === 'sleep'), ch = find(s => s.need && s.need.k === 'charge'), od = G.seats.filter(s => s.need && s.need.k === 'order'), dirty = find(s => s.st === 'dirty');
  const can = od.find(s => s.need.items.some(x => !x.ok && G.tray.some(t => t.id === x.id))), wants = id => od.some(s => s.need.items.some(x => !x.ok && x.id === id)) && !G.tray.some(t => t.id === id);
  if (G.lag && need('lag')) g = [$('router'), '공유기를 연타해 인터넷을 살리세요'];
  else if (r && need('calm')) g = [tiles[r.i].t, `${r.i + 1}번 샷건! 연타하거나 쟁반의 아이스티를 누르세요`];
  else if (can && need('serve')) g = [tiles[can.i].t, `쟁반에 준비됐어요. ${can.i + 1}번 자리를 눌러 전달하세요`];
  else if (ch && need('charge')) g = [tiles[ch.i].t, ch.menu ? '말한 시간과 같은 버튼을 누르세요' : `${ch.i + 1}번 충전 요청. 자리를 눌러 시간을 고르세요`];
  else if (wants('tea') && need('tea')) g = [$('tea'), G.tea.hold ? '초록 선에 닿으면 손을 떼세요' : '아이스티를 꾹 누르고 있으세요'];
  else if (wants('dog') && need('dog')) { const p = G.frys[0]; if (p.st !== 'fry') g = [frys[0].b, p.st === 'ready' ? '노릇해졌어요. 지금 꺼내세요' : p.st === 'burnt' ? '탄 핫도그를 눌러 버리세요' : '튀김기를 눌러 핫도그를 튀기세요']; }
  else if (wants('ramen') && need('ramen')) { const j = Math.max(0, G.pots.findIndex(p => p.st !== 'empty')), p = G.pots[j]; if (p.st !== 'boil') g = [pots[j].b, p.st === 'ready' ? '물이 끓었어요. 눌러서 물을 버리세요' : p.st === 'mix' ? '세 번 눌러 소스를 비비세요' : p.st === 'over' ? '불어 터진 면은 눌러 버리세요' : '냄비를 눌러 면을 넣으세요']; }
  else if (sq && need('squat')) g = [tiles[sq.i].t, `${sq.i + 1}번은 돈 안 낸 메뚜기. 연타로 쫓아내세요`];
  else if (z && need('wake')) g = [tiles[z.i].t, `${z.i + 1}번이 잡니다. 연타로 깨우세요`];
  else if (dirty && need('clean')) g = [tiles[dirty.i].t, `${dirty.i + 1}번 자리를 문지르거나 연타해 치우세요`];
  if (g) { g[0].classList.add('pulse'); guided = true; const c = $('chat'); if (c.textContent !== g[1]) { c.className = 'chat guide'; c.textContent = g[1]; } }
  else if (guided) { guided = false; chat('카운터', '그렇죠, 잘하고 있어요'); }
}

/* ---------- 결산 ---------- */
function end(r) {
  const g = G, i = mode, cfg = g.cfg; cancelAnimationFrame(raf); raf = 0; Snd.music(false); Snd.pour(false); paused = true; $('router').hidden = true; $('patrol').hidden = true;
  const old = i < 0 ? save.endless.money : save.best[i], best = r.money > old;
  if (i >= 0) { save.stars[i] = Math.max(save.stars[i], r.stars); if (r.clear) save.best[i] = Math.max(save.best[i], r.money); } else if (best) save.endless = { money: r.money, t: Math.round(r.t) };
  save.wallet += r.wage; for (const k in g.stat.met) save.met[k] = (save.met[k] || 0) + g.stat.met[k]; store();
  const fired = r.why === 'fired' && i >= 0, mins = `${Math.floor(r.t / 60)}분 ${Math.floor(r.t % 60)}초`, D = new Date(), top = Object.keys(g.stat.met).sort((a, b) => g.stat.met[b] - g.stat.met[a])[0];
  result = { title: i < 0 ? `무한 야근 ${mins} 버팀` : `${i + 1}일차 ${cfg.name}`, date: `${D.getFullYear()}. ${D.getMonth() + 1}. ${D.getDate()}.`, endless: i < 0, stars: r.stars, money: r.money, lines: r.lines, wage: r.wage, kind: KINDS[r.kind], stat: g.stat, fired, guest: top };
  Snd.play(r.clear || (i < 0 && best) ? 'win' : 'lose'); setTimeout(() => { if (G === g) showResult(r, i, cfg, best); }, 700);
}
function showResult(r, i, cfg, best) {
  const head = i < 0 ? `${Math.floor(r.t / 60)}분 ${Math.floor(r.t % 60)}초 버텼다` : r.clear ? '교대 완료!' : r.why === 'fired' ? '내일부터 나오지 마' : '매출이 모자라다', L = r.lines;
  const btns = [['명세서 PNG 저장', saveSlip, 'go']]; if (r.clear && i < 9) btns.push([`${i + 2}일차 출근`, () => intro(i + 1), 'gn']); else btns.push([r.clear && i === 9 ? '무한 야근 도전' : '다시 뛰기', () => intro(r.clear && i === 9 ? -1 : i), 'gn']);
  btns.push(['비품 구매', () => go('shop')]); if (r.clear) btns.push(['다시 뛰기', () => intro(i)]); btns.push(['처음으로', () => go('title')]);
  dialog('근무 결산', `<div class="res"><div><h3>${head}</h3><span>매출 ${won(r.money)}${i < 0 ? '' : ` / 목표 ${won(cfg.target)}`}${best && r.money ? ' (신기록)' : ''}</span></div>${i < 0 ? '' : stars(r.stars)}</div>
    <div class="kindb">${Art.portrait('alba', r.clear || i < 0 ? 'happy' : 'mad')}<div><b>${KINDS[r.kind][0]}</b><p>${KINDS[r.kind][1]}</p></div></div>
    <div class="lines">${Object.keys(Slip.LABEL).filter(k => L[k]).map(k => `<div class="${L[k] < 0 ? 'm' : ''}"><span>${Slip.LABEL[k]}</span><span>${L[k] < 0 ? '−' : ''}${won(Math.abs(L[k]))}</span></div>`).join('')}<div class="t"><span>실수령액</span><span>${won(r.wage)}</span></div></div>`, btns);
  const row = $('dialog').querySelector('.two'); if ((row.children.length - 1) % 2) row.lastChild.style.gridColumn = '1/-1';
}
async function saveSlip(b) {
  if (b.disabled) return; const old = b.textContent; b.disabled = true; b.textContent = '인쇄 중'; Snd.play('print');
  try {
    const blob = await Slip.blob(result), url = URL.createObjectURL(blob), name = 'PC방-알바-명세서.png', a = el('', '', 'a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    const d = $('dialog'); let im = d.querySelector('.slipimg'); if (!im) { im = el('slipimg', '', 'img'); im.alt = `PC방 알바 명세서, 실수령액 ${won(result.wage)}`; d.querySelector('.dbody').prepend(im); } if (im.src) URL.revokeObjectURL(im.src); im.src = url; $('modal').scrollTop = 0;
    b.textContent = '다시 저장'; const file = typeof File === 'function' && new File([blob], name, { type: 'image/png' });
    if (file && navigator.canShare && navigator.canShare({ files: [file] }) && !d.querySelector('.share')) { const s = el('btn share', '친구에게 보내기', 'button'); s.style.gridColumn = '1/-1'; s.onclick = () => navigator.share({ files: [file], title: document.title }).catch(() => {}); b.after(s); }
  } catch (e) { b.textContent = '저장 실패, 다시 누르기'; } finally { b.disabled = false; if (b.textContent === '인쇄 중') b.textContent = old; }
}
function pause() {
  if (!G || G.over || paused) return; paused = true; if (G.tea.hold) G.teaUp(); Snd.pour(false); Snd.music(false);
  const back = () => { $('modal').hidden = true; dlgClose = null; paused = false; last = performance.now(); Snd.music(true); };
  dialog('잠깐 화장실', '<div><h3>근무가 멈췄어요</h3><p>손님들도 그대로 멈춰 있습니다.</p></div>', [['근무 계속', back, 'go'], ['처음부터', () => start(mode)], ['퇴근하기', () => go('title')]], back);
}

/* ---------- 입력 ---------- */
const live = () => G && !G.over && !paused;
function press(e) {
  if (!live()) return; const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.h) { e.preventDefault(); return G.charge(+t.closest('.pad').dataset.i, +t.dataset.h); }
  if (t.classList.contains('hit')) { e.preventDefault(); const i = +t.parentNode.dataset.i; if (G.seats[i].st === 'dirty') rub = { x: e.clientX, y: e.clientY }; return G.tap(i); }
  if (t.id === 'router') { e.preventDefault(); return G.router(); }
  if (t.dataset.pot) { e.preventDefault(); G.tapPot(+t.dataset.pot); return kick(t, 't', 160); }
  if (t.dataset.fry) { e.preventDefault(); return G.tapFry(+t.dataset.fry); }
  if (t.dataset.slot) { e.preventDefault(); return G.tapTray(+t.dataset.slot); }
  if (t.id === 'tea') { e.preventDefault(); if (t.setPointerCapture && e.pointerId !== undefined) try { t.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } G.teaDown(); }
}
$('game').addEventListener('pointerdown', e => { if (e.button) return; Snd.boot(); press(e); });
/* 화면 읽기 프로그램과 Enter 키는 click만 보낸다 */
$('game').addEventListener('click', e => { if (e.detail === 0 && live()) { const t = e.target.closest('button'); if (t && t.id === 'tea') { G.tea.hold ? G.teaUp() : G.teaDown(); } else press(e); } });
addEventListener('pointermove', e => {
  if (!rub || !live()) return; if (Math.hypot(e.clientX - rub.x, e.clientY - rub.y) < 24) return; rub = { x: e.clientX, y: e.clientY };
  const h = document.elementFromPoint(e.clientX, e.clientY), t = h && h.closest('.tile'); if (t) G.wipe(+t.dataset.i);
});
const lift = () => { rub = null; if (G && !teaKey) G.teaUp(); };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift); addEventListener('contextmenu', e => { if (document.body.dataset.screen === 'game' && !e.target.closest('.slipimg')) e.preventDefault(); });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code;
  if (c === 'KeyM' && !e.repeat) return mute(!save.mute);
  if (c === 'Escape' || (c === 'KeyP' && live())) { if (e.repeat) return; if (!$('modal').hidden) { if (dlgClose) dlgClose(); } else if (live()) pause(); else if (!G) go('title'); return; }
  if (c === 'Tab' && !$('modal').hidden) { const f = [...$('dialog').querySelectorAll('button:not(:disabled)')], a = document.activeElement; if (f.length) { if (e.shiftKey ? a === f[0] || a === $('dialog') : a === f[f.length - 1]) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } return; }
  if (!live() || e.repeat) return; Snd.boot();
  const i = KEYS[$('floor').dataset.c].indexOf(c); if (i >= 0) return G.tap(i);
  if (c === 'KeyJ') { const j = ['mix', 'ready', 'over', 'empty'].map(k => G.pots.findIndex(p => p.st === k)).find(x => x >= 0); G.has('ramen') && (G.autoPot(), pots[j] && kick(pots[j].b, 't', 160)); return; }
  if (c === 'KeyK') return G.has('dog') && G.autoFry(); if (c === 'KeyL') { teaKey = true; return G.teaDown(); }
  if (c === 'Space' && G.lag) { e.preventDefault(); return G.router(); }
  const m = /^(?:Digit|Numpad)([1235])$/.exec(c); if (m) { const s = G.seats.find(x => x.menu); if (s) G.charge(s.i, +m[1]); }
});
addEventListener('keyup', e => { if (e.code === 'KeyL' && teaKey) { teaKey = false; if (G) G.teaUp(); } });
addEventListener('blur', () => { if (teaKey) { teaKey = false; if (G) G.teaUp(); } }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
function mute(v) { save.mute = v; Snd.mute(v); $('muteBtn').setAttribute('aria-pressed', v); $('muteBtn').setAttribute('aria-label', v ? '소리 켜기' : '소리 끄기'); store(); }
$('muteBtn').onclick = () => { Snd.boot(); mute(!save.mute); Snd.play('ui'); }; $('pauseBtn').onclick = pause;
document.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => { Snd.boot(); Snd.play('ui'); go(b.dataset.go); }; });
$('startBtn').onclick = () => { Snd.boot(); Snd.play('ui'); intro(nextStage()); }; $('endlessBtn').onclick = () => { Snd.boot(); Snd.play('ui'); intro(-1); };
let quit = 0; $('noQuit').onclick = () => { Snd.boot(); Snd.play('nope'); kick($('alert'), 'no', 350); $('titleLine').textContent = ['교대 알바가 아직 안 왔습니다', '사장님이 보고 있습니다', '×를 눌러도 퇴근은 안 됩니다'][quit++ % 3]; };
let wide = innerWidth > innerHeight; addEventListener('resize', () => { const w = innerWidth > innerHeight; if (w !== wide) { wide = w; titleArt(); } });
mute(save.mute); titleArt(); go('title');
