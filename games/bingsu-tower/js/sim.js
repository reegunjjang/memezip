'use strict';
/* 규칙만 담는다. 화면과 소리는 ev 목록을 읽어 간다 */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./data.js'));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const won = n => Math.round(n / 100) * 100;
const TOL = 9, BASE_SUP = 72, FLOW = 5400, POUR = 0.95, POUR_LO = 0.55, POUR_HI = 0.86;
const domeAt = (i, big) => { const u = (i + 0.5) / COLS * 2 - 1; return DOME[big ? 'b' : 'n'] * Math.pow(Math.max(0, 1 - u * u), 0.72); };
const lcs = (a, b) => { const d = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0)); for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1]); return d[a.length][b.length]; };

class Bowl {
  constructor() { this.ice = null; this.h = new Float32Array(COLS).fill(-DIP); this.stack = []; this.fresh = 1; this.lean = 0; this.falls = 0; this.top = false; this.flat = 0; }
  get used() { return !!this.ice; }
  fill(big) { let a = 0, b = 0; for (let i = 0; i < COLS; i++) { const t = domeAt(i, big); a += Math.min(this.h[i], t) + DIP; b += t + DIP; } return a / b; }
  /* 녹은 만큼 낮아진 봉우리 */
  sink() { return 0.42 + 0.58 * this.fresh; }
  moundTop() { let s = 0, n = 0; for (let i = COLS / 2 - 7; i < COLS / 2 + 7; i++) { s += this.h[i]; n++; } return Math.max(0, s / n) * this.sink(); }
  pour(x, amt) {
    let w = 0; const g = []; for (let i = 0; i < COLS; i++) { const cx = (i + 0.5) / COLS * 2 * R - R, d = (cx - x) / 15, v = Math.exp(-d * d); g.push(v); }
    const full = 15 * Math.sqrt(Math.PI) / (2 * R / COLS); for (const v of g) w += v;
    for (let i = 0; i < COLS; i++) this.h[i] += g[i] / full * amt / (2 * R / COLS);
    this.settle(); return w / full;
  }
  /* 눈은 가파르게 쌓이다가 무너진다 */
  settle() {
    const h = this.h, m = 1.25 * (2 * R / COLS);
    for (let k = 0; k < 10; k++) {
      let mv = false;
      for (let i = 0; i < COLS - 1; i++) { const d = h[i] - h[i + 1]; if (d > m) { const q = (d - m) * 0.5; h[i] -= q; h[i + 1] += q; mv = true; } else if (d < -m) { const q = (-d - m) * 0.5; h[i] += q; h[i + 1] -= q; mv = true; } }
      if (h[0] > 5) h[0] = 5; if (h[COLS - 1] > 5) h[COLS - 1] = 5;
      if (!mv) break;
    }
  }
  /* 첫 토핑 직전에 두드려 둥글게 다듬는다. 양은 그대로 */
  tamp() { const big = this.fill(true) > 0.8 || this.h[COLS / 2] > DOME.n * 1.35 && this.fill(false) > 0.97, q = Math.min(1, this.fill(big)); let a = 0, b = 0; const n = []; for (let i = 0; i < COLS; i++) { n[i] = this.h[i] * 0.3 + ((domeAt(i, big) + DIP) * q - DIP) * 0.7; a += this.h[i] + DIP; b += n[i] + DIP; } const k = Math.min(1.06, a / b); for (let i = 0; i < COLS; i++) this.h[i] = (n[i] + DIP) * k - DIP; }
  /* 좌우로 쏠린 정도 -1..1 */
  bias() { let l = 0, r = 0; for (let i = 0; i < COLS / 2; i++) { l += this.h[i] + DIP; r += this.h[COLS - 1 - i] + DIP; } return (r - l) / Math.max(1, r + l); }
  /* 각 층의 위치. sway는 100 높이당 옆으로 밀린 거리 */
  places(sway) {
    const base = this.moundTop(), tilt = this.lean * (1 + (1 - this.fresh) * 1.1), out = []; let y = 0, x = 0;
    for (const p of this.stack) { x += p.d; const m = y + TOP[p.k].h / 2; out.push({ k: p.k, p, y: base + y, cx: x + tilt * m + sway * Math.pow(m / 100, 1.25) }); y += TOP[p.k].h; }
    return { base, list: out, h: y, topX: x + tilt * y + sway * Math.pow(y / 100, 1.25), topY: base + y };
  }
  support() { for (let i = this.stack.length - 1; i >= 0; i--) if (this.stack[i].k !== 'milk') return TOP[this.stack[i].k].sup; return BASE_SUP; }
  /* 위험도: 1을 넘으면 그 층 위가 무너진다 */
  danger(pl) {
    let worst = 0, at = 0, wx = 0, wt = 0; const L = pl.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const t = TOP[L[i].k]; if (L[i].k === 'milk') continue; wx += L[i].cx * t.wt; wt += t.wt;
      let j = i - 1, glue = false; while (j >= 0 && L[j].k === 'milk') { glue = true; j--; }
      const sx = j >= 0 ? L[j].cx : 0, sup = (j >= 0 ? TOP[L[j].k].sup : BASE_SUP) * (glue ? 1.35 : 1), r = (wx / wt - sx) / sup;
      if (Math.abs(r) > Math.abs(worst)) { worst = r; at = i; }
    }
    return { v: worst, at };
  }
}

