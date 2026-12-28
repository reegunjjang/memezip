/* 동네 한의원: 약재, 손님, 스테이지 데이터 */
(function () {
  'use strict';

  // pw: 한 조각 무게(g), n: 처방 조각 수 범위, rate: 초당 떨어지는 조각 수
  const HERBS = {
    gamcho:   { ko: '감초',   han: '甘草',   pw: 0.5, n: [10, 18], rate: 9 },
    danggwi:  { ko: '당귀',   han: '當歸',   pw: 0.5, n: [10, 18], rate: 9 },
    hwanggi:  { ko: '황기',   han: '黃芪',   pw: 0.5, n: [12, 20], rate: 10 },
    gyepi:    { ko: '계피',   han: '桂皮',   pw: 1,   n: [7, 12],  rate: 6 },
    saenggang:{ ko: '생강',   han: '生薑',   pw: 1,   n: [7, 12],  rate: 6 },
    daechu:   { ko: '대추',   han: '大棗',   pw: 1,   n: [6, 11],  rate: 6 },
    insam:    { ko: '인삼',   han: '人蔘',   pw: 1,   n: [6, 10],  rate: 5 },
    jinpi:    { ko: '진피',   han: '陳皮',   pw: 0.5, n: [10, 18], rate: 10 },
    jakyak:   { ko: '작약',   han: '芍藥',   pw: 0.5, n: [10, 18], rate: 9 },
    cheongung:{ ko: '천궁',   han: '川芎',   pw: 0.5, n: [10, 16], rate: 8 },
    omija:    { ko: '오미자', han: '五味子', pw: 0.2, n: [15, 25], rate: 14 },
    gugija:   { ko: '구기자', han: '枸杞子', pw: 0.2, n: [15, 25], rate: 14 }
  };
  const HERB_IDS = Object.keys(HERBS);

  const CASES = [
    { tang: '월요탕',     say: '일요일 저녁만 되면 한숨이 나와요.' },
    { tang: '꿀잠탕',     say: '눈 감으면 낮에 한 말실수가 떠올라요.' },
    { tang: '목펴탕',     say: '목이 휴대폰 쪽으로 휘었어요.' },
    { tang: '야식후회탕', say: '어젯밤 족발이 아직 여기 있어요.' },
    { tang: '회식회복탕', say: '1차만 한다더니 4차까지 갔어요.' },
    { tang: '명절탕',     say: '언제 결혼하냐고 스무 번 들었어요.' },
    { tang: '만원전철탕', say: '출근만 했는데 몸은 이미 퇴근했어요.' },
    { tang: '벼락치기탕', say: '공부는 안 했는데 머리는 아파요.' },
    { tang: '육아탕',     say: '애가 잘 때 제일 예뻐요. 안 자요.' },
    { tang: '등산탕',     say: '뒷산이라더니 세 시간을 걸었어요.' },
    { tang: '환절기탕',   say: '아침엔 패딩, 낮엔 반팔, 저는 콧물이요.' },
    { tang: '단톡탕',     say: '알림이 300개인데 다 제 얘기 같아요.' },
    { tang: '작심탕',     say: '헬스장 끊고 사흘째 앓고 있어요.' },
    { tang: '김장탕',     say: '배추는 백 포기, 허리는 한 개예요.' },
    { tang: '이사탕',     say: '포장이사인데 제가 다 날랐어요.' },
    { tang: '카페인탕',   say: '커피를 다섯 잔 마셨더니 심장이 뛰어요.' }
  ];

  const PEOPLE = [
    { who: '옆집 할머니',   hair: 'perm',  hc: '#d9d6d0', skin: '#f0c6a2', top: '#b0406a', extra: 'glasses' },
    { who: '재수생',       hair: 'bowl',  hc: '#2a2424', skin: '#f3cfae', top: '#5c6670', extra: 'hood' },
    { who: '배달 기사님',   hair: 'helmet',hc: '#e0ab3e', skin: '#e2ae84', top: '#2f5d8a', extra: 'vest' },
    { who: '새내기 엄마',   hair: 'bun',   hc: '#4a2c20', skin: '#f5d3b6', top: '#e58a5a', extra: 'tired' },
    { who: '등산객',       hair: 'hat',   hc: '#c4301c', skin: '#dca57c', top: '#1f7a63', extra: 'mustache' },
    { who: '통장님',       hair: 'bald',  hc: '#8b8680', skin: '#e9bb95', top: '#3b4a6b', extra: 'glasses' },
    { who: '옆 건물 대리님', hair: 'side',  hc: '#231d1b', skin: '#efc49c', top: '#f4f4f0', extra: 'tie' },
    { who: '분식집 사장님', hair: 'scarf', hc: '#c4301c', skin: '#eab98f', top: '#d8d2c4', extra: 'apron' },
    { who: '대학원생',     hair: 'long',  hc: '#322520', skin: '#f3cfae', top: '#6f7f4f', extra: 'tired' }
  ];

  const LINES = {
    great: ['한 입 먹었는데 벌써 어깨가 펴졌어요.', '원장님, 손에 저울 달렸어요?', '이 집이네. 단톡방에 올릴게요.', '쓴데 왜 또 먹고 싶죠?'],
    good:  ['음, 몸에 좋은 맛이네요.', '사탕도 하나 주시면 안 돼요?', '쓰다. 믿음이 가는 쓴맛이에요.', '엄마가 좋아하겠어요.'],
    soso:  ['이거... 누룽지 향인가요?', '양이 좀 들쭉날쭉한데요.', '일단 믿고 먹어 볼게요.'],
    bad:   ['한강 물에 대추 띄운 맛인데요.', '숯을 마시는 기분이에요.', '저 그냥 자고 일어날게요.'],
    late:  ['버스 와서 먼저 갈게요.', '기다리다 다 나았어요. 안녕히 계세요.'],
    burnt: ['원장님, 소방서 부를까요?', '약탕기가 저보다 아파 보여요.']
  };

  // c 손님 수, t 손님당 시간, h 약재 수, d 서랍 수, num 무게 숫자 표시, han 한자 라벨
  // zone 온도 구간 폭, ph 불 단계 수, drift 온도 흔들림, gust 돌발, p 봉지 수, line 기준선, flow 붓는 속도
  const STAGES = [
    { name: '개원 첫날',       c: 2, t: 100, h: [2, 2], d: 6,  num: 1, han: 0, zone: 24, ph: 1, drift: 0, gust: 0, p: 3, line: 1, flow: 0.62, tip: '저울이 수평이 되면 담으세요.' },
    { name: '소문난 저울',     c: 2, t: 88,  h: [2, 3], d: 6,  num: 1, han: 0, zone: 22, ph: 1, drift: 3, gust: 0, p: 3, line: 1, flow: 0.66, tip: '약재마다 떨어지는 속도가 달라요.' },
    { name: '환절기 대기줄',   c: 3, t: 80,  h: [3, 3], d: 9,  num: 1, han: 0, zone: 20, ph: 2, drift: 3, gust: 0, p: 4, line: 1, flow: 0.7,  tip: '센불로 끓인 뒤 약불로 줄이세요.' },
    { name: '장날 아침',       c: 3, t: 74,  h: [3, 3], d: 9,  num: 1, han: 0, zone: 18, ph: 2, drift: 5, gust: 0, p: 4, line: 1, flow: 0.76, tip: '거품이 차오르면 뚜껑을 여세요.' },
    { name: '문틈 바람',       c: 3, t: 76,  h: [3, 4], d: 9,  num: 1, han: 0, zone: 18, ph: 2, drift: 5, gust: 1, p: 4, line: 1, flow: 0.8,  tip: '바람이 불면 불이 약해져요.' },
    { name: '한자 서랍',       c: 3, t: 78,  h: [4, 4], d: 9,  num: 1, han: 1, zone: 17, ph: 2, drift: 5, gust: 1, p: 4, line: 1, flow: 0.8,  tip: '서랍 이름이 한자로 바뀌었어요.' },
    { name: '명절 다음 날',    c: 3, t: 74,  h: [4, 4], d: 12, num: 1, han: 0, zone: 16, ph: 3, drift: 6, gust: 1, p: 5, line: 0, flow: 0.86, tip: '봉지 기준선이 사라졌어요.' },
    { name: '숫자 없는 저울',  c: 3, t: 72,  h: [4, 4], d: 12, num: 0, han: 0, zone: 15, ph: 3, drift: 6, gust: 1, p: 5, line: 0, flow: 0.9,  tip: '숫자 대신 바늘을 보세요.' },
    { name: '김장철 허리',     c: 4, t: 74,  h: [4, 5], d: 12, num: 0, han: 1, zone: 14, ph: 3, drift: 7, gust: 2, p: 5, line: 0, flow: 0.95, tip: '한자 서랍에 숫자 없는 저울이에요.' },
    { name: '명의의 하루',     c: 4, t: 74,  h: [5, 5], d: 12, num: 0, han: 1, zone: 13, ph: 3, drift: 8, gust: 2, p: 6, line: 0, flow: 1.0,  tip: '지금까지 배운 게 전부 나와요.' }
  ];

  const PHASES = {
    boil:   { name: '끓이기', mid: 74, fire: '센불' },
    simmer: { name: '달이기', mid: 50, fire: '약불' },
    finish: { name: '졸이기', mid: 66, fire: '중불' }
  };
  const PHASE_SETS = { 1: ['simmer'], 2: ['boil', 'simmer'], 3: ['boil', 'simmer', 'finish'] };

  const RANKS = [
    { min: 0,  name: '견습 원장',        line: '아직 서랍 위치를 외우는 중' },
    { min: 6,  name: '저울 좀 보는 원장', line: '조각 하나 차이를 눈으로 안다' },
    { min: 13, name: '불 조절의 달인',    line: '약탕기가 넘치는 일이 드물다' },
    { min: 21, name: '골목 명의',        line: '대기 손님이 분식집까지 줄을 선다' },
    { min: 28, name: '동네 명의',        line: '손만 대도 저울이 수평이 된다' }
  ];

  window.HC = { HERBS, HERB_IDS, CASES, PEOPLE, LINES, STAGES, PHASES, PHASE_SETS, RANKS };
})();
