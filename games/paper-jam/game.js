'use strict';
const $ = id => document.getElementById(id);
const cv = $('game'), g = cv.getContext('2d');
const W = 360, H = 520, SLOT = { x: 180, y: 150 }, FULL = 150, DEADLINE = 75, MAXWARN = 3;
const FONT = 'system-ui,-apple-system,"Noto Sans KR","Noto Sans CJK KR",sans-serif';

// angle: degrees from straight down (+ = right). fric/limit: tension band. tol: angle slack.
const ROUNDS = [
  { name: '이면지 메모', tip: '똑바로 아래로 살살', angle: 0, fric: .25, limit: .80, tol: 20 },
  { name: '회의자료 3부', tip: '비스듬히 물렸어요', angle: 28, fric: .28, limit: .76, tol: 17 },
  { name: '장마철 눅눅 용지', tip: '약해서 금방 찢어져요', angle: -18, fric: .24, limit: .60, tol: 17 },
  { name: '양면 인쇄 보고서', tip: '중간에 롤러가 꺾여요', angle: -26, angle2: 24, fric: .30, limit: .74, tol: 17 },
  { name: '끈끈한 라벨지', tip: '뻑뻑한 구간엔 조금 더', angle: 12, fric: .24, limit: .80, tol: 17, sticky: [.3, .68] },
  { name: '결재 받은 원본', tip: '롤러가 흔들려요. 따라가요', angle: 0, sway: 26, fric: .30, limit: .68, tol: 15 }
];

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};
let best = +store.get('paperJam.best') || 0;
let muted = store.get('paperJam.muted') === '1';

let S; // run state
function newRun() {
  S = { mode: 'ready', round: 0, warns: 0, time: DEADLINE, score: 0, saved: 0, integrity: [] };
  newSheet();
}
function newSheet() {
  Object.assign(S, { prog: 0, T: 0, stress: 0, hurt: 0, clock: 0, err: 0, speed: 0 });
  drag = null; kb.T = 0; kb.A = 0; keys.clear();
}

/* ---------- input ---------- */
let drag = null;               // pointer pull vector
const kb = { T: 0, A: 0 };     // keyboard tension / angle
const keys = new Set();
const PULL = ['Space', 'ArrowDown', 'KeyS'];

function toLogical(e) {
  const r = cv.getBoundingClientRect(), k = Math.min(r.width / W, r.height / H);
  return { x: (e.clientX - r.left - (r.width - W * k) / 2) / k, y: (e.clientY - r.top - (r.height - H * k) / 2) / k };
}
cv.addEventListener('pointerdown', e => {
  if (S.mode !== 'play' || drag) return;
  e.preventDefault();
  const p = toLogical(e);
  drag = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y };
  try { cv.setPointerCapture(e.pointerId); } catch {}
});
cv.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  Object.assign(drag, toLogical(e));
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
  cv.addEventListener(ev, e => { if (drag && e.pointerId === drag.id) drag = null; });
cv.addEventListener('contextmenu', e => e.preventDefault());

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyM') return toggleMute();
  if (e.code === 'KeyR' && !e.repeat) return start();
  if (S.mode !== 'play') {
    // overlay buttons handle Space/Enter natively when focused
    if ((e.code === 'Enter' || e.code === 'Space') && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (!e.repeat) primary(); }
    else if (e.repeat && e.target.tagName === 'BUTTON') e.preventDefault();
    return;
  }
  if (PULL.includes(e.code) || e.code.startsWith('Arrow') || e.code === 'KeyA' || e.code === 'KeyD') { e.preventDefault(); keys.add(e.code); }
});
addEventListener('keyup', e => {
  if (e.code === 'Space' && S.mode === 'play') e.preventDefault();
  keys.delete(e.code);
});
addEventListener('blur', () => { keys.clear(); drag = null; });