class Sim {
  constructor(stage, ups, rnd) {
    this.st = stage; this.rnd = rnd || Math.random; const u = k => UPV[k][(ups && ups[k]) || 0];
    this.k = { motor: u('motor'), melt: u('bowl'), hand: u('hand'), pat: u('chair'), tip: u('coupon') };
    this.t = 0; this.money = 0; this.hearts = 5; this.cust = [null, null, null]; this.sel = -1; this.next = 0.8; this.came = 0; this.uid = 0;
    this.bowl = new Bowl(); this.box = null; this.bx = 0; this.bto = 0; this.iceKind = 'milk'; this.shaving = false; this.crank = 0;
    this.hang = null; this.fall = null; this.sway = 0; this.sv = 0; this.tip = 0; this.dng = { v: 0, at: 0 };
    this.chain = 0; this.event = null; this.evNext = this.st.endless ? 45 : 22; this.evIdx = 0; this.over = null; this.ev = [];
    this.stat = { served: 0, S: 0, A: 0, B: 0, C: 0, X: 0, angry: 0, perfect: 0, drops: 0, falls: 0, tall: 0, chain: 0, tips: 0 };
  }
  emit(k, d) { this.ev.push(Object.assign({ k }, d)); }
  get order() { const c = this.cust[this.sel]; return c && c.state === 'wait' ? c.order : null; }
  get lvl() { return this.st.endless ? Math.min(1, this.t / 210) : 0; }
  /* 무한 모드 후반의 추가 압박 */
  get deep() { return this.st.endless ? 1 + Math.max(0, this.t - 180) / 200 : 1; }
  meltRate() { const o = this.order; return 0.0125 * this.st.melt * this.k.melt * (1 + this.lvl * 0.5) * (this.event && this.event.k === 'heat' && this.event.on ? 2 : 1) * (this.bowl.flood ? 1.35 : 1); }

