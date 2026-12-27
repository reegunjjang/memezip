'use strict';
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
const DURATION = 60, WALL_PER_TAP = 5, MIN_GAP = 70;
// 파도: [도착 시각(초), 기본 세기]
const WAVES = [[5,22],[10,30],[15,45],[19.5,28],[24.5,62],[29.5,40],[34,55],[38.5,34],[43,75],[47.5,50],[52,66],[59,95]];
const store = {
  get(k) { try { return Number(localStorage.getItem(k)) || 0; } catch (e) { return 0; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};
let S = fresh(), last = 0, lastTap = { dike: 0, build: 0 };

function fresh() {
  return { mode: 'ready', t: 0, floors: 0, prog: 0, wall: 0, hp: 100, i: 0, blocked: 0, perfect: 0,
    waves: WAVES.map(([at, p], i) => ({ at, p: Math.round(p * (i === 11 ? 1 : 0.9 + Math.random() * 0.2)) })),
    msg: '', msgType: '', msgUntil: 0, splash: 0, shake: 0, bits: [], alerted: -1 };
}
const need = () => 4 + Math.floor(S.floors / 4);
function say(msg, type) { S.msg = msg; S.msgType = type; S.msgUntil = S.t + 1.5; }

function start() {
  Sound.unlock();
  S = fresh(); S.mode = 'play';
  $('start').hidden = $('result').hidden = true;
  if (document.activeElement) document.activeElement.blur();
}
function tap(kind) {
  if (S.mode !== 'play') return;
  const now = performance.now();
  if (now - lastTap[kind] < MIN_GAP) return;
  lastTap[kind] = now;
  const btn = $(kind + 'Btn');
  btn.classList.add('hit'); setTimeout(() => btn.classList.remove('hit'), 70);
  if (kind === 'dike') {
    if (S.wall < 100) { S.wall = Math.min(100, S.wall + WALL_PER_TAP); Sound.pat(); burst(300, 560); }
  } else {
    Sound.sand(); burst(545, 560 - Math.min(S.floors * 14, 320));
    if (++S.prog >= need()) { S.prog = 0; S.floors++; Sound.floor(); }
  }
}
function burst(x, y) {
  for (let i = 0; i < 4; i++) S.bits.push({ x, y, vx: (Math.random() - 0.5) * 220, vy: -90 - Math.random() * 130, life: 0.6 });
}
function hit(w) {
  Sound.wave(w.p); S.splash = 1;
  if (S.wall >= w.p) {
    const spare = S.wall - w.p;
    S.blocked++;
    S.wall = Math.max(0, S.wall - w.p * 0.85);
    if (spare <= 10) { S.perfect++; S.floors++; Sound.perfect(); say('✨ 아슬아슬 완벽 방어! +1층', 'safe'); }
    else say('🛡️ 방어 성공!', 'safe');
  } else {
    const over = w.p - S.wall;
    const lost = Math.min(S.floors, Math.ceil(over / 12));
    S.floors -= lost; S.prog = 0; S.wall = 0;
    S.hp = Math.max(0, S.hp - Math.round(over * 0.9 + 6));
    S.shake = 0.5; Sound.crumble();
    if (navigator.vibrate) navigator.vibrate(80);
    say(lost ? `💥 둑이 넘쳤다! -${lost}층` : '💥 둑이 넘쳤다! 성이 흠뻑 젖었어요', 'danger');
  }
}
function finish(survived) {
  S.mode = 'over';
  const r = { floors: S.floors, time: Math.min(S.t, DURATION), survived, blocked: S.blocked, perfect: S.perfect };
  S.result = r;
  const prev = store.get('sandcastle-best-floors');
  // 최고 층수는 끝까지 남아 있는 성만 인정
  const floors = survived ? r.floors : 0;
  r.floors = floors;
  if (floors > prev) store.set('sandcastle-best-floors', floors);
  if (r.time > store.get('sandcastle-best-time')) store.set('sandcastle-best-time', r.time.toFixed(1));
  $('rTitle').textContent = survived ? '🏆 60초 버티기 성공!' : '🌊 모래성이 무너졌어요';
  $('rFloor').textContent = floors;
  $('rInfo').innerHTML = `<b>${rankOf(floors)}</b><br>생존 ${r.time.toFixed(1)}초 · 방어 ${r.blocked}번 · 아슬 ${r.perfect}회<br>` +
    (floors > prev ? '🎉 최고 층수 신기록!' : `최고 ${prev}층 · 최장 ${store.get('sandcastle-best-time')}초`);
  setTimeout(() => { if (S.mode === 'over') $('result').hidden = false; }, 900);
}
function update(dt) {
  S.splash = Math.max(0, S.splash - dt * 1.4);
  S.shake = Math.max(0, S.shake - dt);
  for (const b of S.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 600 * dt; b.life -= dt; }
  S.bits = S.bits.filter(b => b.life > 0);
  if (S.mode !== 'play') return;
  S.t += dt;
  S.wall = Math.max(0, S.wall - 1.5 * dt);
  const w = S.waves[S.i];
  if (w) {
    if (w.at - S.t < 2.5 && S.alerted < S.i) { S.alerted = S.i; if (w.p >= 60) Sound.alert(); }
    if (S.t >= w.at) { S.i++; hit(w); }
  }
  if (S.hp <= 0) finish(false);
  else if (S.t >= DURATION) finish(true);
}
function ui() {
  const w = S.mode === 'play' ? S.waves[S.i] : null;
  $('hTime').textContent = Math.max(0, Math.ceil(DURATION - S.t));
  $('hFloor').textContent = S.floors;
  $('hBest').textContent = store.get('sandcastle-best-floors');
  $('wallBar').style.width = S.wall + '%';
  $('wallTxt').textContent = w ? `${Math.floor(S.wall)} / 필요 ${w.p}` : `${Math.floor(S.wall)} / 100`;
  $('wallMark').style.display = w ? 'block' : 'none';
  if (w) $('wallMark').style.left = Math.min(98, w.p) + '%';
  $('buildBar').style.width = (S.prog / need() * 100) + '%';
  $('buildTxt').textContent = `다음 층까지 ${need() - S.prog}번`;
  $('hpBar').style.width = S.hp + '%';
  $('hpBar').style.background = S.hp > 40 ? '#3fbf7f' : '#e4572e';
  let msg = '', type = '';
  if (S.mode === 'play' && S.t < S.msgUntil) { msg = S.msg; type = S.msgType; }
  else if (w) {
    const size = w.p >= 85 ? '🚨 마지막 해일' : w.p >= 60 ? '🌊 큰 파도' : w.p >= 40 ? '🌊 중간 파도' : '💧 잔파도';
    const ok = S.wall >= w.p;
    msg = `${size} 세기 ${w.p} · ${Math.max(0, w.at - S.t).toFixed(1)}초 뒤 ${ok ? '✅' : ''}`;
    type = !ok && w.at - S.t < 2 ? 'danger' : '';
  }
  const f = $('forecast');
  if (f.textContent !== msg) f.textContent = msg;
  if (f.className !== type) f.className = type;
}
function draw(now) {
  const W = cv.width, H = cv.height, G = H - 110;
  ctx.save();
  ctx.fillStyle = '#8fd6ef'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(W - 80, 150, 40, 0, 7); ctx.fill();
  if (S.shake) ctx.translate((Math.random() - 0.5) * 24 * S.shake, (Math.random() - 0.5) * 24 * S.shake);
  ctx.fillStyle = '#4bb3d9'; ctx.fillRect(-20, G - 90, 250, 110);
  ctx.fillStyle = '#eecb84'; ctx.beginPath(); ctx.moveTo(-20, H); ctx.lineTo(-20, G + 50); ctx.lineTo(260, G); ctx.lineTo(W + 20, G); ctx.lineTo(W + 20, H); ctx.fill();

  const scale = Math.min(1.25, 430 / (S.floors * 30 + 90));
  drawCastle(ctx, 530, G, S.floors, scale, S.mode === 'play' ? S.prog / need() : 0);

  const wh = S.wall * 1.5;
  if (wh > 1) {
    ctx.fillStyle = '#c9954a'; ctx.strokeStyle = '#8a5a20'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(250, G); ctx.quadraticCurveTo(315, G - wh * 2, 380, G); ctx.fill(); ctx.stroke();
  }
  // 다가오는 파도
  const w = S.mode === 'play' ? S.waves[S.i] : null;
  if (w && w.at - S.t < 2.8) {
    const k = 1 - (w.at - S.t) / 2.8;
    water(-120 + k * 360, G + 20, 30 + w.p * 1.6 * (0.4 + k * 0.6), now);
  }
  if (S.splash) {
    ctx.globalAlpha = Math.min(1, S.splash * 1.4);
    water(240 + (1 - S.splash) * (S.msgType === 'danger' ? 360 : 30), G + 20, 190 * S.splash + 30, now);
    ctx.globalAlpha = 1;
  }
  // 앞쪽 물결
  ctx.fillStyle = '#2f8fd0'; ctx.beginPath(); ctx.moveTo(-20, H);
  for (let x = -20; x <= 240; x += 10) ctx.lineTo(x, G + 30 + Math.sin(x / 28 + now / 350) * 9 + Math.max(0, x - 100) * 0.55);
  ctx.lineTo(240, H); ctx.fill();
  ctx.fillStyle = '#b8812f';
  for (const b of S.bits) ctx.fillRect(b.x, b.y, 7, 7);
  ctx.restore();
}
function water(x, ground, h, now) {
  ctx.fillStyle = '#2f8fd0';
  ctx.beginPath(); ctx.moveTo(x - 260, ground);
  ctx.quadraticCurveTo(x - 90, ground - h * 0.4, x - 20, ground - h);
  ctx.quadraticCurveTo(x + 55, ground - h * 1.12, x + 62, ground - h * 0.66);
  ctx.quadraticCurveTo(x + 15, ground - h * 0.75, x + 30, ground);
  ctx.fill();
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.arc(x - 20 + i * 16, ground - h + Math.sin(now / 90 + i) * 5 + i * i * 1.2, 9 - i, 0, 7); ctx.fill();
  }
}
// 캔버스는 화면 비율에 맞춰 늘리고 기준 폭 720 유지
function resize() {
  const r = $('stage').getBoundingClientRect();
  if (!r.width || !r.height) return;
  const ratio = r.height / r.width;
  cv.width = 720; cv.height = Math.max(560, Math.round(720 * ratio));
  // 낮은 화면은 비율 유지한 채 가운데 맞춤
  cv.style.objectFit = 'cover'; cv.style.objectPosition = 'bottom';
}
// 게임 시간은 화면 갱신 속도와 무관하게 실제 시간으로 흐른다(숨긴 탭에서는 일시정지)
function step() {
  const now = performance.now();
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (!document.hidden) { update(dt); ui(); }
}
function loop(now) {
  draw(now);
  requestAnimationFrame(loop);
}
for (const kind of ['dike', 'build']) {
  const b = $(kind + 'Btn');
  b.addEventListener('pointerdown', e => { e.preventDefault(); if (e.button === 0) tap(kind); });
  b.addEventListener('contextmenu', e => e.preventDefault());
}
const KEYS = { ArrowLeft: 'dike', KeyA: 'dike', ArrowRight: 'build', KeyD: 'build', Space: 'build' };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyM') { if (!e.repeat) mute(); return; }
  if (S.mode === 'play' && KEYS[e.code]) { e.preventDefault(); if (!e.repeat) tap(KEYS[e.code]); }
});
function mute() { $('mute').textContent = Sound.toggle() ? '🔇' : '🔊'; }
$('mute').textContent = Sound.muted ? '🔇' : '🔊';
$('mute').addEventListener('click', mute);
$('startBtn').addEventListener('click', start);
$('againBtn').addEventListener('click', start);
$('saveBtn').addEventListener('click', () => {
  makeCard(S.result).toBlob(blob => {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `모래성-건축가-상장-${S.result.floors}층.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, 'image/png');
});
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { last = performance.now(); });
resize();
last = performance.now();
setInterval(step, 33);
requestAnimationFrame(loop);
