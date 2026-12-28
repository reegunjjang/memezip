'use strict';

const $ = (id) => document.getElementById(id);
const pairs = [
  ['먺', '먿'], ['닭', '닮'], ['빵', '뺭'], ['닮', '닯'], ['뭉', '몽'],
  ['쌀', '쌓'], ['쫌', '쫑'], ['뻘', '뼐'], ['뿔', '뿜'],
  ['곰', '곱'], ['끼', '깨'], ['몹', '뭅'], ['귤', '균'], ['웁', '윱'],
  ['풍', '퐁'], ['혹', '흑'], ['똑', '또'],
  ['쩔', '쫄'], ['뺨', '뺩'], ['풀', '푼'], ['붐', '붑'], ['휠', '휜'],
  ['핥', '핡'], ['읽', '읾'], ['삶', '삵'], ['앎', '앍'], ['앉', '않'],
  ['십', '싶'], ['퉁', '퐁'], ['꿍', '뀽'], ['룽', '둥'], ['푹', '푼'],
  ['삘', '삠'], ['솥', '숱'], ['셋', '샛'], ['툴', '톨'], ['끓', '끊'],
  ['앓', '앉'], ['왁', '왈'], ['휙', '획'], ['훔', '훕'], ['굴', '곯'],
  ['흙', '흝'], ['낡', '낢'], ['핥', '핣'], ['곶', '꽃'], ['땡', '땜'],
  ['숲', '숟'], ['쑥', '쓱'], ['뀌', '꾸'], ['롱', '룽']
];

const board = $('board');
const time = $('time');
const fill = $('fill');
const feedback = $('feedback');
const storageKey = 'spot-diff-han.v1';
const emptyRecord = { cleared: 0, average: null };
let personalBest = emptyRecord;
let muted = false;
let audioContext;
let run;
let current;
let frame;
let transition;
let lastPair = -1;

function betterRecord(candidate, baseline) {
  if (!Number.isSafeInteger(candidate?.cleared) || candidate.cleared < 1 ||
      !Number.isFinite(candidate.average) || candidate.average < 0) return false;
  return candidate.cleared > baseline.cleared ||
    (candidate.cleared === baseline.cleared && candidate.average < baseline.average);
}

function readSettings() {
  try {
    return JSON.parse(localStorage.getItem(storageKey));
  } catch {
    return null;
  }
}

function syncBest(candidate) {
  if (betterRecord(candidate, personalBest)) {
    personalBest = { cleared: candidate.cleared, average: candidate.average };
  }
}

const saved = readSettings();
syncBest(saved);
muted = saved?.muted === true;

function storeSettings() {
  syncBest(readSettings());
  try {
    localStorage.setItem(storageKey, JSON.stringify({ ...personalBest, muted }));
  } catch {
    // The best run is still available until the page is closed.
  }
}

function reaction(ms) {
  return ms === null ? '—' : `${(ms / 1000).toFixed(2)}초`;
}

function updateRecords() {
  const text = personalBest.cleared
    ? `최고 ${personalBest.cleared}라운드 · 해당 기록 평균 ${reaction(personalBest.average)}`
    : '최고 기록이 여기에 표시돼요.';
  $('intro-record').textContent = text;
  $('result-record').textContent = text;
}

window.addEventListener('storage', (event) => {
  if (event.key !== storageKey) return;
  syncBest(readSettings());
  updateRecords();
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
    // Input and feedback continue when audio is unavailable.
  }
}

function playEffect(success) {
  if (muted || audioContext?.state !== 'running') return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const now = audioContext.currentTime;
  oscillator.type = success ? 'sine' : 'triangle';
  oscillator.frequency.setValueAtTime(success ? 580 : 240, now);
  oscillator.frequency.exponentialRampToValueAtTime(success ? 970 : 105, now + .11);
  gain.gain.setValueAtTime(.001, now);
  gain.gain.exponentialRampToValueAtTime(.15, now + .012);
  gain.gain.exponentialRampToValueAtTime(.001, now + .16);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + .17);
}

function show(id) {
  for (const section of ['intro', 'play', 'result']) $(section).hidden = section !== id;
}

function setTime(remaining, limit) {
  const label = reaction(remaining);
  if (time.textContent !== label) time.textContent = label;
  fill.style.transform = `scaleX(${remaining / limit})`;
  const urgent = remaining <= Math.min(800, limit * .45);
  time.classList.toggle('urgent', urgent);
  fill.classList.toggle('urgent', urgent);
}

