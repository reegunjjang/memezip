/* 한국형 탕후루 장인: 과일, 단계, 손님, 대사 */
'use strict';
const FRUITS = [
  { id: 'straw', name: '딸기', cold: 0.9, juice: '#e8203a' },
  { id: 'musc', name: '샤인머스캣', cold: 0.8, juice: '#b5d94c' },
  { id: 'mand', name: '귤', cold: 1.0, juice: '#ff9a1f' },
  { id: 'sapph', name: '블랙사파이어', cold: 0.9, juice: '#4a3f92' },
  { id: 'tom', name: '방울토마토', cold: 1.1, juice: '#f2452a' },
  { id: 'pine', name: '파인애플', cold: 1.7, juice: '#ffd035' }
];

/* fire: 불 조절이 필요한 단계, mood: 온도가 혼자 흔들리는 세기, band: 바삭 칸 너비 */
const STAGES = [
  { name: '개업 첫날', tip: '냄비를 꾹 누르고, 초록 칸에서 떼세요.', fruits: 2, len: [3, 3], guests: 6, gap: 8.5, pat: 44, band: 0.23, sky: 'day' },
  { name: '하교 시간 습격', tip: '귤이 들어왔어요. 학생들은 성격이 급합니다.', fruits: 3, len: [3, 3], guests: 9, gap: 6.8, pat: 33, band: 0.2, sky: 'day', fresh: 2, crowd: ['student', 'kid', 'mz'] },
  { name: '가스레인지 교체', tip: '이제 불도 직접 봅니다. 145~165도를 지키세요.', fruits: 3, len: [3, 4], guests: 9, gap: 7.2, pat: 34, band: 0.185, fire: 1, mood: 0.3, sky: 'day' },
  { name: '조별 과제 회식', tip: '블랙사파이어 입고. 한 명이 여러 개를 시킵니다.', fruits: 4, len: [3, 4], guests: 9, gap: 7.6, pat: 33, band: 0.175, fire: 1, mood: 0.4, group: 0.4, sky: 'dusk', fresh: 3, crowd: ['student', 'mz', 'office'] },
  { name: '먹방 촬영 협조', tip: '유튜버 오도독이 옵니다. 그냥 가면 방송 사고예요.', fruits: 4, len: [3, 4], guests: 8, gap: 7.0, pat: 31, band: 0.165, fire: 1, mood: 0.5, boss: { at: 5, n: 3, pat: 48 }, sky: 'dusk' },
  { name: '채소도 과일이죠', tip: '방울토마토 입고. 헬스장 손님이 몰려옵니다.', fruits: 5, len: [3, 4], guests: 12, gap: 5.9, pat: 28, band: 0.16, fire: 1, mood: 0.6, group: 0.15, sky: 'day', fresh: 4, crowd: ['gym', 'gym', 'office', 'halmae'] },
  { name: '문 좀 닫아 주세요', tip: '찬바람이 들면 냄비가 확 식어요. 미리 불을 키우세요.', fruits: 5, len: [3, 4], guests: 12, gap: 5.6, pat: 27, band: 0.15, fire: 1, mood: 0.7, group: 0.2, events: ['wind'], every: [11, 16], sky: 'snow' },
  { name: '파인애플 대란', tip: '즙 많은 파인애플은 냄비를 더 식힙니다. 다섯 알 꼬치도 나와요.', fruits: 6, len: [3, 5], guests: 13, gap: 5.5, pat: 27, band: 0.145, fire: 1, mood: 0.8, group: 0.2, events: ['wind'], every: [14, 20], sky: 'day', fresh: 5 },
  { name: '체육대회 단체 주문', tip: '반 전체가 옵니다. 가스 압력도 제멋대로예요.', fruits: 6, len: [3, 4], guests: 12, gap: 6.9, pat: 27, band: 0.14, fire: 1, mood: 0.9, group: 0.55, events: ['surge', 'wind'], every: [11, 17], sky: 'dusk', crowd: ['kid', 'student', 'student', 'gym'] },
  { name: '백만 유튜버 생방송', tip: '오도독이 구독자를 데려왔어요. 여섯 꼬치를 끝까지.', fruits: 6, len: [3, 5], guests: 13, gap: 6.6, pat: 28, band: 0.135, fire: 1, mood: 1, group: 0.15, events: ['surge', 'wind'], every: [12, 18], boss: { at: 5, n: 6, pat: 40 }, sky: 'night' }
];

const ENDLESS = { name: '무한 영업', fruits: 6, band: 0.16, fire: 1, mood: 0.7, events: ['wind', 'surge'], every: [15, 24], sky: 'night' };

