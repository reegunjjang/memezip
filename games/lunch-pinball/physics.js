// 핀볼 물리 (DOM 없음, node 시뮬레이션 가능)
(function (root) {
  'use strict';
  var W = 360, H = 600, R = 8, PEG = 4.5, G = 620, SPEED = 390, MAX_A = 1.25;
  var LAUNCH = { x: 180, y: 46 };
  var SLOT_TOP = 530, SLOT_W = W / 7, SLOT_MULT = [2, 3, 1, 5, 1, 3, 2];
  var BUMPERS = [{ x: 98, y: 262, r: 18 }, { x: 262, y: 262, r: 18 }, { x: 180, y: 386, r: 18 }];

  function makePegs(rand) {
    var pegs = [], row, i;
    for (row = 0; row < 10; row++) {
      var even = row % 2 === 0, n = even ? 8 : 7, x0 = even ? 40 : 60, y = 120 + row * 40;
      for (i = 0; i < n; i++) {
        var p = { x: x0 + i * 40, y: y, gold: false, lit: 0 };
        var clear = BUMPERS.every(function (b) { return Math.hypot(p.x - b.x, p.y - b.y) > b.r + R * 2 + PEG; });
        if (clear) pegs.push(p);
      }
    }
    var left = 4;
    while (left) {
      var q = pegs[Math.floor(rand() * pegs.length)];
      if (!q.gold && q.y > 150) { q.gold = true; left--; }
    }
    return pegs;
  }

  function makeBall(angle, rand) {
    var a = Math.max(-MAX_A, Math.min(MAX_A, angle)) + (rand() - 0.5) * 0.02;
    return { x: LAUNCH.x, y: LAUNCH.y, vx: Math.sin(a) * SPEED, vy: Math.cos(a) * SPEED, t: 0, still: 0, slot: -1 };
  }

  function bounce(b, cx, cy, cr, e, kick, rand) {
    var dx = b.x - cx, dy = b.y - cy, min = R + cr, d2 = dx * dx + dy * dy;
    if (d2 >= min * min) return false;
    var d = Math.sqrt(d2) || 0.01, nx = dx / d, ny = dy / d;
    b.x = cx + nx * min; b.y = cy + ny * min;
    var vn = b.vx * nx + b.vy * ny;
    if (vn < 0) {
      b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
      b.vx += (rand() - 0.5) * 24;
      if (kick) {
        var out = b.vx * nx + b.vy * ny;
        if (out < kick) { b.vx += (kick - out) * nx; b.vy += (kick - out) * ny; }
      }
      return vn < -25;
    }
    return false;
  }

  // 한 스텝. hit(kind, obj) 콜백. 슬롯에 들어가면 true.
  function step(b, pegs, dt, rand, hit) {
    b.t += dt;
    b.vy += G * dt;
    var sp = Math.hypot(b.vx, b.vy);
    if (sp > 560) { b.vx *= 560 / sp; b.vy *= 560 / sp; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * 0.8; }
    if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx) * 0.8; }
    if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy) * 0.7; }
    var i;
    if (b.y < SLOT_TOP) {
      for (i = 0; i < pegs.length; i++) {
        var p = pegs[i];
        if (Math.abs(p.y - b.y) < 16 && bounce(b, p.x, p.y, PEG, 0.68, 0, rand)) hit('peg', p);
      }
      for (i = 0; i < BUMPERS.length; i++) {
        var u = BUMPERS[i];
        if (bounce(b, u.x, u.y, u.r, 0.8, 270, rand)) hit('bumper', u);
      }
    }
    for (i = 1; i < 7; i++) {
      var sx = i * SLOT_W;
      if (b.y > SLOT_TOP) {
        if (Math.abs(b.x - sx) < R + 2) { b.x = sx + (b.x < sx ? -1 : 1) * (R + 2); b.vx *= -0.4; }
      } else bounce(b, sx, SLOT_TOP, 2, 0.5, 0, rand);
    }
    // 끼임 방지
    if (Math.hypot(b.vx, b.vy) < 28) b.still += dt; else b.still = 0;
    if (b.still > 0.5) { b.vx = (rand() < 0.5 ? -1 : 1) * 110; b.vy = -140; b.still = 0; }
    if (b.y > H - 24 || b.t > 14) {
      b.slot = Math.max(0, Math.min(6, Math.floor(b.x / SLOT_W)));
      return true;
    }
    return false;
  }

  var P = { W: W, H: H, R: R, PEG: PEG, G: G, SPEED: SPEED, MAX_A: MAX_A, LAUNCH: LAUNCH, SLOT_TOP: SLOT_TOP, SLOT_W: SLOT_W, SLOT_MULT: SLOT_MULT, BUMPERS: BUMPERS, makePegs: makePegs, makeBall: makeBall, step: step };
  if (typeof module !== 'undefined') module.exports = P; else root.P = P;
})(this);
