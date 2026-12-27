'use strict';
const $ = id => document.getElementById(id), body = document.body;
const KEY = 'bathhouse-master-v1';
const fresh = () => ({ stars: Array(10).fill(0), best: Array(10).fill(0), bank: 0, total: 0, served: 0, up: { boiler: 0, fridge: 0, towel: 0, mat: 0, bench: 0 }, endless: 0, mute: false, nick: '' });
const Save = {
  d: fresh(),
  load() {
    try {
      const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!o || typeof o !== 'object') return; const d = fresh(), num = (v, m) => Number.isFinite(v) ? clamp(Math.floor(v), 0, m) : 0;
      for (let i = 0; i < 10; i++) { d.stars[i] = num(o.stars && o.stars[i], 3); d.best[i] = num(o.best && o.best[i], 1e9); }
      for (const k of ['bank', 'total', 'served', 'endless']) d[k] = num(o[k], 1e12); for (const k of UP_KEYS) d.up[k] = num(o.up && o.up[k], 3); d.mute = !!o.mute; d.nick = typeof o.nick === 'string' ? o.nick.slice(0, 10) : ''; this.d = d;
    } catch (e) { /* 저장을 못 읽으면 새로 시작 */ }
  },
  put() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch (e) { /* 저장 공간이 막혀도 게임은 계속 */ } }
};
const opened = i => i === 0 || Save.d.stars[i - 1] > 0;
const nextStage = () => { const i = Save.d.stars.indexOf(0); return i < 0 ? 9 : i; };
const endlessOpen = () => Save.d.stars[ENDLESS_UNLOCK - 1] > 0;
const sumStars = () => Save.d.stars.reduce((a, b) => a + b, 0);
const starSvg = (n, of) => Array.from({ length: of || 3 }, (_, i) => `<svg class="${i < n ? 'y' : ''}" aria-hidden="true"><use href="#i-star"/></svg>`).join('');

const scene = new Scene($('cv')), scrubV = new ScrubView($('scv'));
let sim = null, hand = null, stage = STAGES[0], last = 0, ending = 0, newsT = 0, coachList = [], held = {}, lastScrub = null, runId = 1, padT = 0;

