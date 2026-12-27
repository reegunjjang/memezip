'use strict';

const grades = ['인턴', '사원', '주임', '대리', '과장', '차장', '부장', '이사', '상무', '전무', '사장'];
const colors = ['#fff0bd', '#ffd398', '#ffc0ab', '#f6b3ce', '#d9baf0', '#b9c4fc',
  '#a9d6f4', '#a5e1e4', '#b6e9c3', '#d6ed9c', '#f7e46b'];
const promotion = 2048;
const storageKey = 'memezip-salary-2048-v1';
const ui = Object.fromEntries(Array.from(document.querySelectorAll('[id]'), element => [element.id, element]));
const keys = { ArrowLeft: 'left', ArrowUp: 'up', ArrowDown: 'down', ArrowRight: 'right' };
const format = new Intl.NumberFormat('ko-KR');

function grade(value) {
  return grades[Math.log2(value) - 1];
}

function validBoard(board) {
  return Array.isArray(board) && board.length === 16 && board.some(Boolean)
    && board.every(value => value === 0 || (value <= promotion && grade(value)));
}

function natural(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function readProgress() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    return {};
  }
}

function saveProgress() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ record, muted, game }));
  } catch {
    // The game can still run in a browser that disables local storage.
  }
}

function spawn(board) {
  const empty = board.flatMap((value, index) => value === 0 ? [index] : []);
  if (!empty.length) return -1;
  const index = empty[Math.floor(Math.random() * empty.length)];
  board[index] = Math.random() < 0.12 ? 4 : 2;
  return index;
}

function newGame() {
  const board = Array(16).fill(0);
  spawn(board);
  spawn(board);
  return { board, score: 0, presidentSeen: false };
}

function lineIndices(direction, line) {
  return Array.from({ length: 4 }, (_, step) => {
    if (direction === 'left') return line * 4 + step;
    if (direction === 'right') return line * 4 + 3 - step;
    if (direction === 'up') return step * 4 + line;
    return (3 - step) * 4 + line;
  });
}

function canMove(board) {
  return board.some((value, index) => value === 0 || (value < promotion
    && ((index % 4 !== 3 && value === board[index + 1]) || value === board[index + 4])));
}

const previous = readProgress();
let game = validBoard(previous.game?.board)
  ? { board: previous.game.board, score: natural(previous.game.score), presidentSeen: previous.game.presidentSeen === true }
  : newGame();
let record = Math.max(natural(previous.record), game.score);
let muted = previous.muted !== false;
let audioContext;
let gesture;
const cells = Array.from({ length: 16 }, () => {
  const cell = document.createElement('div');
  const title = document.createElement('b');
  const value = document.createElement('small');
  cell.append(title, value);
  ui.board.append(cell);
  return { cell, title, value };
});
const steps = grades.map(rank => {
  const item = document.createElement('li');
  item.textContent = rank;
  ui.ranks.append(item);
  return item;
});

function unlockSound() {
  if (muted || !window.AudioContext) return;
  try {
    audioContext ||= new AudioContext();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  } catch {
    // Sound is optional when audio is unavailable.
  }
}

