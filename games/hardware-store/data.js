// data.js — Customers, Stages 1-10, Endless rules, and Korean neighborhood lore
(() => {
  const MECHANIC_META = {
    key: {
      id: 'key',
      name: '열쇠 복사',
      short: '열쇠',
      color: '#D99B26',
      hintPC: '톱니 클릭·드래그 또는 [1~6] + [↑/↓], 검수 [Enter]',
      hintTouch: '각 톱니를 위아래로 밀거나 탭해 홈을 맞추고 [열쇠 검수]를 누르세요'
    },
    screw: {
      id: 'screw',
      name: '나사 토크',
      short: '나사',
      color: '#3B7EA1',
      hintPC: '나사를 꾹 누르거나 [Space] 홀드 → 초록 토크 구간에서 떼기',
      hintTouch: '나사를 꾹 누르고 게이지가 초록 구간에 오면 손을 떼세요'
    },
    pipe: {
      id: 'pipe',
      name: '파이프 밀봉',
      short: '파이프',
      color: '#2E9E5C',
      hintPC: '누수 부위를 드래그·연타 또는 [1~3] + [Space]로 테이프 감기',
      hintTouch: '물 새는 연결부를 문지르거나 빠르게 탭해 테이프를 감으세요'
    },
    wire: {
      id: 'wire',
      name: '전선 결선',
      short: '전선',
      color: '#C93B2B',
      hintPC: '왼쪽 전선을 같은 색 단자로 드래그·클릭 또는 [1~5] → [Q~T]',
      hintTouch: '왼쪽 전선을 탭하거나 끌어 같은 색·기호 단자에 연결하세요'
    }
  };

  // Strictly fictional generic Korean neighborhood characters (no real brands/people)
  const CUSTOMERS = [
    {
      id: 'student',
      name: '자취생 민수',
      role: '원룸 302호',
      avatarBg: '#3A5A78',
      shirt: '#4C7DA6',
      accent: '#E9C46A',
      lines: {
        key: '사장님, 현관 열쇠 하나만 급하게 복사해 주세요!',
        screw: '책상 다리가 흔들리는데 나사 좀 꽉 조여 주세요.',
        pipe: '싱크대 밑에서 물이 똑똑 떨어져요! 막아 주세요!',
        wire: '멀티탭 선이 빠져서 전기가 안 들어와요.'
      }
    },
    {
      id: 'banchan',
      name: '반찬가게 이모',
      role: '골목 초입 상가',
      avatarBg: '#7A4338',
      shirt: '#B55B48',
      accent: '#F4D58D',
      lines: {
        key: '가게 셔터 보조열쇠 하나 더 맞춰야 해요.',
        screw: '반찬 진열대 경첩이 헐거워졌네, 잘 좀 봐줘요!',
        pipe: '주방 급수관 연결부가 새서 바닥이 흥건해요.',
        wire: '간판 타이머 전선이 끊어졌는데 색깔대로 이어줘요.'
      }
    },
    {
      id: 'guard',
      name: '경비실 박 반장님',
      role: '햇살맨션 관리실',
      avatarBg: '#2F4858',
      shirt: '#3E6278',
      accent: '#D99B26',
      lines: {
        key: '공용 창고 열쇠 분실해서 예비본 복사하러 왔소.',
        screw: '현관 도어클로저 나사가 풀렸어, 토크 딱 맞춰줘.',
        pipe: '지하 계량기 배관 테이프 새로 감아야겠어.',
        wire: '경비실 인터폰 배선 좀 깔끔하게 정리해 주소.'
      }
    },
    {
      id: 'writer',
      name: '옥탑방 작가님',
      role: '언덕길 4층',
      avatarBg: '#4F5D4E',
      shirt: '#6B7D69',
      accent: '#E7B963',
      lines: {
        key: '작업실 우편함 열쇠 복사 부탁드립니다.',
        screw: '스탠드 관절 나사가 자꾸 헛돌아요.',
        pipe: '보일러실 온수관 틈새에서 김이 새요!',
        wire: '탁상 조명 스위치 배선만 딱 잡아주세요.'
      }
    },
    {
      id: 'bunsik',
      name: '분식집 사장님',
      role: '학교 앞 코너',
      avatarBg: '#8A5A2B',
      shirt: '#C47E35',
      accent: '#FBF6E8',
      lines: {
        key: '배달통 자물쇠 열쇠 두 번 안 맞게 정확히 깎아줘!',
        screw: '튀김기 거치대 나사가 덜그럭거려, 꽉 잡아줘!',
        pipe: '어묵 육수 수도꼭지 틈새 물 새는 것 좀 잡아줘요!',
        wire: '환풍기 전선 색깔 맞춰서 다시 물려줘요!'
      }
    },
    {
      id: 'laundry',
      name: '세탁소 어르신',
      role: '30년 단골 이웃',
      avatarBg: '#3D5467',
      shirt: '#5C7C96',
      accent: '#D6C7A9',
      lines: {
        key: '옛날 철문 열쇠인데 홈이 깊어, 솜씨 좀 보세.',
        screw: '다리미 선반 브라켓 나사가 헐렁하구먼.',
        pipe: '스팀 배관 이음새 테이프 촘촘히 감아주게.',
        wire: '건조기 단자함 선이 엉켰어, 정확히 연결해 줘.'
      }
    },
    {
      id: 'bakery',
      name: '1층 빵집 사장님',
      role: '오전 7시 오픈',
      avatarBg: '#6F4E37',
      shirt: '#9C6F4C',
      accent: '#F2C14E',
      lines: {
        key: '알바생 줄 가게 뒷문 열쇠 하나 부탁해요!',
        screw: '오븐 트레이 선반 나사 4개 튼튼히 조여주세요.',
        pipe: '제빙기 급수 파이프 누수 좀 급하게 막아주세요!',
        wire: '진열장 LED 배선만 연결하면 바로 열 수 있어요.'
      }
    },
    {
      id: 'leader',
      name: '빌라 통장님',
      role: '행복빌라 1동',
      avatarBg: '#2C423F',
      shirt: '#3E615B',
      accent: '#E0A458',
      lines: {
        key: '옥상 물탱크실 열쇠 복사해 놔야 안심되지.',
        screw: '분리수거함 문짝 나사가 다 풀렸어요!',
        pipe: '복도 공용 수도 배관 누수 빨리 잡아주세요.',
        wire: '계단 센서등 단자 배선 수리 부탁합니다.'
      }
    }
  ];

  // Stage 1~10 Campaign Blueprint
  const STAGES = [
    {
      id: 1,
      title: '오전 개시 · 현관 열쇠 복사',
      subtitle: '첫 손님 맞이! 톱니 홈을 정확히 깎아 열쇠를 복사하세요.',
      badge: '열쇠 입문',
      timeLimit: 75,
      orders: [
        { customer: 'student', tasks: [{ type: 'key', pins: 4 }] },
        { customer: 'banchan', tasks: [{ type: 'key', pins: 4 }] },
        { customer: 'guard', tasks: [{ type: 'key', pins: 4 }] }
      ],
      starScores: [1200, 2400, 3300]
    },
    {
      id: 2,
      title: '흔들리는 경첩 · 나사 토크',
      subtitle: '초록 토크 구간에 맞춰 나사를 꽉 조이세요. 너무 세면 헛돕니다!',
      badge: '토크 입문',
      timeLimit: 75,
      orders: [
        { customer: 'student', tasks: [{ type: 'screw', count: 2, zoneWidth: 0.24, speed: 0.56 }] },
        { customer: 'banchan', tasks: [{ type: 'screw', count: 3, zoneWidth: 0.22, speed: 0.62 }] },
        { customer: 'writer', tasks: [{ type: 'screw', count: 3, zoneWidth: 0.20, speed: 0.66 }] }
      ],
      starScores: [1400, 2600, 3600]
    },
    {
      id: 3,
      title: '싱크대 긴급 출동 · 파이프 밀봉',
      subtitle: '물 새는 연결부에 밀봉 테이프를 감아 누수를 완벽히 막으세요.',
      badge: '배관 입문',
      timeLimit: 75,
      orders: [
        { customer: 'student', tasks: [{ type: 'pipe', leaks: 2, wraps: 4 }] },
        { customer: 'bunsik', tasks: [{ type: 'pipe', leaks: 2, wraps: 5 }] },
        { customer: 'bakery', tasks: [{ type: 'pipe', leaks: 3, wraps: 4 }] }
      ],
      starScores: [1400, 2700, 3700]
    },
    {
      id: 4,
      title: '불이 안 켜져요 · 전선 결선',
      subtitle: '전선 색깔과 기호를 맞춰 단자에 연결하고 통전 테스트를 통과하세요.',
      badge: '전기 입문',
      timeLimit: 75,
      orders: [
        { customer: 'writer', tasks: [{ type: 'wire', count: 3 }] },
        { customer: 'guard', tasks: [{ type: 'wire', count: 4 }] },
        { customer: 'bakery', tasks: [{ type: 'wire', count: 4 }] }
      ],
      starScores: [1500, 2800, 3800]
    },
    {
      id: 5,
      title: '점심 전 단골 러시 · 열쇠 & 나사',
      subtitle: '열쇠 복사와 나사 조이기 주문이 번갈아 밀려옵니다.',
      badge: '혼합 수리',
      timeLimit: 95,
      orders: [
        { customer: 'banchan', tasks: [{ type: 'key', pins: 5 }] },
        { customer: 'bunsik', tasks: [{ type: 'screw', count: 3, zoneWidth: 0.19, speed: 0.72 }] },
        { customer: 'laundry', tasks: [{ type: 'key', pins: 5 }] },
        { customer: 'leader', tasks: [{ type: 'screw', count: 3, zoneWidth: 0.18, speed: 0.76 }] }
      ],
      starScores: [2100, 3800, 5000]
    },
    {
      id: 6,
      title: '장마철 긴급 보수 · 배관 & 배선',
      subtitle: '비 오는 날 터진 파이프와 끊어진 전선을 빠르게 처리하세요.',
      badge: '긴급 출동',
      timeLimit: 95,
      orders: [
        { customer: 'leader', tasks: [{ type: 'pipe', leaks: 3, wraps: 5 }] },
        { customer: 'laundry', tasks: [{ type: 'wire', count: 4 }] },
        { customer: 'bakery', tasks: [{ type: 'pipe', leaks: 3, wraps: 5 }] },
        { customer: 'bunsik', tasks: [{ type: 'wire', count: 5 }] }
      ],
      starScores: [2200, 4000, 5200]
    },
    {
      id: 7,
      title: '주말 이사철 · 4종 만능 수리',
      subtitle: '동네 모든 집수리가 한꺼번에! 네 가지 기술을 모두 활용하세요.',
      badge: '전종목 도전',
      timeLimit: 110,
      orders: [
        { customer: 'student', tasks: [{ type: 'key', pins: 5 }] },
        { customer: 'guard', tasks: [{ type: 'screw', count: 4, zoneWidth: 0.18, speed: 0.78 }] },
        { customer: 'banchan', tasks: [{ type: 'pipe', leaks: 3, wraps: 5 }] },
        { customer: 'writer', tasks: [{ type: 'wire', count: 5 }] },
        { customer: 'bakery', tasks: [{ type: 'key', pins: 5 }] }
      ],
      starScores: [2900, 5000, 6600]
    },
    {
      id: 8,
      title: '상가 합동 주문 · 2단계 복합 수리',
      subtitle: '한 손님이 두 가지 수리를 함께 맡깁니다. 실수 없이 이어가세요!',
      badge: '복합 주문',
      timeLimit: 120,
      orders: [
        { customer: 'bunsik', tasks: [{ type: 'key', pins: 5 }, { type: 'screw', count: 3, zoneWidth: 0.17, speed: 0.80 }] },
        { customer: 'laundry', tasks: [{ type: 'pipe', leaks: 2, wraps: 5 }, { type: 'wire', count: 4 }] },
        { customer: 'leader', tasks: [{ type: 'screw', count: 3, zoneWidth: 0.17, speed: 0.82 }, { type: 'key', pins: 5 }] }
      ],
      starScores: [3600, 6000, 7900]
    },
    {
      id: 9,
      title: '야간 특근 · 초정밀 마감 작업',
      subtitle: '6핀 정밀 열쇠와 좁은 토크 구간! 장인의 집중력이 필요합니다.',
      badge: '초정밀 수리',
      timeLimit: 130,
      orders: [
        { customer: 'guard', tasks: [{ type: 'key', pins: 6 }] },
        { customer: 'bakery', tasks: [{ type: 'screw', count: 4, zoneWidth: 0.15, speed: 0.88 }] },
        { customer: 'banchan', tasks: [{ type: 'pipe', leaks: 3, wraps: 6 }, { type: 'wire', count: 5 }] },
        { customer: 'laundry', tasks: [{ type: 'key', pins: 6 }, { type: 'screw', count: 3, zoneWidth: 0.15, speed: 0.90 }] }
      ],
      starScores: [4200, 6800, 8800]
    },
    {
      id: 10,
      title: '동네 장인 인증 시험 · 최종전',
      subtitle: '모든 단골의 복합 수리를 완벽히 끝내고 만능 수리공 인증을 따내세요!',
      badge: '최종 인증전',
      timeLimit: 150,
      orders: [
        { customer: 'student', tasks: [{ type: 'key', pins: 6 }, { type: 'wire', count: 5 }] },
        { customer: 'bunsik', tasks: [{ type: 'pipe', leaks: 3, wraps: 6 }, { type: 'screw', count: 4, zoneWidth: 0.14, speed: 0.92 }] },
        { customer: 'guard', tasks: [{ type: 'key', pins: 6 }, { type: 'pipe', leaks: 3, wraps: 6 }] },
        { customer: 'leader', tasks: [{ type: 'screw', count: 4, zoneWidth: 0.14, speed: 0.95 }, { type: 'wire', count: 5 }] }
      ],
      starScores: [5400, 8600, 11200]
    }
  ];

  function getCustomer(id) {
    return CUSTOMERS.find((c) => c.id === id) || CUSTOMERS[0];
  }

  function generateEndlessOrder(completedCount) {
    const tier = Math.min(6, Math.floor(completedCount / 3));
    const types = ['key', 'screw', 'pipe', 'wire'];
    const type = types[Math.floor(Math.random() * types.length)];
    const customer = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];

    const buildTask = (t) => {
      if (t === 'key') return { type: 'key', pins: Math.min(6, 4 + Math.floor(tier / 2)) };
      if (t === 'screw') {
        return {
          type: 'screw',
          count: Math.min(4, 2 + Math.floor((tier + 1) / 2)),
          zoneWidth: Math.max(0.14, 0.23 - tier * 0.015),
          speed: Math.min(0.98, 0.60 + tier * 0.06)
        };
      }
      if (t === 'pipe') {
        return {
          type: 'pipe',
          leaks: Math.min(3, 2 + (tier >= 2 ? 1 : 0)),
          wraps: Math.min(6, 4 + Math.floor(tier / 2))
        };
      }
      return { type: 'wire', count: Math.min(5, 3 + Math.floor((tier + 1) / 2)) };
    };

    const tasks = [buildTask(type)];
    // Every 4th order after 5 completed becomes a 2-step compound order for excitement!
    if (completedCount >= 5 && (completedCount + 1) % 4 === 0) {
      const otherTypes = types.filter((t) => t !== type);
      const second = otherTypes[Math.floor(Math.random() * otherTypes.length)];
      tasks.push(buildTask(second));
    }

    return {
      customer: customer.id,
      tasks
    };
  }

  window.HWData = {
    MECHANIC_META,
    CUSTOMERS,
    STAGES,
    getCustomer,
    generateEndlessOrder
  };
})();
