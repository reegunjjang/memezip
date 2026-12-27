'use strict';

window.GAME_DATA = (() => {
  const SPICES = [
    {
      id: 'mild',
      name: '순한맛',
      short: '순한',
      key: 'Q',
      color: '#ff8a2b',
      brothTop: '#f56a1d',
      brothBottom: '#c94112',
      glow: 'rgba(255, 138, 43, 0.38)',
      badgeBg: '#fff1e2',
      badgeText: '#b8430b',
      priceBonus: 0,
      desc: '달콤 짭짤 골목길 기본 양념'
    },
    {
      id: 'medium',
      name: '중간맛',
      short: '중간',
      key: 'W',
      color: '#e53524',
      brothTop: '#e0291b',
      brothBottom: '#99120a',
      glow: 'rgba(229, 53, 36, 0.42)',
      badgeBg: '#ffe7e5',
      badgeText: '#b31910',
      priceBonus: 500,
      desc: '칼칼하게 스트레스 풀리는 매콤함'
    },
    {
      id: 'lava',
      name: '핵매운맛',
      short: '핵매운',
      key: 'E',
      color: '#9b0f1b',
      brothTop: '#ad0c18',
      brothBottom: '#4d040a',
      glow: 'rgba(181, 14, 29, 0.55)',
      badgeBg: '#3a0b10',
      badgeText: '#ff8d7a',
      priceBonus: 1200,
      desc: '입안이 화산처럼 터지는 용암 소스'
    }
  ];

  const INGREDIENTS = [
    {
      id: 'tteok',
      name: '떡',
      fullName: '쫀득 밀떡',
      key: '1',
      price: 2500,
      maxStock: 10,
      refillMs: 1100,
      color: '#fff3df',
      accent: '#e65b28',
      station: '철판'
    },
    {
      id: 'eomuk',
      name: '어묵',
      fullName: '꼬치 어묵',
      key: '2',
      price: 2000,
      maxStock: 10,
      refillMs: 1100,
      color: '#f2c178',
      accent: '#b8762c',
      station: '육수통'
    },
    {
      id: 'egg',
      name: '계란',
      fullName: '반숙 계란',
      key: '3',
      price: 1500,
      maxStock: 8,
      refillMs: 1000,
      color: '#fffdf5',
      accent: '#f5a623',
      station: '찜판'
    },
    {
      id: 'twigim',
      name: '튀김',
      fullName: '바삭 모둠튀김',
      key: '4',
      price: 3000,
      maxStock: 7,
      refillMs: 1450,
      color: '#f5b83d',
      accent: '#c97810',
      station: '튀김기'
    },
    {
      id: 'sundae',
      name: '순대',
      fullName: '찰진 당면순대',
      key: '5',
      price: 3500,
      maxStock: 7,
      refillMs: 1350,
      color: '#574147',
      accent: '#2c1e22',
      station: '찜기'
    }
  ];

  // 100% original fictional street characters (no real brands or people)
  const CUSTOMERS = [
    {
      id: 'minji',
      name: '하교길 민지',
      role: '단골 학생',
      skin: '#ffd9bc',
      hair: '#2b2226',
      shirt: '#3b6fd8',
      mood: 'normal',
      patienceMod: 1.08,
      tipMod: 1.0,
      vip: false,
      lines: {
        order: ['사장님~ 학원 가기 전에 빨리요!', '국물 넉넉하게 담아주세요!', '오늘도 떡볶이 냄새 미쳤다!'],
        happy: ['역시 이 집이 최고예요!', '꿀맛! 내일 또 올게요!', '딱 제가 원한 맵기예요!'],
        wrong: ['어라? 제가 시킨 거랑 다른데요!', '잠깐만요, 메뉴 다시 봐주세요!'],
        leave: ['학원 늦겠다... 다음에 올게요!']
      }
    },
    {
      id: 'kim',
      name: '야근 탈출 김대리',
      role: '직장인',
      skin: '#f6cca9',
      hair: '#1f232b',
      shirt: '#4a5568',
      mood: 'tired',
      patienceMod: 0.94,
      tipMod: 1.15,
      vip: false,
      lines: {
        order: ['부장님 잔소리 날려버릴 한 접시요!', '퇴근길 유일한 낙입니다...', '칼칼하게 부탁드려요 사장님!'],
        happy: ['크으~ 하루 피로가 싹 녹네요!', '야근 수당보다 값진 맛입니다!'],
        wrong: ['사장님... 오늘 회의도 꼬였는데 이것마저...', '주문서 한 번만 확인해 주세요!'],
        leave: ['막차 놓치겠네요... 갑니다...']
      }
    },
    {
      id: 'volcano',
      name: '화산삼촌',
      role: '맵부심 만렙',
      skin: '#f0be96',
      hair: '#3e2723',
      shirt: '#b8251e',
      mood: 'fiery',
      patienceMod: 0.9,
      tipMod: 1.25,
      vip: false,
      prefersLava: true,
      lines: {
        order: ['얼얼하게 땀 좀 빼고 싶구만!', '화끈한 걸로 한 판 말아주소!', '내 혀를 놀라게 해봐!'],
        happy: ['하하하! 이거지! 이마에 땀 송글송글!', '인정! 동네 최강 화력이네!'],
        wrong: ['이게 뭐야, 내가 주문한 맛이 아니잖아!', '화력이 빗나갔어 사장님!'],
        leave: ['흥, 기다리다 식어버렸구만!']
      }
    },
    {
      id: 'coach',
      name: '헬스장 박코치',
      role: '단백질 수호자',
      skin: '#e8b489',
      hair: '#1a1a1a',
      shirt: '#1d8a68',
      mood: 'energetic',
      patienceMod: 1.0,
      tipMod: 1.1,
      vip: false,
      lines: {
        order: ['치팅데이 시작합니다! 빠르게 주세요!', '계란 있으면 단백질 완벽하죠!', '득근 후에 분식은 국룰이죠!'],
        happy: ['오운완 보상 제대로 받았습니다!', '에너지 200% 충전 완료!'],
        wrong: ['어이쿠! 식단 계산이 틀어졌어요!', '주문 조합이 달라요 사장님!'],
        leave: ['근손실 오기 전에 가야겠습니다!']
      }
    },
    {
      id: 'lee',
      name: '미식가 이여사',
      role: '골목 VIP',
      skin: '#fde0c8',
      hair: '#5c3c4c',
      shirt: '#a84b7a',
      mood: 'vip',
      patienceMod: 0.82,
      tipMod: 1.85,
      vip: true,
      lines: {
        order: ['이 골목에서 소문 듣고 왔어요. 실력 좀 볼까요?', '정확하고 깔끔하게 부탁해요!', 'VIP 단골 될 준비 됐어요~'],
        happy: ['어머, 감칠맛이 예술이네! 팁 듬뿍 드릴게!', '이 집 별 다섯 개 드려야겠어!'],
        wrong: ['어머나, 주문이 틀렸잖아! 실망할 뻔했어요!', '다시 정성껏 담아주세요!'],
        leave: ['기다리다 지쳤어요. 옆 골목 갈래요!']
      }
    },
    {
      id: 'taxi',
      name: '심야 송기사님',
      role: '야간 단골',
      skin: '#eec099',
      hair: '#3f4552',
      shirt: '#2c5282',
      mood: 'chill',
      patienceMod: 1.05,
      tipMod: 1.2,
      vip: false,
      lines: {
        order: ['비상등 켜놓고 잠깐 들렀어요!', '밤공기 차가울 땐 역시 포장마차지!', '따끈하게 한 접시 부탁해요!'],
        happy: ['속이 든든하네요! 안전운전 하겠습니다!', '역시 밤참은 사장님 손맛이지!'],
        wrong: ['어허, 내 주문하고 살짝 다르네?', '사장님, 다시 한 번 봐주쇼!'],
        leave: ['콜 잡혀서 먼저 가봐야겠네요!']
      }
    },
    {
      id: 'couple',
      name: '야시장 단골 듀오',
      role: '폭풍 주문 VIP',
      skin: '#ffdec4',
      hair: '#473026',
      shirt: '#d97706',
      mood: 'vip',
      patienceMod: 0.85,
      tipMod: 1.9,
      vip: true,
      lines: {
        order: ['우리 둘이 먹을 거라 푸짐하게 주세요!', '떡튀순 완벽 조합 기대할게요!', '인증샷 찍기 좋게 담아주세요!'],
        happy: ['와 비주얼 대박! 단골 도장 쾅!', '둘이 먹다 하나 사라져도 모르겠다!'],
        wrong: ['어? 우리 시킨 토핑이 안 맞아요!', '다시 조합해 주세요 사장님!'],
        leave: ['배고파서 다른 데 갈래요~']
      }
    }
  ];

  const STAGES = [
    {
      id: 1,
      title: '개업 첫날 골목길',
      subtitle: '순한·중간맛 떡볶이와 어묵·계란으로 첫 손님을 맞아요',
      duration: 60,
      targetSales: 18000,
      targetOrders: 4,
      maxSlots: 2,
      spices: ['mild', 'medium'],
      ingredients: ['tteok', 'eomuk', 'egg'],
      minItems: 2,
      maxItems: 2,
      allowDouble: false,
      vipChance: 0,
      spawnInterval: 4.4,
      basePatience: 28,
      stockDrain: false,
      tip: '1) 매운맛 소스 선택 → 2) 주문 재료 담기 → 3) 손님 카드 클릭(또는 Space)으로 서빙!'
    },
    {
      id: 2,
      title: '하교길 튀김 러시',
      subtitle: '튀김기 가동! 바삭 모둠튀김 주문이 밀려와요',
      duration: 65,
      targetSales: 28000,
      targetOrders: 5,
      maxSlots: 2,
      spices: ['mild', 'medium'],
      ingredients: ['tteok', 'eomuk', 'egg', 'twigim'],
      minItems: 2,
      maxItems: 3,
      allowDouble: false,
      vipChance: 0.08,
      spawnInterval: 4.0,
      basePatience: 26,
      stockDrain: true,
      tip: '재료가 떨어지면 트레이를 눌러 보충(R키)하세요!'
    },
    {
      id: 3,
      title: '떡튀순 완전체 개시',
      subtitle: '순대 찜기 오픈! 분식 5대장이 모두 모였어요',
      duration: 70,
      targetSales: 38000,
      targetOrders: 6,
      maxSlots: 3,
      spices: ['mild', 'medium'],
      ingredients: ['tteok', 'eomuk', 'egg', 'twigim', 'sundae'],
      minItems: 2,
      maxItems: 3,
      allowDouble: false,
      vipChance: 0.12,
      spawnInterval: 3.7,
      basePatience: 25,
      stockDrain: true,
      tip: '연속으로 빠르게 서빙하면 콤보 보너스와 피버 게이지가 차오릅니다!'
    },
    {
      id: 4,
      title: '핵매운맛 챌린지 데이',
      subtitle: '용암 소스 해금! 맵부심 손님들이 줄을 서요',
      duration: 72,
      targetSales: 48000,
      targetOrders: 7,
      maxSlots: 3,
      spices: ['mild', 'medium', 'lava'],
      ingredients: ['tteok', 'eomuk', 'egg', 'twigim', 'sundae'],
      minItems: 2,
      maxItems: 3,
      allowDouble: false,
      vipChance: 0.16,
      spawnInterval: 3.4,
      basePatience: 24,
      stockDrain: true,
      tip: '핵매운맛(E)은 추가 매출 +₩1,200! 화산삼촌 단골을 노려보세요.'
    },
    {
      id: 5,
      title: '비 오는 날 포장마차',
      subtitle: '빗소리 가득한 밤, 뜨끈한 떡·어묵 주문 폭주',
      duration: 75,
      targetSales: 58000,
      targetOrders: 8,
      maxSlots: 3,
      spices: ['mild', 'medium', 'lava'],
      ingredients: ['tteok', 'eomuk', 'egg', 'twigim', 'sundae'],
      minItems: 2,
      maxItems: 4,
      allowDouble: true,
      vipChance: 0.18,
      spawnInterval: 3.2,
      basePatience: 23,
      stockDrain: true,
      weather: 'rain',
      tip: '이제 같은 재료를 2개(×2) 원하는 곱빼기 주문이 등장해요!'
    },
    {
      id: 6,
      title: '퇴근길 직장인 대란',
      subtitle: '야근 탈출 직장인들의 매콤한 스트레스 해소 타임',
      duration: 75,
      targetSales: 70000,
      targetOrders: 9,
      maxSlots: 3,
      spices: ['mild', 'medium', 'lava'],
      ingredients: ['tteok', 'eomuk', 'egg', 'twigim', 'sundae'],
      minItems: 3,
      maxItems: 4,
      allowDouble: true,
      vipChance: 0.22,
      spawnInterval: 2.95,
      basePatience: 22,
      stockDrain: true,
      tip: '피버 타임엔 손님 인내심이 멈추고 모든 매출이 2배가 됩니다!'
    },
    {
      id: 7,
      title: '골목 미식가 점검일',
      subtitle: '까다롭지만 팁이 쏠쏠한 VIP 손님이 자주 찾아와요',
      duration: 80,
      targetSales: 86000,
      targetOrders: 10,
      maxSlots: 3,
      spices: ['mild', 'medium', 'lava'],
      ingredients: ['tteok', 'eomuk', 'egg', 'twigim', 'sundae'],
      minItems: 3,
      maxItems: 4,
      allowDouble: true,
      vipChance: 0.36,
      spawnInterval: 2.8,
      basePatience: 21,
      stockDrain: true,
      tip: 'VIP 손님은 금색 테두리! 인내심이 짧으니 최우선 서빙하세요.'
    },
    {
      id: 8,
      title: '불금 심야 야시장',
      subtitle: '4석 풀오픈! 네온 간판 아래 숨 쉴 틈 없는 러시',
      duration: 80,
      targetSales: 102000,
      targetOrders: 12,
      maxSlots: 4,
      spices: ['mild', 'medium', 'lava'],
      ingredients: ['tteok', 'eomuk', 'egg', 'twigim', 'sundae'],
      minItems: 3,
      maxItems: 4,
      allowDouble: true,
      vipChance: 0.3,
      spawnInterval: 2.55,
      basePatience: 21,
      stockDrain: true,
      tip: '손님 슬롯이 4칸으로 확장! 키보드 Space는 일치하는 손님을 자동 서빙합니다.'
    },
    {
      id: 9,
      title: '이열치열 용암 축제',
      subtitle: '핵매운맛과 풀세트 주문이 쉴 새 없이 쏟아져요',
      duration: 85,
      targetSales: 122000,
      targetOrders: 14,
      maxSlots: 4,
      spices: ['mild', 'medium', 'lava'],
      ingredients: ['tteok', 'eomuk', 'egg', 'twigim', 'sundae'],
      minItems: 3,
      maxItems: 5,
      allowDouble: true,
      vipChance: 0.35,
      spawnInterval: 2.35,
      basePatience: 20,
      stockDrain: true,
      lavaBias: 0.55,
      tip: '업그레이드 상점에서 화력과 비법 육수를 강화하면 훨씬 수월해요!'
    },
    {
      id: 10,
      title: '전설의 포장마차 피날레',
      subtitle: '동네 모든 단골이 총출동하는 최후의 떡튀순 대첩!',
      duration: 90,
      targetSales: 148000,
      targetOrders: 16,
      maxSlots: 4,
      spices: ['mild', 'medium', 'lava'],
      ingredients: ['tteok', 'eomuk', 'egg', 'twigim', 'sundae'],
      minItems: 3,
      maxItems: 5,
      allowDouble: true,
      vipChance: 0.42,
      spawnInterval: 2.15,
      basePatience: 19.5,
      stockDrain: true,
      lavaBias: 0.48,
      tip: '마지막 10단계! 피버를 이어가며 전설의 포장마차 칭호를 차지하세요!'
    }
  ];

  const UPGRADES = [
    {
      id: 'burner',
      name: '터보 화력 버너',
      desc: '재료 보충·튀김 속도 +18% / 레벨',
      maxLevel: 4,
      costs: [15000, 35000, 65000, 110000]
    },
    {
      id: 'broth',
      name: '할매 비법 육수',
      desc: '모든 메뉴 판매가 +15% / 레벨',
      maxLevel: 4,
      costs: [20000, 45000, 80000, 130000]
    },
    {
      id: 'smile',
      name: '단골 서비스 어묵국물',
      desc: '손님 인내심 시간 +14% / 레벨',
      maxLevel: 4,
      costs: [18000, 40000, 72000, 120000]
    }
  ];

  const RANKS = [
    { minScore: 150000, grade: 'S+', title: '전설의 포장마차 마스터', stamp: '전설 단골' },
    { minScore: 95000,  grade: 'S',  title: '골목길 떡튀순 지배자', stamp: '특급 단골' },
    { minScore: 55000,  grade: 'A',  title: '화력 만렙 분식 장인', stamp: '우수 단골' },
    { minScore: 28000,  grade: 'B',  title: '야시장 인기 사장님', stamp: '인증 단골' },
    { minScore: 0,      grade: 'C',  title: '새내기 포장마차 주인', stamp: '신규 단골' }
  ];

  return { SPICES, INGREDIENTS, CUSTOMERS, STAGES, UPGRADES, RANKS };
})();
