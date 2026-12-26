'use strict';

const levels = {
  easy: { name: '초급', size: 8, mines: 10 },
  normal: { name: '중급', size: 12, mines: 24 },
  hard: { name: '고급', size: 16, mines: 48 }
};
const expenses = [
  { name: '배달비 폭탄', symbol: '▤' },
  { name: '야근 택시', symbol: '▰' },
  { name: '새벽 충동구매', symbol: '◆' }
];
const $ = (id) => document.getElementById(id);
const board = $('board');
const status = $('status');
const levelButtons = [...$('levels').querySelectorAll('button')];
const result = $('result');
const recordKey = (key) => 'wallet-mines.best.' + key;

let levelKey = 'easy';
let level = levels.easy;
let cells = [];
let state = 'ready';
let mode = 'open';
let flags = 0;
let opened = 0;
let startedAt = 0;
let elapsed = 0;
let clock = 0;
let press = null;
let heldCell = null;
let audio = null;
let muted = read('wallet-mines.muted') === 'true';

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function write(key, value) {
  try { localStorage.setItem(key, value); } catch { /* The game still works without storage. */ }
}

function bestTime() {
  const value = read(recordKey(levelKey));
  if (value === null) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function formatTime(ms, precise = false) {
  const seconds = Math.floor(ms / 1000);
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
  const remainder = String(seconds % 60).padStart(2, '0');
  const fraction = String(Math.floor(ms / 10) % 100).padStart(2, '0');
  return minutes + ':' + remainder + (precise ? '.' + fraction : '');
}

function updateClock() {
  elapsed = Math.floor(performance.now() - startedAt);
  $('time').textContent = formatTime(elapsed);
}

function showBest() {
  const best = bestTime();
  $('best').textContent = best === null ? '—' : formatTime(best, true);
}

function syncSound() {
  $('sound').textContent = muted ? '소리 꺼짐' : '소리 켜짐';
  $('sound').setAttribute('aria-pressed', String(!muted));
}

function play(type) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (muted || !Audio) return;
  try {
    audio ??= new Audio();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    const profiles = {
      open: [[620, 0, .08]],
      flag: [[425, 0, .10]],
      loss: [[160, 0, .14], [92, .12, .22]],
      win: [[540, 0, .09], [820, .10, .18]]
    };
    for (const [frequency, offset, length] of profiles[type]) {
      const start = audio.currentTime + offset;
      const oscillator = audio.createOscillator();
      const envelope = audio.createGain();
      oscillator.type = type === 'loss' ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(frequency * (type === 'loss' ? .56 : 1.14), start + length);
      envelope.gain.setValueAtTime(.001, start);
      envelope.gain.exponentialRampToValueAtTime(.15, start + .01);
      envelope.gain.exponentialRampToValueAtTime(.001, start + length);
      oscillator.connect(envelope).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + length);
    }
  } catch { /* Audio availability never blocks play. */ }
}

function setMode(next) {
  mode = next;
  $('open-mode').setAttribute('aria-pressed', String(mode === 'open'));
  $('flag-mode').setAttribute('aria-pressed', String(mode === 'flag'));
}

function stopPress() {
  if (press) clearTimeout(press.timer);
  press = null;
}

function reset(key = levelKey) {
  stopPress();
  heldCell = null;
  clearInterval(clock);
  levelKey = key;
  level = levels[key];
  state = 'ready';
  flags = 0;
  opened = 0;
  elapsed = 0;
  setMode('open');
  for (const button of levelButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.level === levelKey));
  }
  $('remaining').textContent = level.mines;
  $('time').textContent = '00:00';
  showBest();
  status.textContent = '첫 칸은 안전해요.';
  board.style.setProperty('--size', level.size);
  const fragment = document.createDocumentFragment();
  cells = Array.from({ length: level.size ** 2 }, (_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cell';
    button.dataset.index = index;
    button.tabIndex = index === 0 ? 0 : -1;
    const cell = {
      button, index,
      row: Math.floor(index / level.size), column: index % level.size,
      expense: null, number: 0, open: false, flag: false
    };
    drawCell(cell);
    fragment.append(button);
    return cell;
  });
  board.replaceChildren(fragment);
}

function neighbors(cell) {
  const nearby = [];
  for (let row = Math.max(0, cell.row - 1); row <= Math.min(level.size - 1, cell.row + 1); row++) {
    for (let column = Math.max(0, cell.column - 1); column <= Math.min(level.size - 1, cell.column + 1); column++) {
      const candidate = cells[row * level.size + column];
      if (candidate !== cell) nearby.push(candidate);
    }
  }
  return nearby;
}

