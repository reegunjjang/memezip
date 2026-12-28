(() => {
'use strict';
const W = 720, H = 960;
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
const overlay = $('overlay'), panel = $('panel');
const FONT = 'system-ui,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);

/* lo/hi: 좋은 속도 구간(절취선 길이/초), tol: 허용 이탈(px) */
const ROUNDS = [
  {name:'건더기스프', kind:'flake',  color:'#2f9e58', ang:0,   lo:.30, hi:1.30, tol:46, tip:'몸풀기. 톱니 사이 작은 ▷ 홈을 찾아 옆으로 쭉.'},
  {name:'분말스프',   kind:'powder', color:'#d8321f', ang:-8,  lo:.30, hi:1.05, tol:40, tip:'가루는 성질이 급합니다. 점선을 따라 비스듬히.'},
  {name:'액상스프',   kind:'liquid', color:'#8a4b22', ang:10,  lo:.25, hi:.85,  tol:36, tip:'꾸덕해서 확 당기면 바로 터집니다.'},
  {name:'향미유',     kind:'oil',    color:'#e3941a', ang:-13, lo:.22, hi:.70,  tol:32, tip:'기름은 천천히. 옷에 튀면 안 지워집니다.'},
  {name:'젖은 손 분말스프', kind:'powder', color:'#c2410c', ang:7,   lo:.28, hi:.95, tol:34, wet:true, tip:'손이 젖었어요! 닦거나, 아주 살살 당기세요.'},
  {name:'젖은 손 액상스프', kind:'liquid', color:'#6b2f4a', ang:-12, lo:.24, hi:.75, tol:32, wet:true, tip:'미끄러지면 뜯던 끝을 다시 잡아야 합니다.'},
  {name:'지옥맛 분말스프', kind:'powder', color:'#8f0f12', ang:16,  lo:.30, hi:.72, tol:27, boss:true, tip:'마지막. 터지면 온 주방이 매워집니다.'},
];
const LIMIT = 14;

/* ---------- 저장 ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem('ramenPacket.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('ramenPacket.' + k, JSON.stringify(v)); } catch {} },
};
let best = Number(store.get('best', 0)) || 0;
let muted = !!store.get('muted', false);

/* ---------- 소리 ---------- */
let ac = null, noiseBuf = null, tearGain = null, tearFilter = null, master = null;
function audioInit() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .06 ? 1 : .28);
  const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  tearFilter = ac.createBiquadFilter(); tearFilter.type = 'bandpass'; tearFilter.Q.value = .8;
  tearGain = ac.createGain(); tearGain.gain.value = 0;
  src.connect(tearFilter); tearFilter.connect(tearGain); tearGain.connect(master); src.start();
}
function tearSound(v) {
  if (!ac) return;
  tearGain.gain.setTargetAtTime(v > .03 ? clamp(.08 + v * .28, 0, .55) : 0, ac.currentTime, .03);
  tearFilter.frequency.setTargetAtTime(1800 + v * 3200, ac.currentTime, .03);
}
function tone(f, t0, dur, type = 'sine', vol = .2, f2) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur);
}
function burstSound() {
  if (!ac) return;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(5000, t); f.frequency.exponentialRampToValueAtTime(200, t + .5);
  g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(.001, t + .55);
  s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + .6);
  tone(160, 0, .35, 'square', .3, 40);
}
const sfx = {
  notch() { tone(900, 0, .08, 'triangle', .2); tone(1400, .06, .1, 'triangle', .18); },
  miss() { tone(180, 0, .12, 'square', .1); },
  chime() { [659, 784, 988, 1319].forEach((f, i) => tone(f, i * .09, .35, 'sine', .16)); },
  slip() { tone(1500, 0, .18, 'sawtooth', .09, 300); },
  wipe() { tone(300, 0, .12, 'triangle', .12, 600); tone(300, .14, .12, 'triangle', .12, 600); },
};

/* ---------- 상태 ---------- */
let S = {mode:'title'};
let particles = [], stains = [], results = [], total = 0, idx = 0, shake = 0;

function hud() {
  $('hRound').textContent = S.mode === 'title' ? '-' : (Math.min(idx + 1, 7) + '/7');
  $('hScore').textContent = total;
  $('hBest').textContent = best;
  $('mute').textContent = muted ? '🔇' : '🔊';
  $('mute').setAttribute('aria-pressed', String(muted));
}

