'use strict';
/* 화면과 무관한 순수 게임 규칙. 사건은 emit으로만 알린다. */
const COOK = { boil: 4.4, boilOk: 5, mix: 3, fry: 3.1, fryOk: 3.6, teaRate: .8, teaMin: .76, teaPerfect: .9, teaMax: 1.02 };

const STAR2 = 1.55, STAR3 = 2.2;

class Shift {
  constructor(cfg, up = {}, opt = {}) {
    this.cfg = cfg; this.up = up; this.endless = cfg.dur === Infinity;
    this.rnd = opt.rnd || Math.random; this.emit = opt.emit || (() => {}); this.seen = opt.seen || null;
    const u = k => up[k] || 0;
    this.trayMax = 3 + u('tray'); this.dirtMax = 3 - u('mop'); this.patUp = 1 + .08 * u('chair'); this.rageTaps = 6 - u('kb');
    this.t = 0; this.money = 0; this.tips = 0; this.hearts = 5; this.combo = 0; this.comboT = 0; this.over = null;
    this.seats = Array.from({ length: cfg.seats }, (_, i) => ({ i, st: 'empty', cust: null, need: null, dirt: 0, gap: 0, menu: false, wait: 0 }));
    this.queue = []; this.pots = Array.from({ length: 2 + u('pot') }, () => ({ st: 'empty', t: 0, n: 0 }));
    this.frys = Array.from({ length: 1 + u('fry') }, () => ({ st: 'empty', t: 0 }));
    this.tea = { lvl: 0, hold: false, spill: 0 }; this.tray = []; this.uid = 1;
    this.arrive = .4; this.squatT = cfg.squat ? cfg.squat * .6 : 0; this.lagT = cfg.lag ? cfg.lag * .55 : 0; this.bossT = cfg.boss ? cfg.boss * .7 : 0;
    this.lag = null; this.boss = null; this.lastRage = -9;
    this.stat = { cook: 0, charge: 0, clean: 0, calm: 0, guard: 0, broken: 0, waste: 0, lost: 0, mad: 0, happy: 0, wake: 0, router: 0, best: 0, served: { ramen: 0, dog: 0, tea: 0 }, met: {} };
    this.fine = 0; this.bonus = 0;
  }
  get level() { return this.endless ? Math.min(1, this.t / 300) : 0; }
  get hard() { return this.endless ? 1 + this.t / 130 + Math.pow(this.t / 260, 2) : 1; }
  pick(list, w) { let s = 0; for (const x of list) s += w(x); let r = this.rnd() * s; for (const x of list) { r -= w(x); if (r <= 0) return x; } return list[list.length - 1]; }
  cust() {
    const here = id => this.queue.concat(this.seats.map(s => s.cust)).filter(c => c && c.f.id === id).length;
    const f = this.pick(FOLKS, x => x.w * (this.cfg.sleep && x.id === 'night' ? 2 : 1) * Math.pow(.25, here(x.id)));
    const n = 2 + (this.rnd() < .5 ? 1 : 0) + (this.rnd() < .18 ? 1 : 0), plan = [];
    for (let i = 0; i < n; i++) plan.push(i % 2 === (this.rnd() < .72 ? 0 : 1) ? 'order' : 'charge');
    if (this.cfg.rage && this.rnd() < this.cfg.rage * f.rage * (1 + this.level)) plan.splice(1 + Math.floor(this.rnd() * (plan.length - 1)), 0, 'rage');
    if (this.cfg.sleep && this.rnd() < this.cfg.sleep * (f.id === 'night' ? 2.4 : 1)) plan.push('sleep');
    return { f, plan, wait: 24, left: 1800 + this.rnd() * 1800, mood: 'idle' };
  }
  pat(base, c) { return base * this.cfg.pat * this.patUp * c.f.pat / Math.pow(this.hard, .55); }

