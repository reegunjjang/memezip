"use strict";
const $ = s => document.querySelector(s);
const SAVE_KEY = 'kski-slope-save-v1';

const ui = {
  hill: $('#hill'),
  lobby: $('#lobby'),
  hud: $('#hud'),
  name: $('#name'),
  time: $('#time'),
  meter: $('#meter'),
  dist: $('#dist'),
  score: $('#score'),
  toast: $('#toast'),
  tips: $('#tips'),
  pass: $('#pass'),
  audio: $('#audio'),
  how: $('#how'),
  stop: $('#stop'),
  cover: $('#cover'),
  box: $('#box'),
  start: $('#start'),
  courses: $('#courses'),
  endless: $('#endless'),
  left: $('#left'),
  right: $('#right'),
  jump: $('#jump')
};

function makePassNo() {
  const n = Math.floor(1000 + Math.random() * 9000);
  return 'KS-26-' + n;
}

function defaultSave() {
  return {
    open: 0,
    stars: Array(courses.length).fill(0),
    scores: Array(courses.length).fill(0),
    times: Array(courses.length).fill(0),
    bestDist: 0,
    bestEndless: 0,
    muted: false,
    passNo: makePassNo()
  };
}

function loadSave() {
  const base = defaultSave();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return base;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return base;
    base.open = clamp(Number(data.open) || 0, 0, courses.length - 1);
    if (Array.isArray(data.stars)) {
      for (let i = 0; i < courses.length; i++) base.stars[i] = clamp(Number(data.stars[i]) || 0, 0, 3);
    }
    if (Array.isArray(data.scores)) {
      for (let i = 0; i < courses.length; i++) base.scores[i] = Math.max(0, Number(data.scores[i]) || 0);
    }
    if (Array.isArray(data.times)) {
      for (let i = 0; i < courses.length; i++) base.times[i] = Math.max(0, Number(data.times[i]) || 0);
    }
    base.bestDist = Math.max(0, Number(data.bestDist) || 0);
    base.bestEndless = Math.max(0, Number(data.bestEndless) || 0);
    base.muted = Boolean(data.muted);
    if (typeof data.passNo === 'string' && /^KS-\d{2}-\d{4}$/.test(data.passNo)) base.passNo = data.passNo;
  } catch (_) {}
  return base;
}

let save = loadSave();
function persist() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch (_) {}
}

function totalStars() {
  return save.stars.reduce((a, b) => a + b, 0);
}
function clearedCount() {
  return save.stars.filter(s => s > 0).length;
}
function nextStageId() {
  const idx = save.stars.findIndex(s => s === 0);
  return idx === -1 ? 0 : Math.min(idx, save.open);
}

// Web Audio engine: procedural snow carving loop + crisp arcade SFX
const sound = (() => {
  let ctx = null;
  let noiseBuf = null;
  let carveSrc = null;
  let carveFilter = null;
  let carveGain = null;

  function ensure() {
    if (save.muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const len = ctx.sampleRate * 2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        ch[i] = clamp((b0 + b1 + b2 + w * 0.18) * 1.4, -1, 1);
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function startCarve() {
    const c = ensure();
    if (!c || carveSrc) return;
    carveSrc = c.createBufferSource();
    carveSrc.buffer = noiseBuf;
    carveSrc.loop = true;
    carveFilter = c.createBiquadFilter();
    carveFilter.type = 'bandpass';
    carveFilter.frequency.value = 680;
    carveFilter.Q.value = 1.25;
    carveGain = c.createGain();
    carveGain.gain.value = 0.0001;
    carveSrc.connect(carveFilter).connect(carveGain).connect(c.destination);
    carveSrc.start();
  }

  function updateCarve(speed, lateral, air, ice, active) {
    if (save.muted || !active) {
      if (carveGain && ctx) carveGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
      return;
    }
    if (!carveSrc && ctx && ctx.state === 'running') startCarve();
    if (!carveGain || !carveFilter || !ctx) return;
    const now = ctx.currentTime;
    if (air > 0) {
      carveGain.gain.setTargetAtTime(0.0001, now, 0.04);
      return;
    }
    const edge = Math.min(1, Math.abs(lateral) / 1.5);
    const spd = clamp(speed / 26, 0.15, 1.2);
    const freq = ice > 0 ? 2350 + edge * 850 : 540 + spd * 340 + edge * 1350;
    const vol = (0.022 + edge * 0.095 + (ice > 0 ? 0.035 : 0)) * spd;
    carveFilter.frequency.setTargetAtTime(freq, now, 0.05);
    carveFilter.Q.setTargetAtTime(ice > 0 ? 3.2 : 1.1 + edge * 1.1, now, 0.05);
    carveGain.gain.setTargetAtTime(vol, now, 0.04);
  }

  function tone(c, type, f0, f1, dur, vol, delay = 0) {
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function burst(c, freq, q, dur, vol, delay = 0) {
    if (!noiseBuf) return;
    const t0 = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const flt = c.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(freq, t0);
    flt.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt).connect(g).connect(c.destination);
    src.start(t0, Math.random(), dur + 0.03);
  }

  function play(kind) {
    const c = ensure();
    if (!c) return;
    if (kind === 'air') {
      tone(c, 'triangle', 260, 620, 0.16, 0.11);
      burst(c, 1500, 1.4, 0.12, 0.09);
    } else if (kind === 'ramp') {
      tone(c, 'triangle', 330, 880, 0.24, 0.13);
      tone(c, 'sine', 495, 1180, 0.22, 0.09, 0.04);
      burst(c, 1900, 1.1, 0.18, 0.1);
    } else if (kind === 'bolt') {
      tone(c, 'triangle', 660, 660, 0.08, 0.1, 0);
      tone(c, 'triangle', 880, 880, 0.09, 0.1, 0.055);
      tone(c, 'sine', 1320, 1360, 0.14, 0.1, 0.11);
    } else if (kind === 'land') {
      tone(c, 'sine', 120, 52, 0.11, 0.14);
      burst(c, 620, 0.9, 0.14, 0.14);
    } else if (kind === 'hit') {
      tone(c, 'sawtooth', 170, 54, 0.22, 0.14);
      burst(c, 420, 0.7, 0.22, 0.19);
    } else if (kind === 'win') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        tone(c, 'triangle', f, f, i === 3 ? 0.34 : 0.14, 0.12, i * 0.09);
        tone(c, 'sine', f * 1.5, f * 1.5, i === 3 ? 0.32 : 0.11, 0.05, i * 0.09);
      });
    } else if (kind === 'ui') {
      tone(c, 'sine', 640, 780, 0.055, 0.06);
    }
  }

  function unlock() {
    const c = ensure();
    if (c && !carveSrc) startCarve();
  }

  function syncMute() {
    const use = ui.audio.querySelector('use');
    use.setAttribute('href', save.muted ? '#mute' : '#sound');
    ui.audio.setAttribute('aria-label', save.muted ? '소리 켜기' : '음소거');
    ui.audio.setAttribute('aria-pressed', String(save.muted));
    if (save.muted && carveGain && ctx) {
      carveGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.02);
    }
  }

  return { play, updateCarve, unlock, syncMute };
})();

