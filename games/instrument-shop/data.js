'use strict';
/* 악기, 손님, 단계 난이도 */
const STEP = { clean: '지판 닦기', string: '줄 갈기', bridge: '브릿지', tune: '조율' };

/* 좌표는 악기 앞면 기준. x=0 이 가운데, y 는 머리에서 아래로 */
const INST = {
  uke: { name: '우쿨렐레', n: 4, note: ['솔', '도', '미', '라'], abc: ['G', 'C', 'E', 'A'], f: [392, 261.63, 329.63, 440], w: [2.6, 3.6, 3, 2.4], col: ['#fffdf2', '#fffdf2', '#fffdf2', '#fffdf2'], tone: 'nylon',
    nutY: 205, nutW: 66, brY: 690, brW: 78, tail: 14, posts: [[-30, 150], [-26, 72], [26, 72], [30, 150]], knob: 92, fb: { y0: 211, y1: 505, w0: 86, w1: 98 }, box: [-190, 0, 380, 830], play: [-150, 480, 300, 260], fix: '새들' },
  guitar: { name: '통기타', n: 6, note: ['미', '라', '레', '솔', '시', '미'], abc: ['E', 'A', 'D', 'G', 'B', 'E'], f: [82.41, 110, 146.83, 196, 246.94, 329.63], w: [5, 4.3, 3.6, 3, 2.3, 1.9], col: ['#d99a52', '#d99a52', '#dba566', '#e0b27c', '#e9edf2', '#e9edf2'], tone: 'steel',
    nutY: 235, nutW: 80, brY: 905, brW: 96, tail: 22, posts: [[-36, 188], [-32, 121], [-27, 54], [27, 54], [32, 121], [36, 188]], knob: 100, fb: { y0: 241, y1: 632, w0: 100, w1: 116 }, box: [-240, 0, 480, 1150], play: [-190, 600, 380, 350], fix: '새들' },
  violin: { name: '바이올린', n: 4, note: ['솔', '레', '라', '미'], abc: ['G', 'D', 'A', 'E'], f: [196, 293.66, 440, 659.25], w: [3.8, 3.2, 2.7, 1.8], col: ['#dfe6ee', '#dfe6ee', '#dfe6ee', '#fff'], tone: 'pizz',
    nutY: 285, nutW: 46, brY: 850, brW: 72, tail: 62, posts: [[-9, 243], [-8, 172], [8, 137], [9, 208]], knob: 90, fb: { y0: 291, y1: 705, w0: 62, w1: 92 }, box: [-190, 0, 380, 1160], play: [-150, 660, 300, 250], fix: '브릿지' },
  gaya: { name: '가야금', n: 12, note: ['솔', '도', '레', '솔', '라', '도', '레', '미', '솔', '라', '도', '레'], abc: ['G', 'C', 'D', 'G', 'A', 'C', 'D', 'E', 'G', 'A', 'C', 'D'], f: [98, 130.81, 146.83, 196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33], w: [4.6, 4.2, 4, 3.6, 3.4, 3.1, 2.9, 2.7, 2.4, 2.2, 2, 1.8], col: Array(12).fill('#ffe9ad'), tone: 'silk',
    nutY: 130, nutW: 286, brY: 0, brW: 286, tailY: 1010, posts: Array.from({ length: 12 }, (_, i) => [-143 + i * 26, i % 2 ? 62 : 88]), fb: { y0: 150, y1: 760, w0: 330, w1: 330 }, box: [-200, 0, 400, 1230], play: [-190, 130, 380, 330], anj: true, fix: '안족' },
  hae: { name: '해금', n: 2, note: ['중현', '유현'], abc: ['A♭', 'E♭'], f: [207.65, 311.13], w: [3.8, 2.8], col: ['#ffe19a', '#ffe19a'], tone: 'silk',
    nutY: 345, nutW: 26, brY: 800, brW: 34, tail: 86, posts: [[2, 108], [24, 214]], knob: 112, one: true, fb: null, box: [-190, 0, 380, 960], play: [-150, 420, 300, 300], fix: '원산' },
};
for (const k in INST) INST[k].id = k;

