'use strict';
/* 메뉴, 손님, 스테이지, 비품 데이터 */
const MENU = {
  ramen: { name: '짜장라면', price: 4500 },
  dog: { name: '핫도그', price: 3000 },
  tea: { name: '아이스티', price: 2500 }
};

const FOLKS = [
  { id: 'kid', name: '하교 직후 초딩', w: 1.2, pat: .85, rage: 1.5, food: { ramen: .7, dog: 1.6, tea: 1.2 }, hours: [1, 1, 2],
    desc: '용돈 천 원으로 세 시간을 버티는 법을 연구 중.',
    say: { in: '컴퓨터 제일 좋은 데 어디예요?', order: '저 이거 엄마 몰래 먹는 거예요', charge: '천 원만 더 넣어 주세요', rage: '아 렉 걸렸다고!!', bye: '학원 늦었다', mad: '엄마한테 이를 거예요' } },
  { id: 'student', name: '야자 튄 고딩', w: 1.1, pat: 1, rage: 1.3, food: { ramen: 1.1, dog: 1.2, tea: 1 }, hours: [1, 2, 2],
    desc: '담임 선생님 번호는 이미 차단했다.',
    say: { in: '혹시 저 찾는 어른 오면 없다고요', order: '빨리요, 큐 잡혔어요', charge: '막판만 하고 갈게요', rage: '우리 팀 정글 어디 갔냐', bye: '막판이 다섯 판이 됐네', mad: '별점 테러 각인데' } },
  { id: 'univ', name: '과제하러 온 대학생', w: 1, pat: 1.15, rage: .5, food: { ramen: 1, dog: .8, tea: 1.6 }, hours: [2, 3, 3],
    desc: '과제 창은 켰다. 게임 창 뒤에.',
    say: { in: '프린트만 하고 갈 거예요', order: '카페인 있는 걸로요', charge: '마감이 자정이라서요', rage: '저장을 안 했어……', bye: '과제는 내일의 내가 한다', mad: '도서관이 더 빠르겠다' } },
  { id: 'office', name: '반차 쓴 직장인', w: .9, pat: 1, rage: .8, food: { ramen: 1.5, dog: .9, tea: 1 }, hours: [2, 3, 5],
    desc: '회사에는 병원이라고 말해 두었다.',
    say: { in: '병원 왔습니다, 네 부장님', order: '법카 말고 개인 카드요', charge: '퇴근 시간까지만요', rage: '게임까지 야근이네!', bye: '진료 잘 받았습니다', mad: '이래서 회사가 낫지' } },
  { id: 'vet', name: '20년 고인물', w: .8, pat: 1.35, rage: .3, food: { ramen: 1.8, dog: .6, tea: .8 }, hours: [3, 5, 5],
    desc: '사장님보다 먼저 이 자리에 앉아 있었다.',
    say: { in: '늘 먹던 걸로', order: '면은 꼬들하게 알지?', charge: '정액으로 넣어 줘', rage: '요즘 애들 매너가!', bye: '내일 또 오지', mad: '알바 바뀌었구먼' } },
  { id: 'streamer', name: '시청자 3명 방송인', w: .8, pat: .9, rage: 1.8, food: { ramen: 1, dog: 1.3, tea: 1.3 }, hours: [2, 2, 3],
    desc: '셋 중 둘은 가족이다.',
    say: { in: '여러분 오늘은 야외 방송입니다', order: '먹방 갑니다 여러분', charge: '아직 방종 아닙니다', rage: '이건 핵이지 여러분!!', bye: '구독 좋아요 알림 설정', mad: '여기 박제합니다' } },
  { id: 'aunt', name: '블록 퍼즐 고수 이모님', w: .8, pat: 1.05, rage: 1.1, food: { ramen: .9, dog: 1, tea: 1.7 }, hours: [1, 2, 3],
    desc: '하트가 떨어지면 단톡방 전체가 울린다.',
    say: { in: '알바야, 소리 좀 크게 해 줘', order: '얼음 많이, 알지?', charge: '이 판만 깨고 갈게', rage: '한 칸이 모자라서 졌잖아!', bye: '오늘 판 잘 풀렸다', mad: '옆집은 요구르트 주던데' } },
  { id: 'night', name: '밤샘 3일차', w: .7, pat: 1.2, rage: .4, food: { ramen: 1.4, dog: 1, tea: 1.2 }, hours: [3, 5, 5],
    desc: '여기가 집인지 집이 여기인지.',
    say: { in: '……한 자리요', order: '살려면 먹어야 돼요', charge: '해 뜨면 깨워 주세요', rage: '눈이 안 떠져서 졌어', bye: '햇빛이다…… 으악', mad: '……집에 갈래요' } }
];

