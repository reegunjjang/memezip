// 재료, 메뉴, 손님, 스테이지, 대사, 등급

export const ITEMS = [
  { id: 'water', name: '물', key: 'Q' },
  { id: 'soup', name: '스프', key: 'W' },
  { id: 'noodle', name: '면', key: 'E' },
  { id: 'egg', name: '계란', key: 'R' },
  { id: 'pa', name: '파', key: 'A' },
  { id: 'cheese', name: '치즈', key: 'S' },
  { id: 'mandu', name: '만두', key: 'D' },
  { id: 'dump', name: '버리기', key: 'F' },
];
export const TOPS = ['egg', 'pa', 'cheese', 'mandu'];
export const TOP_PRICE = { egg: 500, pa: 500, cheese: 1000, mandu: 1500 };
export const BASE_PRICE = 4000;

// 면을 넣은 뒤 지난 시간(초)으로 정하는 익힘 구간
export const ZONES = [
  { id: 'raw', name: '생면', to: 4.5, color: '#b9b4a4' },
  { id: 'kko', name: '꼬들', to: 8, color: '#ffc62e' },
  { id: 'mid', name: '딱 좋음', to: 12.5, color: '#3fae5a' },
  { id: 'soft', name: '푹 익음', to: 16.5, color: '#f0822d' },
  { id: 'soggy', name: '불었음', to: 23, color: '#a3402c' },
  { id: 'burnt', name: '탔음', to: Infinity, color: '#2a2522' },
];
export const BOIL = 4;      // 물이 끓기까지
export const DRY = 15;      // 끓는 물을 방치하면 졸아붙는 시간
export const EGG_COOK = 2.5;
export const MANDU_COOK = 4.5;

const o = (done = 'mid', ...t) => { const tops = {}; for (const k of t) tops[k] = (tops[k] || 0) + 1; return { done, tops }; };
const M = {
  basic: o('mid'), kko: o('kko'), soft: o('soft'),
  egg: o('mid', 'egg'), eggK: o('kko', 'egg'), eggS: o('soft', 'egg'),
  pa: o('mid', 'pa'), paegg: o('mid', 'pa', 'egg'), paeggK: o('kko', 'pa', 'egg'),
  cheese: o('mid', 'cheese'), bomb: o('mid', 'cheese', 'cheese'), bombK: o('kko', 'cheese', 'cheese'), cheeseS: o('soft', 'cheese'),
  mandu: o('mid', 'mandu'), manduS: o('soft', 'mandu', 'pa'), manduE: o('mid', 'mandu', 'egg'),
  all: o('mid', 'egg', 'pa', 'cheese', 'mandu'),
};

export function menuName({ done, tops }) {
  const { egg = 0, pa = 0, cheese = 0, mandu = 0 } = tops, n = egg + pa + cheese + mandu;
  if (!n) return done === 'kko' ? '꼬들면' : done === 'soft' ? '푹퍼진면' : '기본 라면';
  if (egg && pa && cheese && mandu) return '심야 스페셜';
  if (cheese === 2) return '치즈폭탄';
  if (n === 1) return egg ? '계란라면' : pa ? '파송송라면' : cheese ? '치즈라면' : '만두라면';
  if (egg && pa) return '파송송 계란탁';
  if (mandu && pa) return '파만두라면';
  if (mandu && egg) return '계란만두라면';
  return '모둠라면';
}
export const priceOf = ({ tops }) => BASE_PRICE + Object.entries(tops).reduce((a, [k, n]) => a + TOP_PRICE[k] * n, 0);

