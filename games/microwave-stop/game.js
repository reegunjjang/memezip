(() => {
'use strict';
const $ = id => document.getElementById(id);
const app = $('app'), action = $('action'), timeEl = $('time'), msg = $('msg');
const WINDOW = 0.5;
/* sec: 설정 시간 · fogAt: 남은 시간이 이 이하면 숫자 가림 · seg: [이 남은 시간 이하부터, 배속] */
const ROUNDS = [
  {food:'식은 치킨', color:'#d98f35', sec:3, mode:'기본 데우기', tip:'몸풀기. 0.00 되기 전에 문 열기!'},
  {food:'냉동 만두', color:'#efe0b5', sec:4, mode:'해동 후 데우기', tip:'조금 더 길어졌다. 방심 금지.'},
  {food:'어제 피자', color:'#eea63c', sec:4, fogAt:1.3, mode:'김 서림 주의', tip:'1.3초부터 숫자가 가려진다. 박자를 세어라!'},
  {food:'남은 족발', color:'#b97a55', sec:5, seg:[[2,0.75]], mode:'낡은 모터', tip:'2초부터 시계가 늘어진다. 원래 이 집 레인지가 좀 그렇다.'},
  {food:'우유 한 컵', color:'#f4f1ea', sec:4, fogAt:2, mode:'김 왕창 서림', tip:'2초부터 안 보인다. 불빛 깜빡임이 1초 박자.'},
  {food:'얼린 밥', color:'#fbf8ee', sec:5, seg:[[2,1.35]], mode:'전압 출렁', tip:'2초부터 시계가 급해진다!'},
  {food:'마지막 붕어빵', color:'#c9822d', sec:5, fogAt:1.8, seg:[[3,1.25],[1,0.8]], mode:'총체적 난국', tip:'빨라졌다 느려지고, 김까지. 가족이 뒤척인다.'}
];

/* 저장 */
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const BEST = 'mwstop.best', MUTE = 'mwstop.mute';

/* 소리 */
let ac = null, master = null, hum = null, muted = load(MUTE, false) === true, alarmNodes = [];
function audio() {
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ac = new C(); master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function tone(freq, at, dur, type = 'square', vol = .15) {
  if (!audio()) return null;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur);
  return o;
}
function humStart() {
  humStop(); if (!audio()) return;
  const g = ac.createGain(), f = ac.createBiquadFilter();
  g.gain.value = .11; f.type = 'lowpass'; f.frequency.value = 420; f.connect(g); g.connect(master);
  const oscs = [60, 121, 182].map(hz => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.connect(f); o.start(); return o; });
  hum = {oscs, g};
}
function humStop() { if (!hum) return; hum.oscs.forEach(o => o.stop()); hum.g.disconnect(); hum = null; }
function clunk() {
  if (!audio()) return;
  const n = ac.createBuffer(1, ac.sampleRate * .12, ac.sampleRate), d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 5);
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = n; g.gain.value = .7; s.connect(g); g.connect(master); s.start();
  tone(95, 0, .14, 'triangle', .5);
}
function alarm() { alarmNodes = [0, .55, 1.1].map(at => tone(2050, at, .42, 'square', .3)); }
function alarmStop() { alarmNodes.forEach(o => { try { o && o.stop(); } catch {} }); alarmNodes = []; }
const chime = perfect => (perfect ? [660, 880, 1175, 1568] : [660, 990]).forEach((f, i) => tone(f, .1 + i * .09, .22, 'triangle', .25));

function paintMute() { $('mute').textContent = muted ? '🔇 음소거' : '🔊 소리'; $('mute').setAttribute('aria-pressed', String(muted)); }
$('mute').addEventListener('click', () => { muted = !muted; store(MUTE, muted); if (master) master.gain.value = muted ? 0 : 1; paintMute(); });

/* 진행 */
let phase = 'idle', idx = 0, log = [], score = 0, wakes = 0, t0 = 0, raf = 0, lastTick = 0, lockUntil = 0, newBest = false;

/* 실제 경과(초) → 전자레인지 표시상 남은 시간 */
function remainAt(r, elapsed) {
  let left = r.sec, speed = 1;
  for (const [at, s] of r.seg || []) {
    const need = (left - at) / speed;
    if (elapsed <= need) return left - elapsed * speed;
    elapsed -= need; left = at; speed = s;
  }
  return left - elapsed * speed;
}
const fmt = v => (Math.ceil(Math.max(0, v) * 100 - 1e-6) / 100).toFixed(2);

function hud() {
  $('round').textContent = `라운드 ${Math.min(idx + 1, 7)}/7`;
  $('score').textContent = `${score}점`;
  $('wake').textContent = `가족 기상 ${wakes}회`;
}
function paintBest() { const b = load(BEST, null); $('best').textContent = b ? `${b.score}점` : '기록 없음'; }
function setButton(label, door) { action.textContent = label; action.classList.toggle('door', door); }

