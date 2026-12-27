'use strict';

const $ = (id) => document.getElementById(id);
const board = $('board');
const ctx = board.getContext('2d');
const W = 480;
const H = 540;
const R = 6;
const paddle = { x: W / 2, y: 502, w: 98 };
const topics = [
  ['월요일', '#fa9aab'], ['야근', '#f3d17d'],
  ['긴급회의', '#c2afff'], ['보고서', '#90e7d6'],
];
const powers = {
  multi: { label: '×3', color: '#ff8e9e' },
  wide: { label: '↔', color: '#8debd9' },
  laser: { label: '↑', color: '#ead27b' },
};
const layouts = [
  ['111111', '111111', '111111'],
  ['011110', '111111', '110011', '111111'],
  ['112211', '111111', '211112', '011110'],
  ['212212', '121121', '111111', '210012', '011110'],
  ['222222', '211112', '212212', '111111', '122221'],
];
const storeKey = 'monday-breaker.v1';
const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
let records = { best: 0, cleared: 0, muted: false };
try {
  const saved = JSON.parse(localStorage.getItem(storeKey)) || {};
  for (const key of ['best', 'cleared']) {
    if (Number.isSafeInteger(saved[key]) && saved[key] >= 0) records[key] = saved[key];
  }
  records.muted = saved.muted === true;
} catch {}

let state = 'intro';
let stage = 0;
let score = 0;
let lives = 3;
let cleared = 0;
let bricks = [];
let balls = [];
let drops = [];
let shots = [];
let sparks = [];
let wideTime = 0;
let laserTime = 0;
let shotWait = 0;
let banner = '';
let bannerTime = 0;
let audio;
let touchId;
let touchOffset = 0;
const held = new Set();

function persist() {
  try { localStorage.setItem(storeKey, JSON.stringify(records)); } catch {}
}

function hud() {
  $('stage').textContent = String(stage + 1).padStart(2, '0');
  $('score').textContent = score.toLocaleString('ko-KR');
  $('lives').textContent = lives;
  $('best').textContent = records.best.toLocaleString('ko-KR');
  $('record').textContent = records.cleared;
}

function points(value) {
  score += value;
  if (score > records.best) {
    records.best = score;
    persist();
  }
  hud();
}

function toggleSoundLabel() {
  $('sound').textContent = records.muted ? '♪ 소리 끔' : '♪ 소리 켬';
  $('sound').setAttribute('aria-pressed', String(records.muted));
}

function enableAudio() {
  if (records.muted) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (Audio && !audio) audio = new Audio();
  if (audio?.state === 'suspended') audio.resume().catch(() => {});
}

function beep(kind) {
  if (records.muted || audio?.state !== 'running') return;
  const sounds = {
    tap: [530, 820, .065, 'sine', .065],
    break: [310, 90, .12, 'triangle', .10],
    power: [430, 1180, .19, 'sine', .13],
    loss: [290, 95, .22, 'triangle', .085],
  };
  const [start, end, duration, wave, volume] = sounds[kind];
  const time = audio.currentTime;
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  tone.type = wave;
  tone.frequency.setValueAtTime(start, time);
  tone.frequency.exponentialRampToValueAtTime(end, time + duration);
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(.001, time + duration);
  tone.connect(gain).connect(audio.destination);
  tone.start(time);
  tone.stop(time + duration);
}

function loadStage() {
  bricks = layouts[stage].flatMap((row, y) => [...row].flatMap((hp, x) => {
    if (hp === '0') return [];
    return [{
      x: 20 + x * 74, y: 36 + y * 42, w: 70, h: 33,
      hp: Number(hp), topic: (x + y + stage) % topics.length, power: null,
    }];
  }));
  const keys = Object.keys(powers);
  for (let i = 0; i < keys.length; i++) {
    bricks[Math.floor(bricks.length * (i + 1) / 4)].power = keys[(i + stage) % keys.length];
  }
  paddle.x = W / 2;
  sparks = [];
  resetBalls();
  hud();
}

function resetBalls() {
  balls = [];
  drops = [];
  shots = [];
  wideTime = 0;
  laserTime = 0;
  shotWait = 0;
  bannerTime = 0;
  paddle.w = 98;
  setPaddle(paddle.x);
}

function overlay(next, kicker, heading, message, action, save = false) {
  state = next;
  $('kicker').textContent = kicker;
  $('heading').textContent = heading;
  $('detail').textContent = message;
  $('advance').textContent = action;
  $('save').hidden = !save;
  $('notice').hidden = true;
  $('overlay').hidden = false;
  if (next !== 'intro') $('advance').focus({ preventScroll: true });
}

