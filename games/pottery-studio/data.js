'use strict';
/* 유약 가루: 곱셈으로 섞이는 물감처럼 계산한다 */
const POWDERS = [
  { id: 'white', name: '백유', rgb: [244, 242, 232] },
  { id: 'green', name: '구리', rgb: [52, 142, 104] },
  { id: 'iron', name: '철', rgb: [122, 52, 26] },
  { id: 'blue', name: '코발트', rgb: [30, 62, 158] },
  { id: 'ash', name: '재', rgb: [214, 168, 70] },
];
function blend(n) {
  let sum = 0; const l = [0, 0, 0];
  n.forEach((k, i) => { sum += k; POWDERS[i].rgb.forEach((v, c) => { l[c] += k * Math.log(v / 255); }); });
  return sum ? l.map((v) => 255 * Math.exp(v / sum)) : null;
}
function lab(rgb) {
  const [r, g, b] = rgb.map((v) => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; });
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const colorMatch = (a, b) => { if (!a || !b) return 0; const p = lab(a), q = lab(b); return Math.round(100 * clamp(1 - (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) - 1) / 36, 0, 1)); };

/* 손님 생김새. 그림은 people.js 가 그린다 */
const PEOPLE = {
  granny: { skin: '#eebf9b', hair: 'perm', hc: '#d9d6cf', top: '#a63d57', brow: '#a8a29a', wrinkle: 1 },
  student: { skin: '#f3c9a6', hair: 'messy', hc: '#2a2320', top: '#7d8894', hood: 1 },
  hiker: { skin: '#d99c74', hair: 'cap', hc: '#4c4642', cap: '#e0522f', top: '#2f8f83', stubble: 1 },
  worker: { skin: '#f4cdae', hair: 'bob', hc: '#4a2c20', top: '#f1f2ee', collar: '#3d5a8c' },
  bride: { skin: '#f6d2b5', hair: 'long', hc: '#6b3d28', top: '#e8a33d' },
  owner: { skin: '#e4ad86', hair: 'short', hc: '#241f1e', top: '#24303d', apron: '#c8452e' },
  aunt: { skin: '#efc09c', hair: 'perm', hc: '#3a2622', top: '#7b4a8f', earring: 1 },
  collector: { skin: '#e8b993', hair: 'bald', hc: '#c9c5bd', top: '#5b4a36', glasses: 1, brow: '#c9c5bd', wrinkle: 1 },
  doctor: { skin: '#eebd96', hair: 'side', hc: '#5a5552', top: '#f4f4ef', collar: '#6c8f6a', glasses: 1 },
  chief: { skin: '#e2a97f', hair: 'short', hc: '#6b6661', top: '#d9c23a', collar: '#ffffff', stubble: 1 },
  potter: { skin: '#f0c19a', hair: 'bun', hc: '#33241f', band: '#f3b62e', top: '#e9ece4', apron: '#33627f' },
};

