'use strict';
/* 톱니 규격: 잇수 1개당 피치 반지름 M px. 두 축 거리 = (잇수 합) x M 이면 정확히 맞물린다. */
const M = 3.3;
const TOOTH = 7;                       // 이끝 높이
const PLATE = { x: 360, y: 288, r: 262 };
const rOf = (t) => t * M;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, list) => list[Math.floor(r() * list.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* 톱니열 만들기: 정답을 먼저 배치하고 일부를 빼서 문제로 만든다. */
function makeTrain(opt, seed) {
  const r = rng(seed);
  const { n, sizes, empty, branch = 0, spare = 0, extra = 1, broken = 0, wrong = 0, free = false } = opt;
  if (!free && empty > n - 2) return null;   // 비울 수 있는 중간 축보다 많으면 불가능
  for (let attempt = 0; attempt < 2000; attempt++) {
    const nodes = [];
    const fits = (x, y, t, parent) => {
      if (Math.hypot(x - PLATE.x, y - PLATE.y) + rOf(t) + TOOTH > PLATE.r - 14) return false;
      return nodes.every((o, i) => i === parent || Math.hypot(x - o.x, y - o.y) >= rOf(t) + rOf(o.t) + 18);
    };
    const add = (parent) => {
      for (let k = 0; k < 24; k++) {
        const t = pick(r, sizes);
        const a = r() * Math.PI * 2;
        const p = nodes[parent];
        const d = rOf(p.t) + rOf(t);
        const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
        if (fits(x, y, t, parent)) { nodes.push({ x, y, t, parent, role: 'mid' }); return true; }
      }
      return false;
    };
    const t0 = pick(r, sizes.filter((s) => s >= 14));
    const a0 = r() * Math.PI * 2, d0 = r() * 170;
    const x0 = PLATE.x + Math.cos(a0) * d0, y0 = PLATE.y + Math.sin(a0) * d0;
    if (!fits(x0, y0, t0, -1)) continue;
    nodes.push({ x: x0, y: y0, t: t0, parent: -1, role: 'drive' });
    let ok = true;
    for (let i = 1; i < n && ok; i++) ok = add(i - 1);
    if (!ok) continue;
    nodes[n - 1].role = 'out';
    for (let b = 0; b < branch && ok; b++) {
      ok = add(1 + Math.floor(r() * (n - 2)));
      if (ok) nodes[nodes.length - 1].role = 'out';
    }
    if (!ok || dist(nodes[0], nodes[n - 1]) < Math.min(230, 70 * n)) continue;

    // 톱니열을 판 가운데로 옮긴다
    const span = (k) => { const lo = Math.min(...nodes.map((o) => o[k] - rOf(o.t))), hi = Math.max(...nodes.map((o) => o[k] + rOf(o.t))); return (lo + hi) / 2; };
    const mx = PLATE.x - span('x'), my = PLATE.y - span('y');
    if (nodes.every((o) => Math.hypot(o.x + mx - PLATE.x, o.y + my - PLATE.y) + rOf(o.t) + TOOTH <= PLATE.r - 14)) nodes.forEach((o) => { o.x += mx; o.y += my; });

    let blanks = nodes.map((_, i) => i).filter((i) => free || nodes[i].role === 'mid');
    if (!free) { while (blanks.length > empty) blanks.splice(Math.floor(r() * blanks.length), 1); if (blanks.length < empty) continue; }

    // 쓰지 않는 빈 축
    let tries = 0, spares = 0;
    while (spares < spare && tries++ < 200) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * (PLATE.r - 40);
      const x = PLATE.x + Math.cos(a) * d, y = PLATE.y + Math.sin(a) * d;
      if (nodes.every((o) => Math.hypot(x - o.x, y - o.y) > (o.t ? rOf(o.t) + 22 : 90))) { nodes.push({ x, y, t: 0, parent: -1, role: 'spare' }); spares++; }
    }
    if (spares < spare) continue;

    const need = blanks.map((i) => nodes[i].t);
    const tray = need.map((t) => ({ t, broken: false }));
    const decoy = () => {
      const base = pick(r, need);
      const c = [base - 4, base - 2, base + 2, base + 4].filter((v) => v >= 8 && v <= 24 && !need.includes(v) && !tray.some((g) => g.t === v));
      return c.length ? pick(r, c) : 0;
    };
    let good = true;
    for (let i = 0; i < extra; i++) { const v = decoy(); if (v) tray.push({ t: v, broken: false }); else good = false; }
    for (let i = 0; i < broken; i++) tray.push({ t: need[i % need.length], broken: true });
    if (!good) continue;
    for (let i = tray.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [tray[i], tray[j]] = [tray[j], tray[i]]; }

    const gears = [];
    const pivots = nodes.map((o, i) => ({ x: o.x, y: o.y, role: o.role, parent: o.parent, answer: o.t, gear: null, fixed: false, i }));
    nodes.forEach((o, i) => {
      if (o.t && !blanks.includes(i)) { const g = { id: gears.length, t: o.t, broken: false, fixed: true, at: i }; gears.push(g); pivots[i].gear = g; pivots[i].fixed = true; }
    });
    tray.forEach((g, slot) => gears.push({ id: gears.length, t: g.t, broken: g.broken, fixed: false, at: -1, slot }));
    // 어긋나게 끼워진 톱니: 정답보다 작은 것이 이미 꽂혀 있다
    if (wrong) {
      const b = blanks.find((i) => gears.some((g) => !g.fixed && !g.broken && g.at < 0 && g.t < nodes[i].t));
      if (b === undefined) continue;
      const g = gears.filter((q) => !q.fixed && !q.broken && q.at < 0 && q.t < nodes[b].t && !need.includes(q.t)).sort((p, q) => q.t - p.t)[0];
      if (!g) continue;
      g.at = b; pivots[b].gear = g;
    }
    return { pivots, gears, sums: free };
  }
  return null;
}

/* 한 축에 톱니를 놓을 수 있는지 판정: ok | clash(이웃 톱니와 겹침) | axle(빈 축을 덮음) */
function checkPlace(train, gear, pivotIndex) {
  const p = train.pivots[pivotIndex];
  for (const q of train.pivots) {
    if (q === p) continue;
    const d = dist(p, q);
    if (q.gear && q.gear !== gear) { if (d < rOf(gear.t) + rOf(q.gear.t) - 1.5) return 'clash'; }
    else if (d < rOf(gear.t) + 9) return 'axle';
  }
  return 'ok';
}
/* 태엽통에서 이어진 톱니를 따라가며 회전 비율과 위상을 구한다 */
function solveTrain(train, driveAngle) {
  const { pivots } = train;
  const state = pivots.map(() => null);
  const start = pivots.findIndex((p) => p.role === 'drive');
  if (!pivots[start].gear) return state;
  state[start] = { angle: driveAngle, dir: 1, ratio: 1 };
  const queue = [start];
  while (queue.length) {
    const i = queue.shift(), a = pivots[i], s = state[i];
    if (a.gear.broken) continue;
    pivots.forEach((b, j) => {
      if (state[j] || !b.gear) return;
      if (Math.abs(dist(a, b) - rOf(a.gear.t) - rOf(b.gear.t)) > 1.5) return;
      const phi = Math.atan2(b.y - a.y, b.x - a.x);
      const k = a.gear.t / b.gear.t;
      state[j] = { angle: phi + Math.PI + (phi - s.angle) * k - Math.PI / b.gear.t, dir: -s.dir, ratio: s.ratio * k };
      queue.push(j);
    });
  }
  return state;
}
const trainDone = (train) => {
  const s = solveTrain(train, 0);
  return train.pivots.every((p, i) => p.role !== 'out' || (s[i] && !p.gear.broken));
};

/* 손님 얼굴은 art.js 의 FACES 순서를 쓴다 */
const STAGES = [
  { name: '할머니의 손목시계', type: 'wrist', face: 0, time: 120, seed: 11,
    say: '영감이 첫 월급으로 사 준 건데, 어느 날 뚝 멈췄어.', thanks: '아이고, 다시 째깍거리네. 영감 목소리 같다.',
    gear: { n: 4, sizes: [10, 14, 18, 22], empty: 2, extra: 1 }, springs: [{ zone: [0.56, 0.78] }], slip: 0.02,
    hand: { h: 3, m: 0, off: 0, dial: 'arabic', tol: 1 } },
  { name: '분식집 벽시계', type: 'wall', face: 1, time: 120, seed: 24,
    say: '시계가 느려서 떡볶이가 자꾸 퍼져요. 단골이 줄었어요.', thanks: '이제 7분 딱 맞춰서 불 끌게요. 순대 싸 드릴까요?',
    gear: { n: 5, sizes: [10, 14, 18, 22], empty: 3, extra: 1 }, springs: [{ zone: [0.6, 0.8] }], slip: 0.025,
    hand: { h: 6, m: 30, off: 0, dial: 'arabic', tol: 1 } },
  { name: '수험생 알람시계', type: 'alarm', face: 2, time: 130, seed: 37,
    say: '알람이 안 울려서 모의고사를 놓쳤어요. 종도 좀 봐 주세요.', thanks: '종소리 엄청 크네요. 이제 핑계가 없어졌어요.',
    gear: { n: 5, sizes: [10, 12, 14, 18, 22], empty: 3, extra: 2 }, springs: [{ name: '시간 태엽', zone: [0.6, 0.78] }, { name: '종 태엽', zone: [0.44, 0.62] }], slip: 0.03,
    hand: { h: 7, m: 10, off: 0, dial: 'arabic', tol: 1 } },
  { name: '경비실 벽시계', type: 'wall', face: 3, time: 130, seed: 41,
    say: '내가 한번 고쳐 본다고 톱니를 끼웠는데, 영 안 맞아.', thanks: '역시 전문가 손은 다르네. 다음엔 안 건드릴게.',
    gear: { n: 5, sizes: [10, 12, 14, 16, 20], empty: 3, extra: 1, wrong: 1 }, springs: [{ zone: [0.62, 0.79] }], slip: 0.03,
    hand: { h: 10, m: 45, off: 0, dial: 'roman', tol: 1 } },
  { name: '신입사원 손목시계', type: 'wrist', face: 4, time: 130, seed: 59,
    say: '지각을 너무 해서요. 5분 빠르게 맞춰 주시면 안 돼요?', thanks: '5분 빠른 걸 제가 아는데, 그래도 뛰겠죠?',
    gear: { n: 5, sizes: [8, 12, 14, 16, 20], empty: 3, extra: 1, broken: 1 }, springs: [{ zone: [0.64, 0.8] }], slip: 0.035,
    hand: { h: 8, m: 50, off: 5, dial: 'arabic', tol: 1 } },
  { name: '목욕탕 벽시계', type: 'wall', face: 5, time: 130, seed: 64,
    say: '습기를 먹었나 봐요. 손님들이 때 미는 시간을 몰라요.', thanks: '이제 30분 불리고 밀라고 말할 수 있겠어요.',
    gear: { n: 6, sizes: [8, 10, 12, 14, 18], empty: 4, extra: 1, spare: 1 }, springs: [{ zone: [0.66, 0.81] }], slip: 0.035,
    hand: { h: 1, m: 25, off: 0, dial: 'dots', tol: 1 } },
  { name: '이발소 거꾸로 시계', type: 'wall', face: 6, time: 140, seed: 73,
    say: '거울로 보는 시계라 숫자가 반대로 돌아. 고장 아니야.', thanks: '거울로 보니 딱 맞네. 앉게, 앞머리 봐 줄게.',
    gear: { n: 6, sizes: [10, 12, 14, 16, 18], empty: 4, extra: 1, broken: 1 }, springs: [{ zone: [0.66, 0.8] }], slip: 0.04,
    hand: { h: 4, m: 40, off: 0, dial: 'arabic', mirror: true, tol: 1 } },
  { name: '새벽 배송 알람시계', type: 'alarm', face: 7, time: 150, seed: 88,
    say: '톱니가 다 빠졌어요. 새벽 2시 반엔 나가야 하는데요.', thanks: '덕분에 오늘 물량 다 돌겠네요. 문 앞에 귤 놨어요.',
    gear: { n: 4, sizes: [10, 12, 14, 16, 18, 20], empty: 0, extra: 1, free: true }, springs: [{ name: '시간 태엽', zone: [0.68, 0.81] }, { name: '종 태엽', zone: [0.46, 0.59] }], slip: 0.04,
    hand: { h: 2, m: 20, off: 10, dial: 'arabic', tol: 1 } },
  { name: '산악회 손목시계', type: 'wrist', face: 8, time: 150, seed: 95,
    say: '하산주 시간 늦으면 큰일 나. 튼튼하게 부탁해.', thanks: '이제 정상에서 막걸리까지 계산이 서는구먼.',
    gear: { n: 6, sizes: [8, 10, 12, 14, 16, 18], empty: 4, extra: 2, wrong: 1 }, springs: [{ zone: [0.7, 0.82] }], slip: 0.045,
    hand: { h: 11, m: 35, off: 0, dial: 'dots', tilt: 38, tol: 0 } },
  { name: '초등학교 강당 시계', type: 'wall', face: 9, time: 170, seed: 107,
    say: '졸업식이 내일이에요. 20년 만에 다시 울리게 해 주세요.', thanks: '아이들이 종 칠 때 다 같이 박수 치기로 했어요.',
    gear: { n: 6, sizes: [10, 12, 14, 16, 18, 20], empty: 4, extra: 1, branch: 1, broken: 1 }, springs: [{ name: '시간 태엽', zone: [0.7, 0.81] }, { name: '종 태엽', zone: [0.52, 0.63] }], slip: 0.05,
    hand: { h: 9, m: 55, off: -5, dial: 'roman', tol: 0 } },
];

const ENDLESS_JOBS = [
  ['치킨집 벽시계', '배달 앱 시간이랑 자꾸 달라요.'], ['예비 신랑 손목시계', '예식장에 늦으면 저 끝나요.'],
  ['자취생 알람시계', '세 번 울려야 겨우 일어나요.'], ['버스 기사 손목시계', '배차 간격이 생명입니다.'],
  ['피아노 학원 벽시계', '레슨이 자꾸 5분씩 길어져요.'], ['낚시꾼 손목시계', '물때를 놓쳤지 뭐예요.'],
  ['빵집 알람시계', '새벽 반죽 시간이에요.'], ['동네 책방 벽시계', '조용해서 초침 소리가 좋아요.'],
];
function endlessStage(count) {
  const r = Math.random;
  const lv = Math.min(1, count / 12);
  const type = pick(r, ['wrist', 'wall', 'alarm']);
  const word = { wrist: '손목시계', wall: '벽시계', alarm: '알람시계' }[type];
  const job = pick(r, ENDLESS_JOBS.filter((j) => j[0].includes(word)));
  const w = 0.2 - 0.1 * lv, c = 0.58 + r() * 0.16;
  const zone = () => { const k = 0.45 + r() * 0.28; return [k, k + w]; };
  const free = count > 5 && r() < 0.3;
  const gear = free ? { n: 4, sizes: [10, 12, 14, 16, 18, 20], empty: 0, extra: 1, free: true }
    : { n: count < 2 ? 4 : count < 6 ? 5 : 6, sizes: count < 3 ? [10, 14, 18, 22] : [8, 10, 12, 14, 16, 18], empty: count < 2 ? 2 : count < 6 ? 3 : 4, extra: 1, broken: count > 3 && r() < 0.5 ? 1 : 0, wrong: count > 2 && r() < 0.4 ? 1 : 0, spare: count > 4 && r() < 0.35 ? 1 : 0 };
  return {
    name: job[0], say: job[1], thanks: '', type, face: Math.floor(r() * 10), time: Math.round(110 - 30 * lv), seed: Math.floor(r() * 1e9), gear,
    springs: type === 'alarm' ? [{ name: '시간 태엽', zone: [c, c + w] }, { name: '종 태엽', zone: zone() }] : [{ zone: [c, c + w] }], slip: 0.02 + 0.025 * lv,
    hand: { h: 1 + Math.floor(r() * 12), m: 5 * Math.floor(r() * 12), off: count > 2 ? pick(r, [0, 0, 5, -5, 10]) : 0, dial: pick(r, ['arabic', 'roman', 'dots']), mirror: count > 4 && r() < 0.25, tilt: count > 5 && r() < 0.3 ? 30 : 0, tol: 1 },
  };
}
/* 무한 모드는 시드가 나쁘면 다음 시드로 넘어간다 */
function buildTrain(stage) {
  for (let k = 0; k < 60; k++) { const t = makeTrain(stage.gear, stage.seed + k * 7919); if (t) return t; }
  return makeTrain({ n: 4, sizes: [10, 14, 18, 22], empty: 2, extra: 1 }, 11);
}
function targetTime(hand) {
  const total = (((hand.h % 12) * 60 + hand.m + hand.off) % 720 + 720) % 720;
  return { minute: total % 60, hourAngle: total / 2, minuteAngle: (total % 60) * 6, h: Math.floor(total / 60) || 12 };
}
