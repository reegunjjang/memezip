// storage.js — localStorage persistence for 동네 철물점
(() => {
  const STORAGE_KEY = 'hw_store_master_v1';

  const DEFAULT_STATE = {
    unlockedStage: 1,
    stageStars: {},      // { "1": 3, "2": 2, ... }
    stageBestScores: {}, // { "1": 4200, ... }
    endlessBestScore: 0,
    endlessMaxStreak: 0,
    totalRepairs: 0,
    perfectRepairs: 0,
    muted: false,
    shopName: '우리동네 만능 철물점',
    mechanicsCleared: {
      key: 0,
      screw: 0,
      pipe: 0,
      wire: 0
    }
  };

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_STATE),
        ...parsed,
        stageStars: { ...(parsed.stageStars || {}) },
        stageBestScores: { ...(parsed.stageBestScores || {}) },
        mechanicsCleared: {
          ...DEFAULT_STATE.mechanicsCleared,
          ...(parsed.mechanicsCleared || {})
        }
      };
    } catch (_) {
      return structuredClone(DEFAULT_STATE);
    }
  }

  function save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (_) {
      return false;
    }
  }

  function getTotalStars(state) {
    return Object.values(state.stageStars || {}).reduce((acc, s) => acc + (Number(s) || 0), 0);
  }

  function getClearedStagesCount(state) {
    return Object.values(state.stageStars || {}).filter((s) => Number(s) > 0).length;
  }

  function getMasterRank(state) {
    const stars = getTotalStars(state);
    const endless = state.endlessBestScore || 0;
    const total = state.totalRepairs || 0;
    if (stars >= 26 || endless >= 15000) {
      return { title: '동네 만능 수리 장인', grade: 'S', badge: '전설의 손기술' };
    }
    if (stars >= 18 || endless >= 9000) {
      return { title: '골목 철물 마스터', grade: 'A', badge: '특급 기술자' };
    }
    if (stars >= 10 || endless >= 4500 || total >= 20) {
      return { title: '믿음직한 수리 반장', grade: 'B', badge: '숙련 사장님' };
    }
    if (stars >= 3 || total >= 5) {
      return { title: '동네 열쇠·공구 기사', grade: 'C', badge: '단골 인기점' };
    }
    return { title: '신입 철물점 사장님', grade: 'D', badge: '개업 첫날' };
  }

  function reset() {
    const fresh = structuredClone(DEFAULT_STATE);
    save(fresh);
    return fresh;
  }

  window.HWStorage = {
    STORAGE_KEY,
    DEFAULT_STATE,
    load,
    save,
    reset,
    getTotalStars,
    getClearedStagesCount,
    getMasterRank
  };
})();
