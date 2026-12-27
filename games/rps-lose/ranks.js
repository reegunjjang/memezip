/* Ranks, brain archetypes, and safe localStorage record keeper */
(function (global) {
  'use strict';

  const STORE_KEY = 'rps_lose_best_v1';

  const TIERS = [
    {
      grade: 'S+',
      minScore: 9500,
      title: '청개구리 대마왕',
      stamp: '전설',
      accent: '#FF3B4E',
      comment: '뇌와 손가락이 따로 진화했습니다. 일부러 지라면 우주 끝까지 질 실력!'
    },
    {
      grade: 'S',
      minScore: 6800,
      title: '역발상 마스터',
      stamp: '최우수',
      accent: '#1D6BFF',
      comment: '0.8초가 여유로워 보이네요. 가위바위보 심리전 고인물 인정합니다.'
    },
    {
      grade: 'A',
      minScore: 4500,
      title: '청개구리 우등생',
      stamp: '우수',
      accent: '#159957',
      comment: '이겨라·져라·비겨라 전환이 깔끔해요! 피버 한 번만 더 터뜨리면 S급.'
    },
    {
      grade: 'B',
      minScore: 2600,
      title: '흔들리는 반사신경',
      stamp: '양호',
      accent: '#D98B00',
      comment: '머리로는 지라고 했는데 손이 가끔 자존심을 세우는 중입니다.'
    },
    {
      grade: 'C',
      minScore: 1200,
      title: '정직한 바위손',
      stamp: '혼란',
      accent: '#6C5CE7',
      comment: '반사적으로 이기려다 뇌정지 온 순간이 눈에 선하네요. 한 판 더!'
    },
    {
      grade: 'D',
      minScore: 0,
      title: '뇌정지 올챙이',
      stamp: '재도전',
      accent: '#4F5D54',
      comment: '괜찮아요! 첫 판은 다들 ‘져라’ 보고 신나게 이겨 버립니다.'
    }
  ];

  function evaluateRun(stats) {
    const tier = TIERS.find((t) => stats.score >= t.minScore) || TIERS[TIERS.length - 1];
    const totalAttempts = stats.correct + stats.wrong + stats.timeout;
    const accuracy = totalAttempts > 0 ? Math.round((stats.correct / totalAttempts) * 100) : 0;

    const rules = stats.rules;
    const ruleRate = (key) => {
      const r = rules[key];
      const tot = r.total;
      return tot > 0 ? Math.round((r.correct / tot) * 100) : 0;
    };
    const ruleAvgMs = (key) => {
      const r = rules[key];
      return r.correct > 0 ? Math.round(r.sumMs / r.correct) : null;
    };

    const winRate = ruleRate('win');
    const loseRate = ruleRate('lose');
    const drawRate = ruleRate('draw');

    let archetype = '균형 잡힌 전략가';
    if (stats.correct === 0) {
      archetype = '규칙 탐색 중';
    } else if (stats.avgMs && stats.avgMs <= 420 && accuracy >= 80) {
      archetype = '빛의 손가락';
    } else if (loseRate >= winRate + 12 && loseRate >= drawRate + 10) {
      archetype = '타고난 청개구리';
    } else if (winRate >= loseRate + 15) {
      archetype = '승부욕 과잉형';
    } else if (drawRate >= winRate + 10 && drawRate >= loseRate + 10) {
      archetype = '평화주의 거울손';
    } else if (stats.maxCombo >= 20) {
      archetype = '피버 폭주 기관차';
    } else if (stats.timeout > stats.wrong + 2) {
      archetype = '신중한 고민가';
    } else if (stats.wrong >= 8) {
      archetype = '손 먼저 뇌 나중형';
    }

    // Sub-scores (0-100) for the PNG scorecard radar/bar section
    const speedScore = stats.avgMs
      ? Math.max(15, Math.min(100, Math.round(((900 - stats.avgMs) / 560) * 100)))
      : 10;
    const reverseScore = Math.max(10, Math.min(100, loseRate));
    const composureScore = Math.max(10, Math.min(100, accuracy));
    const focusScore = Math.max(10, Math.min(100, Math.round(Math.min(100, (stats.maxCombo / 28) * 100))));

    // Custom dynamic quip
    let customComment = tier.comment;
    if (winRate >= 85 && loseRate <= 55 && rules.lose.total >= 4) {
      customComment = '이기기는 귀신인데 일부러 지려니 뇌가 계속 거부하네요!';
    } else if (loseRate >= 90 && rules.lose.total >= 6 && stats.maxCombo >= 12) {
      customComment = '청개구리 본능 100%! 반대로 내는 쪽이 오히려 더 빠른 뇌지컬.';
    } else if (stats.fastestMs && stats.fastestMs <= 260) {
      customComment = `최단 ${stats.fastestMs}ms! 이건 눈으로 본 게 아니라 예지력 수준입니다.`;
    }

    return {
      tier,
      accuracy,
      totalAttempts,
      archetype,
      comment: customComment,
      rates: { win: winRate, lose: loseRate, draw: drawRate },
      avgMsByRule: {
        win: ruleAvgMs('win'),
        lose: ruleAvgMs('lose'),
        draw: ruleAvgMs('draw')
      },
      metrics: [
        { label: '순발력', value: speedScore, color: '#1D6BFF' },
        { label: '역발상', value: reverseScore, color: '#FF3B4E' },
        { label: '평정심', value: composureScore, color: '#159957' },
        { label: '집중력', value: focusScore, color: '#E09A00' }
      ]
    };
  }

  function loadBest() {
    const fallback = {
      bestScore: 0,
      bestCombo: 0,
      fastestMs: null,
      bestGrade: '-',
      playCount: 0
    };
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        bestScore: Number(parsed.bestScore) || 0,
        bestCombo: Number(parsed.bestCombo) || 0,
        fastestMs: parsed.fastestMs ? Number(parsed.fastestMs) : null,
        bestGrade: typeof parsed.bestGrade === 'string' ? parsed.bestGrade : '-',
        playCount: Number(parsed.playCount) || 0
      };
    } catch (_) {
      return fallback;
    }
  }

  function saveRun(stats, evaluation) {
    const prev = loadBest();
    const isNewBest = stats.score > prev.bestScore;
    const next = {
      bestScore: Math.max(prev.bestScore, stats.score),
      bestCombo: Math.max(prev.bestCombo, stats.maxCombo),
      fastestMs:
        stats.fastestMs !== null && (prev.fastestMs === null || stats.fastestMs < prev.fastestMs)
          ? stats.fastestMs
          : prev.fastestMs,
      bestGrade: isNewBest ? evaluation.tier.grade : prev.bestGrade,
      playCount: prev.playCount + 1
    };
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(next));
    } catch (_) {}
    return { prev, next, isNewBest };
  }

  global.RpsRanks = {
    TIERS,
    evaluateRun,
    loadBest,
    saveRun
  };
})(window);
