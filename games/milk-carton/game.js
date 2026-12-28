'use strict';

const byId = id => document.getElementById(id);
const carton = byId('carton').getContext('2d');
const labels = { left: '왼쪽', right: '오른쪽' };
const rounds = [
  { name: '기본 우유갑', first: 'left', min: 42, max: 72, climb: 1450 },
  { name: '말랑한 우유갑', first: 'right', min: 33, max: 60, climb: 1290 },
  { name: '빳빳한 우유갑', first: 'left', min: 55, max: 79, climb: 1200 },
  { name: '얇은 우유갑', first: 'right', min: 31, max: 51, climb: 1080 },
  { name: '마지막 우유갑', first: 'left', min: 52, max: 69, climb: 990 }
];
const buttons = { left: byId('left'), right: byId('right') };
const pull = byId('pull');
const next = byId('next');
const instruction = byId('instruction');
const storageKey = 'milk-carton.best.v1';

function readSetting(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function storeSetting(key, value) {
  try { localStorage.setItem(key, String(value)); return true; } catch { return false; }
}

let best = Number(readSetting(storageKey)) || 0;
let muted = readSetting('milk-carton.muted') === 'true';
let audioContext;
let index, folds, faults, scores, attempt, frame, force, phase;

function sound(kind) {
  if (muted || !window.AudioContext) return;
  try {
    audioContext ??= new AudioContext();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    const duration = { fold: .09, hold: .065, clean: .23, weak: .11, tear: .26, wrong: .12 }[kind];
    const time = audioContext.currentTime;
    const buffer = audioContext.createBuffer(1, Math.ceil(audioContext.sampleRate * duration), audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    let previous = 0;
    for (let cursor = 0; cursor < data.length; cursor++) {
      const progress = cursor / data.length;
      const noise = Math.random() * 2 - 1;
      const rustle = (noise - previous * .72) * (.32 + .68 * Math.sin(progress * 47) ** 2);
      data[cursor] = rustle * Math.sin(Math.PI * progress) * (1 - progress * .65);
      previous = noise;
    }
    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(kind === 'tear' ? 1500 : kind === 'clean' ? 2200 : 1050, time);
    filter.frequency.exponentialRampToValueAtTime(kind === 'clean' ? 4700 : 680, time + duration);
    gain.gain.value = kind === 'tear' ? .35 : .23;
    source.connect(filter).connect(gain).connect(audioContext.destination);
    source.start();
  } catch { /* The game also works without audio. */ }
}

function polygon(context, points, fill, stroke = '#234437', width = 4) {
  context.beginPath();
  for (const [index, [x, y]] of points.entries()) {
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = width;
    context.lineJoin = 'round';
    context.stroke();
  }
}

function drawCarton(context, state, opened = [], power = 0) {
  context.save();
  context.fillStyle = '#294a3b26';
  context.beginPath();
  context.ellipse(347, 389, 180, 22, 0, 0, Math.PI * 2);
  context.fill();
  const strain = Math.round(power * .19);
  polygon(context, [[266,172],[470,146],[467,357],[274,388]], '#94be94');
  polygon(context, [[217,151],[273,172],[274,388],[220,359]], '#f0eacb');
  polygon(context, [[272,172],[470,146],[467,357],[274,388]], '#fffdf0');
  polygon(context, [[274,274],[469,242],[467,330],[274,365]], '#cae6ab', null);
  polygon(context, [[218,262],[274,274],[274,365],[220,341]], '#a7cc94', null);
  polygon(context, [[217,151],[258,102],[426,79],[470,146],[272,172]], '#fbf8df');
  if (opened.includes('left')) {
    polygon(context, [[272,172],[217,151],[181 - strain,123],[235,104],[291,124]], '#eaf0ce');
  } else {
    polygon(context, [[272,172],[217,151],[258,102],[291,124]], '#d8e9bd');
  }
  if (opened.includes('right')) {
    polygon(context, [[470,146],[426,79],[480,67],[516 + strain,104],[493,142]], '#e3ecc7');
  } else {
    polygon(context, [[470,146],[426,79],[402,106],[441,137]], '#c5ddb0');
  }
  if (state === 'clean') {
    polygon(context, [[276,159],[298,99],[397,87],[443,139],[374,143],[333,177]], '#345745');
    polygon(context, [[276,159],[333,177],[374,143],[443,139],[345,195]], '#f3f4cc');
  } else if (state === 'tear') {
    polygon(context, [[281,156],[300,112],[405,99],[437,140],[403,137],[387,151],[359,144],[345,168],[314,151]], '#9b513c');
  } else {
    polygon(context, [[258,102],[426,79],[426,57 - strain],[257,79 - strain]], '#f8f4d7');
  }
  context.save();
  context.transform(1, -.15, 0, 1, 0, 0);
  context.fillStyle = '#224838';
  context.font = '900 54px system-ui, sans-serif';
  context.fillText('우유', 311, 321);
  context.font = '800 14px system-ui, sans-serif';
  context.fillText('학교 급식용', 313, 347);
  context.restore();
  if (state === 'clean' || state === 'tear') {
    const color = state === 'clean' ? '#588444' : '#bd553d';
    for (const [x, y] of [[178, 176], [526, 176], [550, 122]]) {
      polygon(context, [[x - 11,y],[x - 2,y - 3],[x,y - 13],[x + 3,y - 3],[x + 12,y],[x + 3,y + 3],[x,y + 11],[x - 2,y + 3]], color, null);
    }
  }
  context.restore();
}

function paint() {
  carton.clearRect(0, 0, 720, 432);
  drawCarton(carton, phase, folds, force);
}

function showForce(value) {
  force = value;
  byId('needle').style.left = value + '%';
  byId('power').value = Math.round(value) + '%';
  paint();
}

function updateSound() {
  byId('sound').textContent = muted ? '소리 꺼짐' : '소리 켜짐';
  byId('sound').setAttribute('aria-pressed', String(muted));
}

function updateRound() {
  const round = rounds[index];
  const other = round.first === 'left' ? 'right' : 'left';
  byId('round').textContent = (index + 1) + ' / ' + rounds.length + ' 라운드';
  byId('pack').textContent = round.name;
  byId('best').textContent = best ? '최고 ' + best + '점' : '최고 기록 없음';
  byId('dots').replaceChildren(...rounds.map((_, position) => {
    const dot = document.createElement('i');
    dot.className = position < index ? 'done' : position === index ? 'current' : '';
    return dot;
  }));
  byId('target').style.left = round.min + '%';
  byId('target').style.width = (round.max - round.min) + '%';
  instruction.textContent = labels[round.first] + ' → ' + labels[other] + ' 순서로 날개를 펼치세요.';
  for (const [side, button] of Object.entries(buttons)) {
    button.disabled = false;
    button.classList.toggle('preferred', side === round.first);
  }
  pull.hidden = false;
  pull.disabled = true;
  next.hidden = true;
  showForce(0);
}

function resetRound() {
  folds = [];
  faults = 0;
  attempt = null;
  phase = 'fold';
  updateRound();
}

function fold(side) {
  if (phase !== 'fold' || folds.includes(side)) return;
  const correct = folds.length > 0 || side === rounds[index].first;
  if (!correct) {
    faults = Math.min(5, faults + 1);
    instruction.textContent = labels[rounds[index].first] + ' 날개부터 벌려야 해요. 구김 −5점';
    sound('wrong');
    return;
  }
  folds.push(side);
  buttons[side].disabled = true;
  buttons[side].classList.remove('preferred');
  sound('fold');
  if (folds.length === 2) {
    phase = 'ready';
    pull.disabled = false;
    const round = rounds[index];
    instruction.textContent = '버튼을 누르고 초록 구간(' + round.min + '–' + round.max + '%)에서 떼세요.';
    pull.focus({ preventScroll: true });
  } else {
    const remaining = side === 'left' ? 'right' : 'left';
    instruction.textContent = '이제 ' + labels[remaining] + ' 날개를 벌리세요.';
    buttons[remaining].classList.add('preferred');
    buttons[remaining].focus({ preventScroll: true });
  }
  paint();
}

function calculateForce(now) {
  return Math.min(100, Math.max(0, (now - attempt.start) * 100 / rounds[index].climb));
}

function animate(now) {
  if (!attempt) return;
  showForce(calculateForce(now));
  if (force < 100) frame = requestAnimationFrame(animate);
}

function begin(source, id) {
  if (phase !== 'ready' || attempt) return false;
  attempt = { source, id, start: performance.now() };
  pull.classList.add('holding');
  sound('hold');
  frame = requestAnimationFrame(animate);
  return true;
}

function resetHold() {
  cancelAnimationFrame(frame);
  attempt = null;
  pull.classList.remove('holding');
}

function cancelHold() {
  if (!attempt) return;
  resetHold();
  showForce(0);
}

function release(source, id) {
  if (!attempt || attempt.source !== source || attempt.id !== id) return;
  const value = calculateForce(performance.now());
  resetHold();
  const round = rounds[index];
  const middle = (round.min + round.max) / 2;
  let score;
  let label;
  if (value < round.min) {
    phase = 'weak';
    score = 25 + 39 * value / round.min;
    label = '힘 부족 · 주둥이가 덜 열렸어요.';
  } else if (value > round.max) {
    phase = 'tear';
    score = 60 * (100 - value) / (100 - round.max);
    label = '뜯김 · 힘이 너무 셌어요.';
  } else {
    phase = 'clean';
    score = 100 - 14 * Math.abs(value - middle) / ((round.max - round.min) / 2);
    label = '깔끔 · 주둥이가 열렸어요!';
  }
  score = Math.max(0, Math.round(score) - faults * 5);
  scores.push({ score, phase, name: round.name });
  instruction.textContent = label + ' ' + score + '점';
  sound(phase);
  showForce(value);
  pull.hidden = true;
  next.textContent = index === rounds.length - 1 ? '결과 보기' : '다음 우유갑';
  next.hidden = false;
  next.focus({ preventScroll: true });
}

function showResults() {
  const average = Math.round(scores.reduce((sum, item) => sum + item.score, 0) / rounds.length);
  const clean = scores.filter(item => item.phase === 'clean').length;
  const record = average > best;
  if (record) best = average;
  const saved = record && storeSetting(storageKey, average);
  byId('play').hidden = true;
  byId('result').hidden = false;
  byId('resultTitle').textContent = clean === 5 ? '우유갑 개봉 장인' : clean >= 3 ? '믿고 맡기는 우유 당번' : '오늘도 우유 당번';
  byId('average').textContent = average + '점';
  byId('resultNote').textContent = '깔끔하게 연 우유갑 ' + clean + ' / 5개' + (saved ? ' · 최고 기록 갱신' : record ? ' · 이번 플레이 최고 기록' : '');
  byId('details').replaceChildren(...scores.map(({ name, score }) => {
    const row = document.createElement('li');
    const title = document.createElement('span');
    const points = document.createElement('strong');
    title.textContent = name;
    points.textContent = score + '점';
    row.append(title, points);
    return row;
  }));
  byId('resultTitle').focus({ preventScroll: true });
}

function saveCertificate() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext('2d');
  context.fillStyle = '#f7f2df';
  context.fillRect(0, 0, 1080, 1350);
  context.fillStyle = '#fffdf3';
  context.fillRect(54, 54, 972, 1242);
  context.strokeStyle = '#264a3c';
  context.lineWidth = 5;
  context.strokeRect(54, 54, 972, 1242);
  context.fillStyle = '#d7e9ce';
  context.fillRect(80, 275, 920, 569);
  context.save();
  context.translate(93, 278);
  context.scale(1.24, 1.24);
  drawCarton(context, 'clean', ['left', 'right']);
  context.restore();
  context.textAlign = 'center';
  context.fillStyle = '#17382e';
  context.font = '800 29px system-ui, sans-serif';
  context.fillText('급식 우유갑 한 번에 열기', 540, 134);
  context.font = '900 75px system-ui, sans-serif';
  context.fillText('우유갑 개봉 인증서', 540, 227);
  context.font = '900 120px system-ui, sans-serif';
  context.fillText(byId('average').textContent, 540, 990);
  context.font = '850 46px system-ui, sans-serif';
  context.fillText(byId('resultTitle').textContent, 540, 1065);
  context.font = '700 28px system-ui, sans-serif';
  context.fillText(byId('resultNote').textContent, 540, 1125);
  context.font = '700 24px system-ui, sans-serif';
  context.fillText(scores.map((item, i) => (i + 1) + 'R  ' + item.score + '점').join('     /     '), 540, 1220);
  canvas.toBlob(blob => {
    if (!blob) {
      byId('downloadStatus').textContent = '이미지를 만들지 못했어요. 다시 시도해 주세요.';
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '우유갑 개봉 인증서.png';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    byId('downloadStatus').textContent = 'PNG 다운로드를 시작했어요.';
  }, 'image/png');
}

for (const [side, button] of Object.entries(buttons)) button.addEventListener('click', () => fold(side));
pull.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !event.isPrimary || !begin('pointer', event.pointerId)) return;
  event.preventDefault();
  pull.setPointerCapture(event.pointerId);
});
pull.addEventListener('pointerup', event => release('pointer', event.pointerId));
pull.addEventListener('pointercancel', event => {
  if (attempt?.source === 'pointer' && attempt.id === event.pointerId) cancelHold();
});
pull.addEventListener('lostpointercapture', event => {
  if (attempt?.source === 'pointer' && attempt.id === event.pointerId) cancelHold();
});
pull.addEventListener('contextmenu', event => event.preventDefault());
window.addEventListener('keydown', event => {
  if (byId('play').hidden || event.altKey || event.ctrlKey || event.metaKey) return;
  if (phase === 'fold' && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
    event.preventDefault();
    if (!event.repeat) fold(event.key === 'ArrowLeft' ? 'left' : 'right');
  }
  if ((phase === 'ready' || attempt?.source === 'key') &&
      (event.code === 'Space' || (event.key === 'Enter' && event.target === pull)) &&
      (event.target === pull || event.target === document.body)) {
    event.preventDefault();
    if (!event.repeat) begin('key', event.code);
  }
});
window.addEventListener('keyup', event => {
  if (attempt?.source !== 'key' || attempt.id !== event.code) return;
  event.preventDefault();
  release('key', event.code);
});
window.addEventListener('blur', cancelHold);
document.addEventListener('visibilitychange', () => { if (document.hidden) cancelHold(); });
next.addEventListener('click', () => {
  if (index === rounds.length - 1) showResults();
  else {
    index++;
    resetRound();
    buttons[rounds[index].first].focus({ preventScroll: true });
  }
});

function startGame() {
  index = 0;
  scores = [];
  byId('play').hidden = false;
  byId('result').hidden = true;
  byId('downloadStatus').textContent = '';
  resetRound();
}

byId('again').addEventListener('click', () => {
  startGame();
  buttons[rounds[index].first].focus({ preventScroll: true });
});
byId('save').addEventListener('click', saveCertificate);
byId('sound').addEventListener('click', () => {
  muted = !muted;
  storeSetting('milk-carton.muted', muted);
  updateSound();
  if (!muted) sound('fold');
});
updateSound();
startGame();
