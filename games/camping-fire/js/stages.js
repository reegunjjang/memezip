/* Stage 1~10 Campaign & BBQ Definitions — 100% Original */
window.CAMP_DATA = (function () {
  const FOODS = {
    marshmallow: {
      id: 'marshmallow',
      name: '마시멜로',
      emoji: '🍡',
      cookRate: 17.5,      // reaches golden (~65%) in ~3.7s at sweet heat
      goldenMin: 60,
      goldenMax: 86,
      points: 180,
      flare: 0,
      tip: '금방 익어요! 노릇할 때 바로 꺼내세요.'
    },
    sweetpotato: {
      id: 'sweetpotato',
      name: '군고구마',
      emoji: '🍠',
      cookRate: 10.5,      // hearty slower cook (~6.2s at sweet heat)
      goldenMin: 62,
      goldenMax: 88,
      points: 260,
      flare: 0,
      tip: '은근하게 익는 군고구마! 속까지 노릇하게!'
    },
    porkbelly: {
      id: 'porkbelly',
      name: '통삼겹 꼬치',
      emoji: '🥓',
      cookRate: 13.5,
      goldenMin: 62,
      goldenMax: 85,
      points: 300,
      flare: 9,            // fat drip gently stokes fire when cooked
      tip: '기름이 뚝뚝! 불꽃이 살짝 커질 수 있어요.'
    },
    sausage: {
      id: 'sausage',
      name: '칼집 소시지',
      emoji: '🌭',
      cookRate: 15.5,
      goldenMin: 60,
      goldenMax: 85,
      points: 240,
      flare: 4,
      tip: '칼집이 톡 벌어지면 완벽한 타이밍!'
    },
    ricecake: {
      id: 'ricecake',
      name: '구운 가래떡',
      emoji: '🍢',
      cookRate: 14.2,
      goldenMin: 63,
      goldenMax: 87,
      points: 270,
      flare: 0,
      tip: '겉바속쫀! 부풀어 오를 때 쏙 빼세요.'
    }
  };

  // Rain schedules: array of { start: seconds, duration: seconds, intensity: 0.7..1.5 }
  // Wind gusts: array of { start: seconds, duration: seconds, strength: 1..2 }
  const STAGES = [
    {
      id: 1,
      title: '첫 불멍의 설렘',
      subtitle: '장작과 부채질로 불씨를 지키며 마시멜로·군고구마를 구워요',
      duration: 32,
      slots: 2,
      coolRate: 3.1,
      fuelDrain: 3.4,
      quota: { marshmallow: 2, sweetpotato: 1 },
      menu: ['marshmallow', 'sweetpotato'],
      rains: [
        { start: 14, duration: 7, intensity: 0.85 }
      ],
      gusts: [],
      star2Score: 800,
      star3Score: 1150,
      hint: '장작·부채질로 불씨를 유지하고, 비가 오면 타프를 치세요!'
    },
    {
      id: 2,
      title: '계곡 소나기 주의보',
      subtitle: '예고 없이 쏟아지는 계곡 소나기! 타프 타이밍이 생명',
      duration: 38,
      slots: 2,
      coolRate: 3.5,
      fuelDrain: 3.8,
      quota: { marshmallow: 3, sweetpotato: 2 },
      menu: ['marshmallow', 'sweetpotato'],
      rains: [
        { start: 9, duration: 7, intensity: 1.0 },
        { start: 24, duration: 8, intensity: 1.1 }
      ],
      gusts: [],
      star2Score: 1300,
      star3Score: 1750,
      hint: '소나기가 그치면 타프를 접어 연기를 빼주세요!'
    },
    {
      id: 3,
      title: '통삼겹의 유혹',
      subtitle: '지글지글 통삼겹 꼬치 해금! 기름 불꽃에 주의하세요',
      duration: 42,
      slots: 3,
      coolRate: 3.8,
      fuelDrain: 4.0,
      quota: { marshmallow: 2, sweetpotato: 2, porkbelly: 2 },
      menu: ['marshmallow', 'sweetpotato', 'porkbelly'],
      rains: [
        { start: 13, duration: 7.5, intensity: 1.05 },
        { start: 29, duration: 7.5, intensity: 1.1 }
      ],
      gusts: [
        { start: 22, duration: 5, strength: 1.1 }
      ],
      star2Score: 1650,
      star3Score: 2250,
      hint: '화로 슬롯 3개 오픈! 통삼겹 기름이 떨어지면 화력이 살짝 올라요.'
    },
    {
      id: 4,
      title: '산골 돌풍 경보',
      subtitle: '차가운 골바람이 불씨를 식혀요! 부채질로 맞서세요',
      duration: 44,
      slots: 3,
      coolRate: 4.3,
      fuelDrain: 4.4,
      quota: { marshmallow: 3, sweetpotato: 2, porkbelly: 2 },
      menu: ['marshmallow', 'sweetpotato', 'porkbelly'],
      rains: [
        { start: 18, duration: 8, intensity: 1.15 }
      ],
      gusts: [
        { start: 7, duration: 6, strength: 1.45 },
        { start: 29, duration: 7, strength: 1.55 }
      ],
      star2Score: 1850,
      star3Score: 2500,
      hint: '화면을 좌우로 스와이프해도 시원하게 부채질할 수 있어요!'
    },
    {
      id: 5,
      title: '칼집 소시지 야식 타임',
      subtitle: '톡 터지는 칼집 소시지 추가! 밤참 주문이 몰려옵니다',
      duration: 46,
      slots: 3,
      coolRate: 4.5,
      fuelDrain: 4.6,
      quota: { marshmallow: 2, sweetpotato: 2, sausage: 3 },
      menu: ['marshmallow', 'sweetpotato', 'sausage', 'porkbelly'],
      rains: [
        { start: 10, duration: 7, intensity: 1.15 },
        { start: 27, duration: 8.5, intensity: 1.25 }
      ],
      gusts: [
        { start: 19, duration: 5.5, strength: 1.3 }
      ],
      star2Score: 2050,
      star3Score: 2750,
      hint: '소시지는 마시멜로 다음으로 빨라요. 황금 링을 놓치지 마세요!'
    },
    {
      id: 6,
      title: '습한 밤안개와 젖은 장작',
      subtitle: '습기 가득한 산속 새벽, 불씨 온도 관리가 까다로워집니다',
      duration: 48,
      slots: 3,
      coolRate: 4.9,
      fuelDrain: 5.0,
      quota: { sweetpotato: 3, porkbelly: 3, sausage: 2 },
      menu: ['sweetpotato', 'porkbelly', 'sausage', 'marshmallow'],
      rains: [
        { start: 8, duration: 8, intensity: 1.2 },
        { start: 24, duration: 8, intensity: 1.25 },
        { start: 37, duration: 6.5, intensity: 1.2 }
      ],
      gusts: [
        { start: 17, duration: 5, strength: 1.4 }
      ],
      star2Score: 2300,
      star3Score: 3050,
      hint: '불씨가 25% 아래로 떨어지면 굽기가 멈춰요. 꾸준히 장작 보충!'
    },
    {
      id: 7,
      title: '가래떡 심야 포차',
      subtitle: '화로 4슬롯 완전 개방! 겉바속쫀 구운 가래떡 해금',
      duration: 50,
      slots: 4,
      coolRate: 5.0,
      fuelDrain: 5.2,
      quota: { marshmallow: 2, sweetpotato: 2, ricecake: 3, sausage: 2 },
      menu: ['marshmallow', 'sweetpotato', 'ricecake', 'sausage', 'porkbelly'],
      rains: [
        { start: 12, duration: 8, intensity: 1.25 },
        { start: 31, duration: 9, intensity: 1.3 }
      ],
      gusts: [
        { start: 22, duration: 6, strength: 1.45 }
      ],
      star2Score: 2550,
      star3Score: 3400,
      hint: '슬롯 4개 동시 운용! 키보드 1~4 또는 빠른 탭으로 황금 콤보를 노리세요.'
    },
    {
      id: 8,
      title: '폭우 속 캠핑 장인',
      subtitle: '몰아치는 장대비와 천둥 번개! 철벽 타프 수비전',
      duration: 52,
      slots: 4,
      coolRate: 5.3,
      fuelDrain: 5.4,
      quota: { marshmallow: 2, sweetpotato: 3, porkbelly: 3, ricecake: 2 },
      menu: ['marshmallow', 'sweetpotato', 'porkbelly', 'ricecake', 'sausage'],
      rains: [
        { start: 6, duration: 9, intensity: 1.4 },
        { start: 20, duration: 9.5, intensity: 1.45 },
        { start: 36, duration: 9.5, intensity: 1.5 }
      ],
      gusts: [
        { start: 15, duration: 4.5, strength: 1.5 },
        { start: 31, duration: 4.5, strength: 1.55 }
      ],
      star2Score: 2850,
      star3Score: 3750,
      hint: '비 예보 배너가 뜨면 즉시 타프! 맑아지면 바로 접어 화력을 유지하세요.'
    },
    {
      id: 9,
      title: '새벽 3시 불멍 마라톤',
      subtitle: '모든 바비큐 메뉴 총출동! 강풍과 소나기의 교차 폭격',
      duration: 55,
      slots: 4,
      coolRate: 5.6,
      fuelDrain: 5.7,
      quota: { marshmallow: 3, sweetpotato: 2, porkbelly: 3, sausage: 2, ricecake: 2 },
      menu: ['marshmallow', 'sweetpotato', 'porkbelly', 'sausage', 'ricecake'],
      rains: [
        { start: 9, duration: 8.5, intensity: 1.35 },
        { start: 26, duration: 9, intensity: 1.45 },
        { start: 42, duration: 8, intensity: 1.4 }
      ],
      gusts: [
        { start: 4, duration: 5, strength: 1.5 },
        { start: 18, duration: 6, strength: 1.6 },
        { start: 36, duration: 5.5, strength: 1.65 }
      ],
      star2Score: 3200,
      star3Score: 4200,
      hint: '과열(85% 이상)이면 음식이 순식간에 타요. 장작 조절이 핵심!'
    },
    {
      id: 10,
      title: '전설의 K-캠핑장 생존왕',
      subtitle: '최종 관문! 밤새 폭풍우를 견디고 완벽한 바비큐로 일출을 맞이하라',
      duration: 60,
      slots: 4,
      coolRate: 5.9,
      fuelDrain: 6.0,
      quota: { marshmallow: 3, sweetpotato: 3, porkbelly: 3, sausage: 3, ricecake: 2 },
      menu: ['marshmallow', 'sweetpotato', 'porkbelly', 'sausage', 'ricecake'],
      rains: [
        { start: 7, duration: 9, intensity: 1.45 },
        { start: 22, duration: 10, intensity: 1.55 },
        { start: 39, duration: 10, intensity: 1.6 }
      ],
      gusts: [
        { start: 16, duration: 5.5, strength: 1.65 },
        { start: 32, duration: 6, strength: 1.7 },
        { start: 50, duration: 6, strength: 1.75 }
      ],
      star2Score: 3700,
      star3Score: 4800,
      hint: '마지막 새벽까지 불씨를 지키면 전설의 캠퍼 칭호가 열립니다!'
    }
  ];

  const RANKS = [
    { minStars: 0, title: '초보 불멍러', badge: '🌱' },
    { minStars: 5, title: '장작 새싹', badge: '🪵' },
    { minStars: 12, title: '소나기 수비수', badge: '⛺' },
    { minStars: 20, title: '황금 화로 장인', badge: '🍡' },
    { minStars: 26, title: 'K-캠핑장 지배자', badge: '🔥' },
    { minStars: 30, title: '전설의 프로 캠퍼', badge: '👑' }
  ];

  function getRank(totalStars, endlessBestTime) {
    let best = RANKS[0];
    for (const r of RANKS) {
      if (totalStars >= r.minStars) best = r;
    }
    if (totalStars >= 24 && endlessBestTime >= 120) {
      return { title: '전설의 프로 캠퍼', badge: '👑' };
    }
    return best;
  }

  return { FOODS, STAGES, RANKS, getRank };
})();
