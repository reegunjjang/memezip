'use strict';
const $ = (id) => document.getElementById(id);
const KEY = 'watchmaker-shop-v1';
const still = matchMedia('(prefers-reduced-motion:reduce)');
const save = { stars: Array(10).fill(0), scores: Array(10).fill(0), endless: { count: 0, score: 0 }, mute: false, name: '' };
try {
  const s = JSON.parse(localStorage.getItem(KEY));
  if (s && typeof s === 'object') {
    const num = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0));
    for (let i = 0; i < 10; i++) { save.stars[i] = num(s.stars?.[i], 3); save.scores[i] = num(s.scores?.[i], 100); }
    save.endless = { count: num(s.endless?.count, 1e6), score: num(s.endless?.score, 1e8) };
    save.mute = !!s.mute; save.name = String(s.name || '').slice(0, 12);
  }
} catch { /* 저장값이 깨졌으면 새로 시작 */ }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 저장 공간을 못 쓰면 이번 판만 유지 */ } };
const starTotal = () => save.stars.reduce((a, b) => a + b, 0);
const unlocked = (i) => i === 0 || save.stars[i - 1] > 0;
const icon = (id, cls = '') => `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const starRow = (n) => [0, 1, 2].map((i) => icon('star', i < n ? 'on' : '')).join('');

/* ================= 가게 벽 ================= */
function renderHome() {
  const next = save.stars.findIndex((s) => !s);
  $('wall').innerHTML = STAGES.map((s, i) => {
    const open = unlocked(i), st = save.stars[i];
    return `<li class="${open ? '' : 'locked'} ${i === next ? 'next' : ''}"><button type="button" data-stage="${i}" ${open ? '' : 'disabled'} aria-label="${i + 1}단계 ${s.name}, ${open ? (st ? `별 ${st}개` : '수리 전') : '잠김'}">${wallClock(i, s, !st)}<span class="nameplate">${s.name}</span><span class="stars">${open ? starRow(st) : icon('lock', 'lock')}</span></button></li>`;
  }).join('');
  $('master').innerHTML = person(MASTER, next < 0 ? 'happy' : 'wait');
  $('homeSay').textContent = next < 0 ? '벽시계가 전부 살아났네. 이제 별 세 개를 채워 볼까?' : next === 0 ? '벽에 걸린 게 다 멈춘 시계야. 첫 시계부터 열어 보자고.' : `${next}개가 다시 째깍거려. 다음은 ${next + 1}번 시계야.`;
  $('start').innerHTML = next < 0 ? '별 채우러 가기<small>별이 모자란 시계부터</small>' : `${next + 1}번 시계 고치기<small>${STAGES[next].name}</small>`;
  $('endlessBest').textContent = save.endless.count ? `최고 ${save.endless.count}개` : '루비 3개로 버티기';
  $('starSum').textContent = `별 ${starTotal()} / 30`;
  tickWall();
}
function tickWall() {
  if ($('home').hidden) return;
  const d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
  $('wall').querySelectorAll('button').forEach((b, i) => {
    const live = save.stars[i] > 0, dir = STAGES[i].hand.mirror ? -1 : 1;
    const a = live ? [h * 30 * dir, m * 6 * dir, s * 6 * dir] : [(i * 77 + 40) % 360, (i * 131 + 100) % 360, (i * 53) % 360];
    ['.hh', '.mh', '.sh'].forEach((c, k) => b.querySelector(c).setAttribute('transform', `rotate(${a[k]} 60 66)`));
  });
}
setInterval(tickWall, 1000);

/* ================= 작업 상태 ================= */
const cv = $('board'), g = cv.getContext('2d');
const base = document.createElement('canvas'), bg = base.getContext('2d');
let job = null, run = null, raf = 0, last = 0, clock = 0;
const TRAY_Y = 640;

function openJob(stage, index, endless) {
  const train = buildTrain(stage), hand = stage.hand;
  const total = train.gears.filter((q) => !q.fixed);
  const width = total.reduce((s, q) => s + (rOf(q.t) + TOOTH) * 2, 0), big = Math.max(...total.map((q) => rOf(q.t) + TOOTH));
  const scale = Math.min(0.92, (684 - (total.length - 1) * 12) / width, 62 / big);
  let x = 360 - (width * scale + (total.length - 1) * 12) / 2;
  total.forEach((q) => { const w = (rOf(q.t) + TOOTH) * scale; q.tx = x + w; q.ty = TRAY_Y; x += w * 2 + 12; });
  const target = targetTime(hand);
  job = {
    stage, index, endless, train, trayScale: scale, step: 0, busy: false, started: false, over: false, paused: false,
    time: stage.time, clash: 0, slips: 0, loupe: false, springErr: [], springMiss: 0, handMiss: 0, handErr: 0,
    sel: null, drag: null, cursor: 0, drive: 0, speed: 0.5, flash: null, flip: 1, keys: false, live: 0,
    spring: { i: 0, t: 0, v: 0, held: 0, hold: false, rest: 0, slip: 0, dirty: false, turn: 0, snapped: 0, lastClick: 0 },
    hands: { m: (target.minute + 17 + Math.floor(Math.random() * 26)) % 60, h: (Math.round(target.hourAngle / 2.5) * 2.5 + (Math.random() < 0.5 ? 1 : -1) * (25 + 2.5 * Math.floor(Math.random() * 14)) + 360) % 360, active: 'm' },
    target, final: 0,
  };
  job.sel = null; job.cursor = train.pivots.findIndex((p) => !p.fixed);
  $('jobName').textContent = endless ? `무한 수리 ${run.count + 1}번째` : `${index + 1}. ${stage.name}`;
  $('guestFace').innerHTML = person(FACES[stage.face]); $('guestSay').textContent = stage.say;
  $('home').hidden = true; $('work').hidden = false;
  scrollTo(0, 0); rubies(); setStep(0); resize(); drawTime(); cv.focus({ preventScroll: true });
  last = performance.now(); clock = 0; if (!raf) raf = requestAnimationFrame(frame);
}
function startStage(i) { run = { rubies: 3, count: 0, score: 0 }; openJob(STAGES[i], i, false); }
function startEndless() { run = { rubies: 3, count: 0, score: 0 }; openJob(endlessStage(0), -1, true); }
function goHome() { cancelAnimationFrame(raf); raf = 0; job = null; closeDlg(); $('work').hidden = true; $('home').hidden = false; renderHome(); }

function rubies(pop) {
  const el = $('rubies'); el.setAttribute('aria-label', `남은 루비 ${run.rubies}개`);
  el.innerHTML = [0, 1, 2].map((i) => icon('ruby', `${i < run.rubies ? '' : 'off'} ${pop && i === run.rubies ? 'pop' : ''}`)).join('');
}
function tip(text, warn) { const t = $('tip'); t.textContent = text; t.classList.toggle('warn', !!warn); }
function setStep(n) {
  job.step = n;
  [...$('steps').children].forEach((li, i) => { li.className = i < n ? 'done' : i === n ? 'now' : ''; });
  $('toolGear').hidden = n !== 0; $('toolSpring').hidden = n !== 1; $('toolHand').hidden = n !== 2;
  const k = (s) => s.split(' ').map((x) => `<kbd>${x}</kbd>`).join('');
  if (n === 0) {
    const outs = job.train.pivots.filter((p) => p.role === 'out').length;
    $('task').textContent = outs > 1 ? '빨간 톱니 두 개를 모두 돌리세요' : '빨간 톱니까지 이어 주세요';
    tip(job.train.sums ? '축 사이 숫자는 맞물리는 두 톱니의 잇수를 더한 값이에요.' : job.stage.gear.wrong ? '이미 꽂힌 톱니가 어긋나 있어요. 눌러서 빼세요.' : job.stage.gear.broken ? '이가 빠진 톱니가 섞여 있어요. 잘 보고 고르세요.' : '아래 톱니를 끌어 빈 축에 놓으세요. 겹치면 루비가 깨져요.');
    $('keys').innerHTML = `톱니 ${k('← →')} 축 ${k('↑ ↓')} 놓기 ${k('Enter')} 빼기 ${k('Backspace')}`;
    $('loupe').disabled = job.loupe || job.train.sums; $('loupe').firstChild.textContent = job.loupe || job.train.sums ? '설계도 펼침' : '설계도 보기';
  } else if (n === 1) { springText(); $('keys').innerHTML = `길게 누르기 ${k('Space')}`; }
  else {
    const h = job.stage.hand, at = `${h.h}시 ${h.m ? `${h.m}분` : '정각'}`;
    $('task').textContent = h.off ? `${at}보다 ${Math.abs(h.off)}분 ${h.off > 0 ? '빠르게' : '느리게'}` : `${at}에 맞추세요`;
    tip(h.mirror ? '거울용이라 숫자가 반대로 돌아요. 바늘도 반대로 가요.' : h.tilt ? '시계가 비스듬히 놓였어요. 빨간 세모가 12시예요.' : h.dial === 'dots' ? '빨간 세모가 12시예요. 시침은 분만큼 더 가 있어야 해요.' : h.m ? '시침은 숫자 사이, 지난 분만큼 가 있어야 해요.' : '바늘 끝 동그라미를 잡고 돌리세요.');
    $('keys').innerHTML = `분침 ${k('← →')} 시침 ${k('↑ ↓')} 확인 ${k('Enter')}`;
  }
  paintBase();
}
function springText() {
  const s = job.stage.springs, cur = s[job.spring.i];
  $('task').textContent = s.length > 1 ? `${cur.name}을 감으세요` : '태엽을 감으세요';
  tip('초록 칸 가운데에 멈추게 하세요. 손을 떼면 조금 더 돌다가 풀려요.');
}
function paintBase() {
  const q = cv.width / 720; base.width = cv.width; base.height = cv.height;
  bg.setTransform(q, 0, 0, q, 0, 0);
  bg.fillStyle = C.mat; bg.fillRect(0, 0, 720, 720);
  bg.strokeStyle = 'rgba(255,255,255,.07)'; bg.lineWidth = 1; for (let i = 40; i < 720; i += 40) { bg.beginPath(); bg.moveTo(i, 0); bg.lineTo(i, 720); bg.moveTo(0, i); bg.lineTo(720, i); bg.stroke(); }
  const idx = job.index < 0 ? job.stage.face : job.index, type = job.stage.type;
  if (job.step === 0) {
    drawCase(bg, type, idx, PLATE.y, PLATE.r); drawPlate(bg, PLATE.y, PLATE.r);
    bg.fillStyle = '#5b3922'; bg.beginPath(); bg.roundRect(8, 566, 704, 148, 12); bg.fill(); bg.fillStyle = '#a06c43'; bg.beginPath(); bg.roundRect(8, 566, 704, 141, 12); bg.fill(); bg.fillStyle = '#7c5030'; bg.beginPath(); bg.roundRect(18, 576, 684, 122, 7); bg.fill();
  } else if (job.step === 1) { drawCase(bg, type, idx, 360, 262); drawPlate(bg, 360, 262); }
  else { drawCase(bg, type, idx, 360, 278); drawDial(bg, 360, 278, job.stage.hand); }
}
function resize() {
  if (!job) return;
  const w = cv.getBoundingClientRect().width; if (!w) return;
  const px = Math.round(w * Math.min(2, devicePixelRatio || 1));
  hubSize = w < 520 ? 19.5 : 14.5;
  if (cv.width !== px) { cv.width = cv.height = px; }
  paintBase();
}
new ResizeObserver(resize).observe(cv);

/* ================= 실수, 실패, 완료 ================= */
function shake() { if (still.matches) return; cv.classList.remove('shake'); void cv.offsetWidth; cv.classList.add('shake'); }
function loseRuby(text) {
  run.rubies--; rubies(true); shake(); tip(text, true); navigator.vibrate?.(60);
  if (run.rubies <= 0) { job.busy = true; job.over = true; setTimeout(() => fail('루비가 모두 깨졌어요'), 750); }
}
const alive = (j) => job === j && !j.over;
function later(ms, fn) { const j = job; j.busy = true; const at = clock + ms / 1000; j.wait = { at, fn: () => { j.busy = false; fn(); } }; }
function nextStep() {
  const to = job.step + 1;
  if (still.matches) return setStep(to);
  job.busy = true; job.flipping = { t: 0, to };
}
function gearDone() {
  Sound.lock(); tip('딸깍, 끝까지 맞물렸어요.'); job.speed = 2.4; job.sel = null;
  later(1300, nextStep);
}
function finish() {
  Sound.chime(); if (job.stage.type === 'alarm') setTimeout(() => Sound.ring(), 1500);
  job.final = 0.001; tip('째깍째깍, 다시 갑니다.');
  const s = scoreJob(); later(2300, () => complete(s));
}
function scoreJob() {
  const j = job, clampMin = (v, m) => Math.max(m, Math.round(v));
  const gear = clampMin(35 - j.clash * 9 - (j.loupe ? 8 : 0) - j.slips * 3, 5);
  const spring = clampMin(25 * (j.springErr.reduce((a, e) => a + 1 - 0.5 * e, 0) / j.springErr.length) - j.springMiss * 7, 5);
  const hand = clampMin(25 - j.handErr * 5 - j.handMiss * 8, 5);
  const speed = Math.round(15 * Math.min(1, j.time / (j.stage.time * 0.45)));
  const total = gear + spring + hand + speed;
  return { gear, spring, hand, speed, total, stars: total >= 85 ? 3 : total >= 65 ? 2 : 1 };
}
const dayError = (score) => Math.round((100 - score) * 0.6 * 10) / 10;
function complete(s) {
  const j = job; j.over = true;
  if (j.endless) {
    run.count++; run.score += s.total;
    if (run.count > save.endless.count || (run.count === save.endless.count && run.score > save.endless.score)) save.endless = { count: run.count, score: run.score };
    persist();
    const bonus = s.stars === 3 && run.rubies < 3; if (bonus) run.rubies++;
    openJob(endlessStage(run.count), -1, true);
    tip(`${run.count}개 완료, ${s.total}점!${bonus ? ' 솜씨가 좋아 루비를 하나 받았어요.' : ''}`); return;
  }
  const best = s.total > save.scores[j.index];
  save.stars[j.index] = Math.max(save.stars[j.index], s.stars); save.scores[j.index] = Math.max(save.scores[j.index], s.total); persist();
  const hasNext = j.index < 9;
  dlg(`<div class="dlg"><div class="face">${person(FACES[j.stage.face], 'happy')}</div><p>${j.stage.thanks}</p><h2>${j.stage.name} 수리 끝</h2><div class="big" role="img" aria-label="별 ${s.stars}개">${[0, 1, 2].map((i) => `<svg style="--i:${i}" class="${i < s.stars ? 'on' : ''}"><use href="#i-star"/></svg>`).join('')}</div>
