'use strict';
/* 동네 목욕탕: 온탕 수온 & 매점 마스터 - 영업 데이터 */
const POOLS = {
  hot:  { name: '열탕', lo: 42, hi: 45, start: 44, min: 34, max: 52, drift: -0.26 },
  warm: { name: '온탕', lo: 38, hi: 41, start: 40, min: 30, max: 48, drift: -0.21 },
  cold: { name: '냉탕', lo: 15, hi: 19, start: 16, min: 9, max: 27, drift: 0.27 }
};
const POOL_KEYS = ['hot', 'warm', 'cold'];

const ITEMS = {
  milk: { name: '바나나 우유', price: 1700 },
  egg:  { name: '구운 계란', price: 1000 },
  sik:  { name: '식혜', price: 2000 }
};
const ITEM_KEYS = ['milk', 'egg', 'sik'];

const FEE = { pool: 3000, scrub: 5000, mop: 300 };

/* gap: 손님 간격(초) [시작, 끝] / puddle: 물웅덩이 간격(초) / goal: 별 1, 2, 3개 매출 */
const STAGES = [
  { name: '첫 물 받는 날', day: '월요일 아침', time: 60, pools: ['warm'], items: ['milk', 'egg'],
    gap: [5.2, 4.2], drift: 0.95, calm: 1.5, scrub: 0, beds: 0, puddle: 0, events: [],
    news: '온탕 물이 식으면 손님도 식습니다.',
    learn: [['valve', '온탕 숫자를 초록 칸 안에 두세요. 빨간 손잡이는 뜨거운 물, 파란 손잡이는 찬물입니다.'],
            ['shop', '손님이 떠올린 간식을 매점에서 누르면 바로 건네집니다. 비면 채우기를 누르세요.']] },
  { name: '열탕도 끓는다', day: '화요일 저녁', time: 65, pools: ['hot', 'warm'], items: ['milk', 'egg'],
    gap: [4.7, 3.7], drift: 1, calm: 1.4, scrub: 0, beds: 0, puddle: 0, events: [],
    news: '열탕은 42도에서 45도. 두 탕이 따로 식습니다.',
    learn: [['pools', '탕이 두 개입니다. 손잡이는 동시에 눌러도 됩니다.']] },
  { name: '바닥이 미끌미끌', day: '수요일 오후', time: 70, pools: ['hot', 'warm'], items: ['milk', 'egg'],
    gap: [4.6, 3.6], drift: 1, calm: 1.35, scrub: 0, beds: 0, puddle: 7, events: [],
    news: '물웅덩이를 밟으면 손님이 미끄러집니다.',
    learn: [['mop', '바닥 물웅덩이를 손가락으로 문질러 닦으세요. 닦은 자리는 한동안 뽀송합니다.']] },
  { name: '세신 침대 개시', day: '목요일 낮', time: 75, pools: ['hot', 'warm'], items: ['milk', 'egg'],
    gap: [5, 4], drift: 1, calm: 1.35, scrub: 0.45, beds: 1, puddle: 10, events: [],
    news: '등 밀기는 박자입니다. 쓱, 싹, 쓱, 싹.',
    learn: [['scrub', '손님이 침대에 누우면 침대를 누르세요. 때수건이 고리에 닿는 순간 왼쪽과 오른쪽을 맞춰 누릅니다.']] },
  { name: '냉탕과 식혜', day: '금요일 저녁', time: 80, pools: ['hot', 'warm', 'cold'], items: ['milk', 'egg', 'sik'],
    gap: [4.6, 3.6], drift: 1, calm: 1.3, scrub: 0.3, beds: 1, puddle: 11, events: [],
    news: '냉탕은 거꾸로 데워집니다. 파란 손잡이로 식히세요.',
    learn: [['cold', '냉탕은 가만두면 미지근해집니다. 15도에서 19도를 지키세요.'], ['sik', '매점에 식혜가 들어왔습니다.']] },
  { name: '수도꼭지 어르신', day: '금요일 밤', time: 80, pools: ['hot', 'warm', 'cold'], items: ['milk', 'egg', 'sik'],
    gap: [4.5, 3.5], drift: 1.02, calm: 1.3, scrub: 0.3, beds: 1, puddle: 11,
    events: [[14, 'elder'], [38, 'elder'], [60, 'elder']],
    news: '어르신은 온탕이 늘 미지근하십니다.',
    learn: [['elder', '어르신이 온탕에 뜨거운 물을 콸콸 틀면 잠그기 버튼을 누르세요.']] },
  { name: '보일러가 말썽', day: '토요일 아침', time: 85, pools: ['hot', 'warm', 'cold'], items: ['milk', 'egg', 'sik'],
    gap: [4.4, 3.4], drift: 1.05, calm: 1.25, scrub: 0.32, beds: 1, puddle: 10,
    events: [[16, 'boiler'], [36, 'elder'], [56, 'boiler']],
    news: '보일러가 멈추면 더운물이 끊깁니다. 두드리면 돌아옵니다.',
    learn: [['boiler', '보일러가 멈추면 빨간 손잡이가 듣지 않습니다. 보일러를 다섯 번 두드리세요.']] },
  { name: '등산회 단체 손님', day: '토요일 오후', time: 90, pools: ['hot', 'warm', 'cold'], items: ['milk', 'egg', 'sik'],
    gap: [4.7, 3.6], drift: 1.05, calm: 1.25, scrub: 0.36, beds: 2, puddle: 10,
    events: [[15, 'group'], [34, 'elder'], [48, 'group'], [70, 'boiler']],
    news: '산에서 내려온 다섯 분이 한꺼번에 들어옵니다.',
    learn: [['group', '단체 손님이 오기 전에 매점을 채우고 물 온도를 맞춰 두세요.'], ['bed2', '세신 침대가 두 개로 늘었습니다.']] },
  { name: '토요일 저녁', day: '토요일 저녁', time: 95, pools: ['hot', 'warm', 'cold'], items: ['milk', 'egg', 'sik'],
    gap: [4.2, 3.3], drift: 1.08, calm: 1.25, scrub: 0.34, beds: 2, puddle: 9,
    events: [[12, 'elder'], [28, 'group'], [46, 'boiler'], [62, 'elder'], [76, 'group']],
    news: '동네 사람이 다 옵니다. 숨 돌릴 틈이 없습니다.', learn: [] },
  { name: '명절 전날 대목', day: '명절 전날', time: 110, pools: ['hot', 'warm', 'cold'], items: ['milk', 'egg', 'sik'],
    gap: [4.1, 3], drift: 1.1, calm: 1.28, scrub: 0.34, beds: 2, puddle: 8.5,
    events: [[12, 'group'], [27, 'elder'], [42, 'boiler'], [56, 'group'], [70, 'elder'], [82, 'boiler'], [90, 'group']],
    news: '일 년에 두 번뿐인 대목. 온 동네가 때를 밀러 옵니다.', learn: [] }
];
const GOALS = [
  [40000, 62000, 78000], [60000, 95000, 112000], [68000, 108000, 130000], [85000, 140000, 170000], [95000, 155000, 198000],
  [100000, 168000, 225000], [105000, 172000, 230000], [120000, 205000, 295000], [135000, 230000, 335000], [160000, 275000, 410000]
];
STAGES.forEach((s, i) => { s.goal = GOALS[i]; s.no = i + 1; });