/* ---------- audio ---------- */
let ac, master, slideGain, noiseBuf, lastSqueak = 0;
function audio() {
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    ac = new C();
    master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = .7;
    slideGain = ac.createGain(); slideGain.gain.value = 0;
    src.connect(f); f.connect(slideGain); slideGain.connect(master); src.start();
  }
  if (ac.state === 'suspended') ac.resume();
}
function tone(freq, to, dur, type = 'square', vol = .08, at = 0) {
  if (!ac || muted) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), a = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(a); a.connect(master); o.start(t); o.stop(t + dur + .02);
}
function ripSound() {
  if (!ac || muted) return;
  const t = ac.currentTime;
  for (let i = 0; i < 9; i++) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain();
    s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 900 + i * 260;
    a.gain.setValueAtTime(.32, t + i * .035); a.gain.exponentialRampToValueAtTime(.001, t + i * .035 + .06);
    s.connect(f); f.connect(a); a.connect(master); s.start(t + i * .035, Math.random() * .5, .07);
  }
  tone(180, 70, .35, 'sawtooth', .1, .25);
}
const readyBeep = () => [880, 1175, 1568].forEach((f, i) => tone(f, f, .13, 'square', .07, i * .14));
const squeak = () => tone(620 + Math.random() * 200, 980, .11, 'triangle', .09);

function paintMute() { $('mute').textContent = muted ? '🔇 음소거' : '🔊 소리'; $('mute').setAttribute('aria-pressed', muted); }
function toggleMute() {
  muted = !muted; store.set('paperJam.muted', muted ? '1' : '0'); paintMute();
  audio(); if (master) master.gain.value = muted ? 0 : 1;
}
$('mute').addEventListener('click', e => { toggleMute(); e.currentTarget.blur(); });

/* ---------- flow ---------- */
function show(tag, title, body, button, keysHint = false, cert = false) {
  $('tag').textContent = tag; $('title').textContent = title; $('body').innerHTML = body;
  $('primary').textContent = button; $('cert').hidden = !cert;
  document.querySelector('.keys').hidden = !keysHint;
  $('overlay').hidden = false;
  $('primary').focus({ preventScroll: true });
}
function play() {
  newSheet(); S.mode = 'play'; $('overlay').hidden = true;
  if (document.activeElement) document.activeElement.blur();
}
function start() { audio(); newRun(); play(); }
let readyAt = 0; // guards against a held key / double tap skipping a card
function primary() {
  if (performance.now() < readyAt) return;
  audio();
  if (S.mode === 'ready' || S.mode === 'over') start(); else play();
}
$('primary').addEventListener('click', primary);

function torn() {
  S.mode = 'torn'; S.warns++; drag = null; keys.clear(); ripSound();
  if (navigator.vibrate) navigator.vibrate([60, 30, 90]);
  const why = S.err > ROUNDS[S.round].tol ? '당기는 각도가 화살표에서 벗어났어요.' : '힘이 초록 칸을 넘었어요.';
  if (S.warns >= MAXWARN) return finish('경고 3회. 복합기에 종이 조각만 남았어요.');
  readyAt = performance.now() + 550;
  show(`경고 ${S.warns}/${MAXWARN}`, '찌이익!', `${why}<br>새 종이로 ${S.round + 1}장째를 다시 구출해요.`, '다시 당기기');
}
function rescued() {
  const q = Math.max(0, Math.round(100 - Math.min(1, S.hurt / 1.6) * 60));
  S.integrity.push(q); S.score += q * 10; S.saved++; drag = null; keys.clear(); readyBeep();
  if (S.saved === ROUNDS.length) return finish();
  S.round++;
  const r = ROUNDS[S.round];
  S.mode = 'next'; readyAt = performance.now() + 450;
  show(`구출 성공 · 보존율 ${q}%`, r.name, `다음 걸림: ${r.tip}`, `${S.round + 1}장째 당기기`);
}
function grade(score, saved) {
  if (saved === 6 && score >= 6900) return ['전설의 복합기 조련사', 'S'];
  if (saved === 6) return ['사내 공인 용지 구조대장', 'A'];
  if (saved >= 4) return ['옆자리에서 부르는 해결사', 'B'];
  if (saved >= 2) return ['일단 덮개부터 여는 사원', 'C'];
  return ['전원 껐다 켜기 장인', 'D'];
}
function finish(reason) {
  S.mode = 'over'; drag = null; keys.clear();
  const win = S.saved === ROUNDS.length;
  if (win) S.score += Math.round(S.time) * 20;
  const record = S.score > best;
  if (record) { best = S.score; store.set('paperJam.best', String(best)); }
  const [title, letter] = grade(S.score, S.saved);
  S.result = { title, letter, record };
  readyAt = performance.now() + 700;
  show(win ? '마감 전에 제출 완료' : '구출 종료', title,
    `${reason ? reason + '<br>' : ''}<b>${S.score.toLocaleString()}점</b> · ${S.saved}/6장 구출 · 경고 ${S.warns}회<br>${record ? '🎉 최고 기록 갱신!' : `최고 기록 ${best.toLocaleString()}점`}`,
    '바로 재도전', false, true);
}

