'use strict';
/* 단위: 그릇 바닥 중앙이 (0,0), 위로 갈수록 y가 커진다 */
const RIM = 64, R = 100, COLS = 50, DIP = 22;      // 그릇 입구 높이, 얼음 반지름, 눈 기둥 수, 입구 아래 깊이
const DOME = { n: 50, b: 84 };                     // 보통, 곱빼기 봉우리 높이

/* hw 반너비, h 두께, sup 위에 얹을 수 있는 반너비, wt 무게 */
const TOP = {
  pat:   { name: '팥',        hw: 56, h: 26, sup: 47, wt: 1.2, price: 700,  key: '1' },
  inj:   { name: '인절미',    hw: 52, h: 33, sup: 48, wt: 1.2, price: 900,  key: '2' },
  milk:  { name: '연유',      hw: 50, h: 5,  sup: 0,  wt: 0.1, price: 500,  key: '3' },
  mango: { name: '망고',      hw: 50, h: 31, sup: 40, wt: 1.0, price: 1300, key: '4' },
  tteok: { name: '찹쌀떡',    hw: 31, h: 36, sup: 27, wt: 1.0, price: 1000, key: '5' },
  berry: { name: '딸기',      hw: 47, h: 33, sup: 37, wt: 0.9, price: 1200, key: '6' },
  cream: { name: '아이스크림', hw: 41, h: 41, sup: 31, wt: 1.1, price: 1400, key: '7' },
  wafer: { name: '웨하스',    hw: 64, h: 15, sup: 60, wt: 0.6, price: 600,  key: '8' }
};
const TOPS = Object.keys(TOP);
const ICE = { milk: { name: '우유', price: 3500 }, sesame: { name: '흑임자', price: 4200 }, matcha: { name: '말차', price: 4500 } };

/* 이름이 붙은 차림. 층은 아래에서 위로 */
const MENU = [
  { n: '그냥 팥빙수', l: ['pat'] },
  { n: '팥 위에 팥', l: ['pat', 'pat'] },
  { n: '콩고물 데뷔', l: ['inj'] },
  { n: '할머니 댁 마루', l: ['pat', 'inj'] },
  { n: '거꾸로 할머니', l: ['inj', 'pat'] },
  { n: '연유 세례', l: ['pat', 'milk'] },
  { n: '고물상 정식', l: ['inj', 'milk', 'pat'] },
  { n: '옛날 사람 확정', l: ['pat', 'inj', 'milk'] },
  { n: '망고 외상값', l: ['mango', 'milk'] },
  { n: '동남아 갈 돈', l: ['mango', 'mango'] },
  { n: '팥망 동맹', l: ['pat', 'mango', 'milk'] },
  { n: '부장님은 팥파', l: ['pat', 'pat', 'inj'] },
  { n: '월급날 망고탑', l: ['mango', 'inj', 'mango'] },
  { n: '깨 볶는 사이', l: ['pat', 'inj', 'milk'], ice: 'sesame' },
  { n: '까만 밤 하얀 떡', l: ['pat', 'tteok'], ice: 'sesame' },
  { n: '찰떡궁합', l: ['inj', 'pat', 'tteok'] },
  { n: '떡 하나 더', l: ['pat', 'milk', 'tteok'] },
  { n: '볼 빨간 오후', l: ['berry', 'milk', 'berry'] },
  { n: '첫사랑 재고 정리', l: ['berry', 'mango', 'milk', 'tteok'] },
  { n: '퇴사 축하 탑', l: ['pat', 'berry', 'inj', 'milk'] },
  { n: '다이어트 내일부터', l: ['mango', 'inj', 'milk', 'cream'] },
  { n: '방학 숙제 회피', l: ['berry', 'pat', 'cream'] },
  { n: '녹차밭 산책', l: ['pat', 'milk', 'inj', 'tteok'], ice: 'matcha' },
  { n: '초록불 직진', l: ['berry', 'inj', 'cream'], ice: 'matcha' },
  { n: '계단식 웨하스', l: ['mango', 'wafer', 'berry', 'wafer', 'cream'] },
  { n: '복층 빙수', l: ['pat', 'inj', 'wafer', 'mango', 'cream'] },
  { n: '재개발 확정', l: ['pat', 'wafer', 'inj', 'milk', 'wafer', 'tteok'] },
  { n: '심사위원 특선', l: ['pat', 'inj', 'milk', 'berry', 'wafer', 'cream'] }
];
const FREE_NAMES = ['주인장 마음대로', '이름 못 지은 탑', '옆집 따라 하기', '아무거나의 결과', '냉장고 파먹기', '손 가는 대로'];

