'use strict';

(function (global) {
  const CATEGORIES = [
    {
      id: 'plastic',
      key: '1',
      label: '플라스틱',
      short: '플라스틱',
      sub: '페트·스티로폼',
      color: '#2563EB',
      soft: '#EFF6FF',
      border: '#93C5FD',
      dark: '#1E40AF'
    },
    {
      id: 'vinyl',
      key: '2',
      label: '비닐',
      short: '비닐',
      sub: '봉지·완충재',
      color: '#7C3AED',
      soft: '#F5F3FF',
      border: '#C4B5FD',
      dark: '#5B21B6'
    },
    {
      id: 'paper',
      key: '3',
      label: '종이',
      short: '종이',
      sub: '상자·종이팩',
      color: '#C26D10',
      soft: '#FFFBEB',
      border: '#FCD34D',
      dark: '#92400E'
    },
    {
      id: 'canglass',
      key: '4',
      label: '캔·유리',
      short: '캔·유리',
      sub: '고철·유리병',
      color: '#0D9488',
      soft: '#F0FDFA',
      border: '#5EEAD4',
      dark: '#115E59'
    },
    {
      id: 'general',
      key: '5',
      label: '일반쓰레기',
      short: '일반쓰레기',
      sub: '종량제 봉투',
      color: '#475569',
      soft: '#F1F5F9',
      border: '#CBD5E1',
      dark: '#1E293B'
    }
  ];

  const CATEGORY_MAP = Object.create(null);
  CATEGORIES.forEach(function (c) {
    CATEGORY_MAP[c.id] = c;
  });

  // 환경부 '내 손안의 분리배출' 기준 기반 58종 품목 (실존 브랜드·상표·인물명 없음)
  const ITEMS = [
    // 플라스틱 (10)
    { id: 'pet-clear', name: '투명 페트병', cond: '라벨·뚜껑 제거', cat: 'plastic', trap: false, diff: 1,
      tip: '내용물을 비우고 찌그러뜨려 따로 모으면 고품질 원료가 됩니다.' },
    { id: 'shampoo-bottle', name: '샴푸통 본체', cond: '물로 헹굼·펌프 분리', cat: 'plastic', trap: false, diff: 1,
      tip: '용기는 헹궈 플라스틱으로, 금속 스프링이 든 펌프는 일반쓰레기입니다.' },
    { id: 'delivery-box-clean', name: '배달 플라스틱 용기', cond: '깨끗이 세척함', cat: 'plastic', trap: true, diff: 2,
      tip: '이물질을 씻어내면 약간의 붉은 착색이 남아도 플라스틱으로 갑니다.' },
    { id: 'egg-tray-pet', name: '투명 플라스틱 계란판', cond: '속 비움·스티커 제거', cat: 'plastic', trap: false, diff: 2,
      tip: '깨끗한 투명 플라스틱 계란판은 라벨만 떼면 플라스틱류입니다.' },
    { id: 'iced-cup', name: '일회용 투명 컵', cond: '음료 비움·헹굼', cat: 'plastic', trap: false, diff: 1,
      tip: '빨대와 컵홀더는 따로 빼고 투명 컵만 헹궈 플라스틱으로 버립니다.' },
    { id: 'yogurt-bottle', name: '요구르트병', cond: '은박 뚜껑 제거', cat: 'plastic', trap: false, diff: 2,
      tip: '윗면 은박 뚜껑을 떼고 헹구면 플라스틱으로 재활용됩니다.' },
    { id: 'styrofoam-white', name: '흰색 택배 스티로폼', cond: '송장·테이프 제거', cat: 'plastic', trap: true, diff: 2,
      tip: '깨끗한 흰색 스티로폼은 테이프만 떼면 플라스틱(발포)류입니다.' },
    { id: 'detergent-jug', name: '세탁 세제통', cond: '속 헹굼·라벨 제거', cat: 'plastic', trap: false, diff: 1,
      tip: '잔여 세제를 물로 헹군 뒤 라벨을 떼면 플라스틱류로 배출합니다.' },
    { id: 'laundry-basket', name: '부서진 빨래 바구니', cond: '단일 플라스틱 재질', cat: 'plastic', trap: false, diff: 2,
      tip: '금속 손잡이가 없는 단일 플라스틱 바구니는 플라스틱류로 갑니다.' },
    { id: 'side-dish-container', name: '반찬 포장 용기', cond: '밀봉 비닐 제거·세척', cat: 'plastic', trap: false, diff: 2,
      tip: '윗면 비닐을 완전히 벗겨내고 깨끗이 씻으면 플라스틱류입니다.' },

    // 비닐 (10)
    { id: 'onion-mesh', name: '양파망·마늘망', cond: '내용물 비움', cat: 'vinyl', trap: true, diff: 3,
      tip: '의외의 반전! 합성수지(PE) 재질이라 일반이 아닌 비닐류로 버립니다.' },
    { id: 'snack-bag', name: '과자 봉지', cond: '부스러기 털어냄', cat: 'vinyl', trap: true, diff: 2,
      tip: '안쪽이 은빛이어도 비닐! 가루만 털어내면 비닐류로 재활용됩니다.' },
    { id: 'ramen-bag', name: '라면 봉지', cond: '스프 가루 제거', cat: 'vinyl', trap: true, diff: 2,
      tip: '겉봉지와 깨끗이 비운 스프 봉지는 모두 비닐류로 배출합니다.' },
    { id: 'bubble-wrap', name: '뽁뽁이 완충재', cond: '테이프·송장 제거', cat: 'vinyl', trap: false, diff: 1,
      tip: '에어캡은 테이프와 스티커만 떼어내면 깔끔한 비닐 재활용품입니다.' },
    { id: 'parcel-vinyl', name: '택배 비닐봉투', cond: '배송 송장 제거', cat: 'vinyl', trap: false, diff: 1,
      tip: '송장 스티커를 꼭 떼어내고 비닐류로 모아 배출해 주세요.' },
    { id: 'disposable-glove', name: '일회용 위생장갑', cond: '이물질 없음', cat: 'vinyl', trap: true, diff: 3,
      tip: '고무장갑과 달리 투명한 위생장갑은 비닐류로 분리배출합니다.' },
    { id: 'coffee-mix-bag', name: '커피믹스 겉봉지', cond: '가루 없음', cat: 'vinyl', trap: false, diff: 2,
      tip: '가루가 남지 않은 겉봉지는 비닐류로 모아 배출하면 됩니다.' },
    { id: 'icepack-water', name: '물 아이스팩 겉봉투', cond: '물 비움', cat: 'vinyl', trap: true, diff: 2,
      tip: '물 100% 아이스팩은 물을 흘려보내고 겉봉투만 비닐류로 버립니다.' },
    { id: 'pet-label', name: '페트병 비닐 라벨', cond: '본체에서 분리', cat: 'vinyl', trap: true, diff: 2,
      tip: '병에서 벗겨낸 얇은 라벨은 따로 모아 비닐류로 배출합니다.' },
    { id: 'ziplock-clean', name: '지퍼백', cond: '깨끗이 씻어 말림', cat: 'vinyl', trap: false, diff: 2,
      tip: '음식물 오염이 없는 깨끗한 지퍼백은 비닐류로 재활용됩니다.' },

    // 종이 (9)
    { id: 'parcel-box', name: '택배 골판지 상자', cond: '테이프·송장 제거', cat: 'paper', trap: false, diff: 1,
      tip: '테이프와 송장을 떼고 납작하게 펼쳐 종이류로 배출합니다.' },
    { id: 'newspaper', name: '신문지', cond: '물기 없이 정리', cat: 'paper', trap: false, diff: 1,
      tip: '물에 젖지 않게 반듯하게 펴서 끈으로 묶어 종이류로 냅니다.' },
    { id: 'pizza-lid-clean', name: '피자 박스 윗면', cond: '기름·소스 전혀 없음', cat: 'paper', trap: true, diff: 3,
      tip: '기름이 안 묻은 깨끗한 윗면만 오려내면 종이류로 재활용됩니다.' },
    { id: 'egg-tray-paper', name: '종이 계란판', cond: '깨끗함', cat: 'paper', trap: false, diff: 1,
      tip: '펄프로 만든 계란판은 오염이 없다면 종이류로 배출합니다.' },
    { id: 'paper-bag-clean', name: '무코팅 종이 쇼핑백', cond: '끈 손잡이 제거', cat: 'paper', trap: false, diff: 2,
      tip: '노끈이나 플라스틱 손잡이는 빼고 몸체만 종이류로 접어 버립니다.' },
    { id: 'milk-carton', name: '우유팩', cond: '헹궈서 펼침', cat: 'paper', trap: true, diff: 2,
      tip: '고급 펄프라 일반 폐지와 섞지 말고 종이팩 전용함(종이류)으로 냅니다.' },
    { id: 'note-paper', name: '다 쓴 공책 속지', cond: '스프링·비닐 제거', cat: 'paper', trap: false, diff: 1,
      tip: '철제 스프링과 비닐 표지는 떼고 종이 속지만 모아 배출합니다.' },
    { id: 'paper-cup-rinsed', name: '헹군 일회용 종이컵', cond: '음료 잔여물 없음', cat: 'paper', trap: true, diff: 2,
      tip: '깨끗이 헹궈 포개면 종이류(종이컵 전용함 권장)로 재활용됩니다.' },
    { id: 'book-no-vinyl', name: '헌 책자', cond: '비닐 덮개 제거', cat: 'paper', trap: false, diff: 1,
      tip: '비닐 코팅 겉표지가 있다면 벗겨내고 속지는 종이류로 배출합니다.' },

    // 캔·유리 (9)
    { id: 'soda-can', name: '알루미늄 음료 캔', cond: '속 비움·눌러줌', cat: 'canglass', trap: false, diff: 1,
      tip: '내용물을 비우고 헹군 뒤 가볍게 눌러 캔·고철류로 배출합니다.' },
    { id: 'tuna-can', name: '참치·통조림 캔', cond: '기름 세척·헹굼', cat: 'canglass', trap: false, diff: 1,
      tip: '기름기를 씻어내고 뚜껑은 손 조심해 캔 안에 넣어 배출합니다.' },
    { id: 'butane-can', name: '다 쓴 부탄가스 캔', cond: '구멍 뚫어 가스 제거', cat: 'canglass', trap: true, diff: 2,
      tip: '환기되는 곳에서 잔가스를 완전히 빼고 구멍을 뚫어 캔류로 냅니다.' },
    { id: 'soju-bottle', name: '유리 음료·소주병', cond: '내용물 비움', cat: 'canglass', trap: false, diff: 1,
      tip: '뚜껑을 열고 비운 온전한 유리병은 유리병류로 배출합니다.' },
    { id: 'jam-glass-jar', name: '유리 잼병', cond: '깨끗이 세척', cat: 'canglass', trap: false, diff: 1,
      tip: '속을 씻고 금속 뚜껑은 고철, 병은 유리로 나란히 배출합니다.' },
    { id: 'frying-pan', name: '낡은 프라이팬', cond: '단일 금속 재질', cat: 'canglass', trap: true, diff: 2,
      tip: '금속 프라이팬은 고철류! 플라스틱 손잡이는 분리하면 더 좋습니다.' },
    { id: 'spray-can', name: '스프레이 캔', cond: '잔가스 완전 제거', cat: 'canglass', trap: false, diff: 2,
      tip: '가스를 끝까지 빼고 구멍을 뚫어야 수거 차량 화재를 막을 수 있습니다.' },
    { id: 'metal-hanger', name: '철사 옷걸이', cond: '비닐 코팅 없음', cat: 'canglass', trap: false, diff: 2,
      tip: '세탁소 철사 옷걸이는 고철류로 분류되어 깔끔하게 재활용됩니다.' },
    { id: 'wine-bottle', name: '유리 와인병', cond: '마개 제거·비움', cat: 'canglass', trap: false, diff: 1,
      tip: '코르크 마개는 일반쓰레기로 빼고 병만 유리병류로 배출합니다.' },

    // 일반쓰레기 (20)
    { id: 'receipt', name: '종이 영수증', cond: '감열지 코팅', cat: 'general', trap: true, diff: 1,
      tip: '열 반응 화학 코팅 감열지라 종이 재활용이 안 되는 일반쓰레기입니다.' },
    { id: 'broken-glass', name: '깨진 유리컵', cond: '날카로운 파편', cat: 'general', trap: true, diff: 1,
      tip: '깨진 유리는 재활용 불가! 신문지에 두껍게 싸서 일반/불연성 마대로 냅니다.' },
    { id: 'pizza-box-greasy', name: '기름 묻은 피자 박스', cond: '치즈·기름 얼룩', cat: 'general', trap: true, diff: 1,
      tip: '기름과 소스가 배면 재생 펄프를 망쳐서 일반쓰레기로 버립니다.' },
    { id: 'toothbrush', name: '다 쓴 칫솔', cond: '플라스틱+나일론', cat: 'general', trap: true, diff: 2,
      tip: '손잡이와 칫솔모가 결합된 복합 재질이라 일반쓰레기로 배출합니다.' },
    { id: 'rubber-glove', name: '찢어진 고무장갑', cond: '합성고무 재질', cat: 'general', trap: true, diff: 2,
      tip: '합성고무라 녹여 재활용할 수 없어 종량제 봉투로 버립니다.' },
    { id: 'pill-blister', name: '빈 알약 포장재', cond: '플라스틱+은박 압착', cat: 'general', trap: true, diff: 2,
      tip: '복합 압착된 빈 포장재는 일반쓰레기! 남은 약은 약국 수거함행입니다.' },
    { id: 'eggshell', name: '달걀 껍데기', cond: '딱딱한 석회질', cat: 'general', trap: true, diff: 2,
      tip: '동물 사료·퇴비로 쓸 수 없는 석회질이라 음식물이 아닌 일반쓰레기입니다.' },
    { id: 'fruit-foam-net', name: '과일 그물 완충재', cond: '낱알 스펀지 망', cat: 'general', trap: true, diff: 3,
      tip: '양파망과 달리 과일 낱알 발포 그물망은 일반쓰레기로 배출합니다.' },
    { id: 'coated-flyer', name: '반짝 코팅 전단지', cond: '비닐 코팅지', cat: 'general', trap: true, diff: 2,
      tip: '물에 불려도 녹지 않는 코팅 전단지는 종이가 아닌 일반쓰레기입니다.' },
    { id: 'straw', name: '플라스틱 빨대', cond: '작고 가벼움', cat: 'general', trap: true, diff: 3,
      tip: '플라스틱이지만 너무 작아 선별기 틈에 빠져 일반쓰레기로 갑니다.' },
    { id: 'ballpen', name: '다 쓴 볼펜', cond: '복합 재질', cat: 'general', trap: true, diff: 2,
      tip: '플라스틱·고무·금속 스프링이 섞인 복합 재질이라 일반쓰레기입니다.' },
    { id: 'heatproof-glass', name: '내열 유리 그릇', cond: '전자레인지·오븐용', cat: 'general', trap: true, diff: 3,
      tip: '일반 유리병과 녹는점이 달라 섞으면 안 되는 일반/불연성 쓰레기입니다.' },
    { id: 'cup-ramen-stained', name: '국물 밴 컵라면 용기', cond: '얼룩이 안 지워짐', cat: 'general', trap: true, diff: 2,
      tip: '붉은 기름 얼룩이 세척 후에도 남으면 일반쓰레기로 버려야 합니다.' },
    { id: 'mirror', name: '깨진 손거울', cond: '은 코팅 유리', cat: 'general', trap: true, diff: 2,
      tip: '뒷면 화학 코팅 때문에 유리병과 함께 녹일 수 없어 일반쓰레기입니다.' },
    { id: 'foil', name: '구겨진 알루미늄 호일', cond: '요리용 은박지', cat: 'general', trap: true, diff: 3,
      tip: '캔과 같은 금속이어도 선별이 안 되는 제품류라 일반쓰레기입니다.' },
    { id: 'wet-wipe', name: '사용한 물티슈', cond: '합성섬유 재질', cat: 'general', trap: true, diff: 2,
      tip: '종이가 아니라 플라스틱 섬유! 변기에 넣어도 막히니 일반쓰레기입니다.' },
    { id: 'ceramic-mug', name: '깨진 도자기 머그컵', cond: '사기·도기 재질', cat: 'general', trap: true, diff: 2,
      tip: '도자기는 재활용 불가 불연성이라 신문지에 싸서 일반/불연성 마대로 냅니다.' },
    { id: 'wooden-chopsticks', name: '일회용 나무젓가락', cond: '사용 후 오염', cat: 'general', trap: false, diff: 1,
      tip: '음식물이 스민 나무젓가락은 재활용이 불가해 일반쓰레기입니다.' },
    { id: 'toothpaste-tube', name: '다 쓴 치약 튜브', cond: '복합 압착 튜브', cat: 'general', trap: true, diff: 3,
      tip: '플라스틱과 알루미늄이 겹쳐진 튜브는 일반 종량제 봉투로 버립니다.' },
    { id: 'icepack-gel', name: '젤 아이스팩', cond: '말랑한 젤 타입', cat: 'general', trap: true, diff: 3,
      tip: '젤은 하수구에 절대 금지! 통째로 종량제 봉투나 전용 수거함에 냅니다.' }
  ];

  const RANKS = [
    { id: 'S+', minScore: 3600, minAcc: 0.9, title: '전설의 동대표 분리수거 반장', short: '전설의 반장', badge: 'S+', color: '#B45309', bg: '#FEF3C7', line: '우리 아파트 관리소장이 스카우트하러 올 수준입니다.' },
    { id: 'S',  minScore: 2600, minAcc: 0,   title: '아파트 분리수거 명예 반장',   short: '명예 반장',   badge: 'S',  color: '#1D6A4E', bg: '#DCFCE7', line: '주민 단톡방에 팩트체크 짤 올려도 반박 불가!' },
    { id: 'A',  minScore: 1800, minAcc: 0,   title: '눈썰미 만렙 환경 지킴이',     short: '환경 지킴이', badge: 'A',  color: '#2563EB', bg: '#DBEAFE', line: '웬만한 헷갈리는 쓰레기는 눈 감고도 맞히시네요.' },
    { id: 'B',  minScore: 1000, minAcc: 0,   title: '성실한 동네 분리배출러',       short: '성실 배출러', badge: 'B',  color: '#7C3AED', bg: '#EDE9FE', line: '양파망이랑 영수증만 조심하면 바로 반장 승진!' },
    { id: 'C',  minScore: 400,  minAcc: 0,   title: '헷갈리는 종량제 견습생',       short: '종량제 견습', badge: 'C',  color: '#C2410C', bg: '#FFEDD5', line: '오늘 틀린 팩트체크 메모가 다음 판 치트키입니다.' },
    { id: 'D',  minScore: 0,    minAcc: 0,   title: '긴급 팩트체크 대상자',         short: '팩트체크 요망', badge: 'D', color: '#475569', bg: '#E2E8F0', line: '괜찮아요! 한 판만 더 하면 분리수거 장인 예약!' }
  ];

  function getRank(score, accuracy) {
    for (var i = 0; i < RANKS.length; i++) {
      var r = RANKS[i];
      if (score >= r.minScore && accuracy >= r.minAcc) return r;
    }
    return RANKS[RANKS.length - 1];
  }

  global.RECYCLE_DATA = {
    CATEGORIES: CATEGORIES,
    CATEGORY_MAP: CATEGORY_MAP,
    ITEMS: ITEMS,
    RANKS: RANKS,
    getRank: getRank,
    ROUND_SECONDS: 60,
    WRONG_PENALTY_SEC: 2
  };
})(window);
