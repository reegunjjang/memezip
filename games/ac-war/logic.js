/* 게임 규칙만 담은 순수 로직 (화면 없이 node 로도 검증 가능) */
(function (root) {
  'use strict';
  var DURATION = 60, COLD = 18, HOT = 30, LO = 23, HI = 25, COOLDOWN = 1.4;
  var EVENTS = [
    { d: 0.32, t: '점심 국밥 먹고 단체 복귀! 실내가 달아오른다' },
    { d: -0.32, t: '창문 열림! 한겨울 바람 입장' },
    { d: 0.28, t: '서버 3대 풀가동, 열기 상승' },
    { d: -0.28, t: '누가 얼음 정수기를 열어놨다' },
    { d: 0.36, t: '오후 햇살이 통유리를 뚫는 중' },
    { d: -0.36, t: '중앙공조가 갑자기 열일한다' }
  ];
  function create(rand) {
    return { rand: rand || Math.random, time: 0, temp: 24, people: [], nextId: 1,
      spawnIn: 1.2, eventIn: 6, drift: 0, cd: 0, score: 0, peace: 0, streak: 0,
      shooed: 0, pressed: 0, over: null, fx: [] };
  }
  function spawn(s) {
    var r = s.rand, p = s.time / DURATION;
    var kind;
    /* 온도가 한쪽으로 쏠려도 양쪽이 번갈아 나오되, 살짝 무작위 */
    kind = r() < 0.5 ? 'cold' : 'hot';
    var boss = s.time > 22 && r() < 0.14;
    var used = s.people.filter(function (q) { return q.state !== 'leave'; }).map(function (q) { return q.lane; });
    var free = [0, 1, 2, 3].filter(function (l) { return used.indexOf(l) < 0; });
    if (!free.length) return;
    var person = { id: s.nextId++, kind: kind, boss: boss, lane: free[Math.floor(r() * free.length)],
      prog: 0, walk: (3.4 - 1.5 * p) * (boss ? 1.25 : 1), hp: boss ? 2 : 1, state: 'walk', t: 0 };
    s.people.push(person);
    s.fx.push({ type: 'spawn', id: person.id });
  }
  function step(s, dt) {
    if (s.over) return;
    s.time += dt;
    var p = Math.min(1, s.time / DURATION);
    s.cd = Math.max(0, s.cd - dt);
    s.eventIn -= dt;
    if (s.eventIn <= 0) {
      var e = EVENTS[Math.floor(s.rand() * EVENTS.length)];
      s.drift = e.d * (0.7 + 0.6 * p); s.eventIn = 7;
      s.fx.push({ type: 'event', text: e.t });
    }
    s.temp += s.drift * dt;
    s.spawnIn -= dt;
    if (s.spawnIn <= 0) { spawn(s); s.spawnIn = (2.1 - 1.25 * p) * (0.75 + s.rand() * 0.5); }
    s.people.forEach(function (q) {
      if (q.state === 'walk') {
        q.prog += dt / q.walk;
        if (q.prog >= 1) { q.prog = 1; q.state = 'press'; q.t = 0.45; }
      } else if (q.state === 'press') {
        q.t -= dt;
        if (q.t <= 0) {
          var amt = (2 + 0.6 * p) * (q.boss ? 1.6 : 1);
          s.temp += q.kind === 'cold' ? amt : -amt;
          s.pressed++; s.streak = 0;
          s.fx.push({ type: 'press', id: q.id, kind: q.kind, amt: amt });
          q.state = 'leave'; q.t = 0.6;
        }
      } else { q.t -= dt; q.prog = Math.max(0, q.prog - dt * 1.6); }
    });
    s.people = s.people.filter(function (q) { return q.state !== 'leave' || q.t > 0; });
    if (s.temp >= LO - 0.05 && s.temp <= HI + 0.05) {
      s.peace += dt; s.score += dt * 100 * mult(s);
    }
    if (s.temp <= COLD) { s.temp = COLD; s.over = 'cold'; }
    else if (s.temp >= HOT) { s.temp = HOT; s.over = 'hot'; }
    else if (s.time >= DURATION) { s.time = DURATION; s.over = 'win'; s.score += 2000; }
  }
  function mult(s) { return 1 + Math.min(4, Math.floor(s.streak / 4)) * 0.5; }
  function shoo(s, id) {
    if (s.over) return false;
    var q = s.people.filter(function (x) { return x.id === id && x.state !== 'leave'; })[0];
    if (!q) return false;
    q.hp--;
    if (q.hp > 0) { q.prog = Math.max(0, q.prog - 0.3); q.state = 'walk'; s.fx.push({ type: 'hit', id: id }); return true; }
    q.state = 'leave'; q.t = 0.6; s.shooed++; s.streak++;
    s.score += (q.boss ? 250 : 80) * mult(s);
    s.fx.push({ type: 'shoo', id: id, kind: q.kind, boss: q.boss });
    return true;
  }
  /* 가장 리모컨에 가까운 동료 (키보드용) */
  function nearest(s) {
    var best = null;
    s.people.forEach(function (q) { if (q.state !== 'leave' && (!best || q.prog > best.prog)) best = q; });
    return best;
  }
  function adjust(s, dir) {
    if (s.over || s.cd > 0) return false;
    s.temp += dir; s.cd = COOLDOWN;
    s.fx.push({ type: 'adjust', dir: dir });
    return true;
  }
  var api = { DURATION: DURATION, COLD: COLD, HOT: HOT, LO: LO, HI: HI, COOLDOWN: COOLDOWN,
    create: create, step: step, shoo: shoo, adjust: adjust, nearest: nearest, mult: mult };
  if (typeof module !== 'undefined') module.exports = api; else root.AC = api;
})(this);
