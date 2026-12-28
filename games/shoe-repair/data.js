'use strict';
/* 손님, 구두, 작업 순서, 난이도 */
const STEP = {
  grind: { name: '굽 깎기', sec: 14 },
  heel: { name: '새 굽', sec: 14 },
  stitch: { name: '박음질', sec: 15 },
  polish: { name: '구두약', sec: 14 },
  wash: { name: '때 빼기', sec: 14 },
  brush: { name: '광내기', sec: 11 },
};

const COLORS = {
  black: { b: '#26282e', d: '#0c0d10', l: '#4d525c', r: '#aebfca' },
  brown: { b: '#7d4220', d: '#43200d', l: '#b06a38', r: '#ffd9b0' },
  tan: { b: '#a9642c', d: '#643311', l: '#d9924f', r: '#ffe6c4' },
  wine: { b: '#701c2a', d: '#360910', l: '#a43a48', r: '#ffc9cc' },
  red: { b: '#c4202b', d: '#6f0c14', l: '#ec5a55', r: '#ffe0dc' },
  white: { b: '#edf0f1', d: '#a9b5bb', l: '#ffffff', r: '#ffffff', pale: 1 },
  ivory: { b: '#efe6d6', d: '#b5a58f', l: '#fffaf0', r: '#ffffff', pale: 1 },
  olive: { b: '#5d6240', d: '#2e3220', l: '#8b9166', r: '#e6ebc4' },
};

/* grind: wear(mm, +는 오른쪽이 닳음) wob(손떨림 도) rate(깎이는 속도) half(굽 반폭)
   heel: bpm, bars(8분음표 자리), slide(굽 움직임 속도)
   stitch: n(땀 수) amp(휘어짐)  polish: swirl(결 꼬임)  brush: bpm */