/* 화면 전환 */
function go(name) {
  const from = body.dataset.screen; body.dataset.screen = name; $('stamp').hidden = true;
  if (name === 'title') { showTitle(); demo(); } if (name === 'stages') showStages(); if (name === 'shop') showShop(); if (name === 'cert') showCert();
  if (['title', 'stages', 'shop', 'cert'].includes(name)) { releaseAll(); $('scrub').hidden = true; Snd.music(false); if (name !== 'title' && from !== name) { hand = null; sim = null; } const p = $('s-' + name); p.scrollTop = 0; }
  $('taps').inert = $('dock').inert = $('hud').inert = name !== 'play';
  fit(); const f = { title: 'bGo', intro: 'bStart', pause: 'bResume', result: sim && sim.over && sim.over.win ? 'bNext' : 'bRetry' }[name]; if (f && !$(f).disabled) $(f).focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur();
}
function showTitle() {
  const n = nextStage(), done = Save.d.stars.every(Boolean); $('bGo').textContent = Save.d.stars[0] ? (done ? '명절 대목 다시' : `${n + 1}단계 영업 시작`) : '영업 시작';
  $('bEnd').disabled = !endlessOpen(); $('bEnd').textContent = endlessOpen() ? '무한 영업' : `무한 영업은 ${ENDLESS_UNLOCK}단계 후`;
}
function demo() { const S = Object.assign({}, STAGES[8], { time: Infinity, endless: true, events: [], gap: [3.4, 3.4], calm: 3 }); sim = new Sim(S, { boiler: 1 }, scene.L || makeLayout(390, 700), 41); hand = new Hand(sim, 0.4, 0.05); for (let i = 0; i < 700; i++) { sim.step(1 / 30); hand.step(1 / 30); } sim.out = []; stage = S; buildPlay(); stage = STAGES[0]; scene.clear(); }
function showStages() {
  const n = nextStage(); $('stSum').textContent = `별 ${sumStars()} / 30`;
  $('lockers').innerHTML = STAGES.map((s, i) => { const o = opened(i), st = Save.d.stars[i]; return `<button class="lk${o && i === n && !st ? ' now' : ''}" data-s="${i}"${o ? '' : ' disabled'} aria-label="${s.no}단계 ${s.name}${o ? `, 별 ${st}개` : ', 잠김'}"><span class="no">${s.no}</span><b>${s.name}</b><small>${o ? (Save.d.best[i] ? '최고 ' + won(Save.d.best[i]) : s.day) : `${i}단계를 성공하면 열립니다`}</small>${o ? `<span class="st">${starSvg(st)}</span>` : '<svg class="lockic" aria-hidden="true"><use href="#i-lock"/></svg>'}</button>`; }).join('')
    + `<button class="lk wide" data-s="-1"${endlessOpen() ? '' : ' disabled'}><span class="no">무한</span><b>무한 영업</b><small>${endlessOpen() ? (Save.d.endless ? '최고 ' + won(Save.d.endless) : '민심이 바닥날 때까지 문을 닫지 않습니다') : `${ENDLESS_UNLOCK}단계를 성공하면 열립니다`}</small></button>`;
}
function showShop() {
  $('bank').textContent = `모은 돈 ${won(Save.d.bank)}`;
  $('ups').innerHTML = UP_KEYS.map(k => { const u = UPGRADES[k], l = Save.d.up[k], c = u.cost[l]; return `<li><div><h3>${u.name}</h3><p>${u.note}</p><div class="pips" aria-label="${l} / 3단계">${[0, 1, 2].map(i => `<i class="${i < l ? 'y' : ''}"></i>`).join('')}</div></div><button class="btn" data-up="${k}"${c === undefined || Save.d.bank < c ? ' disabled' : ''}>${c === undefined ? '다 갖춤' : won(c)}</button></li>`; }).join('');
}
function intro(S) {
  stage = S; $('inDay').textContent = S.endless ? S.day : `${S.no}단계, ${S.day}`; $('inName').textContent = S.name; $('inNews').textContent = S.news;
  $('inLearn').innerHTML = S.learn.map(l => `<li><canvas width="92" height="92" data-l="${l[0]}"></canvas><span>${l[1]}</span></li>`).join(''); $('inLearn').querySelectorAll('canvas').forEach(c => learnIcon(c, c.dataset.l));
  $('inGoal').className = S.goal ? '' : 'one'; $('inGoal').innerHTML = S.goal ? S.goal.map((g, i) => `<div><span class="st">${starSvg(i + 1, i + 1)}</span>${won(g)}</div>`).join('') : `<div>최고 매출 ${won(Save.d.endless)}</div>`;
  sim = new Sim(S, Save.d.up, scene.L || makeLayout(390, 600), runId * 7919 + S.no); hand = null; scene.clear(); buildPlay(); releaseAll(); go('intro'); hud();
}
function learnIcon(cv, k) {
  const g = cv.getContext('2d'); g.scale(2, 2); g.lineJoin = g.lineCap = 'round';
  if (k === 'shop') { icon(g, 'milk', 14, 23, 34); icon(g, 'egg', 32, 25, 30); } else if (k === 'sik') icon(g, 'sik', 23, 23, 42); else if (k === 'scrub' || k === 'bed2') icon(g, 'mitt', 23, 23, 42);
  else if (k === 'mop') { g.save(); g.translate(23, 26); g.scale(1, 0.62); circ(g, 0, 0, 19); paint(g, 'rgba(96,176,222,.9)', C.ink, 2.4); g.beginPath(); g.arc(0, 0, 11, 3.4, 4.7); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.restore(); }
  else if (k === 'elder') person(g, { x: 23, y: 66, s: 0.98, look: 'elder', tone: 0, cloth: 0, face: 'happy' }); else if (k === 'group') { person(g, { x: 14, y: 58, s: 0.75, look: 'hiker', tone: 1, cloth: 1, face: 'happy' }); person(g, { x: 33, y: 60, s: 0.75, look: 'hiker', tone: 0, cloth: 3, face: 'happy' }); }
  else { const hot = k !== 'cold'; circ(g, 23, 23, 18); paint(g, hot ? C.red : '#2f7cc4', C.ink, 2.6); line(g, [[23, 11], [23, 35]], '#fff', 6.5); line(g, [[11, 23], [35, 23]], '#fff', 6.5); circ(g, 23, 23, 5); paint(g, '#fff', C.ink, 2); if (k === 'pools') { circ(g, 37, 37, 7); paint(g, C.banana, C.ink, 2); g.fillStyle = C.ink; g.font = `800 11px ${BODY}`; g.textAlign = 'center'; g.fillText('2', 37, 41); } if (k === 'boiler') { line(g, [[8, 8], [38, 38]], C.ink, 4); } }
}