function showPanel(html, sheet) {
  panel.innerHTML = html;
  overlay.classList.toggle('sheet', !!sheet);
  overlay.hidden = false;
  S.readyAt = performance.now() + 350;
  setTimeout(() => { const b = panel.querySelector('[data-main]'); if (b && !overlay.hidden) b.focus({preventScroll:true}); }, 380);
}
function hidePanel() { overlay.hidden = true; if (document.activeElement) document.activeElement.blur(); }

function title() {
  S = {mode:'title'}; idx = 0; total = 0; results = []; stains = []; particles = []; keys.clear(); tearSound(0);
  $('towel').hidden = true;
  showPanel(`<h1>라면 스프 봉지<br>가루 안 튀게 뜯기</h1>
  <p>물은 끓고 있다. 스프는 7봉지.<br>한 톨도 흘리지 말 것.</p>
  <p><b>① 톱니에서 ▷ 홈 찾아 누르기</b><br><b>② 그 홈부터 점선 따라 끌기</b><br>너무 세면 퍽! 너무 느리면 너덜너덜.</p>
  <p style="font-size:12px;opacity:.7">키보드: ←→ 면 선택 · ↑↓ 홈 위치 · Enter 잡기<br>Space 꾹 당기기 · ↑↓ 각도 · T 손 닦기 · M 소리</p>
  <div class="row"><button data-main id="start">물 올리기 ▶</button></div>`);
  $('start').onclick = () => { audioInit(); start(); };
  hud();
}

function start() {
  idx = 0; total = 0; results = []; stains = []; particles = []; keys.clear();
  newRound();
}

function newRound() {
  const r = ROUNDS[idx];
  const side = Math.random() < .5 ? -1 : 1;          // -1: 왼쪽에 홈
  const pw = 500, ph = 560, px = (W - pw) / 2, py = 200;
  const ang = r.ang * Math.PI / 180;
  const edgeX = side < 0 ? px : px + pw;
  const len = pw / Math.cos(ang);
  const rise = Math.tan(ang) * pw;                   // 양수면 끝이 아래로
  const ny = clamp(rand(py + 90, py + 210), py + 45 + Math.max(0, -rise), py + 300);
  const dir = {x: -side * Math.cos(ang), y: Math.sin(ang)};
  S = {
    mode:'find', r, side, pw, ph, px, py, len, dir,
    notch:{x:edgeX, y:ny}, t:0, findT:0, misses:0,
    cursor:{side:-1, y:py + 150, shown:false}, hover:null,
    p:0, v:0, path:[], dev:0, devSum:0, dist:0, good:0, stress:0, keyAng:0, keyV:0,
    held:false, pointer:null, wet:!!r.wet, slips:0, slipAt:rand(.3, .6), over:false,
    msg:r.tip, msgT:99,
  };
  $('towel').hidden = !S.wet;
  hidePanel(); hud();
}

function say(m, t = 1.6) { S.msg = m; S.msgT = t; }

/* ---------- 조작 ---------- */
function wipe() {
  if (!S.wet || S.over) return;
  S.wet = false; S.t += 1.2; $('towel').hidden = true; sfx.wipe(); say('뽀송! (1.2초 사용)');
}

function tryNotch(x, y) {
  const n = S.notch;
  if (Math.abs(x - n.x) < 48 && Math.abs(y - n.y) < 34) {
    S.mode = 'tear'; S.path = [{x:n.x, y:n.y}]; sfx.notch(); say('찾았다! 점선 따라 살살 끌기');
    return true;
  }
  S.misses++; sfx.miss(); shake = 5; say('거긴 안 뜯겨요. ▷ 홈을 찾으세요');
  return false;
}

const tip = () => ({x:S.notch.x + S.dir.x * S.p * S.len, y:S.notch.y + S.dir.y * S.p * S.len});

