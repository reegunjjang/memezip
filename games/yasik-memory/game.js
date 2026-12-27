'use strict';

const foods = [
  ['치킨', '🍗'], ['족발', '🍖'], ['떡볶이', '🌶️'], ['보쌈', '🥬'],
  ['곱창', '🍳'], ['라면', '🍜'], ['김밥', '🍙'], ['어묵', '🍢'],
  ['만두', '🥟'], ['군고구마', '🍠'], ['핫도그', '🌭'], ['김치전', '🥞']
];

const $ = id => document.getElementById(id);
const board = $('board');
const result = $('result');
const modeButtons = [...document.querySelectorAll('[data-size]')];
const state = {};
let audio;
let soundOn = read('sound') !== false;

function read(key) {
  try { return JSON.parse(localStorage.getItem('yasik-memory:' + key)); }
  catch { return null; }
}

function store(key, value) {
  try {
    localStorage.setItem('yasik-memory:' + key, JSON.stringify(value));
    return true;
  } catch { return false; }
}

function formatTime(ms) {
  const tenths = Math.floor(ms / 100);
  const minutes = Math.floor(tenths / 600);
  const seconds = String(Math.floor(tenths / 10) % 60).padStart(2, '0');
  return minutes + ':' + seconds + '.' + tenths % 10;
}

function updateSound() {
  $('sound').textContent = soundOn ? '효과음 켜짐' : '효과음 꺼짐';
  $('sound').setAttribute('aria-pressed', soundOn);
}

function effect(type) {
  if (!soundOn) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    const frequencies = { flip: [440], match: [660, 880], miss: [220], win: [523, 659, 784, 1047] };
    frequencies[type].forEach((frequency, index) => {
      const start = audio.currentTime + index * .075;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = type === 'miss' ? 'triangle' : 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.001, start);
      gain.gain.exponentialRampToValueAtTime(.10, start + .012);
      gain.gain.exponentialRampToValueAtTime(.001, start + .15);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + .16);
    });
  } catch { /* The game remains playable when audio is unavailable. */ }
}

function shuffle(items) {
  for (let index = items.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [items[index], items[other]] = [items[other], items[index]];
  }
  return items;
}

function bestForSize() {
  const best = read('best-' + state.size);
  return best && Number.isInteger(best.moves) && best.moves >= state.size / 2 &&
    Number.isFinite(best.ms) && best.ms >= 0 ? best : null;
}

function showBest() {
  const best = bestForSize();
  $('best').textContent = best
    ? '최고 기록 · ' + best.moves + '회 / ' + formatTime(best.ms)
    : '최고 기록 · 시도 횟수 우선, 같으면 시간 순';
  if (state.finished) {
    const reopen = document.createElement('button');
    reopen.type = 'button';
    reopen.className = 'reset';
    reopen.textContent = '상장 보기';
    reopen.addEventListener('click', () => result.showModal());
    $('best').append(' ', reopen);
  }
}

function refreshStats() {
  $('moves').textContent = state.moves;
  $('pairs').textContent = state.pairs + '/' + state.size / 2;
  $('combo').textContent = '×' + state.combo;
}

function updateTime() {
  $('time').textContent = formatTime(state.start === null ? 0 : performance.now() - state.start);
}

function paint(card, status) {
  card.classList.toggle('revealed', status === 'open');
  card.classList.toggle('matched', status === 'matched');
  const number = Number(card.dataset.index) + 1;
  const name = foods[Number(card.dataset.food)][0];
  const suffix = { hidden: '뒤집힘', open: name, matched: name + ', 짝 완성' };
  card.setAttribute('aria-label', number + '번 카드, ' + suffix[status]);
  card.setAttribute('aria-disabled', status === 'matched');
}

function newGame(size, focus = false) {
  clearInterval(state.timer);
  clearTimeout(state.cover);
  if (result.open) result.close();
  Object.assign(state, { size, columns: size === 16 ? 4 : 6, start: null, moves: 0, pairs: 0,
    combo: 0, maxCombo: 0, first: null, locked: false, finished: false, last: null });
  board.style.setProperty('--columns', state.columns);
  modeButtons.forEach(button => button.setAttribute('aria-pressed', Number(button.dataset.size) === size));
  const ids = Array.from({ length: size / 2 }, (_, index) => index);
  const cards = shuffle([...ids, ...ids]).map((id, index) => {
    const [name, icon] = foods[id];
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card';
    card.tabIndex = index === 0 ? 0 : -1;
    card.dataset.food = id;
    card.dataset.index = index;
    card.innerHTML = '<span class="back" aria-hidden="true">✦</span><span class="face" aria-hidden="true"></span><span class="food" aria-hidden="true"></span>';
    card.querySelector('.face').textContent = icon;
    card.querySelector('.food').textContent = name;
    paint(card, 'hidden');
    return card;
  });
  board.replaceChildren(...cards);
  updateTime();
  refreshStats();
  showBest();
  $('notice').textContent = state.columns + '×4 새 게임. 첫 카드를 뒤집으면 시간이 시작됩니다.';
  if (focus) cards[0].focus();
}