const UPGRADES = [
  { id: 'pot', name: '통주물 냄비', desc: '온도가 천천히 오르내려요', unit: ['변화 12% 느리게', '변화 24% 느리게', '변화 36% 느리게'] },
  { id: 'ice', name: '업소용 제빙기', desc: '얼음물에서 더 빨리 굳어요', unit: ['0.35초 단축', '0.7초 단축', '1.05초 단축'] },
  { id: 'wifi', name: '무료 와이파이', desc: '손님이 더 오래 기다려요', unit: ['인내심 8% 증가', '인내심 16% 증가', '인내심 24% 증가'] },
  { id: 'wrist', name: '황금 손목', desc: '바삭 칸이 넓어져요', unit: ['초록 칸 10% 넓게', '초록 칸 20% 넓게', '초록 칸 30% 넓게'] }
];
const UP_COST = [20000, 45000, 90000];

const GUEST_TYPES = ['student', 'kid', 'office', 'halmae', 'gym', 'mz', 'dentist'];
const GUEST_NAME = { student: '앞머리 롤 여고생', kid: '학원 가는 초등학생', office: '점심 거른 직장인', halmae: '썬캡 할머니', gym: '벌크업 중인 회원님', mz: '탈색 대학생', dentist: '옆 건물 치과 원장', bj: '먹방 유튜버 오도독' };

const LINES = {
  perfect: ['바삭! 이 소리지', '와 유리인 줄', '한 입에 파사삭', '사장님 천재예요?', '소리 미쳤다', '하나 더 살걸'],
  good: ['맛있어요', '오 괜찮은데요', '잘 먹겠습니다', '달다 달아'],
  runny: ['설탕물이 줄줄…', '소매가 붙었어요', '손이 안 떨어져요', '이거 주스예요?'],
  lumpy: ['제 이가 나갔는데요', '돌 씹었어요', '치과비 청구할게요', '망치 있어요?'],
  burnt: ['달고나 시켰나요?', '한약 맛이 나요', '숯불 향이 진하네', '쓴데요…'],
  leave: ['옆 가게 갈게요', '학원 늦었어요', '그냥 붕어빵 먹을래', '별점으로 봬요']
};
const SPECIAL = {
  dentist: { lumpy: '어금니네. 바로 오세요', perfect: '이러면 저희가 곤란한데' },
  gym: { perfect: '오늘은 치팅데이', good: '토마토니까 단백질' , lumpy: '턱 운동 제대로네' },
  halmae: { perfect: '아이고 곱다 고와', lumpy: '내 틀니!', runny: '물엿이 됐네그려' },
  office: { perfect: '법카로 긁을게요', leave: '부장님 전화 왔어요' },
  kid: { perfect: '엄마한텐 비밀이에요', lumpy: '유치 빠졌다! 앗싸' },
  bj: { perfect: '여러분 이 소리 들려요?', good: '음, 평범하네요', runny: '카메라에 다 묻었어', lumpy: '방송 중에 이가!', burnt: '이건 편집할게요', leave: '방송 접습니다' }
};
const REVIEWS = {
  perfect: [[5, '깨무는 소리에 옆 테이블이 돌아봄'], [5, '코팅 두께가 거의 스마트폰 액정'], [5, '이 집 사장님 전생에 유리 장인'], [5, '바삭해서 귀로 먹었습니다']],
  good: [[4, '맛있는데 감동까진 아님'], [4, '재방문 의사 있음. 지갑이 허락하면'], [4, '무난하게 달아요']],
  runny: [[2, '패딩 소매랑 한 몸이 됐습니다'], [2, '빨대 꽂아 먹었어요'], [1, '설탕이 저보다 먼저 흘러내림']],
  lumpy: [[1, '맛은 있는데 어금니가 없습니다'], [2, '치과 원장님이 추천한 맛집'], [1, '호두까기 인형 구합니다']],
  burnt: [[1, '캠프파이어 맛'], [2, '색이 제 인생 같았습니다']],
  leave: [[1, '기다리다 과일이 다시 열릴 뻔'], [1, '주문하고 군대 다녀왔습니다'], [2, '향만 맡고 갑니다']]
};
const CHAT = {
  idle: ['ㅎㅇㅎㅇ', '언제 먹어요', '배고파졌다', '여기 어디임?', '사장님 손 빠르네', '설탕 냄새 나는 듯', '치과 광고인가요'],
  perfect: ['소리 실화냐', '바삭 ㄷㄷㄷ', 'ASMR 맛집', '이 소리에 구독함', '귀가 달다'],
  good: ['무난무난', '맛있겠다', '한 입만'],
  runny: ['줄줄 흐르네 ㅋㅋㅋ', '마이크 고장 나겠다', '설탕물 먹방'],
  lumpy: ['방금 이 깨진 소리?', '치과 가자 ㅋㅋㅋㅋ', '돌 먹방 레전드'],
  burnt: ['숯 먹방이네', '탄 냄새 여기까지 남', '건강 챙겨요']
};

const RANKS = [[0, '설탕 견습생'], [6, '시럽 알바생'], [13, '코팅 기술자'], [20, '바삭 명인'], [27, '탕후루 장인']];

if (typeof module !== 'undefined') module.exports = { FRUITS, STAGES, ENDLESS, UPGRADES, UP_COST, GUEST_TYPES, LINES, SPECIAL, REVIEWS, CHAT, RANKS };
