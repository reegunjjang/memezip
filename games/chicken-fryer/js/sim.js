// 게임 규칙. 화면과 무관하게 돌아가며, 일어난 일은 events에 쌓는다.
const SIM = (() => {
  const D = typeof module !== 'undefined' ? require('./data.js') : { FLAVORS, PRICE_MU, PRICE_DRINK, PEOPLE };
  const COAT = 1.3, COAT_THICK = 4.2, REST = 1.3;
  // band: 알맞은 온도, t: 걸리는 시간, late: 완벽 구간 끝, burn: 타는 지점(진행도)
  const FRY = [
    { name: '초벌', band: [155, 177], t: 5, late: 1.55, burn: 2.15 },
    { name: '재벌', band: [178, 200], t: 4.2, late: 1.5, burn: 2.05 },
  ];
  const T_MIN = 130, T_MAX = 232, SMOKE = 214, FIRE = 226;
  const TICKET_SLOTS = 4;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  class Game {
    constructor(cfg, gear = {}, rng = Math.random) {
      this.cfg = cfg; this.gear = gear; this.rng = rng;
      this.t = 0; this.left = cfg.time; this.over = null;
      this.revenue = 0; this.hearts = 5; this.combo = 0;
      this.stat = { delivered: 0, perfect: 0, banban: 0, muManyi: 0, burnt: 0, missed: 0, maxCombo: 0, qsum: 0 };
      this.bowls = Array(gear.bowl ? 2 : 1).fill(null);
      const nb = gear.basket ? 3 : 2;
      this.fry = FRY.map((f) => ({ temp: (f.band[0] + f.band[1]) / 2 + 3, on: false, slots: Array(nb).fill(null), fire: 0 }));
      this.rack = [null, null, null];
      this.boxes = Array(gear.box ? 3 : 2).fill(null);
      this.active = 0;
      this.tickets = Array(TICKET_SLOTS).fill(null);
      this.queue = [];
      this.nextAt = 0.6; this.rushIdx = 0; this.rushAt = 40; this.uid = 1;
      this.events = [];
      this.boss = cfg.boss ? { ...cfg.boss, max: cfg.boss.hp, next: 9, tele: null, fx: null, home: 0, away: 0, n: 0, msgs: 0 } : null;
    }
    emit(type, d) { this.events.push({ type, ...d }); }
    pick(a) { return a[Math.floor(this.rng() * a.length)]; }
    level() { return this.cfg.endless ? this.t / 35 : 0; }

    // ---- 주문 ----
    makeOrder(whoId) {
      const c = this.cfg;
      const keys = Object.keys(c.flavors);
      const roll = () => {
        let r = this.rng() * keys.reduce((s, k) => s + c.flavors[k], 0);
        for (const k of keys) { r -= c.flavors[k]; if (r <= 0) return k; }
        return keys[0];
      };
      const a = roll(); let b = a;
      if (keys.length > 1 && this.rng() < c.half) { while (b === a) b = roll(); }
      const pid = whoId || this.pick(c.who);
      const who = D.PEOPLE.find((p) => p.id === pid);
      let mu = c.mu[0] + Math.floor(this.rng() * (c.mu[1] - c.mu[0] + 1));
      if (c.mu[1] === 3 && a !== b && this.rng() < 0.3) mu = 3;
      const dr = this.rng() < c.drink ? (this.rng() < 0.3 ? 2 : 1) : 0;
      const pat = Math.max(18, c.pat - this.level() * 2) * who.pat;
      return { id: this.uid++, who: who.id, halves: [a, b], mu, dr, max: pat, pat, born: this.t, flash: 0 };
    }
    addOrders(n, whoId) {
      for (let i = 0; i < n; i++) if (this.queue.length < 6) this.queue.push(this.makeOrder(whoId));
      this.fillTickets();
    }
    fillTickets() {
      for (let i = 0; i < TICKET_SLOTS; i++) {
        if (!this.tickets[i] && this.queue.length) {
          const o = this.tickets[i] = this.queue.shift();
          o.born = this.t;
          this.emit('order', { slot: i, order: o });
        }
      }
    }
    ticketCount() { return this.tickets.filter(Boolean).length; }

    // ---- 매 프레임 ----
    step(dt) {
      if (this.over) return;
      this.t += dt; this.left -= dt;
      this.stepHeat(dt); this.stepItems(dt); this.stepOrders(dt);
      if (this.boss) this.stepBoss(dt);
      if (!this.over && this.hearts <= 0) this.finish('hearts');
      if (!this.over && this.left <= 0) this.finish('time');
    }
    finish(why) {
      let win;
      if (this.boss) win = why === 'boss'; else win = why === 'time' && this.revenue >= this.cfg.stars[0];
      if (this.cfg.endless) win = true;
      let bonus = 0;
      if (this.boss && win) { bonus = Math.round(Math.max(0, this.left)) * 1000; this.revenue += bonus; }
      let stars = 0;
      if (!this.cfg.endless && win) stars = Math.max(1, this.cfg.stars.filter((s) => this.revenue >= s).length);
      this.over = { why, win, stars, bonus };
      this.emit('over', this.over);
    }
    stepHeat(dt) {
      this.fry.forEach((f, i) => {
        if (f.fire > 0) return;
        const mid = (FRY[i].band[0] + FRY[i].band[1]) / 2;
        if (this.cfg.auto) { f.temp += (mid + Math.sin(this.t * 0.9 + i) * 4 - f.temp) * dt; return; }
        const k = this.gear.pot ? 0.75 : 1;
        f.temp = clamp(f.temp + (f.on ? 3.3 : -1.9 * (this.cfg.cool || 1)) * k * dt, T_MIN, T_MAX);
        if (f.temp >= FIRE) {
          f.fire = 3; f.on = false;
          let n = 0;
          f.slots.forEach((it, s) => { if (it) { it.p = 9; n++; } });
          this.emit('fire', { vat: i, n });
        }
      });
    }
    stepItems(dt) {
      this.bowls.forEach((it) => { if (it) it.coat += dt; });
      this.rack.forEach((it) => { if (it) it.rest += dt; });
      const ease = this.cfg.ease || 1;
      this.fry.forEach((f, i) => {
        const F = FRY[i];
        f.slots.forEach((it, s) => {
          if (!it || f.fire > 0) return;
          let rate = 1;
          if (f.temp < F.band[0]) { rate = 0.6; it.bad += dt; } else if (f.temp > F.band[1]) { rate = 1.5; it.bad += dt; }
          const was = it.p;
          it.p += (dt / F.t) * rate / (it.p > 1 ? ease : 1);
          if (was < 1 && it.p >= 1) this.emit('ready', { vat: i, slot: s });
          if (was < F.late && it.p >= F.late) this.emit('late', { vat: i, slot: s });
          if (was < F.burn && it.p >= F.burn) this.emit('burnt', { vat: i, slot: s });
        });
      });
    }
    stepOrders(dt) {
      const c = this.cfg;
      if (this.t >= this.nextAt && this.left > 14) {
        this.addOrders(1);
        const gap = Math.max(2.8, c.gap - this.level() * 0.6);
        this.nextAt = this.t + gap * (0.8 + this.rng() * 0.4);
      } else if (this.t > 3 && !this.ticketCount() && !this.queue.length && this.nextAt - this.t > 1.2) this.nextAt = this.t + 1.2;
      if (c.rush[this.rushIdx] && this.t >= c.rush[this.rushIdx][0]) {
        const n = c.rush[this.rushIdx][1]; this.rushIdx++;
        this.emit('rush', { n }); this.addOrders(n);
      }
      if (c.endless && this.t >= this.rushAt) {
        const n = Math.min(4, 2 + Math.floor(this.level() / 3)); this.rushAt += 42;
        this.emit('rush', { n }); this.addOrders(n);
      }
      const hold = this.boss && this.boss.fx && this.boss.fx.kind === 'var';
      this.tickets.forEach((o, i) => {
        if (!o) return;
        if (o.flash > 0) o.flash -= dt;
        if (hold) return;
        o.pat -= dt;
        if (o.pat <= 0) {
          this.tickets[i] = null; this.hearts--; this.combo = 0; this.stat.missed++;
          if (this.boss) this.boss.hp = Math.min(this.boss.max, this.boss.hp + 6);
          this.emit('expire', { slot: i, order: o });
        }
      });
      this.fillTickets();
    }

    // ---- 보스 ----
    phase() {
      if (!this.boss) return 0;
      const r = this.boss.hp / this.boss.max;
      return r > 0.66 ? 0 : r > 0.33 ? 1 : 2;
    }
    stepBoss(dt) {
      const b = this.boss;
      if (b.fx) {
        b.fx.t -= dt;
        if (b.fx.t <= 0) {
          if (b.fx.kind === 'var') this.applyVar();
          b.fx = null;
        }
      }
      if (b.tele) {
        b.tele.t -= dt;
        if (b.tele.t <= 0) { const k = b.tele.kind; b.tele = null; this.bossHit(k); }
        return;
      }
      if (this.t >= b.next && this.left > 10) {
        const set = b.type === 'chat' ? ['burst', 'addmu', 'burst', 'shake'] : ['goal', 'shake', 'goal', 'var'];
        const kind = set[b.n % set.length]; b.n++;
        b.tele = { kind, t: 2 };
        b.next = this.t + 2 + b.every - this.phase() * 1.5;
        this.emit('tele', { kind });
      }
    }
    bossHit(kind) {
      const b = this.boss;
      if (kind === 'burst') this.addOrders(2 + (this.phase() > 1 ? 1 : 0));
      if (kind === 'goal') { if (b.n % 3 === 0) b.away++; else b.home++; b.fx = { kind, t: 2 }; this.addOrders(this.phase() > 0 ? 3 : 2, 'fan'); }
      if (kind === 'shake') { b.fx = { kind, t: 1.2 }; this.fry.forEach((f) => { if (!f.fire) { f.temp = Math.min(FIRE - 9, f.temp + 14); f.on = true; } }); }
      if (kind === 'var') b.fx = { kind, t: 3 };
      if (kind === 'addmu') {
        const o = this.newest((x) => x.mu < 3);
        if (o) { o.mu++; o.flash = 3; }
      }
      this.emit('hit', { kind });
    }
    newest(ok) { return this.tickets.filter((o) => o && ok(o)).sort((a, b) => b.id - a.id)[0]; }
    applyVar() {
      const o = this.newest(() => true); if (!o) return;
      const keys = Object.keys(this.cfg.flavors).filter((k) => k !== o.halves[1]);
      o.halves[1] = this.pick(keys); o.flash = 3.5; o.pat = Math.min(o.max, o.pat + 8);
      this.emit('changed', { order: o });
    }

    // ---- 손으로 하는 일. 성공하면 true ----
    no(why, at) { this.emit('no', { why, at }); return false; }
    raw() {
      const i = this.bowls.indexOf(null);
      if (i < 0) return this.no('bowlFull', ['raw', 0]);
      this.bowls[i] = { id: this.uid++, q: 100, coat: 0, p: 0, bad: 0, rest: 0, stage: 0 };
      this.emit('move', { item: this.bowls[i], from: ['raw', 0], to: ['bowl', i] });
      return true;
    }
    dropIn(v, it, from) {
      const f = this.fry[v];
      if (f.fire > 0) return this.no('fire', from);
      const s = f.slots.indexOf(null);
      if (s < 0) return this.no('vatFull', from);
      it.p = 0; it.bad = 0; f.slots[s] = it; it.stage = v + 1;
      if (!this.cfg.auto) f.temp = Math.max(T_MIN, f.temp - 5);
      this.emit('move', { item: it, from, to: ['fry' + v, s] });
      return true;
    }
    bowl(i) {
      const it = this.bowls[i];
      if (!it) return this.no('empty', ['bowl', i]);
      if (it.coat < COAT) return this.no('coating', ['bowl', i]);
      if (!this.dropIn(0, it, ['bowl', i])) return false;
      if (it.coat > COAT_THICK) { it.q -= 12; this.emit('grade', { at: ['fry0', 0], g: 'thick' }); }
      this.bowls[i] = null; return true;
    }
    vat(v, s) {
      const f = this.fry[v], it = f.slots[s], F = FRY[v];
      if (f.fire > 0) return this.lid(v);
      if (!it) return this.no('empty', ['fry' + v, s]);
      if (it.p >= F.burn) {
        f.slots[s] = null; this.revenue = Math.max(0, this.revenue - 1500); this.stat.burnt++;
        this.emit('trash', { at: ['fry' + v, s], cost: 1500, burnt: true }); return true;
      }
      if (it.p < 0.8) return this.no('raw', ['fry' + v, s]);
      const to = v === 0 ? this.rack.indexOf(null) : this.boxes.indexOf(null);
      if (to < 0) return this.no(v === 0 ? 'rackFull' : 'boxFull', ['fry' + v, s]);
      const g = it.p < 1 ? 'early' : it.p <= F.late ? 'good' : 'late';
      if (g === 'early') it.q -= 14;
      if (g === 'late') it.q -= 24;
      it.q -= Math.min(20, Math.max(0, it.bad - 1.2) * 5);
      f.slots[s] = null;
      const at = v === 0 ? ['rack', to] : ['box', to];
      if (v === 0) { it.rest = 0; it.stage = 1.5; this.rack[to] = it; } else {
        it.stage = 3; this.boxes[to] = { item: it, halves: ['f', 'f'], n: 0, mu: 0, dr: 0 };
        if (!this.boxes[this.active] || this.boxes.filter(Boolean).length === 1) this.active = to;
      }
      this.emit('move', { item: it, from: ['fry' + v, s], to: at });
      this.emit('grade', { at, g });
      return true;
    }
    lid(v) {
      const f = this.fry[v]; f.fire--;
      this.emit('lid', { vat: v, left: f.fire });
      if (f.fire <= 0) f.temp = FRY[v].band[0];
      return true;
    }
    rackTap(i) {
      const it = this.rack[i];
      if (!it) return this.no('empty', ['rack', i]);
      if (it.rest < REST) return this.no('resting', ['rack', i]);
      if (!this.dropIn(1, it, ['rack', i])) return false;
      this.rack[i] = null; return true;
    }
    burner(v) {
      if (this.cfg.auto) return this.no('auto', ['knob', v]);
      const f = this.fry[v];
      if (f.fire > 0) return this.lid(v);
      f.on = !f.on; this.emit('burner', { vat: v, on: f.on }); return true;
    }
    select(i) { if (!this.boxes[i]) return this.no('empty', ['box', i]); this.active = i; this.emit('select', { i }); return true; }
    cur() { return this.boxes[this.active] || null; }
    has(k) { return k === 'mu' ? this.cfg.mu[1] > 0 : k === 'dr' ? this.cfg.drink > 0 : !!this.cfg.flavors[k]; }
    sauce(k) {
      const b = this.cur();
      if (!this.has(k)) return false;
      if (!b) return this.no('noBox', ['btn', k]);
      if (b.n >= 2) return this.no('sauced', ['box', this.active]);
      b.halves[b.n++] = k; this.emit('sauce', { box: this.active, half: b.n - 1, k }); return true;
    }
    side(k) {
      const b = this.cur();
      if (!this.has(k)) return false;
      if (!b) return this.no('noBox', ['btn', k]);
      b[k] = (b[k] + 1) % 4; this.emit('side', { box: this.active, k, n: b[k] }); return true;
    }
    trash() {
      if (!this.cur()) return this.no('noBox', ['btn', 'trash']);
      const at = ['box', this.active];
      this.boxes[this.active] = null; this.revenue = Math.max(0, this.revenue - 1500);
      this.emit('trash', { at, cost: 1500 }); this.nextBox(); return true;
    }
    nextBox() { const i = this.boxes.findIndex(Boolean); if (i >= 0) this.active = i; }
    fits(b, o) {
      if (!b || !o) return false;
      const x = [...b.halves].sort().join(''), y = [...o.halves].sort().join('');
      return x === y && b.mu === o.mu && b.dr === o.dr;
    }
    // i를 주면 그 주문서로, 없으면 맞는 주문 중 가장 급한 쪽으로
    deliver(i = -1) {
      const b = this.cur();
      if (!b) return this.no('noBox', i >= 0 ? ['ticket', i] : ['btn', 'done']);
      if (i < 0) {
        const ok = this.tickets.map((o, k) => [o, k]).filter(([o]) => this.fits(b, o)).sort((p, q) => p[0].pat - q[0].pat);
        if (!ok.length) return this.no('mismatch', ['box', this.active]);
        i = ok[0][1];
      }
      const o = this.tickets[i];
      if (!o) return false;
      if (!this.fits(b, o)) { o.pat = Math.max(1, o.pat - 2); return this.no('mismatch', ['ticket', i]); }
      const q = clamp(b.item.q, 0, 100);
      const price = D.FLAVORS[o.halves[0]].price + D.FLAVORS[o.halves[1]].price + o.mu * D.PRICE_MU + o.dr * D.PRICE_DRINK;
      const banban = o.halves[0] !== o.halves[1], many = banban && o.mu === 3;
      const grade = q >= 90 ? 2 : q >= 65 ? 1 : 0;
      let pay = price * [0.7, 1, 1.15][grade] + 4000 * (o.pat / o.max) + (many ? 3000 : 0);
      pay *= 1 + Math.min(this.combo, 10) * 0.03;
      if (this.gear.gold) pay *= 1.1;
      pay = Math.round(pay / 100) * 100;
      this.revenue += pay; this.combo++;
      const S = this.stat;
      S.delivered++; S.qsum += q; S.maxCombo = Math.max(S.maxCombo, this.combo);
      if (grade === 2) S.perfect++; if (banban) S.banban++; if (many) S.muManyi++;
      if (this.cfg.endless && S.delivered % 10 === 0 && this.hearts < 5) { this.hearts++; this.emit('heal', {}); }
      this.tickets[i] = null; this.boxes[this.active] = null;
      this.emit('deliver', { slot: i, box: this.active, pay, grade, many, order: o, combo: this.combo });
      this.nextBox();
      if (this.boss) {
        const dmg = 7 + grade * 1.5 + Math.min(this.combo, 6) * 0.5 + (many ? 2 : 0);
        this.boss.hp = Math.max(0, this.boss.hp - dmg);
        if (this.boss.hp <= 0) this.finish('boss');
      }
      this.fillTickets();
      return true;
    }

    // 키보드용: 가장 많이 진행된 것을 고른다
    best(area) {
      const top = (arr, val) => arr.reduce((m, it, i) => (it && (m < 0 || val(it) > val(arr[m])) ? i : m), -1);
      if (area === 'bowl') return this.bowl(Math.max(0, top(this.bowls, (x) => x.coat)));
      if (area === 'rack') return this.rackTap(Math.max(0, top(this.rack, (x) => x.rest)));
      const v = area === 'fry0' ? 0 : 1;
      return this.vat(v, Math.max(0, top(this.fry[v].slots, (x) => x.p)));
    }
  }
  return { Game, FRY, COAT, COAT_THICK, REST, T_MIN, T_MAX, SMOKE, FIRE, TICKET_SLOTS };
})();
if (typeof module !== 'undefined') module.exports = SIM;
