(function () {
'use strict';
const S = window.Sofa, { W, H, EXIT } = S;
const $ = id => document.getElementById(id);
const cv = $('game'), g = cv.getContext('2d');
const KEY = 'memezip.underSofa.best', MKEY = 'memezip.underSofa.mute';
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 저장 불가 환경 */ } }
};
let best = Number(store.get(KEY)) || 0, muted = store.get(MKEY) === '1';
let state = S.create(0), mode = 'intro', round = 0, total = 0, history = [], newBest = false;
let fx = [], shake = 0, clock = 0;

/* ---------- 소리 ---------- */
let ac = null, noiseGain = null, noiseFilter = null, master = null;
function audio() {
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination);
    const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    noiseFilter = ac.createBiquadFilter(); noiseFilter.type = 'bandpass'; noiseFilter.Q.value = .8;
    noiseGain = ac.createGain(); noiseGain.gain.value = 0;
    src.connect(noiseFilter).connect(noiseGain).connect(master); src.start();
  }
  if (ac.state === 'suspended') ac.resume();
}
function tone(f, dur, vol, type, delay, to) {
  if (!ac || muted) return;
  const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), a = ac.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(a).connect(master); o.start(t); o.stop(t + dur);
}
const last = {};
function sfx(name) {
  const now = performance.now(); if (now - (last[name] || 0) < 120) return; last[name] = now;
  const k = state.item.kind;
  if (name === 'hit' || name === 'tick') {
    const v = name === 'hit' ? .22 : .07;
    if (k === 'bud') tone(520, .07, v, 'triangle', 0, 300);
    else if (k === 'key') { tone(1900, .09, v * .6, 'square'); tone(2600, .12, v * .5, 'square', .04); }
    else { tone(2350, .2, v); tone(3520, .16, v * .6, 'sine', .02); }
  } else if (name === 'thud') tone(130, .15, .35, 'sine', 0, 55);
  else if (name === 'dust') tone(260, .18, .1, 'triangle', 0, 120);
  else if (name === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, .18, 'triangle', i * .09));
  else if (name === 'gap') tone(700, .6, .2, 'sawtooth', 0, 70);
  else if (name === 'time') { tone(220, .25, .2, 'square'); tone(165, .4, .2, 'square', .22); }
}
function paintMute() { $('mute').textContent = muted ? '🔇 음소거' : '🔊 소리'; $('mute').setAttribute('aria-pressed', muted); }

