// K-헬스장 PT 지옥: 득근 타이밍 생존기 — 스테이지 & 대사 데이터 (100% 오리지널)

export const EXERCISES = {
  squat: {
    id: 'squat',
    name: '스쿼트',
    short: '스쿼트',
    controlType: 'timing',
    actionLabel: '타이밍 맞춰 밀기',
    hint: '게이지가 초록 구간에 올 때 터치 또는 스페이스바',
    badge: '타이밍',
    unit: '회',
    accent: '#c8ff2e'
  },
  bench: {
    id: 'bench',
    name: '벤치프레스',
    short: '벤치',
    controlType: 'timing',
    actionLabel: '타이밍 밀기 / 깔림 연타',
    hint: '초록 구간에 맞춰 밀기 · 바벨에 깔리면 빠르게 연타',
    badge: '타이밍+연타',
    unit: '회',
    accent: '#ff9f1c'
  },
  pullup: {
    id: 'pullup',
    name: '턱걸이',
    short: '턱걸이',
    controlType: 'mash',
    actionLabel: '빠르게 연타해서 당기기',
    hint: '연타로 턱을 철봉 위로 올린 뒤 잠깐 버티면 인정',
    badge: '연타',
    unit: '회',
    accent: '#38bdf8'
  },
  treadmill: {
    id: 'treadmill',
    name: '런닝머신',
    short: '런닝',
    controlType: 'rhythm',
    actionLabel: '발걸음 박자 맞춰 탭',
    hint: '원판 마커가 판정선에 닿을 때 리듬에 맞춰 탭',
    badge: '리듬',
    unit: '스텝',
    accent: '#f97316'
  },
  plank: {
    id: 'plank',
    name: '플랭크',
    short: '플랭크',
    controlType: 'balance',
    actionLabel: '꾹 눌러서 코어 유지',
    hint: '누르면 올라가고 떼면 내려갑니다 · 초록 구역을 사수하세요',
    badge: '홀드 밸런스',
    unit: '초',
    accent: '#a3e635'
  }
};

