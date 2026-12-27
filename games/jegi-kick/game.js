(() => {
'use strict';
const W = 720, H = 1280;
const TOE_Y = 1000, GROUND_Y = 1110, GOAL = 100;
const $ = id => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
const FONT = 'system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",sans-serif';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* 저장 불가 환경 */ } }
};
let best = Math.min(GOAL, Math.max(0, parseInt(store.get('jegi.best'), 10) || 0));
let muted = store.get('jegi.muted') === '1';

/* ---------- 소리 ---------- */
let ac = null;
function audio() {
  if (muted) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ac) ac = new AC();
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function tone(freq, dur, type, vol, delay = 0, slide = 0) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
}
function noise(dur, vol, freq) {
  const a = audio(); if (!a) return;
  const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination); s.start();
}
const sfx = {
  tak(perfect) { noise(0.07, 1.1, 1900); tone(330, 0.08, 'triangle', 0.35, 0, 140); if (perfect) tone(1320, 0.12, 'sine', 0.12, 0.03); },
  whiff() { noise(0.14, 0.25, 600); },
  gold() { [880, 1175, 1568].forEach((f, i) => tone(f, 0.18, 'sine', 0.2, i * 0.07)); },
  gust() { noise(0.9, 0.3, 450); },
  drop() { tone(220, 0.35, 'sawtooth', 0.18, 0, 70); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.25, i * 0.11)); }
};

/* ---------- 상태 ---------- */
let mode = 'start', count = 0, t = 0, endedAt = 0, cert = null;
const jegi = { x: 360, y: 500, vx: 0, vy: 0, gold: false, spin: 0 };
let foot = 360, swing = 9, wind = 0, windTarget = 0, windTimer = 0, gust = 0, nextGust = 9, nextGold = 7;
let msg = '', msgColor = '#fff', msgT = 9, shake = 0;
const parts = [];
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* 개수가 늘수록 빨라지고 판정이 좁아진다 */
const level = () => Math.min(1, count / GOAL);
const gravity = () => 1500 + 700 * level();
const maxFall = () => 640 + 260 * level() + (jegi.gold ? 60 : 0);
const reach = () => 72 - 24 * level();

function say(text, color) { msg = text; msgColor = color; msgT = 0; }

function start() {
  mode = 'play'; count = 0; swing = 9; wind = windTarget = 0; windTimer = 2; gust = 0;
  nextGust = rand(8, 12); nextGold = Math.floor(rand(6, 10)); parts.length = 0; cert = null;
  Object.assign(jegi, { x: 360, y: 420, vx: 0, vy: 0, gold: false });
  foot = 360; $('start').hidden = true; $('result').hidden = true;
  document.activeElement && document.activeElement.blur();
  say('발끝 띠에서 탁!', '#fff');
  audio();
}

function tap() {
  if (mode !== 'play' || swing < 0.34) return; // 연타 방지: 발을 되돌리는 시간
  swing = 0;
  const dy = jegi.y - TOE_Y, r = reach();
  if (jegi.vy > 0 && dy >= -r && dy <= r * 0.85) kick(Math.abs(dy) < r * 0.3);
  else { sfx.whiff(); say(jegi.vy > 0 && dy < -r ? '헛발질! 빨라요' : '헛발질!', '#ffd7d7'); }
}

function kick(perfect) {
  const wasGold = jegi.gold;
  count = Math.min(GOAL, count + (wasGold ? 3 : 1));
  const height = perfect ? rand(430, 520) : rand(340, 640);
  jegi.vy = -Math.sqrt(2 * gravity() * height);
  jegi.vx = rand(-130, 130) * (0.6 + level());
  shake = perfect ? 0.16 : 0.08;
  sfx.tak(perfect);
  for (let i = 0; i < (wasGold ? 28 : 9); i++)
    parts.push({ x: jegi.x, y: jegi.y, vx: rand(-260, 260), vy: rand(-300, 80), life: rand(0.3, 0.7), c: wasGold ? '#ffd32a' : '#fff' });
  if (wasGold) { sfx.gold(); say('황금 제기 +3!', '#ffe066'); }
  else if (count % 10 === 0) say(count + '개 돌파!', '#ffe066');
  else say(perfect ? '탁! 완벽' : '탁!', '#fff');
  jegi.gold = false;
  if (count >= nextGold && count < GOAL - 1) { jegi.gold = true; nextGold = count + Math.floor(rand(9, 16)); }
  if (count > best) { best = count; store.set('jegi.best', String(best)); }
  if (count >= GOAL) end(true);
}

