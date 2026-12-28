'use strict';

const orders = [
  { food: '오므라이스', sauce: '케첩', color: '#bc3729', angle: 49, target: 24, rhythm: 440 },
  { food: '핫도그', sauce: '머스터드', color: '#da9b13', angle: 55, target: 18, rhythm: 410 },
  { food: '돈가스', sauce: '돈가스 소스', color: '#673323', angle: 60, target: 30, rhythm: 470 },
  { food: '감자튀김', sauce: '케첩', color: '#bc3729', angle: 47, target: 30, rhythm: 400 },
  { food: '핫도그', sauce: '케첩', color: '#bc3729', angle: 53, target: 24, rhythm: 420 },
  { food: '감자튀김', sauce: '머스터드', color: '#da9b13', angle: 58, target: 36, rhythm: 390 },
  { food: '돈가스', sauce: '돈가스 소스', color: '#673323', angle: 64, target: 36, rhythm: 450 },
];

const duration = 7200;
const maxVolume = 60;
const $ = id => document.getElementById(id);
const ui = Object.fromEntries(
  ['angle','angle-number','sweet','volume','zone','fill','tap','serve','remaining','time','round',
   'food','best','scene','intro','results','grade','report','start','again','save','mute',
   'hint','feedback','download-status'].map(id => [id, $(id)])
);
const context = ui.scene.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const storage = {
  read(key) {
    try { return localStorage.getItem('sauce-bottle:' + key); } catch { return null; }
  },
  write(key, value) {
    try { localStorage.setItem('sauce-bottle:' + key, String(value)); } catch {}
  },
};

let best = Number(storage.read('best')) || 0;
let muted = storage.read('muted') === '1';
let audioContext;
let mode = 'intro';
let index = 0;
let angle = 43;
let volume = 0;
let began = 0;
let lastTap = null;
let lastImpact = 0;
let drops = [];
let splashed = false;
let scores = [];
let frame;
let transition;
let feedbackUntil;
let result;

const order = () => orders[index];
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const tolerance = () => index < 3 ? 9 : 7;
const rhythmWindow = () => index < 3 ? 155 : 135;

function updateMute() {
  ui.mute.textContent = muted ? '소리 꺼짐' : '소리 켜짐';
  ui.mute.setAttribute('aria-pressed', String(muted));
}

function unlockAudio() {
  if (muted) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  if (!audioContext) audioContext = new Audio();
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
}