/* seats: 자리 수, foods: 파는 메뉴, every: 손님 간격(초), pat: 인내심 배율, 나머지는 사건 빈도(0이면 없음) */
const STAGES = [
  { name: '첫 출근', when: '평일 오후 2시', seats: 4, foods: ['tea'], dur: 75, target: 50000, every: 4.6, pat: 1.35, gap: 1,
    twist: '충전과 아이스티', tip: '손님이 말한 시간만큼 충전하고, 아이스티는 꾹 눌러 초록 선까지만 따르세요.' },
  { name: '하교 종 쳤다', when: '평일 오후 3시', seats: 6, foods: ['tea', 'dog'], dur: 80, target: 64000, every: 3.7, pat: 1.25, gap: 1,
    twist: '핫도그 개시', tip: '핫도그는 노릇할 때 바로 꺼내야 합니다. 딴짓하면 숯이 됩니다.' },
  { name: '라면 끓이는 PC방', when: '평일 저녁 6시', seats: 6, foods: ['tea', 'dog', 'ramen'], dur: 85, target: 70000, every: 3.5, pat: 1.2, gap: 1,
    twist: '짜장라면 개시', tip: '물이 끓으면 눌러서 물을 버리고, 세 번 더 눌러 비비면 완성입니다.' },
  { name: '한타 지는 날', when: '금요일 저녁 7시', seats: 6, foods: ['tea', 'dog', 'ramen'], dur: 85, target: 72000, every: 3.3, pat: 1.2, gap: 1.1, rage: .34,
    twist: '샷건 주의보', tip: '키보드를 내리치는 손님은 연타로 달래세요. 쟁반의 아이스티를 누르면 한 방에 진정됩니다.' },
  { name: '불금 만석', when: '금요일 밤 9시', seats: 9, foods: ['tea', 'dog', 'ramen'], dur: 90, target: 76000, every: 2.6, pat: 1.45, gap: 1.7, rage: .24,
    twist: '아홉 자리 풀가동', tip: '치운 자리가 있어야 대기 손님이 앉습니다. 문질러서 한 번에 치우세요.' },
  { name: '메뚜기 출몰', when: '토요일 오후 1시', seats: 9, foods: ['tea', 'dog', 'ramen'], dur: 90, target: 78000, every: 2.5, pat: 1.3, gap: 1.6, rage: .22, squat: 11,
    twist: '무단 착석 단속', tip: '돈 안 내고 빈자리에 앉은 메뚜기는 세 번 눌러 쫓아내세요.' },
  { name: '과 대항전', when: '토요일 오후 5시', seats: 9, foods: ['tea', 'dog', 'ramen'], dur: 90, target: 78000, every: 2.4, pat: 1.4, gap: 1.7, rage: .26, squat: 19, dbl: .45, group: 3,
    twist: '단체 손님과 세트 주문', tip: '세 명씩 몰려와 두 개씩 시킵니다. 쟁반을 미리 채워 두세요.' },
  { name: '공유기의 난', when: '일요일 오후 4시', seats: 9, foods: ['tea', 'dog', 'ramen'], dur: 90, target: 78000, every: 2.4, pat: 1.4, gap: 1.7, rage: .26, squat: 19, dbl: .25, lag: 21, money: 1,
    twist: '인터넷 끊김', tip: '인터넷이 끊기면 모두가 급해집니다. 공유기를 연타해 되살리세요. 1시간은 1,000원입니다.' },
  { name: '밤샘족의 성지', when: '일요일 새벽 2시', seats: 9, foods: ['tea', 'dog', 'ramen'], dur: 95, target: 84000, every: 2.3, pat: 1.42, gap: 1.7, rage: .26, squat: 20, dbl: .3, lag: 30, sleep: .24, money: 1,
    twist: '코 고는 손님', tip: '자는 손님은 자리만 차지합니다. 연타로 깨우면 시간을 더 충전합니다.' },
  { name: '사장님 순찰', when: '월요일 새벽 5시', seats: 9, foods: ['tea', 'dog', 'ramen'], dur: 100, target: 90000, every: 2.2, pat: 1.4, gap: 1.6, rage: .28, squat: 18, dbl: .35, lag: 34, sleep: .16, boss: 26, money: 1,
    twist: '사장님 등장', tip: '순찰이 끝나는 순간 더러운 자리, 메뚜기, 샷건, 코골이가 없으면 보너스가 나옵니다.' }
];