function renderClock(now) {
  if (current.phase !== 'playing') return;
  const remaining = Math.max(0, current.started + current.limit - now);
  setTime(remaining, current.limit);
  if (remaining === 0) endRound('timeout');
  else frame = requestAnimationFrame(renderClock);
}

function beginRound(focusIndex = -1) {
  const number = run.cleared + 1;
  const size = Math.min(9, 3 + Math.floor((number - 1) / 2));
  const limit = Math.max(500, 3650 - 210 * (number - 1));
  const available = lastPair === -1 ? pairs.length : pairs.length - 1;
  let pairIndex = Math.floor(Math.random() * available);
  if (lastPair >= 0 && pairIndex >= lastPair) pairIndex++;
  lastPair = pairIndex;
  const pair = pairs[pairIndex];
  const variant = Math.random() < .5 ? 0 : 1;
  const common = pair[variant];
  const odd = pair[1 - variant];
  const target = Math.floor(Math.random() * size ** 2);
  const selected = Math.max(0, Math.min(focusIndex, size ** 2 - 1));

  current = { size, limit, target, common, odd, selected, phase: 'ready' };
  $('round-number').textContent = String(number);
  $('size').textContent = `${size} × ${size}`;
  board.style.setProperty('--size', size);
  feedback.className = 'feedback';
  feedback.textContent = '다른 글자 하나를 고르세요.';
  setTime(limit, limit);

  const fragment = document.createDocumentFragment();
  for (let index = 0; index < size ** 2; index++) {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'cell';
    cell.dataset.index = index;
    cell.tabIndex = index === selected ? 0 : -1;
    cell.textContent = index === target ? odd : common;
    fragment.append(cell);
  }
  board.replaceChildren(fragment);
  if (focusIndex !== -1) board.children[selected].focus({ preventScroll: true });
  frame = requestAnimationFrame(() => {
    current.started = performance.now();
    current.phase = 'playing';
    renderClock(current.started);
  });
}

function start(event) {
  enableAudio();
  clearTimeout(transition);
  cancelAnimationFrame(frame);
  run = { cleared: 0, total: 0 };
  $('save-status').textContent = '';
  show('play');
  beginRound(event.detail === 0 ? 0 : -1);
}

function endRound(reason, index = -1) {
  current.phase = 'resolved';
  cancelAnimationFrame(frame);
  for (const cell of board.children) cell.setAttribute('aria-disabled', 'true');
  board.children[current.target].classList.add('hit');
  if (reason === 'wrong') board.children[index].classList.add('miss');
  if (reason === 'timeout') setTime(0, current.limit);
  feedback.className = 'feedback bad';
  feedback.textContent = reason === 'timeout' ? '시간 초과' : '다른 칸이에요.';
  playEffect(false);
  transition = setTimeout(() => showResult(reason), 620);
}

function selectCell(index) {
  if (current?.phase !== 'playing') return;
  const elapsed = performance.now() - current.started;
  if (elapsed >= current.limit) {
    endRound('timeout');
    return;
  }
  if (index !== current.target) {
    endRound('wrong', index);
    return;
  }
  current.phase = 'resolved';
  cancelAnimationFrame(frame);
  setTime(current.limit - elapsed, current.limit);
  board.children[index].classList.add('hit');
  for (const cell of board.children) cell.setAttribute('aria-disabled', 'true');
  feedback.className = 'feedback good';
  feedback.textContent = `정답 · ${reaction(elapsed)}`;
  playEffect(true);

  run.cleared++;
  run.total += elapsed;
  const candidate = { cleared: run.cleared, average: run.total / run.cleared };
  if (betterRecord(candidate, personalBest)) {
    syncBest(candidate);
    storeSettings();
  }
  transition = setTimeout(() => {
    const focusIndex = board.contains(document.activeElement) ? index : -1;
    beginRound(focusIndex);
  }, 350);
}

function showResult(reason) {
  $('outcome').textContent = `${run.cleared + 1}라운드 · ${reason === 'timeout' ? '시간 초과' : '오답'}`;
  $('cleared').textContent = `${run.cleared}회`;
  $('average').textContent = reaction(run.cleared ? run.total / run.cleared : null);
  $('review').textContent = `마지막 격자에서 ‘${current.common}’ 사이에 숨은 글자는 ‘${current.odd}’였어요.`;
  updateRecords();
  show('result');
  $('result-title').focus({ preventScroll: true });
}

