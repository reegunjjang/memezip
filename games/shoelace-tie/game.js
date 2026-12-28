'use strict';
const ROUNDS = [
  { name: '연습 겸 출근', tip: '긴 쪽의 반대를 당겨 똑같이! 점선이 도와줘요.', wrap: 0, guide: true },
  { name: '감기는 끈', tip: '위로 올려 묶는 끈은 20mm 짧아져요. 그만큼 길게 남기세요.', wrap: 20, guide: true },
  { name: '뻑뻑한 구멍', tip: '끈이 걸렸다가 한 번에 쑥! 감김 14mm.', wrap: 14, sticky: true, guide: true },
  { name: '미끄러운 새 끈', tip: '손을 떼도 조금 더 미끄러져요. 감김 26mm.', wrap: 26, slip: true },
  { name: '센서등 꺼짐', tip: '불이 꺼지기 전에 길이를 봐두세요. 감김 18mm.', wrap: 18, dark: true },
  { name: '지각 10초 전', tip: '10초 지나면 그대로 묶입니다! 감김 22mm.', wrap: 22, limit: 10 },
  { name: '삐딱한 운동화', tip: '신발이 돌아갔어요. 눈높이 말고 끈 길이를 보세요. 감김 30mm.', wrap: 30, tilt: true, sticky: true }
];
const TOTAL = 300, MIN = 50, KEY = 'shoelace-tie-best';
const W = 600, H = 620, KX = 300, KY = 235, PX = 1.35; // px per mm
const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d');

let state = 'intro', round = 0, len = [180, 120], score = 0, results = [], run = null;
let pending = [0, 0], slide = [0, 0], tieT = 0, tieStart = 0, topSide = 0, final = null, elapsed = 0, lastTick = 0, tilt = 0;
let view = { s: 1, ox: 0, oy: 0 }, drag = null, last = performance.now(), moved = 0;
let best = null;
try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && Number.isFinite(v.score)) best = v; } catch (e) {}

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function say(t) { $('msg').textContent = t; }
function hud() {
  $('hudScore').textContent = score;
  $('hudBest').textContent = best ? best.score : '-';
  $('mute').textContent = Sfx.muted ? '🔇' : '🔊';
}

