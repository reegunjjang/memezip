'use strict';
const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d');
const ROUNDS = 7, LIMIT = 60, MAG = 3, KEY = 'stapler-punch.best';
const DOCS = [
  { name: '주간 업무보고', sheets: 5 }, { name: '회의록 초안', sheets: 12 },
  { name: '분기 실적 자료', sheets: 28 }, { name: '법인카드 영수증', sheets: 8 },
  { name: '기획안 최종', sheets: 40 }, { name: '기획안 진짜최종', sheets: 18 },
  { name: '감사 대비 증빙 전부', sheets: 55 }
];
const FONT = 'system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif';

const S = { mode: 'intro', round: 0, score: 0, time: LIMIT, ammo: MAG, angle: 0, target: 45,
  power: 0, holding: false, wait: 0, shot: null, log: [], t: 0 };

/* ---------- 저장 ---------- */
function loadBest() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } }
function saveBest(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} }
const bestText = () => { const b = loadBest(); return b ? `내 최고 기록: ${b.score}점 · ${b.title}` : '아직 기록이 없어요'; };

/* ---------- 소리 ---------- */
let ac = null, muted = false;
try { muted = localStorage.getItem('stapler-punch.mute') === '1'; } catch {}
function audio() {
  if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); }
  if (ac && ac.state === 'suspended') ac.resume();
}
function tone(freq, dur, type = 'square', vol = .15, delay = 0, to = 0) {
  if (muted || !ac) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(v).connect(ac.destination); o.start(t); o.stop(t + dur);
}
const SFX = {
  chunk() { tone(190, .09, 'square', .25, 0, 60); tone(1800, .04, 'square', .12, .02); tone(120, .1, 'triangle', .3, .05, 50); },
  bend() { tone(600, .25, 'sawtooth', .16, 0, 140); tone(300, .2, 'sawtooth', .1, .1, 90); },
  miss() { tone(900, .03, 'square', .12); tone(500, .05, 'square', .1, .07); },
  empty() { tone(1200, .025, 'square', .12); },
  load() { tone(300, .06, 'square', .2); tone(700, .08, 'square', .18, .08); },
  jam() { tone(150, .18, 'sawtooth', .2, 0, 90); },
  done() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'triangle', .22, i * .1)); }
};
function drawMute() { $('mute').textContent = muted ? '🔇' : '🔊'; $('mute').setAttribute('aria-pressed', String(muted)); }
$('mute').onclick = () => { muted = !muted; try { localStorage.setItem('stapler-punch.mute', muted ? '1' : '0'); } catch {} drawMute(); audio(); SFX.load(); };
drawMute();

/* ---------- 규칙 ---------- */
// 두께에 따라 필요한 압력 중심이 올라가고, 뒤 라운드일수록 허용폭이 좁아진다.
const need = () => { const n = DOCS[S.round].sheets; return { mid: 32 + n * .95, half: 11 - S.round * .75 }; };
const angleTol = () => 8 - S.round * .6;
const rnd = (a, b) => a + Math.random() * (b - a);

function start() {
  audio();
  Object.assign(S, { mode: 'play', round: 0, score: 0, time: LIMIT, ammo: MAG, log: [], holding: false, t: 0 });
  $('intro').hidden = $('end').hidden = $('reloadBox').hidden = true;
  setupRound(); hud();
}
function setupRound() {
  S.target = Math.round(rnd(20, 65)) * (Math.random() < .5 ? -1 : 1);
  let a; do a = Math.round(rnd(-70, 70)); while (Math.abs(a - S.target) < 25);
  setAngle(a); S.power = 0; S.shot = null; S.holding = false;
  $('press').classList.remove('down');
  const z = need();
  $('zone').style.left = (z.mid - z.half) + '%'; $('zone').style.width = z.half * 2 + '%';
  toast(`${DOCS[S.round].name} · ${DOCS[S.round].sheets}장`, '#1d2230');
  hud();
}
function setAngle(a) { S.angle = Math.max(-90, Math.min(90, a)); $('angle').value = S.angle; }
function toast(msg, color) { $('toast').textContent = msg; $('toast').style.color = color; }
function hud() {
  $('time').textContent = Math.max(0, S.time).toFixed(1);
  $('time').classList.toggle('hurry', S.time < 10);
  $('round').textContent = `${Math.min(S.round + 1, ROUNDS)}/${ROUNDS}`;
  $('score').textContent = S.score;
  $('ammo').textContent = '●'.repeat(S.ammo) + '○'.repeat(MAG - S.ammo);
  $('reload').classList.toggle('empty', S.ammo === 0);
  $('fill').style.width = S.power + '%';
  $('gtext').textContent = S.holding ? '지금 떼면 찍힘' : '누르는 힘 (초록에서 떼기)';
}