/* 조작판 만들기 */
const VKEY = { hot: ['Q', 'A'], warm: ['W', 'S'], cold: ['E', 'D'] }, FKEY = { milk: 'Z', egg: 'X', sik: 'C' };
function buildPlay() {
  $('taps').innerHTML = stage.pools.map(k => `<div class="taps" data-p="${k}"><button class="valve h" data-d="1" aria-label="${POOLS[k].name} 뜨거운 물"><svg><use href="#i-valve"/></svg><kbd>${VKEY[k][0]}</kbd></button><button class="valve c" data-d="-1" aria-label="${POOLS[k].name} 찬물"><svg><use href="#i-valve"/></svg><kbd>${VKEY[k][1]}</kbd></button></div>`).join('');
  $('taps').querySelectorAll('.valve').forEach(b => { const k = b.parentNode.dataset.p, d = +b.dataset.d; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* 없어도 된다 */ } hold(k, d, 'p' + e.pointerId); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = e => free(k, 'p' + e.pointerId); b.oncontextmenu = e => e.preventDefault(); });
  $('dock').innerHTML = stage.items.map((k, i) => `<div class="shelf"><button class="sell" data-k="${k}" aria-label="${ITEMS[k].name} 건네기"><canvas width="88" height="88"></canvas><div><b>${ITEMS[k].name}</b><span class="num"></span></div><kbd>${i + 1}</kbd></button><button class="fill" data-k="${k}" aria-label="${ITEMS[k].name} 채우기"><i></i><span>채우기</span><kbd>${FKEY[k]}</kbd></button></div>`).join('');
  $('dock').querySelectorAll('button').forEach(b => { const k = b.dataset.k, act = b.classList.contains('sell') ? () => sim.serve(k) : () => sim.restock(k); b.onpointerdown = e => { e.preventDefault(); if (playing()) act(); }; b.onclick = e => { if (e.detail === 0 && playing()) act(); }; const c = b.querySelector('canvas'); if (c) icon(c.getContext('2d'), k, 44, 44, 84); });
}
const playing = () => body.dataset.screen === 'play' && sim && !sim.over && !ending;
function hold(k, d, id) { if (!playing()) return; Snd.wake(); (held[k] = held[k] || {})[id] = d; apply(k); Snd.play('tap'); sim.used = sim.used || {}; sim.used.valve = 1; }
function free(k, id) { if (held[k]) { delete held[k][id]; apply(k); } }
function apply(k) { const v = Object.values(held[k] || {}), d = v.length ? v[v.length - 1] : 0; if (sim && !hand) sim.valve(k, d); document.querySelectorAll(`.taps[data-p="${k}"] .valve`).forEach(b => b.classList.toggle('on', +b.dataset.d === d)); }
function releaseAll() { held = {}; POOL_KEYS.forEach(apply); Snd.flow(0); }

