/* 도미노 배치·연쇄 물리 (화면과 분리: 브라우저/Node 공용) */
(function (root) {
  'use strict';
  const W = 360, ROWS_H = 480;
  const S = 18, H = 30;                       // 간격, 도미노 높이(닿는 거리)
  const CONE = 55 * Math.PI / 180;            // 넘어지는 방향 기준 닿는 각도
  const FACE = 38 * Math.PI / 180;            // 이보다 꺾이면 헛친다
  const BELL_R = 15, PAD_R = 14, CAT_R = 17;

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const angleBetween = (ax, ay, bx, by) => {
    const c = (ax * bx + ay * by) / ((Math.hypot(ax, ay) * Math.hypot(bx, by)) || 1);
    return Math.acos(Math.max(-1, Math.min(1, c)));
  };

  function inWall(level, p, m) {
    if (p.x < 6 || p.y < 6 || p.x > W - 6 || p.y > ROWS_H - 6) return true;
    return level.walls.some(([x, y, w, h]) => p.x > x - m && p.x < x + w + m && p.y > y - m && p.y < y + h + m);
  }

  // 촘촘히 다시 찍고 손떨림을 펴 준다
  function smooth(points) {
    const dense = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], d = dist(a, b), n = Math.max(1, Math.ceil(d / 3));
      for (let k = 1; k <= n; k++) dense.push({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n });
    }
    return dense.map((p, i) => {
      const r = Math.min(4, i, dense.length - 1 - i);
      let x = 0, y = 0;
      for (let k = i - r; k <= i + r; k++) { x += dense[k].x; y += dense[k].y; }
      return { x: x / (2 * r + 1), y: y / (2 * r + 1) };
    });
  }

  function makePath(points) {
    const acc = [0];
    for (let i = 1; i < points.length; i++) acc.push(acc[i - 1] + dist(points[i - 1], points[i]));
    const len = acc[acc.length - 1];
    function at(s) {
      s = Math.max(0, Math.min(len, s));
      let i = 1;
      while (i < acc.length - 1 && acc[i] < s) i++;
      const a = points[i - 1], b = points[i] || a, seg = acc[i] - acc[i - 1] || 1, t = (s - acc[i - 1]) / seg;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    return { len, at };
  }

  function newBoard(level) {
    return { level, dominoes: [{ x: level.start.x, y: level.start.y, dx: 1, dy: 0, stroke: 0 }], strokeId: 0 };
  }

  function nearestDomino(board, p, max) {
    let best = -1, bd = max;
    board.dominoes.forEach((d, i) => { const q = dist(d, p); if (q <= bd) { bd = q; best = i; } });
    return best;
  }

  // 손으로 그은 선 → 도미노. 반환: {added, reason}
  function addStroke(board, raw) {
    const level = board.level;
    if (!raw || raw.length < 2) return { added: 0, reason: '' };
    let pts = raw.map(p => ({ x: p.x, y: p.y }));
    const anchor = nearestDomino(board, pts[0], 20);
    if (anchor >= 0) {
      const a = board.dominoes[anchor];
      while (pts.length > 1 && dist(pts[0], a) < 10) pts.shift();
      pts.unshift({ x: a.x, y: a.y });
    }
    const path = makePath(smooth(pts));
    const id = ++board.strokeId;
    let added = 0, reason = '';
    for (let s = anchor >= 0 ? S : 0; s <= path.len + 1.5; s += S) {
      const p = path.at(s), a = path.at(s - 8), b = path.at(s + 8);
      if (board.dominoes.length >= level.limit) { reason = 'limit'; break; }
      if (inWall(level, p, 5)) { reason = 'wall'; break; }
      if (level.bells.some(q => dist(p, q) < BELL_R + 4)) break;
      if ((level.portals || []).some(q => dist(p, q.a) < PAD_R)) break;
      // 갈래 시작점 근처는 조금 더 붙어도 세워 준다
      const gap = anchor >= 0 && s <= S * 1.2 ? S * 0.45 : S * 0.62;
      if (board.dominoes.some(d => dist(d, p) < gap)) continue;
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      board.dominoes.push({ x: p.x, y: p.y, dx: (b.x - a.x) / l, dy: (b.y - a.y) / l, stroke: id });
      added++;
    }
    // 첫 블록은 처음 이어 그은 선 방향을 바라본다
    if (added && anchor === 0 && !board.dominoes.some((d, i) => i > 0 && d.fromStart && d.stroke !== id)) {
      const a = path.at(0), b = path.at(S);
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      board.dominoes[0].dx = (b.x - a.x) / l;
      board.dominoes[0].dy = (b.y - a.y) / l;
      board.dominoes[board.dominoes.length - added].fromStart = true;
    }
    return { added, reason };
  }

  function removeStroke(board) {
    const n = board.dominoes.length;
    if (n <= 1) return 0;
    const id = board.dominoes[n - 1].stroke;
    board.dominoes = board.dominoes.filter((d, i) => i === 0 || d.stroke !== id);
    return n - board.dominoes.length;
  }

  // a가 fall 방향으로 넘어질 때 b에 닿는가. 닿으면 b가 넘어질 방향
  function contact(level, a, fx, fy, b) {
    const vx = b.x - a.x, vy = b.y - a.y, L = Math.hypot(vx, vy);
    if (L < 1 || L > H * 0.93) return null;
    if (angleBetween(vx, vy, fx, fy) > CONE) return null;
    const sign = (b.dx * fx + b.dy * fy) >= 0 ? 1 : -1;
    if (angleBetween(b.dx * sign, b.dy * sign, fx, fy) > FACE) return null;
    if (inWall(level, { x: a.x + vx / 2, y: a.y + vy / 2 }, 0)) return null;
    return { L, dx: b.dx * sign, dy: b.dy * sign };
  }

  function reaches(a, fx, fy, q, r) {
    return dist(a, q) <= H * 0.8 + r && angleBetween(q.x - a.x, q.y - a.y, fx, fy) <= CONE;
  }

  function catPos(c, t) {
    const u = ((t / c.period + (c.phase || 0)) % 1 + 1) % 1;
    const k = 0.5 - 0.5 * Math.cos(u * Math.PI * 2);
    return { x: c.a.x + (c.b.x - c.a.x) * k, y: c.a.y + (c.b.y - c.a.y) * k };
  }

  // 정적 연결 검사(고양이 제외): 끊긴 곳 표시용
  function preview(board) {
    const level = board.level, ds = board.dominoes;
    const fall = new Array(ds.length).fill(null);
    fall[0] = { dx: ds[0].dx, dy: ds[0].dy };
    const q = [0], used = new Set();
    while (q.length) {
      const i = q.shift(), a = ds[i], f = fall[i];
      ds.forEach((b, j) => {
        if (fall[j]) return;
        const c = contact(level, a, f.dx, f.dy, b);
        if (c) { fall[j] = c; q.push(j); }
      });
      (level.portals || []).forEach((p, k) => {
        if (used.has(k) || !reaches(a, f.dx, f.dy, p.a, PAD_R)) return;
        used.add(k);
        exitTargets(ds, p.b).forEach(t => { if (!fall[t.j]) { fall[t.j] = t; q.push(t.j); } });
      });
    }
    return fall.map(Boolean);
  }

  function exitTargets(ds, b) {
    const out = [];
    ds.forEach((d, j) => {
      if (j === 0 || dist(d, b) > 28) return;
      const s = ((d.x - b.x) * d.dx + (d.y - b.y) * d.dy) >= 0 ? 1 : -1;
      out.push({ j, dx: d.dx * s, dy: d.dy * s });
    });
    return out;
  }

  function createRun(board, clock) {
    const level = board.level;
    const st = board.dominoes.map(() => ({ th: 0, om: 0, on: false, done: false, dx: 0, dy: 0, hit: new Set() }));
    const run = { st, t: 0, clock: clock || 0, bells: level.bells.map(() => false), pending: [], fallen: 0, over: false, win: false, last: 0, blocked: null };
    const usedPads = new Set();
    function topple(j, dx, dy) {
      const s = st[j];
      if (s.on) return false;
      s.on = true; s.om = 4.2; s.dx = dx; s.dy = dy; run.fallen++; run.last = j;
      return true;
    }
    topple(0, board.dominoes[0].dx, board.dominoes[0].dy);

    run.step = function (dt) {
      const ev = [];
      if (run.over) return ev;
      run.t += dt;
      const now = run.clock + run.t;
      let moving = false;
      board.dominoes.forEach((a, i) => {
        const s = st[i];
        if (!s.on || s.done) return;
        moving = true;
        s.om += 42 * Math.sin(s.th + 0.15) * dt;
        s.th += s.om * dt;
        board.dominoes.forEach((b, j) => {
          if (st[j].on || s.hit.has(j)) return;
          const c = contact(level, a, s.dx, s.dy, b);
          if (!c || s.th < Math.asin(Math.min(1, c.L / H))) return;
          s.hit.add(j);
          const cat = (level.cats || []).find(k => dist(catPos(k, now), b) < CAT_R);
          if (cat) { run.blocked = { x: b.x, y: b.y }; ev.push({ type: 'cat' }); return; }
          if (topple(j, c.dx, c.dy)) ev.push({ type: 'clack', n: run.fallen });
        });
        if (s.th >= 0.8) {
          level.bells.forEach((q, k) => {
            if (!run.bells[k] && reaches(a, s.dx, s.dy, q, BELL_R)) { run.bells[k] = true; ev.push({ type: 'bell', k }); }
          });
          (level.portals || []).forEach((p, k) => {
            if (!usedPads.has(k) && reaches(a, s.dx, s.dy, p.a, PAD_R)) {
              usedPads.add(k); run.pending.push({ at: run.t + 0.35, p }); ev.push({ type: 'warp' });
            }
          });
        }
        if (s.th >= 1.36) { s.th = 1.36; s.done = true; }
      });
      run.pending = run.pending.filter(w => {
        if (run.t < w.at) return true;
        exitTargets(board.dominoes, w.p.b).forEach(t => { if (topple(t.j, t.dx, t.dy)) { moving = true; ev.push({ type: 'clack', n: run.fallen }); } });
        return false;
      });
      if (run.bells.every(Boolean)) { run.win = true; }
      if (!moving && !run.pending.length) { run.over = true; ev.push({ type: 'end', win: run.win }); }
      return ev;
    };
    return run;
  }

  const api = { W, H: ROWS_H, S, DH: H, BELL_R, PAD_R, CAT_R, inWall, newBoard, addStroke, removeStroke, nearestDomino, preview, createRun, catPos, dist };
  if (typeof module !== 'undefined') module.exports = api; else root.Sim = api;
})(this);
