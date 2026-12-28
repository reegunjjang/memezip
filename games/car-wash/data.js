'use strict';
/* 손님, 차, 장비 */
const STEPS = [
  { id: 'rinse', name: '고압수', tool: '고압수', tip: '위에서 아래로 쏴 주세요. 한곳에 오래 쏘면 도장이 상해요.' },
  { id: 'brush', name: '거품 브러시', tool: '미트', tip: '화살표 결을 따라 왔다 갔다! 반대로 밀면 흠집.' },
  { id: 'dry', name: '스퀴지', tool: '스퀴지', tip: '한 방향으로 쭉 밀어요. 되돌아가거나 너무 빠르면 물자국이 남아요.' },
  { id: 'wax', name: '왁스 광택', tool: '왁스', tip: '얇게 펴 바르고, 뿌옇게 마르면 다시 문질러 광을 내세요.' },
];
/* mud: 진흙 두께, sap 송진, spot 물때, bug 벌레, bird 새똥, pollen 송홧가루, hot: 왁스가 빨리 굳음, dip: 미트 헹구기 */
const JOBS = [
  { id: 1, car: 'mini', color: '#d93a34', title: '초보의 첫 세차', who: '초보운전 새내기', face: 0, limit: 150, pay: 12000, mud: .55, dirt: {},
    say: '면허 따고 첫 세차예요. 살살 부탁드려요!', ok: '새 차 같아요! 사진 찍어서 자랑할래요.' },
  { id: 2, car: 'sedan', color: '#2459a8', title: '나무 밑 하룻밤', who: '출근길 과장님', face: 1, limit: 150, pay: 15000, mud: .4, dirt: { sap: 6, bird: 1 },
    say: '나무 그늘에 세웠더니 송진 범벅이네요. 9시 회의인데.', ok: '회의 10분 전! 차가 저보다 말끔하네요.' },
  { id: 3, car: 'suv', color: '#e2662a', title: '캠핑 다녀온 날', who: '캠핑 가족 아빠', face: 2, limit: 155, pay: 20000, mud: .85, dirt: { bug: 10, sap: 2 }, dip: 1,
    say: '계곡 길에서 진흙탕을 만났어요. 애들은 신났고요.', ok: '트렁크에서 모래만 안 나오면 완벽해요!' },
  { id: 4, car: 'truck', color: '#1f74c4', title: '새벽 배달 트럭', who: '새벽 배달 기사님', face: 3, limit: 160, pay: 26000, mud: .7, dirt: { bug: 8, spot: 6 }, dip: 1,
    say: '새벽 배송 끝나고 바로 왔어요. 두 시간 뒤에 또 나가요.', ok: '차가 깨끗하니 짐도 가벼운 느낌이네요.' },
  { id: 5, car: 'van', color: '#f5c21b', title: '도장 통학차', who: '태권도 관장님', face: 4, limit: 150, pay: 28000, mud: .7, dirt: { spot: 8, bird: 3 }, dip: 1,
    say: '하원 시간 전까지요! 애들이 창문에 손도장을 찍어 놨어요.', ok: '차렷! 세차장 사장님께 경례!' },
  { id: 6, car: 'sedan', color: '#23282f', title: '첫 인사 가는 길', who: '긴장한 예비 사위', face: 5, limit: 135, pay: 32000, mud: .5, dirt: { spot: 10, sap: 5 }, dip: 1, strict: 1.35,
    say: '오늘 처음 인사드리러 가요. 검은 차라 흠집이 잘 보여요.', ok: '제 얼굴까지 비쳐요. 떨리는 표정도 다 보이네요.' },
  { id: 7, car: 'mini', color: '#58b3cf', title: '송홧가루 습격', who: '꽃구경 할머니', face: 6, limit: 130, pay: 34000, mud: .45, pollen: 1, dirt: { bird: 4, sap: 5 }, dip: 1,
    say: '하늘색 차인데 노란 차가 돼 버렸어. 꽃구경 값이 비싸네.', ok: '아이고 고와라. 이제야 내 차 같네.' },
  { id: 8, car: 'suv', color: '#1f5d4c', title: '바닷가 뙤약볕', who: '바다낚시 삼촌', face: 7, limit: 145, pay: 40000, mud: .75, dirt: { spot: 16, bird: 4 }, dip: 1, hot: 1,
    say: '바닷물 튄 자국이 하얗게 말랐어. 볕이 뜨거우니 서둘러 줘.', ok: '물고기는 못 잡았는데 광은 제대로 잡았네!' },
  { id: 9, car: 'truck', color: '#c9352b', title: '배추밭 직송', who: '배추 도매 사장님', face: 8, limit: 155, pay: 46000, mud: 1.1, dirt: { bug: 10, bird: 5, spot: 6 }, dip: 1, hot: 1,
    say: '밭에서 바로 왔더니 배추보다 흙이 많아. 경매 시간 맞춰 줘!', ok: '경매장에서 배추보다 차를 먼저 보겠구먼.' },
  { id: 10, car: 'coupe', color: '#7c1f33', title: '서른 살 첫 차', who: '딸 결혼식 아버지', face: 9, limit: 130, pay: 60000, mud: .8, dirt: { sap: 7, spot: 10, bird: 3 }, dip: 1, hot: 1, strict: 1.35,
    say: '30년 탄 첫 차예요. 오늘 딸 결혼식에 태워 가려고요.', ok: '출고하던 날 그 빛이네요. 정말 고맙습니다.' },
];
const GEAR = [
  { id: 'gun', name: '와이드 노즐', step: 0, desc: '물줄기가 넓어져요' },
  { id: 'mitt', name: '양털 미트', step: 1, desc: '한 번에 더 넓게 닦아요' },
  { id: 'blade', name: '긴 스퀴지', step: 2, desc: '날이 길어져요' },
  { id: 'pad', name: '큰 광택 패드', step: 3, desc: '왁스가 넓게 발려요' },
];
const GEAR_COST = [15000, 40000, 90000], GEAR_UP = .09;
const RANKS = [[30, '전설의 광택 장인'], [24, '골목 1등 세차왕'], [16, '단골 많은 세차 사장'], [8, '손 빠른 세차 직원'], [0, '물 튀기는 세차 견습']];
/* 무한 모드 손님 */
const DROPINS = [
  ['퇴근길 단골', 1, '내일 비 온대도 오늘은 닦고 싶어요.'], ['장 보고 온 이모', 6, '얼음 녹기 전에만 끝내 줘.'], ['소개팅 가는 청년', 5, '조수석 쪽을 특히 반짝이게요!'],
  ['이사 온 이웃', 0, '여기 잘한다고 소문났던데요?'], ['등산 다녀온 부부', 7, '산길이 아직 덜 말랐더라고.'], ['장거리 출장 기사님', 3, '벌레가 앞유리에 단체로 왔어요.'],
  ['학원 셔틀 실장님', 4, '20분 뒤에 애들 태워야 해요.'], ['주말 농장 회장님', 8, '흙은 정직한데 차가 지저분해.'],
];
const LINEUP = { mini: ['#d93a34', '#58b3cf', '#f0b323', '#3f9b74'], sedan: ['#2459a8', '#23282f', '#8c1f2d', '#5d6b75'], suv: ['#e2662a', '#1f5d4c', '#31566f', '#a8482a'], truck: ['#1f74c4', '#c9352b', '#2d8a5f'], van: ['#f5c21b', '#3c8fb8', '#d65a35'], coupe: ['#7c1f33', '#1e4f6e', '#c78a1e'] };
function dropIn(n, rnd) {
  const pick = a => a[rnd() * a.length | 0], car = pick(Object.keys(LINEUP)), [who, face, say] = pick(DROPINS), h = Math.min(1, n / 14);
  const r = m => Math.round(rnd() * m * (.4 + h));
  return { id: 0, n: n + 1, car, color: pick(LINEUP[car]), title: `${n + 1}번째 차`, who, face, say, ok: '다음에 또 올게요!', limit: Math.max(84, 130 - n * 3), pay: 14000 + n * 2000,
    mud: .4 + h * .6 + rnd() * .15, pollen: rnd() < .18 ? 1 : 0, dirt: { sap: r(7), spot: r(14), bug: r(9), bird: r(4) }, dip: n > 0 ? 1 : 0, hot: n > 4 && rnd() < .4 ? 1 : 0, strict: 1 + h * .3 };
}
