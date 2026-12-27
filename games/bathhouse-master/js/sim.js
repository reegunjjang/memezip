'use strict';
/* 화면과 무관한 영업 규칙. 화면은 sim.out에 쌓인 사건만 받아서 그린다. */
function makeLayout(w, h) {
  const land = w / h > 1.05;
  const s = land ? Math.min(w / 940, h / 440) : Math.min(w / 390, h / 500);
  const W = w / s, H = h / s;
  const wallH = 128, poolH = land ? 98 : 108, side = land ? 214 : 0;
  const m = land ? 22 : 12, g = land ? 14 : 8;
  const pw = (W - m * 2 - side - g * 2) / 3;
  const pools = {};
  POOL_KEYS.forEach((k, i) => { pools[k] = { x: m + i * (pw + g), y: wallH, w: pw, h: poolH }; });
  const py = wallH + poolH;
  const beds = land
    ? [{ x: W - side + 2, y: wallH + 6, w: side - 26, h: 42 }, { x: W - side + 2, y: wallH + 62, w: side - 26, h: 42 }]
    : [{ x: 14, y: py + 30, w: 124, h: 44 }, { x: W - 138, y: py + 30, w: 124, h: 44 }];
  const qy = H - 16;
  const queue = [];
  for (let i = 0; i < 5; i++) queue.push({ x: W * (land ? 0.26 + i * 0.12 : 0.13 + i * 0.185), y: qy });
  const fy0 = land ? py + 34 : py + 98, fy1 = qy - 62;
  const doorY = (Math.max(fy0, py + 60) + fy1) / 2 + 14;
  return { land, s, W, H, wallH, poolH, pools, beds, queue, floor: { x0: 46, x1: W - 46, y0: fy0, y1: Math.max(fy1, fy0 + 40) },
    inDoor: { x: -26, y: doorY }, outDoor: { x: W + 26, y: doorY }, speed: Math.hypot(W, H) / 5.2 };
}
function poolSlot(r, i) {
  const c = i % 2, row = i >> 1;
  return { x: r.x + r.w * (0.27 + c * 0.46) + (row ? 5 : -5), y: r.y + r.h * (row ? 0.86 : 0.5) };
}

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const LOOKS = ['sheep', 'perm', 'bald', 'crop', 'bob', 'sheep', 'kid', 'bun'];