/* ---------- 흐름 ---------- */
function hud() {
  $('round').textContent = (round + 1) + '/' + S.LEVELS.length;
  $('time').textContent = Math.ceil(state.t);
  $('score').textContent = total; $('best').textContent = best;
}
function load(i) {
  round = i; state = S.create(i); $('angle').value = 0; fx = []; drag = null; keys.clear();
  mode = 'play';
  for (const id of ['intro', 'between', 'result']) $(id).hidden = true;
  fx.push({ text: (i + 1) + '라운드: ' + state.item.name, x: 300, y: 640, t: 1.6, c: '#ffd166' });
  hud();
}
function start() { audio(); total = 0; history = []; newBest = false; load(0); cv.focus && cv.focus(); }
let settle = 0;
function finish() {
  const p = S.points(state); total += p.total; history.push(state.done);
  sfx(state.done); mode = 'settle'; settle = .9; drag = null;
  if (state.done === 'win') fx.push({ text: '구출! +' + p.total, x: 300, y: 660, t: 1.2, c: '#8cffb0' });
  else { shake = .35; fx.push({ text: state.done === 'gap' ? '틈으로 쏙…' : '시간 초과', x: 300, y: 400, t: 1.2, c: '#ff8a80' }); }
  hud();
}
function afterSettle() {
  const p = S.points(state);
  if (round === S.LEVELS.length - 1) return showResult();
  mode = 'between';
  $('bTitle').textContent = state.done === 'win' ? state.item.name + ' 구출!' : state.done === 'gap' ? '틈새로 사라졌다' : '팔에 쥐 났다';
  $('bText').textContent = state.done === 'win'
    ? `구조 ${p.base} + 속도 ${p.time} + 먼지 안 묻히기 ${p.clean} = ${p.total}점`
    : state.done === 'gap' ? '검은 틈은 피해서 끌어오세요. 0점.' : '25초 안에 밝은 바닥까지 빼야 해요. 0점.';
  $('next').textContent = `다음: ${S.KINDS[S.LEVELS[round + 1].kind].name}`;
  $('between').hidden = false;
}
function grade() {
  const n = history.filter(x => x === 'win').length;
  if (n === 6 && total >= 1200) return ['소파 밑의 지배자', '손끝에 눈이 달린 수준입니다.'];
  if (n === 6) return ['전량 회수 명인', '하나도 버리지 않는 집념의 소유자.'];
  if (n >= 4) return ['자 다루는 숙련공', '대청소 날 가장 먼저 불릴 인재.'];
  if (n >= 2) return ['초보 긁개', '자는 잘못이 없습니다.'];
  return ['소파 통째로 드는 사람', '다음엔 힘을 빼고 살살.'];
}
function showResult() {
  mode = 'result';
  newBest = total > best;
  if (newBest) { best = total; store.set(KEY, String(best)); }
  const [t, d] = grade();
  $('rTitle').textContent = t; $('rScore').textContent = total;
  $('rText').textContent = `6개 중 ${history.filter(x => x === 'win').length}개 구출 · ${d}${newBest ? ' 🎉 최고 기록!' : ''}`;
  $('result').hidden = false; hud();
}

/* ---------- 상장 ---------- */
function certificate() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d'), [title, desc] = grade(), wins = history.filter(v => v === 'win').length;
  const font = (w, s) => `${w} ${s}px system-ui,"Apple SD Gothic Neo","Noto Sans CJK KR","Noto Sans KR",sans-serif`;
  const text = (s, y, size, weight, color) => { x.font = font(weight || 500, size); x.fillStyle = color || '#3b2a18'; x.fillText(s, 540, y); };
  x.fillStyle = '#fbf3de'; x.fillRect(0, 0, 1080, 1350);
  x.strokeStyle = '#b8892f'; x.lineWidth = 16; x.strokeRect(40, 40, 1000, 1270); x.lineWidth = 4; x.strokeRect(66, 66, 948, 1218);
  x.textAlign = 'center';
  text('상   장', 230, 110, 900);
  text('소파 밑 구조 부문', 310, 40, 600, '#8a6a2c');
  text(title, 450, 74, 900, '#a9341f');
  text(total + '점', 620, 140, 900);
  text(`6개 중 ${wins}개 구출`, 700, 44, 700);
  S.LEVELS.forEach((l, i) => {
    const y = 790 + i * 52, ok = history[i] === 'win';
    text(`${i + 1}. ${S.KINDS[l.kind].name}  —  ${ok ? '구출 성공' : history[i] === 'gap' ? '틈새 실종' : '시간 초과'}`, y, 34, 500, ok ? '#2c6b3f' : '#9a5a50');
  });
  text('위 사람은 30cm 자 하나로 어둠 속에 맞섰으므로', 1140, 34);
  text(desc, 1188, 34);
  text('밈집 memezip.me · 소파 밑 긁어내기', 1250, 30, 700, '#8a6a2c');
  return c;
}
function save() {
  certificate().toBlob(b => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'under-sofa-certificate.png';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, 'image/png');
}

