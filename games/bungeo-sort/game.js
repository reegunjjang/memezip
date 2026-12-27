'use strict';

const $ = (selector) => document.querySelector(selector);
const intro = $('#intro');
const play = $('#play');
const results = $('#results');
const belt = $('#belt');
const hitBox = $('.hit-box');
const filling = $('#filling');
const feedback = $('#feedback');
const soundButton = $('#sound');
const downloadButton = $('#download');
const teamChoice = document.querySelectorAll('input[name="team"]');
const activeCanvas = $('#fish');
const nextCanvas = $('#next-fish');
const matchLength = 30000;
const actions = { ArrowLeft: 'bean', ArrowRight: 'cream', ArrowDown: 'burnt' };
const teamNames = { head: '머리파', tail: '꼬리파' };
const storePrefix = 'bungeo-sort.v1.';
const formatter = new Intl.NumberFormat('ko-KR');

function read(key) {
  try { return localStorage.getItem(storePrefix + key); } catch { return null; }
}

function write(key, value) {
  try { localStorage.setItem(storePrefix + key, String(value)); } catch { /* Play stays available. */ }
}

let team = read('team') === 'tail' ? 'tail' : 'head';
let best = Math.max(0, Number(read('best')) || 0);
let muted = read('mute') === '1';
let audioContext;
let round;
let frameId;
let startGesture;
let result;

function refreshBest() {
  document.querySelectorAll('[data-best]').forEach((label) => {
    label.textContent = formatter.format(best);
  });
}

function refreshSound() {
  soundButton.textContent = muted ? '소리 켜기' : '소리 끄기';
  soundButton.setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
  soundButton.setAttribute('aria-pressed', String(muted));
}

function unlockSound() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context || muted) return;
  try {
    audioContext ||= new Context();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  } catch { /* Audio is optional. */ }
}

function tone(frequency, duration, wave, volume, endFrequency = frequency) {
  if (muted || audioContext?.state !== 'running') return;
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, now);
  oscillator.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
  gain.gain.setValueAtTime(.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + .009);
  gain.gain.exponentialRampToValueAtTime(.001, now + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + duration);
}

function show(section) {
  for (const panel of [intro, play, results]) panel.hidden = panel !== section;
}

function chooseNext() {
  const sample = Math.random();
  const burntBias = round.current === 'burnt' ? .09 : .24;
  if (sample < burntBias) return 'burnt';
  return sample < (1 + burntBias) / 2 ? 'bean' : 'cream';
}

function paintFish(canvas, kind, direction) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  FishArt.draw(ctx, canvas.width / 2, canvas.height / 2, canvas.width * .97, kind, direction * .08, team === 'tail');
}

function updateStats() {
  $('#score').textContent = formatter.format(round.score);
  $('#combo').textContent = '×' + round.combo;
}

function present(now) {
  round.current = round.next;
  round.index++;
  round.next = round.index === 1 ? 'cream' : round.index === 2 ? 'burnt' : chooseNext();
  round.itemDuration = Math.max(660, 1660 - (now - round.start) / 30);
  round.itemEnd = now + round.itemDuration;
  const kind = FishArt.kinds[round.current];
  filling.textContent = kind.name;
  filling.className = kind.tone;
  paintFish(activeCanvas, round.current, round.index % 2 ? 1 : -1);
  paintFish(nextCanvas, round.next, -1);
  hitBox.classList.remove('pop');
  void hitBox.offsetWidth;
  hitBox.classList.add('pop');
}

function flag(message, error = false) {
  feedback.textContent = message;
  feedback.classList.toggle('error', error);
}

function miss(now, message) {
  round.combo = 0;
  round.misses++;
  flag(message, true);
  tone(155, .15, 'triangle', .08, 69);
  updateStats();
  present(now);
}

function sort(kind) {
  if (!round) return;
  const now = performance.now();
  if (now >= round.end) {
    finish(now);
    return;
  }
  if (now >= round.itemEnd) {
    miss(now, '늦었어요!');
    return;
  }
  if (kind !== round.current) {
    miss(now, '통을 잘못 골랐어요!');
    return;
  }
  const quick = now <= round.itemEnd - round.itemDuration * .48;
  round.correct++;
  round.combo++;
  round.maxCombo = Math.max(round.maxCombo, round.combo);
  const points = 100 + Math.min(100, (round.combo - 1) * 10) + (quick ? 30 : 0);
  round.score += points;
  flag((quick ? '빠른 분류! +' : '분류 성공 +') + points);
  const frequency = (kind === 'bean' ? 280 : kind === 'cream' ? 410 : 220) + Math.min(8, round.combo) * 12;
  tone(frequency, .1, 'sine', .12, frequency * 1.4);
  updateStats();
  present(now);
}