/* off: 틀어진 줄 [번호, 센트]. broke: 끊어진 줄. br: 브릿지 양 끝 오차
   tol: 허용 오차(센트) slip: 풀어서 맞추면 밀리는 정도 pull: 옆줄이 끌려가는 정도 snap: 끊어지는 한계 */
const JOBS = [
  { id: 1, title: '재롱잔치 우쿨렐레', inst: 'uke', wood: 'koa', steps: ['tune'], time: 45, tol: 12, slip: 0, pull: 0, snap: 190, off: [[1, -70], [3, -45]], when: '재롱잔치',
    who: { name: '유치원 선생님', hair: 'bun', hairC: '#3b2418', skin: '#f3c9a4', top: '#ffd34d', deco: 'apron' }, ask: '반주만 하면 아이들이 귀를 막아요. 두 줄이 풀린 것 같아요.', ok: '이제 아이들이 춤추겠어요!', bad: '아직도 귀를 막을 것 같아요…' },
  { id: 2, title: '창고에서 나온 통기타', inst: 'guitar', wood: 'spruce', steps: ['clean', 'tune'], time: 65, tol: 12, slip: 0.1, pull: 0, snap: 180, off: [[0, -80], [2, 55], [5, -60]], when: '동아리 모임',
    who: { name: '복학생', hair: 'crop', hairC: '#1c1a1d', skin: '#e4b088', top: '#5c6d3f', deco: 'hood' }, ask: '군대 간 사이 창고에서 2년을 잤어요. 지판에 뭐가 자란 것 같은데요.', ok: '전역한 기타 같네요!', bad: '아직 창고 냄새가 나요…' },
  { id: 3, title: '동생이 뜯은 우쿨렐레', inst: 'uke', wood: 'pink', steps: ['string', 'tune'], time: 65, tol: 11, slip: 0.12, pull: 0, snap: 175, broke: [2], off: [[0, 60]], when: '음악 수행평가',
    who: { name: '초등학생', hair: 'bob', hairC: '#2a1b16', skin: '#f6cfae', top: '#ff8fa8', deco: 'pin' }, ask: '동생이 줄을 파스타처럼 잡아당겼어요. 5교시가 수행평가예요!', ok: '동생 손 안 닿는 데 둘게요!', bad: '이러면 저 도레미도 못 쳐요…' },
  { id: 4, title: '콩쿠르 바이올린', inst: 'violin', wood: 'amber', steps: ['bridge', 'tune'], time: 65, tol: 10, slip: 0.18, pull: 0, snap: 165, br: [38, -26], off: [[0, -65], [2, 40], [3, -50]], when: '콩쿠르',
    who: { name: '콩쿠르 나가는 중학생', hair: 'pony', hairC: '#201820', skin: '#f2c6a2', top: '#26305c', deco: 'ribbon' }, ask: '넘어지면서 브릿지가 밀렸어요. 엄마는 아직 몰라요.', ok: '엄마한테는 비밀이에요!', bad: '이건 엄마가 바로 알 것 같아요…' },
  { id: 5, title: '축가 부탁받은 기타', inst: 'guitar', wood: 'sunburst', steps: ['clean', 'string', 'tune'], time: 95, tol: 9, slip: 0.2, pull: 0, snap: 160, broke: [4], off: [[1, 50], [3, -70]], when: '예식',
    who: { name: '축가 맡은 회사원', hair: 'part', hairC: '#282021', skin: '#e9b88f', top: '#3f4a63', deco: 'tie' }, ask: '친구 결혼식 축가인데 어젯밤 연습하다 줄이 끊어졌어요.', ok: '신랑보다 제가 떨려요. 다녀올게요!', bad: '이대로면 우정이 끊어져요…' },
  { id: 6, title: '국악 동아리 가야금', inst: 'gaya', wood: 'paul', steps: ['tune'], time: 65, tol: 9, slip: 0, pull: 0, snap: 999, off: [[1, -60], [4, 45], [6, -38], [9, 65], [11, -50]], when: '동아리 발표',
    who: { name: '국악 동아리 회장', hair: 'braid', hairC: '#17141a', skin: '#f1c8a6', top: '#7cc4b4', deco: 'jeogori' }, ask: '버스에 싣고 왔더니 안족이 다 제멋대로 밀렸어요.', ok: '스르렁 소리가 살아났어요!', bad: '아직 버스 탄 소리가 나요…' },
  { id: 7, title: '할아버지의 해금', inst: 'hae', wood: 'bamboo', steps: ['string', 'bridge', 'tune'], time: 85, tol: 7, slip: 0.35, pull: 0.03, snap: 150, broke: [1], br: [-34, 28], off: [[0, -55]], when: '경로당 잔치',
    who: { name: '해금 켜는 할아버지', hair: 'grand', hairC: '#eceef0', skin: '#dda982', top: '#f2f4f8', deco: 'vest' }, ask: '두 줄뿐이라 한 줄 끊어지니 반이 없어졌네.', ok: '허허, 이제 온 줄일세!', bad: '반만 고쳤구먼…' },
  { id: 8, title: '악단 막내 바이올린', inst: 'violin', wood: 'cherry', steps: ['clean', 'string', 'bridge', 'tune'], time: 115, tol: 7, slip: 0.28, pull: 0.03, snap: 145, broke: [3], br: [-40, -30], off: [[0, 45], [1, -70], [2, 38]], when: '정기 연주회',
    who: { name: '악단 막내', hair: 'wave', hairC: '#5b2f1d', skin: '#f4cdab', top: '#17181f', deco: 'pearl' }, ask: '리허설 중에 미 줄이 팅 하고 날아갔어요. 지휘자님이 쳐다봤어요.', ok: '지휘자님이 웃으시겠어요!', bad: '지휘자님 눈썹이 보여요…' },
  { id: 9, title: '한강 버스커 기타', inst: 'guitar', wood: 'ebony', steps: ['clean', 'string', 'bridge', 'tune'], time: 140, tol: 6, slip: 0.3, pull: 0.025, snap: 140, broke: [2, 5], br: [44, 30], off: [[0, 40], [1, -60], [3, 48], [4, -75]], when: '저녁 버스킹',
    who: { name: '버스커', hair: 'long', hairC: '#7b4a2a', skin: '#dba27a', top: '#d9472f', deco: 'beanie' }, ask: '강바람에 줄 두 개가 나갔어요. 해 지기 전에 가야 돼요.', ok: '오늘 첫 곡은 사장님께 바칩니다!', bad: '바람 탓이라고 할게요…' },
  { id: 10, title: '독주회 가야금', inst: 'gaya', wood: 'aged', steps: ['clean', 'string', 'tune'], time: 150, tol: 5, slip: 0, pull: 0.03, snap: 999, broke: [7], off: [[0, -55], [2, 62], [3, -40], [5, 50], [8, -68], [10, 42], [11, -35]], when: '독주회',
    who: { name: '가야금 연주자', hair: 'jjok', hairC: '#141218', skin: '#f0c4a0', top: '#c9365a', deco: 'jeogori' }, ask: '스승님께 물려받은 악기예요. 열두 줄이 한 목소리여야 합니다.', ok: '스승님 소리가 나네요.', bad: '열두 줄이 아직 다투네요…' },
];

