(() => {
'use strict';
const W = 720, H = 1280, TAU = Math.PI * 2;
const WALL = { x0: 80, x1: 640, y0: 230, y1: 940 };
const SWITCH = { x: 530, y: 1040, w: 140, h: 180 };
const TYPES = {
  home:   { name: '집모기',       speed: 150, sit: 1.00, size: 1.00, bite: 1.0, body: '#2b2522', pitch: 560 },
  forest: { name: '산모기',       speed: 185, sit: 0.90, size: 1.30, bite: 1.6, body: '#3a3f2a', pitch: 430 },
  stripe: { name: '삼선 줄무늬 모기', speed: 300, sit: 0.72, size: 1.05, bite: 1.3, body: '#111111', pitch: 700 }
};
const $ = id => document.getElementById(id);
const cv = $('game'), ctx = cv.getContext('2d');
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const store = {
  get(k) { try { return Number(localStorage.getItem('mosquito.' + k)) || 0; } catch { return 0; } },
  set(k, v) { try { localStorage.setItem('mosquito.' + k, v); } catch {} }
};

let G = null, mode = 'title', last = 0, muted = !!store.get('muted');
let fx = [], specks = [];

/* ---------- audio ---------- */
let AC = null, master = null, voices = [], noiseBuf = null;
function initAudio() {
  if (AC) { if (AC.state !== 'running') AC.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  AC = new C();
  master = AC.createGain(); master.gain.value = muted ? 0 : 1; master.connect(AC.destination);
  noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.25, AC.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  for (let i = 0; i < 2; i++) {
    const o = AC.createOscillator(), lfo = AC.createOscillator(), depth = AC.createGain();
    const f = AC.createBiquadFilter(), g = AC.createGain();
    const pan = AC.createStereoPanner ? AC.createStereoPanner() : null;
    o.type = 'sawtooth'; o.frequency.value = 560;
    lfo.frequency.value = 7 + i * 3; depth.gain.value = 28; lfo.connect(depth); depth.connect(o.frequency);
    f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 1.1; g.gain.value = 0;
    o.connect(f); f.connect(g);
    if (pan) { g.connect(pan); pan.connect(master); } else g.connect(master);
    o.start(); lfo.start();
    voices.push({ o, g, pan });
  }
}
function updateBuzz() {
  if (!AC) return;
  const t = AC.currentTime;
  voices.forEach((v, i) => {
    const m = mode === 'play' && G ? G.bugs[i] : null;
    let vol = 0;
    if (m && !document.hidden && m.state !== 'sit') {
      const near = clamp((m.y - WALL.y0) / (WALL.y1 - WALL.y0), 0, 1);
      vol = (m.state === 'hover' ? 0.16 : 0.09 + near * 0.1) * (G.lit ? 0.5 : 1);
      v.o.frequency.setTargetAtTime(TYPES[m.type].pitch * (m.state === 'hover' ? 0.82 : 1 + near * 0.12), t, 0.05);
      if (v.pan) v.pan.pan.setTargetAtTime(clamp((m.x - W / 2) / 300, -1, 1), t, 0.05);
    }
    v.g.gain.setTargetAtTime(vol, t, 0.04);
  });
}
function tone(freq, dur, type, vol, to) {
  if (!AC) return;
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur);
}
function slapSound(hit) {
  if (!AC) return;
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = hit ? 1800 : 900; f.Q.value = 0.6;
  g.gain.value = hit ? 1.4 : 0.8;
  s.connect(f); f.connect(g); g.connect(master); s.start();
  tone(160, 0.12, 'sine', 0.5, 50);
  if (hit) setTimeout(() => tone(880, 0.18, 'triangle', 0.2, 1320), 90);
}
function setMuteUI() {
  $('mute').textContent = muted ? '🔇' : '🔊';
  $('mute').setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
}

/* ---------- game logic ---------- */
const quota = n => Math.min(8, 2 + Math.floor(n / 2));
function pickType(n) {
  if (n === 1) return 'home';
  if (n === 2) return Math.random() < 0.6 ? 'forest' : 'home';
  if (n === 3) return Math.random() < 0.6 ? 'stripe' : 'forest';
  const r = Math.random();
  return r < 0.34 ? 'home' : r < 0.64 ? 'forest' : 'stripe';
}
function spawn(type) {
  return { type, x: rand(WALL.x0, WALL.x1), y: rand(WALL.y0, WALL.y1), vx: 0, vy: 0,
    tx: rand(WALL.x0, WALL.x1), ty: rand(WALL.y0, WALL.y1), state: 'fly', t: 0,
    next: rand(1.6, 3.2), ripple: 0, phase: rand(0, TAU) };
}
function makeSpecks() {
  specks = Array.from({ length: Math.min(40, 14 + G.night * 4) }, () => ({
    x: rand(WALL.x0 - 40, WALL.x1 + 40), y: rand(WALL.y0 - 30, WALL.y1 + 30), r: rand(3, 8), a: rand(0.2, 0.55)
  }));
}
function fillBugs() {
  const want = G.night >= 4 ? 2 : 1;
  const remaining = quota(G.night) - G.nightKills;
  while (G.bugs.length < Math.min(want, remaining)) {
    // 새 밤의 첫 마리는 그 밤의 신종
    const type = G.nightKills === 0 && !G.bugs.length && (G.night === 2 || G.night === 3)
      ? (G.night === 2 ? 'forest' : 'stripe') : pickType(G.night);
    G.bugs.push(spawn(type));
  }
}
function banner(text, sub, time = 1.6) { G.banner = { text, sub, t: time, max: time }; }
function start() {
  initAudio();
  G = { night: 1, nightKills: 0, kills: 0, nights: 0, itch: 0, lit: false, bugs: [], cool: 0.4,
    swings: 0, hits: 0, reactions: [], respawn: 0, banner: null, shake: 0, ears: 0 };
  fx = []; mode = 'play';
  $('title').hidden = $('over').hidden = true;
  makeSpecks(); fillBugs();
  banner('첫 번째 밤', '파동을 쫓다가 스위치를 눌러!', 2);
}
function lightsOn() {
  if (G.lit || G.cool > 0 || !G.bugs.length) return;
  G.lit = true;
  tone(1200, 0.05, 'square', 0.15, 500);
  const perfect = G.bugs.some(m => m.state === 'hover');
  if (perfect) { G.ears++; popup(W / 2, 250, '귀 좋네! 더 오래 앉는다', '#ffe27a'); }
  for (const m of G.bugs) {
    m.fromX = m.x; m.fromY = m.y;
    m.toX = clamp(m.x + rand(-90, 90), WALL.x0, WALL.x1);
    m.toY = clamp(m.y + rand(-90, 90), WALL.y0, WALL.y1);
    m.dur = rand(0.3, 0.65); m.t = 0; m.state = 'landing';
    m.sitFor = Math.max(0.55, 1.55 - (G.night - 1) * 0.12) * TYPES[m.type].sit * (perfect ? 1.4 : 1);
  }
}
function lightsOff() {
  G.lit = false; G.cool = 0.7;
  for (const m of G.bugs) {
    m.state = 'fly'; m.t = 0; m.next = rand(1.4, 3);
    m.tx = rand(WALL.x0, WALL.x1); m.ty = rand(WALL.y0, WALL.y1);
    m.vx = rand(-300, 300); m.vy = rand(-300, 300);
  }
}
function popup(x, y, text, color) { fx.push({ kind: 'text', x, y, text, color, t: 0, life: 1.1 }); }
function itch(v) {
  G.itch = Math.min(100, G.itch + v);
  if (G.itch >= 100) gameOver();
}
function slap(x, y) {
  G.swings++;
  let target = null, best = Infinity;
  for (const m of G.bugs) {
    const d = Math.hypot(m.x - x, m.y - y);
    if (m.state === 'sit' && d < 68 * TYPES[m.type].size && d < best) { target = m; best = d; }
  }
  fx.push({ kind: 'hand', x, y, t: 0, life: 0.35 });
  slapSound(!!target);
  if (navigator.vibrate) { try { navigator.vibrate(target ? 40 : [20, 40, 20]); } catch {} }
  if (target) {
    const ms = Math.round(target.t * 1000);
    G.hits++; G.kills++; G.nightKills++; G.reactions.push(ms);
    G.bugs.splice(G.bugs.indexOf(target), 1);
    fx.push({ kind: 'splat', x: target.x, y: target.y, t: 0, life: 2.5,
      drops: Array.from({ length: 11 }, () => ({ a: rand(0, TAU), d: rand(14, 62), r: rand(3, 10) })) });
    popup(target.x, target.y - 70, `짝!  ${(ms / 1000).toFixed(2)}초`, '#d51f3d');
    if (G.nightKills >= quota(G.night)) nextNight();
    else G.respawn = 0.9;
  } else {
    G.shake = 0.3;
    popup(x, y - 80, '헛손질! 물렸다', '#ff6b6b');
    lightsOff();
    itch(18);
  }
}
function nextNight() {
  G.nights++; G.night++; G.nightKills = 0; G.itch = Math.max(0, G.itch - 25); G.bugs = []; G.respawn = 1.3;
  const news = G.night === 2 ? '산모기 출현: 크고 물면 더 가렵다' : G.night === 3 ? '삼선 줄무늬 모기 출현: 엄청 빠름'
    : G.night === 4 ? '이제 2마리가 동시에!' : '모기가 더 빨리 일어난다';
  banner(`${G.nights}일 밤 생존!`, news, 2.2);
  tone(523, 0.15, 'triangle', 0.25); setTimeout(() => tone(784, 0.3, 'triangle', 0.25), 150);
}
function update(dt) {
  G.cool = Math.max(0, G.cool - dt);
  G.shake = Math.max(0, G.shake - dt);
  if (G.banner && (G.banner.t -= dt) <= 0) G.banner = null;
  if (G.respawn > 0) {
    G.respawn -= dt;
    if (G.respawn <= 0) {
      if (G.lit && !G.bugs.length) { G.lit = false; G.cool = 0.4; makeSpecks(); }
      if (!G.lit) fillBugs();
      else G.respawn = 0.1;
    }
  }
  let escaped = null;
  for (const m of G.bugs) {
    const T = TYPES[m.type];
    m.t += dt; m.phase += dt;
    if (m.state === 'fly' || m.state === 'hover') {
      const boost = 1 + Math.min(0.5, (G.night - 1) * 0.05);
      if (m.state === 'fly' && m.t > m.next) { m.state = 'hover'; m.t = 0; m.ripple = 0; }
      else if (m.state === 'hover' && m.t > 0.75) { m.state = 'fly'; m.t = 0; m.next = rand(1.6, 3.4); }
      if (Math.hypot(m.tx - m.x, m.ty - m.y) < 50) { m.tx = rand(WALL.x0, WALL.x1); m.ty = rand(WALL.y0, WALL.y1); }
      const d = Math.hypot(m.tx - m.x, m.ty - m.y) || 1;
      const sp = T.speed * boost * (m.state === 'hover' ? 0.15 : 1);
      const k = Math.min(1, dt * 3.5);
      m.vx += ((m.tx - m.x) / d * sp - m.vx) * k;
      m.vy += ((m.ty - m.y) / d * sp - m.vy) * k;
      m.x = clamp(m.x + (m.vx + Math.sin(m.phase * 17) * 70) * dt, WALL.x0, WALL.x1);
      m.y = clamp(m.y + (m.vy + Math.cos(m.phase * 13) * 70) * dt, WALL.y0, WALL.y1);
      m.ripple -= dt;
      if (m.ripple <= 0 && !G.lit) {
        const hover = m.state === 'hover';
        fx.push({ kind: 'ripple', x: m.x + rand(-14, 14), y: m.y + rand(-14, 14), t: 0, life: hover ? 0.9 : 0.7, hover });
        m.ripple = hover ? 0.2 : 0.55;
      }
    } else if (m.state === 'landing') {
      const p = Math.min(1, m.t / m.dur), e = 1 - (1 - p) * (1 - p);
      m.x = m.fromX + (m.toX - m.fromX) * e + Math.sin(p * 18) * 18 * (1 - p);
      m.y = m.fromY + (m.toY - m.fromY) * e;
      if (p >= 1) { m.state = 'sit'; m.t = 0; m.x = m.toX; m.y = m.toY; }
    } else if (m.state === 'sit' && m.t > m.sitFor) escaped = m;
  }
  if (escaped && mode === 'play') {
    popup(escaped.x, escaped.y - 60, '놓쳤다!', '#ff6b6b');
    lightsOff();
    itch(12);
  }
  // 어둠 속에서는 계속 뜯긴다
  if (!G.lit && mode === 'play' && !G.banner && G.bugs.length)
    itch(dt * G.bugs.reduce((s, m) => s + TYPES[m.type].bite, 0) * (1 + Math.min(1, (G.night - 1) * 0.1)));
}

/* ---------- drawing ---------- */
function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function label(c, text, x, y, size, color, weight = 800, align = 'center') {
  c.font = `${weight} ${size}px system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(text, x, y);
}
function drawBug(c, x, y, type, s, sitting, phase) {
  const T = TYPES[type];
  c.save(); c.translate(x, y); c.scale(s * T.size, s * T.size); c.rotate(-0.5);
  c.strokeStyle = T.body; c.lineWidth = 2.4; c.lineCap = 'round';
  for (let i = -1; i <= 1; i++) for (const side of [-1, 1]) {
    c.beginPath(); c.moveTo(i * 8, 0); c.lineTo(i * 18, side * 20); c.lineTo(i * 30, side * 34); c.stroke();
    if (type === 'stripe') { c.strokeStyle = '#fff'; c.setLineDash([3, 6]); c.stroke(); c.setLineDash([]); c.strokeStyle = T.body; }
  }
  c.fillStyle = 'rgba(170,200,230,.6)'; c.strokeStyle = 'rgba(60,80,110,.7)'; c.lineWidth = 1;
  const flap = sitting ? 0.35 : 0.6 + Math.sin(phase * 60) * 0.5;
  for (const side of [-1, 1]) {
    c.save(); c.rotate(side * flap); c.beginPath(); c.ellipse(-16, side * 8, 22, 8, 0, 0, TAU); c.fill(); c.stroke(); c.restore();
  }
  c.fillStyle = T.body;
  c.beginPath(); c.ellipse(-14, 0, 20, 7, 0, 0, TAU); c.fill();
  c.beginPath(); c.arc(8, 0, 9, 0, TAU); c.fill();
  c.beginPath(); c.arc(20, 0, 6, 0, TAU); c.fill();
  c.strokeStyle = T.body; c.lineWidth = 2; c.beginPath(); c.moveTo(24, 0); c.lineTo(42, 0); c.stroke();
  if (type !== 'home') {
    c.strokeStyle = type === 'stripe' ? '#fff' : '#d9c27a'; c.lineWidth = 3;
    for (const bx of [-24, -16, -8]) { c.beginPath(); c.moveTo(bx, -5); c.lineTo(bx, 5); c.stroke(); }
  }
  c.restore();
}
function drawRoom(c, lit) {
  c.fillStyle = lit ? '#efe4c8' : '#080b1a'; c.fillRect(0, 0, W, H);
  c.fillStyle = lit ? '#e4d5b0' : '#0a0e20';
  for (let x = 30; x < W; x += 90) c.fillRect(x, 0, 30, 990);
  // 창문과 달
  c.fillStyle = lit ? '#27345f' : '#121a3a'; rr(c, 60, 190, 190, 230, 10); c.fill();
  c.strokeStyle = lit ? '#a98d62' : '#1c2547'; c.lineWidth = 12; c.stroke();
  c.fillStyle = lit ? '#fff3b0' : '#6f7699'; c.beginPath(); c.arc(190, 250, 26, 0, TAU); c.fill();
  c.lineWidth = 6; c.beginPath(); c.moveTo(155, 195); c.lineTo(155, 415); c.moveTo(65, 305); c.lineTo(245, 305); c.stroke();
  // 액자
  c.fillStyle = lit ? '#fbf6e9' : '#10152c'; c.fillRect(440, 300, 180, 130);
  c.strokeStyle = lit ? '#7d5a3a' : '#1c2547'; c.lineWidth = 10; c.strokeRect(440, 300, 180, 130);
  label(c, '숙면 기원', 530, 365, 32, lit ? '#3b2f22' : '#1c2547');
  // 바닥, 이불, 사람
  c.fillStyle = lit ? '#9b714b' : '#060813'; c.fillRect(0, 990, W, H - 990);
  c.fillStyle = lit ? '#f7f2e8' : '#161b33'; rr(c, 30, 1030, 210, 100, 40); c.fill();
  c.fillStyle = lit ? '#f1c8a0' : '#1d2038'; c.beginPath(); c.arc(140, 1085, 62, 0, TAU); c.fill();
  c.fillStyle = lit ? '#6f8fd8' : '#121a38'; rr(c, 20, 1125, 470, 200, 50); c.fill();
  c.strokeStyle = lit ? '#3b2f22' : '#525a80'; c.lineWidth = 4;
  for (const ex of [116, 164]) {
    c.beginPath();
    if (lit || (G && G.itch > 60)) c.arc(ex, 1078, 7, 0, TAU);
    else { c.moveTo(ex - 10, 1078); c.lineTo(ex + 10, 1078); }
    c.stroke();
  }
  if (G) {
    const n = Math.floor(G.itch / 12);
    c.fillStyle = '#e0526a';
    for (let i = 0; i < n; i++) { c.beginPath(); c.arc(100 + (i * 37) % 85, 1055 + (i * 29) % 70, 6, 0, TAU); c.fill(); }
  }
}
function drawSwitch(c, lit) {
  const { x, y, w, h } = SWITCH;
  c.save();
  if (!lit) { c.shadowColor = '#7dffb0'; c.shadowBlur = 30; }
  c.fillStyle = lit ? '#fffaf0' : '#1b2440'; rr(c, x, y, w, h, 18); c.fill();
  c.restore();
  c.fillStyle = lit ? '#ffd84a' : '#2c385e'; rr(c, x + 38, y + 28, 64, 100, 10); c.fill();
  c.fillStyle = lit ? '#fff' : '#7dffb0'; c.beginPath(); c.arc(x + w / 2, y + (lit ? 52 : 104), 10, 0, TAU); c.fill();
  label(c, lit ? 'ON' : '불 켜기', x + w / 2, y + 154, 28, lit ? '#3b2f22' : '#baffd6');
}
function drawFx(c) {
  for (const f of fx) {
    const p = f.t / f.life;
    c.save();
    if (f.kind === 'ripple' && !G.lit) {
      c.strokeStyle = f.hover ? `rgba(255,220,100,${0.6 * (1 - p)})` : `rgba(150,180,255,${0.3 * (1 - p)})`;
      c.lineWidth = f.hover ? 4 : 2;
      c.beginPath(); c.arc(f.x, f.y, 10 + p * (f.hover ? 85 : 60), 0, TAU); c.stroke();
    } else if (f.kind === 'splat') {
      c.globalAlpha = Math.min(1, (1 - p) * 2); c.fillStyle = '#b5152f';
      c.beginPath(); c.arc(f.x, f.y, 20, 0, TAU); c.fill();
      for (const d of f.drops) { c.beginPath(); c.arc(f.x + Math.cos(d.a) * d.d, f.y + Math.sin(d.a) * d.d, d.r, 0, TAU); c.fill(); }
      drawBug(c, f.x, f.y, 'home', 0.8, true, 0);
    } else if (f.kind === 'hand') {
      c.globalAlpha = 1 - p * p; c.translate(f.x, f.y); c.rotate(-0.25);
      const s = 1.35 - Math.min(1, p * 4) * 0.35; c.scale(s, s);
      c.fillStyle = '#efb98f'; c.strokeStyle = '#8a5a3c'; c.lineWidth = 3;
      for (const [fxp, len, rot] of [[-36, 70, -0.2], [-12, 86, -0.05], [13, 84, 0.07], [36, 68, 0.22]]) {
        c.save(); c.translate(fxp, -15); c.rotate(rot); rr(c, -11, -len, 22, len, 11); c.fill(); c.stroke(); c.restore();
      }
      c.save(); c.translate(-45, 25); c.rotate(-1.05); rr(c, -13, -55, 26, 62, 13); c.fill(); c.stroke(); c.restore();
      rr(c, -50, -30, 100, 92, 34); c.fill();
    } else if (f.kind === 'text') {
      c.globalAlpha = Math.min(1, (1 - p) * 2.5);
      c.lineWidth = 8; c.strokeStyle = 'rgba(10,10,20,.85)'; c.lineJoin = 'round';
      label(c, f.text, clamp(f.x, 190, W - 190), f.y - p * 40, 38, f.color);
      c.strokeText(f.text, clamp(f.x, 190, W - 190), f.y - p * 40);
      c.fillText(f.text, clamp(f.x, 190, W - 190), f.y - p * 40);
    }
    c.restore();
  }
}
function drawHUD(c) {
  c.fillStyle = 'rgba(8,10,24,.82)'; c.fillRect(0, 0, W, 170);
  label(c, `${G.night}번째 밤`, 30, 45, 36, '#ffe27a', 800, 'left');
  label(c, `이번 밤 ${G.nightKills}/${quota(G.night)} · 총 ${G.kills}마리`, 30, 90, 28, '#dfe4ff', 600, 'left');
  label(c, '가려움', 30, 136, 26, '#ff9aa8', 800, 'left');
  c.fillStyle = '#ffffff22'; rr(c, 130, 122, 550, 28, 14); c.fill();
  if (G.itch > 0.5) {
    c.fillStyle = G.itch > 70 ? '#ff3b5c' : '#ff8a65';
    rr(c, 130, 122, Math.max(28, 5.5 * G.itch), 28, 14); c.fill();
  }
  const names = [...new Set(G.bugs.map(m => TYPES[m.type].name))].join(' + ');
  if (names) label(c, names, 560, 70, 26, '#aeb8e8', 700, 'right');
}
function draw() {
  const lit = !!(G && G.lit);
  ctx.save();
  if (G && G.shake > 0) ctx.translate(rand(-10, 10), rand(-10, 10));
  drawRoom(ctx, lit);
  drawSwitch(ctx, lit);
  if (G) {
    if (lit) for (const s of specks) { ctx.fillStyle = `rgba(70,55,40,${s.a})`; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); }
    drawFx(ctx);
    for (const m of G.bugs) {
      if (lit) drawBug(ctx, m.x, m.y, m.type, 1, m.state === 'sit', m.phase);
      else { // 희미한 그림자
        ctx.fillStyle = 'rgba(120,140,210,.17)';
        ctx.beginPath(); ctx.ellipse(m.x + 8, m.y + 12, 20 * TYPES[m.type].size, 10, -0.5 + Math.sin(m.phase * 9) * 0.3, 0, TAU); ctx.fill();
      }
      if (m.state === 'sit') { // 도망 타이머
        ctx.strokeStyle = 'rgba(220,40,70,.8)'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(m.x, m.y, 58 * TYPES[m.type].size, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, 1 - m.t / m.sitFor)); ctx.stroke();
      }
    }
    drawHUD(ctx);
    if (G.banner) {
      ctx.globalAlpha = Math.min(1, G.banner.t * 2);
      ctx.fillStyle = 'rgba(6,8,20,.88)'; rr(ctx, 40, 520, 640, 170, 24); ctx.fill();
      label(ctx, G.banner.text, W / 2, 575, 54, '#ffe27a');
      label(ctx, G.banner.sub, W / 2, 645, 30, '#dfe4ff', 600);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

/* ---------- result card ---------- */
function rankName(k) {
  return k >= 30 ? '전설의 모기 학살자' : k >= 18 ? '손바닥 국가대표' : k >= 10 ? '새벽의 사냥꾼'
    : k >= 4 ? '잠 못 드는 추격자' : '모기 뷔페 사장님';
}
let card = null;
function makeCard() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, '#111a44'); g.addColorStop(1, '#05060f');
  x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = '#ffffff55';
  for (let i = 0; i < 70; i++) x.fillRect((i * 397) % 1080, (i * 211) % 1350, 4, 4);
  x.fillStyle = '#f7efd8'; rr(x, 70, 70, 940, 1210, 36); x.fill();
  x.strokeStyle = '#b08a45'; x.lineWidth = 6; rr(x, 100, 100, 880, 1150, 22); x.stroke();
  label(x, '여름밤 모기 사냥 기록증', 540, 200, 68, '#2b2117');
  label(x, '위 사람은 잠을 포기하고 아래의 전과를 올렸음', 540, 278, 32, '#6b5a43', 600);
  x.fillStyle = '#b5152f';
  for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(540 + Math.cos(i * 2.3) * (90 + i * 6), 475 + Math.sin(i * 2.3) * (70 + i * 4), 6 + i % 5 * 3, 0, TAU); x.fill(); }
  x.beginPath(); x.arc(540, 475, 80, 0, TAU); x.fill();
  drawBug(x, 540, 475, G.night > 3 ? 'stripe' : 'home', 3.4, true, 0);
  label(x, rankName(G.kills), 540, 670, 70, '#b5152f');
  const avg = G.reactions.length ? (G.reactions.reduce((a, b) => a + b, 0) / G.reactions.length / 1000).toFixed(2) + '초' : '-';
  const acc = G.swings ? Math.round(G.hits / G.swings * 100) + '%' : '-';
  [['처치한 모기', G.kills + '마리'], ['생존한 밤', G.nights + '밤'], ['평균 반응', avg], ['손바닥 적중률', acc]].forEach(([k, v], i) => {
    const px = 310 + (i % 2) * 460, py = 800 + Math.floor(i / 2) * 170;
    label(x, k, px, py, 32, '#6b5a43', 600); label(x, v, px, py + 65, 66, '#2b2117');
  });
  label(x, `최고 기록 ${store.get('kills')}마리 · ${store.get('nights')}밤`, 540, 1130, 32, '#6b5a43', 700);
  const d = new Date();
  label(x, `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.  memezip.me`, 540, 1200, 30, '#8a7658', 600);
  return c;
}
function gameOver() {
  if (mode !== 'play') return;
  mode = 'over'; G.lit = true;
  const newBest = G.kills > store.get('kills');
  store.set('kills', Math.max(G.kills, store.get('kills')));
  store.set('nights', Math.max(G.nights, store.get('nights')));
  G.bugs = [];
  tone(300, 0.6, 'sawtooth', 0.2, 80);
  card = makeCard();
  $('preview').src = card.toDataURL('image/png');
  $('rank').textContent = rankName(G.kills);
  $('result').textContent = `${G.kills}마리 처치 · ${G.nights}밤 생존${newBest ? ' · 🎉 최고 기록!' : ''}`;
  setTimeout(() => { if (mode === 'over') $('over').hidden = false; }, 500);
}
function saveCard() {
  if (!card) return;
  card.toBlob(blob => {
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = `모기사냥-기록증-${G.kills}마리.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }, 'image/png');
}
function showBest() {
  const k = store.get('kills'), n = store.get('nights');
  $('best').textContent = k || n ? `최고 ${k}마리 · ${n}밤 생존` : '아직 기록이 없어요';
}

