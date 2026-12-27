// 게임 자료: 얼룩, 세제, 옷, 단계. 좌표는 모두 360×400 옷 상자 기준.
const STAINS = {
  kimchi: { n: '김치국물', c: '#dd3d1a', d: '#a8260c', det: 0, tough: 1 },
  coffee: { n: '커피', c: '#8a5527', d: '#5b3210', det: 1, tough: 1 },
  pen: { n: '볼펜', c: '#2a49d0', d: '#1a2f94', det: 2, tough: 1.15 },
  oil: { n: '삼겹살 기름', c: '#d8a72e', d: '#a4790f', det: 3, tough: 1.1 },
  lip: { n: '립스틱', c: '#d3195f', d: '#96093f', det: 4, tough: 1.1 },
};
const DETS = [
  { n: '주방세제', s: 'kimchi', c: '#2f9e64' },
  { n: '식초물', s: 'coffee', c: '#b9772f' },
  { n: '알코올', s: 'pen', c: '#3d6fd8' },
  { n: '베이킹소다', s: 'oil', c: '#e0b02c' },
  { n: '클렌징폼', s: 'lip', c: '#dd5b8b' },
];
const COURSES = [{ n: '찬물', deg: 30, sec: 6 }, { n: '미온수', deg: 40, sec: 7 }, { n: '삶기', deg: 95, sec: 9 }];

// half: 오른쪽 반쪽 윤곽 [중심에서 x, y, 모서리 둥글기]. 왼쪽은 거울상.
// burn: 한자리에 대고 버티는 초, wr: 구김 수, pleat: 칼주름 선(중심 기준, 양쪽)
const GARMENTS = {
  shirt: { n: '와이셔츠', price: 3000, burn: 1.25, wr: 15, care: [1, 2], cols: ['#fbfcff', '#cfe3f8', '#fdeedd'],
    half: [[0, 40, 0], [36, 20, 8], [98, 42, 22], [164, 252, 10], [124, 268, 8], [90, 124, 10], [90, 378, 14], [0, 386, 0]] },
  uniform: { n: '교복 셔츠', price: 3500, burn: 1.2, wr: 14, care: [1, 2], cols: ['#fbfcff', '#e6f0fb'],
    half: [[0, 40, 0], [36, 20, 8], [100, 42, 20], [168, 138, 10], [126, 172, 8], [92, 130, 10], [94, 374, 14], [0, 382, 0]] },
  pants: { n: '정장 바지', price: 4000, burn: 1.1, wr: 9, care: [0, 1], cols: ['#d8c6a4', '#b4bccb', '#9db3d3'],
    half: [[0, 16, 0], [76, 16, 8], [84, 70, 20], [108, 382, 8], [36, 390, 8], [0, 128, 6]], pleat: [[42, 84, 72, 376]] },
  skirt: { n: '교복 치마', price: 5000, burn: 1.1, wr: 7, care: [1], cols: ['#b3c4d9', '#c9c3bb'],
    half: [[0, 46, 0], [78, 46, 8], [84, 78, 10], [164, 336, 16], [0, 356, 0]], pleat: [[22, 96, 42, 338], [58, 96, 112, 328]] },
  blouse: { n: '실크 블라우스', price: 7000, burn: 0.85, wr: 14, care: [0], soft: 1, cols: ['#fff3e2', '#dcf0e7', '#ffe3d8'],
    half: [[0, 46, 0], [36, 24, 10], [92, 42, 24], [168, 150, 60], [150, 246, 10], [118, 246, 8], [84, 132, 12], [76, 250, 60], [100, 372, 16], [0, 384, 0]] },
  jacket: { n: '면접 재킷', price: 9000, burn: 1, wr: 16, care: [0, 1], cols: ['#8fa3c6', '#b6b0a7'],
    half: [[0, 40, 0], [40, 18, 10], [112, 44, 24], [172, 276, 10], [128, 290, 8], [98, 148, 12], [106, 374, 34], [0, 384, 0]] },
  hanbok: { n: '한복 저고리', price: 12000, burn: 0.85, wr: 14, care: [0], soft: 1, cols: ['#ffe9a8', '#c4e8d6', '#fbd3da'],
    half: [[0, 112, 0], [32, 78, 10], [84, 92, 20], [176, 128, 8], [178, 226, 66], [120, 236, 50], [92, 196, 14], [102, 300, 26], [0, 316, 0]] },
  dress: { n: '웨딩드레스', price: 30000, burn: 0.9, wr: 22, care: [0], soft: 1, cols: ['#fffaf0'],
    half: [[0, 62, 12], [44, 34, 14], [66, 58, 12], [50, 158, 20], [96, 236, 60], [172, 374, 26], [0, 394, 0]] },
};
const GRID = { cw: 20, nx: 18, ny: 20 };

