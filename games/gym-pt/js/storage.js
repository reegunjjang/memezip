// K-헬스장 PT 지옥 — localStorage 자동 저장 & 3대 중량 집계

const STORAGE_KEY = 'k_gym_pt_save_v1';

const DEFAULT_SAVE = {
  unlockedStage: 1,
  stageStars: {},      // { "1": 3, "2": 2, ... }
  stageScores: {},     // { "1": 1450, ... }
  squatKg: 40,
  benchKg: 35,
  coreKg: 45,          // 턱걸이·런닝·플랭크 기반 데드/코어 환산
  endlessBestReps: 0,
  endlessBestScore: 0,
  totalReps: 0,
  totalPerfect: 0,
  totalAttempts: 0,
  nickname: '득근회원',
  muted: false
};

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...parsed,
      stageStars: { ...(parsed.stageStars || {}) },
      stageScores: { ...(parsed.stageScores || {}) }
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function persistSave(save) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore quota errors in private mode
  }
}

export function recordStageClear(save, stage, { stars, score, repsDone, perfectHits, totalHits }) {
  const key = String(stage.id);
  const prevStars = save.stageStars[key] || 0;
  save.stageStars[key] = Math.max(prevStars, stars);
  save.stageScores[key] = Math.max(save.stageScores[key] || 0, Math.round(score));

  if (stage.id < 10) {
    save.unlockedStage = Math.max(save.unlockedStage, stage.id + 1);
  } else {
    save.unlockedStage = 10;
  }

  save.totalReps += repsDone;
  save.totalPerfect += perfectHits;
  save.totalAttempts += totalHits;

  // 3대 측정 기록 갱신 (별 개수 보너스 포함)
  const starBonus = stars === 3 ? 15 : stars === 2 ? 8 : 0;
  if (stage.liftStat === 'squat') {
    save.squatKg = Math.max(save.squatKg, stage.weightKg + starBonus);
  } else if (stage.liftStat === 'bench') {
    save.benchKg = Math.max(save.benchKg, stage.weightKg + starBonus);
  } else if (stage.liftStat === 'core') {
    save.coreKg = Math.max(save.coreKg, stage.weightKg + starBonus);
  } else if (stage.liftStat === 'all') {
    // Final stage pushes toward 500+ total!
    save.squatKg = Math.max(save.squatKg, 180 + starBonus);
    save.benchKg = Math.max(save.benchKg, 135 + Math.round(starBonus * 0.7));
    save.coreKg = Math.max(save.coreKg, 185 + starBonus);
  }

  persistSave(save);
  return save;
}

export function recordEndlessRun(save, { repsDone, score, perfectHits, totalHits }) {
  save.endlessBestReps = Math.max(save.endlessBestReps, repsDone);
  save.endlessBestScore = Math.max(save.endlessBestScore, Math.round(score));
  save.totalReps += repsDone;
  save.totalPerfect += perfectHits;
  save.totalAttempts += totalHits;

  // 무한 모드에서도 고득점 시 3대 중량 보너스 반영
  const bonus = Math.min(35, Math.floor(repsDone / 6) * 5);
  if (bonus > 0) {
    save.squatKg = Math.max(save.squatKg, 60 + bonus * 4);
    save.benchKg = Math.max(save.benchKg, 50 + bonus * 3);
    save.coreKg = Math.max(save.coreKg, 65 + bonus * 4);
  }

  persistSave(save);
  return save;
}

export function getSummaryStats(save) {
  let totalStars = 0;
  let clearedCount = 0;
  for (let i = 1; i <= 10; i++) {
    const s = save.stageStars[String(i)] || 0;
    if (s > 0) {
      clearedCount++;
      totalStars += s;
    }
  }
  const totalBig3Kg = save.squatKg + save.benchKg + save.coreKg;
  const accuracy = save.totalAttempts > 0
    ? Math.round((save.totalPerfect / save.totalAttempts) * 100)
    : 0;
  return {
    totalStars,
    clearedCount,
    totalBig3Kg,
    accuracy
  };
}
