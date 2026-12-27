(() => {
'use strict';
const $ = id => document.getElementById(id);
const cv = $('stage'), g = cv.getContext('2d');
const W = 720, H = 760, DUR = 30, FLAT_OK = 0.12;
const SLOT = { x: 360, y: 255 }, HOME = { x: 360, y: 575 };
const KEY = 'memezip.billInsert.v1';
const FONT = 'system-ui,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';

let best = { score: 0, count: 0, combo: 0 };
let muted = false;
try {
  const s = JSON.parse(localStorage.getItem(KEY));
  if (s) { Object.assign(best, s.best); muted = !!s.muted; }
} catch {}
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify({ best, muted })); } catch {} };

/* ---------- 소리 ---------- */
let ac;
function audio() {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  if (!ac) ac = new C();
  if (ac.state === 'suspended') ac.resume();
}
function tone(f1, f2, dur, type = 'square', vol = 0.08, delay = 0) {
  if (muted || !ac) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), a = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f1, t);
  o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  a.gain.setValueAtTime(vol, t);
  a.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(a).connect(ac.destination);
  o.start(t); o.stop(t + dur);
}
const sfx = {
  rub() { tone(900 + Math.random() * 900, 300, 0.05, 'sawtooth', 0.025); },
  motor() { tone(90, 130, 0.3, 'sawtooth', 0.07); },
  ok() { tone(880, 880, 0.09, 'square', 0.07, 0.2); tone(1320, 1320, 0.16, 'square', 0.07, 0.29); },
  spit() { tone(130, 70, 0.3, 'sawtooth', 0.1); tone(500, 90, 0.2, 'square', 0.08, 0.2); },
  end() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.12, i * 0.12)); }
};
function paintMute() {
  $('mute').textContent = muted ? '🔇' : '🔊';
  $('mute').setAttribute('aria-pressed', muted);
}
function toggleMute() { muted = !muted; persist(); paintMute(); audio(); }

/* ---------- 상태 ---------- */
let state = 'ready', left = DUR, last = 0;
let count = 0, score = 0, combo = 0, maxCombo = 0, rejects = 0;
let bill, slotBase = 0, slot = 0, anim = null, msg = null, clock = 0;
const rand = (a, b) => a + Math.random() * (b - a);
const tol = () => Math.max(3, 8 - combo * 0.5);

function makeCreases() {
  return Array.from({ length: 16 }, () => ({ x: rand(-150, 150), y: rand(-62, 62), a: rand(0, Math.PI), l: rand(30, 90) }));
}
function newBill() {
  bill = {
    crumple: 1, creases: makeCreases(),
    edge: Array.from({ length: 28 }, () => [rand(-1, 1), rand(-1, 1)])
  };
  slotBase = Math.round(rand(8, 28)) * (Math.random() < 0.5 ? -1 : 1);
  slot = slotBase;
  setAngle(0);
}
function setAngle(v) { $('angle').value = Math.max(-40, Math.min(40, Math.round(v))); }
const angle = () => +$('angle').value;
const diff = () => Math.abs(angle() - Math.round(slot));

function hud() {
  $('time').textContent = Math.max(0, left).toFixed(1);
  $('count').textContent = count;
  $('score').textContent = score;
  $('combo').textContent = combo;
  const c = Math.ceil(bill.crumple * 100), flatOk = bill.crumple <= FLAT_OK, d = diff();
  $('mFlat').textContent = flatOk ? `빳빳함 ✓ (구김 ${c}%)` : `구김 ${c}% (12% 이하)`;
  $('mFlat').className = flatOk ? 'ok' : '';
  $('mAngle').textContent = `각도 차 ${d}° (±${Math.floor(tol())}°)` + (d <= tol() ? ' ✓' : '');
  $('mAngle').className = d <= tol() ? 'ok' : '';
}