/* 10단계. pts 는 [높이 비율, 반지름], mix 는 정답 숟갈 수(가루 순서와 같음) */
const STAGES = [
  { name: '찻잔', who: 'granny', H: 84, pts: [[0, 26], [0.12, 30], [0.45, 45], [1, 52]], mix: [2, 1, 0, 0, 0], jars: [0, 1],
    say: '믹스커피도 찻잔에 타면 다방 커피지. 하나 빚어 줘요.', good: '손에 착 감기네. 설탕은 두 숟갈이야.', bad: '이건 간장 종지로 쓸게요.' },
  { name: '국그릇', who: 'student', H: 74, pts: [[0, 34], [0.14, 37], [0.5, 68], [1, 82]], mix: [2, 0, 1, 0, 0], jars: [0, 1, 2],
    say: '냄비째 먹다가 엄마한테 들켰어요. 국그릇 하나만요.', good: '라면 먹고 밥까지 말아도 되겠어요!', bad: '그냥 냄비 뚜껑에 먹을게요.' },
  { name: '막걸리 사발', who: 'hiker', H: 66, pts: [[0, 30], [0.16, 32], [0.34, 58], [0.75, 80], [1, 84]], mix: [3, 0, 0, 0, 2], jars: [0, 2, 4], foot: 1,
    say: '하산하고 딱 한 사발. 진짜 딱 한 사발만이에요.', good: '크기 좋고! 한 사발이 두 잔이네.', bad: '이건 등산용 국자 아닌가요?' },
  { name: '꽃병', who: 'worker', H: 150, pts: [[0, 36], [0.3, 60], [0.55, 54], [0.8, 28], [1, 38]], mix: [2, 0, 0, 1, 0], jars: [0, 1, 3], foot: 1,
    say: '꽃은 받았는데 꽃병이 없어서 페트병에 꽂아 놨어요.', good: '페트병은 오늘부로 분리수거합니다.', bad: '페트병이 조금 더 나은 것 같아요.' },
  { name: '달항아리', who: 'bride', H: 154, pts: [[0, 38], [0.18, 66], [0.5, 90], [0.82, 66], [0.94, 44], [1, 46]], mix: [4, 0, 0, 0, 1], jars: [0, 3, 4], foot: 1, wind: 1,
    say: '거실에 두면 복이 온대요. 신혼집이라 거실이 없긴 해요.', good: '방 안에 보름달이 떴어요!', bad: '이 달은… 월식인가요?' },
  { name: '술병', who: 'owner', H: 176, pts: [[0, 40], [0.12, 47], [0.38, 58], [0.62, 36], [0.82, 16], [0.93, 17], [1, 25]], mix: [1, 2, 0, 1, 0], jars: [0, 1, 2, 3], foot: 1, bare: [0.6, 0.68], wind: 1,
    say: '단골이 병을 자꾸 가져가요. 예쁘되, 너무 예쁘진 않게요.', good: '큰일 났네. 이건 내가 가져갈래요.', bad: '이건 아무도 안 가져가겠네. 합격?' },
  { name: '굽 높은 제기', who: 'aunt', H: 112, pts: [[0, 46], [0.1, 38], [0.3, 17], [0.55, 18], [0.72, 52], [0.88, 82], [1, 88]], mix: [2, 0, 2, 0, 1], jars: [0, 2, 3, 4], foot: 1, wind: 1,
    say: '제사상 사과가 자꾸 굴러떨어져요. 올해는 막아야 해요.', good: '사과 다섯 개도 끄떡없겠네!', bad: '올해도 사과는 굴러가겠구나.' },
  { name: '매병', who: 'collector', H: 196, pts: [[0, 38], [0.25, 40], [0.55, 60], [0.78, 80], [0.9, 58], [0.95, 25], [1, 28]], mix: [3, 2, 0, 0, 1], jars: [0, 1, 3, 4], foot: 1, bare: [0.3, 0.37], wind: 2,
    say: '감정 프로에 나온 것처럼 빚어 주게. 새것 티는 덜 나게.', good: '허허, 감정가는 내 마음속에 있네.', bad: '감정 결과… 마음만 받겠네.' },
  { name: '호리병', who: 'doctor', H: 190, pts: [[0, 38], [0.2, 64], [0.36, 60], [0.55, 22], [0.7, 38], [0.8, 34], [0.92, 13], [1, 17]], mix: [0, 1, 3, 1, 0], jars: [0, 1, 2, 3, 4], foot: 1, bare: [0.52, 0.58], wind: 2,
    say: '간판에 호리병을 그려 놨더니 다들 실물을 보자고 해요.', good: '간판보다 실물이 낫습니다. 처방 끝.', bad: '간판을 바꾸는 게 빠르겠습니다.' },
  { name: '잔치 꽃항아리', who: 'chief', H: 204, pts: [[0, 50], [0.08, 38], [0.18, 40], [0.45, 80], [0.62, 72], [0.78, 34], [0.88, 34], [1, 66]], mix: [2, 1, 0, 2, 1], jars: [0, 1, 2, 3, 4], foot: 1, bare: [0.74, 0.8], wind: 3,
    say: '동네 잔치 한가운데 놓을 거예요. 부담은 갖지 말고 잘.', good: '올해 잔치는 이걸로 끝났습니다. 만세!', bad: '화분… 화분으로 소개하겠습니다.' },
];
STAGES.forEach((s, i) => { s.n = i + 1; s.r = curve(s.pts); s.rgb = blend(s.mix); s.hard = i / 9; });

