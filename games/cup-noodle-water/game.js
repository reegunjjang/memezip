'use strict';
(() => {
const $ = id => document.getElementById(id);
const W = 400, H = 520;            // 논리 좌표
const CUP = { top: 250, bottom: 480, topW: 250, botW: 186, cx: 200, mm: 100 };
const PX = (CUP.bottom - CUP.top) / CUP.mm;
const DELAY = 0.16;                // 꼭지에서 컵까지 물이 떨어지는 시간(초)
const BEST_KEY = 'cupNoodleWater.best.v1', MUTE_KEY = 'cupNoodleWater.mute';

const ROUNDS = [
  { name: '투명 컵 · 몸풀기', speed: 22, alpha: 1 },
  { name: '반투명 컵 · 수압 상승', speed: 30, alpha: .38 },
  { name: '뜨거운 김 주의보', speed: 25, alpha: .85, steam: true },
  { name: '붓는 순간 불투명! 소리를 들으세요', speed: 24, alpha: 1, frost: true },
  { name: '수압 난조 + 김', speed: 27, alpha: .6, steam: true, wobble: .55 },
];

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* 저장 불가 환경 */ } },
};
function loadBest() {
  try {
    const b = JSON.parse(store.get(BEST_KEY));
    if (b && Number.isFinite(b.avg) && Number.isFinite(b.single)) return b;
  } catch { /* 손상된 값 무시 */ }
  return null;
}

// phase: start | ready | pour | settle | result | final
let phase = 'start', round = 0, results = [], target = 60, phaseOff = 0;
let pressAt = 0, hold = 0, resultAt = 0, frost = 0, puffs = [], source = null;

/* ---------- 물 양: 누른 시간 → mm ---------- */
function flowAt(t, r = ROUNDS[round]) {
  const ramp = Math.min(1, .35 + t * 4);
  const wob = r.wobble ? r.wobble * (.65 * Math.sin(t * 4.3 + phaseOff) + .35 * Math.sin(t * 9.1 + phaseOff * 2)) : 0;
  return r.speed * ramp * (1 + wob);
}
function volume(t) {
  let v = 0;
  for (let s = 0; s < t; s += .002) v += flowAt(s) * Math.min(.002, t - s);
  return v;
}

/* ---------- 소리 ---------- */
let ac = null, muted = store.get(MUTE_KEY) === '1', snd = null;
function audio() {
  if (muted) return null;
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ac = new C();
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function startPourSound() {
  const a = audio(); if (!a || snd) return;
  const buf = a.createBuffer(1, a.sampleRate, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (.7 + .3 * Math.sin(i / 260) * Math.sin(i / 1370));
  const src = a.createBufferSource(); src.buffer = buf; src.loop = true;
  const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3; bp.frequency.value = 420;
  const g = a.createGain(); g.gain.setValueAtTime(0, a.currentTime); g.gain.linearRampToValueAtTime(.28, a.currentTime + .08);
  src.connect(bp).connect(g).connect(a.destination); src.start();
  snd = { src, bp, g };
}
function stopPourSound() {
  if (!snd) return;
  const t = ac.currentTime;
  snd.g.gain.cancelScheduledValues(t); snd.g.gain.setValueAtTime(snd.g.gain.value, t);
  snd.g.gain.linearRampToValueAtTime(0, t + .1); snd.src.stop(t + .12); snd = null;
}
function beep(freqs) {
  const a = audio(); if (!a) return;
  freqs.forEach((f, i) => {
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * .1;
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .22);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + .25);
  });
}
function paintMute() {
  $('mute').textContent = muted ? '🔇 음소거' : '🔊 소리';
  $('mute').setAttribute('aria-pressed', muted);
}

