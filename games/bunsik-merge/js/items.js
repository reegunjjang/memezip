(() => {
  'use strict';

  // 10-stage K-Bunsik evolution ladder
  // 메추리알 -> 어묵 -> 떡 -> 만두 -> 김밥 -> 순대 -> 라볶이 -> 돈까스 -> 치킨 -> 왕족발
  const BUNSIK_ITEMS = [
    {
      tier: 0,
      id: 'quail_egg',
      name: '메추리알',
      radius: 15,
      score: 2,
      color: '#F5EAD8',
      ring: '#B68D65',
      dropWeight: 28,
      priceLabel: '500원',
      desc: '한입 쏙 탱글한 메추리알'
    },
    {
      tier: 1,
      id: 'eomuk',
      name: '어묵',
      radius: 20,
      score: 4,
      color: '#F2C078',
      ring: '#B5722B',
      dropWeight: 26,
      priceLabel: '1,000원',
      desc: '따끈한 국물 머금은 꼬치어묵'
    },
    {
      tier: 2,
      id: 'tteok',
      name: '떡',
      radius: 26,
      score: 8,
      color: '#FF5E3A',
      ring: '#AD2410',
      dropWeight: 22,
      priceLabel: '2,000원',
      desc: '매콤달콤 윤기 좔좔 떡볶이 떡'
    },
    {
      tier: 3,
      id: 'mandu',
      name: '만두',
      radius: 32,
      score: 16,
      color: '#F7D286',
      ring: '#9E6222',
      dropWeight: 15,
      priceLabel: '3,000원',
      desc: '바삭하게 군만두 한 판'
    },
    {
      tier: 4,
      id: 'gimbap',
      name: '김밥',
      radius: 39,
      score: 32,
      color: '#2B2A29',
      ring: '#1A1918',
      dropWeight: 9,
      priceLabel: '4,000원',
      desc: '속이 꽉 찬 참기름 김밥'
    },
    {
      tier: 5,
      id: 'sundae',
      name: '순대',
      radius: 47,
      score: 64,
      color: '#6B3D47',
      ring: '#3E1F27',
      dropWeight: 0,
      priceLabel: '5,000원',
      desc: '소금 콕 찍어 먹는 찰순대'
    },
    {
      tier: 6,
      id: 'rabokki',
      name: '라볶이',
      radius: 56,
      score: 128,
      color: '#E64626',
      ring: '#8C1F0C',
      dropWeight: 0,
      priceLabel: '6,500원',
      desc: '꼬들꼬들 라면 사리 듬뿍 라볶이'
    },
    {
      tier: 7,
      id: 'donkatsu',
      name: '돈까스',
      radius: 66,
      score: 256,
      color: '#D48A34',
      ring: '#7C4310',
      dropWeight: 0,
      priceLabel: '9,500원',
      desc: '소스 듬뿍 바삭한 경양식 돈까스'
    },
    {
      tier: 8,
      id: 'chicken',
      name: '치킨',
      radius: 78,
      score: 512,
      color: '#E57F25',
      ring: '#8A3E0A',
      dropWeight: 0,
      priceLabel: '19,000원',
      desc: '겉바속촉 황금빛 치킨 한 마리'
    },
    {
      tier: 9,
      id: 'jokbal',
      name: '왕족발',
      radius: 92,
      score: 1024,
      color: '#9F4729',
      ring: '#531E0D',
      dropWeight: 0,
      priceLabel: '35,000원',
      desc: '야들야들 윤기 폭발 전설의 왕족발!'
    }
  ];

  const MAX_DROP_TIER = 4;

  function pickNextDropTier() {
    let total = 0;
    for (let i = 0; i <= MAX_DROP_TIER; i++) {
      total += BUNSIK_ITEMS[i].dropWeight;
    }
    let roll = Math.random() * total;
    for (let i = 0; i <= MAX_DROP_TIER; i++) {
      roll -= BUNSIK_ITEMS[i].dropWeight;
      if (roll <= 0) return i;
    }
    return 0;
  }

  function getRankTitle(score, bestTier) {
    if (bestTier >= 9 && score >= 4000) return '전설의 왕족발 플렉서 · 밈집분식 건물주';
    if (bestTier >= 9) return '왕족발 영접자 · 야식의 지배자';
    if (bestTier >= 8) return '치킨 1인 1닭 장인 · 분식집 VVIP';
    if (bestTier >= 7) return '경양식 돈까스 칼질 마스터';
    if (bestTier >= 6) return '라볶이 국물에 밥 비벼 먹는 고수';
    if (bestTier >= 5) return '순대 내장까지 야무진 단골 손님';
    if (bestTier >= 4) return '김밥 옆구리 수호자';
    return '단무지 리필 요정 · 분식 새싹';
  }

  window.BunsikItems = {
    ITEMS: BUNSIK_ITEMS,
    MAX_DROP_TIER,
    pickNextDropTier,
    getRankTitle
  };
})();