const ENDLESS = { no: 0, name: '무한 영업', day: '연중무휴', endless: true, time: Infinity, pools: POOL_KEYS, items: ITEM_KEYS,
  gap: [4.8, 2.3], drift: 1, calm: 1.35, scrub: 0.34, beds: 2, puddle: 10, events: [], goal: null,
  news: '민심이 바닥날 때까지 문을 닫지 않습니다. 30초마다 손님이 빨라집니다.', learn: [] };

const UPGRADES = {
  boiler: { name: '보일러 배관 교체', note: '물 온도가 천천히 변합니다', cost: [60000, 140000, 260000] },
  fridge: { name: '매점 큰 냉장고', note: '재고가 2개씩 늘고 빨리 찹니다', cost: [50000, 120000, 230000] },
  towel:  { name: '거친 때수건', note: '박자 판정이 후해지고 세신비가 오릅니다', cost: [60000, 140000, 260000] },
  mat:    { name: '미끄럼 방지 매트', note: '물웅덩이가 덜 생기고 덜 미끄러집니다', cost: [45000, 110000, 210000] },
  bench:  { name: '나무 평상', note: '손님이 더 오래 기다려 줍니다', cost: [50000, 120000, 230000] }
};
const UP_KEYS = Object.keys(UPGRADES);
const ENDLESS_UNLOCK = 3; /* 이 단계까지 성공하면 무한 영업이 열린다 */