<dl><div><dt>톱니</dt><dd>${s.gear}/35</dd></div><div><dt>태엽</dt><dd>${s.spring}/25</dd></div><div><dt>시각</dt><dd>${s.hand}/25</dd></div><div><dt>속도</dt><dd>${s.speed}/15</dd></div></dl>
<p class="err">${s.total}점, 하루 오차 ±${dayError(s.total)}초${best ? ' (최고 기록)' : ''}</p>
<div class="row"><button class="btn main" data-do="${hasNext ? 'next' : 'cert'}">${hasNext ? '다음 시계 고치기' : '인증서 받기'}</button><button class="btn" data-do="retry">다시 고치기</button><button class="btn" data-do="home">시계 벽 보기</button></div></div>`, false);
  for (let i = 0; i < s.stars; i++) setTimeout(() => Sound.star(i), 180 + i * 220);
}
function fail(why) {
  if (!job) return; job.over = true; Sound.fail();
  const e = job.endless;
  dlg(`<div class="dlg"><div class="face">${person(FACES[job.stage.face], 'sad')}</div><h2>${why}</h2><p>${e ? `이번에는 ${run.count}개, ${run.score}점이에요. 최고 기록은 ${save.endless.count}개예요.` : '시계는 그대로 맡아 뒀어요. 같은 시계로 바로 다시 해 보세요.'}</p><div class="row"><button class="btn main" data-do="retry">${e ? '처음부터 다시' : '바로 다시 하기'}</button><button class="btn" data-do="home" style="grid-column:1/-1">시계 벽 보기</button></div></div>`, false);
}

/* ================= 대화 상자 ================= */
let dismissable = true;
function dlg(html, canClose, wide) {
  $('dlgBody').innerHTML = html; dismissable = canClose; $('dlg').classList.toggle('wide', !!wide);
  if (!$('dlg').open) $('dlg').showModal();
  $('dlg').scrollTop = 0; $('dlgBody').querySelector('.main')?.focus({ preventScroll: true });
}
function closeDlg() { if ($('dlg').open) $('dlg').close(); if (job) { job.paused = false; last = performance.now(); } }
$('dlg').addEventListener('cancel', (e) => { e.preventDefault(); if (dismissable) closeDlg(); });
$('dlgBody').addEventListener('click', (e) => {
  const act = e.target.closest('[data-do]')?.dataset.do; if (!act) return;
  Sound.start();
  if (act === 'close') return closeDlg();
  if (act === 'home') return goHome();
  if (act === 'cert') { goHome(); return openCert(); }
  if (act === 'png') return downloadCert();
  if (act === 'share') return shareCert();
  const i = job.index, end = job.endless; closeDlg();
  if (act === 'next') startStage(i + 1); else if (act === 'retry') end ? startEndless() : startStage(i);
});
function pause() {
  if (!job || job.over || $('dlg').open) return;
  endHold(); job.drag = null; job.paused = true;
  dlg('<div class="dlg"><h2>잠시 멈춤</h2><p>시간도 같이 멈췄어요.</p><div class="row"><button class="btn main" data-do="close">계속 고치기</button><button class="btn" data-do="retry">처음부터</button><button class="btn" data-do="home">시계 벽 보기</button></div></div>', true);
}
const certInfo = () => {
  const done = save.scores.filter((s) => s > 0), d = new Date();
  return { name: save.name.trim(), stars: starTotal(), fixed: save.stars.filter(Boolean).length, error: done.length ? dayError(done.reduce((a, b) => a + b, 0) / done.length) : 0, endless: save.endless.count, date: `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일` };
};
let certJob = Promise.resolve();
const redrawCert = () => { certJob = certJob.then(() => { const c = $('certCv'); return c && drawCertificate(c, certInfo()); }); return certJob; };
function openCert() {
  dlg(`<div class="certbox"><canvas id="certCv" width="1080" height="1350" role="img" aria-label="수리 인증서 미리보기"></canvas><form onsubmit="return false"><h2>수리 인증서</h2><p>${gradeOf(starTotal())} 등급이에요. 이름은 이 기기에만 저장돼요.</p><label>인증서에 넣을 이름<input id="certName" maxlength="12" autocomplete="off" placeholder="최대 12자"></label><button type="button" class="btn main" data-do="png">PNG로 저장</button>${navigator.canShare ? '<button type="button" class="btn" data-do="share">이미지 공유</button>' : ''}<button type="button" class="btn" data-do="close">닫기</button></form></div>`, true, true);
  $('certName').value = save.name;
  $('certName').addEventListener('input', (e) => { save.name = e.target.value.slice(0, 12); persist(); redrawCert(); });
  redrawCert();
}
const certBlob = async () => { await redrawCert(); return new Promise((ok) => $('certCv').toBlob(ok, 'image/png')); };
async function downloadCert() {
  const blob = await certBlob(), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = '동네시계방-수리인증서.png'; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function shareCert() {
  const file = new File([await certBlob()], 'watch-repair-certificate.png', { type: 'image/png' });
  if (navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: '동네 시계방 수리 인증서' }).catch(() => {}); else downloadCert();
}

/* ================= 1. 톱니 ================= */
const trayGears = () => job.train.gears.filter((q) => !q.fixed && q.at < 0);
function toTray(gear) { if (gear.at >= 0) job.train.pivots[gear.at].gear = null; gear.at = -1; }
function place(gear, pi) {
  const p = job.train.pivots[pi];
  if (p.fixed) return;
  const old = p.gear, from = gear.at;
  if (old === gear) return;
  if (from >= 0) job.train.pivots[from].gear = null;
  if (old) { old.at = -1; p.gear = null; }
  const verdict = checkPlace(job.train, gear, pi);
  job.sel = null; job.cursor = pi;
  if (verdict !== 'ok') {
    gear.at = -1; if (old) { old.at = pi; p.gear = old; }
    job.flash = { x: p.x, y: p.y, r: rOf(gear.t), t: 0.5 };
    if (verdict === 'clash') { job.clash++; Sound.clash(); loseRuby('드르륵! 옆 톱니와 겹쳤어요. 더 작은 게 맞아요.'); }
    else { Sound.slip(); shake(); tip('옆 축을 덮어 버려요. 더 작은 톱니를 골라 보세요.', true); }
    return;
  }
  gear.at = pi; p.gear = gear;
  const state = solveTrain(job.train, 0), linked = state.filter(Boolean).length;
  if (trainDone(job.train)) { Sound.mesh(linked); return gearDone(); }
  if (state[pi] && gear.broken) { job.slips++; Sound.slip(); tip('이가 빠져서 헛돌아요. 같은 크기의 멀쩡한 톱니를 찾으세요.', true); }
  else if (state[pi]) { Sound.mesh(linked); tip('맞물려 돌아가요. 다음 축도 채워 주세요.'); }
  else { Sound.drop(); tip('아직 힘이 오지 않아요. 옆 톱니와 이가 닿는지 보세요.'); }
}
function removeAt(pi) { const q = job.train.pivots[pi].gear; if (q && !q.fixed) { toTray(q); Sound.pick(); tip('톱니를 다시 상자에 담았어요.'); } }
const local = (e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 720, y: ((e.clientY - r.top) / r.height) * 720 }; };
const nearPivot = (x, y, reach) => { let b = -1, bd = reach; job.train.pivots.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if (!p.fixed && d < bd) { bd = d; b = i; } }); return b; };
function gearDown(e, p) {
  let q = null;
  if (p.y > 560) { let bd = 90; for (const t of trayGears()) { const d = Math.hypot(t.tx - p.x, t.ty - p.y); if (d < Math.max(34, (rOf(t.t) + TOOTH) * job.trayScale + 8) && d < bd) { bd = d; q = t; } } }
  else {
    const pi = nearPivot(p.x, p.y, 44);
    if (pi >= 0 && job.sel && job.sel !== job.train.pivots[pi].gear) return place(job.sel, pi);
    q = job.train.gears.find((t) => !t.fixed && t.at >= 0 && Math.hypot(job.train.pivots[t.at].x - p.x, job.train.pivots[t.at].y - p.y) < Math.max(34, rOf(t.t)));
  }
  if (!q) { job.sel = null; return; }
  Sound.pick(); job.drag = { gear: q, x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false, lift: e.pointerType === 'mouse' ? 0 : 62, was: job.sel === q };
}
function gearMove(p) {
  job.hover = p; const d = job.drag; if (!d) return;
  d.x = p.x; d.y = p.y; if (Math.hypot(p.x - d.sx, p.y - d.sy) > 12) d.moved = true;
}
function gearUp() {
  const d = job.drag; if (!d) return; job.drag = null;
  if (!d.moved) { if (d.gear.at >= 0) { removeAt(d.gear.at); job.sel = null; } else { job.sel = d.was ? null : d.gear; if (job.sel) tip(`${d.gear.t}개짜리 톱니를 집었어요. 놓을 축을 누르세요.`); } return; }
  const pi = nearPivot(d.x, d.y - d.lift, 48);
  if (pi >= 0) place(d.gear, pi); else if (d.gear.at >= 0) removeAt(d.gear.at);
}
$('loupe').onclick = () => { if (!job || job.busy) return; begin(); job.loupe = true; Sound.drop(); setStep(0); tip('축 사이 숫자는 맞물리는 두 톱니의 잇수를 더한 값이에요.'); cv.focus({ preventScroll: true }); };
$('clear').onclick = () => { if (!job || job.busy) return; job.train.gears.forEach((q) => { if (!q.fixed && q.at >= 0) toTray(q); }); job.sel = null; Sound.slip(); tip('꽂았던 톱니를 모두 상자에 담았어요.'); cv.focus({ preventScroll: true }); };

/* ================= 2. 태엽 ================= */
function startHold() { const s = job?.spring; if (!s || job.step !== 1 || job.busy || job.paused || s.hold) return; begin(); s.hold = true; s.held = 0; s.dirty = true; $('wind').classList.add('down'); }
function endHold() { const s = job?.spring; $('wind').classList.remove('down'); if (!s || !s.hold) return; s.hold = false; s.rest = 0; s.slip = job.stage.slip; }
function springUpdate(dt) {
  const s = job.spring, zone = job.stage.springs[s.i].zone, before = s.t;
  if (s.snapped) { s.snapped = Math.max(0, s.snapped - dt); s.t = Math.max(0, s.t - dt * 2.4); s.turn -= dt * 14; if (!s.snapped) { s.t = 0; s.dirty = false; job.busy = false; } return; }
  if (job.busy) return;
  if (s.hold) { s.held += dt; const want = 0.1 + 0.32 * Math.min(1, s.held / 1.3); s.v += (want - s.v) * Math.min(1, dt * 7); }
  else if (!s.spin) { s.v *= Math.exp(-dt / 0.17); if (s.v < 0.012) { s.v = 0; if (s.slip > 0) { const k = Math.min(s.slip, dt * 0.14); s.slip -= k; s.t = Math.max(0, s.t - k); } else if (s.dirty) s.rest += dt; if (!s.dirty) s.t = Math.max(0, s.t - dt * 0.006); } }
  s.t += s.v * dt; s.turn += (s.t - before) * TAU * 6;
  if (Math.floor(s.t * 48) > Math.floor(before * 48)) Sound.ratchet(s.t);
  if (s.t >= 1) { // 끊어짐
    s.hold = s.spin = false; s.v = 0; s.slip = 0; s.snapped = 0.9; job.busy = true; job.springMiss++; $('wind').classList.remove('down'); Sound.snap(); loseRuby('팅! 너무 감아서 태엽이 끊어졌어요. 새 태엽으로 다시 감으세요.'); return;
  }
  if (s.dirty && !s.hold && !s.spin && s.rest > 0.4) {
    s.dirty = false; s.rest = 0;
    if (s.t > zone[1]) { job.springMiss++; s.snapped = 0.45; job.busy = true; Sound.slip(); loseRuby('너무 팽팽해서 풀었어요. 초록 칸 앞에서 손을 떼 보세요.'); return; }
    if (s.t < zone[0]) return tip(s.t > zone[0] - 0.1 ? '거의 다 왔어요. 조금만 더 감으세요.' : '아직 헐거워요. 더 감으세요.');
    const c = (zone[0] + zone[1]) / 2; job.springErr.push(Math.abs(s.t - c) / ((zone[1] - zone[0]) / 2));
    Sound.lock(); tip(job.springErr.at(-1) < 0.35 ? '한가운데! 장력이 아주 고르네요.' : '적정 장력이에요. 고정했어요.');
    later(900, () => { if (s.i + 1 < job.stage.springs.length) { Object.assign(s, { i: s.i + 1, t: 0, v: 0, turn: 0, dirty: false, rest: 0, slip: 0 }); springText(); } else nextStep(); });
  }
}
$('wind').addEventListener('pointerdown', (e) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 이미 놓인 포인터 */ } Sound.start(); startHold(); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('wind').addEventListener(n, endHold);
$('wind').addEventListener('contextmenu', (e) => e.preventDefault());

/* ================= 3. 시각 ================= */
const norm = (a) => ((a % 360) + 360) % 360, diff = (a, b) => ((a - b + 540) % 360) - 180;
const handView = (deg) => { const h = job.stage.hand; return deg * (h.mirror ? -1 : 1) + (h.tilt || 0); };
const HAND_LEN = { h: 150, m: 222 };
const pointerDeg = (p) => { const h = job.stage.hand, a = Math.atan2(p.x - 360, 360 - p.y) / RAD - (h.tilt || 0); return norm(h.mirror ? -a : a); };
function setHand(which, deg) {
  const h = job.hands, old = which === 'm' ? h.m : h.h;
  if (which === 'm') h.m = Math.round(norm(deg) / 6) % 60; else h.h = (Math.round(norm(deg) / 2.5) * 2.5) % 360;
  if ((which === 'm' ? h.m : h.h) !== old) Sound.turn();
}
function nudge(which, d) { if (!job || job.step !== 2 || job.busy) return; begin(); job.hands.active = which; setHand(which, which === 'm' ? job.hands.m * 6 + d * 6 : job.hands.h + d * 2.5); }
function handDown(p) {
  const at = (w) => { const a = handView(w === 'm' ? job.hands.m * 6 : job.hands.h) * RAD, l = HAND_LEN[w] * 0.66; return Math.hypot(360 + Math.sin(a) * l - p.x, 360 - Math.cos(a) * l - p.y); };
  const off = (w) => Math.abs(diff(pointerDeg(p), w === 'm' ? job.hands.m * 6 : job.hands.h));
  const dm = at('m'), dh = at('h');
  const w = Math.min(dm, dh) < 40 ? (dh < dm ? 'h' : 'm') : off('h') < off('m') ? 'h' : 'm';
  job.hands.active = w; job.drag = { hand: w, a: pointerDeg(p), start: w === 'm' ? job.hands.m * 6 : job.hands.h };
}
function handMove(p) { const d = job.drag; if (d?.hand && Math.hypot(p.x - 360, p.y - 360) > 24) setHand(d.hand, d.start + diff(pointerDeg(p), d.a)); }
function confirmTime() {
  if (!job || job.step !== 2 || job.busy) return; begin();
  const t = job.target, dm = diff(job.hands.m * 6, t.minuteAngle) / 6, dh = diff(job.hands.h, t.hourAngle), tol = job.stage.hand.tol;
  if (Math.abs(dm) <= tol && Math.abs(dh) <= 2.5 + tol * 2.5) { job.handErr = Math.abs(dm) + Math.abs(dh) / 5; return finish(); }
  job.handMiss++; Sound.clash();
  const badM = Math.abs(dm) > tol, badH = Math.abs(dh) > 2.5 + tol * 2.5;
  loseRuby(badM && badH ? '두 바늘 다 어긋났어요. 분침부터 다시 맞춰 보세요.' : badM ? `시침은 맞아요. 분침이 ${dm > 0 ? '앞서 있어요' : '덜 갔어요'}.` : `분침은 맞아요. 시침이 ${dh > 0 ? '앞서 있어요' : '덜 갔어요'}.`);
}
$('confirm').onclick = confirmTime;
let rep = 0;
const stopRep = () => { clearTimeout(rep); rep = 0; };
$('toolHand').querySelectorAll('[data-hand]').forEach((b) => {
  const go = () => nudge(b.dataset.hand, +b.dataset.d);
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); Sound.start(); go(); stopRep(); const loop = (ms) => { rep = setTimeout(() => { go(); loop(65); }, ms); }; loop(380); });
  for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, stopRep);
  b.addEventListener('click', (e) => { if (e.detail === 0) go(); });
  b.addEventListener('contextmenu', (e) => e.preventDefault());
});

/* ================= 입력 ================= */
function begin() { if (job && !job.started) job.started = true; }
const canAct = () => job && !job.busy && !job.over && !job.paused;
cv.addEventListener('pointerdown', (e) => {
  Sound.start(); if (!canAct() || (e.pointerType === 'mouse' && e.button) || job.pid !== undefined) return;
  begin(); const p = local(e); job.pid = e.pointerId; job.keys = false; try { cv.setPointerCapture(e.pointerId); } catch { /* 이미 놓인 포인터 */ }
  if (job.step === 0) gearDown(e, p);
  else if (job.step === 1) { const s = job.spring; s.spin = true; s.dirty = true; s.v = 0; s.a = Math.atan2(p.y - 360, p.x - 360); }
  else handDown(p);
});
cv.addEventListener('pointermove', (e) => {
  if (!job || job.paused) return; const p = local(e);
  if (job.pid !== undefined && e.pointerId !== job.pid) return;
  if (job.step === 0) gearMove(p);
  else if (job.step === 1 && job.spring.spin && !job.busy) {
    const s = job.spring, a = Math.atan2(p.y - 360, p.x - 360); let d = a - s.a; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; s.a = a;
    if (d > 0 && d < 2) { const b = s.t; s.t += (d / TAU) * 0.17; s.turn += d; if (Math.floor(s.t * 48) > Math.floor(b * 48)) Sound.ratchet(s.t); }
  } else if (job.step === 2 && !job.busy) handMove(p);
});
function release(e) {
  if (!job || job.pid !== e.pointerId) return; job.pid = undefined;
  if (job.step === 0) { if (e.type === 'pointerup' && canAct()) gearUp(); else job.drag = null; }
  else if (job.step === 1) { const s = job.spring; if (s.spin) { s.spin = false; s.rest = 0; s.slip = job.stage.slip; } }
  else job.drag = null;
}
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, release);
cv.addEventListener('pointerleave', () => { if (job) job.hover = null; });

addEventListener('keydown', (e) => {
  if ($('dlg').open || !job) return;
  if (e.key === 'Escape') { e.preventDefault(); return pause(); }
  if (!canAct() || e.ctrlKey || e.metaKey || e.altKey) return;
  const onBtn = e.target.closest?.('button'), k = e.key;
  if ((k === 'Enter' || k === ' ') && onBtn && !(k === ' ' && job.step === 1)) return;
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' ', 'Backspace', 'Delete'].includes(k)) return;
  e.preventDefault(); Sound.start(); begin(); job.keys = true;
  if (job.step === 0) {
    const tray = trayGears(), open = job.train.pivots.map((p, i) => i).filter((i) => !job.train.pivots[i].fixed);
    const d = k === 'ArrowRight' || k === 'ArrowDown' ? 1 : -1;
    if (k === 'ArrowLeft' || k === 'ArrowRight') { if (!tray.length) return; const i = tray.indexOf(job.sel); job.sel = tray[i < 0 ? (d > 0 ? 0 : tray.length - 1) : (i + d + tray.length) % tray.length]; Sound.turn(); }
    else if (k === 'ArrowUp' || k === 'ArrowDown') { job.cursor = open[(open.indexOf(job.cursor) + d + open.length) % open.length]; Sound.turn(); }
    else if (k === 'Backspace' || k === 'Delete') removeAt(job.cursor);
    else if (e.repeat) return;
    else if (job.sel) place(job.sel, job.cursor); else tip('좌우 화살표로 톱니를 먼저 고르세요.');
  } else if (job.step === 1) { if (k === ' ' && !e.repeat) startHold(); }
  else if (k === 'ArrowLeft') nudge('m', -1); else if (k === 'ArrowRight') nudge('m', 1); else if (k === 'ArrowUp') nudge('h', 1); else if (k === 'ArrowDown') nudge('h', -1);
  else if (k === 'Enter' && !e.repeat) confirmTime();
});
addEventListener('keyup', (e) => { if (e.key === ' ' && job?.step === 1) { e.preventDefault(); endHold(); } });
addEventListener('blur', () => { endHold(); stopRep(); });
document.addEventListener('visibilitychange', () => { Sound.hidden(document.hidden); if (document.hidden) pause(); });

function setMute(v) { save.mute = v; persist(); Sound.setMuted(v); document.querySelectorAll('.sound').forEach((b) => { b.querySelector('use').setAttribute('href', v ? '#i-off' : '#i-on'); b.setAttribute('aria-label', v ? '소리 켜기' : '소리 끄기'); b.setAttribute('aria-pressed', v); }); }
document.querySelectorAll('.sound').forEach((b) => b.addEventListener('click', () => { Sound.start(); setMute(!save.mute); if (!save.mute) Sound.lock(); if (job) cv.focus({ preventScroll: true }); }));
$('pause').onclick = pause;
$('wall').addEventListener('click', (e) => { const b = e.target.closest('[data-stage]'); if (b && !b.disabled) { Sound.start(); Sound.drop(); startStage(+b.dataset.stage); } });
$('start').onclick = () => { Sound.start(); Sound.drop(); const n = save.stars.findIndex((s) => !s); startStage(n >= 0 ? n : Math.max(0, save.stars.findIndex((s) => s < 3))); };
$('endless').onclick = () => { Sound.start(); Sound.drop(); startEndless(); };
$('cert').onclick = () => { Sound.start(); openCert(); };

/* ================= 그리기 ================= */
function drawTime() {
  const s = Math.max(0, Math.ceil(job.time)), el = $('left'), t = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  if (el.textContent !== t) { el.textContent = t; $('clock').classList.toggle('hurry', s <= 20); }
  $('leftBar').style.transform = `scaleX(${job.time / job.stage.time})`;
}
function drawTrain() {
  const { pivots, gears, sums } = job.train, st = solveTrain(job.train, job.drive), d = job.drag;
  if (sums || job.loupe) {
    pivots.forEach((p) => { if (p.parent < 0) return; const o = pivots[p.parent]; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(o.x, o.y); g.strokeStyle = 'rgba(28,70,165,.75)'; g.lineWidth = 4; g.setLineDash([8, 7]); g.stroke(); g.setLineDash([]); });
  }
  pivots.forEach((p, i) => { if (!p.gear || d?.moved && d.gear === p.gear) drawJewel(g, p.x, p.y, i === job.cursor && job.keys); });
  const hidden = d?.moved ? d.gear : null;
  pivots.forEach((p, i) => {
    if (!p.gear || p.gear === hidden) return;
    if (st[i]) p.angle = st[i].angle; else if (p.angle === undefined) p.angle = 0.3;
    const a = st[i] ? st[i].angle : p.angle;
    drawGear(g, p.x, p.y, a, p.gear.t, p.role === 'drive' ? 'drive' : p.role === 'out' ? 'out' : 'brass', p.gear.broken);
  });
  if (sums || job.loupe) pivots.forEach((p) => {
    if (p.parent < 0) return; const o = pivots[p.parent], both = p.gear && o.gear;
    if (both) return; const x = (p.x + o.x) / 2, y = (p.y + o.y) / 2;
    g.fillStyle = C.cobalt; g.beginPath(); g.roundRect(x - 20, y - 16, 40, 32, 6); g.fill(); g.fillStyle = '#fff'; g.font = `25px ${SIGN}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.answer + o.answer, x, y + 1);
  });
  let outs = 0;
  const side = (p) => [40, -40].map((dy) => [dy, Math.min(...pivots.filter((o) => o !== p).map((o) => Math.hypot((o.x - p.x) * 0.6, o.y - p.y - dy)))]).sort((a, b) => (a[1] > 48 && b[1] > 48 ? 0 : b[1] - a[1]))[0][0];
  pivots.forEach((p) => { if (p.role === 'drive') tag(g, '태엽통', p.x, p.y + (p.tagY ??= side(p)), '#17367f'); if (p.role === 'out') tag(g, outs++ ? '종' : '바늘 축', p.x, p.y + (p.tagY ??= side(p)), '#8f1f1a'); });
  // 톱니 상자
  for (const q of gears) if (!q.fixed && q.at < 0 && q !== hidden) {
    const sel = job.sel === q;
    if (sel) { circle(g, q.tx, q.ty, (rOf(q.t) + TOOTH) * job.trayScale + 5); g.fillStyle = '#ffd45c'; g.fill(); }
    drawGear(g, q.tx, q.ty, 0.2, q.t, 'brass', q.broken, job.trayScale);
  }
  // 커서와 미리보기
  let ghost = null;
  if (d?.moved) { const gx = d.x, gy = d.y - d.lift, pi = nearPivot(gx, gy, 48); ghost = pi >= 0 ? { gear: d.gear, pi, x: pivots[pi].x, y: pivots[pi].y } : { gear: d.gear, pi: -1, x: gx, y: gy }; }
  else if (job.sel) { const pi = job.keys ? job.cursor : job.hover ? nearPivot(job.hover.x, job.hover.y, 44) : -1; if (pi >= 0) ghost = { gear: job.sel, pi, x: pivots[pi].x, y: pivots[pi].y }; }
  if (job.sel || (job.keys && !job.busy)) pivots.forEach((p, i) => { if (p.fixed || (job.keys && i !== job.cursor) || (!job.keys && p.gear)) return; circle(g, p.x, p.y, 22 + (still.matches ? 0 : Math.sin(clock * 5) * 2)); g.strokeStyle = '#ffd45c'; g.lineWidth = 5; g.stroke(); });
  if (ghost) {
    g.globalAlpha = ghost.pi >= 0 ? 0.82 : 1; drawGear(g, ghost.x, ghost.y, ghost.pi >= 0 ? 0 : 0.2, ghost.gear.t, 'brass', ghost.gear.broken, 1, ghost.pi >= 0 ? 0 : 7); g.globalAlpha = 1;
    if (ghost.pi >= 0 && job.index >= 0 && job.index < 2) { // 처음 두 단계는 놓아도 되는지 테두리로 알려 준다
      const p = pivots[ghost.pi], own = p.gear, at = ghost.gear.at; if (own) p.gear = null; const ok = checkPlace(job.train, ghost.gear, ghost.pi) === 'ok'; p.gear = own; ghost.gear.at = at;
      circle(g, ghost.x, ghost.y, rOf(ghost.gear.t) + 13); g.strokeStyle = ok ? '#0f8f6c' : C.red; g.lineWidth = 6; g.setLineDash(ok ? [] : [12, 8]); g.stroke(); g.setLineDash([]);
    }
  }
  if (job.flash) { circle(g, job.flash.x, job.flash.y, job.flash.r + 8); g.strokeStyle = `rgba(207,47,42,${job.flash.t * 2})`; g.lineWidth = 10; g.stroke(); }
}
function drawHands() {
  const h = job.hands, f = job.final, act = !job.busy && !job.over;
  let hd = h.h, md = h.m * 6;
  if (f) { hd = job.target.hourAngle; md = job.target.minuteAngle; }
  drawHand(g, 360, handView(hd), HAND_LEN.h, 22, '#1c46a5', act ? '시' : '', h.active === 'h');
  drawHand(g, 360, handView(md), HAND_LEN.m, 14, '#1c46a5', act ? '분' : '', h.active === 'm');
  if (f) drawHand(g, 360, handView(Math.floor(f * 2.5) * 6), 236, 5, C.red, '');
  circle(g, 360, 360, 15); g.fillStyle = C.ink; g.fill(); circle(g, 360, 360, 6); g.fillStyle = C.brass; g.fill();
}
function frame(now) {
  raf = 0; if (!job) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!job.paused) {
    clock += dt;
    if (job.wait && clock >= job.wait.at) { const w = job.wait; job.wait = null; w.fn(); if (!job) return; }
    if (job.started && !job.over && !job.busy && !$('dlg').open) { const b = Math.ceil(job.time); job.time = Math.max(0, job.time - dt); if (b !== Math.ceil(job.time) && job.time < 10) Sound.tick(b); if (job.time <= 0) { endHold(); job.busy = job.over = true; fail('약속한 시간이 지났어요'); } }
    drawTime(); job.drive += dt * job.speed * (still.matches ? 0.4 : 1);
    if (job.flash && (job.flash.t -= dt) <= 0) job.flash = null;
    if (job.step === 1 && !job.over) springUpdate(dt);
    if (job.final) { const a = Math.floor(job.final * 2.5); job.final += dt; if (Math.floor(job.final * 2.5) !== a) Sound.tick(a); }
    const f = job.flipping;
    if (f) { f.t += dt / 0.22; if (f.to !== null && f.t >= 1) { setStep(f.to); f.to = null; } if (f.t >= 2) { job.flipping = null; job.busy = false; f.t = 2; } job.flip = Math.abs(1 - Math.min(2, f.t)); }
  }
  const q = cv.width / 720;
  g.setTransform(1, 0, 0, 1, 0, 0);
  const flip = job.flip;
  if (flip < 1) { g.fillStyle = C.mat; g.fillRect(0, 0, cv.width, cv.height); const s = Math.max(0.02, flip); g.setTransform(s, 0, 0, 1, (cv.width * (1 - s)) / 2, 0); }
  g.drawImage(base, 0, 0);
  if (flip < 1) g.transform(q, 0, 0, q, 0, 0); else g.setTransform(q, 0, 0, q, 0, 0);
  if (job.step === 0) drawTrain();
  else if (job.step === 1) { const s = job.spring, d = job.stage.springs[s.i]; drawSpring(g, 360, s.t, d.zone, s.turn, s.snapped > 0.46, d.name); }
  else drawHands();
  raf = requestAnimationFrame(frame);
}

setMute(save.mute); renderHome();
document.fonts.ready.then(() => { if (job) paintBase(); });
