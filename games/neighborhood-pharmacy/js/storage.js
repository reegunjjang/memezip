/* =========================================================================
   storage.js — localStorage 자동 저장·불러오기 (캠페인·무한모드·설정)
   ========================================================================= */

window.PharmacyStorage = (() => {
  const STORAGE_KEY = 'dongne_pharmacy_master_v1';

  const DEFAULT_DATA = {
    unlockedStage: 1,
    stages: {}, // { [stageId]: { stars: 0..3, bestScore: number, bestAccuracy: number } }
    endlessBestScore: 0,
    endlessMaxStreak: 0,
    totalDispensed: 0,
    totalPerfect: 0,
    totalAttempts: 0,
    playerName: '김똑딱 약사',
    soundEnabled: true
  };

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  function load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaults();
      const parsed = JSON.parse(raw);
      return {
        ...cloneDefaults(),
        ...parsed,
        stages: { ...(parsed.stages || {}) }
      };
    } catch (_) {
      return cloneDefaults();
    }
  }

  function save(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (_) {
      return false;
    }
  }

  function recordStageClear(stageId, stars, score, accuracy) {
    const data = load();
    const prev = data.stages[stageId] || { stars: 0, bestScore: 0, bestAccuracy: 0 };
    const isNewRecord = score > prev.bestScore || stars > prev.stars;

    data.stages[stageId] = {
      stars: Math.max(prev.stars, stars),
      bestScore: Math.max(prev.bestScore, score),
      bestAccuracy: Math.max(prev.bestAccuracy, accuracy)
    };

    if (stars >= 1 && stageId >= data.unlockedStage && stageId < 10) {
      data.unlockedStage = stageId + 1;
    }

    save(data);
    return { data, isNewRecord };
  }

  function recordEndlessRun(score, maxStreak) {
    const data = load();
    const isNewRecord = score > data.endlessBestScore || maxStreak > data.endlessMaxStreak;
    data.endlessBestScore = Math.max(data.endlessBestScore, score);
    data.endlessMaxStreak = Math.max(data.endlessMaxStreak, maxStreak);
    save(data);
    return { data, isNewRecord };
  }

  function addDispenseStats(servedDelta, perfectDelta, attemptDelta) {
    const data = load();
    data.totalDispensed += servedDelta;
    data.totalPerfect += perfectDelta;
    data.totalAttempts += attemptDelta;
    save(data);
    return data;
  }

  function setSoundEnabled(enabled) {
    const data = load();
    data.soundEnabled = Boolean(enabled);
    save(data);
    return data;
  }

  function setPlayerName(name) {
    const data = load();
    const clean = (name || '').trim().slice(0, 14) || '김똑딱 약사';
    data.playerName = clean;
    save(data);
    return data;
  }

  function getSummary(data = load()) {
    let totalStars = 0;
    let clearedCount = 0;
    for (let i = 1; i <= 10; i++) {
      const st = data.stages[i];
      if (st && st.stars > 0) {
        totalStars += st.stars;
        clearedCount += 1;
      }
    }
    const overallAccuracy = data.totalAttempts > 0
      ? Math.round((data.totalDispensed / data.totalAttempts) * 100)
      : 100;

    return {
      totalStars,
      clearedCount,
      overallAccuracy,
      endlessBestScore: data.endlessBestScore,
      endlessMaxStreak: data.endlessMaxStreak,
      totalDispensed: data.totalDispensed,
      unlockedStage: data.unlockedStage,
      playerName: data.playerName
    };
  }

  return {
    STORAGE_KEY,
    load,
    save,
    recordStageClear,
    recordEndlessRun,
    addDispenseStats,
    setSoundEnabled,
    setPlayerName,
    getSummary
  };
})();
