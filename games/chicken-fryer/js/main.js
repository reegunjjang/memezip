// 화면 흐름, 입력, 연출
const $ = (id) => document.getElementById(id);
const cv = $('cv'), cx = cv.getContext('2d');
const KEY = 'chicken-fryer.v1';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

// ---- 저장 ----
const fresh = () => ({ stars: Array(10).fill(0), best: Array(10).fill(0), endless: { pay: 0, n: 0 }, total: { delivered: 0, perfect: 0, many: 0 }, name: '', mute: false });
function loadSave() {
  const base = fresh();
  try {
    const d = JSON.parse(localStorage.getItem(KEY)); if (!d || typeof d !== 'object') return base;
    const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
    base.stars = base.stars.map((_, i) => Math.min(3, num(d.stars && d.stars[i]))); base.best = base.best.map((_, i) => num(d.best && d.best[i]));
    if (d.endless) base.endless = { pay: num(d.endless.pay), n: num(d.endless.n) };
    if (d.total) for (const k in base.total) base.total[k] = num(d.total[k]);
    base.name = typeof d.name === 'string' ? d.name.slice(0, 10) : ''; base.mute = !!d.mute;
  } catch (e) { /* 저장소를 못 쓰면 이번 판만 기억한다 */ }
  return base;
}
const save = loadSave();
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 저장 불가 환경 */ } };
const starSum = () => save.stars.reduce((a, b) => a + b, 0);
const opened = (i) => i === 0 || save.stars[i - 1] > 0;
const nextStage = () => { const i = save.stars.findIndex((s) => !s); return i < 0 ? 9 : i; };
const endlessOpen = () => save.stars[ENDLESS_UNLOCK - 1] > 0;

// ---- 상태 ----
let g = null, L = null, back = null, ui = null, screen = 'title', paused = false, pending = null, clock = 0, last = 0, W = 0, H = 0, dpr = 1;
const newUi = () => ({ press: {}, fly: [], parts: [], pops: [], banner: null, sauce: null, shake: 0, wait: 1.1, calm, nag: 0, ended: 0, burners: 0 });

function resize() {
  W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); Art.clear(); if (g) build();
}
function build() {
  const top = $('hud').getBoundingClientRect().height || 50;
  L = Kitchen.layout(W, H, top, g); L.dpr = dpr; L.keys = fine;
  back = document.createElement('canvas'); back.width = cv.width; back.height = cv.height;
  const c = back.getContext('2d'); c.scale(dpr, dpr); Kitchen.bg(c, L, g.cfg);
}
function go(name) { screen = name; document.body.dataset.screen = name; if (name !== 'play') { g = null; Sound.quiet(); Sound.music(0); } if (name === 'map') drawMap(); if (name === 'title') titleText(); }
let backTo = null;
function open(id) { document.querySelectorAll('.modal.open').forEach((m) => m.classList.remove('open')); const m = $(id); m.classList.add('open'); m.scrollTop = 0; const b = m.querySelector('.btn.main:not([disabled])'); if (b && id !== 'cert') b.focus({ preventScroll: true }); }
function closeAll() { document.querySelectorAll('.modal.open').forEach((m) => m.classList.remove('open')); if (document.activeElement) document.activeElement.blur(); }
const say = (s) => { $('live').textContent = s; };

