'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const won = n => n.toLocaleString('ko-KR') + '원', KEY = 'cafe-rush-v1';
const Store = (() => {
  const base = () => ({ stars: Array(10).fill(0), best: Array(10).fill(0), coins: 0, up: {}, learned: {}, mute: false, nick: '', rush: { served: 0, sales: 0 }, life: { served: 0, missed: 0, aa: 0, shot: 0, ice: 0, call: 0 }, faces: [] });
  let d = base();
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.stars)) { d = { ...d, ...o, rush: { ...d.rush, ...o.rush }, life: { ...d.life, ...o.life } }; } } catch { /* 저장소가 막힌 브라우저에서는 이번 판만 기억한다 */ }
  return { get d() { return d; }, put() { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* 위와 같음 */ } } };
})();
const S = Store.d, total = () => S.stars.reduce((a, b) => a + b, 0), openDay = n => n === 1 || S.stars[n - 2] > 0, rushOpen = () => S.stars[2] > 0;

const LABEL = { beans: '원두', g1: '샷 1', g2: '샷 2', dc: '디카페인', ice: '얼음', water: '물', milk: '우유', steam: '스팀', straw: '딸기', blend: '블렌더', mango: '망고', toast: '토스터', cream: '크림치즈' };
const ROWS = [['beans', 'g1', 'g2', 'dc'], ['ice', 'water', 'milk', 'steam'], ['straw', 'blend', 'mango', 'toast', 'cream']];
const CODE = { KeyA: 'beans', KeyS: 'g1', KeyD: 'g2', KeyF: 'dc', KeyZ: 'ice', KeyX: 'water', KeyC: 'milk', KeyV: 'steam', KeyG: 'straw', KeyH: 'blend', KeyJ: 'mango', KeyK: 'toast', KeyL: 'cream', KeyB: 'trash', Backspace: 'trash', Space: 'boost', Digit1: ['sel', 0], Digit2: ['sel', 1], Digit3: ['sel', 2], Digit4: ['sel', 3], KeyQ: ['ticket', 0], KeyW: ['ticket', 1], KeyE: ['ticket', 2], KeyR: ['ticket', 3] };
const capOf = a => { const e = Object.entries(CODE).find(([, v]) => v === a || (Array.isArray(v) && v.join() === String(a))); return e ? e[0].replace(/Key|Digit/, '') : ''; };

let G = null, running = false, last = 0, screen = 'title', sig = {}, tipT = 0, lastDay = 1;

