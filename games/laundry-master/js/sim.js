// 규칙만 담은 엔진. 화면과 소리를 모르고, 일어난 일은 events에 쌓는다.
if (typeof module !== 'undefined') Object.assign(globalThis, require('./data.js'));

function rngOf(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function inside(type, x, y) {
  const p = GARMENTS[type].half, dx = Math.abs(x - 180); let hit = false;
  // 반쪽 윤곽을 중심선으로 닫아 판정한다
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if ((yi > y) !== (yj > y) && dx < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
function roomy(type, x, y, m) { return inside(type, x, y) && inside(type, x + m, y) && inside(type, x - m, y) && inside(type, x, y + m) && inside(type, x, y - m); }
const MASKS = {};
function maskOf(type) {
  if (MASKS[type]) return MASKS[type];
  const m = new Uint8Array(GRID.nx * GRID.ny);
  for (let j = 0; j < GRID.ny; j++) for (let i = 0; i < GRID.nx; i++) m[j * GRID.nx + i] = inside(type, (i + 0.5) * GRID.cw, (j + 0.5) * GRID.cw) ? 1 : 0;
  return (MASKS[type] = m);
}

const RULE = { brushR: 40, scrub: 620, wrongAt: 240, softSpeed: 780, soleX: 34, soleY: 46, flat: 3.1, hardMul: 0.3, steamSec: 1.5, steamMul: 2.6, pumps: 3, refill: 5.5, warn: 0.55, idleGrace: 5 };

class Game {
  constructor(stage, opt = {}) {
    this.stage = stage; this.gear = opt.gear || {}; this.rnd = rngOf(opt.seed || (stage.no * 7919 + 17));
    this.t = 0; this.money = 0; this.hearts = 3; this.combo = 0; this.events = []; this.over = null;
    this.orders = []; this.nextId = 1; this.table = null; this.det = -1; this.tableIdle = 0;
    this.washers = Array.from({ length: stage.wash }, () => null);
    this.steamLeft = 0; this.pumps = this.maxPumps = this.gear.tank ? 4 : RULE.pumps; this.refill = 0;
    this.stat = { done: 0, perfect: 0, burn: 0, late: 0, bestCombo: 0, bad: 0, qsum: 0 };
    this.queue = []; this.last = null; this.speed = 0; this.heatMax = 0; this.burnHold = 0; this.contact = false;
    if (stage.endless) { this.total = Infinity; this.made = 0; this.gap = 0; this.goals = null; } else {
      let at = 0; stage.list.split(' ').forEach((s) => { const [a, g] = s.split('@'); const [type, st] = a.split(':'); at += +g * (stage.no > 5 ? 0.82 : 1); this.queue.push({ at, type, stains: st.split(',') }); });
      this.total = this.queue.length;
      const sum = this.queue.reduce((n, q) => n + GARMENTS[q.type].price, 0);
      const lv = (stage.no - 1) / 9; this.goals = [0.62 + lv * 0.08, 0.95 + lv * 0.17, 1.17 + lv * 0.3].map((k) => Math.round(sum * k / 500) * 500);
    }
  }
  emit(t, o = {}) { this.events.push({ t, ...o }); }
  byId(id) { return this.orders.find((o) => o.id === id) || null; }
  get cur() { return this.table == null ? null : this.byId(this.table); }

  spot(type, m, taken, gap) {
    for (let k = 0; k < 400; k++) {
      const x = 20 + this.rnd() * 320, y = 20 + this.rnd() * 360, g = k < 250 ? gap : gap * 0.6;
      if (roomy(type, x, y, k < 330 ? m : m * 0.5) && taken.every((q) => Math.hypot(q[0] - x, q[1] - y) > g)) return [x, y];
    }
    return [180 + (GARMENTS[type].pleat ? 50 : 0), 200];
  }
  build(type, stains, patience) {
    const G = GARMENTS[type], R = this.rnd, o = { id: this.nextId++, type, col: Math.floor(R() * G.cols.length), care: G.care[Math.floor(R() * G.care.length)],
      who: CUSTS[type][Math.floor(R() * CUSTS[type].length)], face: Math.floor(R() * 1e6), left: patience, patience, phase: 'brush', soft: !!G.soft,
      wear: 0, shrink: false, cold: false, wrongs: 0, burns: [], sent: 0, course: -1, heat: new Float32Array(GRID.nx * GRID.ny), stains: [], creases: [], pleats: [] };
    const taken = [];
    stains.forEach((k) => {
      const [x, y] = this.spot(type, 26, taken, 92); taken.push([x, y]); const drops = [];
      if (k === 'pen') for (let i = 0; i < 12; i++) drops.push({ x: x - 34 + i * 6.2, y: y + Math.sin(i * 1.9 + R()) * 15 + (R() - 0.5) * 8, r: 6, a: 1 });
      else {
        drops.push({ x, y, r: 21, a: 1 });
        for (let i = 0; i < 8; i++) { const a = i * 0.785 + R() * 0.6, d = 16 + R() * 19; drops.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, r: 5 + R() * 8, a: 1 }); }
      }
      o.stains.push({ k, x, y, drops, wrong: 0, grow: 0 });
    });
    const pts = [], hard = this.stage.hard || 0;
    for (let i = 0; i < G.wr; i++) {
      const [x, y] = this.spot(type, 13, pts, 44); pts.push([x, y]); const a = R() * 3.14, len = 20 + R() * 20;
      let dx = Math.cos(a) * len, dy = Math.sin(a) * len;
      for (let k = 0; k < 6 && !(inside(type, x + dx, y + dy) && inside(type, x - dx, y - dy)); k++) { dx *= 0.75; dy *= 0.75; }
      o.creases.push({ x, y, dx, dy, bend: (R() - 0.5) * 26, a: 1, hard: R() < hard });
    }
    (G.pleat || []).forEach(([x1, y1, x2, y2]) => [-1, 1].forEach((s) => {
      const pts2 = []; for (let i = 0; i <= 7; i++) pts2.push({ x: 180 + s * (x1 + (x2 - x1) * i / 7), y: y1 + (y2 - y1) * i / 7, a: 0 }); o.pleats.push(pts2);
    }));
    return o;
  }
  admit() {
    if (this.stage.endless) {
      const live = this.orders.length, n = this.made;
      if (live >= 5) return; this.gap -= this.dt;
      if (this.gap > 0 && live > 0) return;
      const pool = ['shirt', 'uniform', 'pants', ...(n > 2 ? ['skirt', 'shirt'] : []), ...(n > 5 ? ['blouse', 'jacket'] : []), ...(n > 9 ? ['hanbok', 'jacket'] : [])];
      const type = n > 0 && n % 12 === 0 ? 'dress' : pool[Math.floor(this.rnd() * pool.length)], ks = Object.keys(STAINS).slice(0, Math.min(5, 3 + Math.floor(n / 3)));
      const cnt = type === 'dress' ? 3 : 1 + (this.rnd() < Math.min(0.75, 0.2 + n * 0.03) ? 1 : 0), st = []; for (let i = 0; i < cnt; i++) st.push(ks[Math.floor(this.rnd() * ks.length)]);
      this.made++; this.gap = Math.max(5.5, 13 - n * 0.3); this.push(type, st, Math.max(34, this.stage.pat - n * 1.1)); return;
    }
    const q = this.queue[0]; if (!q || this.orders.length >= 5) return;
    // 일이 하나도 없으면 다음 손님을 당겨 온다
    if (!this.orders.length && q.at - this.t > 0.8) { const d = q.at - this.t - 0.8; this.queue.forEach((x) => { x.at -= d; }); }
    if (this.t >= q.at) { this.queue.shift(); this.push(q.type, q.stains, this.stage.pat * (q.type === 'dress' ? 1.25 : 1)); }
  }
  push(type, stains, pat) { const o = this.build(type, stains, pat); this.orders.push(o); this.emit('arrive', { o }); }

  select(id) {
    const o = this.byId(id); if (!o || this.over) return false;
    if (o.phase === 'wash') { this.emit('no', { why: '아직 돌아가는 중이에요' }); return false; }
    if (this.table === id) return false;
    if (o.phase === 'ready') { this.washers[this.washers.indexOf(id)] = null; o.phase = 'iron'; this.emit('unload', { o }); }
    this.table = id; this.last = null; this.emit('table', { o }); return true;
  }
  choose(i) { this.det = i; this.emit('det', { i }); }
  dirt(o) { let s = 0, n = 0; o.stains.forEach((q) => q.drops.forEach((d) => { const w = d.r * d.r; s += d.a * w; n += w; })); return n ? s / n : 0; }
  stainLeft(q) { let s = 0, n = 0; q.drops.forEach((d) => { const w = d.r * d.r; s += d.a * w; n += w; }); return s / n; }
  rough(o) { let s = 0, n = 0; o.creases.forEach((c) => { s += c.a; n++; }); o.pleats.forEach((p) => p.forEach((q) => { s += (1 - q.a) * 0.5; n += 0.5; })); return n ? s / n : 0; }
  send(c) {
    const o = this.cur; if (!o || o.phase !== 'brush' || this.over) return false;
    const w = this.washers.indexOf(null); if (w < 0) { this.emit('no', { why: '세탁기가 꽉 찼어요' }); return false; }
    o.phase = 'wash'; o.course = c; o.need = COURSES[c].sec * (this.gear.motor ? 0.8 : 1); o.sent = 0; this.washers[w] = o.id; this.table = null; this.tableIdle = 0;
    this.emit('wash', { o, w }); return true;
  }
  finishWash(o) {
    o.phase = 'ready'; o.idle = 0; const ok = o.course === o.care;
    o.stains.forEach((q) => { const l = this.stainLeft(q); q.drops.forEach((d) => { d.a = o.course < o.care ? Math.min(1, d.a) : l < 0.5 ? Math.max(0, d.a * 0.35 - 0.05) : d.a * 0.85; }); });
    if (o.course > o.care) o.shrink = true; if (o.course < o.care) o.cold = true;
    this.emit('washed', { o, ok });
  }
  steam() {
    const o = this.cur; if (!o || o.phase !== 'iron' || this.over) return false;
    if (this.pumps < 1) { this.emit('no', { why: '물통 채우는 중이에요' }); return false; }
    this.pumps--; this.steamLeft = RULE.steamSec; for (let i = 0; i < o.heat.length; i++) o.heat[i] = Math.max(0, o.heat[i] - 0.25); this.emit('steam'); return true;
  }
  quality(o) {
    const q = 100 - Math.min(45, this.dirt(o) * 90) - Math.min(42, Math.max(0, this.rough(o) - 0.04) * 60) - o.burns.length * 34 - o.wear * 20 - (o.shrink ? 26 : 0) - (o.cold ? 16 : 0) - Math.min(18, o.wrongs * 6);
    return Math.max(0, Math.round(q));
  }
  deliver() { const o = this.cur; if (!o || o.phase !== 'iron' || this.over) return false; this.settle(o); return true; }
  settle(o) {
    const q = this.quality(o), P = GARMENTS[o.type].price, frac = Math.max(0, o.left / o.patience); let pay = 0, grade, tip = 0;
    if (q >= 92) { grade = 'perfect'; this.combo++; this.stat.perfect++; } else { grade = q >= 75 ? 'good' : q >= 50 ? 'meh' : 'bad'; if (grade !== 'good') this.combo = 0; }
    this.stat.bestCombo = Math.max(this.stat.bestCombo, this.combo);
    if (grade === 'bad') { pay = 0 - Math.min(this.money, Math.round(P * 0.5 / 100) * 100); this.stat.bad++; this.hurt(); } else {
      tip = q >= 75 ? P * 0.3 * frac : 0; if (grade === 'perfect') tip += P * 0.1 * Math.min(5, this.combo - 1);
      pay = Math.round((P * q / 100 + tip) / 100) * 100; this.stat.done++;
    }
    this.stat.qsum += q; this.money += pay; o.phase = 'gone'; this.drop(o); this.emit('deliver', { o, q, pay, grade, combo: this.combo, tip: Math.round(tip / 100) * 100 });
  }
  hurt() { this.hearts--; this.combo = 0; this.emit('heart'); }
  drop(o) { this.orders = this.orders.filter((x) => x !== o); if (this.table === o.id) { this.table = null; this.tableIdle = 0; this.last = null; } const w = this.washers.indexOf(o.id); if (w >= 0) this.washers[w] = null; }

  // path: 이번 프레임 동안 도구가 지난 점들(옷 좌표). down: 누르고 있는지
  step(dt, input = {}) {
    if (this.over) return; this.dt = dt; this.t += dt; this.admit();
    if (this.pumps < this.maxPumps) { this.refill += dt; if (this.refill >= RULE.refill) { this.refill = 0; this.pumps++; this.emit('refill'); } } else this.refill = 0;
    for (const o of [...this.orders]) {
      if (o.phase === 'wash') { o.sent += dt; if (o.sent >= o.need) this.finishWash(o); } else if (o.phase === 'ready') {
        const was = o.idle; o.idle += dt * (this.stage.rot || 1);
        if (o.idle > RULE.idleGrace) { if (was <= RULE.idleGrace) this.emit('crumple', { o }); const k = Math.floor(o.idle - RULE.idleGrace), p = Math.floor(was - RULE.idleGrace); if (k > p && k <= 8) { const c = o.creases.find((q) => !q.hard); if (c) c.hard = true; } }
      }
      o.left -= dt; if (o.left <= 0) { this.stat.late++; this.drop(o); this.emit('late', { o }); this.hurt(); }
    }
    const o = this.cur; this.contact = false; this.speed *= Math.exp(-dt * 9);
    if (!o) {
      this.tableIdle += dt; const can = this.orders.filter((x) => x.phase !== 'wash');
      if (can.length === 1 && this.tableIdle > 0.35) this.select(can[0].id);
    } else if (input.down && input.path && input.path.length) this.work(o, dt, input.path); else this.last = null;
    this.steamLeft = Math.max(0, this.steamLeft - dt); this.cool(dt);
    if (this.hearts <= 0) this.end(false); else if (!this.stage.endless && !this.queue.length && !this.orders.length) this.end(this.money >= this.goals[0]);
  }
  work(o, dt, path) {
    if (!this.last) this.last = path[0].slice(); let total = 0; const seg = [];
    path.forEach((p) => { const d = Math.hypot(p[0] - this.last[0], p[1] - this.last[1]); seg.push([this.last[0], this.last[1], p[0], p[1], d]); total += d; this.last = p.slice(); });
    const v = total / dt; this.speed += (v - this.speed) * Math.min(1, dt * 12);
    for (const [x1, y1, x2, y2, d] of seg) {
      const n = Math.max(1, Math.ceil(d / 14)), part = total > 0 ? dt * d / total : dt / seg.length;
      for (let i = 1; i <= n; i++) {
        const x = x1 + (x2 - x1) * i / n, y = y1 + (y2 - y1) * i / n;
        if (o.phase === 'brush') this.rub(o, x, y, d / n, part / n); else if (o.phase === 'iron') this.press(o, x, y, part / n);
        if (o.phase === 'gone') return;
      }
    }
  }
  rub(o, x, y, d, dt) {
    if (!inside(o.type, x, y)) return; this.contact = true; const R = RULE.brushR * (this.gear.brush ? 1.2 : 1);
    if (o.soft && this.speed > RULE.softSpeed) { const was = o.wear; o.wear = Math.min(1, o.wear + (this.speed / RULE.softSpeed - 0.7) * dt * 0.45); if (Math.floor(was * 4) < Math.floor(o.wear * 4)) this.emit('fuzz', { o }); }
    for (const q of o.stains) {
      const near = q.drops.filter((p) => p.a > 0 && Math.hypot(p.x - x, p.y - y) < R + p.r * 0.5); if (!near.length) continue;
      if (this.det < 0) { if (!this.dry || this.t - this.dry > 1.5) { this.dry = this.t; this.emit('no', { why: '세제부터 골라 주세요' }); } continue; }
      if (STAINS[q.k].det === this.det) {
        const before = this.stainLeft(q); near.forEach((p) => { p.a = Math.max(0, p.a - d / (RULE.scrub * STAINS[q.k].tough)); });
        if (before >= 0.04 && this.stainLeft(q) < 0.04) { q.drops.forEach((p) => { p.a = 0; }); this.emit('clean', { o, q }); }
      } else if (this.stainLeft(q) > 0.04) {
        q.wrong += d; if (q.wrong > RULE.wrongAt) { q.wrong = -200; o.wrongs++; if (q.grow < 3) { q.grow++; q.drops.forEach((p) => { p.r *= 1.13; p.x = q.x + (p.x - q.x) * 1.12; p.y = q.y + (p.y - q.y) * 1.12; p.a = Math.min(1, p.a + 0.35); }); } this.emit('spread', { o, q }); }
      }
    }
  }
  press(o, x, y, dt) {
    this.burnHold = Math.max(0, this.burnHold - dt); if (!inside(o.type, x, y) && !inside(o.type, x, y - 30) && !inside(o.type, x, y + 30)) return;
    this.contact = true; const st = this.steamLeft > 0, k = st ? 1.22 : 1, rx = RULE.soleX * k, ry = RULE.soleY * k, on = (px, py) => ((px - x) / rx) ** 2 + ((py - y) / ry) ** 2 < 1;
    o.creases.forEach((c) => { if (c.a <= 0) return; let n = 0; for (let i = -1; i <= 1; i++) if (on(c.x + c.dx * i * 0.7, c.y + c.dy * i * 0.7)) n++; if (n) { c.a -= dt * RULE.flat * (n / 2) * (st ? RULE.steamMul : c.hard ? RULE.hardMul : 1); if (c.a < 0.06) { c.a = 0; this.emit('flat', { c }); } } });
    o.pleats.forEach((l) => l.forEach((p) => { if (p.a < 1 && Math.abs(p.x - x) < rx * 0.72 && Math.abs(p.y - y) < ry) { p.a = Math.min(1, p.a + dt * 5.2 * (st ? 1.6 : 1)); if (p.a === 1 && l.every((q) => q.a === 1)) this.emit('pleat', { o }); } }));
    const m = maskOf(o.type), hold = GARMENTS[o.type].burn * (this.gear.plate ? 1.18 : 1); let hot = 0;
    const i0 = Math.max(0, Math.floor((x - RULE.soleX) / 20)), i1 = Math.min(GRID.nx - 1, Math.floor((x + RULE.soleX) / 20)), j0 = Math.max(0, Math.floor((y - RULE.soleY) / 20)), j1 = Math.min(GRID.ny - 1, Math.floor((y + RULE.soleY) / 20));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * GRID.nx + i; if (!m[c] || (((i + 0.5) * 20 - x) / RULE.soleX) ** 2 + (((j + 0.5) * 20 - y) / RULE.soleY) ** 2 >= 1) continue; o.heat[c] += dt / hold * (st ? 0.7 : 1) + dt * 0.55; if (o.heat[c] > hot) hot = o.heat[c]; }
    if (hot >= 1 && !this.burnHold) {
      o.burns.push({ x, y }); this.stat.burn++; this.burnHold = 0.9; for (let c = 0; c < o.heat.length; c++) o.heat[c] = Math.min(o.heat[c], 0.15);
      this.emit('burn', { o }); if (o.burns.length >= 2) this.settle(o);
    }
  }
  cool(dt) {
    const o = this.cur; this.heatMax = 0; if (!o || o.phase !== 'iron') return; const h = o.heat;
    for (let i = 0; i < h.length; i++) if (h[i] > 0) { h[i] = Math.max(0, h[i] - dt * 0.55); if (h[i] > this.heatMax) this.heatMax = h[i]; }
  }
  end(win) {
    let stars = 0; if (win && this.goals) stars = this.goals.filter((g) => this.money >= g).length;
    this.over = { win, stars, why: win ? '' : this.hearts <= 0 ? 'heart' : 'money' }; this.emit('over', this.over);
  }
}
if (typeof module !== 'undefined') module.exports = { Game, RULE, inside, maskOf };
