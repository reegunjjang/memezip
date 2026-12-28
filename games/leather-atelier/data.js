'use strict';
/* 주문 열 가지와 가죽 본(패턴) 도형. 좌표 단위는 작업대 위 눈금 1칸 = 40 */
const DS = 4;
const Geo = (() => {
  function parse(d) {
    const t = d.match(/[MLCQZ]|-?\d+(?:\.\d+)?/g), out = []; let i = 0, x = 0, y = 0, cmd = '';
    const num = () => +t[i++];
    while (i < t.length) {
      if (/[MLCQZ]/.test(t[i])) cmd = t[i++];
      if (cmd === 'Z') break;
      if (cmd === 'M') { x = num(); y = num(); out.push([x, y]); cmd = 'L'; }
      else if (cmd === 'L') { x = num(); y = num(); out.push([x, y]); }
      else {
        const c = cmd === 'Q' ? [num(), num(), num(), num()] : [num(), num(), num(), num(), num(), num()], x0 = x, y0 = y;
        for (let k = 1; k <= 24; k++) {
          const u = k / 24, v = 1 - u;
          if (cmd === 'Q') out.push([v * v * x0 + 2 * v * u * c[0] + u * u * c[2], v * v * y0 + 2 * v * u * c[1] + u * u * c[3]]);
          else out.push([v * v * v * x0 + 3 * v * v * u * c[0] + 3 * v * u * u * c[2] + u * u * u * c[4], v * v * v * y0 + 3 * v * v * u * c[1] + 3 * v * u * u * c[3] + u * u * u * c[5]]);
        }
        x = c[c.length - 2]; y = c[c.length - 1];
      }
    }
    return out;
  }
  /* 같은 간격으로 다시 찍기 */
  function resample(pts, ds, closed) {
    const p = pts.filter((q, i) => !i || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > 1e-3).slice();
    if (closed && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) > 1e-3) p.push(p[0]);
    let L = 0; const acc = [0]; for (let i = 1; i < p.length; i++) acc.push(L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const N = Math.max(2, Math.round(L / ds)), out = []; let j = 0;
    for (let i = 0; i < (closed ? N : N + 1); i++) { const s = L * i / N; while (j < p.length - 2 && acc[j + 1] < s) j++; const f = (s - acc[j]) / (acc[j + 1] - acc[j]); out.push([p[j][0] + (p[j + 1][0] - p[j][0]) * f, p[j][1] + (p[j + 1][1] - p[j][1]) * f]); }
    return { p: out, L, N: out.length };
  }
  function smooth(p, n) { for (let k = 0; k < n; k++) p = p.map((q, i) => !i || i === p.length - 1 ? q : [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4]); return p; }
  function outline(d) {
    const r = resample(parse(d), DS, true), N = r.N, t = [], n = [];
    for (let i = 0; i < N; i++) { const a = r.p[(i - 2 + N) % N], b = r.p[(i + 2) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; t.push([(b[0] - a[0]) / l, (b[1] - a[1]) / l]); n.push([t[i][1], -t[i][0]]); }
    const xs = r.p.map(q => q[0]), ys = r.p.map(q => q[1]);
    return { p: r.p, t, n, N, L: r.L, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  }
  /* 바느질 선: 외곽에서 안쪽으로 inset 만큼 들어간 선의 from~to 구간 */
  function seam(o, inset, from, to, sm = 6) {
    const a = Math.round(o.N * from), b = Math.round(o.N * to), q = [];
    for (let i = a; i <= b; i++) { const k = ((i % o.N) + o.N) % o.N; q.push([o.p[k][0] - o.n[k][0] * inset, o.p[k][1] - o.n[k][1] * inset]); }
    const r = resample(smooth(q, sm), 2, false), at = s => { const f = Math.max(0, Math.min(r.N - 1.001, s / r.L * (r.N - 1))), i = f | 0, u = f - i; return [r.p[i][0] + (r.p[i + 1][0] - r.p[i][0]) * u, r.p[i][1] + (r.p[i + 1][1] - r.p[i][1]) * u]; };
    const dir = s => { const a1 = at(s - 5), b1 = at(s + 5), l = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]) || 1; return [(b1[0] - a1[0]) / l, (b1[1] - a1[1]) / l]; };
    const turn = (s, e) => { let sum = 0, h = null; for (let u = s; u <= Math.min(e, r.L); u += 8) { const d = dir(u), k = Math.atan2(d[1], d[0]); if (h !== null) { let v = k - h; v = Math.atan2(Math.sin(v), Math.cos(v)); sum += Math.abs(v); } h = k; } return sum; };
    return { p: r.p, L: r.L, at, dir, turn };
  }
  return { outline, seam };
})();