function end(won) {
  mode = 'over'; endedAt = performance.now();
  won ? sfx.win() : sfx.drop();
  cert = makeCert(count);
  $('resultTitle').textContent = won ? '🎉 100개 달성! 제기왕 등극' : '아이고, 떨어졌다!';
  $('score').textContent = count;
  $('grade').textContent = '칭호: ' + grade(count);
  $('bestLine').textContent = '내 최고 연속 기록 ' + best + '개';
  $('certPreview').src = cert.toDataURL('image/png');
  setTimeout(() => { if (mode === 'over') { $('result').hidden = false; $('result').scrollTop = 0; } }, 550);
}

function grade(n) {
  return n >= 100 ? '전설의 동네 제기왕' : n >= 70 ? '골목 대장 제기 고수' : n >= 40 ? '마당을 휩쓰는 실력자'
    : n >= 20 ? '명절 특채 유망주' : n >= 5 ? '발끝에 감 온 새싹' : '제기와 첫인사';
}

/* ---------- 진행 ---------- */
function update(dt) {
  t += dt; swing += dt; msgT += dt; shake = Math.max(0, shake - dt);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 700 * dt;
    if (p.life <= 0) parts.splice(i, 1);
  }
  if (mode !== 'play') { wind = Math.sin(t * 0.7) * 30; return; }

  windTimer -= dt; nextGust -= dt;
  if (gust > 0) gust -= dt;
  else if (nextGust <= 0 && count >= 5) {
    gust = 2.2; nextGust = rand(8, 13);
    windTarget = (Math.random() < 0.5 ? -1 : 1) * rand(260, 340);
    windTimer = 2.2; sfx.gust(); say('🌪 돌풍이다!', '#bfe9ff');
  }
  if (windTimer <= 0) { windTarget = rand(-90, 90) * (0.5 + level()); windTimer = rand(1.5, 3); }
  wind += (windTarget - wind) * Math.min(1, dt * 2.5);

  jegi.vy += gravity() * dt;
  const flutter = gust > 0 ? 1 + 0.18 * Math.sin(t * 11) : 1; // 돌풍 때는 낙하 속도가 출렁인다
  jegi.vy = Math.min(jegi.vy, maxFall() * flutter);
  jegi.vx += (wind - jegi.vx) * dt * 0.9;
  jegi.x += jegi.vx * dt; jegi.y += jegi.vy * dt;
  if (jegi.x < 110 || jegi.x > 610) { jegi.x = clamp(jegi.x, 110, 610); jegi.vx *= -0.6; }
  jegi.spin = clamp(jegi.vx / 500, -0.7, 0.7) + Math.sin(t * 9) * 0.07;

  // 좌우는 선수가 알아서 따라가고, 플레이어는 타이밍만 맞춘다
  foot += clamp(jegi.x - foot, -520 * dt, 520 * dt);
  if (jegi.y >= GROUND_Y - 14) { jegi.y = GROUND_Y - 14; say('툭...', '#fff'); end(false); }
}

/* ---------- 그리기 ---------- */
function drawJegi(c, x, y, s, gold, rot, flow) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  const colors = gold ? ['#ffd32a', '#fff1a8', '#f5a700'] : ['#e5484d', '#ffffff', '#2f7de1', '#f2b705', '#35a66a'];
  const n = 11, lift = clamp(flow, -1, 1);
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * 2;
    const ex = a * 58 + Math.sin(t * 14 + i) * 4, ey = -62 - lift * 18 + Math.abs(a) * 26;
    c.strokeStyle = colors[i % colors.length]; c.lineWidth = 11; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -6); c.quadraticCurveTo(a * 16, -48, ex, ey); c.stroke();
  }
  c.fillStyle = gold ? '#e09200' : '#c9962e'; c.strokeStyle = '#5a3b12'; c.lineWidth = 4;
  c.beginPath(); c.ellipse(0, 6, 26, 17, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#5a3b12'; c.fillRect(-7, 2, 14, 9);
  c.restore();
}