/* pat 인내심 배율, tip 팁 배율, say 등장 대사 */
const FOLK = {
  granny: { name: '3동 할머니',   pat: 1.35, tip: 0.9, say: ['팥은 아끼는 거 아니여', '이 시려도 먹는다'] },
  kid:    { name: '학원 도망생',   pat: 1.0,  tip: 0.7, say: ['엄마한테 비밀이에요', '10분 안에 가야 돼요'] },
  office: { name: '점심시간 직장인', pat: 0.82, tip: 1.5, say: ['회의 5분 전입니다', '법인 카드 됩니까'] },
  rider:  { name: '배달 기사님',   pat: 0.78, tip: 1.3, say: ['헬멧 안이 사우나예요', '빨리요, 녹아요'] },
  jock:   { name: '유도부 주장',   pat: 1.0,  tip: 1.0, say: ['이건 단백질입니다', '두 그릇도 됩니다'] },
  poet:   { name: '골목 시인',     pat: 1.2,  tip: 1.1, say: ['얼음도 언젠간 물', '탑이 곧 여름이죠'] },
  cat:    { name: '골목 고양이',   pat: 0.95, tip: 1.2, say: ['(지폐를 내려놓는다)', '(종을 앞발로 민다)'] },
  judge:  { name: '대회 심사위원', pat: 0.95, tip: 1.6, say: ['층수를 세겠습니다', '수평계 가져왔습니다'] }
};

const STAGES = [
  { no: 1, name: '개업 첫날', news: '제빙기 전원을 켰더니 골목 사람들이 고개를 내밀었다.', learn: ['pat', 'inj'], tops: ['pat', 'inj'], lay: [1, 2], time: 75, gap: 9.5, pat: 46, swing: [62, 2.3], melt: 1, folk: ['granny', 'kid', 'jock'], goal: 40000 },
  { no: 2, name: '연유 들어온 날', news: '연유는 풀이다. 기우뚱한 탑도 붙여 준다.', learn: ['milk'], tops: ['pat', 'inj', 'milk'], lay: [2, 3], time: 80, gap: 9, pat: 45, swing: [66, 2.2], melt: 1, folk: ['granny', 'kid', 'jock', 'poet'], goal: 46000 },
  { no: 3, name: '망고 한 상자', news: '과일 가게 사장님이 망고를 두고 갔다. 계산서도 두고 갔다.', learn: ['mango'], tops: ['pat', 'inj', 'milk', 'mango'], lay: [2, 3], time: 85, gap: 8.6, pat: 43, swing: [70, 2.1], melt: 1.05, folk: ['granny', 'kid', 'office', 'poet', 'cat'], goal: 60000 },
  { no: 4, name: '냉동고 중고 거래', news: '만들던 그릇을 냉동고에 넣어 두면 거의 녹지 않는다.', learn: ['freezer'], tops: ['pat', 'inj', 'milk', 'mango'], lay: [2, 3], time: 90, gap: 7.8, pat: 40, swing: [74, 2.05], melt: 1.1, freezer: 1, folk: ['granny', 'office', 'rider', 'poet', 'cat'], goal: 76000 },
  { no: 5, name: '흑임자 곱빼기', news: '검은 얼음과 산더미 그릇. 주문표의 얼음 칸도 보자.', learn: ['sesame', 'big'], tops: ['pat', 'inj', 'milk', 'mango'], ices: ['milk', 'sesame'], big: 0.35, lay: [2, 4], time: 90, gap: 8.2, pat: 42, swing: [76, 2.0], melt: 1.1, freezer: 1, folk: ['jock', 'office', 'rider', 'cat', 'granny'], goal: 82000 },
  { no: 6, name: '찰떡 배송 완료', news: '찹쌀떡은 둥글다. 가운데가 아니면 굴러간다.', learn: ['tteok'], tops: ['pat', 'inj', 'milk', 'mango', 'tteok'], ices: ['milk', 'sesame'], big: 0.3, lay: [3, 4], time: 95, gap: 8, pat: 41, swing: [80, 1.95], melt: 1.15, freezer: 1, folk: ['jock', 'office', 'kid', 'poet', 'cat', 'granny'], goal: 92000 },
  { no: 7, name: '폭염 경보', news: '오늘 최고 기온 38도. 아스팔트도 녹고 빙수도 녹는다.', learn: ['berry', 'heat'], tops: ['pat', 'inj', 'milk', 'mango', 'tteok', 'berry'], ices: ['milk', 'sesame'], big: 0.3, lay: [3, 4], time: 95, gap: 7.8, pat: 40, swing: [82, 1.9], melt: 1.25, freezer: 1, ev: ['heat'], folk: ['rider', 'office', 'kid', 'jock', 'cat'], goal: 114000 },
  { no: 8, name: '골목 공사 중', news: '덤프트럭이 지나갈 때마다 선반이 춤춘다.', learn: ['cream', 'truck'], tops: ['pat', 'inj', 'milk', 'mango', 'tteok', 'berry', 'cream'], ices: ['milk', 'sesame'], big: 0.3, lay: [3, 5], time: 100, gap: 8, pat: 42, swing: [84, 1.85], melt: 1.2, freezer: 1, ev: ['truck'], folk: ['rider', 'office', 'granny', 'jock', 'poet', 'cat'], goal: 120000 },
  { no: 9, name: '단체 손님과 정전', news: '예약 없는 단체 손님. 두꺼비집도 놀라서 내려갔다.', learn: ['matcha', 'dark'], tops: ['pat', 'inj', 'milk', 'mango', 'tteok', 'berry', 'cream'], ices: ['milk', 'sesame', 'matcha'], big: 0.3, lay: [3, 4], time: 100, gap: 7.2, pat: 43, swing: [86, 1.8], melt: 1.2, freezer: 1, ev: ['dark', 'truck'], folk: ['jock', 'jock', 'office', 'kid', 'poet', 'cat'], goal: 124000 },
  { no: 10, name: '동네 빙수 대회', news: '심사위원이 수평계를 꺼냈다. 층수가 곧 점수다.', learn: ['wafer'], tops: TOPS, ices: ['milk', 'sesame', 'matcha'], big: 0.4, lay: [4, 6], time: 110, gap: 9, pat: 50, swing: [90, 1.75], melt: 1.2, freezer: 1, ev: ['heat', 'truck', 'dark'], folk: ['judge', 'judge', 'granny', 'cat', 'office', 'poet'], goal: 132000 }
];
const ENDLESS = { no: 0, name: '무한 빙수', news: '하트가 다 녹을 때까지 문을 닫지 않는다.', learn: [], tops: TOPS, ices: ['milk', 'sesame', 'matcha'], big: 0.3, lay: [2, 4], time: Infinity, gap: 9.5, pat: 46, swing: [70, 2.15], melt: 1.1, freezer: 1, ev: ['heat', 'truck', 'dark'], folk: Object.keys(FOLK), goal: 0, endless: 1 };
const STAR = [1, 1.35, 1.75];

