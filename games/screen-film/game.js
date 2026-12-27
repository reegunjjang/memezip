(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const cv = $('game'), ctx = cv.getContext('2d');
  const W = 720, H = 1000;
  const PHONE = { x: 170, y: 120, w: 380, h: 760 }; // 화면 = 필름 목표 위치
  const CX = PHONE.x + PHONE.w / 2, CY = PHONE.y + PHONE.h / 2;
  const ALIGN_TIME = 12, RUB_TIME = 10, BRUSH = 46, PXMM = 5.4;
  const KEY = 'memezip.screenFilm.v1';
  const FONT = 'system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';

  // ---------- 저장 ----------
  let save = { score: 0, bubble: null, muted: false };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
  const showBest = () => {
    $('best').textContent = save.bubble === null ? '최고 기록 없음' : `최고 ${save.score}점 · 최소 기포 ${save.bubble.toFixed(1)}%`;
    $('mute').textContent = save.muted ? '🔇' : '🔊';
    $('mute').setAttribute('aria-pressed', String(save.muted));
  };

  // ---------- 소리 ----------
  let ac = null;
  function audio() {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); }
    if (ac && ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(f0, f1, dur, type, vol, delay) {
    if (save.muted || !audio()) return;
    const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur);
  }
  const sfx = {
    start: () => tone(330, 660, .15, 'triangle'),
    drop: () => { tone(180, 60, .25, 'sine', .3); tone(1200, 400, .08, 'square', .05); },
    pop: () => tone(500 + Math.random() * 500, 1400, .07, 'sine', .14),
    rub: () => tone(700 + Math.random() * 300, 900, .05, 'triangle', .025),
    split: () => tone(300, 150, .12, 'sawtooth', .07),
    tick: () => tone(880, 880, .05, 'square', .05),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .2, 'triangle', .14, i * .1)),
    end: () => [392, 330].forEach((f, i) => tone(f, f, .22, 'triangle', .14, i * .14))
  };

  // ---------- 상태 ----------
  let phase = 'intro', tLeft = 0, clock = 0, last = 0;
  let film, bubbles, startArea, breath, holding, rot, dropAnim, rubUsed, result, doneDelay, tool, rubSound = 0, lastTick = 0;
  const pointers = new Map();
  const keys = new Set();

  function reset() {
    const side = () => (Math.random() < .5 ? -1 : 1);
    film = { x: CX + side() * (40 + Math.random() * 50), y: CY + side() * (40 + Math.random() * 60), a: side() * (7 + Math.random() * 8), sx: 0, sy: 0, sa: 0 };
    bubbles = []; breath = 1; holding = false; rot = 0; clock = 0; rubUsed = 0; result = null; doneDelay = 0;
    tool = { x: CX, y: CY, down: false };
    pointers.clear(); keys.clear();
  }

  function setPhase(p) {
    phase = p;
    const align = p === 'align';
    ['rotL', 'rotR', 'breath', 'drop'].forEach(id => { $(id).disabled = !align; });
    $('intro').hidden = p !== 'intro';
    $('result').hidden = p !== 'result';
  }

  function start() {
    audio(); sfx.start(); reset(); tLeft = ALIGN_TIME; setPhase('align');
  }

  // 떨림: 시간이 지날수록 팔에 힘이 빠짐
  function shake() {
    const tired = 1 + (ALIGN_TIME - tLeft) / ALIGN_TIME * 1.2;
    const k = tired * (holding && breath > 0 ? .18 : 1);
    const t = clock;
    film.sx = (Math.sin(t * 7.3) * 6 + Math.sin(t * 13.1 + 1) * 3.5 + Math.sin(t * 2.1) * 7) * k;
    film.sy = (Math.cos(t * 6.1) * 6 + Math.sin(t * 11.7 + 2) * 3.5 + Math.cos(t * 1.7) * 7) * k;
    film.sa = (Math.sin(t * 5.2) * 1.3 + Math.sin(t * 2.6 + .5) * 1.1) * k;
  }

  function drop() {
    if (phase !== 'align') return;
    film.x += film.sx; film.y += film.sy; film.a += film.sa;
    film.sx = film.sy = film.sa = 0;
    holding = false; rot = 0; pointers.clear(); keys.clear();
    result = { off: Math.hypot(film.x - CX, film.y - CY) / PXMM, angle: Math.abs(film.a) };
    makeBubbles();
    sfx.drop();
    dropAnim = .5; tLeft = RUB_TIME; setPhase('rub');
  }

  const area = () => bubbles.reduce((s, b) => s + b.r * b.r * Math.PI, 0);

  function makeBubbles() {
    const n = Math.min(26, Math.round(7 + result.off * .7 + result.angle * 1.1));
    for (let i = 0; i < n; i++) {
      const r = i < 2 ? 34 + Math.random() * 14 : 13 + Math.random() * 18;
      let x, y, tries = 0;
      do {
        x = PHONE.x + r + 20 + Math.random() * (PHONE.w - 2 * r - 40);
        y = PHONE.y + r + 20 + Math.random() * (PHONE.h - 2 * r - 40);
      } while (++tries < 30 && bubbles.some(b => Math.hypot(b.x - x, b.y - y) < b.r + r + 6));
      bubbles.push({ x, y, r, cool: 0 });
    }
    startArea = area();
  }

  const percent = () => {
    const p = area() / (PHONE.w * PHONE.h) * 100;
    return bubbles.length ? Math.max(.1, Math.round(p * 10) / 10) : 0;
  };

  // 밀대를 (x0,y0)->(x1,y1)로 움직이면 닿은 기포가 따라옴
  function push(x0, y0, x1, y1) {
    const dx = x1 - x0, dy = y1 - y0, dist = Math.hypot(dx, dy);
    if (dist < .5) return;
    const steps = Math.ceil(dist / 16), sx = dx / steps, sy = dy / steps;
    const fast = dist > 90;
    for (let i = 1; i <= steps; i++) {
      const px = x0 + sx * i, py = y0 + sy * i;
      for (let j = bubbles.length - 1; j >= 0; j--) {
        const b = bubbles[j];
        if (Math.hypot(b.x - px, b.y - py) > b.r + BRUSH) continue;
        // 너무 세게 밀면 큰 기포는 둘로 갈라짐
        if (fast && b.r > 26 && b.cool <= 0 && Math.random() < .5) {
          const nr = b.r * .7, ox = -sy / Math.hypot(sx, sy), oy = sx / Math.hypot(sx, sy);
          bubbles.splice(j, 1,
            { x: b.x + ox * nr * 2, y: b.y + oy * nr * 2, r: nr, cool: .5 },
            { x: b.x - ox * nr * 2, y: b.y - oy * nr * 2, r: nr, cool: .5 });
          sfx.split(); continue;
        }
        b.x += sx; b.y += sy;
        if (clock - rubSound > .09) { rubSound = clock; sfx.rub(); }
      }
    }
    popOutside();
  }

  function popOutside() {
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      if (b.x < PHONE.x + 6 || b.x > PHONE.x + PHONE.w - 6 || b.y < PHONE.y + 6 || b.y > PHONE.y + PHONE.h - 6) {
        bubbles.splice(i, 1); sfx.pop();
      }
    }
  }

  function finish() {
    const bubble = percent();
    const time = Math.min(RUB_TIME, rubUsed);
    const score = Math.round(1000 / (1 + bubble * .12 + result.off * .025 + result.angle * .05 + time * .008));
    const title = bubble === 0 && result.off < 2 && result.angle < 1.5 ? '전설의 필름 장인'
      : bubble === 0 ? '기포 0% 달성자'
      : bubble < 1 ? '동네 필름 고수'
      : bubble < 3 ? '"이 정도면 안 보여" 파'
      : bubble < 7 ? '케이스로 가리면 됨 파'
      : '인간 기포 제조기';
    const snap = { film: Object.assign({}, film), bubbles: bubbles.map(b => Object.assign({}, b)) };
    Object.assign(result, { bubble, time, score, title });
    result.drawPhone = (g, x, y, w, h) => {
      g.save();
      const s = Math.min(w / (PHONE.w + 60), h / (PHONE.h + 60));
      g.translate(x + w / 2, y + h / 2); g.scale(s, s); g.translate(-CX, -CY);
      drawPhone(g); drawFilm(g, snap.film, false); drawBubbles(g, snap.bubbles);
      g.restore();
    };
    const isBest = score > save.score;
    save.score = Math.max(save.score, score);
    save.bubble = save.bubble === null ? bubble : Math.min(save.bubble, bubble);
    persist(); showBest();
    const card = window.drawCertificate(result);
    $('cert').src = card.toDataURL('image/png');
    $('save').onclick = () => card.toBlob(blob => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `film-master-${bubble.toFixed(1)}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/png');
    $('summary').textContent = `기포 ${bubble.toFixed(1)}% · ${score}점${isBest ? ' · 신기록!' : ''}`;
    (bubble === 0 ? sfx.win : sfx.end)();
    setPhase('result');
  }

  // ---------- 그리기 ----------
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function drawPhone(g) {
    g.fillStyle = 'rgba(0,0,0,.3)'; rr(g, PHONE.x - 8, PHONE.y - 8, PHONE.w + 36, PHONE.h + 40, 56); g.fill();
    g.fillStyle = '#10131a'; rr(g, PHONE.x - 16, PHONE.y - 16, PHONE.w + 32, PHONE.h + 32, 58); g.fill();
    const sc = g.createLinearGradient(PHONE.x, PHONE.y, PHONE.x + PHONE.w, PHONE.y + PHONE.h);
    sc.addColorStop(0, '#24365c'); sc.addColorStop(1, '#3b2450');
    g.fillStyle = sc; rr(g, PHONE.x, PHONE.y, PHONE.w, PHONE.h, 42); g.fill();
    g.fillStyle = '#05060a'; rr(g, CX - 46, PHONE.y + 18, 92, 26, 13); g.fill();
    g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.55)';
    g.font = `200 92px ${FONT}`; g.fillText('3:14', CX, PHONE.y + 190);
    g.font = `600 24px ${FONT}`; g.fillText('방금 산 새 폰', CX, PHONE.y + 232);
  }

  // 필름은 화면과 같은 크기
  function drawFilm(g, f, held) {
    g.save();
    g.translate(f.x + f.sx, f.y + f.sy); g.rotate((f.a + f.sa) * Math.PI / 180);
    const x = -PHONE.w / 2, y = -PHONE.h / 2;
    if (held) { g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 30; g.shadowOffsetY = 24; }
    g.fillStyle = held ? 'rgba(180,230,255,.20)' : 'rgba(180,230,255,.08)';
    rr(g, x, y, PHONE.w, PHONE.h, 42); g.fill();
    g.shadowColor = 'transparent';
    g.lineWidth = held ? 5 : 3; g.strokeStyle = 'rgba(190,240,255,.9)'; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.10)';
    g.beginPath(); g.moveTo(x + 40, y + PHONE.h * .55); g.lineTo(x + PHONE.w - 40, y + 130); g.lineTo(x + PHONE.w - 40, y + 220); g.lineTo(x + 40, y + PHONE.h * .66); g.fill();
    if (held) { // 떨리는 손가락
      g.fillStyle = '#f1b892'; g.strokeStyle = '#c98a66'; g.lineWidth = 3;
      [[x - 70, 20, 0], [x + PHONE.w - 16, -10, 1]].forEach(p => {
        rr(g, p[0], p[1], 86, 62, 31); g.fill(); g.stroke();
        g.fillStyle = '#f8d3bb'; rr(g, p[2] ? p[0] + 6 : p[0] + 46, p[1] + 10, 34, 42, 16); g.fill(); g.fillStyle = '#f1b892';
      });
    }
    g.restore();
  }

  function drawBubbles(g, list) {
    for (const b of list) {
      g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7);
      g.fillStyle = 'rgba(220,245,255,.28)'; g.fill();
      g.lineWidth = 3.5; g.strokeStyle = 'rgba(235,250,255,.95)'; g.stroke();
      g.beginPath(); g.arc(b.x - b.r * .3, b.y - b.r * .3, b.r * .28, 0, 7);
      g.fillStyle = 'rgba(255,255,255,.9)'; g.fill();
    }
  }

  function pill(text, y, color) {
    ctx.font = `800 30px ${FONT}`; ctx.textAlign = 'center';
    const w = ctx.measureText(text).width + 44;
    ctx.fillStyle = 'rgba(12,16,26,.85)'; rr(ctx, W / 2 - w / 2, y - 36, w, 52, 26); ctx.fill();
    ctx.fillStyle = color || '#fff'; ctx.fillText(text, W / 2, y);
  }

  function render() {
    ctx.fillStyle = '#8a6444'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0,0,0,.07)';
    for (let y = 30; y < H; y += 74) ctx.fillRect(0, y, W, 5);
    drawPhone(ctx);
    if (!film) return;
    if (phase === 'align') {
      drawFilm(ctx, film, true);
      pill(`각도 맞추고 내려놓기 ${Math.ceil(tLeft)}초`, 52, tLeft < 4 ? '#ff8a7a' : '#fff');
      ctx.fillStyle = '#0c101a'; rr(ctx, 210, 940, 300, 22, 11); ctx.fill();
      if (breath > 0) { ctx.fillStyle = '#4fd1b5'; rr(ctx, 210, 940, Math.max(22, 300 * breath), 22, 11); ctx.fill(); }
      ctx.font = `700 22px ${FONT}`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText('숨', 184, 959);
    } else {
      const f = Object.assign({}, film);
      drawFilm(ctx, f, false);
      if (dropAnim > 0) {
        ctx.fillStyle = `rgba(255,255,255,${dropAnim})`; rr(ctx, PHONE.x, PHONE.y, PHONE.w, PHONE.h, 42); ctx.fill();
      }
      drawBubbles(ctx, bubbles);
      if (tool.down) {
        ctx.beginPath(); ctx.arc(tool.x, tool.y, BRUSH, 0, 7);
        ctx.fillStyle = 'rgba(255,213,74,.35)'; ctx.fill(); ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 4; ctx.stroke();
      }
      pill(`밖으로 밀어! ${tLeft.toFixed(1)}초 · 기포 ${percent().toFixed(1)}%`, 52, tLeft < 3 ? '#ff8a7a' : '#fff');
      pill(`위치 ${result.off.toFixed(1)}mm · 각도 ${result.angle.toFixed(1)}° 어긋남`, 960);
    }
  }

  // ---------- 루프 ----------
  function update(dt) {
    clock += dt;
    if (phase === 'align') {
      tLeft -= dt;
      const kx = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
      const ky = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0);
      const kr = rot + (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0);
      film.x = clamp(film.x + kx * 130 * dt, 100, W - 100);
      film.y = clamp(film.y + ky * 130 * dt, 300, H - 300);
      film.a = clamp(film.a + kr * 11 * dt, -30, 30);
      if (holding && breath > 0) breath = Math.max(0, breath - dt / 3);
      shake();
      const s = Math.ceil(tLeft);
      if (s <= 3 && s !== lastTick && s > 0) { lastTick = s; sfx.tick(); }
      if (tLeft <= 0) drop();
    } else if (phase === 'rub') {
      dropAnim = Math.max(0, dropAnim - dt * 1.6);
      bubbles.forEach(b => { b.cool -= dt; });
      const kx = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
      const ky = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0);
      if (!pointers.size) {
        const nx = clamp(tool.x + kx * 420 * dt, PHONE.x - 30, PHONE.x + PHONE.w + 30);
        const ny = clamp(tool.y + ky * 420 * dt, PHONE.y - 30, PHONE.y + PHONE.h + 30);
        if (keys.has('Space')) push(tool.x, tool.y, nx, ny);
        tool.x = nx; tool.y = ny;
        tool.down = keys.has('Space') || !!(kx || ky);
      }
      popOutside();
      if (!bubbles.length) {
        doneDelay += dt;
        if (doneDelay > .5) finish();
      } else {
        tLeft = Math.max(0, tLeft - dt); rubUsed += dt;
        if (tLeft <= 0) finish();
      }
    }
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0);
    last = now;
    update(dt); render();
    requestAnimationFrame(frame);
  }

  // ---------- 입력 ----------
  const pos = e => {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  };
  cv.addEventListener('pointerdown', e => {
    if (phase !== 'align' && phase !== 'rub') return;
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    const p = pos(e); pointers.set(e.pointerId, p);
    if (phase === 'rub') Object.assign(tool, p, { down: true });
  });
  cv.addEventListener('pointermove', e => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const p = pos(e); pointers.set(e.pointerId, p);
    if (phase === 'align') { // 손가락이 가리지 않게 상대 이동
      film.x = clamp(film.x + (p.x - prev.x) * .8, 100, W - 100);
      film.y = clamp(film.y + (p.y - prev.y) * .8, 300, H - 300);
    } else if (phase === 'rub') {
      push(prev.x, prev.y, p.x, p.y);
      Object.assign(tool, p, { down: true });
    }
  });
  const up = e => { pointers.delete(e.pointerId); if (!pointers.size && tool) tool.down = false; };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => {
    if (phase !== 'align') return;
    e.preventDefault();
    film.a = clamp(film.a + Math.sign(e.deltaY) * .8, -30, 30);
  }, { passive: false });

  function hold(id, on, off) {
    const el = $(id);
    el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (err) {} el.classList.add('on'); on(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => el.addEventListener(n, () => { el.classList.remove('on'); off(); }));
  }
  hold('rotL', () => { rot = -1; }, () => { rot = 0; });
  hold('rotR', () => { rot = 1; }, () => { rot = 0; });
  hold('breath', () => { holding = true; }, () => { holding = false; });
  $('drop').addEventListener('click', drop);

  const GAME_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyQ', 'KeyE', 'Space', 'ShiftLeft', 'ShiftRight'];
  addEventListener('keydown', e => {
    if (e.code === 'KeyM' && !e.repeat) { $('mute').click(); return; }
    if (phase === 'intro' || phase === 'result') return; // 버튼의 기본 Enter/Space 사용
    if (!GAME_KEYS.includes(e.code)) return;
    e.preventDefault();
    if (phase === 'align') {
      if (e.code === 'Space') { if (!e.repeat) drop(); return; }
      if (e.code.startsWith('Shift')) holding = true;
    }
    keys.add(e.code);
  });
  addEventListener('keyup', e => {
    keys.delete(e.code);
    if (e.code.startsWith('Shift')) holding = false;
    if (e.code === 'Space' && phase === 'rub') e.preventDefault();
  });
  addEventListener('blur', () => { keys.clear(); pointers.clear(); holding = false; rot = 0; });

  $('mute').addEventListener('click', () => { save.muted = !save.muted; persist(); showBest(); $('mute').blur(); if (!save.muted) sfx.tick(); });
  $('start').addEventListener('click', () => { $('start').blur(); start(); });
  $('retry').addEventListener('click', () => { $('retry').blur(); start(); });

  function fit() {
    const s = $('stage'), k = Math.min(s.clientWidth / W, s.clientHeight / H);
    cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px';
  }
  addEventListener('resize', fit);

  showBest(); setPhase('intro'); fit();
  requestAnimationFrame(frame);
})();