export const STAGES = [
  {
    id: 1,
    code: 'DAY 01',
    title: '체험 PT 첫날',
    subtitle: '빈 봉 스쿼트 맛보기',
    weightLabel: '60 kg',
    weightKg: 60,
    liftStat: 'squat',
    banner: '회원님, 다리만 구부리면 됩니다',
    oneMoreReps: 1,
    maxStamina: 100,
    segments: [
      {
        type: 'squat',
        target: 5,
        speed: 1.05,
        perfectWidth: 0.17,
        goodWidth: 0.34,
        variableTempo: false
      }
    ],
    star2Acc: 70,
    star3Acc: 86
  },
  {
    id: 2,
    code: 'DAY 02',
    title: '가슴의 날 입문',
    subtitle: '원판 1장 벤치프레스',
    weightLabel: '70 kg',
    weightKg: 70,
    liftStat: 'bench',
    banner: '안 도와줍니다! 혼자 미세요!',
    oneMoreReps: 1,
    maxStamina: 100,
    segments: [
      {
        type: 'bench',
        target: 5,
        speed: 1.18,
        perfectWidth: 0.16,
        goodWidth: 0.32,
        stallChance: 0.25,
        stallTaps: 6
      }
    ],
    star2Acc: 72,
    star3Acc: 86
  },
  {
    id: 3,
    code: 'DAY 03',
    title: '철봉 굴욕 탈출',
    subtitle: '맨몸 턱걸이 지옥',
    weightLabel: '맨몸 +0 kg',
    weightKg: 80,
    liftStat: 'core',
    banner: '턱 안 넘기면 0개 처리합니다!',
    oneMoreReps: 1,
    maxStamina: 100,
    segments: [
      {
        type: 'pullup',
        target: 4,
        gravity: 0.56,
        tapPower: 0.22,
        holdTime: 0.22
      }
    ],
    star2Acc: 70,
    star3Acc: 85
  },
  {
    id: 4,
    code: 'DAY 04',
    title: '유산소 공포',
    subtitle: '경사도 12% 런닝머신',
    weightLabel: '11.5 km/h',
    weightKg: 100,
    liftStat: 'core',
    banner: '속도 올립니다! 뒤로 날아가면 끝!',
    oneMoreReps: 2,
    maxStamina: 100,
    segments: [
      {
        type: 'treadmill',
        target: 12,
        bpm: 106,
        incline: 12,
        speedKmh: 11.5,
        perfectWindow: 0.11,
        goodWindow: 0.21
      }
    ],
    star2Acc: 72,
    star3Acc: 86
  },
  {
    id: 5,
    code: 'DAY 05',
    title: '1분이 1시간',
    subtitle: '원판 얹은 플랭크 버티기',
    weightLabel: '+10 kg 원판',
    weightKg: 120,
    liftStat: 'core',
    banner: '엉덩이 들지 마세요! 배에 힘!',
    oneMoreReps: 1,
    maxStamina: 100,
    segments: [
      {
        type: 'plank',
        target: 12,
        zoneSize: 0.28,
        driftSpeed: 0.72,
        gravity: 0.78,
        liftForce: 1.56,
        pokeInterval: 4.5
      }
    ],
    star2Acc: 72,
    star3Acc: 87
  },
  {
    id: 6,
    code: 'DAY 06',
    title: '하체 불태우기',
    subtitle: '중량 스쿼트 변속 템포',
    weightLabel: '140 kg',
    weightKg: 140,
    liftStat: 'squat',
    banner: '천천히 내려가세요! 반동 금지!',
    oneMoreReps: 2,
    maxStamina: 100,
    segments: [
      {
        type: 'squat',
        target: 6,
        speed: 1.38,
        perfectWidth: 0.145,
        goodWidth: 0.29,
        variableTempo: true
      }
    ],
    star2Acc: 74,
    star3Acc: 88
  },
  {
    id: 7,
    code: 'DAY 07',
    title: '깔림 주의보',
    subtitle: '고중량 벤치프레스 PR 도전',
    weightLabel: '120 kg',
    weightKg: 120,
    liftStat: 'bench',
    banner: '죽기 전에 밀면 PR입니다!',
    oneMoreReps: 2,
    maxStamina: 100,
    segments: [
      {
        type: 'bench',
        target: 6,
        speed: 1.42,
        perfectWidth: 0.14,
        goodWidth: 0.28,
        stallChance: 0.48,
        stallTaps: 8
      }
    ],
    star2Acc: 74,
    star3Acc: 88
  },
  {
    id: 8,
    code: 'DAY 08',
    title: '광배근 각성',
    subtitle: '중량 조끼 턱걸이 특훈',
    weightLabel: '중량 +15 kg',
    weightKg: 155,
    liftStat: 'core',
    banner: '팔 힘 말고 등 힘으로 당기세요!',
    oneMoreReps: 2,
    maxStamina: 100,
    segments: [
      {
        type: 'pullup',
        target: 5,
        gravity: 0.72,
        tapPower: 0.21,
        holdTime: 0.26
      }
    ],
    star2Acc: 74,
    star3Acc: 88
  },
  {
    id: 9,
    code: 'DAY 09',
    title: '지옥의 서킷',
    subtitle: '스쿼트 → 런닝 → 플랭크 3종 릴레이',
    weightLabel: '165 kg 서킷',
    weightKg: 165,
    liftStat: 'squat',
    banner: '쉬는 시간 없습니다! 바로 다음 기구!',
    oneMoreReps: 1,
    maxStamina: 100,
    segments: [
      {
        type: 'squat',
        target: 4,
        speed: 1.42,
        perfectWidth: 0.145,
        goodWidth: 0.29,
        variableTempo: true
      },
      {
        type: 'treadmill',
        target: 10,
        bpm: 124,
        incline: 15,
        speedKmh: 13.5,
        perfectWindow: 0.105,
        goodWindow: 0.20
      },
      {
        type: 'plank',
        target: 9,
        zoneSize: 0.25,
        driftSpeed: 0.94,
        gravity: 0.86,
        liftForce: 1.72,
        pokeInterval: 3.4
      }
    ],
    star2Acc: 74,
    star3Acc: 88
  },
  {
    id: 10,
    code: 'FINAL',
    title: '3대 500 최종 측정',
    subtitle: '호랑이 관장 5종 풀코스 심사',
    weightLabel: '총합 500 kg 도전',
    weightKg: 200,
    liftStat: 'all',
    banner: '오늘 통과하면 언더아머 허가합니다!',
    oneMoreReps: 1,
    maxStamina: 100,
    segments: [
      {
        type: 'squat',
        target: 3,
        speed: 1.5,
        perfectWidth: 0.14,
        goodWidth: 0.28,
        variableTempo: true
      },
      {
        type: 'bench',
        target: 3,
        speed: 1.5,
        perfectWidth: 0.14,
        goodWidth: 0.28,
        stallChance: 0.5,
        stallTaps: 8
      },
      {
        type: 'pullup',
        target: 3,
        gravity: 0.74,
        tapPower: 0.215,
        holdTime: 0.25
      },
      {
        type: 'treadmill',
        target: 8,
        bpm: 130,
        incline: 16,
        speedKmh: 14.2,
        perfectWindow: 0.10,
        goodWindow: 0.195
      },
      {
        type: 'plank',
        target: 8,
        zoneSize: 0.24,
        driftSpeed: 1.0,
        gravity: 0.88,
        liftForce: 1.76,
        pokeInterval: 3.0
      }
    ],
    star2Acc: 75,
    star3Acc: 89
  }
];

