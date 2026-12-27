/* LocalStorage Auto-Save & Progression Manager */
window.CAMP_STORAGE = (function () {
  const KEY = 'k_camping_fire_save_v1';

  function defaultState() {
    return {
      unlockedStage: 1,
      stageStars: {},      // { "1": 3, "2": 2 }
      stageBestScore: {},  // { "1": 1450 }
      totalGolden: 0,
      totalBurnt: 0,
      endlessBestTime: 0,
      endlessBestScore: 0,
      playerName: '불멍 마스터',
      muted: false
    };
  }

  function load() {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed || {});
    } catch (_) {
      return defaultState();
    }
  }

  function save(state) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch (_) {
      // ignore quota / private mode errors safely
    }
  }

  function getTotalStars(state) {
    let sum = 0;
    for (let i = 1; i <= 10; i++) {
      sum += Number(state.stageStars[String(i)] || 0);
    }
    return sum;
  }

  function getClearedCount(state) {
    let count = 0;
    for (let i = 1; i <= 10; i++) {
      if (Number(state.stageStars[String(i)] || 0) > 0) count++;
    }
    return count;
  }

  function recordStageClear(stageId, stars, score, goldenCount, burntCount) {
    const state = load();
    const key = String(stageId);
    state.stageStars[key] = Math.max(Number(state.stageStars[key] || 0), stars);
    state.stageBestScore[key] = Math.max(Number(state.stageBestScore[key] || 0), Math.floor(score));
    if (stageId >= state.unlockedStage && stageId < 10) {
      state.unlockedStage = stageId + 1;
    }
    state.totalGolden += goldenCount;
    state.totalBurnt += burntCount;
    save(state);
    return state;
  }

  function recordEndless(timeSec, score, goldenCount, burntCount) {
    const state = load();
    state.endlessBestTime = Math.max(state.endlessBestTime, Math.floor(timeSec));
    state.endlessBestScore = Math.max(state.endlessBestScore, Math.floor(score));
    state.totalGolden += goldenCount;
    state.totalBurnt += burntCount;
    save(state);
    return state;
  }

  function setPlayerName(name) {
    const state = load();
    const cleaned = (name || '').trim().slice(0, 14) || '불멍 마스터';
    state.playerName = cleaned;
    save(state);
    return state;
  }

  function setMuted(muted) {
    const state = load();
    state.muted = Boolean(muted);
    save(state);
    return state;
  }

  return {
    load,
    save,
    getTotalStars,
    getClearedCount,
    recordStageClear,
    recordEndless,
    setPlayerName,
    setMuted
  };
})();