/* ---------- input & loop ---------- */
function press(x, y) {
  if (mode !== 'play') return;
  const onSwitch = x > SWITCH.x - 20 && x < SWITCH.x + SWITCH.w + 20 && y > SWITCH.y - 20 && y < SWITCH.y + SWITCH.h + 20;
  if (G.lit) {
    if (!onSwitch && y > 170 && G.bugs.length) slap(x, y);
  } else if (onSwitch) lightsOn();
  else if (y > 170) popup(x, y, '깜깜해! 불부터 켜', '#aeb8e8');
}
cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  initAudio();
  const r = cv.getBoundingClientRect();
  press((e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height);
});
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.code === 'Space' && mode === 'play' && !e.repeat) { e.preventDefault(); lightsOn(); }
});
$('start').addEventListener('click', start);
$('retry').addEventListener('click', start);
$('save').addEventListener('click', saveCard);
$('mute').addEventListener('click', () => {
  muted = !muted; store.set('muted', muted ? 1 : 0); setMuteUI(); initAudio();
  if (master) master.gain.value = muted ? 0 : 1;
});
document.addEventListener('visibilitychange', () => {
  if (!AC) return;
  if (document.hidden) AC.suspend(); else AC.resume();
});
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  if (G) {
    if (mode === 'play') update(dt);
    for (const f of fx) f.t += dt;
    fx = fx.filter(f => f.t < f.life);
  }
  draw(); updateBuzz();
  requestAnimationFrame(frame);
}
if (new URLSearchParams(location.search).has('qa')) {
  // 시험용: 화면 갱신이 느린 환경에서 게임 시간을 직접 진행
  window.__qaStep = sec => { for (let t = 0; t < sec && mode === 'play'; t += 0.02) { update(0.02); for (const f of fx) f.t += 0.02; fx = fx.filter(f => f.t < f.life); } draw(); };
  window.__qa = () => ({ mode, lit: G && G.lit, kills: G && G.kills, nights: G && G.nights, night: G && G.night, itch: G && G.itch, cool: G && G.cool, muted,
    bugs: G ? G.bugs.map(m => ({ x: m.x, y: m.y, state: m.state, type: m.type })) : [] });
}
setMuteUI(); showBest();
requestAnimationFrame(frame);
})();
