'use strict';
/* 종이 규격(mm). 책등은 언제나 왼쪽 세로변 */
const SIZE = { A4: [210, 297], B5: [182, 257], A5: [148, 210], SQ: [200, 200], A4L: [297, 210] };
const SIZE_NAME = { A4: 'A4', B5: 'B5', A5: 'A5', SQ: '정사각 200', A4L: 'A4 가로' };
const COIL = { black: ['검정', '#25292d'], white: ['하양', '#f3f4f1'], blue: ['파랑', '#1583cf'], red: ['빨강', '#e2352f'], green: ['초록', '#12a068'], pink: ['분홍', '#ee4d92'] };
const COIL_MM = [6, 8, 10, 12, 14, 16, 20];
const thick = j => Math.round((j.sheets * 0.1 + 0.6) * 10) / 10;
const coilFor = j => COIL_MM.find(d => d >= thick(j) + 2);
const SIDE = { R: '오른쪽', B: '아래쪽', T: '위쪽' };

/* cuts: [변, 'mark' 재단선 | 'ruler' 눈금], tol: 허용 오차(mm), skew: 종이가 돌아간 정도, junk: 섞인 이면지, cap: 한 번에 뚫는 매수, tight: 뻑뻑한 구멍 구간 */
const J = (cover, size, sheets, cuts, o) => ({ cover, size, sheets, cuts: cuts.split(' ').map(s => [s[0], s[1] === '#' ? 'ruler' : 'mark']), tol: 1.2, skew: 0, junk: 0, cap: 15, tight: 0, spread: 13, coil: 'black', ...o });
const STAGES = [
  { who: 'fresh', name: '새내기', title: '첫 리포트', slack: 2.5, line: '리포트 제출이 처음이에요. 스프링 제본하면 점수 더 주시나요?', ok: '와, 책이 됐어요! 이름만 쓰면 되죠?', bad: '교수님이 이건 접은 거냐고 하실 것 같아요.', jobs: [J('intro', 'A4', 24, 'R', { tol: 1.6, coil: 'blue' })] },
  { who: 'leader', name: '조장', title: '조별 과제', slack: 2.3, line: '표지에 이름 네 개 다 넣었어요. 자료는 저 혼자 만들었지만요.', ok: '완벽해요. 단톡방에 올리면 셋이 엄지만 누르겠죠.', bad: '이것까지 제가 다시 해야 해요?', jobs: [J('team', 'A4', 34, 'R B', { tol: 1.45, coil: 'green', spread: 15 })] },
  { who: 'poet', name: '문예 동아리', title: '심야 문집', slack: 2.1, line: '밤에 라면 먹다 쓴 시만 모았어요. 작은 책으로 부탁드려요.', ok: '표지 냄새만 맡아도 배고프네요.', bad: '시가 반 줄씩 잘렸는데, 그것도 시일까요?', jobs: [J('noodle', 'A5', 46, 'R B T', { tol: 1.3, coil: 'red', spread: 16, cap: 18 })] },
  { who: 'art', name: '미대생', title: '포트폴리오', slack: 2, line: '프린터가 종이를 삐뚤게 먹었어요. 1mm만 틀어져도 저는 보여요.', ok: '모서리가 칼이네요. 면접 보러 갑니다.', bad: '저, 이거 보여요. 삐뚤어진 거.', jobs: [J('folio', 'SQ', 40, 'R B', { tol: 1.1, skew: 2.2, coil: 'white', spread: 16, cap: 18 })] },
  { who: 'granny', name: '이웃 할머니', title: '손글씨 요리책', slack: 1.9, line: '손주 줄 거야. 재단선 같은 건 안 그렸으니 눈금 보고 잘라 줘. 영수증도 섞였을걸.', ok: '아이고 곱다. 간장은 눈대중이라고 써 놨어.', bad: '눈이 침침한 건 나인데 왜 책이 삐뚤어.', jobs: [J('recipe', 'B5', 52, 'R# B#', { tol: 1.1, junk: 2, coil: 'pink', spread: 17, cap: 18 })] },
  { who: 'exam', name: '취업 준비생', title: '기출문제집', slack: 1.75, line: '시험이 내일이에요. 푸는 건 오늘 밤에 다 할 거예요. 진짜로요.', ok: '이 두께면 베고 자도 되겠어요.', bad: '정답 번호만 쏙 잘렸어요.', jobs: [J('exam', 'B5', 84, 'R B T', { tol: 1, junk: 1, coil: 'black', spread: 18, cap: 20, tight: 1 })] },
  { who: 'arch', name: '건축과', title: '설계 도면집', slack: 1.7, line: '사흘째 안 잤어요. 축척이 틀어지면 건물이 무너집니다.', ok: '도면은 섰네요. 이제 제가 누울게요.', bad: '방금 도서관 한 층이 잘렸어요.', jobs: [J('plan', 'A4L', 60, 'R B# T', { tol: 0.9, skew: 1.8, coil: 'white', spread: 18, cap: 20, tight: 1 })] },
  { who: 'chief', name: '관리소장', title: '주민 회의 자료', slack: 1.6, line: '회의가 곧 시작인데 안건이 두 개예요. 두 권 다 급합니다.', ok: '이 정도면 다들 자료는 안 보고 표지만 칭찬하겠네요.', bad: '그네보다 이 책이 더 흔들려요.', jobs: [J('swing', 'A4', 30, 'R#', { tol: 0.9, coil: 'green', spread: 16, cap: 18 }), J('catpark', 'A5', 48, 'R B', { tol: 0.9, junk: 2, coil: 'blue', spread: 18, cap: 18, tight: 1 })] },
  { who: 'grad', name: '대학원생', title: '논문 심사본', slack: 1.5, line: '파일 이름은 신경 쓰지 마세요. 이번엔 정말 최종이에요.', ok: '감사합니다. 방금 오타를 하나 발견했어요.', bad: '심사위원 다섯 분 앞에서 책이 풀리면 어떡하죠.', jobs: [J('final', 'A4', 108, 'R B# T', { tol: 0.8, skew: 1.6, junk: 2, coil: 'black', spread: 20, cap: 22, tight: 2 })] },
  { who: 'grad', name: '대학원생', title: '졸업의 날', slack: 1.42, line: '제출 마감이 오늘이에요. 논문 한 권, 발표 자료 한 권. 사장님만 믿어요.', ok: '졸업합니다! 사장님 이름, 감사의 글에 넣을게요.', bad: '한 학기 더 다니면 되죠. 괜찮아요. 안 괜찮아요.', jobs: [J('talk', 'A4L', 36, 'R B', { tol: 0.75, skew: 2, coil: 'red', spread: 18, cap: 20, tight: 1 }), J('thesis', 'B5', 126, 'R B# T', { tol: 0.7, skew: 1.6, junk: 3, coil: 'white', spread: 21, cap: 24, tight: 2 })] }
];
/* 숙련자 예상 시간(초). 제한 시간 = 예상 × 여유(slack) */
const estimate = j => 8 + j.junk * 1.3 + j.cuts.length * (6.5 + (j.skew ? 3 : 0)) + 4 + Math.ceil(j.sheets / (j.cap * 0.8)) * 3 + 13;
const PASS = 60, TWO = 78, THREE = 92;

