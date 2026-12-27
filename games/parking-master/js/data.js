/* 스테이지 배치, 수리비, 무한 모드 생성기 */
(function (G) {
  'use strict';
  const PM = G.PM = G.PM || {}, D = Math.PI / 180;
  const SIZE = { kei: [3.6, 1.6], sedan: [4.6, 1.84], suv: [4.7, 1.92], van: [5.2, 1.94], truck: [5.1, 1.76], supercar: [4.5, 1.96], taxi: [4.7, 1.84] };
  const GREY = ['#f1f1ec', '#d9dcdc', '#b4babd', '#80888d', '#50575d', '#2b2f35', '#e9e6dc', '#3a4149'];
  let ci = 0;
  const car = (t, x, y, deg, o) => Object.assign({ kind: t === 'supercar' ? 'supercar' : t === 'truck' || t === 'van' ? 'truck' : 'car', type: t, x, y, l: SIZE[t][0], w: SIZE[t][1], a: deg * D, col: GREY[(ci++ * 5 + 2) % GREY.length] }, o);
  const box = (kind, x, y, w, h, o) => Object.assign({ kind, x: x + w / 2, y: y + h / 2, l: w, w: h, a: 0 }, o);
  const dot = (kind, x, y, r) => ({ kind, x, y, r0: r, round: true, a: 0 });
  const slot = (x, y, w, l, deg, face) => ({ x, y, w, l, a: deg * D, face: !!face });
  const row = (x, y, n, w, l, open) => ({ x, y, n, w, l, open }); // open: 통로 쪽 'd'|'u'

  PM.BILL = {
    car: { won: 300000, t: ['옆 차 문콕 합의금', '남의 차 범퍼 도색', '전화번호부터 남기세요'] },
    supercar: { won: 98000000, t: ['억 소리 나는 차', '전세금이 긁혔습니다', '집에 전화하세요'] },
    truck: { won: 180000, t: ['트럭은 멀쩡합니다', '적재함 모서리 판정승'] },
    wall: { won: 250000, t: ['담벼락은 안 비켜 줍니다', '문짝 판금 도색'] },
    pillar: { won: 220000, t: ['기둥은 원래 거기 있었습니다', '기둥에 빨간 줄 하나 추가'] },
    curb: { won: 150000, t: ['휠 긁는 소리', '연석이 휠을 드셨습니다'] },
    pole: { won: 320000, t: ['전봇대는 무죄', '동네 정전될 뻔'] },
    tub: { won: 15000, t: ['할머니 고무대야', '대야값 물어내세요'] },
    cone: { won: 20000, t: ['자리 맡아둔 고깔', '고깔 주인이 나옵니다'] },
    cart: { won: 40000, t: ['카트 100원도 못 받음', '카트가 더 튼튼합니다'] },
    planter: { won: 90000, t: ['화단 조경비', '회양목이 놀랐습니다'] },
    bin: { won: 30000, t: ['분리수거함 충돌', '플라스틱은 저쪽입니다'] },
    moped: { won: 500000, t: ['치킨이 식었습니다', '배달 지연 보상금'] }
  };

  const S = PM.STAGES = [];
  const add = o => { o.id = S.length + 1; S.push(o); };

  add({ name: '텅 빈 마트', sub: '전면주차', theme: 'mart', play: [16, 20], par: 25, start: [5, 15.6, -90], slot: slot(10.6, 3.25, 2.6, 5.1, -90),
    tip: '앞으로 가면서 핸들을 돌려 파란 칸에 넣고 멈추세요.',
    rows: [row(1.5, .7, 5, 2.6, 5.1, 'd')],
    obs: [box('planter', 0, 0, 16, .6), car('sedan', 2.8, 3.3, -90), car('suv', 5.4, 3.2, 90), car('kei', 13.2, 3.1, -90), box('cart', 13.2, 11.2, .7, 1.1), box('planter', 0, 19.2, 16, .8)] });

  add({ name: '주말 마트', sub: '후면주차', theme: 'mart', play: [16, 19.6], par: 35, start: [3, 11, 0], slot: slot(8, 16, 2.5, 5.1, -90, true),
    tip: '칸을 지나친 다음 후진으로 넣으세요. 앞코가 통로를 봐야 합니다.',
    rows: [row(1.75, .7, 5, 2.5, 5.1, 'd'), row(1.75, 13.45, 5, 2.5, 5.1, 'u')],
    obs: [box('planter', 0, 0, 16, .6), car('van', 3, 3.3, 90), car('sedan', 5.5, 3.3, -90), car('suv', 8, 3.2, 90), car('sedan', 10.5, 3.3, 90), car('kei', 13, 3, -90),
      car('sedan', 3, 16, -90), car('suv', 5.5, 16, -90), car('sedan', 10.5, 16, 90), car('van', 13, 16.1, -90), box('planter', 0, 18.9, 16, .7)] });

  add({ name: '선 넘은 이웃', sub: '아파트 지상', theme: 'apt', play: [16, 19], par: 40, start: [12.8, 9.4, 180], slot: slot(5.5, 15.2, 2.4, 5.1, -90),
    tip: '양옆이 선을 밟았습니다. 문은 못 열어도 주차는 됩니다.',
    rows: [row(1.9, .5, 5, 2.4, 5.1, 'd'), row(1.9, 12.65, 5, 2.4, 5.1, 'u')],
    obs: [car('sedan', 3.1, 3, 90), car('suv', 5.5, 3, -90), car('taxi', 7.9, 3, 90), car('sedan', 12.7, 3, -90), box('bin', 9.3, .7, 2, 1),
      car('suv', 3.42, 15.2, -87.5), car('suv', 7.72, 15.1, 93), car('sedan', 10.3, 15.3, -90), car('kei', 12.7, 15, -90), box('planter', 0, 18, 16, 1)] });

  add({ name: '이면도로', sub: '평행주차 입문', theme: 'street', play: [14, 21], par: 40, start: [7.3, 17.6, -90], slot: slot(10.25, 10.6, 2.2, 6.9, -90, true),
    tip: '앞차 옆까지 간 뒤, 핸들을 꺾어 후진하고 반대로 풀어 주세요.', road: [2.2, 11.4], mid: 5.9,
    obs: [box('curb', 0, 0, 2.2, 21), box('curb', 11.4, 0, 2.6, 21), car('sedan', 10.35, 4.7, -90), car('suv', 10.35, 16.6, -90), car('taxi', 3.35, 5.2, 90)] });

  add({ name: '지하 2층 끝 칸', sub: '기둥 옆', theme: 'base', play: [16, 18], par: 45, start: [2.9, 9.2, 0], slot: slot(13.25, 3.1, 2.5, 5.1, -90),
    tip: '기둥과 벽 사이, 남들이 다 포기한 칸입니다.', label: 'B2',
    rows: [row(.4, .55, 2, 2.5, 5.1, 'd'), row(6.2, .55, 2, 2.5, 5.1, 'd'), row(12, .55, 1, 2.5, 5.1, 'd'), row(.4, 12, 2, 2.5, 5.1, 'u'), row(6.2, 12, 2, 2.5, 5.1, 'u'), row(12, 12, 1, 2.5, 5.1, 'u')],
    obs: [box('wall', 0, 0, 16, .4), box('wall', 0, 0, .3, 18), box('wall', 14.6, 0, 1.4, 18), box('wall', 0, 17.4, 16, .6), box('pillar', 5.4, 4.2, .8, .8), box('pillar', 11.2, 4.2, .8, .8), box('pillar', 5.4, 12.5, .8, .8), box('pillar', 11.2, 12.5, .8, .8),
      car('sedan', 4.15, 3.1, 90), car('suv', 7.45, 3.1, -90), car('sedan', 9.95, 3, 90), car('sedan', 1.65, 14.5, -90), car('van', 7.45, 14.7, -90), car('sedan', 9.95, 14.5, 90), car('suv', 13.25, 14.5, -90)] });

  add({ name: '빌라 골목', sub: '좁은 평행주차', theme: 'alley', play: [12, 21], par: 50, start: [5.2, 18, -90], slot: slot(7.95, 10.55, 2.2, 6, -90),
    tip: '전봇대와 고무대야가 앞코를 노립니다. 나눠서 넣어도 됩니다.', road: [2.95, 9.1],
    obs: [box('wall', 0, 0, 2.95, 21), box('wall', 9.1, 0, 2.9, 21), car('sedan', 8.08, 5.15, -90), car('truck', 8.1, 16.2, -90), dot('pole', 3.2, 7.9, .2), dot('tub', 3.5, 13.4, .38)] });

  add({ name: '이중주차 지옥', sub: '밀고 넣기', theme: 'base2', play: [16, 19.6], par: 60, start: [2.9, 11.2, 0], slot: slot(8, 3.1, 2.5, 5.1, -90),
    tip: '가로막은 차는 중립입니다. 차를 누르거나 Q, E로 밀어내세요.', label: 'B3',
    rows: [row(1.75, .55, 5, 2.5, 5.1, 'd'), row(1.75, 14.1, 5, 2.5, 5.1, 'u')],
    obs: [box('wall', 0, 0, 16, .4), box('wall', 0, 19.2, 16, .4), car('sedan', 3, 3.1, 90), car('suv', 5.5, 3.1, -90), car('sedan', 10.5, 3.1, -90), car('suv', 13, 3.1, 90),
      car('sedan', 2.8, 6.95, 0, { locked: true }), car('sedan', 8, 6.95, 0, { neutral: true, col: '#e9e6dc' }),
      car('suv', 3, 16.6, -90), car('sedan', 5.5, 16.6, 90), car('van', 8, 16.8, -90), car('sedan', 10.5, 16.6, -90), car('kei', 13, 16.3, -90)] });

  add({ name: '비 오는 밤', sub: '배달 피하기', theme: 'night', play: [14, 21], par: 55, rain: true, start: [6.3, 18, -90], slot: slot(3.65, 10.5, 2.2, 6.3, -90, true),
    tip: '빗길이라 미끄러집니다. 오른쪽 배달 오토바이도 보세요.', road: [2.4, 10.8],
    obs: [box('curb', 0, 0, 2.4, 21), box('curb', 10.8, 0, 3.2, 21), car('sedan', 3.55, 4.95, -90), car('taxi', 3.55, 16.1, -90), dot('cone', 10.4, 6, .22)],
    movers: [{ kind: 'moped', type: 'moped', x0: 9.3, l: 1.9, w: .75, vy: -1, speed: 4.2, delay: 3, every: 4.5 }] });

  add({ name: '주차타워', sub: '칼각 진입', theme: 'tower', play: [16, 18], par: 45, start: [2.7, 11.3, 0], slot: slot(8, 3.8, 2.14, 5, -90),
    tip: '양옆 여유 32cm. 멀리서부터 각을 잡고 들어가세요.',
    obs: [box('wall', 0, 0, 6.8, 7), box('wall', 9.2, 0, 6.8, 7), box('wall', 6.8, 0, 2.4, 1), box('curb', 0, 13.8, 16, 4.2), dot('cone', 13.9, 7.6, .22), dot('cone', 14.7, 7.6, .22)] });

  add({ name: '경사 골목', sub: '보스전', theme: 'slope', play: [12, 21], par: 60, limit: 110, slope: 1.05, start: [5.1, 17.8, -90], slot: slot(7.95, 10.4, 2.2, 6, -90),
    tip: '페달을 놓으면 뒤로 밀립니다. 칸에 넣고 브레이크를 꾹 밟으세요.', road: [2.65, 9.1],
    obs: [box('wall', 0, 0, 2.65, 21), box('wall', 9.1, 0, 2.9, 21), car('supercar', 8.05, 5.05, -90, { col: '#22252b' }), car('truck', 8.1, 16.05, -90), dot('pole', 2.9, 8.6, .2), dot('tub', 3.15, 14.6, .38)] });

  PM.TITLE = { name: '표지', theme: 'title', play: [11, 24], road: [.7, 10.35], start: [6.5, 18.6, -90], slot: slot(9.2, 8.6, 2.1, 6.9, -90, true),
    obs: [box('curb', 0, 0, .7, 24), box('curb', 10.35, 0, .65, 24), car('suv', 9.25, 2.75, -90, { col: '#f1f1ec' }), car('sedan', 9.25, 14.4, -90, { col: '#2b2f35' }), car('van', 9.25, 19.8, -90, { col: '#d9dcdc' })] };

  // 무한 모드: 레벨이 오를수록 칸이 짧아지고 통로가 좁아진다
  PM.gen = function (lv, rnd) {
    const k = Math.min(1, lv / 14), L = (a, b) => a + (b - a) * k, R = (a, b) => a + (b - a) * rnd(), pick = a => a[Math.floor(rnd() * a.length)];
    const types = ['sedan', 'suv', 'sedan', 'kei', 'taxi', 'van', 'sedan'];
    const mir = rnd() < .5;
    let st;
    if (rnd() < .5) {
      const theme = pick(lv < 3 ? ['street'] : ['street', 'alley', 'night']), W = theme === 'alley' ? L(6.9, 6.35) : L(8.6, 7.35);
      const r0 = (14 - W) / 2, r1 = r0 + W, gapL = L(7.2, 6.3), cx = r1 - 1.06, cy = 10.5, t1 = pick(['sedan', 'suv', 'taxi']), t2 = pick(['sedan', 'truck', 'suv']);
      const k1 = theme === 'alley' ? 'wall' : 'curb';
      st = { theme, play: [14, 21], road: [r0, r1], start: [r1 - 1.06 - 2.6, 17.9, -90], slot: slot(r1 - 1.14, cy, 2.2, gapL - .1, -90),
        obs: [box(k1, 0, 0, r0, 21), box(k1, r1, 0, 14 - r1, 21), car(t1, cx, cy - gapL / 2 - SIZE[t1][0] / 2, -90), car(t2, cx, cy + gapL / 2 + SIZE[t2][0] / 2, -90)] };
      if (rnd() < k * .8) st.obs.push(dot(theme === 'alley' ? 'pole' : 'cone', r0 + .28, R(3, 5.5), .2));
      if (theme === 'night') st.rain = true;
    } else {
      const theme = pick(lv < 3 ? ['mart', 'apt'] : ['mart', 'apt', 'base']), w = L(2.6, 2.36), ais = L(7, 6.1), x0 = 8 - w * 2.5, top = rnd() < .5, n = 1 + Math.floor(rnd() * 3);
      const y1 = .6, y2 = y1 + 5.1 + ais, H = y2 + 5.7, obs = [box(theme === 'base' ? 'wall' : 'planter', 0, 0, 16, .5), box(theme === 'base' ? 'wall' : 'planter', 0, H - .5, 16, .5)];
      const face = lv > 3 && rnd() < .4;
      for (let i = 0; i < 5; i++) for (const up of [true, false]) {
        if (up === top && i === n) continue;
        const near = up === top && Math.abs(i - n) === 1;
        if (!near && rnd() < .16) continue;
        const t = pick(types), off = near ? 0 : R(-.12, .12);
        obs.push(car(t, x0 + w * (i + .5) + off, (up ? y1 + 2.55 : y2 + 2.55), (rnd() < .5 ? 90 : -90) + R(-1, 1)));
      }
      st = { theme, play: [16, H], label: 'B' + (1 + Math.floor(rnd() * 5)), rows: [row(x0, y1, 5, w, 5.1, 'd'), row(x0, y2, 5, w, 5.1, 'u')], start: [2.7, y1 + 5.1 + ais / 2 + (top ? .8 : -.8), 0], slot: slot(x0 + w * (n + .5), top ? y1 + 2.55 : y2 + 2.55, w, 5.1, top ? 90 : -90, face), obs };
    }
    if (mir) {
      const W = st.play[0], f = o => { o.x = W - o.x; o.a = Math.PI - o.a; };
      st.obs.forEach(f); f(st.slot); st.start = [W - st.start[0], st.start[1], 180 - st.start[2]];
      if (st.road) st.road = [W - st.road[1], W - st.road[0]];
      if (st.rows) st.rows.forEach(r => { r.x = W - r.x - r.n * r.w; });
    }
    st.name = '무한 골목'; st.sub = (lv + 1) + '번째 칸'; st.endless = true; st.tip = '';
    return st;
  };
  PM.mulberry = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  PM.SIZE = SIZE;
})(typeof window !== 'undefined' ? window : globalThis);