function startGame() {
  round = 0; score = 0; results = []; run = null;
  $('intro').hidden = true; $('result').hidden = true;
  startRound();
}
function startRound() {
  const R = ROUNDS[round], d = rnd(30, 55), longer = rnd(0, 1);
  len = [TOTAL / 2, TOTAL / 2]; len[longer] += d; len[1 - longer] -= d;
  pending = [0, 0]; slide = [0, 0]; tieT = 0; final = null; elapsed = 0; lastTick = 0; drag = null;
  tilt = R.tilt ? (Math.random() < .5 ? -1 : 1) * 0.3 : 0;
  state = 'adjust';
  $('controls').hidden = false; $('nextBox').hidden = true;
  $('hudRound').textContent = `${round + 1}/7 ${R.name}`;
  $('hudSub').textContent = R.wrap ? `위에 올린 끈 −${R.wrap}mm` : '감김 없음';
  say(R.tip); hud(); resize();
}
function transfer(side, mm) {
  const m = Math.min(mm, len[1 - side] - MIN);
  if (m <= 0) return 0;
  len[side] += m; len[1 - side] -= m;
  return m;
}
function pull(side, mm) {
  if (state !== 'adjust' || mm <= 0) return;
  const R = ROUNDS[round];
  if (R.sticky) {
    pending[side] += mm; pending[1 - side] = 0;
    if (pending[side] < 7) { Sfx.snag(); return; }
    mm = pending[side] + rnd(0, 3); pending[side] = 0;
  }
  const m = transfer(side, Math.round(mm));
  if (!m) return;
  if (R.slip) slide[side] += m * 0.25;
  Sfx.slide();
}
function tie(top) {
  if (state !== 'adjust') return;
  state = 'tying'; topSide = top; tieT = 0; tieStart = performance.now(); drag = null;
  // remaining momentum settles before the knot closes
  for (const s of [0, 1]) { transfer(s, Math.round(slide[s])); slide[s] = 0; }
  final = len.slice(); final[top] -= ROUNDS[round].wrap;
  $('controls').hidden = true; say('슥— 꽉!'); Sfx.cinch();
}
function finishRound() {
  const R = ROUNDS[round], diff = Math.abs(final[0] - final[1]), pts = Math.max(0, 100 - diff * 3);
  score += pts; results.push({ name: R.name, diff, pts });
  state = 'reveal';
  const long = final[0] > final[1] ? '왼쪽' : '오른쪽';
  say(diff === 0 ? `✨ 칼각! 0mm  +${pts}점` : `${long}이 ${diff}mm 길어요  +${pts}점` + (diff <= 6 ? ' · 거의 완벽' : diff >= 30 ? ' · 끈 밟고 넘어짐 주의' : ''));
  diff <= 8 ? Sfx.good() : Sfx.bad();
  $('next').textContent = round === 6 ? '성적표 보기 ▶' : '다음 켤레 ▶';
  $('nextBox').hidden = false; hud();
}
function next() {
  if (state !== 'reveal') return;
  if (round < 6) { round++; startRound(); } else showResult();
}
function showResult() {
  state = 'result';
  const err = results.reduce((a, r) => a + r.diff, 0), perfect = results.filter(r => r.diff === 0).length;
  const title = score >= 660 ? '인간 줄자' : score >= 560 ? '현관의 장인' : score >= 420 ? '무난한 직장인' : score >= 250 ? '짝짝이 출근러' : '벨크로가 필요해';
  run = { score, err, perfect, title, rounds: results.slice() };
  const isBest = !best || score > best.score || (score === best.score && err < best.err);
  if (isBest) { best = { score, err }; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch (e) {} }
  $('newBest').hidden = !isBest;
  $('rTitle').textContent = title;
  $('rScore').textContent = score + '점';
  $('rDesc').textContent = `700점 만점 · 누적 오차 ${err}mm · 칼각 ${perfect}켤레`;
  $('rList').replaceChildren(...results.map((r, i) => {
    const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b');
    a.textContent = `${i + 1}. ${r.name}`; b.textContent = `${r.diff}mm · ${r.pts}점`; li.append(a, b); return li;
  }));
  $('result').hidden = false; $('nextBox').hidden = true; say(''); hud();
}
function saveCard() {
  if (!run) return;
  const snap = run; // a quick retry must not pull the result away mid-encode
  drawCertificate(snap).toBlob(b => {
    if (!b) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = `shoelace-certificate-${snap.score}.png`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, 'image/png');
}

/* ---------- drawing ---------- */
function resize() {
  const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  // keep the top strip free for the message bubble
  const top = Math.min(64, r.height * 0.14), s = Math.min(r.width / W, (r.height - top) / H);
  view = { s: s * dpr, ox: (r.width - W * s) / 2 * dpr, oy: (top + (r.height - top - H * s) / 2) * dpr };
}
function stroke(path, w, col) {
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = w + 5; g.strokeStyle = '#2b2420'; path(); g.stroke();
  g.lineWidth = w; g.strokeStyle = col; path(); g.stroke();
}
function shoe() {
  g.fillStyle = '#2b2420'; round_(160, 25, 280, 330, 130); g.fill();
  g.fillStyle = '#fff'; round_(168, 33, 264, 314, 124); g.fill();
  g.fillStyle = '#5b86c4'; round_(184, 48, 232, 284, 108); g.fill();
  g.fillStyle = '#d8e4f5'; round_(245, 80, 110, 200, 40); g.fill();
  for (let i = 0; i < 3; i++) {
    const y = 110 + i * 42;
    stroke(() => { g.beginPath(); g.moveTo(248, y); g.lineTo(352, y + 30); }, 11, '#fff3d6');
    stroke(() => { g.beginPath(); g.moveTo(352, y); g.lineTo(248, y + 30); }, 11, '#fff3d6');
  }
  g.fillStyle = '#2b2420';
  for (const x of [248, 352]) for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x, 110 + i * 42, 8, 0, 7); g.fill(); }
}
function round_(x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
// mirrored lace tail: straight-line reach from the eyelet is proportional to length
function tail(side, mm) {
  const s = side ? 1 : -1, x0 = KX + s * 50, y0 = KY, a = 0.68, L = mm * PX * 1.02;
  const ux = s * Math.sin(a), uy = Math.cos(a), x1 = x0 + ux * L, y1 = y0 + uy * L;
  const col = side ? '#ffb23e' : '#ff6b57';
  stroke(() => {
    g.beginPath(); g.moveTo(x0, y0);
    g.bezierCurveTo(x0 + ux * L * .3 + s * uy * 22, y0 + uy * L * .3 - ux * s * 22,
      x0 + ux * L * .7 - s * uy * 22, y0 + uy * L * .7 + ux * s * 22, x1, y1);
  }, 14, col);
  stroke(() => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + ux * 26, y1 + uy * 26); }, 11, '#444');
  g.fillStyle = '#2b2420'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center';
  g.fillText(side ? '오른쪽' : '왼쪽', x1 + s * 30, y1 + 4);
}
function bow(p) {
  const x = KX, y = KY;
  for (const side of [0, 1]) {
    const s = side ? 1 : -1, col = side ? '#ffb23e' : '#ff6b57';
    stroke(() => { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + s * 160 * p, y - 90 * p, x + s * 175 * p, y + 55 * p, x, y); }, 14, col);
  }
  for (const side of [0, 1]) {
    const s = side ? 1 : -1, col = side ? '#ffb23e' : '#ff6b57', tx = x + s * 70, end = y + 20 + final[side] * PX;
    stroke(() => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(tx, y + 10, tx, y + 70); g.lineTo(tx, end); }, 14, col);
    stroke(() => { g.beginPath(); g.moveTo(tx, end); g.lineTo(tx, end + 22); }, 11, '#444');
    if (state !== 'tying') {
      g.setLineDash([8, 7]); g.lineWidth = 3; g.strokeStyle = '#2b2420';
      g.beginPath(); g.moveTo(tx, end + 22); g.lineTo(x - s * 70, end + 22); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#2b2420'; g.font = '900 30px sans-serif'; g.textAlign = 'center';
      g.fillText(final[side] + 'mm', tx + s * 75, end);
    }
  }
  g.fillStyle = topSide ? '#ffb23e' : '#ff6b57'; g.strokeStyle = '#2b2420'; g.lineWidth = 4;
  round_(x - 20, y - 16, 40, 32, 12); g.fill(); g.stroke();
}
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  g.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
  const R = ROUNDS[round];
  // doormat
  g.fillStyle = '#e4d3af'; round_(20, 10, 560, 600, 34); g.fill();
  g.save();
  if (state === 'adjust' && tilt) { g.translate(KX, KY); g.rotate(tilt); g.scale(.86, .86); g.translate(-KX, -KY); }
  shoe();
  if (state === 'adjust' || state === 'intro') {
    if (state === 'adjust' && R.guide) {
      // where both tips would sit when the final tails come out equal (either side on top)
      g.setLineDash([9, 9]); g.strokeStyle = '#2f6fed'; g.lineWidth = 3;
      g.beginPath(); g.arc(KX - 50, KY, TOTAL / 2 * PX * 1.02, Math.PI / 2 + .45, Math.PI / 2 + .91); g.stroke();
      g.beginPath(); g.arc(KX + 50, KY, TOTAL / 2 * PX * 1.02, Math.PI / 2 - .91, Math.PI / 2 - .45); g.stroke();
      g.setLineDash([]);
    }
    tail(0, len[0]); tail(1, len[1]);
  } else if (final) bow(state === 'tying' ? Math.min(1, tieT / .7) : 1);
  g.restore();
  if (state === 'adjust' && R.dark) {
    const a = clamp((elapsed - 2.2) * 1.6, 0, .93);
    g.fillStyle = `rgba(12,10,20,${a})`; round_(20, 10, 560, 600, 34); g.fill();
    if (a > .6) { g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText('센서등 OFF · 감으로!', KX, 580); }
  }
  if (state === 'adjust' && R.limit) {
    const left = Math.max(0, R.limit - elapsed);
    g.fillStyle = left < 3 ? '#e2553f' : '#2b2420'; g.font = '900 46px sans-serif'; g.textAlign = 'right';
    g.fillText(left.toFixed(1) + '초', 560, 70);
  }
}
function frame(now) {
  const dt = Math.min(.25, (now - last) / 1000); last = now; // slow frames must not slow the clock
  if (state === 'adjust') {
    elapsed += dt;
    for (const s of [0, 1]) if (slide[s] >= 1) {
      const m = Math.min(Math.floor(slide[s]), Math.max(1, Math.round(dt * 30)));
      slide[s] = transfer(s, m) ? slide[s] - m : 0;
    }
    const lim = ROUNDS[round].limit;
    if (lim) {
      const left = Math.ceil(lim - elapsed);
      if (left <= 3 && left > 0 && left !== lastTick) { lastTick = left; Sfx.tick(); }
      if (elapsed >= lim) tie(0);
    }
  } else if (state === 'tying') { tieT = (performance.now() - tieStart) / 1000; if (tieT >= .9) finishRound(); }
  draw(); requestAnimationFrame(frame);
}