/* 구름 지갑의 물결 밑단 */
const scallop = (() => { let s = 'M 176 -120 Q 196 -120 196 -100 L 196 84 C 196 108 180 122 160 122'; for (let i = 0; i < 4; i++) { const x = 160 - i * 80; s += ` C ${x - 14} 122 ${x - 22} 104 ${x - 40} 104 C ${x - 58} 104 ${x - 66} 122 ${x - 80} 122`; } return s + ' C -180 122 -196 108 -196 84 L -196 -100 Q -196 -120 -176 -120 Z'; })();

const SHAPES = {
  drop: { d: 'M -34 -150 Q -34 -170 0 -170 Q 34 -170 34 -150 C 34 -90 100 -60 100 30 C 100 90 55 130 0 130 C -55 130 -100 90 -100 30 C -100 -60 -34 -90 -34 -150 Z', seam: [16, 0.27, 0.84], hw: 'ring', ring: [0, -150], kind: '키링' },
  card: { d: 'M 164 -125 Q 190 -125 190 -99 L 190 99 Q 190 125 164 125 L -164 125 Q -190 125 -190 99 L -190 -99 Q -190 -125 -164 -125 Z', seam: [17, 0.035, 0.68], hw: 'cards', kind: '카드지갑' },
  fish: { d: 'M 172 0 C 180 25 200 50 190 80 C 165 85 140 60 120 40 C 95 60 60 88 10 95 C -70 105 -150 70 -170 0 C -150 -70 -70 -105 10 -95 C 60 -88 95 -60 120 -40 C 140 -60 165 -85 190 -80 C 200 -50 180 -25 172 0 Z', seam: [15, 0.2, 0.8], hw: 'ring', ring: [-138, 0], kind: '키링' },
  belt: { d: 'M -304 -44 L 236 -44 C 280 -44 306 -22 322 0 C 306 22 280 44 236 44 L -304 44 Q -320 44 -320 28 L -320 -28 Q -320 -44 -304 -44 Z', seam: [14, 0.215, 0.71], hw: 'buckle', kind: '벨트', thick: 1 },
  wave: { d: 'M 172 -40 L 172 104 Q 172 130 146 130 L -146 130 Q -172 130 -172 104 L -172 -104 Q -172 -130 -146 -130 C -60 -130 -50 -44 50 -60 C 110 -70 172 -92 172 -40 Z', seam: [16, 0.02, 0.66], hw: 'cards', kind: '카드지갑' },
  round: { d: 'M 126 -120 Q 150 -120 155 -98 C 165 -40 186 40 175 90 Q 166 138 116 138 L -116 138 Q -166 138 -175 90 C -186 40 -165 -40 -155 -98 Q -150 -120 -126 -120 Z', seam: [17, 0.05, 0.73], hw: 'bag', kind: '미니백' },
  rodeo: { d: 'M -300 -46 C -244 -46 -230 -25 -180 -25 C -130 -25 -116 -52 -60 -52 C -4 -52 10 -25 60 -25 C 110 -25 124 -50 180 -48 C 240 -46 290 -30 314 0 C 290 30 240 46 180 48 C 124 50 110 25 60 25 C 10 25 -4 52 -60 52 C -116 52 -130 25 -180 25 C -230 25 -244 46 -300 46 Q -318 46 -318 28 L -318 -28 Q -318 -46 -300 -46 Z', seam: [13, 0.2, 0.735], hw: 'buckle', kind: '벨트', thick: 1 },
  cat: { d: 'M 0 -82 C 30 -82 50 -78 66 -70 C 84 -102 104 -126 118 -122 C 134 -116 138 -70 134 -20 C 142 20 132 60 102 90 C 72 116 35 122 0 122 C -35 122 -72 116 -102 90 C -132 60 -142 20 -134 -20 C -138 -70 -134 -116 -118 -122 C -104 -126 -84 -102 -66 -70 C -50 -78 -30 -82 0 -82 Z', seam: [15, 0.245, 0.755], hw: 'ring', ring: [0, -62], kind: '키링' },
  cloud: { d: scallop, seam: [26, 0.035, 0.695, 10], hw: 'cards', kind: '카드지갑' },
  saddle: { d: 'M 132 -140 Q 160 -140 166 -114 C 174 -70 150 -36 168 12 C 184 52 208 82 192 122 Q 180 152 138 150 C 84 148 50 126 0 126 C -50 126 -84 148 -138 150 Q -180 152 -192 122 C -208 82 -184 52 -168 12 C -150 -36 -174 -70 -166 -114 Q -160 -140 -132 -140 Z', seam: [17, 0.05, 0.765], hw: 'bag', kind: '미니백' },
};
for (const s of Object.values(SHAPES)) { s.o = Geo.outline(s.d); s.s = Geo.seam(s.o, ...s.seam); }

