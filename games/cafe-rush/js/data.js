'use strict';
/* 메뉴, 손님, 10일 일정, 장비 수치 */
const KIND = {
  aa: { name: '아아', full: '아이스 아메리카노', price: 2500, how: '얼음, 물, 샷' },
  latte: { name: '아이스 라떼', full: '아이스 라떼', price: 3800, how: '얼음, 우유, 샷' },
  hot: { name: '따뜻한 라떼', full: '따뜻한 라떼', price: 4200, how: '스팀 우유, 샷 (얼음 금지)' },
  straw: { name: '딸기 스무디', full: '딸기 스무디', price: 5200, how: '딸기를 갈아서 빈 컵에' },
  mango: { name: '망고 스무디', full: '망고 스무디', price: 5200, how: '망고를 갈아서 빈 컵에' },
  bagel: { name: '베이글', full: '베이글', price: 3200, how: '구워서 바로 꺼내기' },
};
const ICE = ['', '얼음 적게', '얼음 보통', '얼음 많이'];

/* run: 걸리는 시간(초), hold: 다 되고 나서 버티는 시간(초) */
const MACHINE = {
  g1: { name: '샷 1', run: 2.6, hold: 11 }, g2: { name: '샷 2', run: 2.6, hold: 11 }, dc: { name: '디카페인', run: 3.4, hold: 12 },
  steam: { name: '스팀 우유', run: 3.2, hold: 4 }, blend: { name: '블렌더', run: 4.2, hold: 14 }, toast: { name: '토스터', run: 4, hold: 5 },
};
/* 조작 버튼이 열리는 날 */
const OPEN = { ice: 1, water: 1, g1: 1, g2: 1, beans: 1, milk: 3, toast: 4, dc: 5, cream: 5, steam: 6, straw: 7, blend: 7, mango: 8 };

const CUST = [
  { id: 'intern', name: '막내 인턴', say: '단톡방에 메뉴 취합 중이에요…', back: '저 이제 이름도 기억나요!', skin: '#f3c7a2', hair: '#2d1d1a', style: 'bowl', top: '#4f7fe8', wear: 'shirt', tag: 1 },
  { id: 'dev', name: '야근한 개발자', say: '배포… 했나…? 꿈인가…?', back: '버그가 보인다, 보여!', skin: '#efc29b', hair: '#231a1e', style: 'messy', top: '#3f4a52', wear: 'hood', glass: 1 },
  { id: 'lead', name: '월요일 팀장', say: '주간회의 9시로 당겼어요.', back: '회의 취소합시다!', skin: '#e9b58c', hair: '#3a2a24', style: 'part', top: '#26324c', wear: 'suit', tie: '#f2452d' },
  { id: 'hr', name: '복직 3일차', say: '새벽 5시에 이미 출근했어요, 집에서.', back: '오늘 야근도 가능… 아니 취소요.', skin: '#f5cfae', hair: '#6a3a24', style: 'bun', top: '#d9713c', wear: 'knit', tag: 1 },
  { id: 'design', name: '이어폰 디자이너', say: '(노래 듣는 중)', back: '방금 부르셨어요? 두 번이나?', skin: '#f0c4a0', hair: '#c9552f', style: 'bob', top: '#f0ead9', wear: 'knit', ear: 1 },
  { id: 'boss', name: '건강검진 앞둔 부장', say: '카페인은 끊었어. 커피는 못 끊었고.', back: '혈압까지 상쾌하구만!', skin: '#dfa67c', hair: '#5b5b5e', style: 'bald', top: '#5b4636', wear: 'suit', tie: '#e9b53a', glass: 1 },
  { id: 'gym', name: '새벽 운동 신입', say: '오운완… 근데 출근은 미완…', back: '3대 500 보고서 가자!', skin: '#d99a6c', hair: '#1f1716', style: 'crop', top: '#f2b632', wear: 'tee' },
  { id: 'student', name: '계절학기 대학생', say: '1교시를 왜 넣었을까요.', back: '출석은 지켰습니다!', skin: '#f6d0b0', hair: '#1d1a24', style: 'long', top: '#2f8f7a', wear: 'hood' },
  { id: 'ice', name: '얼죽아 교주', say: '영하 12도? 아아 마시기 좋은 날씨군.', back: '얼음은 배신하지 않는다!', skin: '#f1c6a4', hair: '#15151b', style: 'padding', top: '#20242e', wear: 'pad' },
  { id: 'sales', name: '외근 가는 영업', say: '택시 와 있어요. 진짜 와 있어요.', back: '오늘 계약 두 건 갑니다!', skin: '#e6b088', hair: '#4a2c1c', style: 'wave', top: '#8a3b2e', wear: 'suit', tie: '#2b1712' },
];