function launch() {
  const speed = 315 + stage * 28;
  const vx = (lives % 2 ? 1 : -1) * speed * .24;
  balls = [{ x: paddle.x, y: paddle.y - R - 2, vx, vy: -Math.sqrt(speed ** 2 - vx ** 2) }];
  state = 'playing';
  $('overlay').hidden = true;
}

function finish(won) {
  overlay(won ? 'won' : 'lost', won ? '전 스테이지 격파' : '오늘의 격파 기록',
    won ? '칼퇴근 확정!' : '오늘 업무 종료',
    score.toLocaleString('ko-KR') + '점 · ' + cleared + '/5 스테이지 격파',
    '다시 도전', true);
}

function damage(brick) {
  if (!brick.hp) return;
  brick.hp--;
  burst(brick.x + brick.w / 2, brick.y + brick.h / 2, topics[brick.topic][1], brick.hp ? 5 : 12);
  beep(brick.hp ? 'tap' : 'break');
  points((brick.hp ? 25 : 100) * (stage + 1));
  if (!brick.hp && brick.power) drops.push({ x: brick.x + brick.w / 2, y: brick.y + brick.h / 2, type: brick.power });
}

function clearStage() {
  cleared = stage + 1;
  if (cleared > records.cleared) {
    records.cleared = cleared;
    persist();
  }
  points(500 * cleared);
  beep('power');
  if (cleared === layouts.length) finish(true);
  else overlay('clear', '스테이지 ' + cleared + ' 격파', '안건 삭제 완료!', '다음 출근 안건이 도착했습니다.', '다음 스테이지');
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 160;
    sparks.push({ x, y, color, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: .34 });
  }
}

function setPaddle(x) {
  paddle.x = clamp(x, paddle.w / 2 + 5, W - paddle.w / 2 - 5);
}

function powerUp(type) {
  beep('power');
  banner = { multi: '멀티볼 ×3', wide: '넓은 패들', laser: '레이저 작동' }[type];
  bannerTime = 1.6;
  if (type === 'wide') {
    wideTime = 12;
  } else if (type === 'laser') {
    laserTime = 10;
    shotWait = 0;
  } else if (balls.length) {
    const ball = balls[0];
    const speed = Math.hypot(ball.vx, ball.vy);
    const direction = Math.atan2(ball.vx, Math.abs(ball.vy));
    for (const delta of [-.46, .46]) {
      if (balls.length >= 7) break;
      const angle = clamp(direction + delta, -1.05, 1.05);
      balls.push({ x: ball.x, y: ball.y, vx: Math.sin(angle) * speed, vy: -Math.cos(angle) * speed });
    }
  }
}

function moveBall(ball, dt) {
  const oldX = ball.x;
  const oldY = ball.y;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.x < R || ball.x > W - R) {
    ball.vx = ball.x < R ? Math.abs(ball.vx) : -Math.abs(ball.vx);
    ball.x = clamp(ball.x, R, W - R);
    beep('tap');
  }
  if (ball.y < R) {
    ball.y = R;
    ball.vy = Math.abs(ball.vy);
    beep('tap');
  }
  if (ball.vy > 0 && oldY + R <= paddle.y && ball.y + R >= paddle.y &&
      Math.abs(ball.x - paddle.x) <= paddle.w / 2 + R) {
    const hit = clamp((ball.x - paddle.x) / (paddle.w / 2), -1, 1);
    const angle = Math.abs(hit) < .07 ? (ball.vx >= 0 ? .10 : -.10) : hit * 1.12;
    const speed = Math.min(535, Math.hypot(ball.vx, ball.vy) + 9);
    ball.vx = speed * Math.sin(angle);
    ball.vy = -speed * Math.cos(angle);
    ball.y = paddle.y - R - .1;
    beep('tap');
  }

  for (const brick of bricks) {
    if (!brick.hp || ball.x + R <= brick.x || ball.x - R >= brick.x + brick.w ||
        ball.y + R <= brick.y || ball.y - R >= brick.y + brick.h) continue;
    const hitX = oldX <= brick.x - R || oldX >= brick.x + brick.w + R;
    const hitY = oldY <= brick.y - R || oldY >= brick.y + brick.h + R;
    if (hitX && (!hitY || Math.abs(ball.vx) > Math.abs(ball.vy))) {
      ball.x = ball.vx > 0 ? brick.x - R : brick.x + brick.w + R;
      ball.vx = -ball.vx;
    } else {
      ball.y = ball.vy > 0 ? brick.y - R : brick.y + brick.h + R;
      ball.vy = -ball.vy;
    }
    damage(brick);
    break;
  }
}