function toLocal(e) {
  const b = cv.getBoundingClientRect();
  return {x:(e.clientX - b.left) * W / b.width, y:(e.clientY - b.top) * H / b.height};
}
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); audioInit();
  if (!overlay.hidden || S.over || e.button > 0) return;
  const q = toLocal(e);
  if (S.mode === 'find') {
    S.hover = q;
    const nearEdge = Math.abs(q.x - S.px) < 70 || Math.abs(q.x - (S.px + S.pw)) < 70;
    if (!nearEdge || q.y < S.py - 20 || q.y > S.py + S.ph + 20) { say('봉지 옆 톱니 부분을 눌러 보세요'); return; }
    if (!tryNotch(q.x, q.y)) return;
  }
  if (S.mode === 'tear') {
    const t = tip();
    if (Math.hypot(q.x - t.x, q.y - t.y) > 90) { say('뜯던 끝(동그라미)을 잡으세요'); return; }
    S.held = true;
    // 잡은 위치의 오차는 보정해서, 손가락이 끝을 정확히 안 눌러도 튀지 않게
    S.pointer = {id:e.pointerId, ox:t.x - q.x, oy:t.y - q.y, x:t.x, y:t.y};
    try { cv.setPointerCapture(e.pointerId); } catch {}
  }
});
cv.addEventListener('pointermove', e => {
  const q = toLocal(e);
  if (S.mode === 'find') S.hover = q;
  if (S.pointer && e.pointerId === S.pointer.id) { S.pointer.x = q.x + S.pointer.ox; S.pointer.y = q.y + S.pointer.oy; }
});
function release(e) {
  if (S.pointer && e.pointerId === S.pointer.id) { S.pointer = null; S.held = false; }
}
cv.addEventListener('pointerup', release);
cv.addEventListener('pointercancel', release);
cv.addEventListener('contextmenu', e => e.preventDefault());

const keys = new Set();
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.code;
  if (k === 'KeyM') { if (!e.repeat) toggleMute(); return; }
  if (!overlay.hidden) {
    if ((k === 'Space' || k === 'Enter') && (e.repeat || performance.now() < S.readyAt)) e.preventDefault();
    else if ((k === 'Space' || k === 'Enter') && !(document.activeElement instanceof HTMLButtonElement)) {
      const b = panel.querySelector('[data-main]'); if (b) { e.preventDefault(); b.click(); }
    }
    return;
  }
  if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter'].includes(k)) e.preventDefault();
  audioInit();
  if (k === 'KeyR') { if (!e.repeat) start(); return; }
  if (k === 'KeyT') { wipe(); return; }
  if (S.over) return;
  if (S.mode === 'find') {
    const c = S.cursor;
    if (k === 'ArrowLeft') c.side = -1;
    if (k === 'ArrowRight') c.side = 1;
    if (k === 'ArrowUp') c.y -= 14;
    if (k === 'ArrowDown') c.y += 14;
    c.y = clamp(c.y, S.py + 20, S.py + S.ph - 20); c.shown = true; S.hover = null;
    if ((k === 'Enter' || k === 'Space') && !e.repeat) tryNotch(c.side < 0 ? S.px : S.px + S.pw, c.y);
  } else if (S.mode === 'tear') keys.add(k);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); S.pointer = null; S.held = false; });

function toggleMute() {
  muted = !muted; store.set('muted', muted);
  if (master) master.gain.value = muted ? 0 : 1;
  hud();
}
$('mute').onclick = () => { audioInit(); toggleMute(); $('mute').blur(); };
$('restart').onclick = () => { audioInit(); $('restart').blur(); start(); };
$('towel').onclick = () => { audioInit(); wipe(); $('towel').blur(); };

