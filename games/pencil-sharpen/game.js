'use strict';

const STORAGE = 'pencil-sharpen-v1';
const FULL = 120;
const TARGET = 10;
const rounds = [
  { name: '보통 심', cut: 1, wear: 1, vibration: 0 },
  { name: '무른 심', cut: 1.16, wear: 1.17, vibration: 7 },
  { name: '가는 심', cut: .90, wear: 1.21, vibration: 10 }
];
const ids = [
  'mute', 'best', 'round-title', 'phase', 'stage', 'diameter', 'vibration', 'fatigue',
  'vibration-value', 'fatigue-value', 'speed', 'pressure', 'speed-value', 'pressure-value',
  'grind', 'bank', 'next', 'hint', 'mark-0', 'mark-1', 'mark-2', 'result',
  'result-label', 'result-title', 'result-summary', 'download', 'restart', 'save-status'
];
const ui = Object.fromEntries(ids.map(id => [id, document.getElementById(id)]));
let index = 0;
let results = [];
let current;
let held = null;
let timer = 0;
let lastTime = 0;
let audio;
let noiseBuffer;
let rasp;
let best = null;
let muted = false;
let storageError = false;

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE));
  if (Number.isInteger(saved?.best) && saved.best >= TARGET && saved.best < FULL) best = saved.best;
  muted = saved?.muted === true;
} catch {
  // Invalid or inaccessible storage can still leave a playable session.
}

function save() {
  try {
    localStorage.setItem(STORAGE, JSON.stringify({ best, muted }));
  } catch {
    storageError = true;
  }
}

function measurement(hundredths) {
  return (hundredths / 100).toFixed(2);
}

function updateRecord() {
  ui.best.textContent = best === null ? '기록 없음' : measurement(best) + ' mm';
  ui.mute.textContent = muted ? '소리 꺼짐' : '소리 켜짐';
  ui.mute.setAttribute('aria-pressed', String(muted));
}