function newGame() {
  cancelAnimationFrame(raf); humStop(); alarmStop();
  idx = 0; score = 0; wakes = 0; log = []; newBest = false;
  $('result').hidden = true;
  startRound();
}
function startRound() {
  const r = ROUNDS[idx];
  alarmStop();
  phase = 'ready'; app.className = ''; hud();
  $('food').textContent = r.food; $('food').style.setProperty('--food', r.color);
  $('mode').textContent = r.mode; timeEl.textContent = r.sec.toFixed(2);
  msg.innerHTML = `<b>${idx + 1}. ${r.food}</b><br>${r.tip}`;
  setButton('▶ 돌리기 시작', false); action.disabled = false;
}
function run() {
  phase = 'running'; app.className = 'on'; lastTick = ROUNDS[idx].sec;
  setButton('문 열기!', true); humStart(); tone(880, 0, .07);
  t0 = performance.now(); raf = requestAnimationFrame(frame);
}
function frame(now) {
  if (phase !== 'running') return;
  const r = ROUNDS[idx], left = remainAt(r, Math.max(0, now - t0) / 1000);
  if (left <= 0) { finish(0); return; }
  timeEl.textContent = fmt(left);
  if (r.fogAt && left <= r.fogAt) app.classList.add('fogged');
  if (Math.ceil(left) < lastTick) {
    lastTick = Math.ceil(left); tone(520, 0, .06, 'sine', .22);
    app.classList.add('pulse'); setTimeout(() => app.classList.remove('pulse'), 110);
  }
  raf = requestAnimationFrame(frame);
}
function finish(left) {
  cancelAnimationFrame(raf); humStop();
  phase = 'done'; lockUntil = performance.now() + 700;
  const r = ROUNDS[idx], shown = Number(fmt(left));
  let pts = 0, kind, text;
  app.className = '';
  if (left <= 0) {
    kind = 'boom'; wakes++; app.className = 'boom'; alarm();
    text = '<b>삐—! 삐—! 삐—!</b><br>“이 시간에 뭐 해?!” 온 집안 불이 켜졌다.';
  } else if (shown <= WINDOW) {
    kind = 'ok'; pts = Math.round(100 - (shown - .01) / (WINDOW - .01) * 60);
    app.className = 'open'; clunk(); chime(shown <= .1);
    const grade = shown <= .05 ? '신의 손!' : shown <= .15 ? '닌자급!' : shown <= .3 ? '훌륭해!' : '세이프!';
    text = `<b>${grade} ${shown.toFixed(2)}초 남기고 철컥</b><br>+${pts}점. 아무도 안 깼다.`;
  } else {
    kind = 'early'; app.className = 'open'; clunk(); tone(180, .1, .3, 'sawtooth', .2);
    text = `<b>너무 빨랐다! ${shown.toFixed(2)}초 남음</b><br>${r.food} 속이 아직 얼음장. 0점.`;
  }
  timeEl.textContent = fmt(left);
  score += pts; log.push({kind, left: shown, pts}); hud(); msg.innerHTML = text;
  setButton(idx === 6 ? '상장 받기' : '다음 야식 ▶', false); action.disabled = true;
  setTimeout(() => { if (phase === 'done') action.disabled = false; }, 700);
}

function press(stamp) {
  if (!$('result').hidden) return;
  const now = performance.now();
  if (phase === 'idle') { audio(); newGame(); lockUntil = performance.now() + 250; }
  else if (phase === 'ready') { if (now < lockUntil) return; audio(); run(); lockUntil = now + 250; }
  else if (phase === 'running') {
    if (now < lockUntil) return; /* 더블탭 방지 */
    const at = stamp > t0 && stamp <= now ? stamp : now; /* 입력이 발생한 시각 기준 */
    finish(remainAt(ROUNDS[idx], (at - t0) / 1000));
  } else if (phase === 'done' && now >= lockUntil) {
    if (idx === 6) showResult(); else { idx++; startRound(); lockUntil = now + 250; }
  }
}
action.addEventListener('pointerdown', e => { if (e.button === 0) { e.preventDefault(); press(e.timeStamp); } });
action.addEventListener('click', e => { if (e.detail === 0) press(e.timeStamp); }); /* Enter·보조기기 */
addEventListener('keydown', e => {
  if (e.code !== 'Space') return;
  const f = document.activeElement;
  if (f && f.tagName === 'BUTTON' && f !== action) return; /* 다른 버튼은 기본 동작 */
  e.preventDefault(); if (!e.repeat) press(e.timeStamp);
});
addEventListener('keyup', e => { if (e.code === 'Space' && document.activeElement === action) e.preventDefault(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && phase === 'running') { cancelAnimationFrame(raf); humStop(); startRound(); msg.innerHTML = '<b>잠깐 자리를 비웠네요.</b><br>이 라운드를 다시 돌려요.'; }
});