/* ---------- 진행 ---------- */
function update(dt, real) {
  if (shake > 0) shake = Math.max(0, shake - dt * 30);
  for (const p of particles) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  particles = particles.filter(p => p.life > 0);
  if (!S.r || S.over || !overlay.hidden) { tearSound(0); return; }
  S.t += dt; S.msgT -= dt;
  if (S.mode === 'find') S.findT += dt;
  if (S.t > LIMIT) return finish('timeout');
  if (S.mode !== 'tear') return;

  const n = S.notch, d = S.dir;
  let nextP = S.p, dev = S.dev, active = false;
  if (S.pointer) {
    const rx = S.pointer.x - n.x, ry = S.pointer.y - n.y;
    nextP = Math.max(S.p, (rx * d.x + ry * d.y) / S.len);
    dev = rx * -d.y + ry * d.x;
    active = true;
  } else {
    if (keys.has('ArrowUp') || keys.has('KeyW')) S.keyAng -= 26 * dt;
    if (keys.has('ArrowDown') || keys.has('KeyS')) S.keyAng += 26 * dt;
    S.keyAng = clamp(S.keyAng, -35, 35);
    const pull = keys.has('Space');
    S.keyV = clamp(S.keyV + (pull ? .75 : -2.4) * dt, 0, 1.8);
    if (S.keyV > 0) {
      const a = S.keyAng * Math.PI / 180;            // 화면 기준: +면 아래로
      const hx = -S.side * Math.cos(a), hy = Math.sin(a), ds = S.keyV * dt * S.len;
      nextP = S.p + Math.max(0, hx * d.x + hy * d.y) * ds / S.len;
      dev += (hx * -d.y + hy * d.x) * ds;
      active = true;
    }
    S.held = pull;
  }
  nextP = Math.min(nextP, 1);
  const dp = nextP - S.p;
  // 속도는 실제 경과 시간으로 계산 (느린 기기에서 프레임이 밀려도 과속으로 오인하지 않게)
  S.v += (dp / Math.max(real, .001) - S.v) * (1 - Math.exp(-real / .11));
  if (!active) S.v *= Math.exp(-dt / .05);
  tearSound(S.v);

  if (dp > .0001) {
    S.p = nextP; S.dev = dev;
    S.dist += dp;
    if (S.v >= S.r.lo * .8 && S.v <= S.r.hi) S.good += dp;
    S.devSum += Math.min(Math.abs(dev) / S.r.tol, 2) * dp;
    const t = tip(), off = clamp(dev, -90, 90), jag = S.v < S.r.lo ? rand(-7, 7) : rand(-1.5, 1.5);
    S.path.push({x:t.x - d.y * (off + jag), y:t.y + d.x * (off + jag)});
    if (Math.random() < dp * 30 && S.v > S.r.hi * .85) spray(t.x, t.y, 2, 120);
  }

  // 과속은 누적 압력, 큰 급발진은 즉시 터짐
  if (S.v > S.r.hi) S.stress += (S.v - S.r.hi) / S.r.hi * dt * 4.5;
  else S.stress = Math.max(0, S.stress - dt * 1.4);
  if (S.stress >= 1 || S.v > S.r.hi * 2.4) return finish('fast');
  if (dp > .0001 && Math.abs(S.dev) > S.r.tol * 2.1) return finish('angle');

  if (S.wet && S.slips === 0 && S.p >= S.slipAt) {
    S.slips = 1;
    if (S.v > S.r.lo + (S.r.hi - S.r.lo) * .25) {
      S.pointer = null; S.held = false; keys.delete('Space'); S.keyV = 0; S.v = 0; S.stress = 0;
      S.dev *= .4; S.slipped = true; sfx.slip(); shake = 9; say('미끌! 뜯던 끝을 다시 잡으세요', 2);
      const t = tip(); spray(t.x, t.y, 14, 160);
    } else say('조심조심… 안 미끄러졌다!');
  }
  if (S.p >= .995) finish('ok');
}

function spray(x, y, n, speed) {
  const k = S.r.kind;
  for (let i = 0; i < n; i++) {
    const a = rand(-Math.PI, 0), s = rand(.2, 1) * speed;
    particles.push({x, y, vx:Math.cos(a) * s * 1.3, vy:Math.sin(a) * s * 1.5, g:900, life:rand(.5, 1.3),
      size:k === 'powder' ? rand(2, 6) : k === 'flake' ? rand(5, 11) : rand(4, 10),
      color:k === 'flake' ? ['#3fae55','#e8663a','#d9c28a'][i % 3] : S.r.color, square:k === 'flake'});
  }
}