  makeOrder(type) {
    const s = this.st, r = this.rnd, hi = s.endless ? 3 + Math.floor(this.lvl * 4) : s.lay[1], lo = s.endless ? 2 + Math.floor(this.lvl * 2) : s.lay[0];
    const pool = MENU.filter(m => m.l.length >= lo && m.l.length <= hi && m.l.every(k => s.tops.includes(k)) && (!m.ice || (s.ices || ['milk']).includes(m.ice)));
    let o; const last = this.last;
    const fresh = s.learn.filter(k => TOP[k]), want = fresh.length && r() < 0.6 ? fresh[Math.floor(r() * fresh.length)] : null;
    if (pool.length && r() < 0.68) {
      let p = want ? pool.filter(m => m.l.includes(want)) : pool; if (!p.length) p = pool; const q = p.filter(m => m.n !== last); if (q.length) p = q;
      const m = p[Math.floor(r() * p.length)]; o = { name: m.n, layers: m.l.slice(), ice: m.ice };
    } else {
      const n = lo + Math.floor(r() * (hi - lo + 1)), L = [];
      while (L.length < n) { let c = s.tops[Math.floor(r() * s.tops.length)]; const p = L[L.length - 1];
        if (c === 'milk' && (!L.length || p === 'milk' || L.includes('milk'))) continue;
        if (c === p && L[L.length - 2] === p) continue; if ((c === 'tteok' || c === 'cream') && L.length < n - 2) continue; L.push(c); }
      if (want && !L.includes(want) && !(want === 'milk' && n < 2)) L[want === 'milk' ? Math.max(1, n - 1) : n - 1] = want;
      o = { name: FREE_NAMES[Math.floor(r() * FREE_NAMES.length)], layers: L };
    }
    this.last = o.name; const ices = s.ices || ['milk'];
    o.ice = o.ice || (r() < 0.5 ? 'milk' : ices[Math.floor(r() * ices.length)]); o.big = r() < (s.big || 0);
    o.price = ICE[o.ice].price + (o.big ? 1800 : 0) + o.layers.reduce((a, k) => a + TOP[k].price, 0); return o;
  }
  spawn() {
    const i = [1, 0, 2].find(i => !this.cust[i]); if (i === undefined) return false; const s = this.st;
    let f = s.folk; const now = this.cust.filter(Boolean).map(c => c.type), g = f.filter(x => !now.includes(x)); if (g.length) f = g;
    const type = f[Math.floor(this.rnd() * f.length)], T = FOLK[type], order = this.makeOrder(type);
    const max = (s.pat * (1 - this.lvl * 0.2) + order.layers.length * 2) / Math.pow(this.deep, 0.7) * T.pat * this.k.pat;
    this.cust[i] = { id: ++this.uid, type, order, pat: max, max, state: 'wait', t: 0, say: T.say[Math.floor(this.rnd() * T.say.length)] };
    this.came++; this.emit('come', { i, type }); if (!this.order) this.select(i, true); return true;
  }
  select(i, auto) { const c = this.cust[i]; if (!c || c.state !== 'wait') return false; if (this.sel !== i) { this.sel = i; this.emit('select', { i, auto }); } return true; }
  autoSel() { let b = -1, m = 1e9; this.cust.forEach((c, i) => { if (c && c.state === 'wait' && c.pat < m) { m = c.pat; b = i; } }); this.sel = -1; if (b >= 0) this.select(b, true); }

  /* 얼음 */
  setIce(k) { if (this.bowl.used || !(this.st.ices || ['milk']).includes(k)) return false; this.iceKind = k; this.emit('ice', { ice: k }); return true; }
  shave(on) { if (this.over || this.bowl.top) { this.shaving = false; return; } this.shaving = on; if (on && this.dark) { this.crank = Math.min(0.5, this.crank + 0.26); this.emit('crank'); } }
  get dark() { return !!(this.event && this.event.k === 'dark' && this.event.on); }
  moveBowl(x) { this.bto = clamp(x, -85, 85); }