function finish() {
  const ms = Math.floor((performance.now() - state.start) / 100) * 100;
  clearInterval(state.timer);
  state.finished = true;
  const best = bestForSize();
  const isBest = !best || state.moves < best.moves || (state.moves === best.moves && ms < best.ms);
  const saved = isBest && store('best-' + state.size, { moves: state.moves, ms });
  state.last = { ms, moves: state.moves, combo: state.maxCombo, columns: state.columns, saved };
  $('time').textContent = $('end-time').textContent = formatTime(ms);
  $('end-moves').textContent = state.moves + '회';
  $('end-combo').textContent = '×' + state.maxCombo;
  $('record').textContent = saved ? '새 최고 기록!' : isBest ? '최고 기록 달성 · 기기에 저장할 수 없어요' : '야식 카드 전부 완성!';
  $('save-status').hidden = true;
  showBest();
  result.showModal();
}

function flip(card) {
  if (state.locked || state.finished || card.classList.contains('matched') || card === state.first) return;
  if (state.start === null) {
    state.start = performance.now();
    state.timer = setInterval(updateTime, 100);
  }
  paint(card, 'open');
  const food = foods[Number(card.dataset.food)][0];
  if (!state.first) {
    state.first = card;
    $('notice').textContent = food + '. 한 장 더 골라주세요.';
    effect('flip');
    return;
  }

  const first = state.first;
  state.first = null;
  state.moves++;
  if (card.dataset.food === first.dataset.food) {
    paint(first, 'matched');
    paint(card, 'matched');
    state.pairs++;
    state.combo++;
    state.maxCombo = Math.max(state.combo, state.maxCombo);
    refreshStats();
    $('notice').textContent = food + ' 짝 완성. ' + state.combo + '콤보!';
    if (state.pairs === state.size / 2) {
      effect('win');
      finish();
    } else effect('match');
    return;
  }

  state.combo = 0;
  state.locked = true;
  refreshStats();
  $('notice').textContent = food + '. 짝이 달라 카드를 다시 덮습니다.';
  effect('miss');
  state.cover = setTimeout(() => {
    paint(first, 'hidden');
    paint(card, 'hidden');
    state.locked = false;
  }, 650);
}

function selectCard(index) {
  board.querySelector('[tabindex="0"]').tabIndex = -1;
  board.children[index].tabIndex = 0;
}

board.addEventListener('click', event => {
  const card = event.target.closest('.card');
  if (!card) return;
  selectCard(Number(card.dataset.index));
  flip(card);
});

board.addEventListener('keydown', event => {
  const card = event.target.closest('.card');
  if (!card) return;
  const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -state.columns, ArrowDown: state.columns }[event.key];
  if (offset === undefined) return;
  event.preventDefault();
  const target = (Number(card.dataset.index) + offset + state.size) % state.size;
  selectCard(target);
  board.children[target].focus();
});

function drawCertificate(record) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  const rect = (color, x, y, width, height) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  };
  const label = (value, y, size, color = '#172874', weight = 800, x = 540) => {
    ctx.fillStyle = color;
    ctx.font = weight + ' ' + size + 'px system-ui, "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(value, x, y);
  };
  rect('#182ea4', 0, 0, 1080, 1350);
  for (let y = 22; y < 1350; y += 28) {
    for (let x = 22; x < 1080; x += 28) rect('#3c55c9', x, y, 3, 3);
  }
  rect('#102478', 62, 75, 956, 1228);
  rect('#fff8df', 62, 60, 956, 1228);
  ctx.strokeStyle = '#293eac';
  ctx.lineWidth = 3;
  ctx.strokeRect(89, 87, 902, 1174);
  label('밈집 오락실   ✦   K-야식 도감', 186, 39);
  label('야식 기억력 상장', 329, 88);
  label('모든 야식의 짝을 찾아 이 상장을 드립니다.', 410, 33, '#505a83', 600);
  const tiles = [['치킨', '#fca484'], ['떡볶이', '#b9ead6'], ['곱창', '#ffd880']];
  tiles.forEach(([name, color], index) => {
    const x = 205 + 238 * index;
    rect('#172874', x, 473, 194, 225);
    rect(color, x, 473, 194, 215);
    label('✦', 597, 73, '#172874', 800, x + 97);
    label(name, 656, 36, '#172874', 800, x + 97);
  });
  rect('#172874', 150, 756, 780, 3);
  label(record.columns + '×4 · ' + record.columns * 2 + '쌍 완성', 835, 44);
  [['시간', formatTime(record.ms)], ['시도', record.moves + '회'], ['최고 콤보', '×' + record.combo]].forEach(([name, value], index) => {
    const x = 278 + index * 262;
    label(name, 941, 33, '#505a83', 700, x);
    label(value, 1010, 49, '#172874', 850, x);
  });
  label(record.saved ? '✦  새 최고 기록  ✦' : '✦  야식 도감 완성  ✦', 1150, 46);
  return canvas;
}

$('save').addEventListener('click', () => {
  const record = state.last;
  const status = $('save-status');
  status.hidden = false;
  status.textContent = '';
  drawCertificate(record).toBlob(blob => {
    if (!blob) {
      if (state.last === record) status.textContent = 'PNG를 만들 수 없어요. 다시 눌러주세요.';
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'yasik-memory-' + record.columns + 'x4.png';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    if (state.last === record) status.textContent = 'PNG 다운로드를 요청했어요.';
  }, 'image/png');
});

$('sound').addEventListener('click', () => {
  soundOn = !soundOn;
  store('sound', soundOn);
  updateSound();
  if (soundOn) effect('flip');
});
modeButtons.forEach(button => button.addEventListener('click', () => {
  const size = Number(button.dataset.size);
  if (size !== state.size) newGame(size);
}));
$('reset').addEventListener('click', () => newGame(state.size, true));
$('replay').addEventListener('click', () => newGame(state.size, true));
$('close-result').addEventListener('click', () => result.close());
updateSound();
newGame(16);