function press() {
  if (S.mode !== 'play' || S.holding || S.wait > 0) return;
  audio();
  if (S.ammo === 0) { SFX.empty(); toast('헛딸깍! 심이 없어요. 재장전!', '#d33b2f'); return; }
  S.holding = true; S.power = 0; $('press').classList.add('down');
}
function release() {
  if (!S.holding) return;
  S.holding = false; $('press').classList.remove('down');
  if (S.mode !== 'play') return;
  const z = need(), dp = S.power - z.mid, da = S.angle - S.target;
  S.ammo--;
  let kind, msg, pts = 0;
  const pOk = Math.abs(dp) <= z.half, aErr = Math.abs(da);
  if (dp < -z.half) { kind = 'miss'; msg = '헛찍힘! 심이 끝까지 안 뚫렸어요'; pts = 10; SFX.miss(); }
  else if (dp > z.half) { kind = 'bent'; msg = '콰직… 심이 구부러졌어요'; pts = 10; SFX.bend(); }
  else {
    const ps = 60 - Math.round(Math.abs(dp) / z.half * 20);
    const as = aErr <= angleTol() ? 40 - Math.round(aErr / angleTol() * 10) : Math.max(0, Math.round(25 - (aErr - angleTol())));
    pts = ps + as;
    if (aErr <= angleTol()) { kind = 'clean'; msg = pts >= 90 ? '완벽한 철컥! ✨' : '깔끔하게 철!'; }
    else { kind = 'skew'; msg = `삐뚤! 각도가 ${Math.round(aErr)}° 어긋남`; }
    SFX.chunk();
  }
  if (!pOk && aErr > angleTol()) msg += ' (각도도 삐뚤)';
  S.shot = { kind, angle: S.angle, age: 0 };
  S.score += pts; S.log.push({ kind, pts });
  toast(`${msg} +${pts}`, kind === 'clean' ? '#177a35' : '#d33b2f');
  S.wait = 1.0;
  if (navigator.vibrate) navigator.vibrate(kind === 'clean' ? 30 : [30, 40, 30]);
  hud();
}
function next() {
  S.round++;
  if (S.round >= ROUNDS) return finish(true);
  setupRound();
}

/* ---------- 재장전 ---------- */
const R = { pos: 0, dir: 1, a: 40, w: 22, lock: 0 };
function openReload() {
  if (S.mode !== 'play' || S.wait > 0 || S.holding) return;
  if (S.ammo === MAG) { toast('심은 이미 가득해요', '#1d2230'); return; }
  audio(); S.mode = 'reload';
  Object.assign(R, { pos: 0, dir: 1, a: rnd(30, 60), w: 22, lock: 0 });
  $('sweet').style.left = R.a + '%'; $('sweet').style.width = R.w + '%';
  $('jam').textContent = ''; $('reloadBox').hidden = false; $('push').focus();
}
function push() {
  if (S.mode !== 'reload' || R.lock > 0) return;
  const c = R.pos + 1;
  if (c >= R.a && c <= R.a + R.w) {
    S.ammo = MAG; S.mode = 'play'; $('reloadBox').hidden = true; $('push').blur();
    SFX.load(); toast('재장전 완료!', '#177a35'); hud();
  } else { R.lock = .7; SFX.jam(); $('jam').textContent = '심이 걸렸어요! 잠깐…'; }
}