function update(dt) {
  for (const spark of sparks) {
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vy += 270 * dt;
    spark.life -= dt;
  }
  sparks = sparks.filter((spark) => spark.life > 0);
  if (state !== 'playing') return;

  wideTime = Math.max(0, wideTime - dt);
  laserTime = Math.max(0, laserTime - dt);
  bannerTime = Math.max(0, bannerTime - dt);
  paddle.w = wideTime > 0 ? 156 : 98;
  const direction = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'));
  setPaddle(paddle.x + direction * 440 * dt);
  for (const ball of balls) moveBall(ball, dt);
  balls = balls.filter((ball) => ball.y < H + R);

  if (laserTime > 0) {
    shotWait -= dt;
    if (shotWait <= 0) {
      for (const offset of [-.34, .34]) shots.push({ x: paddle.x + paddle.w * offset, y: paddle.y });
      shotWait = .45;
    }
  }
  shots = shots.filter((shot) => {
    shot.y -= 480 * dt;
    if (shot.y < 0) return false;
    const hit = bricks.find((brick) => brick.hp && shot.x >= brick.x && shot.x <= brick.x + brick.w &&
      shot.y <= brick.y + brick.h && shot.y + 12 >= brick.y);
    if (!hit) return true;
    damage(hit);
    return false;
  });
  drops = drops.filter((drop) => {
    drop.y += 145 * dt;
    if (Math.abs(drop.y - (paddle.y + 5)) < 13 && Math.abs(drop.x - paddle.x) < paddle.w / 2 + 14) {
      powerUp(drop.type);
      return false;
    }
    return drop.y < H + 14;
  });
  if (bricks.every((brick) => brick.hp === 0)) clearStage();
  else if (!balls.length) {
    lives--;
    beep('loss');
    resetBalls();
    hud();
    if (!lives) finish(false);
    else overlay('ready', '남은 공 ' + lives + '개', '공을 놓쳤어요', '남은 벽돌에 다시 공을 날리세요.', '다시 발사');
  }
}

function rounded(x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function draw() {
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.fillStyle = '#121728';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#272e46';
  for (let y = 16; y < H; y += 20) {
    for (let x = 10; x < W; x += 20) ctx.fillRect(x, y, 1.4, 1.4);
  }
  ctx.fillStyle = '#353e5b';
  ctx.fillRect(16, paddle.y + 24, W - 32, 1);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const brick of bricks) {
    if (!brick.hp) continue;
    const [label, color] = topics[brick.topic];
    rounded(brick.x, brick.y + 4, brick.w, brick.h, 6, '#080b16');
    rounded(brick.x, brick.y, brick.w, brick.h, 6, color);
    if (brick.hp > 1) {
      rounded(brick.x + 3, brick.y + 3, brick.w - 6, brick.h - 6, 4, '#ffffff60');
      ctx.fillStyle = '#26263890';
      ctx.fillRect(brick.x + 5, brick.y + 7, 2, brick.h - 14);
    }
    ctx.fillStyle = '#1b2231';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(label, brick.x + brick.w / 2, brick.y + brick.h / 2);
    if (brick.power) rounded(brick.x + brick.w - 10, brick.y + 4, 5, 5, 2, '#262638');
  }
  for (const spark of sparks) {
    ctx.globalAlpha = spark.life / .34;
    ctx.fillStyle = spark.color;
    ctx.fillRect(spark.x, spark.y, 4, 4);
  }
  ctx.globalAlpha = 1;
  for (const drop of drops) {
    const { label, color } = powers[drop.type];
    rounded(drop.x - 14, drop.y - 9, 28, 18, 5, color);
    ctx.fillStyle = '#161926';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(label, drop.x, drop.y);
  }
  for (const shot of shots) rounded(shot.x - 2, shot.y, 4, 12, 2, powers.laser.color);
  rounded(paddle.x - paddle.w / 2, paddle.y + 4, paddle.w, 12, 6, '#738137');
  rounded(paddle.x - paddle.w / 2, paddle.y, paddle.w, 12, 6, laserTime ? powers.laser.color : wideTime ? powers.wide.color : '#e5fa74');
  if (state === 'intro' || state === 'ready') rounded(paddle.x - R, paddle.y - 2 * R - 2, 2 * R, 2 * R, R, '#fff');
  for (const ball of balls) {
    ctx.shadowColor = '#e5fa74';
    ctx.shadowBlur = 11;
    rounded(ball.x - R, ball.y - R, 2 * R, 2 * R, R, '#fcffe6');
    ctx.shadowBlur = 0;
  }
  if (state === 'playing' && bannerTime > 0) {
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillStyle = '#e5fa74';
    ctx.fillText(banner, W / 2, 372);
  }
}

