/* 동네 우체국: localStorage 기록 저장소 */

window.POST_STORAGE = (() => {
  const STORAGE_KEY = 'post_office_master_v1';

  const DEFAULT_STATE = {
    unlockedStage: 1,
    stageStars: {},        // { "1": 3, "2": 2, ... }
    stageBestScores: {},   // { "1": 2450, ... }
    endlessBestScore: 0,
    endlessMaxStreak: 0,
    endlessBestProcessed: 0,
    totalProcessed: 0,
    totalPerfect: 0,
    bestStreakOverall: 0,
    playerName: '동네 에이스',
    muted: false
  };

  function cloneDefaults() {
    return {
      ...DEFAULT_STATE,
      stageStars: {},
      stageBestScores: {}
    };
  }

  function load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaults();
      const parsed = JSON.parse(raw);
      return {
        ...cloneDefaults(),
        ...parsed,
        stageStars: { ...(parsed.stageStars || {}) },
        stageBestScores: { ...(parsed.stageBestScores || {}) }
      };
    } catch {
      return cloneDefaults();
    }
  }

  function save(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }

  function getTotalStars(state) {
    return Object.values(state.stageStars || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);
  }

  function getClearedStagesCount(state) {
    return Object.values(state.stageStars || {}).filter(v => Number(v) > 0).length;
  }

  function recordStageClear(stageId, stars, score, processed, maxStreak) {
    const state = load();
    const key = String(stageId);
    const prevStars = Number(state.stageStars[key] || 0);
    const prevScore = Number(state.stageBestScores[key] || 0);

    state.stageStars[key] = Math.max(prevStars, stars);
    state.stageBestScores[key] = Math.max(prevScore, score);
    if (stageId >= state.unlockedStage && stageId < 10) {
      state.unlockedStage = stageId + 1;
    }
    state.totalProcessed += processed;
    state.totalPerfect += processed;
    state.bestStreakOverall = Math.max(state.bestStreakOverall, maxStreak);
    save(state);
    return state;
  }

  function recordEndlessRun(score, maxStreak, processed) {
    const state = load();
    state.endlessBestScore = Math.max(state.endlessBestScore, score);
    state.endlessMaxStreak = Math.max(state.endlessMaxStreak, maxStreak);
    state.endlessBestProcessed = Math.max(state.endlessBestProcessed, processed);
    state.totalProcessed += processed;
    state.totalPerfect += processed;
    state.bestStreakOverall = Math.max(state.bestStreakOverall, maxStreak);
    save(state);
    return state;
  }

  function setMuted(muted) {
    const state = load();
    state.muted = !!muted;
    save(state);
    return state;
  }

  function setPlayerName(name) {
    const state = load();
    const clean = String(name || '').trim().slice(0, 12);
    state.playerName = clean || '동네 에이스';
    save(state);
    return state;
  }

  function resetAll() {
    const fresh = cloneDefaults();
    save(fresh);
    return fresh;
  }

  return {
    STORAGE_KEY,
    load,
    save,
    getTotalStars,
    getClearedStagesCount,
    recordStageClear,
    recordEndlessRun,
    setMuted,
    setPlayerName,
    resetAll
  };
})();