/* ---------- 화면 이동 ---------- */
function show(id) {
  screen = id; document.body.dataset.screen = id; $$('.screen').forEach(x => x.classList.toggle('on', x.id === id)); $$('[data-coins]').forEach(x => x.textContent = won(S.coins));
  if (id === 'title') paintTitle(); if (id === 'map') paintDays(); if (id === 'shop') paintGoods(); if (id !== 'play') { Snd.music(false); running = false; } scrollTo(0, 0);
}
function paintTitle() {
  const n = S.stars.filter(Boolean).length; $('#startBtn').textContent = n === 0 ? '출근하기' : n === 10 ? '10일차 다시 뛰기' : `${n + 1}일차 출근하기`;
  $('#titleLine').textContent = n === 0 ? '커피 마시기 전엔 전부 좀비입니다. 얼음, 물, 샷으로 살려내세요.' : `지금까지 직장인 ${S.life.served}명 소생, 별 ${total()}개`;
  $('#endlessBtn').disabled = !rushOpen(); $('#endlessBtn').textContent = rushOpen() ? '무한 러시' : '무한 러시 (3일차 후)'; $('#certBtn').disabled = !S.life.served;
}
function paintDays() {
  $('#days').innerHTML = DAYS.map((d, i) => { const n = i + 1, ok = openDay(n), icon = { 1: ['aa', 2, 1], 2: ['aa', 3, 2], 3: ['latte', 2, 1], 4: ['bagel'], 5: ['bagel', 0, 0, 1], 6: ['hot', 0, 1], 7: ['straw'], 8: ['mango'], 9: ['aa', 2, 1], 10: ['aa', 3, 2] }[n];
    return `<button class="day${ok ? '' : ' shut'}" type="button" data-day="${n}" ${ok ? '' : 'disabled'} aria-label="${n}일차 ${d.name}${ok ? `, 별 ${S.stars[i]}개` : ', 잠김'}"><span class="date"><b>${n}</b>${d.wd}</span><span class="pic">${Art.itemSvg(Art.spec({ k: icon[0], ice: icon[1], shot: icon[2], cream: icon[3] }), true)}</span><strong>${d.name}</strong><span class="stars">${ok ? [1, 2, 3].map(k => Art.star(S.stars[i] >= k)).join('') : `${i}일차를 넘기면 열려요`}</span></button>`; }).join('');
  const b = $('#mapEndless'); b.disabled = !rushOpen(); b.innerHTML = rushOpen() ? `<b>무한 러시</b> 세 명 놓치면 끝${S.rush.served ? `, 최고 ${S.rush.served}명` : ''}` : '<b>무한 러시</b> 3일차를 넘기면 열려요';
}
const GOODPIC = { hopper: () => Art.wrap(Art.GEAR.beans(), '0 0 100 76'), press: () => Art.wrap(Art.GEAR.g1(), '0 0 100 76'), chair: () => Art.wrap('<path d="M24 4h40q8 0 8 8v30H16V12q0-8 8-8z" fill="#f2452d"/><path d="M52 4h12q8 0 8 8v30H48z" fill="#b92f1c"/><rect x="10" y="38" width="72" height="16" rx="7" fill="#ff7a5c"/><path d="M18 54h7l-3 22h-7zM68 54h7l4 22h-7z" fill="#40535d"/>', '0 0 92 76'), desk: () => Art.wrap('<rect x="2" y="42" width="96" height="10" rx="3" fill="#dfe8ec"/><rect x="60" y="42" width="38" height="10" rx="3" fill="#9fb2bc"/><path d="M10 52h8v24h-8zM82 52h8v24h-8z" fill="#5c727d"/>' + [6, 29, 52, 75].map((x, i) => `<path d="M${x} 14h18l-3 28H${x + 3}z" fill="${i === 3 ? '#f2452d' : '#3a190e'}"/><rect x="${x - 2}" y="10" width="22" height="5" rx="2" fill="#fff"/>`).join(''), '0 0 100 76'), pager: () => Art.wrap('<circle cx="50" cy="38" r="36" fill="#b92f1c"/><circle cx="48" cy="35" r="33" fill="#f2452d"/><circle cx="48" cy="35" r="20" fill="#fff"/><text x="48" y="44" text-anchor="middle" font-family="Bagel" font-size="24" fill="#2b1712">12</text>', '0 0 100 76') };
function paintGoods() {
  $('#goods').innerHTML = GOODS.map(g => { const lv = S.up[g.id] || 0, max = lv >= g.cost.length, c = g.cost[lv];
    return `<article class="good"><span class="pic">${GOODPIC[g.id]()}</span><div><h3>${g.name}</h3><p>${max ? '다 갖췄어요. ' + g.desc[lv - 1] : g.desc[lv]}</p></div><button class="btn" type="button" data-buy="${g.id}" ${max || S.coins < c ? 'disabled' : ''}>${max ? '설치 끝' : won(c)}</button></article>`; }).join('');
}

