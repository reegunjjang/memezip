/* 동네 우체국: 무게 측정·우표·특급 분류 마스터 - 게임 데이터 (순수 창작/일반 표현) */

window.POST_DATA = (() => {
  const WEIGHT_TIERS = [
    { id: 'light', label: '초경량', rangeText: '~50g', min: 12, max: 50, fee: 400, color: '#2563EB' },
    { id: 'standard', label: '표준', rangeText: '51~500g', min: 65, max: 490, fee: 1000, color: '#0F766E' },
    { id: 'heavy', label: '중량', rangeText: '501g~2kg', min: 550, max: 1980, fee: 2500, color: '#D97706' },
    { id: 'jumbo', label: '특대', rangeText: '2kg 초과', min: 2100, max: 4850, fee: 4000, color: '#DC2626' }
  ];

  const SERVICES = [
    { id: 'regular', label: '일반', shortLabel: '일반', extraFee: 0, key: 'Q', color: '#3B6EA5', badge: '일반우편', desc: '+0원' },
    { id: 'registered', label: '등기', shortLabel: '등기', extraFee: 2000, key: 'W', color: '#D93829', badge: '등기추적', desc: '+2,000원' },
    { id: 'express', label: '익일특급', shortLabel: '특급', extraFee: 3500, key: 'E', color: '#D97706', badge: '익일특급', desc: '+3,500원' },
    { id: 'intl', label: '국제', shortLabel: '국제', extraFee: 5000, key: 'R', color: '#0F766E', badge: 'AIR MAIL', desc: '+5,000원' }
  ];

  const STAMPS = [
    { value: 400, label: '400원', key: 'Z', color: '#3B82F6', motif: '제비' },
    { value: 500, label: '500원', key: 'X', color: '#10B981', motif: '소나무' },
    { value: 1000, label: '1,000원', key: 'C', color: '#F59E0B', motif: '우체통' },
    { value: 2000, label: '2,000원', key: 'V', color: '#EF4444', motif: '무궁화' },
    { value: 5000, label: '5,000원', key: 'B', color: '#7C3AED', motif: '특급열차' }
  ];

  const HANDLING_STAMPS = [
    { id: 'fragile', label: '파손주의', icon: '🍷', key: 'A', color: '#DC2626', hint: '유리·도자기·깨짐' },
    { id: 'cold', label: '냉장', icon: '❄️', key: 'S', color: '#0284C7', hint: '김치·반찬·신선식품' },
    { id: 'care', label: '취급주의', icon: '⚠️', key: 'D', color: '#7C3AED', hint: '원본서류·정밀기기' }
  ];

  const REGIONS = [
    {
      id: 'metro',
      label: '수도권',
      sub: '서울·경기·인천',
      key: '1',
      color: '#D93829',
      cities: [
        '서울 마포구 연남동',
        '서울 송파구 잠실동',
        '서울 관악구 봉천동',
        '경기 성남시 분당구',
        '경기 수원시 영통구',
        '경기 용인시 수지구',
        '인천 연수구 송도동',
        '인천 부평구 부평동'
      ]
    },
    {
      id: 'chungcheong',
      label: '충청',
      sub: '대전·세종·충북·충남',
      key: '2',
      color: '#D97706',
      cities: [
        '대전 유성구 봉명동',
        '대전 서구 둔산동',
        '세종시 보람동',
        '충북 청주시 흥덕구',
        '충북 충주시 연수동',
        '충남 천안시 서북구',
        '충남 아산시 배방읍'
      ]
    },
    {
      id: 'yeongnam',
      label: '영남',
      sub: '부산·대구·울산·경상',
      key: '3',
      color: '#2563EB',
      cities: [
        '부산 해운대구 우동',
        '부산 수영구 광안동',
        '대구 수성구 범어동',
        '울산 남구 삼산동',
        '경남 창원시 성산구',
        '경북 포항시 남구',
        '경북 경주시 황남동'
      ]
    },
    {
      id: 'honam',
      label: '호남',
      sub: '광주·전북·전남',
      key: '4',
      color: '#16A34A',
      cities: [
        '광주 서구 치평동',
        '광주 북구 용봉동',
        '전북 전주시 완산구',
        '전북 군산시 수송동',
        '전남 여수시 학동',
        '전남 순천시 조례동',
        '전남 목포시 하당동'
      ]
    },
    {
      id: 'jeju',
      label: '제주',
      sub: '제주시·서귀포',
      key: '5',
      color: '#EA580C',
      cities: [
        '제주 제주시 연동',
        '제주 제주시 애월읍',
        '제주 서귀포시 중문동',
        '제주 서귀포시 성산읍'
      ]
    },
    {
      id: 'intl',
      label: '국제',
      sub: '해외 항공 우편',
      key: '6',
      color: '#0F766E',
      cities: [
        '일본 도쿄 시부야구 (JP)',
        '미국 뉴욕 브루클린 (US)',
        '프랑스 파리 15구 (FR)',
        '호주 시드니 채스우드 (AU)',
        '영국 런던 뉴몰든 (UK)',
        '캐나다 토론토 노스욕 (CA)'
      ]
    }
  ];

  // 순수 창작 인물명 (실존 인물 없음)
  const NAMES = [
    '김민수', '박서연', '이도윤', '최하늘', '정우진',
    '강지우', '윤서아', '한지훈', '송미래', '오태양',
    '조유진', '임현우', '서다은', '장민재', '신아린',
    '권시우', '황보라', '안준호', '유채원', '백승민'
  ];

  // 한국 공감 우편물·택배 템플릿 (실존 브랜드/상표 없음)
  const PARCEL_TEMPLATES = [
    // 스탬프 없음 (일반/서류/의류/생활용품)
    { title: '동창회 청첩장 봉투', shape: 'envelope', icon: '✉️', tiers: ['light'], stamps: [], note: '예쁜 종이 청첩장입니다' },
    { title: '월말 관리비 고지서', shape: 'envelope', icon: '📄', tiers: ['light'], stamps: [], note: '일반 서류 봉투예요' },
    { title: '자격증 수험표 사본', shape: 'envelope', icon: '🪪', tiers: ['light'], stamps: [], note: '구겨지지 않게만 보내주세요' },
    { title: '동네 도서관 반납 도서', shape: 'box', icon: '📚', tiers: ['standard', 'heavy'], stamps: [], note: '종이책 2권 들어있어요' },
    { title: '겨울 목도리·장갑 세트', shape: 'pouch', icon: '🧣', tiers: ['standard'], stamps: [], note: '부드러운 니트 의류입니다' },
    { title: '자취방 여분 이불 압축팩', shape: 'jumbo', icon: '🛏️', tiers: ['heavy', 'jumbo'], stamps: [], note: '부피가 좀 큰 솜이불이에요' },
    { title: '캠핑용 접이식 의자', shape: 'jumbo', icon: '🪑', tiers: ['heavy', 'jumbo'], stamps: [], note: '튼튼한 알루미늄 의자입니다' },
    { title: '해외 유학생 K-라면 박스', shape: 'box', icon: '🍜', tiers: ['heavy', 'jumbo'], stamps: [], note: '봉지라면이랑 김자반 가득!', intlPrefer: true },
    { title: '외국인 친구 한복 선물', shape: 'box', icon: '👘', tiers: ['standard', 'heavy'], stamps: [], note: '명절 기념 곱게 접어 넣었어요', intlPrefer: true },

    // 파손주의 (fragile)
    { title: '할머니표 참기름 (유리병)', shape: 'box', icon: '🫙', tiers: ['heavy'], stamps: ['fragile'], note: '유리병 2개! 절대 던지지 마세요' },
    { title: '수제 도자기 머그컵 세트', shape: 'box', icon: '☕', tiers: ['standard', 'heavy'], stamps: ['fragile'], note: '도자기라 충격 받으면 깨져요' },
    { title: '시골집 유정란 1판', shape: 'box', icon: '🥚', tiers: ['heavy'], stamps: ['fragile'], note: '계란이 깨지지 않게 살살!' },
    { title: '화분 다육이 선물 박스', shape: 'box', icon: '🪴', tiers: ['standard', 'heavy'], stamps: ['fragile'], note: '도자기 화분이 들어있습니다' },
    { title: '추석 와인잔 선물세트', shape: 'jumbo', icon: '🍷', tiers: ['heavy', 'jumbo'], stamps: ['fragile'], note: '크리스탈 유리잔 세트예요' },

    // 냉장 (cold)
    { title: '엄마표 묵은지 김치통', shape: 'jumbo', icon: '🥬', tiers: ['heavy', 'jumbo'], stamps: ['cold'], note: '아이스팩 넣었어요! 시원하게 보관' },
    { title: '자취생 일주일 밑반찬', shape: 'box', icon: '🍱', tiers: ['heavy'], stamps: ['cold'], note: '장조림·멸치볶음 냉장 필수!' },
    { title: '제주 감귤·한라봉 상자', shape: 'jumbo', icon: '🍊', tiers: ['jumbo'], stamps: ['cold'], note: '신선 과일이라 서늘하게 보내주세요' },
    { title: '명절 한우 보냉 선물세트', shape: 'jumbo', icon: '🥩', tiers: ['heavy', 'jumbo'], stamps: ['cold'], note: '보냉팩 동봉! 신선도 유지 필수' },
    { title: '동네 떡집 수제 송편팩', shape: 'box', icon: '🍡', tiers: ['standard', 'heavy'], stamps: ['cold'], note: '당일 만든 떡이라 냉장 배송!' },

    // 취급주의 (care)
    { title: '월말 세금계산서 원본', shape: 'envelope', icon: '📑', tiers: ['light', 'standard'], stamps: ['care'], note: '중요 원본 서류! 구김·습기 엄금' },
    { title: '중고 거래 기계식 키보드', shape: 'box', icon: '⌨️', tiers: ['heavy'], stamps: ['care'], note: '정밀 전자기기라 충격 주의해주세요' },
    { title: '졸업 논문 제본 원본', shape: 'envelope', icon: '📘', tiers: ['standard'], stamps: ['care'], note: '오늘 마감 원본! 각별히 취급주의' },
    { title: '빈티지 필름 카메라', shape: 'box', icon: '📷', tiers: ['standard'], stamps: ['care'], note: '정밀 렌즈 장비입니다! 취급주의' },
    { title: '계약서·인감 증명 등기', shape: 'envelope', icon: '🔏', tiers: ['light'], stamps: ['care'], note: '법적 원본 서류, 훼손 절대 금지' },

    // 복합 공정 (2개 스탬프!)
    { title: '유리병 수제 레몬청 (냉장)', shape: 'box', icon: '🍋', tiers: ['heavy'], stamps: ['fragile', 'cold'], note: '유리병이고 신선식품! 깨짐+냉장 주의' },
    { title: '유리 케이스 수제 마카롱', shape: 'box', icon: '🧁', tiers: ['standard'], stamps: ['fragile', 'cold'], note: '유리 용기 + 크림 녹아요! 둘 다 찍어주세요' },
    { title: '명절 배즙 유리파우치 냉장', shape: 'jumbo', icon: '🍐', tiers: ['jumbo'], stamps: ['fragile', 'cold'], note: '유리병 냉장 과즙! 파손·냉장 필수' },
    { title: '대형 액자 + 정밀 전시품', shape: 'jumbo', icon: '🖼️', tiers: ['heavy', 'jumbo'], stamps: ['fragile', 'care'], note: '전면 유리 + 전시 원본! 파손·취급주의' },
    { title: '연구실 유리 시약 키트', shape: 'box', icon: '🧪', tiers: ['standard', 'heavy'], stamps: ['fragile', 'care'], note: '유리 시험관 + 정밀 측정 키트입니다' },
    { title: '신선 백신 모형 보냉 장비', shape: 'box', icon: '🧊', tiers: ['heavy'], stamps: ['cold', 'care'], note: '정밀 온도계 내장 보냉함! 냉장+취급주의' }
  ];

  // Stage 1~10 캠페인 정의
  const STAGES = [
    {
      id: 1,
      title: '신입 첫 출근',
      subtitle: '일반 우편 기본 익히기',
      goal: 5,
      timeLimit: 90,
      hearts: 3,
      services: ['regular'],
      stamps: [],
      regions: ['metro', 'chungcheong', 'yeongnam'],
      tiers: ['light', 'standard', 'heavy'],
      allowDoubleStamp: false,
      tip: '저울에 올리고 → 요금표에 맞춰 우표 부착 → 권역 분류함에 넣으세요!'
    },
    {
      id: 2,
      title: '월말 등기 시작',
      subtitle: '등기(+2,000원) & 전국 5권역',
      goal: 6,
      timeLimit: 95,
      hearts: 3,
      services: ['regular', 'registered'],
      stamps: [],
      regions: ['metro', 'chungcheong', 'yeongnam', 'honam', 'jeju'],
      tiers: ['light', 'standard', 'heavy'],
      allowDoubleStamp: false,
      tip: '등기 우편은 등기 라벨을 붙이고 기본요금에 +2,000원을 더해 우표를 붙이세요!'
    },
    {
      id: 3,
      title: '깨지기 쉬워요!',
      subtitle: '파손주의 스탬프 해금',
      goal: 7,
      timeLimit: 100,
      hearts: 3,
      services: ['regular', 'registered'],
      stamps: ['fragile'],
      regions: ['metro', 'chungcheong', 'yeongnam', 'honam', 'jeju'],
      tiers: ['light', 'standard', 'heavy', 'jumbo'],
      allowDoubleStamp: false,
      tip: '유리병·도자기·계란 등 깨지기 쉬운 물건엔 꼭 [파손주의] 스탬프를 쾅!'
    },
    {
      id: 4,
      title: '반찬 택배 러시',
      subtitle: '냉장 스탬프 해금',
      goal: 8,
      timeLimit: 105,
      hearts: 3,
      services: ['regular', 'registered'],
      stamps: ['fragile', 'cold'],
      regions: ['metro', 'chungcheong', 'yeongnam', 'honam', 'jeju'],
      tiers: ['light', 'standard', 'heavy', 'jumbo'],
      allowDoubleStamp: false,
      tip: '김치·밑반찬·과일·한우 등 신선식품에는 [냉장] 스탬프를 찍어주세요!'
    },
    {
      id: 5,
      title: '오늘 꼭 가야 해요!',
      subtitle: '익일특급(+3,500원) 해금',
      goal: 8,
      timeLimit: 105,
      hearts: 3,
      services: ['regular', 'registered', 'express'],
      stamps: ['fragile', 'cold'],
      regions: ['metro', 'chungcheong', 'yeongnam', 'honam', 'jeju'],
      tiers: ['light', 'standard', 'heavy', 'jumbo'],
      allowDoubleStamp: false,
      tip: '익일특급은 기본요금 +3,500원! 급한 우편물일수록 정확하게 처리하세요.'
    },
    {
      id: 6,
      title: '정밀 기기 주의보',
      subtitle: '취급주의 스탬프 해금',
      goal: 9,
      timeLimit: 110,
      hearts: 3,
      services: ['regular', 'registered', 'express'],
      stamps: ['fragile', 'cold', 'care'],
      regions: ['metro', 'chungcheong', 'yeongnam', 'honam', 'jeju'],
      tiers: ['light', 'standard', 'heavy', 'jumbo'],
      allowDoubleStamp: false,
      tip: '원본 서류·키보드·카메라 등 정밀 물품은 [취급주의] 스탬프가 필수!'
    },
    {
      id: 7,
      title: '해외 유학생 소포',
      subtitle: '국제 항공(+5,000원) 해금',
      goal: 9,
      timeLimit: 115,
      hearts: 3,
      services: ['regular', 'registered', 'express', 'intl'],
      stamps: ['fragile', 'cold', 'care'],
      regions: ['metro', 'chungcheong', 'yeongnam', 'honam', 'jeju', 'intl'],
      tiers: ['light', 'standard', 'heavy', 'jumbo'],
      allowDoubleStamp: false,
      tip: '해외 주소는 [국제] 라벨(+5,000원)을 붙이고 [국제] 분류함(6번)으로 보내세요!'
    },
    {
      id: 8,
      title: '복합 공정 테스트',
      subtitle: '더블 스탬프 우편물 등장',
      goal: 10,
      timeLimit: 120,
      hearts: 3,
      services: ['regular', 'registered', 'express', 'intl'],
      stamps: ['fragile', 'cold', 'care'],
      regions: ['metro', 'chungcheong', 'yeongnam', 'honam', 'jeju', 'intl'],
      tiers: ['light', 'standard', 'heavy', 'jumbo'],
      allowDoubleStamp: true,
      doubleStampRate: 0.35,
      tip: '유리병 수제청처럼 [파손주의 + 냉장] 2개 스탬프가 모두 필요한 물건이 등장합니다!'
    },
    {
      id: 9,
      title: '월말 등기·특급 폭주',
      subtitle: '초고속 마감 러시',
      goal: 12,
      timeLimit: 120,
      hearts: 3,
      services: ['registered', 'express', 'intl', 'regular'],
      stamps: ['fragile', 'cold', 'care'],
      regions: ['metro', 'chungcheong', 'yeongnam', 'honam', 'jeju', 'intl'],
      tiers: ['light', 'standard', 'heavy', 'jumbo'],
      allowDoubleStamp: true,
      doubleStampRate: 0.4,
      tip: '월말 마감 30분 전! 등기·특급 폭주 속에서 연속 처리 콤보를 노리세요!'
    },
    {
      id: 10,
      title: '설·추석 명절 대란',
      subtitle: '전설의 우체국 에이스 최종전',
      goal: 14,
      timeLimit: 130,
      hearts: 3,
      services: ['regular', 'registered', 'express', 'intl'],
      stamps: ['fragile', 'cold', 'care'],
      regions: ['metro', 'chungcheong', 'yeongnam', 'honam', 'jeju', 'intl'],
      tiers: ['light', 'standard', 'heavy', 'jumbo'],
      allowDoubleStamp: true,
      doubleStampRate: 0.45,
      tip: '명절 택배 대란 최종전! 14건을 완벽 처리해 전설의 에이스 인증서를 따내세요!'
    }
  ];

  const PRAISE_LINES = [
    '역시 동네 우체국 에이스!',
    '칼같은 요금 계산 멋져요!',
    '명절 택배 덕분에 살았다!',
    '손놀림이 특급이네요!',
    '등기 처리 속도 실화인가요?',
    '완벽한 분류! 믿고 맡깁니다!',
    '스탬프 각도 예술이네요!'
  ];

  function getWeightTier(grams) {
    if (grams <= 50) return WEIGHT_TIERS[0];
    if (grams <= 500) return WEIGHT_TIERS[1];
    if (grams <= 2000) return WEIGHT_TIERS[2];
    return WEIGHT_TIERS[3];
  }

  function getService(id) {
    return SERVICES.find(s => s.id === id) || SERVICES[0];
  }

  function getRegion(id) {
    return REGIONS.find(r => r.id === id) || REGIONS[0];
  }

  function getHandlingStamp(id) {
    return HANDLING_STAMPS.find(h => h.id === id);
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function generateParcel(config, seqNum) {
    // Decide service
    const serviceId = pickRandom(config.services);
    const service = getService(serviceId);

    // Decide region (intl service ALWAYS maps to intl region; domestic maps to domestic regions)
    let regionId;
    if (serviceId === 'intl') {
      regionId = 'intl';
    } else {
      const domRegions = config.regions.filter(r => r !== 'intl');
      regionId = pickRandom(domRegions.length ? domRegions : ['metro']);
    }
    const region = getRegion(regionId);
    const address = pickRandom(region.cities);

    // Filter eligible templates by allowed stamps & doubleStamp
    const allowedSet = new Set(config.stamps || []);
    const wantsDouble = config.allowDoubleStamp && Math.random() < (config.doubleStampRate || 0.35);

    let candidates = PARCEL_TEMPLATES.filter(t => {
      const allAllowed = t.stamps.every(s => allowedSet.has(s));
      if (!allAllowed) return false;
      if (t.stamps.length > 1 && !config.allowDoubleStamp) return false;
      // Check if at least one tier overlaps
      return t.tiers.some(tr => config.tiers.includes(tr));
    });

    if (wantsDouble) {
      const doubles = candidates.filter(t => t.stamps.length >= 2);
      if (doubles.length) candidates = doubles;
    } else if (allowedSet.size > 0 && Math.random() < 0.72) {
      // Ensure stamped parcels appear frequently when stamps are unlocked
      const stamped = candidates.filter(t => t.stamps.length === 1);
      if (stamped.length) candidates = stamped;
    }

    if (serviceId === 'intl') {
      const intlPref = candidates.filter(t => t.intlPrefer || t.stamps.length <= (wantsDouble ? 2 : 1));
      if (intlPref.length) candidates = intlPref;
    }

    const template = pickRandom(candidates.length ? candidates : PARCEL_TEMPLATES.slice(0, 4));
    const validTiers = template.tiers.filter(tr => config.tiers.includes(tr));
    const chosenTierId = pickRandom(validTiers.length ? validTiers : config.tiers);
    const tierObj = WEIGHT_TIERS.find(t => t.id === chosenTierId) || WEIGHT_TIERS[1];

    // Generate authentic gram weight in chosen tier (rounded to 5g or 10g for crisp readability)
    const step = tierObj.max > 500 ? 10 : 1;
    const rawGrams = tierObj.min + Math.random() * (tierObj.max - tierObj.min);
    const grams = Math.max(tierObj.min, Math.min(tierObj.max, Math.round(rawGrams / step) * step));

    const sender = pickRandom(NAMES);
    let recipient = pickRandom(NAMES);
    if (recipient === sender) recipient = NAMES[(NAMES.indexOf(sender) + 3) % NAMES.length];

    const trackingCode = `${serviceId === 'intl' ? 'INT' : serviceId === 'express' ? 'EXP' : serviceId === 'registered' ? 'REG' : 'STD'}-${String(1000 + ((seqNum * 137) % 8999))}`;

    return {
      uid: `P${Date.now()}_${seqNum}`,
      seqNum,
      title: template.title,
      shape: template.shape,
      icon: template.icon,
      note: template.note,
      grams,
      tier: tierObj,
      service,
      requiredPostage: tierObj.fee + service.extraFee,
      requiredStamps: [...template.stamps],
      region,
      address,
      sender,
      recipient,
      trackingCode
    };
  }

  return {
    WEIGHT_TIERS,
    SERVICES,
    STAMPS,
    HANDLING_STAMPS,
    REGIONS,
    STAGES,
    PRAISE_LINES,
    getWeightTier,
    getService,
    getRegion,
    getHandlingStamp,
    generateParcel
  };
})();
