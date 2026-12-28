'use strict';

const $ = (id) => document.getElementById(id);
const optionButtons = [...$('choices').querySelectorAll('button')];
const storageKey = 'k-proverb-quiz.v1';
const format = new Intl.NumberFormat('ko-KR');
const roundLength = 60_000;
let record = { score: 0, combo: 0 };
let muted = false;
let audioContext;
let round;
let animation;
let advanceTimer;

function mergeRecord(saved) {
  if (Number.isSafeInteger(saved?.score) && saved.score >= 0) {
    record.score = Math.max(record.score, saved.score);
  }
  if (Number.isSafeInteger(saved?.combo) && saved.combo >= 0) {
    record.combo = Math.max(record.combo, saved.combo);
  }
}

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  mergeRecord(saved);
  muted = saved?.muted === true;
} catch {
  // Storage can be unavailable when opening a local file or using private browsing.
}

function saveRecord() {
  try {
    mergeRecord(JSON.parse(localStorage.getItem(storageKey)));
    localStorage.setItem(storageKey, JSON.stringify({ ...record, muted }));
  } catch {
    // The current session still keeps the best score and combo in memory.
  }
}

window.addEventListener('storage', (event) => {
  if (event.key !== storageKey || !event.newValue) return;
  try {
    mergeRecord(JSON.parse(event.newValue));
    $('intro-record').textContent = recordText();
    $('final-record').textContent = recordText();
  } catch {
    // Ignore a malformed value written by another page.
  }
});

function updateSoundButton() {
  $('sound').textContent = muted ? '소리 꺼짐' : '소리 켜짐';
  $('sound').setAttribute('aria-pressed', String(muted));
}

function enableAudio() {
  if (muted) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    audioContext ??= new Audio();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  } catch {
    // The quiz is playable when audio is unavailable.
  }
}

function playEffect(kind) {
  if (muted || audioContext?.state !== 'running') return;
  const tones = { correct: [660, 880], wrong: [227, 170], finish: [523, 659, 784] };
  tones[kind].forEach((frequency, index) => {
    const time = audioContext.currentTime + index * .075;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = kind === 'wrong' ? 'triangle' : 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.001, time);
    gain.gain.exponentialRampToValueAtTime(.15, time + .012);
    gain.gain.exponentialRampToValueAtTime(.001, time + .17);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(time);
    oscillator.stop(time + .18);
  });
}

function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function recordText() {
  return `최고 점수 ${format.format(record.score)}점 · 최고 콤보 ${format.format(record.combo)}`;
}

function showScreen(id) {
  for (const screen of ['intro', 'play', 'result']) $(screen).hidden = screen !== id;
}

function updateHud() {
  $('score').textContent = format.format(round.score);
  $('combo').textContent = format.format(round.combo);
}

function updateClock(now) {
  const remaining = Math.max(0, round.deadline - now);
  const seconds = Math.ceil(remaining / 1000);
  if (seconds !== round.seconds) {
    $('time').firstChild.nodeValue = String(seconds);
    round.seconds = seconds;
  }
  $('meter-fill').style.transform = `scaleX(${remaining / roundLength})`;
  if (remaining > 0) {
    animation = requestAnimationFrame(updateClock);
  } else if (!round.locked) {
    finish();
  }
}

function nextQuestion(moveFocus) {
  if (performance.now() >= round.deadline || !round.deck.length) {
    finish();
    return;
  }
  const [front, ending, meaning] = round.deck.pop();
  const distractors = new Set();
  for (const [, candidate] of shuffled(proverbs)) {
    if (candidate !== ending) distractors.add(candidate);
    if (distractors.size === 3) break;
  }
  const answers = shuffled([ending, ...distractors]);
  round.answer = answers.indexOf(ending);
  round.meaning = meaning;
  round.locked = false;
  const previous = $('feedback').firstElementChild;
  if (previous) previous.prepend('이전 문제 · ');
  $('question-number').textContent = `${round.answered + 1}번째 속담`;
  $('prompt').textContent = front;
  optionButtons.forEach((button, index) => {
    button.lastElementChild.textContent = answers[index];
    button.className = '';
    button.removeAttribute('aria-disabled');
  });
  if (moveFocus) $('prompt').focus({ preventScroll: true });
}

function start() {
  enableAudio();
  cancelAnimationFrame(animation);
  clearTimeout(advanceTimer);
  round = {
    deck: shuffled(proverbs), score: 0, combo: 0, bestCombo: 0, answered: 0,
    correct: 0, deadline: performance.now() + roundLength, active: true
  };
  $('feedback').textContent = '';
  $('feedback').className = 'feedback';
  $('save-status').textContent = '';
  showScreen('play');
  updateHud();
  nextQuestion(true);
  updateClock(performance.now());
}