// ---- 첫 화면, 쿠폰 ----
function titleText() {
  const n = starSum();
  $('titleLine').textContent = n ? `${rankOf(n).name}, 별 ${n}개. 기름이 식기 전에 오셨군요.` : '간판 닭이 왜 웃는지는 묻지 않기로 해요.';
  $('startBtn').textContent = n >= 30 ? '결승전 다시 하기' : n ? `${nextStage() + 1}단계 영업 시작` : '영업 시작';
  $('endlessBtn').disabled = !endlessOpen();
}
function drawMap() {
  $('starSum').textContent = starSum(); const nx = nextStage();
  $('cells').innerHTML = STAGES.map((s, i) => {
    const o = opened(i), st = save.stars[i];
    return `<li><button class="cell${s.boss ? ' boss' : ''}${o && !st && i === nx ? ' next' : ''}" data-i="${i}" type="button" ${o ? '' : 'disabled'} aria-label="${s.id}단계 ${s.name}, ${o ? `별 ${st}개` : '잠김'}"><b>${s.name}</b><span class="n">${s.id}</span>`
      + (st ? '<span class="stamp">닭</span>' : '') + (o ? `<span><span class="pips">${[1, 2, 3].map((k) => `<i class="${k <= st ? 'on' : ''}"></i>`).join('')}</span>${st ? `<small>${won(save.best[i])}원</small>` : `<small>${s.boss ? '보스 영업' : '새 영업'}</small>`}</span>` : '<small>앞 단계를 깨면 열려요</small>') + '</button></li>';
  }).join('');
  const e = $('endlessCell'); e.disabled = !endlessOpen();
  e.innerHTML = `<b>무한 영업</b><span>${endlessOpen() ? (save.endless.pay ? `최고 ${won(save.endless.pay)}원, ${save.endless.n}마리` : '평판이 다할 때까지') : `${ENDLESS_UNLOCK}단계를 깨면 열려요`}</span>`;
  const n = starSum(); $('gearList').innerHTML = GEAR.map((x) => `<li class="${n >= x.need ? 'on' : ''}"><span>${n >= x.need ? '장착됨' : `별 ${x.need}개`}</span><b>${x.name}</b><span>${x.desc}</span></li>`).join('');
}
function brief(cfg) {
  pending = cfg; $('bNo').textContent = cfg.endless ? '문 닫지 않는 날' : `${cfg.id}단계${cfg.boss ? ' 보스 영업' : ''}`; $('bName').textContent = cfg.name; $('bIntro').textContent = cfg.intro; $('bTip').textContent = cfg.tip;
  const row = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
  $('bGoals').innerHTML = cfg.endless ? row('평판', '5개') + row('최고 매출', `${won(save.endless.pay)}원`) : row('영업 시간', `${cfg.time}초`) + row(cfg.boss ? '이기려면' : '별 하나', cfg.boss ? '허기 0 만들기' : `${won(cfg.stars[0])}원`) + row('별 둘', `${won(cfg.stars[1])}원`) + row('별 셋', `${won(cfg.stars[2])}원`) + (cfg.fresh ? row('새로 등장', cfg.fresh) : '');
  open('brief');
}

// ---- 영업 시작과 끝 ----
function start(cfg) {
  closeAll(); Sound.init(); g = new SIM.Game(cfg, gearOf(starSum())); ui = newUi(); paused = false; screen = 'play'; document.body.dataset.screen = 'play';
  $('stageName').textContent = cfg.endless ? '무한 영업' : `${cfg.id}단계`; $('goal').style.visibility = cfg.endless ? 'hidden' : '';
  if (!cfg.endless) [...$('goal').querySelectorAll('span')].forEach((s, i) => { s.style.left = `${cfg.stars[i] / cfg.stars[2] * 100}%`; s.className = ''; });
  $('hearts').innerHTML = '<i></i>'.repeat(5); hudKey = ''; build();
  ui.banner = { a: cfg.name, b: '영업 개시', t: 1.3, max: 1.3, col: '#f5b120' }; Sound.play('bell'); Sound.music(cfg.boss ? 142 : 118);
}
function setPause(v) {
  if (!g || g.over || paused === v) return; paused = v;
  if (v) { $('pTip').textContent = g.cfg.tip; open('pause'); Sound.quiet(); Sound.music(0); } else { closeAll(); last = 0; Sound.init(); Sound.music(g.cfg.boss ? 142 : 118); }
}
function finish() {
  const o = g.over, c = g.cfg, S = g.stat, before = starSum(); Sound.quiet(); Sound.music(0); Sound.play(o.win && !c.endless ? 'win' : 'lose');
  const hadEndless = endlessOpen(); save.total.delivered += S.delivered; save.total.perfect += S.perfect; save.total.many += S.muManyi; let rec = false;
  if (c.endless) { if (g.revenue > save.endless.pay) { rec = true; save.endless.pay = g.revenue; } save.endless.n = Math.max(save.endless.n, S.delivered); } else if (o.win) { const i = c.id - 1; rec = g.revenue > save.best[i] && save.best[i] > 0; save.best[i] = Math.max(save.best[i], g.revenue); save.stars[i] = Math.max(save.stars[i], o.stars); }
  store(); const after = starSum();
  $('rNo').textContent = c.endless ? '무한 영업 정산' : `${c.id}단계 ${c.name}`;
  $('rTitle').textContent = c.endless ? `${S.delivered}마리에서 마감` : o.win ? (c.id === 10 ? '동네가 배부르다!' : c.boss ? '단톡방이 조용해졌다' : ['', '장사 성공', '단골이 생겼다', '전설의 하루'][o.stars]) : '오늘은 여기까지';
  $('rStars').innerHTML = c.endless ? '' : [1, 2, 3].map((k) => `<i class="${k <= o.stars ? 'on' : ''}"></i>`).join('');
  let line;
  if (c.endless) line = rec ? '최고 매출을 새로 썼습니다.' : `최고 기록은 ${won(save.endless.pay)}원입니다.`;
  else if (o.win) line = o.stars === 3 ? (rec ? '최고 매출까지 새로 썼습니다.' : '간판 닭이 양쪽 엄지를 들었습니다.') : `별 ${o.stars + 1}개까지 ${won(c.stars[o.stars] - g.revenue)}원 남았습니다.`;
  else if (o.why === 'hearts') line = '기다리다 간 손님이 많아 평판이 바닥났습니다.';
  else line = c.boss ? `허기 ${Math.ceil(g.boss.hp)}만 더 채웠으면 됐습니다.` : `목표까지 ${won(c.stars[0] - g.revenue)}원 모자랐습니다.`;
  $('rLine').textContent = line;
  const row = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
  $('rStats').innerHTML = row('매출', `${won(g.revenue)}원`) + (o.bonus ? row('일찍 끝낸 보너스', `${won(o.bonus)}원 포함`) : '') + row('내보낸 치킨', `${S.delivered}마리`) + row('바삭 완벽', `${S.perfect}마리`) + row('최고 연속', `${S.maxCombo}번`) + (g.has('mu') ? row('반반무많이', `${S.muManyi}번`) : '') + row('놓친 손님', `${S.missed}명`);
  const got = GEAR.filter((x) => before < x.need && after >= x.need).map((x) => `새 장비 ${x.name}: ${x.desc}`); if (!hadEndless && endlessOpen()) got.push('무한 영업이 열렸습니다.');
  $('rGot').textContent = got.join(' '); const nb = $('nextBtn'); const can = !c.endless && o.win && c.id < 10; nb.hidden = !can && !(c.id === 10 && o.win); nb.textContent = can ? `${c.id + 1}단계 ${STAGES[c.id].name}` : '명장 인증서 받기';
  $('retryBtn').className = nb.hidden ? 'btn main' : 'btn'; $('rCert').hidden = c.id === 10 && o.win; open('result');
}

