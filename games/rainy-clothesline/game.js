'use strict';

const $ = id => document.getElementById(id);
const duration = 45;
const dryEnough = 85;
const storageKey = 'rainy-clothesline.v1';
const types = ['shirt', 'towel', 'pants', 'towel', 'pants', 'shirt'];
const colors = ['#f4d56e', '#e99e91', '#99bfbc', '#a7b8dc', '#e7ad7d', '#bfd291'];
const names = ['티셔츠', '수건', '바지', '수건', '바지', '티셔츠'];
const number = new Intl.NumberFormat('ko-KR');
let audioContext;
let round;
let frame;
let best = 0;
let muted = false;

function readSettings() {
  try {
    return JSON.parse(localStorage.getItem(storageKey));
  } catch {
    return null;
  }
}

function syncBest() {
  const saved = readSettings()?.best;
  if (Number.isSafeInteger(saved) && saved > best) best = saved;
}

function remember() {
  syncBest();
  try {
    localStorage.setItem(storageKey, JSON.stringify({ best, muted }));
  } catch {
    // The current session keeps the record in memory.
  }
}

function showRecord() {
  const label = `최고 기록 ${number.format(best)}점`;
  $('intro-record').textContent = label;
  $('result-record').textContent = label;
}

function showSound() {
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
    // A sound device is optional.
  }
}

function effect(kind) {
  if (muted || audioContext?.state !== 'running') return;
  const notes = { dry: [550, 730], save: [620, 830, 1100], wet: [230, 170], end: [500, 630, 795] };
  for (const [index, frequency] of notes[kind].entries()) {
    const at = audioContext.currentTime + index * .065;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = kind === 'wet' ? 'triangle' : 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.001, at);
    gain.gain.exponentialRampToValueAtTime(.13, at + .013);
    gain.gain.exponentialRampToValueAtTime(.001, at + .16);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(at);
    oscillator.stop(at + .17);
  }
}

const slotViews = types.map((type, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'slot';
  button.style.setProperty('--cloth', colors[index]);
  button.innerHTML = `<span class="clip" aria-hidden="true"></span><span class="garment ${type}" aria-hidden="true"></span><kbd class="key">${index + 1}</kbd><span class="level"></span><span class="drybar" aria-hidden="true"><i></i></span><span class="state"></span>`;
  $('rack').append(button);
  button.addEventListener('click', () => collect(index));
  return {
    button, level: button.querySelector('.level'), fill: button.querySelector('.drybar i'),
    label: button.querySelector('.state')
  };
});

function show(screen) {
  for (const item of ['intro', 'play', 'result']) $(item).hidden = item !== screen;
}

function rainCenter(elapsed) {
  const travel = (.205 * elapsed + .0016 * elapsed ** 2) % 2.72;
  return -.18 + Math.min(travel, 2.72 - travel);
}

function rainAt(index, elapsed) {
  const x = (index % 3 + .5) / 3;
  const close = t => Math.abs(rainCenter(t) - x) < .16;
  const raining = close(elapsed);
  const imminent = !raining && (close(elapsed + .45) || close(elapsed + .9));
  return { raining, imminent };
}

function simulate(until) {
  while (round.elapsed < until) {
    const step = Math.min(.05, until - round.elapsed);
    round.elapsed += step;
    round.slots.forEach((slot, index) => {
      if (slot.refillAt) {
        if (round.elapsed >= slot.refillAt) {
          slot.refillAt = 0;
          slot.dry = 32 + Math.random() * 27;
        }
        return;
      }
      const { raining } = rainAt(index, round.elapsed);
      slot.dry = Math.max(0, Math.min(100, slot.dry + step * (raining ? -36 : 13 + index % 3 * 2)));
    });
  }
}

function render() {
  const elapsed = round.elapsed;
  const time = `${Math.ceil(duration - elapsed)}초`;
  if ($('time').textContent !== time) $('time').textContent = time;
  $('storm').style.transform = `translateX(${(rainCenter(elapsed) - .16) * 312.5}%)`;
  round.slots.forEach((slot, index) => {
    const view = slotViews[index];
    const { raining, imminent } = rainAt(index, elapsed);
    const ready = slot.dry >= dryEnough;
    const state = slot.refillAt ? 'empty' : raining ? 'rain' : ready && imminent ? 'warning' : ready ? 'ready' : 'drying';
    const label = { empty: '새 빨래 준비 중', rain: '비 맞는 중', warning: '비 코앞 · +50점', ready: '지금 걷기', drying: '건조 중' }[state];
    const level = slot.refillAt ? '—' : `${Math.floor(slot.dry)}%`;
    if (view.button.dataset.state !== state || view.level.textContent !== level) {
      view.button.dataset.state = state;
      view.level.textContent = level;
      view.label.textContent = label;
      view.button.setAttribute('aria-disabled', String(state === 'empty'));
      view.button.setAttribute('aria-label', `${index + 1}번 ${names[index]} ${level} ${label}`);
      view.fill.style.transform = `scaleX(${slot.refillAt ? 0 : slot.dry / 100})`;
    }
  });
}

