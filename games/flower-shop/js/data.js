/* ==========================================================================
   동네 꽃집 — Game Data: Flowers, Wraps, Ribbons, Stages 1~10, Personas
   100% Original Fictional Content · AdSense & Trademark Safe
   ========================================================================== */

(function (global) {
  'use strict';

  const FLOWERS = [
    {
      id: 'rose',
      name: '장미',
      shortName: '장미',
      key: '1',
      price: 4500,
      color: '#D93848',
      accent: '#FF8A95',
      thornsPerStem: 2,
      meaning: '열정과 사랑',
      badge: '가시 있음'
    },
    {
      id: 'tulip',
      name: '튤립',
      shortName: '튤립',
      key: '2',
      price: 4000,
      color: '#F08A5D',
      accent: '#FFD3B6',
      thornsPerStem: 0,
      meaning: '설레는 고백',
      badge: '매끈 줄기'
    },
    {
      id: 'babysbreath',
      name: '안개꽃',
      shortName: '안개꽃',
      key: '3',
      price: 3000,
      color: '#7FB5C9',
      accent: '#FFFFFF',
      thornsPerStem: 0,
      meaning: '맑은 마음',
      badge: '풍성 필러'
    },
    {
      id: 'sunflower',
      name: '해바라기',
      shortName: '해바라기',
      key: '4',
      price: 5000,
      color: '#F4B41A',
      accent: '#634128',
      thornsPerStem: 0, // Stage 3+ adds wild stem trim on sunflowers
      wildStemFromStage: 3,
      meaning: '응원과 행운',
      badge: '굵은 줄기'
    }
  ];

  const PAPERS = [
    {
      id: 'kraft',
      name: '크라프트',
      key: 'Q',
      fill: '#D8B185',
      shade: '#B98D5F',
      stroke: '#8D6740',
      inner: '#E8CBA7'
    },
    {
      id: 'pink',
      name: '파스텔 핑크',
      key: 'W',
      fill: '#F5C4CE',
      shade: '#E19EAD',
      stroke: '#B86E7F',
      inner: '#FCE2E8'
    },
    {
      id: 'mint',
      name: '민트 린넨',
      key: 'E',
      fill: '#B6DEC9',
      shade: '#8BBEA3',
      stroke: '#588B70',
      inner: '#DCF1E6'
    },
    {
      id: 'black',
      name: '미드나잇 블랙',
      key: 'A',
      fill: '#333642',
      shade: '#22242E',
      stroke: '#161820',
      inner: '#4D5163'
    }
  ];

  const RIBBONS = [
    {
      id: 'red',
      name: '레드 새틴',
      key: 'Z',
      color: '#D63646',
      highlight: '#F47683',
      dark: '#9E1E2B'
    },
    {
      id: 'gold',
      name: '골드 실크',
      key: 'X',
      color: '#DCA32C',
      highlight: '#F7D77E',
      dark: '#9C6D11'
    },
    {
      id: 'ivory',
      name: '아이보리 레이스',
      key: 'C',
      color: '#F4ECDD',
      highlight: '#FFFFFF',
      dark: '#C5B49A'
    },
    {
      id: 'lavender',
      name: '라벤더 벨벳',
      key: 'V',
      color: '#9C7CC4',
      highlight: '#C9B3E6',
      dark: '#6C4F94'
    }
  ];

  const STAGES = [
    {
      id: 1,
      name: '평온한 월요일 오픈',
      theme: '동네 첫 개업일 · 가볍게 시작해요',
      goalBouquets: 3,
      timeLimit: 80,
      patienceBase: 34,
      minStems: 2,
      maxStems: 3,
      flowerPool: ['rose', 'tulip', 'babysbreath'],
      paperPool: ['kraft', 'pink'],
      ribbonPool: ['red', 'ivory'],
      vipChance: 0,
      showQueue: false,
      wildSunflower: false,
      perfectTimeBonus: 0
    },
    {
      id: 2,
      name: '100일 커플의 설렘',
      theme: '장미 가시 정리 본격 개시',
      goalBouquets: 4,
      timeLimit: 85,
      patienceBase: 31,
      minStems: 3,
      maxStems: 4,
      flowerPool: ['rose', 'tulip', 'babysbreath'],
      paperPool: ['kraft', 'pink', 'mint'],
      ribbonPool: ['red', 'gold', 'ivory'],
      vipChance: 0.1,
      showQueue: false,
      wildSunflower: false,
      perfectTimeBonus: 0
    },
    {
      id: 3,
      name: '감사의 날 전야제',
      theme: '해바라기 등장 · 굵은 줄기 손질 추가',
      goalBouquets: 5,
      timeLimit: 90,
      patienceBase: 29,
      minStems: 3,
      maxStems: 5,
      flowerPool: ['rose', 'tulip', 'babysbreath', 'sunflower'],
      paperPool: ['kraft', 'pink', 'mint'],
      ribbonPool: ['red', 'gold', 'ivory'],
      vipChance: 0.15,
      showQueue: false,
      wildSunflower: true,
      perfectTimeBonus: 1
    },
    {
      id: 4,
      name: '기념일 오후 러시',
      theme: '4종 포장지·리본 전체 개방',
      goalBouquets: 5,
      timeLimit: 85,
      patienceBase: 27,
      minStems: 4,
      maxStems: 5,
      flowerPool: ['rose', 'tulip', 'babysbreath', 'sunflower'],
      paperPool: ['kraft', 'pink', 'mint', 'black'],
      ribbonPool: ['red', 'gold', 'ivory', 'lavender'],
      vipChance: 0.2,
      showQueue: false,
      wildSunflower: true,
      perfectTimeBonus: 1
    },
    {
      id: 5,
      name: '프로포즈 골든아워',
      theme: 'VIP 단골 손님 본격 등장 (팁 2배!)',
      goalBouquets: 6,
      timeLimit: 92,
      patienceBase: 25,
      minStems: 4,
      maxStems: 6,
      flowerPool: ['rose', 'tulip', 'babysbreath', 'sunflower'],
      paperPool: ['kraft', 'pink', 'mint', 'black'],
      ribbonPool: ['red', 'gold', 'ivory', 'lavender'],
      vipChance: 0.35,
      showQueue: true,
      wildSunflower: true,
      perfectTimeBonus: 2
    },
    {
      id: 6,
      name: '졸업·입학 축하 행렬',
      theme: '안개꽃·해바라기 풍성 부케 & 대기열 미리보기',
      goalBouquets: 6,
      timeLimit: 90,
      patienceBase: 24,
      minStems: 5,
      maxStems: 7,
      flowerPool: ['rose', 'tulip', 'babysbreath', 'sunflower'],
      paperPool: ['kraft', 'pink', 'mint', 'black'],
      ribbonPool: ['red', 'gold', 'ivory', 'lavender'],
      vipChance: 0.3,
      showQueue: true,
      wildSunflower: true,
      perfectTimeBonus: 2
    },
    {
      id: 7,
      name: '결혼기념일 저녁 피크',
      theme: '빠른 템포의 단골 릴레이',
      goalBouquets: 7,
      timeLimit: 92,
      patienceBase: 22,
      minStems: 5,
      maxStems: 7,
      flowerPool: ['rose', 'tulip', 'babysbreath', 'sunflower'],
      paperPool: ['kraft', 'pink', 'mint', 'black'],
      ribbonPool: ['red', 'gold', 'ivory', 'lavender'],
      vipChance: 0.35,
      showQueue: true,
      wildSunflower: true,
      perfectTimeBonus: 2
    },
    {
      id: 8,
      name: '비 오는 날의 감성 주문',
      theme: '퍼펙트 포장 시 영업시간 +3초 보너스!',
      goalBouquets: 7,
      timeLimit: 88,
      patienceBase: 21,
      minStems: 5,
      maxStems: 8,
      flowerPool: ['rose', 'tulip', 'babysbreath', 'sunflower'],
      paperPool: ['kraft', 'pink', 'mint', 'black'],
      ribbonPool: ['red', 'gold', 'ivory', 'lavender'],
      vipChance: 0.4,
      showQueue: true,
      wildSunflower: true,
      perfectTimeBonus: 3
    },
    {
      id: 9,
      name: '연말 시상·승진 축하 러시',
      theme: '대형 믹스 부케 & VIP 연속 방문',
      goalBouquets: 8,
      timeLimit: 94,
      patienceBase: 20,
      minStems: 6,
      maxStems: 8,
      flowerPool: ['rose', 'tulip', 'babysbreath', 'sunflower'],
      paperPool: ['kraft', 'pink', 'mint', 'black'],
      ribbonPool: ['red', 'gold', 'ivory', 'lavender'],
      vipChance: 0.48,
      showQueue: true,
      wildSunflower: true,
      perfectTimeBonus: 3
    },
    {
      id: 10,
      name: '전설의 대목 · 마스터 시험',
      theme: '최종 관문! 모든 기념일 손님 총출동',
      goalBouquets: 9,
      timeLimit: 96,
      patienceBase: 19,
      minStems: 6,
      maxStems: 9,
      flowerPool: ['rose', 'tulip', 'babysbreath', 'sunflower'],
      paperPool: ['kraft', 'pink', 'mint', 'black'],
      ribbonPool: ['red', 'gold', 'ivory', 'lavender'],
      vipChance: 0.55,
      showQueue: true,
      wildSunflower: true,
      perfectTimeBonus: 3
    }
  ];

  // 100% original everyday fictional customer personas
  const CUSTOMERS = [
    { name: '민수 씨', role: '100일 커플', hair: '#3B2B23', shirt: '#5B8A72', skin: '#F6D3B8' },
    { name: '서연 씨', role: '결혼기념일', hair: '#5A392C', shirt: '#D97B84', skin: '#FCE0CB' },
    { name: '도윤 씨', role: '졸업 축하', hair: '#2A2D38', shirt: '#5674A6', skin: '#F2C9A8' },
    { name: '지민 씨', role: '승진 축하', hair: '#4B3429', shirt: '#C9963B', skin: '#F9DAC2' },
    { name: '하늘 씨', role: '부모님 감사', hair: '#6A4738', shirt: '#7C6FA6', skin: '#F7D6BC' },
    { name: '은우 씨', role: '첫 고백', hair: '#2E2622', shirt: '#D16C4E', skin: '#F3CCA9' },
    { name: '다혜 씨', role: '집들이 선물', hair: '#42302A', shirt: '#4B8B68', skin: '#FBDFC8' },
    { name: '준호 씨', role: '생일 서프라이즈', hair: '#35312E', shirt: '#3B6E8C', skin: '#F0C7A5' },
    { name: '소라 씨', role: '퇴임 기념', hair: '#5E3D31', shirt: '#A85B7B', skin: '#FADAC0' },
    { name: '태양 씨', role: '개업 축하', hair: '#262321', shirt: '#D49B2A', skin: '#F2C6A1' }
  ];

  const OCCASIONS = [
    { tag: '100일 기념', quotes: ['오늘 딱 100일이에요! 설레게 묶어주세요!', '100일 데이트 가기 전에 꼭 들렀어요!'] },
    { tag: '결혼기념일', quotes: ['결혼기념일 저녁 식사 전에 깜짝 선물하려고요.', '매년 여기서 맞추는 기념일 꽃다발 부탁드려요!'] },
    { tag: '프로포즈', quotes: ['심장이 터질 것 같아요… 완벽하게 부탁드려요!', '오늘 꼭 성공해야 해요! 가시 조심해 주세요!'] },
    { tag: '부모님 감사', quotes: ['부모님께 감사 인사드리러 가는 길이에요.', '화사하고 단정하게 포장해 주실 수 있을까요?'] },
    { tag: '졸업·입학', quotes: ['사진 찍을 때 제일 예쁘게 나오게 부탁해요!', '새 출발 응원하는 밝은 느낌으로 챙겨주세요!'] },
    { tag: '승진·개업', quotes: ['동료 승진 축하 자리라 품격 있게 부탁드려요.', '기분 좋은 출발이 되도록 풍성하게 담아주세요!'] },
    { tag: '생일 축하', quotes: ['친구 생일 파티 10분 전이에요! 스피드 부탁드려요!', '주인공이 제일 좋아하는 조합으로 맞춰주세요!'] }
  ];

  function getRankInfo(score, accuracy, maxStageCleared) {
    if (score >= 280000 || (maxStageCleared >= 10 && accuracy >= 90)) {
      return {
        grade: 'S+',
        title: '전설의 마스터 플로리스트',
        comment: '가시 한 올도 놓치지 않는 신의 손놀림! 골목 최고의 기념일 구조대장입니다.'
      };
    }
    if (score >= 160000 || (maxStageCleared >= 7 && accuracy >= 82)) {
      return {
        grade: 'S',
        title: '수석 아틀리에 플로리스트',
        comment: '대목 러시에도 흔들리지 않는 완벽한 색감과 스피드! 단골 예약이 밀려듭니다.'
      };
    }
    if (score >= 90000 || maxStageCleared >= 4) {
      return {
        grade: 'A',
        title: '인기 만점 동네 플로리스트',
        comment: '포장지와 리본의 조화가 훌륭해요! 동네 기념일마다 가장 먼저 찾는 실력입니다.'
      };
    }
    if (score >= 35000 || maxStageCleared >= 1) {
      return {
        grade: 'B',
        title: '성장하는 꽃집 매니저',
        comment: '차근차근 손이 익어가고 있어요! 콤보와 가시 정리만 다듬으면 곧 에이스입니다.'
      };
    }
    return {
      grade: 'C',
      title: '풋풋한 견습 플로리스트',
      comment: '햇살 골목 꽃집에 첫 발을 내디뎠어요! 첫 기념일 주문부터 도전해 보세요.'
    };
  }

  global.FlowerData = {
    FLOWERS,
    PAPERS,
    RIBBONS,
    STAGES,
    CUSTOMERS,
    OCCASIONS,
    getFlower: (id) => FLOWERS.find((f) => f.id === id),
    getPaper: (id) => PAPERS.find((p) => p.id === id),
    getRibbon: (id) => RIBBONS.find((r) => r.id === id),
    getStage: (id) => STAGES.find((s) => s.id === id),
    getRankInfo
  };
})(window);