// menu: [주문, 가중치]. gap: 손님 간격(초), wait: 참는 시간(초), fire: 화력 배수
export const STAGES = [
  { name: '첫 손님 받는 날', time: '밤 10시', burners: 2, seats: 2, count: 5, gap: 9, wait: 50, menu: [['basic', 1]], tip: '물, 스프, 면 순서. 물이 끓을 때 면을 넣으세요.', tag: '기본 라면' },
  { name: '꼬들파 대 푹퍼진파', time: '밤 11시', burners: 2, seats: 3, count: 7, gap: 8.5, wait: 48, menu: [['basic', 2], ['kko', 2], ['soft', 2]], tip: '주문표의 익힘 정도를 보고 서빙 타이밍을 바꾸세요.', tag: '꼬들면·푹퍼진면' },
  { name: '계란 한 판', time: '밤 12시', burners: 2, seats: 3, count: 8, gap: 8.3, wait: 48, menu: [['egg', 3], ['eggK', 1], ['basic', 1], ['kko', 1]], tip: '계란은 익는 시간이 필요해요. 면 넣고 바로 깨세요.', tag: '계란 추가' },
  { name: '파 송송 계란 탁', time: '새벽 1시', burners: 3, seats: 3, count: 10, gap: 6.4, wait: 45, menu: [['paegg', 3], ['pa', 2], ['egg', 1], ['kko', 1], ['eggS', 1]], tip: '화구가 세 개로 늘었습니다. 물부터 미리 올려 두세요.', tag: '화구 3개·파 추가' },
  { name: '점심 러시', time: '낮 12시', day: true, burners: 3, seats: 4, count: 13, gap: 5, wait: 40, menu: [['basic', 3], ['kko', 2], ['egg', 2], ['paegg', 1]], tip: '왜 낮에도 여냐고요? 월세 때문입니다. 손님이 몰려와요.', tag: '손님 폭주' },
  { name: '치즈폭탄 주의보', time: '밤 11시', burners: 3, seats: 4, count: 11, gap: 6.2, wait: 44, menu: [['cheese', 2], ['bomb', 3], ['bombK', 1], ['paegg', 1], ['cheeseS', 1]], tip: '치즈폭탄은 치즈를 두 장 넣어야 합니다.', tag: '치즈 추가' },
  { name: '네 번째 화구 개통', time: '새벽 1시', burners: 4, seats: 4, count: 14, gap: 4.9, wait: 42, menu: [['bomb', 1], ['paeggK', 2], ['cheeseS', 1], ['eggS', 1], ['basic', 1], ['pa', 1], ['kko', 1]], tip: '4구 풀가동. 이제 손이 네 개면 좋겠죠.', tag: '화구 4개' },
  { name: '만두 터지는 밤', time: '새벽 2시', burners: 4, seats: 4, count: 14, gap: 4.8, wait: 42, menu: [['mandu', 2], ['manduS', 2], ['manduE', 2], ['bomb', 1], ['kko', 1]], tip: '만두는 속까지 익어야 합니다. 면과 거의 동시에 넣으세요.', tag: '만두 추가' },
  { name: '화력 조절 고장', time: '새벽 3시', burners: 4, seats: 4, count: 15, gap: 4.4, wait: 40, fire: 1.35, menu: [['basic', 1], ['paegg', 2], ['bomb', 1], ['mandu', 1], ['kko', 2], ['soft', 1]], tip: '가스불이 미쳤어요. 모든 게 빨리 끓고 빨리 붑니다.', tag: '화력 1.35배' },
  { name: '심야 만석', time: '새벽 4시', burners: 4, seats: 4, count: 13, gap: 4.7, wait: 42, boss: { at: 4, bowls: 5, wait: 38 }, starAt: [0.48, 0.78, 1.02], menu: [['all', 2], ['bombK', 1], ['paegg', 2], ['manduS', 1], ['kko', 1], ['egg', 1]], tip: '전설의 곱빼기 회장님이 옵니다. 다섯 그릇을 내리 드십니다.', tag: '보스 등장' },
];
export const STAR_AT = [0.55, 0.85, 1.08];
export const recipe = (k) => ({ done: M[k].done, tops: { ...M[k].tops } });

export const GUESTS = {
  worker: { name: '야근 3일차' }, student: { name: '시험기간 새내기' }, rider: { name: '배달 기사님' }, granny: { name: '욕쟁이 할머니' },
  streamer: { name: '먹방 꿈나무' }, drunk: { name: '2차 끝난 부장님' }, guard: { name: '순찰 중 경비원' }, cat: { name: '단골 길냥이' }, boss: { name: '곱빼기 회장님' },
};
export const REGULARS = ['worker', 'student', 'rider', 'granny', 'streamer', 'drunk', 'guard', 'cat'];

export const SAY = {
  perfect: ['사장님, 여기 뼈 묻을게요', '이거지!', '국물까지 완샷', '집 라면은 왜 이 맛이 안 나죠', '눈물 나서 그래요, 매워서', '엄마보다 잘 끓이시네'],
  good: ['음, 괜찮네요', '배고프니까 맛있다', '나쁘지 않아요', '김치 좀 더 주세요'],
  raw: ['이거 과자예요?', '면이 살아 있는데요', '생라면 시켰나요, 제가?', '이가 부러질 뻔했어요'],
  soggy: ['우동 시킨 적 없는데요', '면이 국물을 다 마셨네', '죽이에요?', '양은 두 배네요, 불어서'],
  early: ['꼬들이라기엔 좀…', '1분만 더 끓이시지'],
  late: ['살짝 불었네요', '면발이 힘이 없어요'],
  egg: ['계란이 아직 병아리인데요'], mandu: ['만두가 얼어 있어요'], cold: ['면에서 찬물 맛이 나요'],
  angry: ['편의점 갑니다', '별점 1점입니다', '컵라면이 더 빨라요', '굶고 말지!'],
  cat: { perfect: ['냐아아앙!'], good: ['냥.'], bad: ['…냥?'], angry: ['하악!'] },
  boss: { in: '여기 다섯 그릇 줘봐요', next: ['다음!', '한 그릇 더!', '곱빼기로 더!', '아직 배고파!'], out: '이 가게, 내가 사지' },
};

// 별 합계(최대 30)로 정하는 등급
export const RANKS = [
  { min: 28, g: 'S', title: '심야의 전설', note: '이 동네 새벽은 이 냄비가 지킵니다.' },
  { min: 22, g: 'A', title: '4구 마에스트로', note: '불 네 개를 악보처럼 다루는 사람.' },
  { min: 16, g: 'B', title: '줄 서는 집 사장님', note: '옆 가게가 메뉴판을 찍어 갔습니다.' },
  { min: 10, g: 'C', title: '동네 라면 강자', note: '자취생들 사이에서 이름이 돕니다.' },
  { min: 5, g: 'D', title: '물 조절 견습생', note: '한강 라면과 졸인 라면 사이 어딘가.' },
  { min: 1, g: 'E', title: '첫 출근 알바', note: '앞치마는 잘 어울립니다.' },
  { min: 0, g: 'F', title: '가스불만 켠 사람', note: '아직 라면이라고 부를 게 없습니다.' },
];
export const rankOf = (stars) => RANKS.find((r) => stars >= r.min);
