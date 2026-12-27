/* 조향 물리와 충돌. 화면과 무관해서 Node에서도 그대로 돈다. 단위는 미터, y는 아래쪽이 +. */
(function (G) {
  'use strict';
  const PM = G.PM = G.PM || {};
  const D = Math.PI / 180;
  const CAR = { L: 4.2, W: 1.76, WB: 2.5, RO: 0.82, MAX: 38 * D };
  CAR.C = CAR.L / 2 - CAR.RO; // 뒤축에서 차 중심까지

  const rectPoly = (cx, cy, l, w, a) => {
    const c = Math.cos(a), s = Math.sin(a), x = l / 2, y = w / 2;
    return [[x, -y], [x, y], [-x, y], [-x, -y]].map(p => [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]);
  };
  const carPoly = (s, m) => {
    m = m || 0;
    const c = Math.cos(s.a), n = Math.sin(s.a);
    return rectPoly(s.x + c * CAR.C, s.y + n * CAR.C, CAR.L + 2 * m, CAR.W + 2 * m, s.a);
  };
  const center = s => [s.x + Math.cos(s.a) * CAR.C, s.y + Math.sin(s.a) * CAR.C];

  function sepAxis(a, b) {
    for (let i = 0; i < a.length; i++) {
      const p = a[i], q = a[(i + 1) % a.length], nx = q[1] - p[1], ny = p[0] - q[0];
      let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
      for (const v of a) { const d = v[0] * nx + v[1] * ny; if (d < a0) a0 = d; if (d > a1) a1 = d; }
      for (const v of b) { const d = v[0] * nx + v[1] * ny; if (d < b0) b0 = d; if (d > b1) b1 = d; }
      if (a1 < b0 || b1 < a0) return true;
    }
    return false;
  }
  const hit = (a, b) => !sepAxis(a, b) && !sepAxis(b, a);

  function segPt(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
    let t = l ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const x = a[0] + dx * t, y = a[1] + dy * t;
    return [Math.hypot(p[0] - x, p[1] - y), x, y];
  }
  // 두 볼록 다각형 사이 최단 거리와 상대 쪽 접점
  function gap(a, b) {
    let best = [1e9, 0, 0, 0, 0];
    for (const p of a) for (let i = 0; i < b.length; i++) {
      const r = segPt(p, b[i], b[(i + 1) % b.length]);
      if (r[0] < best[0]) best = [r[0], r[1], r[2], p[0], p[1]];
    }
    for (const p of b) for (let i = 0; i < a.length; i++) {
      const r = segPt(p, a[i], a[(i + 1) % a.length]);
      if (r[0] < best[0]) best = [r[0], p[0], p[1], r[1], r[2]];
    }
    return best;
  }

  const setPoly = o => {
    if (o.round) {
      o.poly = [];
      for (let i = 0; i < 8; i++) o.poly.push([o.x + Math.cos(i * Math.PI / 4) * o.r0, o.y + Math.sin(i * Math.PI / 4) * o.r0]);
      o.rad = o.r0;
    } else {
      o.poly = rectPoly(o.x, o.y, o.l, o.w, o.a);
      o.rad = Math.hypot(o.l, o.w) / 2;
    }
    return o;
  };

  const norm = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

  // 주차칸 안에 네 모서리가 다 들어왔는지, 얼마나 반듯한지
  function slotState(s, sl) {
    const c = Math.cos(-sl.a), n = Math.sin(-sl.a), P = carPoly(s);
    const local = P.map(p => { const x = p[0] - sl.x, y = p[1] - sl.y; return [x * c - y * n, x * n + y * c]; });
    const E = 0.03;
    const inn = local.map(p => Math.abs(p[0]) <= sl.l / 2 + E && Math.abs(p[1]) <= sl.w / 2 + E);
    let da = norm(s.a - sl.a);
    const flipped = Math.abs(da) > Math.PI / 2;
    if (flipped) da = norm(da - Math.PI);
    const ys = local.map(p => p[1]);
    return { inn, all: inn.every(Boolean), wrong: !!sl.face && flipped, deg: Math.abs(da) / D, left: sl.w / 2 + Math.min(...ys), right: sl.w / 2 - Math.max(...ys) };
  }

  const PHY = { fwd: 3, rev: 2.3, acc: 2.7, coast: 5, brake: 9, turn: 38 * D / 0.5, back: 38 * D / 0.34 };

  class World {
    constructor(st) {
      this.st = st;
      const [x, y, deg] = st.start, a = deg * D;
      this.s = { x: x - Math.cos(a) * CAR.C, y: y - Math.sin(a) * CAR.C, a, v: 0, steer: 0 };
      this.obs = st.obs.map(o => setPoly(Object.assign({}, o)));
      this.slot = Object.assign({}, st.slot);
      this.mov = (st.movers || []).map(m => setPoly(Object.assign({ t: m.delay || 0, on: false, v: 0 }, m, { x: -99, y: -99 })));
      this.t = 0; this.scr = 0; this.bill = 0; this.gears = 0; this.dir = 0; this.gasDir = 0;
      this.hold = 0; this.cool = 0; this.done = false; this.moved = false; this.soft = 0;
      this.ev = []; this.path = [[this.s.x, this.s.y, this.s.a]]; this.near = [9, 0, 0, 0, 0]; this.dents = [];
      this.ss = slotState(this.s, this.slot);
    }
    emit(k, d) { this.ev.push([k, d]); }
    blockers() { return this.obs.concat(this.mov.filter(m => m.on)); }
    contact(P, c) {
      for (const o of this.obs) if (Math.hypot(o.x - c[0], o.y - c[1]) < o.rad + 2.4 && hit(P, o.poly)) return o;
      for (const o of this.mov) if (o.on && Math.hypot(o.x - c[0], o.y - c[1]) < o.rad + 2.4 && hit(P, o.poly)) return o;
      return null;
    }
    push(o, dir) {
      if (!o || !o.neutral || this.done) return false;
      o.pv = Math.max(-1.7, Math.min(1.7, (o.pv || 0) + dir * 1.15));
      this.emit('push', o); return true;
    }
    step(dt, I) {
      if (this.done) return;
      const s = this.s, st = this.st;
      // 핸들
      if (I.abs != null) {
        const d = I.abs * CAR.MAX - s.steer, m = PHY.turn * 1.8 * dt;
        s.steer += Math.max(-m, Math.min(m, d));
      } else if (I.st) s.steer += I.st * PHY.turn * dt;
      else if (I.back) { const m = PHY.back * dt; s.steer = Math.abs(s.steer) < m ? 0 : s.steer - Math.sign(s.steer) * m; }
      s.steer = Math.max(-CAR.MAX, Math.min(CAR.MAX, s.steer));
      // 속도
      const to0 = k => { s.v = Math.abs(s.v) <= k * dt ? 0 : s.v - Math.sign(s.v) * k * dt; };
      const g = st.slope ? st.slope * Math.sin(s.a) : 0;
      if (I.brake) to0(st.rain ? 5 : PHY.brake);
      else if (I.gas) {
        this.moved = true;
        if (s.v * I.gas < -0.01) to0(PHY.brake * 0.8);
        else {
          const top = I.gas > 0 ? PHY.fwd : PHY.rev;
          if (Math.abs(s.v) < top) s.v += I.gas * PHY.acc * dt; else to0(2);
          s.v += g * dt * 0.6;
        }
        if (s.v * I.gas > 0.12 && this.gasDir !== I.gas) { if (this.gasDir) { this.gears++; this.emit('gear', I.gas); } this.gasDir = I.gas; }
      } else if (st.slope && !this.moved) s.v = 0; // 출발 전에는 사이드가 채워져 있다
      else if (st.slope) { s.v += g * dt; if (Math.abs(s.v) > 2.4) s.v = Math.sign(s.v) * 2.4; }
      else to0(st.rain ? 1.7 : PHY.coast);
      // 이동
      if (this.moved || Math.abs(s.v) > 0.01) this.t += dt;
      this.cool -= dt; this.soft -= dt;
      const ox = s.x, oy = s.y, oa = s.a;
      s.x += Math.cos(s.a) * s.v * dt; s.y += Math.sin(s.a) * s.v * dt;
      s.a += s.v / CAR.WB * Math.tan(s.steer) * dt;
      let P = carPoly(s);
      const [W, H] = st.play;
      const c = center(s), o = this.contact(P, c);
      if (o) {
        const gp = gap(carPoly({ x: ox, y: oy, a: oa }), o.poly), sp = Math.abs(s.v);
        s.x = ox; s.y = oy; s.a = oa; s.v = -s.v * 0.18;
        if (this.cool <= 0 && sp > 0.04) {
          this.cool = 1.1; this.scr++;
          const b = PM.BILL[o.kind] || PM.BILL.car; this.bill += b.won;
          const dx = gp[3] - ox, dy = gp[4] - oy, k = Math.cos(-oa), n = Math.sin(-oa);
          this.dents.push([dx * k - dy * n, dx * n + dy * k]);
          this.emit('scrape', { o, b, x: gp[1], y: gp[2], sp });
        }
        P = carPoly(s);
      } else if (P.some(p => p[0] < 0.05 || p[1] < 0.05 || p[0] > W - 0.05 || p[1] > H - 0.05)) {
        s.x = ox; s.y = oy; s.a = oa; s.v = 0;
        if (this.soft <= 0) { this.soft = 2.5; this.emit('edge'); }
        P = carPoly(s);
      }
      // 중립에 놓인 이중주차 차
      for (const q of this.obs) if (q.pv) {
        const px = q.x; q.x += q.pv * dt; setPoly(q);
        const bad = q.x - q.l / 2 < 0.1 || q.x + q.l / 2 > W - 0.1 || hit(q.poly, P) || this.obs.some(z => z !== q && Math.abs(z.x - q.x) < z.rad + q.rad && hit(q.poly, z.poly));
        if (bad) { q.x = px; q.pv = 0; setPoly(q); this.emit('bump', q); }
        else { q.pv = Math.abs(q.pv) < 0.75 * dt ? 0 : q.pv - Math.sign(q.pv) * 0.75 * dt; }
      }
      // 배달 오토바이
      for (const m of this.mov) {
        if (!m.on) {
          m.t -= dt;
          if (m.t <= 0) { m.on = true; m.v = m.speed; m.x = m.x0; m.y = m.vy > 0 ? -1.5 : H + 1.5; m.a = m.vy > 0 ? Math.PI / 2 : -Math.PI / 2; m.honk = 0; setPoly(m); this.emit('mopedIn', m); }
          continue;
        }
        const ahead = rectPoly(m.x, m.y + m.vy * 2.3, 3.4, m.w + 0.5, Math.PI / 2), stop = hit(ahead, P);
        m.v += ((stop ? 0 : m.speed) - m.v) * Math.min(1, dt * (stop ? 9 : 2.5));
        if (stop) { m.honk -= dt; if (m.honk <= 0) { m.honk = 1.9; this.emit('moped', m); } }
        m.y += m.vy * m.v * dt; setPoly(m);
        if (hit(m.poly, P)) { m.y -= m.vy * m.v * dt; m.v = 0; setPoly(m); }
        if (m.y < -2 || m.y > H + 2) { m.on = false; m.t = m.every; m.x = -99; setPoly(m); }
      }
      // 주차 감지 센서
      let nb = [9, 0, 0, 0, 0];
      for (const q of this.blockers()) if (Math.hypot(q.x - c[0], q.y - c[1]) < q.rad + 4) { const r = gap(P, q.poly); if (r[0] < nb[0]) nb = r; }
      this.near = nb;
      // 흔적
      const l = this.path[this.path.length - 1];
      if (Math.hypot(s.x - l[0], s.y - l[1]) > 0.12) this.path.push([s.x, s.y, s.a]);
      // 판정
      const ss = this.ss = slotState(s, this.slot);
      const still = Math.abs(s.v) < 0.03 && !I.gas && (!st.slope || I.brake);
      if (ss.all && !ss.wrong && still) { this.hold += dt; if (this.hold >= 0.9) { this.done = true; s.v = 0; this.emit('parked', ss); } }
      else { if (ss.all && ss.wrong && still && this.soft <= 0) { this.soft = 4; this.emit('wrong'); } this.hold = Math.max(0, this.hold - dt * 3); }
    }
  }
  Object.assign(PM, { CAR, D, PHY, World, carPoly, rectPoly, hit, gap, center, slotState, setPoly, norm });
})(typeof window !== 'undefined' ? window : globalThis);