/* ---------- 결과 ---------- */
function titleFor(score, clean) {
  if (clean === ROUNDS && score >= 630) return '전설의 총무팀 장인';
  if (score >= 560) return '결재판의 지배자';
  if (score >= 430) return '믿고 맡기는 사원';
  if (score >= 280) return '클립으로 갈아탈 인재';
  return '심 파괴 전문가';
}
let result = null;
function finish(completed) {
  S.mode = 'end'; S.holding = false; $('press').classList.remove('down'); $('reloadBox').hidden = true;
  const clean = S.log.filter(x => x.kind === 'clean').length;
  const bonus = completed ? Math.round(Math.max(0, S.time) * 3) : 0;
  const total = S.score + bonus;
  result = { total, bonus, clean, completed, used: LIMIT - Math.max(0, S.time), title: titleFor(total, clean),
    log: S.log.slice() };
  S.score = total; hud();
  if (!completed) $('round').textContent = `${S.log.length}/${ROUNDS}`;
  const best = loadBest(), isNew = !best || total > best.score;
  if (isNew) saveBest({ score: total, title: result.title });
  $('bestEnd').textContent = isNew ? `🎉 새 최고 기록! ${total}점` : bestText();
  drawCert(); SFX.done();
  $('end').hidden = false; $('end').scrollTop = 0;
}
function drawCert() {
  const c = $('cert').getContext('2d'), W = 1080, H = 1350, r = result;
  c.fillStyle = '#fbf6e9'; c.fillRect(0, 0, W, H);
  c.strokeStyle = '#9c7a2e'; c.lineWidth = 18; c.strokeRect(36, 36, W - 72, H - 72);
  c.lineWidth = 4; c.strokeRect(64, 64, W - 128, H - 128);
  drawStaple(c, 150, 150, -Math.PI / 4, 'clean', 3.4);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  const t = (s, y, size, color = '#1d2230', w = 700) => { c.fillStyle = color; c.font = `${w} ${size}px ${FONT}`; c.fillText(s, W / 2, y, W - 180); };
  t(r.completed ? '상  장' : '시 말 서', 250, 120, '#1d2230', 900);
  t('호치키스 심 안 구부러지게 서류 찍기', 330, 40, '#6d5a2b');
  t(r.title, 480, 82, '#c23327', 900);
  t(`${r.total}점`, 660, 170, '#1d2230', 900);
  t(`깔끔 ${r.clean}/${ROUNDS} · ${r.used.toFixed(1)}초 · 시간 보너스 +${r.bonus}`, 735, 38, '#444');
  const ICON = { clean: ['깔끔', '#2f9e4f'], skew: ['삐뚤', '#d98a1c'], miss: ['헛찍', '#7b8190'], bent: ['구부', '#c23327'] };
  for (let i = 0; i < ROUNDS; i++) {
    const x = 156 + i * 128, [label, col] = r.log[i] ? ICON[r.log[i].kind] : ['미철', '#c9c2b0'];
    c.fillStyle = col; c.beginPath(); c.arc(x, 850, 52, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = `900 34px ${FONT}`; c.fillText(label, x, 862);
  }
  t(r.completed ? '위 사람은 회의 시작 전에 서류를 모두 철하였기에' : '위 사람은 회의가 시작되도록 서류를 붙들고 있었기에', 1000, 40);
  t(r.completed ? '이 상장을 수여합니다.' : '사유를 정중히 기록합니다.', 1062, 40);
  t('사이드 사무실 총무팀 (가상)', 1170, 44, '#6d5a2b', 900);
  t('나도 도전 → memezip.me', 1245, 32, '#888', 500);
}
$('save').onclick = () => {
  $('cert').toBlob(b => {
    const a = document.createElement('a'), u = URL.createObjectURL(b);
    a.href = u; a.download = 'stapler-punch-certificate.png';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 3000);
  }, 'image/png');
};