function open() {
  runId = (Date.now() % 100000) + 1; sim = new Sim(stage, Save.d.up, scene.L, runId); sim.used = {}; hand = null; ending = 0; lastScrub = null; newsT = 0; $('news').hidden = true; $('scrub').hidden = true; scene.clear(); buildPlay(); releaseAll();
  const one = stage.pools[0], c = [];
  if (stage.no === 1) c.push(['온탕이 식기 전에 빨간 손잡이를 꾹 누르세요.', s => s.used.valve], ['손님이 원하는 간식을 아래 매점에서 누르세요.', s => s.stat.items > 0]);
  if (stage.no === 3) c.push(['물웅덩이를 문질러 닦으세요.', s => s.stat.mopped > 0]); if (stage.no === 4) c.push(['침대에 누운 손님을 누르면 등 밀기를 시작합니다.', s => s.stat.scrubs > 0 || s.scrub]); if (stage.no === 5) c.push(['냉탕은 파란 손잡이로 식힙니다.', s => s.used.valve]);
  coachList = c; Snd.wake(); go('play'); Snd.music(true); Snd.play('bagaji'); hud();
}
function finish() {
  const o = sim.over, S = stage, d = Save.d, m = Math.round(sim.money); d.bank += m; d.total += m; d.served += sim.stat.served; let rec = false, opens = '';
  if (S.endless) { rec = m > d.endless; if (rec) d.endless = m; }
  else { const i = S.no - 1; rec = o.win && m > d.best[i] && d.best[i] > 0; if (o.win) { if (!d.stars[i]) opens = i === 9 ? '열 번의 영업을 모두 버텼습니다.' : i === ENDLESS_UNLOCK - 1 ? '다음 옷장과 무한 영업이 열렸습니다.' : `${i + 2}단계 옷장이 열렸습니다.`; d.best[i] = Math.max(d.best[i], m); d.stars[i] = Math.max(d.stars[i], o.stars); } }
  Save.put();
  document.querySelector('.towel').classList.toggle('bad', !o.win && !S.endless);
  $('reTop').textContent = S.endless ? '무한 영업 기념 수건' : `${S.no}단계 ${o.win ? '성공' : '도전'} 기념 수건`; $('reName').textContent = S.endless ? (rec ? '새 기록입니다' : '오늘 영업 끝') : o.win ? S.name : o.why === 'mood' ? '민심이 바닥났습니다' : '매출이 모자랍니다';
  $('reStars').hidden = !!S.endless; $('reStars').innerHTML = starSvg(o.stars); $('reMoney').textContent = won(m);
  const nx = S.goal && S.goal[o.stars]; $('reNote').textContent = S.endless ? `${Math.floor(sim.t)}초를 버텼습니다. 최고 ${won(d.endless)}` : opens || (o.why === 'mood' ? '화난 손님과 미끄러진 손님을 줄여 보세요.' : rec ? '최고 매출을 새로 썼습니다.' : nx ? `별 ${o.stars + 1}개까지 ${won(nx - m)} 남았습니다.` : '별 세 개를 모두 땄습니다.');
  const s = sim.stat; $('reStat').innerHTML = [['모신 손님', s.served], ['화난 손님', s.angry], ['미끄럼', s.slips], ['최고 연속', sim.bestChain]].map(r => `<div><dt>${r[0]}</dt><dd class="num">${r[1]}</dd></div>`).join('');
  const nb = $('bNext'); nb.hidden = !!S.endless || !o.win; nb.textContent = S.no === 10 ? '자격증 받기' : '다음 영업'; $('bRetry').className = 'btn' + (nb.hidden ? ' big' : ''); $('reCert').hidden = !sumStars();
  releaseAll(); Snd.music(false); go('result'); Snd.play(o.win || rec ? 'win' : 'lose'); for (let i = 0; i < o.stars; i++) setTimeout(() => Snd.play('star'), 250 + i * 280);
}

/* 자격증 */
let certUrl = '', certBlob = null, certJob = 0;
const today = () => { const t = new Date(); return `${t.getFullYear()}년 ${t.getMonth() + 1}월 ${t.getDate()}일`; };
function showCert() { const n = sumStars(), ok = n > 0; $('ceSum').textContent = ok ? `${gradeOf(n)[1]} ${gradeOf(n)[2]}` : ''; $('nick').value = Save.d.nick; $('bSave').disabled = !ok; $('ceMsg').textContent = ok ? '' : '1단계를 성공하면 발급됩니다. 지금은 견본입니다.'; makeCert(); }
async function makeCert() {
  const job = ++certJob, d = Save.d, n = sumStars(); await fonts; const nm = $('nick').value.trim() || '동네 사장님'; if (document.fonts) await document.fonts.load('40px "Bath Name"', nm).catch(() => {}); const cv = document.createElement('canvas');
  drawCert(cv, { nick: ($('nick').value.trim() || '동네 사장님').slice(0, 10), grade: gradeOf(n) || GRADES[3], stars: n, each: d.stars, cleared: d.stars.filter(Boolean).length, total: d.total, served: d.served, endless: d.endless, date: today() });
  const b = await new Promise(r => cv.toBlob(r, 'image/png')); if (job !== certJob || !b) return false; certBlob = b; const old = certUrl; certUrl = URL.createObjectURL(b); $('ceImg').src = certUrl; if (old) setTimeout(() => URL.revokeObjectURL(old), 5000); return true;
}
async function saveCert() {
  Save.d.nick = $('nick').value.trim().slice(0, 10); Save.put(); if (!await makeCert()) { $('ceMsg').textContent = '이미지를 만들지 못했습니다. 다시 눌러 주세요.'; return; }
  const a = document.createElement('a'); a.href = certUrl; a.download = 'bathhouse-master-certificate.png'; body.appendChild(a); a.click(); a.remove(); $('ceMsg').textContent = '저장했습니다. 저장이 안 되면 그림을 길게 눌러 주세요.';
}

