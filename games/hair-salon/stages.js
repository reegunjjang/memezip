// Stage 1~10 Campaign & Free Mode Procedural Generator (100% Original)
(function () {
  const DYE_COLORS = {
    black: { hex: '#221D1B', name: '자연흑발' },
    milkbrown: { hex: '#9A6B44', name: '밀크브라운' },
    cherry: { hex: '#A62B4D', name: '체리와인' },
    ashblonde: { hex: '#DFBE76', name: '애쉬블론드' },
    mint: { hex: '#2FA992', name: '민트시크릿' }
  };

  const CAMPAIGN_STAGES = [
    {
      id: 1,
      title: '앞머리 딱 1cm만요',
      customerName: '소심한 취준생 민지',
      quote: '"원장님 진짜 딱 1cm만 다듬어주세요! 눈썹 절대 보이면 안 돼요!"',
      tip: '커트 가위로 앞머리 빨간 점선(1cm 컷)에 맞춰 쓱 드래그하세요. 선 위로 더 자르면 과컷입니다!',
      recommendedTools: ['scissors'],
      skinTone: '#F8D7BF',
      blush: '#F1A6A0',
      capeColor: '#3C6E60',
      capeStripe: '#50897A',
      eyeStyle: 'round',
      accessory: 'none',
      baseColor: '#25201E',
      guideAlpha: 0.92,
      quirk: null,
      fee: 15000,
      zones: {
        bangs: { startLen: 8.0, targetLen: 7.0, tol: 0.44, mustCut: true },
        left: { startLen: 16.0, targetLen: 16.0, tol: 1.4, keepIntact: true },
        right: { startLen: 16.0, targetLen: 16.0, tol: 1.4, keepIntact: true },
        back: { startLen: 18.0, targetLen: 18.0, tol: 1.6, keepIntact: true }
      },
      checks: [
        { type: 'length', zone: 'bangs', label: '앞머리 딱 1cm 컷', weight: 0.78 },
        { type: 'intact', zones: ['left', 'right', 'back'], label: '옆·뒷머리 건드리지 않기', weight: 0.22 }
      ]
    },
    {
      id: 2,
      title: '상큼 일자 칼단발',
      customerName: '기분전환 대학생 서연',
      quote: '"턱선 맞춰서 깔끔한 일자 칼단발로 싹둑! 짝짝이만 아니면 대만족이에요!"',
      tip: '양쪽 옆머리와 뒷머리를 턱선 점선까지 일자로 잘라 좌우 대칭을 맞춰주세요.',
      recommendedTools: ['scissors'],
      skinTone: '#F9DAC4',
      blush: '#F4A29E',
      capeColor: '#C95A52',
      capeStripe: '#DE776F',
      eyeStyle: 'bright',
      accessory: 'earrings',
      baseColor: '#352620',
      guideAlpha: 0.88,
      quirk: null,
      fee: 24000,
      zones: {
        bangs: { startLen: 6.8, targetLen: 6.8, tol: 1.0, keepIntact: true },
        left: { startLen: 18.5, targetLen: 12.5, tol: 1.0, mustCut: true },
        right: { startLen: 18.5, targetLen: 12.5, tol: 1.0, mustCut: true },
        back: { startLen: 20.0, targetLen: 12.5, tol: 1.1, mustCut: true }
      },
      checks: [
        { type: 'length', zone: 'left', label: '왼쪽 칼단발 라인', weight: 0.28 },
        { type: 'length', zone: 'right', label: '오른쪽 칼단발 라인', weight: 0.28 },
        { type: 'length', zone: 'back', label: '뒷머리 일자 정리', weight: 0.26 },
        { type: 'symmetry', label: '좌우 단발 대칭', weight: 0.18 }
      ]
    },
    {
      id: 3,
      title: '깔끔 면접 투블럭',
      customerName: '면접 D-1 신입 준호',
      quote: '"옆머리는 바리깡으로 시원하게 밀어주시고, 앞머리는 가위로 1cm만 다듬어주세요!"',
      tip: '바리깡으로 양쪽 옆머리를 바짝 밀고, 커트 가위로 앞머리를 살짝 정리하세요. 바리깡이 앞머리에 닿으면 대형 참사!',
      recommendedTools: ['clipper', 'scissors'],
      skinTone: '#F0C7A8',
      blush: '#E39F8E',
      capeColor: '#2B4A73',
      capeStripe: '#3D6294',
      eyeStyle: 'calm',
      accessory: 'glasses',
      baseColor: '#1F1D1C',
      guideAlpha: 0.85,
      quirk: null,
      fee: 22000,
      zones: {
        bangs: { startLen: 8.0, targetLen: 6.8, tol: 0.52, mustCut: true },
        left: { startLen: 10.5, targetLen: 2.0, tol: 1.4, mustCut: true, buzzZone: true },
        right: { startLen: 10.5, targetLen: 2.0, tol: 1.4, mustCut: true, buzzZone: true },
        back: { startLen: 10.5, targetLen: 10.5, tol: 1.6, keepIntact: true }
      },
      checks: [
        { type: 'length', zone: 'left', label: '왼쪽 옆머리 투블럭', weight: 0.34 },
        { type: 'length', zone: 'right', label: '오른쪽 옆머리 투블럭', weight: 0.34 },
        { type: 'length', zone: 'bangs', label: '앞머리 단정 컷', weight: 0.32 }
      ]
    },
    {
      id: 4,
      title: '여리여리 시스루 뱅',
      customerName: '소개팅 앞둔 하은',
      quote: '"앞머리 1cm 자르고, 숱가위로 이마가 살짝 비치게 시스루 뱅 만들어주세요!"',
      tip: '커트 가위로 길이를 맞춘 뒤, 숱가위로 앞머리를 3~5번 가볍게 빗어 숱을 50% 정도로 줄이세요.',
      recommendedTools: ['scissors', 'thinning'],
      skinTone: '#FCE0CC',
      blush: '#F7A8AE',
      capeColor: '#6D4C6E',
      capeStripe: '#876288',
      eyeStyle: 'sparkle',
      accessory: 'hairpin',
      baseColor: '#3B2B23',
      guideAlpha: 0.84,
      quirk: null,
      fee: 26000,
      zones: {
        bangs: { startLen: 8.2, targetLen: 7.0, tol: 0.50, mustCut: true, targetDensity: 0.50 },
        left: { startLen: 17.5, targetLen: 17.5, tol: 1.5, keepIntact: true },
        right: { startLen: 17.5, targetLen: 17.5, tol: 1.5, keepIntact: true },
        back: { startLen: 19.5, targetLen: 19.5, tol: 1.6, keepIntact: true }
      },
      checks: [
        { type: 'length', zone: 'bangs', label: '앞머리 1.2cm 컷', weight: 0.45 },
        { type: 'density', zone: 'bangs', target: 0.50, tol: 0.18, label: '앞머리 시스루 숱', weight: 0.40 },
        { type: 'intact', zones: ['left', 'right', 'back'], label: '긴 생머리 유지', weight: 0.15 }
      ]
    },
    {
      id: 5,
      title: '볼륨 빵빵 C컬 단발',
      customerName: '동창회 가는 미숙 여사님',
      quote: '"어깨선 단발로 단정하게 자르고, 드라이기로 끝을 C컬 빵빵하게 말아주세요!"',
      tip: '옆·뒷머리를 단발로 커트한 뒤, 드라이기로 양옆과 뒷머리 끝을 골고루 쐬어 C컬 볼륨을 띄워주세요.',
      recommendedTools: ['scissors', 'dryer'],
      skinTone: '#F4CEB4',
      blush: '#EB9D98',
      capeColor: '#8B4A3C',
      capeStripe: '#A85F4F',
      eyeStyle: 'bright',
      accessory: 'pearls',
      baseColor: '#4A342B',
      guideAlpha: 0.82,
      quirk: null,
      fee: 32000,
      zones: {
        bangs: { startLen: 7.0, targetLen: 6.4, tol: 0.9, mustCut: true },
        left: { startLen: 18.0, targetLen: 13.0, tol: 1.0, mustCut: true, targetCurl: 0.78 },
        right: { startLen: 18.0, targetLen: 13.0, tol: 1.0, mustCut: true, targetCurl: 0.78 },
        back: { startLen: 19.0, targetLen: 13.0, tol: 1.2, mustCut: true, targetCurl: 0.72 }
      },
      checks: [
        { type: 'length', zone: 'left', label: '왼쪽 단발 컷', weight: 0.22 },
        { type: 'length', zone: 'right', label: '오른쪽 단발 컷', weight: 0.22 },
        { type: 'length', zone: 'back', label: '뒷머리 단발 컷', weight: 0.20 },
        { type: 'curl', zones: ['left', 'right', 'back'], target: 0.74, label: '드라이 C컬 볼륨', weight: 0.36 }
      ]
    },
    {
      id: 6,
      title: '밀크브라운 톤업 염색',
      customerName: '분위기 전환 직장인 지우',
      quote: '"옆머리 살짝 다듬고 전체를 부드러운 밀크브라운으로 얼룩 없이 염색해주세요!"',
      tip: '염색 붓을 고른 뒤 아래 팔레트에서 [밀크브라운]을 선택해 앞·옆·뒷머리를 꼼꼼히 칠해주세요.',
      recommendedTools: ['scissors', 'dye'],
      recommendedDye: '#9A6B44',
      skinTone: '#F9D9C2',
      blush: '#F0A4A0',
      capeColor: '#3C546E',
      capeStripe: '#516E8E',
      eyeStyle: 'round',
      accessory: 'earrings',
      baseColor: '#231E1D',
      guideAlpha: 0.8,
      quirk: null,
      fee: 48000,
      zones: {
        bangs: { startLen: 7.4, targetLen: 6.8, tol: 0.9, mustCut: true, targetColor: '#9A6B44' },
        left: { startLen: 18.5, targetLen: 14.5, tol: 1.1, mustCut: true, targetColor: '#9A6B44' },
        right: { startLen: 18.5, targetLen: 14.5, tol: 1.1, mustCut: true, targetColor: '#9A6B44' },
        back: { startLen: 19.5, targetLen: 15.5, tol: 1.2, mustCut: true, targetColor: '#9A6B44' }
      },
      checks: [
        { type: 'length', zone: 'left', label: '왼쪽 레이어드 컷', weight: 0.20 },
        { type: 'length', zone: 'right', label: '오른쪽 레이어드 컷', weight: 0.20 },
        { type: 'dye', zones: ['bangs', 'left', 'right', 'back'], color: '#9A6B44', colorName: '밀크브라운', target: 0.84, label: '전체 밀크브라운 염색', weight: 0.60 }
      ]
    },
    {
      id: 7,
      title: '앞머리 0.5cm + 재채기 주의!',
      customerName: '꽃가루 알레르기 태현',
      quote: '"앞머리 딱 0.5cm만요! 아 저 코가 간지러워서... 재채기 신호 뜨면 꼭 가위 떼주세요!"',
      tip: '노란 경고가 뜨면 재채기 직전입니다! 잠깐 가위를 떼고 지나간 뒤 초정밀 0.5cm 컷을 완성하세요.',
      recommendedTools: ['scissors'],
      skinTone: '#F1CAAE',
      blush: '#EC9D90',
      capeColor: '#4E6B48',
      capeStripe: '#66875F',
      eyeStyle: 'calm',
      accessory: 'bandaid',
      baseColor: '#221E1C',
      guideAlpha: 0.78,
      quirk: 'sneeze',
      fee: 28000,
      zones: {
        bangs: { startLen: 7.5, targetLen: 7.0, tol: 0.34, mustCut: true },
        left: { startLen: 9.5, targetLen: 9.5, tol: 1.2, keepIntact: true },
        right: { startLen: 9.5, targetLen: 9.5, tol: 1.2, keepIntact: true },
        back: { startLen: 9.5, targetLen: 9.5, tol: 1.2, keepIntact: true }
      },
      checks: [
        { type: 'length', zone: 'bangs', label: '앞머리 초정밀 0.5cm 컷', weight: 0.78 },
        { type: 'intact', zones: ['left', 'right', 'back'], label: '옆·뒷머리 안전 보호', weight: 0.22 }
      ]
    },
    {
      id: 8,
      title: '투블럭 + 체리와인 브릿지',
      customerName: '인디밴드 보컬 도윤',
      quote: '"옆은 바리깡으로 확 밀고! 앞머리엔 강렬한 체리와인 염색하고 드라이로 띄워주세요!"',
      tip: '바리깡으로 양옆 투블럭 -> 염색 붓 [체리와인]으로 앞머리 염색 -> 드라이기로 앞머리 볼륨 업!',
      recommendedTools: ['clipper', 'dye', 'dryer'],
      recommendedDye: '#A62B4D',
      skinTone: '#F2CCB2',
      blush: '#E89B96',
      capeColor: '#2F2C33',
      capeStripe: '#47434D',
      eyeStyle: 'sharp',
      accessory: 'earrings',
      baseColor: '#1E1B1A',
      guideAlpha: 0.72,
      quirk: null,
      fee: 55000,
      zones: {
        bangs: { startLen: 8.2, targetLen: 7.2, tol: 0.55, mustCut: true, targetColor: '#A62B4D', targetCurl: 0.72 },
        left: { startLen: 11.0, targetLen: 2.0, tol: 1.4, mustCut: true, buzzZone: true },
        right: { startLen: 11.0, targetLen: 2.0, tol: 1.4, mustCut: true, buzzZone: true },
        back: { startLen: 10.5, targetLen: 10.5, tol: 1.6, keepIntact: true }
      },
      checks: [
        { type: 'length', zone: 'left', label: '왼쪽 바리깡 투블럭', weight: 0.22 },
        { type: 'length', zone: 'right', label: '오른쪽 바리깡 투블럭', weight: 0.22 },
        { type: 'dye', zones: ['bangs'], color: '#A62B4D', colorName: '체리와인', target: 0.82, label: '앞머리 체리와인 염색', weight: 0.30 },
        { type: 'curl', zones: ['bangs'], target: 0.68, label: '앞머리 볼륨 드라이', weight: 0.26 }
      ]
    },
    {
      id: 9,
      title: '시스루 히메컷 + 민트 시크릿',
      customerName: '힙스터 일러스트레이터 유나',
      quote: '"옆머리는 턱선 히메컷, 뒷머리는 길게 살리고! 앞머린 시스루, 뒷머린 민트 시크릿 염색요!"',
      tip: '뒷머리는 자르지 말고 민트시크릿으로 염색만! 양옆만 턱선으로 딱 자르고 앞머리는 숱가위로 가볍게!',
      recommendedTools: ['scissors', 'thinning', 'dye'],
      recommendedDye: '#2FA992',
      skinTone: '#FBE0CC',
      blush: '#F39EA8',
      capeColor: '#294D4A',
      capeStripe: '#3A6B67',
      eyeStyle: 'sharp',
      accessory: 'hairpin',
      baseColor: '#1E1B1C',
      guideAlpha: 0.68,
      quirk: null,
      fee: 64000,
      zones: {
        bangs: { startLen: 7.8, targetLen: 6.9, tol: 0.85, mustCut: true, targetDensity: 0.50 },
        left: { startLen: 19.0, targetLen: 11.5, tol: 1.0, mustCut: true },
        right: { startLen: 19.0, targetLen: 11.5, tol: 1.0, mustCut: true },
        back: { startLen: 20.0, targetLen: 20.0, tol: 1.5, keepIntact: true, targetColor: '#2FA992' }
      },
      checks: [
        { type: 'length', zone: 'left', label: '왼쪽 히메 턱선 컷', weight: 0.22 },
        { type: 'length', zone: 'right', label: '오른쪽 히메 턱선 컷', weight: 0.22 },
        { type: 'intact', zones: ['back'], label: '뒷머리 긴 기장 유지', weight: 0.14 },
        { type: 'density', zone: 'bangs', target: 0.50, tol: 0.18, label: '앞머리 시스루 숱', weight: 0.18 },
        { type: 'dye', zones: ['back'], color: '#2FA992', colorName: '민트시크릿', target: 0.80, label: '뒷머리 민트 시크릿', weight: 0.24 }
      ]
    },
    {
      id: 10,
      title: '최종 심사: 전설의 단골 왕사모님',
      customerName: '30년 단골 심사위원 왕사모님',
      quote: '"앞머리 1cm 시스루, 우아한 단발, 전체 애쉬블론드 염색에 C컬 드라이까지 완벽하게 해보세요!"',
      tip: '가이드선이 흐려진 최종 프로 심사! 고개 까딱 경고를 피하며 커트·숱·염색·드라이 4콤보를 완성하세요.',
      recommendedTools: ['scissors', 'thinning', 'dryer', 'dye'],
      recommendedDye: '#DFBE76',
      skinTone: '#F6D3BA',
      blush: '#EC9D9B',
      capeColor: '#7A2D38',
      capeStripe: '#993E4B',
      eyeStyle: 'sparkle',
      accessory: 'pearls',
      baseColor: '#362B27',
      guideAlpha: 0.48,
      quirk: 'fidget',
      fee: 95000,
      zones: {
        bangs: { startLen: 8.0, targetLen: 7.0, tol: 0.45, mustCut: true, targetDensity: 0.55, targetColor: '#DFBE76' },
        left: { startLen: 18.0, targetLen: 13.0, tol: 0.95, mustCut: true, targetCurl: 0.75, targetColor: '#DFBE76' },
        right: { startLen: 18.0, targetLen: 13.0, tol: 0.95, mustCut: true, targetCurl: 0.75, targetColor: '#DFBE76' },
        back: { startLen: 19.0, targetLen: 13.0, tol: 1.1, mustCut: true, targetCurl: 0.72, targetColor: '#DFBE76' }
      },
      checks: [
        { type: 'length', zone: 'bangs', label: '앞머리 딱 1cm 컷', weight: 0.20 },
        { type: 'density', zone: 'bangs', target: 0.55, tol: 0.20, label: '앞머리 가벼운 숱', weight: 0.14 },
        { type: 'length', zone: 'left', label: '왼쪽 단발 컷', weight: 0.14 },
        { type: 'length', zone: 'right', label: '오른쪽 단발 컷', weight: 0.14 },
        { type: 'dye', zones: ['bangs', 'left', 'right', 'back'], color: '#DFBE76', colorName: '애쉬블론드', target: 0.84, label: '전체 애쉬블론드 염색', weight: 0.20 },
        { type: 'curl', zones: ['left', 'right', 'back'], target: 0.72, label: '우아한 C컬 드라이', weight: 0.18 }
      ]
    }
  ];

  // Free Mode Procedural Walk-in Customer Generator
  const FREE_NAMES = [
    '옆집 대학생 수빈', '동네 카페 사장님 민호', '출근길 직장인 예린',
    '헬스장 단골 현우', '빵집 알바생 채원', '도서관 공시생 시우',
    '사진 찍으러 온 다인', '소개팅 1시간 전 건우', '동네 산책 중이던 보라',
    '면접 합격 기원 영준', '기분 전환 중인 소희', '주말 나들이 재민'
  ];
  const SKIN_TONES = ['#FCE0CC', '#F8D7BF', '#F4CEB4', '#F0C7A8', '#F9DAC4'];
  const CAPE_PAIRS = [
    ['#3C6E60', '#50897A'],
    ['#2B4A73', '#3D6294'],
    ['#C95A52', '#DE776F'],
    ['#6D4C6E', '#876288'],
    ['#7A2D38', '#993E4B'],
    ['#4E6B48', '#66875F']
  ];
  const ACCESSORIES = ['none', 'glasses', 'earrings', 'hairpin', 'pearls', 'bandaid'];
  const EYE_STYLES = ['round', 'bright', 'calm', 'sparkle', 'sharp'];

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function generateFreeStage(guestIndex) {
    const customerName = pick(FREE_NAMES);
    const cape = pick(CAPE_PAIRS);
    const skinTone = pick(SKIN_TONES);
    const accessory = pick(ACCESSORIES);
    const eyeStyle = pick(EYE_STYLES);

    const archetypes = ['bangs1cm', 'bobCurl', 'twoBlockDye', 'seeThroughDye', 'fullCombo'];
    const arch = archetypes[(guestIndex - 1) % archetypes.length === 0 && guestIndex === 1
      ? 0
      : Math.floor(Math.random() * archetypes.length)];

    const dyePool = [DYE_COLORS.milkbrown, DYE_COLORS.cherry, DYE_COLORS.ashblonde, DYE_COLORS.mint];
    const chosenDye = pick(dyePool);
    const hasQuirk = guestIndex >= 3 && Math.random() < 0.35;

    if (arch === 'bangs1cm') {
      return {
        id: 100 + guestIndex,
        isFree: true,
        guestIndex,
        title: `단골 손님 #${guestIndex} · 앞머리 딱 1cm`,
        customerName,
        quote: '"원장님 오늘도 딱 1cm만! 아시죠? 조금만 더 자르면 모자 써야 해요!"',
        tip: '자유 영업! 앞머리만 정확히 1cm 자르고 옆·뒷머리는 지켜주세요.',
        recommendedTools: ['scissors'],
        skinTone,
        blush: '#F1A6A0',
        capeColor: cape[0],
        capeStripe: cape[1],
        eyeStyle,
        accessory,
        baseColor: '#25201E',
        guideAlpha: Math.max(0.55, 0.85 - guestIndex * 0.03),
        quirk: hasQuirk ? 'sneeze' : null,
        fee: 18000 + guestIndex * 2000,
        zones: {
          bangs: { startLen: 8.0, targetLen: 7.0, tol: 0.44, mustCut: true },
          left: { startLen: 16.5, targetLen: 16.5, tol: 1.4, keepIntact: true },
          right: { startLen: 16.5, targetLen: 16.5, tol: 1.4, keepIntact: true },
          back: { startLen: 18.0, targetLen: 18.0, tol: 1.5, keepIntact: true }
        },
        checks: [
          { type: 'length', zone: 'bangs', label: '앞머리 딱 1cm 컷', weight: 0.78 },
          { type: 'intact', zones: ['left', 'right', 'back'], label: '옆·뒷머리 보호', weight: 0.22 }
        ]
      };
    }

    if (arch === 'bobCurl') {
      return {
        id: 100 + guestIndex,
        isFree: true,
        guestIndex,
        title: `단골 손님 #${guestIndex} · 칼단발 C컬`,
        customerName,
        quote: '"턱선 단발로 깔끔하게 자르고 드라이기로 C컬 볼륨 싹 넣어주세요!"',
        tip: '옆·뒷머리를 단발 가이드에 맞춰 자른 뒤 드라이기로 C컬을 넣어주세요.',
        recommendedTools: ['scissors', 'dryer'],
        skinTone,
        blush: '#F3A0A0',
        capeColor: cape[0],
        capeStripe: cape[1],
        eyeStyle,
        accessory,
        baseColor: '#332520',
        guideAlpha: Math.max(0.52, 0.82 - guestIndex * 0.03),
        quirk: hasQuirk ? 'fidget' : null,
        fee: 30000 + guestIndex * 2500,
        zones: {
          bangs: { startLen: 7.2, targetLen: 6.7, tol: 0.9, mustCut: true },
          left: { startLen: 18.0, targetLen: 12.8, tol: 1.0, mustCut: true, targetCurl: 0.74 },
          right: { startLen: 18.0, targetLen: 12.8, tol: 1.0, mustCut: true, targetCurl: 0.74 },
          back: { startLen: 19.0, targetLen: 12.8, tol: 1.1, mustCut: true, targetCurl: 0.70 }
        },
        checks: [
          { type: 'length', zone: 'left', label: '왼쪽 단발 컷', weight: 0.24 },
          { type: 'length', zone: 'right', label: '오른쪽 단발 컷', weight: 0.24 },
          { type: 'length', zone: 'back', label: '뒷머리 정리', weight: 0.20 },
          { type: 'curl', zones: ['left', 'right', 'back'], target: 0.70, label: 'C컬 드라이', weight: 0.32 }
        ]
      };
    }

    if (arch === 'twoBlockDye') {
      return {
        id: 100 + guestIndex,
        isFree: true,
        guestIndex,
        title: `단골 손님 #${guestIndex} · 투블럭 ${chosenDye.name}`,
        customerName,
        quote: `"옆은 바리깡으로 깔끔 투블럭! 앞머리는 ${chosenDye.name}으로 포인트 염색 부탁해요!"`,
        tip: `바리깡으로 양옆을 밀고 염색 붓 [${chosenDye.name}]으로 앞머리를 칠해주세요.`,
        recommendedTools: ['clipper', 'dye'],
        recommendedDye: chosenDye.hex,
        skinTone,
        blush: '#E9A094',
        capeColor: cape[0],
        capeStripe: cape[1],
        eyeStyle,
        accessory,
        baseColor: '#211E1D',
        guideAlpha: Math.max(0.52, 0.80 - guestIndex * 0.03),
        quirk: hasQuirk ? 'sneeze' : null,
        fee: 38000 + guestIndex * 3000,
        zones: {
          bangs: { startLen: 8.0, targetLen: 7.0, tol: 0.55, mustCut: true, targetColor: chosenDye.hex },
          left: { startLen: 10.5, targetLen: 2.0, tol: 1.4, mustCut: true, buzzZone: true },
          right: { startLen: 10.5, targetLen: 2.0, tol: 1.4, mustCut: true, buzzZone: true },
          back: { startLen: 10.5, targetLen: 10.5, tol: 1.6, keepIntact: true }
        },
        checks: [
          { type: 'length', zone: 'left', label: '왼쪽 투블럭', weight: 0.28 },
          { type: 'length', zone: 'right', label: '오른쪽 투블럭', weight: 0.28 },
          { type: 'dye', zones: ['bangs'], color: chosenDye.hex, colorName: chosenDye.name, target: 0.80, label: `앞머리 ${chosenDye.name} 염색`, weight: 0.44 }
        ]
      };
    }

    if (arch === 'seeThroughDye') {
      return {
        id: 100 + guestIndex,
        isFree: true,
        guestIndex,
        title: `단골 손님 #${guestIndex} · 시스루 ${chosenDye.name}`,
        customerName,
        quote: `"앞머리 1cm 자르고 시스루 숱 내주세요! 전체 ${chosenDye.name} 염색도 같이요!"`,
        tip: `가위 + 숱가위로 앞머리 시스루를 만들고 [${chosenDye.name}]으로 전체 염색하세요.`,
        recommendedTools: ['scissors', 'thinning', 'dye'],
        recommendedDye: chosenDye.hex,
        skinTone,
        blush: '#F4A6AC',
        capeColor: cape[0],
        capeStripe: cape[1],
        eyeStyle,
        accessory,
        baseColor: '#28201E',
        guideAlpha: Math.max(0.5, 0.78 - guestIndex * 0.03),
        quirk: hasQuirk ? 'fidget' : null,
        fee: 45000 + guestIndex * 3000,
        zones: {
          bangs: { startLen: 8.1, targetLen: 7.0, tol: 0.85, mustCut: true, targetDensity: 0.52, targetColor: chosenDye.hex },
          left: { startLen: 17.0, targetLen: 15.0, tol: 1.3, mustCut: true, targetColor: chosenDye.hex },
          right: { startLen: 17.0, targetLen: 15.0, tol: 1.3, mustCut: true, targetColor: chosenDye.hex },
          back: { startLen: 18.5, targetLen: 16.5, tol: 1.4, mustCut: true, targetColor: chosenDye.hex }
        },
        checks: [
          { type: 'length', zone: 'bangs', label: '앞머리 1cm 컷', weight: 0.28 },
          { type: 'density', zone: 'bangs', target: 0.52, tol: 0.19, label: '앞머리 시스루 숱', weight: 0.28 },
          { type: 'dye', zones: ['bangs', 'left', 'right', 'back'], color: chosenDye.hex, colorName: chosenDye.name, target: 0.82, label: `전체 ${chosenDye.name} 염색`, weight: 0.44 }
        ]
      };
    }

    // fullCombo VIP
    return {
      id: 100 + guestIndex,
      isFree: true,
      guestIndex,
      title: `VIP 손님 #${guestIndex} · 풀코스 스타일링`,
      customerName,
      quote: `"앞머리 1cm, 단발 컷, ${chosenDye.name} 염색, C컬 드라이까지 원장님 실력 믿고 맡길게요!"`,
      tip: `VIP 풀코스! 커트 -> [${chosenDye.name}] 염색 -> 드라이 C컬 순서로 마무리하세요.`,
      recommendedTools: ['scissors', 'dye', 'dryer'],
      recommendedDye: chosenDye.hex,
      skinTone,
      blush: '#F0A0A0',
      capeColor: cape[0],
      capeStripe: cape[1],
      eyeStyle,
      accessory,
      baseColor: '#2B221F',
      guideAlpha: Math.max(0.48, 0.72 - guestIndex * 0.02),
      quirk: hasQuirk ? 'sneeze' : null,
      fee: 65000 + guestIndex * 4000,
      zones: {
        bangs: { startLen: 8.0, targetLen: 7.0, tol: 0.82, mustCut: true, targetColor: chosenDye.hex },
        left: { startLen: 18.0, targetLen: 13.0, tol: 1.0, mustCut: true, targetCurl: 0.74, targetColor: chosenDye.hex },
        right: { startLen: 18.0, targetLen: 13.0, tol: 1.0, mustCut: true, targetCurl: 0.74, targetColor: chosenDye.hex },
        back: { startLen: 19.0, targetLen: 13.0, tol: 1.1, mustCut: true, targetCurl: 0.70, targetColor: chosenDye.hex }
      },
      checks: [
        { type: 'length', zone: 'bangs', label: '앞머리 1cm 컷', weight: 0.22 },
        { type: 'length', zone: 'left', label: '왼쪽 단발', weight: 0.16 },
        { type: 'length', zone: 'right', label: '오른쪽 단발', weight: 0.16 },
        { type: 'dye', zones: ['bangs', 'left', 'right', 'back'], color: chosenDye.hex, colorName: chosenDye.name, target: 0.82, label: `${chosenDye.name} 염색`, weight: 0.24 },
        { type: 'curl', zones: ['left', 'right', 'back'], target: 0.70, label: 'C컬 드라이', weight: 0.22 }
      ]
    };
  }

  window.SalonStages = {
    DYE_COLORS,
    CAMPAIGN_STAGES,
    generateFreeStage
  };
})();