export const TRAINER_LINES = {
  start: [
    '자, 스트레칭 끝! 지금부터 진짜 1개입니다!',
    '회원님, 헬스장 등록비 아깝지 않게 갑니다!',
    '숨 참지 마세요! 코어 잡고 시작합니다!',
    '오늘 안 나오실 줄 알았는데 잘 오셨습니다!'
  ],
  perfect: [
    '오오!! 완벽한 가동범위! 근섬유가 찢어집니다!',
    '그렇지!! 오늘 프로틴 두 스쿱 허가합니다!',
    '좋아요!! 관절 각도 예술입니다!',
    '이 맛에 PT 하죠!! 멈추지 마세요!',
    '자극 미쳤습니다! 그대로 밀어올려요!'
  ],
  good: [
    '나쁘지 않아요! 근데 더 깊게 갈 수 있습니다!',
    '오케이 인정! 다음 개수는 더 정확하게!',
    '좋습니다! 호흡 내쉬면서 리듬 유지!',
    '반동 살짝 있었지만 봐드립니다!'
  ],
  miss: [
    '방금 건 반개입니다! 카운트 안 칩니다!',
    '근손실 비상!! 정신 차리세요 회원님!',
    '어딜 쉬려고요?! 지금 땀도 안 났습니다!',
    '무릎 흔들립니다! 자세 다시 잡으세요!'
  ],
  oneMore: [
    '끝난 줄 알았죠?! 하나만 더!! 진짜 마지막!!',
    '아직 힘 남았네요! 하나만 더 갑니다!!',
    '회원님 표정이 여유롭네? 하나만 더!!',
    '근성장은 마지막 한 개부터! 하나만 더!!'
  ],
  stall: [
    '바벨 깔립니다!! 빠르게 연타해서 밀어내요!!',
    '안 도와줍니다!! 혼자의 힘으로 탈출하세요!!'
  ],
  plankPoke: [
    '배 힘 풀렸습니다! 원판 하나 더 얹습니다!',
    '엉덩이 내려요! 거기서 버텨야 복근 나옵니다!'
  ],
  clear: [
    '크으!! 오늘 득근 도장 찍어드립니다!',
    '고생하셨습니다! 닭가슴살 챙겨 드세요!',
    '이 정도면 철근휘트니스 정회원 인정입니다!'
  ],
  fail: [
    '회원님, 기절하시면 안 됩니다! 물 마시고 재도전!',
    '오늘은 근손실 위기였습니다! 바로 다시 갑시다!',
    '포기하면 지방이 웃습니다! 즉시 재도전!'
  ]
};