function noise() {
  const buffer = audio.createBuffer(1, Math.round(audio.sampleRate * .4), audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function startRasp() {
  if (muted || rasp || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    noiseBuffer ??= noise();
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    source.buffer = noiseBuffer;
    source.loop = true;
    source.connect(filter).connect(gain).connect(audio.destination);
    filter.type = 'bandpass';
    filter.Q.value = .85;
    gain.gain.value = 0;
    rasp = { source, filter, gain };
    modulateRasp();
    source.start();
  } catch {
    rasp = null;
  }
}

function modulateRasp() {
  if (!rasp) return;
  const now = audio.currentTime;
  const speed = Number(ui.speed.value);
  const pressure = Number(ui.pressure.value);
  rasp.source.playbackRate.setTargetAtTime(.72 + speed * .018, now, .04);
  rasp.filter.frequency.setTargetAtTime(650 + speed * 20, now, .04);
  rasp.gain.gain.setTargetAtTime(.034 + pressure * .0022, now, .025);
}

function stopRasp() {
  if (!rasp) return;
  rasp.gain.gain.setTargetAtTime(0, audio.currentTime, .014);
  rasp.source.stop(audio.currentTime + .08);
  rasp = null;
}

function snapSound() {
  if (muted || audio?.state !== 'running' || !noiseBuffer) return;
  const now = audio.currentTime;
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = noiseBuffer;
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(4400, now);
  filter.frequency.exponentialRampToValueAtTime(400, now + .055);
  gain.gain.setValueAtTime(.42, now);
  gain.gain.exponentialRampToValueAtTime(.001, now + .075);
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start(now);
  source.stop(now + .085);
}

function setHint(message) {
  if (ui.hint.textContent !== message) ui.hint.textContent = message;
}

function meters() {
  const diameter = Math.ceil(current.diameter);
  const wobble = Math.round(current.vibration);
  const fatigue = Math.min(100, Math.floor(current.fatigue));
  ui.diameter.textContent = measurement(diameter);
  ui.vibration.value = wobble;
  ui.fatigue.value = fatigue;
  ui['vibration-value'].textContent = wobble + '%';
  ui['fatigue-value'].textContent = fatigue + '%';
  ui.stage.classList.toggle('danger', fatigue >= 78);
  ui.stage.style.setProperty('--lead-height', 12 + 26 * current.diameter / FULL + '%');
  ui.stage.style.setProperty('--shake', (wobble / 25).toFixed(1) + 'px');
  ui.stage.style.setProperty('--tilt', (-10 + wobble / 110).toFixed(2) + 'deg');
}

function adjust() {
  ui['speed-value'].textContent = ui.speed.value + '%';
  ui['pressure-value'].textContent = ui.pressure.value + '%';
  modulateRasp();
}

function updateMarks() {
  rounds.forEach((round, i) => {
    const result = results[i];
    const label = result?.broken ? '0점 · 부러짐'
      : result?.diameter !== undefined ? measurement(result.diameter) + ' mm · ' + result.points + '점'
      : i === index ? '진행 중' : '대기';
    ui['mark-' + i].textContent = label;
  });
}

function prepare() {
  current = { diameter: FULL, fatigue: 0, vibration: 0, settled: false, cut: false };
  ui['round-title'].textContent = (index + 1) + 'R · ' + rounds[index].name;
  ui.phase.textContent = '깎을 준비';
  ui.stage.classList.remove('broken');
  ui.grind.disabled = false;
  ui.bank.disabled = true;
  ui.speed.disabled = false;
  ui.pressure.disabled = false;
  ui.next.hidden = true;
  ui.result.hidden = true;
  ui['save-status'].textContent = '';
  setHint('깎기 버튼을 누르고 있는 동안만 깎여요.');
  updateMarks();
  meters();
}

function begin(source) {
  if (held !== null || current.settled) return false;
  held = source;
  ui.phase.textContent = '깎는 중';
  ui.stage.classList.add('spinning');
  ui.grind.classList.add('held');
  startRasp();
  lastTime = performance.now();
  timer = setInterval(tick, 25);
  return true;
}

function pause() {
  if (held === null) return;
  held = null;
  clearInterval(timer);
  stopRasp();
  ui.stage.classList.remove('spinning');
  ui.grind.classList.remove('held');
  if (!current.settled) {
    ui.phase.textContent = '일시 정지';
    setHint('계속 깎거나 멈추기를 눌러 이번 기록을 확정하세요.');
  }
}

function tick() {
  const now = performance.now();
  const dt = Math.min(.12, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  const material = rounds[index];
  const speed = Number(ui.speed.value) / 100;
  const pressure = Number(ui.pressure.value) / 100;
  const fine = (FULL - current.diameter) / (FULL - TARGET);
  const vibration = 10 + 29 * speed + 24 * pressure + 34 * speed * pressure + 15 * fine + material.vibration;
  const flutter = Math.sin(now / 82) * (3 + 5 * pressure);
  const wear = 2 + vibration * .065 + fine * (3 + pressure * 5) + Math.max(0, speed + pressure - .9) * 27;
  const atTarget = current.diameter === TARGET;
  current.vibration = Math.min(100, Math.max(0, vibration + flutter));
  current.fatigue += (wear * material.wear + (atTarget ? 22 : 0)) * dt;
  if (current.fatigue >= 100) {
    meters();
    settle(true);
    return;
  }
  const cut = (5.5 + 11 * speed + 9 * pressure) * material.cut * dt;
  current.diameter = Math.max(TARGET, current.diameter - cut);
  if (!current.cut && current.diameter <= FULL - 1) {
    current.cut = true;
    ui.bank.disabled = false;
  }
  meters();
  if (current.diameter === TARGET) setHint('0.10 mm 도달! 지금 멈추기로 확정하세요.');
  else if (current.fatigue >= 78) setHint('심이 금방 부러질 수 있어요. 멈추거나 압력을 낮추세요.');
  else if (current.vibration >= 75) setHint('진동이 커요. 회전 속도나 압력을 낮춰 보세요.');
  else setHint('심 끝이 가늘어질수록 피로도가 빨리 올라요.');
}

function settle(broken) {
  if (current.settled || (!broken && !current.cut)) return;
  current.settled = true;
  pause();
  ui.grind.disabled = true;
  ui.bank.disabled = true;
  ui.speed.disabled = true;
  ui.pressure.disabled = true;
  const diameter = Math.ceil(current.diameter);
  const points = broken ? 0 : Math.round((FULL - diameter) / (FULL - TARGET) * 1000);
  results.push({ broken, diameter, points });
  if (broken) {
    snapSound();
    ui.stage.classList.add('broken');
    ui.diameter.textContent = '—';
    ui.phase.textContent = '심이 부러졌어요';
    setHint('이번 라운드는 0점이에요.');
  } else {
    ui.phase.textContent = '기록 확정';
    setHint(measurement(diameter) + ' mm로 확정했어요.');
    if (best === null || diameter < best) {
      best = diameter;
      save();
      updateRecord();
    }
  }
  updateMarks();
  ui.next.textContent = index === rounds.length - 1 ? '결과 보기 →' : '다음 라운드 →';
  ui.next.hidden = false;
  ui.next.focus({ preventScroll: true });
}

function runResult() {
  const score = results.reduce((total, result) => total + result.points, 0);
  const successful = results.filter(result => !result.broken);
  const tip = successful.length ? Math.min(...successful.map(result => result.diameter)) : null;
  return { score, tip };
}

function showResult() {
  const { score, tip } = runResult();
  ui['result-label'].textContent = tip === TARGET ? '목표 달성' : '3라운드 완료';
  ui['result-summary'].textContent = (tip === null ? '완성한 연필 없음' : '가장 뾰족한 심 ' + measurement(tip) + ' mm')
    + ' · ' + score.toLocaleString('ko-KR') + '점';
  if (storageError) ui['save-status'].textContent = '이 브라우저에서는 기록을 저장할 수 없어요.';
  ui.next.hidden = true;
  ui.result.hidden = false;
  ui['result-title'].focus({ preventScroll: true });
}

function certificate() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  const paper = '#eeefe3';
  const ink = '#173e31';
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.strokeStyle = '#315846';
  ctx.lineWidth = 2;
  for (let x = 13; x < 1080; x += 37) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1350);
    ctx.stroke();
  }
  for (let y = 7; y < 1350; y += 37) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1080, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#0f241c';
  ctx.fillRect(91, 94, 918, 1184);
  ctx.fillStyle = paper;
  ctx.fillRect(79, 79, 918, 1184);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(107, 107, 862, 1128);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  function line(value, y, size, color = ink) {
    ctx.font = '900 ' + size + 'px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(value, 540, y, 790);
  }
  line('연필 작업대', 181, 35);
  line('연필 깎기 명인', 304, 92);
  line('인증서', 405, 82);
  ctx.fillStyle = '#f6c85f';
  ctx.fillRect(162, 493, 505, 77);
  ctx.fillStyle = '#b07620';
  ctx.fillRect(162, 548, 505, 22);
  ctx.fillStyle = '#edd192';
  ctx.beginPath();
  ctx.moveTo(667, 493);
  ctx.lineTo(865, 531);
  ctx.lineTo(667, 570);
  ctx.fill();
  ctx.fillStyle = '#292d2f';
  ctx.beginPath();
  ctx.moveTo(797, 518);
  ctx.lineTo(910, 531);
  ctx.lineTo(797, 545);
  ctx.fill();

  const { score, tip } = runResult();
  line('가장 뾰족한 심', 651, 35);
  line(tip === null ? '완성 기록 없음' : measurement(tip) + ' mm', 759, tip === null ? 66 : 121, '#2d6244');
  ctx.beginPath();
  ctx.moveTo(168, 847);
  ctx.lineTo(912, 847);
  ctx.stroke();
  line(score.toLocaleString('ko-KR') + ' / 3,000점', 913, 56);
  const scoreLine = results.map(result => result.broken ? '부러짐' : measurement(result.diameter) + ' mm').join('  /  ');
  line(scoreLine, 1002, 35);
  line('연필심 안 부러뜨리고 0.1 mm 깎기', 1135, 30);
  return canvas;
}