/* ---------- 입력: 상대 드래그(손가락이 자를 가리지 않음) ---------- */
let drag = null; const keys = new Set();
const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
cv.addEventListener('pointerdown', e => {
  if (mode !== 'play' || drag || e.button > 0) return;
  e.preventDefault(); audio();
  const p = pos(e);
  drag = { id: e.pointerId, p, start: p, moved: 0, at: performance.now() };
  state.target.x = state.tip.x; state.target.y = state.tip.y; state.maxSpeed = 900;
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
});
cv.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id || mode !== 'play') return;
  const p = pos(e), dx = p.x - drag.p.x, dy = p.y - drag.p.y;
  drag.p = p; drag.moved += Math.hypot(dx, dy);
  state.target.x += dx * 1.15; state.target.y += dy * 1.15;
});
function up(e) {
  if (!drag || e.pointerId !== drag.id) return;
  if (e.type === 'pointerup' && drag.moved < 8 && performance.now() - drag.at < 350) {
    state.target.x = drag.start.x; state.target.y = drag.start.y; state.maxSpeed = 240;
  } else { state.target.x = state.tip.x; state.target.y = state.tip.y; }
  drag = null;
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
$('angle').addEventListener('input', e => { state.offTarget = Number(e.target.value); });
$('pull').addEventListener('click', () => { if (mode === 'play') { state.target.x = state.tip.x; state.target.y = 775; state.maxSpeed = 260; } });
const MOVE = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE'];
addEventListener('keydown', e => {
  if (e.code === 'KeyM' && !e.repeat) return $('mute').click();
  if (e.code === 'KeyR' && !e.repeat && mode !== 'intro') return start();
  if (mode === 'play' && (MOVE.includes(e.code) || e.code.startsWith('Shift') || e.code === 'Space')) {
    e.preventDefault(); audio();
    if (e.code === 'Space') $('pull').click(); else keys.add(e.code);
  }
});
addEventListener('keyup', e => {
  keys.delete(e.code);
  if (mode === 'play' && MOVE.includes(e.code) && !drag) { state.target.x = state.tip.x; state.target.y = state.tip.y; }
});
addEventListener('blur', () => { keys.clear(); drag = null; });
function keyboard(dt) {
  const k = (...c) => c.some(v => keys.has(v));
  const dx = (k('ArrowRight', 'KeyD') ? 1 : 0) - (k('ArrowLeft', 'KeyA') ? 1 : 0);
  const dy = (k('ArrowDown', 'KeyS') ? 1 : 0) - (k('ArrowUp', 'KeyW') ? 1 : 0);
  const da = (k('KeyE') ? 1 : 0) - (k('KeyQ') ? 1 : 0);
  if (dx || dy) {
    const v = k('ShiftLeft', 'ShiftRight') ? 130 : 300; state.maxSpeed = v;
    state.target.x = state.tip.x + dx * v / 12; state.target.y = state.tip.y + dy * v / 12;
  }
  if (da) { state.offTarget = Math.max(-260, Math.min(260, state.offTarget + da * 220 * dt)); $('angle').value = state.offTarget; }
}
$('start').onclick = start; $('retry').onclick = start; $('save').onclick = save;
$('next').onclick = () => load(round + 1);
$('mute').onclick = () => {
  muted = !muted; store.set(MKEY, muted ? '1' : '0'); audio();
  if (master) master.gain.value = muted ? 0 : 1; paintMute();
};

/* ---------- 그리기 ---------- */
function circle(x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); }
function line(c, color, width) { g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[2], c[3]); g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.stroke(); }
function drawItem(it) {
  g.save(); g.translate(it.x, it.y);
  circle(4, 6, it.r, 'rgba(0,0,0,.45)');
  g.rotate(it.a);
  const r = it.r;
  if (it.kind.startsWith('coin')) {
    circle(0, 0, r, '#d9dde3'); circle(0, 0, r - 3, '#aeb5c0');
    g.fillStyle = '#4a505a'; g.font = 'bold ' + (r * .72) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(it.kind === 'coin100' ? '100' : '500', 0, 1);
  } else if (it.kind === 'ring') {
    g.lineWidth = 7; g.strokeStyle = '#ffcb45'; g.beginPath(); g.arc(0, 2, r - 4, 0, 7); g.stroke();
    circle(0, -r + 5, 6, '#bff4ff');
  } else if (it.kind === 'bud') {
    g.fillStyle = '#f4f4f2'; g.beginPath(); g.roundRect(-5, -2, 11, r + 4, 5); g.fill();
    circle(0, -5, r * .65, '#fff'); circle(-4, -8, 5, '#555'); circle(0, r - 2, 3, '#999');
  } else {
    g.fillStyle = '#2b2f38'; g.beginPath(); g.roundRect(-r * .7, -r, r * 1.4, r * 1.35, 9); g.fill();
    g.fillStyle = '#c9ced6'; g.fillRect(-4, r * .3, 8, r * .65); g.fillRect(3, r * .65, 6, 5);
    circle(0, -r * .55, 4, '#ff6b5e'); circle(0, -r * .1, 4, '#8b93a3');
  }
  g.restore();
  for (let i = 0; i < state.dirt; i++) circle(it.x + Math.cos(i * 2.4 + it.a) * r * .6, it.y + Math.sin(i * 2.4 + it.a) * r * .6, 4.5, '#8d8275');
}
function draw() {
  const s = state;
  g.save();
  if (shake > 0) g.translate((Math.random() - .5) * 12 * shake, (Math.random() - .5) * 12 * shake);
  g.fillStyle = '#4a3425'; g.fillRect(-10, -10, W + 20, H + 20);
  g.strokeStyle = '#3a281c'; g.lineWidth = 3;
  for (let y = 0; y < H; y += 80) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    for (let x = (y / 80 % 3) * 130 + 60; x < W; x += 390) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 80); g.stroke(); }
  }
  for (const h of s.gaps) {
    circle(h.x, h.y, h.r + 5, '#8a6a4f'); circle(h.x, h.y, h.r, '#000');
  }
  for (const u of s.dust) {
    circle(u.x, u.y, u.r * .8, '#8f857a');
    for (let i = 0; i < 9; i++) circle(u.x + Math.cos(i * .7) * u.r * .65, u.y + Math.sin(i * .7) * u.r * .65, u.r * .3, i % 2 ? '#9d9388' : '#80766c');
    g.strokeStyle = '#c4bbae'; g.lineWidth = 1; g.beginPath(); g.moveTo(u.x - u.r, u.y - 5); g.quadraticCurveTo(u.x, u.y + u.r, u.x + u.r, u.y - 10); g.stroke();
  }
  drawItem(s.item);
  /* 어둠: 손전등 빛이 자 끝을 따라감 */
  const light = g.createRadialGradient(s.tip.x, s.tip.y - 30, 70, s.tip.x, s.tip.y - 30, 400);
  const deep = .25 + s.index * .1;
  light.addColorStop(0, 'rgba(8,5,3,0)'); light.addColorStop(1, `rgba(8,5,3,${deep + .2})`);
  g.fillStyle = light; g.fillRect(-10, -10, W + 20, EXIT + 10);
  for (const h of s.gaps) { g.strokeStyle = 'rgba(255,110,90,.55)'; g.setLineDash([7, 7]); g.lineWidth = 2; g.beginPath(); g.arc(h.x, h.y, h.r + 4, 0, 7); g.stroke(); g.setLineDash([]); }
  for (const l of s.legs) {
    circle(l.x + 6, l.y + 8, l.r, 'rgba(0,0,0,.5)'); circle(l.x, l.y, l.r, '#1f1712'); circle(l.x, l.y, l.r - 7, '#6d4a2f'); circle(l.x, l.y, l.r - 17, '#59391f');
  }
  /* 반짝임: 어두워도 목표물 위치 표시 */
  const tw = 3 + Math.sin(clock * 5) * 2;
  g.strokeStyle = 'rgba(255,236,160,.9)'; g.lineWidth = 2;
  g.beginPath(); g.arc(s.item.x, s.item.y, s.item.r + 6 + tw, 0, 7); g.stroke();
  /* 바깥 바닥 */
  g.fillStyle = 'rgba(255,221,160,.22)'; g.fillRect(-10, EXIT, W + 20, H - EXIT + 10);
  g.fillStyle = '#ffd166'; g.fillRect(0, EXIT - 2, W, 3);
  g.font = 'bold 18px system-ui'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText('▼ 여기까지 끌어오면 구출', 14, H - 12);
  g.fillStyle = '#120c09'; g.fillRect(-10, -10, W + 20, 16);
  /* 자 */
  const seg = S.segments(s.tip.x, s.tip.y, s.off);
  line(seg.stick, '#c99a2e', 18); line(seg.stick, '#f3cf6a', 12);
  const dx = seg.stick[2] - seg.stick[0], dy = seg.stick[3] - seg.stick[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
  g.strokeStyle = '#6b4d10'; g.lineWidth = 1.5;
  for (let d = 24, i = 0; d < len; d += 14, i++) {
    const x = s.tip.x - ux * d, y = s.tip.y - uy * d, w = i % 5 ? 4 : 7;
    g.beginPath(); g.moveTo(x + uy * 6, y - ux * 6); g.lineTo(x + uy * (6 - w), y - ux * (6 - w)); g.stroke();
  }
  line(seg.head, '#c99a2e', 19); line(seg.head, '#ffe08a', 13);
  circle(s.tip.x, s.tip.y, 8, '#d8d2c0');
  /* 힘 게이지 */
  const sp = Math.hypot(s.tip.vx, s.tip.vy);
  g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(430, 724, 156, 34);
  g.fillStyle = sp > 380 ? '#ff6b5e' : '#8cffb0'; g.fillRect(436, 746, Math.min(1, sp / 700) * 144, 6);
  g.fillStyle = '#fff'; g.fillRect(436 + 380 / 700 * 144, 743, 2, 12);
  g.font = 'bold 14px system-ui'; g.textAlign = 'center'; g.fillText(sp > 380 ? '힘 과다!' : '힘: 살살', 508, 740);
  for (const f of fx) {
    g.font = '900 34px system-ui'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#1a100a'; g.globalAlpha = Math.min(1, f.t * 2);
    g.strokeText(f.text, f.x, f.y); g.fillStyle = f.c; g.fillText(f.text, f.x, f.y); g.globalAlpha = 1;
  }
  g.restore();
}

