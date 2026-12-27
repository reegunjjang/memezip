/* Fictional soda flavors, grade tiers, and difficulty profiles. Zero real brands. */
(function (root) {
  'use strict';

  const FLAVORS = [
    {
      id: 'lemon-tok',
      name: '레몬 톡톡',
      sub: 'CITRUS POP',
      badge: '강탄산',
      bodyA: '#fde047',
      bodyB: '#facc15',
      bodyC: '#eab308',
      band: '#16a34a',
      ink: '#1e293b',
      foam: '#fffef2',
      accent: '#22c55e',
      icon: 'lemon'
    },
    {
      id: 'grape-spark',
      name: '청포도 스파크',
      sub: 'GREEN GRAPE',
      badge: '짜릿함',
      bodyA: '#6ee7b7',
      bodyB: '#10b981',
      bodyC: '#047857',
      band: '#fef08a',
      ink: '#064e3b',
      foam: '#f3fff9',
      accent: '#fde047',
      icon: 'grape'
    },
    {
      id: 'grapefruit-fizz',
      name: '꿀자몽 피즈',
      sub: 'HONEY RUBY',
      badge: '초강탄산',
      bodyA: '#fda4af',
      bodyB: '#fb7185',
      bodyC: '#e11d48',
      band: '#fff7ed',
      ink: '#881337',
      foam: '#fff1f2',
      accent: '#fdba74',
      icon: 'slice'
    },
    {
      id: 'ice-salt',
      name: '빙하 솔트',
      sub: 'BLUE BREEZE',
      badge: '냉장숙성',
      bodyA: '#7dd3fc',
      bodyB: '#0ea5e9',
      bodyC: '#0369a1',
      band: '#f0f9ff',
      ink: '#0c4a6e',
      foam: '#f0f9ff',
      accent: '#38bdf8',
      icon: 'crystal'
    },
    {
      id: 'berry-burst',
      name: '베리 버스트',
      sub: 'WILD BERRY',
      badge: '고압주의',
      bodyA: '#d8b4fe',
      bodyB: '#a855f7',
      bodyC: '#6b21a8',
      band: '#fdf4ff',
      ink: '#3b0764',
      foam: '#faf5ff',
      accent: '#f472b6',
      icon: 'berry'
    },
    {
      id: 'yuja-punch',
      name: '유자 펀치',
      sub: 'YUJA ZEST',
      badge: '톡쏘는맛',
      bodyA: '#fcd34d',
      bodyB: '#fb923c',
      bodyC: '#c2410c',
      band: '#fffbeb',
      ink: '#7c2d12',
      foam: '#fffbeb',
      accent: '#fef08a',
      icon: 'burst'
    },
    {
      id: 'peach-bubble',
      name: '복숭아 버블',
      sub: 'SWEET PEACH',
      badge: '거품폭주',
      bodyA: '#fbcfe8',
      bodyB: '#f472b6',
      bodyC: '#db2777',
      band: '#fff5f7',
      ink: '#831843',
      foam: '#fff1f5',
      accent: '#fde68a',
      icon: 'bubble'
    },
    {
      id: 'mint-shock',
      name: '민트 쇼크',
      sub: 'COOL MINT',
      badge: '상쾌지수',
      bodyA: '#5eead4',
      bodyB: '#14b8a6',
      bodyC: '#0f766e',
      band: '#ecfeff',
      ink: '#134e4a',
      foam: '#f0fdfa',
      accent: '#67e8f9',
      icon: 'bolt'
    },
    {
      id: 'malt-zero',
      name: '흑당 몰트',
      sub: 'ROASTED MALT',
      badge: '묵직탄산',
      bodyA: '#d6a16b',
      bodyB: '#92400e',
      bodyC: '#451a03',
      band: '#fef3c7',
      ink: '#451a03',
      foam: '#fff8ec',
      accent: '#f59e0b',
      icon: 'wave'
    },
    {
      id: 'prism-reserve',
      name: '프리즘 리저브',
      sub: 'GOLD EDITION',
      badge: '전설의캔',
      bodyA: '#fde68a',
      bodyB: '#f59e0b',
      bodyC: '#b45309',
      band: '#1e1b4b',
      ink: '#fef08a',
      foam: '#fffdf2',
      accent: '#38bdf8',
      icon: 'star',
      isGold: true
    }
  ];

  const GRADES = [
    {
      min: 12,
      code: 'S+',
      css: 'grade-Splus',
      title: '전설의 탄산 소믈리에',
      quote: '폭발 직전 캔도 이 손끝 앞에선 호수처럼 고요합니다.',
      color: '#ec4899'
    },
    {
      min: 8,
      code: 'S',
      css: 'grade-S',
      title: '거품 제압 마스터',
      quote: '치익 한 번으로 파티장 분위기를 살리는 진짜 고수!',
      color: '#ea580c'
    },
    {
      min: 5,
      code: 'A',
      css: 'grade-A',
      title: '탄산 조련사',
      quote: '심하게 흔들린 캔도 톡톡 두세 번이면 순한 양입니다.',
      color: '#059669'
    },
    {
      min: 3,
      code: 'B',
      css: 'grade-B',
      title: '편의점 단골',
      quote: '거품 눈치 보기가 슬슬 통하기 시작했습니다. 한 판 더?',
      color: '#0284c7'
    },
    {
      min: 1,
      code: 'C',
      css: 'grade-C',
      title: '자판기 입문자',
      quote: '한 캔은 살렸습니다! 이제 파형 리듬만 익히면 됩니다.',
      color: '#475569'
    },
    {
      min: 0,
      code: 'F',
      css: 'grade-F',
      title: '물벼락 견습생',
      quote: '한 모금도 못 마시고 셔츠만 시원하게 세탁했습니다.',
      color: '#dc2626'
    }
  ];

  const GRADE_RANK = { '-': 0, 'F': 1, 'C': 2, 'B': 3, 'A': 4, 'S': 5, 'S+': 6 };

  function getGrade(streak) {
    for (const g of GRADES) {
      if (streak >= g.min) return g;
    }
    return GRADES[GRADES.length - 1];
  }

  function pickFlavor(streak, lastId) {
    // Every 5th can (streak 4, 9, 14...) is the special gold prism reserve!
    if (streak > 0 && (streak + 1) % 5 === 0) {
      return FLAVORS[FLAVORS.length - 1];
    }
    const pool = FLAVORS.filter((f) => !f.isGold && f.id !== lastId);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function getCanConfig(streak) {
    const isGold = streak > 0 && (streak + 1) % 5 === 0;
    const tier = Math.min(streak, 16);

    // Safe zone sits near the lower-middle of the pressure scale (0..100).
    // 0 = completely flat/safe, 100 = about to burst.
    const safeMin = 12;
    const safeWidth = Math.max(20, 33 - tier * 0.85) + (isGold ? 2 : 0);
    const safeMax = safeMin + safeWidth;

    const perfectWidth = Math.max(8.5, safeWidth * 0.34);
    const perfectCenter = safeMin + safeWidth * 0.48;

    return {
      isGold,
      timeLimit: Math.max(9.5, 16.5 - tier * 0.42) + (isGold ? 2.0 : 0),
      startBaseline: Math.min(78, 67 + tier * 0.85) + (isGold ? 3 : 0),
      startAmp: Math.min(26, 17 + tier * 0.7),
      calmStepBaseline: Math.max(10.5, 14.5 - tier * 0.22),
      calmStepAmp: Math.max(2.5, 3.8 - tier * 0.08),
      waveSpeed: Math.min(4.9, 2.35 + tier * 0.16) + (isGold ? 0.3 : 0),
      secondHarmonic: tier >= 2 ? Math.min(0.48, 0.14 + (tier - 2) * 0.035) : 0.06,
      thirdHarmonic: tier >= 6 ? Math.min(0.28, (tier - 5) * 0.03) : 0,
      creepRate: tier >= 3 ? Math.min(4.2, 0.9 + (tier - 2) * 0.28) : 0.35,
      safeDriftAmp: tier >= 7 ? Math.min(9, (tier - 6) * 1.1) : 0,
      safeDriftSpeed: 0.9 + tier * 0.04,
      safeMin,
      safeMax,
      safeWidth,
      perfectCenter,
      perfectWidth,
      minCalmBaseline: 22,
      minCalmAmp: 7.5
    };
  }

  root.SODA_DATA = {
    FLAVORS,
    GRADES,
    GRADE_RANK,
    getGrade,
    pickFlavor,
    getCanConfig
  };
})(window);
