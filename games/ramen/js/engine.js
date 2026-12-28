// 화면과 분리된 가게 규칙: 냄비, 손님, 돈. 바뀐 일은 emit(종류, 내용)으로만 알립니다.
import { STAGES, ZONES, BOIL, DRY, EGG_COOK, MANDU_COOK, TOPS, STAR_AT, REGULARS, recipe, priceOf } from './data.js?v=0c357962';

const zoneAt = (t) => ZONES.findIndex((z) => t < z.to);
const same = (a, b) => TOPS.every((k) => (a[k] || 0) === (b[k] || 0));
const ORDER = { raw: 0, kko: 1, mid: 2, soft: 3, soggy: 4, burnt: 5 };
export const emptyPot = () => ({ state: 'empty', t: 0, cook: 0, soup: false, cold: 0, tops: [], ruined: false });

export class Shop {
  constructor(stage, emit = () => {}, rand = Math.random) {
    this.stage = stage; this.S = STAGES[stage]; this.emit = emit; this.rand = rand;
    this.t = 0; this.over = false; this.fire = this.S.fire || 1;
    this.pots = Array.from({ length: this.S.burners }, emptyPot);
    this.seats = Array(this.S.seats).fill(null);
    this.sales = 0; this.streak = 0; this.bestStreak = 0; this.served = 0; this.perfect = 0; this.lost = 0; this.wasted = 0;
    this.queue = this.plan();
    this.total = this.queue.length;
    this.max = this.queue.reduce((a, g) => a + g.orders.reduce((x, o) => x + priceOf(o), 0), 0);
    this.goals = (this.S.starAt || STAR_AT).map((q) => Math.round((this.max * q) / 500) * 500);
    this.nextAt = 0.8;
  }

  plan() {
    const { menu, count, boss } = this.S, sum = menu.reduce((a, m) => a + m[1], 0), out = [];
    // 새로 나온 메뉴가 꼭 한 번씩은 나오게 앞쪽에 섞어 넣습니다
    const must = menu.map((m) => m[0]).sort(() => this.rand() - 0.5).slice(0, count);
    const pickMenu = () => { let r = this.rand() * sum; for (const [k, w] of menu) if ((r -= w) < 0) return k; return menu[0][0]; };
    let who = [], last = '';
    for (let i = 0; i < count; i++) {
      if (!who.length) who = [...REGULARS].sort(() => this.rand() - 0.5);
      if (who[0] === last && who.length > 1) who.push(who.shift());
      last = who.shift();
      out.push({ who: last, orders: [recipe(i % 2 === 0 && must.length ? must.pop() : pickMenu())] });
    }
    if (boss) out.splice(boss.at, 0, { who: 'boss', boss: true, orders: Array.from({ length: boss.bowls }, (_, i) => recipe(i === boss.bowls - 1 ? 'all' : pickMenu())) });
    return out;
  }

  get stars() { return this.goals.filter((g) => this.sales >= g).length; }
  get waiting() { return this.queue.length; }

  zone(p) { return p.state === 'cook' ? ZONES[zoneAt(p.cook)].id : null; }

  /* 재료 넣기: 성공하면 null, 안 되면 이유 */
  add(i, item) {
    const p = this.pots[i];
    if (!p || this.over) return 'none';
    if (item === 'dump') {
      if (p.state === 'empty') return 'already';
      if (p.state === 'cook') { this.wasted++; this.sales = Math.max(0, this.sales - 500); }
      this.pots[i] = emptyPot(); this.emit('dump', { i, cost: p.state === 'cook' ? 500 : 0 }); return null;
    }
    if (p.ruined) return 'ruined';
    if (item === 'water') {
      if (p.state !== 'empty') return 'full';
      p.state = 'water'; p.t = 0; this.emit('add', { i, item }); return null;
    }
    if (p.state === 'empty') return 'needwater';
    if (item === 'soup') {
      if (p.soup) return 'twice';
      p.soup = true; this.emit('add', { i, item }); return null;
    }
    if (item === 'noodle') {
      if (!p.soup) return 'needsoup';
      if (p.state === 'cook') return 'twice';
      p.cold = p.t >= BOIL ? 0 : 1; p.state = 'cook'; p.cook = p.cold ? -(BOIL - p.t) * 0.6 : 0;
      this.emit('add', { i, item, cold: p.cold }); return null;
    }
    if (p.state !== 'cook') return 'neednoodle';
    if (p.tops.filter((x) => x.id === item).length >= 2) return 'twice';
    p.tops.push({ id: item, t: 0 }); this.emit('add', { i, item }); return null;
  }