/* n: 손님 수, gap: 평균 간격, wait: 인내심(초), mix: 메뉴 비중, extra: 두 개 이상 시킬 확률 */
const DAYS = [
  { name: '첫 출근', wd: '월', note: '아아만 잘 말아도 반은 갑니다.', n: 8, gap: 8, wait: 40, mix: { aa: 1 }, ice: [2, 3], shot2: 0, extra: 0, fresh: ['aa', 'call'] },
  { name: '얼음 논쟁', wd: '화', note: '얼음 적게와 많이 사이에 평화는 없습니다.', n: 10, gap: 7.4, wait: 38, mix: { aa: 1 }, ice: [1, 2, 3], shot2: .35, extra: .15, fresh: ['ice', 'beans'] },
  { name: '우유 들어온 날', wd: '수', note: '물 대신 우유. 헷갈리면 버리고 다시.', n: 11, gap: 7.2, wait: 38, mix: { aa: 3, latte: 2 }, ice: [1, 2, 3], shot2: .3, extra: .2, fresh: ['latte'] },
  { name: '베이글 냄새', wd: '목', note: '토스터는 기다려 주지 않습니다.', n: 12, gap: 7.2, wait: 41, mix: { aa: 3, latte: 1.5, bagel: 2 }, ice: [1, 2, 3], shot2: .3, extra: .35, fresh: ['bagel'] },
  { name: '부장님은 디카페인', wd: '금', note: '일반 샷으로 드리면 바로 들킵니다.', n: 13, gap: 7, wait: 40, mix: { aa: 4, latte: 2, bagel: 2 }, ice: [1, 2, 3], shot2: .3, decaf: .4, cream: .5, extra: .3, fresh: ['decaf', 'cream'] },
  { name: '영하 12도', wd: '월', note: '이 날씨에도 아아가 제일 많이 나갑니다.', n: 14, gap: 6.7, wait: 41, mix: { aa: 4, latte: 1, hot: 2.5, bagel: 1 }, ice: [1, 3, 3], shot2: .3, decaf: .2, cream: .5, extra: .3, cast: 'ice', fresh: ['hot'] },
  { name: '딸기 시즌', wd: '화', note: '블렌더는 한 대, 딸기 손님은 줄줄이.', n: 15, gap: 6.6, wait: 40, mix: { aa: 3, latte: 1, hot: 1, straw: 3, bagel: 1 }, ice: [1, 2, 3], shot2: .3, decaf: .2, cream: .5, extra: .3, fresh: ['straw'] },
  { name: '이어폰 부대', wd: '수', note: '한 번 불러서는 안 옵니다.', n: 16, gap: 6.6, wait: 43, mix: { aa: 4, latte: 1.5, hot: 1, straw: 1, mango: 1.5, bagel: 1 }, ice: [1, 2, 3], shot2: .35, decaf: .2, cream: .5, extra: .3, cast: 'design', fresh: ['mango', 'ear'] },
  { name: '전 직원 회의', wd: '목', note: '막내가 메모를 들고 왔습니다. 깁니다.', n: 16, gap: 7, wait: 44, mix: { aa: 5, latte: 2, hot: 1, straw: 1, mango: 1, bagel: 1.5 }, ice: [1, 2, 3], shot2: .3, decaf: .2, cream: .5, extra: .25, group: [4, 9, 14], fresh: ['group'] },
  { name: '아아 대폭주', wd: '금', note: '월급날, 금요일, 영하권. 다 겹쳤습니다.', n: 20, gap: 6.3, wait: 42, mix: { aa: 6, latte: 2, hot: 1, straw: 1, mango: 1, bagel: 1.5 }, ice: [1, 2, 3], shot2: .35, decaf: .2, cream: .5, extra: .3, group: [5, 11, 17], fresh: ['finale'] },
];
const FRESH = {
  aa: ['아아 만드는 법', '얼음 칸 수만큼, 물 한 번, 샷 한 번. 샷은 먼저 눌러 내려 두면 빨라요.'],
  call: ['진동벨 호출', '주문이 다 차면 주문서가 진동벨로 바뀝니다. 한 번 더 눌러 불러 주세요.'],
  ice: ['얼음과 샷 추가', '주문서의 네모 세 칸이 얼음 양입니다. 샷 2는 샷을 두 번 부으면 됩니다.'],
  beans: ['원두 리필', '샷을 내릴 때마다 원두가 줄어요. 한가할 때 원두통을 눌러 채우세요.'],
  latte: ['아이스 라떼', '물 대신 우유. 나머지는 아아와 같습니다.'],
  bagel: ['베이글', '토스터에 넣고, 튀어 오르면 5초 안에 꺼내세요. 늦으면 숯입니다.'],
  decaf: ['디카페인', '초록 머신에서 따로 내립니다. 일반 샷과 섞이면 안 돼요.'],
  cream: ['크림치즈', '꺼낸 베이글을 고른 채로 크림치즈를 누르세요.'],
  hot: ['따뜻한 라떼', '얼음 없는 빈 컵에 스팀 우유와 샷. 우유는 4초 지나면 탑니다.'],
  straw: ['딸기 스무디', '딸기를 누르면 블렌더가 돕니다. 멈추면 빈 컵에 따르세요.'],
  mango: ['망고 스무디', '블렌더는 여전히 한 대입니다.'],
  ear: ['이어폰 손님', '노래를 듣느라 첫 호출을 놓칩니다. 한 번 더 불러 주세요.'],
  group: ['단체 주문', '한 주문서에 네 잔. 같은 음료끼리 묶어서 만드세요.'],
  finale: ['마지막 날', '새 메뉴는 없습니다. 새 손님만 스무 명입니다.'],
};
const GOODS = [
  { id: 'hopper', name: '대용량 원두통', desc: ['원두 8회분 → 12회분', '원두 12회분 → 18회분'], cost: [40000, 110000] },
  { id: 'press', name: '고압 추출 머신', desc: ['샷 추출 20% 빠르게', '샷 추출 40% 빠르게'], cost: [60000, 150000] },
  { id: 'chair', name: '푹신한 대기 의자', desc: ['손님 인내심 10% 증가', '손님 인내심 20% 증가'], cost: [50000, 130000] },
  { id: 'desk', name: '넓은 작업대', desc: ['컵 자리 3칸 → 4칸'], cost: [90000] },
  { id: 'pager', name: '강력 진동벨', desc: ['이어폰 손님도 한 번에 호출'], cost: [70000] },
];
const TITLES = [
  [0, '얼음 푸는 수습'], [3, '샷 내리는 인턴'], [8, '진동벨 조련사'], [14, '출근길 심폐소생사'], [20, '얼음 양 감별사'], [26, '아아 폭주 진압반장'], [30, '전설의 오픈조'],
];
if (typeof module !== 'undefined') Object.assign(globalThis, { KIND, ICE, MACHINE, OPEN, CUST, DAYS, FRESH, GOODS, TITLES });