  step(dt) {
    if (this.over) return;
    this.t += dt;
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) { this.combo = 0; this.emit('combo0'); }
    this.flow(dt); this.cooking(dt); this.events(dt);
    const raging = this.seats.some(s => s.need && s.need.k === 'rage');
    const rate = (this.lag ? 1.7 : 1) * (raging ? 1.25 : 1);
    for (const s of this.seats) this.seatStep(s, dt, rate);
    if (!this.over && this.t >= this.cfg.dur) this.finish('time');
  }
  flow(dt) {
    const c = this.cfg;
    if ((this.arrive -= dt) <= 0 && (this.endless || this.t < c.dur - 9)) {
      const n = c.group && this.rnd() < .4 ? c.group : 1;
      for (let i = 0; i < n; i++) {
        if (this.queue.length >= 5) { this.stat.lost++; this.emit('full'); } else { this.queue.push(this.cust()); this.emit('door'); }
      }
      this.arrive = c.every * n * (.75 + this.rnd() * .5) / this.hard;
    }
    for (let i = this.queue.length - 1; i >= 0; i--) if ((this.queue[i].wait -= dt) <= 0) { this.queue.splice(i, 1); this.stat.lost++; this.emit('lost'); }
    if (c.squat && (this.squatT -= dt) <= 0) {
      const free = this.seats.filter(s => s.st === 'empty');
      if (free.length) { const s = free[Math.floor(this.rnd() * free.length)]; s.st = 'squat'; s.n = 3; s.wait = 12; this.squatT = c.squat * (.8 + this.rnd() * .4); this.emit('squat', s); } else this.squatT = .6;
    }
    for (const s of this.seats) if (s.st === 'empty' && this.queue.length) {
      if ((s.wait -= dt) > 0) continue;
      s.cust = this.queue.shift(); s.st = 'busy'; s.need = null; s.gap = (1.2 + this.rnd() * 2.6) * (this.cfg.gap || 1); this.stat.met[s.cust.f.id] = (this.stat.met[s.cust.f.id] || 0) + 1;
      this.earn(1000, s, true); this.emit('sit', s); break;
    }
  }
  seatStep(s, dt, rate) {
    if (s.st === 'squat') { if ((s.wait -= dt) <= 0) { s.st = 'empty'; s.wait = .5; this.pay(-2000, s); this.emit('squatWin', s); } return; }
    if (s.st !== 'busy') return;
    const c = s.cust, n = s.need;
    c.left = Math.max(n && n.k === 'charge' ? 0 : 65, c.left - dt * 24);
    if (!n) { if (!this.lag) s.gap -= dt; if (s.gap <= 0) this.nextNeed(s); return; }
    n.pat -= dt * (n.k === 'rage' || n.k === 'sleep' ? 1 : rate);
    if (n.k === 'charge') c.left = 60 * Math.max(0, n.pat / n.max);
    if (n.pat > 0) return;
    if (n.k === 'rage') {
      this.stat.broken++; this.fine += 3000; this.pay(-3000, s); this.emit('broken', s); this.clear(s); this.hurt('broken');
    } else if (n.k === 'sleep') { this.emit('selfWake', s); this.leave(s, true); }
    else { this.stat.mad++; this.emit('mad', s, n.k); this.leave(s, false); this.hurt(n.k); }
  }
  nextNeed(s) {
    const c = s.cust, k = c.plan.shift();
    if (!k) { this.stat.happy++; this.emit('bye', s); this.leave(s, true); return; }
    if (k === 'rage' && this.t - this.lastRage < 4) { c.plan.unshift('rage'); s.gap = 2; return; }
    let n;
    if (k === 'order') {
      const f = () => this.pick(this.cfg.foods, x => c.f.food[x]), items = [f()];
      if (this.cfg.dbl && this.rnd() < this.cfg.dbl * (1 + this.level)) items.push(f());
      n = { k, items: items.map(id => ({ id, ok: false })), pat: this.pat(items.length > 1 ? 24 : 18, c) };
    } else if (k === 'charge') n = { k, h: c.f.hours[Math.floor(this.rnd() * c.f.hours.length)], money: !!this.cfg.money && this.rnd() < .5, pat: this.pat(13, c) };
    else if (k === 'rage') { this.lastRage = this.t; n = { k, n: this.rageTaps, full: this.rageTaps, pat: 8.5 }; }
    else n = { k, n: 4, full: 4, pat: 18 };
    n.max = n.pat; s.need = n; s.menu = false; this.emit('need', s, k);
  }
  clear(s) { s.need = null; s.menu = false; s.gap = (2.2 + this.rnd() * 3.4) * (this.cfg.gap || 1) / Math.pow(this.hard, .35); }
  leave(s, ok) { s.need = null; s.menu = false; s.st = 'dirty'; s.dirt = this.dirtMax; s.gone = s.cust; s.cust = null; }
  hurt(why) {
    this.combo = 0; this.comboT = 0; this.hearts--; this.emit('hurt', why);
    if (this.hearts <= 0) this.finish('fired');
  }
  pay(v, s) { this.money = Math.max(0, this.money + v); this.emit('pay', s, v); }
  earn(v, s, quiet) {
    const bonus = quiet ? 0 : Math.round(v * Math.min(.3, this.combo * .02) / 100) * 100;
    this.bonus += bonus; this.pay(v + bonus, s);
  }
  hit(s) { this.combo++; this.comboT = 7; if (this.combo > this.stat.best) this.stat.best = this.combo; this.emit('combo', s); if (this.combo % 15 === 0 && this.hearts < 5) { this.hearts++; this.emit('heart'); } }
  tip(s, base) { const r = s.need.pat / s.need.max; if (r > .5) { const v = Math.round(base * .2 * r / 100) * 100; this.tips += v; return v; } return 0; }

  /* 자리 누르기: 상태에 맞는 일을 한다 */
  tap(i) {
    const s = this.seats[i]; if (!s || this.over) return;
    if (s.st === 'dirty') return this.wipe(i);
    if (s.st === 'squat') {
      if (--s.n > 0) return this.emit('shoo', s);
      s.st = 'empty'; s.wait = .5; this.stat.guard++; this.hit(s); this.earn(1500, s); return this.emit('squatOut', s);
    }
    if (s.st !== 'busy' || !s.need) return this.emit('idle', s);
    const n = s.need;
    if (n.k === 'order') {
      let got = 0;
      for (const it of n.items) if (!it.ok) { const k = this.tray.findIndex(x => x.id === it.id); if (k >= 0) { this.tray.splice(k, 1); it.ok = true; got += MENU[it.id].price; this.stat.served[it.id]++; } }
      if (!got) return this.emit('noFood', s, n.items.find(x => !x.ok).id);
      const done = n.items.every(x => x.ok);
      if (done) { this.hit(s); got += this.tip(s, got); }
      this.earn(got, s); this.emit(done ? 'served' : 'half', s); if (done) this.clear(s); else n.pat = Math.min(n.max, n.pat + 4);
    } else if (n.k === 'charge') { const open = !s.menu; this.seats.forEach(x => { x.menu = false; }); s.menu = open; this.emit('menu', s); }
    else if (--n.n > 0) this.emit(n.k === 'rage' ? 'soothe' : 'nudge', s);
    else if (n.k === 'rage') this.calm(s, false);
    else { this.stat.wake++; this.hit(s); this.earn(1500, s); this.emit('woke', s); s.cust.plan.push('charge'); this.clear(s); s.gap = 1; }
  }
  calm(s, tea) { this.stat.calm++; this.hit(s); this.earn(tea ? 3500 : 2000, s); this.emit('calm', s, tea); this.clear(s); }
  wipe(i) {
    const s = this.seats[i]; if (this.over || s.st !== 'dirty') return;
    if (--s.dirt > 0) return this.emit('wipe', s);
    s.st = 'empty'; s.wait = .3; this.stat.clean++; this.hit(s); this.earn(500, s); this.emit('clean', s);
  }
  charge(i, h) {
    const s = this.seats[i]; if (!s || this.over || !s.need || s.need.k !== 'charge') return;
    const n = s.need;
    if (h !== n.h) { n.pat = Math.max(.5, n.pat - n.max * .22); this.combo = 0; this.comboT = 0; s.menu = false; return this.emit('wrong', s); }
    this.stat.charge++; this.hit(s); this.earn(h * 1000 + this.tip(s, 2000), s); s.cust.left = h * 3600; this.emit('charged', s, h); this.clear(s);
  }

  cooking(dt) {
    for (const p of this.pots) {
      if (p.st === 'boil' && (p.t += dt) >= COOK.boil) { p.st = 'ready'; p.t = 0; this.emit('potReady'); }
      else if (p.st === 'ready' && (p.t += dt) >= COOK.boilOk) { p.st = 'over'; this.stat.waste++; this.emit('potOver'); }
    }
    for (const p of this.frys) {
      if (p.st === 'fry' && (p.t += dt) >= COOK.fry) { p.st = 'ready'; p.t = 0; this.emit('fryReady'); }
      else if (p.st === 'ready' && (p.t += dt) >= COOK.fryOk) { p.st = 'burnt'; this.stat.waste++; this.emit('burnt'); }
    }
    const t = this.tea; if (t.spill > 0) { t.spill -= dt; if (t.spill <= 0) t.lvl = 0; }
    else if (t.hold) { t.lvl += dt * COOK.teaRate; if (t.lvl > COOK.teaMax) { t.hold = false; t.spill = .8; this.stat.waste++; this.emit('spill'); } }
  }
  has(f) { return this.cfg.foods.includes(f); }
  put(id) { if (this.tray.length >= this.trayMax) { this.emit('trayFull'); return false; } this.tray.push({ id, u: this.uid++ }); this.stat.cook++; this.emit('tray', null, id); return true; }
  tapPot(i) {
    const p = this.pots[i]; if (!p || this.over || !this.has('ramen')) return;
    if (p.st === 'empty') { p.st = 'boil'; p.t = 0; this.emit('potOn'); }
    else if (p.st === 'ready') { p.st = 'mix'; p.n = COOK.mix; this.emit('drain'); }
    else if (p.st === 'mix') { if (p.n > 0) p.n--; this.emit('mix'); if (p.n <= 0 && this.put('ramen')) p.st = 'empty'; }
    else if (p.st === 'over') { p.st = 'empty'; this.emit('trash'); } else this.emit('early');
  }
  tapFry(i) {
    const p = this.frys[i]; if (!p || this.over || !this.has('dog')) return;
    if (p.st === 'empty') { p.st = 'fry'; p.t = 0; this.emit('fryOn'); }
    else if (p.st === 'ready') { if (this.put('dog')) p.st = 'empty'; }
    else if (p.st === 'burnt') { p.st = 'empty'; this.emit('trash'); } else this.emit('early');
  }
  /* 단축키용: 가장 급한 칸을 알아서 고른다 */
  autoPot() { const f = st => this.pots.findIndex(p => p.st === st); for (const st of ['mix', 'ready', 'over', 'empty']) if (f(st) >= 0) return this.tapPot(f(st)); this.emit('early'); }
  autoFry() { const f = st => this.frys.findIndex(p => p.st === st); for (const st of ['ready', 'burnt', 'empty']) if (f(st) >= 0) return this.tapFry(f(st)); this.emit('early'); }
  teaDown() {
    const t = this.tea; if (this.over || t.spill > 0 || t.hold) return;
    if (this.tray.length >= this.trayMax) return this.emit('trayFull');
    t.hold = true; this.emit('pour');
  }
  teaUp() {
    const t = this.tea; if (!t.hold) return; t.hold = false; this.emit('pourEnd');
    if (t.lvl < COOK.teaMin) return this.emit('teaLow');
    const p = t.lvl >= COOK.teaPerfect; if (this.put('tea')) { t.lvl = 0; if (p) { this.tips += 200; this.pay(200, null); this.emit('teaPerfect'); } }
  }
  tapTray(k) {
    const it = this.tray[k]; if (!it || this.over) return;
    if (it.id === 'tea') { const s = this.seats.find(x => x.need && x.need.k === 'rage'); if (s) { this.tray.splice(k, 1); return this.calm(s, true); } }
    if (it.bin) { this.tray.splice(k, 1); this.stat.waste++; return this.emit('trash'); }
    this.tray.forEach(x => { x.bin = false; }); it.bin = true; this.emit('binAsk');
  }

  events(dt) {
    const c = this.cfg;
    if (c.lag) {
      if (this.lag) { if ((this.lag.t -= dt) <= 0) { this.lag = null; this.lagT = c.lag; this.emit('lagEnd', null, false); } }
      else if ((this.lagT -= dt) <= 0 && !this.boss) { this.lag = { t: 11, n: 6 }; this.emit('lag'); }
    }
    if (c.boss) {
      if (this.boss) {
        this.boss.t -= dt;
        if (this.boss.st === 'warn' && this.boss.t <= 0) { this.boss = { st: 'here', t: 5 }; this.emit('bossHere'); }
        else if (this.boss.st === 'here' && this.boss.t <= 0) {
          const bad = this.mess(); this.boss = null; this.bossT = c.boss;
          if (bad) { this.fine += bad * 2000; this.pay(-bad * 2000, null); } else { this.hit(null); this.pay(8000, null); }
          this.emit('bossGo', null, bad);
        }
      } else if ((this.bossT -= dt) <= 0 && !this.lag && (this.endless || this.t < c.dur - 12)) { this.boss = { st: 'warn', t: 5 }; this.emit('bossWarn'); }
    }
  }
  mess() { return this.seats.filter(s => s.st === 'dirty' || s.st === 'squat' || (s.need && (s.need.k === 'rage' || s.need.k === 'sleep'))).length; }
  router() { if (!this.lag || this.over) return; if (--this.lag.n > 0) return this.emit('routerHit'); this.lag = null; this.lagT = this.cfg.lag; this.stat.router++; this.hit(null); this.pay(2000, null); this.emit('lagEnd', null, true); }

  finish(why) {
    if (this.over) return; const T = this.cfg.target, m = this.money;
    const stars = this.endless || why === 'fired' ? 0 : m >= T * STAR3 ? 3 : m >= T * STAR2 ? 2 : m >= T ? 1 : 0;
    const base = this.endless ? Math.round(this.t / 30) * 1000 : 5000, combo = Math.min(5000, this.stat.best * 100);
    const lines = { base, tips: this.tips, star: stars * 1500, combo, broken: -Math.min(this.fine, 9000), waste: -Math.min(3000, this.stat.waste * 300) };
    const wage = Math.max(1000, Object.values(lines).reduce((a, b) => a + b, 0));
    this.over = { why, stars, clear: stars > 0, money: m, lines, wage, kind: this.kind(why), t: this.t }; this.emit('over', null, this.over);
  }
  kind(why) {
    const s = this.stat;
    if (s.broken >= 3) return 'chaos'; if (s.waste >= 7) return 'burn'; if (why === 'fired' && this.t < (this.endless ? 25 : 50)) return 'rookie';
    const v = { cook: s.cook / 14, charge: s.charge / 11, clean: s.clean / 10, calm: s.calm / 3.2, guard: (s.guard + s.wake) / 4 };
    return Object.keys(v).reduce((a, b) => v[b] > v[a] ? b : a);
  }
}
if (typeof module !== 'undefined') module.exports = { Shift, COOK, STAR2, STAR3 };
