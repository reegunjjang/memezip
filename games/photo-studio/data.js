/* ============================================================
   동네 사진관: 게임 데이터 (손님 유형, Stage 1~10, 등급)
   실존 브랜드·상표·인물명 없음 (순수 창작 표현)
   ============================================================ */

window.PhotoData = (() => {
  const CUSTOMER_TYPES = {
    job: {
      id: 'job',
      label: '취업 증명',
      specLabel: '3×4cm 이력서',
      aspect: 3 / 4,
      bgColor: '#E5EEF7',
      bgLabel: '연하늘 배경',
      badgeClass: 'badge-teal',
      names: ['김취준', '박서류', '이합격', '정면접', '최신입', '윤인턴'],
      quotes: [
        '"서류 마감 10분 전이에요! 신뢰감 있게 찍어주세요!"',
        '"첫인상이 생명인데 잔머리랑 잡티 싹 정리 부탁해요!"',
        '"면접관이 바로 뽑고 싶어지게 밝고 따뜻하게요!"',
        '"넥타이 살짝 삐뚤어진 것 같죠? 3초 만에 살려주세요!"'
      ],
      reqs: ['자연스러운 미소', '3×4cm 반명함', '따뜻하고 화사한 톤'],
      targetBright: 12,
      targetWarmth: 10,
      isPet: false,
      outfitPool: ['suit_navy', 'suit_charcoal', 'blouse_cream'],
      defectPool: ['blemish', 'strayhair', 'darkcircle', 'collar'],
      neutralMouthRequired: false
    },
    passport: {
      id: 'passport',
      label: '여권 사진',
      specLabel: '3.5×4.5cm 여권규격',
      aspect: 3.5 / 4.5,
      bgColor: '#F7F8FA',
      bgLabel: '순백 배경',
      badgeClass: 'badge-crimson',
      names: ['강출국', '오비행', '한여행', '서공항', '임휴가', '조수속'],
      quotes: [
        '"심사 반려되면 큰일 나요! 여권 규격 칼같이 맞춰주세요!"',
        '"입 다물고 정면 맞죠? 배경은 완전 하얗게 부탁해요!"',
        '"머리끝부터 턱까지 규격 비율이 엄청 까다롭대요!"',
        '"안경 빛 반사 없애고 깔끔한 중립 톤으로 뽑아주세요!"'
      ],
      reqs: ['엄격 정면·무표정', '정수리~턱 정밀 규격', '중립 순백 톤'],
      targetBright: 14,
      targetWarmth: 0,
      isPet: false,
      outfitPool: ['knit_dark', 'shirt_navy', 'jacket_slate'],
      defectPool: ['blemish', 'strayhair', 'glare', 'darkcircle'],
      neutralMouthRequired: true
    },
    idcard: {
      id: 'idcard',
      label: '민증 갱신',
      specLabel: '3.5×4.5cm 주민증',
      aspect: 3.5 / 4.5,
      bgColor: '#EEF2F6',
      bgLabel: '밝은 회백 배경',
      badgeClass: 'badge-amber',
      names: ['송민증', '권갱신', '배동네', '유신분', '문지갑', '신스무'],
      quotes: [
        '"앞으로 10년 쓸 민증이에요! 다크서클만 제발 지워주세요!"',
        '"어제 야근해서 퀭한데 사람답게 복구 가능하죠?"',
        '"귀랑 눈썹 잘 보이게, 뽀샤시하지만 자연스럽게!"',
        '"지갑 열 때마다 뿌듯한 인생 민증 부탁드립니다!"'
      ],
      reqs: ['정면 응시', '다크서클·번들거림 보정', '깨끗한 자연 톤'],
      targetBright: 10,
      targetWarmth: 4,
      isPet: false,
      outfitPool: ['shirt_blue', 'knit_dark', 'blouse_cream', 'suit_charcoal'],
      defectPool: ['darkcircle', 'blemish', 'glare', 'strayhair'],
      neutralMouthRequired: false
    },
    student: {
      id: 'student',
      label: '학생증',
      specLabel: '3×4cm 학생증',
      aspect: 3 / 4,
      bgColor: '#EAF3FB',
      bgLabel: '스카이 배경',
      badgeClass: 'badge-teal',
      names: ['장새내', '황개강', '안교복', '전학번', '노청춘', '구동아'],
      quotes: [
        '"앞머리 잔머리 자꾸 삐져나와요! 찰떡같이 정리해 주세요!"',
        '"눈 자꾸 깜빡이는데 잘 잡아주실 수 있죠?"',
        '"친구들한테 자랑할 수 있게 생기발랄한 색감으로요!"',
        '"이마 트러블 하나만 지우면 완벽할 것 같아요!"'
      ],
      reqs: ['빠른 깜빡임 주의', '잔머리·트러블 정리', '생기 있는 밝은 톤'],
      targetBright: 15,
      targetWarmth: 12,
      isPet: false,
      outfitPool: ['uniform_navy', 'hoodie_sage', 'hoodie_coral'],
      defectPool: ['blemish', 'strayhair', 'collar', 'darkcircle'],
      neutralMouthRequired: false
    },
    pet: {
      id: 'pet',
      label: '반려동물',
      specLabel: '1:1 멍냥 증명',
      aspect: 0.92,
      bgColor: '#FBF1DF',
      bgLabel: '크림 스튜디오 배경',
      badgeClass: 'badge-amber',
      names: ['멍뭉이 복실이', '치즈냥 몽이', '시바 콩이', '턱시도냥 까미', '푸들 보리', '삼색냥 별이'],
      quotes: [
        '"간식 흔들 때 딱 1초 정면 봐요! 그때 찰칵 눌러주세요!"',
        '"귀가 쫑긋 서고 정면 쳐다볼 때가 인생샷 타이밍!"',
        '"털 날림이랑 눈곱만 살짝 정리해 주시면 완벽해요!"',
        '"우리 애기 털 색감이 따뜻하고 포근하게 나오게 해주세요!"'
      ],
      reqs: ['고개 기웃거림 포착', '정방형 중앙 크롭', '포근한 웜 톤'],
      targetBright: 10,
      targetWarmth: 18,
      isPet: true,
      petPool: ['shiba', 'poodle', 'cheese_cat', 'tux_cat'],
      defectPool: ['petfur', 'peteye', 'collar'],
      neutralMouthRequired: false
    },
    rush: {
      id: 'rush',
      label: '급행 VIP',
      specLabel: '3.5×4.5cm 긴급여권',
      aspect: 3.5 / 4.5,
      bgColor: '#F8F9FB',
      bgLabel: '긴급 여권 순백',
      badgeClass: 'badge-crimson',
      names: ['차급행', '탁공항', '표탑승', '도마감', '곽출장'],
      quotes: [
        '"비행기 보딩 40분 전!! 3초 컷으로 완벽하게 뽑아주세요!!"',
        '"땀 닦느라 머리가 엉망인데 보정이랑 규격 둘 다 부탁해요!"',
        '"추가 팁 드릴게요! 정면 찰칵·규격 칼각으로 부탁합니다!"'
      ],
      reqs: ['초고속 깜빡임', '정밀 여권 규격', '고득점 VIP 보너스'],
      targetBright: 14,
      targetWarmth: -2,
      isPet: false,
      outfitPool: ['suit_navy', 'jacket_slate', 'shirt_navy'],
      defectPool: ['blemish', 'strayhair', 'glare', 'darkcircle', 'collar'],
      neutralMouthRequired: true,
      bonusMultiplier: 1.25
    }
  };

  const STAGES = [
    {
      id: 1,
      title: '개업 첫날, 반명함 워밍업',
      subtitle: '동네 사진관 첫 손님! 차분히 4단계 흐름을 익혀보세요.',
      customers: 3,
      timeLimit: 80,
      types: ['job', 'student'],
      blinkRate: 0.24,
      swaySpeed: 0.9,
      swayAmp: 7,
      cropTol: 1.0,
      defectCount: [2, 2],
      toneTol: 13,
      stars: [2100, 2750, 3250]
    },
    {
      id: 2,
      title: '월요일 아침 취업 시즌',
      subtitle: '이력서 마감 러시! 넥타이와 잔머리까지 깔끔하게!',
      customers: 4,
      timeLimit: 92,
      types: ['job', 'job', 'idcard'],
      blinkRate: 0.28,
      swaySpeed: 1.05,
      swayAmp: 8.5,
      cropTol: 0.94,
      defectCount: [2, 3],
      toneTol: 12,
      stars: [2900, 3750, 4400]
    },
    {
      id: 3,
      title: '출국 전 여권 규격 대란',
      subtitle: '여권 사진은 정수리~턱 규격과 중립 순백 톤이 생명!',
      customers: 4,
      timeLimit: 92,
      types: ['passport', 'passport', 'idcard'],
      blinkRate: 0.30,
      swaySpeed: 1.15,
      swayAmp: 9.5,
      cropTol: 0.86,
      defectCount: [3, 3],
      toneTol: 10.5,
      stars: [3000, 3850, 4550]
    },
    {
      id: 4,
      title: '신학기 학생증 단체 예약',
      subtitle: '눈 깜빡임이 빠른 학생 손님들! 타이밍을 놓치지 마세요.',
      customers: 5,
      timeLimit: 105,
      types: ['student', 'student', 'job'],
      blinkRate: 0.36,
      swaySpeed: 1.3,
      swayAmp: 10.5,
      cropTol: 0.88,
      defectCount: [3, 3],
      toneTol: 10.5,
      stars: [3800, 4900, 5800]
    },
    {
      id: 5,
      title: '우리 집 멍냥이 증명사진 날',
      subtitle: '고개를 갸우뚱하는 반려동물 손님! 정면 응시 1초를 잡으세요.',
      customers: 5,
      timeLimit: 108,
      types: ['pet', 'pet', 'student', 'pet'],
      blinkRate: 0.34,
      swaySpeed: 1.45,
      swayAmp: 12.5,
      cropTol: 0.88,
      defectCount: [3, 4],
      toneTol: 10,
      stars: [3900, 5050, 6000]
    },
    {
      id: 6,
      title: '동사무소 민증 갱신 러시',
      subtitle: '다크서클·안경 반사광 풀보정! 10년 쓸 민증을 살려주세요.',
      customers: 5,
      timeLimit: 102,
      types: ['idcard', 'idcard', 'passport'],
      blinkRate: 0.37,
      swaySpeed: 1.4,
      swayAmp: 11,
      cropTol: 0.82,
      defectCount: [3, 4],
      toneTol: 9.5,
      stars: [4000, 5200, 6150]
    },
    {
      id: 7,
      title: '점심시간 직장인 3초 컷',
      subtitle: '점심시간 끝나기 전에 초고속 촬영·보정·인화!',
      customers: 6,
      timeLimit: 112,
      types: ['job', 'idcard', 'passport'],
      blinkRate: 0.40,
      swaySpeed: 1.55,
      swayAmp: 11.5,
      cropTol: 0.80,
      defectCount: [3, 4],
      toneTol: 9,
      stars: [4900, 6350, 7500]
    },
    {
      id: 8,
      title: '주말 가족·반려동물 풀부킹',
      subtitle: '모든 유형 손님이 몰려옵니다! 규격과 색감을 빠르게 전환하세요.',
      customers: 6,
      timeLimit: 115,
      types: ['pet', 'job', 'passport', 'student', 'idcard'],
      blinkRate: 0.42,
      swaySpeed: 1.65,
      swayAmp: 13,
      cropTol: 0.78,
      defectCount: [4, 4],
      toneTol: 8.5,
      stars: [5100, 6550, 7750]
    },
    {
      id: 9,
      title: '연휴 직전 공항 급행 폭주',
      subtitle: '출국 직전 VIP 손님 등장! 칼규격과 빠른 손놀림이 필수입니다.',
      customers: 7,
      timeLimit: 122,
      types: ['rush', 'passport', 'rush', 'idcard'],
      blinkRate: 0.46,
      swaySpeed: 1.8,
      swayAmp: 13.5,
      cropTol: 0.75,
      defectCount: [4, 5],
      toneTol: 8,
      stars: [6400, 8100, 9600]
    },
    {
      id: 10,
      title: '동네 사진관 전설의 장인전',
      subtitle: '최종 시험! 모든 손님을 S등급 인생샷으로 만들어 전설이 되세요.',
      customers: 8,
      timeLimit: 132,
      types: ['rush', 'pet', 'passport', 'job', 'idcard', 'student'],
      blinkRate: 0.48,
      swaySpeed: 1.9,
      swayAmp: 14,
      cropTol: 0.72,
      defectCount: [4, 5],
      toneTol: 7.5,
      stars: [7500, 9600, 11400]
    }
  ];

  const RANKS = [
    { minStars: 0, minEndless: 0, title: '견습 셔터맨', comment: '셔터 감각이 깨어나고 있어요! 조금만 더 연습하면 금손 예약.' },
    { minStars: 4, minEndless: 3000, title: '반명함 루키', comment: '동네 학생증과 이력서 사진은 이미 믿고 맡기는 실력!' },
    { minStars: 10, minEndless: 7000, title: '포토샵 금손', comment: '잡티와 잔머리를 1초 만에 지우는 번개 같은 보정 감각!' },
    { minStars: 16, minEndless: 12000, title: '여권 규격 판독기', comment: '눈대중만으로도 3.5×4.5cm 여권 규격을 칼같이 맞추는 프로!' },
    { minStars: 23, minEndless: 18000, title: '인생샷 제조기', comment: '민증 갱신 손님도 웃으며 나가는 동네 소문난 줄 서는 사진관!' },
    { minStars: 28, minEndless: 26000, title: '전설의 동네 사진관 장인', comment: '셔터·규격·보정·색감 모두 경지에 오른 대한민국 대표 인생샷 마스터!' }
  ];

  function getRank(totalStars, endlessBestScore) {
    let best = RANKS[0];
    for (const r of RANKS) {
      if (totalStars >= r.minStars || endlessBestScore >= r.minEndless) {
        best = r;
      }
    }
    return best;
  }

  function getEndlessConfig(customerIndex) {
    const tier = Math.floor(customerIndex / 3);
    const pool = tier === 0
      ? ['job', 'student', 'idcard']
      : tier === 1
        ? ['job', 'passport', 'student', 'pet']
        : ['job', 'passport', 'idcard', 'student', 'pet', 'rush'];
    return {
      types: pool,
      blinkRate: Math.min(0.52, 0.25 + tier * 0.038),
      swaySpeed: Math.min(2.05, 0.95 + tier * 0.14),
      swayAmp: Math.min(15, 8 + tier * 1.0),
      cropTol: Math.max(0.70, 0.98 - tier * 0.035),
      defectCount: [Math.min(4, 2 + Math.floor(tier / 2)), Math.min(5, 3 + Math.floor(tier / 2))],
      toneTol: Math.max(7.2, 12.5 - tier * 0.7)
    };
  }

  return {
    CUSTOMER_TYPES,
    STAGES,
    RANKS,
    getRank,
    getEndlessConfig
  };
})();