// ---- 인증서 ----
const certData = () => ({ name: save.name.trim(), stars: save.stars, total: starSum(), rank: rankOf(starSum()).name, delivered: save.total.delivered, perfect: save.total.perfect, many: save.total.many, endless: save.endless.pay });
let certT = 0;
const certDraw = () => { $('cImg').src = Cert.render(certData()).toDataURL('image/png'); };
function certOpen(from) { backTo = from; $('nameIn').value = save.name; $('cHint').textContent = '저장이 안 되면 그림을 길게 눌러 저장하세요.'; certDraw(); open('cert'); }

// ---- 연출 ----
const NO = { bowlFull: '반죽통이 찼어요', vatFull: '솥이 꽉 찼어요', rackFull: '식힘망이 찼어요', boxFull: '상자가 모자라요', coating: '반죽 묻히는 중', raw: '아직 덜 익었어요', resting: '한 김 식히는 중', fire: '불부터 끄세요!', noBox: '포장할 치킨이 없어요', sauced: '이미 다 발랐어요', mismatch: '주문서와 달라요', auto: '오늘은 자동이에요' };
function pop(at, s, col, big) { ui.pops.push({ x: Math.max(60, Math.min(W - 60, at.cx)), y: at.cy, s, col, t: big ? 1.3 : 0.9, max: big ? 1.3 : 0.9, big }); if (ui.pops.length > 9) ui.pops.shift(); }
function burst(at, n, cols, sp = 150) { if (calm) n = Math.min(n, 4); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (0.4 + Math.random()); ui.parts.push({ x: at.cx, y: at.cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 2 + Math.random() * 3.5, c: cols[i % cols.length], t: 0.45 + Math.random() * 0.4 }); } if (ui.parts.length > 150) ui.parts.splice(0, ui.parts.length - 150); }
const banner = (a, b, col, t = 1.8) => { ui.banner = { a, b, col, t, max: t }; };
const TELE = { burst: ['단톡방이 술렁인다', '주문이 몰려옵니다', 'chat'], addmu: ['무 하나 더요!', '주문서 치킨무가 늘어납니다', 'chat'], goal: ['슛!', '골이면 주문 폭탄', 'whistle'], shake: ['함성이 몰려온다', '솥 온도가 치솟습니다', 'beep'], var: ['비디오 판독', '주문이 하나 바뀝니다', 'beep'] };
function handle(e) {
  const at = e.at ? Kitchen.at(L, e.at) : null;
  switch (e.type) {
    case 'move': { const a = Kitchen.at(L, e.from), b = Kitchen.at(L, e.to); e.item.fly = 1; ui.fly.push({ it: e.item, a, b, t: 0, max: calm ? 0.05 : 0.22, to: e.to, s: Math.min(34, Math.min(b.w, b.h) * 0.32) }); Sound.play(e.to[0] === 'bowl' ? 'squish' : e.to[0].startsWith('fry') ? 'drop' : 'lift'); break; }
    case 'order': Sound.play('bell'); break;
    case 'ready': Sound.play('ready'); break;
    case 'late': Sound.play('late'); break;
    case 'burnt': { const r = Kitchen.at(L, ['fry' + e.vat, e.slot]); pop(r, '탔어요!', '#ff6a4a'); burst(r, 10, ['#33241e', '#6b5a50']); Sound.play('trash'); break; }
    case 'grade': { const m = { good: ['딱 좋아!', '#8df0ab'], early: ['조금 일러요', '#ffe08a'], late: ['좀 탔어요', '#ff9a6b'], thick: ['떡반죽이에요', '#ffe08a'] }[e.g]; pop(at, m[0], m[1]); if (e.g === 'good') { Sound.play('good'); burst(at, 8, ['#ffd34d', '#fff']); } break; }
    case 'no': if (e.why === 'empty') break; if (clock > ui.nag) { ui.nag = clock + 0.35; pop(at || L.kitchen, NO[e.why] || '안 돼요', '#fff'); Sound.play('no'); } break;
    case 'burner': ui.burners++; Sound.play('click'); break;
    case 'select': Sound.play('tap'); break;
    case 'sauce': ui.sauce = { ...e, t: 0.25 }; Sound.play('brush'); break;
    case 'side': Sound.play(e.k === 'mu' ? 'plop' : 'can'); break;
    case 'trash': pop(at, `재료비 -${won(e.cost)}`, '#ffb39c'); burst(at, 8, ['#5d6b68', '#33241e']); Sound.play('trash'); break;
    case 'deliver': {
      const r = L.tickets[e.slot]; pop({ cx: r.cx, cy: r.cy + 14 }, `+${won(e.pay)}`, '#fff3b0', true); if (e.many) { banner('반반무많이!', '전설의 조합 보너스', '#f5b120', 1.2); Sound.play('many'); } else Sound.play('cash', e.combo);
      burst(r, 16, ['#f5b120', '#d8311f', '#fff6e3']); ui.fly.push({ boxTo: r, a: L.boxes[e.box], b: r, t: 0, max: calm ? 0.05 : 0.26 }); say(`${won(e.pay)}원 받음, ${e.combo}연속`); break;
    }
    case 'expire': { const r = L.tickets[e.slot]; pop(r, '손님이 떠났어요', '#ff9a6b', true); ui.shake = 0.35; Sound.play('angry'); say('손님이 떠났습니다'); break; }
    case 'heal': banner('평판 회복', '열 마리째 단골 인증', '#2fa35a', 1.2); break;
    case 'rush': banner('야식 러시', `한꺼번에 ${e.n}건`, '#d8311f', 1.6); Sound.play('beep'); break;
    case 'fire': banner('기름에 불!', '솥을 세 번 눌러 뚜껑을 덮으세요', '#d8311f', 2.4); ui.shake = 0.5; Sound.play('fire'); break;
    case 'lid': pop(L.fry[e.vat].oil, e.left ? '텅!' : '불 껐어요', '#fff'); Sound.play('lid'); break;
    case 'tele': { const m = TELE[e.kind]; banner(m[0], m[1], '#d8311f', 2); Sound.play(m[2]); break; }
    case 'hit': if (e.kind === 'goal') { Sound.play('crowd'); ui.shake = 0.5; burst({ cx: W / 2, cy: H * 0.3 }, 30, ['#d8311f', '#f5b120', '#fff', '#45bd6f'], 330); } if (e.kind === 'shake') { Sound.play('rumble'); ui.shake = 1; } if (e.kind === 'burst' || e.kind === 'addmu') Sound.play('chat'); break;
    case 'changed': banner('주문 변경!', '노란 주문서를 확인하세요', '#f5b120', 1.6); Sound.play('chat'); break;
    case 'over': ui.ended = 1.5; if (e.why === 'boss') { banner(g.cfg.id === 10 ? '승리의 치킨!' : '배부른 단톡방', '허기 완전 해결', '#2fa35a', 1.6); Sound.play('crowd'); burst({ cx: W / 2, cy: H * 0.35 }, 70, ['#d8311f', '#f5b120', '#fff'], 380); } else { banner(e.win ? '영업 끝' : '영업 종료', e.why === 'time' ? '셔터 내립니다' : '평판이 바닥났습니다', e.win ? '#f5b120' : '#d8311f', 1.6); Sound.play('whistle'); } break;
  }
}