export function pickLine(category) {
  const arr = TRAINER_LINES[category] || TRAINER_LINES.start;
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getEndlessSegment(roundIndex) {
  const order = ['squat', 'bench', 'pullup', 'treadmill', 'plank'];
  const type = order[roundIndex % order.length];
  const tier = Math.floor(roundIndex / order.length);
  const diff = Math.min(tier, 8);

  if (type === 'squat') {
    return {
      type: 'squat',
      target: 3 + Math.min(tier, 3),
      speed: 1.15 + diff * 0.11,
      perfectWidth: Math.max(0.11, 0.165 - diff * 0.008),
      goodWidth: Math.max(0.22, 0.32 - diff * 0.014),
      variableTempo: tier >= 1,
      weightKg: 80 + roundIndex * 12
    };
  }
  if (type === 'bench') {
    return {
      type: 'bench',
      target: 3 + Math.min(tier, 3),
      speed: 1.2 + diff * 0.11,
      perfectWidth: Math.max(0.11, 0.16 - diff * 0.008),
      goodWidth: Math.max(0.22, 0.31 - diff * 0.013),
      stallChance: Math.min(0.6, 0.25 + diff * 0.06),
      stallTaps: 6 + Math.min(diff, 4),
      weightKg: 70 + roundIndex * 10
    };
  }
  if (type === 'pullup') {
    return {
      type: 'pullup',
      target: 3 + Math.min(tier, 2),
      gravity: Math.min(0.84, 0.58 + diff * 0.045),
      tapPower: 0.22,
      holdTime: Math.min(0.28, 0.21 + diff * 0.012),
      weightKg: 80 + roundIndex * 8
    };
  }
  if (type === 'treadmill') {
    return {
      type: 'treadmill',
      target: 8 + Math.min(tier * 2, 6),
      bpm: Math.min(148, 108 + diff * 7),
      incline: Math.min(20, 10 + diff * 2),
      speedKmh: +(11 + diff * 0.8).toFixed(1),
      perfectWindow: Math.max(0.085, 0.112 - diff * 0.004),
      goodWindow: Math.max(0.17, 0.21 - diff * 0.006),
      weightKg: 90 + roundIndex * 8
    };
  }
  return {
    type: 'plank',
    target: 8 + Math.min(tier, 4),
    zoneSize: Math.max(0.20, 0.28 - diff * 0.012),
    driftSpeed: 0.74 + diff * 0.09,
    gravity: 0.78 + diff * 0.03,
    liftForce: 1.58 + diff * 0.06,
    pokeInterval: Math.max(2.4, 4.2 - diff * 0.25),
    weightKg: 95 + roundIndex * 9
  };
}

export function getGradeInfo(totalBig3Kg, clearedCount, totalStars) {
  if (totalBig3Kg >= 500 || (clearedCount >= 10 && totalStars >= 25)) {
    return {
      rank: 'S+',
      title: '관장님 인정 3대 500 괴물',
      stamp: '언더아머 허가',
      comment: '이제 철근휘트니스 열쇠를 맡겨도 됩니다. 근손실은 남의 이야기!',
      color: '#c8ff2e'
    };
  }
  if (totalBig3Kg >= 400 || clearedCount >= 8) {
    return {
      rank: 'S',
      title: '지하 헬스장 실세 헬창',
      stamp: '득근 최우수',
      comment: '원판 꽂는 소리부터 다릅니다. 마지막 하나만 더 하면 500입니다!',
      color: '#ff9f1c'
    };
  }
  if (totalBig3Kg >= 300 || clearedCount >= 5) {
    return {
      rank: 'A',
      title: '3대 300 돌파 중급자',
      stamp: '정회원 인증',
      comment: '이제 헬스장 거울을 당당하게 볼 자격이 있습니다. 단백질 챙기세요!',
      color: '#38bdf8'
    };
  }
  if (totalBig3Kg >= 180 || clearedCount >= 2) {
    return {
      rank: 'B',
      title: '땀냄새 배어가는 PT 수강생',
      stamp: '출석 양호',
      comment: '아직 하체 날에 도망치고 싶겠지만, 근육통은 성장의 증거입니다!',
      color: '#a3e635'
    };
  }
  return {
    rank: 'C',
    title: '체험 PT 첫날 헬린이',
    stamp: '기초 체력',
    comment: '괜찮습니다! 내일 침대에서 못 일어나도 정상입니다. 다시 오세요!',
    color: '#f4f2ec'
  };
}