function finish(how) {
  const r = S.r;
  S.over = true; S.pointer = null; S.held = false; S.v = 0; keys.clear(); tearSound(0);
  $('towel').hidden = true;
  const found = S.path.length > 0;
  const findPts = found ? Math.round(clamp(20 - Math.max(0, S.findT - 1.5) * 3 - S.misses * 5, 5, 20)) : 0;
  let angPts = 0, spdPts = 0, cleanPts = 0, score, head, note, spill;
  if (how === 'ok') {
    const avgDev = S.dist ? S.devSum / S.dist : 2;
    angPts = Math.round(35 * clamp(1.25 - avgDev, 0, 1));
    spdPts = Math.round(35 * clamp((S.dist ? S.good / S.dist : 0) * 1.15, 0, 1));
    cleanPts = S.slipped ? 0 : 10;
    score = findPts + angPts + spdPts + cleanPts;
    spill = Math.round(clamp((100 - score) * .22 + (S.slipped ? 5 : 0), 0, 30));
    head = score >= 90 ? '완벽 개봉!' : score >= 70 ? '깔끔한데?' : score >= 50 ? '뜯기긴 했다' : '너덜너덜…';
    note = score >= 90 ? '한 톨도 안 흘림. 국물이 당신을 존경합니다.' : spdPts < 20 ? '속도가 들쭉날쭉했어요. 초록 구간 유지!' : angPts < 22 ? '점선에서 자꾸 벗어났어요.' : '봉지 구석에 스프가 조금 남았습니다.';
    sfx.chime();
  } else {
    score = found ? 5 : 0;
    spill = how === 'timeout' ? 100 : Math.round(rand(55, 90));
    head = how === 'timeout' ? '물이 넘쳤다!' : how === 'angle' ? '쫘악— 옆구리 파열' : '퍽!!';
    note = how === 'timeout' ? '스프를 못 넣고 면만 불었습니다.' : how === 'angle' ? '절취선을 너무 벗어났어요.' : '너무 세게 당겼어요. 주방이 스프밭.';
    burstSound(); shake = 18;
    const t = found ? tip() : {x:W / 2, y:420};
    spray(t.x, t.y, 150, 620);
    for (let i = 0; i < 9; i++) stains.push({x:rand(30, W - 30), y:rand(100, H - 60), s:rand(10, 34), color:r.color});
  }
  total += score;
  results.push({name:r.name, score, ok:how === 'ok'});
  hud();
  const round = S;
  setTimeout(() => {
    if (S !== round) return;
    const last = idx === 6;
    showPanel(`<h2>${head}</h2><div class="big">+${score}</div>
      <p>${note}<br>${how === 'timeout' ? '' : `흘린 스프 <b>${spill}%</b>`}</p>
      ${how === 'ok' ? `<p>홈 찾기 ${findPts}/20 · 각도 ${angPts}/35 · 속도 ${spdPts}/35 · 손맛 ${cleanPts}/10</p>` : ''}
      <div class="row"><button class="sub" id="again">처음부터 (R)</button><button data-main id="next">${last ? '상장 받기 🏅' : '다음 봉지 ▶'}</button></div>`, true);
    $('again').onclick = start;
    $('next').onclick = () => { if (last) end(); else { idx++; newRound(); } };
  }, how === 'ok' ? 450 : 900);
}

function grade(t) {
  if (t >= 610) return {title:'국가공인 스프 장인', line:'분식집에서 스카우트 연락이 올 손놀림'};
  if (t >= 500) return {title:'봉지 외과 전문의', line:'절취선을 눈 감고도 찾는 경지'};
  if (t >= 380) return {title:'자취 3년차', line:'가끔 튀지만 살 만합니다'};
  if (t >= 220) return {title:'싱크대 청소 담당', line:'가위를 쓰는 것도 방법입니다'};
  return {title:'스프 폭발 전문가', line:'국물보다 옷이 더 짭짤합니다'};
}

function end() {
  S = {mode:'end', readyAt:0};
  const isNew = total > best;
  if (isNew) { best = total; store.set('best', best); }
  const g = grade(total), opened = results.filter(x => x.ok).length;
  showPanel(`<h2>${g.title}</h2><div class="big">${total}<small style="font-size:18px">/700</small></div>
    <p>${g.line}<br>${isNew ? '<b>🎉 최고 기록 갱신!</b>' : `최고 기록 ${best}점`} · 성공 ${opened}/7</p>
    <table>${results.map(x => `<tr><td>${x.ok ? '✅' : '💥'} ${x.name}</td><td>${x.score}</td></tr>`).join('')}</table>
    <div class="row"><button class="sub" id="save">상장 PNG 저장</button><button data-main id="retry">다시 끓이기 ↻</button></div>`);
  $('retry').onclick = start;
  $('save').onclick = certificate;
  const snapshot = {total, opened, results:results.slice()};
  S.cert = snapshot;
  if (total >= 380) sfx.chime();
  hud();
}

