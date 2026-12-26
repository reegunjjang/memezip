(function () {
  'use strict';
  var A = window.AC;
  function $(id) { return document.getElementById(id); }
  var KEY = 'memezip.acwar.v1';
  var store = { bestTime: 0, bestScore: 0, mute: false };
  try { var saved = JSON.parse(localStorage.getItem(KEY)); if (saved) for (var k in saved) store[k] = saved[k]; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }

  /* ---------- 소리 ---------- */
  var ctx = null;
  function beep(freqs, type) {
    if (store.mute) return;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      freqs.forEach(function (f, i) {
        var t = ctx.currentTime + i * 0.09, o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || 'square'; o.frequency.value = f;
        g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.09);
      });
    } catch (e) {}
  }
  function paintMute() { $('mute').textContent = store.mute ? '🔇' : '🔊'; $('mute').setAttribute('aria-pressed', String(store.mute)); }
  function toggleMute() { store.mute = !store.mute; save(); paintMute(); beep([1760]); }

  /* ---------- 캐릭터 (직접 그린 SVG) ---------- */
  function face(kind, boss) {
    var skin = '<circle cx="40" cy="32" r="22" fill="#f6c9a0"/>';
    var eyes = '<circle cx="32" cy="32" r="3" fill="#222"/><circle cx="48" cy="32" r="3" fill="#222"/>';
    if (boss) return '<svg viewBox="0 0 80 88"><path d="M12 88c0-26 12-36 28-36s28 10 28 36z" fill="#3b2f55"/>' + skin +
      '<path d="M19 27c2-9 7-10 9-10M61 27c-2-9-7-10-9-10" stroke="#555" stroke-width="5" fill="none"/>' + eyes +
      '<path d="M26 24l12 4M54 24l-12 4" stroke="#222" stroke-width="3"/><path d="M31 44q9-6 18 0" stroke="#222" stroke-width="3" fill="none"/><path d="M40 55l-6 8 6 22 6-22z" fill="#dc2626"/></svg>';
    if (kind === 'cold') return '<svg viewBox="0 0 80 88"><path d="M8 88c0-30 12-42 32-42s32 12 32 42z" fill="#e0614f"/><path d="M16 66h48M12 78h56M28 50v38M52 50v38" stroke="#ffd7a8" stroke-width="3"/>' +
      '<path d="M14 40c-2-48 54-48 52 0-6-18-10-22-26-22S20 24 14 40z" fill="#5b3a29"/>' + skin + '<path d="M17 28q8-20 23-18 18 0 23 20-16-2-26-12-6 9-20 10z" fill="#5b3a29"/>' + eyes +
      '<path d="M32 44l4-3 4 3 4-3 4 3" stroke="#2563eb" stroke-width="2.5" fill="none"/></svg>';
    return '<svg viewBox="0 0 80 88"><path d="M12 88c0-26 12-36 28-36s28 10 28 36z" fill="#eef2f7" stroke="#94a3b8"/>' + skin +
      '<path d="M18 28C16 4 64 2 62 28c-8-10-30-12-44 0z" fill="#1f2937"/>' + eyes +
      '<ellipse cx="40" cy="44" rx="6" ry="4" fill="#7f1d1d"/><path d="M63 24q7 9 0 12-7-3 0-12z" fill="#38bdf8"/>' +
      '<path d="M50 58h22l-3 28H53z" fill="#7c4a24" stroke="#fff" stroke-width="3"/><path d="M63 58l5-14" stroke="#16a34a" stroke-width="4"/></svg>';
  }
  function label(q) { return q.boss ? '부장님 ' + (q.kind === 'cold' ? '▲' : '▼') + (q.hp > 1 ? ' ×2' : ' ×1') : q.kind === 'cold' ? '담요 팀장 ▲' : '아아 대리 ▼'; }

  /* ---------- 상태 ---------- */
  var s = null, playing = false, last = 0, nodes = {}, newsTimer = 0, warnAt = 0;
  var LANES = [[0.02, 0.17], [0.98, 0.17], [0.02, 0.85], [0.98, 0.85]];

  function pos(q) {
    var w = $('arena').clientWidth, h = $('arena').clientHeight, L = LANES[q.lane];
    var sx = Math.max(46, Math.min(w - 46, L[0] * w)), sy = Math.max(60, Math.min(h - 56, L[1] * h));
    /* 도착 지점: 리모컨 옆. 네 방향이 겹치지 않게 */
    var ex = w / 2 + (q.lane % 2 ? 80 : -80), ey = h / 2 + (q.lane < 2 ? -62 : 62);
    ex = Math.max(46, Math.min(w - 46, ex)); ey = Math.max(60, Math.min(h - 56, ey));
    return [sx + (ex - sx) * q.prog, sy + (ey - sy) * q.prog];
  }
  function pop(x, y, text, color) {
    var d = document.createElement('div'); d.className = 'pop'; d.textContent = text;
    d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.color = color;
    $('arena').appendChild(d); var half = d.offsetWidth / 2 + 6; d.style.left = Math.max(half, Math.min($('arena').clientWidth - half, x)) + 'px'; setTimeout(function () { d.remove(); }, 800);
  }
  function news(text) { var n = $('news'); n.textContent = text; n.classList.add('on'); newsTimer = 2.6; }

  function makeNode(q) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'person ' + q.kind + (q.boss ? ' boss' : '');
    b.innerHTML = face(q.kind, q.boss) + '<span class="tag"></span>';
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); doShoo(q.id); });
    /* 키보드(Enter)로 누른 경우만 click 사용 */
    b.addEventListener('click', function (e) { if (e.detail === 0) doShoo(q.id); });
    $('people').appendChild(b); nodes[q.id] = b;
  }
  function doShoo(id) { if (playing && A.shoo(s, id)) { handleFx(); render(); } }
  function doAdjust(dir) { if (playing && A.adjust(s, dir)) { handleFx(); render(); } }

  function handleFx() {
    var w = $('arena').clientWidth, h = $('arena').clientHeight;
    s.fx.splice(0).forEach(function (f) {
      var q = s.people.filter(function (p) { return p.id === f.id; })[0];
      var at = q ? pos(q) : [w / 2, h / 2];
      if (f.type === 'spawn') { makeNode(q); if (q.boss) { news('부장님 등장! 두 번 막아야 합니다'); beep([220, 180], 'sawtooth'); } }
      else if (f.type === 'event') { news(f.text); beep([660, 880], 'triangle'); }
      else if (f.type === 'hit') { pop(at[0], at[1], '한 번 더!', '#581c87'); beep([520]); nodes[f.id].classList.add('hit'); }
      else if (f.type === 'shoo') { pop(at[0], at[1], f.kind === 'cold' ? '담요 더 드릴게요' : '얼음 리필 가시죠', '#14532d'); beep([1320, 1760]); }
      else if (f.type === 'press') {
        pop(w / 2, h / 2 - 90, '삐빅! ' + (f.kind === 'cold' ? '+' : '−') + f.amt.toFixed(1) + '도', f.kind === 'cold' ? '#c2410c' : '#1d4ed8');
        beep(f.kind === 'cold' ? [900, 1200] : [1200, 900]);
        var r = $('remote'); r.classList.remove('shake'); void r.offsetWidth; r.classList.add('shake');
        if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(40);
      } else if (f.type === 'adjust') { pop(w / 2, h / 2 + 90, (f.dir > 0 ? '+1도' : '−1도'), f.dir > 0 ? '#c2410c' : '#1d4ed8'); beep([1500, 1500]); }
    });
  }

  function render() {
    var t = s.temp, alive = {};
    $('time').textContent = Math.max(0, A.DURATION - s.time).toFixed(1);
    $('score').textContent = Math.floor(s.score).toLocaleString('ko-KR');
    $('temp').textContent = t.toFixed(1);
    $('needle').style.left = ((t - A.COLD) / (A.HOT - A.COLD) * 100) + '%';
    var mood = t < 20 ? '동상 직전!' : t < A.LO - 0.05 ? '좀 추워요' : t <= A.HI + 0.05 ? '쾌적 · 평화' : t < 28 ? '좀 더워요' : '찜질방 직전!';
    $('mood').textContent = mood;
    $('arena').className = t < A.LO - 0.05 ? 'cold' : t > A.HI + 0.05 ? 'hot' : '';
    $('combo').textContent = s.streak >= 4 ? s.streak + '연속 저지 ×' + A.mult(s) : '';
    $('up').classList.toggle('wait', s.cd > 0); $('down').classList.toggle('wait', s.cd > 0);
    s.people.forEach(function (q) {
      var n = nodes[q.id]; if (!n) return;
      alive[q.id] = 1;
      var p = pos(q);
      n.style.left = p[0] + 'px'; n.style.top = p[1] + 'px';
      n.classList.toggle('press', q.state === 'press'); n.classList.toggle('leave', q.state === 'leave');
      var tag = n.lastChild, txt = label(q); if (tag.textContent !== txt) { tag.textContent = txt; n.setAttribute('aria-label', txt + ' 막기'); }
    });
    Object.keys(nodes).forEach(function (id) { if (!alive[id]) { nodes[id].remove(); delete nodes[id]; } });
  }

  function frame(now) {
    if (!playing) return;
    var dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
    A.step(s, dt); handleFx(); render();
    if (newsTimer > 0) { newsTimer -= dt; if (newsTimer <= 0) $('news').classList.remove('on'); }
    if ((s.temp < 20 || s.temp > 28) && s.time > warnAt) { warnAt = s.time + 0.8; beep([300, 300], 'sawtooth'); }
    if (s.over) finish(); else requestAnimationFrame(frame);
  }

  function start() {
    s = A.create(); nodes = {}; $('people').innerHTML = ''; newsTimer = 0; warnAt = 0;
    $('news').classList.remove('on');
    $('intro').hidden = true; $('result').hidden = true;
    playing = true; last = performance.now();
    if (document.activeElement) document.activeElement.blur();
    news('점심시간 끝. 리모컨을 사수하세요!'); beep([880, 1175, 1568]); render();
    requestAnimationFrame(frame);
  }

  function rank(r) {
    if (r.win && r.comfort >= 75) return '전설의 24도 수호신';
    if (r.win) return '사무실 평화유지군 대장';
    if (r.time >= 40) return '리모컨 특수경비원';
    if (r.time >= 20) return '눈치 보는 평화 인턴';
    return '온도 분쟁 유발자';
  }

  function finish() {
    playing = false;
    var r = { win: s.over === 'win', over: s.over, time: s.time, score: Math.floor(s.score), temp: s.temp,
      shooed: s.shooed, pressed: s.pressed, comfort: Math.round(Math.min(1, s.peace / Math.max(0.1, s.time)) * 100) };
    r.newBest = r.score > store.bestScore || r.time > store.bestTime;
    store.bestScore = Math.max(store.bestScore, r.score); store.bestTime = Math.max(store.bestTime, r.time); save();
    r.rank = rank(r);
    $('rKicker').textContent = (r.win ? '퇴근 성공! 60초 사수' : r.over === 'cold' ? '18도 도달 · 전원 동상' : '30도 도달 · 사무실이 찜질방') + (r.newBest ? ' · 신기록!' : '');
    $('rTitle').textContent = r.rank;
    drawCard(r);
    beep(r.win ? [784, 988, 1175, 1568] : [400, 300, 200], r.win ? 'triangle' : 'sawtooth');
    setTimeout(function () { $('result').hidden = false; $('result').scrollTop = 0; }, 500);
  }

  /* ---------- 임명장 (1080×1350) ---------- */
  function drawCard(r) {
    var c = $('card').getContext('2d'), F = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",sans-serif';
    function text(t, y, size, color, weight, x) { c.font = (weight || 800) + ' ' + size + 'px ' + F; c.fillStyle = color || '#142433'; c.textAlign = 'center'; c.fillText(t, x || 540, y, 900); }
    c.fillStyle = '#fbf6e9'; c.fillRect(0, 0, 1080, 1350);
    c.strokeStyle = '#14324a'; c.lineWidth = 22; c.strokeRect(35, 35, 1010, 1280);
    c.strokeStyle = '#b8932f'; c.lineWidth = 6; c.strokeRect(68, 68, 944, 1214);
    text('밈집 총무팀 제24-60호', 150, 30, '#7b6a45', 600);
    text('사무실 평화유지군', 270, 76);
    text('임 명 장', 410, 120, '#14324a', 900);
    text('직책', 500, 32, '#7b6a45', 600);
    c.fillStyle = '#14324a'; c.fillRect(140, 530, 800, 130);
    text(r.rank, 618, 64, '#fff', 900);
    text('위 사람은 담요파와 아아파의 치열한 분쟁 속에서', 735, 36, '#142433', 600);
    text(r.win ? '60초 동안 리모컨을 끝까지 사수하였기에 임명함.' : r.time.toFixed(1) + '초 동안 분투한 공을 인정하여 임명함.', 788, 36, '#142433', 600);
    [['생존 시간', r.time.toFixed(1) + '초'], ['평화 점수', r.score.toLocaleString('ko-KR')], ['쾌적 유지율', r.comfort + '%'], ['돌려보낸 동료', r.shooed + '명']].forEach(function (it, i) {
      var x = i % 2 ? 750 : 330, y = 865 + Math.floor(i / 2) * 145;
      c.fillStyle = '#efe6cc'; c.fillRect(x - 200, y - 20, 400, 128);
      text(it[0], y + 20, 28, '#7b6a45', 600, x); text(it[1], y + 87, 56, '#142433', 900, x);
    });
    text('최종 온도 ' + r.temp.toFixed(1) + '℃', 1180, 32, '#c2410c');
    text('사무실 에어컨 24도 전쟁 · memezip.me', 1245, 28, '#7b6a45', 600);
    c.save(); c.translate(895, 1175); c.rotate(-0.22); c.strokeStyle = '#c62828'; c.fillStyle = '#c62828'; c.lineWidth = 8;
    c.beginPath(); c.arc(0, 0, 70, 0, Math.PI * 2); c.stroke();
    c.textAlign = 'center'; c.font = '900 36px ' + F; c.fillText('24℃', 0, -2); c.fillText('수호', 0, 40); c.restore();
  }
  function download() {
    $('card').toBlob(function (blob) {
      if (!blob) return;
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ac-war-certificate.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    }, 'image/png');
  }

  $('start').addEventListener('click', start);
  $('retry').addEventListener('click', start);
  $('save').addEventListener('click', download);
  $('mute').addEventListener('click', toggleMute);
  [['up', 1], ['down', -1]].forEach(function (b) {
    $(b[0]).addEventListener('pointerdown', function (e) { e.preventDefault(); doAdjust(b[1]); });
    $(b[0]).addEventListener('click', function (e) { if (e.detail === 0) doAdjust(b[1]); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.code === 'KeyM' && !e.repeat) { toggleMute(); return; }
    if (!playing) return;
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { e.preventDefault(); if (!e.repeat) doAdjust(e.code === 'ArrowUp' ? 1 : -1); }
    else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { var q = A.nearest(s); if (q) doShoo(q.id); } }
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) last = performance.now(); });

  if (store.bestTime) $('record').textContent = '내 최고 기록: ' + store.bestTime.toFixed(1) + '초 · ' + store.bestScore.toLocaleString('ko-KR') + '점';
  paintMute();
})();
