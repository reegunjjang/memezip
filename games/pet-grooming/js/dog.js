/* 강아지 그리기: 털 한 올 한 올이 방향·엉킴·젖음 값을 가진다 */
(function () {
  'use strict';
  const PG = (window.PG = window.PG || {});
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const css = (c, a) => a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const COAT = {};
  for (const k in PG.COATS) COAT[k] = PG.COATS[k].map(hex);

  // ---------- 부위 모양 ----------
  function ell(x, y, rx, ry, rot) { return { x, y, rx, ry, c: Math.cos(rot || 0), s: Math.sin(rot || 0), rot: rot || 0 }; }
  function inShape(sh, x, y) {
    if (sh.poly) {
      let r = false; const p = sh.poly;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) r = !r;
      }
      return r;
    }
    for (const e of sh.ells) {
      const dx = x - e.x, dy = y - e.y, u = (dx * e.c + dy * e.s) / e.rx, v = (-dx * e.s + dy * e.c) / e.ry;
      if (u * u + v * v < 1) return true;
    }
    return false;
  }
  function bounds(sh) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    if (sh.poly) for (const p of sh.poly) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); }
    else for (const e of sh.ells) { const r = Math.max(e.rx, e.ry); const rx = e.rot ? r : e.rx, ry = e.rot ? r : e.ry; a = Math.min(a, e.x - rx); c = Math.max(c, e.x + rx); b = Math.min(b, e.y - ry); d = Math.max(d, e.y + ry); }
    return [a, b, c, d];
  }
  function pathShape(g, sh, inset) {
    g.beginPath();
    if (sh.poly) { sh.poly.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); }
    else for (const e of sh.ells) { g.moveTo(e.x + (e.rx - inset) * e.c, e.y + (e.rx - inset) * e.s); g.ellipse(e.x, e.y, Math.max(2, e.rx - inset), Math.max(2, e.ry - inset), e.rot, 0, TAU); }
  }

  // ---------- 털 심기 ----------
  function plant(part, spec, rnd, step) {
    const [x0, y0, x1, y1] = bounds(part.shape), list = [];
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2, hh = (y1 - y0) / 2;
    const curl = spec.curl, st = step * (curl ? 1.18 : 1);
    for (let y = y0; y < y1; y += st) for (let x = x0; x < x1; x += st) {
      const px = x + rnd() * st, py = y + rnd() * st;
      if (!inShape(part.shape, px, py)) continue;
      const grain = part.flow(px, py) + (rnd() - 0.5) * 0.28;
      const coat = COAT[part.color(px, py)];
      const light = clamp(0.5 - ((px - cx) / hw) * 0.16 - ((py - cy) / hh) * 0.3 + (rnd() - 0.5) * 0.62, 0, 1);
      const dry = light < 0.5 ? mix(coat[0], coat[1], light * 2) : mix(coat[1], coat[2], light * 2 - 1);
      const wet = mix(dry, mix(coat[0], [30, 48, 62], 0.42), 0.55);
      list.push({
        x: px, y: py, grain, len: part.len * (0.75 + rnd() * 0.5), w: curl ? 6.4 + rnd() * 3 : 3.4 + rnd() * 2.6,
        c: (rnd() - 0.5) * 0.5, off: (rnd() < 0.5 ? -1 : 1) * (0.7 + rnd() * 1.9), mess: 0, wet: 0,
        dry: css(dry), wetC: css(wet), ln: css(mix(dry, coat[0], 0.62)), k: Math.cos(part.flow(px, py)) * px + Math.sin(part.flow(px, py)) * py,
      });
    }
    // 결의 끝쪽부터 그려야 기와처럼 겹친다
    if (part.origin) list.forEach((s) => { s.k = Math.hypot(s.x - part.origin[0], s.y - part.origin[1]); });
    list.sort((a, b) => b.k - a.k);
    return list;
  }

  function drawHair(g, s, curl) {
    const m = s.mess, wet = s.wet;
    let a = s.grain + s.off * m;
    let L = s.len * (1 - 0.18 * m), w = s.w;
    if (wet > 0.02) { a += angDiff(Math.PI / 2, a) * 0.45 * wet; L *= 1 - 0.1 * wet; w *= 1 - 0.42 * wet; }
    const dx = Math.cos(a), dy = Math.sin(a);
    g.fillStyle = wet > 0.45 ? s.wetC : s.dry;
    if (curl) {
      const r = w * (1.12 - 0.2 * m), px = s.x + dx * L * 0.35, py = s.y + dy * L * 0.35;
      g.beginPath(); g.arc(px, py, r, 0, TAU); g.fill();
      g.strokeStyle = s.ln; g.lineWidth = 1.5; g.beginPath(); g.arc(px, py, r * 0.62, a - 1.7, a + 1.5); g.stroke();
      return;
    }
    const nx = -dy, ny = dx, bend = (s.c + m * s.off * 0.22) * L * 0.6;
    const mx = s.x + dx * L * 0.5 + nx * bend, my = s.y + dy * L * 0.5 + ny * bend;
    const tx = s.x + dx * L + nx * bend * 0.4, ty = s.y + dy * L + ny * bend * 0.4;
    g.beginPath(); g.moveTo(s.x + nx * w * 0.5, s.y + ny * w * 0.5);
    g.quadraticCurveTo(mx + nx * w * 0.6, my + ny * w * 0.6, tx, ty);
    g.quadraticCurveTo(mx - nx * w * 0.6, my - ny * w * 0.6, s.x - nx * w * 0.5, s.y - ny * w * 0.5);
    g.fill();
  }

  function drawKnot(g, k, coat) {
    const s = 0.55 + 0.45 * k.hp, r = k.r * s, rnd = PG.rng(k.seed);
    const d = mix(coat[0], [74, 58, 44], 0.5), md = mix(mix(coat[0], coat[1], 0.35), [96, 76, 58], 0.22);
    g.save(); g.translate(k.x, k.y); g.lineCap = 'round';
    g.fillStyle = css(d);
    g.beginPath();
    for (let i = 0; i <= 44; i++) { const a = (i / 44) * TAU, q = r * (0.9 + 0.09 * Math.sin(a * 5 + k.seed)); i ? g.lineTo(Math.cos(a) * q, Math.sin(a) * q * 0.86) : g.moveTo(Math.cos(a) * q, Math.sin(a) * q * 0.86); }
    g.fill();
    for (let i = 0; i < 22; i++) {
      const a = rnd() * TAU, q = r * rnd() * 0.7, R = r * (0.25 + rnd() * 0.4), st = rnd() * TAU;
      g.strokeStyle = css(i % 3 ? md : mix(coat[1], coat[2], 0.4)); g.lineWidth = 1.6 + rnd() * 1.6;
      g.beginPath(); g.arc(Math.cos(a) * q, Math.sin(a) * q * 0.86, R, st, st + 2.4 + rnd() * 2.4); g.stroke();
    }
    for (let i = 0; i < 9; i++) { // 삐져나온 잔털
      const a = rnd() * TAU; g.strokeStyle = css(md); g.lineWidth = 1.8;
      g.beginPath(); g.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.7); g.quadraticCurveTo(Math.cos(a + 0.4) * r * 1.2, Math.sin(a + 0.4) * r, Math.cos(a + 0.1) * r * 1.45, Math.sin(a + 0.1) * r * 1.3); g.stroke();
    }
    drawJunk(g, k.junk, r * 0.3, -r * 0.2, 1);
    g.restore();
  }
  function drawJunk(g, type, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s); g.rotate(type * 0.9);
    if (type === 1) { g.fillStyle = '#5e9a3c'; g.beginPath(); g.moveTo(-11, 0); g.quadraticCurveTo(0, -10, 11, 0); g.quadraticCurveTo(0, 10, -11, 0); g.fill(); g.strokeStyle = '#3c6c24'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-14, 0); g.lineTo(9, 0); g.stroke(); }
    else if (type === 2) { g.fillStyle = '#fff3c4'; for (const [a, b, r] of [[-4, 0, 5], [3, -4, 5], [4, 3, 5], [-1, 4, 4]]) { g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); } g.fillStyle = '#e9a93a'; g.beginPath(); g.arc(1, 0, 2.6, 0, TAU); g.fill(); }
    else if (type === 3) { g.fillStyle = '#ef6aa0'; g.beginPath(); g.ellipse(0, 0, 8, 6, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-2, -2, 2.6, 1.5, 0, 0, TAU); g.fill(); }
    g.restore();
  }

  // ---------- 강아지 ----------
  class Dog {
    constructor(spec, seed, o) {
      o = o || {};
      this.spec = spec; this.res = o.res || 1; this.seed = seed || 7;
      const rnd = (this.rnd = PG.rng(this.seed)), step = o.step || 7.6;
      const [bw, bh] = spec.body, [hw, hh] = spec.head, len = spec.len;
      const by = -bh - 6, hy = (this.hy = -bh * 2 - hh * 0.5 + 4), ny = (this.ny = hy + hh * 0.3);
      this.hw = hw; this.hh = hh; this.neck = [0, hy + hh * 0.75]; this.bw = bw; this.bh = bh;
      const down = (k) => (x) => Math.PI / 2 - clamp(x / k, -1, 1) * 0.5;
      const radial = (ox, oy) => (x, y) => Math.atan2(y - oy, x - ox || 0.01);
      const parts = [], add = (id, shape, flow, kind, L, more) => {
        const oxy = kind === 'head' || kind === 'crown' ? [0, hy] : [0, 0];
        parts.push(Object.assign({ id, shape, flow, kind, len: L, color: (x, y) => spec.colors(kind === 'crown' || kind === 'topknot' || kind === 'fringe' ? 'head' : kind, x - oxy[0], y - oxy[1]) }, more || {}));
      };
      // 꼬리
      if (spec.tail === 'plume') add('tail', { ells: [ell(bw + 6, -bh * 0.95, 24, 46, 0.42), ell(bw + 24, -bh * 1.35, 22, 30, 0.2)] }, (x, y) => -1.15 + (y + bh) * 0.004, 'tail', len.tail);
      if (spec.tail === 'pom') add('tail', { ells: [ell(bw + 14, -bh * 0.95, 8, 34, 0.5), ell(bw + 30, -bh * 1.36, 25, 25)] }, radial(bw + 24, -bh * 1.2), 'tail', len.tail);
      if (spec.tail === 'curl') add('tail', { ells: [ell(bw + 6, -bh * 0.9, 17, 40, 0.3), ell(bw + 10, -bh * 1.42, 27, 24, 0.2)] }, (x, y) => (y < -bh * 1.3 ? Math.PI + 0.7 : -1.2), 'tail', len.tail);
      // 몸
      add('body', { ells: [ell(0, by, bw, bh), ell(-bw * 0.62, -24, bw * 0.46, 26), ell(bw * 0.62, -24, bw * 0.46, 26)] }, spec.puff ? (x, y) => { const a = radial(0, by - bh * 0.5)(x, y); return a + angDiff(Math.PI / 2, a) * 0.35; } : down(bw * 1.1), 'body', len.body, spec.puff ? { origin: [0, by - bh * 0.5] } : null);
      const lx = bw * 0.4;
      for (const sd of [-1, 1]) add(sd < 0 ? 'legL' : 'legR', { ells: [ell(sd * lx, -48, 20, 46), ell(sd * (lx + 2), -15, 26, 16)] }, (x, y) => Math.PI / 2 - ((x - sd * lx) / 26) * 0.35, 'leg', len.leg);
      // 귀
      const et = spec.ear[0], es = spec.ear[1];
      const pointy = (sd) => {
        const bx = sd * hw * 0.62, tx = sd * (hw * 0.8), ty = hy - hh * 0.72 - es;
        const poly = [[bx - sd * 30, hy - hh * 0.72], [bx - sd * 12, hy - hh * 0.8 - es * 0.55], [tx - sd * 3, ty], [tx + sd * 5, ty + 3], [bx + sd * 32, hy - hh * 0.42 - es * 0.3], [bx + sd * 30, hy - hh * 0.2]];
        add(sd < 0 ? 'earL' : 'earR', { poly }, (x, y) => Math.atan2(ty - y - 6, tx - x) , 'ear', len.ear, { inner: [[bx - sd * 15, hy - hh * 0.72], [tx - sd * 3, ty + es * 0.3 + 5], [bx + sd * 19, hy - hh * 0.45]] });
      };
      const droopy = (sd, L, up) => add(sd < 0 ? 'earL' : 'earR', { ells: [ell(sd * (hw - 4), hy - hh * 0.28 + L * 0.72 - up, 25, L * 0.86, sd * -0.16)] }, (x, y) => Math.PI / 2 - sd * 0.2 - ((x - sd * hw) / 30) * 0.3, 'ear', len.ear, { late: 1 });
      if (et === 'point') { pointy(-1); pointy(1); }
      if (et === 'half') pointy(-1);
      // 머리
      if (spec.crown) add('crown', { ells: [ell(0, hy - hh * 0.78, hw * 0.92, hh * 0.56)] }, radial(0, hy - hh * 0.4), 'crown', len.crown, { origin: [0, hy - hh * 0.4] });
      add('head', { ells: [ell(0, hy, hw, hh)] }, radial(0, ny - 2), 'head', len.head, { origin: [0, ny - 2] });
      if (et === 'drop') { droopy(-1, es, 0); droopy(1, es, 0); }
      if (et === 'half') droopy(1, es * 0.8, 26);
      if (spec.topknot) add('topknot', { ells: [ell(0, hy - hh - 8, 20, 24)] }, (x, y) => -Math.PI / 2 + x * 0.045, 'topknot', len.topknot, { late: 1 });
      if (spec.fringe) add('fringe', { ells: [ell(0, hy - hh * 0.42, hw * 0.78, hh * 0.52)] }, (x) => Math.PI / 2 - (x / hw) * 0.8, 'fringe', len.fringe, { late: 2 });
      const mw = spec.id === 'som' ? 32 : 37;
      add('muzzle', { ells: [ell(0, ny + 11, mw, 23)] }, (x, y) => { const a = Math.atan2(y - ny + 12, x); return a; }, 'muzzle', len.muzzle, { late: 3, origin: [0, ny], color: () => spec.muzzleC });
      this.parts = parts; this.by = {};
      for (const p of parts) {
        p.hairs = plant(p, spec, rnd, step); p.knots = []; p.dirty = true; this.by[p.id] = p;
        const b = bounds(p.shape), pad = p.len + 22; p.box = [b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad];
      }
      this.hairs = []; for (const p of parts) for (const s of p.hairs) { s.part = p; this.hairs.push(s); }
      // 전체 크기(맞춤용)
      this.top = hy - hh - (et === 'point' || et === 'half' ? es * 0.72 + 6 : spec.crown ? hh * 0.5 : spec.topknot ? 34 : 12) - 14;
      this.half = Math.max(bw + (spec.tail === 'none' ? 8 : 50), hw + 26);
      // 거품 자리
      this.foam = [];
      for (let i = 0; i < 230; i++) {
        const s = this.hairs[Math.floor(rnd() * this.hairs.length)];
        if (Math.abs(s.x) < 48 && s.y > hy - 14 && s.y < hy + hh) continue;
        this.foam.push([s.x, s.y, 10 + rnd() * 14]);
      }
      for (let i = 0; i < 12; i++) this.foam.push([(rnd() - 0.5) * hw * 0.9, hy - hh * (0.92 + rnd() * 0.42), 14 + rnd() * 10]);
      this.foam.sort(() => rnd() - 0.5);
    }

    knotSpots() {
      const { hw, hh, hy, bw, bh } = this, s = [
        ['body', -bw * 0.58, -bh * 1.15], ['body', bw * 0.58, -bh * 0.95], ['head', -hw * 0.62, hy - hh * 0.42], ['head', hw * 0.58, hy - hh * 0.5],
        ['body', 0, -bh * 1.3], ['body', -bw * 0.66, -bh * 0.5], ['body', bw * 0.68, -bh * 0.45], ['head', 0, hy - hh * 0.72],
        ['legL', -bw * 0.4, -58], ['legR', bw * 0.4, -52], ['body', 0, -bh * 0.7],
      ];
      if (this.by.tail) s.push(['tail', this.by.tail.shape.ells[0].x + 6, this.by.tail.shape.ells[0].y - 8]);
      if (this.by.earL && this.by.earL.late) s.push(['earL', this.by.earL.shape.ells[0].x, this.by.earL.shape.ells[0].y + 12]);
      if (this.by.earR && this.by.earR.late) s.push(['earR', this.by.earR.shape.ells[0].x, this.by.earR.shape.ells[0].y + 8]);
      if (this.by.crown) s.push(['crown', 10, hy - hh * 1.05]);
      return s;
    }

    tangle(n, rnd) {
      const spots = this.knotSpots().map((s) => [rnd(), s]).sort((a, b) => a[0] - b[0]).map((a) => a[1]);
      this.knots = [];
      for (const [pid, x, y] of spots) {
        if (this.knots.length >= n) break;
        if (this.knots.some((k) => Math.hypot(k.x - x, k.y - y) < 44)) continue;
        const p = this.by[pid], k = { part: p, x: x + (rnd() - 0.5) * 8, y: y + (rnd() - 0.5) * 8, r: 22 + rnd() * 5, hp: 1, grain: 0, seed: 1 + Math.floor(rnd() * 9999), junk: Math.floor(rnd() * 5) };
        k.grain = p.flow(k.x, k.y); k.coat = COAT[p.color(k.x, k.y)]; p.knots.push(k); this.knots.push(k);
      }
      for (const s of this.hairs) {
        if (s.part.id === 'muzzle') { s.mess = 0.25; continue; }
        s.mess = 0.35 + rnd() * 0.5;
        for (const k of this.knots) if (Math.hypot(k.x - s.x, k.y - s.y) < 40) s.mess = 1;
      }
      const hid = (s) => s.part.id === 'muzzle' || (s.part.id === 'body' && Math.hypot(s.x / this.hw, (s.y - this.hy) / this.hh) < 1);
      this.messy = this.hairs.filter((s) => !hid(s)); for (const s of this.hairs) if (hid(s)) s.mess = 0.2; this.mess0 = this.messy.reduce((a, s) => a + s.mess, 0);
      this.touch();
    }
    touch() { for (const p of this.parts) p.dirty = true; }
    smooth() { for (const s of this.hairs) s.mess = 0; for (const p of this.parts) p.knots = []; this.knots = []; this.touch(); }
    setWet(w) { for (const s of this.hairs) s.wet = w; this.touch(); }

    paint(p) {
      const [a, b, c, d] = p.box, r = this.res;
      if (!p.cv) { p.cv = document.createElement('canvas'); p.cv.width = Math.ceil((c - a) * r); p.cv.height = Math.ceil((d - b) * r); }
      const g = p.cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, p.cv.width, p.cv.height);
      g.setTransform(r, 0, 0, r, -a * r, -b * r);
      let wet = 0; for (const s of p.hairs) wet += s.wet; wet /= p.hairs.length || 1;
      const mid = p.hairs.length ? COAT[p.color((a + c) / 2, (b + d) / 2)] : COAT.white;
      if (p.id !== 'fringe') { g.fillStyle = css(mix(mix(mid[0], mid[1], 0.35), [60, 74, 88], wet * 0.35)); pathShape(g, p.shape, 5); g.fill(); }
      for (const s of p.hairs) drawHair(g, s, this.spec.curl);
      if (p.inner) { g.fillStyle = '#e9a39b'; g.beginPath(); const q = p.inner; g.moveTo(q[0][0], q[0][1]); g.quadraticCurveTo((q[0][0] + q[1][0]) / 2 - 1, (q[0][1] + q[1][1]) / 2, q[1][0], q[1][1]); g.quadraticCurveTo((q[2][0] + q[1][0]) / 2 + 2, (q[2][1] + q[1][1]) / 2, q[2][0], q[2][1]); g.fill(); }
      p.dirty = false;
    }

    /* o: {t, mood:'calm|happy|hurt|scared|sleepy', foam:0..1, nails:0..1(긴 정도), acc:bool, wag, tilt, look:[x,y]} */
    draw(g, o) {
      o = o || {}; const t = o.t || 0, spec = this.spec;
      const br = Math.sin(t * 2.1) * 1.2, wag = Math.sin(t * (o.wag ? 13 : 3)) * (o.wag ? 0.16 : 0.04), tilt = (o.tilt || 0) + Math.sin(t * 0.9) * 0.012;
      const put = (p) => { if (p.dirty) this.paint(p); g.drawImage(p.cv, p.box[0], p.box[1], p.box[2] - p.box[0], p.box[3] - p.box[1]); };
      const B = this.by;
      if (B.tail) { g.save(); g.translate(this.bw - 6, -this.bh * 0.55); g.rotate(wag); g.translate(-(this.bw - 6), this.bh * 0.55); put(B.tail); g.restore(); }
      put(B.body); put(B.legL); put(B.legR); this.mats(g, false); this.toes(g, o.nails == null ? 0 : o.nails);
      g.fillStyle = 'rgba(28,44,66,.13)'; g.beginPath(); g.ellipse(0, this.hy + this.hh * 0.94, this.hw * 0.6, 15, 0, 0, TAU); g.fill();
      if (o.acc && spec.acc[0] === 'bandana') this.accessory(g);
      g.save(); g.translate(this.neck[0], this.neck[1] + br); g.rotate(tilt); g.translate(-this.neck[0], -this.neck[1]);
      const up = o.acc && spec.fringe;
      for (const p of this.parts) if (/^ear|^crown/.test(p.id) && !p.late) put(p);
      put(B.head);
      for (const p of this.parts) if (p.late === 1) put(p);
      this.eyes(g, o, up);
      if (B.fringe && !up) put(B.fringe);
      this.mats(g, true); put(B.muzzle); this.nose(g, o);
      if (o.acc && spec.acc[0] === 'bow') this.accessory(g);
      if (spec.topknot && !(o.acc && spec.acc[0] === 'bow')) { g.strokeStyle = '#e8412f'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-11, this.hy - this.hh + 9); g.quadraticCurveTo(0, this.hy - this.hh + 13, 11, this.hy - this.hh + 9); g.stroke(); }
      g.restore();
      if (o.acc && spec.acc[0] === 'bowtie') this.accessory(g);
      if (o.foam > 0) this.suds(g, o.foam, t);
    }
    // 매듭은 다른 부위에 가려지지 않게 따로 올린다. 상태가 바뀔 때만 다시 그린다
    mats(g, head) {
      for (const p of this.parts) if (/^(head|ear|crown|fringe|topknot)/.test(p.id) === head) for (const k of p.knots) if (k.hp > 0) {
        const q = Math.ceil(k.hp * 14), r = this.res;
        if (k.q !== q || k.res !== r) {
          k.q = q; k.res = r; k.cv = k.cv || document.createElement('canvas'); k.cv.width = k.cv.height = Math.ceil(110 * r);
          const c = k.cv.getContext('2d'); c.setTransform(r, 0, 0, r, (55 - k.x) * r, (55 - k.y) * r); drawKnot(c, k, k.coat);
        }
        g.drawImage(k.cv, k.x - 55, k.y - 55, 110, 110);
      }
    }
    toes(g, long) {
      const lx = this.bw * 0.4, dark = this.spec.darkNail;
      for (const sd of [-1, 1]) {
        const cx = sd * (lx + 2);
        for (let i = -1; i <= 1; i++) {
          const x = cx + i * 14, y = -5 - Math.abs(i) * 1.5, L = 4 + long * 11;
          g.fillStyle = dark ? '#37333c' : '#e9c9a4'; g.beginPath(); g.moveTo(x - 4, y); g.quadraticCurveTo(x - 4, y + L * 0.8, x + i * 2, y + L); g.quadraticCurveTo(x + 5, y + L * 0.5, x + 4, y); g.fill();
        }
        g.strokeStyle = 'rgba(40,36,48,.42)'; g.lineWidth = 2.2; g.lineCap = 'round';
        for (const i of [-1, 1]) { g.beginPath(); g.moveTo(cx + i * 7, -3); g.quadraticCurveTo(cx + i * 6, -10, cx + i * 8, -16); g.stroke(); }
      }
    }
    eyes(g, o, up) {
      const m = o.mood || 'calm', dx = this.hw * 0.4, y = this.hy + this.hh * 0.02, lk = o.look || [0, 0];
      const lightRing = this.spec.colors('head', dx, 0); const dk = ['choco', 'steel', 'ash'].includes(lightRing);
      for (const sd of [-1, 1]) {
        g.save(); g.translate(sd * dx, y);
        g.lineCap = 'round'; g.lineJoin = 'round';
        if (m === 'hurt' || m === 'happy' || m === 'sleepy') {
          g.strokeStyle = dk ? '#1a0f0a' : '#2a2230'; g.lineWidth = 5; g.beginPath();
          if (m === 'hurt') { g.moveTo(-sd * -10, -8); g.lineTo(-sd * 6, 0); g.lineTo(-sd * -10, 8); }
          else if (m === 'happy') { g.arc(0, 5, 11, Math.PI * 1.12, Math.PI * 1.88); }
          else { g.arc(0, -4, 11, Math.PI * 0.14, Math.PI * 0.86); }
          g.stroke();
        } else {
          const r = m === 'scared' ? 14 : up ? 14.5 : 11.5;
          if (dk) { g.fillStyle = 'rgba(255,214,170,.28)'; g.beginPath(); g.arc(0, 0, r + 3, 0, TAU); g.fill(); }
          if (m === 'scared') { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r + 2, 0, TAU); g.fill(); }
          g.fillStyle = '#221a26'; g.beginPath(); g.arc(m === 'scared' ? lk[0] * 3 : 0, 0, m === 'scared' ? 8 : r, 0, TAU); g.fill();
          if (m !== 'scared') { g.fillStyle = '#5b3624'; g.beginPath(); g.arc(0, r * 0.3, r * 0.6, 0.2, Math.PI - 0.2); g.fill(); }
          g.fillStyle = '#fff'; g.beginPath(); g.arc(-r * 0.3 + lk[0] * 2, -r * 0.35 + lk[1] * 2, r * 0.3, 0, TAU); g.fill();
          if (m !== 'scared') { g.beginPath(); g.arc(r * 0.35, r * 0.3, r * 0.13, 0, TAU); g.fill(); }
          if (m === 'scared') { g.strokeStyle = 'rgba(42,34,48,.75)'; g.lineWidth = 4; g.beginPath(); g.moveTo(-sd * 9 , -24); g.lineTo(sd * 9, -18); g.stroke(); }
        }
        g.restore();
      }
    }
    nose(g, o) {
      const y = this.ny, m = o.mood || 'calm', dark = this.spec.muzzleC === 'mask' || this.spec.muzzleC === 'choco', ink = dark ? '#160d0b' : '#2a2230';
      g.lineCap = 'round'; g.lineJoin = 'round';
      if (m === 'happy' || (o.smile && m === 'calm')) { g.fillStyle = '#7c2733'; g.beginPath(); g.moveTo(-13, y + 19); g.quadraticCurveTo(0, y + 25, 13, y + 19); g.quadraticCurveTo(11, y + 37, 0, y + 38); g.quadraticCurveTo(-11, y + 37, -13, y + 19); g.fill(); g.fillStyle = '#f0788a'; g.beginPath(); g.ellipse(0, y + 34, 8, 9 + Math.sin((o.t || 0) * 9) * 1.4, 0, 0, TAU); g.fill(); }
      g.strokeStyle = ink; g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, y + 6); g.lineTo(0, y + 16);
      if (m === 'hurt' || m === 'scared') { g.moveTo(-15, y + 26); g.quadraticCurveTo(-8, y + 17, 0, y + 21); g.quadraticCurveTo(8, y + 25, 15, y + 18); }
      else { g.moveTo(-16, y + 15); g.quadraticCurveTo(-9, y + 25, 0, y + 16); g.quadraticCurveTo(9, y + 25, 16, y + 15); }
      g.stroke();
      g.fillStyle = ink; g.beginPath(); g.moveTo(-13, y - 5); g.quadraticCurveTo(0, y - 12, 13, y - 5); g.quadraticCurveTo(13, y + 4, 0, y + 9); g.quadraticCurveTo(-13, y + 4, -13, y - 5); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-4, y - 4.5, 4, 2, -0.2, 0, TAU); g.fill();
      if (m === 'hurt') { g.fillStyle = '#6ec5ee'; for (const sd of [-1, 1]) { const x = sd * (this.hw * 0.4 + 12), ty = this.hy + 14; g.beginPath(); g.moveTo(x, ty - 9); g.quadraticCurveTo(x + 7, ty + 3, x, ty + 7); g.quadraticCurveTo(x - 7, ty + 3, x, ty - 9); g.fill(); } }
    }
    accessory(g) {
      const [type, col] = this.spec.acc, y = this.neck[1];
      g.save(); g.lineJoin = 'round';
      if (type === 'bandana') {
        const w = this.hw * 0.62; g.fillStyle = col; g.beginPath(); g.moveTo(-w, y - 6); g.quadraticCurveTo(0, y + 14, w, y - 6); g.quadraticCurveTo(w * 0.5, y + 34, 0, y + 58); g.quadraticCurveTo(-w * 0.5, y + 34, -w, y - 6); g.fill();
        g.fillStyle = '#fff'; for (const [a, b] of [[-22, 14], [0, 20], [22, 14], [-11, 30], [11, 30], [0, 43]]) { g.beginPath(); g.arc(a, y + b, 3.2, 0, TAU); g.fill(); }
      } else {
        const bow = type === 'bow', cy = bow ? this.hy - this.hh * (this.spec.fringe ? 0.7 : 0.88) : y + 30, cx = bow && !this.spec.topknot && !this.spec.fringe ? this.hw * 0.42 : 0, s = bow ? 1.15 : 0.95;
        g.translate(cx, cy); g.scale(s, s); if (cx) g.rotate(0.35);
        g.fillStyle = col; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(sd * 14, -20, sd * 32, -15); g.quadraticCurveTo(sd * 37, 0, sd * 32, 15); g.quadraticCurveTo(sd * 14, 20, 0, 0); g.fill(); }
        g.fillStyle = 'rgba(20,30,60,.22)'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 6, 0); g.lineTo(sd * 23, -5); g.lineTo(sd * 23, 5); g.fill(); }
        g.fillStyle = col; g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(-2, -3, 3, 0, TAU); g.fill();
      }
      g.restore();
    }
    suds(g, f, t) {
      const n = Math.floor(this.foam.length * clamp(f, 0, 1));
      g.fillStyle = '#a9d3e4'; for (let i = 0; i < n; i++) { const b = this.foam[i]; g.beginPath(); g.arc(b[0] + 1.5, b[1] + 3, b[2], 0, TAU); g.fill(); }
      g.fillStyle = '#fbfeff'; for (let i = 0; i < n; i++) { const b = this.foam[i]; g.beginPath(); g.arc(b[0], b[1], b[2] * (0.95 + 0.05 * Math.sin(t * 3 + i)), 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(103,176,205,.6)'; g.lineWidth = 1.6; for (let i = 0; i < n; i += 3) { const b = this.foam[i]; g.beginPath(); g.arc(b[0], b[1], b[2] * 0.62, 0.4, 1.9); g.stroke(); }
    }
    snapshot(w, h, o, bg) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
      const s = Math.min((w * 0.92) / (this.half * 2), (h * 0.9) / -this.top);
      g.translate(w / 2 - (this.by.tail ? 10 * s : 0), h * 0.96); g.scale(s, s); this.draw(g, o || {}); return c;
    }
    portrait(w, h, o, bg) { // 얼굴 위주
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
      const s = Math.min(w / (this.hw * 2 + 62), h / (this.hh * 2 + 78));
      g.translate(w / 2, h * 0.56 - this.hy * s); g.scale(s, s); this.draw(g, o || {}); return c;
    }
  }

  // ---------- 발 클로즈업 (발톱 4개, 아래로 뻗음) ----------
  class Paw {
    constructor(spec, seed, res, flip) {
      const rnd = PG.rng(seed), kind = spec.colors('leg', 0, -10); this.spec = spec; this.res = res; this.flip = flip;
      this.toeX = [-108, -37, 37, 108]; this.toeY = [-34, -8, -8, -34];
      const shape = { ells: [ell(0, -150, 118, 96), ell(0, -230, 88, 110), ell(0, -360, 84, 150)].concat(this.toeX.map((x, i) => ell(x, this.toeY[i] - 34, 40, 50))) };
      const L = clamp(spec.len.leg * 1.4, 22, 32);
      this.p = { shape, flow: (x, y) => Math.PI / 2 - (x / 150) * 0.32, len: L, color: () => kind };
      this.hairs = plant(this.p, spec, rnd, 13);
      this.hairs.forEach((s) => { s.w *= 1.9; s.len *= s.y > -70 ? 0.6 : 1; });
      this.box = [-190, -470, 190, 60];
    }
    draw(g) {
      const [a, b, c, d] = this.box;
      if (!this.cv) {
        this.cv = document.createElement('canvas'); this.cv.width = (c - a) * this.res; this.cv.height = (d - b) * this.res;
        const q = this.cv.getContext('2d'); q.setTransform(this.res, 0, 0, this.res, -a * this.res, -b * this.res);
        const coat = COAT[this.p.color()]; q.fillStyle = css(mix(coat[0], coat[1], 0.4)); pathShape(q, this.p.shape, 6); q.fill();
        for (const s of this.hairs) drawHair(q, s, this.spec.curl);
        q.strokeStyle = 'rgba(40,36,48,.5)'; q.lineWidth = 6; q.lineCap = 'round';
        for (const x of [-73, 0, 73]) { q.beginPath(); q.moveTo(x, -38); q.quadraticCurveTo(x * 0.97, -68, x * 0.9, -92); q.stroke(); }
      }
      g.drawImage(this.cv, a, b, c - a, d - b);
    }
  }

  PG.Dog = Dog; PG.Paw = Paw; PG.util = { clamp, lerp, angDiff, TAU, css, mix, hex, drawJunk, COAT };
})();