/* ---------- 그리기 ---------- */
function drawStaple(c, x, y, a, kind, s = 1) {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#6f7785'; c.lineWidth = 7;
  c.beginPath();
  if (kind === 'bent') { c.moveTo(-34, 14); c.lineTo(-16, -8); c.lineTo(-2, 9); c.lineTo(14, -12); c.lineTo(20, 4); c.lineTo(38, 18); }
  else if (kind === 'miss') { c.moveTo(-30, 0); c.lineTo(-28, 0); c.moveTo(28, 0); c.lineTo(30, 0); }
  else { c.moveTo(-30, 0); c.lineTo(30, 0); }
  c.stroke();
  if (kind === 'miss') { c.strokeStyle = '#6f778555'; c.beginPath(); c.moveTo(18, 30); c.lineTo(54, 48); c.stroke(); }
  c.restore();
}
function rounded(x, y, w, h, r, fill) {
  g.fillStyle = fill; g.beginPath(); g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.fill();
}
const P = { x: 250, y: 230 }; // 철할 위치
function draw() {
  g.clearRect(0, 0, 720, 600);
  const doc = DOCS[Math.min(S.round, ROUNDS - 1)];
  // 두께: 겹친 종이
  const layers = Math.min(24, Math.ceil(doc.sheets / 2.3));
  for (let i = layers; i >= 0; i--) {
    g.fillStyle = i ? (i % 2 ? '#d9d4c6' : '#f4f1e8') : '#fff';
    g.fillRect(110 + i * 1.6, 90 + i * 2.2, 500, 440);
  }
  g.strokeStyle = '#bbb5a5'; g.lineWidth = 2; g.strokeRect(110, 90, 500, 440);
  g.fillStyle = '#1d2230'; g.textAlign = 'center'; g.font = `800 32px ${FONT}`;
  g.fillText(doc.name, 390, 370);
  g.fillStyle = '#c9c4b6';
  for (let i = 0; i < 4; i++) g.fillRect(180, 400 + i * 28, i === 3 ? 220 : 360, 10);
  g.fillStyle = '#c23327'; g.font = `700 24px ${FONT}`;
  g.fillText(`${doc.sheets}장`, 555, 135);
  // 정렬선
  const tr = S.target * Math.PI / 180;
  g.save(); g.translate(P.x, P.y); g.rotate(tr);
  g.strokeStyle = '#d33b2f'; g.lineWidth = 4; g.setLineDash([12, 9]);
  g.beginPath(); g.moveTo(-130, 0); g.lineTo(130, 0); g.stroke(); g.setLineDash([]);
  g.restore();
  if (S.shot) {
    drawStaple(g, P.x, P.y, S.shot.angle * Math.PI / 180, S.shot.kind, 1.7);
    if (S.shot.age < .18) return;
  }
  // 호치키스 (위에서 본 모습, 반투명)
  const k = S.holding ? 1 - S.power / 700 : 1;
  g.save(); g.translate(P.x, P.y); g.rotate(S.angle * Math.PI / 180);
  if (S.shot) g.translate(0, -Math.min(130, (S.shot.age - .18) * 500));
  g.scale(k, k);
  g.globalAlpha = .78;
  rounded(-62, -34, 290, 68, 30, '#24305e');
  rounded(-52, -24, 230, 26, 13, '#4558a8');
  g.globalAlpha = 1;
  rounded(186, -20, 30, 40, 10, '#9aa3b5');
  g.strokeStyle = '#fff'; g.lineWidth = 3; g.setLineDash([8, 6]);
  g.beginPath(); g.moveTo(-58, 0); g.lineTo(58, 0); g.stroke(); g.setLineDash([]);
  g.restore();
}

