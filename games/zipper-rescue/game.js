'use strict';

const el = id => document.getElementById(id);
const scene = el('scene');
const ctx = scene.getContext('2d');
const bestKey = design.id + '.best';
const muteKey = design.id + '.mute';
const keys = { ArrowLeft: '왼쪽 ←', ArrowRight: '오른쪽 →', ArrowUp: '위 ↑', ArrowDown: '아래 ↓' };
const arrows = {};
let best = Number(read(bestKey)) || 0;
let muted = read(muteKey) === 'true';
let audio;
let round, phase, travel, lateral, damage, marks, scores, finished, pointer;

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function write(key, value) {
  try { localStorage.setItem(key, String(value)); return true; } catch { return false; }
}

function sound(kind) {
  if (muted || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    const duration = kind === 'round' ? .22 : .085;
    const source = audio.createBufferSource();
    const buffer = audio.createBuffer(1, Math.round(audio.sampleRate * duration), audio.sampleRate);
    const samples = buffer.getChannelData(0);
    let previous = 0;
    for (let i = 0; i < samples.length; i++) {
      const t = i / samples.length;
      const raw = Math.random() * 2 - 1;
      samples[i] = (raw - .55 * previous) * Math.sin(Math.PI * t) * (.55 + .45 * Math.sin(t * design.texture) ** 2);
      previous = raw;
    }
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(kind === 'rough' ? 430 : design.frequency, audio.currentTime);
    filter.frequency.exponentialRampToValueAtTime(kind === 'round' ? design.frequency * 1.75 : design.frequency * .65, audio.currentTime + duration);
    const gain = audio.createGain();
    gain.gain.value = .28;
    source.buffer = buffer;
    source.connect(filter).connect(gain).connect(audio.destination);
    source.start();
  } catch { /* Audio is optional. */ }
}

function box(c, x, y, w, h, r, color, stroke = null, width = 3) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  if (color) { c.fillStyle = color; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}

function line(c, points, color, width = 3, dash = []) {
  c.beginPath();
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.lineWidth = width;
  c.strokeStyle = color;
  c.setLineDash(dash);
  c.stroke();
  c.setLineDash([]);
}

function circle(c, x, y, radius, color, stroke = null) {
  c.beginPath();
  c.arc(x, y, radius, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
}

function segment() { return design.rounds[round].steps[phase]; }

function paint() {
  ctx.clearRect(0, 0, 640, 360);
  design.draw(ctx, { round, phase, travel, lateral, damage, marks, finished });
  const count = design.rounds[round].steps.length;
  el('fill').style.width = (finished ? 100 : (phase + travel) * 100 / count) + '%';
}

function setPhase() {
  travel = 0;
  lateral = 0;
  const step = segment();
  el('hint').textContent = step.hint;
  for (const [key, button] of Object.entries(arrows)) button.classList.toggle('active', key === step.key);
  paint();
}

function setupRound() {
  phase = 0;
  damage = 0;
  marks = [];
  finished = false;
  pointer = null;
  el('round').textContent = (round + 1) + ' / ' + design.rounds.length;
  el('name').textContent = design.rounds[round].name;
  el('best').textContent = best ? '최고 ' + best + '점' : '최고 기록 없음';
  el('next').hidden = true;
  el('arrows').hidden = false;
  el('help').hidden = false;
  setPhase();
}

function finishRound() {
  finished = true;
  const score = Math.max(0, 100 - Math.round(damage));
  scores.push(score);
  el('hint').textContent = design.roundResult(score, marks.length);
  el('arrows').hidden = true;
  el('help').hidden = true;
  el('next').textContent = round === design.rounds.length - 1 ? '결과 보기' : '다음 라운드';
  el('next').hidden = false;
  el('next').focus({ preventScroll: true });
  sound('round');
  paint();
}

function move(key, distance, side, speed, manual) {
  if (finished || el('play').hidden) return;
  const step = segment();
  if (key !== step.key || distance < 0) {
    if (Math.abs(distance) > 9) {
      damage = Math.min(100, damage + (manual ? 2 : Math.min(5, Math.abs(distance) * .09)));
      el('hint').textContent = '방향을 확인하세요. ' + step.hint;
      paint();
    }
    return;
  }
  if (!manual) lateral = Math.min(115, Math.max(-115, lateral + side));
  else lateral *= .4;
  const before = travel;
  travel = Math.min(1, travel + distance / step.length);
  const ideal = step.curve ? step.curve(travel) : 0;
  const error = manual ? 0 : Math.abs(lateral - ideal);
  const rough = !manual && speed > step.speed;
  const strain = Math.max(0, error - step.tolerance) / 4 + (rough ? 4 : 0);
  damage = Math.min(100, damage + (travel - before) * strain * 4);
  for (const threshold of step.checkpoints) {
    if (before < threshold && travel >= threshold) {
      if (strain > 1) {
        marks.push({ phase, at: threshold });
        damage = Math.min(100, damage + 7);
        el('hint').textContent = design.rough + ' ' + step.hint;
        sound('rough');
      } else sound('step');
    }
  }
  if (travel === 1) {
    if (phase === design.rounds[round].steps.length - 1) finishRound();
    else {
      phase++;
      if (pointer) pointer.restart = true;
      setPhase();
      sound('step');
    }
  } else paint();
}

function point(event) {
  const rect = scene.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * 640 / rect.width, y: (event.clientY - rect.top) * 360 / rect.height };
}

