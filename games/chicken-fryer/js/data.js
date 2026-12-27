// 게임 데이터: 맛, 손님, 단계, 장비, 칭호
const FLAVORS = {
  f: { key: 'f', name: '후라이드', ch: '후', price: 8500, color: '#d98a24', ink: '#4a2408' },
  y: { key: 'y', name: '양념', ch: '양', price: 9500, color: '#cf2f1c', ink: '#fff4e0' },
  s: { key: 's', name: '간장', ch: '간', price: 9500, color: '#6b3512', ink: '#ffe6bd' },
};
const PRICE_MU = 500;
const PRICE_DRINK = 2000;

// pat: 참을성 배율
const PEOPLE = [
  { id: 'student', name: '학원 끝난 학생', pat: 1.0 },
  { id: 'uncle', name: '츄리닝 아저씨', pat: 1.05 },
  { id: 'rider', name: '배달 기사님', pat: 0.82 },
  { id: 'granny', name: '슈퍼 할머니', pat: 1.35 },
  { id: 'office', name: '야근 직장인', pat: 0.95 },
  { id: 'fan', name: '동네 응원단', pat: 0.88 },
];

/* 단계 설정
   time 영업 시간(초), gap 주문 간격, pat 기본 참을성, flavors 맛별 비중, half 반반 확률,
   mu [최소, 최대] 치킨무, drink 음료 확률, rush [[시각, 건수]], cool 식는 속도 배율,
   ease 튀김 여유 배율, stars 별 1~3개 매출 기준 */
const STAGES = [
  { id: 1, name: '개업 첫날', time: 75, gap: 11, pat: 56, flavors: { f: 1 }, half: 0, mu: [0, 0], drink: 0, rush: [], auto: true, ease: 1.35,
    who: ['student', 'uncle', 'granny'],
    intro: '생닭을 반죽에 넣고, 초벌하고, 한 김 식혀서, 재벌합니다. 바삭함은 두 번 튀겨야 나옵니다.',
    tip: '고리가 초록색일 때 누르면 완벽한 튀김입니다.', stars: [80000, 150000, 210000] },
  { id: 2, name: '불 조절의 날', time: 80, gap: 10, pat: 54, flavors: { f: 1 }, half: 0, mu: [0, 0], drink: 0, rush: [[45, 2]], ease: 1.25,
    who: ['student', 'uncle', 'granny', 'office'], fresh: '가스불',
    intro: '온도 조절기가 고장 났습니다. 이제 불은 직접 켜고 끕니다.',
    tip: '바늘이 초록 구간에 있으면 제시간에 익습니다. 너무 뜨거우면 기름에 불이 붙습니다.', stars: [80000, 170000, 250000] },
  { id: 3, name: '양념파의 등장', time: 85, gap: 9.5, pat: 52, flavors: { f: 1, y: 1.1 }, half: 0.5, mu: [0, 0], drink: 0, rush: [[50, 2]], ease: 1.2,
    who: ['student', 'uncle', 'office', 'rider'], fresh: '양념',
    intro: '드디어 양념 솥을 열었습니다. 반반 주문은 한쪽에만 바르면 됩니다.',
    tip: '양념 버튼 한 번에 반 마리씩 발립니다. 통째로 양념이면 두 번입니다.', stars: [85000, 180000, 260000] },
  { id: 4, name: '무 많이 주세요', time: 90, gap: 9, pat: 56, flavors: { f: 1, y: 1 }, half: 0.55, mu: [0, 3], drink: 0.45, rush: [[35, 2], [62, 2]], ease: 1.15,
    who: ['student', 'uncle', 'office', 'rider', 'granny'], fresh: '치킨무와 음료',
    intro: '손님들이 치킨무를 셉니다. 정확히 셉니다.',
    tip: '무 세 개짜리 반반이 바로 전설의 반반무많이입니다. 보너스가 붙습니다.', stars: [95000, 185000, 290000] },
  { id: 5, name: '자정 야식 러시', time: 125, gap: 8.6, pat: 54, flavors: { f: 1, y: 1 }, half: 0.55, mu: [0, 3], drink: 0.4, rush: [], ease: 1.12,
    who: ['student', 'office', 'uncle', 'rider'], boss: { type: 'chat', name: '야식 단톡방', hp: 74, every: 16 },
    intro: '밤 12시, 단톡방 37명이 동시에 배가 고파졌습니다. 허기를 0으로 만들면 이깁니다.',
    tip: '초벌한 닭을 식힘망에 미리 쌓아 두면 몰려도 버팁니다.', stars: [120000, 200000, 255000] },
  { id: 6, name: '간장파의 역습', time: 95, gap: 8.4, pat: 52, flavors: { f: 1, y: 1, s: 1.2 }, half: 0.6, mu: [0, 2], drink: 0.4, rush: [[30, 2], [65, 3]], ease: 1.08,
    who: ['student', 'uncle', 'office', 'rider', 'granny'], fresh: '간장',
    intro: '마늘 간장이 추가됐습니다. 양념과 간장 사이에서 동네가 둘로 갈라집니다.',
    tip: '주문서와 딱 맞는 상자가 되면 주문서에 초록 테두리가 생깁니다.', stars: [105000, 200000, 340000] },
  { id: 7, name: '배달 콜 폭주', time: 100, gap: 7.6, pat: 52, flavors: { f: 1, y: 1, s: 1 }, half: 0.6, mu: [0, 3], drink: 0.45, rush: [[25, 2], [50, 3], [78, 2]], ease: 1.05,
    who: ['rider', 'rider', 'office', 'student'],
    intro: '기사님들이 헬멧도 안 벗고 기다립니다. 참을성이 짧습니다.',
    tip: '주문서 막대가 빨개진 손님부터 챙기세요.', stars: [105000, 195000, 340000] },
  { id: 8, name: '장마철 눅눅주의보', time: 100, gap: 7.8, pat: 52, flavors: { f: 1, y: 1, s: 1 }, half: 0.55, mu: [0, 3], drink: 0.35, rush: [[30, 3], [70, 3]], cool: 1.8, ease: 1.02, rain: true,
    who: ['uncle', 'granny', 'office', 'rider'],
    intro: '비가 옵니다. 기름은 빨리 식고, 비 오는 날의 치킨 주문은 늘어납니다.',
    tip: '불을 켜 두는 시간을 길게 잡으세요.', stars: [95000, 185000, 330000] },
  { id: 9, name: '동창회 단체 주문', time: 105, gap: 8.6, pat: 56, flavors: { f: 1, y: 1.1, s: 1 }, half: 0.65, mu: [1, 3], drink: 0.6, rush: [[12, 3], [42, 3], [72, 4]], ease: 1,
    who: ['uncle', 'uncle', 'office', 'granny'],
    intro: '20년 만의 동창회입니다. 한꺼번에 와서 각자 다른 맛을 시킵니다.',
    tip: '단체가 오기 전에 식힘망 세 칸을 채워 두세요.', stars: [110000, 215000, 370000] },
  { id: 10, name: '축구 경기 대폭발', time: 140, gap: 7.8, pat: 50, flavors: { f: 1, y: 1.1, s: 1 }, half: 0.65, mu: [0, 3], drink: 0.5, rush: [], ease: 1,
    who: ['fan', 'fan', 'fan', 'rider', 'uncle'], boss: { type: 'match', name: '동네 응원단', hp: 125, every: 13 },
    intro: '우리 동네 FC와 옆 동네 유나이티드의 결승전. 골이 터질 때마다 주문도 터집니다.',
    tip: '골이면 주문 폭탄, 함성이면 기름 온도 급상승, 판독이면 주문이 바뀝니다.', stars: [160000, 300000, 375000] },
];