/* 결과 · 상장 */
function verdict() {
  const ok = log.filter(l => l.kind === 'ok').length;
  if (score >= 600) return ['새벽 야식의 신', '귀신도 못 들은 문 열기'];
  if (score >= 450) return ['무음 야식 닌자', '가족은 아무것도 모릅니다'];
  if (score >= 280) return ['눈치 야식 중급자', '가끔 뒤척였지만 선방'];
  if (wakes >= 3) return ['우리 집 알람시계', '온 가족이 함께 먹게 됐습니다'];
  if (ok === 0) return ['차가운 야식 애호가', '안 깨우긴 했는데 안 데워졌습니다'];
  return ['야식 수습생', '문 여는 타이밍 연습이 필요합니다'];
}
function drawCert() {
  const c = $('cert'), g = c.getContext('2d'), [title, sub] = verdict();
  const F = (px, w = 800) => `${w} ${px}px system-ui,"Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif`;
  const text = (s, y, px, color, w, x = 540) => { g.font = F(px, w); g.fillStyle = color; g.fillText(s, x, y); };
  g.textAlign = 'center';
  g.fillStyle = '#fdf6e3'; g.fillRect(0, 0, 1080, 1350);
  g.strokeStyle = '#b8892b'; g.lineWidth = 22; g.strokeRect(34, 34, 1012, 1282); g.lineWidth = 4; g.strokeRect(64, 64, 952, 1222);
  text('상  장', 200, 100, '#2b2118', 900);
  text('전자레인지 0초 직전 멈추기', 270, 38, '#7a6a52', 700);
  text(title, 400, 82, '#c0392b', 900);
  text(sub, 465, 36, '#4a3c2a', 600);
  text(`${score}점`, 620, 136, '#2b2118', 900);
  const oks = log.filter(l => l.kind === 'ok').map(l => l.left);
  text(`성공 ${oks.length}/7 · 가족 기상 ${wakes}회 · 최고 ${oks.length ? Math.min(...oks).toFixed(2) + '초' : '-'}`, 692, 36, '#4a3c2a', 700);
  log.forEach((l, i) => {
    const y = 770 + i * 58;
    g.fillStyle = i % 2 ? '#fdf6e3' : '#f4e9cc'; g.fillRect(140, y - 40, 800, 56);
    g.textAlign = 'left'; text(`${i + 1}. ${ROUNDS[i].food}`, y, 32, '#2b2118', 700, 165);
    g.textAlign = 'right';
    text(l.kind === 'ok' ? `${l.left.toFixed(2)}초  +${l.pts}` : l.kind === 'boom' ? '삐— 가족 기상' : `${l.left.toFixed(2)}초 남음 (차가움)`, y, 32, l.kind === 'ok' ? '#1e7a43' : '#c0392b', 800, 915);
    g.textAlign = 'center';
  });
  text('위 사람은 새벽 1시 야식 작전에서', 1210, 30, '#4a3c2a', 600);
  text('위와 같은 실력을 보였기에 이 상장을 드립니다.', 1252, 30, '#4a3c2a', 600);
}
function showResult() {
  alarmStop(); phase = 'result';
  const prev = load(BEST, null);
  newBest = !prev || score > prev.score;
  if (newBest) store(BEST, {score, wakes});
  paintBest(); drawCert();
  $('summary').textContent = newBest ? `최고 기록 ${score}점 저장!` : `이번 ${score}점 · 최고 ${prev.score}점`;
  $('result').hidden = false; $('retry').focus({preventScroll: true});
}
$('retry').addEventListener('click', () => { audio(); newGame(); lockUntil = performance.now() + 250; action.focus({preventScroll: true}); });
$('save').addEventListener('click', () => {
  $('cert').toBlob(b => {
    if (!b) { $('summary').textContent = '저장 실패. 상장을 길게 눌러 저장하거나 캡처해 주세요.'; return; }
    const a = document.createElement('a'), url = URL.createObjectURL(b);
    a.href = url; a.download = `microwave-award-${score}.png`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }, 'image/png');
});

paintMute(); paintBest(); timeEl.textContent = '0.00';
/* 검증용 훅: ?test 일 때만 */
if (new URLSearchParams(location.search).has('test'))
  window.__mw = () => ({phase, idx, score, wakes, muted, log, left: phase === 'running' ? remainAt(ROUNDS[idx], (performance.now() - t0) / 1000) : null});
})();