const REGULARS = [
  { key: 'mart', name: '슈퍼 사장님', hair: 'perm', hairC: '#3a2a26', skin: '#e8b68d', top: '#2f9e6b', deco: 'apron', ask: '손님 없을 때 치는데 옆집에서 항의가 왔어.' },
  { key: 'taxi', name: '택시 기사님', hair: 'part', hairC: '#55524f', skin: '#d9a37b', top: '#8fb4e0', deco: 'tie', ask: '트렁크에 두고 손님을 태웠더니 이 모양이에요.' },
  { key: 'nurse', name: '야간 간호사', hair: 'bun', hairC: '#241a1c', skin: '#f3cbaa', top: '#a9dbe0', deco: 'pin', ask: '퇴근하고 치면 음이 저처럼 처져 있어요.' },
  { key: 'dad', name: '기러기 아빠', hair: 'crop', hairC: '#3c3634', skin: '#e2ae86', top: '#8d6fb0', deco: 'hood', ask: '딸 영상통화 때 한 곡 해 주려고요.' },
  { key: 'gran', name: '문화센터 어르신', hair: 'perm', hairC: '#d9dbe0', skin: '#e1ae89', top: '#b04f86', deco: 'pearl', ask: '이번 주에 발표회야. 내가 맨 앞줄이고.' },
  { key: 'indie', name: '인디 밴드 보컬', hair: 'long', hairC: '#2c2530', skin: '#eec09b', top: '#1f2433', deco: 'beanie', ask: '합주실에서 저만 반음 낮대요.' },
];