function sound(name) {
  if (muted || !audioContext) return;
  const patterns = {
    knock: [[200,88,.057,0,'triangle',.19]],
    plop: [[480,130,.135,.025,'sine',.21]],
    splash: [[150,42,.26,0,'sawtooth',.15],[95,48,.28,.028,'triangle',.21]],
    good: [[540,550,.14,0,'sine',.12],[710,720,.2,.09,'sine',.12],[940,950,.3,.18,'sine',.11]],
    next: [[286,170,.15,0,'triangle',.08]],
  };
  for (const [frequency, end, length, delay, type, loudness] of patterns[name]) {
    const start = audioContext.currentTime + delay;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(end, start + length);
    gain.gain.setValueAtTime(loudness, start);
    gain.gain.exponentialRampToValueAtTime(.001, start + length);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + length);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function box(ctx, x, y, width, height, radius, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}

function drawFood(ctx, food) {
  ellipse(ctx, 476, 309, 171, 57, '#7947224d');
  ellipse(ctx, 466, 294, 169, 58, '#d0a991');
  ellipse(ctx, 466, 287, 169, 57, '#fff5de');
  ellipse(ctx, 466, 286, 139, 43, '#ca8d69');
  ellipse(ctx, 466, 287, 136, 41, '#f8e8cb');
  if (food === '오므라이스') {
    ellipse(ctx, 462, 280, 111, 39, '#a85228');
    ellipse(ctx, 462, 270, 110, 36, '#e7a529');
    ellipse(ctx, 454, 261, 95, 26, '#ffd45d');
    ellipse(ctx, 423, 252, 37, 8, '#ffe38a');
    for (let i = 0; i < 17; i++) {
      ellipse(ctx, 367 + i * 11.5, 281 + Math.sin(i / 16 * Math.PI) * 24, 4, 2.8, '#ffedb2');
    }
  } else if (food === '핫도그') {
    ctx.save();
    ctx.translate(467,273);
    ctx.rotate(-.13);
    box(ctx,-116,-29,232,63,31,'#a95b2e');
    box(ctx,-112,-34,224,56,28,'#efaf52');
    box(ctx,-102,-23,204,37,19,'#9c452c');
    box(ctx,-100,-28,200,24,12,'#d87945');
    box(ctx,-92,2,185,18,9,'#ffd38a');
    ctx.restore();
  } else if (food === '돈가스') {
    ellipse(ctx, 465, 281, 112, 39, '#864016');
    ellipse(ctx, 462, 273, 112, 37, '#d58831');
    for (let i = 0; i < 83; i++) {
      const theta = i * 2.39996;
      const radius = Math.sqrt(i / 83);
      ellipse(ctx, 462 + Math.cos(theta) * radius * 105, 273 + Math.sin(theta) * radius * 33,
        2 + i % 3, 1 + i % 2, i % 2 ? '#f1b457' : '#a86027');
    }
  } else {
    for (let i = 0; i < 15; i++) {
      ctx.save();
      ctx.translate(379 + (i * 29) % 167, 252 + (i * 13) % 54);
      ctx.rotate((i % 5 - 2) * .27);
      box(ctx,-24,-6,58 + i % 3 * 6,12,4,'#b97122');
      box(ctx,-24,-8,58 + i % 3 * 6,10,4,i % 2 ? '#f4ae36' : '#ffcd56');
      ctx.restore();
    }
  }
}

function drawBottle(ctx, degrees, flavor, color, x, y, scale, kick = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-degrees * Math.PI / 180);
  ctx.translate(0, -kick);
  ctx.scale(scale, scale);
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  const glass = ctx.createLinearGradient(-35,0,35,0);
  glass.addColorStop(0,'#a89d7e');
  glass.addColorStop(.2,'#fff1c8');
  glass.addColorStop(.65,'#f4d9ac');
  glass.addColorStop(1,'#a39175');
  ctx.beginPath();
  ctx.moveTo(-14,6);
  ctx.lineTo(-14,-22);
  ctx.quadraticCurveTo(-35,-35,-35,-53);
  ctx.lineTo(-35,-158);
  ctx.quadraticCurveTo(-35,-171,-23,-173);
  ctx.lineTo(23,-173);
  ctx.quadraticCurveTo(35,-171,35,-158);
  ctx.lineTo(35,-53);
  ctx.quadraticCurveTo(35,-35,14,-22);
  ctx.lineTo(14,6);
  ctx.closePath();
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = '#483127';
  ctx.stroke();
  box(ctx,-29,-107,58,71,16,color);
  box(ctx,-16,-51,32,46,9,color);
  box(ctx,-30,-132,60,67,7,'#fff4db','#51382c');
  ctx.fillStyle = color;
  ctx.font = '900 14px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(flavor === '돈가스 소스' ? '돈가스' : flavor,0,-104);
  ctx.font = '800 9px system-ui';
  ctx.fillText('소스',0,-89);
  box(ctx,-19,-6,38,13,5,'#a8a28c','#483127');
  box(ctx,-25,-158,6,19,3,'#fffbdf');
  ctx.restore();
}

function render(now = performance.now()) {
  const ctx = context;
  ctx.fillStyle = '#eac58d';
  ctx.fillRect(0,0,880,392);
  ctx.strokeStyle = '#9e633133';
  ctx.lineWidth = 2;
  for (const y of [49, 107, 165, 223, 281, 339]) {
    ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(880,y); ctx.stroke();
  }
  ctx.save();
  ctx.translate(449,286);
  ctx.rotate(-.13);
  box(ctx,-223,-68,446,129,11,'#a34636');
  box(ctx,-214,-58,428,109,7,'#d6785d');
  ctx.restore();
  drawFood(ctx,order().food);
  for (const drop of drops) {
    const age = reducedMotion.matches ? 1 : clamp((now - drop.start) / 180,0,1);
    const y = 199 + (drop.y - 199) * age;
    ellipse(ctx,440 + (drop.x - 440) * age,y,drop.size * (.48 + .52 * age),drop.size * .55,order().color);
    if (drop.size > 9 && age === 1) ellipse(ctx,drop.x - 3,y - 2,drop.size * .32,1.8,'#fff5cb59');
  }
  const kick = reducedMotion.matches ? 0 : Math.max(0,1 - (now - lastImpact) / 135) * 13;
  drawBottle(ctx,angle,order().sauce,order().color,438,193,1.02,kick);
}