sound.syncMute();

// Game state & input
let run = null;
let mode = 'lobby'; // 'lobby' | 'play' | 'pause' | 'result'
let lastTs = 0;
let certUrl = '';
let passBlobUrl = '';

const input = {
  keys: new Set(),
  leftPtrs: new Set(),
  rightPtrs: new Set(),
  swipeId: null,
  swipeX: 0,
  swipeY: 0,
  swipeAxis: 0,
  swipeJumped: false
};

function clearInputs() {
  input.leftPtrs.clear();
  input.rightPtrs.clear();
  input.swipeId = null;
  input.swipeAxis = 0;
  input.swipeJumped = false;
  ui.left.classList.remove('down');
  ui.right.classList.remove('down');
  ui.jump.classList.remove('down');
}

function currentAxis() {
  let a = 0;
  if (input.keys.has('ArrowLeft') || input.keys.has('KeyA') || input.leftPtrs.size > 0) a -= 1;
  if (input.keys.has('ArrowRight') || input.keys.has('KeyD') || input.rightPtrs.size > 0) a += 1;
  if (a === 0 && input.swipeAxis !== 0) a = input.swipeAxis;
  return clamp(a, -1, 1);
}

function triggerJump() {
  if (mode !== 'play' || !run || run.done) return;
  sound.unlock();
  run.jump();
}

// Modal helpers
function closeModal() {
  ui.cover.hidden = true;
  ui.box.innerHTML = '';
  if (mode === 'pause') {
    mode = 'play';
    lastTs = performance.now();
  }
}

function openModal(html, allowBackdropClose = true) {
  ui.box.innerHTML = html;
  ui.cover.hidden = false;
  ui.cover.dataset.closable = allowBackdropClose ? '1' : '0';
  const closeBtn = ui.box.querySelector('[data-close]');
  if (closeBtn) closeBtn.addEventListener('click', () => { sound.play('ui'); closeModal(); });
  ui.box.scrollTop = 0;
}

function starMarkup(count, total = 3) {
  let out = '';
  for (let i = 0; i < total; i++) out += i < count ? '★' : '<i>★</i>';
  return out;
}

function setScreen(screen) {
  const playing = screen === 'play';
  ui.lobby.hidden = playing;
  ui.hill.hidden = !playing;
  ui.hud.hidden = !playing;
  ui.stop.hidden = !playing;
  ui.pass.hidden = playing;
  ui.how.hidden = playing;
}

function goLobby() {
  run = null;
  mode = 'lobby';
  clearInputs();
  sound.updateCarve(0, 0, 0, 0, false);
  setScreen('lobby');
  closeModal();
  refreshLobby();
}

