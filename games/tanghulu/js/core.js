/* 게임 규칙. 화면과 소리를 전혀 모르는 순수 로직이라 Node에서도 돌아갑니다. */
'use strict';
if (typeof module !== 'undefined') Object.assign(globalThis, require('./data.js'));

const IDEAL = 155, CENTER = 0.62, TH_MAX = 1.2, SEATS = 3, SLOTS = 3;

/* 온도가 이상적일수록 1, 벗어나면 바삭 칸이 줄어 0이 됩니다 */
function heatFit(T) {
  const d = Math.abs(T - IDEAL);
  if (d <= 7) return 1;
  if (d >= 22) return 0;
  return 1 - (d - 7) / 15;
}

class Kitchen {
  constructor(o) {
    this.stage = o.stage;                     // 0..9, 무한 모드는 -1
    this.endless = o.stage < 0;
    this.cfg = this.endless ? ENDLESS : STAGES[o.stage];
    this.up = Object.assign({ pot: 0, ice: 0, wifi: 0, wrist: 0 }, o.up);
    this.rng = o.rng || Math.random;
    this.emit = o.emit || (() => {});
    this.t = 0; this.money = 0; this.combo = 0; this.bestCombo = 0;
    this.stat = { sold: 0, perfect: 0, good: 0, runny: 0, lumpy: 0, burnt: 0, left: 0, dump: 0 };
    this.T = IDEAL; this.flame = false; this.phase = this.rng() * 6;
    this.hand = []; this.pan = null; this.ice = Array(SLOTS).fill(null);
    this.seats = Array(SEATS).fill(null);
    this.ev = null; this.evNext = this.cfg.events ? this.pick(this.cfg.every) : Infinity;
    this.spawnT = 0.5; this.uid = 1; this.over = null; this.endT = 0;
    this.rating = 5; this.day = 1; this.reviews = [];
    this.coolTime = 2.2 - 0.35 * this.up.ice;
    this.queue = this.endless ? [] : this.makeQueue();
    this.total = this.queue.length;
    const base = this.queue.reduce((s, g) => s + g.orders.reduce((a, q) => a + q.length * 1000, 0) * (g.boss ? 1.5 : 1), 0);
    this.goals = [0.55, 0.88, 1.12].map(k => Math.round(base * k / 500) * 500);
  }
  pick(r) { return r[0] + (r[1] - r[0]) * this.rng(); }
  one(a) { return a[Math.floor(this.rng() * a.length)]; }

  makeOrder(cfg, fresh) {
    const n = cfg.len[0] + Math.floor(this.rng() * (cfg.len[1] - cfg.len[0] + 1));
    const q = [];
    for (let i = 0; i < n; i++) q.push(Math.floor(this.rng() * cfg.fruits));
    if (fresh != null) q[Math.floor(this.rng() * n)] = fresh;
    if (q.every(f => f === q[0])) q[n - 1] = (q[0] + 1) % cfg.fruits;
    return q;
  }
  makeGuest(cfg, i) {
    if (cfg.boss && cfg.boss.at === i) {
      const orders = [];
      for (let k = 0; k < cfg.boss.n; k++) orders.push(this.makeOrder(cfg));
      return { type: 'bj', boss: true, orders, max: cfg.boss.pat };
    }
    const n = cfg.group && this.rng() < cfg.group ? (this.rng() < 0.3 ? 3 : 2) : 1;
    const orders = [];
    for (let k = 0; k < n; k++) orders.push(this.makeOrder(cfg, k === 0 && cfg.fresh != null && this.rng() < 0.6 ? cfg.fresh : null));
    return { type: this.one(cfg.crowd || GUEST_TYPES), orders, max: cfg.pat * (1 + 0.42 * (n - 1)) * (0.92 + this.rng() * 0.16) };
  }
  makeQueue() {
    const a = []; let last = '';
    for (let i = 0; i < this.cfg.guests; i++) {
      let g = this.makeGuest(this.cfg, i);
      if (!g.boss && g.type === last) g.type = this.one(GUEST_TYPES);
      last = g.type; a.push(g);
    }
    return a;
  }
  endlessCfg() {
    const d = this.day;
    return { fruits: Math.min(6, 2 + d), len: [3, d >= 4 ? 5 : d >= 2 ? 4 : 3], pat: Math.max(19, 37 - d * 1.9), gap: Math.max(3.6, 7.6 - d * 0.45), group: Math.min(0.4, d * 0.05), boss: d % 5 === 0 && !this.bossDay ? { at: 0, n: 3 + Math.min(3, d / 5), pat: 50 } : null };
  }

