/* 동네 방앗간: 게임 데이터, 스테이지(1~10), 손님 캐릭터, 품목 정의 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'grain_mill_save_v1';

  const PRODUCTS = {
    sesame_oil: {
      id: 'sesame_oil',
      name: '황금 참기름',
      shortName: '참기름',
      category: 'oil',
      seedType: 'sesame',
      seedName: '통참깨',
      baseScore: 220,
      color: '#D98A1A',
      accent: '#F4B942',
      tagBg: '#FFF3D6',
      tagBorder: '#D98A1A',
      icon: 'oil-sesame',
      roastMin: 56,
      roastMax: 78,
      roastBurn: 85,
      roastTargetSec: 2.6,
      pressMin: 52,
      pressMax: 78,
      pressTargetSec: 2.5
    },
    perilla_oil: {
      id: 'perilla_oil',
      name: '고소한 들기름',
      shortName: '들기름',
      category: 'oil',
      seedType: 'perilla',
      seedName: '통들깨',
      baseScore: 250,
      color: '#8D7B1F',
      accent: '#C4B145',
      tagBg: '#F4F2D8',
      tagBorder: '#8D7B1F',
      icon: 'oil-perilla',
      roastMin: 44,
      roastMax: 66,
      roastBurn: 74,
      roastTargetSec: 2.8,
      pressMin: 46,
      pressMax: 72,
      pressTargetSec: 2.6
    },
    chili_coarse: {
      id: 'chili_coarse',
      name: '김치용 고춧가루',
      shortName: '김치용(굵게)',
      category: 'chili',
      grindLevel: 'coarse',
      baseScore: 190,
      color: '#C92A2A',
      accent: '#E8594F',
      tagBg: '#FDE8E8',
      tagBorder: '#C92A2A',
      icon: 'chili-coarse',
      zoneMin: 20,
      zoneMax: 44
    },
    chili_medium: {
      id: 'chili_medium',
      name: '무침용 고춧가루',
      shortName: '무침용(중간)',
      category: 'chili',
      grindLevel: 'medium',
      baseScore: 210,
      color: '#B82323',
      accent: '#E03E2D',
      tagBg: '#FCE2DF',
      tagBorder: '#B82323',
      icon: 'chili-medium',
      zoneMin: 46,
      zoneMax: 68
    },
    chili_fine: {
      id: 'chili_fine',
      name: '고운 고춧가루',
      shortName: '고운가루(곱게)',
      category: 'chili',
      grindLevel: 'fine',
      baseScore: 240,
      color: '#961A1A',
      accent: '#D12E2E',
      tagBg: '#F9DADA',
      tagBorder: '#961A1A',
      icon: 'chili-fine',
      zoneMin: 70,
      zoneMax: 90
    }
  };

  const CUSTOMERS = [
    {
      id: 'halmoni',
      name: '옥순 할머니',
      badge: '명절 단골',
      hair: '#D9D6D0',
      skin: '#F3C9A8',
      outfit: '#6E4B8A',
      accent: '#E8C568',
      accessory: 'perm',
      lines: {
        sesame_oil: '나물 무치게 고소한 참기름 한 병 짜줘~',
        perilla_oil: '묵나물 볶을 들기름 향 좋게 부탁해!',
        chili_coarse: '배추김치 담그게 굵은 고춧가루로 빻아줘!',
        chili_medium: '오이무침용 중간 굵기로 딱 맞춰줘~',
        chili_fine: '고추장 담글 고운 가루로 부탁하네!',
        combo: '명절 차례상 준비라 둘 다 얼른 챙겨줘!'
      }
    },
    {
      id: 'kimjang_mom',
      name: '김장철 어머님',
      badge: '김장 큰손',
      hair: '#2E231D',
      skin: '#F6CFB2',
      outfit: '#C4422B',
      accent: '#F6EFE2',
      accessory: 'headscarf',
      lines: {
        sesame_oil: '수육 찍어 먹게 참기름 신선한 걸로요!',
        perilla_oil: '두부 부칠 들기름 한 병 꼭 챙겨주세요!',
        chili_coarse: '배추 50포기 절여놨어요! 김치용 굵게 팍팍!',
        chili_medium: '겉절이용 무침 고춧가루 딱 맞춰주세요!',
        chili_fine: '양념장용 고운 고춧가루 부탁해요!',
        combo: '김장 날이라 바빠요, 세트 빠르게 부탁해요!'
      }
    },
    {
      id: 'bunsik_uncle',
      name: '분식집 삼촌',
      badge: '시장 이웃',
      hair: '#252422',
      skin: '#EAC09E',
      outfit: '#2E6B47',
      accent: '#F4B942',
      accessory: 'cap',
      lines: {
        sesame_oil: '꼬마김밥에 바를 참기름 다 떨어졌어요!',
        perilla_oil: '막국수용 들기름 고소하게 한 병요!',
        chili_coarse: '어묵 양념용 굵은 가루로 부탁해요!',
        chili_medium: '쫄면 양념장용 무침 가루 주세요!',
        chili_fine: '떡볶이 비법 고운 고춧가루 급해요!',
        combo: '장사 시작 전이라 둘 다 스피드 부탁해요!'
      }
    },
    {
      id: 'student_minsu',
      name: '자취생 민수',
      badge: '초보 요리사',
      hair: '#3B2C24',
      skin: '#F7D4BA',
      outfit: '#395C8A',
      accent: '#E2E8F0',
      accessory: 'glasses',
      lines: {
        sesame_oil: '간장계란밥에 뿌릴 참기름 하나 주세요!',
        perilla_oil: '들기름 막국수 만들어 먹으려고요!',
        chili_coarse: '김치찌개용 굵은 고춧가루 있나요?',
        chili_medium: '콩나물무침 도전합니다! 무침용으로요!',
        chili_fine: '제육볶음 양념용 고운 가루 부탁해요!',
        combo: '자취방 식량 보충! 두 가지 다 주세요!'
      }
    },
    {
      id: 'big_aunt',
      name: '큰손 이모님',
      badge: '선물 단골',
      hair: '#4D3225',
      skin: '#F3CBB0',
      outfit: '#B55D28',
      accent: '#F4B942',
      accessory: 'bob',
      lines: {
        sesame_oil: '시댁 선물용 특상 참기름으로 짜줘요!',
        perilla_oil: '친정 보낼 들기름 타지 않게 부탁해요!',
        chili_coarse: '햇고추 김치용으로 굵직하게 빻아줘요!',
        chili_medium: '나물 무침용 중간 굵기로 알지?',
        chili_fine: '양념용 고운 가루 날리지 않게 부탁해요!',
        combo: '명절 선물 세트! 둘 다 특상으로 해줘요!'
      }
    },
    {
      id: 'gukbap_boss',
      name: '국밥집 사장님',
      badge: '새벽 손님',
      hair: '#4E4A47',
      skin: '#E6B896',
      outfit: '#4A5568',
      accent: '#D98A1A',
      accessory: 'bandana',
      lines: {
        sesame_oil: '육회 무칠 참기름 갓 짠 걸로 줘!',
        perilla_oil: '국밥 곁들일 들기름 한 병 챙겨줘!',
        chili_coarse: '깍두기 담글 김치용 고춧가루 급해!',
        chili_medium: '다대기 만들 무침용 고춧가루 부탁해!',
        chili_fine: '매운 양념장 고운 가루로 곱게 빻아줘!',
        combo: '점심 장사 직전이야! 둘 다 빨리 부탁해!'
      }
    },
    {
      id: 'harabeoji',
      name: '골목 할아버지',
      badge: '미식 감별사',
      hair: '#E2DFD9',
      skin: '#EBC09D',
      outfit: '#5A4A3A',
      accent: '#C8922E',
      accessory: 'mustache',
      lines: {
        sesame_oil: '안 타게 딱 황금빛으로 볶아야 제맛이지!',
        perilla_oil: '들기름은 약한 불에 은근히 볶아야 해!',
        chili_coarse: '김치용은 입자가 살아 있어야 시원하지!',
        chili_medium: '무침용은 딱 중간이 생명이라네!',
        chili_fine: '고운 가루는 너무 갈면 매운내가 날아가네!',
        combo: '진짜 명인인지 두 가지로 솜씨 좀 보세!'
      }
    }
  ];

  const STAGES = [
    {
      id: 1,
      title: '첫 개업, 황금 참기름',
      subtitle: '참깨를 황금 온도로 볶고 적정 압력으로 짜세요',
      goalServed: 3,
      timeLimit: 95,
      maxSlots: 2,
      spawnDelay: 4.5,
      patienceSec: 52,
      zoneScale: 1.12,
      comboChance: 0,
      pool: ['sesame_oil'],
      stars: [600, 900, 1200],
      tip: '참깨 투입 → 불+젓기를 톡톡 눌러 황금 구간 유지 → 착유기 압력 유지 → 뚜껑 밀봉!'
    },
    {
      id: 2,
      title: '김장철 고춧가루 빻기',
      subtitle: '김치용(굵게)·무침용(중간) 굵기를 정확히 맞추세요',
      goalServed: 4,
      timeLimit: 95,
      maxSlots: 2,
      spawnDelay: 4.2,
      patienceSec: 50,
      zoneScale: 1.1,
      comboChance: 0,
      pool: ['chili_coarse', 'chili_medium'],
      stars: [720, 1080, 1420],
      tip: '건고추 투입 후 빻기 버튼을 꾹 눌러 원하는 구간에서 멈추고 봉투 밀봉을 누르세요!'
    },
    {
      id: 3,
      title: '들기름의 은은한 향',
      subtitle: '들깨는 참깨보다 낮은 온도에서 타기 쉬워요',
      goalServed: 4,
      timeLimit: 105,
      maxSlots: 2,
      spawnDelay: 4.0,
      patienceSec: 50,
      zoneScale: 1.05,
      comboChance: 0,
      pool: ['sesame_oil', 'perilla_oil'],
      stars: [880, 1300, 1680],
      tip: '들깨는 황금 온도 구간이 더 낮아요! 불을 짧게 끊어 볶아 타지 않게 주의하세요.'
    },
    {
      id: 4,
      title: '고추 굵기 3단 마스터',
      subtitle: '김치용·무침용·고운가루와 참기름을 함께 처리하세요',
      goalServed: 5,
      timeLimit: 112,
      maxSlots: 3,
      spawnDelay: 3.8,
      patienceSec: 48,
      zoneScale: 1.0,
      comboChance: 0,
      pool: ['sesame_oil', 'chili_coarse', 'chili_medium', 'chili_fine'],
      stars: [1050, 1550, 2000],
      tip: '고운가루는 끝 구간 직전! 과분쇄에 들어가면 매운 가루가 날려 품질이 떨어져요.'
    },
    {
      id: 5,
      title: '장날 점심 러시',
      subtitle: '기름과 고춧가루 주문이 번갈아 밀려옵니다',
      goalServed: 6,
      timeLimit: 120,
      maxSlots: 3,
      spawnDelay: 3.5,
      patienceSec: 46,
      zoneScale: 0.96,
      comboChance: 0.15,
      pool: ['sesame_oil', 'perilla_oil', 'chili_coarse', 'chili_medium', 'chili_fine'],
      stars: [1350, 1980, 2550],
      tip: '가마솥에서 참깨가 식는 틈에 고추 제분기를 돌리면 시간을 크게 아낄 수 있어요!'
    },
    {
      id: 6,
      title: '명절 선물 세트 주문',
      subtitle: '기름과 고춧가루를 함께 주문하는 세트 손님이 등장해요',
      goalServed: 5,
      timeLimit: 128,
      maxSlots: 3,
      spawnDelay: 3.8,
      patienceSec: 54,
      zoneScale: 0.94,
      comboChance: 0.55,
      pool: ['sesame_oil', 'perilla_oil', 'chili_coarse', 'chili_medium', 'chili_fine'],
      stars: [1550, 2250, 2900],
      tip: '세트 주문은 품목을 하나씩 완성해 건네도 바로 전달되며, 전부 완료하면 큰 콤보 보너스!'
    },
    {
      id: 7,
      title: '김장 대목 전쟁',
      subtitle: '고춧가루 주문 폭주! 굵기 실수 없이 빠르게 빻으세요',
      goalServed: 6,
      timeLimit: 126,
      maxSlots: 3,
      spawnDelay: 3.2,
      patienceSec: 45,
      zoneScale: 0.9,
      comboChance: 0.45,
      pool: ['chili_coarse', 'chili_medium', 'chili_fine', 'sesame_oil', 'chili_coarse'],
      stars: [1750, 2550, 3280],
      tip: '김치용·무침용·고운가루를 연속으로 빻아 콤보를 유지하면 별 3개가 쉬워집니다!'
    },
    {
      id: 8,
      title: '깐깐한 단골들의 입맛',
      subtitle: '황금 구간과 압력 구간이 좁아져 정밀한 손기술이 필요해요',
      goalServed: 6,
      timeLimit: 132,
      maxSlots: 3,
      spawnDelay: 3.2,
      patienceSec: 44,
      zoneScale: 0.84,
      comboChance: 0.55,
      pool: ['sesame_oil', 'perilla_oil', 'chili_medium', 'chili_fine'],
      stars: [1900, 2750, 3550],
      tip: '뚜껑 밀봉 타이밍 링이 황금 선에 닿을 때 누르면 특상 보너스 점수를 받아요!'
    },
    {
      id: 9,
      title: '추석 전날 방앗간 대란',
      subtitle: '골목 끝까지 늘어선 명절 줄을 완벽히 소화하세요',
      goalServed: 7,
      timeLimit: 142,
      maxSlots: 3,
      spawnDelay: 2.8,
      patienceSec: 43,
      zoneScale: 0.82,
      comboChance: 0.65,
      pool: ['sesame_oil', 'perilla_oil', 'chili_coarse', 'chili_medium', 'chili_fine'],
      stars: [2300, 3300, 4250],
      tip: '인내심이 낮은 손님부터 챙기고, 단축키(1·2·3 / Space / E / R / F / G)를 활용해보세요!'
    },
    {
      id: 10,
      title: '전설의 방앗간 명인전',
      subtitle: '전통시장 최고 명인의 자리에 오를 마지막 시험!',
      goalServed: 8,
      timeLimit: 152,
      maxSlots: 3,
      spawnDelay: 2.6,
      patienceSec: 42,
      zoneScale: 0.78,
      comboChance: 0.72,
      pool: ['sesame_oil', 'perilla_oil', 'chili_coarse', 'chili_medium', 'chili_fine'],
      stars: [2750, 3950, 5050],
      tip: '모든 공정의 달인! 연속 콤보와 특상 품질로 동네 방앗간 명인 인증서를 획득하세요.'
    }
  ];

  function getMasterRank(save) {
    const totalStars = Object.values(save.stages || {}).reduce((acc, s) => acc + (s.stars || 0), 0);
    const cleared = Object.values(save.stages || {}).filter((s) => s.cleared).length;
    const endlessBest = (save.endless && save.endless.bestScore) || 0;
    if (cleared >= 10 && totalStars >= 25) return { title: '전설의 방앗간 대명인', grade: '특급 명인' };
    if (cleared >= 8 || totalStars >= 20 || endlessBest >= 5000) return { title: '전통시장 황금손 명인', grade: '1급 명인' };
    if (cleared >= 5 || totalStars >= 12 || endlessBest >= 2800) return { title: '김장철 해결사 사장님', grade: '2급 장인' };
    if (cleared >= 2 || totalStars >= 4 || endlessBest >= 1200) return { title: '고소한 동네 사장님', grade: '3급 기능인' };
    return { title: '새내기 방앗간 사장님', grade: '수습 장인' };
  }

  function renderCustomerAvatar(customer, mood) {
    // mood: 'happy' | 'normal' | 'hurry' | 'angry'
    const browY = mood === 'angry' ? 28 : mood === 'hurry' ? 27 : 26;
    let mouthPath = 'M25 40 Q32 45 39 40';
    if (mood === 'hurry') mouthPath = 'M27 42 Q32 40 37 42';
    if (mood === 'angry') mouthPath = 'M26 44 Q32 38 38 44';
    if (mood === 'happy') mouthPath = 'M24 39 Q32 47 40 39';

    let accSvg = '';
    if (customer.accessory === 'perm') {
      accSvg = `
        <circle cx="15" cy="24" r="7" fill="${customer.hair}"/>
        <circle cx="49" cy="24" r="7" fill="${customer.hair}"/>
        <circle cx="22" cy="14" r="7.5" fill="${customer.hair}"/>
        <circle cx="32" cy="12" r="8" fill="${customer.hair}"/>
        <circle cx="42" cy="14" r="7.5" fill="${customer.hair}"/>
      `;
    } else if (customer.accessory === 'headscarf') {
      accSvg = `
        <path d="M13 26 C13 10 51 10 51 26 L53 33 L11 33 Z" fill="${customer.outfit}"/>
        <path d="M16 24 Q32 16 48 24" stroke="${customer.accent}" stroke-width="2.5" fill="none"/>
      `;
    } else if (customer.accessory === 'cap') {
      accSvg = `
        <path d="M15 24 C16 11 48 11 49 24 Z" fill="${customer.outfit}"/>
        <path d="M14 23 L54 23 C54 26 48 27 42 26 L14 25 Z" fill="#1F4A31"/>
      `;
    } else if (customer.accessory === 'glasses') {
      accSvg = `
        <path d="M16 25 C16 12 48 12 48 25 C44 19 20 19 16 25 Z" fill="${customer.hair}"/>
        <rect x="19" y="30" width="10" height="7" rx="2.5" fill="none" stroke="#2C241E" stroke-width="1.8"/>
        <rect x="35" y="30" width="10" height="7" rx="2.5" fill="none" stroke="#2C241E" stroke-width="1.8"/>
        <line x1="29" y1="33" x2="35" y2="33" stroke="#2C241E" stroke-width="1.8"/>
      `;
    } else if (customer.accessory === 'bob') {
      accSvg = `
        <path d="M14 38 C12 12 52 12 50 38 C46 21 18 21 14 38 Z" fill="${customer.hair}"/>
        <circle cx="45" cy="19" r="3" fill="${customer.accent}"/>
      `;
    } else if (customer.accessory === 'bandana') {
      accSvg = `
        <path d="M16 24 C17 13 47 13 48 24 Z" fill="${customer.hair}"/>
        <rect x="15" y="20" width="34" height="5.5" rx="2" fill="#F6EFE2" stroke="#5C3A21" stroke-width="1"/>
      `;
    } else if (customer.accessory === 'mustache') {
      accSvg = `
        <path d="M16 24 C17 14 47 14 48 24 C42 18 22 18 16 24 Z" fill="${customer.hair}"/>
        <path d="M24 39 Q28 36 32 39 Q36 36 40 39" stroke="${customer.hair}" stroke-width="3" stroke-linecap="round" fill="none"/>
      `;
    }

    const cheek = mood === 'angry'
      ? '<circle cx="21" cy="37" r="3" fill="#E03E2D" opacity="0.55"/><circle cx="43" cy="37" r="3" fill="#E03E2D" opacity="0.55"/>'
      : '<circle cx="21" cy="37" r="2.8" fill="#E88A7A" opacity="0.45"/><circle cx="43" cy="37" r="2.8" fill="#E88A7A" opacity="0.45"/>';

    return `
      <svg viewBox="0 0 64 64" class="avatar-svg" aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="#EFE4CE"/>
        <path d="M12 64 C12 49 52 49 52 64 Z" fill="${customer.outfit}"/>
        <path d="M25 51 L32 58 L39 51" fill="${customer.accent}" opacity="0.85"/>
        <circle cx="32" cy="33" r="16" fill="${customer.skin}" stroke="#5C3A21" stroke-width="1.6"/>
        ${accSvg}
        <circle cx="25" cy="33" r="2.2" fill="#2C1E14"/>
        <circle cx="39" cy="33" r="2.2" fill="#2C1E14"/>
        <line x1="21" y1="${browY}" x2="28" y2="${mood === 'angry' ? browY + 2 : browY}" stroke="#2C1E14" stroke-width="1.8" stroke-linecap="round"/>
        <line x1="43" y1="${browY}" x2="36" y2="${mood === 'angry' ? browY + 2 : browY}" stroke="#2C1E14" stroke-width="1.8" stroke-linecap="round"/>
        ${cheek}
        <path d="${mouthPath}" stroke="#5C3A21" stroke-width="2" stroke-linecap="round" fill="none"/>
      </svg>
    `;
  }

  function renderProductIcon(productId) {
    const p = PRODUCTS[productId];
    if (!p) return '';
    if (p.category === 'oil') {
      const capColor = p.seedType === 'sesame' ? '#C4422B' : '#2E6B47';
      return `
        <svg viewBox="0 0 40 40" class="prod-svg" aria-hidden="true">
          <rect x="15" y="4" width="10" height="5" rx="1.5" fill="${capColor}" stroke="#3D2514" stroke-width="1.2"/>
          <rect x="16.5" y="9" width="7" height="4" fill="#EFE4CE" stroke="#3D2514" stroke-width="1.2"/>
          <path d="M13 13h14l3 7v14a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3V20z" fill="${p.color}" stroke="#3D2514" stroke-width="1.5"/>
          <rect x="12.5" y="21" width="15" height="9" rx="1.5" fill="#FBF7EE" stroke="#3D2514" stroke-width="1"/>
          <circle cx="20" cy="25.5" r="2.6" fill="${p.accent}"/>
        </svg>
      `;
    }
    const dotSize = p.grindLevel === 'coarse' ? 2.4 : p.grindLevel === 'medium' ? 1.6 : 1.0;
    return `
      <svg viewBox="0 0 40 40" class="prod-svg" aria-hidden="true">
        <path d="M10 10h20l2 24a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" fill="#FBF7EE" stroke="#3D2514" stroke-width="1.5"/>
        <line x1="10" y1="13" x2="30" y2="13" stroke="${p.color}" stroke-width="2"/>
        <path d="M12 20 Q20 15 28 20 L29 33 H11 Z" fill="${p.color}"/>
        <circle cx="16" cy="25" r="${dotSize}" fill="#F6EFE2" opacity="0.65"/>
        <circle cx="22" cy="24" r="${dotSize}" fill="#F6EFE2" opacity="0.65"/>
        <circle cx="19" cy="29" r="${dotSize}" fill="#F6EFE2" opacity="0.65"/>
        <circle cx="25" cy="28" r="${dotSize}" fill="#F6EFE2" opacity="0.65"/>
      </svg>
    `;
  }

  global.MillData = {
    STORAGE_KEY,
    PRODUCTS,
    CUSTOMERS,
    STAGES,
    getMasterRank,
    renderCustomerAvatar,
    renderProductIcon
  };
})(window);