  /* 토핑 */
  pick(k) {
    if (this.over || !this.st.tops.includes(k)) return 'no'; const b = this.bowl;
    if (!b.used || b.fill(false) < 0.5) { this.emit('needice'); return 'needice'; }
    if (!b.top) { b.top = true; b.lean = clamp(b.bias() * 0.55, -0.16, 0.16); b.tamp(); this.shaving = false; this.bto = 0; this.emit('tamp'); }
    if (this.fall) return 'busy';
    if (this.hang && this.hang.k === k) { if (k !== 'milk') { this.drop(); return 'drop'; } return 'same'; }
    if (this.hang && this.hang.k === 'milk' && this.hang.amt > 0) this.endPour(true);
    if (k === 'milk' && !b.stack.length) { this.emit('nomilk'); return 'nomilk'; }
    if (b.stack.length >= 9) { this.emit('full'); return 'full'; }
    this.hang = k === 'milk' ? { k, amt: 0, on: false, t: 0 } : { k, ph: this.rnd() < 0.5 ? -Math.PI / 2 : Math.PI / 2, x: 0, t: 0 }; this.swing(0); this.emit('pick', { top: k }); return 'pick';
  }
  swing(dt) { const h = this.hang; if (!h || h.k === 'milk') return; const [a, p] = this.st.swing, q = (1 - this.lvl * 0.15) / Math.pow(this.deep, 0.3); h.t += dt; h.ph += dt * Math.PI * 2 / (p * q * this.k.hand); h.x = Math.sin(h.ph) * a; }
  drop() { const h = this.hang; if (!h || h.k === 'milk' || this.fall) return false; this.fall = { k: h.k, x: h.x, t: 0, len: 0.16 }; this.hang = null; this.emit('release', { top: h.k }); return true; }
  pouring(on) { const h = this.hang; if (!h || h.k !== 'milk') return; if (on) { h.on = true; } else if (h.on) { h.on = false; if (h.amt >= POUR_LO) this.endPour(); } }
  endPour(force) {
    const h = this.hang; this.hang = null; const b = this.bowl; if (h.amt < 0.12) return; const ok = h.amt >= POUR_LO && h.amt <= POUR_HI, over = h.amt > POUR_HI;
    b.stack.push({ k: 'milk', d: 0, q: ok ? 1 : over ? 0.55 : 0.5, perf: ok }); if (over) b.flood = 1;
    for (const p of b.stack) p.d *= 0.55; this.sv *= 0.4; this.stat.drops++; if (ok) this.stat.perfect++; this.emit('milk', { ok, over }); this.tall();
  }
  tall() { const n = this.bowl.stack.length; if (n > this.stat.tall) this.stat.tall = n; }
  land() {
    const f = this.fall, b = this.bowl, T = TOP[f.k]; this.fall = null; const pl = b.places(this.sway), sup = b.support(), glue = b.stack.length && b.stack[b.stack.length - 1].k === 'milk', tol = TOL * (glue ? 1.25 : 1);
    let d = f.x - pl.topX; const ad = Math.abs(d); this.stat.drops++;
    if (ad > sup * 0.92) { b.falls++; this.stat.falls++; this.sv += Math.sign(d) * 14; this.emit('miss', { top: f.k, x: f.x, y: pl.topY, dir: Math.sign(d) }); return; }
    const perf = ad <= tol; if (perf) { d *= 0.15; this.stat.perfect++; } else if (f.k === 'tteok') d *= 1.18; else if (f.k === 'mango') d *= 1.08;
    b.stack.push({ k: f.k, d, q: perf ? 1 : 1 - Math.min(1, ad / sup) * 0.6, perf });
    b.row = perf ? (b.row || 0) + 1 : 0; this.sv += d * 1.1 * (glue ? 0.5 : 1); this.emit('land', { top: f.k, perf, row: b.row, x: f.x, y: pl.topY, off: ad / sup }); this.tall();
  }
  scoop() { const b = this.bowl; if (this.hang) { if (this.hang.k === 'milk' && this.hang.amt > 0.12) { this.endPour(); } else { this.hang = null; this.emit('scoop', { hang: 1 }); return true; } } if (!b.stack.length) return false; const p = b.stack.pop(); b.row = 0; this.emit('scoop', { top: p.k }); return true; }
  dump() { if (!this.bowl.used) return false; this.hang = this.fall = null; this.emit('dump'); this.fresh(); return true; }
  fresh(b) { this.bowl = b || new Bowl(); this.bx = b ? 0 : -260; this.bto = 0; this.sway = this.sv = 0; this.tip = 0; this.dng = { v: 0, at: 0 }; this.shaving = false; this.hang = this.fall = null; }
  freeze() {
    if (!this.st.freezer || this.fall) return false; if (this.hang) { if (this.hang.k === 'milk' && this.hang.amt > 0.12) this.endPour(); else this.hang = null; }
    const b = this.bowl, o = this.box; if (!b.used && !o) return false; this.box = b.used ? b : null; this.fresh(o); this.emit('freeze', { put: b.used, got: !!o }); return true;
  }

