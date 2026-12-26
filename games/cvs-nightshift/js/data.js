/* 새벽 편의점 야간 알바 생존기: 상품, 손님, 대사, 10일차 근무표 */
(function (root) {
  'use strict';
  const YEAR = new Date().getFullYear();
  const CUTOFF = YEAR - 19; // 이 해에 태어난 사람까지 주류 판매 가능

  const SKU = {
    gimbap:   { name: '참치마요 삼김', price: 1200 },
    dosirak:  { name: '제육 도시락', price: 5200, hot: true },
    ramen:    { name: '큰컵 라면', price: 1500 },
    straw:    { name: '딸기우유', price: 1700 },
    choco:    { name: '초코우유', price: 1700 },
    water:    { name: '생수', price: 1000 },
    cola:     { name: '콜라', price: 2000 },
    beer:     { name: '캔맥주', price: 3000, alcohol: true },
    soju:     { name: '소주', price: 1900, alcohol: true },
    chips:    { name: '감자칩', price: 1700 },
    bar:      { name: '초코바', price: 1200 },
    hotbar:   { name: '매콤 핫바', price: 2300 },
    coffee:   { name: '캔커피', price: 1500 },
    ice:      { name: '아이스바', price: 1500 },
    tissue:   { name: '두루마리 휴지', price: 2900 },
    sand:     { name: '계란 샌드', price: 2800 },
    cure:     { name: '숙취해소제', price: 5500 },
    battery:  { name: '건전지', price: 3500 }
  };

  /* 손님 도감. look은 art.js의 person()이 그대로 읽는다 */
  const FOLK = {
    student: { name: '시험기간 대학생', memo: '카페인으로 움직인다. 눈 밑이 교재보다 까맣다.', young: true,
      look: { skin: 0, hair: 'messy', hc: '#3b2a2a', top: '#6b8f71', kind: 'hood', bags: 1, glasses: 1 },
      hi: ['시험이 네 시간 남았어요', '교수님도 이 시간엔 주무시겠죠', '카페인이 제일 센 걸로요'] },
    office: { name: '야근 3일차 대리', memo: '넥타이는 풀렸고 회의는 안 끝났다.',
      look: { skin: 1, hair: 'part', hc: '#22242e', top: '#e9edf2', kind: 'shirt', tie: '#c8503f', bags: 1 },
      hi: ['저 퇴근한 거 아니에요, 바람 쐬는 거예요', '영수증은 됐어요, 법카예요', '내일이 오늘이네요'] },
    rider: { name: '새벽 배달 기사님', memo: '제일 바쁜데 제일 친절하다. 인류의 희망.',
      look: { skin: 2, hair: 'helmet', hc: '#e4a72b', top: '#2f5d8a', kind: 'jacket' },
      hi: ['수고 많으십니다!', '밖에 엄청 춥네요', '콜 뜨기 전에 얼른 살게요'] },
    granny: { name: '새벽 산책 할머니', memo: '세 시에 일어나서 하루를 두 번 산다.', old: true,
      look: { skin: 0, hair: 'perm', hc: '#c9c6cf', top: '#c86a8b', kind: 'knit', glasses: 2, wrinkle: 1 },
      hi: ['아이고, 밥은 먹고 일해?', '총각인가 아가씬가, 고생이 많네', '잠이 없어서 나왔어'] },
    teen: { name: '수상한 스물한 살', memo: '본인 주장 스물한 살. 가방에서 급식표가 나왔다.', young: true,
      look: { skin: 1, hair: 'bowl', hc: '#2b2230', top: '#3c4a6b', kind: 'jacket', blush: 1 },
      hi: ['저 성인인데요? (아직 안 물어봄)', '아빠 심부름... 아니 제 거요', '음, 늘 마시던 걸로요'] },
    baby: { name: '서른넷 동안', memo: '민증 검사를 받으면 하루 종일 기분이 좋다.', young: true,
      look: { skin: 0, hair: 'bob', hc: '#7a4a34', top: '#f0b64a', kind: 'hood', blush: 1 },
      hi: ['혹시 저... 검사 안 하세요?', '퇴근하고 딱 한 캔만요', '저 민증 준비했어요'] },
    boss3: { name: '3차 끝난 부장님', memo: '계산대를 집으로 착각한다. 어깨를 톡톡 두드려 깨우자.', drunk: true, old: true,
      look: { skin: 3, hair: 'thin', hc: '#4a4650', top: '#59606e', kind: 'suit', tie: '#d8a23a', blush: 2, headtie: 1 },
      hi: ['여기 4차 맞지?', '김 대리... 자네가 왜 여기 있나', '나 안 취했어. 바닥이 취했어'] },
    tuber: { name: '새벽 먹방러', memo: '구독자 41명. 본인 포함.', young: true,
      look: { skin: 1, hair: 'pony', hc: '#d0674e', top: '#5a4b8c', kind: 'hood', cap: '#2fa58c' },
      hi: ['편의점 털기 시작합니다아', '알바님 목소리 나와도 돼요?', '이 조합 실화예요'] },
    banmal: { name: '반말 아저씨', memo: '존댓말 기능이 유료인 것으로 추정된다.', old: true,
      look: { skin: 2, hair: 'cap', hc: '#50505a', cap: '#8a3b34', top: '#7b6a48', kind: 'vest', stubble: 1, brow: 1 },
      hi: ['야, 이거 얼마야', '빨리빨리 좀 하자', '여기 원래 사장 어디 갔어'] },
    bagman: { name: '봉투 무료 운동가', memo: '50원을 아끼려고 5분을 쓴다.', old: true,
      look: { skin: 1, hair: 'part', hc: '#6d6a72', top: '#3f7d5b', kind: 'knit', brow: 1, mustache: 1 },
      hi: ['봉투는 서비스지?', '단골인데 봉투값을 받아?', '저 앞 가게는 그냥 주던데'] },
    parcel: { name: '중고거래 판매왕', memo: '새벽 세 시에 온 집안을 부친다.',
      look: { skin: 0, hair: 'bun', hc: '#2d2a33', top: '#d97b3a', kind: 'apron' },
      hi: ['택배 접수되죠?', '이거 다 오늘 보내야 돼요', '살살 다뤄 주세요, 추억이라'] },
    sv: { name: '본사 점검원', memo: '손님인 척하지만 구두가 너무 반짝인다. 실수하면 두 배로 아프다.',
      look: { skin: 1, hair: 'slick', hc: '#1c1d25', top: '#24283a', kind: 'suit', tie: '#5ec2b0', shades: 1 },
      hi: ['평범한 손님입니다', '저는 절대 본사에서 안 왔습니다', '매대 각이... 아니, 물 주세요'] }
  };

  /* 진상 대응: ok 2 = 모범 답안, 1 = 무난, 0 = 불난 집에 부채질 */
  const TALKS = [
    { q: '폐기 나온 거 있으면 하나만 줘 봐', a: [['폐기는 규정상 드릴 수 없어요, 고객님', 2], ['어... 없을걸요?', 1], ['저도 그거 노리는 중이에요', 0]] },
    { q: '내가 누군지 알아?', a: [['네, 고객님이십니다', 2], ['잘 모르겠습니다', 1], ['신분증 보여주시면 알죠', 0]] },
    { q: '사장 나오라 그래!', a: [['사장님은 아홉 시에 출근하세요. 메모 남길게요', 2], ['지금 주무세요', 1], ['저도 못 본 지 좀 됐어요', 0]] },
    { q: '이거 작년에 산 건데 환불해 줘', a: [['영수증과 상품 상태 확인을 도와드릴게요', 2], ['환불은 좀 어려울 것 같아요', 1], ['유물은 박물관에 맡기세요', 0]] },
    { q: '알바야, 요즘 젊은 애들은 끈기가 없어', a: [['좋은 말씀 감사합니다. 결제 도와드릴게요', 2], ['아 네네', 1], ['지금 새벽 세 시인데요', 0]] },
    { q: '화장실 어디야? 급해, 급해!', a: [['나가서 오른쪽 상가 1층에 있습니다', 2], ['저희는 화장실이 없어서요', 1], ['저도 여섯 시간째 참고 있어요', 0]] },
    { q: '컵라면에 물 좀 부어서 갖다 줘', a: [['온수기는 창가 쪽에 있어요. 셀프예요', 2], ['저쪽이요', 1], ['면은 불려 드릴까요, 도련님?', 0]] },
    { q: '이 핫바 하나 먹어 보고 살게', a: [['결제 후에 드실 수 있어요, 고객님', 2], ['시식은 안 돼요', 1], ['그럼 저도 월급 먼저 받아 볼게요', 0]] },
    { q: '담배는 안 파나? 저기 있는 거 다 뭐야', a: [['신분증 확인 후에 안내해 드릴게요', 2], ['잠시만요', 1], ['인테리어예요', 0]] },
    { q: '너 몇 시에 끝나냐?', a: [['업무와 관련된 것만 도와드리고 있어요', 2], ['아침에요', 1], ['고객님 가시면요', 0]] },
    { q: '카드에 50원만 충전해 줘. 아니 30원', a: [['충전은 1,000원 단위부터 가능해요', 2], ['그건 안 되는데요', 1], ['제 돈 드릴 테니 가 주세요', 0]] },
    { q: '노래가 구려. 트로트로 바꿔', a: [['본사 방송이라 바꿀 수가 없어요. 죄송합니다', 2], ['저도 듣고 있어요...', 1], ['신청곡은 유료입니다', 0]] }
  ];

  const HAGGLE = ['단골한테 50원을 받아?', '환경은 내가 알아서 할게!', '저 앞 가게는 그냥 주던데?', '50원 때문에 치사하게!', '내가 이 동네 20년이야!'];

  /* 난이도 값. 확률은 0~1, 시간은 초 */
  const DAYS = [
    { n: 1, name: '한적한 새벽', tag: '바코드 찍기', dur: 65, gap: 7.2, cap: 2, pat: 27, max: 3, flip: .15, bag: .3, goal: [14000, 26000, 33000],
      intro: ['상품을 눌러 바코드를 찍고 결제를 누르세요.', '바코드가 안 보이면 한 번 눌러 뒤집기!', '봉투를 달라는 손님에게만 봉투를 드리세요.'], fresh: 'scan' },
    { n: 2, name: '행사 상품의 유혹', tag: '1+1 / 2+1', dur: 75, gap: 6.4, cap: 3, pat: 26, max: 4, flip: .2, bag: .3, promo: .55, trap: .25, goal: [13000, 26000, 36000],
      intro: ['1+1은 같은 상품 2개, 2+1은 3개를 채웠을 때만 행사 버튼!', '개수가 모자란 손님도 있으니 세어 보고 누르세요.'], fresh: 'promo' },
    { n: 3, name: '도시락 데워주세요', tag: '전자레인지', dur: 80, gap: 6.2, cap: 3, pat: 26, max: 3, flip: .22, bag: .3, promo: .3, trap: .25, heat: .5, ovens: 1, goal: [17000, 33000, 45000],
      intro: ['도시락을 찍은 다음 전자레인지를 눌러 돌리세요.', '띵 소리가 나면 다시 눌러 꺼내기. 방치하면 터집니다!'], fresh: 'heat' },
    { n: 4, name: '민증 검사의 밤', tag: '신분증 확인', dur: 85, gap: 5.9, cap: 3, pat: 25, max: 4, flip: .22, bag: .3, promo: .25, trap: .25, heat: .25, ovens: 1, alc: .55, fake: .12, goal: [15000, 29000, 41000],
      intro: ['술이 보이면 신분증부터 확인!', CUTOFF + '년생까지만 판매. 사진과 얼굴도 비교하세요.'], fresh: 'id' },
    { n: 5, name: '불금 취객 러시', tag: '취객 · 진상 대응', dur: 95, gap: 5.3, cap: 4, pat: 22, max: 4, flip: .25, bag: .3, promo: .25, trap: .25, heat: .2, ovens: 2, alc: .4, fake: .15, drunk: .3, talk: .25, goal: [16000, 30000, 42000],
      intro: ['잠든 취객은 톡톡톡톡 눌러 깨우세요.', '진상에게는 제일 정중한 대답이 정답입니다.'], fresh: 'drunk', events: [{ at: .55, type: 'drunk', n: 4 }] },
    { n: 6, name: '새벽 세 시의 택배', tag: '택배 접수', dur: 95, gap: 5.5, cap: 4, pat: 21, max: 4, flip: .25, bag: .3, promo: .2, trap: .3, heat: .2, ovens: 2, alc: .2, fake: .15, talk: .12, parcel: .42, goal: [16000, 29000, 41000],
      intro: ['상자를 눌러 저울에 올리고 무게에 맞는 크기를 고르세요.', '2kg까지 소, 5kg까지 중, 10kg까지 대. 넘으면 접수 불가!'], fresh: 'parcel' },
    { n: 7, name: '유통기한과의 전쟁', tag: '폐기 정리', dur: 100, gap: 5.5, cap: 4, pat: 20.5, max: 4, flip: .28, bag: .3, promo: .25, trap: .3, heat: .25, ovens: 2, alc: .2, fake: .15, talk: .1, parcel: .15, shelf: 6, exp: 7, grace: 10, goal: [17000, 32000, 48000],
      intro: ['시계가 유통기한을 넘으면 매대에서 눌러 폐기하세요.', '멀쩡한 걸 버리면 차감, 방치하면 손님이 집어갑니다.'], fresh: 'shelf' },
    { n: 8, name: '봉투 50원 대전', tag: '봉투 실랑이', dur: 105, gap: 5.1, cap: 4, pat: 19.5, max: 5, flip: .3, bag: .3, promo: .3, trap: .3, heat: .2, ovens: 2, alc: .2, fake: .18, drunk: .1, talk: .15, parcel: .15, shelf: 6, exp: 8, grace: 9, haggle: .32, goal: [15000, 28000, 42000],
      intro: ['공짜 봉투를 주장하는 손님과 줄다리기!', '"50원입니다"를 연타해서 봉투를 지켜내세요.'], fresh: 'haggle' },
    { n: 9, name: '본사 점검 소문', tag: '암행 점검원', dur: 110, gap: 4.7, cap: 4, pat: 18.5, max: 5, flip: .3, bag: .32, promo: .35, trap: .33, heat: .24, ovens: 2, alc: .25, fake: .2, drunk: .12, talk: .14, parcel: .16, shelf: 6, exp: 7.5, grace: 8.5, haggle: .1, goal: [18000, 35000, 54000],
      intro: ['정장에 선글라스. 누가 봐도 본사 사람입니다.', '점검원 앞에서는 보너스도 두 배, 실수도 두 배!'], fresh: 'sv', events: [{ at: .28, type: 'sv', n: 1 }, { at: .68, type: 'sv', n: 1 }] },
    { n: 10, name: '월말 대폭발', tag: '최종 보스', dur: 125, gap: 4.5, cap: 4, pat: 17.5, max: 5, flip: .32, bag: .32, promo: .33, trap: .33, heat: .24, ovens: 2, alc: .22, fake: .2, drunk: .1, talk: .12, parcel: .22, shelf: 6, exp: 7, grace: 8, haggle: .1, goal: [20000, 36000, 55000],
      intro: ['월말 폐기와 택배가 한꺼번에 몰려옵니다.', '택배왕의 상자 산을 넘으면 여섯 시 교대입니다!'], fresh: 'boss', boss: true,
      events: [{ at: .3, type: 'expire', n: 4 }, { at: .5, type: 'king', n: 7 }, { at: .78, type: 'expire', n: 6 }] }
  ];

  const ENDLESS = { n: 0, name: '무한 야간', tag: '멘탈이 버틸 때까지', endless: true, dur: 75, gap: 6.2, cap: 4, pat: 25, max: 4, flip: .25, bag: .3, promo: .3, trap: .28, heat: .24, ovens: 2, alc: .25, fake: .16, drunk: .1, talk: .12, parcel: .16, shelf: 6, exp: 9.5, grace: 10, haggle: .08, goal: [0, 0, 0],
    intro: ['여섯 시가 되면 대타 문자가 옵니다. 끝이 없습니다.', '밤이 지날수록 빨라집니다. 멘탈 0이면 퇴근!'], fresh: 'endless' };

  const PERKS = [
    { id: 'drink', name: '고카페인 음료', desc: '멘탈 한 칸 추가', price: 30000 },
    { id: 'scanner', name: '양면 인식 스캐너', desc: '뒤집지 않아도 바코드가 찍힘', price: 50000 },
    { id: 'mat', name: '발 편한 매트', desc: '손님 인내심 15% 증가', price: 70000 },
    { id: 'oven', name: '안 터지는 전자레인지', desc: '터지기까지 3초 더 여유', price: 90000 },
    { id: 'sticker', name: '형광 폐기 스티커', desc: '폐기 여유 시간 3초 추가', price: 110000 }
  ];

  root.NS = Object.assign(root.NS || {}, { YEAR, CUTOFF, SKU, FOLK, TALKS, HAGGLE, DAYS, ENDLESS, PERKS, WAGE: 10320, HOURS: 4 });
})(typeof window !== 'undefined' ? window : globalThis);
