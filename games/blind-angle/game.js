'use strict';
const $ = id => document.getElementById(id);
const stage = $('stage');
const ctx = stage.getContext('2d');
const slider = $('angle');
const duration = 18;
const key = 'blind-angle.v1';
let best = 0;
let muted = false;
let audio;
let round;
let raf;

function settings(write = false) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Number.isFinite(saved?.best)) best = Math.max(best, saved.best);
    if (write) localStorage.setItem(key, JSON.stringify({ best, muted }));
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
function chime(frequency) {
  if (muted || audio?.state !== 'running') return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(.12, now);
  gain.gain.exponentialRampToValueAtTime(.001, now + .16);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + .17);
}
function show(id) {
  for (const name of ['intro', 'play', 'result']) $(name).hidden = name !== id;
}
function recordText() {
  return `최고 기록 ${best}%`;
}
function weather(t) {
  const sun = 1 - (t / duration) * .87;
  const cloud = .5 + .5 * Math.sin(t * .85 + round.phase);
  return { sun, cloud, target: 32 + sun * 45 - cloud * 27, tolerance: t < 7 ? 10 : 8 };
}
function draw(state, angle) {
  const sky = ctx.createLinearGradient(0, 0, 0, 400);
  sky.addColorStop(0, '#9dcac5');
  sky.addColorStop(1, '#ffdc92');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 720, 400);
  ctx.beginPath();
  ctx.arc(78 + (1 - state.sun) * 645, 42 + (1 - state.sun) * 215, 31, 0, Math.PI * 2);
  ctx.fillStyle = '#ffec96';
  ctx.fill();
  ctx.fillStyle = '#fdf8e890';
  ctx.beginPath();
  ctx.ellipse(88 + state.cloud * 545, 105, 100, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5f8f73';
  ctx.beginPath();
  ctx.ellipse(410, 461, 520, 164, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(44,52,42,${angle / 400})`;
  ctx.fillRect(0, 0, 720, 400);
  const slat = 5 + angle * .28;
  for (let y = 18; y < 400; y += 39) {
    ctx.fillStyle = '#f5ebcc';
    ctx.fillRect(7, y, 706, slat);
    ctx.fillStyle = '#877b60';
    ctx.fillRect(7, y + slat, 706, 3);
  }
  ctx.fillStyle = '#3a5343';
  ctx.fillRect(353, 0, 14, 400);
  ctx.fillRect(0, 0, 720, 9);
  ctx.fillRect(0, 391, 720, 9);
}
function advance(now) {
  const t = Math.min(duration, Math.max(0, (now - round.started) / 1000));
  while (round.elapsed < t) {
    const step = Math.min(.035, t - round.elapsed);
    round.elapsed += step;
    const { target, tolerance } = weather(round.elapsed);
    if (Math.abs(round.angle - target) <= tolerance) round.good += step;
  }
}
function render() {
  const { target, tolerance, ...sky } = weather(round.elapsed);
  const angle = round.angle;
  const good = Math.abs(angle - target) <= tolerance;
  const rail = $('target').parentElement.clientWidth - 24;
  $('target').style.left = `${12 + (target - tolerance) / 90 * rail}px`;
  $('target').style.width = `${2 * tolerance / 90 * rail}px`;
  $('readout').textContent = `${angle}°`;
  const cue = good ? '딱 좋아요' : angle < target ? '눈부셔요 · 각도를 높이세요' : '어두워요 · 각도를 낮추세요';
  if ($('cue').textContent !== cue) $('cue').textContent = cue;
  $('time').textContent = `${Math.ceil(duration - round.elapsed)}초`;
  $('score').textContent = `${round.good.toFixed(1)}초`;
  if (good && !round.wasGood) chime(740);
  round.wasGood = good;
  draw(sky, angle);
}
function tick(now) {
  advance(now);
  render();
  if (round.elapsed >= duration) finish();
  else raf = requestAnimationFrame(tick);
}
function start(event) {
  unlock();
  cancelAnimationFrame(raf);
  slider.value = '45';
  round = { started: performance.now(), elapsed: 0, angle: 45, good: 0, phase: Math.random() * 6.28, active: true };
  $('download').textContent = '';
  show('play');
  render();
  if (event.detail === 0) slider.focus({ preventScroll: true });
  raf = requestAnimationFrame(tick);
}
function setAngle(value) {
  if (!round?.active) return;
  advance(performance.now());
  slider.value = String(Math.min(90, Math.max(0, value)));
  round.angle = Number(slider.value);
  render();
}
function finish() {
  round.active = false;
  round.score = Math.round(round.good / duration * 100);
  best = Math.max(best, round.score);
  settings(true);
  $('final').textContent = `${round.score}%`;
  $('detail').textContent = `18초 중 ${round.good.toFixed(1)}초를 적정 각도로 유지했어요.`;
  $('result-best').textContent = recordText();
  show('result');
  $('result-title').focus({ preventScroll: true });
  chime(1020);
}
function save() {
  const image = document.createElement('canvas');
  image.width = 1080;
  image.height = 1350;
  const pen = image.getContext('2d');
  pen.fillStyle = '#e9dec0';
  pen.fillRect(0, 0, 1080, 1350);
  pen.fillStyle = '#fff9e8';
  pen.fillRect(60, 60, 960, 1230);
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  function label(value, y, size, color = '#243e33') {
    pen.font = `850 ${size}px system-ui, "Noto Sans CJK KR", sans-serif`;
    pen.fillStyle = color;
    pen.fillText(value, 540, y, 900);
  }
  label('창가 햇빛 맞추기 · 18초 도전', 165, 38);
  label('햇빛 조절 인증서', 310, 83);
  label(`${round.score}%`, 504, 148, '#347554');
  label(`적정 각도 유지 ${round.good.toFixed(1)}초`, 632, 40);
  pen.drawImage(stage, 156, 724, 768, 426);
  label(new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long' }).format(new Date()), 1209, 31);
  const link = document.createElement('a');
  link.href = image.toDataURL('image/png');
  link.download = 'blind-angle-certificate.png';
  document.body.append(link);
  link.click();
  link.remove();
  $('download').textContent = '인증서 다운로드를 요청했어요.';
}
slider.addEventListener('input', () => setAngle(Number(slider.value)));
document.addEventListener('keydown', event => {
  if (!round?.active || document.activeElement === slider || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  setAngle(round.angle + (event.key === 'ArrowRight' ? 2 : -2));
});
$('sound').onclick = () => { muted = !muted; settings(true); soundState(); unlock(); };
$('start').onclick = $('retry').onclick = start;
$('save').onclick = save;
settings();
soundState();
$('best').textContent = recordText();