function seed(first) {
  const safe = new Set([first, ...neighbors(first)]);
  const candidates = cells.filter((cell) => !safe.has(cell));
  for (let i = 0; i < level.mines; i++) {
    const chosen = i + Math.floor(Math.random() * (candidates.length - i));
    [candidates[i], candidates[chosen]] = [candidates[chosen], candidates[i]];
    candidates[i].expense = expenses[Math.floor(Math.random() * expenses.length)];
  }
  for (const cell of cells) {
    cell.number = neighbors(cell).filter((neighbor) => neighbor.expense).length;
  }
}

function drawCell(cell, hit = false) {
  const { button } = cell;
  const exposedMine = state === 'lost' && cell.expense;
  const wrongFlag = state === 'lost' && cell.flag && !cell.expense;
  const flagLabel = wrongFlag ? '잘못된 결제취소' : '결제취소 깃발';
  let label = '닫힌 칸';
  let symbol = '';
  if (exposedMine) {
    label = cell.expense.name + (cell.flag ? ', 결제취소 표시됨' : '');
    symbol = cell.flag ? '⚑' : cell.expense.symbol;
  } else if (cell.flag) {
    label = flagLabel;
    symbol = wrongFlag ? '×' : '⚑';
  } else if (cell.open) {
    label = cell.number ? '주변 지뢰 ' + cell.number + '개' : '빈 저축 칸';
    symbol = cell.number || '';
  }
  button.textContent = symbol;
  button.setAttribute('aria-label', `${cell.row + 1}행 ${cell.column + 1}열, ${label}`);
  button.classList.toggle('open', cell.open);
  button.classList.toggle('flagged', cell.flag);
  button.classList.toggle('mine', Boolean(exposedMine));
  button.classList.toggle('hit', hit);
  if (cell.open && cell.number) button.dataset.number = cell.number;
}

function flag(cell) {
  if (state === 'won' || state === 'lost' || cell.open) return;
  if (!cell.flag && flags === level.mines) {
    status.textContent = '깃발을 모두 썼어요. 기존 깃발을 눌러 거둘 수 있어요.';
    return;
  }
  cell.flag = !cell.flag;
  flags += cell.flag ? 1 : -1;
  $('remaining').textContent = level.mines - flags;
  status.textContent = cell.flag ? '결제취소 깃발을 꽂았어요.' : '결제취소 깃발을 거뒀어요.';
  drawCell(cell);
  play('flag');
}

function reveal(cell) {
  if (cell.flag || cell.open || state === 'won' || state === 'lost') return;
  if (state === 'ready') {
    seed(cell);
    state = 'playing';
    startedAt = performance.now();
    clock = setInterval(updateClock, 200);
  }
  if (cell.expense) {
    finish(false, cell);
    return;
  }
  const pending = [cell];
  while (pending.length) {
    const next = pending.pop();
    if (next.open || next.flag || next.expense) continue;
    next.open = true;
    opened++;
    drawCell(next);
    if (next.number === 0) pending.push(...neighbors(next));
  }
  if (opened === cells.length - level.mines) {
    finish(true);
    return;
  }
  status.textContent = `저축 칸 ${opened} / ${cells.length - level.mines}개 열었어요.`;
  play('open');
}

function finish(won, hit) {
  updateClock();
  clearInterval(clock);
  state = won ? 'won' : 'lost';
  const oldRecord = bestTime();
  const newRecord = won && (oldRecord === null || elapsed < oldRecord);
  if (newRecord) {
    write(recordKey(levelKey), elapsed);
    showBest();
  }
  if (won) {
    for (const cell of cells) {
      if (cell.expense) {
        cell.flag = true;
        drawCell(cell);
      }
    }
    $('remaining').textContent = '0';
  } else {
    for (const cell of cells) drawCell(cell, cell === hit);
  }
  play(won ? 'win' : 'loss');
  const title = won ? '월급 사수 성공!' : '텅장이 됐어요!';
  const copy = won ? '이번 달 저축 칸을 모두 열었어요.' : hit.expense.name + ' 결제가 승인됐어요.';
  status.textContent = title;
  $('result-title').textContent = title;
  $('result-copy').textContent = copy;
  $('result-level').textContent = level.name + ' ' + level.size + '×' + level.size;
  $('result-time').textContent = formatTime(elapsed, true) + (newRecord ? ' · 신기록' : '');
  $('result-open').textContent = opened + ' / ' + (cells.length - level.mines) + '칸';
  $('result-note').hidden = true;
  $('download').disabled = false;
  result.showModal();
}

function cellFrom(event) {
  const button = event.target.closest('.cell');
  return button && cells[Number(button.dataset.index)];
}

board.addEventListener('focusin', (event) => {
  const cell = cellFrom(event);
  if (!cell) return;
  const previous = board.querySelector('[tabindex="0"]');
  if (previous) previous.tabIndex = -1;
  cell.button.tabIndex = 0;
});