const CUSTS = {
  shirt: ['3층 김 대리', '자취 2년 차', '야근 중인 팀장', '첫 출근 신입'],
  uniform: ['2학년 반장', '급식 1등 주자', '필기왕 학생', '교복 물려받은 동생'],
  pants: ['칼퇴 꿈나무', '동창회 가는 삼촌', '발표 앞둔 대학생'],
  skirt: ['방송부 부장', '입학 앞둔 신입생', '합창단 알토'],
  blouse: ['소개팅 앞둔 손님', '상견례 준비생', '전시회 큐레이터'],
  jacket: ['면접 세 번째', '이직 준비생', '사회 보는 선배'],
  hanbok: ['세배 준비한 조카', '돌잔치 이모', '전 부치다 온 며느리', '차례상 총괄 사위'],
  dress: ['오늘의 신부'],
};
const SAY = {
  perfect: ['이거 새 옷 아니에요?', '종이도 베이겠는데요!', '사장님 손이 다리미네', '단골 도장 찍어 주세요!', '엄마가 못 알아보겠다'],
  good: ['깔끔하네요, 감사해요', '오 입을 만해요!', '이 정도면 합격', '역시 동네 세탁소'],
  meh: ['음… 멀리서 보면 괜찮네요', '겉옷으로 가려 볼게요', '여기 주름 아직 있는데요'],
  bad: ['이걸 입고 나가라고요?', '제 옷 맞아요…?', '변상해 주세요!'],
  burn: ['다리미 자국이 로고예요?', '타는 냄새가 여기서 났네!'],
  shrink: ['이거 제 조카 옷인데요?', '빨고 나니 아동복이네'],
  late: ['약속 늦겠어요, 그냥 갈게요!', '다른 데 맡길래요'],
};

