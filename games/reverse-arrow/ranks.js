/* =====================================================================
   ranks.js — Arrow Transformation Rules, Brain Balance & Tier Grading
   ===================================================================== */
(function (global) {
  'use strict';

  const DIRS = ['up', 'right', 'down', 'left'];

  const DIR_META = {
    up:    { label: '위',     glyph: '↑', deg: 0 },
    right: { label: '오른쪽', glyph: '→', deg: 90 },
    down:  { label: '아래',   glyph: '↓', deg: 180 },
    left:  { label: '왼쪽',   glyph: '←', deg: 270 }
  };

  const RULE_META = {
    blue: {
      key: 'blue',
      name: '파랑',
      shortRule: '그대로',
      badgeText: '그대로!',
      symbol: '=',
      basePoints: 100,
      color: '#1F6BFF',
      soft: '#E8F0FF',
      dark: '#1046B8',
      textOnFill: '#FFFFFF',
      transform: (dir) => dir
    },
    red: {
      key: 'red',
      name: '빨강',
      shortRule: '반대로',
      badgeText: '정반대!',
      symbol: '⇄',
      basePoints: 140,
      color: '#FF3B4E',
      soft: '#FFE9EC',
      dark: '#C2182B',
      textOnFill: '#FFFFFF',
      transform: (dir) => DIRS[(DIRS.indexOf(dir) + 2) % 4]
    },
    yellow: {
      key: 'yellow',
      name: '노랑',
      shortRule: '시계90°',
      badgeText: '시계 90°!',
      symbol: '↻',
      basePoints: 180,
      color: '#FFD43B',
      soft: '#FFF7D6',
      dark: '#8F6500',
      textOnFill: '#151828',
      transform: (dir) => DIRS[(DIRS.indexOf(dir) + 1) % 4]
    }
  };

  const TIERS = [
    { min: 9500, grade: 'S+', title: '전두엽 오버클럭',   stamp: '전설 인정', comment: '뇌가 수랭 쿨러 달고 돌아가는 반사신경의 끝판왕입니다.' },
    { min: 7000, grade: 'S',  title: '청기백기 교주',     stamp: '상위 고수', comment: '이쯤 되면 빨강·노랑 화살표가 먼저 눈치 보기 시작합니다.' },
    { min: 5000, grade: 'A',  title: '반사신경 고인물',   stamp: '합격 우수', comment: '노란색 시계 90도까지 찰나에 처리하는 탄탄한 두뇌!' },
    { min: 3400, grade: 'B',  title: '뇌정지 내성 보유',  stamp: '통과!',     comment: '중간에 한 번씩 멈칫해도 콤보 복구 속도가 꽤 매섭습니다.' },
    { min: 2100, grade: 'C',  title: '청기 들다 백기 듦', stamp: '분발 요망', comment: '머리로는 완벽히 이해했는데 손가락이 자유의지를 발동했습니다.' },
    { min: 1100, grade: 'D',  title: '손가락 독립 선언',  stamp: '재도전 각', comment: '좌뇌와 우뇌가 아직 회의실 예약도 못 잡은 상태입니다.' },
    { min: 400,  grade: 'E',  title: '뇌 와이파이 1칸',   stamp: '로딩 중',   comment: '노란 화살표가 뜰 때마다 영혼이 시계방향으로 회전했습니다.' },
    { min: 0,    grade: 'F',  title: '화살표에게 완패',   stamp: '재시험',    comment: '첫 판은 원래 손가락 푸는 겁니다. 지금 바로 2배 갱신 가능!' }
  ];

  function getExpectedDir(color, dir) {
    return RULE_META[color].transform(dir);
  }

  function getMultiplier(combo) {
    return Math.min(3.0, Math.round((1 + Math.floor(combo / 5) * 0.2) * 10) / 10);
  }

  function getPhase(elapsedSec) {
    if (elapsedSec < 12) {
      return {
        id: 1,
        label: '워밍업',
        weights: { blue: 0.54, red: 0.34, yellow: 0.12 },
        compactBadge: false
      };
    }
    if (elapsedSec < 28) {
      return {
        id: 2,
        label: '시동 걸림',
        weights: { blue: 0.34, red: 0.38, yellow: 0.28 },
        compactBadge: false
      };
    }
    if (elapsedSec < 45) {
      return {
        id: 3,
        label: '뇌정지 구간',
        weights: { blue: 0.24, red: 0.38, yellow: 0.38 },
        compactBadge: true
      };
    }
    return {
      id: 4,
      label: '라스트 스퍼트',
      weights: { blue: 0.18, red: 0.41, yellow: 0.41 },
      compactBadge: true
    };
  }

  function computeReport(stats) {
    const { score, maxCombo, byColor, responseTimes, totalCorrect, totalAttempts } = stats;
    const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
    const avgMs = responseTimes.length > 0
      ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
      : 0;

    const colorSummary = {};
    ['blue', 'red', 'yellow'].forEach((c) => {
      const s = byColor[c];
      const acc = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
      const ms = s.times.length > 0
        ? Math.round(s.times.reduce((a, b) => a + b, 0) / s.times.length)
        : 0;
      colorSummary[c] = { correct: s.correct, total: s.total, accuracy: acc, avgMs: ms };
    });

    // Playful Left Brain (logical transform: Red + Yellow) vs Right Brain (intuitive reflex: Blue + speed)
    const speedFactor = avgMs > 0 ? Math.max(0.25, Math.min(1.0, (1400 - avgMs) / 950)) : 0.3;
    const redScore = colorSummary.red.total > 0 ? (colorSummary.red.accuracy / 100) : 0.4;
    const yellowScore = colorSummary.yellow.total > 0 ? (colorSummary.yellow.accuracy / 100) : 0.4;
    const blueScore = colorSummary.blue.total > 0 ? (colorSummary.blue.accuracy / 100) : 0.4;

    const leftRaw = (redScore * 0.48 + yellowScore * 0.52) * (0.72 + 0.28 * speedFactor) + 0.15;
    const rightRaw = (blueScore * 0.55 + speedFactor * 0.45) + 0.15;
    const leftPct = Math.max(22, Math.min(78, Math.round((leftRaw / (leftRaw + rightRaw)) * 100)));
    const rightPct = 100 - leftPct;

    let brainType = '황금 균형 뇌';
    let brainNote = '직관과 변환 능력이 놀랍도록 고르게 작동합니다.';
    if (leftPct >= 58) {
      brainType = '좌뇌 풀가동형';
      brainNote = '빨강·노랑 규칙 변환에 유독 강한 냉철한 논리파!';
    } else if (rightPct >= 58) {
      brainType = '우뇌 직관 폭발형';
      brainNote = '눈으로 본 대로 순식간에 반응하는 스피드형!';
    }

    const tier = TIERS.find((t) => score >= t.min) || TIERS[TIERS.length - 1];

    // Pick sharpest tailored tip
    let weaknessLine = tier.comment;
    const playedColors = ['blue', 'red', 'yellow'].filter((c) => colorSummary[c].total >= 2);
    if (playedColors.length >= 2) {
      playedColors.sort((a, b) => colorSummary[a].accuracy - colorSummary[b].accuracy);
      const weakest = playedColors[0];
      if (colorSummary[weakest].accuracy <= 68) {
        if (weakest === 'yellow') {
          weaknessLine = '노란 화살표(시계 90°)만 뜨면 손목이 같이 돌아가는 타입입니다.';
        } else if (weakest === 'red') {
          weaknessLine = '빨간 화살표(반대로) 앞에서 손가락이 자꾸 솔직해집니다.';
        } else {
          weaknessLine = '반대로 누르려다 정작 파란 화살표까지 뒤집어버린 고난도 실수!';
        }
      } else if (avgMs > 0 && avgMs <= 520 && accuracy >= 90) {
        weaknessLine = `평균 ${avgMs}ms · 정확도 ${accuracy}%! 사람 손가락 속도 맞는지 재검사 요망.`;
      }
    }

    return {
      score,
      maxCombo,
      accuracy,
      avgMs,
      totalCorrect,
      totalAttempts,
      colorSummary,
      leftPct,
      rightPct,
      brainType,
      brainNote,
      tier,
      weaknessLine
    };
  }

  global.ReverseArrowRules = {
    DIRS,
    DIR_META,
    RULE_META,
    TIERS,
    getExpectedDir,
    getMultiplier,
    getPhase,
    computeReport
  };
})(window);