function limb(x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function drawKid() {
  const k = swing < 0.3 ? Math.sin(Math.PI * Math.min(1, swing / 0.24 + 0.25)) : 0; // 누르자마자 발이 올라간다
  const bx = foot - 92, hipY = 940;
  limb(bx - 12, hipY, bx - 24, GROUND_Y - 14, 34, '#3d5a80');
  limb(bx - 24, GROUND_Y - 10, bx + 6, GROUND_Y - 10, 24, '#2b2118');
  const fx = foot - 36 + 36 * k, fy = 1072 - 48 * k;
  limb(bx + 14, hipY, fx - 26, fy, 34, '#4a6d99');
  limb(fx - 26, fy + 2, fx + 12, fy - 4 - 8 * k, 28, '#2b2118');
  limb(bx, 860, bx, hipY, 76, '#d9363e');
  limb(bx - 20, 865, bx - 82, 905 - 40 * k, 24, '#d9363e');
  limb(bx + 20, 865, bx + 64, 920 - 20 * k, 24, '#d9363e');
  ctx.fillStyle = '#f6c99f'; ctx.beginPath(); ctx.arc(bx + 4, 786, 50, 0, 7); ctx.fill();
  ctx.fillStyle = '#2b2118'; ctx.beginPath(); ctx.arc(bx + 1, 772, 51, Math.PI * 0.95, Math.PI * 1.92); ctx.fill();
  const lx = clamp((jegi.x - bx) / 40, -4, 8), ly = clamp((jegi.y - 786) / 60, -5, 4);
  ctx.beginPath(); ctx.arc(bx + 10 + lx, 790 + ly, 5, 0, 7); ctx.arc(bx + 34 + lx, 790 + ly, 5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 4; ctx.beginPath();
  if (mode === 'over' && count < GOAL) ctx.arc(bx + 22, 822, 10, Math.PI, 0); else ctx.arc(bx + 22, 808, 11, 0.1, Math.PI - 0.1);
  ctx.stroke();
}

function text(c, str, x, y, size, color, stroke, maxW) {
  c.font = '900 ' + size + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = size / 6; c.lineJoin = 'round'; c.strokeText(str, x, y, maxW); }
  c.fillStyle = color; c.fillText(str, x, y, maxW);
}

function drawScene() {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#24406e'); sky.addColorStop(0.55, '#e98a5b'); sky.addColorStop(1, '#ffd9a0');
  ctx.fillStyle = sky; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(570, 330, 62, 0, 7); ctx.fill();
  // 기와집
  ctx.fillStyle = '#e9d8b4'; ctx.fillRect(30, 890, 660, 220);
  ctx.fillStyle = '#7a4b2a';
  for (let x = 60; x <= 660; x += 150) ctx.fillRect(x, 890, 18, 220);
  ctx.fillStyle = '#33394a'; ctx.beginPath(); ctx.moveTo(-20, 850); ctx.quadraticCurveTo(70, 900, 130, 810);
  ctx.lineTo(590, 810); ctx.quadraticCurveTo(650, 900, 740, 850); ctx.lineTo(740, 900);
  ctx.quadraticCurveTo(360, 935, -20, 900); ctx.fill();
  ctx.fillStyle = '#b98a58'; ctx.fillRect(-20, GROUND_Y, W + 40, H - GROUND_Y + 20);
  ctx.fillStyle = '#a67845';
  for (let i = 0; i < 40; i++) ctx.fillRect((i * 137) % W, GROUND_Y + 20 + (i * 53) % 140, 12, 6);
  // 바람 줄기
  const s = Math.abs(wind);
  if (s > 40) {
    ctx.strokeStyle = 'rgba(255,255,255,' + Math.min(0.75, s / 400) + ')'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < (gust > 0 ? 18 : 6); i++) {
      const x = ((((i * 211 + t * wind * 3) % 900) + 900) % 900) - 90, y = 250 + (i * 97) % 650;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 40, y - 10, x + 90, y); ctx.stroke();
    }
  }
}

function render() {
  ctx.save();
  if (shake > 0) ctx.translate(rand(-6, 6), rand(-6, 6));
  drawScene();
  if (mode === 'play') { // 발끝 띠
    const r = reach(), hit = jegi.vy > 0 && jegi.y >= TOE_Y - r && jegi.y <= TOE_Y + r * 0.85;
    ctx.fillStyle = hit ? 'rgba(255,224,60,.55)' : 'rgba(255,255,255,.25)';
    ctx.fillRect(foot - 80, TOE_Y - r, 160, r * 1.85);
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(foot - 80, TOE_Y - 2, 160, 4);
    const sc = clamp(1 - (GROUND_Y - jegi.y) / 900, 0.25, 1);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(jegi.x, GROUND_Y + 8, 42 * sc, 10 * sc, 0, 0, 7); ctx.fill();
  }
  drawKid();
  if (jegi.gold && mode === 'play') {
    ctx.fillStyle = 'rgba(255,220,60,' + (0.3 + 0.15 * Math.sin(t * 10)) + ')';
    ctx.beginPath(); ctx.arc(jegi.x, jegi.y - 24, 90, 0, 7); ctx.fill();
  }
  if (mode !== 'start') drawJegi(ctx, jegi.x, jegi.y, 1.05, jegi.gold, jegi.spin, jegi.vy / 700);
  for (const p of parts) { ctx.fillStyle = p.c; ctx.fillRect(p.x - 5, p.y - 5, 10, 10); }
  if (mode === 'play') {
    text(ctx, String(count), 360, 150, 170, '#fff', '#2b2118');
    text(ctx, '/ 100   최고 ' + best, 360, 265, 36, '#fff', '#2b2118');
    ctx.fillStyle = '#0005'; ctx.fillRect(110, 305, 500, 16);
    ctx.fillStyle = '#ffd32a'; ctx.fillRect(110, 305, 5 * count, 16);
    if (Math.abs(wind) > 40) text(ctx, (wind < 0 ? '← ' : '') + '바람' + (wind > 0 ? ' →' : ''), 360, 355, 34, '#dff4ff', '#24406e');
    if (msgT < 1.1) text(ctx, msg, 360, 450 - msgT * 30, 58, msgColor, '#2b2118', 680);
  }
  ctx.restore();
}

