'use strict';
(() => {
const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d');
const W = 720, H = 760, LASER = 400, LIMIT = 12, HOLD = 0.25, TOTAL = 7;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};
const BEST = 'barcodeScan.best';

const ROUNDS = [
  { name: '마트 영수증', tip: '바코드를 빨간 선에!', kind: 'paper', ang: 9, pos: 34, dist: 9 },
  { name: '주머니 속 구겨진 영수증', tip: '먼저 탁탁 펴세요', kind: 'paper', crumple: 3, ang: 8, pos: 32, dist: 8 },
  { name: '절전 모드 폰 쿠폰', tip: '화면 밝기부터!', kind: 'phone', dim: 2, ang: 8, pos: 30, dist: 8 },
  { name: '커피 들고 한 손 정산', tip: '손이 덜덜…', kind: 'paper', shake: 16, ang: 7, pos: 30, dist: 8 },
  { name: '자동 회전되는 폰', tip: '자꾸 돌아간다!', kind: 'phone', spin: 14, ang: 7, pos: 28, dist: 7 },
  { name: '쨍한 햇빛 반사', tip: '빛이 지나간 틈에!', kind: 'phone', glare: true, ang: 6, pos: 28, dist: 7 },
  { name: '퇴근길 뒤차 5대', tip: '구겨짐 + 손떨림, 마지막!', kind: 'paper', crumple: 4, shake: 12, ang: 6, pos: 26, dist: 7 }
];

/* ---------- 소리 ---------- */
let ac = null, muted = store.get('barcodeScan.muted') === '1';
function audio() {
  if (muted) return null;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
  } catch (e) { return null; }
  return ac;
}
function tone(f, dur, type = 'square', vol = 0.12, delay = 0, to) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), v = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.linearRampToValueAtTime(to, t + dur);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(v); v.connect(a.destination); o.start(t); o.stop(t + dur);
}
const sfx = {
  beep() { tone(1760, 0.14, 'square', 0.14); },
  gate() { tone(90, 0.7, 'sawtooth', 0.1, 0.12, 230); },
  honk(n) { for (let i = 0; i < n; i++) { tone(370, 0.22, 'sawtooth', 0.11, i * 0.27); tone(466, 0.22, 'square', 0.06, i * 0.27); } },
  tap() { tone(220, 0.07, 'triangle', 0.2, 0, 90); },
  fail() { tone(300, 0.5, 'sawtooth', 0.12, 0, 70); },
  chime() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.16, i * 0.12)); }
};
function paintMute() { $('mute').textContent = muted ? '🔇' : '🔊'; $('mute').setAttribute('aria-pressed', muted); $('mute').setAttribute('aria-label', muted ? '소리 켜기' : '음소거'); }
function toggleMute() {
  muted = !muted; store.set('barcodeScan.muted', muted ? '1' : '0'); paintMute();
  if (muted && ac) ac.suspend(); else sfx.tap();
}

/* ---------- 상태 ---------- */
const S = { phase: 'intro', i: 0, score: 0, t: 0, hold: 0, after: 0, gate: 0, x: 0, y: 0, dist: 50, ang: 0, ideal: 50, spinDir: 1, crumple: 0, dim: 0, honks: 0, results: [], msg: '', ok: {} };
const rand = (a, b) => a + Math.random() * (b - a);
const sign = () => Math.random() < 0.5 ? -1 : 1;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const best = () => { try { return JSON.parse(store.get(BEST)); } catch (e) { return null; } };
function paintBest() { const b = best(); $('best').textContent = b ? b.score.toLocaleString() : '-'; }

function setDist(v) { S.dist = clamp(v, 0, 100); $('dist').value = Math.round(S.dist); }
function setAng(v) { S.ang = clamp(v, -60, 60); $('ang').value = Math.round(S.ang); }
function move(dx, dy) { S.x = clamp(S.x + dx, -270, 270); S.y = clamp(S.y + dy, -240, 250); }