/* ---------- 루프 ---------- */
let last = 0;
function frame(now) {
  const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now;
  if (S.mode === 'play' || S.mode === 'reload') {
    S.time -= dt;
    if (S.shot) S.shot.age += dt;
    if (S.holding) S.power = Math.min(100, S.power + dt * (72 + S.round * 4));
    if (S.mode === 'reload') {
      R.lock = Math.max(0, R.lock - dt);
      if (!R.lock) {
        $('jam').textContent = '';
        R.pos += R.dir * dt * 110;
        if (R.pos > 98) { R.pos = 98; R.dir = -1; } else if (R.pos < 0) { R.pos = 0; R.dir = 1; }
      }
      $('cursor').style.left = R.pos + '%';
    }
    if (S.wait > 0) { S.wait -= dt; if (S.wait <= 0) { S.wait = 0; next(); } }
    if (S.time <= 0 && S.mode !== 'end') { S.time = 0; S.wait = 0; finish(S.log.length >= ROUNDS); }
    if (S.mode !== 'end') hud();
  }
  draw();
  requestAnimationFrame(frame);
}

/* ---------- 입력 ---------- */
let pressPointer = null, dragPointer = null;
$('press').addEventListener('pointerdown', e => {
  if (e.button) return;
  e.preventDefault(); pressPointer = e.pointerId;
  try { $('press').setPointerCapture(e.pointerId); } catch {}
  press();
});
for (const ev of ['pointerup', 'pointercancel'])
  $('press').addEventListener(ev, e => {
    if (e.pointerId !== pressPointer) return;
    pressPointer = null;
    if (ev === 'pointerup') release(); else cancelHold();
  });
function cancelHold() { if (S.holding) { S.holding = false; S.power = 0; $('press').classList.remove('down'); hud(); } }
$('press').addEventListener('contextmenu', e => e.preventDefault());

// 책상 끌기: 손가락이 철할 점 주위를 돈 만큼 호치키스가 돈다.
let dragFrom = 0, dragBase = 0;
const pointerAngle = e => {
  const r = cv.getBoundingClientRect();
  return Math.atan2((e.clientY - r.top) * 600 / r.height - P.y, (e.clientX - r.left) * 720 / r.width - P.x) * 180 / Math.PI;
};
cv.addEventListener('pointerdown', e => {
  if (S.mode !== 'play' || S.wait > 0) return;
  dragPointer = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch {}
  dragFrom = pointerAngle(e); dragBase = S.angle;
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId !== dragPointer || S.mode !== 'play' || S.wait > 0) return;
  let d = pointerAngle(e) - dragFrom;
  d = ((d + 540) % 360) - 180;
  setAngle(Math.round(dragBase + d));
});
for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => dragPointer = null);
$('angle').addEventListener('input', e => { if (S.wait > 0) setAngle(S.angle); else setAngle(+e.target.value); });
const nudge = d => { if (S.mode === 'play' && !S.wait) setAngle(S.angle + d); };
$('left').onclick = () => nudge(-3);
$('right').onclick = () => nudge(3);
$('reload').onclick = openReload;
$('push').addEventListener('pointerdown', e => { e.preventDefault(); push(); });
$('push').addEventListener('click', e => { if (e.detail === 0) push(); });
$('start').onclick = e => { e.currentTarget.blur(); start(); };
$('retry').onclick = e => { e.currentTarget.blur(); start(); };

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const action = e.code === 'Space' || e.code === 'Enter';
  if (e.target.id === 'mute' || e.target.id === 'save') return;
  if (S.mode === 'intro' || S.mode === 'end') {
    if (action && !e.repeat) { e.preventDefault(); document.activeElement.blur(); start(); }
    return;
  }
  if (action) {
    e.preventDefault();
    if (e.repeat) return;
    if (S.mode === 'reload') push(); else press();
  } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    e.preventDefault(); nudge((e.code === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 1 : 3));
  } else if (e.code === 'KeyR' && !e.repeat) openReload();
});
addEventListener('keyup', e => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); release(); } });
addEventListener('blur', cancelHold);

$('bestIntro').textContent = bestText();
setAngle(-20); hud(); $('round').textContent = `0/${ROUNDS}`;
requestAnimationFrame(frame);
