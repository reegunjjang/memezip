'use strict';
const $ = id => document.getElementById(id);
const stage = $('stage');
const ctx = stage.getContext('2d');
const storageKey = 'toast-catch.v1';
const total = 8;
const held = new Set();
let muted = false;
let best = 0;
let audio;
let round;
let raf;

function settings(write = false) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Number.isFinite(saved?.best)) best = Math.max(best, saved.best);
    if (write) localStorage.setItem(storageKey, JSON.stringify({ best, muted }));
    else muted = saved?.muted === true;
  } catch {}
}
function soundState() {
  $('sound').textContent = muted ? '소리 꺼짐' : '소리 켜짐';
  $('sound').setAttribute('aria-pressed', String(muted));
}
function unlock() {
  if (muted || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch {}
}
function tone(frequency, success = true) {
  if (muted || audio?.state !== 'running') return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  osc.type = success ? 'sine' : 'triangle';
  osc.frequency.setValueAtTime(frequency, now);
  osc.frequency.exponentialRampToValueAtTime(frequency * (success ? 1.35 : .6), now + .105);
  gain.gain.setValueAtTime(.13, now);
  gain.gain.exponentialRampToValueAtTime(.001, now + .16);
  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now + .17);
}
function show(id) {
  for (const screen of ['intro', 'play', 'result']) $(screen).hidden = screen !== id;
}
const roundRect = (x, y, w, h, r, paint) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = paint;
  ctx.fill();
};
function toast(x, y, rotation) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  roundRect(-29, -26, 58, 52, 12, '#985230');
  roundRect(-24, -21, 48, 43, 10, '#f7c771');
  ctx.fillStyle = '#d99651';
  for (const [dx, dy] of [[-10,-7],[11,-9],[3,8],[-12,11]]) ctx.fillRect(dx, dy, 3, 3);
  ctx.restore();
}
function draw() {
  ctx.fillStyle = '#ffecda';
  ctx.fillRect(0, 0, 720, 400);
  ctx.strokeStyle = '#efd4bf';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x < 720; x += 60) { ctx.moveTo(x,0); ctx.lineTo(x,310); }
  for (let y = 10; y < 310; y += 60) { ctx.moveTo(0,y); ctx.lineTo(720,y); }
  ctx.stroke();
  ctx.fillStyle = '#e4ac84';
  ctx.fillRect(0, 304, 720, 96);
  ctx.fillStyle = '#d4976d';
  ctx.fillRect(0, 312, 720, 4);
  const flight = round.flight;
  for (const x of [132, 588]) {
    roundRect(x - 51, 248, 102, 57, 14, '#bd5746');
    roundRect(x - 34, 247, 68, 9, 4, '#582f31');
    roundRect(x + 27, 278, 9, 9, 4, flight?.origin === x ? '#ffde75' : '#f3af79');
  }
  if (flight) {
    const u = Math.min(1, Math.max(0, (round.elapsed - flight.at) / flight.seconds));
    const x = flight.origin + (flight.destination - flight.origin) * u;
    const y = 228 + 96 * u - Math.sin(Math.PI * u) * 210;
    ctx.beginPath();
    ctx.ellipse(flight.destination, 358, 25 + 12 * u, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#71413c50';
    ctx.fill();
    toast(x, y, Math.sin(u * 4) * .47 * flight.spin);
  }
  ctx.beginPath();
  ctx.ellipse(round.plate, 344, 55, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#fcf6eb';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#43786b';
  ctx.stroke();
  if (round.sitting > round.elapsed) toast(round.plate, 315, .1);
}
function launch() {
  const origin = Math.random() < .5 ? 132 : 588;
  const destination = 70 + Math.random() * 580;
  round.flight = {
    origin, destination, spin: origin === 132 ? 1 : -1,
    at: round.elapsed, seconds: 1.52 - round.thrown * .092
  };
  round.thrown++;
  $('time').textContent = `${round.thrown} / ${total}`;
  $('cue').textContent = '그림자를 따라 접시를 옮기세요.';
  tone(390);
}
function land() {
  const distance = Math.abs(round.plate - round.flight.destination);
  if (distance <= 51) {
    const middle = distance <= 18;
    round.score += middle ? 150 : 100;
    round.caught++;
    if (middle) round.perfect++;
    round.sitting = round.elapsed + .42;
    $('cue').textContent = middle ? '접시 한가운데! +150점' : '잘 받았어요! +100점';
    tone(middle ? 880 : 680);
  } else {
    $('cue').textContent = '아깝다, 접시 밖으로 떨어졌어요.';
    tone(210, false);
  }
  $('score').textContent = `${round.score}점`;
  round.flight = null;
  round.next = round.elapsed + .62;
}
function step(now) {
  const elapsed = Math.max(round.elapsed, (now - round.started) / 1000);
  const dt = Math.min(.08, elapsed - round.elapsed);
  round.elapsed = elapsed;
  const direction = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'));
  if (direction) movePlate(round.plate + direction * dt * 560);
  if (round.flight && elapsed >= round.flight.at + round.flight.seconds) land();
  if (!round.flight && elapsed >= round.next) {
    if (round.thrown === total) {
      finish();
      return;
    }
    launch();
  }
  draw();
  raf = requestAnimationFrame(step);
}
function movePlate(x) {
  if (round?.active) round.plate = Math.min(656, Math.max(64, x));
}
function start(event) {
  unlock();
  cancelAnimationFrame(raf);
  held.clear();
  round = {
    active: true, started: performance.now(), elapsed: 0, plate: 360, thrown: 0,
    caught: 0, perfect: 0, score: 0, sitting: 0, flight: null, next: .85
  };
  $('time').textContent = `0 / ${total}`;
  $('score').textContent = '0점';
  $('cue').textContent = '첫 토스트를 굽고 있어요.';
  $('download').textContent = '';
  show('play');
  draw();
  if (event.detail === 0) stage.focus({ preventScroll: true });
  raf = requestAnimationFrame(step);
}
function finish() {
  round.active = false;
  held.clear();
  best = Math.max(best, round.score);
  settings(true);
  $('final').textContent = `${round.score}점`;
  $('detail').textContent = `8장 중 ${round.caught}장을 받았고, ${round.perfect}장을 접시 가운데에 담았어요.`;
  $('result-best').textContent = `최고 기록 ${best}점`;
  show('result');
  $('result-title').focus({ preventScroll: true });
  tone(1010);
}
function save() {
  const image = document.createElement('canvas');
  image.width = 1080;
  image.height = 1350;
  const pen = image.getContext('2d');
  pen.fillStyle = '#edbea9';
  pen.fillRect(0,0,1080,1350);
  pen.fillStyle = '#fff5e6';
  pen.fillRect(60,60,960,1230);
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  function label(value, y, size, color = '#4a2c2e') {
    pen.font = `850 ${size}px system-ui, "Noto Sans CJK KR", sans-serif`;
    pen.fillStyle = color;
    pen.fillText(value, 540, y, 900);
  }
  label('토스트 8장 도전', 163, 43);
  label('토스트 받기 인증서', 302, 87);
  label(`${round.score}점`, 512, 140, '#973e2c');
  label(`받은 토스트 ${round.caught}장 · 정중앙 ${round.perfect}장`, 637, 39);
  pen.drawImage(stage, 156, 724, 768, 426);
  label(new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long' }).format(new Date()), 1209, 31);
  const link = document.createElement('a');
  link.href = image.toDataURL('image/png');
  link.download = 'toast-catch-certificate.png';
  document.body.append(link);
  link.click();
  link.remove();
  $('download').textContent = '인증서 다운로드를 요청했어요.';
}
function pointer(event) {
  const bounds = stage.getBoundingClientRect();
  movePlate((event.clientX - bounds.left) * 720 / bounds.width);
}
stage.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  stage.setPointerCapture(event.pointerId);
  pointer(event);
});
stage.addEventListener('pointermove', event => {
  if (event.isPrimary && (event.pointerType === 'mouse' || stage.hasPointerCapture(event.pointerId))) pointer(event);
});
document.addEventListener('keydown', event => {
  if (!round?.active || event.altKey || event.ctrlKey || event.metaKey ||
      (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
  event.preventDefault();
  if (!held.has(event.key)) movePlate(round.plate + (event.key === 'ArrowRight' ? 25 : -25));
  held.add(event.key);
});
document.addEventListener('keyup', event => held.delete(event.key));
window.addEventListener('blur', () => held.clear());
$('sound').onclick = () => { muted = !muted; settings(true); soundState(); unlock(); };
$('start').onclick = $('retry').onclick = start;
$('save').onclick = save;
settings();
soundState();
$('best').textContent = `최고 기록 ${best}점`;