  /* ── 손님 ─────────────────────────────── */
  openOrders() {
    const out = [];
    this.seats.forEach((g, seat) => {
      if (!g || g.state === 'out') return;
      g.orders.forEach((q, k) => { if (!g.done[k]) out.push({ g, seat, k, q, key: q.join(''), pat: g.pat / g.max }); });
    });
    return out.sort((a, b) => a.pat - b.pat);
  }
  /* 이미 냄비나 얼음물에 있는 꼬치를 뺀 주문 */
  freeOrders() {
    const list = this.openOrders();
    const made = this.ice.filter(Boolean).map(s => s.key);
    if (this.pan) made.push(this.pan.key);
    made.forEach(key => { const i = list.findIndex(o => o.key === key); if (i >= 0) { list[i].busy = true; list.splice(i, 1); } });
    return list;
  }
  handState() {
    if (!this.hand.length) return 'empty';
    const key = this.hand.join(''), l = this.freeOrders();
    if (l.some(o => o.key === key)) return 'ready';
    return l.some(o => o.key.startsWith(key)) ? 'ok' : 'wrong';
  }

  /* ── 조작 ─────────────────────────────── */
  addFruit(i) {
    if (this.over || i >= this.cfgFruits()) return false;
    if (this.hand.length >= 5) { this.emit('full'); return false; }
    this.hand.push(i);
    const s = this.handState();
    this.emit('fruit', { i, n: this.hand.length, state: s });
    return true;
  }
  cfgFruits() { return this.endless ? this.endlessCfg().fruits : this.cfg.fruits; }
  popFruit(from) {
    if (this.over || !this.hand.length) return;
    const k = from == null ? this.hand.length - 1 : from;
    const gone = this.hand.splice(k);
    this.emit('pop', { gone, k });
  }
  toggleFire() {
    if (this.over || !this.cfg.fire) return false;
    this.flame = !this.flame; this.emit('fire', { on: this.flame }); return true;
  }
  panDown() {
    if (this.over) return false;
    if (this.pan) {
      if (this.pan.state === 'lift') { this.pan.state = 'dip'; this.pan.th += 0.04; this.emit('dip'); return true; }
      return false;
    }
    const s = this.handState();
    if (s !== 'ready') { this.emit('nodip', { state: s }); return false; }
    const f = this.hand; this.hand = [];
    this.pan = { fruits: f, key: f.join(''), state: 'dip', th: 0, burn: 0, fit: heatFit(this.T), lift: 0 };
    if (this.cfg.fire) this.T -= f.reduce((a, i) => a + FRUITS[i].cold, 0);
    this.emit('dip'); return true;
  }
  panUp() {
    if (!this.pan || this.pan.state !== 'dip') return;
    this.pan.state = 'lift'; this.pan.lift = 0;
    this.emit('lift', { grade: this.grade() });
  }
  halves(fit) {
    const b = this.cfg.band * (1 + 0.1 * this.up.wrist) / 2;
    return { p: b * fit, g: fit > 0 ? b * fit + 0.13 * (0.4 + 0.6 * fit) : 0 };
  }
  grade() {
    const p = this.pan, h = this.halves(p.fit), d = p.th - CENTER;
    if (p.burn > 0.6) return 'burnt';
    if (Math.abs(d) <= h.p) return 'perfect';
    if (Math.abs(d) <= h.g) return 'good';
    return d < 0 ? 'runny' : 'lumpy';
  }
  toIce() {
    if (this.over || !this.pan || this.pan.state !== 'lift') return false;
    const s = this.ice.indexOf(null);
    if (s < 0) { this.emit('icefull'); return false; }
    const grade = this.grade();
    this.ice[s] = { fruits: this.pan.fruits, key: this.pan.key, grade, t: 0, ready: false, soggy: false };
    this.pan = null;
    this.emit('ice', { slot: s, grade }); return true;
  }
  serve(slot) {
    if (this.over) return false;
    const s = this.ice[slot];
    if (!s) return false;
    if (!s.ready) { this.emit('notready', { slot }); return false; }
    const o = this.openOrders().find(x => x.key === s.key);
    this.ice[slot] = null;
    if (!o) { this.money += 500; this.stat.dump++; this.emit('dump', { slot, sk: s }); return true; }
    const g = o.g, gr = s.grade;
    let pay = o.q.length * 1000 * (g.boss ? 1.5 : 1) * ({ perfect: 1, good: 1, runny: 0.5, lumpy: 0.5, burnt: 0.3 })[gr], tip = 0;
    if (gr === 'perfect') { this.combo++; tip += 500 + Math.min(this.combo - 1, 5) * 100; }
    else this.combo = 0;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    if ((gr === 'perfect' || gr === 'good') && g.pat / g.max > 0.5) tip += 300;
    pay = Math.round(pay / 100) * 100;
    this.money += pay + tip;
    this.stat.sold++; this.stat[gr]++;
    g.done[o.k] = gr; g.pat = Math.min(g.max, g.pat + g.max * (g.boss ? 0.3 : 0.2));
    this.reviews.push([gr, g.type]);
    if (this.endless) this.rate({ perfect: 0.1, good: 0, runny: -0.3, lumpy: -0.3, burnt: -0.4 }[gr]);
    const fin = g.done.every(Boolean);
    g.face = gr; g.faceT = 1.4;
    if (fin) { g.state = 'out'; g.st = 0; g.happy = gr === 'perfect' || gr === 'good'; if (g.boss) this.emit('bossdone'); }
    this.emit('sold', { slot, seat: o.seat, sk: s, grade: gr, pay, tip, combo: this.combo, g, fin });
    if (this.endless && this.stat.sold % 7 === 0) { this.day++; this.bossDay = false; this.emit('day', { day: this.day }); }
    return true;
  }
  rate(d) {
    this.rating = Math.max(0, Math.min(5, Math.round((this.rating + d) * 10) / 10));
    if (this.rating < 3 && !this.over) this.finish('rating');
  }

