/* LocalStorage persistence for crosswalk-sprint */
(function () {
  const KEY = 'memezip_crosswalk_sprint_v1';

  const DEFAULT_DATA = {
    bestStage: 0,
    bestStageSteps: 0,
    bestOneSecDist: 0,
    bestOneSecTps: 0,
    bestCombo: 0,
    totalSteps: 0,
    totalRuns: 0,
    totalCleared: 0,
    muted: false,
    mode: 'stage',
    recent: []
  };

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return Object.assign({}, DEFAULT_DATA);
      const parsed = JSON.parse(raw);
      return Object.assign({}, DEFAULT_DATA, parsed, {
        recent: Array.isArray(parsed.recent) ? parsed.recent.slice(0, 5) : []
      });
    } catch (e) {
      return Object.assign({}, DEFAULT_DATA);
    }
  }

  function save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      // Ignore quota / privacy mode errors
    }
  }

  function recordRun(summary) {
    const data = load();
    let isNewBest = false;

    data.totalRuns += 1;
    data.totalSteps += summary.steps || 0;
    data.totalCleared += summary.cleared || 0;

    if ((summary.maxCombo || 0) > data.bestCombo) {
      data.bestCombo = summary.maxCombo;
    }

    if (summary.mode === 'stage') {
      if (
        summary.cleared > data.bestStage ||
        (summary.cleared === data.bestStage && summary.steps > data.bestStageSteps)
      ) {
        data.bestStage = summary.cleared;
        data.bestStageSteps = summary.steps;
        isNewBest = summary.cleared > 0 || summary.steps > 0;
      }
    } else {
      const dist = Number(summary.distance || 0);
      if (dist > data.bestOneSecDist) {
        data.bestOneSecDist = dist;
        data.bestOneSecTps = Number(summary.peakTps || 0);
        isNewBest = dist > 0;
      }
    }

    data.recent.unshift({
      mode: summary.mode,
      score: summary.mode === 'stage' ? summary.cleared : Number(summary.distance || 0),
      tps: Number(summary.peakTps || 0),
      at: new Date().toISOString()
    });
    data.recent = data.recent.slice(0, 5);

    save(data);
    return { data, isNewBest };
  }

  window.CS = window.CS || {};
  window.CS.storage = {
    load,
    save,
    recordRun
  };
})();