function certificate() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d'), data = S.cert, g = grade(data.total);
  const text = (s, px, py, size, color = '#2b1b14', weight = 700) => { x.font = `${weight} ${size}px ${FONT}`; x.fillStyle = color; x.textAlign = 'center'; x.fillText(s, px, py, 940); };
  x.fillStyle = '#fff7e6'; x.fillRect(0, 0, 1080, 1350);
  x.strokeStyle = '#b8862b'; x.lineWidth = 18; x.strokeRect(36, 36, 1008, 1278);
  x.lineWidth = 4; x.strokeRect(62, 62, 956, 1226);
  text('상  장', 540, 200, 96, '#8a5a12', 900);
  text('라면 스프 봉지 가루 안 튀게 뜯기', 540, 275, 38);
  text(g.title, 540, 420, 80, '#c22a18', 900);
  text(g.line, 540, 485, 34);
  text(`${data.total} / 700`, 540, 640, 128, '#2b1b14', 900);
  text(`7봉지 중 ${data.opened}봉지 무사 개봉`, 540, 705, 36);
  data.results.forEach((r, i) => {
    const y = 790 + i * 52;
    x.fillStyle = i % 2 ? '#f5e6c4' : '#fbf0d8'; x.fillRect(190, y - 36, 700, 50);
    x.font = `600 30px ${FONT}`; x.fillStyle = '#2b1b14'; x.textAlign = 'left'; x.fillText(`${r.ok ? '○' : '✕'}  ${r.name}`, 220, y);
    x.textAlign = 'right'; x.fillText(`${r.score}점`, 860, y);
  });
  text('위 사람은 끓는 물 앞에서도 침착함을 잃지 않으려', 540, 1185, 30);
  text('최선을 다하였기에 이 상장을 드립니다.', 540, 1225, 30);
  x.save(); x.translate(938, 1215); x.rotate(-.2); x.strokeStyle = '#d8321f'; x.lineWidth = 7; x.beginPath(); x.arc(0, 0, 66, 0, 7); x.stroke();
  text('국물', 0, -4, 34, '#d8321f', 900); text('협회', 0, 36, 34, '#d8321f', 900); x.restore();
  c.toBlob(b => {
    if (!b) return;
    const a = document.createElement('a'), url = URL.createObjectURL(b);
    a.href = url; a.download = `ramen-packet-${data.total}.png`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, 'image/png');
}