const JOBS = [
  { id: 1, title: '면접용 검정 구두', shoe: 'oxford', color: 'black', steps: ['grind', 'heel'], time: 50,
    who: { name: '취업 준비생', hair: 'short', hairC: '#1d1b1c', skin: '#f2c9a5', top: 'suit', topC: '#2c3a57' },
    ask: '면접이 11시예요. 굽이 한쪽만 닳아서 자꾸 기울어요.', ok: '똑바로 서지네요. 붙고 올게요!', bad: '아직도 살짝 기울어요…',
    grind: { wear: 6, wob: 0.5, rate: 9, half: 150 }, heel: { bpm: 84, bars: [[0, 2, 4, 6]], slide: 1.5 } },
  { id: 2, title: '영업부 밤색 로퍼', shoe: 'loafer', color: 'brown', steps: ['polish', 'brush'], time: 46,
    who: { name: '영업 사원', hair: 'part', hairC: '#2b2320', skin: '#e9b78e', top: 'shirt', topC: '#8fb7d9' },
    ask: '하루 2만 보 걷는 신발입니다. 광 좀 내 주세요.', ok: '얼굴이 비치네요. 계약 되겠는데요?', bad: '음, 아직 뿌연데요…',
    polish: { swirl: 0 }, brush: { bpm: 92 } },
  { id: 3, title: '배달 학생 흰 운동화', shoe: 'sneaker', color: 'white', steps: ['stitch', 'wash'], time: 50,
    who: { name: '배달 알바생', hair: 'cap', hairC: '#c4202b', skin: '#f0c39b', top: 'hood', topC: '#4c5a63' },
    ask: '옆구리가 터졌어요. 하얗게도 될까요?', ok: '와, 새 신발 산 줄 알겠어요.', bad: '발가락이 또 나올 것 같아요…',
    stitch: { n: 12, amp: 26 }, wash: { swirl: 0.25 } },
  { id: 4, title: '합창단 빨간 하이힐', shoe: 'pump', color: 'red', steps: ['grind', 'heel', 'brush'], time: 60,
    who: { name: '합창단 단장', hair: 'perm', hairC: '#3a2622', skin: '#f3cdae', top: 'blouse', topC: '#7a3f86' },
    ask: '공연이 오늘이에요. 걸을 때마다 딱딱 소리가 나요.', ok: '이제 노래 소리만 나겠네요.', bad: '무대에서 삐끗하면 어쩌죠…',
    grind: { wear: -5, wob: 1.5, rate: 11, half: 92 }, heel: { bpm: 92, bars: [[0, 2, 3, 4, 6]], slide: 2.1 }, brush: { bpm: 100 } },
  { id: 5, title: '사진 기사 첼시 부츠', shoe: 'chelsea', color: 'tan', steps: ['grind', 'heel', 'polish'], time: 62,
    who: { name: '사진 기사', hair: 'long', hairC: '#4b3526', skin: '#e7b48b', top: 'vest', topC: '#6b6f58' },
    ask: '무릎 꿇고 찍다 보니 굽이 이 모양이에요.', ok: '이 광은 사진으로 남겨야겠어요.', bad: '렌즈보다 뿌옇네요…',
    grind: { wear: 8, wob: 1.9, rate: 10, half: 150 }, heel: { bpm: 96, bars: [[0, 1, 2, 4, 6]], slide: 2.3 }, polish: { swirl: 0.35 } },
  { id: 6, title: '국어 선생님 자주색 더비', shoe: 'derby', color: 'wine', steps: ['stitch', 'polish', 'brush'], time: 58,
    who: { name: '국어 선생님', hair: 'bob', hairC: '#2a2224', skin: '#f4d0b2', top: 'cardigan', topC: '#3f7a6a', glasses: 1 },
    ask: '교단에서 앞코를 자꾸 차서요. 결 따라 부탁드려요.', ok: '참 잘했어요 도장 드릴게요.', bad: '다시 써 오라고 하고 싶네요…',
    stitch: { n: 15, amp: 48 }, polish: { swirl: 0.55 }, brush: { bpm: 108 } },
  { id: 7, title: '총무님 등산화', shoe: 'hiking', color: 'olive', steps: ['stitch', 'grind', 'heel'], time: 60,
    who: { name: '산악회 총무', hair: 'visor', hairC: '#6c6a69', skin: '#dda47a', top: 'zip', topC: '#e0562f' },
    ask: '내일 산행인데 옆이 벌어졌네. 막걸리 살게요!', ok: '이걸로 정상까지 한 번에 간다!', bad: '하산할 때 불안한데…',
    stitch: { n: 17, amp: 62 }, grind: { wear: -9, wob: 2.7, rate: 12, half: 150 }, heel: { bpm: 104, bars: [[0, 2, 3, 6], [0, 1, 4, 6]], slide: 2.7 } },
  { id: 8, title: '예식용 아이보리 구두', shoe: 'mary', color: 'ivory', steps: ['stitch', 'polish', 'brush'], time: 54,
    who: { name: '예비 신부', hair: 'bun', hairC: '#3b2a24', skin: '#f7d6bd', top: 'dress', topC: '#f6f1ea' },
    ask: '식장이 두 정거장 거리예요. 얼룩은 절대 안 돼요.', ok: '오늘 제일 빛나는 건 구두네요.', bad: '드레스로 가리면 될까요…',
    stitch: { n: 18, amp: 76 }, polish: { swirl: 0.8 }, brush: { bpm: 116 } },
  { id: 9, title: '야간 경비원 워커', shoe: 'walker', color: 'black', steps: ['grind', 'heel', 'stitch', 'polish', 'brush'], time: 84,
    who: { name: '야간 경비원', hair: 'guard', hairC: '#27354a', skin: '#d99f74', top: 'uniform', topC: '#33465f' },
    ask: '밤새 순찰 도는 구두입니다. 통째로 손봐 주십쇼.', ok: '손전등이 필요 없겠습니다!', bad: '오늘 밤은 조심히 걸어야겠군요…',
    grind: { wear: 10, wob: 3.3, rate: 13, half: 150 }, heel: { bpm: 112, bars: [[0, 1, 2, 4, 5, 6]], slide: 3 }, stitch: { n: 18, amp: 70 }, polish: { swirl: 0.7 }, brush: { bpm: 120 } },
  { id: 10, title: '역장님 30년 구두', shoe: 'wing', color: 'brown', steps: ['grind', 'heel', 'stitch', 'polish', 'brush'], time: 76,
    who: { name: '은퇴하는 역장', hair: 'station', hairC: '#1f2a44', skin: '#e3ad84', top: 'uniform', topC: '#1f2a44', grey: 1 },
    ask: '오늘이 마지막 근무야. 막차는 이 구두로 배웅하고 싶네.', ok: '30년 전 첫 출근 날 같구먼. 고맙네.', bad: '정든 구두라 그런가, 손이 많이 가지…',
    grind: { wear: -11, wob: 4, rate: 14, half: 150 }, heel: { bpm: 116, bars: [[0, 2, 3, 5, 6], [0, 1, 3, 4, 6]], slide: 3.3 }, stitch: { n: 21, amp: 84 }, polish: { swirl: 1 }, brush: { bpm: 126 } },
];