const ENDLESS = { id: 0, name: '무한 영업', time: Infinity, gap: 9.5, pat: 48, flavors: { f: 1, y: 1.1, s: 1 }, half: 0.6, mu: [0, 3], drink: 0.45, rush: [], ease: 1.1, endless: true,
  who: ['student', 'uncle', 'rider', 'granny', 'office', 'fan'],
  intro: '문 닫는 시간이 없습니다. 평판이 다 떨어질 때까지 튀깁니다.',
  tip: '10마리를 내보낼 때마다 평판이 하나 돌아옵니다.' };
const ENDLESS_UNLOCK = 5; // 이 단계를 깨면 무한 영업이 열린다

// 별을 모으면 자동으로 들어오는 장비
const GEAR = [
  { need: 5, id: 'bowl', name: '반죽통 하나 더', desc: '반죽을 두 마리씩' },
  { need: 11, id: 'basket', name: '바스켓 추가', desc: '솥마다 세 칸' },
  { need: 17, id: 'box', name: '포장대 확장', desc: '상자 세 칸' },
  { need: 23, id: 'pot', name: '두꺼운 무쇠솥', desc: '온도가 천천히 변함' },
  { need: 30, id: 'gold', name: '황금 튀김옷', desc: '매출 10% 추가' },
];

const RANKS = [
  { need: 0, name: '닭집 막내' },
  { need: 8, name: '튀김 조수' },
  { need: 16, name: '반반 장인' },
  { need: 24, name: '동네 치킨 명장' },
  { need: 30, name: '전설의 치킨 명장' },
];
const rankOf = (stars) => RANKS.filter((r) => stars >= r.need).pop();
const gearOf = (stars) => {
  const g = {};
  GEAR.forEach((x) => { if (stars >= x.need) g[x.id] = true; });
  return g;
};
const won = (n) => Math.round(n).toLocaleString('ko-KR');

if (typeof module !== 'undefined') module.exports = { FLAVORS, PRICE_MU, PRICE_DRINK, PEOPLE, STAGES, ENDLESS, ENDLESS_UNLOCK, GEAR, RANKS, rankOf, gearOf, won };