/* ---------- 그리기 ---------- */
function text(s, x, y, size, color = '#fff7ea', weight = 700, align = 'center', max) {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y, max);
}
function round(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#c9a57a'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#b89265'; ctx.lineWidth = 3;
  for (let y = 40; y < H; y += 74) { ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(W * .3, y - 14, W * .7, y + 16, W, y); ctx.stroke(); }
  for (const s of stains) { ctx.globalAlpha = .65; ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, 7); ctx.arc(s.x + s.s, s.y + s.s * .4, s.s * .35, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  if (!S.r) { drawPot(W / 2, 90); return; }
  if (shake) ctx.translate(rand(-shake, shake), rand(-shake, shake));
  const {r, px, py, pw, ph, notch:n} = S;

  // 상단 안내
  ctx.fillStyle = '#2b1b14e6'; round(14, 12, W - 28, 140, 18); ctx.fill();
  text(`${idx + 1}. ${r.name}`, 36, 44, 34, '#ffd35c', 900, 'left', 430);
  const left = clamp(1 - S.t / LIMIT, 0, 1);
  text('🍲 물 끓는 중', 500, 30, 20, '#fff7ea', 600, 'left');
  ctx.fillStyle = '#ffffff30'; ctx.fillRect(500, 46, 184, 12);
  ctx.fillStyle = left < .3 ? '#ff5a3c' : '#7ec8ff'; ctx.fillRect(500, 46, 184 * left, 12);
  text(S.msgT > 0 ? S.msg : (S.mode === 'find' ? '옆면 톱니에서 ▷ 홈 찾기' : '점선을 따라 당기기'), W / 2, 90, 26, '#fff7ea', 600, 'center', W - 60);
  if (S.wet) text('💧 손이 젖어 있음', W / 2, 127, 24, '#7ec8ff', 800);
  else if (S.slips && S.slipped) text('미끄러짐 발생', W / 2, 127, 22, '#ffb49c');

  // 봉지
  const torn = S.over && results.length && results[results.length - 1].ok;
  ctx.save();
  ctx.shadowColor = '#0005'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#d9d9de';
  ctx.beginPath(); ctx.moveTo(px, py);
  const teeth = 28, th = ph / teeth;
  for (let i = 0; i <= 25; i++) ctx.lineTo(px + i * pw / 25, py + (i % 2 ? -9 : 0));
  for (let i = 1; i <= teeth; i++) { ctx.lineTo(px + pw + 9, py + (i - .5) * th); ctx.lineTo(px + pw, py + i * th); }
  for (let i = 24; i >= 0; i--) ctx.lineTo(px + i * pw / 25, py + ph + (i % 2 ? 9 : 0));
  for (let i = teeth - 1; i >= 0; i--) { ctx.lineTo(px - 9, py + (i + .5) * th); ctx.lineTo(px, py + i * th); }
  ctx.fill(); ctx.restore();
  ctx.fillStyle = r.color; round(px + 26, py + 26, pw - 52, ph - 52, 30); ctx.fill();
  ctx.fillStyle = '#ffffff22'; ctx.beginPath(); ctx.moveTo(px + 60, py + 30); ctx.lineTo(px + 180, py + 30); ctx.lineTo(px + 90, py + ph - 30); ctx.lineTo(px + 40, py + ph - 30); ctx.fill();
  text(r.name.replace('젖은 손 ', ''), W / 2, py + 385, 62, '#fff', 900, 'center', pw - 80);
  text({flake:'파 · 당근 · 고추 건더기', powder:'국물맛의 전부', liquid:'진하고 꾸덕한 그것', oil:'마지막에 넣는 고소함'}[r.kind], W / 2, py + 440, 26, '#ffffffcc');
  drawContents(W / 2, py + 500, r);

  // 홈: 작은 V 컷
  const inward = n.x < W / 2 ? 1 : -1;
  ctx.fillStyle = '#c9a57a';
  ctx.beginPath(); ctx.moveTo(n.x - inward * 12, n.y - 11); ctx.lineTo(n.x + inward * 17, n.y); ctx.lineTo(n.x - inward * 12, n.y + 11); ctx.fill();
  ctx.strokeStyle = '#555'; ctx.lineWidth = 2; ctx.stroke();

  if (S.mode === 'tear') {
    // 절취선
    ctx.setLineDash([9, 9]); ctx.lineWidth = 4;
    ctx.strokeStyle = r.boss ? '#ffffff88' : '#ffffffdd';
    ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(n.x + S.dir.x * S.len, n.y + S.dir.y * S.len); ctx.stroke(); ctx.setLineDash([]);
    // 뜯긴 자리
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = '#2b1b14'; ctx.lineWidth = torn ? 22 : 9;
    ctx.beginPath(); S.path.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke();
    ctx.strokeStyle = '#eee'; ctx.lineWidth = 3; ctx.stroke();
    if (!S.over) {
      const t = tip();
      ctx.strokeStyle = '#ffd35c'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(t.x, t.y, 30 + (S.held ? 0 : Math.sin(S.t * 9) * 6), 0, 7); ctx.stroke();
      if (!S.pointer) {                               // 키보드 당기는 방향
        const a = S.keyAng * Math.PI / 180;
        ctx.strokeStyle = '#7ec8ff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(t.x, t.y);
        ctx.lineTo(t.x - S.side * Math.cos(a) * 80, t.y + Math.sin(a) * 80); ctx.stroke();
      }
    }
  } else {
    const c = S.hover || (S.cursor.shown ? {x:S.cursor.side < 0 ? px : px + pw, y:S.cursor.y} : null);
    if (c && !S.over) drawLoupe(c);
  }

  drawGauges();
  for (const p of particles) {
    ctx.globalAlpha = clamp(p.life * 1.5, 0, 1); ctx.fillStyle = p.color;
    if (p.square) ctx.fillRect(p.x, p.y, p.size, p.size * .7);
    else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}

/* 손가락에 안 가려지게 봉지 가운데 위쪽에 확대경 */
function drawLoupe(c) {
  const lx = W / 2, ly = S.py + 150, rad = 105, z = 2.4;
  const n = S.notch, onSide = Math.abs(c.x - S.px) < Math.abs(c.x - (S.px + S.pw)) ? S.px : S.px + S.pw;
  const out = onSide === S.px ? -1 : 1;
  ctx.strokeStyle = '#2b1b14'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(c.x, c.y, 22, 0, 7); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.arc(lx, ly, rad, 0, 7); ctx.clip();
  ctx.fillStyle = '#c9a57a'; ctx.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);
  ctx.translate(lx, ly); ctx.scale(z, z); ctx.translate(-onSide, -c.y);
  ctx.fillStyle = '#d9d9de'; ctx.beginPath(); ctx.moveTo(onSide - out * 80, c.y - 80); ctx.lineTo(onSide, c.y - 80);
  const th = S.ph / 28;
  for (let i = Math.floor((c.y - 70 - S.py) / th); i < (c.y + 70 - S.py) / th; i++) { ctx.lineTo(onSide + out * 9, S.py + (i + .5) * th); ctx.lineTo(onSide, S.py + (i + 1) * th); }
  ctx.lineTo(onSide - out * 80, c.y + 80); ctx.fill();
  if (onSide === n.x) {
    ctx.fillStyle = '#c9a57a'; ctx.beginPath(); ctx.moveTo(n.x + out * 12, n.y - 11); ctx.lineTo(n.x - out * 17, n.y); ctx.lineTo(n.x + out * 12, n.y + 11); ctx.fill();
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#2b1b14'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(lx, ly, rad, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#d8321f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(lx - 18, ly); ctx.lineTo(lx + 18, ly); ctx.stroke();
}

function drawContents(x, y, r) {
  ctx.fillStyle = '#ffffffaa';
  for (let i = 0; i < 18; i++) {
    const dx = ((i * 97) % 211) - 105, dy = ((i * i * 13) % 37) - 18;
    ctx.beginPath();
    if (r.kind === 'flake') ctx.rect(x + dx, y + dy, 14, 8); else ctx.arc(x + dx, y + dy, r.kind === 'powder' ? 3 : 7, 0, 7);
    ctx.fill();
  }
}
function drawPot(x, y) {
  ctx.fillStyle = '#d8a62e'; round(x - 90, y, 180, 70, 14); ctx.fill();
  ctx.fillStyle = '#8a6416'; ctx.fillRect(x - 120, y + 14, 30, 14); ctx.fillRect(x + 90, y + 14, 30, 14);
}
function drawGauges() {
  const r = S.r, gx = 36, gw = W - 72, gy = 822;
  ctx.fillStyle = '#2b1b14e6'; round(14, 786, W - 28, 164, 18); ctx.fill();
  text('속도', gx, 806, 22, '#fff7ea', 700, 'left');
  const max = r.hi * 2, pos = v => gx + clamp(v / max, 0, 1) * gw;
  ctx.fillStyle = '#6d6d6d'; ctx.fillRect(gx, gy, gw, 34);
  ctx.fillStyle = '#35b866'; ctx.fillRect(pos(r.lo), gy, pos(r.hi) - pos(r.lo), 34);
  ctx.fillStyle = '#d8321f'; ctx.fillRect(pos(r.hi), gy, gx + gw - pos(r.hi), 34);
  ctx.fillStyle = '#fff'; ctx.fillRect(pos(S.v) - 4, gy - 7, 8, 48);
  text('너덜', pos(r.lo / 2), gy + 17, 18); text('딱 좋음', pos((r.lo + r.hi) / 2), gy + 17, 20, '#062b14', 800); text('퍽!', pos(r.hi * 1.5), gy + 17, 20);
  // 터짐 압력
  ctx.fillStyle = '#ffffff25'; ctx.fillRect(gx, gy + 45, gw, 8);
  ctx.fillStyle = '#ff7a45'; ctx.fillRect(gx, gy + 45, gw * clamp(S.stress, 0, 1), 8);
  // 각도 이탈
  const cy = 912, mid = W / 2 + 40, half = 250;
  text('각도', gx, cy, 22, '#fff7ea', 700, 'left');
  ctx.fillStyle = '#d8321f'; ctx.fillRect(mid - half, cy - 9, half * 2, 18);
  ctx.fillStyle = '#35b866'; ctx.fillRect(mid - half * .42, cy - 9, half * .84, 18);
  ctx.fillStyle = '#fff'; ctx.fillRect(mid + clamp(S.dev / (r.tol * 2.1), -1, 1) * half - 4, cy - 18, 8, 36);
}

let last = performance.now();
function frame(now) {
  const real = clamp((now - last) / 1000, 0, .5), dt = Math.min(real, .05); last = now;
  update(dt, Math.max(real, .001)); draw();
  requestAnimationFrame(frame);
}
function fit() {
  const b = $('stage').getBoundingClientRect();
  const s = Math.min((b.width - 8) / W, (b.height - 8) / H);
  cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px';
  // 손 닦기 버튼은 게이지와 절취선을 가리지 않는 봉지 아래쪽에
  $('towel').style.top = (b.height - H * s) / 2 + 660 * s + 'px';
}
addEventListener('resize', fit);
document.addEventListener('visibilitychange', () => { last = performance.now(); });
fit(); title(); requestAnimationFrame(frame);
})();
