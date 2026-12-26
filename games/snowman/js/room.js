/* 데굴데굴 눈사람 - 같이 만들기 방의 규칙.
   같은 코드가 서버(중계 방식)와 방장의 브라우저(방장 방식) 양쪽에서 돈다.
   doc: 열쇠 → 값. b:눈사람 쌓은 눈덩이와 자리, o:눈사람 장식 순서, i:눈사람.장식 장식 하나, y:… 눈밭의 눈덩이 하나, s 배경.
   자리(x, y)는 행성 크기와 상관없는 기준 좌표로 적는다 */
(function (root) {
  'use strict';
  const KEY = /^(s|[boy]:[a-z0-9]{1,16}|i:[a-z0-9]{1,16}\.[a-z0-9]{1,16})$/, BEAT = 90, MAXKEYS = 260, MAXDOC = 3000, MAXVAL = 9000;
  const okPatch = (p, max) => {
    if (!p || typeof p !== 'object' || Array.isArray(p)) return false; const ks = Object.keys(p); if (!ks.length || ks.length > (max || MAXKEYS)) return false;
    return ks.every((k) => KEY.test(k) && (p[k] === null || (typeof p[k] === 'object' && JSON.stringify(p[k]).length <= MAXVAL)));
  };
  /* 눈사람이 하나뿐이던 예전 방을 지금 모양으로 옮긴다 */
  const modern = (d) => { if (!d || !('b' in d || 'o' in d || Object.keys(d).some((k) => /^i:[a-z0-9]+$/.test(k)))) return d; const n = {}; for (const k in d) if (k === 'b') n['b:first'] = Object.assign({ n: (d.s && d.s.name) || '' }, d.b); else if (k === 'o') n['o:first'] = d.o; else if (/^i:[a-z0-9]+$/.test(k)) n['i:first.' + k.slice(2)] = d[k]; else n[k] = d[k]; return n; };
  const same = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);
  /* 서버를 거치는 길과 직접 잇는 길이 바뀌어도 순서가 지켜지도록 번호대로 푼다 */
  class Order {
    constructor(fn) { this.fn = fn; this.next = 1; this.wait = new Map(); }
    push(m) { if (m.n < this.next || this.wait.size > 400) return; this.wait.set(m.n, m); while (this.wait.has(this.next)) { const x = this.wait.get(this.next); this.wait.delete(this.next++); this.fn(x); } }
  }
  class Room {
    /* send(pid, msg): 한 사람에게 보내기. save(patch): 바뀐 내용을 서버에 남기기 */
    constructor(o) { this.e = o.e; this.doc = o.doc || {}; this.holds = {}; this.peers = new Map(); this.out = o.send; this.save = o.save || (() => {}); this.moves = {}; this.timer = 0; this.pub = !!o.pub; }
    /* 모두의 행성에서는 눈사람을 세운 사람만 고칠 수 있다. 배경은 각자 고른다 */
    allowed(p, m) { if (!this.pub) return true; const own = (n) => { const k = 'b:' + n, a = this.doc[k], b = k in m ? m[k] : a; return (!a || !a.w || a.w === p.o) && (!b || b.w === p.o); }; return Object.keys(m).every((k) => k[0] === 'y' || (k !== 's' && own(k.slice(2).split('.')[0]))); }
    /* 오래된 눈사람부터 녹여 자리를 낸다. keep: 지금 와 있는 사람들 */
    thaw(max, keep) { const y = Object.keys(this.doc).filter((k) => k[0] === 'y' && !this.holds[k]); if (y.length > 40) { const p = {}; y.slice(0, y.length - 40).forEach((k) => { p[k] = null; }); this.put(p); } const l = Object.keys(this.doc).filter((k) => k[0] === 'b'); if (l.length <= max) return; const k = l.filter((x) => !keep.has(this.doc[x].w)).sort((a, b) => (this.doc[a].d || 0) - (this.doc[b].d || 0))[0]; if (!k) return; const n = k.slice(2), p = { [k]: null }; Object.keys(this.doc).forEach((x) => { if (x === 'o:' + n || x.startsWith('i:' + n + '.')) p[x] = null; }); this.put(p); }
    who() { return [...this.peers.values()].map((p) => ({ id: p.id, name: p.name, c: p.c })); }
    tell(p, m) { m = Object.assign({}, m, { e: this.e, n: ++p.tx }); this.out(p.id, m); }
    all(m, but) { this.peers.forEach((p) => { if (p.id !== but) this.tell(p, m); }); }
    full(t, extra) { return Object.assign({ t, doc: this.doc, holds: this.holds }, extra); }
    join(id, name, c, o) { const p = { id, name, c, o, tx: 0, live: {} }; p.rx = new Order((m) => this.act(p, m)); this.peers.set(id, p); this.tell(p, this.full('reset', { who: this.who() })); this.all({ t: 'who', who: this.who() }, id); }
    leave(id) {
      const p = this.peers.get(id); if (!p) return; this.peers.delete(id); delete this.moves[id];
      for (const k in this.holds) if (this.holds[k] === id) { delete this.holds[k]; const b = p.live[k]; if (b && this.doc[k]) this.put({ [k]: Object.assign({}, this.doc[k], b) }); this.all({ t: 'h', k, id: null }); }
      this.all({ t: 'who', who: this.who() });
    }
    put(patch, by) { for (const k in patch) if (patch[k] === null) delete this.doc[k]; else this.doc[k] = patch[k]; this.save(patch); this.all({ t: 'p', p: patch, by }, by); }
    recv(id, m) { const p = this.peers.get(id); if (!p || !m || m.e !== this.e) return; if (typeof m.n === 'number') p.rx.push(m); else if (m.t === 'm') this.move(p, m); }
    act(p, m) {
      if (m.t === 'p') {
        if (!okPatch(m.p) || !this.allowed(p, m.p)) { this.tell(p, this.full('no', { k: m.n })); return; }
        const mine = (k) => !this.holds[k] || this.holds[k] === p.id, ks = Object.keys(m.p);
        /* 쌓기(was 가 붙은 것)는 한꺼번에 맞아야 한다. 그 사이 다른 사람이 건드렸으면 거절한다 */
        if ((m.was && typeof m.was === 'object' && !(ks.every(mine) && Object.keys(m.was).every((k) => KEY.test(k) && same(m.was[k], this.doc[k])))) || Object.keys(this.doc).length + ks.length > MAXDOC) { this.tell(p, this.full('no', { k: m.n })); return; }
        const patch = {}, fix = {}; ks.forEach((k) => { if (mine(k)) patch[k] = m.p[k]; else fix[k] = this.doc[k] || null; });
        if (Object.keys(patch).length) this.put(patch, p.id); this.tell(p, { t: 'ok', k: m.n, fix });
      } else if (m.t === 'h' && KEY.test(m.k)) {
        if (this.holds[m.k] && this.holds[m.k] !== p.id) { this.tell(p, { t: 'hno', k: m.k, id: this.holds[m.k] }); return; }
        if (Object.values(this.holds).filter((x) => x === p.id).length > 6) return; this.holds[m.k] = p.id; this.all({ t: 'h', k: m.k, id: p.id }, p.id);
      } else if (m.t === 'r' && this.holds[m.k] === p.id) { delete this.holds[m.k]; delete p.live[m.k]; this.all({ t: 'h', k: m.k, id: null }, p.id); }
      else if (m.t === 'sync') this.tell(p, this.full('reset', { who: this.who(), same: 1 }));
      else if (m.t === 'nick' && typeof m.name === 'string') { p.name = m.name.slice(0, 10); this.all({ t: 'who', who: this.who() }); }
    }
    /* 움직임은 잠깐 모았다가 한 번에 돌린다. 하나쯤 빠져도 괜찮다 */
    move(p, m) {
      const v = {}, num = (a, n) => Array.isArray(a) && a.length === n && a.slice(1).every((x) => typeof x === 'number' && isFinite(x));
      if (m.c === null || (Array.isArray(m.c) && m.c.length === 4 && m.c.every((x) => typeof x === 'number' && isFinite(x)))) v.c = m.c;
      if (num(m.b, 7) && this.holds['y:' + m.b[0]] === p.id) { v.b = m.b; if (!m.b[6]) p.live['y:' + m.b[0]] = { x: Math.round(m.b[1]), y: Math.round(m.b[2]), r: m.b[4] }; }
      if (num(m.i, 5) && this.holds['i:' + m.i[0]] === p.id) v.i = m.i;
      this.moves[p.id] = Object.assign(this.moves[p.id] || {}, v); if (!this.timer) this.timer = setTimeout(() => this.beat(), BEAT);
    }
    beat() { this.timer = 0; const mv = this.moves; this.moves = {}; this.peers.forEach((p) => { const m = {}; let any = false; for (const id in mv) if (id !== p.id) { m[id] = mv[id]; any = true; } if (any) this.out(p.id, { t: 'm', m, e: this.e }); }); }
    stop() { clearTimeout(this.timer); this.timer = 0; this.peers.clear(); }
  }
  const api = { Room, Order, okPatch, modern, MAXDOC };
  if (typeof module === 'object' && module.exports) module.exports = api; else (root.SM = root.SM || {}).room = api;
})(typeof self !== 'undefined' ? self : this);