function syncPowers() {
  $('multi').classList.toggle('active', state === 'playing' && balls.length > 1);
  $('wide').classList.toggle('active', state === 'playing' && wideTime > 0);
  $('laser').classList.toggle('active', state === 'playing' && laserTime > 0);
}

let last = 0;
let carry = 0;
function frame(now) {
  carry += last ? Math.min(.05, (now - last) / 1000) : 0;
  last = now;
  while (carry >= 1 / 240) {
    update(1 / 240);
    carry -= 1 / 240;
  }
  draw();
  syncPowers();
  requestAnimationFrame(frame);
}

function eventX(event) {
  const rect = board.getBoundingClientRect();
  return (event.clientX - rect.left) * W / rect.width;
}
board.addEventListener('pointerdown', (event) => {
  if (state !== 'playing' || event.pointerType === 'mouse' || touchId !== undefined) return;
  touchId = event.pointerId;
  touchOffset = paddle.x - eventX(event);
  board.setPointerCapture(event.pointerId);
});
board.addEventListener('pointermove', (event) => {
  if (state !== 'playing') return;
  if (event.pointerType === 'mouse') setPaddle(eventX(event));
  else if (event.pointerId === touchId) setPaddle(eventX(event) + touchOffset);
});
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  board.addEventListener(name, (event) => {
    if (event.pointerId === touchId) touchId = undefined;
  });
}
window.addEventListener('keydown', (event) => {
  if (state !== 'playing' || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  held.add(event.key);
});
window.addEventListener('keyup', (event) => held.delete(event.key));
window.addEventListener('blur', () => held.clear());

$('advance').addEventListener('click', () => {
  enableAudio();
  held.clear();
  if (state === 'clear') {
    stage++;
    loadStage();
  } else if (state !== 'ready') {
    stage = score = cleared = 0;
    lives = 3;
    loadStage();
  }
  launch();
});
$('sound').addEventListener('click', () => {
  records.muted = !records.muted;
  persist();
  toggleSoundLabel();
  enableAudio();
  beep('tap');
});

$('save').addEventListener('click', () => {
  const card = document.createElement('canvas');
  card.width = 1080;
  card.height = 1350;
  const c = card.getContext('2d');
  c.fillStyle = '#141723';
  c.fillRect(0, 0, 1080, 1350);
  c.strokeStyle = '#e5fa74';
  c.lineWidth = 4;
  c.strokeRect(45, 45, 990, 1260);
  c.textAlign = 'center';
  function write(label, y, size, color) {
    c.font = '900 ' + size + 'px system-ui, sans-serif';
    c.fillStyle = color;
    c.fillText(label, 540, y);
  }
  write('벽돌깨기 · 월요일 출근 부수기', 165, 41, '#e5fa74');
  for (let i = 0; i < topics.length; i++) {
    c.fillStyle = topics[i][1];
    c.beginPath();
    c.roundRect(107 + i * 220, 222, 206, 75, 12);
    c.fill();
    c.font = '900 30px system-ui, sans-serif';
    c.fillStyle = '#141723';
    c.fillText(topics[i][0], 210 + i * 220, 270);
  }
  write('칼퇴근 확정증', 475, 104, '#fff');
  write(state === 'won' ? '전 스테이지 격파' : '오늘의 격파 기록', 555, 43, '#c1c9e3');
  c.fillStyle = '#292f45';
  c.fillRect(125, 625, 830, 380);
  write('이번 점수', 715, 38, '#c1c9e3');
  write(score.toLocaleString('ko-KR') + '점', 837, 105, '#e5fa74');
  write('스테이지 ' + cleared + ' / ' + layouts.length + ' 격파', 948, 45, '#fff');
  write('최고 점수 ' + records.best.toLocaleString('ko-KR') + '점', 1130, 38, '#c1c9e3');
  write(new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long' }).format(new Date()), 1210, 32, '#a9afc6');
  card.toBlob((blob) => {
    if (!blob) {
      $('notice').textContent = 'PNG를 만들지 못했습니다. 다시 시도해 주세요.';
    } else {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = '칼퇴근 확정증.png';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      $('notice').textContent = 'PNG 다운로드를 요청했어요.';
    }
    $('notice').hidden = false;
  }, 'image/png');
});

toggleSoundLabel();
loadStage();
requestAnimationFrame(frame);