/* 무한 주문: 모양은 기본형을 비틀고 색과 가마는 새로 정한다 */
const EXTRA = [
  ['급해요. 시어머니가 지하철역이래요.', '살았다! 역까지 뛰어가 자랑할게요.', '그냥 밥 먹고 오시라고 할게요.'],
  ['집들이 선물인데 제 것도 하나 갖고 싶어지게요.', '선물은 휴지로 바꾸고 이건 제가 가질게요.', '역시 집들이는 휴지죠.'],
  ['고양이가 깬 그릇이랑 똑같이요. 고양이는 모르게요.', '고양이가 벌써 노려보네요. 완벽해요.', '고양이가 비웃는데요.'],
  ['동창회에 들고 갈 거예요. 잘 사는 척 좀 하려고요.', '이 정도면 건물주로 봐 주겠어요.', '동창회는 화상으로 참석할래요.'],
  ['제 첫 월급으로 저한테 사 주는 그릇이에요.', '다음 월급도 여기서 쓰겠습니다.', '월급은 저축하는 게 맞았어요.'],
  ['사진 잘 받는 걸로요. 음식은 배달시킬 거예요.', '배달 음식이 코스 요리가 됐어요!', '필터를 세 개쯤 써야겠네요.'],
  ['화분으로 쓰면 혼날까요? 일단 빚어 주세요.', '아까워서 흙을 못 넣겠어요.', '흙에서 와서 흙으로 돌아가네요.'],
];
function endlessOrder(n) {
  const R = Math.random, hard = clamp(n / 14, 0, 1), top = Math.min(STAGES.length, 4 + n), base = STAGES[(R() * top) | 0];
  const kw = 0.9 + R() * 0.2, pts = base.pts.map(([t, r], i) => [t, clamp(r * kw * (0.94 + R() * 0.12), 13, 92)]);
  const H = Math.round(clamp(base.H * (0.9 + R() * 0.18), 62, 206));
  const pool = [0, 1, 2, 3, 4].sort(() => R() - 0.5), jars = pool.slice(0, Math.min(5, 3 + ((n / 4) | 0))).sort();
  const mix = [0, 0, 0, 0, 0]; let left = 3 + ((R() * (hard > 0.4 ? 4 : 2)) | 0);
  jars.slice().sort(() => R() - 0.5).slice(0, hard > 0.5 ? 3 : 2).forEach((j, i, a) => { const k = i === a.length - 1 ? left : 1 + ((R() * (left - (a.length - 1 - i))) | 0); mix[j] = k; left -= k; });
  const keys = Object.keys(PEOPLE).filter((k) => k !== 'potter'), t = EXTRA[(R() * EXTRA.length) | 0];
  const bare = hard > 0.25 && R() < 0.5 ? (() => { const a = 0.35 + R() * 0.3; return [a, a + 0.08]; })() : undefined;
  return { n: 0, name: base.name, who: keys[(R() * keys.length) | 0], H, pts, mix, jars, foot: 1, bare, wind: Math.round(hard * 3), say: t[0], good: t[1], bad: t[2], hard };
}
function hydrate(o) { o.r = curve(o.pts); o.rgb = blend(o.mix); return o; }
const RANKS = [[27, '가마의 주인'], [18, '물레 장인'], [8, '동네 도예가'], [0, '흙 만지는 수습생']];
const rankOf = (stars) => RANKS.find(([n]) => stars >= n)[1];