let prev = 0, acc = 0;
function frame(now) {
  const dt = Math.min(.1, (now - (prev || now)) / 1000); prev = now; clock += dt;
  if (mode === 'play') {
    keyboard(dt); S.step(state, dt);
    state.events.splice(0).forEach(sfx);
    $('time').textContent = Math.ceil(state.t);
    if (state.done) finish();
  } else if (mode === 'settle' && (settle -= dt) <= 0) afterSettle();
  if (noiseGain) {
    const sp = mode === 'play' ? Math.hypot(state.tip.vx, state.tip.vy) : 0;
    noiseGain.gain.setTargetAtTime(Math.min(.16, sp / 2500), ac.currentTime, .03);
    noiseFilter.frequency.setTargetAtTime(700 + sp * 3, ac.currentTime, .05);
  }
  shake = Math.max(0, shake - dt);
  fx = fx.filter(f => (f.t -= dt) > 0);
  draw(); requestAnimationFrame(frame);
}
paintMute(); hud(); requestAnimationFrame(frame);
/* 검증용 읽기 전용 상태 */
window.__sofa = () => ({ mode, round, total, best, muted, history: history.slice(), tip: { ...state.tip }, item: { x: state.item.x, y: state.item.y }, off: state.off, done: state.done, t: state.t, dirt: state.dirt });
})();
