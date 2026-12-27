(() => {
'use strict';
const $ = s => document.querySelector(s);
const cv = $('#game'), ctx = cv.getContext('2d');
const W = 540, H = 960, PX = 270, PY = 600; // PY: 우산 회전축(손)
const MAX_TILT = 115, TURN = 320, KEY_SPEED = 260;
const FONT = 'system-ui,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif';
const KEY = 'memezip.umbrella-wind.v1';
const DIRS = [
  { a: -105, n: '왼쪽 아래' }, { a: -75, n: '왼쪽' }, { a: -40, n: '왼쪽 위' }, { a: 0, n: '바로 위' },
  { a: 40, n: '오른쪽 위' }, { a: 75, n: '오른쪽' }, { a: 105, n: '오른쪽 아래' }
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const rad = d => d * Math.PI / 180;

/* ---------- 저장 ---------- */
let store = { best60: 0, bestEndless: 0, bestGusts: 0, totalGusts: 0, plays: 0, muted: false };
try { Object.assign(store, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 저장 불가 환경 */ }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* 무시 */ } };

/* ---------- 소리 ---------- */
let ac, master, windGain, windFilter;
function initAudio() {
  if (ac) { ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createGain(); master.gain.value = store.muted ? 0 : 1; master.connect(ac.destination);
  const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const noise = (type, freq, gain) => {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = freq; g.gain.value = gain;
    s.connect(f); f.connect(g); g.connect(master); s.start(0, Math.random());
    return [f, g];
  };
  noise('highpass', 3500, .045);
  [windFilter, windGain] = noise('bandpass', 350, .02);
}
function tone(freq, dur, type = 'sine', vol = .15, end = freq) {
  if (!ac || store.muted) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(end, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur);
}
function setWind(s) {
  if (!ac) return;
  windGain.gain.setTargetAtTime(.02 + s * .5, ac.currentTime, .08);
  windFilter.frequency.setTargetAtTime(300 + s * 600 + Math.sin(performance.now() / 130) * 80 * s, ac.currentTime, .08);
}
const muteBtn = $('#mute');
function showMute() {
  muteBtn.textContent = store.muted ? '🔇' : '🔊';
  muteBtn.setAttribute('aria-pressed', String(store.muted));
  muteBtn.setAttribute('aria-label', store.muted ? '소리 켜기' : '소리 끄기');
}
muteBtn.addEventListener('click', () => {
  store.muted = !store.muted; persist(); showMute(); initAudio();
  if (master) master.gain.value = store.muted ? 0 : 1;
  muteBtn.blur();
});
showMute();

/* ---------- 상태 ---------- */
let state = 'menu', mode = 'sixty', G = fresh();
function fresh() {
  return { t: 0, tilt: 0, target: 0, stress: 0, wet: 0, blocked: 0, streak: 0, gust: null, gap: 1.6,
    wind: 0, windA: 0, popup: '', popupT: 0, endT: 0, cause: '', flip: 0 };
}
const drops = Array.from({ length: 170 }, () => ({ x: rand(-300, 840), y: rand(-100, H), v: rand(800, 1200) }));
const splashes = [];

function start(m) {
  initAudio();
  mode = m; G = fresh(); state = 'play'; keys.l = keys.r = false; drag = null;
  $('#menu').hidden = $('#result').hidden = $('#paused').hidden = true;
  if (document.activeElement) document.activeElement.blur();
}

/* 난이도: 0(시작) → 1(60초) → 1.35(무한 후반) */
const level = t => t < 60 ? t / 60 : Math.min(1.35, 1 + (t - 60) / 200);
const tolerance = t => Math.max(13, 25 - 10 * level(t));

function newGust() {
  const L = level(G.t);
  const prev = G.last;
  let pool = DIRS.filter(d => d !== prev);
  if (G.t < 8) pool = pool.filter(d => Math.abs(d.a) <= 75);
  const dir = pool[Math.random() * pool.length | 0];
  G.last = dir;
  const warn = Math.max(.72, 1.5 - .65 * L);
  const g = { dir, warn, warnT: 0, dur: rand(.85, 1.25) + .35 * L, blowT: 0, good: 0, fake: null };
  // 후반 페이크: 예고 중간에 방향이 바뀜
  if (G.t > 28 && Math.random() < .2 * L) {
    const others = DIRS.filter(d => d !== dir && Math.abs(d.a - dir.a) <= 90);
    g.fake = others[Math.random() * others.length | 0];
    g.warn += .35;
  }
  G.gust = g;
  tone(880, .09, 'square', .06);
}
const shownDir = g => g.fake && g.warnT < g.warn * .45 ? g.fake : g.dir;

function update(dt) {
  G.t += dt;
  // 우산 회전
  const k = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
  if (k) G.target = clamp(G.target + k * KEY_SPEED * dt, -MAX_TILT, MAX_TILT);
  G.tilt += clamp(G.target - G.tilt, -TURN * dt, TURN * dt);

  const L = level(G.t), tol = tolerance(G.t);
  let g = G.gust;
  if (!g) {
    G.gap -= dt;
    if (G.gap <= 0) newGust();
    g = G.gust;
  }
  const drift = Math.sin(G.t * .9) * 14;
  let strength = 0;
  if (g && g.warnT < g.warn) {
    const before = shownDir(g);
    g.warnT += dt;
    if (before !== shownDir(g)) { tone(520, .15, 'sawtooth', .08, 900); say('방향 바뀜!'); }
  } else if (g) {
    if (g.blowT === 0) tone(160, .5, 'sawtooth', .07, 60);
    g.blowT += dt;
    strength = clamp(Math.min(g.blowT / .25, (g.dur - g.blowT) / .2), 0, 1);
  }
  G.wind = strength;
  G.windA = lerp(drift, g && g.warnT >= g.warn ? g.dir.a : drift, strength);
  setWind(strength);

  const err = Math.abs(G.tilt - G.windA);
  if (g && g.blowT > 0) {
    if (err <= tol) { g.good += dt; G.stress -= 22 * dt; }
    else {
      const over = Math.min(err - tol, 70) / 70;
      G.stress += (30 + over * (75 + 30 * L)) * strength * dt;
      G.wet += (5 + over * 22) * strength * dt;
    }
    if (g.blowT >= g.dur) {
      if (g.good >= g.dur * .55) {
        G.blocked++; G.streak++;
        say(G.streak >= 3 ? `${G.streak}연속 방어!` : '막았다!');
        tone(660, .12, 'triangle', .12, 1320);
      } else { G.streak = 0; say('휘청!'); }
      G.gust = null;
      G.gap = Math.max(.3, rand(.8, 1.3) - .7 * L);
    }
  } else {
    G.stress -= 12 * dt;
    // 평상시 비: 우산을 너무 눕히고 있으면 젖음 (예고 중에는 미리 돌릴 여유)
    if (err > 55) G.wet += (g ? 2.5 : 8) * dt;
    else G.wet -= 1.5 * dt;
  }
  G.stress = clamp(G.stress, 0, 100);
  G.wet = clamp(G.wet, 0, 100);
  if (G.popupT > 0) G.popupT -= dt;

  if (G.stress >= 100) finish('flip');
  else if (G.wet >= 100) finish('wet');
  else if (mode === 'sixty' && G.t >= 60) { G.t = 60; finish('clear'); }
}
function say(s) { G.popup = s; G.popupT = .9; }

function finish(cause) {
  state = 'ending'; G.cause = cause; G.endT = 0; G.wind = cause === 'clear' ? 0 : 1; setWind(0);
  if (cause === 'flip') tone(500, .6, 'sawtooth', .18, 70);
  else if (cause === 'wet') tone(300, .7, 'sine', .2, 90);
  else [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .25, 'triangle', .14), i * 110));
  const prevBest = mode === 'sixty' ? store.best60 : store.bestEndless;
  G.isNew = G.t > prevBest + .05;
  if (mode === 'sixty') store.best60 = Math.max(store.best60, round1(G.t));
  else store.bestEndless = Math.max(store.bestEndless, round1(G.t));
  store.bestGusts = Math.max(store.bestGusts, G.blocked);
  store.totalGusts += G.blocked; store.plays++;
  persist();
}
const round1 = v => Math.floor(v * 10) / 10;

/* ---------- 그리기 ---------- */
function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function txt(c, s, x, y, size, color, weight = 800, align = 'center') {
  c.font = `${weight} ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle';
  c.fillStyle = color; c.fillText(s, x, y);
}
/* 우산+사람. inv: 0~1 뒤집힘 */
function drawHero(c, tilt, stress, wet, inv, time) {
  const shake = stress > 45 ? Math.sin(time * 60) * (stress - 45) / 14 : 0;
  const lean = clamp(tilt / 115, -1, 1) * 14;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  // 다리
  c.strokeStyle = '#111a2c'; c.lineWidth = 18;
  c.beginPath(); c.moveTo(-14 + lean * .5, 120); c.lineTo(-28, 195); c.moveTo(14 + lean * .5, 120); c.lineTo(30, 195); c.stroke();
  // 몸
  c.fillStyle = wet > 60 ? '#c79a2b' : '#ffcf3f';
  rr(c, -36 + lean * .6, 30, 72, 100, 30); c.fill();
  // 얼굴
  const hx = lean, hy = 8;
  c.fillStyle = '#ffdcb8'; c.beginPath(); c.arc(hx, hy, 33, 0, 7); c.fill();
  c.fillStyle = '#2a1d18'; c.beginPath(); c.arc(hx, hy - 8, 34, Math.PI, 0); c.fill();
  c.strokeStyle = '#2a1d18'; c.lineWidth = 4;
  c.beginPath();
  if (inv > 0 || stress > 60) {
    for (const s of [-1, 1]) { c.moveTo(hx + s * 17, hy + 1); c.lineTo(hx + s * 7, hy + 7); c.lineTo(hx + s * 17, hy + 12); }
    c.stroke(); c.fillStyle = '#7a2b2b'; c.beginPath(); c.ellipse(hx, hy + 21, 7, 9, 0, 0, 7); c.fill();
  } else {
    c.moveTo(hx - 13, hy + 4); c.lineTo(hx - 12, hy + 7); c.moveTo(hx + 13, hy + 4); c.lineTo(hx + 12, hy + 7); c.stroke();
    c.beginPath(); c.arc(hx, hy + 14, 9, .2, Math.PI - .2); c.stroke();
  }
  if (wet > 35) { c.fillStyle = '#7fd4ff'; for (let i = 0; i < 3; i++) { const y = ((time * 60 + i * 23) % 45); c.beginPath(); c.arc(hx - 30 + i * 30, hy + 5 + y, 4, 0, 7); c.fill(); } }
  // 우산
  c.save(); c.translate(0, 70); c.rotate(rad(tilt + shake));
  c.strokeStyle = '#d7deea'; c.lineWidth = 8;
  c.beginPath(); c.moveTo(0, 18); c.lineTo(0, -190); c.stroke();
  c.beginPath(); c.arc(-11, 18, 11, 0, Math.PI); c.stroke();
  const R = 135, top = -190;
  const rimY = lerp(top + 62, top - 78, inv);       // 가장자리 높이
  const crown = lerp(top - 62, top + 40, inv);      // 꼭대기 곡률
  const bend = stress / 100 * 26 * (1 - inv);
  c.fillStyle = stress > 70 ? '#ff5468' : stress > 40 ? '#ff8b4a' : '#3fa9ff';
  c.beginPath(); c.moveTo(-R, rimY - bend);
  c.bezierCurveTo(-R * .8, crown, R * .8, crown, R, rimY - bend);
  for (let i = 3; i >= 0; i--) {
    const x1 = -R + i * R / 2, x0 = x1 + R / 2;
    const y = rimY - (i === 0 || i === 3 ? bend : 0);
    c.quadraticCurveTo((x0 + x1) / 2, y - lerp(26, -20, inv), x1, i === 0 ? rimY - bend : rimY);
  }
  c.fill();
  c.strokeStyle = '#ffffff70'; c.lineWidth = 2.5;
  const apex = (crown * 3 + rimY) / 4;
  for (const x of [-R / 2, 0, R / 2]) { c.beginPath(); c.moveTo(0, apex); c.quadraticCurveTo(x * .9, apex + 2, x, rimY); c.stroke(); }
  c.strokeStyle = '#d7deea'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, apex); c.lineTo(0, apex - 16); c.stroke();
  c.restore();
  // 손
  c.fillStyle = '#ffdcb8'; c.beginPath(); c.arc(0, 70, 13, 0, 7); c.fill();
  c.restore();
}

function drawBackground(dt) {
  const gr = ctx.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#111c33'); gr.addColorStop(.75, '#2c456b'); gr.addColorStop(1, '#1b2942');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  // 가상의 동네 실루엣
  ctx.fillStyle = '#17233a';
  [[0, 610, 90], [95, 660, 70], [380, 630, 80], [462, 570, 78]].forEach(([x, y, w]) => ctx.fillRect(x, y, w, 800 - y));
  ctx.fillStyle = '#ffd97855';
  for (let i = 0; i < 24; i++) { const x = [14, 46, 392, 420, 478, 508][i % 6], y = 690 + (i / 6 | 0) * 24; if (i % 5) ctx.fillRect(x, y, 14, 10); }
  ctx.fillStyle = '#10192b'; ctx.fillRect(0, 795, W, H - 795);
  // 비
  const slant = Math.tan(rad(clamp(G.windA, -72, 72)));
  const boost = 1 + G.wind * .7, fromBelow = G.wind > .4 && Math.abs(G.windA) > 90;
  ctx.strokeStyle = `rgba(175,215,255,${.34 + G.wind * .25})`; ctx.lineWidth = 2;
  ctx.beginPath();
  for (const d of drops) {
    const vy = d.v * boost * (fromBelow ? -.25 : 1), vx = -(fromBelow ? Math.sign(G.windA) * 1400 : slant * d.v);
    d.x += vx * dt; d.y += vy * dt;
    if (d.y > 800 || d.y < -120 || d.x < -320 || d.x > 860) {
      if (d.y > 800 && d.x > 0 && d.x < W && splashes.length < 30) splashes.push({ x: d.x, t: .25 });
      d.y = fromBelow ? rand(200, 795) : rand(-110, -10);
      d.x = fromBelow ? (G.windA > 0 ? rand(540, 800) : rand(-260, 0)) : rand(-60, 600) + slant * 420;
    }
    ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - vx * .022, d.y - vy * .022);
  }
  ctx.stroke();
  ctx.lineWidth = 1.5; ctx.beginPath();
  for (let i = splashes.length - 1; i >= 0; i--) {
    const s = splashes[i]; s.t -= dt;
    if (s.t <= 0) { splashes.splice(i, 1); continue; }
    const r = (1 - s.t / .25) * 12;
    ctx.moveTo(s.x + r, 800); ctx.ellipse(s.x, 800, r, r * .3, 0, 0, 7);
  }
  ctx.stroke();
}

/* 우산 머리가 향해야 할 방향의 벡터 (0도 = 위) */
const vec = a => [Math.sin(rad(a)), -Math.cos(rad(a))];
function drawGust() {
  const g = G.gust;
  if (!g) return;
  const warning = g.warnT < g.warn, d = warning ? shownDir(g) : g.dir;
  const [vx, vy] = vec(d.a), cx = PX + vx * 238, cy = PY + vy * 238;
  if (!warning) {
    ctx.strokeStyle = `rgba(235,247,255,${.55 * G.wind})`; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const off = (i - 5.5) * 36, p = (G.t * 2.4 + i * .37) % 1, r = 430 - p * 520;
      const x = PX + vx * r - vy * off, y = PY + vy * r + vx * off;
      ctx.moveTo(x, y); ctx.lineTo(x - vx * 70, y - vy * 70);
    }
    ctx.stroke();
  }
  // 화살표 배지: 바람이 오는 곳에서 안쪽을 가리킴
  const blink = warning ? .75 + .25 * Math.sin(G.t * 18) : 1;
  ctx.save(); ctx.translate(clamp(cx, 52, W - 52), clamp(cy, 205, 790)); ctx.globalAlpha = blink;
  ctx.fillStyle = warning ? '#ffd54a' : '#ff5468'; ctx.beginPath(); ctx.arc(0, 0, 40, 0, 7); ctx.fill();
  ctx.save(); ctx.rotate(Math.atan2(-vy, -vx));
  ctx.fillStyle = '#14233b'; ctx.beginPath();
  [[26, 0], [0, -24], [0, -10], [-24, -10], [-24, 10], [0, 10], [0, 24]].forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
  ctx.fill(); ctx.restore();
  if (warning) {
    ctx.globalAlpha = 1; ctx.strokeStyle = '#fff'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, 47, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - g.warnT / g.warn)); ctx.stroke();
  }
  ctx.restore();
}
function drawGuide() {
  const g = G.gust;
  if (!g) return;
  const d = g.warnT < g.warn ? shownDir(g) : g.dir, tol = tolerance(G.t);
  const ok = Math.abs(G.tilt - d.a) <= tol, a0 = rad(d.a - tol - 90), a1 = rad(d.a + tol - 90);
  ctx.save(); ctx.translate(PX, PY);
  ctx.strokeStyle = ok ? '#56f09a' : '#ffffff80'; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, 208, a0, a1); ctx.stroke();
  const [x, y] = vec(G.tilt);
  ctx.fillStyle = ok ? '#56f09a' : '#fff'; ctx.beginPath(); ctx.arc(x * 208, y * 208, 9, 0, 7); ctx.fill();
  ctx.restore();
}
function bar(x, y, w, label, v, color) {
  txt(ctx, label, x, y, 21, '#fff', 800, 'left');
  ctx.fillStyle = '#00000066'; rr(ctx, x, y + 17, w, 20, 10); ctx.fill();
  if (v > 1) { ctx.fillStyle = color; rr(ctx, x, y + 17, Math.max(20, w * v / 100), 20, 10); ctx.fill(); }
}
function drawHud() {
  const time = mode === 'sixty' ? Math.max(0, 60 - G.t).toFixed(1) : G.t.toFixed(1);
  txt(ctx, mode === 'sixty' ? '남은 시간' : '생존 시간', W / 2, 30, 20, '#9fb4d6', 700);
  txt(ctx, time + '초', W / 2, 70, 54, '#fff', 900);
  bar(24, 115, 232, '🌀 뒤집힘', G.stress, G.stress > 70 ? '#ff5468' : '#ffb14a');
  bar(284, 115, 232, '💧 젖음', G.wet, '#4ac4ff');
  txt(ctx, `막은 돌풍 ${G.blocked}`, W - 24, 30, 21, '#ffd54a', 800, 'right');
  const g = G.gust;
  if (g) {
    const w = g.warnT < g.warn, d = w ? shownDir(g) : g.dir;
    txt(ctx, w ? `⚠ ${d.n}에서 온다!` : `💨 ${d.n} 돌풍! 버텨!`, W / 2, 184, 28, w ? '#ffd54a' : '#ff8d9b', 900);
  } else txt(ctx, G.t < 2 ? '좌우로 우산을 돌려보세요' : '잠잠… 우산 세우기', W / 2, 184, 24, '#c3d3ee', 700);
  if (G.popupT > 0) txt(ctx, G.popup, W / 2, 855, 34, '#ffd54a', 900);
  // 각도 다이얼
  const x = 100, w = 340, y = 912;
  ctx.fillStyle = '#ffffff26'; rr(ctx, x, y - 5, w, 10, 5); ctx.fill();
  ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(x + w * (G.tilt + MAX_TILT) / (2 * MAX_TILT), y, 15, 0, 7); ctx.fill();
  txt(ctx, '◀', 72, y, 24, '#9fb4d6'); txt(ctx, '▶', 468, y, 24, '#9fb4d6');
  txt(ctx, `우산 각도 ${Math.round(G.tilt)}°`, W / 2, 943, 18, '#9fb4d6', 700);
}

function render(dt) {
  drawBackground(dt);
  if (state === 'play' || state === 'paused') drawGuide();
  ctx.save(); ctx.translate(PX, PY);
  const inv = G.cause === 'flip' ? clamp(G.endT / .25, 0, 1) : 0;
  const idle = state === 'menu' ? Math.sin(performance.now() / 700) * 25 : G.tilt;
  drawHero(ctx, idle, G.stress, G.wet, state === 'menu' ? 0 : inv, performance.now() / 1000);
  ctx.restore();
  if (state === 'play' || state === 'paused') { drawGust(); drawHud(); }
  if (state === 'ending') {
    const m = { flip: '우산 뒤집힘!', wet: '흠뻑 젖음!', clear: '태풍 생존!' }[G.cause];
    ctx.lineWidth = 10; ctx.strokeStyle = '#0b1322'; ctx.font = `900 62px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeText(m, W / 2, 250); txt(ctx, m, W / 2, 250, 62, G.cause === 'clear' ? '#56f09a' : '#ff5468', 900);
  }
}