ui.grind.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !begin(event.pointerId)) return;
  ui.grind.setPointerCapture(event.pointerId);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  ui.grind.addEventListener(type, event => {
    if (held === event.pointerId) pause();
  });
}
ui.grind.addEventListener('contextmenu', event => event.preventDefault());
ui.grind.addEventListener('keydown', event => {
  if (event.code !== 'Space' && event.key !== 'Enter') return;
  event.preventDefault();
  if (!event.repeat) begin('keyboard');
});
ui.grind.addEventListener('keyup', event => {
  if (held === 'keyboard' && (event.code === 'Space' || event.key === 'Enter')) {
    event.preventDefault();
    pause();
  }
});
// A synthesized accessibility click can toggle the tool without a held pointer.
ui.grind.addEventListener('click', event => {
  if (event.detail !== 0) return;
  if (held === 'keyboard') return;
  if (held === 'accessibility') pause();
  else begin('accessibility');
});
ui.grind.addEventListener('blur', () => {
  if (typeof held === 'string') pause();
});
window.addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
ui.speed.addEventListener('input', adjust);
ui.pressure.addEventListener('input', adjust);
ui.mute.addEventListener('click', () => {
  muted = !muted;
  if (muted) stopRasp();
  else if (held !== null) startRasp();
  save();
  updateRecord();
});
ui.bank.addEventListener('click', () => settle(false));
ui.next.addEventListener('click', () => {
  if (!current.settled) return;
  if (index === rounds.length - 1) {
    showResult();
    return;
  }
  index++;
  prepare();
  ui.grind.focus({ preventScroll: true });
});
ui.restart.addEventListener('click', () => {
  results = [];
  index = 0;
  ui.speed.value = 48;
  ui.pressure.value = 38;
  adjust();
  prepare();
  ui.grind.focus({ preventScroll: true });
});
ui.download.addEventListener('click', () => {
  if (results.length !== rounds.length) return;
  certificate().toBlob(blob => {
    if (!blob) {
      ui['save-status'].textContent = '이미지를 만들지 못했어요. 다시 눌러 주세요.';
      return;
    }
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = '연필-깎기-명인-인증서.png';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }, 'image/png');
});

adjust();
updateRecord();
prepare();
