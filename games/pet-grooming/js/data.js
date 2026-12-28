/* 손님(강아지)과 단계별 난이도 */
(function () {
  'use strict';
  const PG = (window.PG = window.PG || {});

  // 털색: [그늘, 기본, 밝은 부분]
  const C = {
    white: ['#c9d3da', '#f1f4f4', '#ffffff'],
    cream: ['#d9bf94', '#f3dfbd', '#fff3dc'],
    brown: ['#6d3d1c', '#a5642f', '#cb8b4e'],
    choco: ['#432214', '#74432a', '#9b6242'],
    steel: ['#2c3742', '#52616f', '#7d8d9b'],
    tan: ['#96562a', '#ce8a47', '#ecb473'],
    orange: ['#ad6321', '#e59a45', '#ffc67b'],
    ginger: ['#a24e1c', '#dd8039', '#f8aa62'],
    nurung: ['#a8752f', '#dcab5c', '#f6d08a'],
    mask: ['#352a26', '#5a4840', '#7b665b'],
    ash: ['#4d5a66', '#7f8e9b', '#a8b6c1'],
  };

  const inEll = (x, y, cx, cy, rx, ry) => {
    const a = (x - cx) / rx, b = (y - cy) / ry;
    return a * a + b * b < 1;
  };

  // hx, hy: 머리 중심 기준 좌표. part: 부위 이름
  const DOGS = [
    {
      id: 'kong', name: '콩이', breed: '말티즈', trait: '얌전한 손님', owner: '302호 할머니',
      ask: '숨만 쉬어도 예쁘게 해 주세요.',
      love: '아이고, 우리 콩이 선본다고 해도 믿겠네!', meh: '음… 왼쪽이 조금 심심하네요.',
      body: [78, 88], head: [84, 74], ear: ['drop', 60], tail: 'plume', len: { head: 21, body: 34, ear: 34, leg: 24, tail: 36, muzzle: 16 },
      colors: () => 'white', muzzleC: 'white', acc: ['bow', '#e8412f'], temp: 37,
    },
    {
      id: 'mandu', name: '만두', breed: '시츄', trait: '졸린 손님', owner: '편의점 야간 알바',
      ask: '만두처럼 동글동글, 속은 꽉 차게요.',
      love: '갓 찐 만두가 걸어 나오네요!', meh: '살짝 옆구리 터진 만두 같아요.',
      body: [84, 86], head: [90, 76], ear: ['drop', 56], tail: 'plume', len: { head: 20, body: 28, ear: 32, leg: 20, tail: 34, muzzle: 20 },
      colors: (p, x, y) => p === 'ear' || p === 'tail' ? 'brown' : p === 'head' ? (Math.abs(x) < 17 + (y > 0 ? y * 0.5 : 0) ? 'white' : 'brown') : p === 'body' && inEll(x, y, -46, -80, 44, 56) ? 'brown' : 'white',
      muzzleC: 'white', acc: ['bandana', '#2f6fd0'], temp: 38,
    },
    {
      id: 'choco', name: '초코', breed: '푸들', trait: '예민한 멋쟁이', owner: '필라테스 원장님',
      ask: '구름 같은데 각은 살아 있는 느낌으로요.',
      love: '이 각도, 이 볼륨! 바로 이거예요.', meh: '구름은 구름인데 먹구름이네요.',
      body: [70, 86], head: [76, 72], ear: ['drop', 50], tail: 'pom', curl: 1, crown: 1, len: { head: 17, body: 16, ear: 18, leg: 15, tail: 18, muzzle: 10, crown: 18 },
      colors: () => 'choco', muzzleC: 'choco', acc: ['bowtie', '#f6c12d'], temp: 37,
    },
    {
      id: 'kkami', name: '까미', breed: '요크셔테리어', trait: '목청 큰 손님', owner: '노래방 사장님',
      ask: '생머리로 찰랑찰랑, 앞은 보이게요.',
      love: '머릿결이 저보다 좋은데요?', meh: '찰랑보다는 출렁에 가깝네요.',
      body: [76, 84], head: [76, 68], ear: ['point', 44], tail: 'plume', topknot: 1, len: { head: 24, body: 42, ear: 18, leg: 26, tail: 32, muzzle: 24, topknot: 26 },
      colors: (p) => p === 'body' || p === 'tail' ? 'steel' : 'tan', muzzleC: 'tan', acc: ['bow', '#ef6aa0'], temp: 38,
    },
    {
      id: 'mungchi', name: '뭉치', breed: '포메라니안', trait: '털이 본체인 손님', owner: '세탁소 부부',
      ask: '크기는 줄이지 말고 엉킨 것만 빼 주세요.',
      love: '털 반, 뭉치 반. 완벽한 비율이에요!', meh: '뭉치가 아직 조금 뭉쳐 있네요.',
      body: [96, 92], head: [88, 74], ear: ['point', 32], tail: 'plume', puff: 1, len: { head: 28, body: 38, ear: 14, leg: 16, tail: 40, muzzle: 11 },
      colors: (p, x, y) => p === 'body' && inEll(x, y, 0, -104, 46, 66) ? 'cream' : p === 'leg' ? 'cream' : 'orange', muzzleC: 'cream', acc: ['bandana', '#e8412f'], temp: 37,
    },
    {
      id: 'som', name: '솜이', breed: '비숑', trait: '솜사탕 지망생', owner: '문방구 사장님',
      ask: '머리는 완전한 동그라미. 자로 잴 거예요.',
      love: '컴퍼스로 그린 줄 알았어요!', meh: '동그라미보단 감자에 가까워요.',
      body: [82, 88], head: [106, 94], ear: ['none', 0], tail: 'pom', curl: 1, len: { head: 19, body: 17, leg: 15, tail: 18, muzzle: 11 },
      colors: () => 'white', muzzleC: 'white', acc: ['bow', '#2f6fd0'], temp: 38,
    },
    {
      id: 'sikppang', name: '식빵', breed: '웰시코기', trait: '간식에 진심', owner: '빵집 막내',
      ask: '엉덩이는 갓 구운 식빵처럼 부탁해요.',
      love: '겉은 바삭, 속은 촉촉한 뒤태네요!', meh: '조금 탄 식빵인데 귀여우니까요.',
      body: [90, 78], head: [86, 72], ear: ['point', 62], tail: 'none', len: { head: 16, body: 23, ear: 12, leg: 13, tail: 10, muzzle: 11 },
      colors: (p, x, y) => p === 'head' ? (Math.abs(x) < 11 + Math.max(0, y) * 0.75 ? 'white' : 'ginger') : p === 'body' ? (Math.abs(x) < 42 - (y + 60) * 0.12 ? 'white' : 'ginger') : p === 'leg' ? 'white' : 'ginger',
      muzzleC: 'white', acc: ['bandana', '#f6c12d'], temp: 36, darkNail: 1,
    },
    {
      id: 'nurung', name: '누룽지', breed: '시고르자브종', trait: '발 만지면 비명', owner: '철물점 아저씨',
      ask: '뼈대 있는 집안이오. 어느 집인지는 모르오.',
      love: '허허, 시고르에서 제일 잘생겼구먼!', meh: '흙밭에 한 번 구르면 똑같아지겠구먼.',
      body: [80, 88], head: [84, 74], ear: ['half', 46], tail: 'curl', len: { head: 15, body: 21, ear: 12, leg: 13, tail: 24, muzzle: 10 },
      colors: (p, x, y) => p === 'body' && inEll(x, y, 0, -100, 40, 62) ? 'cream' : p === 'leg' && y > -30 ? 'cream' : 'nurung', muzzleC: 'mask', acc: ['bandana', '#e8412f'], temp: 36, darkNail: 1, touchy: 1.5,
    },
    {
      id: 'gureum', name: '구름', breed: '사모예드', trait: '웃으면서 털 뿜기', owner: '헬스장 관장님',
      ask: '빠진 털로 한 마리 더 만들 수 있나요?',
      love: '두 마리 맡긴 줄 알았어요. 최고예요!', meh: '집에 가서 청소기부터 돌릴게요.',
      body: [104, 100], head: [98, 80], ear: ['point', 36], tail: 'plume', puff: 1, len: { head: 27, body: 40, ear: 14, leg: 22, tail: 46, muzzle: 13 },
      colors: () => 'white', muzzleC: 'white', acc: ['bandana', '#2f6fd0'], temp: 36, darkNail: 1,
    },
    {
      id: 'daegeolle', name: '대걸레', breed: '올드 잉글리시 쉽독', trait: '앞이 안 보이는 손님', owner: '건물 청소반장님',
      ask: '3년째 눈을 못 봤어요. 있긴 있겠죠?',
      love: '눈이 있었어! 우리 애 눈이 있었다고!', meh: '눈은 하나쯤 찾은 것 같네요.',
      body: [100, 100], head: [96, 84], ear: ['drop', 58], tail: 'none', fringe: 1, puff: 0, len: { head: 32, body: 46, ear: 36, leg: 34, tail: 20, muzzle: 24, fringe: 46 },
      colors: (p, x, y) => p === 'ear' ? 'ash' : p === 'body' ? (y > -118 + x * 0.12 ? 'ash' : 'white') : p === 'head' && Math.abs(x) > 62 ? 'ash' : 'white',
      muzzleC: 'white', acc: ['bow', '#e8412f'], temp: 37, darkNail: 1,
    },
  ];

  const ALL = ['brush', 'shampoo', 'dry', 'nails'];
  // band: 적정 온도 폭, tap: 윗집 물 사용 횟수, heat: 드라이어 가열 속도, line: 안전선 표시
  const STAGES = [
    { steps: ['brush', 'nails'], knots: 4, hint: 1, nails: 3, speed: 0.33, line: 1, time: 45, imp: 0, tough: 1 },
    { steps: ['brush', 'shampoo', 'nails'], knots: 5, hint: 1, band: 8, tap: 0, nails: 3, speed: 0.37, line: 1, time: 58, imp: 0.1, tough: 1 },
    { steps: ALL, knots: 5, hint: 1, band: 7, tap: 0, heat: 23, nails: 4, speed: 0.41, line: 1, time: 76, imp: 0.15, tough: 1 },
    { steps: ALL, knots: 6, hint: 0, band: 6.5, tap: 1, heat: 25, nails: 4, speed: 0.44, line: 1, time: 72, imp: 0.2, tough: 1.05 },
    { steps: ALL, knots: 7, hint: 0, band: 6, tap: 1, heat: 27, nails: 4, speed: 0.48, line: 0, time: 74, imp: 0.25, tough: 1.1 },
    { steps: ALL, knots: 7, hint: 0, band: 5.6, tap: 1, drift: 1.2, heat: 29, nails: 4, speed: 0.52, line: 0, time: 76, imp: 0.3, tough: 1.15 },
    { steps: ALL, knots: 8, hint: 0, band: 5.2, tap: 2, drift: 1.4, heat: 31, nails: 4, speed: 0.47, line: 0, time: 74, imp: 0.35, tough: 1.2 },
    { steps: ALL, knots: 8, hint: 0, band: 4.8, tap: 2, drift: 1.7, heat: 33, nails: 6, speed: 0.51, line: 0, time: 80, imp: 0.4, tough: 1.25 },
    { steps: ALL, knots: 10, hint: 0, band: 4.5, tap: 2, drift: 2, heat: 35, nails: 6, speed: 0.56, line: 0, time: 88, imp: 0.45, tough: 1.3 },
    { steps: ALL, knots: 11, hint: 0, band: 4.2, tap: 3, drift: 2.3, heat: 37, nails: 8, speed: 0.61, line: 0, time: 92, imp: 0.5, tough: 1.35 },
  ].map((s, i) => Object.assign({ drift: 0, band: 8, tap: 0, heat: 23 }, s, { dog: DOGS[i] }));

  // 무한 예약: n번째 손님 (0부터)
  function endlessStage(n, rnd, prevId) {
    const lv = Math.min(9, 1 + n * 0.75);
    const base = STAGES[Math.floor(lv)];
    let dog;
    do dog = DOGS[Math.floor(rnd() * DOGS.length)]; while (dog.id === prevId);
    const steps = n % 4 === 3 ? ALL : ALL.filter((_, i) => i !== Math.floor(rnd() * 4) || n > 11);
    const est = steps.reduce((t, s) => t + { brush: 26, shampoo: 15, dry: 22, nails: 16 }[s], 0);
    return Object.assign({}, base, {
      dog, steps, hint: n < 2 ? 1 : 0, line: n < 3 ? 1 : 0,
      knots: Math.min(10, 4 + Math.floor(n / 2)),
      time: Math.round(est * Math.max(0.78, 1.15 - n * 0.025)),
    });
  }

  PG.COATS = C; PG.DOGS = DOGS; PG.STAGES = STAGES; PG.endlessStage = endlessStage;
  PG.STEP_NAME = { brush: '빗질', shampoo: '샴푸', dry: '드라이', nails: '발톱' };
  PG.rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
})();