/* 영업 중 표시 */
const setText = (el, v) => { if (el.textContent !== v) el.textContent = v; };
function hud() {
  if (!sim) return; const S = sim.stage, g = S.goal; const nm = S.endless ? '' : `${S.no}단계 `; if ($('hName').textContent !== nm + S.name) $('hName').innerHTML = `<span>${nm}</span>${S.name}`;
  const tm = S.endless ? sim.t : Math.ceil(sim.left); setText($('hTime'), `${Math.floor(tm / 60)}:${String(Math.floor(tm % 60)).padStart(2, '0')}`); $('hTime').classList.toggle('hurry', !S.endless && sim.left < 10);
  setText($('hMoney'), won(sim.money)); setText($('hChain'), sim.chain > 2 ? `${sim.chain}번 연속 만족` : ''); setText($('hMood'), String(Math.ceil(sim.mood)));
  const top = g ? g[2] * 1.06 : Math.max(Save.d.endless, 100000); $('hBar').firstChild.style.transform = `scaleX(${clamp(sim.money / top, 0, 1)})`; $('hBar').querySelectorAll('em').forEach((e, i) => { e.hidden = !g; if (g) e.style.left = g[i] / top * 100 + '%'; });
  $('hMoodBar').firstChild.style.transform = `scaleX(${sim.mood / 100})`; $('hMoodBar').classList.toggle('low', sim.mood < 40);
  const want = new Set(); sim.shopLine().filter(c => c.state === 'wait').forEach(c => c.want.forEach(k => want.add(k)));
  $('dock').querySelectorAll('.shelf').forEach(s => { const a = s.children[0], b = s.children[1], k = a.dataset.k, n = sim.stock[k], f = sim.fill[k]; setText(a.querySelector('span'), f > 0 ? '채우는 중' : n ? `${n}개` : '품절'); a.classList.toggle('out', !n || f > 0); a.classList.toggle('beg', want.has(k) && n > 0 && !(f > 0) && S.no === 1 && sim.stat.items < 3); b.firstChild.style.transform = `scaleX(${f > 0 ? 1 - f / sim.fillTime : 0})`; b.classList.toggle('want', !(f > 0) && n < 2); });
  document.querySelectorAll('.taps').forEach(d => { const k = d.dataset.p, p = sim.pools[k]; if (!p) return; const P = POOLS[k]; d.children[0].classList.toggle('dead', sim.boilerHits > 0); d.children[0].classList.toggle('beg', p.temp < P.lo + 0.4 && !p.dir && !sim.boilerHits); d.children[1].classList.toggle('beg', p.temp > P.hi - 0.3 && !p.dir); });
  $('bLock').hidden = !Object.values(sim.pools).some(p => p.leak); $('bBoil').hidden = !sim.boilerHits; setText($('boilN'), String(sim.boilerHits));
  while (coachList.length && coachList[0][1](sim)) coachList.shift(); const c = coachList[0], show = c && !sim.scrub && (S.no !== 3 || sim.puddles.length) && (S.no !== 4 || sim.beds.some(b => b && b.state === 'lie')) && (c[0][0] !== '손' || want.size); $('coach').hidden = !show; if (show) setText($('coach'), c[0]);
}
const NEWS = { group: '등산회 단체 손님 입장!', elder: '수도꼭지 어르신 입장!', boiler: '보일러가 멈췄습니다!' };
function react(e, quiet) {
  const L = scene.L, T = (x, y, s, c, z) => scene.text(x, y, s, c, z);
  switch (e.type) {
    case 'pay': T(e.x, e.y, '+' + Math.round(e.v).toLocaleString('ko-KR'), e.kind === 'scrub' ? C.mitt : C.cobalt, e.kind === 'scrub' ? 25 : 20); if (!quiet) Snd.play('coin'); if (e.kind === 'pool') scene.burst(e.x, e.y + 26, 7, '#d8f1ff'); break;
    case 'serve': { const i = sim.stage.items.indexOf(e.k), n = sim.stage.items.length; scene.add({ k: 'ic', i: e.k, x: L.W * (i + 0.5) / n, y: L.H + 10, x2: e.c.x, y2: e.c.y - 24, life: 0.3 }); if (!quiet) Snd.play('serve'); break; }
    case 'wrong': T(L.W * (sim.stage.items.indexOf(e.k) + 0.5) / sim.stage.items.length, L.H - 24, e.any ? '그거 말고요' : '아직 주문이 없어요', C.red, 19); if (!quiet) Snd.play('wrong'); break;
    case 'empty': T(L.W * (sim.stage.items.indexOf(e.k) + 0.5) / sim.stage.items.length, L.H - 24, sim.fill[e.k] > 0 ? '채우는 중' : '품절, 채우기!', C.red, 19); if (!quiet) Snd.play('empty'); break;
    case 'fill': case 'filled': case 'splash': if (e.type === 'splash') { scene.burst(e.x, e.y - 6, 10, '#e6f7ff', 90); scene.add({ k: 'ring', x: e.x, y: e.y - 4, r: 34, col: '#fff', life: 0.5 }); } if (!quiet) Snd.play(e.type); break;
    case 'rub': scene.burst(e.x, e.y, 2, '#9fd4ef', 60); if (!quiet && scene.t - padT > 0.09) { padT = scene.t; Snd.play('rub'); } break;
    case 'mopped': T(e.x, e.y, '뽀송!', C.cobalt, 21); if (!quiet) Snd.play('mopped'); break;
    case 'slip': T(e.x, e.y - 40, '꽈당!', C.red, 27); scene.burst(e.x, e.y, 14, '#60b0de', 130); scene.shake = 0.45; if (!quiet) { Snd.play('slip'); buzz(60); } break;
    case 'angry': T(e.c.x, e.c.y - 70, e.c.steps[e.c.idx].t === 'pool' ? '물이 이게 뭐야!' : '너무 기다렸어!', C.red, 20); if (!quiet) { Snd.play('angry'); buzz(40); } break;
    case 'leak': T(L.W / 2, L.wallH + 20, '에이, 미지근하네', C.red, 21); if (!quiet) Snd.play('splash'); break;
    case 'lock': T(L.pools[e.k].x + L.pools[e.k].w / 2, L.wallH + 30, '잠갔습니다', C.cobalt, 20); if (!quiet) Snd.play('bagaji'); break;
    case 'bang': scene.shake = 0.25; if (!quiet) { Snd.play('bang'); buzz(20); } break;
    case 'boilerOff': if (!quiet) Snd.play('off'); break;
    case 'boilerOk': T(L.W / 2, L.wallH + 40, '보일러 살아났다!', C.cobalt, 23); if (!quiet) Snd.play('win'); break;
    case 'news': if (!quiet) { $('news').hidden = true; void $('news').offsetWidth; $('news').textContent = NEWS[e.ev]; $('news').hidden = false; newsT = 1.7; Snd.play('news'); } break;
    case 'scrubStart': if (!quiet) { scrubV.start(); $('scrub').hidden = false; fitScrub(); Snd.play('bagaji'); lastScrub = null; } break;
    case 'scrubHit': if (!quiet) { scrubV.on(e.r, e.side); if (e.r === 'air') Snd.play('air'); else if (e.r === 'miss') Snd.play('wrong'); else { Snd.play('scrub' + e.side); if (e.r === 'perfect') Snd.play('ding'); buzz(8); } } break;
    case 'scrubEnd': $('scrub').hidden = true; T(L.W / 2, L.wallH + L.poolH + 60, e.acc > 0.9 ? '때가 국수처럼!' : e.ok ? '아이고 시원하다' : '아야, 살살요', e.ok ? C.mitt : C.red, 26); break;
  }
}
function buzz(n) { if (!Save.d.mute && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(n); }

/* 크기 맞추기 */
function fit() {
  const h = $('hall').getBoundingClientRect(), w = Math.round(h.width), hh = Math.round(h.height); if (w < 10 || hh < 10) return;
  if (scene.w !== w || scene.h !== hh || scene.dpr !== window.devicePixelRatio) { scene.dpr = window.devicePixelRatio; scene.resize(w, hh); if (sim) sim.relayout(scene.L); }
  const L = scene.L, s = L.s; document.querySelectorAll('.taps').forEach(d => { const r = L.pools[d.dataset.p]; d.style.cssText = `left:${(r.x + 8) * s}px;top:${64 * s}px;width:${(r.w - 16) * s}px;height:${(L.wallH - 80) * s}px`; });
  const r = L.pools.warm; $('bLock').style.left = (r.x + r.w / 2) * s + 'px'; $('bLock').style.top = (r.y + r.h * 0.22) * s + 'px'; $('bBoil').style.left = (r.x + r.w / 2) * s + 'px'; $('bBoil').style.top = (r.y + r.h * 0.76) * s + 'px'; $('hall').style.setProperty('--poolb', (L.wallH + L.poolH) * s + 'px'); fitScrub();
}
function fitScrub() { const el = $('scrub'); if (el.hidden) return; const L = scene.L, top = $('hall').getBoundingClientRect().top + (L.wallH + L.poolH + 12) * L.s; el.style.top = top + 'px'; const w = el.clientWidth, h = Math.round(window.innerHeight - top); if (scrubV.w !== w || scrubV.h !== h || scrubV.d !== Math.min(2, window.devicePixelRatio || 1)) scrubV.resize(w, h); }

/* 바닥과 침대 누르기 */
let rub = null; const cv = $('cv'), at = e => { const r = cv.getBoundingClientRect(), s = scene.L.s; return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s }; };
cv.addEventListener('pointerdown', e => {
  if (!playing()) return; e.preventDefault(); const p = at(e); rub = { id: e.pointerId, x: p.x, y: p.y }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 없어도 된다 */ }
  for (let i = 0; i < sim.beds.length; i++) { const b = scene.L.beds[i]; if (p.x > b.x - 10 && p.x < b.x + b.w + 10 && p.y > b.y - 48 && p.y < b.y + b.h + 12 && sim.beds[i] && sim.beds[i].state === 'lie') { sim.startScrub(i); return; } }
  const q = sim.puddleAt(p.x, p.y, 14); if (q) sim.mop(q, 0.24);
});
cv.addEventListener('pointermove', e => { if (!rub || rub.id !== e.pointerId || !playing()) return; const p = at(e), d = Math.hypot(p.x - rub.x, p.y - rub.y); if (d < 3) return; const q = sim.puddleAt((p.x + rub.x) / 2, (p.y + rub.y) / 2, 12); rub.x = p.x; rub.y = p.y; if (q) sim.mop(q, Math.min(0.3, d / 170)); });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { if (rub && rub.id === e.pointerId) rub = null; });
document.querySelectorAll('.pad').forEach(b => { b.onpointerdown = e => { e.preventDefault(); if (playing()) sim.scrubTap(+b.dataset.side); }; b.onclick = e => { if (e.detail === 0 && playing()) sim.scrubTap(+b.dataset.side); }; });
const alarm = (id, f) => { $(id).onpointerdown = e => { e.preventDefault(); if (playing()) f(); }; $(id).onclick = e => { if (e.detail === 0 && playing()) f(); }; }; alarm('bLock', () => sim.lock()); alarm('bBoil', () => sim.boiler());