function newRound() {
  const r = ROUNDS[S.i];
  S.phase = 'play'; S.t = 0; S.hold = 0; S.gate = 0; S.honks = 0;
  S.ideal = Math.round(rand(35, 65));
  S.x = sign() * rand(70, 190); S.y = sign() * rand(100, 200);
  setDist(S.ideal + sign() * rand(20, 32)); setAng(sign() * rand(18, 40));
  S.spinDir = sign(); S.crumple = r.crumple || 0; S.dim = r.dim || 0;
  $('round').textContent = `${S.i + 1}/${TOTAL}`;
  paintAction();
}
function paintAction() {
  const b = $('action'), live = S.phase === 'play';
  b.disabled = !(live && (S.crumple || S.dim));
  b.textContent = !live ? '삑!' : S.crumple ? `📄 탁탁 펴기 (${S.crumple}번)` : S.dim ? `🔆 밝기 올리기 (${S.dim}번)` : ROUNDS[S.i].tip;
}
function act() {
  if (S.phase !== 'play' || !(S.crumple || S.dim)) return;
  if (S.crumple) S.crumple--; else S.dim--;
  sfx.tap(); paintAction();
}
function start() {
  S.i = 0; S.score = 0; S.results = [];
  $('intro').hidden = true; $('result').hidden = true; $('score').textContent = '0';
  $('retry').blur(); $('start').blur();
  newRound(); sfx.honk(1);
}

function finishRound(success) {
  const pts = success ? Math.round(300 + Math.max(0, LIMIT - S.t) * 100) : 0;
  S.results.push({ success, time: S.t, pts });
  S.score += pts; $('score').textContent = S.score.toLocaleString();
  S.phase = success ? 'pass' : 'fail'; S.after = 1.25; S.hold = 0;
  if (success) {
    S.msg = S.t <= 1.5 ? '⚡ 칼삑!' : S.t <= 3.5 ? '깔끔!' : S.t <= 7 ? '통과~' : '겨우…';
    sfx.beep(); sfx.gate();
  } else { S.msg = '뒤차 폭발! 직원 호출'; sfx.fail(); sfx.honk(3); }
  paintAction();
}

function update(dt) {
  if (S.phase === 'pass' || S.phase === 'fail') {
    if (S.phase === 'pass') S.gate = Math.min(1, S.gate + dt * 1.8);
    S.after -= dt;
    if (S.after <= 0) { if (++S.i < TOTAL) newRound(); else end(); }
    return;
  }
  if (S.phase !== 'play') return;
  const r = ROUNDS[S.i];
  S.t += dt;
  if (r.spin) { S.ang += S.spinDir * r.spin * dt; if (Math.abs(S.ang) > 30) S.spinDir = -Math.sign(S.ang); setAng(S.ang); }
  const p = pose();
  S.ok = {
    pos: Math.abs(p.x - W / 2) <= r.pos * 2 && Math.abs(p.y - LASER) <= r.pos,
    dist: Math.abs(S.dist - S.ideal) <= r.dist,
    ang: Math.abs(S.ang) <= r.ang
  };
  const all = S.ok.pos && S.ok.dist && S.ok.ang && !S.crumple && !S.dim && !(r.glare && glareOn(p));
  S.hold = all ? S.hold + dt : 0;
  const marks = [3.5, 6.5, 9.5];
  if (S.honks < 3 && S.t >= marks[S.honks]) { S.honks++; sfx.honk(S.honks); }
  if (S.hold >= HOLD) finishRound(true);
  else if (S.t >= LIMIT) { S.t = LIMIT; finishRound(false); }
}

function pose() {
  const r = ROUNDS[S.i] || ROUNDS[0];
  const k = r.shake && S.phase === 'play' ? r.shake : 0;
  return { x: W / 2 + S.x + k * Math.sin(S.t * 9.1), y: LASER + S.y + k * Math.sin(S.t * 13.7 + 1), s: 0.62 + S.dist / 100 * 0.76 };
}
const glareX = () => W / 2 + Math.sin(S.t * 2.4) * 300;
const glareOn = p => Math.abs(glareX() - p.x) < 110;