/* ---------- 결과 기록증 (1080×1350) ---------- */
let cardBlob = null, cardUrl = '';
function grade() {
  if (G.cause === 'clear' || G.t >= 90) return G.wet < 15 ? ['SS', '뽀송한 태풍의 지배자'] : ['S', '우산 각도 장인'];
  if (G.t >= 45) return ['A', '버스정류장의 수호자'];
  if (G.t >= 30) return ['B', '편의점까지는 갑니다'];
  if (G.t >= 15) return ['C', '살 하나 휘어진 사람'];
  return ['D', '우산값만 날린 사람'];
}
function makeCard() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 1350); gr.addColorStop(0, '#14233b'); gr.addColorStop(1, '#34527f');
  x.fillStyle = gr; x.fillRect(0, 0, 1080, 1350);
  x.strokeStyle = '#9fc4ff30'; x.lineWidth = 3; x.beginPath();
  for (let i = 0; i < 160; i++) { const px = (i * 197) % 1150, py = (i * 331) % 1350; x.moveTo(px, py); x.lineTo(px - 18, py + 46); }
  x.stroke();
  x.strokeStyle = '#ffd54a'; x.lineWidth = 8; rr(x, 36, 36, 1008, 1278, 36); x.stroke();
  txt(x, '태풍 생존 기록증', 540, 130, 82, '#ffd54a', 900);
  txt(x, mode === 'sixty' ? '60초 버티기' : '무한 태풍 모드', 540, 215, 38, '#c3d3ee', 700);
  x.save(); x.translate(540, 500); x.scale(1.15, 1.15);
  const flipped = G.cause === 'flip';
  drawHero(x, flipped ? 28 : G.cause === 'wet' ? -55 : -12, flipped ? 75 : 0, G.wet, flipped ? 1 : 0, 1);
  x.restore();
  txt(x, { flip: '우산 뒤집힘', wet: '흠뻑 젖음', clear: '생존 성공' }[G.cause], 540, 770, 40, G.cause === 'clear' ? '#56f09a' : '#ff9aa6', 900);
  txt(x, round1(G.t).toFixed(1) + '초', 540, 876, 122, '#fff', 900);
  const [r, title] = grade();
  x.fillStyle = '#ffd54a'; rr(x, 100, 955, 880, 130, 28); x.fill();
  txt(x, `${r}급 · ${title}`, 540, 1022, 54, '#14233b', 900);
  [['막은 돌풍', G.blocked + '번'], ['젖은 정도', Math.round(G.wet) + '%'], ['누적 방어', store.totalGusts + '번']].forEach(([a, b], i) => {
    const cx = 220 + i * 320; txt(x, a, cx, 1135, 30, '#c3d3ee', 700); txt(x, b, cx, 1188, 52, '#fff', 900);
  });
  txt(x, 'memezip.me · 우산 뒤집히기 전 강풍 각도 버티기', 540, 1268, 30, '#9fb4d6', 700);
  return c;
}
function showResult() {
  state = 'result';
  const c = makeCard();
  cardUrl = c.toDataURL('image/png'); $('#card').src = cardUrl;
  cardBlob = null; c.toBlob(b => { cardBlob = b; }, 'image/png');
  const head = G.cause === 'clear' ? '60초 생존 성공! ☂️' : G.cause === 'flip' ? '우산이 홀라당! 🌀' : '속옷까지 흠뻑 💧';
  $('#rTitle').textContent = head + (G.isNew ? ' 신기록' : '');
  $('#result').hidden = false;
}
$('#save').addEventListener('click', () => {
  const a = document.createElement('a');
  const url = cardBlob ? URL.createObjectURL(cardBlob) : cardUrl;
  a.href = url; a.download = `typhoon-record-${round1(G.t).toFixed(1)}s.png`;
  document.body.appendChild(a); a.click(); a.remove();
  if (cardBlob) setTimeout(() => URL.revokeObjectURL(url), 4000);
});
function showRecord() {
  $('#record').textContent = store.plays
    ? `최고 60초 도전 ${store.best60.toFixed(1)}초 · 무한 ${store.bestEndless.toFixed(1)}초\n한 판 최다 ${store.bestGusts}번 · 누적 막은 돌풍 ${store.totalGusts}번`
    : '아직 기록이 없어요';
}
function home() { state = 'menu'; G = fresh(); $('#result').hidden = true; $('#menu').hidden = false; showRecord(); setWind(0); }
document.querySelectorAll('[data-start]').forEach(b => b.addEventListener('click', () => start(b.dataset.start)));
$('#again').addEventListener('click', () => start(mode));
$('#home').addEventListener('click', home);

