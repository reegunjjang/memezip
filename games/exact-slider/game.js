'use strict';

const modes = [
  { name: '화면 밝기', symbol: '☼' },
  { name: '음량', symbol: '♪' },
  { name: '에어컨', symbol: '❄' },
  { name: '배터리', symbol: '▰' },
  { name: '진동 세기', symbol: '≈' }
];
const ui = Object.fromEntries(
  [...document.querySelectorAll('[id]')].map(element => [element.id, element])
);
const recordKey = 'exact-slider-best-v1';
const soundKey = 'exact-slider-muted-v1';
let muted = readStorage(soundKey) === 'true';
let best = readBest();
let rounds = [];
let index = 0;
let history = [];
let summary;
let audio;

function readStorage(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function writeStorage(key, value) {
  try { localStorage.setItem(key, value); } catch { /* The run stays playable. */ }
}

function gradeFor(error) {
  if (error === 0) return '완벽한 인간 눈금자';
  if (error <= 2) return '인간 눈금자';
  if (error <= 5) return '정밀 감각';
  if (error <= 10) return '눈대중 고수';
  if (error <= 18) return '감각 조율 중';
  return '눈금자 수습생';
}

function readBest() {
  try {
    const saved = JSON.parse(readStorage(recordKey));
    if (saved && Number.isFinite(saved.average) && saved.average >= 0 && saved.average <= 100) {
      return { average: saved.average, grade: gradeFor(saved.average) };
    }
  } catch { /* Ignore malformed records. */ }
  return null;
}

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function updateRecord() {
  ui.best.textContent = best ? best.average.toFixed(1) + ' %p · ' + best.grade : '아직 없음';
}

function updateSound() {
  ui.sound.textContent = muted ? '음소거' : '소리 켜짐';
  ui.sound.setAttribute('aria-pressed', String(muted));
}

function enableAudio() {
  if (muted) return;
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return;
  try {
    audio ||= new AudioEngine();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch { /* Sound is optional if the browser blocks playback. */ }
}

let lastTick = -1;
function tick() {
  if (muted || !audio || audio.state !== 'running') return;
  const now = audio.currentTime;
  if (now - lastTick < 0.025) return;
  lastTick = now;
  const tone = audio.createOscillator();
  const envelope = audio.createGain();
  tone.type = 'triangle';
  tone.frequency.setValueAtTime(820, now);
  tone.frequency.exponentialRampToValueAtTime(420, now + 0.025);
  envelope.gain.setValueAtTime(0.001, now);
  envelope.gain.linearRampToValueAtTime(0.045, now + 0.003);
  envelope.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
  tone.connect(envelope).connect(audio.destination);
  tone.start(now);
  tone.stop(now + 0.037);
}

function paintSlider() {
  ui.slider.style.setProperty('--position', ui.range.value + '%');
}

function loadRound() {
  const round = rounds[index];
  ui.round.textContent = (index + 1) + ' / ' + modes.length + ' 라운드';
  ui.segments.replaceChildren(...rounds.map((_, slot) => {
    const segment = document.createElement('i');
    if (slot === index) segment.className = 'current';
    if (slot < index) segment.className = 'done';
    return segment;
  }));
  ui.mode.textContent = round.name;
  ui.symbol.textContent = round.symbol;
  ui.target.textContent = round.target + '%';
  ui.range.value = '0';
  ui.range.disabled = false;
  ui.range.setAttribute('aria-label', round.name + ' 슬라이더, 목표 ' + round.target + '%');
  ui.range.setAttribute('aria-valuetext', '제출 후 공개');
  ui.feedback.textContent = '슬라이더를 움직여 주세요.';
  ui.submit.innerHTML = '이 위치로 확정 <span aria-hidden="true">↵</span>';
  ui.submit.disabled = true;
  paintSlider();
}

function newGame(focus = false) {
  const targets = new Set();
  rounds = modes.map(mode => {
    let target;
    do { target = randomInt(12, 88); } while (targets.has(target));
    targets.add(target);
    return { ...mode, target };
  });
  index = 0;
  history = [];
  summary = null;
  ui.result.hidden = true;
  ui.game.hidden = false;
  loadRound();
  if (focus) ui.range.focus({ preventScroll: true });
}

function revealRound() {
  const { name, target } = rounds[index];
  const guess = ui.range.valueAsNumber;
  const error = Math.abs(guess - target);
  history.push({ name, target, guess, error });
  ui.range.disabled = true;
  ui.range.setAttribute('aria-valuetext', guess + '%');
  const feedback = document.createElement('span');
  const amount = document.createElement('strong');
  amount.textContent = error === 0 ? '딱 맞았어요!' : '오차 ' + error + ' %p';
  feedback.append('선택 ' + guess + '% · ', amount);
  ui.feedback.replaceChildren(feedback);
  ui.submit.textContent = index === rounds.length - 1 ? '최종 결과 보기 →' : '다음 라운드 →';
}

function showResults() {
  const average = history.reduce((sum, item) => sum + item.error, 0) / rounds.length;
  summary = { average, grade: gradeFor(average) };
  if (!best || summary.average < best.average) {
    best = summary;
    writeStorage(recordKey, JSON.stringify(best));
  }
  updateRecord();
  ui.average.textContent = average.toFixed(1);
  ui.grade.textContent = summary.grade;
  ui.breakdown.replaceChildren(...history.map(item => {
    const row = document.createElement('li');
    const name = document.createElement('span');
    const values = document.createElement('span');
    const error = document.createElement('strong');
    name.textContent = item.name;
    values.textContent = item.target + '% → ' + item.guess + '%';
    values.title = '목표 → 선택';
    error.textContent = item.error + ' %p';
    row.append(name, values, error);
    return row;
  }));
  ui['download-status'].hidden = true;
  ui.game.hidden = true;
  ui.result.hidden = false;
  ui.grade.focus({ preventScroll: true });
}

function drawCertificate(context, entries, result) {
  const ink = '#f7f7fb';
  const mutedInk = '#b5b7cb';
  const lime = '#dcfb75';
  function label(content, x, y, size, color = ink, weight = 750, align = 'left') {
    context.font = weight + ' ' + size + 'px system-ui, sans-serif';
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(content, x, y);
  }
  context.fillStyle = '#171924';
  context.fillRect(0, 0, 1080, 1350);
  context.fillStyle = '#252942';
  context.fillRect(49, 49, 982, 582);
  context.strokeStyle = '#505468';
  context.lineWidth = 2;
  context.strokeRect(48, 48, 984, 1254);
  context.fillStyle = lime;
  for (let mark = 0; mark <= 24; mark++) {
    context.fillRect(108 + 36 * mark, 96, 2, mark % 4 === 0 ? 29 : 13);
    context.fillRect(108 + 36 * mark, mark % 4 === 0 ? 1225 : 1241, 2, mark % 4 === 0 ? 29 : 13);
  }
  label('눈대중 슬라이더', 540, 196, 33, mutedInk, 750, 'center');
  label('인간 눈금자 인증서', 540, 295, 78, ink, 900, 'center');
  label(result.grade, 540, 388, 50, lime, 850, 'center');
  label(result.average.toFixed(1) + ' %p', 540, 536, 112, lime, 900, 'center');
  label('5라운드 평균 오차', 540, 588, 30, mutedInk, 650, 'center');
  label('항목', 110, 696, 26, mutedInk);
  label('목표 → 선택', 750, 696, 26, mutedInk, 750, 'right');
  label('오차', 970, 696, 26, mutedInk, 750, 'right');
  entries.forEach((item, row) => {
    const y = 763 + 84 * row;
    context.fillStyle = '#484b60';
    context.fillRect(110, y - 48, 860, 2);
    label(item.name, 110, y, 33);
    label(item.target + '% → ' + item.guess + '%', 750, y, 32, ink, 650, 'right');
    label(item.error + ' %p', 970, y, 32, lime, 800, 'right');
  });
  label('딱 N% 맞추기', 540, 1190, 32, mutedInk, 800, 'center');
}

function downloadCertificate() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  drawCertificate(canvas.getContext('2d'), history, summary);
  ui.download.disabled = true;
  const status = ui['download-status'];
  status.hidden = true;
  canvas.toBlob(blob => {
    ui.download.disabled = false;
    if (!blob) {
      status.textContent = '이미지 저장에 실패했어요. 다시 눌러 주세요.';
      status.hidden = false;
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '인간-눈금자-인증서.png';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }, 'image/png');
}

ui.sound.addEventListener('click', () => {
  muted = !muted;
  writeStorage(soundKey, String(muted));
  updateSound();
  enableAudio();
});
ui.range.addEventListener('pointerdown', enableAudio);
ui.range.addEventListener('keydown', enableAudio);
ui.range.addEventListener('input', () => {
  paintSlider();
  tick();
  if (ui.submit.disabled) {
    ui.submit.disabled = false;
    ui.feedback.textContent = '';
  }
});
ui.submit.addEventListener('click', () => {
  if (!ui.range.disabled) {
    revealRound();
  } else if (index === rounds.length - 1) {
    showResults();
  } else {
    index++;
    loadRound();
    ui.range.focus({ preventScroll: true });
  }
});
ui.retry.addEventListener('click', () => newGame(true));
ui.download.addEventListener('click', downloadCertificate);

updateRecord();
updateSound();
newGame();