board.addEventListener('keydown', (event) => {
  const cell = cellFrom(event);
  if (!cell) return;
  const directions = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
  if (event.key.toLowerCase() === 'f') {
    event.preventDefault();
    flag(cell);
  }
  const direction = directions[event.key];
  if (!direction) return;
  event.preventDefault();
  const row = cell.row + direction[0];
  const column = cell.column + direction[1];
  if (row >= 0 && column >= 0 && row < level.size && column < level.size) {
    cells[row * level.size + column].button.focus();
  }
});

board.addEventListener('click', (event) => {
  const cell = cellFrom(event);
  if (!cell) return;
  if (heldCell === cell && event.detail > 0) {
    heldCell = null;
    return;
  }
  if (mode === 'flag') flag(cell);
  else reveal(cell);
});

board.addEventListener('contextmenu', (event) => {
  const cell = cellFrom(event);
  if (!cell) return;
  event.preventDefault();
  if (press || heldCell === cell || event.pointerType === 'touch' || event.pointerType === 'pen') return;
  flag(cell);
});

board.addEventListener('pointerdown', (event) => {
  const cell = cellFrom(event);
  if (!cell || event.button !== 0 || !event.isPrimary) return;
  heldCell = null;
  if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
  stopPress();
  press = {
    id: event.pointerId, x: event.clientX, y: event.clientY,
    timer: setTimeout(() => {
      heldCell = cell;
      flag(cell);
    }, 470)
  };
});

board.addEventListener('pointermove', (event) => {
  if (press?.id === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) stopPress();
});
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  board.addEventListener(name, (event) => {
    if (press?.id === event.pointerId) stopPress();
  });
}

async function saveCard() {
  const button = $('download');
  const note = $('result-note');
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  const won = state === 'won';
  const filename = '월급-방어-통장-내역서-' + levelKey + '.png';
  const accent = won ? '#194c39' : '#622039';

  function box(x, y, w, h, color, radius = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  }

  function line(text, x, y, size, color, weight = 750, align = 'left') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px system-ui, "Noto Sans CJK KR", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y, 810);
  }

  function rule(y) {
    ctx.beginPath();
    ctx.setLineDash([9, 8]);
    ctx.strokeStyle = '#cabaa5';
    ctx.lineWidth = 3;
    ctx.moveTo(127, y);
    ctx.lineTo(953, y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  button.disabled = true;
  try {
    box(0, 0, 1080, 1350, '#622039');
    box(65, 70, 950, 1210, '#fbf5e8', 24);
    box(127, 130, 74, 74, accent, 37);
    line('₩', 164, 169, 44, '#fff8eb', 800, 'center');
    line('월급방어은행', 224, 169, 35, '#262e28');
    rule(240);
    line('월급 방어 통장 내역서', 127, 303, 40, accent);
    line($('result-title').textContent, 127, 405, 92, accent, 930);
    line($('result-copy').textContent, 127, 493, 35, '#526157', 650);
    rule(550);
    const entries = [
      ['난이도', $('result-level').textContent],
      ['경과 시간', $('result-time').textContent],
      ['저축 칸', $('result-open').textContent]
    ];
    entries.forEach(([label, value], index) => {
      const y = 622 + index * 78;
      line(label, 127, y, 36, '#526157');
      line(value, 953, y, 40, '#262e28', 800, 'right');
    });
    rule(842);
    const spacing = Math.min(37, 300 / level.size);
    const gridWidth = spacing * level.size - 2;
    const startX = 540 - gridWidth / 2;
    const startY = 1017 - gridWidth / 2;
    for (const cell of cells) {
      const fill = cell.expense ? (won ? '#7ba288' : '#af4d6c') : cell.open ? '#dde8d8' : '#b3c8ae';
      box(startX + cell.column * spacing, startY + cell.row * spacing, spacing - 2, spacing - 2, fill, 3);
    }
    line('내 지갑 텅장 피하기', 540, 1215, 32, accent, 850, 'center');
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('PNG encoding failed');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.hidden = true;
    result.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  } catch {
    note.textContent = 'PNG를 만들지 못했어요. 다시 눌러 주세요.';
    note.hidden = false;
  } finally {
    button.disabled = false;
  }
}

for (const button of levelButtons) {
  button.addEventListener('click', () => {
    if (button.dataset.level !== levelKey) reset(button.dataset.level);
  });
}
$('open-mode').addEventListener('click', () => setMode('open'));
$('flag-mode').addEventListener('click', () => setMode('flag'));
$('restart').addEventListener('click', () => reset());
$('help').addEventListener('click', () => $('instructions').showModal());
$('sound').addEventListener('click', () => {
  muted = !muted;
  write('wallet-mines.muted', muted);
  syncSound();
  if (!muted) play('flag');
});
$('again').addEventListener('click', () => {
  result.close();
  reset();
  cells[0].button.focus();
});
$('download').addEventListener('click', saveCard);

syncSound();
reset();