  topsOf(p) { const c = {}; for (const x of p.tops) c[x.id] = (c[x.id] || 0) + 1; return c; }

  /* 이 냄비를 어느 손님에게 낼지: 토핑이 맞는 손님 중 익힘이 가깝고 더 급한 쪽 */
  match(i) {
    const p = this.pots[i];
    if (!p || p.state !== 'cook') return -1;
    const tops = this.topsOf(p), z = ORDER[this.zone(p)];
    let best = -1, score = Infinity;
    this.seats.forEach((g, k) => {
      if (!g || g.state !== 'wait' || !same(tops, g.order.tops)) return;
      const v = Math.abs(ORDER[g.order.done] - z) * 10 + g.left / g.wait;
      if (v < score) { score = v; best = k; }
    });
    return best;
  }

  judge(p, order) {
    const z = this.zone(p), d = ORDER[z] - ORDER[order.done];
    let q = 1, why = null;
    if (z === 'raw') { q = 0.1; why = 'raw'; }
    else if (z === 'soggy') { q = 0.25; why = 'soggy'; }
    else if (d !== 0) { q = Math.abs(d) === 1 ? 0.65 : 0.4; why = d < 0 ? 'early' : 'late'; }
    if (p.tops.some((x) => x.id === 'mandu' && x.t < MANDU_COOK)) { q -= 0.3; why ||= 'mandu'; }
    if (p.tops.some((x) => x.id === 'egg' && x.t < EGG_COOK)) { q -= 0.25; why ||= 'egg'; }
    if (p.cold) { q -= 0.2; why ||= 'cold'; }
    q = Math.max(0.05, q);
    return { q, why, level: q >= 0.95 ? 'perfect' : q >= 0.6 ? 'good' : 'bad' };
  }

  serve(i) {
    const p = this.pots[i];
    if (this.over || !p || p.state === 'empty') return 'nothing';
    if (p.ruined) return 'ruined';
    if (p.state !== 'cook') return 'neednoodle';
    const k = this.match(i);
    if (k < 0) return 'nomatch';
    const g = this.seats[k], order = g.order, r = this.judge(p, order), price = priceOf(order);
    this.served++;
    if (r.level === 'perfect') { this.perfect++; this.streak++; this.bestStreak = Math.max(this.bestStreak, this.streak); } else this.streak = 0;
    const pay = Math.round((price * r.q) / 100) * 100;
    const tip = r.level === 'perfect' ? Math.round((price * (0.22 * (g.left / g.wait) + 0.03 * Math.min(5, this.streak - 1))) / 100) * 100 : 0;
    this.sales += pay + tip;
    g.lastTops = p.tops; g.state = 'eat'; g.eat = g.boss ? 1.5 : 2.4; g.mood = r.level; g.bowls++;
    this.pots[i] = emptyPot();
    this.emit('serve', { i, k, g, ...r, pay, tip, order, tops: p.tops, streak: this.streak });
    return null;
  }