scene.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || finished || pointer) return;
  pointer = { ...point(event), id: event.pointerId, time: event.timeStamp, restart: false };
  if (event.isTrusted) scene.setPointerCapture(event.pointerId);
});

scene.addEventListener('pointermove', event => {
  if (pointer?.id !== event.pointerId || pointer.restart || finished) return;
  const current = point(event);
  const dx = current.x - pointer.x;
  const dy = current.y - pointer.y;
  const dt = Math.max(8, event.timeStamp - pointer.time);
  pointer = { ...pointer, ...current, time: event.timeStamp };
  const step = segment();
  const distance = step.x ? dx * step.x : dy * step.y;
  const side = step.x ? dy : dx;
  move(step.key, distance, side, Math.hypot(dx, dy) / dt, false);
});

for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  scene.addEventListener(type, event => { if (pointer?.id === event.pointerId) pointer = null; });
}
scene.addEventListener('contextmenu', event => event.preventDefault());
window.addEventListener('blur', () => { pointer = null; });

for (const key of design.keys) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = keys[key];
  button.addEventListener('click', () => move(key, design.keyStep, 0, 0, true));
  arrows[key] = button;
  el('arrows').append(button);
}

window.addEventListener('keydown', event => {
  if (!arrows[event.key] || finished || el('play').hidden || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  move(event.key, design.keyStep, 0, 0, true);
});

function report() {
  const average = Math.round(scores.reduce((total, value) => total + value, 0) / scores.length);
  const record = average > best;
  if (record) best = average;
  const saved = record && write(bestKey, average);
  el('play').hidden = true;
  el('results').hidden = false;
  el('grade').textContent = average >= 95 ? design.top : average >= 75 ? design.mid : design.low;
  el('score').textContent = average + '점';
  el('summary').textContent = '5라운드 평균' + (saved ? ' · 최고 기록 갱신' : record ? ' · 이번 도전 최고 기록' : '');
  el('detail').replaceChildren(...scores.map((score, index) => {
    const li = document.createElement('li');
    const name = document.createElement('span');
    const number = document.createElement('b');
    name.textContent = design.rounds[index].name;
    number.textContent = score + '점';
    li.append(name, number);
    return li;
  }));
  el('grade').focus({ preventScroll: true });
}

function certificate() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext('2d');
  const [paper, ink, accent, panel, signal] = design.colors;
  box(c, 0, 0, 1080, 1350, 0, paper);
  box(c, 62, 65, 956, 1220, 22, '#fff', ink, 5);
  box(c, 95, 280, 890, 503, 18, panel);
  c.save();
  c.translate(95, 280);
  c.scale(890 / 640, 890 / 640);
  design.draw(c, { round, phase, travel: 1, lateral: 0, damage: 0, marks: [], finished: true });
  c.restore();
  c.textAlign = 'center';
  c.fillStyle = ink;
  c.font = '800 31px system-ui, sans-serif';
  c.fillText(document.title, 540, 148);
  c.font = '900 66px system-ui, sans-serif';
  c.fillText(design.certificate, 540, 230, 840);
  box(c, 335, 831, 410, 152, 22, signal, accent, 4);
  c.font = '900 112px system-ui, sans-serif';
  c.fillText(el('score').textContent, 540, 949);
  c.font = '900 48px system-ui, sans-serif';
  c.fillText(el('grade').textContent, 540, 1062);
  c.font = '700 27px system-ui, sans-serif';
  c.fillText(el('summary').textContent, 540, 1125);
  c.fillText(scores.map((value, index) => (index + 1) + 'R ' + value + '점').join('   /   '), 540, 1210);
  canvas.toBlob(blob => {
    if (!blob) {
      el('notice').textContent = 'PNG를 만들지 못했어요.';
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = design.certificate + '.png';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    el('notice').textContent = '인증서 다운로드를 시작했어요.';
  }, 'image/png');
}

function start() {
  round = 0;
  scores = [];
  el('notice').textContent = '';
  el('results').hidden = true;
  el('play').hidden = false;
  setupRound();
}

function updateMute() {
  el('mute').textContent = muted ? '소리 꺼짐' : '소리 켜짐';
  el('mute').setAttribute('aria-pressed', String(muted));
}

el('next').addEventListener('click', () => {
  if (round === design.rounds.length - 1) report();
  else {
    round++;
    setupRound();
    arrows[segment().key].focus({ preventScroll: true });
  }
});
el('retry').addEventListener('click', () => {
  start();
  arrows[segment().key].focus({ preventScroll: true });
});
el('mute').addEventListener('click', () => {
  muted = !muted;
  write(muteKey, muted);
  updateMute();
  if (!muted) sound('step');
});
el('save').addEventListener('click', certificate);
updateMute();
start();