function answer(index) {
  if (!round?.active || round.locked) return;
  if (performance.now() >= round.deadline) {
    finish();
    return;
  }
  round.locked = true;
  round.answered++;
  const correct = index === round.answer;
  let message;
  if (correct) {
    round.correct++;
    round.combo++;
    round.bestCombo = Math.max(round.bestCombo, round.combo);
    const points = 100 + Math.min(round.combo - 1, 5) * 20;
    round.score += points;
    message = `정답! +${points}점`;
    if (round.score > record.score || round.bestCombo > record.combo) {
      record.score = Math.max(record.score, round.score);
      record.combo = Math.max(record.combo, round.bestCombo);
      saveRecord();
    }
  } else {
    round.combo = 0;
    message = `정답은 ‘${optionButtons[round.answer].lastElementChild.textContent}’`;
  }
  updateHud();
  playEffect(correct ? 'correct' : 'wrong');
  for (const button of optionButtons) button.setAttribute('aria-disabled', 'true');
  optionButtons[round.answer].className = 'correct';
  if (!correct) optionButtons[index].className = 'wrong';
  const heading = document.createElement('strong');
  heading.textContent = message;
  $('feedback').className = correct ? 'feedback' : 'feedback wrong';
  $('feedback').replaceChildren(heading, round.meaning);
  const moveFocus = optionButtons.includes(document.activeElement);
  advanceTimer = setTimeout(() => nextQuestion(moveFocus), correct ? 720 : 1050);
}

function finish() {
  if (!round?.active) return;
  round.active = false;
  cancelAnimationFrame(animation);
  clearTimeout(advanceTimer);
  $('result-why').textContent = round.deck.length ? '시간 종료' : '모든 속담 완료';
  $('final-score').textContent = format.format(round.score);
  $('accuracy').textContent = `${round.correct} / ${round.answered}`;
  $('final-combo').textContent = String(round.bestCombo);
  $('final-record').textContent = recordText();
  showScreen('result');
  $('result-title').focus({ preventScroll: true });
  playEffect('finish');
}

function makeCertificate() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  const ink = '#16302d';
  const coral = '#a52d23';
  const paper = '#f9f3e5';
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.strokeRect(35, 35, 1010, 1280);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(51, 51, 978, 1248);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  function label(value, x, y, size, color = ink, weight = 800) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px system-ui, "Noto Sans CJK KR", sans-serif`;
    ctx.fillText(value, x, y, 900);
  }

  label('K-속담 뒷구절 60초 스피드 퀴즈', 540, 159, 36, coral);
  label('속담 박사 상장', 540, 326, 108);
  label('60초 동안 맞힌 우리 속담의 기록', 540, 445, 37, ink, 500);
  ctx.fillStyle = ink;
  ctx.fillRect(128, 525, 824, 2);
  label('이번 점수', 540, 610, 34);
  label(`${format.format(round.score)}점`, 540, 725, 125, coral);
  label(`정답 ${round.correct} / ${round.answered}`, 334, 893, 43);
  label(`최고 콤보 ${round.bestCombo}`, 746, 893, 43);
  ctx.fillStyle = ink;
  ctx.fillRect(128, 975, 824, 2);
  label(new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long' }).format(new Date()), 380, 1136, 35, ink, 500);

  ctx.save();
  ctx.translate(827, 1132);
  ctx.rotate(.12);
  ctx.strokeStyle = coral;
  ctx.lineWidth = 5;
  for (const radius of [80, 69]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  label('속담', 0, -22, 37, coral);
  label('박사', 0, 23, 37, coral);
  ctx.restore();
  return canvas;
}

function saveCertificate() {
  try {
    const link = document.createElement('a');
    link.download = 'k-proverb-certificate.png';
    link.href = makeCertificate().toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();
    $('save-status').textContent = '상장 PNG 다운로드를 요청했어요.';
  } catch {
    $('save-status').textContent = '상장을 저장하지 못했어요. 다시 눌러 주세요.';
  }
}

$('intro-record').textContent = recordText();
updateSoundButton();
$('sound').addEventListener('click', () => {
  muted = !muted;
  updateSoundButton();
  saveRecord();
  enableAudio();
});
$('start').addEventListener('click', start);
$('retry').addEventListener('click', start);
$('save').addEventListener('click', saveCertificate);
optionButtons.forEach((button, index) => button.addEventListener('click', () => answer(index)));
document.addEventListener('keydown', (event) => {
  if (!round?.active || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const index = ['1', '2', '3', '4'].indexOf(event.key);
  if (index !== -1) {
    event.preventDefault();
    answer(index);
  }
});