/* ---------- 진행 ---------- */
function newRound() {
  phase = 'ready'; hold = 0; frost = 0; puffs = [];
  target = Math.round((48 + Math.random() * 30) * 10) / 10;
  phaseOff = Math.random() * 6.28;
  $('roundLabel').textContent = `${round + 1} / 5 라운드`;
  $('condLabel').textContent = ROUNDS[round].name;
  $('result').hidden = true; $('lever').hidden = false; $('lever').disabled = false;
  $('lever').firstChild.textContent = '꾹 눌러 물 붓기';
}
function startGame() {
  round = 0; results = []; $('start').hidden = true; $('final').hidden = true; audio(); newRound();
}
function press(src, stamp) {
  if (phase !== 'ready') return;
  phase = 'pour'; source = src; pressAt = stamp;
  $('lever').firstChild.textContent = '손 떼면 멈춤';
  $('lever').classList.add('on'); startPourSound();
}
function release(src, stamp) {
  if (phase !== 'pour' || src !== source) return;
  hold = Math.max(0, (stamp - pressAt) / 1000);
  $('lever').classList.remove('on');
  if (hold < .15) {
    phase = 'ready'; hold = 0; frost = 0; stopPourSound();
    $('lever').firstChild.textContent = '톡 말고 꾸욱!'; return;
  }
  phase = 'settle'; $('lever').disabled = true;
}
function finishRound() {
  stopPourSound();
  const level = volume(hold), over = level >= CUP.mm;
  const diff = over ? CUP.mm - target : level - target;
  const err = Math.round((Math.abs(diff) + (over ? 10 : 0)) * 10) / 10;
  results.push({ err, diff: over ? err : Math.round(diff * 10) / 10, over });
  phase = 'result'; resultAt = performance.now(); frost = 0; puffs = [];
  const sign = diff > 0 ? '+' : '-';
  $('resultMain').textContent = over ? '🌊 넘쳤다!' : err === 0 ? '🎯 0.0mm 완벽!' : `${sign}${err.toFixed(1)}mm`;
  $('resultMain').style.color = err <= 2 ? '#7dffa0' : err <= 6 ? '#ffd33d' : '#ff8a75';
  $('resultSub').textContent = over ? `편의점 바닥이 국물 맛집 (오차 ${err.toFixed(1)}mm 처리)`
    : err <= 2 ? '점장님이 조용히 박수를 칩니다' : err <= 6 ? (diff > 0 ? '살짝 싱겁지만 먹을 만해요' : '살짝 짜지만 먹을 만해요')
    : diff > 0 ? '국물이 아니라 한강입니다' : '이건 거의 생라면이에요';
  $('next').textContent = round === 4 ? '인증서 받기' : '다음 컵';
  $('lever').hidden = true; $('result').hidden = false;
  beep(err <= 2 ? [660, 880, 1320] : err <= 6 ? [520, 660] : [260, 180]);
}
function next() {
  if (phase !== 'result' || performance.now() - resultAt < 350) return;
  if (round < 4) { round++; newRound(); } else showFinal();
}

const average = () => results.reduce((s, r) => s + r.err, 0) / results.length;
function grade(avg) {
  if (avg <= 2) return { name: '황금비율 장인', color: '#c98a00', line: '물선이 당신 눈치를 봅니다' };
  if (avg <= 6) return { name: '짜파게티급', color: '#5a3418', line: '버릴 물과 남길 물을 아는 사람' };
  return { name: '한강물', color: '#1668b3', line: '컵라면에서 유람선이 뜹니다' };
}
function showFinal() {
  phase = 'final';
  const avg = Math.round(average() * 100) / 100, single = Math.min(...results.map(r => r.err));
  const old = loadBest();
  const best = { avg: old ? Math.min(old.avg, avg) : avg, single: old ? Math.min(old.single, single) : single };
  store.set(BEST_KEY, JSON.stringify(best));
  const isNew = !old || avg < old.avg;
  $('certImg').src = drawCert(avg, best, isNew).toDataURL('image/png');
  $('bestFinal').textContent = `${isNew ? '🏆 신기록! ' : ''}최고 평균 ${best.avg.toFixed(2)}mm · 최고 한 컵 ${best.single.toFixed(1)}mm`;
  $('final').hidden = false;
}