/* 키보드 */
const VK = { KeyQ: ['hot', 1], KeyA: ['hot', -1], KeyW: ['warm', 1], KeyS: ['warm', -1], KeyE: ['cold', 1], KeyD: ['cold', -1] };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return; const sc = body.dataset.screen;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (sc === 'play') pause(); else if (sc === 'pause') resume(); else if (['stages', 'shop', 'cert'].includes(sc)) go('title'); return; }
  if (e.code === 'KeyM' && !e.repeat) { toggleMute(); return; }
  if (sc === 'result' && e.code === 'KeyR' && !e.repeat) { open(); return; }
  if (!playing()) return; let used = true;
  if (VK[e.code]) { if (!e.repeat && sim.pools[VK[e.code][0]]) hold(VK[e.code][0], VK[e.code][1], e.code); }
  else if (e.repeat && e.code !== 'Space') used = /^(Key[RBGFJZXC]|Digit[123]|Arrow)/.test(e.code);
  else if (/^(Digit|Numpad)[123]$/.test(e.code)) { const k = sim.stage.items[+e.code.slice(-1) - 1]; if (k) sim.serve(k); }
  else if (e.code === 'KeyZ') sim.restock('milk'); else if (e.code === 'KeyX') sim.restock('egg'); else if (e.code === 'KeyC') sim.restock('sik');
  else if (e.code === 'KeyR') sim.lock(); else if (e.code === 'KeyB') sim.boiler();
  else if (e.code === 'KeyG') { for (let i = 0; i < sim.beds.length; i++) if (sim.startScrub(i)) break; }
  else if (e.code === 'KeyF' || e.code === 'ArrowLeft') { if (sim.scrub) sim.scrubTap(0); } else if (e.code === 'KeyJ' || e.code === 'ArrowRight') { if (sim.scrub) sim.scrubTap(1); }
  else if (e.code === 'Space') { if (!e.repeat) sim.mopNext(); } else used = false;
  if (used) e.preventDefault();
});
addEventListener('keyup', e => { if (VK[e.code]) free(VK[e.code][0], e.code); });