  tick(dt) {
    if (this.over) return;
    this.t += dt;
    const f = dt * this.fire;
    this.pots.forEach((p, i) => {
      if (p.state === 'water') {
        const b = p.t < BOIL; p.t += f;
        if (b && p.t >= BOIL) this.emit('boil', { i });
        if (!p.ruined && p.t >= BOIL + DRY) { p.ruined = true; this.wasted++; this.emit('burn', { i, dry: true }); }
      } else if (p.state === 'cook') {
        const a = zoneAt(p.cook); p.cook += f; p.t += f;
        for (const x of p.tops) x.t += f;
        const b = zoneAt(p.cook);
        if (a !== b) {
          this.emit('zone', { i, zone: ZONES[b].id });
          if (ZONES[b].id === 'burnt') { p.ruined = true; this.wasted++; this.streak = 0; this.emit('burn', { i }); }
        }
      }
    });
    this.seats.forEach((g, k) => {
      if (!g) return;
      if (g.state === 'in') { g.in -= dt; if (g.in <= 0) { g.state = 'wait'; this.emit('order', { k, g }); } }
      else if (g.state === 'wait') {
        const was = g.left / g.wait; g.left -= dt; const now = g.left / g.wait;
        if (was > 0.3 && now <= 0.3) this.emit('hurry', { k, g });
        if (g.left <= 0) { g.state = 'out'; g.out = 1.3; g.mood = 'angry'; this.lost++; this.streak = 0; this.emit('angry', { k, g }); }
      } else if (g.state === 'eat') {
        g.eat -= dt;
        if (g.eat <= 0) {
          if (g.orders.length) { g.order = g.orders.shift(); g.left = g.wait; g.state = 'wait'; g.mood = null; this.emit('next', { k, g }); }
          else { g.state = 'out'; g.out = 1; this.emit('leave', { k, g }); }
        }
      } else if (g.state === 'out') { g.out -= dt; if (g.out <= 0) this.seats[k] = null; }
    });
    // 손님 입장. 가게가 텅 비면 기다리지 않고 바로 들어옵니다
    this.nextAt -= dt;
    if (this.queue.length && this.seats.every((s) => !s)) this.nextAt = Math.min(this.nextAt, 0.5);
    if (this.queue.length && this.nextAt <= 0) {
      const free = this.seats.map((s, i) => (s ? -1 : i)).filter((i) => i >= 0);
      if (free.length) {
        const q = this.queue.shift(), k = free[Math.floor(this.rand() * free.length)], orders = [...q.orders], wait = q.boss ? this.S.boss.wait : this.S.wait;
        this.seats[k] = { who: q.who, boss: !!q.boss, order: orders.shift(), orders, wait, left: wait, state: 'in', in: 0.7, eat: 0, out: 0, mood: null, bowls: 0, size: q.orders.length };
        this.nextAt = this.S.gap * (0.85 + this.rand() * 0.3);
        this.emit('enter', { k, g: this.seats[k] });
      }
    }
    if (!this.queue.length && this.seats.every((s) => !s)) { this.over = true; this.emit('end', { stars: this.stars }); }
  }

  /* 다음에 할 일 (첫 스테이지 안내용). skip: 다른 냄비가 이미 맡은 손님 */
  advice() {
    const wait = this.seats.map((g, k) => ({ g, k })).filter((x) => x.g && x.g.state === 'wait').sort((a, b) => a.g.left - b.g.left);
    if (!wait.length) return null;
    const i = this.pots.findIndex((p) => p.state !== 'empty'), pot = i < 0 ? 0 : i, p = this.pots[pot], o = wait[0].g.order;
    if (p.ruined) return { pot, item: 'dump', say: '타버렸어요. 버리기를 누르고 냄비를 비우세요' };
    if (p.state === 'empty') return { pot, item: 'water', say: '물을 고르고 냄비를 누르세요' };
    if (!p.soup) return { pot, item: 'soup', say: '이제 스프를 넣으세요' };
    if (p.state === 'water') return p.t < BOIL ? { pot, item: null, say: '물이 끓을 때까지 잠깐만요' } : { pot, item: 'noodle', say: '보글보글! 지금 면을 넣으세요' };
    const have = this.topsOf(p), need = TOPS.find((k) => (o.tops[k] || 0) > (have[k] || 0));
    if (need) return { pot, item: need, say: '토핑을 넣으세요' };
    return this.zone(p) === o.done || ORDER[this.zone(p)] > ORDER[o.done] ? { pot, item: 'serve', say: '초록 칸이다! 서빙을 누르세요' } : { pot, item: null, say: '막대가 초록 칸에 올 때까지 기다리세요' };
  }
}