/* ---------- 상장 PNG ---------- */
function makeCert(n) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const g = c.getContext('2d');
  g.fillStyle = '#fbf3da'; g.fillRect(0, 0, 1080, 1350);
  g.strokeStyle = '#b8860b'; g.lineWidth = 26; g.strokeRect(38, 38, 1004, 1274);
  g.lineWidth = 5; g.strokeRect(74, 74, 932, 1202);
  for (const [x, y] of [[74, 74], [1006, 74], [74, 1276], [1006, 1276]]) {
    g.fillStyle = '#b8860b'; g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-24, -24, 48, 48); g.restore();
  }
  text(g, '상  장', 540, 215, 130, '#2b2118');
  text(g, '동네 제기왕 상장', 540, 340, 54, '#8a5a12');
  drawJegi(g, 540, 520, 1.6, n >= GOAL, 0, 0);
  text(g, '연속 제기차기', 540, 620, 46, '#2b2118');
  text(g, n + '개', 540, 750, 180, '#c92a32');
  text(g, grade(n), 540, 895, 58, '#2b2118', null, 880);
  const lines = n >= GOAL ? ['위 사람은 흔들리는 바람에도 굴하지 않고', '제기 백 개를 완주하였기에', '온 동네의 이름으로 이 상을 드립니다.']
    : ['위 사람은 흙먼지와 바람 속에서도', '끝까지 발끝을 세운 정성이 갸륵하여', '온 동네의 이름으로 이 상을 드립니다.'];
  lines.forEach((l, i) => text(g, l, 540, 985 + i * 52, 36, '#4a3a28'));
  const d = new Date();
  text(g, d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일', 540, 1160, 34, '#4a3a28');
  text(g, '동네 제기차기 위원회', 500, 1222, 44, '#2b2118');
  g.save(); g.translate(775, 1205); g.rotate(-0.12);
  g.strokeStyle = '#c92a32'; g.lineWidth = 7; g.strokeRect(-52, -52, 104, 104);
  text(g, '제기', 0, -22, 38, '#c92a32'); text(g, '왕인', 0, 24, 38, '#c92a32');
  g.restore();
  return c;
}

function savePng() {
  if (!cert) return;
  cert.toBlob(blob => {
    if (!blob) return;
    const a = document.createElement('a'), url = URL.createObjectURL(blob);
    a.href = url; a.download = 'jegi-king-' + count + '.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }, 'image/png');
}

/* ---------- 입력 ---------- */
canvas.addEventListener('pointerdown', e => { e.preventDefault(); tap(); });
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.code !== 'Space') return;
  if (e.target.tagName === 'BUTTON' && e.target.id !== 'startBtn' && e.target.id !== 'retryBtn') return;
  e.preventDefault();
  if (e.repeat) return;
  if (mode === 'play') tap();
  else if (mode === 'start' || performance.now() - endedAt > 1000) start();
});
addEventListener('keyup', e => { if (e.code === 'Space' && mode === 'play') e.preventDefault(); });
$('startBtn').addEventListener('click', start);
$('retryBtn').addEventListener('click', start);
$('saveBtn').addEventListener('click', savePng);
function showMute() {
  $('mute').textContent = muted ? '🔇' : '🔊';
  $('mute').setAttribute('aria-pressed', String(muted));
  $('mute').setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
}
$('mute').addEventListener('click', () => {
  muted = !muted; store.set('jegi.muted', muted ? '1' : '0'); showMute(); $('mute').blur();
  if (muted && ac) ac.suspend(); else audio();
});

/* ---------- 루프 (고정 시간 간격) ---------- */
const STEP = 1 / 120;
let last = performance.now(), acc = 0;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000); last = now;
  while (acc >= STEP) { update(STEP); acc -= STEP; }
  render();
  requestAnimationFrame(frame);
}
/* 검증용 읽기 전용 상태 */
window.jegiState = () => ({ mode, count, dy: jegi.y - TOE_Y, vy: jegi.vy, reach: reach(), gold: jegi.gold, gust: gust > 0, swing });
$('bestStart').textContent = best;
showMute();
requestAnimationFrame(frame);
})();
