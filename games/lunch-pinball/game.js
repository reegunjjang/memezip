(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('game'), ctx = cv.getContext('2d'), stage = $('stage');
  var FONT = Card.FONT, MENUS = Card.MENUS, BALLS = 3, KEY = 'memezip.lunchPinball.';

  function load(k, d) { try { var v = localStorage.getItem(KEY + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) {} }

  var best = Number(load('best', 0)) || 0, muted = !!load('muted', false), plays = Number(load('plays', 0)) || 0;
  var S, pops = [], sparks = [], aim = 0.35, aiming = false, acc = 0, last = 0, scale = 1, blob = null, shownUrl = null, timer = 0;

  // ---- 소리 (Web Audio 합성) ----
  var ac = null;
  function unlock() {
    if (!ac) { var A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); }
    if (ac && ac.state === 'suspended') ac.resume();
  }
  function tone(f, dur, type, vol, to, delay) {
    if (muted || !ac) return;
    var t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol || 0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur);
  }
  function fanfare(notes) { notes.forEach(function (f, i) { tone(f, 0.18, 'triangle', 0.12, 0, i * 0.09); }); }

  function hud() {
    $('score').textContent = S.total.toLocaleString('ko-KR');
    $('best').textContent = best.toLocaleString('ko-KR');
    $('balls').textContent = '●●●'.slice(0, S.left) + '○○○'.slice(0, BALLS - S.left);
    $('mute').textContent = muted ? '소리 끔' : '소리 켬';
    $('mute').setAttribute('aria-pressed', String(muted));
  }

  function reset() {
    clearTimeout(timer);
    var order = [0, 1, 2, 3, 4, 5, 6], i;
    for (i = 6; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
    S = { pegs: P.makePegs(Math.random), order: order, ball: null, left: BALLS, total: 0, pts: 0, combo: 0, maxCombo: 0, lastHit: -9, gold: 0, fever: false, results: [], over: false };
    pops = []; sparks = []; blob = null;
    $('result').hidden = true;
    hud();
  }

  function fire() {
    if (!S || S.ball || S.left <= 0 || S.over || !$('result').hidden) return;
    S.ball = P.makeBall(aim, Math.random);
    S.left--; S.pts = 0; S.combo = 0; S.lastHit = -9;
    S.pegs.forEach(function (p) { p.lit = 0; });
    tone(180, 0.18, 'square', 0.08, 520);
    hud();
  }

  function pop(x, y, text, color, size) { pops.push({ x: x, y: y, text: text, color: color, size: size || 14, life: 1 }); }
  function burst(x, y, color, n) {
    for (var i = 0; i < n; i++) sparks.push({ x: x, y: y, vx: (Math.random() - 0.5) * 180, vy: (Math.random() - 0.7) * 180, life: 0.5, color: color });
  }

  function onHit(kind, o) {
    var b = S.ball;
    if (o.lit && b.t - o.lit < 0.25) return;
    o.lit = b.t;
    S.combo = b.t - S.lastHit < 0.9 ? S.combo + 1 : 1; S.lastHit = b.t;
    S.maxCombo = Math.max(S.maxCombo, S.combo);
    var add = 10 * Math.min(S.combo, 20) * (kind === 'bumper' ? 3 : 1);
    if (kind === 'bumper') { tone(150, 0.14, 'square', 0.1, 90); burst(o.x, o.y, '#ff6b8a', 8); pop(o.x, o.y - 24, '+' + add, '#ff9db0', 16); }
    else tone(330 * Math.pow(2, Math.min(S.combo, 18) / 12), 0.08, 'sine', 0.09);
    if (o.gold) {
      o.gold = false; S.gold++; add += 300;
      burst(o.x, o.y, '#ffcf3f', 16); pop(o.x, o.y - 14, '법카 +300', '#ffcf3f', 17); fanfare([880, 1175]);
      if (S.gold === 4 && !S.fever) { S.fever = true; pop(180, 220, '칼퇴 피버! 점수 2배', '#6ff', 26); fanfare([523, 659, 784, 1047]); }
    }
    S.pts += add;
    if (S.combo % 5 === 0) pop(b.x, b.y - 16, S.combo + ' 콤보!', '#fff', 19);
  }

  function land() {
    var b = S.ball, slot = b.slot, mult = P.SLOT_MULT[slot] * (S.fever ? 2 : 1), gain = S.pts * mult, menu = S.order[slot];
    S.ball = null;
    S.total += gain;
    S.results.push({ gain: gain, menu: menu });
    var x = Math.max(80, Math.min(280, (slot + 0.5) * P.SLOT_W));
    pop(x, 490, MENUS[menu].short + ' ' + S.pts + ' ×' + mult, '#ffcf3f', 19);
    burst((slot + 0.5) * P.SLOT_W, 550, '#ffcf3f', 20);
    fanfare([523, 659, mult >= 5 ? 1047 : 784]);
    hud();
    if (S.left === 0) { S.over = true; timer = setTimeout(finish, 900); }
  }

  function finish() {
    var top = S.results.reduce(function (a, r) { return r.gain > a.gain ? r : a; });
    var isNew = S.total > best;
    if (isNew) { best = S.total; save('best', best); }
    plays++; save('plays', plays); save('lastMenu', MENUS[top.menu].full);
    var d = new Date();
    var card = Card.card({ menu: top.menu, total: S.total, combo: S.maxCombo, best: best, isNew: isNew,
      date: d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate(), serial: ('000' + plays).slice(-4) });
    $('rTitle').textContent = '오늘 점심: ' + MENUS[top.menu].full;
    $('rSub').textContent = (isNew ? '신기록! ' : '') + S.total.toLocaleString('ko-KR') + '점 · ' + Card.grade(S.total) + '';
    card.toBlob(function (bl) {
      blob = bl;
      if (shownUrl) URL.revokeObjectURL(shownUrl);
      shownUrl = URL.createObjectURL(bl);
      $('card').src = shownUrl;
      $('result').hidden = false;
      $('save').focus();
    }, 'image/png');
    hud();
  }

  // ---- 입력 ----
  function aimAt(e) {
    var r = cv.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width * P.W, y = (e.clientY - r.top) / r.height * P.H;
    aim = Math.max(-P.MAX_A, Math.min(P.MAX_A, Math.atan2(x - P.LAUNCH.x, Math.max(20, y - P.LAUNCH.y))));
  }
  cv.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    e.preventDefault(); unlock(); aiming = true; aimAt(e);
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  });
  cv.addEventListener('pointermove', function (e) { if (aiming || e.pointerType === 'mouse') aimAt(e); });
  cv.addEventListener('pointerup', function (e) { if (!aiming) return; aiming = false; aimAt(e); fire(); });
  cv.addEventListener('pointercancel', function () { aiming = false; });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  function toggleMute() { muted = !muted; save('muted', muted); unlock(); hud(); tone(660, 0.1); }
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyM') { toggleMute(); return; }
    if (e.code === 'KeyR') { reset(); return; }
    if (!$('result').hidden) return;
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { e.preventDefault(); aim = Math.max(-P.MAX_A, Math.min(P.MAX_A, aim + (e.code === 'ArrowLeft' ? -0.07 : 0.07))); }
    else if ((e.code === 'Space' || e.code === 'Enter') && e.target.tagName !== 'BUTTON') { e.preventDefault(); unlock(); if (!e.repeat) fire(); }
  });
  $('mute').addEventListener('click', function () { toggleMute(); this.blur(); });
  $('again').addEventListener('click', function () { reset(); cv.focus(); });
  $('save').addEventListener('click', function () {
    if (!blob) return;
    var a = document.createElement('a'), u = URL.createObjectURL(blob);
    a.href = u; a.download = 'lunch-ticket.png'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
  });

  // ---- 그리기 ----
  function resize() {
    var w = stage.clientWidth, h = stage.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var s = Math.max(0.1, Math.min(w / P.W, h / P.H));
    cv.style.width = P.W * s + 'px'; cv.style.height = P.H * s + 'px';
    cv.width = Math.round(P.W * s * dpr); cv.height = Math.round(P.H * s * dpr);
    scale = cv.width / P.W;
  }
  window.addEventListener('resize', resize);

  function text(t, x, y, size, color) {
    ctx.font = '900 ' + size + 'px ' + FONT; ctx.textAlign = 'center';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,10,40,.85)'; ctx.strokeText(t, x, y);
    ctx.fillStyle = color; ctx.fillText(t, x, y);
  }

  function draw() {
    var i;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = S.fever ? '#3a1d5c' : '#2b1d4a'; ctx.fillRect(0, 0, P.W, P.H);
    text('오늘 점심은 구슬이 정한다', 180, 92, 17, '#b9a8e6');
    text('황금 법카 못 ' + S.gold + '/4' + (S.fever ? ' · 피버 ×2' : ''), 180, 17, 11, S.fever ? '#6ff' : '#ffcf3f');

    for (i = 0; i < S.pegs.length; i++) {
      var p = S.pegs[i], on = S.ball && p.lit && S.ball.t - p.lit < 0.2;
      if (p.gold) Card.ell(ctx, p.x, p.y, 9, 9, 'rgba(255,207,63,.3)');
      Card.ell(ctx, p.x, p.y, P.PEG + (on ? 2 : 0), P.PEG + (on ? 2 : 0), on ? '#6ff' : p.gold ? '#ffcf3f' : '#d9d0f5');
    }
    for (i = 0; i < P.BUMPERS.length; i++) {
      var u = P.BUMPERS[i], hot = S.ball && u.lit && S.ball.t - u.lit < 0.18;
      Card.ell(ctx, u.x, u.y, u.r + (hot ? 3 : 0), u.r + (hot ? 3 : 0), '#ff5c7c');
      Card.ell(ctx, u.x, u.y, u.r - 5, u.r - 5, hot ? '#fff' : '#ffd9e0');
      ctx.fillStyle = '#8a1230'; ctx.font = '900 10px ' + FONT; ctx.textAlign = 'center'; ctx.fillText(['회의', '보고', '야근'][i], u.x, u.y + 4);
    }
    // 메뉴 슬롯
    for (i = 0; i < 7; i++) {
      var x = i * P.SLOT_W, m = P.SLOT_MULT[i] * (S.fever ? 2 : 1), menu = MENUS[S.order[i]];
      ctx.fillStyle = P.SLOT_MULT[i] === 5 ? '#b5821c' : P.SLOT_MULT[i] === 3 ? '#8a3566' : P.SLOT_MULT[i] === 2 ? '#43337a' : '#352760';
      ctx.fillRect(x + 1, P.SLOT_TOP + 2, P.SLOT_W - 2, P.H - P.SLOT_TOP);
      Card.icon(ctx, menu, x + P.SLOT_W / 2, P.SLOT_TOP + 24, 36);
      text(menu.short, x + P.SLOT_W / 2, P.SLOT_TOP + 53, menu.short.length > 3 ? 11 : 13, '#fff');
      text('×' + m, x + P.SLOT_W / 2, P.SLOT_TOP + 67, 12, '#ffcf3f');
      if (i) { ctx.fillStyle = '#d9d0f5'; ctx.fillRect(x - 1.5, P.SLOT_TOP, 3, P.H - P.SLOT_TOP); }
    }
    // 발사대와 조준선
    var L = P.LAUNCH, dx = Math.sin(aim), dy = Math.cos(aim);
    if (!S.ball && S.left > 0) {
      for (i = 1; i <= 8; i++) {
        var t = i * 0.032;
        Card.ell(ctx, L.x + dx * P.SPEED * t, L.y + dy * P.SPEED * t + P.G * t * t / 2, 3.2 - i * 0.25, 3.2 - i * 0.25, 'rgba(255,255,255,' + (1 - i * 0.09) + ')');
      }
      Card.ell(ctx, L.x, L.y, P.R, P.R, '#ffcf3f');
      text(S.left === BALLS ? '끌어서 겨누고 놓기!' : '남은 구슬 ' + S.left + '개, 다시 발사!', 180, 470 + 30, 16, '#fff');
    }
    Card.ell(ctx, L.x, L.y - 14, 16, 8, '#6a56a8');
    if (S.ball) {
      Card.ell(ctx, S.ball.x, S.ball.y, P.R, P.R, '#ffcf3f'); Card.ell(ctx, S.ball.x - 2.5, S.ball.y - 2.5, 2.6, 2.6, '#fff');
      text('구슬 점수 ' + S.pts + (S.combo > 1 ? ' · ' + S.combo + '콤보' : ''), 180, 68, 13, '#fff');
    }
    sparks.forEach(function (s) { ctx.globalAlpha = Math.max(0, s.life * 2); Card.ell(ctx, s.x, s.y, 2.5, 2.5, s.color); });
    pops.forEach(function (q) { ctx.globalAlpha = Math.min(1, q.life * 2); text(q.text, q.x, q.y - (1 - q.life) * 30, q.size, q.color); });
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    var dt = Math.min(0.25, (now - last) / 1000 || 0); last = now;
    if (S.ball) {
      acc += dt;
      while (S.ball && acc >= 1 / 240) {
        acc -= 1 / 240;
        if (P.step(S.ball, S.pegs, 1 / 240, Math.random, onHit)) land();
      }
    } else acc = 0;
    sparks = sparks.filter(function (s) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 400 * dt; return s.life > 0; });
    pops = pops.filter(function (q) { q.life -= dt * 0.8; return q.life > 0; });
    draw();
    requestAnimationFrame(frame);
  }

  reset(); resize(); requestAnimationFrame(frame);
})();
