'use strict';
/* 화면과 분리된 게임 규칙. 시간은 모두 초 단위 */
const Logic = (() => {
  const RAIL = 4, MISS_MAX = 3;
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  function weighted(r, mix) { let s = 0; for (const k in mix) s += mix[k]; let x = r() * s; for (const k in mix) if ((x -= mix[k]) < 0) return k; return 'aa'; }

  function makeItem(r, d, k = weighted(r, d.mix)) {
    const it = { k };
    if (k === 'aa' || k === 'latte') it.ice = pick(r, d.ice);
    if (k === 'aa' || k === 'latte' || k === 'hot') { it.shot = r() < d.shot2 ? 2 : 1; it.decaf = r() < (d.decaf || 0); }
    if (k === 'bagel') it.cream = r() < (d.cream || 0);
    return it;
  }
  const same = (a, b) => a.k === b.k && a.ice === b.ice && a.shot === b.shot && !!a.decaf === !!b.decaf && !!a.cream === !!b.cream;
  const price = it => KIND[it.k].price + (it.shot === 2 ? 500 : 0) + (it.decaf ? 500 : 0) + (it.cream ? 800 : 0);

  function makeOrder(r, d, seen, group, first) {
    const items = [];
    if (group) { const a = makeItem(r, d, 'aa'), b = makeItem(r, d, r() < .5 ? 'aa' : 'latte'); a.decaf = false; items.push(a, { ...a }, { ...a }, b); }
    else {
      items.push(makeItem(r, d, first)); const drink = items[0].k !== 'bagel';
      if (r() < d.extra) items.push(d.mix.bagel && drink ? (r() < .6 ? makeItem(r, d, 'bagel') : makeItem(r, d)) : r() < .5 && drink ? { ...items[0] } : makeItem(r, d));
    }
    let c;
    if (group) c = 'intern'; else if (d.cast && !seen.slice(-1).includes(d.cast) && r() < .5) c = d.cast; else if (items.some(x => x.decaf) && !seen.includes('boss')) c = 'boss'; else c = pick(r, CUST.filter(x => !seen.includes(x.id) && (x.id !== 'design' || (d.day || 0) >= 8) && (x.id !== 'ice' || items[0].k === 'aa'))).id;
    seen.push(c); if (seen.length > 4) seen.shift();
    if (c === 'ice') items.forEach(x => { if (x.ice) x.ice = 3; if (x.k === 'hot') { x.k = 'aa'; x.ice = 3; } });
    return { items: items.map(x => ({ ...x, done: false })), c, group: !!group, wait: d.wait + 8 * (items.length - 1) };
  }

  function endlessDay(i) {
    const lv = Math.min(1, i / 45), mix = { aa: 6, latte: 2 };
    if (i > 4) mix.bagel = 1.5; if (i > 9) mix.hot = 1.2; if (i > 14) mix.straw = 1.2; if (i > 18) mix.mango = 1.2;
    return { day: 10, mix, ice: [1, 2, 3], shot2: .3, decaf: i > 7 ? .2 : 0, cream: i > 7 ? .5 : 0, extra: .1 + .3 * lv, wait: Math.max(12, 38 - 14 * lv - Math.max(0, i - 45) * .12), gap: 7 - 3 * lv - Math.min(.8, Math.max(0, i - 45) * .015) };
  }

  function create({ day = 1, endless = false, up = {}, seed } = {}) {
    const r = rng(seed ?? (endless ? Date.now() & 0xffffff : 7100 + day * 131)), slots = Array(3 + (up.desk || 0)).fill(null);
    const g = {
      endless, day, r, up, t: 0, rail: Array(RAIL).fill(null), queue: [], slots, sel: 0, over: null, no: 11 + Math.floor(r() * 40), spawned: 0, seen: [],
      m: {}, beanMax: [8, 12, 18][up.hopper || 0], refill: 0, sales: 0, combo: 0, maxCombo: 0, boost: 0, boostT: 0, served: 0, missed: 0, wrong: 0, log: [],
      stat: { shot: 0, ice: 0, aa: 0, item: 0, trash: 0, refill: 0, call: 0 }, ev: [], total: 0, goal: null,
    };
    g.beans = g.beanMax; for (const k in MACHINE) g.m[k] = { s: 'idle', t: 0 };
    if (endless) g.next = .6;
    else {
      const d = { ...DAYS[day - 1], day }; let t = .6, ref = 0; const seen = []; const lead = d.fresh.find(k => KIND[k]);
      for (let i = 0; i < d.n; i++) {
        const o = makeOrder(r, d, seen, (d.group || []).includes(i), i === 0 ? lead : undefined);
        if (i === 0 && lead) o.items = o.items.slice(0, 1);
        if (i === 0 && day === 1) Object.assign(o.items[0], { ice: 2 });
        o.at = t; g.queue.push(o); t += d.gap * (i % 5 === 3 ? .35 : i % 5 === 4 ? 1.55 : .85 + r() * .35) * (o.group ? 1.7 : 1);
        ref += o.items.reduce((a, x) => a + price(x), 0) * 1.4 * (1 + Math.min(.5, i * .04));
      }
      g.total = d.n; g.goal = [.36, .62, .9].map(f => Math.round(ref * f / 500) * 500);
    }
    return g;
  }

  const emit = (g, e, o) => { g.ev.push({ e, ...o }); return e !== 'no'; };
  const no = (g, msg, at) => emit(g, 'no', { msg, at });
  function seat(g, o) {
    const i = g.rail.indexOf(null); if (i < 0) return false;
    const max = o.wait * (1 + .1 * (g.up.chair || 0)); const ear = o.c === 'design' && !g.up.pager;
    g.rail[i] = { ...o, no: g.no = g.no % 98 + 1, max, left: max, s: 'wait', need: ear ? 2 : 1, buzz: 0 };
    g.spawned++; emit(g, 'in', { i }); return true;
  }
  function speed(g, k) { return (g.boostT > 0 ? 2.4 : 1) * (k === 'g1' || k === 'g2' || k === 'dc' ? 1 + [0, .25, .67][g.up.press || 0] : 1); }

  function step(g, dt) {
    if (g.over) return; g.t += dt;
    if (g.boostT > 0) { g.boostT = Math.max(0, g.boostT - dt); if (!g.boostT) emit(g, 'calm'); }
    for (const k in g.m) {
      const m = g.m[k], M = MACHINE[k]; if (m.s === 'idle' || m.s === 'bad') continue; m.t += dt * (m.s === 'run' ? speed(g, k) : g.boostT > 0 ? 0 : 1);
      if (m.s === 'run' && m.t >= M.run) { m.s = 'ready'; m.t = 0; emit(g, 'ready', { k }); } else if (m.s === 'ready' && m.t >= M.hold) { m.s = 'bad'; emit(g, 'bad', { k }); }
    }
    if (g.refill > 0) { g.refill = Math.max(0, g.refill - dt * (g.boostT > 0 ? 2.4 : 1)); if (!g.refill) { g.beans = g.beanMax; emit(g, 'filled'); } }
    if (g.endless) { g.next -= dt; if (g.next <= 0 || (g.next > 1 && g.rail.every(x => !x))) { const i = g.count = (g.count || 0) + 1, d = endlessDay(i); if (g.queue.length < 3) g.queue.push({ ...makeOrder(g.r, d, g.seen, i > 12 && i % 9 === 0), at: g.t }); g.next = d.gap * (.8 + g.r() * .4); } }
    else if (g.queue[0] && g.queue[0].at > g.t + .8 && g.rail.every(x => !x)) { const cut = g.queue[0].at - g.t - .8; g.queue.forEach(o => o.at -= cut); }
    while (g.queue[0] && g.queue[0].at <= g.t && seat(g, g.queue[0])) g.queue.shift();
    g.rail.forEach((o, i) => {
      if (!o) return;
      if (o.s === 'buzz') { o.buzz -= dt; if (o.buzz <= 0) { if (o.need > 0) { o.s = 'ready'; emit(g, 'deaf', { i }); } else pay(g, i); } return; }
      if (g.boostT <= 0) o.left -= dt * (o.s === 'ready' ? .6 : 1);
      if (o.left <= 0) { g.rail[i] = null; g.missed++; g.combo = 0; g.log.push({ c: o.c, ok: false }); emit(g, 'miss', { i, o }); if (g.endless && g.missed >= MISS_MAX) finish(g); }
    });
    if (!g.endless && !g.queue.length && g.rail.every(x => !x)) finish(g);
  }
  function pay(g, i) {
    const o = g.rail[i], base = o.items.reduce((a, x) => a + price(x), 0), mood = o.left / o.max;
    const sum = Math.round(base * (1 + .5 * mood) * (1 + Math.min(.5, g.combo * .05)) / 100) * 100;
    g.combo++; g.maxCombo = Math.max(g.maxCombo, g.combo); g.sales += sum; g.served++; g.stat.item += o.items.length; g.stat.aa += o.items.filter(x => x.k === 'aa').length;
    if (g.boostT <= 0) g.boost = Math.min(1, g.boost + .12 + .02 * Math.min(5, g.combo)); g.log.push({ c: o.c, ok: true }); g.rail[i] = null; emit(g, 'pay', { i, o, sum });
  }
  function finish(g) { const stars = g.endless ? 0 : g.goal.filter(x => g.sales >= x).length; g.over = { stars, win: g.endless || stars > 0 }; emit(g, 'over'); }

  const newCup = () => ({ t: 'cup', ice: 0, water: 0, milk: 0, steam: 0, shot: 0, dec: 0, fruit: null });
  const wet = c => c.water || c.milk || c.steam;
  function matches(c, it) {
    if (!c) return false; if (it.k === 'bagel') return c.t === 'bagel' && !!c.cream === !!it.cream; if (c.t !== 'cup') return false;
    if (it.k === 'straw' || it.k === 'mango') return c.fruit === it.k; if (c.fruit) return false;
    const s = it.decaf ? c.dec : c.shot, z = it.decaf ? c.shot : c.dec; if (s !== it.shot || z) return false;
    return it.k === 'aa' ? c.water && c.ice === it.ice : it.k === 'latte' ? c.milk && c.ice === it.ice : c.steam && !c.ice;
  }
  function start(g, k, extra) { Object.assign(g.m[k], { s: 'run', t: 0 }, extra); return emit(g, 'run', { k }); }
  const reset = (g, k) => Object.assign(g.m[k], { s: 'idle', t: 0 });
  const opened = (g, a) => g.endless || (OPEN[a] || 1) <= g.day;

  /* 모든 조작이 지나가는 한 곳. 받아들여지면 true */
  function act(g, a, i) {
    if (g.over || !opened(g, a)) return false; const c = g.slots[g.sel];
    const cup = why => { if (!c) return g.slots[g.sel] = newCup(); if (c.t !== 'cup') { no(g, '베이글 위에는 못 부어요', a); return null; } if (c.fruit) { no(g, '스무디는 이미 꽉 찼어요', a); return null; } return c; };
    switch (a) {
      case 'sel': if (i >= g.slots.length) return false; g.sel = i; return emit(g, 'sel');
      case 'ice': { if (c && c.steam) return no(g, '따뜻한 라떼에 얼음은 안 돼요', a); if (c && c.ice >= 3) return no(g, '얼음은 세 번이 끝이에요', a); const x = cup(); if (!x) return false; x.ice++; g.stat.ice++; return emit(g, 'ice'); }
      case 'water': case 'milk': { if (c && c.t === 'cup' && wet(c)) return no(g, '이미 가득 부었어요', a); const x = cup(); if (!x) return false; x[a] = 1; return emit(g, 'pour', { k: a }); }
      case 'beans': if (g.refill) return false; if (g.beans === g.beanMax) return no(g, '원두통이 가득해요', a); g.refill = 1.7; g.stat.refill++; return emit(g, 'grind');
      case 'g1': case 'g2': case 'dc': case 'steam': case 'blend': case 'toast': return machine(g, a, c, cup);
      case 'straw': case 'mango': if (g.m.blend.s !== 'idle') return no(g, '블렌더부터 비워 주세요', 'blend'); return start(g, 'blend', { fruit: a });
      case 'cream': if (!c || c.t !== 'bagel') return no(g, '구운 베이글을 먼저 골라 주세요', a); if (c.cream) return no(g, '크림치즈는 한 번이면 충분해요', a); c.cream = 1; return emit(g, 'cream');
      case 'trash': if (!c) return no(g, '버릴 게 없어요', a); g.slots[g.sel] = null; g.stat.trash++; return emit(g, 'trash');
      case 'boost': if (g.boost < 1 || g.boostT > 0) return no(g, '폭주 게이지가 아직 덜 찼어요', a); g.boost = 0; g.boostT = 9; return emit(g, 'boost');
      case 'ticket': return ticket(g, i, c);
    }
    return false;
  }
  function machine(g, k, c, cup) {
    const m = g.m[k]; if (m.s === 'run') return false; if (m.s === 'bad') { reset(g, k); return emit(g, 'dump', { k }); }
    const shot = k === 'g1' || k === 'g2';
    if (m.s === 'idle') {
      if (k === 'blend') return no(g, '딸기나 망고를 먼저 골라 주세요', k);
      if (shot) { if (g.refill) return no(g, '원두 채우는 중이에요', 'beans'); if (!g.beans) return no(g, '원두가 떨어졌어요', 'beans'); g.beans--; }
      return start(g, k);
    }
    if (k === 'toast') { let s = c ? g.slots.indexOf(null) : g.sel; if (s < 0) return no(g, '베이글 놓을 자리가 없어요', k); g.slots[s] = { t: 'bagel', cream: 0 }; g.sel = s; reset(g, k); return emit(g, 'plate'); }
    if (k === 'blend') { if (c) return no(g, '빈 자리를 고르고 따라 주세요', k); g.slots[g.sel] = { ...newCup(), fruit: m.fruit }; reset(g, k); return emit(g, 'pour', { k: 'smooth' }); }
    if (k === 'steam') { if (c && c.ice) return no(g, '얼음 컵에는 스팀 우유를 못 부어요', k); if (c && c.t === 'cup' && wet(c)) return no(g, '이미 가득 부었어요', k); const x = cup(); if (!x) return false; x.steam = 1; reset(g, k); return emit(g, 'pour', { k }); }
    if (c && c.t === 'cup' && c.shot + c.dec >= 2) return no(g, '샷은 두 번까지예요', k);
    const x = cup(); if (!x) return false; x[shot ? 'shot' : 'dec']++; g.stat.shot++; reset(g, k); return emit(g, 'shot', { k });
  }
  function ticket(g, i, c) {
    const o = g.rail[i]; if (!o || o.s === 'buzz') return false;
    if (o.s === 'ready') { o.s = 'buzz'; o.need--; o.buzz = .9; g.stat.call++; return emit(g, 'call', { i }); }
    if (!c) return no(g, '낼 음료를 먼저 골라 주세요', 'ticket' + i);
    const it = o.items.find(x => !x.done && matches(c, x));
    if (!it) { o.left -= o.max * .08; g.combo = 0; g.wrong++; return emit(g, 'wrong', { i, why: diff(c, o) }); }
    it.done = true; g.slots[g.sel] = null; const n = g.slots.findIndex(Boolean); if (n >= 0) g.sel = n;
    if (o.items.every(x => x.done)) { o.s = 'ready'; emit(g, 'full', { i }); }
    return emit(g, 'serve', { i, k: it.k });
  }
  function diff(c, o) {
    const it = o.items.find(x => !x.done); if (c.t === 'bagel') return it.k === 'bagel' ? (it.cream ? '크림치즈가 빠졌어요' : '크림치즈는 빼 주세요') : '베이글은 안 시켰어요';
    if (it.k === 'bagel') return '베이글을 시켰는데요'; if (c.fruit || it.k === 'straw' || it.k === 'mango') return KIND[it.k].name + ' 시켰는데요';
    if (it.k === 'aa' && !c.water) return c.milk || c.steam ? '우유 말고 물이요' : '물이 빠졌어요'; if (it.k === 'latte' && !c.milk) return '차가운 우유로 주세요'; if (it.k === 'hot' && !c.steam) return '따뜻한 우유로 주세요';
    if (it.decaf ? c.shot : c.dec) return it.decaf ? '디카페인이라고 했는데…' : '카페인 주세요, 제발';
    const s = c.shot + c.dec; if (s < it.shot) return s ? '샷 하나 더요' : '샷이 없는데요?'; if (s > it.shot) return '샷이 너무 많아요'; return c.ice < it.ice ? '얼음 더 주세요' : '얼음이 너무 많아요';
  }

  /* 지금 할 만한 다음 손동작 하나. 첫 주문 길잡이와 자동 점검이 함께 쓴다 */
  function fits(c, it) {
    if (it.k === 'bagel') return c.t === 'bagel' && (it.cream || !c.cream); if (c.t !== 'cup' || c.fruit || it.k === 'straw' || it.k === 'mango') return matches(c, it);
    if (c.ice > (it.ice || 0) || (it.decaf ? c.shot : c.dec) || (it.decaf ? c.dec : c.shot) > it.shot) return false;
    return !(it.k !== 'aa' && c.water) && !(it.k !== 'latte' && c.milk) && !(it.k !== 'hot' && c.steam);
  }
  function advise(g, only) {
    const A = (a, i) => ({ a, i }), M = g.m, at = (s, x) => g.sel === s ? x : A('sel', s);
    const rail = g.rail.map((o, i) => ({ o, i })).filter(x => x.o && (only == null || x.i === only)).sort((x, y) => x.o.left - y.o.left);
    for (const { o, i } of rail) if (o.s === 'ready') return A('ticket', i);
    for (const k in M) if (M[k].s === 'bad') return A(k);
    for (const { o, i } of rail) if (o.s === 'wait') for (const it of o.items) if (!it.done) { const s = g.slots.findIndex(c => matches(c, it)); if (s >= 0) return at(s, A('ticket', i)); }
    const cur = g.slots[g.sel]; if (only != null && cur && !g.rail.some(o => o && o.s === 'wait' && o.items.some(it => !it.done && fits(cur, it)))) return A('trash');
    const used = new Set(), jobs = [], want = { shot: 0, dec: 0, steam: 0, toast: 0, straw: 0, mango: 0 };
    for (const { o } of rail) if (o.s === 'wait') for (const it of o.items) if (!it.done) { let s = g.slots.findIndex((c, j) => c && !used.has(j) && fits(c, it)); if (s >= 0) used.add(s); jobs.push({ it, s }); }
    for (const j of jobs) if (j.s < 0) { const s = g.slots.findIndex((c, x) => !c && !used.has(x)); if (s >= 0) { used.add(s); j.s = s; } }
    if (only == null) { const junk = g.slots.findIndex((c, j) => c && !used.has(j)); if (junk >= 0) return at(junk, A('trash')); }
    const todo = [];
    for (const { it, s } of jobs) {
      const c = s >= 0 ? g.slots[s] || newCup() : null, put = x => { if (s >= 0) todo.push(at(s, x)); };
      if (it.k === 'bagel') { if (c && c.t === 'bagel') put(A('cream')); else { want.toast++; if (M.toast.s === 'ready' && s >= 0) todo.push(A('toast')); } continue; }
      if (it.k === 'straw' || it.k === 'mango') { want[it.k]++; if (M.blend.s === 'ready' && M.blend.fruit === it.k) put(A('blend')); continue; }
      if (c && (it.ice || 0) > c.ice) put(A('ice')); if (c && it.k === 'aa' && !c.water) put(A('water')); if (c && it.k === 'latte' && !c.milk) put(A('milk'));
      if (it.k === 'hot' && !(c && c.steam)) { want.steam++; if (M.steam.s === 'ready') put(A('steam')); }
      const need = it.shot - (c ? it.decaf ? c.dec : c.shot : 0); want[it.decaf ? 'dec' : 'shot'] += need;
      if (need > 0) { if (it.decaf) { if (M.dc.s === 'ready') put(A('dc')); } else for (const k of ['g1', 'g2']) if (M[k].s === 'ready') { put(A(k)); break; } }
    }
    const busy = k => M[k].s !== 'idle';
    if (want.shot > busy('g1') + busy('g2') && !(busy('g1') && busy('g2')) && !g.refill) { if (!g.beans) return A('beans'); return A(busy('g1') ? 'g2' : 'g1'); }
    if (want.dec && !busy('dc')) return A('dc'); if (want.toast && !busy('toast')) return A('toast'); if (want.steam && !busy('steam')) return A('steam');
    if (!busy('blend')) { if (want.straw) return A('straw'); if (want.mango) return A('mango'); }
    if (todo[0]) return todo[0];
    if (M.blend.s === 'ready' && !want[M.blend.fruit] && only == null && g.slots[g.sel] === null && rail.length) return A('blend');
    if (g.beans < g.beanMax / 2 && !g.refill && only == null) return A('beans');
    return null;
  }
  return { create, step, act, advise, matches, same, price, opened, rng, MISS_MAX };
})();
if (typeof module !== 'undefined') module.exports = Logic;