  judge(order, b) {
    const L = b.stack.map(p => p.k), m = Math.max(L.length, order.layers.length), hit = m ? lcs(L, order.layers) / m : 1, ice = b.ice === order.ice, fq = clamp(b.fill(order.big) / 0.93, 0, 1);
    const neat = clamp((b.stack.length ? b.stack.reduce((a, p) => a + p.q, 0) / b.stack.length : 0) - b.falls * 0.07, 0, 1), fr = clamp(b.fresh / 0.8, 0, 1);
    let q = hit * 0.44 + neat * 0.27 + fr * 0.15 + fq * 0.14; if (!ice) q -= 0.16;
    let g = q >= 0.93 && hit === 1 && ice && neat >= 0.82 && !b.falls ? 'S' : q >= 0.83 ? 'A' : q >= 0.7 ? 'B' : 'C'; if (hit < 0.5 || b.fresh < 0.1 || fq < 0.5 || !L.length) g = 'X';
    const why = g === 'X' ? (!L.length ? '토핑이 없다' : b.fresh < 0.1 ? '다 녹았다' : fq < 0.5 ? '얼음이 모자라다' : '주문과 다르다') : !ice ? '얼음 종류가 다르다' : hit < 1 ? '층이 다르다' : fq < 0.85 ? '얼음이 적다' : fr < 0.75 ? '조금 녹았다' : neat < 0.7 ? '삐뚤빼뚤' : '';
    return { g, q, hit, ice, fq, neat, fr, why };
  }
  serve() {
    if (this.over || this.fall) return null; const c = this.cust[this.sel], b = this.bowl; if (!c || c.state !== 'wait') { this.emit('nobody'); return null; }
    if (!b.used || !b.top) { this.emit('notyet'); return null; }
    if (this.hang) { if (this.hang.k === 'milk' && this.hang.amt > 0.12) this.endPour(); else this.hang = null; }
    const j = this.judge(c.order, b), o = c.order; this.stat[j.g]++;
    if (j.g === 'X') { c.pat = Math.max(4, c.pat - c.max * 0.3); this.chain = 0; this.emit('refuse', { i: this.sel, why: j.why, bowl: b }); this.fresh(); return j; }
    const pay = won(o.price * (0.4 + 0.6 * j.hit) * (0.6 + 0.4 * j.fr) * (0.7 + 0.3 * j.fq) * (j.ice ? 1 : 0.7));
    this.chain = j.g === 'S' ? this.chain + 1 : j.g === 'A' ? this.chain : 0; this.stat.chain = Math.max(this.stat.chain, this.chain);
    const tip = won(o.price * ({ S: 0.4, A: 0.18, B: 0.05, C: 0 }[j.g] * (1 + 0.12 * Math.min(5, this.chain)) + ('SA'.includes(j.g) ? 0.12 * c.pat / c.max : 0)) * FOLK[c.type].tip * this.k.tip);
    this.money += pay + tip; this.stat.tips += tip; this.stat.served++; c.state = 'happy'; c.t = 0; c.grade = j.g;
    this.emit('serve', { i: this.sel, j, pay, tip, chain: this.chain, bowl: b, sway: this.sway }); this.fresh(); this.autoSel(); return j;
  }