function refreshLobby() {
  const cleared = clearedCount();
  const label = cleared === 0 ? '캠페인 시작' : cleared >= courses.length ? '전 코스 재도전' : `S${nextStageId() + 1} 이어하기`;
  ui.start.innerHTML = `<svg><use href="#flag"/></svg>${label}<svg><use href="#arrow"/></svg>`;
}

function startRun(id) {
  sound.unlock();
  sound.play('ui');
  clearInputs();
  run = new Run(id, k => sound.play(k));
  mode = 'play';
  ui.cover.hidden = true;
  ui.box.innerHTML = '';
  setScreen('play');
  resize();
  updateHud();
  render(run);
  lastTs = performance.now();
}

function openCourses() {
  sound.play('ui');
  const nextId = nextStageId();
  const cards = courses.map(c => {
    const locked = c.id > save.open;
    const st = save.stars[c.id];
    const sel = !locked && c.id === nextId ? ' class="selected"' : '';
    const starTxt = locked ? '잠김' : '★'.repeat(st) + '☆'.repeat(3 - st);
    return `<button type="button" data-stage="${c.id}"${sel}${locked ? ' disabled' : ''}>
      <small>S${c.id + 1} · ${c.rank}</small>
      <span>${c.name}</span>
      <small>${starTxt}</small>
    </button>`;
  }).join('');

  openModal(`
    <button type="button" class="small" data-close aria-label="닫기"><svg><use href="#close"/></svg></button>
    <p class="tag">CAMPAIGN · ★ ${totalStars()} / ${courses.length * 3}</p>
    <h2 id="heading">코스 선택</h2>
    <div id="grid">${cards}</div>
    <p>별 3개 조건: 제한 시간 완주 · 노충돌 · 점프대 공중 묘기</p>
  `, true);

  ui.box.querySelectorAll('[data-stage]').forEach(btn => {
    btn.addEventListener('click', () => startRun(Number(btn.dataset.stage)));
  });
}

function openHow() {
  sound.play('ui');
  openModal(`
    <button type="button" class="small" data-close aria-label="닫기"><svg><use href="#close"/></svg></button>
    <p class="tag">HOW TO RIDE</p>
    <h2 id="heading">조작 방법</h2>
    <div class="list">
      <div><b>PC 조작</b>← / → (또는 A / D) 좌우 카빙, Space / ↑ 점프, P / Esc 일시 정지</div>
      <div><b>모바일</b>하단 좌우 버튼 또는 화면 좌우 스와이프로 카빙, 점프 버튼·위로 스와이프로 점프</div>
      <div><b>점프대 묘기</b>노란 점프대에서 자동 360°! 공중에서 점프를 한 번 더 누르면 720° 대성공 (+1,000점)</div>
      <div><b>장애물 주의</b>눈사람·스키어·빙판·방호벽 충돌 시 감속과 시간 패널티(−1.5초). 번개는 가속 +150점!</div>
      <div><b>별 3개 기준</b>코스 완주(★) + 충돌 0회(★) + 점프대 묘기 1회 이상(★)</div>
    </div>
    <button type="button" class="btn main" data-close>알겠어요!</button>
  `, true);
}

function openPause() {
  if (mode !== 'play' || !run || run.done) return;
  mode = 'pause';
  clearInputs();
  sound.updateCarve(0, 0, 0, 0, false);
  sound.play('ui');
  const title = run.free ? '무한 활강' : `S${run.info.id + 1} ${run.info.name}`;
  openModal(`
    <button type="button" class="small" data-close aria-label="계속하기"><svg><use href="#close"/></svg></button>
    <p class="tag">PAUSED</p>
    <h2 id="heading">${title}</h2>
    <button type="button" class="btn main" data-act="resume">계속 활강</button>
    <div class="pair">
      <button type="button" class="btn" data-act="retry">다시 도전</button>
      <button type="button" class="btn dark" data-act="lobby">로비로</button>
    </div>
  `, true);

  ui.box.querySelector('[data-act="resume"]').addEventListener('click', () => { sound.play('ui'); closeModal(); });
  ui.box.querySelector('[data-act="retry"]').addEventListener('click', () => startRun(run.info.id));
  ui.box.querySelector('[data-act="lobby"]').addEventListener('click', goLobby);
}

// 1080x1350 Season Pass Certificate PNG Renderer
function passGrade() {
  const c = clearedCount();
  const s = totalStars();
  if (c >= courses.length && s >= 25) return { title: '전설의 설원 마스터', sub: 'LEGENDARY ALPINE MASTER', color: '#ffae00', bg: '#fff3c4' };
  if (c >= courses.length) return { title: '폭풍 정상 정복자', sub: 'SUMMIT CONQUEROR', color: '#ff5a15', bg: '#ffe4d4' };
  if (c >= 7) return { title: '야간·상급 에이스', sub: 'NIGHT SLOPE ACE', color: '#5c4dff', bg: '#e8e5ff' };
  if (c >= 4) return { title: '중급 카빙 라이더', sub: 'CARVING RIDER', color: '#0072e5', bg: '#dcefff' };
  if (c >= 1) return { title: '초보 탈출 루키', sub: 'SLOPE ROOKIE', color: '#009688', bg: '#daf5f2' };
  return { title: '첫눈 입문 보더', sub: 'FIRST SNOW CHALLENGER', color: '#395a8f', bg: '#e4eef9' };
}