  /* ── 시간 ─────────────────────────────── */
  step(dt) {
    if (this.over) return;
    this.t += dt;
    this.heat(dt); this.spawn(dt);
    const p = this.pan;
    if (p) {
      if (p.state === 'dip') {
        p.th = Math.min(TH_MAX, p.th + 0.42 * (1 + (this.T - IDEAL) * 0.012) * dt);
        p.fit += (heatFit(this.T) - p.fit) * Math.min(1, dt * 3);
        if (this.T > 173) p.burn += dt;
      } else {
        p.lift += dt;
        if (p.lift > 1.2) p.th = Math.max(0.05, p.th - 0.05 * dt);
      }
    }
    this.ice.forEach((s, i) => {
      if (!s) return;
      s.t += dt;
      if (!s.ready && s.t >= this.coolTime) { s.ready = true; this.emit('ready', { slot: i, grade: s.grade }); }
      if (s.ready && !s.soggy && (this.endless || this.stage >= 3) && s.t > this.coolTime + 13) {
        s.soggy = true; s.grade = s.grade === 'perfect' ? 'good' : s.grade === 'good' ? 'runny' : s.grade;
        this.emit('soggy', { slot: i });
      }
    });
    this.seats.forEach((g, i) => {
      if (!g) return;
      g.st += dt; if (g.faceT > 0) g.faceT -= dt;
      if (g.state === 'in') { if (g.st > 0.45) { g.state = 'wait'; g.st = 0; } }
      else if (g.state === 'wait') {
        g.pat -= dt;
        if (g.pat <= 0) {
          g.state = 'out'; g.st = 0; g.happy = false; g.face = 'leave'; g.faceT = 2;
          this.stat.left++; this.combo = 0; this.reviews.push(['leave', g.type]);
          this.emit('left', { seat: i, g });
          if (this.endless) this.rate(g.boss ? -1.2 : -0.7);
          else if (g.boss) this.finish('boss');
        }
      } else if (g.st > 1.15) this.seats[i] = null;
    });
    if (!this.over && !this.endless && !this.queue.length && this.seats.every(g => !g)) {
      this.endT += dt; if (this.endT > 0.35) this.finish('done');
    }
  }
  heat(dt) {
    const c = this.cfg;
    if (!c.fire) { this.T = IDEAL + 3 * Math.sin(this.t * 0.9 + this.phase); return; }
    const slow = 1 - 0.12 * this.up.pot;
    let v = this.flame ? 2.7 : -1.9;
    v += (c.mood || 0) * 1.1 * Math.sin(this.t * 0.55 + this.phase);
    if (this.ev) {
      this.ev.t += dt;
      if (this.ev.t > 1.5) v += this.ev.type === 'wind' ? -3.6 : 3.4;
      if (this.ev.t > 4.6) { this.emit('evend', this.ev); this.ev = null; this.evNext = this.t + this.pick(c.every); }
    } else if (this.t > this.evNext) {
      this.ev = { type: this.one(c.events), t: 0 }; this.emit('event', this.ev);
    }
    this.T = Math.max(110, Math.min(195, this.T + v * slow * dt));
  }
  spawn(dt) {
    const c = this.endless ? this.endlessCfg() : this.cfg;
    this.spawnT -= dt;
    const busy = this.seats.filter(Boolean).length;
    if (!busy && this.spawnT > 1.1) this.spawnT = 1.1;
    if (this.spawnT > 0 || busy >= SEATS) return;
    let g;
    if (this.endless) { g = this.makeGuest(c, 0); if (g.boss) this.bossDay = true; }
    else { if (!this.queue.length) return; g = this.queue[0]; }
    let seat = [1, 0, 2].find(i => !this.seats[i]);
    if (g.boss && this.seats[1]) { if (!this.endless) { return; } }
    if (!this.endless) this.queue.shift();
    const max = g.max * (1 + 0.08 * this.up.wifi);
    this.seats[seat] = Object.assign(g, { id: this.uid++, max, pat: max, state: 'in', st: 0, done: g.orders.map(() => null), face: null, faceT: 0 });
    this.spawnT = c.gap * (0.85 + this.rng() * 0.3) * (1 + 0.45 * (g.orders.length - 1) * (g.boss ? 0.5 : 1));
    this.emit('guest', { seat, g: this.seats[seat] });
  }
  stars() { return this.endless ? 0 : this.goals.filter(v => this.money >= v).length; }
  finish(why) {
    this.over = { why, stars: why === 'boss' ? 0 : this.stars() };
    this.emit('over', this.over);
  }
}
if (typeof module !== 'undefined') module.exports = { Kitchen, heatFit, CENTER, IDEAL, TH_MAX };