// 주문 표기: '옷:얼룩들@직전 주문과의 간격'
const STAGES = [
  { n: '개업 첫날', wash: 1, pat: 80, tip: '얼룩에 맞는 세제를 고르고 솔로 문질러 주세요. 다리미는 멈추지 말고 계속 움직이기!', news: ['kimchi', 'coffee'],
    list: 'shirt:kimchi@0 shirt:coffee@16 shirt:kimchi,coffee@16' },
  { n: '볼펜과의 전쟁', wash: 1, pat: 78, tip: '가슴 주머니 볼펜이 또 터졌어요. 볼펜 자국에는 알코올입니다.', news: ['pen'],
    list: 'uniform:pen@0 shirt:coffee@14 uniform:pen,kimchi@14 uniform:pen,pen@14' },
  { n: '칼주름의 세계', wash: 2, pat: 76, tip: '바지의 점선을 따라 다리미를 밀면 칼주름이 섭니다. 세탁기도 두 대로 늘었어요.', news: ['pleat'],
    list: 'pants:coffee@0 pants:kimchi@11 shirt:pen,coffee@11 pants:kimchi@12 pants:pen,coffee@12' },
  { n: '회식 다음 날', wash: 2, pat: 72, tip: '삼겹살 기름은 베이킹소다로 잡습니다. 온 동네 셔츠에서 고기 냄새가 나요.', news: ['oil'],
    list: 'shirt:oil@0 pants:oil@11 shirt:oil,kimchi@11 shirt:oil,coffee@11 pants:kimchi,oil@11 shirt:oil,oil@11' },
  { n: '입학식 전날 밤', wash: 2, pat: 72, tip: '교복이 몰려옵니다. 치마 주름은 네 줄 모두 세워 주세요.', news: ['skirt'],
    list: 'uniform:pen@0 skirt:kimchi@10 uniform:kimchi@10 skirt:coffee@11 uniform:pen,oil@10 skirt:pen@11 uniform:coffee,pen@10' },
  { n: '소개팅 하루 전', wash: 2, pat: 66, tip: '실크는 살살 문질러야 보풀이 안 생기고, 열에도 금방 탑니다. 립스틱에는 클렌징폼!', news: ['lip', 'soft'],
    list: 'blouse:lip@0 shirt:lip@11 blouse:coffee@11 pants:oil,lip@11 blouse:lip,kimchi@11 shirt:coffee,lip@10 blouse:lip,pen@11' },
  { n: '장마철 비상', wash: 2, pat: 66, tip: '눅눅해서 진한 구김이 많아요. 진한 구김에는 스팀을 치익! 다 된 빨래는 금방 구겨집니다.', news: ['steam'], hard: 0.45, rot: 2,
    list: 'shirt:coffee@0 pants:kimchi@10 uniform:pen,coffee@10 blouse:oil@11 skirt:coffee@10 shirt:kimchi,oil@10 pants:lip,coffee@10 blouse:kimchi@11' },
  { n: '면접 시즌', wash: 3, pat: 60, tip: '한 벌에 인생이 걸렸답니다. 재킷은 비싼 만큼 변상도 비싸요. 세탁기 세 대를 모두 돌리세요.', news: ['jacket'], hard: 0.2,
    list: 'jacket:coffee@0 shirt:pen@9 jacket:kimchi@10 pants:coffee@9 jacket:pen,oil@10 shirt:lip,kimchi@9 pants:oil@9 jacket:lip,coffee@10' },
  { n: '명절 한복 대목', wash: 3, pat: 60, tip: '전 부치던 기름과 식혜 옆 커피까지. 저고리는 찬물에 살살, 다림질은 짧게!', news: ['hanbok'], hard: 0.2,
    list: 'hanbok:oil@0 shirt:oil,kimchi@9 hanbok:kimchi@10 skirt:pen@9 hanbok:coffee,oil@10 jacket:kimchi@9 hanbok:lip,kimchi@10 pants:oil@9 hanbok:oil,coffee@10' },
  { n: '결혼식 날 아침', wash: 3, pat: 60, tip: '하객 옷이 몰린 아침, 마지막에 웨딩드레스가 옵니다. 드레스를 태우면 동네 전설이 됩니다.', news: ['dress'], hard: 0.25,
    list: 'jacket:coffee@0 shirt:kimchi,pen@8 blouse:lip@9 pants:oil@8 hanbok:kimchi@9 shirt:coffee,lip@8 jacket:oil@9 skirt:pen@8 blouse:coffee,oil@9 dress:kimchi,lip,coffee@8' },
];
STAGES.forEach((s, i) => { s.no = i + 1; });
const ENDLESS = { n: '무한 영업', no: 0, wash: 3, endless: true, hard: 0.2, pat: 72, tip: '손님은 끝없이 오고 점점 급해집니다. 하트 세 개를 잃으면 셔터를 내립니다.', news: [] };
const NEWS = {
  pleat: ['칼주름', '점선을 따라 다리미를 밀면 주름이 섭니다'],
  skirt: ['주름치마', '점선이 네 줄, 전부 세워야 완성입니다'],
  soft: ['살살 옷감', '빠르게 문지르면 보풀이 생깁니다'],
  steam: ['진한 구김', '스팀을 켠 동안 훨씬 잘 펴집니다'],
  jacket: ['면접 재킷', '비싼 옷이라 변상금도 큽니다'],
  hanbok: ['한복 저고리', '찬물에 살살, 다림질은 짧게'],
  dress: ['웨딩드레스', '얼룩 셋에 구김 한가득, 값은 3만 원'],
};
const GEAR = [
  { need: 6, id: 'brush', n: '왕솔', d: '솔이 넓어져요' },
  { need: 12, id: 'motor', n: '급속 모터', d: '세탁이 20% 빨라요' },
  { need: 18, id: 'plate', n: '세라믹 열판', d: '옷이 천천히 타요' },
  { need: 24, id: 'tank', n: '큰 물통', d: '스팀이 4번까지' },
];
if (typeof module !== 'undefined') module.exports = { STAINS, DETS, COURSES, GARMENTS, GRID, CUSTS, SAY, STAGES, ENDLESS, NEWS, GEAR };