function drawCertificate() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  const navy = '#13152a';
  const panel = '#1c2039';
  const accent = '#dcff83';
  const white = '#faf7ff';
  const pale = '#c5c8e2';
  const baseline = '#505675';

  function label(value, x, y, size, color, weight = 850) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px system-ui, "Noto Sans CJK KR", sans-serif`;
    ctx.fillText(value, x, y, 930);
  }

  ctx.fillStyle = navy;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.strokeStyle = '#222641';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x < 1080; x += 36) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1350);
  }
  for (let y = 0; y < 1350; y += 36) {
    ctx.moveTo(0, y);
    ctx.lineTo(1080, y);
  }
  ctx.stroke();
  ctx.fillStyle = panel;
  ctx.fillRect(54, 54, 972, 1242);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(54, 54, 972, 1242);
  ctx.strokeStyle = baseline;
  ctx.lineWidth = 1;
  ctx.strokeRect(70, 70, 940, 1210);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  label('0.5초 매의 눈 챌린지', 540, 164, 40, accent);
  label('매의 눈 시력 인증서', 540, 292, 85, white);
  label('다른 글자 1개 찾기', 540, 380, 36, pale, 650);
  ctx.fillStyle = baseline;
  ctx.fillRect(132, 459, 816, 2);
  label('돌파 라운드', 320, 535, 35, pale, 650);
  label('평균 반응속도', 760, 535, 35, pale, 650);
  label(`${run.cleared}회`, 320, 635, 93, accent);
  label(reaction(run.cleared ? run.total / run.cleared : null), 760, 635, 82, accent);
  ctx.fillStyle = baseline;
  ctx.fillRect(132, 722, 816, 2);

  const oddCell = (Math.floor(current.target / current.size) % 3) * 3 + (current.target % current.size) % 3;
  for (let index = 0; index < 9; index++) {
    const x = 540 + (index % 3 - 1) * 97;
    const y = 936 + (Math.floor(index / 3) - 1) * 97;
    const odd = index === oddCell;
    ctx.fillStyle = odd ? accent : '#282d4b';
    ctx.fillRect(x - 42, y - 42, 84, 84);
    label(odd ? current.odd : current.common, x, y, 49, odd ? navy : white);
  }
  label(new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long' }).format(new Date()), 540, 1174, 30, pale, 650);
  return canvas;
}

function saveCertificate() {
  try {
    const link = document.createElement('a');
    link.download = 'spot-diff-han-certificate.png';
    link.href = drawCertificate().toDataURL('image/png');
    document.body.append(link);
    link.click();
    link.remove();
    $('save-status').textContent = '인증서 PNG 다운로드를 요청했어요.';
  } catch {
    $('save-status').textContent = '인증서 저장에 실패했어요. 다시 눌러 주세요.';
  }
}

board.addEventListener('click', (event) => {
  const cell = event.target.closest('.cell');
  if (cell) selectCell(Number(cell.dataset.index));
});

board.addEventListener('keydown', (event) => {
  const cell = event.target.closest('.cell');
  if (!cell) return;
  if (event.key === 'Enter' || event.key === ' ') {
    if (event.repeat || current.phase !== 'playing') event.preventDefault();
    return;
  }
  const directions = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -current.size, ArrowDown: current.size };
  if (!Object.hasOwn(directions, event.key)) return;
  event.preventDefault();
  if (current.phase !== 'playing') return;

  const index = Number(cell.dataset.index);
  if ((event.key === 'ArrowLeft' && index % current.size === 0) ||
      (event.key === 'ArrowRight' && index % current.size === current.size - 1)) return;
  const nextCell = board.children[index + directions[event.key]];
  if (!nextCell) return;
  board.children[current.selected].tabIndex = -1;
  current.selected = Number(nextCell.dataset.index);
  nextCell.tabIndex = 0;
  nextCell.focus({ preventScroll: true });
});

$('sound').addEventListener('click', () => {
  muted = !muted;
  storeSettings();
  updateSoundButton();
  enableAudio();
});
$('start').addEventListener('click', start);
$('retry').addEventListener('click', start);
$('save').addEventListener('click', saveCertificate);
updateSoundButton();
updateRecords();
