'use strict';
(() => {
const $ = id => document.getElementById(id);
const cv = $('game'), g = cv.getContext('2d');
const W = 720, H = 1080, FLOOR = 760;
const LEAD = 0.20;      // 탭 → 줄이 발밑을 지나는 시간
const GAP = 0.24;       // 2단: 탭 간격 = 줄 한 바퀴 추가
const TRAVEL = 1.5;     // 노트가 링까지 오는 시간
const GOAL = 100;

const store = {
  get(k) { try { return +localStorage.getItem(k) || 0; } catch { return 0; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* 저장 불가 환경 */ } }
};
let best = store.get('jr2_best'), bestDouble = store.get('jr2_double');

/* ---------- 소리 ---------- */
let ac, noise, muted = store.get('jr2_mute') === 1;
function audioInit() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ac) {
    ac = new AC();
    noise = ac.createBuffer(1, ac.sampleRate * .3, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') ac.resume();
}
function whoosh(high) {
  if (!ac || muted) return;
  const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.Q.value = 2.5;
  f.frequency.setValueAtTime(high ? 700 : 350, t);
  f.frequency.exponentialRampToValueAtTime(high ? 2800 : 1600, t + .08);
  f.frequency.exponentialRampToValueAtTime(300, t + .18);
  v.gain.setValueAtTime(.001, t); v.gain.linearRampToValueAtTime(.45, t + .07);
  v.gain.exponentialRampToValueAtTime(.001, t + .2);
  s.connect(f).connect(v).connect(ac.destination); s.start(t); s.stop(t + .22);
}
function tone(a, b, dur, type = 'square', vol = .12, delay = 0) {
  if (!ac || muted) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(v).connect(ac.destination); o.start(t); o.stop(t + dur);
}

/* ---------- 채보 ---------- */
function stageOf(n) {
  if (n <= 10) return { p: .72, d: 0, name: '몸풀기 1단뛰기', win: .15 };
  if (n <= 20) return { p: .64, d: 0, name: '리듬 타기', win: .14 };
  if (n <= 30) return { p: .66, d: n % 4 === 1 ? 1 : 0, name: '2단뛰기 등장!', win: .13 };
  if (n <= 50) return { p: .58, d: [1, 0, 0, 1, 0][n % 5], name: '가속!', win: .125 };
  if (n <= 60) return { p: (n % 8 < 4) ? .78 : .50, d: n % 8 === 2 ? 1 : 0, name: '변속 구간', win: .12 };
  if (n <= 80) return { p: .56, d: [1, 1, 0, 0, 1, 0, 0][n % 7], name: '2단 러시', win: .115 };
  if (n < GOAL) return { p: (n % 10 < 7) ? .50 : .66, d: n % 2 || n % 7 === 0 ? 1 : 0, name: '국대 선발전', win: .11 };
  return { p: .8, d: 1, name: '마지막 100번째!', win: .12 };
}
function makeChart() {
  const list = []; let r = 2.0, prevDouble = 0;
  for (let n = 1; n <= GOAL; n++) {
    const s = stageOf(n);
    if (n > 1) r += s.p + (prevDouble ? GAP : 0);
    const c = { n, r, double: !!s.d, win: s.win, name: s.name };
    c.taps = c.double ? [r - LEAD, r - LEAD + GAP] : [r - LEAD];
    c.passes = c.double ? [r, r + GAP] : [r];
    list.push(c); prevDouble = s.d;
  }
  return list;
}

/* ---------- 상태 ---------- */
let mode = 'title', chart = makeChart(), passes = [], t0 = 0, now = 0;
let ci = 0, ti = 0, count = 0, doubles = 0, perfects = 0, hits = 0, lastTap = -9;
let jump = null, pops = [], passI = 0, failAt = 0, failY = 0, cardURL = '', overAt = 0, pausedAt = 0;
const clock = () => performance.now() / 1000 - t0;

function start() {
  audioInit();
  chart = makeChart();
  passes = [.56, 1.28].concat(chart.flatMap(c => c.passes)); // 앞 2개는 연습 회전(캐릭터는 대기)
  ci = ti = count = doubles = perfects = hits = passI = 0;
  jump = null; pops = []; lastTap = -9; pausedAt = 0;
  t0 = performance.now() / 1000; now = 0; mode = 'play';
  $('start').hidden = $('result').hidden = true;
  if (document.activeElement) document.activeElement.blur();
}

function jumpY(t) {
  if (!jump) return 0;
  const u = (t - jump.t) / jump.dur;
  if (u >= 1) return 0;
  return jump.from * (1 - u) + 4 * jump.h * u * (1 - u);
}
function pop(text, color) { pops.push({ text, color, t: now }); }

function tap() {
  if (mode !== 'play' || pausedAt) return;
  now = clock();
  if (now - lastTap < .06) return;          // 터치 중복 입력 방지
  const c = chart[ci];
  if (ti === 0 && now < chart[0].taps[0] - .5) return; // 시작 직후 준비 탭은 무시
  lastTap = now;
  const diff = now - c.taps[ti];
  if (Math.abs(diff) > c.win) {
    return fail(diff < 0 ? (ti === 0 && jump && now < jump.t + jump.dur ? '공중 헛탭! 줄에 엉켰어요' : '너무 빨랐어요!') : '한 박자 늦었어요!');
  }
  const perfect = Math.abs(diff) <= .055;
  hits++; if (perfect) perfects++;
  if (ti === 0) { jump = { t: now, from: 0, h: 85, dur: .42 }; tone(260, 620, .11, 'triangle', .2); }
  else { jump = { t: now, from: jumpY(now), h: 120, dur: .42 }; tone(520, 1250, .12, 'square', .1); }
  pop(perfect ? 'PERFECT' : diff < 0 ? 'GOOD (빠름)' : 'GOOD (느림)', perfect ? '#e8433f' : '#17204f');
  ti++;
  if (ti === c.taps.length) { ti = 0; ci = Math.min(ci + 1, GOAL); }
}

// 줄이 지나간 시점에 성공 개수 확정
function settle() {
  while (count < GOAL) {
    const c = chart[count];
    if (ci <= count || now < c.passes[c.passes.length - 1]) return;
    count++;
    if (c.double) { doubles++; pop('2단 성공!', '#d98200'); tone(880, 1320, .1, 'sine', .15); }
    if (count % 10 === 0) { pop(count + '개 돌파!', '#e8433f'); [523, 659, 784].forEach((f, i) => tone(f, f, .12, 'square', .08, i * .09)); }
    if (count === GOAL) return finish('100개 완주! 당신이 국대입니다', true);
  }
}

function fail(reason) {
  settle();
  if (mode !== 'play') return;
  failY = jumpY(now); tone(220, 60, .4, 'sawtooth', .2);
  if (navigator.vibrate) navigator.vibrate(120);
  finish(reason, false);
}

function grade(n) {
  if (n >= 100) return ['전설의 국가대표', '#d98200'];
  if (n >= 80) return ['국가대표 선발', '#e8433f'];
  if (n >= 50) return ['시 대표 에이스', '#8a3ff0'];
  if (n >= 30) return ['2단뛰기 유망주', '#2f7cf6'];
  if (n >= 10) return ['동네 놀이터 선수', '#1c9b5f'];
  return ['줄에 진 사람', '#555f80'];
}

function finish(reason, win) {
  mode = 'over'; failAt = overAt = performance.now() / 1000;
  const record = count > best;
  if (record) store.set('jr2_best', best = count);
  if (doubles > bestDouble) store.set('jr2_double', bestDouble = doubles);
  makeCard();
  $('reason').textContent = reason;
  $('score').textContent = count + '개 연속';
  $('detail').textContent = `2단 ${doubles}회 · 최고 ${best}개${record && count ? ' (신기록!)' : ''} · 2단 최고 ${bestDouble}회`;
  setTimeout(() => { if (mode === 'over') { $('result').hidden = false; showBest(); } }, win ? 500 : 800);
}

/* ---------- 인증서 ---------- */
const FONT = 'system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';
function text(x, s, px, py, size, color, weight = 900, max = 1000) {
  x.font = `${weight} ${size}px ${FONT}`; x.fillStyle = color; x.textAlign = 'center'; x.fillText(s, px, py, max);
}
function makeCard() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d'), [title, color] = grade(count);
  x.fillStyle = '#fffaea'; x.fillRect(0, 0, 1080, 1350);
  x.strokeStyle = '#17204f'; x.lineWidth = 22; x.strokeRect(35, 35, 1010, 1280);
  x.strokeStyle = '#d9a520'; x.lineWidth = 6; x.strokeRect(68, 68, 944, 1214);
  text(x, '줄넘기 국대 인증서', 540, 190, 84, '#17204f');
  text(x, 'JUMP ROPE DOUBLE-UNDER CERTIFICATE', 540, 245, 30, '#8a7440', 700);
  // 인증서 속 캐릭터
  x.strokeStyle = '#e8433f'; x.lineWidth = 9; x.beginPath(); x.ellipse(540, 430, 190, 140, 0, 0, Math.PI * 2); x.stroke();
  drawHero(x, 540, 525, 1.05, 'happy');
  text(x, String(count), 540, 800, 220, color);
  text(x, '개 연속 성공', 540, 870, 48, '#17204f', 800);
  x.fillStyle = color; x.fillRect(190, 915, 700, 110);
  text(x, title, 540, 992, 62, '#fff', 900, 660);
  const acc = hits ? Math.round(perfects / hits * 100) : 0;
  text(x, `2단 성공 ${doubles}회   |   퍼펙트 ${acc}%`, 540, 1105, 44, '#17204f', 800);
  text(x, '위 사람은 줄넘기 리듬 실력을 이와 같이 인증합니다.', 540, 1175, 32, '#555f80', 600, 900);
  const d = new Date();
  text(x, `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.  ·  memezip.me 줄넘기 챌린지`, 540, 1245, 30, '#8a7440', 700);
  cardURL = c.toDataURL('image/png');
  $('card').src = cardURL; $('save').href = cardURL;
}

/* ---------- 그리기 ---------- */
function line(x, pts, w, color) {
  x.strokeStyle = color; x.lineWidth = w; x.lineCap = x.lineJoin = 'round';
  x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke();
}
function circle(x, cx, cy, r, color) { x.fillStyle = color; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }
// (cx, feet)를 발바닥 기준으로 하는 오리지널 캐릭터 '콩이'
function drawHero(x, cx, feet, s, face, air = 0) {
  x.save(); x.translate(cx, feet); x.scale(s, s);
  const k = Math.min(air / 100, 1) * 18;
  line(x, [[-22, -62], [-26 - k * .4, -34], [-22, -8 - k]], 16, '#17204f');
  line(x, [[22, -62], [26 + k * .4, -34], [22, -8 - k]], 16, '#17204f');
  line(x, [[-30, -6 - k], [-12, -6 - k]], 17, '#e8433f'); line(x, [[12, -6 - k], [30, -6 - k]], 17, '#e8433f');
  x.fillStyle = '#2f7cf6'; x.beginPath(); x.roundRect ? x.roundRect(-40, -130, 80, 76, 26) : x.rect(-40, -130, 80, 76); x.fill();
  line(x, [[-34, -112], [-64, -88], [-92, -92]], 14, '#f6c49a');
  line(x, [[34, -112], [64, -88], [92, -92]], 14, '#f6c49a');
  circle(x, 0, -176, 54, '#ffd9b3');
  x.fillStyle = '#4a2c20'; x.beginPath(); x.arc(0, -184, 56, Math.PI, Math.PI * 2); x.fill();
  line(x, [[-54, -190], [54, -190]], 14, '#e8433f');
  if (face === 'dizzy') {
    for (const e of [-19, 19]) { line(x, [[e - 7, -174], [e + 7, -160]], 5, '#17204f'); line(x, [[e + 7, -174], [e - 7, -160]], 5, '#17204f'); }
    circle(x, 0, -143, 9, '#17204f');
  } else {
    circle(x, -19, -166, 6, '#17204f'); circle(x, 19, -166, 6, '#17204f');
    x.strokeStyle = '#17204f'; x.lineWidth = 5; x.beginPath(); x.arc(0, -153, 13, .15 * Math.PI, .85 * Math.PI); x.stroke();
    circle(x, -34, -150, 9, '#ff9c9c88'); circle(x, 34, -150, 9, '#ff9c9c88');
  }
  x.restore();
}
// phase 0 = 발밑 통과
function ropePhase(t) {
  let i = passI;
  while (i > 0 && passes[i - 1] > t) i--;
  const next = passes[i], prev = i ? passes[i - 1] : next - .72;
  return next === undefined ? 0 : (t - prev) / (next - prev);
}
function drawRope(phase, hy, snag) {
  const a = phase * Math.PI * 2, apex = snag ? FLOOR - 20 : hy + Math.cos(a) * (FLOOR + 6 - hy);
  const hands = [[360 - 162, hy], [360 + 162, hy]];
  g.lineCap = 'round'; g.lineWidth = 11; g.strokeStyle = '#e8433f';
  g.beginPath(); g.moveTo(...hands[0]);
  const cy = hy + (apex - hy) * 1.34;
  g.bezierCurveTo(100, cy, 620, cy, ...hands[1]); g.stroke();
  for (const h of hands) line(g, [[h[0], h[1] - 4], [h[0], h[1] + 20]], 18, '#17204f');
}

function draw() {
  const n = count + 1, sky = mode === 'title' ? 0 : Math.min(4, Math.floor(count / 20));
  g.fillStyle = ['#9fdcff', '#ffd9a8', '#e3c6ff', '#ffb9b0', '#c3f0c8'][sky]; g.fillRect(0, 0, W, H);
  circle(g, 110, 250, 52, '#fff6b0');
  g.fillStyle = '#ffffffaa';
  for (let i = 0; i < 5; i++) { const bx = (i * 190 + now * 8) % 900 - 100; circle(g, bx, 330 + (i % 2) * 70, 30, '#ffffff99'); circle(g, bx + 32, 335 + (i % 2) * 70, 40, '#ffffff99'); }
  g.fillStyle = '#d9824f'; g.fillRect(0, FLOOR, W, H - FLOOR);
  g.fillStyle = '#fff8'; g.fillRect(0, FLOOR + 22, W, 6);

  const over = mode === 'over';
  const y = mode === 'play' ? jumpY(now) : over ? failY * Math.max(0, 1 - (performance.now() / 1000 - failAt) * 4) : 0;
  const phase = mode === 'title' ? (performance.now() / 1400) % 1 : ropePhase(now);
  const hy = FLOOR - 100 - y * .8;
  const front = Math.sin(phase * Math.PI * 2) <= 0; // 반 바퀴는 몸 뒤로
  const snag = over && count < GOAL;
  if (!front && !snag) drawRope(phase, hy, false);
  g.fillStyle = `rgba(23,32,79,${.25 - y * .001})`; g.beginPath(); g.ellipse(360, FLOOR + 8, 80 - y * .25, 13, 0, 0, 7); g.fill();
  drawHero(g, 360, FLOOR - y, 1.25, snag ? 'dizzy' : 'happy', y);
  if (front || snag) drawRope(phase, hy, snag);

  if (mode === 'title') return;
  const c = chart[Math.min(count, GOAL - 1)];
  text(g, String(count), 360, 180, 150, '#17204f');
  text(g, `/ ${GOAL}  ·  2단 ${doubles}`, 360, 230, 34, '#17204f', 800);
  text(g, c.name, 360, 290, 38, '#17204f', 900);
  g.fillStyle = '#17204f33'; g.fillRect(60, 40, 520, 18); g.fillStyle = '#e8433f'; g.fillRect(60, 40, 520 * count / GOAL, 18);

  // 노트 레인: 오른쪽에서 링(x=170)으로
  const LY = 920, HX = 170;
  g.fillStyle = '#17204f'; g.fillRect(0, LY - 62, W, 124);
  g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.arc(HX, LY, 38, 0, 7); g.stroke();
  for (let i = Math.max(0, ci); i < Math.min(GOAL, ci + 5); i++) {
    const q = chart[i], xs = q.taps.map(t => HX + (t - now) / TRAVEL * (W - HX));
    if (q.double) line(g, [[xs[0], LY], [xs[1], LY]], 14, '#ffb400');
    xs.forEach((nx, j) => {
      if ((i === ci && j < ti) || nx > W + 40) return;
      circle(g, nx, LY, 28, q.double ? '#ffb400' : '#2f7cf6');
      text(g, q.double ? String(j + 1) : '1', nx, LY + 10, 30, '#fff');
    });
  }
  text(g, now < chart[0].taps[0] - .5 ? '줄 박자를 보고 준비…' : '공이 링에 닿을 때 탭!', 360, 1030, 34, '#fff', 800);
  if (ci < GOAL && chart[ci].double && chart[ci].taps[0] - now < 1) text(g, '따닥! 2단', 360, 370, 54, '#c96f00');

  pops = pops.filter(p => now - p.t < .6);
  pops.forEach((p, i) => { g.globalAlpha = Math.max(0, 1 - (now - p.t) / .6); text(g, p.text, 360, 430 + i * 48 - (now - p.t) * 50, 42, p.color); });
  g.globalAlpha = 1;
}

function frame() {
  if (mode === 'play' && !pausedAt) {
    now = clock();
    while (passI < passes.length && now >= passes[passI]) {
      whoosh(passI > 0 && passes[passI] - passes[passI - 1] < .3); passI++;
    }
    settle();
    const c = chart[ci];
    if (mode === 'play' && ci < GOAL && now > c.taps[ti] + c.win) fail(ti ? '2단 두 번째 탭을 놓쳤어요!' : '줄에 걸렸어요!');
  }
  if (pausedAt) text(g, '일시정지 · 탭하면 계속', 360, 500, 44, '#17204f');
  else draw();
  requestAnimationFrame(frame);
}

/* ---------- 입력 ---------- */
function resume() {
  // 멈춘 시점보다 1초 앞의 박자부터 다시 다가오도록 시계를 되감음
  t0 += performance.now() / 1000 - pausedAt + 1; pausedAt = 0; lastTap = -9; jump = null; pops = [];
}
function press() {
  audioInit();
  if (pausedAt) return resume();
  tap();
}
cv.addEventListener('pointerdown', e => { if (e.button === 0) { e.preventDefault(); press(); } });
addEventListener('keydown', e => {
  if (e.code !== 'Space' && e.code !== 'Enter') return;
  if (e.target.closest && e.target.closest('button,a')) return; // 버튼 기본 동작 유지
  e.preventDefault();
  if (e.repeat) return;
  if (mode === 'play') press();
  else if (mode === 'title' || performance.now() / 1000 - overAt > 1) start();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play' && !pausedAt) pausedAt = performance.now() / 1000; });
$('startBtn').onclick = start;
$('retry').onclick = start;
$('mute').onclick = e => {
  muted = !muted; store.set('jr2_mute', muted ? 1 : 0); e.currentTarget.textContent = muted ? '🔇' : '🔊'; e.currentTarget.blur();
};
$('mute').textContent = muted ? '🔇' : '🔊';
function showBest() { $('bestLine').textContent = best ? `내 최고 ${best}개 · 2단 ${bestDouble}회` : ''; }
showBest();

// 자동 검증용 읽기 전용 상태
window.jumpRope = () => ({ mode, count, doubles, now: mode === 'play' ? clock() : now, next: ci < GOAL ? chart[ci].taps[ti] : null });
requestAnimationFrame(frame);
})();
