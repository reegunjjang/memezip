'use strict';

const get = id => document.getElementById(id);
const scene = get('scene').getContext('2d');
const overlay = get('overlay');
const notice = get('notice');
const startButton = get('start');
const saveButton = get('save');
const left = get('left');
const right = get('right');
const sound = get('sound');
const stationTime = 9;
const recordKey = 'subway-balance-record-v1';
const muteKey = 'subway-balance-muted-v1';
const buttons = new Map([['ArrowLeft', left], ['ArrowRight', right]]);
const keys = new Set();
const pointers = new Map();

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

const saved = read(recordKey);
const record = {
  time: Number.isFinite(saved?.time) ? Math.max(0, saved.time) : 0,
  stops: Number.isInteger(saved?.stops) ? Math.max(0, saved.stops) : 0
};
let muted = read(muteKey) === true;
let audio;
let run;
let result;
let frameId = 0;
let lastFrame = 0;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

function createAudio() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  const ctx = new Context();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  const wheels = ctx.createBufferSource();
  wheels.buffer = noise;
  wheels.loop = true;
  const low = ctx.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 245;
  const roll = ctx.createGain();
  roll.gain.value = .23;
  wheels.connect(low).connect(roll).connect(master);
  wheels.start();
  const rumble = ctx.createOscillator();
  rumble.type = 'triangle';
  rumble.frequency.value = 47;
  const motor = ctx.createGain();
  motor.gain.value = .105;
  rumble.connect(motor).connect(master);
  rumble.start();
  const wheelJoints = ctx.createOscillator();
  wheelJoints.frequency.value = 8;
  const motion = ctx.createGain();
  motion.gain.value = .09;
  wheelJoints.connect(motion).connect(roll.gain);
  wheelJoints.start();
  return { ctx, master, noise };
}

function setSound() {
  sound.textContent = muted ? '소리 꺼짐' : '소리 켜짐';
  sound.setAttribute('aria-pressed', String(muted));
  if (!audio) return;
  const { ctx, master } = audio;
  master.gain.setTargetAtTime(!muted && run && !document.hidden ? .42 : 0, ctx.currentTime, .04);
}

function unlockAudio() {
  if (muted) return;
  try {
    audio ||= createAudio();
    audio?.ctx.resume().catch(() => {});
  } catch {}
}

function squeal() {
  if (!audio || muted) return;
  const { ctx, master, noise } = audio;
  const now = ctx.currentTime;
  const scrape = ctx.createBufferSource();
  scrape.buffer = noise;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 15;
  band.frequency.setValueAtTime(2300, now);
  band.frequency.exponentialRampToValueAtTime(720, now + .63);
  const squeak = ctx.createOscillator();
  squeak.type = 'triangle';
  squeak.frequency.setValueAtTime(1440, now);
  squeak.frequency.exponentialRampToValueAtTime(540, now + .63);
  const env = ctx.createGain();
  env.gain.setValueAtTime(.001, now);
  env.gain.exponentialRampToValueAtTime(.19, now + .045);
  env.gain.exponentialRampToValueAtTime(.001, now + .66);
  scrape.connect(band).connect(env);
  squeak.connect(env).connect(master);
  scrape.start();
  squeak.start();
  scrape.stop(now + .68);
  squeak.stop(now + .68);
}

function updateButtons() {
  for (const [key, button] of buttons) {
    button.toggleAttribute('data-held', keys.has(key) || [...pointers.values()].includes(button));
  }
}

function clearInputs() {
  keys.clear();
  pointers.clear();
  updateButtons();
}

for (const button of buttons.values()) {
  button.addEventListener('pointerdown', event => {
    if (!run || event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, button);
    updateButtons();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, event => {
      pointers.delete(event.pointerId);
      updateButtons();
    });
  }
  button.addEventListener('contextmenu', event => event.preventDefault());
}