class Sim {
  constructor(stage, up, layout, seed) {
    this.stage = stage; this.up = Object.assign({ boiler: 0, fridge: 0, towel: 0, mat: 0, bench: 0 }, up);
    this.L = layout; this.seed = (seed || 1) >>> 0;
    this.t = 0; this.money = 0; this.mood = 100; this.chain = 0; this.bestChain = 0;
    this.over = null; this.out = []; this.custs = []; this.puddles = []; this.dry = [];
    this.nextId = 1; this.spawnIn = 0.6; this.puddleIn = stage.puddle ? stage.puddle * 0.6 : Infinity;
    this.queueBurst = 0; this.evIdx = 0; this.nextEv = 20; this.elderDue = 0;
    this.beds = []; for (let i = 0; i < stage.beds; i++) this.beds.push(null);
    this.pools = {};
    for (const k of stage.pools) this.pools[k] = { key: k, temp: POOLS[k].start, vel: 0, dir: 0, slots: [null, null, null, null], leak: false, off: 0 };
    this.cap = 5 + this.up.fridge * 2;
    this.stock = {}; this.fill = {};
    for (const k of stage.items) { this.stock[k] = this.cap; this.fill[k] = 0; }
    this.boilerHits = 0; this.scrub = null;
    this.stat = { served: 0, angry: 0, slips: 0, perfect: 0, mopped: 0, scrubs: 0, items: 0 };
  }
  rnd() { this.seed = (this.seed + 0x6D2B79F5) >>> 0; let t = this.seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  emit(type, d) { this.out.push(Object.assign({ type }, d)); if (this.out.length > 80) this.out.shift(); }
  get left() { return Math.max(0, this.stage.time - this.t); }
  get level() { return this.stage.endless ? Math.floor(this.t / 30) : 0; }
  get mult() { return 1 + Math.min(this.chain, 20) * 0.02; }
  get calm() { return this.stage.calm * (1 + this.up.bench * 0.12) * (this.stage.endless ? Math.max(0.62, 1 - this.level * 0.035) : 1); }

  relayout(L) {
    const a = this.L; this.L = L; const fx = L.W / a.W, fy = L.H / a.H;
    for (const p of this.puddles.concat(this.dry)) { p.x = clamp(p.x * fx, L.floor.x0, L.floor.x1); p.y = clamp(p.y * fy, L.floor.y0, L.floor.y1); }
    for (const c of this.custs) {
      c.x *= fx; c.y *= fy; const s = this.spotFor(c); if (s) { c.tx = s.x; c.ty = s.y; if (c.state !== 'walk' && c.state !== 'slip' && c.state !== 'leave') { c.x = s.x; c.y = s.y; } }
    }
  }
  spotFor(c) {
    const L = this.L;
    if (c.state === 'leave') return L.outDoor;
    const st = c.steps[c.idx]; if (!st) return L.outDoor;
    if (st.t === 'pool') {
      const r = L.pools[st.p];
      if (c.state === 'bath') return poolSlot(r, c.slot);
      return { x: r.x + r.w * (c.slot >= 0 ? 0.5 : 0.25 + (c.id % 3) * 0.25), y: r.y + r.h + 20 };
    }
    if (st.t === 'scrub') {
      if (c.bed >= 0) { const b = L.beds[c.bed]; return c.state === 'lie' ? { x: b.x + b.w / 2, y: b.y + b.h / 2 } : { x: L.land ? b.x - 4 : b.x + b.w / 2, y: b.y + b.h + 8 }; }
      const b = L.beds[0]; return L.land ? { x: b.x - 6 - (c.id % 3) * 16, y: L.wallH + L.poolH + 26 } : { x: b.x + b.w + 14 + (c.id % 3) * 26, y: b.y + b.h + 6 };
    }
    const q = this.shopLine().indexOf(c); return L.queue[clamp(q, 0, L.queue.length - 1)];
  }
  shopLine() { return this.custs.filter(c => c.state !== 'leave' && c.steps[c.idx] && c.steps[c.idx].t === 'shop').sort((a, b) => a.shopAt - b.shopAt); }

  spawn(kind) {
    const S = this.stage, pools = S.pools.slice(), steps = [];
    const look = kind === 'elder' ? 'elder' : kind === 'group' ? 'hiker' : this.pick(LOOKS);
    if (kind === 'elder') steps.push({ t: 'pool', p: 'warm', need: 7 });
    else {
      const a = this.pick(pools); steps.push({ t: 'pool', p: a, need: 4.6 + this.rnd() * 1.6 });
      if (pools.length > 1 && this.rnd() < 0.34) steps.push({ t: 'pool', p: this.pick(pools.filter(k => k !== a)), need: 3.6 + this.rnd() * 1.4 });
    }
    if (S.beds && kind !== 'elder' && this.rnd() < S.scrub) steps.push({ t: 'scrub' });
    if (steps.length < 2 || this.rnd() < 0.62) {
      const n = 1 + (this.rnd() < 0.55 ? 1 : 0) + (S.items.length > 2 && this.rnd() < 0.25 ? 1 : 0), items = [];
      for (let i = 0; i < n; i++) items.push(this.pick(S.items));
      steps.push({ t: 'shop', items });
    }
    const L = this.L;
    const c = { id: this.nextId++, kind: kind || 'one', look, tone: Math.floor(this.rnd() * 4), cloth: Math.floor(this.rnd() * 5), steps, idx: 0, state: 'walk',
      x: L.inDoor.x, y: L.inDoor.y + (this.rnd() - 0.5) * 26, slot: -1, bed: -1, pat: 1, prog: 0, age: 0, seen: [], shopAt: Infinity, face: 'ok', hop: 0 };
    this.custs.push(c); this.begin(c); this.emit('enter', { c });
    return c;
  }
  begin(c) {
    const st = c.steps[c.idx]; c.state = 'walk'; c.slot = -1; c.bed = -1; c.prog = 0; c.face = 'ok';
    if (!st) { c.state = 'leave'; c.face = 'happy'; this.stat.served++; this.mood = Math.min(100, this.mood + 2); this.emit('bye', { c }); }
    else if (st.t === 'shop') { c.shopAt = this.t; c.want = st.items.slice(); }
    const s = this.spotFor(c); c.tx = s.x; c.ty = s.y;
  }
  pay(c, amount, x, y, kind) {
    const v = Math.round(amount * this.mult / 100) * 100; this.money += v; this.chain++; this.bestChain = Math.max(this.bestChain, this.chain);
    this.emit('pay', { v, x, y, kind, c });
  }
  hurt(n) { this.mood = Math.max(0, this.mood - n); this.chain = 0; }
  finishStep(c) {
    c.pat = Math.min(1, c.pat + 0.45); c.idx++; this.begin(c);
  }
  storm(c) {
    const p = c.slot >= 0 && c.steps[c.idx].t === 'pool' ? this.pools[c.steps[c.idx].p] : null; if (p) p.slots[c.slot] = null;
    if (c.bed >= 0) this.beds[c.bed] = null;
    if (c.state === 'bath') { c.y = this.L.pools[c.steps[c.idx].p].y + this.L.poolH + 18; }
    if (c.lead) { p && (p.leak = false); }
    c.state = 'leave'; c.face = 'angry'; c.slot = -1; c.bed = -1; const o = this.L.outDoor; c.tx = o.x; c.ty = o.y;
    this.hurt(9); this.stat.angry++; this.emit('angry', { c });
  }

  /* 조작 */
  valve(k, dir) { const p = this.pools[k]; if (p) p.dir = dir; }
  lock() { let ok = false; for (const k in this.pools) { const p = this.pools[k]; if (p.leak) { p.leak = false; ok = true; this.money += 1000; this.emit('lock', { k }); } } return ok; }
  boiler() { if (!this.boilerHits) return false; this.boilerHits--; this.emit('bang', { left: this.boilerHits }); if (!this.boilerHits) { this.money += 1000; this.emit('boilerOk', {}); } return true; }
  serve(k) {
    if (this.over || !(k in this.stock)) return false;
    if (this.fill[k] > 0) { this.emit('empty', { k }); return false; }
    if (this.stock[k] <= 0) { this.emit('empty', { k }); return false; }
    const line = this.shopLine().filter(c => c.state === 'wait'), c = line.find(c => c.want.includes(k));
    if (!c) { this.chain = 0; this.emit('wrong', { k, any: line.length }); return false; }
    this.stock[k]--; c.want.splice(c.want.indexOf(k), 1); this.stat.items++;
    this.emit('serve', { k, c });
    if (!c.want.length) {
      const st = c.steps[c.idx], sum = st.items.reduce((a, i) => a + ITEMS[i].price, 0);
      this.pay(c, sum * (1 + 0.6 * c.pat), c.x, c.y - 60, 'shop'); this.finishStep(c); this.shuffleLine();
    } else c.pat = Math.min(1, c.pat + 0.12);
    return true;
  }
  shuffleLine() { for (const c of this.shopLine()) { const s = this.spotFor(c); c.tx = s.x; c.ty = s.y; if (c.state === 'wait' && Math.hypot(c.x - s.x, c.y - s.y) > 3) c.shift = true; } }
  restock(k) { if (this.over || !(k in this.stock) || this.fill[k] > 0 || this.stock[k] >= this.cap) return false; this.fill[k] = this.fillTime; this.emit('fill', { k }); return true; }
  get fillTime() { return 2.6 * (1 - this.up.fridge * 0.15); }
  mop(p, amt) {
    if (!p || p.wet <= 0) return; p.wet -= amt; this.emit('rub', { x: p.x, y: p.y });
    if (p.wet <= 0) { this.puddles.splice(this.puddles.indexOf(p), 1); this.dry.push({ x: p.x, y: p.y, r: p.r + 10, t: 11 }); this.stat.mopped++; this.money += FEE.mop; this.emit('mopped', { x: p.x, y: p.y, v: FEE.mop }); }
  }
  mopNext() { const p = this.puddles.slice().sort((a, b) => b.wet - a.wet)[0]; if (p) { this.mop(p, 0.3); return true; } return false; }
  puddleAt(x, y, pad) { let b = null, bd = 1e9; for (const p of this.puddles) { const d = Math.hypot(x - p.x, (y - p.y) * 1.5); if (d < p.r + pad && d < bd) { b = p; bd = d; } } return b; }

  /* 등 밀기 */
  startScrub(i) {
    const c = this.beds[i]; if (this.over || this.scrub || !c || c.state !== 'lie') return false;
    const S = this.stage, lv = S.endless ? 5 + Math.min(5, this.level) : S.no, bpm = 88 + lv * 4, beat = 60 / bpm, notes = []; let t = 1.5, side = this.rnd() < 0.5 ? 0 : 1;
    const n = lv < 6 ? 8 : 10;
    for (let k = 0; k < n; k++) {
      notes.push({ t, side, res: null });
      const dbl = lv >= 6 && k % 4 === 2 && this.rnd() < 0.6;
      t += beat * (dbl ? 0.5 : (k % 4 === 3 ? 1.5 : 1));
      side = this.rnd() < 0.78 ? 1 - side : side;
    }
    this.scrub = { c, bed: i, notes, t: 0, beat, end: t + 0.35, hits: 0, score: 0, last: null };
    c.face = 'happy'; this.emit('scrubStart', { c }); return true;
  }
  get win() { const k = 1 + this.up.towel * 0.15; return { p: 0.095 * k, g: 0.19 * k }; }
  scrubTap(side) {
    const s = this.scrub; if (!s) return null; const w = this.win;
    let b = null; for (const n of s.notes) { if (n.res || n.side !== side) continue; const d = Math.abs(n.t - s.t); if (d <= w.g && (!b || d < Math.abs(b.t - s.t))) b = n; }
    if (!b) { s.last = { r: 'miss', side, t: s.t }; this.emit('scrubHit', { r: 'air', side }); return 'air'; }
    const r = Math.abs(b.t - s.t) <= w.p ? 'perfect' : 'good'; b.res = r; s.hits++; s.score += r === 'perfect' ? 1 : 0.65;
    if (r === 'perfect') this.stat.perfect++;
    s.last = { r, side, t: s.t }; this.emit('scrubHit', { r, side }); return r;
  }
  stepScrub(dt) {
    const s = this.scrub; s.t += dt;
    for (const n of s.notes) if (!n.res && s.t - n.t > this.win.g) { n.res = 'miss'; s.last = { r: 'miss', side: n.side, t: s.t }; this.emit('scrubHit', { r: 'miss', side: n.side }); }
    if (s.t >= s.end) {
      const acc = s.score / s.notes.length, c = s.c, b = this.L.beds[s.bed]; this.scrub = null; this.beds[s.bed] = null; this.stat.scrubs++;
      c.x = b.x + b.w / 2; c.y = b.y + b.h + 10;
      if (acc < 0.34) { this.hurt(6); this.emit('scrubEnd', { acc, ok: false, c }); c.pat = 0.6; c.idx++; this.begin(c); }
      else { this.pay(c, (FEE.scrub * (0.5 + acc)) * (1 + this.up.towel * 0.1), c.x, c.y - 60, 'scrub'); this.emit('scrubEnd', { acc, ok: true, c }); this.finishStep(c); }
    }
  }

  trigger(ev) {
    if (ev === 'group') { this.queueBurst = 5; this.emit('news', { ev }); }
    else if (ev === 'elder') { if (!this.custs.some(c => c.kind === 'elder')) { this.spawn('elder'); this.emit('news', { ev }); } }
    else if (ev === 'boiler') { if (!this.boilerHits) { this.boilerHits = 5; this.emit('news', { ev }); this.emit('boilerOff', {}); } }
  }

  step(real) {
    if (this.over) return;
    if (this.scrub) this.stepScrub(real);
    const dt = this.scrub ? real * 0.5 : real, S = this.stage; this.t += dt;
    /* 손님 입장 */
    const f = S.endless ? clamp(this.t / 240, 0, 1) : clamp(this.t / S.time, 0, 1), closing = !S.endless && this.left < 9;
    if (!closing) {
      this.spawnIn -= dt;
      if (this.spawnIn <= 0) {
        const burst = this.queueBurst > 0; if (this.custs.filter(c => c.state !== 'leave').length < 13) { this.spawn(burst ? 'group' : 'one'); if (burst) this.queueBurst--; }
        const g = S.gap[0] + (S.gap[1] - S.gap[0]) * f; this.spawnIn = this.queueBurst > 0 ? 0.55 : g * (0.8 + this.rnd() * 0.4) * (burst ? 1.7 : 1);
      }
    }
    if (S.endless) { if (this.t > this.nextEv) { this.trigger(this.pick(['elder', 'boiler', 'group'])); this.nextEv = this.t + Math.max(11, 23 - this.level * 1.2); } }
    else while (this.evIdx < S.events.length && this.t >= S.events[this.evIdx][0]) this.trigger(S.events[this.evIdx++][1]);
    if (this.queueBurst > 0 && this.spawnIn > 1) this.spawnIn = 1;

    /* 물 온도 */
    const slow = 1 - this.up.boiler * 0.12, hard = S.endless ? 1 + this.level * 0.05 : 1;
    for (const k in this.pools) {
      const p = this.pools[k], P = POOLS[k], n = p.slots.filter(Boolean).length;
      let rate = P.drift * S.drift * hard * slow * (1 + n * 0.08);
      if (this.boilerHits && k !== 'cold') rate *= 1.9;
      const push = p.dir > 0 && this.boilerHits ? 0 : p.dir * 2.3;
      p.vel += (push - p.vel) * Math.min(1, dt / 0.22);
      if (p.leak) rate = 1.0;
      p.temp = clamp(p.temp + (rate + p.vel) * dt, P.min, P.max);
      p.off = p.temp < P.lo ? p.temp - P.lo : p.temp > P.hi ? p.temp - P.hi : 0;
    }
    /* 매점 채우기 */
    for (const k in this.fill) if (this.fill[k] > 0) { this.fill[k] -= dt; if (this.fill[k] <= 0) { this.fill[k] = 0; this.stock[k] = this.cap; this.emit('filled', { k }); } }
    /* 물웅덩이 */
    for (let i = this.dry.length - 1; i >= 0; i--) { this.dry[i].t -= dt; if (this.dry[i].t <= 0) this.dry.splice(i, 1); }
    if (S.puddle) {
      this.puddleIn -= dt;
      if (this.puddleIn <= 0) { this.puddleIn = S.puddle * (0.75 + this.rnd() * 0.5) * (1 + this.up.mat * 0.2) * (S.endless ? Math.max(0.55, 1 - this.level * 0.05) : 1); this.drip(); }
    }
    for (const p of this.puddles) p.age += dt;
    for (const c of this.custs.slice()) this.stepCust(c, dt);
    this.custs = this.custs.filter(c => !c.gone);
    if (this.mood <= 0) this.end(false, 'mood');
    else if (this.t >= S.time) { const g = S.goal; this.end(this.money >= g[0], this.money >= g[0] ? 'clear' : 'money'); }
  }
  end(win, why) { this.over = { win, why, stars: this.stage.goal ? this.stage.goal.filter(g => win && this.money >= g).length : 0 }; this.scrub = null; this.emit('over', {}); }
  drip() {
    if (this.puddles.length >= 4) return; const f = this.L.floor;
    for (let i = 0; i < 12; i++) {
      const x = f.x0 + 20 + this.rnd() * (f.x1 - f.x0 - 40), y = f.y0 + this.rnd() * (f.y1 - f.y0), r = 24 + this.rnd() * 9;
      if (this.puddles.some(p => Math.hypot(p.x - x, p.y - y) < p.r + r + 14) || this.dry.some(p => Math.hypot(p.x - x, p.y - y) < p.r + r)) continue;
      const p = { x, y, r, wet: 1, age: 0, seed: this.rnd() * 9 }; this.puddles.push(p); this.emit('drip', { x, y }); return;
    }
  }
  stepCust(c, dt) {
    c.age += dt; if (c.hop > 0) c.hop = Math.max(0, c.hop - dt);
    if (c.state === 'slip') { c.slipT -= dt; if (c.slipT <= 0) { c.state = c.after; c.face = c.after === 'leave' ? c.keep : 'ok'; } return; }
    if (c.state === 'walk' || c.state === 'leave' || c.shift) {
      const st = c.steps[c.idx];
      if (c.state === 'walk' && st.t === 'pool' && c.slot < 0) {
        const p = this.pools[st.p], i = p.slots.indexOf(null);
        if (i >= 0) { p.slots[i] = c; c.slot = i; const s = this.spotFor(c); c.tx = s.x; c.ty = s.y; }
      }
      if (c.state === 'walk' && st.t === 'scrub' && c.bed < 0) {
        const i = this.beds.indexOf(null); if (i >= 0) { this.beds[i] = c; c.bed = i; const s = this.spotFor(c); c.tx = s.x; c.ty = s.y; }
      }
      const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy), v = this.L.speed * (c.state === 'leave' ? 1.15 : 1) * dt;
      if (d <= v) {
        c.x = c.tx; c.y = c.ty; c.shift = false;
        if (c.state === 'leave') { c.gone = true; return; }
        if (c.state === 'wait') { /* 줄만 당겼다 */ }
        else if (st.t === 'pool') {
          if (c.slot >= 0) { c.state = 'bath'; const s = this.spotFor(c); c.fx = c.x; c.fy = c.y; c.x = s.x; c.y = s.y; c.hop = 0.35; this.emit('splash', { x: s.x, y: s.y }); }
          else this.fret(c, dt, 30);
        } else if (st.t === 'scrub') {
          if (c.bed >= 0) { c.state = 'lie'; const s = this.spotFor(c); c.x = s.x; c.y = s.y; this.emit('lie', { c }); } else this.fret(c, dt, 34);
        } else { c.state = 'wait'; this.emit('order', { c }); }
      } else {
        c.x += dx / d * v; c.y += dy / d * v; c.dirX = dx;
        if (c.state !== 'wait') for (const p of this.puddles) {
          if (c.seen.includes(p) || p.age < 1.2) continue;
          if (Math.hypot(c.x - p.x, (c.y - p.y) * 1.5) < p.r * 0.8) {
            c.seen.push(p);
            if (this.rnd() < 0.6 - this.up.mat * 0.12) { c.after = c.state; c.keep = c.face; c.state = 'slip'; c.slipT = 1.2; c.face = 'dizzy'; c.pat = Math.max(0.12, c.pat - 0.2); this.hurt(4); this.stat.slips++; this.emit('slip', { x: c.x, y: c.y, c }); return; }
          }
        }
      }
      if (c.state !== 'wait') return;
    }
    if (c.state === 'bath') {
      const st = c.steps[c.idx], p = this.pools[st.p];
      if (c.kind === 'elder' && !c.done && c.prog > 1.2) { c.done = true; c.lead = true; p.leak = true; this.emit('leak', { c }); }
      if (p.off) { c.face = p.off > 0 ? 'hot' : 'cold'; this.fret(c, dt, 13 / (1 + Math.min(3, Math.abs(p.off)) * 0.35)); }
      else { c.face = 'happy'; c.prog += dt; if (c.prog >= st.need) { p.slots[c.slot] = null; const r = this.L.pools[st.p]; c.x = r.x + r.w / 2; c.y = r.y + r.h + 18; this.pay(c, FEE.pool * (0.6 + 0.6 * c.pat), c.x, r.y + r.h * 0.4, 'pool'); this.finishStep(c); } }
    } else if (c.state === 'wait') { this.fret(c, dt, 21); c.face = c.pat < 0.35 ? 'angry' : 'ok'; }
    else if (c.state === 'lie') { if (!(this.scrub && this.scrub.c === c)) this.fret(c, dt, 24); }
  }
  fret(c, dt, secs) { c.pat -= dt / (secs * this.calm); if (c.pat <= 0 && c.state !== 'leave') { this.storm(c); this.shuffleLine(); } }
}