// ---- 다음에 할 일 안내 ----
const TEACH = { 1: 3, 2: 2, 3: 2, 4: 2, 6: 1 };
function advise() {
  if (g.over) return null; const F = SIM.FRY;
  for (let v = 0; v < 2; v++) if (g.fry[v].fire > 0) return { r: L.fry[v].oil, s: '눌러서 뚜껑을 덮으세요' };
  const teach = TEACH[g.cfg.id] || 0; if (!teach || save.stars[g.cfg.id - 1] || g.stat.delivered >= teach) return null;
  if (!g.cfg.auto) for (let v = 0; v < 2; v++) { const f = g.fry[v], b = F[v].band; if (!f.on && f.temp < b[0] + 4) return { r: L.fry[v].knob, s: '식어 가요, 불을 켜세요' }; if (f.on && f.temp > b[1] - 4) return { r: L.fry[v].knob, s: '뜨거워요, 불을 끄세요' }; }
  const b = g.cur(); if (b && !b.item.fly) {
    const o = g.tickets.filter((x) => x && canBe(b, x)).sort((p, q) => p.pat - q.pat)[0];
    if (o) { const need = left(b, o); if (need.length) return { r: L.btns[need[0]], s: need.length > 1 ? `${FLAVORS[need[0]].name}을 바르세요` : `한쪽에 ${FLAVORS[need[0]].name}을 바르세요` }; if (b.mu !== o.mu) return { r: L.btns.mu, s: `치킨무 ${o.mu}개를 맞추세요` }; if (b.dr !== o.dr) return { r: L.btns.dr, s: `음료 ${o.dr}개를 맞추세요` }; return { r: L.btns.done, s: '포장 완료를 누르세요' }; }
  }
  for (let v = 1; v >= 0; v--) for (let i = 0; i < g.fry[v].slots.length; i++) { const it = g.fry[v].slots[i]; if (it && it.p >= 1) return { r: L.fry[v].slots[i], s: v ? '황금색! 건져서 포장대로' : '초벌 끝! 건지세요' }; }
  const r = g.rack.findIndex((x) => x && x.rest >= SIM.REST); if (r >= 0 && g.fry[1].slots.includes(null) && g.boxes.includes(null)) return { r: L.rack[r], s: '다 식었어요, 재벌 솥으로' };
  const w = g.bowls.findIndex((x) => x && x.coat >= SIM.COAT); if (w >= 0) return { r: L.bowls[w], s: '반죽 완료, 초벌 솥으로' };
  if (!g.bowls.some(Boolean) && g.fry[0].slots.filter(Boolean).length + g.rack.filter(Boolean).length < 2) return { r: L.raw, s: '생닭을 눌러 반죽하세요' };
  return { s: '고리가 초록이 되면 누르세요' };
}
const left = (b, o) => { const n = o.halves.filter((h) => h !== 'f'); for (const h of b.halves.slice(0, b.n)) { const k = n.indexOf(h); if (k < 0) return null; n.splice(k, 1); } return n; };
const canBe = (b, o) => left(b, o) !== null;

