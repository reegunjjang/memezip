/* 근무 한 번의 규칙. DOM을 모르는 순수 로직이라 node에서 그대로 시뮬레이션한다. */
(function (root) {
  'use strict';
  const NS = root.NS;
  const rngOf = (seed) => () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const COOK = 5.5, COOK_OK = 5.5, HEART = 2;
  const SHELF_KINDS = ['gimbap', 'dosirak', 'sand', 'gimbap', 'straw', 'sand'];
  const SIZES = [['S', 2], ['M', 5], ['L', 10]];
  let uid = 1;

  class Shift {
    constructor(cfg, o) {
      o = o || {};
      this.base = cfg; this.cfg = Object.assign({}, cfg);
      this.rnd = rngOf(o.seed || (Math.random() * 1e9) | 0);
      this.perks = o.perks || {}; this.emit = o.emit || (() => {});
      this.t = 0; this.night = 1; this.over = false; this.combo = 0; this.score = 0; this.gross = 0; this.cut = 0;
      this.maxMental = 5 * HEART + (this.perks.drink ? HEART : 0); this.mental = this.maxMental;
      this.queue = []; this.waiting = []; this.pending = []; this.overlay = null; this.spawnIn = .6; this.forced = [];
      this.ovens = Array.from({ length: cfg.ovens || 0 }, () => ({ s: 'idle', t: 0 }));
      this.shelf = []; this.events = (cfg.events || []).map((e) => Object.assign({}, e));
      this.stats = { served: 0, perfect: 0, lost: 0, scans: 0, promo: 0, heat: 0, idBlock: 0, parcel: 0, disposed: 0, talk: 0, haggle: 0, miss: 0, maxCombo: 0, wake: 0 };
      this.met = {}; this.lastMiss = '';
      if (cfg.shelf) for (let i = 0; i < cfg.shelf; i++) this.shelf.push(this.stock(i, (i + .6) * cfg.exp * .95));
      this.tags = this.dealPromos();
    }
    pick(a) { return a[(this.rnd() * a.length) | 0]; }
    chance(p) { return this.rnd() < (p || 0); }
    get clock() { return 120 + Math.min(1, this.t / this.cfg.dur) * 240; }
    get front() { const c = this.queue[0]; return c && c.ready ? c : null; }
    get mult() { return 1 + Math.min(this.combo, 10) * .05; }
    clockAt(sec) { return 120 + (sec / this.cfg.dur) * 240; }

    dealPromos() {
      const t = {}; if (!this.cfg.promo) return t;
      const pool = ['straw', 'choco', 'cola', 'chips', 'bar', 'coffee', 'ice', 'hotbar'].sort(() => this.rnd() - .5);
      t[pool[0]] = '1+1'; t[pool[1]] = '2+1'; t[pool[2]] = '1+1'; t[pool[3]] = '2+1';
      return t;
    }
    stock(i, inSec) {
      const m = Math.ceil(this.clockAt(this.t + inSec) / 5) * 5;
      return { i, kind: SHELF_KINDS[i % 6], exp: m, s: 'fresh', t: 0 };
    }

    /* ---------- 손님 만들기 ---------- */
    who(force) {
      const c = this.cfg; if (force) return force;
      const r = this.rnd; let p = r();
      const roll = (q) => { p -= q || 0; return p < 0; };
      if (roll(c.parcel)) return 'parcel';
      if (roll(c.drunk)) return 'boss3';
      if (roll(c.haggle)) return 'bagman';
      if (roll(c.talk)) return 'banmal';
      const a = ['student', 'office', 'rider', 'granny', 'tuber'];
      if (c.alc) a.push('teen', 'baby', 'baby', 'teen');
      return this.pick(a);
    }
    customer(force, extra) {
      const c = this.cfg; let type = this.who(force);
      for (let k = 0; !force && k < 4 && this.queue.concat(this.waiting).some((q) => q.type === type); k++) type = this.who();
      const F = NS.FOLK[type];
      const cu = { id: uid++, type, F, items: [], boxes: [], bag: 'no', gave: false, promoOk: {}, sleep: 0, walk: .55, ready: false, qpat: 0, pat: 0, missed: 0, say: this.pick(F.hi), hot: false, idc: null, idOk: false, talked: true, tug: false, sv: type === 'sv' };
      if (type === 'parcel') {
        const n = (extra && extra.boxes) || 1 + ((this.rnd() * 3) | 0);
        for (let i = 0; i < n; i++) cu.boxes.push({ kg: this.kg(), on: false, done: false, hue: (this.rnd() * 3) | 0 });
        cu.king = n > 4;
      } else this.basket(cu);
      if (type === 'boss3') cu.sleep = 4;
      if (type === 'bagman') { cu.bag = 'haggle'; cu.tug = true; }
      else if (type !== 'parcel' && this.chance(c.bag)) cu.bag = 'yes';
      if (type === 'banmal') cu.talked = false;
      const k = this.perks.mat ? 1.15 : 1;
      cu.max = (c.pat + cu.items.length * 1.3 + cu.boxes.length * 2.6 + (cu.idc ? 3 : 0) + cu.sleep) * k * (cu.king ? 1.15 : 1);
      cu.pat = cu.max; cu.qmax = cu.qpat = c.pat * 1.25 * k;
      return cu;
    }
    kg() {
      const r = this.rnd(), big = this.cfg.n >= 6 || this.cfg.endless ? .16 : 0;
      const v = r < big ? 10.1 + this.rnd() * 6 : r < .45 ? .4 + this.rnd() * 1.6 : r < .75 ? 2.1 + this.rnd() * 2.9 : 5.1 + this.rnd() * 4.9;
      return Math.round(v * 10) / 10;
    }
    basket(cu) {
      const c = this.cfg, F = cu.F, list = [];
      const plain = ['gimbap', 'ramen', 'water', 'cola', 'chips', 'bar', 'hotbar', 'coffee', 'ice', 'tissue', 'sand', 'battery', 'straw', 'choco'];
      const free = plain.filter((s) => !this.tags[s]);
      let n = 1 + ((this.rnd() * c.max) | 0);
      if (this.chance(c.promo)) {
        const s = this.pick(Object.keys(this.tags)), need = this.tags[s] === '1+1' ? 2 : 3;
        const k = this.chance(c.trap) ? need - 1 : need;
        for (let i = 0; i < k; i++) list.push(s);
        n = Math.min(n - 1, 6 - k);
      }
      const drinker = cu.type === 'teen' || cu.type === 'baby' || cu.type === 'boss3';
      if (c.alc && (drinker ? cu.type !== 'boss3' || this.chance(.4) : this.chance(c.alc * .45))) {
        list.push(this.pick(['beer', 'soju', 'beer'])); n--;
        cu.idc = this.idCard(cu);
      }
      if (cu.type === 'boss3') { list.push('cure'); n--; }
      if (cu.type === 'sv' && c.promo && !list.some((s) => this.tags[s])) { const s = this.pick(Object.keys(this.tags)); for (let i = 0; i < (this.tags[s] === '1+1' ? 2 : 3); i++) list.push(s); n -= 2; }
      if (this.chance(c.heat)) { list.push('dosirak'); cu.hot = true; n--; }
      while (n-- > 0 && list.length < 6) list.push(this.pick(free));
      if (!list.length) list.push(this.pick(free));
      list.sort(() => this.rnd() - .5);
      cu.items = list.map((s) => ({ uid: uid++, sku: s, tag: this.tags[s] || '', back: !this.perks.scanner && this.chance(c.flip), done: false }));
    }
    idCard(cu) {
      const Y = NS.CUTOFF, r = this.rnd;
      let year, face = cu.type;
      if (cu.type === 'teen') {
        if (this.chance(.3)) { year = Y - 3 - ((r() * 8) | 0); face = this.pick(['baby', 'office', 'granny', 'student']); }
        else if (this.chance(.72)) year = Y + 1 + ((r() * 2) | 0);
        else year = Y - ((r() * 2) | 0);
      } else if (cu.F.old) year = Y - 30 - ((r() * 25) | 0);
      else {
        year = Y - ((r() * 14) | 0);
        if (this.chance(this.cfg.fake)) face = this.pick(['granny', 'boss3', 'rider', 'office'].filter((f) => f !== cu.type));
      }
      return { year, mon: 1 + ((r() * 12) | 0), day: 1 + ((r() * 28) | 0), face, ok: year <= Y && face === cu.type };
    }

    /* ---------- 보상과 실수 ---------- */
    pay(v, why) { v = Math.round(v * this.mult / 10) * 10; this.score += v; this.gross += v; this.emit('pay', { v, why }); return v; }
    miss(why, half, cu) {
      const x = cu && cu.sv ? 2 : 1;
      this.combo = 0; this.stats.miss++; this.lastMiss = why;
      const c = Math.min(this.score, 300 * x); this.score -= c; this.cut += c;
      if (cu) cu.missed++;
      this.mental = Math.max(0, this.mental - half * x);
      this.emit('miss', { why, half: half * x });
      if (this.mental <= 0) this.end('mental');
    }
    deny(why) { this.emit('deny', { why }); return false; }
    end(why) {
      if (this.over) return; this.over = true; this.why = why;
      const g = this.base.goal;
      this.cleared = !this.base.endless && why === 'time' && this.score >= g[0];
      this.stars = this.cleared ? (this.score >= g[2] ? 3 : this.score >= g[1] ? 2 : 1) : 0;
      this.emit('over', { why });
    }

    /* ---------- 계산대 조작 ---------- */
    busy() {
      const f = this.front;
      if (this.over) return true;
      if (!f) { this.deny('none'); return true; }
      if (this.overlay) return true;
      if (f.sleep > 0) { this.deny('sleep'); return true; }
      return false;
    }
    scan(id) {
      if (this.busy()) return false;
      const f = this.front, it = id ? f.items.find((i) => i.uid === id) : f.items.find((i) => !i.done);
      if (!it || it.done) { if (!id && f.boxes.length) return this.weigh(); return false; }
      if (it.back) { it.back = false; this.emit('flip', { it }); return true; }
      it.done = true; this.stats.scans++;
      if (it.sku === 'dosirak' && f.hot) this.pending.push({ cu: f });
      this.emit('scan', { it }); return true;
    }
    addBag() {
      if (this.busy()) return false;
      const f = this.front;
      if (f.gave) return this.deny('bagdone');
      if (f.tug) return this.startTug();
      if (f.bag !== 'yes') { this.miss('봉투 달라고 안 했는데요?', 1, f); return false; }
      f.gave = true; this.emit('bag', {}); this.pay(100, '봉투'); return true;
    }
    promo(tag) {
      if (this.busy()) return false;
      const f = this.front;
      if (f.promoOk[tag]) return this.deny('promodone');
      const has = f.items.filter((i) => i.tag === tag), n = tag === '1+1' ? 2 : 3;
      if (has.length >= n) {
        if (has.some((i) => !i.done)) return this.deny('scanfirst');
        f.promoOk[tag] = true; this.stats.promo++; this.emit('promo', { tag }); this.pay(300, tag + ' 행사'); return true;
      }
      this.miss(has.length ? tag + '인데 개수가 모자라요' : tag + ' 상품이 없어요', 1, f); return false;
    }
    askId() {
      if (this.busy()) return false;
      const f = this.front;
      if (f.idOk) return this.deny('iddone');
      if (!f.idc) return this.deny('noalcohol');
      this.overlay = { type: 'id', card: f.idc, t: 0, max: 12 }; this.emit('overlay', this.overlay); return true;
    }
    judge(sell) {
      const o = this.overlay, f = this.queue[0]; if (!o || o.type !== 'id') return false;
      this.overlay = null; this.emit('overlay', null);
      if (sell && f.idc.ok) { f.idOk = true; this.emit('idok', {}); this.pay(300, '신분증 확인'); }
      else if (sell) { f.idOk = true; this.miss(f.idc.year > NS.CUTOFF ? '미성년자에게 술을 팔았어요!' : '남의 신분증이었어요!', 4, f); }
      else if (!f.idc.ok) { this.stats.idBlock++; this.combo++; this.emit('block', {}); this.pay(1100, f.idc.year > NS.CUTOFF ? '미성년자 방어' : '도용 신분증 적발'); this.dropHeat(f); this.leave(f, 'caught'); }
      else { this.miss('멀쩡한 성인을 돌려보냈어요', 2, f); this.dropHeat(f); this.leave(f, 'angry'); }
      return true;
    }
    wake() {
      const f = this.front; if (!f || this.over || this.overlay || f.sleep <= 0) return false;
      f.sleep--; this.emit('poke', { left: f.sleep });
      if (!f.sleep) { this.stats.wake++; this.pay(200, '취객 깨우기'); this.emit('awake', {}); }
      return true;
    }
    startTug() { this.overlay = { type: 'tug', pos: .5, t: 0, max: 8, line: this.pick(NS.HAGGLE) }; this.emit('overlay', this.overlay); return true; }
    tug() { const o = this.overlay; if (!o || o.type !== 'tug') return false; o.pos += .058; this.emit('tug', o); if (o.pos >= 1) this.endTug(true); return true; }
    endTug(win) {
      const f = this.queue[0]; this.overlay = null; f.tug = false; f.gave = true; f.bag = 'yes'; this.emit('overlay', null);
      if (win) { this.stats.haggle++; this.emit('tugwin', {}); this.pay(700, '봉투값 50원 사수'); } else this.miss('봉투를 공짜로 뺏겼어요', 2, f);
    }
    startTalk() {
      const q = this.pick(NS.TALKS); const a = q.a.map((x) => ({ s: x[0], ok: x[1] })).sort(() => this.rnd() - .5);
      this.overlay = { type: 'talk', q: q.q, a, t: 0, max: 9 }; this.emit('overlay', this.overlay);
    }
    reply(i) {
      const o = this.overlay, f = this.queue[0]; if (!o || o.type !== 'talk') return false;
      const ok = i < 0 ? 0 : o.a[i].ok; this.overlay = null; f.talked = true; this.emit('overlay', null);
      if (ok === 2) { this.stats.talk++; this.emit('calm', {}); this.pay(500, '진상 진정'); }
      else if (ok === 1) { this.emit('meh', {}); f.pat -= f.max * .15; }
      else this.miss(i < 0 ? '무시당했다고 화를 냅니다' : '속마음이 입 밖으로 나왔어요', 2, f);
      return true;
    }
    weigh(i) {
      if (this.busy()) return false;
      const f = this.front; if (f.boxes.some((b) => b.on)) return this.deny('label');
      const b = i === undefined ? f.boxes.find((x) => !x.done) : f.boxes[i]; if (!b || b.done) return false;
      b.on = true; this.emit('weigh', { b }); return true;
    }
    label(size) {
      if (this.busy()) return false;
      const f = this.front, b = f.boxes.find((x) => x.on);
      if (!b) return this.deny(f.boxes.length ? 'weighfirst' : 'noparcel');
      const right = b.kg > 10 ? 'X' : SIZES.find((s) => b.kg <= s[1])[0];
      b.on = false; b.done = true; b.size = right; this.stats.parcel++;
      this.emit('label', { b, ok: right === size });
      if (right === size) this.pay(260, '택배 접수'); else this.miss(b.kg + 'kg은 ' + { S: '소', M: '중', L: '대', X: '접수 불가' }[right] + '예요', 1, f);
      return true;
    }
    checkout() {
      if (this.busy()) return false;
      const f = this.front;
      if (f.items.some((i) => !i.done)) return this.deny('unscanned');
      if (f.boxes.some((b) => !b.done)) return this.deny('unweighed');
      if (f.tug) return this.startTug();
      for (const tag of ['1+1', '2+1']) if (!f.promoOk[tag] && f.items.filter((i) => i.tag === tag).length >= (tag === '1+1' ? 2 : 3)) this.miss('"이거 ' + tag + ' 아니에요?"', 1, f);
      if (this.over) return true;
      if (f.bag === 'yes' && !f.gave) this.miss('"봉투 달라고 했는데요"', 1, f);
      if (this.over) return true;
      if (f.idc && !f.idOk) {
        if (!f.idc.ok) this.miss('신분증도 안 보고 술을 팔았어요!', 4, f);
        else if (!f.F.old) { f.lucky = true; this.emit('lucky', {}); }
        if (this.over) return true;
      }
      this.stats.served++;
      const sum = f.items.reduce((a, i) => a + NS.SKU[i.sku].price, 0);
      let v = 350 + f.items.length * 130;
      if (!f.missed) {
        if (!f.lucky) v += 550 * Math.max(0, f.pat / f.max);
        this.combo++; this.stats.perfect++; this.stats.maxCombo = Math.max(this.stats.maxCombo, this.combo);
        if (this.combo % 6 === 0 && this.mental < this.maxMental) { this.mental++; this.emit('heal', {}); }
      }
      if (f.sv && !f.missed) v = v * 2 + 1200;
      if (f.king) v += 1500;
      this.pay(v, f.missed ? '결제' : '친절 결제');
      this.emit('paid', { cu: f, sum });
      if (f.hot && !f.heated) {
        this.queue.shift(); f.wmax = f.wpat = 26; this.waiting.push(f); this.emit('wait', { cu: f });
      } else this.leave(f, f.missed ? 'meh' : 'happy');
      return true;
    }
    leave(cu, mood) {
      this.queue = this.queue.filter((c) => c !== cu); this.waiting = this.waiting.filter((c) => c !== cu);
      if (this.overlay && !this.front) { this.overlay = null; this.emit('overlay', null); }
      this.emit('leave', { cu, mood });
    }
    dropHeat(cu) { this.pending = this.pending.filter((p) => p.cu !== cu); this.ovens.forEach((o) => { if (o.cu === cu && o.s === 'cook') { o.s = 'idle'; o.cu = null; } }); }

    /* ---------- 매장 뒤쪽 ---------- */
    oven(i) {
      const o = this.ovens[i]; if (!o || this.over) return false;
      if (o.s === 'burnt') { o.s = 'idle'; this.emit('clean', { i }); return true; }
      if (o.s === 'idle') {
        const p = this.pending.shift(); if (!p) return this.deny('nofood');
        o.s = 'cook'; o.t = 0; o.cu = p.cu; o.rang = false; this.emit('cook', { i }); return true;
      }
      if (o.t < COOK_OK) return this.deny('cold');
      const cu = o.cu, quick = o.t < COOK + 1.8; o.s = 'idle'; o.cu = null; cu.heated = true; this.stats.heat++;
      this.emit('serve', { i, cu, quick }); this.pay(quick ? 900 : 600, quick ? '갓 데운 도시락' : '도시락 데우기');
      if (this.waiting.includes(cu)) this.leave(cu, 'happy');
      return true;
    }
    dispose(i) {
      const s = this.shelf[i]; if (!s || this.over || s.s === 'empty') return false;
      if (s.s === 'fresh') {
        this.combo = 0; const c = Math.min(this.score, 500); this.score -= c; this.cut += c; this.stats.miss++;
        s.s = 'empty'; s.t = 0; this.emit('waste', { i }); return false;
      }
      s.s = 'empty'; s.t = 0; this.stats.disposed++; this.emit('dispose', { i }); this.pay(300, '폐기 정리'); return true;
    }
    get burnAt() { return COOK + 5 + (this.perks.oven ? 3 : 0); }
    get grace() { return this.cfg.grace + (this.perks.sticker ? 3 : 0); }

    fire(e) {
      this.emit('event', e);
      if (e.type === 'expire') {
        const live = this.shelf.filter((s) => s.s === 'fresh').sort((a, b) => a.exp - b.exp).slice(0, e.n);
        live.forEach((s, k) => { s.exp = Math.min(s.exp, Math.ceil(this.clockAt(this.t + 1.5 + k * 1.7))); });
      } else if (e.type === 'king') this.forced.unshift({ who: 'parcel', boxes: e.n });
      else for (let i = 0; i < e.n; i++) this.forced.push({ who: i % 2 && e.type === 'drunk' ? 'banmal' : e.type === 'drunk' ? 'boss3' : 'sv' });
    }

    update(dt) {
      if (this.over) return;
      this.t += dt; const c = this.cfg;
      for (const e of this.events) if (!e.did && this.t / c.dur >= e.at) { e.did = true; this.fire(e); }
      // 입장
      this.spawnIn -= dt;
      if (this.queue.length < c.cap && (this.spawnIn <= 0 || (!this.queue.length && this.spawnIn < c.gap - 2.2)) && this.t < c.dur - 4) {
        const f = this.forced.shift(), cu = this.customer(f && f.who, f);
        this.queue.push(cu); this.met[cu.type] = 1; this.emit('enter', { cu });
        this.spawnIn = c.gap * (.75 + this.rnd() * .5);
      }
      // 줄 서기
      this.queue.slice().forEach((q, i) => {
        if (i === 0) {
          if (!q.ready) { q.walk -= dt; if (q.walk <= 0) { q.ready = true; this.emit('front', { cu: q }); if (!q.talked) this.startTalk(); } return; }
          q.pat -= dt * (this.overlay ? .35 : 1);
          if (q.pat <= 0) { this.stats.lost++; this.miss('기다리다 지쳐 나갔어요', 2, q); this.dropHeat(q); this.leave(q, 'angry'); }
        } else { q.qpat -= dt; if (q.qpat <= 0) { this.stats.lost++; this.miss('줄이 길어서 그냥 나갔어요', 1, q); this.leave(q, 'angry'); } }
      });
      if (this.over) return;
      // 오버레이 시간
      const o = this.overlay;
      if (o) {
        o.t += dt;
        if (o.type === 'tug') { o.pos -= dt * .15; if (o.pos <= 0) this.endTug(false); else if (o.t >= o.max) this.endTug(o.pos >= .5); }
        else if (o.type === 'talk' && o.t >= o.max) this.reply(-1);
        if (this.over) return;
      }
      // 전자레인지
      this.ovens.forEach((v, i) => {
        if (v.s !== 'cook') return; v.t += dt;
        if (v.t >= COOK && !v.rang) { v.rang = true; this.emit('ding', { i }); }
        if (v.t >= this.burnAt) {
          v.s = 'burnt'; const cu = v.cu; v.cu = null; cu.heated = true; this.emit('boom', { i }); this.miss('도시락이 폭발했어요!', 2, cu);
          if (this.waiting.includes(cu)) this.leave(cu, 'angry');
        }
      });
      this.waiting.slice().forEach((w) => {
        if (this.ovens.some((v) => v.cu === w)) return;
        w.wpat -= dt; if (w.wpat <= 0) { this.stats.lost++; this.dropHeat(w); this.miss('도시락을 안 데워 줬어요', 2, w); this.leave(w, 'angry'); }
      });
      // 매대
      this.shelf.forEach((s, i) => {
        s.t += dt;
        if (s.s === 'fresh' && this.clock >= s.exp) { s.s = 'expired'; s.t = 0; this.emit('expired', { i }); }
        else if (s.s === 'expired' && s.t >= this.grace) { s.s = 'empty'; s.t = 0; this.emit('stolen', { i }); this.miss('손님이 폐기 상품을 집어갔어요', 1); }
        else if (s.s === 'empty' && s.t >= 2.6) { this.shelf[i] = this.stock(i, c.exp * (2.6 + this.rnd() * 5)); this.emit('restock', { i }); }
      });
      if (!this.over && this.t >= c.dur) {
        if (!this.base.endless) return this.end('time');
        this.night++; this.t = 0; const k = this.night - 1, z = (a, b, s) => Math.max(b, a * Math.pow(s, k));
        Object.assign(c, { gap: z(6.2, 2.2, .87), pat: z(24, 5, .87), exp: z(9.5, 3.5, .88), grace: z(10, 2.6, .88), max: Math.min(6, 4 + (k >> 1)), haggle: Math.min(.14, .08 + k * .01), drunk: Math.min(.16, .1 + k * .01) });
        this.shelf.forEach((s, i) => { if (s.s === 'fresh') this.shelf[i] = this.stock(i, (i + 1) * c.exp * .9); });
        this.emit('night', { n: this.night });
      }
    }
  }
  NS.Shift = Shift; NS.COOK = COOK;
})(typeof window !== 'undefined' ? window : globalThis);