/* ---------- simulation ---------- */
function target() {
  const r = ROUNDS[S.round];
  if (r.sway) return r.sway * Math.sin(S.clock * 1.5);
  if (r.angle2 !== undefined) {
    const t = Math.min(1, Math.max(0, (S.prog - .45) / .15));
    return r.angle + (r.angle2 - r.angle) * t;
  }
  return r.angle;
}
const stuck = () => (ROUNDS[S.round].sticky || []).some(p => S.prog > p && S.prog < p + .14);
const friction = () => ROUNDS[S.round].fric + (stuck() ? .2 : 0);
let pullAngle = 0;

function step(dt) {
  if (S.mode !== 'play') return;
  const r = ROUNDS[S.round];
  let raw = 0;
  if (drag) {
    const dx = drag.x - drag.x0, dy = drag.y - drag.y0, len = Math.hypot(dx, dy);
    raw = Math.min(1.15, len / FULL);
    if (len > 8) pullAngle = Math.atan2(dx, dy) * 180 / Math.PI;
  } else {
    const dir = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
    kb.A = Math.max(-60, Math.min(60, kb.A + dir * 55 * dt));
    const pulling = PULL.some(k => keys.has(k));
    kb.T = Math.max(0, Math.min(1.15, kb.T + (pulling ? .55 : keys.has('ArrowUp') ? -1.6 : -.9) * dt));
    raw = kb.T; pullAngle = kb.A;
  }
  S.T += (raw - S.T) * Math.min(1, dt * 14);
  if (S.T > .02 || S.prog > 0) S.clock += dt; // sway starts once touched
  S.time -= dt;
  if (S.time <= 0) { S.time = 0; return finish('마감 시간이 지났어요.'); }

  S.err = S.T > .08 ? Math.abs(pullAngle - target()) : 0;
  const over = S.T - r.limit, bad = S.err - r.tol, fr = friction();
  let dmg = 0;
  if (over > 0) dmg += 1.1 + over * 7;
  if (bad > 0 && S.T > fr * .8) dmg += Math.min(2.2, bad / 22) * (.4 + S.T);
  if (dmg) { S.stress += dmg * dt; S.hurt += dmg * dt; }
  else S.stress = Math.max(0, S.stress - .35 * dt);

  S.speed = Math.max(0, Math.min(S.T, r.limit) - fr) * .72 * (bad > 0 ? .25 : 1);
  S.prog = Math.min(1, S.prog + S.speed * dt);
  if (stuck() && S.T > .2 && performance.now() - lastSqueak > 260) { lastSqueak = performance.now(); squeak(); }
  else if (S.speed > .08 && performance.now() - lastSqueak > 850) { lastSqueak = performance.now(); tone(240, 320, .08, 'triangle', .035); }

  if (S.stress >= 1) { S.stress = 1; return torn(); }
  if (S.prog >= 1) rescued();
}