/* ---------- input ---------- */
cv.addEventListener('pointerdown', e => {
  if (state !== 'adjust' || drag || e.button > 0) return;
  e.preventDefault();
  const r = cv.getBoundingClientRect();
  drag = { id: e.pointerId, side: e.clientX - r.left < r.width / 2 ? 0 : 1, x: e.clientX, y: e.clientY, far: 0, acc: 0 };
  moved = 0;
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
});
cv.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y, s = drag.side ? 1 : -1;
  drag.x = e.clientX; drag.y = e.clientY;
  moved += Math.hypot(dx, dy);
  // only outward / downward motion counts: you cannot push a lace
  const out = (dx * s * .75 + dy * .66) * .38;
  if (out <= 0) return;
  drag.acc += out;
  const mm = Math.floor(drag.acc);
  if (mm >= 1) { drag.acc -= mm; pull(drag.side, mm); }
});
function release(e) {
  if (!drag || e.pointerId !== drag.id) return;
  if (e.type === 'pointerup' && moved < 6) pull(drag.side, 4);
  drag = null;
}
cv.addEventListener('pointerup', release);
cv.addEventListener('pointercancel', release);
document.querySelectorAll('.pull').forEach(b => b.addEventListener('click', () => pull(+b.dataset.side, 1)));
document.querySelectorAll('.tie').forEach(b => b.addEventListener('click', () => tie(+b.dataset.top)));
$('start').addEventListener('click', startGame);
$('retry').addEventListener('click', startGame);
$('next').addEventListener('click', e => { if (e.detail < 2) next(); });
$('save').addEventListener('click', saveCard);
$('mute').addEventListener('click', () => { Sfx.toggle(); hud(); });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const c = e.code;
  if (c === 'KeyM') { Sfx.toggle(); hud(); return; }
  if (state === 'adjust') {
    if (c === 'ArrowLeft' || c === 'KeyA') { e.preventDefault(); pull(0, e.shiftKey ? 1 : 4); }
    else if (c === 'ArrowRight' || c === 'KeyD') { e.preventDefault(); pull(1, e.shiftKey ? 1 : 4); }
    else if (c === 'KeyQ') pull(0, 1);
    else if (c === 'KeyP') pull(1, 1);
    else if (!e.repeat && (e.key === '1' || c === 'Digit1')) tie(0);
    else if (!e.repeat && (e.key === '2' || c === 'Digit2')) tie(1);
    return;
  }
  if (e.repeat) return;
  const enter = c === 'Enter' || c === 'Space';
  if (enter && e.target.tagName === 'BUTTON') return; // native click handles it
  if (state === 'reveal' && enter) { e.preventDefault(); next(); }
  else if (state === 'intro' && enter) { e.preventDefault(); startGame(); }
  else if (state === 'result' && c === 'KeyR') startGame();
});
new ResizeObserver(resize).observe(cv);
hud(); resize(); requestAnimationFrame(frame);
