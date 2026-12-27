/* 게임 진행: 각도(탭) → 호흡(꾹 누르다 떼기) → 바람(탭) → 발사, 3발 */
(function () {
  'use strict';
  var SHOTS = 3, KEY = 'wmseed.record';
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('game'), c = cv.getContext('2d'), btn = $('action');
  var W = 0, H = 0, phase, t0 = 0, shots, flight, lockAt = 0, holding = false;
  var st = { angle: 40, puff: 0, cough: false, aim: false, wind: null, target: 14, seed: null, trail: [], marks: [], spin: 0, peek: null };
  var eff = 0, breathLabel = '', windBase = 0, windPhase = 0;
  var record = { best: 0, score: 0, plays: 0 };
  try { var saved = JSON.parse(localStorage.getItem(KEY)); if (saved && isFinite(saved.best) && isFinite(saved.score)) record = saved; } catch (e) {}

  function resize() {
    var r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function hud() {
    var total = shots.reduce(function (a, s) { return a + s.score; }, 0);
    $('shotInfo').textContent = Math.min(SHOTS, shots.length + 1) + ' / ' + SHOTS + '발';
    $('scoreInfo').textContent = total + '점';
    $('bestInfo').textContent = record.best ? '최고 ' + record.best.toFixed(2) + 'm' : '최고 -';
  }
  function toast(msg) { $('toast').textContent = msg || ''; }
  function setPhase(p) {
    phase = p; t0 = lockAt = performance.now();
    var order = ['angle', 'breath', 'wind'], idx = order.indexOf(p);
    Array.prototype.forEach.call(document.querySelectorAll('#steps li'), function (li, i) {
      li.className = i === idx ? 'on' : (idx < 0 || i < idx) ? 'done' : '';
    });
    var zone = $('zone');
    zone.style.display = p === 'breath' || p === 'angle' ? 'block' : 'none';
    if (p === 'breath') { zone.style.left = '80%'; zone.style.width = '13%'; }
    if (p === 'angle') { zone.style.left = '38%'; zone.style.width = '14%'; }
    var text = {
      angle: ['📐 각도 고정!', '바늘이 초록 칸에 올 때 탭 (스페이스)'],
      breath: ['😤 꾹 눌러 숨 모으기', '초록 칸에서 손 떼기. 끝까지 가면 사레!'],
      wind: ['💨 지금 뱉기!', '오른쪽(순풍)일수록 멀리 날아가요'],
      fly: ['날아가는 중…', breathLabel],
      landed: [shots.length >= SHOTS ? '📜 기록증 받기' : '다음 씨 물기', '']
    }[p];
    btn.textContent = text[0]; $('hint').textContent = text[1];
    btn.disabled = p === 'fly';
    st.aim = p === 'angle' || p === 'breath' || p === 'wind';
  }
  function newShot() {
    st.seed = null; st.trail = []; st.puff = 0; st.cough = false; st.wind = null; st.peek = null;
    windBase = Math.random() * 3 - 0.5; windPhase = Math.random() * 6;
    holding = false; toast(''); hud(); setPhase('angle');
  }
  function newGame() {
    shots = []; st.marks = []; st.target = Math.round((14 + Math.random() * 12) * 2) / 2;
    $('result').hidden = true; newShot();
    toast('과녁 ' + st.target.toFixed(1) + 'm\n멀리, 또는 과녁에!');
  }

  function press() {
    if (!$('result').hidden) return;
    if (performance.now() - lockAt < (phase === 'landed' ? 450 : 180)) return;
    if (phase === 'angle') { Sfx.tick(); toast(''); setPhase('breath'); }
    else if (phase === 'breath' && !holding) { holding = true; t0 = performance.now(); btn.classList.add('held'); Sfx.breathStart(); }
    else if (phase === 'wind') launch();
    else if (phase === 'landed') { if (shots.length >= SHOTS) finish(); else newShot(); }
  }
  function charge(now) { return Math.min(1, Math.max(0, now - t0) / 1500); }
  function release() {
    if (!holding || phase !== 'breath') return;
    st.puff = charge(performance.now());
    holding = false; btn.classList.remove('held'); Sfx.breathStop();
    var b = Physics.breathPower(st.puff);
    eff = b.eff; breathLabel = b.label; st.cough = b.cough; toast(b.label);
    if (b.cough) Sfx.cough(); else Sfx.tick();
    setPhase('wind');
  }
  function cancelHold() {
    if (!holding) return;
    holding = false; st.puff = 0; btn.classList.remove('held'); Sfx.breathStop();
  }
  function launch() {
    var sim = Physics.simulate(st.angle, eff, st.wind);
    flight = { sim: sim, hit: 0 };
    st.puff = 0; st.seed = { x: 0, y: Physics.H0 }; toast(''); Sfx.spit(); setPhase('fly');
  }
  function land() {
    var d = Math.round(flight.sim.distance * 100) / 100, b = Physics.targetBonus(d, st.target);
    var shot = { distance: d, angle: Math.round(st.angle), wind: Math.round(st.wind * 10) / 10, bonus: b.pts, score: Math.round(d * 10) + b.pts };
    shots.push(shot); st.marks.push(d);
    var isNew = d > record.best;
    if (isNew) { record.best = d; save(); }
    toast(d.toFixed(2) + 'm' + (b.label ? '\n🎯 ' + b.label + ' +' + b.pts : '') + (isNew ? '\n🏆 최고 기록!' : ''));
    if (isNew || b.pts >= 150) Sfx.fanfare();
    hud(); $('shotInfo').textContent = shots.length + ' / ' + SHOTS + '발'; setPhase('landed');
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(record)); } catch (e) {} }

  function finish() {
    var total = shots.reduce(function (a, s) { return a + s.score; }, 0);
    var best = Math.max.apply(null, shots.map(function (s) { return s.distance; }));
    record.plays = (record.plays || 0) + 1; record.score = Math.max(record.score, total); save();
    var now = new Date();
    var card = Card.make({ shots: shots, total: total, best: best, date: now.getFullYear() + '.' + (now.getMonth() + 1) + '.' + now.getDate() + ' · 과녁 ' + st.target.toFixed(1) + 'm' });
    var img = $('cardImg'), link = $('save');
    card.toBlob(function (blob) {
      if (img.src.indexOf('blob:') === 0) URL.revokeObjectURL(img.src);
      var url = URL.createObjectURL(blob); img.src = url; link.href = url;
      $('result').hidden = false; toast(''); Sfx.fanfare();
    }, 'image/png');
  }

  function swing(time, period) { var p = (time / period) % 2; return p < 1 ? p : 2 - p; }
  var last = performance.now();
  function frame() {
    var now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    var t = Math.max(0, now - t0) / 1000;
    var needle = null;
    if (phase === 'angle') { var k = swing(t, 1.1); st.angle = 10 + k * 65; needle = k; }
    else if (phase === 'breath') {
      if (holding) { st.puff = charge(now); if (st.puff >= 1) release(); }
      needle = st.puff;
    } else if (phase === 'wind') {
      var w = windBase + 4 * Math.sin(t * 3 + windPhase) + 1.2 * Math.sin(t * 7.3);
      st.wind = Math.max(-5, Math.min(7, w)); needle = (st.wind + 5) / 12;
    } else if (phase === 'fly') {
      var sim = flight.sim;
      var i = Math.min(sim.path.length - 1, Math.floor(t * 1.15 / sim.dt));
      st.seed = sim.path[i]; st.trail = sim.path.slice(0, i); st.spin += dt * 14;
      while (flight.hit < sim.hits.length && i >= sim.hits[flight.hit]) { flight.hit++; Sfx.plop(); }
      if (i >= sim.path.length - 1) { st.spin = 0; land(); }
    }
    if (needle != null) $('needle').style.left = (needle * 100) + '%';
    Render.draw(c, W, H, st);
    requestAnimationFrame(frame);
  }

  function down(e) {
    if (e.button > 0) return;
    e.preventDefault();
    if (e.target.setPointerCapture) try { e.target.setPointerCapture(e.pointerId); } catch (x) {}
    press();
  }
  [btn, cv].forEach(function (el) {
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', cancelHold);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    var id = e.target && e.target.id;
    if (!$('result').hidden || id === 'mute') return;
    e.preventDefault(); if (!e.repeat) press();
  });
  document.addEventListener('keyup', function (e) { if (e.code === 'Space' || e.code === 'Enter') release(); });
  window.addEventListener('blur', cancelHold);
  document.addEventListener('visibilitychange', function () { if (document.hidden) cancelHold(); });

  function muteUi() {
    $('mute').textContent = Sfx.muted ? '🔇' : '🔊';
    $('mute').setAttribute('aria-pressed', String(Sfx.muted));
    $('mute').setAttribute('aria-label', Sfx.muted ? '소리 켜기' : '소리 끄기');
  }
  $('mute').addEventListener('click', function () { Sfx.toggle(); muteUi(); });
  $('again').addEventListener('click', newGame);
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe($('stage'));

  muteUi(); resize(); newGame(); requestAnimationFrame(frame);
})();