/* 가죽 염색: 겉면, 실, 단면 물감 */
const DYES = {
  tan: ['#cb8b4c', '#fbf6ea', '#6d3a1b'], cobalt: ['#2f56b4', '#ffd24a', '#152a63'], bean: ['#dd9a3c', '#7a3416', '#8a4a1c'], cocoa: ['#4a3024', '#f3e3c4', '#1d120d'],
  rose: ['#dc7890', '#8e1f3c', '#a53a58'], wine: ['#8e2433', '#f6e6cf', '#3d0c15'], rodeo: ['#bd6a35', '#a4ecdf', '#5b2a10'], soot: ['#40444d', '#ff8a4a', '#16181d'], sky: ['#83b7d6', '#1f3f73', '#3a6f96'], gold: ['#dba52a', '#2c2114', '#7d4d0c'],
};
/* bw: 실 당김 허용 폭, beat: 망치 박자(초), jit: 치즐이 놓이는 어긋남, pitch: 땀 간격 */
const JOBS = [
  { id: 1, shape: 'drop', dye: 'tan', title: '물방울 키링', who: '세탁소 사장님', ask: '열쇠를 하루에 세 번 잃어버려요. 눈에 띄게만 해 주세요.', ok: '이제 하루에 한 번만 잃어버리겠네요.', bad: '이건 열쇠보다 먼저 잃어버릴 것 같아요.', pitch: 30, bw: 0.18, beat: 0.52, jit: 9 },
  { id: 2, shape: 'card', dye: 'cobalt', title: '네모 카드지갑', who: '첫 출근 앞둔 막내', ask: '첫 월급 전에 지갑부터 삽니다. 넣을 건 교통카드 한 장이에요.', ok: '카드 한 장인데 부자 된 기분이에요.', bad: '월급 받고 다시 올게요.', pitch: 32, bw: 0.17, beat: 0.5, jit: 11 },
  { id: 3, shape: 'fish', dye: 'bean', title: '붕어빵 키링', who: '붕어빵 노점 사장님', ask: '팥은 안 넣으셔도 됩니다. 꼬리는 바삭하게요.', ok: '손님이 자꾸 이걸 달라고 하세요.', bad: '이건 잉어빵인데요.', pitch: 26, bw: 0.16, beat: 0.48, jit: 12 },
  { id: 4, shape: 'belt', dye: 'cocoa', title: '통가죽 벨트', who: '떡볶이집 아저씨', ask: '구멍은 넉넉히 뚫어 주세요. 겨울이잖아요.', ok: '마지막 구멍까지 든든합니다.', bad: '당분간 고무줄 바지로 버틸게요.', pitch: 28, bw: 0.155, beat: 0.46, jit: 13 },
  { id: 5, shape: 'wave', dye: 'rose', title: '물결 카드지갑', who: '피아노 학원 원장님', ask: '윗선은 느린 악장처럼 흘러가게 해 주세요.', ok: '박자가 살아 있는 바느질이네요.', bad: '처음부터 다시 쳐 볼까요.', pitch: 26, bw: 0.145, beat: 0.45, jit: 14 },
  { id: 6, shape: 'round', dye: 'wine', title: '둥근 미니백', who: '골목 꽃집 사장님', ask: '전지가위랑 립밤만 들어가면 돼요. 가위가 좀 큽니다.', ok: '가위가 쏙 들어가요. 립밤은 손에 들게요.', bad: '가위만 들고 다닐게요.', pitch: 27, bw: 0.14, beat: 0.44, jit: 15 },
  { id: 7, shape: 'rodeo', dye: 'rodeo', title: '물결 벨트', who: '기타 교실 선생님', ask: '무대는 없지만 의상은 있어야 해서요.', ok: '이제 무대만 생기면 됩니다.', bad: '아직은 무대가 없어서 다행이에요.', pitch: 24, bw: 0.13, beat: 0.43, jit: 15 },
  { id: 8, shape: 'cat', dye: 'soot', title: '고양이 키링', who: '새벽반 집사', ask: '우리 애가 모델이에요. 참고로 실물이 더 잘생겼어요.', ok: '방금 이 키링한테 간식 줄 뻔했어요.', bad: '우리 애가 이걸 책상에서 밀었어요.', pitch: 16, bw: 0.12, beat: 0.41, jit: 13 },
  { id: 9, shape: 'cloud', dye: 'sky', title: '구름 카드지갑', who: '비행기 못 타는 여행 작가', ask: '구름 위를 걷는 기분만 사고 싶어요.', ok: '주머니에 하늘을 넣고 다니네요.', bad: '난기류가 심한데요.', pitch: 24, bw: 0.115, beat: 0.4, jit: 16 },
  { id: 10, shape: 'saddle', dye: 'gold', title: '안장 미니백', who: '환갑 선물 고르는 딸', ask: '엄마가 한 분이라 하나만 주문해요. 대신 제일 잘 만들어 주세요.', ok: '엄마가 어디서 샀냐고 세 번 물으셨어요.', bad: '엄마는 괜찮다고 하시는데, 표정이요.', pitch: 23, bw: 0.105, beat: 0.39, jit: 17 },
];
function ready(j) {
  const s = SHAPES[j.shape]; j.o = s.o; j.s = s.s; j.hw = s.hw; j.ring = s.ring; j.kind = s.kind; j.taps = s.thick ? 3 : 2; [j.skin, j.thread, j.edge] = DYES[j.dye];
  j.hard = j.hard || 1 + (j.id - 1) * 0.08; j.n = Math.round(j.s.L / j.pitch); j.time = Math.ceil((j.o.L / 62 + j.n * 2.6 + j.o.L / 95 + 34) * (j.rush || 1 - (j.id - 1) * 0.02) / 5) * 5; return j;
}
JOBS.forEach(ready);
const STEP = ['재단', '타공', '바느질', '마감'];
const WALK = [
  ['옆 가게 이모', '똑같은 걸로 하나 더요. 이번엔 제 거예요.'], ['배달 기사님', '비 와도 끄떡없는 걸로 부탁해요.'], ['반려견 산책 모임 회장', '회원 수만큼은 나중에 주문할게요.'], ['야간 경비 아저씨', '밤새 만지작거릴 거라 마감이 중요합니다.'],
  ['시험 끝난 고3', '저한테 주는 상이에요.'], ['부동산 사장님', '열쇠가 백 개쯤 됩니다.'], ['동네 이장님', '잔칫날 들고 갈 거예요.'], ['미용실 원장님', '가위보다 예쁘면 곤란해요.'], ['헬스장 관장님', '튼튼하면 됩니다. 저처럼요.'], ['중고 거래 이웃', '네고 되나요?'],
];
if (typeof module !== 'undefined') module.exports = { JOBS, SHAPES, DYES, ready };