function pause() { if (!playing()) return; releaseAll(); Snd.music(false); go('pause'); }
function resume() { Snd.wake(); go('play'); Snd.music(true); last = 0; }
function toggleMute() { Save.d.mute = !Save.d.mute; Save.put(); muteUi(); Snd.mute(Save.d.mute); if (!Save.d.mute) { Snd.wake(); Snd.play('bagaji'); } }
function muteUi() { document.querySelectorAll('.bMute').forEach(b => { b.setAttribute('aria-label', Save.d.mute ? '소리 켜기' : '소리 끄기'); b.setAttribute('aria-pressed', Save.d.mute); b.querySelector('use').setAttribute('href', Save.d.mute ? '#i-off' : '#i-on'); }); }
document.querySelectorAll('.bMute').forEach(b => b.onclick = toggleMute);
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; if (!b.closest('#hall,#dock,#scrub') && !b.classList.contains('bMute')) { Snd.wake(); Snd.play('tap'); }
  if (b.dataset.go) go(b.dataset.go); else if (b.dataset.s !== undefined) intro(b.dataset.s === '-1' ? ENDLESS : STAGES[+b.dataset.s]);
  else if (b.dataset.up) { const k = b.dataset.up, c = UPGRADES[k].cost[Save.d.up[k]]; if (c <= Save.d.bank) { Save.d.bank -= c; Save.d.up[k]++; Save.put(); Snd.play('filled'); showShop(); const n = $('ups').querySelector(`[data-up="${k}"]`); if (!n.disabled) n.focus(); } }
});
$('bGo').onclick = () => intro(STAGES[nextStage()]); $('bEnd').onclick = () => intro(ENDLESS); $('bStart').onclick = open; $('bPause').onclick = pause; $('bResume').onclick = resume; $('bAgain').onclick = open; $('bQuit').onclick = () => go('stages'); $('bRetry').onclick = open;
$('bNext').onclick = () => stage.no === 10 ? go('cert') : intro(STAGES[stage.no]);
$('ceForm').onsubmit = e => { e.preventDefault(); $('nick').blur(); saveCert(); }; let nickT = 0; $('nick').oninput = () => { clearTimeout(nickT); nickT = setTimeout(makeCert, 250); };
$('keys').textContent = '키보드: Q W E 뜨거운 물, A S D 찬물, 1 2 3 간식, Z X C 채우기, 스페이스 바닥 닦기, G 등 밀기 시작, F J 쓱싹, M 소리';
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); if (Snd.ac) Snd.ac.suspend().catch(() => {}); } else { last = 0; if (Snd.ac) Snd.ac.resume().catch(() => {}); } });
addEventListener('blur', releaseAll); addEventListener('resize', fit); if (window.ResizeObserver) new ResizeObserver(fit).observe($('hall'));