function tick(now) {
  if (!round) return;
  if (now >= round.end) {
    finish(now);
    return;
  }
  if (now >= round.itemEnd) miss(now, '늦었어요!');
  const left = round.end - now;
  $('#time').textContent = (Math.ceil(left / 100) / 10).toFixed(1);
  $('#shift-meter').style.transform = 'scaleX(' + Math.min(1, left / matchLength) + ')';
  $('#beat-meter').style.transform = 'scaleX(' + Math.min(1, (round.itemEnd - now) / round.itemDuration) + ')';
  frameId = requestAnimationFrame(tick);
}

function start() {
  if (round) return;
  unlockSound();
  const now = performance.now();
  round = { start: now, end: now + matchLength, next: 'bean', index: 0, score: 0, correct: 0, misses: 0, combo: 0, maxCombo: 0 };
  flag('팥은 왼쪽!');
  updateStats();
  show(play);
  present(now);
  tick(now);
  belt.focus({ preventScroll: true });
}

function finish(now) {
  cancelAnimationFrame(frameId);
  if (now >= round.itemEnd && round.itemEnd < round.end) round.misses++;
  const { score, correct, misses, maxCombo } = round;
  const newBest = score > best;
  if (newBest) {
    best = score;
    write('best', best);
  }
  const rank = score >= 8500 ? '포장마차 달인' : score >= 4000 ? '철판 숙련공' : score >= 1700 ? '봉투 담당' : '첫 출근';
  result = {
    team, teamName: teamNames[team], rank, scoreLabel: formatter.format(score),
    correct, combo: maxCombo, accuracy: Math.round(correct / Math.max(1, correct + misses) * 100),
    best: formatter.format(best)
  };
  round = undefined;
  startGesture = undefined;
  refreshBest();
  $('#result-team').textContent = result.teamName;
  $('#result-score').textContent = result.scoreLabel + '점';
  $('#result-tag').textContent = rank + (newBest ? ' · 새 최고 기록!' : '');
  $('#result-correct').textContent = correct + '개';
  $('#result-combo').textContent = maxCombo + '콤보';
  $('#result-accuracy').textContent = result.accuracy + '%';
  $('#save-status').hidden = true;
  tone(205, .23, 'triangle', .1, 470);
  show(results);
  $('#result-title').focus({ preventScroll: true });
}

function saveCertificate() {
  if (!result || downloadButton.disabled) return;
  const status = $('#save-status');
  downloadButton.disabled = true;
  status.hidden = false;
  status.textContent = '이미지를 만드는 중…';
  FishArt.certificate(result).toBlob((blob) => {
    downloadButton.disabled = false;
    if (!blob) {
      status.textContent = '이미지를 만들 수 없어요. 다시 눌러 주세요.';
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bungeoppang-certificate.png';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    status.textContent = 'PNG 저장을 요청했어요.';
  }, 'image/png');
}

function handleKey(event) {
  if (!round || !(event.key in actions) || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  if (!event.repeat) sort(actions[event.key]);
}

belt.addEventListener('pointerdown', (event) => {
  if (!round || !event.isPrimary || event.button !== 0) return;
  startGesture = { x: event.clientX, y: event.clientY, id: event.pointerId };
  belt.setPointerCapture(event.pointerId);
});

belt.addEventListener('pointerup', (event) => {
  if (startGesture?.id !== event.pointerId) return;
  const dx = event.clientX - startGesture.x;
  const dy = event.clientY - startGesture.y;
  startGesture = undefined;
  if (Math.abs(dx) >= 28 && Math.abs(dx) >= Math.abs(dy)) sort(dx < 0 ? 'bean' : 'cream');
  else if (dy >= 28) sort('burnt');
});

belt.addEventListener('lostpointercapture', () => { startGesture = undefined; });
window.addEventListener('keydown', handleKey);
document.querySelectorAll('[data-sort]').forEach((button) => {
  button.addEventListener('click', () => sort(button.dataset.sort));
});

teamChoice.forEach((radio) => {
  radio.checked = radio.value === team;
  radio.addEventListener('change', () => {
    team = radio.value;
    write('team', team);
    FishArt.hero($('#hero'), team === 'tail');
  });
});

soundButton.addEventListener('click', () => {
  muted = !muted;
  write('mute', muted ? '1' : '0');
  refreshSound();
  unlockSound();
});

$('#start').addEventListener('click', start);
$('#retry').addEventListener('click', start);
$('#back').addEventListener('click', () => {
  show(intro);
  document.querySelector('input[name="team"]:checked').focus();
});
downloadButton.addEventListener('click', saveCertificate);
refreshSound();
refreshBest();
FishArt.hero($('#hero'), team === 'tail');
