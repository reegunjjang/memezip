(function () {
  'use strict';
  const CA = (window.ClawArcade = window.ClawArcade || {});
  const SAVE_KEY = 'claw_arcade_save_v1';

  function defaultState() {
    return {
      unlockedStage: 1,
      stageStars: {},      // { "1": 3, "2": 2, ... }
      stageBestScore: {},  // { "1": 1200, ... }
      collection: {},      // { "bear_brown": 3, ... }
      totalGrabbed: 0,
      totalCoinsSpent: 0,
      totalShakes: 0,
      perfectGrips: 0,
      muted: false,
      lastStage: 1
    };
  }

  function load() {
    const base = defaultState();
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      return {
        unlockedStage: Math.max(1, Math.min(10, Number(parsed.unlockedStage) || 1)),
        stageStars: parsed.stageStars && typeof parsed.stageStars === 'object' ? parsed.stageStars : {},
        stageBestScore: parsed.stageBestScore && typeof parsed.stageBestScore === 'object' ? parsed.stageBestScore : {},
        collection: parsed.collection && typeof parsed.collection === 'object' ? parsed.collection : {},
        totalGrabbed: Number(parsed.totalGrabbed) || 0,
        totalCoinsSpent: Number(parsed.totalCoinsSpent) || 0,
        totalShakes: Number(parsed.totalShakes) || 0,
        perfectGrips: Number(parsed.perfectGrips) || 0,
        muted: Boolean(parsed.muted),
        lastStage: Math.max(1, Math.min(10, Number(parsed.lastStage) || 1))
      };
    } catch (_) {
      return base;
    }
  }

  function save(state) {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore quota / privacy mode errors gracefully
    }
  }

  function reset() {
    const fresh = defaultState();
    save(fresh);
    return fresh;
  }

  function getTotalStars(state) {
    let sum = 0;
    for (let i = 1; i <= 10; i++) {
      sum += Number(state.stageStars[String(i)] || 0);
    }
    return sum;
  }

  function getClearedStagesCount(state) {
    let count = 0;
    for (let i = 1; i <= 10; i++) {
      if ((state.stageStars[String(i)] || 0) > 0) count++;
    }
    return count;
  }

  function getUniquePrizeCount(state) {
    return Object.keys(state.collection || {}).filter((k) => (state.collection[k] || 0) > 0).length;
  }

  function getPlayerTitle(state) {
    const cleared = getClearedStagesCount(state);
    const stars = getTotalStars(state);
    const hasBoss = (state.collection && state.collection.golden_king_boss > 0);
    if (hasBoss && stars >= 27) return '전설의 문방구 뽑기 신';
    if (hasBoss) return '황금 왕피규어 정복자';
    if (cleared >= 8) return '동네 오락실 레전드';
    if (cleared >= 5) return '집게 장인 신의 손';
    if (cleared >= 3) return '500원 밀치기 고수';
    if (cleared >= 1) return '문방구 단골 도전자';
    return '초보 500원 순례자';
  }

  CA.Storage = {
    SAVE_KEY,
    load,
    save,
    reset,
    getTotalStars,
    getClearedStagesCount,
    getUniquePrizeCount,
    getPlayerTitle
  };
})();