/* ---------- 그리기 ---------- */
function box(c, x, y, w, h, r, fill) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fillStyle = fill; c.fill();
}
function text(c, s, x, y, size, color = '#fff', weight = 800) {
  c.fillStyle = color; c.font = `${weight} ${size}px system-ui,"Noto Sans KR",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y);
}
const BARS = []; { let x = 0, n = 7; while (x < 290) { n = (n * 37 + 11) % 101; const w = 3 + n % 3 * 3; BARS.push([x, w]); x += w + 3 + n % 2 * 3; } }
function barcode(c, color, crumple) {
  c.fillStyle = color;
  for (const [x, w] of BARS) c.fillRect(x - 148, -55 + (crumple ? Math.sin(x / 23) * crumple * 5 : 0), w, 100);
}
function drawCard(p) {
  const r = ROUNDS[S.i], phone = r.kind === 'phone';
  g.save(); g.translate(p.x, p.y); g.rotate(S.ang * Math.PI / 180); g.scale(p.s, p.s);
  if (phone) {
    box(g, -195, -175, 390, 350, 44, '#05060a');
    const lum = 255 - S.dim * 100;
    box(g, -178, -150, 356, 300, 22, `rgb(${lum},${lum},${lum})`);
    box(g, -45, -167, 90, 11, 5, '#2a2e38');
    text(g, '주차 할인 쿠폰', 0, -105, 30, '#2b3040');
  } else {
    g.beginPath(); g.moveTo(-190, -165);
    for (let x = -190; x <= 190; x += 38) g.lineTo(x, -165 + Math.sin(x) * 3 + S.crumple * ((x / 38) % 2 ? 9 : -5));
    g.lineTo(190, 165);
    for (let x = 190; x >= -190; x -= 38) g.lineTo(x, 165 + ((x / 38) % 2 ? 10 : -2));
    g.closePath(); g.fillStyle = '#f7f3e8'; g.fill();
    g.strokeStyle = 'rgba(90,70,40,.25)'; g.lineWidth = 3;
    for (let i = 0; i < S.crumple * 3; i++) { g.beginPath(); g.moveTo(-180 + i * 47 % 340, -150); g.lineTo(-130 + i * 83 % 260, 0); g.lineTo(-160 + i * 61 % 330, 150); g.stroke(); }
    text(g, '동네마트 · 2시간 무료', 0, -110, 27, '#333');
  }
  // 초점이 안 맞으면 겹쳐 그려 흐리게 (모든 브라우저 지원)
  const blur = Math.max(0, Math.abs(S.dist - S.ideal) - r.dist * 0.6) * 0.65;
  if (blur < 0.5) barcode(g, '#111', S.crumple);
  else {
    g.globalAlpha = 0.17;
    for (let i = -4; i <= 4; i++) { g.save(); g.translate(i * blur / 2.5, (i % 2) * blur / 3); barcode(g, '#111', S.crumple); g.restore(); }
    g.globalAlpha = 1;
  }
  text(g, '8 0 0 1 2 3 4 5 6 7', 0, 78, 24, '#222', 600);
  text(g, phone ? '정산기에 보여주세요' : '합계 38,400원', 0, 122, 22, '#666', 600);
  g.restore();
}
function draw() {
  const r = ROUNDS[S.i] || ROUNDS[0];
  g.fillStyle = '#333a49'; g.fillRect(0, 0, W, H);
  const over = S.phase === 'pass';
  box(g, 50, 185, W - 100, 430, 30, '#171b25');
  g.strokeStyle = '#59627a'; g.lineWidth = 6; g.setLineDash([60, 40]); g.strokeRect(70, 205, W - 140, 390); g.setLineDash([]);
  const p = pose();
  drawCard(p);
  if (r.glare && S.phase === 'play') {
    const x = glareX(), gr = g.createLinearGradient(x - 130, 0, x + 130, 0);
    gr.addColorStop(0, 'rgba(255,255,220,0)'); gr.addColorStop(0.5, 'rgba(255,255,225,.95)'); gr.addColorStop(1, 'rgba(255,255,220,0)');
    g.fillStyle = gr; g.fillRect(x - 130, 185, 260, 430);
  }
  // 요금 화면은 바코드보다 위에
  box(g, 20, 18, W - 40, 112, 18, '#0d2a24');
  text(g, over ? '정산 완료 · 0원' : '주차요금 3,000원', W / 2, 54, 38, over ? '#6dffb0' : '#ffe27a');
  text(g, `${r.name}  |  ${S.phase === 'play' ? S.t.toFixed(1) + '초' : over ? '차단기 올라갑니다' : '할인 바코드를 대주세요'}`, W / 2, 101, 23, '#bfe8da', 600);
  // 빨간 스캔 선
  g.fillStyle = 'rgba(255,30,40,.22)'; g.fillRect(70, LASER - 9, W - 140, 18);
  g.fillStyle = over ? '#39ff88' : '#ff2633'; g.fillRect(70, LASER - 2, W - 140, 4);
  if (S.phase === 'play') {
    let hint = '';
    if (S.crumple) hint = '아래 버튼으로 영수증을 펴세요';
    else if (S.dim) hint = '아래 버튼으로 밝기를 올리세요';
    else if (!S.ok.pos) hint = '바코드를 빨간 선 가운데로';
    else if (!S.ok.dist) hint = S.dist < S.ideal ? '더 가까이!' : '조금 멀리!';
    else if (!S.ok.ang) hint = S.ang > 0 ? '↺ 반시계로 돌려요' : '↻ 시계로 돌려요';
    else if (r.glare && glareOn(p)) hint = '반사광! 잠깐만…';
    else hint = '그대로!';
    box(g, 110, 630, 500, 50, 25, '#111522'); text(g, hint, W / 2, 656, 27);
    if (S.hold > 0) { g.strokeStyle = '#39ff88'; g.lineWidth = 12; g.beginPath(); g.arc(W / 2, LASER, 80, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, S.hold / HOLD)); g.stroke(); }
  }
  // 차단기와 대기 차량
  g.fillStyle = '#222733'; g.fillRect(0, 695, W, 65);
  g.save(); g.translate(150, 720); g.rotate(-S.gate * 1.25);
  for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#e8303c' : '#fff'; g.fillRect(i * 45, -8, 45, 16); }
  g.restore();
  box(g, 125, 700, 34, 60, 6, '#ffd23f');
  const cars = S.phase === 'play' ? 1 + S.honks : 1;
  for (let i = 0; i < cars; i++) text(g, '🚗', 670 - i * 52, 730, 40);
  if (S.phase === 'play' && S.honks) text(g, '빵'.repeat(S.honks * 2) + '!', 560, 676 + 18, 22, '#ff8b7b');
  if (S.phase === 'pass' || S.phase === 'fail') {
    box(g, 90, 255, 540, 140, 26, S.phase === 'pass' ? '#14633cf2' : '#8d2430f2');
    text(g, S.msg, W / 2, 302, S.phase === 'pass' ? 56 : 42);
    const last = S.results[S.results.length - 1];
    text(g, last.success ? `삑! ${last.time.toFixed(2)}초  +${last.pts}` : '+0점', W / 2, 360, 30);
  }
}
function hud() {
  const live = S.phase === 'play';
  for (const [id, k] of [['cPos', 'pos'], ['cDist', 'dist'], ['cAng', 'ang']]) {
    const ok = S.phase === 'pass' || (live && S.ok[k]);
    $(id).classList.toggle('ok', !!ok);
    const label = { pos: '위치', dist: '거리', ang: '각도' }[k] + (ok ? ' ✓' : ' ✗');
    if ($(id).textContent !== label) $(id).textContent = label;
  }
  const bar = $('patience').firstElementChild, left = live ? 1 - S.t / LIMIT : 1;
  bar.style.width = left * 100 + '%'; bar.style.background = left > 0.55 ? '#43d17a' : left > 0.25 ? '#ffb02e' : '#ff4757';
}

/* ---------- 결과 & 인증서 ---------- */
function grade(score, wins) {
  if (wins === 7 && score >= 8800) return ['정산기의 신', '뒤차가 경적 누를 틈이 없었다'];
  if (wins === 7 && score >= 7200) return ['출차 달인', '차단기가 먼저 알아본다'];
  if (wins >= 6) return ['평범한 생활 운전자', '한 번쯤은 창문 다 내렸다'];
  if (wins >= 3) return ['영수증 수색대', '"잠시만요"를 입에 달고 산다'];
  return ['직원 호출 VIP', '인터폰이 당신 목소리를 외웠다'];
}
function certificate(info) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d');
  x.fillStyle = '#ffd23f'; x.fillRect(0, 0, 1080, 1350);
  box(x, 45, 45, 990, 1260, 30, '#fffdf5');
  x.strokeStyle = '#1b1e27'; x.lineWidth = 6; x.strokeRect(75, 75, 930, 1200);
  text(x, '주차장 출구 무인정산 인증서', 540, 165, 58, '#1b1e27');
  x.save(); x.translate(540, 300); x.scale(1.5, 1); barcode(x, '#111', 0); x.restore();
  x.fillStyle = '#ff2633'; x.fillRect(210, 292, 660, 7);
  text(x, info.title, 540, 475, 92, '#d7263d');
  text(x, info.line, 540, 565, 36, '#555', 600);
  text(x, info.score.toLocaleString() + '점', 540, 700, 136, '#1b1e27');
  const rows = [['출차 성공', `${info.wins} / 7대`], ['최고 속도', info.fast == null ? '-' : info.fast.toFixed(2) + '초'], ['평균 성공 시간', info.avg == null ? '-' : info.avg.toFixed(2) + '초']];
  rows.forEach(([k, v], i) => { const y = 830 + i * 82; box(x, 190, y - 33, 700, 66, 14, '#f0ecdd'); text(x, k, 370, y, 34, '#555', 600); text(x, v, 700, y, 38, '#111'); });
  info.results.forEach((r, i) => { const px = 240 + i * 100; box(x, px - 40, 1085, 80, 80, 40, r.success ? '#1f9d5c' : '#d7263d'); text(x, r.success ? '삑' : '✗', px, 1126, 34); });
  text(x, '너는 몇 초 만에 찍을 수 있어?  ·  memezip.me', 540, 1225, 34, '#1b1e27', 700);
  return c;
}
let lastUrl = null;
function end() {
  S.phase = 'end'; S.i = TOTAL - 1;
  const wins = S.results.filter(r => r.success), n = wins.length;
  const fast = n ? Math.min(...wins.map(r => r.time)) : null;
  const avg = n ? wins.reduce((a, r) => a + r.time, 0) / n : null;
  const [title, line] = grade(S.score, n);
  const old = best(), isNew = !old || S.score > old.score;
  const fastest = [fast, old && old.fast].filter(v => typeof v === 'number');
  store.set(BEST, JSON.stringify({ score: isNew ? S.score : old.score, fast: fastest.length ? Math.min(...fastest) : null }));
  paintBest();
  $('newbest').textContent = isNew ? '🏆 최고 기록 갱신!' : `최고 기록 ${old.score.toLocaleString()}점`;
  $('title').textContent = title;
  $('summary').textContent = `${S.score.toLocaleString()}점 · ${n}/7 출차 · 최고 ${fast == null ? '-' : fast.toFixed(2) + '초'}`;
  const c = certificate({ title, line, score: S.score, wins: n, fast, avg, results: S.results });
  $('cardimg').src = c.toDataURL('image/png');
  $('download').removeAttribute('href');
  c.toBlob(b => { if (lastUrl) URL.revokeObjectURL(lastUrl); lastUrl = URL.createObjectURL(b); $('download').href = lastUrl; }, 'image/png');
  $('result').hidden = false; sfx.chime(); paintAction();
}

/* ---------- 입력 ---------- */
const pts = new Map();
let pinch = null;
const toLogical = () => W / cv.getBoundingClientRect().width;
function pinchInfo() { const [a, b] = [...pts.values()]; return { d: Math.hypot(b.x - a.x, b.y - a.y), a: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI }; }
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); audio();
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  pinch = pts.size === 2 ? pinchInfo() : null;
});
cv.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (S.phase !== 'play') return;
  if (pts.size === 1) move(dx * toLogical(), dy * toLogical());
  else if (pinch) {
    const n = pinchInfo();
    setDist(S.dist + (n.d - pinch.d) * 0.35);
    setAng(S.ang + ((n.a - pinch.a + 540) % 360 - 180));
    pinch = n;
  }
});
const up = e => { pts.delete(e.pointerId); pinch = null; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
$('stage').addEventListener('wheel', e => {
  e.preventDefault(); if (S.phase !== 'play') return;
  const d = Math.sign(e.deltaY || e.deltaX);
  if (e.shiftKey) setAng(S.ang + d * 3); else setDist(S.dist - d * 3);
}, { passive: false });
$('dist').addEventListener('input', e => { if (S.phase === 'play') setDist(+e.target.value); });
$('ang').addEventListener('input', e => { if (S.phase === 'play') setAng(+e.target.value); });
window.addEventListener('keydown', e => {
  const k = e.code;
  if (k === 'KeyM') return toggleMute();
  if (S.phase === 'intro' || S.phase === 'end') {
    if (k === 'KeyR' || ((k === 'Enter' || k === 'Space') && !e.repeat && e.target === document.body)) { e.preventDefault(); start(); }
    return;
  }
  if (k === 'KeyR') return start();
  const acts = {
    ArrowLeft: () => move(-16, 0), ArrowRight: () => move(16, 0), ArrowUp: () => move(0, -16), ArrowDown: () => move(0, 16),
    KeyW: () => setDist(S.dist + 3), KeyS: () => setDist(S.dist - 3), KeyQ: () => setAng(S.ang - 3), KeyE: () => setAng(S.ang + 3),
    Space: () => { if (!e.repeat) act(); }, Enter: () => { if (!e.repeat) act(); }, KeyF: () => { if (!e.repeat) act(); }
  };
  if (acts[k]) { e.preventDefault(); if (S.phase === 'play') acts[k](); }
});
$('start').onclick = start; $('retry').onclick = start; $('action').onclick = act; $('mute').onclick = () => { toggleMute(); $('mute').blur(); };

function fit() {
  const st = $('stage'), w = st.clientWidth, h = st.clientHeight, k = Math.min(w / W, h / H);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px';
  cv.width = Math.round(W * k * dpr); cv.height = Math.round(H * k * dpr);
  g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
}
window.addEventListener('resize', fit);
let prev = performance.now();
function loop(now) {
  const dt = Math.min(0.25, (now - prev) / 1000); prev = now;
  update(dt); draw(); hud();
  requestAnimationFrame(loop);
}
// 검증용 읽기 전용 상태
window.__scan = () => ({ phase: S.phase, round: S.i + 1, x: S.x, y: S.y, dist: S.dist, ideal: S.ideal, ang: S.ang, score: S.score, crumple: S.crumple, dim: S.dim, muted, results: S.results.map(r => ({ ...r })) });
paintMute(); paintBest(); fit(); requestAnimationFrame(loop);
})();