/* ---------- drawing ---------- */
function box(x, y, w, h, r, fill, stroke) {
  g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); }
}
function text(s, x, y, size, color = '#262a30', weight = 700, align = 'center') {
  g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y);
}
function arrow(angle, len, color, width, dash) {
  g.save(); g.translate(SLOT.x, SLOT.y + 24); g.rotate(-angle * Math.PI / 180);
  g.strokeStyle = g.fillStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.setLineDash(dash || []);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, len); g.stroke(); g.setLineDash([]);
  g.beginPath(); g.moveTo(-9, len - 2); g.lineTo(9, len - 2); g.lineTo(0, len + 13); g.fill();
  g.restore();
}
function draw() {
  const r = ROUNDS[S.round], now = performance.now();
  g.clearRect(0, 0, W, H);
  box(0, 0, W, H, 14, '#cfd8dc');
  // copier
  box(28, 18, 304, 150, 18, '#f4f1ea', '#4a515a');
  box(46, 34, 140, 52, 8, '#27333f');
  const jam = S.mode !== 'over' || S.saved < 6;
  text(jam ? '⚠ 용지 걸림 J-02' : '✔ 정상 복구', 116, 50, 14, jam ? '#ffb347' : '#7dffa0');
  text(r.name, 116, 70, 12, '#fff', 500);
  g.fillStyle = jam && Math.floor(now / 400) % 2 ? '#e5484d' : jam ? '#8c3a3d' : '#3fbf6a';
  g.beginPath(); g.arc(300, 48, 8, 0, 7); g.fill();
  // rollers
  const spin = S.prog * 18;
  for (const x of [96, 264]) {
    g.save(); g.translate(x, 122); g.fillStyle = '#4a515a'; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.fill();
    g.rotate(x < 180 ? spin : -spin); g.strokeStyle = '#aab3bd'; g.lineWidth = 3;
    for (let i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-18, 0); g.lineTo(18, 0); g.stroke(); }
    g.restore();
  }
  box(70, 142, 220, 14, 7, '#1d232a');
  // paper
  const shake = S.stress > .35 && S.mode === 'play' ? (Math.random() - .5) * S.stress * 5 : 0;
  const L = 45 + S.prog * 175;
  const lean = Math.max(-35, Math.min(35, S.T > .08 ? pullAngle : 0));
  g.save(); g.translate(SLOT.x + shake, SLOT.y); g.rotate(-lean * Math.PI / 180 * .45);
  const paper = S.round === 4 ? '#fff3c4' : S.round === 2 ? '#e3edf0' : '#fff';
  g.shadowColor = 'rgba(0,0,0,.2)'; g.shadowBlur = 8; g.shadowOffsetY = 4;
  g.fillStyle = paper; g.fillRect(-68, 0, 136, L);
  g.shadowColor = 'transparent'; g.strokeStyle = '#8a939c'; g.lineWidth = 1.5; g.strokeRect(-68, 0, 136, L);
  g.strokeStyle = '#c3cad1'; g.lineWidth = 4;
  for (let y = L - 26, i = 0; y > 10; y -= 17, i++) { g.beginPath(); g.moveTo(-52, y); g.lineTo(i % 3 === 0 ? 14 : 50, y); g.stroke(); }
  if (S.round === 5 && L > 70) { g.strokeStyle = '#d63b3b'; g.lineWidth = 3; g.beginPath(); g.arc(32, L - 42, 19, 0, 7); g.stroke(); text('결재', 32, L - 42, 13, '#d63b3b'); }
  const tear = S.mode === 'torn' || (S.mode === 'over' && S.stress >= 1);
  if (S.stress > .15) {
    const depth = tear ? 136 : S.stress * 56;
    g.fillStyle = '#cfd8dc'; g.strokeStyle = '#b4492f'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-69, 18);
    for (let x = 0, i = 0; x <= depth; x += 9, i++) g.lineTo(-68 + x, 22 + (i % 2) * 9);
    for (let x = depth, i = 0; x >= 0; x -= 9, i++) g.lineTo(-68 + x, 27 + (i % 2) * 8);
    g.closePath(); g.fill(); g.stroke();
  }
  g.restore();
  // guide arrows
  const tg = target(), okA = S.err <= r.tol;
  g.globalAlpha = .9; arrow(tg, 105, '#2469d6', 5, [9, 9]);
  if (S.T > .08) arrow(pullAngle, 30 + S.T * 95, okA ? '#1f9d55' : '#e5484d', 7);
  g.globalAlpha = 1;
  // status line
  let msg = r.tip, color = '#262a30';
  if (S.mode === 'play' && S.T > .08) {
    if (S.T > r.limit) [msg, color] = ['너무 세요! 힘 빼요', '#c62828'];
    else if (!okA) [msg, color] = [pullAngle < tg ? '각도 틀어짐 · 오른쪽으로 ▶' : '◀ 왼쪽으로 · 각도 틀어짐', '#c62828'];
    else if (S.T <= friction()) msg = stuck() ? '뻑뻑해요, 조금 더' : '조금만 더';
    else [msg, color] = ['스르륵… 그대로!', '#176f3c'];
  } else if (stuck()) msg = '뻑뻑한 구간! 조금 더 세게';
  box(30, 396, 300, 30, 15, '#fff');
  text(msg, 180, 411, 15, color);
  // tension gauge
  const gx = 24, gw = 312, at = v => gx + gw * Math.min(1, v / 1.15), fr = friction();
  text('장력', gx, 440, 12, '#262a30', 700, 'left');
  box(gx, 450, gw, 22, 6, '#fff');
  g.fillStyle = '#46c277'; g.fillRect(at(fr), 450, at(r.limit) - at(fr), 22);
  g.fillStyle = '#ef7a72'; g.fillRect(at(r.limit), 450, gx + gw - at(r.limit), 22);
  box(gx, 450, gw, 22, 6, null, '#4a515a');
  box(at(S.T) - 4, 445, 8, 32, 4, '#262a30', '#fff');
  // damage + progress
  text('손상', gx, 494, 12, '#262a30', 700, 'left');
  box(gx + 32, 488, 112, 12, 6, '#fff'); if (S.stress > 0) box(gx + 32, 488, 112 * S.stress, 12, 6, '#d6453d');
  text('구출', 196, 494, 12, '#262a30', 700, 'left');
  box(228, 488, 108, 12, 6, '#fff'); if (S.prog > 0) box(228, 488, 108 * S.prog, 12, 6, '#2469d6');
}