const canAct = () => state === 'play' && !anim;
function flatten(amount) {
  if (!canAct() || bill.crumple <= 0) return;
  bill.crumple = Math.max(0, bill.crumple - amount);
}
function insert() {
  if (!canAct()) return;
  const d = diff(), t = tol();
  const flatOk = bill.crumple <= FLAT_OK, angOk = d <= t;
  const ok = flatOk && angOk;
  anim = { ok, t: 0, dur: ok ? 0.45 : 0.65, angle: angle(), slot: Math.round(slot) };
  sfx.motor();
  if (ok) {
    const bonus = Math.round(50 * (1 - d / t));
    const pts = 100 + bonus + combo * 20;
    combo++; count++; score += pts; maxCombo = Math.max(maxCombo, combo);
    msg = { text: d === 0 ? `완벽! +${pts}` : `꿀꺽! +${pts}`, color: '#7dffb0', t: 1 };
    sfx.ok();
  } else {
    combo = 0; rejects++;
    const why = !flatOk && !angOk ? '구김도 각도도!' : !flatOk ? '아직 구겨졌어요' : '각도가 삐뚤어요';
    msg = { text: `퉤! ${why}`, color: '#ff8a8a', t: 1.2 };
    sfx.spit();
  }
  hud();
}
function finishAnim() {
  if (anim.ok) newBill();
  else {
    bill.crumple = Math.min(1, bill.crumple + 0.3);
    bill.creases = makeCreases();
    setAngle(angle() + (Math.random() < 0.5 ? -1 : 1) * rand(8, 15));
  }
  anim = null;
}

function start() {
  audio();
  count = score = combo = maxCombo = rejects = 0;
  left = DUR; anim = null; msg = null; clock = 0;
  newBill();
  state = 'play';
  $('startScreen').hidden = $('endScreen').hidden = true;
  document.activeElement?.blur();
  hud();
}

function end() {
  state = 'end'; left = 0; anim = null; msg = null; drag = null;
  const isNew = score > best.score;
  best = { score: Math.max(best.score, score), count: Math.max(best.count, count), combo: Math.max(best.combo, maxCombo) };
  persist(); hud(); sfx.end();
  drawCert(isNew);
  $('cert').src = certCanvas.toDataURL('image/png');
  $('endTitle').textContent = isNew ? '🎉 신기록!' : `최고 기록 ${best.score}점`;
  $('endScreen').hidden = false;
  // 마지막 순간 연타로 바로 재시작되는 것 방지
  $('again').disabled = true;
  setTimeout(() => { $('again').disabled = false; }, 700);
}

/* ---------- 그리기 ---------- */
function rr(c, x, y, w, h, r, fill) {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill();
}
function text(c, s, x, y, size, color, weight = 800) {
  c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = color;
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y);
}
// 완전 창작 장난감 지폐 (실제 화폐 도안 아님)
function drawBill(c, b) {
  const w = 340, h = 150, k = b.crumple, shrink = 1 - k * 0.14;
  c.save();
  c.scale(shrink, 1 - k * 0.08);
  c.beginPath();
  const pts = [];
  for (let i = 0; i < 9; i++) pts.push([-w / 2 + w * i / 9, -h / 2]);
  for (let i = 0; i < 5; i++) pts.push([w / 2, -h / 2 + h * i / 5]);
  for (let i = 0; i < 9; i++) pts.push([w / 2 - w * i / 9, h / 2]);
  for (let i = 0; i < 5; i++) pts.push([-w / 2, h / 2 - h * i / 5]);
  pts.forEach(([x, y], i) => c.lineTo(x + b.edge[i][0] * 16 * k, y + b.edge[i][1] * 16 * k));
  c.closePath();
  c.fillStyle = '#b9dcae'; c.fill();
  c.save(); c.clip();
  c.strokeStyle = '#4d8259'; c.lineWidth = 4; c.strokeRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24);
  // 만두 마스코트
  c.fillStyle = '#fff4d6'; c.beginPath(); c.arc(-85, 18, 42, Math.PI, 0); c.quadraticCurveTo(-85, 52, -127, 18); c.fill(); c.stroke();
  c.fillStyle = '#31533a';
  c.beginPath(); c.arc(-99, 8, 4, 0, 7); c.arc(-71, 8, 4, 0, 7); c.fill();
  c.beginPath(); c.arc(-85, 15, 8, 0, Math.PI); c.stroke();
  text(c, '1000', 62, -10, 62, '#31533a', 900);
  text(c, '밈집은행 장난감 천원', 55, 38, 19, '#31533a');
  c.lineWidth = 3;
  b.creases.forEach(l => {
    const dx = Math.cos(l.a) * l.l / 2, dy = Math.sin(l.a) * l.l / 2;
    c.strokeStyle = `rgba(30,60,30,${0.65 * k})`;
    c.beginPath(); c.moveTo(l.x - dx, l.y - dy); c.lineTo(l.x, l.y + 6); c.lineTo(l.x + dx, l.y + dy); c.stroke();
    c.strokeStyle = `rgba(255,255,255,${0.8 * k})`;
    c.beginPath(); c.moveTo(l.x - dx + 4, l.y - dy + 4); c.lineTo(l.x + 4, l.y + 10); c.stroke();
  });
  c.restore();
  c.restore();
}