const LINES = [
  ['fresh', '새내기', '교수님이 스테이플러 한 방은 안 받으신대요.'], ['leader', '조장', '조원들이 방금 다 탈퇴했어요. 표지는 그대로 갈게요.'],
  ['poet', '문예 동아리', '창간호이자 폐간호예요. 예쁘게 부탁드려요.'], ['art', '미대생', '여백도 작품이에요. 정확히 남겨 주세요.'],
  ['granny', '이웃 할머니', '지난번 책이 좋다고 경로당에서 또 해 오래.'], ['exam', '취업 준비생', '이번 회차는 진짜 봅니다.'],
  ['arch', '건축과', '모형은 부서졌고 도면만 남았어요.'], ['chief', '관리소장', '방송 드렸는데 아무도 안 와서 책이라도 드리려고요.'], ['grad', '대학원생', '수정본의 수정본입니다.']
];
const rnd = (a, b) => a + Math.random() * (b - a), pickOne = a => a[Math.floor(Math.random() * a.length)];
function endlessOrder(n) {
  const L = Math.min(1, n / 14), covers = Object.keys(COVER_SIZE), cover = pickOne(covers), [who, name, line] = pickOne(LINES);
  const sides = ['R', 'R B', 'R B T'][Math.min(2, Math.floor(rnd(0, 1.2 + L * 2)))].split(' ').map(s => s + (Math.random() < 0.18 + L * 0.2 ? '#' : '')).join(' ');
  const j = J(cover, COVER_SIZE[cover], Math.round(rnd(22, 44 + L * 70)), sides, { tol: 1.4 - L * 0.7, skew: Math.random() < L ? 1.8 : 0, junk: Math.floor(rnd(0, 1 + L * 3)), coil: pickOne(Object.keys(COIL)), spread: 14 + L * 6, cap: Math.round(15 + L * 8), tight: Math.floor(rnd(0, 1 + L * 2)) });
  return { who, name, line, job: j, time: Math.round(estimate(j) * (1.95 - L * 0.6) * Math.max(0.3, 1 - Math.max(0, n - 14) * 0.025)) };
}
const COVER_SIZE = { intro: 'A4', team: 'A4', noodle: 'A5', folio: 'SQ', recipe: 'B5', exam: 'B5', plan: 'A4L', swing: 'A4', catpark: 'A5', final: 'A4', talk: 'A4L', thesis: 'B5' };