function updateReadouts() {
  const current = order();
  const range = tolerance();
  ui.round.textContent = '접시 ' + (index + 1) + ' / ' + orders.length;
  ui.food.textContent = current.food + ' · ' + current.sauce;
  ui.best.textContent = best;
  ui.angle.value = angle;
  ui.angle.setAttribute('aria-valuetext', angle + '도, 적정 ' + (current.angle - range) + '도에서 ' + (current.angle + range) + '도');
  ui['angle-number'].textContent = angle + '°';
  ui.sweet.style.left = ((current.angle - range - 15) / 70 * 100) + '%';
  ui.sweet.style.width = (2 * range / 70 * 100) + '%';
  ui.zone.style.left = ((current.target - 4) / maxVolume * 100) + '%';
  ui.zone.style.width = (8 / maxVolume * 100) + '%';
  ui.fill.style.width = (Math.min(maxVolume,volume) / maxVolume * 100) + '%';
  ui.volume.textContent = volume + ' / ' + current.target + ' mL';
}

function setEnabled(enabled) {
  for (const control of [ui.angle,ui.tap,ui.serve]) control.disabled = !enabled;
}

function startRound() {
  mode = 'play';
  began = performance.now();
  angle = order().angle - 12;
  volume = 0;
  drops = [];
  splashed = false;
  lastTap = null;
  lastImpact = 0;
  ui.intro.hidden = true;
  ui.results.hidden = true;
  ui.feedback.textContent = '';
  ui.hint.textContent = '기울기를 초록 구간에 맞추고 첫 톡!';
  setEnabled(true);
  updateReadouts();
  ui.tap.focus({preventScroll:true});
  tick(began);
}

function startGame() {
  unlockAudio();
  clearTimeout(transition);
  cancelAnimationFrame(frame);
  index = 0;
  scores = [];
  ui['download-status'].textContent = '';
  startRound();
}

function tick(now) {
  if (mode !== 'play') return;
  const left = Math.max(0,duration - (now - began));
  if (!left) { finishRound(true); return; }
  ui.time.textContent = (left / 1000).toFixed(1) + '초';
  ui.remaining.style.transform = 'scaleX(' + left / duration + ')';
  const gap = lastTap === null ? Infinity : now - lastTap;
  const ready = lastTap === null || gap >= order().rhythm - rhythmWindow();
  ui.tap.classList.toggle('ready',ready);
  ui.tap.textContent = ready ? '톡! 두드리기' : '한 박자 쉬기';
  if (now > feedbackUntil) ui.feedback.textContent = '';
  render(now);
  frame = requestAnimationFrame(tick);
}

function adjustAngle(value) {
  if (mode !== 'play') return;
  angle = clamp(value,15,85);
  updateReadouts();
  if (volume === 0) ui.hint.textContent = Math.abs(angle - order().angle) <= tolerance()
    ? '좋은 기울기! 병 바닥을 톡 두드리세요.' : '기울기를 초록 구간에 맞추세요.';
}

function tap() {
  if (mode !== 'play') return;
  const now = performance.now();
  if (now - began >= duration) { finishRound(true); return; }
  unlockAudio();
  const gap = lastTap === null ? Infinity : now - lastTap;
  const sharp = angle > order().angle + tolerance();
  const shallow = angle < order().angle - tolerance();
  const early = gap < order().rhythm - rhythmWindow();
  lastTap = now;
  lastImpact = now;
  let amount;
  let message;
  sound('knock');
  if (shallow) {
    amount = 0;
    message = '톡… 조금 더 기울여요';
  } else if (sharp || early) {
    amount = sharp && early ? 25 : 17;
    splashed = true;
    message = sharp ? '퍽! 너무 기울었어요' : '퍽! 너무 빨리 쳤어요';
    sound('splash');
  } else {
    amount = 6;
    message = '퐁! +6 mL';
    sound('plop');
  }
  volume += amount;
  for (let i = 0; i < Math.ceil(amount / 3); i++) {
    const n = drops.length + 1;
    const spread = amount > 6 ? 130 : 78;
    drops.push({x:466 + Math.sin(n * 2.4) * spread * Math.min(1,n / 14),
      y:267 + Math.cos(n * 1.77) * (amount > 6 ? 38 : 20),
      size:amount > 6 ? 5 + n % 10 : 7 + n % 5,start:now});
  }
  ui.feedback.textContent = message;
  feedbackUntil = now + 720;
  ui.hint.textContent = Math.abs(volume - order().target) <= 4
    ? '초록 구간 도착! 접시를 내세요.' : volume > order().target + 4
      ? '목표량을 넘겼어요. 접시를 내고 다음에 만회해요.'
      : amount === 0 || amount > 6 ? message : '초록 버튼을 기다렸다가 다음 톡!';
  updateReadouts();
}

