'use strict';

const SIZE = 100;
const ROUND_MS = 30_000;
const STORAGE = 'bubble-wrap-v1';
const labels = { normal: '일반', giant: '대왕 2탭', gold: '황금', bad: '불량' };
const symbols = { normal: '', giant: '2', gold: '★', bad: '×' };
const ui = Object.fromEntries(
  ['board', 'cover', 'result', 'result-title', 'result-label', 'result-stats',
    'mute', 'start', 'again', 'download', 'download-status', 'time', 'time-bar',
    'score', 'count', 'combo', 'best', 'best-rate', 'notice']
    .map(id => [id, document.getElementById(id)])
);
const controls = [];
const defaults = { best: 0, rate: 0, muted: false };
let saved = load();
let round;
let audio;

function load() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE));
    return {
      best: Number.isSafeInteger(value?.best) && value.best >= 0 ? value.best : 0,
      rate: Number.isFinite(value?.rate) && value.rate >= 0 ? value.rate : 0,
      muted: value?.muted === true
    };
  } catch {
    return { ...defaults };
  }
}

function store() {
  try {
    localStorage.setItem(STORAGE, JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}

function showRecord() {
  ui.best.textContent = saved.best.toLocaleString('ko-KR');
  ui['best-rate'].textContent = saved.rate.toFixed(2);
  ui.mute.textContent = saved.muted ? '소리 꺼짐' : '소리 켜짐';
  ui.mute.setAttribute('aria-pressed', String(saved.muted));
}

function primeAudio() {
  if (saved.muted || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch {
    // A browser can disable audio without impacting the game.
  }
}

function popSound(kind, combo) {
  if (saved.muted || audio?.state !== 'running') return;
  const now = audio.currentTime;
  const pitch = { normal: 255, giant: 150, gold: 530, bad: 95 };
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const duration = kind === 'gold' ? .13 : .066;
  const start = pitch[kind] + Math.min(combo, 20) * 9 + Math.random() * 55;
  osc.type = kind === 'bad' ? 'triangle' : 'sine';
  osc.frequency.setValueAtTime(start * 2.1, now);
  osc.frequency.exponentialRampToValueAtTime(start * .58, now + duration * .8);
  gain.gain.setValueAtTime(.001, now);
  gain.gain.exponentialRampToValueAtTime(.24, now + .005);
  gain.gain.exponentialRampToValueAtTime(.001, now + duration);
  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now + duration + .015);
}

function makeSheet() {
  const kinds = [
    ...Array(78).fill('normal'), ...Array(10).fill('giant'),
    ...Array(6).fill('gold'), ...Array(6).fill('bad')
  ];
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  let trap = 0;
  return kinds.map(kind => ({
    kind, popped: false, cracked: false,
    readyAt: kind === 'bad' ? 4000 + trap++ * 1000 : 0
  }));
}

function paintBubble(index, tile) {
  const button = controls[index];
  button.className = 'bubble ' + (tile.popped ? 'popped' : tile.kind);
  if (tile.cracked && !tile.popped) button.classList.add('cracked');
  button.textContent = tile.popped ? '' : tile.cracked ? '1' : symbols[tile.kind];
  const description = tile.popped ? '터진 기포' : tile.cracked ? '대왕 1탭 남음' : labels[tile.kind];
  button.setAttribute('aria-label', (index + 1) + '번 ' + description);
  button.setAttribute('aria-disabled', String(tile.popped));
}

function activeCell(index, focus) {
  for (const [i, button] of controls.entries()) button.tabIndex = i === index ? 0 : -1;
  if (focus) controls[index].focus({ preventScroll: true });
}

function paintStats(timeLeft) {
  ui.time.textContent = (Math.ceil(timeLeft / 100) / 10).toFixed(1);
  ui['time-bar'].style.transform = 'scaleX(' + timeLeft / ROUND_MS + ')';
  ui.score.textContent = round.score.toLocaleString('ko-KR');
  ui.count.firstChild.nodeValue = String(round.count);
  ui.combo.textContent = '×' + round.combo;
}

function start() {
  if (round?.playing) return;
  primeAudio();
  round = {
    tiles: makeSheet(), started: 0, deadline: 0,
    score: 0, count: 0, combo: 0, lastPop: -Infinity, playing: true
  };
  round.tiles.forEach((tile, index) => paintBubble(index, tile));
  ui.cover.hidden = true;
  ui.result.hidden = true;
  ui['download-status'].textContent = '';
  ui.board.inert = false;
  ui.start.disabled = true;
  ui.start.firstChild.nodeValue = '도전 중 ';
  ui.notice.textContent = '도전 시작. 30초.';
  paintStats(ROUND_MS);
  activeCell(0, true);
  round.started = performance.now();
  round.deadline = round.started + ROUND_MS;
  requestAnimationFrame(tick);
}

function tick() {
  if (!round.playing) return;
  const now = performance.now();
  if (now >= round.deadline) {
    finish(round.deadline);
    return;
  }
  round.tiles.forEach((tile, index) => {
    if (tile.kind === 'bad' && now - round.started >= tile.readyAt) {
      tile.kind = 'normal';
      paintBubble(index, tile);
    }
  });
  if (round.combo && now - round.lastPop > 850) round.combo = 0;
  paintStats(round.deadline - now);
  requestAnimationFrame(tick);
}

function animatePop(index) {
  const effect = document.createElement('i');
  effect.className = 'fx';
  effect.setAttribute('aria-hidden', 'true');
  controls[index].append(effect);
  setTimeout(() => effect.remove(), 350);
}

function hit(index) {
  if (!round?.playing) return;
  const now = performance.now();
  if (now >= round.deadline) {
    finish(round.deadline);
    return;
  }
  const tile = round.tiles[index];
  if (tile.popped) return;
  activeCell(index, false);
  const kind = tile.kind;
  if (kind === 'bad') {
    round.deadline -= 2000;
    round.combo = 0;
    round.lastPop = -Infinity;
    tile.kind = 'normal';
    ui.notice.textContent = '불량 기포. 2초 차감.';
  } else if (kind === 'giant' && !tile.cracked) {
    tile.cracked = true;
  } else {
    tile.popped = true;
    round.count++;
    round.combo = now - round.lastPop <= 850 ? round.combo + 1 : 1;
    round.lastPop = now;
    const comboPoints = Math.min(40, 4 * Math.floor(round.combo / 4));
    round.score += (kind === 'gold' ? 100 : kind === 'giant' ? 20 : 10) + comboPoints;
  }
  popSound(kind, round.combo);
  paintBubble(index, tile);
  animatePop(index);
  if (now >= round.deadline || round.count === SIZE) {
    finish(now);
  } else {
    paintStats(round.deadline - now);
  }
}

function finish(now) {
  round.playing = false;
  round.elapsed = Math.max(100, now - round.started) / 1000;
  round.rate = round.count / round.elapsed;
  const newBest = round.score > saved.best;
  saved.best = Math.max(saved.best, round.score);
  saved.rate = Math.max(saved.rate, round.rate);
  const stored = store();
  showRecord();
  paintStats(Math.max(0, round.deadline - now));
  ui.start.disabled = false;
  ui.start.firstChild.nodeValue = '30초 시작 ';
  ui.board.inert = true;
  ui['result-label'].textContent = round.count === SIZE ? '100개 완료' : newBest ? '최고 점수 갱신' : '시간 종료';
  ui['result-stats'].textContent =
    round.count + '/100개 · ' + round.score.toLocaleString('ko-KR') + '점 · ' + round.rate.toFixed(2) + '개/초';
  if (!stored) ui.notice.textContent = '이 브라우저에서 기록 저장을 사용할 수 없어요.';
  ui.result.hidden = false;
  ui['result-title'].focus({ preventScroll: true });
}

function certificate() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  const colors = { blue: '#283ed9', paper: '#eee9dc', ink: '#161a30', lime: '#f1ff63' };
  ctx.fillStyle = colors.blue;
  ctx.fillRect(0, 0, 1080, 1350);
  for (let row = 0; row < 13; row++) {
    for (let col = 0; col < 11; col++) {
      const x = 10 + col * 106;
      const y = 39 + row * 106;
      ctx.beginPath();
      ctx.arc(x, y, 41, 0, Math.PI * 2);
      ctx.fillStyle = (row + col) % 5 ? '#5066f2' : '#a4b2ff';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#a6b3ff';
      ctx.stroke();
    }
  }
  ctx.fillStyle = colors.ink;
  ctx.fillRect(91, 139, 920, 1103);
  ctx.fillStyle = colors.paper;
  ctx.fillRect(79, 124, 920, 1103);
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 4;
  ctx.strokeRect(79, 124, 920, 1103);
  ctx.strokeRect(107, 152, 864, 1047);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  function line(value, y, size, color = colors.ink) {
    ctx.font = '900 ' + size + 'px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(value, 540, y, 790);
  }
  ctx.fillStyle = colors.lime;
  ctx.fillRect(360, 211, 360, 60);
  ctx.strokeRect(360, 211, 360, 60);
  line('뽁뽁 실험실', 242, 31);
  line('뽁뽁이 파괴자', 373, 90);
  line('인증서', 484, 102, colors.blue);
  line('터뜨린 기포', 600, 34);
  line(round.count + ' / 100', 700, 136, colors.blue);
  ctx.beginPath();
  ctx.moveTo(167, 805);
  ctx.lineTo(913, 805);
  ctx.stroke();
  line(round.score.toLocaleString('ko-KR') + '점', 882, 66);
  line(round.rate.toFixed(2) + '개/초', 980, 54);
  line('뽁뽁이 100개 30초 광클 터뜨리기', 1115, 33);
  return canvas;
}

ui.download.addEventListener('click', () => {
  if (!round || round.playing) return;
  certificate().toBlob(blob => {
    if (!blob) {
      ui['download-status'].textContent = '인증서 이미지를 만들지 못했어요. 다시 눌러 주세요.';
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '뽁뽁이-파괴자-인증서.png';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }, 'image/png');
});

for (let index = 0; index < SIZE; index++) {
  const button = document.createElement('button');
  button.type = 'button';
  button.tabIndex = -1;
  button.dataset.index = index;
  controls.push(button);
  ui.board.append(button);
}
makeSheet().forEach((tile, index) => paintBubble(index, tile));
ui.board.addEventListener('click', event => {
  const target = event.target.closest('button[data-index]');
  if (target) hit(Number(target.dataset.index));
});
ui.board.addEventListener('keydown', event => {
  const index = Number(event.target.dataset.index);
  const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -10, ArrowDown: 10 }[event.key];
  if (!Number.isInteger(index) || offset === undefined) return;
  event.preventDefault();
  activeCell((index + offset + SIZE) % SIZE, true);
});
ui.start.addEventListener('click', start);
ui.again.addEventListener('click', start);
ui.mute.addEventListener('click', () => {
  saved.muted = !saved.muted;
  store();
  showRecord();
  primeAudio();
});
showRecord();
