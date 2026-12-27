/* 1~25 초고속 숫자 터치 - 모드·티어·포맷 정의 */
(function (global) {
  'use strict';

  const MODES = {
    normal: {
      id: 'normal',
      label: '노말 1~25',
      shortLabel: '1~25',
      max: 25,
      waveSize: 25,
      accent: '#2563eb',
      accentDark: '#1d4ed8',
      accentSoft: '#eff6ff',
      description: '5×5 격자에 놓인 1~25를 순서대로 터치',
      splitStep: 5,
      tiers: [
        { code: 'SSS', name: '천리안 독수리', maxSec: 10.0, color: '#d97706', bg: '#fef3c7', border: '#f59e0b', badge: '#f59e0b', comment: '눈에서 레이저 나오시는 분, 당장 연구소로 연락 바랍니다.', topBase: 0.3, topSpan: 1.2 },
        { code: 'SS', name: '광속 매의 눈', maxSec: 13.0, color: '#db2777', bg: '#fce7f3', border: '#ec4899', badge: '#ec4899', comment: '손가락보다 시선이 0.3초 먼저 도착하는 동체시력 국가대표급!', topBase: 1.5, topSpan: 4.5 },
        { code: 'S', name: '황금 독수리', maxSec: 17.0, color: '#7c3aed', bg: '#ede9fe', border: '#8b5cf6', badge: '#8b5cf6', comment: '친구들 단톡방에 인증서 올리면 기강 바로 잡히는 기록입니다.', topBase: 6, topSpan: 12 },
        { code: 'A', name: '날카로운 송골매', maxSec: 22.0, color: '#2563eb', bg: '#dbeafe', border: '#3b82f6', badge: '#2563eb', comment: '깔끔한 주변시야! 오늘 집중력 컨디션 꽤 좋으시네요.', topBase: 18, topSpan: 22 },
        { code: 'B', name: '평범한 인간 눈', maxSec: 30.0, color: '#059669', bg: '#d1fae5', border: '#10b981', badge: '#10b981', comment: '딱 기분 좋게 워밍업 끝난 상태. 한 판만 더 하면 A각!', topBase: 40, topSpan: 28 },
        { code: 'C', name: '졸린 부엉이', maxSec: 42.0, color: '#475569', bg: '#e2e8f0', border: '#94a3b8', badge: '#64748b', comment: '화면 밝기를 한 칸 올리고, 숨 한 번 크게 쉰 뒤 재도전!', topBase: 68, topSpan: 20 },
        { code: 'D', name: '안경 닦는 두더지', maxSec: Infinity, color: '#64748b', bg: '#f1f5f9', border: '#cbd5e1', badge: '#94a3b8', comment: '숫자들이랑 제대로 숨바꼭질하셨네요. 안경 닦고 다시 고!', topBase: 88, topSpan: 10 },
      ],
    },
    hard: {
      id: 'hard',
      label: '하드 1~50',
      shortLabel: '1~50',
      max: 50,
      waveSize: 25,
      accent: '#ea580c',
      accentDark: '#c2410c',
      accentSoft: '#fff7ed',
      description: '1~25를 누르면 26~50이 즉시 튀어나오는 지옥의 2연타',
      splitStep: 10,
      tiers: [
        { code: 'SSS', name: '초월자 독수리', maxSec: 26.0, color: '#d97706', bg: '#fef3c7', border: '#f59e0b', badge: '#f59e0b', comment: '50개를 이 속도로? 인간계 이탈이 공식 확인되었습니다.', topBase: 0.2, topSpan: 1.0 },
        { code: 'SS', name: '광속 매의 눈', maxSec: 34.0, color: '#db2777', bg: '#fce7f3', border: '#ec4899', badge: '#ec4899', comment: '뇌가 생각하기 전에 손가락이 이미 다음 타일 위에 있군요.', topBase: 1.2, topSpan: 4.8 },
        { code: 'S', name: '황금 독수리', maxSec: 44.0, color: '#7c3aed', bg: '#ede9fe', border: '#8b5cf6', badge: '#8b5cf6', comment: '하드 1~50에서 이 기록이면 밈집 스캐너 인증입니다.', topBase: 6, topSpan: 13 },
        { code: 'A', name: '날카로운 송골매', maxSec: 58.0, color: '#2563eb', bg: '#dbeafe', border: '#3b82f6', badge: '#2563eb', comment: '후반 26~50 구간까지 집중력이 흐트러지지 않았어요!', topBase: 19, topSpan: 23 },
        { code: 'B', name: '평범한 인간 눈', maxSec: 75.0, color: '#059669', bg: '#d1fae5', border: '#10b981', badge: '#10b981', comment: '50번 연속 집중 완료. 손가락 스트레칭 한 번 추천합니다.', topBase: 42, topSpan: 27 },
        { code: 'C', name: '졸린 부엉이', maxSec: 95.0, color: '#475569', bg: '#e2e8f0', border: '#94a3b8', badge: '#64748b', comment: '중간에 숫자 하나가 꼭 숨어 있죠? 시야를 넓게 써보세요!', topBase: 69, topSpan: 19 },
        { code: 'D', name: '안경 닦는 두더지', maxSec: Infinity, color: '#64748b', bg: '#f1f5f9', border: '#cbd5e1', badge: '#94a3b8', comment: '끝까지 완주한 것만으로도 대단! 이제 눈 잠깐 쉬어가세요.', topBase: 88, topSpan: 10 },
      ],
    },
  };

  function getTier(modeId, seconds) {
    const mode = MODES[modeId] || MODES.normal;
    let prevMax = modeId === 'hard' ? 16 : 6;
    for (let i = 0; i < mode.tiers.length; i++) {
      const t = mode.tiers[i];
      if (seconds < t.maxSec) {
        const cap = Number.isFinite(t.maxSec) ? t.maxSec : prevMax + 25;
        const ratio = Math.max(0, Math.min(1, (seconds - prevMax) / Math.max(1, cap - prevMax)));
        const estTop = t.topBase + ratio * t.topSpan;
        return {
          ...t,
          rankIndex: i,
          estPercent: Math.max(0.1, Math.min(99.5, Number(estTop.toFixed(estTop < 10 ? 1 : 0)))),
          nextGoal: i > 0 ? mode.tiers[i - 1].maxSec : null,
          nextName: i > 0 ? mode.tiers[i - 1].code + ' · ' + mode.tiers[i - 1].name : null,
        };
      }
      prevMax = t.maxSec;
    }
    const last = mode.tiers[mode.tiers.length - 1];
    return {
      ...last,
      rankIndex: mode.tiers.length - 1,
      estPercent: 99,
      nextGoal: mode.tiers[mode.tiers.length - 2].maxSec,
      nextName: mode.tiers[mode.tiers.length - 2].code + ' · ' + mode.tiers[mode.tiers.length - 2].name,
    };
  }

  function formatTime(ms) {
    const safe = Math.max(0, Number(ms) || 0);
    return (safe / 1000).toFixed(2);
  }

  function formatTimeSec(sec) {
    const safe = Math.max(0, Number(sec) || 0);
    return safe.toFixed(2);
  }

  function formatDateKR(date) {
    const d = date instanceof Date ? date : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '.' + m + '.' + day;
  }

  global.SpeedTiers = {
    MODES,
    PENALTY_MS: 500,
    getTier,
    formatTime,
    formatTimeSec,
    formatDateKR,
  };
})(window);