const LEARN = {
  pat: ['팥', '넓고 묵직하다. 맨 아래에 깔기 좋다.'],
  inj: ['인절미', '네모반듯해서 위에 쌓기 편하다.'],
  milk: ['연유', '꾹 눌러 붓고 눈금 안에서 뗀다. 기운 탑을 붙여 준다.'],
  mango: ['망고', '비싸게 팔린다. 살짝 미끄럽다.'],
  freezer: ['냉동고', '만들던 그릇을 넣고, 다시 눌러 꺼낸다.'],
  sesame: ['흑임자 얼음', '깎기 전에 왼쪽에서 얼음을 고른다.'],
  big: ['곱빼기', '점선이 높아진다. 골고루 깎아야 닿는다.'],
  tteok: ['찹쌀떡', '좁고 둥글다. 위에 얹을 자리도 좁다.'],
  berry: ['딸기', '가볍다. 바람에 흔들리는 탑에 좋다.'],
  heat: ['폭염', '해가 커지는 동안 두 배로 빨리 녹는다.'],
  cream: ['아이스크림', '머리가 둥글어서 다음 층이 까다롭다.'],
  truck: ['덤프트럭', '지나가는 동안 탑이 흔들린다. 떨어뜨리지 말고 기다리자.'],
  matcha: ['말차 얼음', '세 번째 얼음. 주문표 맨 아래 칸을 확인하자.'],
  dark: ['정전', '제빙기가 멈춘다. 손잡이를 연타해서 깎는다.'],
  wafer: ['웨하스', '넓은 판. 좁아진 탑을 다시 평평하게 만든다.']
};

const UPS = {
  motor:  { name: '제빙기 모터', desc: ['얼음이 25% 빨리 깎인다', '50% 빨리 깎인다', '80% 빨리 깎인다'], cost: [18000, 42000, 80000] },
  bowl:   { name: '보냉 그릇',   desc: ['15% 천천히 녹는다', '28% 천천히 녹는다', '40% 천천히 녹는다'], cost: [18000, 42000, 80000] },
  hand:   { name: '차분한 손목', desc: ['토핑이 10% 느리게 흔들린다', '18% 느리게 흔들린다', '26% 느리게 흔들린다'], cost: [22000, 50000, 95000] },
  chair:  { name: '파라솔 의자', desc: ['손님이 12% 더 기다린다', '24% 더 기다린다', '36% 더 기다린다'], cost: [16000, 38000, 72000] },
  coupon: { name: '단골 쿠폰',   desc: ['팁이 20% 늘어난다', '40% 늘어난다', '65% 늘어난다'], cost: [20000, 46000, 88000] }
};
const UPV = { motor: [1, 1.25, 1.5, 1.8], bowl: [1, 0.85, 0.72, 0.6], hand: [1, 1.1, 1.18, 1.26], chair: [1, 1.12, 1.24, 1.36], coupon: [1, 1.2, 1.4, 1.65] };

const GRADE = { S: '명인의 한 그릇', A: '훌륭해요', B: '무난해요', C: '아쉬워요', X: '이건 못 먹어요' };
const RANKS = [[0, '빙수 견습생'], [6, '골목 빙수사'], [13, '빙수 기능사'], [20, '빙수 장인'], [26, '빙수 명인'], [30, '전설의 빙수 명인']];
const rankOf = s => { let r = RANKS[0][1]; for (const [n, t] of RANKS) if (s >= n) r = t; return r; };
if (typeof module !== 'undefined') module.exports = { RIM, R, COLS, DIP, DOME, TOP, TOPS, ICE, MENU, FREE_NAMES, FOLK, STAGES, ENDLESS, STAR, UPS, UPV };
