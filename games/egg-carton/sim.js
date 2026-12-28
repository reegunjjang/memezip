/* 계란판 물리·진행 로직 (DOM 없음, node에서도 시험 가능) */
(function (root) {
  const SECTION = 7.5, SECTIONS = 6, TOTAL = SECTION * SECTIONS;
  const STAGES = [
    { name: '마트 앞 계단', tip: '계단은 좌우로 번갈아 덜컹!', kinds: ['step'] },
    { name: '아파트 방지턱', tip: '⚠️ 화살표 쪽으로 기울어요. 반대로 받치기!', kinds: ['bump'] },
    { name: '빌딩풍 골목', tip: '돌풍은 밀어대는 동안 계속 버티기', kinds: ['wind'] },
    { name: '비둘기 광장', tip: '비둘기가 앉은 쪽이 무거워져요', kinds: ['pigeon'] },
    { name: '하굣길 골목', tip: '이것저것 다 튀어나와요', kinds: ['bump', 'wind', 'kick'] },
    { name: '현관 앞 마지막 계단', tip: '다 왔다… 방심 금지!', kinds: ['step', 'pigeon', 'wind', 'kick'] }
  ];
  function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
  function schedule(r) {
    const ev = [];
    STAGES.forEach((st, i) => {
      let t = i * SECTION + (i ? 1.3 : 2.0);
      let dir = r() < .5 ? -1 : 1, n = 0;
      while (t < (i + 1) * SECTION - .9) {
        const kind = st.kinds[(n + (i > 3 ? Math.floor(r() * st.kinds.length) : 0)) % st.kinds.length];
        if (kind === 'step') { dir = -dir; ev.push({ t, kind, dir, dur: .12, power: 4.6 + i * .3 }); t += .95; }
        else {
          dir = r() < .5 ? -1 : 1;
          if (kind === 'bump') { ev.push({ t, kind, dir, dur: .2, power: 6.2 + i * .35 }); t += 2.0; }
          else if (kind === 'wind') { ev.push({ t, kind, dir, dur: 1.5, power: 1.5 + i * .12 }); t += 2.5; }
          else if (kind === 'pigeon') { ev.push({ t, kind, dir, dur: 2.1, power: 1.45 + i * .1 }); t += 2.8; }
          else { ev.push({ t, kind: 'kick', dir, dur: .25, power: 5.4 + i * .3 }); t += 1.9; }
        }
        n++;
      }
    });
    return ev;
  }
  function create(seed) {
    const r = rng(seed);
    return { r, t: 0, a: 0, v: 0, eggs: Array(30).fill(true), left: 30, stress: 0, calm: 0, events: schedule(r), over: false, win: false, dropped: false, noiseP: r() * 6 };
  }
  function breakEggs(s, n, side, out) {
    for (let k = 0; k < n && s.left > 0; k++) {
      /* 기운 쪽 가장자리 열부터 깨진다 */
      let best = -1, score = -1;
      for (let i = 0; i < 30; i++) {
        if (!s.eggs[i]) continue;
        const col = i % 6, sc = (side > 0 ? col : 5 - col) + s.r() * .9;
        if (sc > score) { score = sc; best = i; }
      }
      s.eggs[best] = false; s.left--; out.push({ type: 'crack', i: best });
    }
  }
  /* input: -1(왼쪽으로 받치기) ~ 1(오른쪽으로) */
  function step(s, input, dt) {
    const out = [];
    if (s.over) return out;
    const prev = s.t; s.t += dt;
    const stage = Math.min(SECTIONS - 1, Math.floor(s.t / SECTION));
    let push = 0;
    for (const e of s.events) {
      if (prev < e.t - 1 && s.t >= e.t - 1) out.push({ type: 'warn', e });
      if (prev < e.t && s.t >= e.t) out.push({ type: 'hit', e });
      if (s.t >= e.t && s.t < e.t + e.dur) push += e.dir * e.power;
    }
    const wobble = (Math.sin(s.t * 2.3 + s.noiseP) + Math.sin(s.t * 3.7 + s.noiseP * 2) * .6) * (.3 + stage * .045);
    const u = Math.max(-1, Math.min(1, input));
    s.v += (s.a * 2.6 + wobble + push + u * 4.8 - s.v * 2.8) * dt;
    s.a += s.v * dt;
    const mag = Math.abs(s.a);
    if (mag > .28) {
      s.stress += dt * (1 + (mag - .28) * 7); s.calm = 0;
      if (s.stress > .38) { s.stress = 0; breakEggs(s, 1, Math.sign(s.a), out); }
    } else { s.stress = Math.max(0, s.stress - dt); s.calm += dt; }
    if (mag > .72) {
      s.dropped = true; s.over = true; breakEggs(s, s.left, Math.sign(s.a), []); out.push({ type: 'drop' });
    } else if (s.left === 0) { s.over = true; }
    else if (s.t >= TOTAL) { s.over = true; s.win = true; }
    return out;
  }
  const api = { create, step, STAGES, SECTION, SECTIONS, TOTAL };
  if (typeof module !== 'undefined') module.exports = api; else root.Sim = api;
})(this);