/* 시범 영업용 손. 제목 화면 배경에서 쓴다. every: 한 동작 간격(초), slop: 실수 정도 */
class Hand {
  constructor(sim, every, slop) { this.s = sim; this.every = every; this.slop = slop; this.cool = 0; this.hold = null; }
  step(dt) {
    const s = this.s; if (s.over) return;
    if (s.scrub) for (const n of s.scrub.notes) { if (n.plan === undefined) n.plan = (Math.random() - 0.5) * 2 * this.slop; if (!n.res && s.scrub.t >= n.t + n.plan && !n.tried) { n.tried = true; s.scrubTap(n.side); } }
    if (this.hold) { const p = this.hold.p, P = POOLS[p.key], mid = (P.lo + P.hi) / 2 + (p.key === 'cold' ? -0.9 : 0.8); if ((this.hold.d > 0 && p.temp >= mid) || (this.hold.d < 0 && p.temp <= mid) || (this.hold.d > 0 && s.boilerHits)) { p.dir = 0; this.hold = null; this.cool = this.every; } else return; }
    this.cool -= dt; if (this.cool > 0) return; this.cool = this.every * (s.scrub ? 2 : 1);
    if (s.boilerHits) { s.boiler(); this.cool = 0.16; return; }
    if (s.lock()) return;
    const need = Object.values(s.pools).map(p => { const P = POOLS[p.key], m = Math.min(p.temp - P.lo, P.hi - p.temp); return { p, m, d: p.temp < (P.lo + P.hi) / 2 ? 1 : -1 }; }).sort((a, b) => a.m - b.m)[0];
    if (need.m < 0.7) { this.hold = need; need.p.dir = need.d; return; }
    const line = s.shopLine().filter(c => c.state === 'wait');
    for (const c of line) for (const k of c.want) { if (s.fill[k] > 0) continue; if (s.stock[k] > 0) { s.serve(k); return; } s.restock(k); return; }
    if (!s.scrub) for (let i = 0; i < s.beds.length; i++) if (s.startScrub(i)) return;
    if (s.puddles.length) { s.mop(s.puddles[0], 0.4); this.cool = 0.2; return; }
    for (const k in s.stock) if (s.stock[k] < 3 && s.restock(k)) return;
  }
}
if (typeof module !== 'undefined') module.exports = { Sim, Hand, makeLayout };
