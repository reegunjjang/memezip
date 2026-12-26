'use strict';
/* 게임 규칙만 담은 부분. 화면과 소리는 모릅니다. */
(function (root) {
  const BP = root.BP = root.BP || {};
  /* 익힘: 0 반죽 → GOLD 노릇 → CRISP 바삭 → WARN 위험 → 1 탐 */
  const Z = BP.Z = { GOLD: .46, CRISP: .7, WARN: .9 };
  const PRICE = BP.PRICE = { r: 1000, c: 1200, crisp: 300 };
  BP.CAP = 9; BP.BAG = 8;

  /* molds 틀 수, slots 줄 자리, gap 손님 간격, pat 참는 시간, size 주문 개수, cream 슈크림 비율, crisp 바삭 주문 비율, burn 한 면이 타는 시간 */
  BP.STAGES = [
    { d: 1, n: '한적한 오후', molds: 4, time: 70, slots: 2, gap: 7, pat: 34, size: [1, 2], cream: 0, crisp: 0, burn: 7.6, sky: 'day', goal: [9000, 16000, 21000], tip: '붕어빵은 팥부터. 천천히 손에 익혀 보세요.' },
    { d: 3, n: '하교 시간', molds: 4, time: 75, slots: 3, gap: 5.6, pat: 32, size: [1, 3], cream: 0, crisp: 0, burn: 7.2, sky: 'day', goal: [12000, 22000, 32000], tip: '틀을 손가락으로 쓱 문지르면 반죽, 앙금, 뚜껑을 한 번에 할 수 있어요.' },
    { d: 5, n: '슈크림 개시', molds: 4, time: 80, slots: 3, gap: 5.4, pat: 32, size: [1, 3], cream: .45, crisp: 0, burn: 7.2, sky: 'dusk', goal: [13000, 25000, 36000], news: '슈크림', tip: '슈크림이 들어왔습니다. 앙금 통을 눌러 고른 뒤 넣으세요.' },
    { d: 8, n: '팥붕 대 슈붕', molds: 6, time: 80, slots: 3, gap: 4.6, pat: 31, size: [2, 4], cream: .5, crisp: 0, burn: 7, sky: 'dusk', goal: [14000, 26000, 38000], news: '6구 틀', tip: '틀이 6구로 늘었습니다. 팥과 슈크림을 반반씩 미리 구워 두세요.' },
    { d: 11, n: '눈 오는 퇴근길', molds: 6, time: 85, slots: 3, gap: 3.9, pat: 28, size: [1, 4], cream: .45, crisp: 0, burn: 6.8, sky: 'snow', snow: 1, goal: [16000, 29000, 42000], news: '첫눈', tip: '첫눈이 오면 퇴근길에 줄이 섭니다. 진열대를 비워 두지 마세요.' },
    { d: 14, n: '바삭단의 습격', molds: 6, time: 85, slots: 3, gap: 4.3, pat: 32, size: [1, 3], cream: .45, crisp: .45, burn: 6.8, sky: 'night', goal: [17000, 31000, 45000], news: '바삭 주문', tip: '"바삭하게요!" 주문은 게이지가 갈색일 때 뒤집고 꺼내야 합니다.' },
    { d: 17, n: '한파주의보', molds: 6, time: 90, slots: 3, gap: 4, pat: 25, size: [1, 4], cream: .5, crisp: .3, burn: 7.8, sky: 'snow', snow: 2, goal: [18000, 31000, 44000], news: '한파', tip: '너무 추워서 천천히 익고, 손님은 빨리 떠납니다. 미리 구워 두세요.' },
    { d: 20, n: '동네 맛집 소문', molds: 8, time: 90, slots: 3, gap: 3.5, pat: 29, size: [2, 5], cream: .5, crisp: .3, burn: 6.6, sky: 'night', goal: [20000, 34000, 48000], news: '8구 틀', tip: '틀이 8구로 늘었습니다. 소문도 같이 늘었습니다.' },
    { d: 22, n: '연말 모임 단체 주문', molds: 8, time: 95, slots: 4, gap: 3.6, pat: 33, size: [3, 6], cream: .5, crisp: .3, burn: 6.6, sky: 'night', snow: 1, goal: [22000, 36000, 50000], news: '단체 주문', tip: '한 번에 여섯 개까지 주문합니다. 줄 자리도 네 칸이 됩니다.' },
    { d: 24, n: '이브 만석 대란', molds: 8, time: 110, slots: 4, gap: 2.9, pat: 28, size: [2, 6], cream: .5, crisp: .35, burn: 6.2, sky: 'eve', snow: 2, goal: [28000, 44000, 62000], news: '크리스마스 이브', tip: '일 년 중 가장 긴 줄입니다. 8구를 쉬지 말고 돌리세요.' }
  ];

  const key = f => f.crisp ? f.k.toUpperCase() : f.k;
  class Core {
    constructor(stage, opt = {}) {
      this.i = stage; this.s = BP.STAGES[stage]; this.rnd = opt.rnd || Math.random; this.hold = !!opt.tutorial;
      this.t = 0; this.left = this.s.time; this.over = false; this.sales = 0; this.combo = 0; this.sel = 'r';
      this.molds = Array.from({ length: this.s.molds }, () => ({ st: 'empty', k: null, a: 0, b: 0 }));
      this.bins = { r: [], c: [], R: [], C: [] }; this.bag = []; this.cust = Array(this.s.slots).fill(null); this.wait = .4; this.uid = 0; this.ev = [];
      this.stat = { r: 0, c: 0, burnt: 0, happy: 0, angry: 0, perfect: 0, combo: 0, tips: 0 };
    }
    emit(e, o) { this.ev.push({ e, ...o }); }
    zone(d) { return d < Z.GOLD ? 0 : d < Z.CRISP ? 1 : d < Z.WARN ? 2 : d < 1 ? 3 : 4; }
    /* 이 틀을 누르면 일어날 일 */
    next(i) {
      const m = this.molds[i];
      switch (m.st) {
        case 'empty': return 'pour'; case 'batter': return 'fill'; case 'filled': return 'lid';
        case 'A': return m.a < Z.GOLD ? 'wait' : 'flip'; case 'B': return m.b < Z.GOLD ? 'wait' : 'take'; default: return 'trash';
      }
    }
    act(i) {
      if (this.over) return null; const m = this.molds[i], n = this.next(i);
      if (n === 'pour') { m.st = 'batter'; m.a = m.b = 0; m.k = null; }
      else if (n === 'fill') { m.st = 'filled'; m.k = this.sel; }
      else if (n === 'lid') m.st = 'A';
      else if (n === 'flip') m.st = 'B';
      else if (n === 'trash') { m.st = 'empty'; m.k = null; }
      else if (n === 'take') {
        const f = { k: m.k, crisp: m.a >= Z.CRISP && m.b >= Z.CRISP, d: (m.a + m.b) / 2 }, z = this.zone(m.a); f.perfect = z === this.zone(m.b) && z < 3;
        const bin = this.binOf(f); if (this.bins[bin].length >= BP.CAP) { this.emit('full', { i }); return 'full'; }
        this.bins[bin].push(f); m.st = 'empty'; m.k = null; if (f.perfect) this.stat.perfect++;
        this.emit('take', { i, f, bin }); return 'take';
      }
      this.emit(n, { i, k: m.k, z: n === 'flip' ? this.zone(m.a) : 0 }); return n;
    }
    /* 바삭 주문이 없는 날은 진열 칸을 나누지 않습니다 */
    binOf(f) { return this.s.crisp ? key(f) : f.k; }
    binKeys() { const k = this.s.cream ? ['r', 'c'] : ['r']; return this.s.crisp ? [...k, ...k.map(x => x.toUpperCase())] : k; }
    pick(k) { if (this.s.cream || k === 'r') { this.sel = k; this.emit('sel', { k }); } }
    put(bin) {
      if (this.over) return false;
      if (!this.bins[bin].length) { this.emit('none', { bin }); return false; }
      if (this.bag.length >= BP.BAG) { this.emit('bagfull', {}); return false; }
      const f = this.bins[bin].pop(); f.bin = bin; this.bag.push(f); this.emit('put', { bin, f }); return true;
    }
    empty() { if (!this.bag.length) return; for (const f of this.bag) this.bins[f.bin].push(f); this.bag = []; this.emit('unbag', {}); }
    match(o) { const n = k => this.bag.filter(f => f.k === k).length; return this.bag.length > 0 && n('r') === o.r && n('c') === o.c && (!o.crisp || this.bag.every(f => f.crisp)); }
    serve(j) {
      const c = this.cust[j]; if (this.over || !c) return false;
      if (!this.match(c.o)) {
        const why = !this.bag.length ? 'nobag' : c.o.crisp && this.bag.some(f => !f.crisp) ? 'soft' : 'wrong';
        if (why !== 'nobag') { c.p = Math.max(.02, c.p - .1); } this.emit('refuse', { j, why }); return false;
      }
      let base = 0, pf = 0; for (const f of this.bag) { base += PRICE[f.k] + (c.o.crisp ? PRICE.crisp : 0); if (f.perfect) pf++; this.stat[f.k]++; }
      this.combo++; this.stat.combo = Math.max(this.stat.combo, this.combo);
      const tip = Math.round(base * .3 * c.p / 100) * 100 + pf * 100 + Math.min(this.combo - 1, 8) * 100;
      this.sales += base + tip; this.stat.tips += tip; this.stat.happy++; const n = this.bag.length; this.bag = []; this.cust[j] = null; this.wait = Math.max(this.wait, .5); this.hold = false;
      this.emit('sale', { j, c, base, tip, n, combo: this.combo }); return true;
    }
    spawn() {
      const s = this.s, R = this.rnd, free = this.cust.map((c, j) => c ? -1 : j).filter(j => j >= 0); if (!free.length) return false;
      const j = free[Math.floor(R() * free.length)], first = this.uid === 0, n = first ? s.size[0] : s.size[0] + Math.floor(R() * (s.size[1] - s.size[0] + 1)); let c = 0;
      for (let q = 0; q < n; q++) if (R() < s.cream) c++;
      const o = { r: n - c, c, crisp: !first && R() < s.crisp };
      this.cust[j] = { id: ++this.uid, o, n, p: 1, pat: s.pat * (.78 + .1 * n), look: Math.floor(R() * 1e6), line: R() }; this.emit('come', { j, c: this.cust[j] }); return true;
    }
    step(dt) {
      if (this.over) return; this.t += dt;
      this.molds.forEach((m, i) => {
        if (m.st !== 'A' && m.st !== 'B') return; const f = m.st === 'A' ? 'a' : 'b', z = this.zone(m[f]); m[f] += dt / this.s.burn;
        if (this.hold) m[f] = Math.min(m[f], Z.CRISP - .02); const z2 = this.zone(m[f]);
        if (z2 !== z) { if (z2 === 4) { m.st = 'burnt'; this.stat.burnt++; this.combo = 0; this.emit('burn', { i }); } else this.emit('zone', { i, z: z2 }); }
      });
      if (!this.hold) {
        this.left -= dt;
        this.cust.forEach((c, j) => { if (!c) return; c.p -= dt / c.pat; if (c.p <= 0) { this.cust[j] = null; this.combo = 0; this.stat.angry++; this.emit('leave', { j, c }); } });
      }
      this.wait -= dt; if (this.wait <= 0 && !(this.hold && this.uid)) this.wait = this.spawn() ? this.s.gap * (.75 + this.rnd() * .5) : .5;
      if (this.left <= 0) { this.left = 0; this.over = true; this.emit('end', {}); }
    }
    stars() { return this.s.goal.filter(g => this.sales >= g).length; }
  }
  BP.Core = Core;

  BP.won = n => Math.round(n).toLocaleString('ko-KR') + '원';
  BP.grade = function (sv) {
    const n = sv.stars.filter(x => x > 0).length, s = sv.stars.reduce((a, b) => a + b, 0);
    if (n >= 10 && s >= 27) return ['붕어빵 회장님', '동네 비둘기도 줄을 섭니다.'];
    if (n >= 10) return ['이브의 전설', '크리스마스 이브를 붕어빵으로 구해 냈습니다.'];
    if (n >= 8) return ['소문난 사장님', '이 집 때문에 집값이 올랐다는 소문이 있습니다.'];
    if (n >= 6) return ['바삭의 달인', '꼬리까지 바삭하다는 평을 받았습니다.'];
    if (n >= 4) return ['붕세권 개척자', '이 동네를 붕세권으로 만들었습니다.'];
    if (n >= 1) return ['붕어빵 새싹', '뒤집기의 맛을 알기 시작했습니다.'];
    return ['반죽 젓는 알바생', '아직은 반죽이 더 편합니다.'];
  };
  if (typeof module !== 'undefined') module.exports = BP;
})(typeof window !== 'undefined' ? window : globalThis);