  events(dt) {
    const s = this.st; if (!s.ev) return; const e = this.event;
    if (!e) { this.evNext -= dt; if (this.evNext <= 0 && this.t < s.time - 10) { const k = s.ev[this.evIdx++ % s.ev.length]; this.event = { k, warn: 2.4, t: { heat: 13, truck: 4.5, dark: 12 }[k], on: false }; this.emit('warn', { e: k }); } return; }
    if (!e.on) { e.warn -= dt; if (e.warn <= 0) { e.on = true; if (e.k === 'dark') this.shaving = false; this.emit('event', { e: e.k }); } return; }
    e.t -= dt; if (e.t <= 0) { this.emit('calm', { e: e.k }); this.event = null; this.evNext = s.endless ? 26 : 17; }
  }
  step(dt) {
    if (this.over) return; this.t += dt; const s = this.st, b = this.bowl;
    this.events(dt);
    /* 손님 */
    if (this.t < s.time) { this.next -= dt; const n = this.cust.filter(Boolean).length; if (this.next <= 0 || (!n && this.next > 1.2 && this.came)) { if (this.next > 1.2) this.next = 1.2; else if (this.spawn()) this.next = s.gap * (1 - this.lvl * 0.25) / Math.pow(this.deep, 0.5) * (0.85 + this.rnd() * 0.3) * (this.came === 1 ? 1.3 : 1); else this.next = 0.5; } }
    this.cust.forEach((c, i) => {
      if (!c) return; c.t += dt;
      if (c.state === 'wait') { c.pat -= dt; if (c.pat <= 0) { c.state = 'angry'; c.t = 0; this.hearts--; this.stat.angry++; this.chain = 0; this.emit('angry', { i }); if (this.sel === i) this.autoSel(); } }
      else if (c.t > 1.5) { this.cust[i] = null; }
    });
    if (this.sel >= 0 && !this.order) this.autoSel();
    /* 그릇과 얼음 */
    this.bx += (this.bto - this.bx) * Math.min(1, dt * 13);
    if (this.crank > 0) this.crank -= dt;
    const run = !b.top && (this.dark ? this.crank > 0 : this.shaving) && Math.abs(this.bx) < 130; this.running = run;
    if (run) { if (!b.ice) { b.ice = this.iceKind; this.emit('start'); } b.pour(-this.bx, FLOW * this.k.motor * (this.dark ? 1.15 : 1) * dt); }
    if (b.used) { b.fresh = Math.max(0, b.fresh - this.meltRate() * dt * (run ? 0.3 : 1)); if (b.fresh < 0.35 && !b.low) { b.low = 1; this.emit('melting'); } }
    if (this.box) this.box.fresh = Math.max(0, this.box.fresh - 0.0011 * dt);
    /* 토핑 */
    this.swing(dt); const h = this.hang; if (h && h.k === 'milk' && h.on) { h.amt += POUR * dt; if (h.amt >= 1.2) { h.on = false; this.endPour(); } }
    if (this.fall) { this.fall.t += dt; if (this.fall.t >= this.fall.len) this.land(); }
    /* 흔들림 */
    const shake = this.event && this.event.k === 'truck' && this.event.on, glue = b.stack.some(p => p.k === 'milk') ? 0.55 : 1;
    if (shake) this.sv += Math.sin(this.t * 7.2) * 95 * dt * glue; this.sv += (-42 * this.sway - (shake ? 3.2 : 2.6) * this.sv) * dt; this.sway += this.sv * dt;
    if (b.top && b.stack.length) {
      this.dng = b.danger(b.places(this.sway)); const v = Math.abs(this.dng.v);
      if (v > 1) this.tip += dt; else this.tip = Math.max(0, this.tip - dt * 2);
      if (this.tip > 0.22) { const at = this.dng.at, pl = b.places(this.sway), gone = b.stack.splice(at); b.falls += gone.length; b.row = 0; this.stat.falls += gone.length; this.tip = 0; this.sv *= 0.3; this.emit('topple', { list: pl.list.slice(at), dir: Math.sign(this.dng.v) }); this.dng = { v: 0, at: 0 }; }
    } else { this.dng = { v: 0, at: 0 }; this.tip = 0; }
    if (this.hearts <= 0) return this.end(false, '하트가 다 녹았다');
    if (this.t >= s.time) { if (!this.closed) { this.closed = true; this.emit('close'); } if (!this.cust.some(c => c)) this.end(this.money >= s.goal, this.money >= s.goal ? '' : '목표 매출에 못 미쳤다'); }
  }
  end(win, why) { if (this.over) return; if (this.st.endless) win = true; const g = this.st.goal, stars = this.st.endless ? 0 : win ? STAR.filter(m => this.money >= g * m).length : 0; this.over = { win, why, stars }; this.emit('over'); }
}
if (typeof module !== 'undefined') module.exports = { Sim, Bowl, TOL, POUR_LO, POUR_HI };
