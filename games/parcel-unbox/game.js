'use strict';
(() => {
  const W = 600, H = 760, TOP = 70, BOTTOM = 610;
  const $ = id => document.getElementById(id);
  const cv = $('game'), ctx = cv.getContext('2d');
  let state = 'intro', level = 1, score = 0, accSum = 0, best = 0;
  let path = [], items = [], tape = 0, limit = 0, left = 0;
  let trail = [], prog = 0, tip, down = false, started = false, onCount = 0, allCount = 0, wasOff = false;
  let last = 0, flash = '', flashT = 0, broken = -1, speedSound = 0, parts = [], certURL = '', certBlob = null;
  let kbDown = false; const keys = {};
  try { best = Number(localStorage.getItem('parcelUnbox.best')) || 0; } catch (e) {}
  $('best').textContent = best;

  function dist(x, y) {
    let m = 1e9, mi = 0;
    for (let i = 0; i < path.length; i++) { const d = (path[i].x - x) ** 2 + (path[i].y - y) ** 2; if (d < m) { m = d; mi = i; } }
    return [Math.sqrt(m), mi];
  }
  function makeBox(n) {
    const hard = Math.min(n - 1, 10);
    const a1 = n === 1 ? 28 : 40 + hard * 9, a2 = n < 3 ? 0 : Math.min(8 + hard * 4, 40);
    const f1 = .8 + Math.random() * .5 + hard * .09, f2 = 2.4 + Math.random();
    const p1 = Math.random() * 6.28, p2 = Math.random() * 6.28;
    path = [];
    for (let y = TOP; y <= BOTTOM; y += 3) {
      const t = (y - TOP) / (BOTTOM - TOP);
      path.push({ x: W / 2 + a1 * Math.sin(t * f1 * 6.28 + p1) + a2 * Math.sin(t * f2 * 6.28 + p2), y });
    }
    tape = Math.max(19, 34 - hard * 2);       // 테이프 반폭
    const gap = Math.max(5, 34 - hard * 4);   // 테이프 끝과 내용물 사이 여유
    limit = Math.max(3.5, 8 - hard * .5);
    items = [];
    const count = Math.min(3 + n, 9);
    for (let i = 0; i < count; i++) {
      for (let tries = 0; tries < 80; tries++) {
        const r = 36 + Math.random() * 14;
        const y = TOP + 70 + (BOTTOM - TOP - 100) * ((i + Math.random() * .8) / count);
        const side = (i + n) % 2 ? 1 : -1;
        const px = path[Math.round((y - TOP) / 3)].x;
        const x = px + side * (r + tape + gap + Math.random() * 26);
        if (x - r < 30 || x + r > W - 30) continue;
        if (dist(x, y)[0] < r + tape + gap) continue;
        if (items.some(o => Math.hypot(o.x - x, o.y - y) < o.r + r + 4)) continue;
        items.push({ x, y, r, type: Art.ITEMS[Math.floor(Math.random() * 4)] });
        break;
      }
    }
    trail = []; prog = 0; tip = { x: path[0].x, y: path[0].y }; down = false; kbDown = false;
    started = false; onCount = 0; allCount = 0; wasOff = false; left = limit; broken = -1; parts = [];
    $('boxNo').textContent = n;
    $('time').style.transform = 'scaleX(1)'; $('time').style.background = '#7ee081';
  }
  const hint = t => { $('hint').textContent = t; };

  function start() {
    Sfx.init(); level = 1; score = 0; accSum = 0; $('score').textContent = 0;
    $('intro').hidden = true; $('over').hidden = true; state = 'play'; flashT = 0;
    makeBox(1); hint('동그란 칼끝 ● 에서 테이프를 따라 아래로!');
    document.activeElement && document.activeElement.blur();
  }
  // 칼 내리기: 칼끝(마지막 지점) 근처에서만 가능
  function press(x, y) {
    if (state !== 'play') return false;
    const p = path[prog];
    if (Math.hypot(x - tip.x, y - tip.y) > 60) {
      // 옆으로 샜다면 마지막으로 제대로 뜯은 곳에서 다시 댈 수 있다
      if (Math.hypot(x - p.x, y - p.y) > 60) { hint('칼끝 ● 또는 덜 뜯긴 곳에서 이어서 그어 주세요'); return false; }
      tip = { x: p.x, y: p.y };
    }
    down = true; started = true; trail.push({ x: tip.x, y: tip.y, gap: true });
    hint('좋아요, 끝까지!');
    move(x, y);
    return true;
  }
  function release() { down = false; kbDown = false; Sfx.cut(0); }
  function move(x, y) {
    if (!down || state !== 'play') return;
    const from = { x: tip.x, y: tip.y }, len = Math.hypot(x - from.x, y - from.y);
    const steps = Math.max(1, Math.ceil(len / 3));
    for (let s = 1; s <= steps; s++) {
      const qx = from.x + (x - from.x) * s / steps, qy = from.y + (y - from.y) * s / steps;
      tip = { x: qx, y: qy };
      if (len < .5) return;
      trail.push({ x: qx, y: qy });
      const hit = items.findIndex(o => Math.hypot(o.x - qx, o.y - qy) < o.r - 3);
      if (hit >= 0) return smash(hit);
      const [d, i] = dist(qx, qy);
      const w = (len / steps);
      allCount += w;
      if (d <= tape) { onCount += w; wasOff = false; }
      else if (!wasOff) { wasOff = true; Sfx.scratch(); say('삐끗!'); navigator.vibrate && navigator.userActivation?.hasBeenActive && navigator.vibrate(20); }
      // 건너뛰기 방지: 바로 다음 구간만 진행으로 인정
      if (d <= tape + 26 && i > prog && i - prog <= 16) prog = i;
      if (prog >= path.length - 3) return finish();
    }
    speedSound = Math.min(.7, len / 40);
  }
  function say(t) { flash = t; flashT = .8; }

  function finish() {
    release(); state = 'clear';
    const acc = allCount ? onCount / allCount : 0;
    const gain = Math.round(acc ** 3 * 100 + Math.max(0, left / limit) * 80 * acc);
    score += gain; accSum += acc;
    $('score').textContent = score; saveBest();
    say(`+${gain}  정확도 ${Math.round(acc * 100)}%`); flashT = 1.2;
    Sfx.success(); hint(`${level}번째 상자 무사 개봉!`);
    setTimeout(() => { if (state !== 'clear') return; level++; state = 'play'; makeBox(level); hint('다음 상자! 칼끝 ● 에서 시작'); }, 1200);
  }
  function smash(i) {
    release(); state = 'smash'; broken = i; Sfx.smash();
    const o = items[i];
    for (let k = 0; k < 36; k++) { const a = Math.random() * 6.28, v = 80 + Math.random() * 260; parts.push({ x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, s: 3 + Math.random() * 8 }); }
    say('와장창!'); flashT = 1.2;
    setTimeout(() => gameOver('와장창!', `${o.type.name}에 칼자국이 났습니다`), 1100);
  }
  function timeUp() {
    release(); state = 'smash'; Sfx.timeout(); say('시간 초과!'); flashT = 1.2;
    setTimeout(() => gameOver('시간 초과!', '성격 급한 동거인이 상자를 뜯어버렸습니다'), 900);
  }
  function saveBest() {
    if (score <= best) return;
    best = score; $('best').textContent = best;
    try { localStorage.setItem('parcelUnbox.best', String(best)); } catch (e) {}
  }
  function gameOver(title, why) {
    state = 'over'; saveBest(); flashT = 0;
    const boxes = level - 1;
    draw();
    const snap = document.createElement('canvas'); snap.width = W; snap.height = H;
    snap.getContext('2d').drawImage(cv, 0, 0);
    const d = new Date();
    const card = Card.draw({ score, boxes, accuracy: boxes ? Math.round(accSum / boxes * 100) : 0, snapshot: snap, date: `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}` });
    certURL = card.toDataURL('image/png');
    certBlob = null; card.toBlob(b => { certBlob = b; }, 'image/png');
    $('cert').src = certURL;
    $('overTitle').textContent = title;
    $('overText').textContent = `${why} · ${boxes}박스 ${score}점` + (score && score >= best ? ' · 최고 기록!' : '');
    $('over').hidden = false; hint('');
  }
  $('save').onclick = () => {
    const a = document.createElement('a');
    const url = certBlob ? URL.createObjectURL(certBlob) : certURL;
    a.href = url; a.download = `unboxing-certificate-${score}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    if (certBlob) setTimeout(() => URL.revokeObjectURL(url), 30000);
    hint('저장이 안 되면 인증서 그림을 길게 눌러 저장하세요');
  };
  $('start').onclick = start; $('retry').onclick = start;
  const paintMute = () => { $('mute').textContent = Sfx.muted ? '🔇' : '🔊'; $('mute').setAttribute('aria-pressed', Sfx.muted); };
  $('mute').onclick = e => { Sfx.init(); Sfx.toggle(); paintMute(); e.currentTarget.blur(); };
  paintMute();

  const point = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  let pid = null;
  cv.addEventListener('pointerdown', e => {
    if (pid !== null) return;
    e.preventDefault(); Sfx.init();
    if (press(...point(e))) { pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (err) {} }
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId !== pid) return;
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    (list.length ? list : [e]).forEach(ev => move(...point(ev)));
  });
  const end = e => { if (e.pointerId !== pid) return; pid = null; release(); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('contextmenu', e => e.preventDefault());

  const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
  addEventListener('keydown', e => {
    if (DIRS[e.code]) { keys[e.code] = true; e.preventDefault(); return; }
    if (e.target.tagName === 'BUTTON') return;
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault(); if (e.repeat) return;
      Sfx.init();
      if (state === 'intro' || state === 'over') start();
      else if (kbDown) { release(); hint('칼을 뗐어요. 스페이스로 다시 내리기'); }
      else if (press(tip.x, tip.y)) kbDown = true;
    }
    if (e.code === 'KeyM') { Sfx.init(); Sfx.toggle(); paintMute(); }
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; pid = null; release(); });

  function draw() {
    Art.box(ctx, W, H, level);
    if (!path.length) return;
    // 테이프
    const line = () => { ctx.beginPath(); path.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    line(); ctx.strokeStyle = 'rgba(122,88,44,.55)'; ctx.lineWidth = tape * 2 + 4; ctx.stroke();
    line(); ctx.strokeStyle = '#f0d79a'; ctx.lineWidth = tape * 2; ctx.stroke();
    line(); ctx.setLineDash([10, 12]); ctx.strokeStyle = '#8a6030'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
    items.forEach((o, i) => Art.item(ctx, o.type.id, o.x, o.y, o.r, i === broken));
    // 뜯긴 구간과, 옆으로 샜을 때 돌아올 지점
    if (prog > 0) { ctx.beginPath(); path.slice(0, prog + 1).forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 12; ctx.stroke(); }
    const back = path[prog];
    if (state === 'play' && started && Math.hypot(back.x - tip.x, back.y - tip.y) > tape + 26) {
      ctx.beginPath(); ctx.arc(back.x, back.y, 22, 0, 7); ctx.strokeStyle = '#1668d9'; ctx.lineWidth = 6; ctx.stroke();
      ctx.textAlign = 'center'; ctx.font = 'bold 20px sans-serif'; ctx.fillStyle = '#0b3f8c'; ctx.fillText('여기부터!', back.x, back.y - 30);
    }
    // 칼자국
    ctx.beginPath(); trail.forEach(p => p.gap ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.strokeStyle = '#3b2410'; ctx.lineWidth = 5; ctx.stroke();
    const end2 = path[path.length - 1];
    ctx.textAlign = 'center'; ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#2b2118'; ctx.fillText('🏁 끝', end2.x, end2.y + 34);
    if (state === 'play') {
      if (!down) {
        const k = 1 + Math.sin(performance.now() / 160) * .18;
        ctx.beginPath(); ctx.arc(tip.x, tip.y, 24 * k, 0, 7); ctx.strokeStyle = '#d93a2b'; ctx.lineWidth = 4; ctx.stroke();
        ctx.beginPath(); ctx.arc(tip.x, tip.y, 9, 0, 7); ctx.fillStyle = '#d93a2b'; ctx.fill();
      }
      // 커터칼
      ctx.save(); ctx.translate(tip.x, tip.y); ctx.rotate(-.7);
      ctx.fillStyle = '#e8eef2'; ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(34, -9); ctx.lineTo(34, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffc233'; ctx.fillRect(34, -13, 62, 22); ctx.strokeRect(34, -13, 62, 22);
      ctx.restore();
    }
    parts.forEach(p => { ctx.fillStyle = '#e9fbff'; ctx.fillRect(p.x, p.y, p.s, p.s); });
    if (flashT > 0) {
      ctx.font = '900 46px sans-serif'; ctx.lineWidth = 9; ctx.strokeStyle = '#2b2118';
      ctx.strokeText(flash, W / 2, 46); ctx.fillStyle = '#fff'; ctx.fillText(flash, W / 2, 46);
    }
  }
  function loop(now) {
    const real = Math.min(.6, (now - last) / 1000 || 0), dt = Math.min(.1, real); last = now;
    if (state === 'play') {
      if (kbDown) {
        let dx = 0, dy = 0;
        for (const k in DIRS) if (keys[k]) { dx += DIRS[k][0]; dy += DIRS[k][1]; }
        const n = Math.hypot(dx, dy);
        if (n) move(Math.max(0, Math.min(W, tip.x + dx / n * 170 * dt)), Math.max(0, Math.min(H, tip.y + dy / n * 170 * dt)));
      }
      if (started && state === 'play') {
        left -= real; // 느린 기기에서도 제한 시간은 실제 시간 기준
        $('time').style.transform = `scaleX(${Math.max(0, left / limit)})`;
        if (left < limit * .3) $('time').style.background = '#ff6b4a';
        if (left <= 0) timeUp();
      }
    }
    speedSound *= .8; Sfx.cut(down ? speedSound : 0);
    flashT -= dt;
    parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; });
    if (state !== 'over') draw();
    requestAnimationFrame(loop);
  }
  makeBox(1); requestAnimationFrame(loop);
})();