function roundRectPath(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function renderPassCanvas() {
  const W = 1080, H = 1350;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d');
  const f = (sz, wt = 900) => `${wt} ${sz}px system-ui,'Noto Sans CJK KR','Noto Sans KR',sans-serif`;

  // Outer winter navy backdrop
  const outerBg = c.createLinearGradient(0, 0, 0, H);
  outerBg.addColorStop(0, '#0a1b44');
  outerBg.addColorStop(0.5, '#123a82');
  outerBg.addColorStop(1, '#0b1e49');
  c.fillStyle = outerBg;
  c.fillRect(0, 0, W, H);

  // Subtle diagonal snow stripes on background
  c.save();
  c.strokeStyle = 'rgba(255,255,255,0.045)';
  c.lineWidth = 28;
  for (let x = -H; x < W + H; x += 92) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + H * 0.45, H);
    c.stroke();
  }
  c.restore();

  // Main Pass Card
  const padX = 48, padY = 44, cw = W - padX * 2, ch = H - padY * 2;
  c.save();
  roundRectPath(c, padX + 8, padY + 14, cw, ch, 46);
  c.fillStyle = 'rgba(4,12,32,0.52)';
  c.fill();
  c.restore();

  c.save();
  roundRectPath(c, padX, padY, cw, ch, 44);
  c.fillStyle = '#f6fbff';
  c.fill();
  c.clip();

  // Header Alpine Banner
  const headH = 348;
  const skyGrad = c.createLinearGradient(0, padY, 0, padY + headH);
  skyGrad.addColorStop(0, '#082561');
  skyGrad.addColorStop(0.55, '#0b6fe0');
  skyGrad.addColorStop(1, '#68d5ff');
  c.fillStyle = skyGrad;
  c.fillRect(padX, padY, cw, headH);

  // Decorative stars & snow dots
  const rng = randomSeed(2026);
  for (let i = 0; i < 65; i++) {
    c.fillStyle = `rgba(255,255,255,${0.25 + rng() * 0.65})`;
    c.beginPath();
    c.arc(padX + rng() * cw, padY + rng() * (headH - 80), 2 + rng() * 3.5, 0, Math.PI * 2);
    c.fill();
  }

  // Sun glow
  c.fillStyle = 'rgba(255,244,175,0.22)';
  c.beginPath();
  c.arc(padX + cw - 140, padY + 122, 86, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#fff5b5';
  c.beginPath();
  c.arc(padX + cw - 140, padY + 122, 48, 0, Math.PI * 2);
  c.fill();

  // Mountain ranges (kept clean below header typography)
  const baseM = padY + headH;
  c.fillStyle = '#1b509c';
  c.beginPath();
  c.moveTo(padX, baseM);
  c.lineTo(padX + 165, baseM - 95);
  c.lineTo(padX + 355, baseM - 42);
  c.lineTo(padX + 590, baseM - 120);
  c.lineTo(padX + 775, baseM - 56);
  c.lineTo(padX + 905, baseM - 135);
  c.lineTo(padX + cw, baseM - 60);
  c.lineTo(padX + cw, baseM);
  c.closePath();
  c.fill();

  // Snow caps
  c.fillStyle = '#e8f6ff';
  const peaks = [[padX + 165, baseM - 95, 42], [padX + 590, baseM - 120, 52], [padX + 905, baseM - 135, 52]];
  for (const [px, py, s] of peaks) {
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(px + s, py + s * 0.95);
    c.lineTo(px + s * 0.35, py + s * 0.68);
    c.lineTo(px, py + s * 0.92);
    c.lineTo(px - s * 0.38, py + s * 0.66);
    c.lineTo(px - s, py + s * 0.95);
    c.closePath();
    c.fill();
  }

  // Lanyard hole slot
  roundRectPath(c, W / 2 - 74, padY + 24, 148, 26, 13);
  c.fillStyle = '#091a41';
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.45)';
  c.lineWidth = 4;
  c.stroke();

  // Season pass header pill & title
  roundRectPath(c, padX + 56, padY + 74, 405, 42, 21);
  c.fillStyle = '#ffdf23';
  c.fill();
  c.fillStyle = '#102047';
  c.font = f(22, 950);
  c.textAlign = 'center';
  c.fillText('2026–27 K-SLOPE OFFICIAL PASS', padX + 56 + 202.5, padY + 103);

  c.textAlign = 'left';
  c.fillStyle = '#ffffff';
  c.font = f(60, 1000);
  c.shadowColor = 'rgba(10,24,60,0.48)';
  c.shadowBlur = 12;
  c.fillText('K-스키장 시즌권', padX + 56, padY + 188);
  c.font = f(34, 900);
  c.fillStyle = '#ffeb6b';
  c.fillText('초보 탈출 슬로프 질주 · 공식 인증서', padX + 56, padY + 240);
  c.shadowBlur = 0;

  // Grade badge pill on bottom of header
  const grade = passGrade();
  roundRectPath(c, padX + 56, padY + 276, cw - 112, 110, 26);
  c.fillStyle = '#ffffff';
  c.fill();
  c.strokeStyle = '#102047';
  c.lineWidth = 6;
  c.stroke();

  roundRectPath(c, padX + 80, padY + 298, 152, 66, 18);
  c.fillStyle = grade.color;
  c.fill();
  c.fillStyle = '#ffffff';
  c.font = f(25, 950);
  c.textAlign = 'center';
  c.fillText('라이더 등급', padX + 156, padY + 340);

  c.textAlign = 'left';
  c.fillStyle = '#102047';
  c.font = f(38, 1000);
  c.fillText(grade.title, padX + 256, padY + 336);
  c.fillStyle = '#4e678c';
  c.font = f(19, 800);
  c.fillText(grade.sub, padX + 256, padY + 368);

  // 3 Summary Stat Cards
  const cleared = clearedCount();
  const stars = totalStars();
  const totalBestScore = save.scores.reduce((a, b) => a + b, 0) + save.bestEndless;
  const statY = padY + 412;
  const statGap = 20;
  const statW = (cw - 112 - statGap * 2) / 3;
  const stats = [
    ['완주 코스', `${cleared} / ${courses.length}`, '#0056cf'],
    ['획득 별', `★ ${stars} / ${courses.length * 3}`, '#e69100'],
    ['무한 활강 최고', `${save.bestDist}m`, '#ff5a15']
  ];
  stats.forEach(([lbl, val, col], idx) => {
    const sx = padX + 56 + idx * (statW + statGap);
    roundRectPath(c, sx, statY, statW, 114, 22);
    c.fillStyle = '#eaf5ff';
    c.fill();
    c.strokeStyle = '#b4d4f0';
    c.lineWidth = 3;
    c.stroke();
    c.fillStyle = '#446084';
    c.font = f(21, 800);
    c.textAlign = 'center';
    c.fillText(lbl, sx + statW / 2, statY + 40);
    c.fillStyle = col;
    c.font = f(40, 1000);
    c.fillText(val, sx + statW / 2, statY + 90);
  });

  // 10-Stage Stamp Grid Header
  const gridTop = statY + 154;
  c.textAlign = 'left';
  c.fillStyle = '#102047';
  c.font = f(27, 950);
  c.fillText('SLOPE 10-STAGE STAMP LOG', padX + 56, gridTop);
  c.textAlign = 'right';
  c.fillStyle = '#536d91';
  c.font = f(21, 800);
  c.fillText(`누적 최고 점수 ${totalBestScore.toLocaleString('ko-KR')}점`, padX + cw - 56, gridTop);

  // 2x5 Stage Stamp Cards
  const cols = 2, rows = 5;
  const cellGapX = 20, cellGapY = 12;
  const cellW = (cw - 112 - cellGapX) / cols;
  const cellH = 76;
  const cellStartY = gridTop + 20;

  courses.forEach((course, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = padX + 56 + col * (cellW + cellGapX);
    const y = cellStartY + row * (cellH + cellGapY);
    const st = save.stars[idx];
    const done = st > 0;

    roundRectPath(c, x, y, cellW, cellH, 16);
    c.fillStyle = done ? '#ffffff' : '#edf3f8';
    c.fill();
    c.strokeStyle = done ? '#102047' : '#c6d6e6';
    c.lineWidth = done ? 3.5 : 2.5;
    c.stroke();

    // Stage badge
    roundRectPath(c, x + 13, y + 14, 60, 48, 12);
    c.fillStyle = done ? (idx === 9 ? '#ff5a15' : '#102047') : '#b7cadc';
    c.fill();
    c.fillStyle = '#ffffff';
    c.font = f(21, 950);
    c.textAlign = 'center';
    c.fillText(`S${idx + 1}`, x + 43, y + 46);

    // Course name & rank
    c.textAlign = 'left';
    c.fillStyle = done ? '#102047' : '#6c829e';
    c.font = f(24, 900);
    c.fillText(course.name, x + 86, y + 39);
    c.fillStyle = done ? '#0061d6' : '#8da2ba';
    c.font = f(16, 800);
    const timeNote = save.times[idx] > 0 ? ` · ${save.times[idx].toFixed(1)}초` : '';
    c.fillText(`${course.rank}${timeNote}`, x + 86, y + 63);

    // Stars on right
    c.textAlign = 'right';
    c.font = f(27, 900);
    for (let k = 0; k < 3; k++) {
      c.fillStyle = k < st ? '#ffb800' : '#cddae6';
      c.fillText('★', x + cellW - 16 - (2 - k) * 29, y + 48);
    }
  });

  // Perforated tear line
  const footY = cellStartY + rows * (cellH + cellGapY) + 18;
  c.save();
  c.setLineDash([12, 10]);
  c.strokeStyle = '#9dbad4';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(padX + 44, footY);
  c.lineTo(padX + cw - 44, footY);
  c.stroke();
  c.restore();

  // Ticket notches on sides
  c.fillStyle = '#0e2c67';
  c.beginPath();
  c.arc(padX, footY, 22, -Math.PI / 2, Math.PI / 2);
  c.fill();
  c.beginPath();
  c.arc(padX + cw, footY, 22, Math.PI / 2, Math.PI * 1.5);
  c.fill();

  // Footer: Pass Serial, Date, Barcode & Official Stamp
  const now = new Date();
  const dateStr = `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())}`;
  c.textAlign = 'left';
  c.fillStyle = '#5a7394';
  c.font = f(19, 800);
  c.fillText('PASS NUMBER', padX + 56, footY + 50);
  c.fillStyle = '#102047';
  c.font = f(36, 1000);
  c.fillText(save.passNo, padX + 56, footY + 94);
  c.fillStyle = '#4e678c';
  c.font = f(20, 800);
  c.fillText(`발급일 ${dateStr} · ALL-SLOPE ACCESS`, padX + 56, footY + 132);

  // Crisp decorative barcode
  const bx = padX + 478, by = footY + 34;
  const barRng = randomSeed(Number(save.passNo.slice(-4)) || 2026);
  let curX = bx;
  c.fillStyle = '#102047';
  while (curX < padX + 756) {
    const bw = barRng() > 0.55 ? 7 : 3;
    const gap = barRng() > 0.5 ? 6 : 4;
    c.fillRect(curX, by, bw, 76);
    curX += bw + gap;
  }
  c.font = f(16, 800);
  c.textAlign = 'center';
  c.fillText(`* ${save.passNo} *`, (bx + padX + 756) / 2, by + 102);

  // Official circular seal stamp
  c.save();
  c.translate(padX + cw - 115, footY + 88);
  c.rotate(-0.18);
  c.strokeStyle = '#ff4a19';
  c.lineWidth = 6;
  c.beginPath();
  c.arc(0, 0, 58, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = 2.5;
  c.beginPath();
  c.arc(0, 0, 46, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = '#ff4a19';
  c.font = f(19, 1000);
  c.textAlign = 'center';
  c.fillText('공식 인증', 0, -5);
  c.font = f(15, 950);
  c.fillText('K-SLOPE', 0, 17);
  c.font = f(13, 900);
  c.fillText('★ ★ ★', 0, 35);
  c.restore();

  // Outer card crisp border
  c.restore();
  roundRectPath(c, padX, padY, cw, ch, 44);
  c.strokeStyle = '#102047';
  c.lineWidth = 8;
  c.stroke();

  return cv;
}

function downloadPassPng(cv) {
  sound.play('ui');
  const filename = 'K-스키장-시즌권-인증서.png';
  const trigger = url => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
  if (cv.toBlob) {
    cv.toBlob(blob => {
      if (!blob) {
        trigger(cv.toDataURL('image/png'));
        return;
      }
      if (passBlobUrl) URL.revokeObjectURL(passBlobUrl);
      passBlobUrl = URL.createObjectURL(blob);
      trigger(passBlobUrl);
    }, 'image/png');
  } else {
    trigger(cv.toDataURL('image/png'));
  }
}

function openPass() {
  sound.play('ui');
  const cv = renderPassCanvas();
  certUrl = cv.toDataURL('image/png');
  openModal(`
    <button type="button" class="small" data-close aria-label="닫기"><svg><use href="#close"/></svg></button>
    <p class="tag">1080 × 1350 PNG · SEASON PASS</p>
    <h2 id="heading">스키장 시즌권 인증서</h2>
    <img id="cert" src="${certUrl}" alt="K-스키장 시즌권 인증서 미리보기">
    <button type="button" class="btn main" id="savePass">시즌권 PNG 저장</button>
    <button type="button" class="btn" data-close>닫기</button>
  `, true);

  $('#savePass').addEventListener('click', () => downloadPassPng(cv));
}

function finishRun() {
  mode = 'result';
  clearInputs();
  sound.updateCarve(0, 0, 0, 0, false);

  const r = run;
  let isNewRecord = false;
  if (r.free) {
    const dist = Math.floor(r.d);
    if (dist > save.bestDist) { save.bestDist = dist; isNewRecord = true; }
    if (r.score > save.bestEndless) save.bestEndless = r.score;
    persist();
    openModal(`
      <p class="tag">${isNewRecord ? 'NEW RECORD! · ' : ''}무한 활강 종료</p>
      <h2 id="heading">${dist.toLocaleString('ko-KR')}m 질주!</h2>
      <div class="stats">
        <div>활강 거리<b>${dist}m</b></div>
        <div>최종 점수<b>${r.score.toLocaleString('ko-KR')}</b></div>
        <div>최고 기록<b>${save.bestDist}m</b></div>
      </div>
      <button type="button" class="btn main" data-act="retry">다시 질주</button>
      <div class="pair">
        <button type="button" class="btn" data-act="pass">시즌권 보기</button>
        <button type="button" class="btn dark" data-act="lobby">로비로</button>
      </div>
    `, false);
  } else if (r.win) {
    const id = r.info.id;
    const earned = r.stars;
    const elapsed = Math.max(0.1, +(r.info.time - Math.max(0, r.left)).toFixed(1));
    if (earned > save.stars[id]) save.stars[id] = earned;
    if (r.score > save.scores[id]) save.scores[id] = r.score;
    if (!save.times[id] || elapsed < save.times[id]) save.times[id] = elapsed;
    if (id + 1 < courses.length && save.open < id + 1) save.open = id + 1;
    persist();

    const finalStage = id === courses.length - 1;
    openModal(`
      <p class="tag">STAGE ${id + 1} · ${r.info.rank} 완주!</p>
      <h2 id="heading">${finalStage ? '폭풍 정상 정복!' : `${r.info.name} 클리어!`}</h2>
      <div class="stars" aria-label="획득 별 ${earned}개">${starMarkup(earned)}</div>
      <div class="stats">
        <div>남은 시간<b>${Math.max(0, r.left).toFixed(1)}초</b></div>
        <div>점수<b>${r.score.toLocaleString('ko-KR')}</b></div>
        <div>묘기 / 충돌<b>${r.tricks} / ${r.hits}</b></div>
      </div>
      ${finalStage
        ? '<button type="button" class="btn main" data-act="pass">시즌권 인증서 발급</button>'
        : `<button type="button" class="btn main" data-act="next">다음 코스 (S${id + 2} ${courses[id + 1].name})</button>`}
      <div class="pair">
        <button type="button" class="btn" data-act="retry">다시 도전</button>
        <button type="button" class="btn dark" data-act="courses">코스 선택</button>
      </div>
      <button type="button" class="btn" data-act="lobby">로비로</button>
    `, false);
  } else {
    const id = r.info.id;
    const pct = Math.min(99, Math.floor((r.d / r.info.length) * 100));
    openModal(`
      <p class="tag">STAGE ${id + 1} · 시간 초과</p>
      <h2 id="heading">아깝다! ${pct}% 도달</h2>
      <p>눈사람·빙판을 피하고 번개와 점프대 가속을 활용하면 시간 내 완주할 수 있어요!</p>
      <div class="stats">
        <div>도달 거리<b>${Math.floor(r.d)} / ${r.info.length}m</b></div>
        <div>점수<b>${r.score.toLocaleString('ko-KR')}</b></div>
        <div>충돌<b>${r.hits}회</b></div>
      </div>
      <button type="button" class="btn main" data-act="retry">즉시 재도전</button>
      <div class="pair">
        <button type="button" class="btn" data-act="courses">코스 선택</button>
        <button type="button" class="btn dark" data-act="lobby">로비로</button>
      </div>
    `, false);
  }

  ui.box.querySelectorAll('[data-act]').forEach(btn => {
    btn.addEventListener('click', () => {
      const act = btn.dataset.act;
      if (act === 'retry') startRun(r.info.id);
      else if (act === 'next') startRun(r.info.id + 1);
      else if (act === 'courses') { goLobby(); openCourses(); }
      else if (act === 'pass') { goLobby(); openPass(); }
      else if (act === 'lobby') goLobby();
    });
  });
}

function updateHud() {
  if (!run) return;
  if (run.free) {
    ui.name.textContent = `무한 활강 · Lv.${run.level}`;
    const hp = Math.max(0, 3 - run.hits);
    ui.time.textContent = '♥'.repeat(hp) + '♡'.repeat(3 - hp);
    ui.time.style.color = hp <= 1 ? '#ff6947' : '#ff8eb0';
    ui.meter.style.width = ((run.d % 260) / 2.6).toFixed(1) + '%';
    ui.dist.textContent = `${Math.floor(run.d)}m`;
  } else {
    ui.name.textContent = `S${run.info.id + 1} ${run.info.name}`;
    const sec = Math.max(0, run.left);
    ui.time.textContent = sec.toFixed(1) + '초';
    ui.time.style.color = sec <= 5 ? '#ff6947' : '#ffdf23';
    ui.meter.style.width = clamp((run.d / run.info.length) * 100, 0, 100).toFixed(1) + '%';
    ui.dist.textContent = `${Math.floor(run.d)} / ${run.info.length}m`;
  }
  ui.score.textContent = run.score.toLocaleString('ko-KR') + '점';

  if (run.t < run.until && run.msg) {
    ui.toast.textContent = run.msg;
    ui.toast.style.color = run.color || '#fff';
  } else {
    ui.toast.textContent = '';
  }

  if (run.t < 5.2 && (run.info.id === 0 || run.free)) {
    const touch = window.matchMedia('(pointer:coarse),(max-width:900px)').matches;
    ui.tips.textContent = touch
      ? '좌우 버튼·스와이프로 카빙 · 점프대 공중 2단 점프 720°!'
      : '← → 카빙 · Space 점프 · 점프대 공중 2단 점프 720°!';
  } else if (run.t < 4.5 && run.info.id === courses.length - 1) {
    ui.tips.textContent = '최상급 보스 코스 · 방호벽과 빙판을 넘어 정상 완주!';
  } else {
    ui.tips.textContent = '';
  }
}

function tick(ts) {
  if (mode === 'play' && run) {
    const dt = clamp((ts - lastTs) / 1000, 0, 0.05);
    lastTs = ts;
    const axis = currentAxis();
    run.update(dt, axis);
    sound.updateCarve(run.speed, run.v, run.air, run.ice, !run.done);
    render(run);
    updateHud();
    if (run.done) finishRun();
  } else {
    lastTs = ts;
  }
  requestAnimationFrame(tick);
}

// Button & header events
ui.start.addEventListener('click', () => startRun(nextStageId()));
ui.courses.addEventListener('click', openCourses);
ui.endless.addEventListener('click', () => startRun(-1));
ui.pass.addEventListener('click', openPass);
ui.how.addEventListener('click', openHow);
ui.stop.addEventListener('click', openPause);
ui.audio.addEventListener('click', () => {
  save.muted = !save.muted;
  persist();
  sound.syncMute();
  if (!save.muted) { sound.unlock(); sound.play('ui'); }
});

ui.cover.addEventListener('click', e => {
  if (e.target === ui.cover && ui.cover.dataset.closable === '1') {
    sound.play('ui');
    closeModal();
  }
});

// Keyboard controls
window.addEventListener('keydown', e => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(e.code)) {
    if (mode === 'play') e.preventDefault();
  }
  input.keys.add(e.code);
  if (mode === 'play') {
    if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && !e.repeat) {
      triggerJump();
    } else if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
      openPause();
    }
  } else if (e.code === 'Escape' && !ui.cover.hidden && ui.cover.dataset.closable === '1') {
    closeModal();
  } else if (mode === 'result' && (e.code === 'KeyR' || e.code === 'Enter') && !e.repeat && run) {
    e.preventDefault();
    startRun(run.info.id);
  }
});

