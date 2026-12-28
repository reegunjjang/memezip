/**
 * OpticianData - Fictional neighborhood customers, coatings, frames, and 10-stage campaign
 * Zero real eyewear brands or real people names.
 */
(function (global) {
  'use strict';

  const COATINGS = [
    { id: 'clear', name: '투명 기본', swatch: '#E2F1F0', tint: 'rgba(220, 245, 244, 0.25)', key: '1' },
    { id: 'blue', name: '블루쉴드', swatch: '#3B82F6', tint: 'rgba(59, 130, 246, 0.28)', key: '2' },
    { id: 'sun', name: '선틴트 80%', swatch: '#475569', tint: 'rgba(51, 65, 85, 0.62)', key: '3' },
    { id: 'antifog', name: '안티포그', swatch: '#14B8A6', tint: 'rgba(20, 184, 166, 0.26)', key: '4' },
    { id: 'thin', name: '초고굴절 1.74', swatch: '#D97706', tint: 'rgba(217, 119, 6, 0.22)', key: '5' }
  ];

  const FRAMES = [
    { id: 'round', name: '원형 메탈' },
    { id: 'square', name: '뿔테 스퀘어' },
    { id: 'boston', name: '보스턴 하금테' },
    { id: 'halfrim', name: '반무테 티타늄' },
    { id: 'oval', name: '오벌 슬림테' }
  ];

  const CUSTOMERS = [
    {
      id: 'c1',
      name: '공시생 민수',
      tag: '수험생',
      skin: '#F3D2B8',
      hair: '#242B33',
      shirt: '#486581',
      quote: '독서실 불빛에 눈이 침침해요. 블루쉴드로 부탁드려요',
      doneQuote: '와, 문제집 작은 글씨가 한눈에 들어와요',
      prefCoating: 'blue',
      prefFrame: 'round'
    },
    {
      id: 'c2',
      name: '미용실 순자 원장님',
      tag: '동네 이웃',
      skin: '#F1CBB0',
      hair: '#5A3E36',
      shirt: '#9B4D5E',
      quote: '안경이 한쪽으로 기울어서 거울 볼 때마다 신경 쓰여요',
      doneQuote: '코받침이 딱 편하네요. 역시 맑은눈 원장님',
      prefCoating: 'clear',
      prefFrame: 'oval'
    },
    {
      id: 'c3',
      name: '배달 라이더 철수',
      tag: '야간 운행',
      skin: '#E6B997',
      hair: '#1E242B',
      shirt: '#2F6F5E',
      quote: '비 오는 날 김이 너무 서려요. 안티포그로 싹 바꿔주세요',
      doneQuote: '이제 빗길에서도 앞이 환하게 보이겠어요',
      prefCoating: 'antifog',
      prefFrame: 'square'
    },
    {
      id: 'c4',
      name: '웹툰 작가 소라',
      tag: '마감 중',
      skin: '#F7DAC3',
      hair: '#3A2E42',
      shirt: '#6B7280',
      quote: '밤새 태블릿 봤더니 도수가 또 변한 것 같아요',
      doneQuote: '선 하나하나가 칼같이 선명해요. 마감 살았습니다',
      prefCoating: 'blue',
      prefFrame: 'boston'
    },
    {
      id: 'c5',
      name: '낚시 동호회 박 아저씨',
      tag: '야외 활동',
      skin: '#DFAD8A',
      hair: '#4B5563',
      shirt: '#8C6239',
      quote: '물빛 반사가 너무 눈부셔서 선틴트 렌즈가 꼭 필요해요',
      doneQuote: '찌 움직임까지 아주 기가 막히게 보이네',
      prefCoating: 'sun',
      prefFrame: 'square'
    },
    {
      id: 'c6',
      name: '초등학생 축구부 준호',
      tag: '활발함',
      skin: '#F0C7A8',
      hair: '#26211F',
      shirt: '#2B6CB0',
      quote: '공에 살짝 맞아서 안경다리가 완전 휘어버렸어요',
      doneQuote: '우와 새 안경처럼 똑바르고 반짝반짝해요',
      prefCoating: 'clear',
      prefFrame: 'round'
    },
    {
      id: 'c7',
      name: '카페 로스터 지영',
      tag: '단골',
      skin: '#F5D5BC',
      hair: '#3D2B24',
      shirt: '#7C5338',
      quote: '원두 볶을 때 연기랑 열기 때문에 렌즈가 늘 뿌얘요',
      doneQuote: '로스팅 색깔이 훨씬 정확하게 보여요. 감사해요',
      prefCoating: 'antifog',
      prefFrame: 'boston'
    },
    {
      id: 'c8',
      name: '시계 수리 장인 영철 어르신',
      tag: '정밀 작업',
      skin: '#EBC2A4',
      hair: '#9CA3AF',
      shirt: '#374151',
      quote: '초침 나사를 봐야 하니 초점 오차 없이 정밀하게 맞춰주게',
      doneQuote: '허허, 자네 솜씨가 나만큼이나 정밀하구먼',
      prefCoating: 'thin',
      prefFrame: 'halfrim'
    },
    {
      id: 'c9',
      name: '도서관 사서 혜진',
      tag: '고도근시',
      skin: '#F6D9C2',
      hair: '#2E2522',
      shirt: '#3B7A75',
      quote: '렌즈가 너무 두꺼워 코가 아파요. 초고굴절로 가볍게 해주세요',
      doneQuote: '훨씬 가볍고 코받침도 하나도 안 눌려요',
      prefCoating: 'thin',
      prefFrame: 'oval'
    },
    {
      id: 'c10',
      name: '사진 동호회 태호',
      tag: '야외 출사',
      skin: '#E4B796',
      hair: '#252B31',
      shirt: '#5C6B57',
      quote: '뷰파인더 볼 때 안경이 삐뚤면 구도가 자꾸 기울어요',
      doneQuote: '수평이 칼같네요. 오늘 출사 인생샷 건지겠어요',
      prefCoating: 'sun',
      prefFrame: 'halfrim'
    },
    {
      id: 'c11',
      name: '첼리스트 유나',
      tag: '연주회 전',
      skin: '#F8DEC9',
      hair: '#2C221E',
      shirt: '#23394D',
      quote: '무대 조명 아래서 악보가 선명하고 눈부심이 없어야 해요',
      doneQuote: '악보 음표가 또렷해서 마음이 놓여요',
      prefCoating: 'blue',
      prefFrame: 'boston'
    },
    {
      id: 'c12',
      name: '동네 단골 VIP 성훈',
      tag: '까다로움',
      skin: '#EAC09F',
      hair: '#1F2937',
      shirt: '#162A38',
      quote: '검안부터 절삭, 수평, 광택까지 마이스터 수준으로 부탁해요',
      doneQuote: '역시 우리 동네 최고 안경원입니다. 백점 만점이에요',
      prefCoating: 'thin',
      prefFrame: 'halfrim'
    }
  ];

  const STEP_META = {
    exam: {
      tag: 'STEP 1 · 시력검사',
      short: '시력검사',
      title: '시력검사판 초점 맞추기',
      hint: '다이얼로 흐린 글자를 선명하게 맞춘 뒤 목표 기호를 고르세요'
    },
    lens: {
      tag: 'STEP 2 · 렌즈 가공',
      short: '렌즈 절삭',
      title: '도수·코팅 선택 및 렌즈 깎기',
      hint: '처방 도수와 요청 코팅을 고르고 초록 구간에 맞춰 정밀 절삭하세요'
    },
    align: {
      tag: 'STEP 3 · 수평 피팅',
      short: '수평 교정',
      title: '안경다리·코받침 수평 교정',
      hint: '삐뚤어진 L·R 다리와 코받침을 0.0° 수평선에 맞추세요'
    },
    clean: {
      tag: 'STEP 4 · 마무리',
      short: '초음파·광택',
      title: '초음파 세척 및 극세사 광택',
      hint: '초음파 세척 후 양쪽 렌즈의 얼룩을 92% 이상 반짝이게 닦으세요'
    }
  };

  /**
   * 10 Campaign Stages with escalating multi-station workflows
   */
  const STAGES = [
    {
      id: 1,
      name: '개업 첫날 초점 입문',
      subtitle: '시력검사 + 초음파·광택',
      customersCount: 2,
      timeLimit: 75,
      steps: ['exam', 'clean'],
      diopterTol: 0.50,
      alignTol: 3,
      grindSpeed: 32,
      sweetWidth: 16,
      star1: 500,
      star2: 1150,
      star3: 1550,
      pool: ['c1', 'c2', 'c6']
    },
    {
      id: 2,
      name: '삐뚤어진 안경 긴급 수리',
      subtitle: '수평 교정 + 초음파·광택',
      customersCount: 2,
      timeLimit: 72,
      steps: ['align', 'clean'],
      diopterTol: 0.50,
      alignTol: 3,
      grindSpeed: 34,
      sweetWidth: 15,
      star1: 550,
      star2: 1200,
      star3: 1600,
      pool: ['c2', 'c6', 'c10']
    },
    {
      id: 3,
      name: '블루쉴드 렌즈 첫 가공',
      subtitle: '시력검사 + 렌즈 절삭',
      customersCount: 2,
      timeLimit: 80,
      steps: ['exam', 'lens'],
      diopterTol: 0.50,
      alignTol: 3,
      grindSpeed: 36,
      sweetWidth: 14,
      star1: 600,
      star2: 1250,
      star3: 1700,
      pool: ['c1', 'c4', 'c5']
    },
    {
      id: 4,
      name: '단골 손님 3종 케어',
      subtitle: '시력검사 + 수평 + 광택',
      customersCount: 3,
      timeLimit: 105,
      steps: ['exam', 'align', 'clean'],
      diopterTol: 0.25,
      alignTol: 2,
      grindSpeed: 38,
      sweetWidth: 14,
      star1: 1100,
      star2: 2200,
      star3: 2900,
      pool: ['c2', 'c6', 'c7', 'c10']
    },
    {
      id: 5,
      name: '첫 4공정 종합 실습',
      subtitle: '검안·절삭·교정·세척 전체',
      customersCount: 2,
      timeLimit: 105,
      steps: ['exam', 'lens', 'align', 'clean'],
      diopterTol: 0.25,
      alignTol: 2,
      grindSpeed: 38,
      sweetWidth: 13,
      star1: 1200,
      star2: 2150,
      star3: 2800,
      pool: ['c1', 'c3', 'c4', 'c5']
    },
    {
      id: 6,
      name: '장맛비 안티포그 특근',
      subtitle: '4공정 · 특수 코팅 집중',
      customersCount: 3,
      timeLimit: 130,
      steps: ['exam', 'lens', 'align', 'clean'],
      diopterTol: 0.25,
      alignTol: 2,
      grindSpeed: 42,
      sweetWidth: 12,
      star1: 1750,
      star2: 3200,
      star3: 4100,
      pool: ['c3', 'c7', 'c5', 'c11']
    },
    {
      id: 7,
      name: '고도근시 초고굴절 장인전',
      subtitle: '4공정 · 정밀 피팅 상승',
      customersCount: 3,
      timeLimit: 125,
      steps: ['exam', 'lens', 'align', 'clean'],
      diopterTol: 0.25,
      alignTol: 2,
      grindSpeed: 45,
      sweetWidth: 11,
      star1: 1900,
      star2: 3400,
      star3: 4350,
      pool: ['c8', 'c9', 'c4', 'c11']
    },
    {
      id: 8,
      name: '토요일 오후 단체 러시',
      subtitle: '4공정 · 4명 연속 응대',
      customersCount: 4,
      timeLimit: 155,
      steps: ['exam', 'lens', 'align', 'clean'],
      diopterTol: 0.25,
      alignTol: 2,
      grindSpeed: 46,
      sweetWidth: 11,
      star1: 2500,
      star2: 4500,
      star3: 5750,
      pool: ['c1', 'c2', 'c3', 'c5', 'c6', 'c7']
    },
    {
      id: 9,
      name: '정밀 미학가들의 까다로운 주문',
      subtitle: '4공정 · 좁은 정밀 오차',
      customersCount: 4,
      timeLimit: 150,
      steps: ['exam', 'lens', 'align', 'clean'],
      diopterTol: 0.25,
      alignTol: 1,
      grindSpeed: 49,
      sweetWidth: 10,
      star1: 2700,
      star2: 4800,
      star3: 6100,
      pool: ['c8', 'c9', 'c10', 'c11', 'c12']
    },
    {
      id: 10,
      name: '동네 안경 마이스터 최종 심사',
      subtitle: '4공정 · 5명 마스터 시험',
      customersCount: 5,
      timeLimit: 175,
      steps: ['exam', 'lens', 'align', 'clean'],
      diopterTol: 0.25,
      alignTol: 1,
      grindSpeed: 52,
      sweetWidth: 10,
      star1: 3500,
      star2: 6100,
      star3: 7800,
      pool: ['c8', 'c9', 'c10', 'c11', 'c12', 'c4', 'c3']
    }
  ];

  const EXAM_POOLS = [
    {
      type: 'landolt',
      prompt: '열린 방향 선택 (란돌트 고리)',
      options: [
        { id: 'right', label: '오른쪽 →', glyph: 'C', rotate: 0 },
        { id: 'down', label: '아래 ↓', glyph: 'C', rotate: 90 },
        { id: 'left', label: '왼쪽 ←', glyph: 'C', rotate: 180 },
        { id: 'up', label: '위쪽 ↑', glyph: 'C', rotate: 270 }
      ]
    },
    {
      type: 'hangul',
      prompt: '선명해진 목표 한글 글자 선택',
      options: [
        { id: 'ga', label: '가', glyph: '가', rotate: 0 },
        { id: 'na', label: '나', glyph: '나', rotate: 0 },
        { id: 'da', label: '다', glyph: '다', rotate: 0 },
        { id: 'ra', label: '라', glyph: '라', rotate: 0 }
      ]
    },
    {
      type: 'hangul2',
      prompt: '선명해진 목표 한글 글자 선택',
      options: [
        { id: 'ma', label: '마', glyph: '마', rotate: 0 },
        { id: 'ba', label: '바', glyph: '바', rotate: 0 },
        { id: 'sa', label: '사', glyph: '사', rotate: 0 },
        { id: 'ah', label: '아', glyph: '아', rotate: 0 }
      ]
    },
    {
      type: 'num',
      prompt: '선명해진 목표 숫자 선택',
      options: [
        { id: 'n3', label: '3', glyph: '3', rotate: 0 },
        { id: 'n5', label: '5', glyph: '5', rotate: 0 },
        { id: 'n8', label: '8', glyph: '8', rotate: 0 },
        { id: 'n9', label: '9', glyph: '9', rotate: 0 }
      ]
    }
  ];

  function renderCustomerAvatarSvg(customer, crooked = true, coatingId = 'clear') {
    const coat = COATINGS.find((c) => c.id === coatingId) || COATINGS[0];
    const tilt = crooked ? -9 : 0;
    const smile = crooked
      ? 'M26 45 Q32 42 38 45'
      : 'M25 43 Q32 49 39 43';
    return `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" fill="#EAF4F3"/>
        <path d="M10 64 C12 51 20 48 32 48 C44 48 52 51 54 64 Z" fill="${customer.shirt}"/>
        <circle cx="32" cy="31" r="16" fill="${customer.skin}"/>
        <path d="M16 28 C16 14 48 14 48 28 C44 21 20 21 16 28 Z" fill="${customer.hair}"/>
        <circle cx="25" cy="33" r="1.8" fill="#162A38"/>
        <circle cx="39" cy="33" r="1.8" fill="#162A38"/>
        <g transform="rotate(${tilt} 32 33)">
          <rect x="17.5" y="28" width="12.5" height="9.5" rx="3.5" fill="${coat.tint}" stroke="#162A38" stroke-width="2"/>
          <rect x="34" y="28" width="12.5" height="9.5" rx="3.5" fill="${coat.tint}" stroke="#162A38" stroke-width="2"/>
          <line x1="30" y1="32.5" x2="34" y2="32.5" stroke="#C97A16" stroke-width="2"/>
        </g>
        <path d="${smile}" fill="none" stroke="#162A38" stroke-width="1.8" stroke-linecap="round"/>
      </svg>
    `;
  }

  function formatDiopter(val) {
    const num = Number(val);
    const sign = num > 0 ? '+' : '';
    return `${sign}${num.toFixed(2)} D`;
  }

  global.OpticianData = {
    COATINGS,
    FRAMES,
    CUSTOMERS,
    STEP_META,
    STAGES,
    EXAM_POOLS,
    renderCustomerAvatarSvg,
    formatDiopter
  };
})(window);