// ---- 매 프레임 ----
let hudKey = '';
function hud() {
  const low = g.left < 11 && !g.cfg.endless, sec = g.cfg.endless ? Math.floor(g.t) : Math.max(0, Math.ceil(g.left)), k = `${sec}|${g.revenue}|${g.hearts}|${g.combo}`; if (k === hudKey) return; hudKey = k;
  $('clock').textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; $('clock').parentNode.classList.toggle('low', low);
  $('cash').textContent = won(g.revenue); $('combo').textContent = g.combo > 1 ? `${g.combo}연속` : '';
  if (!g.cfg.endless) { $('goalFill').style.transform = `scaleX(${Math.min(1, g.revenue / g.cfg.stars[2])})`; [...$('goal').querySelectorAll('span')].forEach((s, i) => { const on = g.revenue >= g.cfg.stars[i]; if (on && !s.className) Sound.play('stamp'); s.className = on ? 'on' : ''; }); }
  [...$('hearts').children].forEach((h, i) => { h.className = i < g.hearts ? '' : 'off'; }); $('hearts').setAttribute('aria-label', `평판 ${g.hearts}`);
}
function tickUi(dt) {
  for (const k in ui.press) if (ui.press[k] > 0) ui.press[k] -= dt;
  ui.fly = ui.fly.filter((f) => { f.t += dt; if (f.t >= f.max) { if (f.it) f.it.fly = 0; return false; } return true; });
  ui.parts = ui.parts.filter((p) => { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; return p.t > 0; });
  ui.pops = ui.pops.filter((p) => { p.t -= dt; return p.t > 0; });
  if (ui.banner) { ui.banner.t -= dt; if (ui.banner.t <= 0) ui.banner = null; } if (ui.sauce) { ui.sauce.t -= dt; if (ui.sauce.t <= 0) ui.sauce = null; } if (ui.shake > 0) ui.shake -= dt;
}
function render() {
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(back, 0, 0); const sh = ui.shake > 0 && !calm ? ui.shake * 7 : 0; cx.setTransform(dpr, 0, 0, dpr, Math.sin(clock * 71) * sh * dpr, Math.cos(clock * 63) * sh * dpr);
  Kitchen.draw(cx, L, g, ui, clock);
  ui.fly.forEach((f) => { const k = Math.min(1, f.t / f.max), e = k * k * (3 - 2 * k), x = f.a.cx + (f.b.cx - f.a.cx) * e, y = f.a.cy + (f.b.cy - f.a.cy) * e - Math.sin(k * Math.PI) * 42; if (f.it) Art.batch(cx, x, y, f.s, f.it, dpr); else { Art.box(cx, x - 27, y - 18, 54, 36, 4, Art.RED, Art.INK, 2.4); Art.box(cx, x - 30, y - 21, 60, 13, 3, Art.PAPER, Art.INK, 2.4); } });
  ui.parts.forEach((p) => { cx.globalAlpha = Math.min(1, p.t * 4); cx.fillStyle = p.c; cx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }); cx.globalAlpha = 1;
  if (g.cfg.rain && !calm) { cx.strokeStyle = 'rgba(190,225,240,.28)'; cx.lineWidth = 1.5; cx.beginPath(); for (let i = 0; i < 34; i++) { const x = (Art.seeded(i) * W + clock * 40) % W, y = (Art.seeded(i + 60) * H + clock * (620 + i * 9)) % H; cx.moveTo(x, y); cx.lineTo(x - 4, y + 17); } cx.stroke(); }
  const a = ui.wait <= 0 && advise(); if (a) coach(a);
  ui.pops.forEach((p) => { const k = 1 - p.t / p.max; cx.globalAlpha = Math.min(1, p.t * 4); Art.text(cx, p.s, p.x, p.y - 12 - k * 34, Art.F(p.big ? 24 : 18), p.col, 'center', Art.INK, 5); cx.globalAlpha = 1; });
  if (ui.banner) { const b = ui.banner, k = Math.min(1, (b.max - b.t) / 0.16), out = Math.min(1, b.t / 0.16), y = L.strip ? L.strip.y + L.strip.h + 38 : L.kitchen.y + Math.min(70, L.kitchen.h * 0.16), w = Math.min(W - 24, 420), x = W / 2 + (calm ? 0 : (1 - k) * -W + (1 - out) * W); const red = b.col !== '#f5b120'; Art.box(cx, x - w / 2 + 4, y - 27, w, 62, 9, Art.INK, null); Art.box(cx, x - w / 2, y - 32, w, 62, 9, b.col, Art.INK, 3); Art.text(cx, b.a, x, y - 11, Art.F(Art.fit(cx, b.a, w - 24, 27)), red ? '#fff' : Art.INK); Art.text(cx, b.b, x, y + 14, Art.B(Art.fit(cx, b.b, w - 24, 14, Art.B), 700), red ? '#fff' : Art.INK); }
}
function coach({ r, s }) {
  const c = cx, f = 16; c.font = Art.F(f); const w = c.measureText(s).width + 24;
  if (!r) { const q = L.kitchen; const y = L.boxArea.cy; Art.box(c, L.boxArea.cx - w / 2, y - 17, w, 34, 8, Art.INK, null); Art.text(c, s, L.boxArea.cx, y + 1, Art.F(f), '#ffe9b0'); return q; }
  const b = calm ? 0 : Math.sin(clock * 7) * 4, up = r.y - 50 > L.top + 60, y = up ? r.y - 27 + b : r.y + r.h + 27 - b, x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, r.cx));
  c.strokeStyle = '#fff'; c.lineWidth = 4; Art.rr(c, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10); c.stroke(); c.strokeStyle = Art.RED; c.lineWidth = 2; c.stroke();
  c.fillStyle = Art.INK; c.beginPath(); const d = up ? 1 : -1; c.moveTo(r.cx - 9, y + 13 * d); c.lineTo(r.cx + 9, y + 13 * d); c.lineTo(r.cx, y + 25 * d); c.fill();
  Art.box(c, x - w / 2, y - 16, w, 32, 8, Art.INK, null); Art.text(c, s, x, y + 1, Art.F(f), '#ffe9b0');
}
function drawTitle() { cx.setTransform(dpr, 0, 0, dpr, 0, 0); const land = W / H > 1.05; const w = land ? Math.min(W * 0.54, H * 0.74) : Math.min(W * 0.92, H * 0.52, 560); Art.street(cx, W, H, calm ? 1 : clock, land ? { cx: W * 0.5 - w * 0.36, W: w, signY: H * 0.395 } : { gy: H - 196, signY: Math.max(w * 0.53, (H - 196) * 0.42), W: w }); }
let slowT = 0;
function frame() {
  requestAnimationFrame(frame);
  const now = performance.now() / 1000; let dt = last ? Math.min(0.25, now - last) : 0; last = now; clock += dt;
  if (screen !== 'play') { if (screen === 'title' || now - slowT > 0.5) { slowT = now; if (screen === 'title') drawTitle(); else if (screen === 'map') { cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = '#1d5b55'; cx.fillRect(0, 0, W, H); cx.strokeStyle = '#184d48'; cx.lineWidth = 2; cx.beginPath(); for (let i = 0; i < Math.max(W, H); i += 34) { cx.moveTo(i, 0); cx.lineTo(i, H); cx.moveTo(0, i); cx.lineTo(W, i); } cx.stroke(); } } return; }
  if (!g || paused) return;
  if (ui.wait > 0) ui.wait -= dt; else if (!g.over) for (let s = dt; s > 0 && !g.over; s -= 1 / 60) g.step(Math.min(s, 1 / 60));
  flush(); tickUi(dt); hud(); render();
  const n = g.over ? 0 : g.fry.reduce((a, f) => a + f.slots.filter(Boolean).length, 0); Sound.sizzle(n, Math.max(0, Math.min(1, (Math.max(g.fry[0].temp, g.fry[1].temp) - 185) / 35)), clock);
  if (ui.ended > 0) { ui.ended -= dt; if (ui.ended <= 0) finish(); }
}
function flush() { const ev = g.events.splice(0); ev.forEach(handle); }