window.addEventListener('keyup', e => {
  input.keys.delete(e.code);
});

window.addEventListener('blur', () => {
  input.keys.clear();
  clearInputs();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') openPause();
});

// Mobile on-screen controls
function bindSteerButton(btn, ptrSet) {
  const down = e => {
    e.preventDefault();
    sound.unlock();
    ptrSet.add(e.pointerId);
    btn.classList.add('down');
    try { btn.setPointerCapture(e.pointerId); } catch (_) {}
  };
  const up = e => {
    ptrSet.delete(e.pointerId);
    if (ptrSet.size === 0) btn.classList.remove('down');
  };
  btn.addEventListener('pointerdown', down);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointercancel', up);
  btn.addEventListener('lostpointercapture', up);
}

bindSteerButton(ui.left, input.leftPtrs);
bindSteerButton(ui.right, input.rightPtrs);

ui.jump.addEventListener('pointerdown', e => {
  e.preventDefault();
  ui.jump.classList.add('down');
  triggerJump();
});
const releaseJump = () => ui.jump.classList.remove('down');
ui.jump.addEventListener('pointerup', releaseJump);
ui.jump.addEventListener('pointercancel', releaseJump);
ui.jump.addEventListener('pointerleave', releaseJump);

// Canvas touch/swipe controls (steer by horizontal drag, jump by upward flick)
ui.hill.addEventListener('pointerdown', e => {
  if (mode !== 'play') return;
  sound.unlock();
  if (input.swipeId === null) {
    input.swipeId = e.pointerId;
    input.swipeX = e.clientX;
    input.swipeY = e.clientY;
    input.swipeAxis = 0;
    input.swipeJumped = false;
    try { ui.hill.setPointerCapture(e.pointerId); } catch (_) {}
  }
});

ui.hill.addEventListener('pointermove', e => {
  if (mode !== 'play' || e.pointerId !== input.swipeId) return;
  const dx = e.clientX - input.swipeX;
  const dy = e.clientY - input.swipeY;
  input.swipeAxis = Math.abs(dx) > 8 ? clamp(dx / 42, -1, 1) : 0;
  if (dy < -36 && !input.swipeJumped) {
    input.swipeJumped = true;
    triggerJump();
  }
});

const endSwipe = e => {
  if (e.pointerId !== input.swipeId) return;
  input.swipeId = null;
  input.swipeAxis = 0;
  input.swipeJumped = false;
};
ui.hill.addEventListener('pointerup', endSwipe);
ui.hill.addEventListener('pointercancel', endSwipe);
ui.hill.addEventListener('lostpointercapture', endSwipe);

refreshLobby();
lastTs = performance.now();
requestAnimationFrame(tick);