function frame(now) {
  requestAnimationFrame(frame); const dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 0; last = now; const sc = body.dataset.screen; if (!sim || !scene.L || !['title', 'intro', 'play', 'pause', 'result'].includes(sc)) return;
  if (sc === 'title' && hand) { hand.step(dt); sim.step(dt); const o = sim.out; sim.out = []; o.forEach(e => react(e, true)); sim.mood = 100; }
  if (sc === 'play') {
    if (!ending) { sim.step(dt); const o = sim.out; sim.out = []; o.forEach(e => react(e, false)); const fl = Object.values(sim.pools).reduce((a, p) => a + (p.leak ? 1.2 : p.dir && !(p.dir > 0 && sim.boilerHits) ? 1 : 0), 0); Snd.flow(Math.min(0.3, fl * 0.16)); if (newsT > 0 && (newsT -= dt) <= 0) $('news').hidden = true;
      if (sim.over) { ending = 1.25; releaseAll(); $('scrub').hidden = true; $('news').hidden = true; $('stamp').textContent = sim.over.why === 'mood' ? '민심 바닥' : '영업 종료'; $('stamp').hidden = false; Snd.play('bagaji'); } }
    else if ((ending -= dt) <= 0) { ending = 0; finish(); return; }
    hud(); if (sim.scrub && !$('scrub').hidden) scrubV.draw(sim, dt);
  }
  if (sc === 'pause' && sim.scrub) scrubV.draw(sim, 0);
  scene.draw(sim, sc === 'pause' || sc === 'intro' ? 0 : dt);
}
const fonts = document.fonts ? Promise.all([document.fonts.load(`40px "Bath Sign"`, '온탕'), document.fonts.load(`500 20px "Bath Body"`, '온탕'), document.fonts.load(`800 20px "Bath Body"`, '온탕')]).catch(() => {}) : Promise.resolve();
Save.load(); Snd.muted = Save.d.mute; muteUi(); document.querySelectorAll('canvas.ico').forEach(c => icon(c.getContext('2d'), c.dataset.i, c.width / 2, c.height * 0.5, c.width * 0.94));
$('hud').hidden = false; fit(); go('title'); requestAnimationFrame(frame); fonts.then(() => { scene.dirty = true; });