function playSound(strong) {
  if (muted || audioContext?.state !== 'running') return;
  const at = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const duration = strong ? 0.145 : 0.068;
  oscillator.type = 'triangle';
  oscillator.frequency.setValueAtTime(strong ? 260 : 136, at);
  oscillator.frequency.exponentialRampToValueAtTime(strong ? 82 : 56, at + duration);
  gain.gain.setValueAtTime(strong ? 0.14 : 0.075, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(at);
  oscillator.stop(at + duration);
  oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
}

function setSoundLabel() {
  ui.sound.textContent = muted ? '효과음 끔' : '효과음 켬';
  ui.sound.setAttribute('aria-pressed', String(!muted));
}

function status() {
  if (game.board.includes(promotion) && !game.presidentSeen) return 'president';
  if (!canMove(game.board)) return 'over';
  return 'playing';
}

function render(spawned = -1, merged = new Set()) {
  game.board.forEach((number, index) => {
    const { cell, title, value } = cells[index];
    cell.className = 'cell';
    title.textContent = number ? grade(number) : '';
    value.textContent = number || '';
    if (number) {
      cell.classList.add('tile');
      cell.style.setProperty('--tile', colors[Math.log2(number) - 1]);
    }
  });
  // Flush class changes so a second merge in the same cell can animate again.
  if (merged.size || spawned >= 0) {
    ui.board.getBoundingClientRect();
    for (const index of merged) cells[index].cell.classList.add('merge');
    if (spawned >= 0) cells[spawned].cell.classList.add('new');
  }
  const peak = grade(Math.max(...game.board));
  ui.score.textContent = format.format(game.score);
  ui.record.textContent = format.format(record);
  ui.rank.textContent = peak;
  steps.forEach(step => {
    if (step.textContent === peak) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
  });

  const state = status();
  ui.notice.hidden = state === 'playing';
  ui.board.inert = !ui.notice.hidden;
  document.querySelectorAll('[data-dir]').forEach(button => { button.disabled = !ui.notice.hidden; });
  if (state === 'president') {
    ui['notice-title'].textContent = '사장님, 취임 축하합니다!';
    ui['notice-detail'].textContent = '최고 직급에 도달했어요.';
    ui['notice-action'].textContent = '계속 근무';
  } else if (state === 'over') {
    ui['notice-title'].textContent = '이번 인사 마감';
    ui['notice-detail'].textContent = '더 움직일 수 없어요. 승진 사령장은 아래에서 저장할 수 있어요.';
    ui['notice-action'].textContent = '다시 입사';
  }
}

function move(direction) {
  if (status() !== 'playing' || ui['restart-dialog'].open) return;
  unlockSound();

  const next = Array(16).fill(0);
  const merged = new Set();
  let gained = 0;
  for (let line = 0; line < 4; line++) {
    const positions = lineIndices(direction, line);
    const values = positions.map(index => game.board[index]).filter(Boolean);
    let dest = 0;
    for (let source = 0; source < values.length; source++) {
      const position = positions[dest++];
      const value = values[source];
      next[position] = value;
      if (value === values[source + 1] && value < promotion) {
        next[position] = value * 2;
        gained += next[position];
        merged.add(position);
        source++;
      }
    }
  }
  if (next.every((value, index) => value === game.board[index])) return;

  game.board = next;
  game.score += gained;
  record = Math.max(record, game.score);
  const spawned = spawn(game.board);
  saveProgress();
  render(spawned, merged);
  if (gained) {
    const promoted = Math.max(...Array.from(merged, index => next[index]));
    ui.feedback.textContent = grade(promoted) + ' 승진! +' + format.format(gained) + '점';
  } else {
    ui.feedback.textContent = '';
  }
  playSound(gained > 0);
  if (status() !== 'playing') ui['notice-action'].focus({ preventScroll: true });
}

function restart() {
  game = newGame();
  ui.feedback.textContent = '새 인사 발령이 시작됐어요.';
  saveProgress();
  render();
  ui.board.focus({ preventScroll: true });
}

function canvasText(context, text, x, y, size, color, weight = 800, maxWidth = 870) {
  context.fillStyle = color;
  context.font = weight + ' ' + size + 'px system-ui, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", sans-serif';
  context.fillText(text, x, y, maxWidth);
}

function certificate() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  const ink = '#251e34';
  const paper = '#f5efdf';
  const peak = Math.max(...game.board);
  const green = colors[Math.log2(peak) - 1];
  const box = (x, y, width, height, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  };
  const text = (label, x, y, size, color = ink, weight = 800) =>
    canvasText(ctx, label, x, y, size, color, weight);

  box(0, 0, 1080, 1350, '#e8e1ed');
  box(61, 61, 982, 1252, '#baadc4');
  box(48, 48, 982, 1252, ink);
  box(52, 52, 974, 1244, paper);
  text('인사운영실', 108, 147, 34);
  ctx.textAlign = 'right';
  text('2048 / 인사 발령', 968, 147, 31);
  box(108, 177, 860, 3, ink);

  ctx.textAlign = 'center';
  text('승진 사령장', 540, 330, 107);
  text('K-월급 승진 게임', 540, 405, 37, '#684770');
  box(158, 472, 764, 344, ink);
  box(162, 476, 756, 336, green);
  text('최고 도달 직급', 540, 561, 37);
  text(grade(peak), 540, 713, 125, ink, 950);
  text(format.format(peak), 540, 777, 36);
  text('위 직급에 도달했음을 확인합니다.', 540, 902, 38);

  box(108, 968, 860, 3, ink);
  box(538, 1001, 3, 123, '#b7aaa9');
  text('이번 점수', 321, 1026, 30, '#684770');
  text(format.format(game.score) + '점', 321, 1099, 50);
  text('최고 점수', 755, 1026, 30, '#684770');
  text(format.format(record) + '점', 755, 1099, 50);
  box(108, 1151, 860, 3, ink);
  text(new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long' }).format(new Date()), 540, 1231, 30);

  canvas.toBlob(blob => {
    if (!blob) {
      ui.feedback.textContent = '사령장을 만들지 못했어요. 다시 눌러 주세요.';
      return;
    }
    const link = document.createElement('a');
    link.download = 'k-salary-promotion-' + peak + '.png';
    link.href = URL.createObjectURL(blob);
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    ui.feedback.textContent = '승진 사령장 PNG 저장을 요청했어요.';
  }, 'image/png');
}

document.addEventListener('keydown', event => {
  const direction = keys[event.key];
  if (!direction || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey
    || ui['restart-dialog'].open || status() !== 'playing') return;
  event.preventDefault();
  move(direction);
});

document.querySelectorAll('[data-dir]').forEach(button => {
  button.addEventListener('click', () => move(button.dataset.dir));
});

ui.board.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || gesture) return;
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
  ui.board.setPointerCapture(event.pointerId);
});
ui.board.addEventListener('pointerup', event => {
  if (gesture?.id !== event.pointerId) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  gesture = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
  move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
});
ui.board.addEventListener('lostpointercapture', event => {
  if (gesture?.id === event.pointerId) gesture = null;
});

ui.sound.addEventListener('click', () => {
  muted = !muted;
  setSoundLabel();
  unlockSound();
  playSound(false);
  saveProgress();
});
ui.restart.addEventListener('click', () => {
  if (status() === 'over' || game.score === 0) restart();
  else {
    ui['restart-dialog'].returnValue = 'cancel';
    ui['restart-dialog'].showModal();
  }
});
ui['restart-dialog'].addEventListener('close', () => {
  if (ui['restart-dialog'].returnValue === 'restart') restart();
});
ui['notice-action'].addEventListener('click', () => {
  if (status() === 'over') restart();
  else {
    game.presidentSeen = true;
    saveProgress();
    render();
    const target = status() === 'over' ? ui['notice-action'] : ui.board;
    target.focus({ preventScroll: true });
  }
});
ui.certificate.addEventListener('click', certificate);

setSoundLabel();
render();
saveProgress();