function draw() {
  g.clearRect(0, 0, W, H);
  rr(g, 0, 0, W, H, 0, '#2c3150');
  rr(g, 70, 20, 580, 370, 30, '#e5533d');
  rr(g, 100, 45, 520, 80, 16, '#fff1c9');
  text(g, '만두 음료 자판기', 360, 87, 40, '#a52a1c', 900);
  // 투입구
  rr(g, 130, 145, 460, 220, 22, '#b93b2b');
  g.save(); g.translate(SLOT.x, SLOT.y); g.rotate(slot * Math.PI / 180);
  rr(g, -200, -34, 400, 68, 18, '#d9dde8');
  rr(g, -178, -11, 356, 22, 11, '#0d0f18');
  const lamp = anim ? (anim.ok ? '#3dff8b' : '#ff3b3b') : '#ffd34d';
  rr(g, -28, -29, 56, 10, 5, lamp);
  g.restore();
  text(g, `투입구 ${Math.round(slot)}°`, 360, 345, 24, '#ffe3dc');
  // 받침
  rr(g, 40, 430, 640, 300, 26, '#3b426a');
  text(g, bill.crumple > FLAT_OK ? '👆 좌우로 문질러 펴세요' : '빳빳! 각도 맞추고 투입', 360, 702, 26, '#c9cfef');

  let x = HOME.x, y = HOME.y, a = angle(), show = true;
  if (anim) {
    const p = Math.min(1, anim.t / anim.dur);
    const rot = anim.slot * Math.PI / 180;
    if (anim.ok) {
      // 지폐가 투입구 너머로 빨려 들어감: 투입구 선 위쪽은 잘라냄
      const q = Math.max(0, (p - 0.45) / 0.55), e = Math.min(1, p / 0.45);
      g.save(); g.translate(SLOT.x, SLOT.y); g.rotate(rot);
      g.beginPath(); g.rect(-400, 0, 800, 600); g.clip();
      g.translate(0, (HOME.y - SLOT.y) * (1 - e) + 90 * e - 180 * q);
      g.scale(1 - 0.03 * e, 1);
      drawBill(g, bill);
      g.restore();
      show = false;
    } else {
      const e = p < 0.35 ? p / 0.35 : 1 - (p - 0.35) / 0.65;
      y = HOME.y - (HOME.y - SLOT.y - 75) * e;
      a = anim.angle + (p > 0.35 ? Math.sin(p * 40) * 12 * (1 - p) : 0);
    }
  }
  if (show) {
    g.save(); g.translate(x, y); g.rotate(a * Math.PI / 180);
    drawBill(g, bill);
    if (!anim) {
      g.strokeStyle = diff() <= tol() ? '#7dffb0' : '#ffffff55';
      g.setLineDash([12, 10]); g.lineWidth = 3;
      g.beginPath(); g.moveTo(-205, 0); g.lineTo(-178, 0); g.moveTo(178, 0); g.lineTo(205, 0); g.stroke();
    }
    g.restore();
  }
  if (msg) {
    g.globalAlpha = Math.min(1, msg.t * 2);
    g.lineWidth = 8; g.strokeStyle = '#161a2b';
    g.font = `900 46px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.strokeText(msg.text, 360, 408);
    text(g, msg.text, 360, 408, 46, msg.color, 900);
    g.globalAlpha = 1;
  }
}

/* ---------- 인증서 1080x1350 ---------- */
const certCanvas = document.createElement('canvas');
certCanvas.width = 1080; certCanvas.height = 1350;
function grade() {
  if (count >= 14) return ['S', '자판기의 지배자', '자판기가 먼저 인사합니다'];
  if (count >= 10) return ['A', '자판기 마스터', '구김 따위는 통하지 않는 손'];
  if (count >= 6) return ['B', '빳빳함 감별사', '뒷사람이 박수를 칩니다'];
  if (count >= 3) return ['C', '지폐 다림질 견습생', '동전을 챙기면 더 좋아요'];
  return ['D', '퉤! 단골 손님', '자판기와 화해가 필요합니다'];
}
function drawCert(isNew) {
  const c = certCanvas.getContext('2d'), [gr, title, line] = grade();
  c.fillStyle = '#fff6dc'; c.fillRect(0, 0, 1080, 1350);
  c.strokeStyle = '#a52a1c'; c.lineWidth = 22; c.strokeRect(36, 36, 1008, 1278);
  c.lineWidth = 4; c.strokeRect(68, 68, 944, 1214);
  text(c, '밈집 자판기 협회 (가상)', 540, 140, 36, '#7a5b3a');
  text(c, '자판기 마스터 인증서', 540, 235, 76, '#a52a1c', 900);
  c.fillStyle = '#a52a1c'; c.beginPath(); c.arc(540, 440, 125, 0, 7); c.fill();
  text(c, gr, 540, 448, 170, '#ffd34d', 900);
  text(c, title, 540, 635, 66, '#161a2b', 900);
  text(c, line, 540, 710, 36, '#5a5a6a', 600);
  [['투입 성공', `${count}장`], ['점수', `${score}점`], ['최대 연속', `${maxCombo}장`], ['뱉음', `${rejects}번`]].forEach(([k, v], i) => {
    const y = 805 + i * 76;
    rr(c, 190, y - 32, 700, 64, 14, i % 2 ? '#f6e7bd' : '#f1dca6');
    text(c, k, 350, y, 34, '#7a5b3a');
    text(c, v, 720, y, 40, '#161a2b', 900);
  });
  c.save(); c.translate(540, 1150); c.rotate(-0.05);
  drawBill(c, { crumple: 0, creases: [], edge: bill.edge });
  c.restore();
  if (isNew) text(c, '★ 신기록 ★', 880, 330, 36, '#a52a1c', 900);
  text(c, 'memezip.me · 구겨진 천원 한 번에 넣기', 540, 1256, 28, '#7a5b3a');
}
$('save').addEventListener('click', () => {
  certCanvas.toBlob(b => {
    if (!b) return;
    const u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = `vending-master-${count}.png`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 5000);
  }, 'image/png');
});

/* ---------- 입력 ---------- */
let drag = null, rubDist = 0;
cv.addEventListener('pointerdown', e => {
  if (!canAct()) return;
  const r = cv.getBoundingClientRect();
  if ((e.clientY - r.top) * H / r.height < 430) return;
  e.preventDefault(); audio();
  cv.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
cv.addEventListener('pointermove', e => {
  if (!drag || drag.id !== e.pointerId || !canAct()) return;
  const r = cv.getBoundingClientRect();
  const d = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) * W / r.width;
  drag.x = e.clientX; drag.y = e.clientY;
  flatten(d / 1100);
  rubDist += d;
  if (rubDist > 90 && bill.crumple > 0) { rubDist = 0; sfx.rub(); }
  hud();
});
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => cv.addEventListener(t, () => { drag = null; }));
function tapFlat() { if (canAct()) { audio(); flatten(0.15); sfx.rub(); hud(); } }
$('flat').addEventListener('click', tapFlat);
$('insert').addEventListener('click', () => { audio(); insert(); });
$('angle').addEventListener('input', () => { if (state === 'play') hud(); });
$('mute').addEventListener('click', toggleMute);
$('start').addEventListener('click', start);
$('again').addEventListener('click', start);
window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyM') { if (!e.repeat) toggleMute(); return; }
  if (state !== 'play') return;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) tapFlat(); }
  else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'ArrowUp') { e.preventDefault(); if (!e.repeat) { audio(); insert(); } }
  else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    e.preventDefault();
    if (!anim) { setAngle(angle() + (e.code === 'ArrowLeft' ? -2 : 2)); hud(); }
  }
});

function frame(now) {
  // 실제 시간 기준. 탭이 숨겨졌던 시간은 visibilitychange에서 제외
  const dt = last ? Math.max(0, (now - last) / 1000) : 0;
  last = now;
  if (state === 'play') {
    left -= dt; clock += dt;
    // 3연속부터 투입구가 흔들림
    if (!anim) slot = slotBase + (combo >= 3 ? Math.sin(clock * 2) * Math.min(8, (combo - 2) * 1.5) : 0);
    if (anim) { anim.t += dt; if (anim.t >= anim.dur) finishAnim(); }
    if (msg && (msg.t -= dt) <= 0) msg = null;
    hud();
    if (left <= 0) end();
  }
  draw();
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => { last = performance.now(); });

newBill(); paintMute(); hud();
$('bestLine').textContent = best.score ? `내 최고 기록: ${best.score}점 · ${best.count}장` : '10장 넣으면 자판기 마스터!';
requestAnimationFrame(frame);
})();