// ---- 입력 ----
const inR = (r, x, y) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
function press(k) { ui.press[k] = 0.12; if (k === 'done') g.deliver(); else if (k === 'trash') g.trash(); else if (k === 'mu' || k === 'dr') g.side(k); else g.sauce(k); }
function tap(x, y) {
  for (const k in L.btns) if (inR(L.btns[k], x, y)) return press(k);
  for (let i = 0; i < L.boxes.length; i++) if (inR(L.boxes[i], x, y)) return g.select(i);
  for (let v = 0; v < 2; v++) { const f = L.fry[v], K = f.knob; if (inR({ x: K.x - 8, y: K.y - 6, w: K.w + 16, h: K.h + 14 }, x, y)) return g.burner(v); const s = f.slots.findIndex((r) => inR({ x: r.x - 2, y: f.r.y, w: r.w + 4, h: f.r.h - f.ph + 2 }, x, y)); if (s >= 0) return g.vat(v, s); }
  const r = L.rack.findIndex((q) => inR(q, x, y)); if (r >= 0) return g.rackTap(r);
  const b = L.bowls.findIndex((q) => inR(q, x, y)); if (b >= 0) return g.bowl(b);
  if (inR(L.raw, x, y)) return g.raw();
  const t = L.tickets.findIndex((q, i) => g.tickets[i] && inR(q, x, y)); if (t >= 0) return g.deliver(t);
}
const live = () => g && !paused && !g.over && ui.wait <= 0;
cv.addEventListener('pointerdown', (e) => { if (e.button) return; Sound.init(); if (screen === 'play' && live()) { e.preventDefault(); tap(e.clientX, e.clientY); } });
cv.addEventListener('contextmenu', (e) => e.preventDefault());
const KEYMAP = { KeyQ: () => g.raw(), KeyW: () => g.best('bowl'), KeyE: () => g.best('fry0'), KeyR: () => g.best('rack'), KeyT: () => g.best('fry1'), KeyA: () => g.burner(0), KeyS: () => g.burner(1), Digit1: () => press('y'), Digit2: () => press('s'), Digit3: () => press('mu'), Digit4: () => press('dr'), Space: () => press('done'), KeyX: () => press('trash'), ArrowLeft: () => hop(-1), ArrowRight: () => hop(1) };
function hop(d) { const n = g.boxes.length; for (let k = 1; k <= n; k++) { const i = (g.active + d * k + n * k) % n; if (g.boxes[i]) { g.select(i); return; } } }
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') e.target.blur(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyM') return $('muteBtn').click();
  if (e.code === 'Escape' || e.code === 'KeyP') { if (screen === 'play' && g && !g.over) return setPause(!paused); if (e.code === 'Escape') { if ($('cert').classList.contains('open')) $('cClose').click(); else if ($('brief').classList.contains('open')) $('bBack').click(); } return; }
  if (screen === 'play' && !paused && !g.over && KEYMAP[e.code]) { e.preventDefault(); if (!e.repeat && live()) { Sound.init(); KEYMAP[e.code](); } }
});
const on = (id, f) => $(id).addEventListener('click', () => { Sound.init(); Sound.play('tap'); f(); });
on('startBtn', () => brief(STAGES[nextStage()])); on('mapBtn', () => go('map')); on('endlessBtn', () => brief(ENDLESS)); on('certBtn', () => certOpen(null)); on('endlessCell', () => brief(ENDLESS));
on('goBtn', () => start(pending)); on('bBack', () => { closeAll(); if (g) go('map'); }); on('pauseBtn', () => setPause(true)); on('resumeBtn', () => setPause(false)); on('pRetry', () => start(g.cfg)); on('quitBtn', () => { closeAll(); go('map'); });
on('nextBtn', () => { if (g.cfg.id === 10) certOpen('result'); else { const n = STAGES[g.cfg.id]; go('map'); brief(n); } }); on('retryBtn', () => start(g.cfg)); on('rMap', () => { closeAll(); go('map'); }); on('rCert', () => certOpen('result'));
on('cClose', () => { if (backTo) open(backTo); else closeAll(); }); document.querySelectorAll('[data-home]').forEach((b) => b.addEventListener('click', () => { Sound.play('tap'); go('title'); }));
$('cells').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) { Sound.init(); Sound.play('tap'); brief(STAGES[+b.dataset.i]); } });
$('nameIn').addEventListener('input', (e) => { save.name = e.target.value.slice(0, 10); clearTimeout(certT); certT = setTimeout(() => { store(); certDraw(); }, 250); });
on('saveBtn', async () => { clearTimeout(certT); store(); const b = await Cert.save(certData()); $('cHint').textContent = b ? '1080×1350 PNG를 저장했습니다.' : '저장하지 못했습니다. 그림을 길게 눌러 주세요.'; Sound.play('stamp'); });
function muteUi() { $('muteBtn').setAttribute('aria-pressed', save.mute); $('muteBtn').setAttribute('aria-label', save.mute ? '소리 켜기' : '소리 끄기'); Sound.mute(save.mute); }
$('muteBtn').addEventListener('click', () => { save.mute = !save.mute; Sound.init(); muteUi(); store(); $('muteBtn').blur(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (screen === 'play') setPause(true); Sound.suspend(); } else { last = 0; Sound.resume(); } });
addEventListener('resize', resize); addEventListener('orientationchange', resize);

muteUi(); titleText(); resize();
Promise.all([document.fonts.load('20px Fry', '반'), document.fonts.load('700 20px Body', '반')]).catch(() => {}).then(() => { Art.clear(); requestAnimationFrame(frame); });