function finishRound(timedOut = false) {
  if (mode !== 'play') return;
  mode = 'between';
  cancelAnimationFrame(frame);
  setEnabled(false);
  const difference = Math.abs(volume - order().target);
  const perfect = difference <= 4 && !splashed;
  const score = volume ? clamp(100 - Math.max(0,difference - 4) * 5 - (splashed ? 25 : 0),0,100) : 0;
  scores.push({ score, perfect, splashed, volume });
  ui.feedback.textContent = perfect ? '딱 맞았어요! +100' : (timedOut ? '시간 끝! ' : '접시 완료! ') + '+' + score;
  ui.hint.textContent = '이번 접시 ' + score + '점 · 누적 ' + scores.reduce((sum, dish) => sum + dish.score,0) + '점';
  if (timedOut) {
    ui.time.textContent = '0.0초';
    ui.remaining.style.transform = 'scaleX(0)';
  }
  sound(perfect ? 'good' : 'next');
  render();
  transition = setTimeout(() => {
    if (index === orders.length - 1) { finishGame(); return; }
    index++;
    startRound();
  },720);
}

function finishGame() {
  mode = 'result';
  const score = scores.reduce((sum,dish) => sum + dish.score,0);
  const perfect = scores.filter(dish => dish.perfect).length;
  const splashes = scores.filter(dish => dish.splashed).length;
  const title = perfect === 7 ? '유리병 명인' : score >= 500 ? '소스 조절 달인' : score >= 300 ? '분식집 에이스' : '유리병 수습생';
  result = { score, perfect, splashes, title };
  if (score > best) { best = score; storage.write('best',score); }
  ui.best.textContent = best;
  ui.grade.textContent = title;
  ui.report.textContent = score + '점 / 700점 · 딱 맞춘 접시 ' + perfect + '/7 · 퍽 쏟은 접시 ' + splashes;
  ui.hint.textContent = '7접시 조리 끝!';
  ui.results.hidden = false;
  ui.feedback.textContent = '';
  ui.again.focus({preventScroll:true});
}

function saveCard() {
  if (!result) return;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f1cc92';
  ctx.fillRect(0,0,1080,1350);
  for (let y = 24; y < 1350; y += 28) {
    for (let x = 24; x < 1080; x += 28) ellipse(ctx,x,y,2,2,'#ad734b');
  }
  ctx.lineWidth = 7;
  box(ctx,62,65,956,1220,34,'#fff5df','#382722');
  box(ctx,88,91,904,1168,24,'#fff5df','#bc8155');
  const write = (content,y,size,color = '#382722') => {
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.font = '900 ' + size + 'px system-ui, sans-serif';
    ctx.fillText(content,540,y);
  };
  write('밈집 분식  ·  소스 조절 인증서',202,36);
  write(result.title,337,95,'#aa3027');
  write(result.score + ' / 700점',443,64);
  ctx.save();
  ctx.translate(-220,235);
  ctx.scale(1.55,1.55);
  drawFood(ctx,'오므라이스');
  for (let i = 0; i < 7; i++) ellipse(ctx,420 + i * 13,270 + Math.sin(i) * 8,11,5,'#bc3729');
  drawBottle(ctx,57,'케첩','#bc3729',448,215,1.04);
  ctx.restore();
  write('딱 맞춘 접시 ' + result.perfect + ' / 7',979,51,'#236843');
  write('퍽 쏟은 접시 ' + result.splashes + '  ·  최고 기록 ' + best + '점',1055,36);
  write('톡톡 딱!',1180,56,'#aa3027');
  canvas.toBlob(blob => {
    if (!blob) { ui['download-status'].textContent = '이미지를 만들지 못했어요.'; return; }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sauce-bottle-' + result.score + '.png';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url),30000);
    ui['download-status'].textContent = 'PNG 다운로드를 시작했어요.';
  },'image/png');
}

ui.start.addEventListener('click',startGame);
ui.again.addEventListener('click',startGame);
ui.angle.addEventListener('input',() => adjustAngle(Number(ui.angle.value)));
ui.tap.addEventListener('click',tap);
ui.serve.addEventListener('click',() => finishRound());
ui.save.addEventListener('click',saveCard);
ui.mute.addEventListener('click',() => {
  muted = !muted;
  storage.write('muted',muted ? 1 : 0);
  updateMute();
  if (muted) audioContext?.suspend().catch(() => {});
  else unlockAudio();
});
document.addEventListener('keydown',event => {
  if (mode !== 'play' || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    adjustAngle(angle + (event.key === 'ArrowLeft' ? -3 : 3));
  }
  if (event.code === 'Space' && event.target !== ui.mute) {
    event.preventDefault();
    if (!event.repeat) tap();
  }
  if (event.key === 'Enter' && event.target !== ui.mute) {
    event.preventDefault();
    if (!event.repeat) finishRound();
  }
});

setEnabled(false);
updateMute();
updateReadouts();
render();