const ENDLESS = { name: '무한 야근', when: '교대가 안 온다', seats: 9, foods: ['tea', 'dog', 'ramen'], dur: Infinity, target: 0, every: 3.2, pat: 1.35, gap: 1.6, rage: .18, squat: 24, dbl: .15, lag: 38, sleep: .1, boss: 46, money: 1,
  twist: '버티는 만큼 번다', tip: '30초마다 점점 바빠집니다. 사장님 인내심이 바닥나면 끝입니다.' };

const GOODS = [
  { id: 'pot', name: '중고 냄비', cost: [7000, 15000], desc: ['짜장라면을 한 번에 3개까지', '짜장라면을 한 번에 4개까지'] },
  { id: 'fry', name: '2구 튀김기', cost: [8000, 16000], desc: ['핫도그를 한 번에 2개까지', '핫도그를 한 번에 3개까지'] },
  { id: 'tray', name: '넓은 쟁반', cost: [5000, 11000], desc: ['쟁반이 4칸으로', '쟁반이 5칸으로'] },
  { id: 'kb', name: '무소음 키보드', cost: [6000, 13000], desc: ['샷건 손님을 1번 덜 눌러도 진정', '샷건 손님을 2번 덜 눌러도 진정'] },
  { id: 'mop', name: '만능 물티슈', cost: [8000, 17000], desc: ['자리 청소가 2번이면 끝', '자리 청소가 1번이면 끝'] },
  { id: 'chair', name: '푹신한 의자', cost: [6000, 11000, 18000], desc: ['손님 인내심 8% 증가', '손님 인내심 16% 증가', '손님 인내심 24% 증가'] }
];

/* 근무 유형: 가장 많이 한 일로 정한다 */
const KINDS = {
  cook: ['사실상 식당 주방장', '컴퓨터보다 화구 앞에 오래 있었습니다.'],
  charge: ['걸어 다니는 키오스크', '충전 버튼이 손끝에 새겨졌습니다.'],
  clean: ['물티슈 한 통의 장인', '지나간 자리마다 광이 납니다.'],
  calm: ['샷건 진압반장', '오늘도 키보드 여럿을 살렸습니다.'],
  guard: ['자리 사수 총사령관', '메뚜기가 이 매장을 피해 다닙니다.'],
  chaos: ['키보드 장례지도사', '부서진 키보드들의 명복을 빕니다.'],
  burn: ['숯 제조 기능사', '핫도그가 아니라 연료를 만들었습니다.'],
  rookie: ['첫날부터 레전드', '사장님이 공고를 다시 올렸습니다.']
};
if (typeof module !== 'undefined') module.exports = { MENU, FOLKS, STAGES, ENDLESS, GOODS, KINDS };