function tick(now) {
  simulate(Math.min(duration, Math.max(0, (now - round.started) / 1000)));
  render();
  if (round.elapsed >= duration) finish();
  else frame = requestAnimationFrame(tick);
}

function start(event) {
  enableAudio();
  cancelAnimationFrame(frame);
  round = {
    active: true, started: performance.now(), elapsed: 0, score: 0, dry: 0, saves: 0,
    slots: [91, 76, 93, 64, 90, 56].map(dry => ({ dry, refillAt: 0 }))
  };
  $('feedback').textContent = '마른 빨래부터 골라 보세요.';
  $('save-status').textContent = '';
  $('score').textContent = '0';
  $('count').textContent = '0장';
  show('play');
  render();
  if (event.detail === 0) slotViews[0].button.focus({ preventScroll: true });
  frame = requestAnimationFrame(tick);
}

function collect(index) {
  if (!round?.active) return;
  simulate(Math.min(duration, (performance.now() - round.started) / 1000));
  if (round.elapsed >= duration) {
    render();
    finish();
    return;
  }
  const slot = round.slots[index];
  if (slot.refillAt) return;
  const { imminent } = rainAt(index, round.elapsed);
  if (slot.dry < dryEnough) {
    $('feedback').textContent = `덜 말랐어요 · ${Math.floor(slot.dry)}% · 0점`;
    effect('wet');
  } else {
    round.score += imminent ? 150 : 100;
    round.dry++;
    if (imminent) round.saves++;
    $('feedback').textContent = imminent ? '소나기 직전 구조! +150점' : '마른 빨래 구조! +100점';
    $('score').textContent = number.format(round.score);
    $('count').textContent = `${round.dry}장`;
    effect(imminent ? 'save' : 'dry');
    if (round.score > best) {
      best = round.score;
      remember();
    }
  }
  slot.refillAt = round.elapsed + .85;
  render();
}

function finish() {
  if (!round.active) return;
  round.active = false;
  cancelAnimationFrame(frame);
  syncBest();
  showRecord();
  $('final-score').textContent = number.format(round.score);
  $('final-count').textContent = `${round.dry}장`;
  $('final-saves').textContent = `${round.saves}회`;
  show('result');
  $('result-title').focus({ preventScroll: true });
  effect('end');
}

function certificate() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  const ink = '#173348';
  function text(label, x, y, size, color = ink) {
    ctx.fillStyle = color;
    ctx.font = `800 ${size}px system-ui, "Noto Sans CJK KR", sans-serif`;
    ctx.fillText(label, x, y, 940);
  }
  ctx.fillStyle = '#dcecf2';
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.strokeStyle = '#bad7e3';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let x = -500; x < 1500; x += 28) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x - 280, 1350);
  }
  ctx.stroke();
  ctx.fillStyle = '#f8f9ed';
  ctx.fillRect(57, 57, 966, 1236);
  ctx.strokeStyle = ink;
  ctx.strokeRect(57, 57, 966, 1236);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  text('장마철 빨래 걷기 45초', 540, 173, 42, '#206149');
  text('빨래 구조 인증서', 540, 324, 100);
  ctx.fillStyle = '#8fa9ac';
  ctx.fillRect(130, 445, 820, 2);
  text('이번 점수', 540, 525, 36);
  text(`${number.format(round.score)}점`, 540, 641, 118, '#206149');
  text(`마른 빨래 ${round.dry}장`, 320, 802, 41);
  text(`아슬아슬 ${round.saves}회`, 760, 802, 41);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(180, 967);
  ctx.quadraticCurveTo(540, 1023, 900, 967);
  ctx.stroke();
  for (const [index, color] of colors.slice(0, 5).entries()) {
    const x = 255 + 120 * index;
    ctx.fillStyle = color;
    ctx.fillRect(x, 985, 91, 112);
    ctx.fillStyle = '#90623c';
    ctx.fillRect(x + 40, 977, 11, 25);
  }
  text(new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long' }).format(new Date()), 540, 1183, 33);
  return canvas;
}

function saveCertificate() {
  try {
    const link = document.createElement('a');
    link.download = 'rainy-clothesline-certificate.png';
    link.href = certificate().toDataURL('image/png');
    document.body.append(link);
    link.click();
    link.remove();
    $('save-status').textContent = '인증서 PNG 다운로드를 요청했어요.';
  } catch {
    $('save-status').textContent = '저장하지 못했어요. 다시 눌러 주세요.';
  }
}

document.addEventListener('keydown', event => {
  if (!round?.active || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const index = '123456'.indexOf(event.key);
  if (event.key.length !== 1 || index < 0) return;
  event.preventDefault();
  collect(index);
});
$('sound').addEventListener('click', () => {
  muted = !muted;
  remember();
  showSound();
  enableAudio();
});
$('start').addEventListener('click', start);
$('retry').addEventListener('click', start);
$('save').addEventListener('click', saveCertificate);
window.addEventListener('storage', event => {
  if (event.key !== storageKey) return;
  syncBest();
  showRecord();
});
syncBest();
muted = readSettings()?.muted === true;
showRecord();
showSound();