/* ---------- 대화상자 ---------- */
const sheet = $('#sheet'); let onEsc = null;
function openSheet(html, cls, esc) { sheet.className = cls || ''; sheet.innerHTML = html; onEsc = esc; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
function closeSheet() { if (sheet.open) sheet.close(); onEsc = null; }
sheet.addEventListener('cancel', e => { e.preventDefault(); if (onEsc) onEsc(); else closeSheet(); });
const FPIC = { aa: { k: 'aa', ice: 2, shot: 1 }, ice: { k: 'aa', ice: 3, shot: 2 }, latte: { k: 'latte', ice: 2, shot: 1 }, bagel: { k: 'bagel' }, cream: { k: 'bagel', cream: 1 }, hot: { k: 'hot', shot: 1 }, straw: { k: 'straw' }, mango: { k: 'mango' }, group: { k: 'aa', ice: 2, shot: 1 } };
function fpic(k) { if (FPIC[k]) return Art.itemSvg(Art.spec(FPIC[k]), true); if (k === 'beans') return Art.wrap(Art.GEAR.beans(), '0 0 100 76'); if (k === 'decaf') return Art.wrap(Art.GEAR.dc(), '0 0 100 76'); if (k === 'call') return GOODPIC.pager(); return Art.face(k === 'ear' ? 'design' : 'lead', k === 'ear' ? 'zombie' : 'gone'); }
function brief(n) {
  const d = DAYS[n - 1]; lastDay = n; const g = Logic.create({ day: n, up: S.up });
  openSheet(`<p class="eyebrow">${n}일차 ${d.wd}요일</p><h2>${d.name}</h2><p class="note">${d.note}</p><ul class="fresh">${d.fresh.map(k => `<li><span class="pic">${fpic(k)}</span><div><h3>${FRESH[k][0]}</h3><p>${FRESH[k][1]}</p></div></li>`).join('')}</ul>
<p class="target">손님 ${d.n}명, 통과 매출 <b>${won(g.goal[0])}</b></p><div class="acts"><button class="btn" type="button" data-x="close">나중에</button><button class="btn main" type="button" data-x="go" autofocus>영업 시작</button></div>`, 'brief');
}
function pause() {
  if (!running) return; running = false; Snd.music(false); const known = k => G.endless || (DAYS.findIndex(d => d.mix[k]) + 1 || 1) <= G.day;
  openSheet(`<h2>잠깐 숨 고르기</h2><p class="note">손님들도 멈췄습니다. 이 화면에서만요.</p><ul class="recipes">${Object.keys(KIND).filter(known).map(k => `<li><span class="pic">${Art.itemSvg(Art.spec(FPIC[k]), true)}</span><b>${KIND[k].name}</b><span>${KIND[k].how}</span></li>`).join('')}</ul><p class="keys">컵 1~4, 주문서 Q W E R, 머신 A S D F, 재료 Z X C V, 아랫줄 G H J K L, 버리기 B, 폭주 Space</p><div class="acts three"><button class="btn" type="button" data-x="quit">퇴근</button><button class="btn" type="button" data-x="retry">처음부터</button><button class="btn main" type="button" data-x="resume" autofocus>계속하기</button></div>`, 'pause', resume);
}
function resume() { closeSheet(); if (G && !G.over) { running = true; last = 0; Snd.music(true); } }

/* ---------- 영업 ---------- */
function begin(opt) {
  closeSheet(); Snd.boot(); G = Logic.create({ ...opt, up: S.up }); sig = {}; tipT = 0; build(); show('play'); Snd.hot(false); Snd.music(true); $('#play').classList.remove('hot'); running = true; last = 0; paint();
}
const replay = () => G.endless ? begin({ endless: true }) : begin({ day: G.day });
function build() {
  $('#rail').innerHTML = G.rail.map((_, i) => `<div class="spot" data-i="${i}"></div>`).join(''); $('#fly').innerHTML = '';
  $('#slots').innerHTML = G.slots.map((_, i) => `<button class="slot" type="button" data-act="sel" data-i="${i}"></button>`).join('');
  $('#desk').innerHTML = ROWS.map((r, i) => `<div class="row r${i}">${r.map(a => { const ok = Logic.opened(G, a); return `<button class="gear k-${a}${ok ? '' : ' locked'}" type="button" data-act="${a}" ${ok ? '' : 'disabled'}><span class="pic">${Art.wrap(Art.GEAR[a](), '0 0 100 76')}</span><b>${ok ? LABEL[a] : OPEN[a] + '일차'}</b><i class="bar"><u></u></i><kbd>${capOf(a)}</kbd></button>`; }).join('')}</div>`).join('');
  $('#dayName').textContent = G.endless ? '무한 러시' : `${G.day}일차 ${DAYS[G.day - 1].name}`; $('#goal').classList.toggle('lives', G.endless);
  $('#goal .track').innerHTML = G.endless ? '<small>남은 기회</small>' + [0, 1, 2].map(() => '<em></em>').join('') : '<i id="goalFill"></i>' + G.goal.map((x, i) => `<span style="left:${x / G.goal[2] * 94}%" class="mark" data-m="${i}">${Art.star(false)}</span>`).join('');
}
const optHtml = it => `${it.ice ? Art.pips(it.ice) : ''}${it.shot > 1 ? `<em class="s2">샷 ${it.shot}</em>` : ''}${it.decaf ? '<em class="dc">디카페인</em>' : ''}${it.k === 'bagel' ? `<em class="${it.cream ? 'cr' : 'pl'}">${it.cream ? '크림치즈' : '그냥'}</em>` : ''}`;
const moodOf = o => { const r = o.left / o.max; return r > .5 ? 'zombie' : r > .22 ? 'mad' : 'gone'; };
function slip(o, i) {
  const rows = []; o.items.forEach(it => { const f = rows.find(r => Logic.same(r.it, it)); if (f) { f.n++; f.d += it.done; } else rows.push({ it, n: 1, d: +it.done }); });
  const say = CUST.find(c => c.id === o.c), lab = rows.map(r => `${KIND[r.it.k].name} ${r.n}개${r.it.ice ? ' ' + ICE[r.it.ice] : ''}${r.it.shot > 1 ? ' 샷 추가' : ''}${r.it.decaf ? ' 디카페인' : ''}${r.it.cream ? ' 크림치즈' : ''}`).join(', ');
  const cap = capOf('ticket,' + i);
  return `<div class="who">${Art.face(o.c, moodOf(o))}</div><p class="say">${say.say}</p>` + (o.s === 'wait' ? `<button class="slip${rows.length > 1 ? ' two' : ''}" type="button" data-act="ticket" data-i="${i}" aria-label="${o.no}번 주문, ${lab}"><span class="no"><b>${o.no}</b><span class="pt"><u></u></span></span>${rows.map(r => `<span class="it k-${r.it.k}${r.d === r.n ? ' done' : ''}"><strong>${KIND[r.it.k].name}${r.n > 1 ? `<big>×${r.n - r.d}</big>` : ''}</strong><span class="op">${optHtml(r.it)}</span></span>`).join('')}<kbd>${cap}</kbd></button>`
    : `<button class="pager ${o.s}" type="button" data-act="ticket" data-i="${i}" aria-label="${o.no}번 진동벨 호출"><span class="puck"><b>${o.no}</b></span><strong>${o.s === 'buzz' ? '지잉…' : o.need < 2 && o.heard ? '한 번 더!' : '호출'}</strong><span class="pt"><u></u></span><kbd>${cap}</kbd></button>`);
}
const chip = c => !c ? '<em class="mt">빈 자리</em>' : c.t === 'bagel' ? `<em class="${c.cream ? 'cr' : 'pl'}">${c.cream ? '크림치즈' : '그냥'}</em>` : c.fruit ? `<em class="fr">${KIND[c.fruit].name}</em>` : `${c.steam ? '' : Art.pips(c.ice)}${c.shot ? `<em class="s2">샷 ${c.shot}</em>` : ''}${c.dec ? `<em class="dc">디카 ${c.dec}</em>` : ''}`;
function set(key, val, fn) { if (sig[key] !== val) { sig[key] = val; fn(); } }

function paint() {
  G.rail.forEach((o, i) => {
    const el = $('#rail').children[i]; set('r' + i, o ? [o.no, o.s, moodOf(o), o.heard, o.items.map(x => +x.done).join('')].join() : '', () => { const fresh = o && el.dataset.no !== String(o.no); el.innerHTML = o ? slip(o, i) : ''; el.dataset.no = o ? o.no : ''; el.className = 'spot' + (o ? ' ' + moodOf(o) : '') + (fresh ? ' enter' : ''); });
    if (o) { const u = $('.pt u', el), r = Math.max(0, o.left / o.max); u.style.transform = `scaleX(${r.toFixed(3)})`; }
  });
  G.slots.forEach((c, i) => { const el = $('#slots').children[i]; set('s' + i, JSON.stringify(c), () => { el.innerHTML = `<span class="mat"></span>${c ? Art.itemSvg(c) : ''}<span class="op">${chip(c)}</span><kbd>${i + 1}</kbd>`; el.setAttribute('aria-label', `${i + 1}번 자리, ${c ? '만드는 중' : '비어 있음'}`); }); });
  set('sel', G.sel, () => $$('.slot').forEach((x, i) => { x.classList.toggle('on', i === G.sel); x.setAttribute('aria-pressed', i === G.sel); }));
  for (const k in G.m) { const m = G.m[k], el = gear(k); if (!el || el.disabled) continue;
    set('m' + k, m.s + (m.fruit || ''), () => { el.classList.remove('idle', 'run', 'ready', 'bad'); el.classList.add(m.s); $('b', el).textContent = m.s === 'ready' ? (k === 'toast' ? '꺼내기' : '따르기') : m.s === 'bad' ? { toast: '숯 버리기', steam: '탔어요', blend: '녹았어요' }[k] || '식었어요' : LABEL[k]; if (k === 'blend') el.dataset.fruit = m.s === 'idle' ? '' : m.fruit; });
    const p = m.s === 'run' ? m.t / MACHINE[k].run : m.s === 'ready' ? 1 - m.t / MACHINE[k].hold : 0; el.style.setProperty('--p', p.toFixed(3)); }
  const b = gear('beans'); b.style.setProperty('--lv', (G.refill ? 1 - G.refill / 1.7 : G.beans / G.beanMax).toFixed(3)); set('beans', G.refill > 0 ? 'r' : G.beans, () => { $('b', b).textContent = G.refill ? '채우는 중' : `원두 ${G.beans}`; b.classList.toggle('low', !G.refill && G.beans <= 2); b.classList.toggle('fillup', G.refill > 0); });
  const bo = gear('boost'); bo.style.setProperty('--b', G.boostT > 0 ? G.boostT / 9 : G.boost); set('boost', G.boostT > 0 ? 2 : G.boost >= 1 ? 1 : 0, () => { bo.classList.toggle('full', G.boost >= 1); bo.classList.toggle('on', G.boostT > 0); });
  const done = G.served + G.missed; set('clock', G.endless ? 'e' + G.served : done, () => { const m = G.endless ? G.served : 450 + Math.round(done / G.total * 90); $('#clock').textContent = G.endless ? G.served + '명' : `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; });
  set('sales', G.sales, () => { $('#sales').textContent = won(G.sales); if (!G.endless) { $('#goalFill').style.width = Math.min(100, G.sales / G.goal[2] * 94) + '%'; $$('.mark').forEach((x, i) => { const on = G.sales >= G.goal[i]; if (on && !x.classList.contains('on')) { x.classList.add('on'); x.innerHTML = Art.star(true); Snd.play('star'); } }); } });
  if (G.endless) set('lives', G.missed, () => $$('#goal em').forEach((x, i) => x.classList.toggle('lost', i < G.missed)));
  set('combo', G.combo, () => { $('#combo').textContent = G.combo > 1 ? `${G.combo}연속` : ''; });
  set('wait', G.endless ? 0 : G.queue.filter(o => o.at <= G.t).length, () => { const n = G.queue.filter(o => o.at <= G.t).length; $('#wait').textContent = n && !G.endless ? `밖에 ${n}명 더` : ''; });
  guide();
}
const gear = a => $(`.gear[data-act="${a}"]`);
const target = a => a.a === 'ticket' ? $(`[data-act="ticket"][data-i="${a.i}"]`) : a.a === 'sel' ? $('#slots').children[a.i] : gear(a.a);

/* 처음 보는 메뉴의 첫 주문에서만 다음 손동작을 짚어 준다 */
const keysOf = o => [...new Set(o.items.flatMap(x => [x.k, x.decaf && 'decaf', x.cream && 'cream', x.shot > 1 && 'shot2'].filter(Boolean)))];
function guide() {
  let i = G.endless ? -1 : G.rail.findIndex(o => o && o.s !== 'buzz' && keysOf(o).some(k => !S.learned[k])); const a = i >= 0 ? Logic.advise(G, i) : null, el = a && target(a);
  set('hint', a ? a.a + (a.i ?? '') : i >= 0 ? 'wait' : '', () => { $$('.hint').forEach(x => x.classList.remove('hint')); }); if (el && !el.classList.contains('hint')) el.classList.add('hint');
  if (i < 0) { if (sig.guide) { sig.guide = ''; tipT = Math.min(tipT, performance.now()); } return; }
  const c = G.slots[G.sel], it = G.rail[i].items.find(x => !x.done), more = it && it.ice ? it.ice - (c && c.ice || 0) : 0;
  const t = !a ? '다 될 때까지 잠깐 기다려요' : { ice: `얼음을 ${more}번 더 담아요`, water: '물을 부어요', milk: '우유를 부어요', trash: '이 컵은 버리고 다시 가요', beans: '원두통을 눌러 채워요', cream: '크림치즈를 발라요', straw: '딸기를 블렌더에 넣어요', mango: '망고를 블렌더에 넣어요', ticket: G.rail[i].s === 'ready' ? '진동벨을 눌러 손님을 불러요' : '완성! 주문서를 눌러 내줘요', sel: '이 자리를 골라요' }[a.a] || (G.m[a.a].s === 'ready' ? (a.a === 'toast' ? '베이글을 꺼내요' : '컵에 따라요') : G.m[a.a].s === 'bad' ? '망친 건 눌러서 비워요' : `${LABEL[a.a]} 버튼을 눌러 시작해요`);
  if (sig.guide !== t && performance.now() > tipT) { sig.guide = t; $('#tip').textContent = t; $('#tip').className = 'tip on guide'; }
}
function tip(t) { const el = $('#tip'); el.textContent = t; el.className = 'tip on'; tipT = performance.now() + 1500; sig.guide = null; }
function shake(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
function bubble(i, t) { const s = $('#rail').children[i]; if (!s.firstChild) return; const p = document.createElement('p'); p.className = 'shout'; p.textContent = t; s.append(p); setTimeout(() => p.remove(), 1500); }
function ghost(i, o, mood, text) {
  const a = $('#rail').children[i].getBoundingClientRect(), f = document.createElement('div'); f.className = 'ghost ' + mood; f.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`; f.innerHTML = `<div class="who">${Art.face(o.c, mood)}</div><b>${text}</b>`; $('#fly').append(f); setTimeout(() => f.remove(), 1250);
}
function react(e) {
  switch (e.e) {
    case 'no': Snd.play('no'); tip(e.msg); shake(e.at && e.at.startsWith('ticket') ? $('#slots').children[G.sel] : gear(e.at)); break;
    case 'wrong': Snd.play('wrong'); bubble(e.i, e.why); shake($('#rail').children[e.i]); break;
    case 'deaf': Snd.play('deaf'); if (G.rail[e.i]) G.rail[e.i].heard = 1; bubble(e.i, '♪ (안 들림)'); break;
    case 'pay': Snd.play('pay'); ghost(e.i, e.o, 'alive', '+' + won(e.sum)); keysOf(e.o).forEach(k => S.learned[k] = 1); break;
    case 'miss': Snd.play('miss'); ghost(e.i, e.o, 'gone', '지각이라 갈게요'); break;
    case 'run': Snd.play({ steam: 'hiss', blend: 'whirr', toast: 'lever' }[e.k] || 'press'); break;
    case 'pour': Snd.play({ steam: 'steamin' }[e.k] || e.k); break;
    case 'boost': Snd.play('boost'); Snd.hot(true); $('#play').classList.add('hot'); tip('폭주! 기계는 빨라지고 손님은 참아 줍니다'); break;
    case 'calm': Snd.play('calm'); Snd.hot(false); $('#play').classList.remove('hot'); break;
    case 'ready': Snd.play('ding'); break;
    case 'over': finish(); break;
    default: Snd.play(e.e);
  }
}
function drain() { const ev = G.ev.splice(0); ev.forEach(react); }
function press(a, i, el) { if (!running || !G) return; const ok = Logic.act(G, a, i); if (ok && el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); } drain(); if (running) paint(); }
function frame(t) {
  requestAnimationFrame(frame); if (!running) return; const dt = last ? Math.min(.25, (t - last) / 1000) : 0; last = t;
  for (let left = dt; left > 0 && !G.over; left -= .05) Logic.step(G, Math.min(.05, left)); drain(); if (running) paint(); if (tipT && performance.now() > tipT) { tipT = 0; if (!sig.guide) $('#tip').className = 'tip'; }
}

/* ---------- 결과 ---------- */
function finish() {
  running = false; Snd.music(false); const g = G, o = g.over, i = g.day - 1, first = !g.endless && o.win && !S.stars[i], record = g.endless ? g.served > S.rush.served : g.sales > S.best[i] && S.best[i] > 0;
  S.coins += g.sales; S.life.served += g.served; S.life.missed += g.missed; for (const k of ['aa', 'shot', 'ice', 'call']) S.life[k] += g.stat[k];
  if (g.endless) { S.rush.served = Math.max(S.rush.served, g.served); S.rush.sales = Math.max(S.rush.sales, g.sales); } else { S.stars[i] = Math.max(S.stars[i], o.stars); S.best[i] = Math.max(S.best[i], g.sales); }
  const alive = [...new Set(g.log.filter(x => x.ok).map(x => x.c))]; if (alive.length) S.faces = alive.slice(-4); Store.put();
  setTimeout(() => { Snd.play(o.win ? 'win' : 'lose'); result(g, first, record); show('over'); }, 900);
}
function result(g, first, record) {
  const o = g.over, d = DAYS[g.day - 1], saved = g.log.filter(x => x.ok), who = saved.length ? CUST.find(c => c.id === saved[saved.length - 1].c) : null, next = !g.endless && o.win && g.day < 10;
  const head = g.endless ? `${g.served}명 살리고 퇴근` : !o.win ? '아아에 졌습니다' : g.day === 10 ? '열흘을 버텼습니다' : ['', '간신히 오픈조', '믿고 맡기는 오픈조', '사장님이 웃었다'][o.stars];
  const lead = g.endless ? (record ? '새 기록입니다. 내일 근육통도 새 기록일 겁니다.' : g.served ? `최고 기록은 ${S.rush.served}명입니다.` : '아무도 못 살렸어요. 샷부터 내려 두고 시작하세요.') : !o.win ? `통과까지 ${won(g.goal[0] - g.sales)} 모자랐어요. 샷을 미리 내려 두면 훨씬 빨라집니다.` : o.stars < 3 ? `별 하나 더까지 ${won(g.goal[o.stars] - g.sales)}` : '놓친 별이 없습니다.';
  $('#overBody').innerHTML = `<p class="eyebrow">${g.endless ? '무한 러시' : `${g.day}일차 ${d.name}`}</p>${g.endless ? '' : `<div class="bigstars" aria-label="별 ${o.stars}개">${[1, 2, 3].map(k => Art.star(o.stars >= k)).join('')}</div>`}<h2>${head}</h2><p class="note">${lead}</p>
<div class="line" aria-hidden="true">${g.log.slice(-20).map(x => Art.face(x.c, x.ok ? 'alive' : 'gone')).join('')}</div>${who ? `<p class="quote"><b>${who.name}</b> ${who.back}</p>` : ''}
<dl><div><dt>매출</dt><dd>${won(g.sales)}</dd></div><div><dt>살려낸 손님</dt><dd>${g.served}명</dd></div><div><dt>놓친 손님</dt><dd>${g.missed}명</dd></div><div><dt>최고 연속</dt><dd>${g.maxCombo}명</dd></div></dl>
${first && g.day === 3 ? '<p class="unlock">무한 러시가 열렸습니다</p>' : ''}<div class="acts">${next ? `<button class="btn main" type="button" data-x="next">${g.day + 1}일차 출근</button><button class="btn" type="button" data-x="retry">다시 하기</button>` : `<button class="btn main" type="button" data-x="retry">다시 하기</button>`}<button class="btn${g.day === 10 && o.win ? ' main' : ''}" type="button" data-x="cert" ${S.life.served ? '' : 'disabled'}>증명서 받기</button><button class="btn" type="button" data-x="shop">장비 들이기</button><button class="btn" type="button" data-x="map">근무표</button></div>`;
}

/* ---------- 증명서 ---------- */
async function cert() {
  const now = new Date(), pad = n => String(n).padStart(2, '0'), data = () => ({ no: `${now.getFullYear()}-${pad(now.getMonth() + 1)}${pad(now.getDate())}-${String(S.life.served).padStart(3, '0')}`, date: `${now.getFullYear()}. ${now.getMonth() + 1}. ${now.getDate()}.`, nick: S.nick || '이름 모를 알바생', stars: total(), served: S.life.served, aa: S.life.aa, shot: S.life.shot, rush: S.rush.served, faces: S.faces.length ? S.faces : ['intern'] });
  openSheet(`<h2>바리스타 생존 증명서</h2><canvas id="cv" width="1080" height="1350" role="img" aria-label="바리스타 생존 증명서 미리보기"></canvas><label>이름<input id="nick" maxlength="10" placeholder="이름 모를 알바생" autocomplete="off"></label><div class="acts three"><button class="btn" type="button" data-x="close">닫기</button><button class="btn" type="button" id="shareCert">공유</button><button class="btn main" type="button" id="saveCert" autofocus>PNG 저장</button></div>`, 'cert');
  const cv = $('#cv'), inp = $('#nick'); inp.value = S.nick; let job = Card.draw(cv, data()); inp.oninput = () => { S.nick = inp.value.trim(); Store.put(); job = job.then(() => Card.draw(cv, data())); };
  $('#saveCert').onclick = async () => { await job; await Card.save(cv); $('#saveCert').textContent = '저장했어요'; }; $('#shareCert').onclick = async () => { await job; Card.share(cv); }; await job; Snd.play('stamp');
}

/* ---------- 입력 ---------- */
$('#play').addEventListener('pointerdown', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled || e.button) return; e.preventDefault(); press(b.dataset.act, b.dataset.i && +b.dataset.i, b); });
$('#play').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && e.detail === 0) press(b.dataset.act, b.dataset.i && +b.dataset.i, b); });
$('#play').addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'INPUT') return;
  if (e.code === 'KeyM' && !e.repeat) return mute(!S.mute); if (sheet.open) return;
  if (screen === 'over' && e.code === 'KeyR' && !e.repeat) return replay();
  if (screen !== 'play' || !running) return; if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); return pause(); }
  const a = CODE[e.code]; if (!a) return; e.preventDefault(); if (e.repeat) return; const [k, i] = Array.isArray(a) ? a : [a]; press(k, i, target({ a: k, i }));
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled || b.dataset.act) return; Snd.boot(); if (!b.hasAttribute('data-mute')) Snd.play('ui');
  if (b.dataset.go) return show(b.dataset.go); if (b.hasAttribute('data-mute')) return mute(!S.mute); if (b.dataset.day) return brief(+b.dataset.day);
  if (b.dataset.buy) { const g = GOODS.find(x => x.id === b.dataset.buy), lv = S.up[g.id] || 0; if (S.coins >= g.cost[lv]) { S.coins -= g.cost[lv]; S.up[g.id] = lv + 1; Store.put(); Snd.play('pay'); show('shop'); } return; }
  switch (b.id) { case 'startBtn': return brief(Math.min(10, S.stars.filter(Boolean).length + 1)); case 'endlessBtn': case 'mapEndless': return begin({ endless: true }); case 'certBtn': return cert(); case 'pauseBtn': return pause(); }
  switch (b.dataset.x) { case 'close': return closeSheet(); case 'go': return begin({ day: lastDay }); case 'resume': return resume(); case 'retry': return replay(); case 'quit': closeSheet(); return show('map'); case 'next': return brief(G.day + 1); case 'cert': return cert(); case 'shop': case 'map': return show(b.dataset.x); }
});
function mute(v, init) { S.mute = v; if (!init) { Store.put(); Snd.boot(); } Snd.mute(v); $$('[data-mute]').forEach(b => { b.setAttribute('aria-label', v ? '소리 켜기' : '소리 끄기'); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/>${v ? '<path d="M16 9l5 6m0-6l-5 6" class="ln"/>' : '<path d="M16 9q2 3 0 6M18.500 6.500q4 5.500 0 11" class="ln"/>'}</svg>`; }); }
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ---------- 시작 ---------- */
$('#titleBg').innerHTML = $('#playBg').innerHTML = Art.street() + Art.bus(); $('#titleCup').innerHTML = Art.hero(true); $('.trash .pic').innerHTML = Art.wrap(Art.GEAR.trash(), '0 0 100 76');
const LINE = ['dev', 'lead', 'design', 'student', 'ice', 'hr', 'boss']; $('#titleQueue').innerHTML = LINE.map(id => `<div class="who">${Art.face(id, 'zombie')}${Art.face(id, 'alive')}</div>`).join('');
let tq = 0; setInterval(() => { if (screen !== 'title' || document.hidden) return; $$('#titleQueue .who').forEach((x, i) => x.classList.toggle('up', i === tq || i === (tq + 3) % 7)); tq = (tq + 2) % 7; }, 1500);
mute(S.mute, true); show('title'); requestAnimationFrame(frame);