window.addEventListener('keydown', event => {
  if (!run || !buttons.has(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  keys.add(event.key);
  updateButtons();
});
window.addEventListener('keyup', event => {
  if (keys.delete(event.key)) updateButtons();
});
window.addEventListener('blur', clearInputs);
document.addEventListener('visibilitychange', () => {
  clearInputs();
  lastFrame = 0;
  setSound();
});
sound.addEventListener('click', () => {
  muted = !muted;
  write(muteKey, muted);
  unlockAudio();
  setSound();
});

function makeSegment(index) {
  const curveSide = index === 0 || Math.random() < .5 ? 1 : -1;
  return {
    curveStart: index === 0 ? 2.5 : 1.6 + Math.random() * 1.4,
    curveSide,
    brakeAt: index === 0 ? 6.8 : 5.2 + Math.random() * 2.3,
    brakeSide: index === 0 || Math.random() < .5 ? curveSide : -curveSide,
    braked: false
  };
}

function updateRecord() {
  get('best').textContent = record.time.toFixed(1) + '초 · ' + record.stops + '역';
}

function showNotice(kind, message) {
  if (notice.textContent !== message) notice.textContent = message;
  notice.dataset.kind = kind;
  notice.hidden = !message;
}

function updateHUD() {
  const { time, stops, lean } = run;
  get('timer').textContent = time.toFixed(1) + '초';
  get('stops').textContent = stops + '역';
  get('distance').value = time - stops * stationTime;
  get('distance-text').textContent = Math.ceil((stops + 1) * stationTime - time) + '초';
  const balance = get('balance');
  const percent = Math.max(-100, Math.min(100, Math.round(lean * 100)));
  balance.style.setProperty('--marker', (50 + percent * .47) + '%');
  balance.setAttribute('aria-valuenow', String(percent));
}

function begin() {
  if (run) return;
  unlockAudio();
  clearInputs();
  run = { time: 0, stops: 0, lean: 0, speed: 0, segment: makeSegment(0) };
  lastFrame = 0;
  overlay.hidden = true;
  showNotice('route', '출발 · 무게중심을 가운데로');
  updateHUD();
  setSound();
  frameId = requestAnimationFrame(step);
}

function finish() {
  clearInputs();
  cancelAnimationFrame(frameId);
  const { stops, time } = run;
  const isBest = time > record.time || stops > record.stops;
  record.time = Math.max(record.time, time);
  record.stops = Math.max(record.stops, stops);
  write(recordKey, record);
  updateRecord();

  const rank = stops >= 7 ? '만원행 코어 전설' : stops >= 4 ? '급정거 내성 보유자'
    : stops >= 1 ? '양발 출근러' : '하체 코어 수습생';
  result = { time, stops, rank };
  run = null;
  setSound();
  showNotice('', '');
  get('ticket-label').textContent = isBest ? '균형을 잃었어요 · 새 최고 기록' : '균형을 잃었어요';
  get('ticket-title').textContent = rank;
  get('ticket-copy').textContent = time.toFixed(1) + '초 생존 · ' + stops + '정거장 통과';
  startButton.textContent = '다시 타기 →';
  saveButton.hidden = false;
  overlay.hidden = false;
  startButton.focus({ preventScroll: true });
}

function step(timestamp) {
  const dt = lastFrame && !document.hidden ? Math.min(.05, (timestamp - lastFrame) / 1000) : 0;
  lastFrame = timestamp;
  run.time += dt;
  const stops = Math.floor(run.time / stationTime);
  if (stops > run.stops) {
    run.stops = stops;
    run.segment = makeSegment(stops);
  }
  const phase = run.time - stops * stationTime;
  const s = run.segment;
  const difficulty = 1 + Math.min(stops, 10) * .06;
  const curvePhase = (phase - s.curveStart) / 1.95;
  const curve = curvePhase > 0 && curvePhase < 1 ? Math.sin(Math.PI * curvePhase) * s.curveSide : 0;
  const brakePhase = phase - s.brakeAt;
  const braking = brakePhase >= 0 && brakePhase < .72;
  if (braking && !s.braked) {
    s.braked = true;
    run.speed += s.brakeSide * .93 * difficulty;
    squeal();
  }
  const force = .27 * Math.sin(run.time * 2.3) + curve * 1.14 * difficulty
    + (braking ? s.brakeSide * (2.15 - brakePhase * 1.3) * difficulty : 0);
  const control = Number(right.hasAttribute('data-held')) - Number(left.hasAttribute('data-held'));
  run.speed += (force + 3.75 * control + 1.2 * run.lean - 3.35 * run.speed) * dt;
  run.lean += run.speed * dt;

  if (brakePhase >= -.95 && brakePhase < .72) {
    const direction = s.brakeSide > 0 ? '← 왼쪽' : '오른쪽 →';
    showNotice('brake', (braking ? '끼이익!' : '급정거 예고!') + ' ' + direction + ' 눌러 버티기');
  } else if (curve || (curvePhase > -.3 && curvePhase <= 0)) {
    const direction = s.curveSide > 0 ? '← 왼쪽' : '오른쪽 →';
    showNotice('route', (s.curveSide > 0 ? '왼쪽' : '오른쪽') + ' 커브 · ' + direction + ' 눌러 버티기');
  } else if (phase < .9) {
    showNotice('route', stops ? stops + '번째 역 통과!' : '출발 · 무게중심을 가운데로');
  } else {
    showNotice('', '');
  }

  const tilt = reduceMotion.matches ? 0 : force * -.025;
  SubwayArt.train(scene, reduceMotion.matches ? 0 : run.time, tilt, run.lean, braking);
  updateHUD();
  if (Math.abs(run.lean) >= 1) finish();
  else frameId = requestAnimationFrame(step);
}

startButton.addEventListener('click', begin);
saveButton.addEventListener('click', () => {
  if (!result) return;
  const { time, stops, rank } = result;
  const link = document.createElement('a');
  link.href = SubwayArt.certificate(time, stops, rank).toDataURL('image/png');
  link.download = '지하철-하체-코어-인증서.png';
  document.body.append(link);
  link.click();
  link.remove();
});

updateRecord();
setSound();
SubwayArt.train(scene, 0, -.025, .58);