function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/* 무한 수리: n번째 손님. 갈수록 허용 오차가 좁아지고 할 일이 는다 */
function endlessJob(n, last, rand = Math.random) {
  const pick = a => a[rand() * a.length | 0], L = Math.min(1, n / 14);
  const id = n === 0 ? 'uke' : pick(['uke', 'guitar', 'violin', 'gaya', 'hae', 'guitar']), I = INST[id], who = pick(REGULARS.filter(r => r.key !== last));
  const steps = ['tune'], want = n < 2 ? 0 : n < 5 ? 1 : n < 9 ? 1 + (rand() < 0.5) : 2, pool = [I.fb && 'clean', 'string', !I.anj && 'bridge'].filter(Boolean);
  while (steps.length <= want && pool.length) steps.push(...pool.splice(rand() * pool.length | 0, 1));
  steps.sort((a, b) => Object.keys(STEP).indexOf(a) - Object.keys(STEP).indexOf(b));
  const idx = [...Array(I.n).keys()].sort(() => rand() - 0.5), sg = () => rand() < 0.45 ? 1 : -1, amt = () => { const s = sg(); return Math.round(s * (32 + rand() * (s > 0 ? 28 : 48))); };
  const broke = steps.includes('string') ? idx.splice(0, 1) : [], m = Math.min(idx.length, 2 + Math.round(L * 2 + rand() * (I.n > 6 ? 2 : 0))), off = idx.slice(0, m).map(i => [i, amt()]);
  const base = off.length * 8 + broke.length * 26 + (steps.includes('clean') ? 18 : 0) + (steps.includes('bridge') ? 20 : 0) + 14;
  return { id: 0, regular: who.key, title: who.name + '의 ' + I.name, inst: id, wood: pick({ uke: ['koa', 'pink'], guitar: ['spruce', 'sunburst', 'ebony'], violin: ['amber', 'cherry'], gaya: ['paul', 'aged'], hae: ['bamboo'] }[id]), steps, time: Math.round(base * (1.3 - 0.35 * L)), tol: Math.round((12 - 7 * L) * 10) / 10, slip: I.anj ? 0 : 0.3 * L, pull: 0.03 * L, snap: I.anj ? 999 : 185 - 45 * L, broke, br: [sg() * (24 + rand() * 20), sg() * (20 + rand() * 20)], off, when: '손님 약속', who, ask: who.ask, ok: pick(['단골 할 만하네요!', '소리가 확 살았어요!', '역시 이 집이야!']), bad: pick(['음… 다른 집도 가 볼게요.', '아직 좀 이상한데요…']) };
}
const RANKS = [[30, '동네 절대음감'], [24, '줄감개 장인'], [16, '믿고 맡기는 수리공'], [8, '손끝 좋은 조수'], [0, '귀가 트인 견습생']];
const rankOf = s => RANKS.find(r => s >= r[0])[1];
if (typeof module !== 'undefined') module.exports = { STEP, INST, JOBS, endlessJob, rng };
