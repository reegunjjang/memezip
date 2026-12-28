/* =========================================================================
   data.js — 100% 창작 약품, 손님 캐릭터, Stage 1~10 캠페인 및 처방 생성기
   (실존 제약사·약품 브랜드·상표·실존 인물명 미사용)
   ========================================================================= */

window.PharmacyData = (() => {
  const PILLS = [
    {
      id: 'blue',
      name: '코뻥정',
      sub: '콧물·감기',
      color: '#2563EB',
      colorName: '파랑',
      key: '1',
      svg: `<svg class="pill-icon-svg" viewBox="0 0 44 28" aria-hidden="true">
        <rect x="4" y="5" width="36" height="18" rx="9" fill="#2563EB" stroke="#1D4ED8" stroke-width="2"/>
        <rect x="22" y="6" width="17" height="16" rx="8" fill="#60A5FA"/>
        <path d="M10 10h10" stroke="#DBEAFE" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'yellow',
      name: '속편환',
      sub: '소화·더부룩',
      color: '#EAB308',
      colorName: '노랑',
      key: '2',
      svg: `<svg class="pill-icon-svg" viewBox="0 0 44 28" aria-hidden="true">
        <circle cx="22" cy="14" r="11" fill="#FACC15" stroke="#CA8A04" stroke-width="2"/>
        <line x1="15" y1="14" x2="29" y2="14" stroke="#A16207" stroke-width="2" stroke-linecap="round"/>
        <circle cx="18" cy="10" r="2" fill="#FEF9C3"/>
      </svg>`
    },
    {
      id: 'red',
      name: '열뚝정',
      sub: '발열·두통',
      color: '#E11D48',
      colorName: '빨강',
      key: '3',
      svg: `<svg class="pill-icon-svg" viewBox="0 0 44 28" aria-hidden="true">
        <ellipse cx="22" cy="14" rx="16" ry="9.5" fill="#F43F5E" stroke="#BE123C" stroke-width="2"/>
        <line x1="22" y1="7" x2="22" y2="21" stroke="#9F1239" stroke-width="2" stroke-linecap="round"/>
        <path d="M12 10.5c2-1.5 5-2 7-2" stroke="#FFE4E6" stroke-width="2" stroke-linecap="round" fill="none"/>
      </svg>`
    },
    {
      id: 'green',
      name: '힘불끈정',
      sub: '피로·활력',
      color: '#16A34A',
      colorName: '초록',
      key: '4',
      svg: `<svg class="pill-icon-svg" viewBox="0 0 44 28" aria-hidden="true">
        <polygon points="22,3 34,8.5 34,19.5 22,25 10,19.5 10,8.5" fill="#22C55E" stroke="#15803D" stroke-width="2"/>
        <path d="M16 14h12M22 9v10" stroke="#DCFCE7" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`
    }
  ];

  const SYRUPS = [
    { id: 'strawberry', name: '딸기꿀꺽', color: '#EC4899', soft: '#FCE7F3', label: '어린이 해열' },
    { id: 'grape', name: '포도쑥쑥', color: '#8B5CF6', soft: '#EDE9FE', label: '어린이 기침' },
    { id: 'orange', name: '오렌지활력', color: '#F97316', soft: '#FFEDD5', label: '피로 보충' }
  ];

  const STICKERS = [
    { id: 'after_meal', label: '식후 30분', sub: '밥 먹고 30분 뒤', key: 'Q', speechCue: '밥 먹고 30분 뒤에 먹으면 되죠?' },
    { id: 'before_bed', label: '취침 전', sub: '자기 전 꿀꺽', key: 'W', speechCue: '오늘 자기 전에 먹으라고 들었어요!' },
    { id: 'three_times', label: '하루 3번', sub: '아침·점심·저녁', key: 'E', speechCue: '아침 점심 저녁 하루 세 번 챙겨 먹을게요!' }
  ];

  const CAUTIONS = [
    { id: 'drowsy', label: '졸음 주의', sub: '운전·기계 조작 조심', key: 'A', speechCue: '이따가 차 운전해야 하는데 괜찮을까요?' },
    { id: 'no_empty', label: '빈속 복용 금지', sub: '꼭 식사 후 복용', key: 'D', speechCue: '지금 공복인데 그냥 물이랑 삼켜도 되나요?' },
    { id: 'shake_cold', label: '흔들어 복용', sub: '시럽 잘 흔들고 보관', key: 'F', speechCue: '시럽 밑에 가라앉은 것 같은데 어떻게 먹여요?' },
    { id: 'no_caffeine', label: '카페인·음주 피하기', sub: '커피·술 함께 금지', key: 'G', speechCue: '아이스 아메리카노랑 같이 마셔도 되죠?' }
  ];

  const CUSTOMERS = [
    {
      id: 'office_cold',
      name: '박대리님',
      tag: '환절기 감기',
      shirt: '#3B82F6',
      hair: '#1E293B',
      skin: '#FAD4B8',
      accessory: 'mask',
      quotes: [
        '에취! 에어컨 바람 쐬고 콧물이 줄줄 나요.',
        '회의 들어가기 전에 코부터 좀 뚫어주세요!'
      ],
      thanks: [
        '와 3초 만에 조제라니! 숨통이 확 트여요!',
        '복약지도까지 완벽해요, 역시 우리동네 명의!'
      ]
    },
    {
      id: 'student_stomach',
      name: '최대학생님',
      tag: '야식 소화불량',
      shirt: '#F59E0B',
      hair: '#3F2E21',
      skin: '#FCD9BD',
      accessory: 'glasses',
      quotes: [
        '어젯밤 야식으로 매운 떡볶이 먹고 속이 꽉 막혔어요.',
        '배가 더부룩해서 1교시 수업에 집중이 안 돼요!'
      ],
      thanks: [
        '속이 벌써 내려가는 기분이에요, 감사합니다!',
        '친절한 약사님 덕분에 오늘 시험 살았어요!'
      ]
    },
    {
      id: 'kid_mom',
      name: '꼬마 도윤이',
      tag: '어린이 시럽',
      shirt: '#EC4899',
      hair: '#292524',
      skin: '#FFE0C8',
      accessory: 'cap',
      quotes: [
        '엄마랑 왔어요! 달콤한 시럽 약으로 주세요!',
        '열이 살짝 나는데 맛있는 시럽 정확히 맞춰주세요!'
      ],
      thanks: [
        '우와 눈금 딱 맞았다! 안 울고 잘 먹을게요!',
        '엄마가 여기 약사님이 제일 꼼꼼하대요!'
      ]
    },
    {
      id: 'dev_tired',
      name: '야근 3일차 송님',
      tag: '만성 피로',
      shirt: '#10B981',
      hair: '#111827',
      skin: '#F3CBB0',
      accessory: 'darkcircles',
      quotes: [
        '철야 작업 끝났는데 눈이 안 떠져요... 힘 좀 주세요!',
        '피로회복제랑 두통약 빠르게 챙겨주세요!'
      ],
      thanks: [
        '기력이 풀충전되는 느낌! 퇴근길 살았습니다!',
        '커피 금지 꼭 지킬게요, 감사합니다 약사님!'
      ]
    },
    {
      id: 'grandpa',
      name: '동네 정할아버지',
      tag: '몸살·열감',
      shirt: '#6366F1',
      hair: '#CBD5E1',
      skin: '#F2C5A4',
      accessory: 'glasses',
      quotes: [
        '아이고 삭신이 쑤시고 열이 오르네, 잘 챙겨주게나.',
        '글씨가 작아서 그런데 복용법 스티커 꼭 붙여줘요!'
      ],
      thanks: [
        '허허, 이 집 약사가 손도 빠르고 설명도 딱이야!',
        '고맙네, 밥 먹고 꼭 챙겨 먹겠네!'
      ]
    },
    {
      id: 'cafe_owner',
      name: '옆집 카페 사장님',
      tag: '복합 증상',
      shirt: '#8B5CF6',
      hair: '#451A03',
      skin: '#FAD7BE',
      accessory: 'apron',
      quotes: [
        '주말 손님 몰렸더니 몸살에 소화불량까지 한 번에 왔어요!',
        '빨리 먹고 다시 가게 열어야 해요, 3초 컷 부탁해요!'
      ],
      thanks: [
        '역시 옆집 약국 최고! 이따 따뜻한 차 가져다드릴게요!',
        '빠르고 정확해서 늘 여기만 와요!'
      ]
    }
  ];

  // Build crisp inline SVG avatar for each customer with mood ('normal' | 'happy' | 'urgent')
  function renderCustomerSVG(customer, mood = 'normal') {
    const blush = mood === 'happy' ? '<circle cx="24" cy="43" r="4" fill="#FDA4AF" opacity="0.7"/><circle cx="56" cy="43" r="4" fill="#FDA4AF" opacity="0.7"/>' : '';
    const sweat = mood === 'urgent' ? '<path d="M62 20c3 5 4 8 0 10-4-2-3-5 0-10z" fill="#38BDF8"/>' : '';
    const mouth = mood === 'happy'
      ? '<path d="M33 46q7 7 14 0" fill="none" stroke="#1E293B" stroke-width="2.6" stroke-linecap="round"/>'
      : mood === 'urgent'
        ? '<path d="M34 49q6-4 12 0" fill="none" stroke="#BE123C" stroke-width="2.6" stroke-linecap="round"/>'
        : '<path d="M35 47q5 3 10 0" fill="none" stroke="#1E293B" stroke-width="2.4" stroke-linecap="round"/>';

    const eyes = mood === 'happy'
      ? '<path d="M27 37q4-4 8 0M45 37q4-4 8 0" fill="none" stroke="#1E293B" stroke-width="2.6" stroke-linecap="round"/>'
      : '<circle cx="31" cy="36" r="2.7" fill="#1E293B"/><circle cx="49" cy="36" r="2.7" fill="#1E293B"/>';

    let acc = '';
    if (customer.accessory === 'mask') {
      acc = '<rect x="27" y="40" width="26" height="14" rx="5" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.6"/><line x1="20" y1="43" x2="27" y2="45" stroke="#94A3B8" stroke-width="1.4"/><line x1="60" y1="43" x2="53" y2="45" stroke="#94A3B8" stroke-width="1.4"/>';
    } else if (customer.accessory === 'glasses') {
      acc = '<circle cx="31" cy="36" r="6.5" fill="none" stroke="#334155" stroke-width="2"/><circle cx="49" cy="36" r="6.5" fill="none" stroke="#334155" stroke-width="2"/><line x1="37.5" y1="36" x2="42.5" y2="36" stroke="#334155" stroke-width="2"/>';
    } else if (customer.accessory === 'cap') {
      acc = '<path d="M18 26c4-12 40-12 44 0z" fill="#F43F5E"/><rect x="16" y="24" width="48" height="4.5" rx="2" fill="#BE123C"/>';
    } else if (customer.accessory === 'darkcircles') {
      acc = '<path d="M27 40q4 2.5 8 0M45 40q4 2.5 8 0" fill="none" stroke="#64748B" stroke-width="1.8" opacity="0.65"/>';
    }

    return `<svg viewBox="0 0 80 80" width="72" height="72" aria-hidden="true">
      <rect width="80" height="80" fill="#F2F7F4"/>
      <path d="M14 80c2-18 14-24 26-24s24 6 26 24z" fill="${customer.shirt}"/>
      <circle cx="40" cy="37" r="20" fill="${customer.skin}"/>
      <path d="M20 34c1-16 12-22 20-22s19 6 20 22c-6-6-13-8-20-8s-14 2-20 8z" fill="${customer.hair}"/>
      ${blush}
      ${eyes}
      ${customer.accessory === 'mask' ? acc : mouth + acc}
      ${sweat}
    </svg>`;
  }

  // Stage 1~10 Campaign Definitions
  const STAGES = [
    {
      id: 1,
      title: '아침 첫 손님',
      subtitle: '감기·소화 기본 알약 조제',
      goal: 4,
      timeLimit: 65,
      patience: 24,
      allowedPills: ['blue', 'yellow'],
      maxPillTypes: 1,
      maxPerPill: 2,
      syrupChance: 0,
      allowedSyrups: [],
      syrupTargets: [10],
      speechClueChance: 0,
      star2Score: 1500,
      star3Score: 2200
    },
    {
      id: 2,
      title: '점심 소화제 러시',
      subtitle: '2종 알약 조합 조제 시작',
      goal: 5,
      timeLimit: 72,
      patience: 22,
      allowedPills: ['blue', 'yellow', 'red'],
      maxPillTypes: 2,
      maxPerPill: 2,
      syrupChance: 0,
      allowedSyrups: [],
      syrupTargets: [10],
      speechClueChance: 0,
      star2Score: 2100,
      star3Score: 3000
    },
    {
      id: 3,
      title: '하원길 시럽 타임',
      subtitle: '어린이 딸기꿀꺽 시럽 계량 등장!',
      goal: 5,
      timeLimit: 82,
      patience: 24,
      allowedPills: ['blue', 'yellow', 'red'],
      maxPillTypes: 2,
      maxPerPill: 2,
      syrupChance: 0.65,
      allowedSyrups: ['strawberry'],
      syrupTargets: [5, 10],
      speechClueChance: 0,
      star2Score: 2500,
      star3Score: 3500
    },
    {
      id: 4,
      title: '환절기 콧물 주의보',
      subtitle: '복합 감기약 & 주의사항 집중',
      goal: 6,
      timeLimit: 88,
      patience: 21,
      allowedPills: ['blue', 'yellow', 'red'],
      maxPillTypes: 2,
      maxPerPill: 3,
      syrupChance: 0.5,
      allowedSyrups: ['strawberry', 'grape'],
      syrupTargets: [5, 10, 12.5],
      speechClueChance: 0,
      star2Score: 3100,
      star3Score: 4300
    },
    {
      id: 5,
      title: '야근족 피로 특근',
      subtitle: '힘불끈정 & 오렌지활력 시럽 합류',
      goal: 6,
      timeLimit: 90,
      patience: 20,
      allowedPills: ['blue', 'yellow', 'red', 'green'],
      maxPillTypes: 2,
      maxPerPill: 3,
      syrupChance: 0.55,
      allowedSyrups: ['strawberry', 'orange'],
      syrupTargets: [5, 7.5, 10, 12.5],
      speechClueChance: 0,
      star2Score: 3400,
      star3Score: 4700
    },
    {
      id: 6,
      title: '소아과 처방전 밀물',
      subtitle: '3종 시럽 정밀 눈금 계량 승부',
      goal: 7,
      timeLimit: 96,
      patience: 20,
      allowedPills: ['blue', 'yellow', 'red', 'green'],
      maxPillTypes: 2,
      maxPerPill: 3,
      syrupChance: 0.85,
      allowedSyrups: ['strawberry', 'grape', 'orange'],
      syrupTargets: [5, 7.5, 10, 12.5],
      speechClueChance: 0,
      star2Score: 4200,
      star3Score: 5700
    },
    {
      id: 7,
      title: '귀 기울여 복약지도',
      subtitle: '손님 말풍선 단서로 스티커·주의 추리!',
      goal: 7,
      timeLimit: 98,
      patience: 21,
      allowedPills: ['blue', 'yellow', 'red', 'green'],
      maxPillTypes: 2,
      maxPerPill: 3,
      syrupChance: 0.6,
      allowedSyrups: ['strawberry', 'grape', 'orange'],
      syrupTargets: [5, 7.5, 10, 12.5],
      speechClueChance: 0.5,
      star2Score: 4400,
      star3Score: 6000
    },
    {
      id: 8,
      title: '비 오는 날 동네 대란',
      subtitle: '3종 복합 알약 + 짧은 인내심',
      goal: 8,
      timeLimit: 102,
      patience: 18,
      allowedPills: ['blue', 'yellow', 'red', 'green'],
      maxPillTypes: 3,
      maxPerPill: 3,
      syrupChance: 0.65,
      allowedSyrups: ['strawberry', 'grape', 'orange'],
      syrupTargets: [5, 7.5, 10, 12.5],
      speechClueChance: 0.45,
      star2Score: 5200,
      star3Score: 7100
    },
    {
      id: 9,
      title: '명절 직후 과식·몸살 폭주',
      subtitle: '고속 연속 조제 콤보 챌린지',
      goal: 9,
      timeLimit: 108,
      patience: 17,
      allowedPills: ['blue', 'yellow', 'red', 'green'],
      maxPillTypes: 3,
      maxPerPill: 3,
      syrupChance: 0.7,
      allowedSyrups: ['strawberry', 'grape', 'orange'],
      syrupTargets: [5, 7.5, 10, 12.5, 15],
      speechClueChance: 0.55,
      star2Score: 6100,
      star3Score: 8300
    },
    {
      id: 10,
      title: '동네 명의 약사 최종 시험',
      subtitle: '전 약품·시럽·말풍선 복합 마스터',
      goal: 10,
      timeLimit: 118,
      patience: 16.5,
      allowedPills: ['blue', 'yellow', 'red', 'green'],
      maxPillTypes: 3,
      maxPerPill: 3,
      syrupChance: 0.75,
      allowedSyrups: ['strawberry', 'grape', 'orange'],
      syrupTargets: [5, 7.5, 10, 12.5, 15],
      speechClueChance: 0.65,
      star2Score: 7200,
      star3Score: 9800
    }
  ];

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function generateOrder(config, seqNum) {
    const pillPool = shuffle(config.allowedPills);
    const typeCount = Math.min(
      pillPool.length,
      config.maxPillTypes === 1 ? 1 : (Math.random() < 0.3 ? 1 : (config.maxPillTypes === 3 && Math.random() < 0.45 ? 3 : 2))
    );

    const pills = {};
    for (let i = 0; i < typeCount; i++) {
      const pid = pillPool[i];
      pills[pid] = 1 + Math.floor(Math.random() * config.maxPerPill);
    }

    const needsSyrup = config.allowedSyrups.length > 0 && Math.random() < config.syrupChance;
    const syrup = needsSyrup
      ? {
          id: pickRandom(config.allowedSyrups),
          ml: pickRandom(config.syrupTargets)
        }
      : null;

    const sticker = pickRandom(STICKERS);

    // Choose logical caution based on syrup/pills so it feels authentic!
    let cautionPool = CAUTIONS.map((c) => c.id);
    if (syrup && Math.random() < 0.55) {
      cautionPool = ['shake_cold'];
    } else if (pills.blue && Math.random() < 0.45) {
      cautionPool = ['drowsy'];
    } else if (pills.green && Math.random() < 0.45) {
      cautionPool = ['no_caffeine'];
    } else if ((pills.yellow || pills.red) && Math.random() < 0.45) {
      cautionPool = ['no_empty'];
    }
    const cautionId = pickRandom(cautionPool);
    const caution = CAUTIONS.find((c) => c.id === cautionId);

    // Pick fitting customer
    let customerPool = CUSTOMERS;
    if (syrup && (syrup.id === 'strawberry' || syrup.id === 'grape')) {
      customerPool = [CUSTOMERS[2], CUSTOMERS[5]];
    } else if (pills.green) {
      customerPool = [CUSTOMERS[3], CUSTOMERS[5], CUSTOMERS[0]];
    } else if (pills.yellow && !pills.blue) {
      customerPool = [CUSTOMERS[1], CUSTOMERS[4], CUSTOMERS[5]];
    }
    const customer = pickRandom(customerPool);

    // Speech clue mode (Stage 7+ or high endless): hide sticker or caution text on Rx and put clear bold hint in speech bubble
    const hideStickerInRx = config.speechClueChance > 0 && Math.random() < config.speechClueChance * 0.55;
    const hideCautionInRx = !hideStickerInRx && config.speechClueChance > 0 && Math.random() < config.speechClueChance * 0.65;

    let speechHtml = `"${pickRandom(customer.quotes)}"`;
    if (hideStickerInRx) {
      speechHtml = `"${pickRandom(customer.quotes)} <strong class="hint-hl">${sticker.speechCue}</strong>"`;
    } else if (hideCautionInRx) {
      speechHtml = `"${pickRandom(customer.quotes)} <strong class="hint-hl">${caution.speechCue}</strong>"`;
    }

    return {
      seq: seqNum,
      customer,
      pills,
      syrup,
      stickerId: sticker.id,
      cautionId: caution.id,
      hideStickerInRx,
      hideCautionInRx,
      speechHtml,
      patience: config.patience
    };
  }

  function getEndlessConfig(servedCount) {
    const tier = Math.floor(servedCount / 3);
    return {
      allowedPills: tier === 0 ? ['blue', 'yellow', 'red'] : ['blue', 'yellow', 'red', 'green'],
      maxPillTypes: tier < 2 ? 2 : 3,
      maxPerPill: tier < 1 ? 2 : 3,
      syrupChance: tier === 0 ? 0.35 : Math.min(0.8, 0.45 + tier * 0.08),
      allowedSyrups: tier < 1 ? ['strawberry', 'grape'] : ['strawberry', 'grape', 'orange'],
      syrupTargets: tier < 2 ? [5, 10] : [5, 7.5, 10, 12.5, 15],
      speechClueChance: tier < 3 ? 0 : Math.min(0.6, (tier - 2) * 0.15),
      patience: Math.max(13, 22 - tier * 1.1)
    };
  }

  return {
    PILLS,
    SYRUPS,
    STICKERS,
    CAUTIONS,
    CUSTOMERS,
    STAGES,
    renderCustomerSVG,
    generateOrder,
    getEndlessConfig
  };
})();