let hudCache = '';
function hud() {
  const v = [`${S.round + 1}/6장`, `마감 ${Math.ceil(S.time)}초`, `경고 ${S.warns}/3`, `최고 ${best.toLocaleString()}`];
  if (v.join() === hudCache) return;
  hudCache = v.join();
  ['round', 'time', 'warn', 'best'].forEach((id, i) => $(id).textContent = v[i]);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
  step(dt); draw(); hud();
  if (slideGain) slideGain.gain.value = S.mode === 'play' ? Math.min(.22, S.speed * .7) : 0;
  requestAnimationFrame(loop);
}

/* ---------- certificate 1080x1350 ---------- */
function certificate() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d'), res = S.result;
  const t = (s, y, size, color = '#2b2722', weight = 700) => { x.font = `${weight} ${size}px ${FONT}`; x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 540, y, 900); };
  x.fillStyle = '#fbf6e8'; x.fillRect(0, 0, 1080, 1350);
  x.strokeStyle = '#b08d3c'; x.lineWidth = 22; x.strokeRect(40, 40, 1000, 1270);
  x.lineWidth = 4; x.strokeRect(72, 72, 936, 1206);
  t('제 J-02 호 · 복합기 앞 비상대책위원회', 150, 32, '#7a6a45', 500);
  t('용지 구조 인증서', 270, 92);
  t(`등급 ${res.letter}`, 395, 46, '#b4492f');
  t(res.title, 490, 66);
  t(`${S.score.toLocaleString()}점`, 660, 138, '#2469d6', 800);
  t(`구출 ${S.saved}/6장  ·  경고 ${S.warns}회  ·  남은 마감 ${Math.floor(S.time)}초`, 790, 40);
  const avg = S.integrity.length ? Math.round(S.integrity.reduce((a, b) => a + b, 0) / S.integrity.length) : 0;
  t(`구출한 종이 평균 보존율 ${avg}%`, 860, 36, '#2b2722', 500);
  t('위 사람은 마감 직전의 복합기 앞에서도', 970, 36, '#4a443a', 500);
  t(S.saved === 6 ? '침착함을 잃지 않았기에 이 증서를 드립니다.' : '도망가지 않고 덮개를 열었기에 이 증서를 드립니다.', 1025, 36, '#4a443a', 500);
  const d = new Date(); t(`${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`, 1120, 34, '#7a6a45', 500);
  t('memezip.me · 용지 걸림 구조대', 1210, 34, '#7a6a45');
  x.save(); x.translate(860, 1120); x.rotate(-.18); x.strokeStyle = x.fillStyle = '#c43d35'; x.lineWidth = 7;
  x.beginPath(); x.arc(0, 0, 72, 0, 7); x.stroke(); x.font = `800 34px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(S.saved === 6 ? '구출' : '참가', 0, -19); x.fillText('확인', 0, 23); x.restore();
  return c;
}
$('cert').addEventListener('click', () => {
  if (!S.result) return;
  certificate().toBlob(b => {
    if (!b) return;
    const a = document.createElement('a'), url = URL.createObjectURL(b);
    a.href = url; a.download = 'paper-jam-certificate.png'; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, 'image/png');
});

// read-only snapshot for automated checks
window.paperJamState = () => ({ mode: S.mode, round: S.round, prog: S.prog, T: S.T, stress: S.stress, warns: S.warns, score: S.score, saved: S.saved, time: S.time, target: target(), pull: pullAngle, fric: friction(), limit: ROUNDS[S.round].limit, muted });

paintMute(); newRun(); requestAnimationFrame(loop);