/* ---------- 입력 ---------- */
const keys = { l: false, r: false };
let drag = null;
const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
addEventListener('keydown', e => {
  const k = KEYMAP[e.code];
  if (k) { keys[k] = true; e.preventDefault(); }
});
addEventListener('keyup', e => {
  const k = KEYMAP[e.code];
  if (k) { keys[k] = false; if (state === 'play') G.target = G.tilt; }
});
const toX = e => { const r = cv.getBoundingClientRect(); return (e.clientX - r.left) / r.width * W; };
cv.addEventListener('pointerdown', e => {
  if (state !== 'play') return;
  e.preventDefault();
  if (e.pointerType === 'mouse') { G.target = mouseTilt(toX(e)); return; }
  drag = { id: e.pointerId, x: toX(e), from: G.target };
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
});
const mouseTilt = x => clamp((x - PX) / 220 * MAX_TILT, -MAX_TILT, MAX_TILT);
cv.addEventListener('pointermove', e => {
  if (state !== 'play') return;
  if (e.pointerType === 'mouse') G.target = mouseTilt(toX(e));
  else if (drag && drag.id === e.pointerId) {
    const x = toX(e);
    G.target = clamp(drag.from + (x - drag.x) * .75, -MAX_TILT, MAX_TILT);
    // 끝에 닿은 뒤 되돌릴 때 헛돌지 않도록 기준 갱신
    if (Math.abs(G.target) === MAX_TILT) { drag.x = x; drag.from = G.target; }
  }
});
const endDrag = e => { if (drag && drag.id === e.pointerId) drag = null; };
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
cv.addEventListener('contextmenu', e => e.preventDefault());

function pause() {
  if (state !== 'play') return;
  state = 'paused'; keys.l = keys.r = false; drag = null; setWind(0);
  $('#paused').hidden = false;
}
$('#resume').addEventListener('click', () => { $('#paused').hidden = true; state = 'play'; initAudio(); $('#resume').blur(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pause(); if (ac) ac.suspend(); } else if (ac) ac.resume();
});

/* ---------- 루프 ---------- */
let last = performance.now();
function loop(now) {
  const dt = clamp((now - last) / 1000, 0, .05); last = now;
  if (state === 'play') update(dt);
  else if (state === 'ending') { G.endT += dt; if (G.endT > 1.3) showResult(); }
  render(state === 'paused' ? 0 : dt);
  requestAnimationFrame(loop);
}
// 점검용 읽기 전용 상태
window.umbrellaState = () => ({ state, mode, t: G.t, tilt: G.tilt, stress: G.stress, wet: G.wet, blocked: G.blocked, cause: G.cause,
  aim: G.gust ? (G.gust.warnT < G.gust.warn ? shownDir(G.gust) : G.gust.dir).a : 0 });
showRecord();
requestAnimationFrame(loop);
})();