const REGULARS = [
  { key: 'tteok', who: { name: '떡집 사장님', hair: 'perm', hairC: '#54423c', skin: '#eebd97', top: 'apron', topC: '#d8788f' }, ask: ['시루 옮기다 굽이 나갔어.', '떡 한 접시 놓고 갈게.', '오늘도 부탁해, 급해!'] },
  { key: 'bank', who: { name: '은행 대리', hair: 'part', hairC: '#1f1d20', skin: '#f3cba8', top: 'suit', topC: '#394a63', glasses: 1 }, ask: ['점심시간이 10분 남았어요.', '창구가 다 반짝여야 해서요.', '늘 하던 대로 부탁드려요.'] },
  { key: 'dance', who: { name: '탱고 강사', hair: 'bun', hairC: '#191617', skin: '#e2ab82', top: 'dress', topC: '#b3202e' }, ask: ['회전할 때 걸려요.', '오늘 발표회예요!', '스텝이 다시 가벼워지게요.'] },
  { key: 'guard', who: { name: '건물 관리인', hair: 'guard', hairC: '#46515c', skin: '#d5996e', top: 'uniform', topC: '#5a6a78' }, ask: ['계단만 하루 40층입니다.', '또 왔습니다, 허허.', '튼튼하게만 해 주십쇼.'] },
  { key: 'band', who: { name: '밴드 베이시스트', hair: 'long', hairC: '#7a2f5f', skin: '#f5d2b6', top: 'hood', topC: '#24262b' }, ask: ['박자 맞춰 페달 밟다 닳았어요.', '공연 두 시간 전이에요.', '망치 소리 좋네요.'] },
  { key: 'grandpa', who: { name: '바둑 어르신', hair: 'bald', hairC: '#c9c6c2', skin: '#e6b48f', top: 'cardigan', topC: '#8a6a45', grey: 1, glasses: 1 }, ask: ['천천히 하게. 아니, 빨리 하게.', '한 수만 물러 주게나.', '이 집이 제일 낫더라고.'] },
  { key: 'intern', who: { name: '인턴 사원', hair: 'bob', hairC: '#503325', skin: '#f6d3b8', top: 'blouse', topC: '#e7b93b' }, ask: ['첫 회식이라 떨려요.', '선배가 여기 알려 줬어요.', '이번 달도 살아남았어요.'] },
  { key: 'driver', who: { name: '버스 기사님', hair: 'station', hairC: '#3d5a48', skin: '#d9a077', top: 'shirt', topC: '#9cc4b0' }, ask: ['배차 간격 안에 됩니까?', '페달 밟는 쪽만 닳아요.', '다음 차 나가기 전에요!'] },
];
const SHOE_NAME = { oxford: '구두', loafer: '로퍼', sneaker: '운동화', pump: '하이힐', chelsea: '첼시 부츠', derby: '더비', hiking: '등산화', mary: '스트랩 구두', walker: '워커', wing: '윙팁' };
const COLOR_NAME = { black: '검정', brown: '밤색', tan: '황갈색', wine: '자주색', red: '빨간', white: '흰', ivory: '아이보리', olive: '올리브색' };

function regularJob(n, lastKey) {
  const R = a => a[Math.floor(Math.random() * a.length)];
  let g; do g = R(REGULARS); while (g.key === lastKey);
  const shoe = R(['oxford', 'loafer', 'sneaker', 'pump', 'chelsea', 'derby', 'hiking', 'mary', 'walker', 'wing']);
  const color = shoe === 'sneaker' ? 'white' : shoe === 'hiking' ? 'olive' : R(['black', 'brown', 'tan', 'wine'].concat(shoe === 'pump' || shoe === 'mary' ? ['red', 'ivory'] : []));
  const d = Math.min(1, n / 14), sneaker = shoe === 'sneaker';
  const sets = sneaker ? [['stitch'], ['wash'], ['stitch', 'wash']]
    : [['grind', 'heel'], ['stitch'], ['polish', 'brush'], ['stitch', 'brush'], ['grind', 'heel', 'brush'], ['stitch', 'polish', 'brush']];
  const steps = R(n < 3 ? sets.filter(s => s.length < 3) : sets);
  const beats = [[0, 2, 4, 6], [0, 2, 3, 4, 6], [0, 1, 2, 4, 6], [0, 2, 3, 5, 6], [0, 1, 4, 5, 6]];
  return {
    regular: g.key, title: g.who.name + ' ' + COLOR_NAME[color] + ' ' + SHOE_NAME[shoe], shoe, color, steps, who: g.who, ask: R(g.ask),
    ok: '역시 단골집이 최고야!', bad: '오늘은 좀 아쉽네…',
    time: Math.round(steps.reduce((s, k) => s + STEP[k].sec, 0) * (1.5 - 0.5 * d)) + 4,
    grind: { wear: (Math.random() < 0.5 ? -1 : 1) * (5 + 6 * d), wob: 0.7 + 2.8 * d, rate: 10 + 4 * d, half: shoe === 'pump' || shoe === 'mary' ? 92 : 150 },
    heel: { bpm: 88 + 28 * d, bars: [n < 2 ? beats[0] : R(beats)], slide: 1.6 + 1.6 * d },
    stitch: { n: 11 + Math.round(8 * d), amp: 30 + 50 * d }, polish: { swirl: d }, wash: { swirl: d }, brush: { bpm: 94 + 30 * d },
  };
}
const RANKS = [[27, '거울광 명장'], [20, '수선 장인'], [10, '숙련 수선공'], [1, '견습 수선공'], [0, '첫 출근']];
const rankOf = n => RANKS.find(r => n >= r[0])[1];
if (typeof module !== 'undefined') module.exports = { JOBS, STEP, regularJob };