/* ---------- 인증서 1080×1350 ---------- */
let cert = null;
function drawCert(avg, best, isNew) {
  const c = cert = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const g = c.getContext('2d'), F = 'system-ui,"Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",sans-serif';
  const text = (s, x, y, size, color = '#2b2118', weight = 700, align = 'center') => {
    g.font = `${weight} ${size}px ${F}`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y);
  };
  g.fillStyle = '#fff6df'; g.fillRect(0, 0, 1080, 1350);
  g.strokeStyle = '#e8432e'; g.lineWidth = 26; g.strokeRect(30, 30, 1020, 1290);
  g.lineWidth = 4; g.strokeRect(62, 62, 956, 1226);
  text('24시 밈집 편의점 공인', 540, 145, 34, '#e8432e');
  text('컵라면 소믈리에 인증서', 540, 240, 72, '#2b2118', 900);
  const gr = grade(avg);
  text(gr.name, 540, 405, 112, gr.color, 900);
  text(gr.line, 540, 472, 34, '#7a6a55', 500);
  text('5컵 평균 오차', 540, 570, 34, '#7a6a55');
  text(`${avg.toFixed(2)}mm`, 540, 700, 130, '#e8432e', 900);
  results.forEach((r, i) => {
    const y = 790 + i * 68;
    g.fillStyle = i % 2 ? '#fff6df' : '#f8e9c4'; g.fillRect(150, y - 46, 780, 64);
    text(`${i + 1}컵  ${ROUNDS[i].name.split('!')[0].split(' · ')[0]}`, 180, y, 32, '#2b2118', 600, 'left');
    text(r.over ? '넘침' : `${r.diff > 0 ? '+' : ''}${r.diff.toFixed(1)}mm`, 900, y, 36, '#2b2118', 800, 'right');
  });
  text(`${isNew ? '★ 신기록  ' : ''}최고 평균 ${best.avg.toFixed(2)}mm · 최고 한 컵 ${best.single.toFixed(1)}mm`, 540, 1170, 32, '#1668b3');
  const d = new Date(), date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  text(`${date}  ·  memezip.me`, 540, 1250, 32, '#7a6a55', 600);
  return c;
}
function saveCert() {
  if (!cert) return;
  cert.toBlob(b => {
    if (!b) return;
    const a = document.createElement('a'), url = URL.createObjectURL(b);
    a.href = url; a.download = 'cup-noodle-certificate.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }, 'image/png');
}

/* ---------- 그리기 ---------- */
const canvas = $('game'), ctx = canvas.getContext('2d');
let view = { s: 1, x: 0, y: 0, dpr: 1, w: W, h: H };
function resize() {
  const r = $('stage').getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
  const s = Math.min(r.width / W, r.height / H);
  view = { s, x: (r.width - W * s) / 2, y: (r.height - H * s) / 2, dpr, w: r.width, h: r.height };
}
const halfW = y => (CUP.botW + (CUP.topW - CUP.botW) * (CUP.bottom - y) / (CUP.bottom - CUP.top)) / 2;
function cupPath() {
  ctx.beginPath();
  ctx.moveTo(CUP.cx - CUP.topW / 2, CUP.top); ctx.lineTo(CUP.cx + CUP.topW / 2, CUP.top);
  ctx.lineTo(CUP.cx + CUP.botW / 2, CUP.bottom); ctx.lineTo(CUP.cx - CUP.botW / 2, CUP.bottom); ctx.closePath();
}
function box(x, y, w, h, color, r = 0) {
  ctx.fillStyle = color; ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  ctx.fill();
}
function label(s, x, y, size, color, align = 'center') {
  ctx.font = `800 ${size}px system-ui,"Noto Sans CJK KR",sans-serif`; ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function draw(now, dt) {
  const { s, x, y, dpr } = view, r = ROUNDS[round];
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, view.w, view.h);
  ctx.translate(x, y); ctx.scale(s, s);

  // 온수기
  box(60, 8, 280, 150, '#c9d2dc', 18); box(72, 20, 256, 70, '#27324d', 10);
  label('셀프 온수기 98℃', 200, 50, 20, '#ffd33d');
  label(phase === 'pour' ? '● 급수 중' : '대기', 200, 77, 14, phase === 'pour' ? '#ff6b52' : '#8fa0c8');
  box(172, 118, 56, 42, '#7b8794', 6); box(188, 158, 24, 16, '#5b6673', 3);
  const down = phase === 'pour' ? 24 : 0;
  box(294, 100 + down, 22, 52, '#444d5a', 6); box(282, 144 + down, 46, 22, '#e8432e', 11);
  box(10, CUP.bottom + 6, 380, 16, '#6b4a32', 6);

  // 시간 계산: 화면의 수위는 물 떨어지는 시간만큼 늦게 따라온다
  const t = phase === 'pour' || phase === 'settle' ? Math.max(0, (now - pressAt) / 1000) : hold;
  const poured = phase === 'pour' ? t : hold;
  const done = phase === 'result' || phase === 'final';  // 결과에서는 다 떨어진 뒤의 실제 수위
  const level = Math.min(CUP.mm, volume(done ? hold : Math.max(0, Math.min(t - DELAY, poured))));
  const surf = CUP.bottom - level * PX;
  const falling = (phase === 'pour' && t > 0) || (phase === 'settle' && t < hold + DELAY);

  // 컵 안쪽 + 라면
  cupPath(); ctx.fillStyle = '#fdfaf2'; ctx.fill();
  ctx.save(); cupPath(); ctx.clip();
  ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    for (let px = 70; px <= 330; px += 8) ctx.lineTo(px, 438 + i * 8 + Math.sin(px / 9 + i * 1.7) * 5);
    ctx.stroke();
  }
  if (level > 0) {
    ctx.globalAlpha = phase === 'result' || phase === 'final' ? 1 : r.alpha;
    const amp = falling ? 2.5 : .6;
    ctx.fillStyle = '#4bb4e8b8'; ctx.beginPath(); ctx.moveTo(60, H);
    for (let px = 60; px <= 340; px += 10) ctx.lineTo(px, surf + Math.sin(px / 17 + now / 90) * amp);
    ctx.lineTo(340, H); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // 4라운드: 컵이 뿌옇게 변한다
  const frostGoal = r.frost && (phase === 'pour' || phase === 'settle') ? Math.min(1, Math.max(0, (t - .45) / .6)) : 0;
  frost = phase === 'result' ? 0 : frostGoal;
  if (frost > 0) { ctx.globalAlpha = frost; box(60, CUP.top, 280, CUP.bottom - CUP.top, '#d8432f'); ctx.globalAlpha = 1; }
  ctx.restore();

  cupPath(); ctx.strokeStyle = '#e8432e'; ctx.lineWidth = 7; ctx.stroke();
  box(CUP.cx - CUP.topW / 2 - 8, CUP.top - 9, CUP.topW + 16, 11, '#fff', 5);

  // 물줄기
  if (falling) {
    const head = phase === 'pour' ? Math.min(1, t / DELAY) : 1;
    const tail = phase === 'settle' ? Math.max(0, (t - hold) / DELAY) : 0;
    const y0 = 174 + (surf - 174) * tail, y1 = 174 + (surf - 174) * head;
    const w = 4 + flowAt(Math.min(t, poured)) / 4;
    box(200 - w / 2, y0, w, Math.max(0, y1 - y0), '#7fd3ffd0', w / 2);
  }

  // 물선
  const ly = CUP.bottom - target * PX, hw = halfW(ly);
  ctx.setLineDash([9, 6]); ctx.strokeStyle = '#111'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(CUP.cx - hw, ly); ctx.lineTo(CUP.cx + hw, ly); ctx.stroke(); ctx.setLineDash([]);
  box(CUP.cx + hw + 4, ly - 11, 50, 22, '#111', 6); label('물선', CUP.cx + hw + 29, ly + 5, 13, '#fff');
  box(142, 388, 116, 34, '#e8432e', 8); label('밈집라면', 200, 411, 18, '#fff');

  // 김
  if (r.steam && phase !== 'result' && phase !== 'final') {
    const busy = phase !== 'ready';
    if (puffs.length < 60 && Math.random() < dt * (busy ? 28 : 9))
      puffs.push({ x: 90 + Math.random() * 220, y: busy ? Math.max(CUP.top + 40, surf) : CUP.top + 10, r: 18 + Math.random() * 20, v: 28 + Math.random() * 40, age: 0, life: 2.2 + Math.random() * 1.4 });
  }
  puffs = puffs.filter(p => (p.age += dt) < p.life);
  for (const p of puffs) {
    p.y -= p.v * dt; p.x += Math.sin(p.age * 2 + p.r) * 14 * dt;
    const rad = p.r + p.age * 14, a = .72 * Math.sin(Math.PI * p.age / p.life);
    const gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
    gr.addColorStop(0, `rgba(245,247,255,${a})`); gr.addColorStop(1, 'rgba(245,247,255,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 7); ctx.fill();
  }

  // 결과: 실제 수위와 물선 비교
  if (phase === 'result') {
    ctx.strokeStyle = '#0b62c9'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(CUP.cx - halfW(surf) - 26, surf); ctx.lineTo(CUP.cx + halfW(surf), surf); ctx.stroke();
    box(4, surf - 11, 50, 22, '#0b62c9', 6); label('내 물', 29, surf + 5, 13, '#fff');
  }

  if (snd && level >= 0) {
    snd.bp.frequency.setTargetAtTime(420 + level * 13, ac.currentTime, .03);  // 찰수록 높아지는 소리
  }
  if (phase === 'pour' && volume(Math.max(0, t - DELAY)) >= CUP.mm) release(source, now);
  if (phase === 'settle' && t >= hold + DELAY + .25) finishRound();
}

let last = performance.now();
function loop(now) {
  const n = performance.now(), dt = Math.min(.05, (n - last) / 1000); last = n;
  draw(n, dt); requestAnimationFrame(loop);
}

/* ---------- 입력 ---------- */
for (const el of [$('lever'), $('stage')]) {
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch { /* 합성 이벤트 */ }
    press('p' + e.pointerId, performance.now());
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    el.addEventListener(type, e => release('p' + e.pointerId, performance.now()));
}
addEventListener('keydown', e => {
  if (e.code !== 'Space' && e.code !== 'Enter') return;
  // 시작·종료 화면과 음소거 버튼은 브라우저 기본 동작에 맡긴다
  if (phase === 'start' || phase === 'final' || document.activeElement === $('mute')) return;
  e.preventDefault();
  if (e.repeat) return;
  if (phase === 'ready') press('key', performance.now());
  else next();
});
addEventListener('keyup', e => {
  if (e.code !== 'Space' && e.code !== 'Enter') return;
  if (phase !== 'start' && phase !== 'final' && document.activeElement !== $('mute')) e.preventDefault();
  release('key', performance.now());
});
const letGo = () => release(source, performance.now());
addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
addEventListener('contextmenu', e => { if (e.target.id !== 'certImg') e.preventDefault(); });
$('go').addEventListener('click', e => { e.currentTarget.blur(); startGame(); });
$('again').addEventListener('click', e => { e.currentTarget.blur(); startGame(); });
$('next').addEventListener('click', next);
$('save').addEventListener('click', saveCert);
$('mute').addEventListener('click', e => {
  muted = !muted; store.set(MUTE_KEY, muted ? '1' : '0'); paintMute();
  if (muted) stopPourSound();
  if (e.detail) e.currentTarget.blur();
});
new ResizeObserver(resize).observe($('stage'));

const b = loadBest();
if (b) $('bestStart').textContent = `내 최고 평균 ${b.avg.toFixed(2)}mm · 최고 한 컵 ${b.single.toFixed(1)}mm`;
paintMute(); resize(); requestAnimationFrame(loop);
})();
