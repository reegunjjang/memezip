(function (global) {
  'use strict';

  var TIERS = [
    {
      id: 'potato',
      level: 0,
      min: 0,
      max: 0,
      name: '초기화 직전 감자',
      shortName: '감자',
      badge: 'Lv.0',
      topPercent: '99',
      accent: '#8B95A7',
      bg: '#ECEFF4',
      comment: '1자리도 놓치는 건 거의 행위예술에 가깝습니다.'
    },
    {
      id: 'goldfish',
      level: 1,
      min: 1,
      max: 2,
      name: '금붕어 뇌',
      shortName: '금붕어',
      badge: 'Lv.1',
      topPercent: '95',
      accent: '#E07A5F',
      bg: '#FDEEE9',
      comment: '방금 무엇을 기억하려 했는지도 이미 잊어버린 상태입니다.'
    },
    {
      id: 'shrimp',
      level: 2,
      min: 3,
      max: 4,
      name: '새우젓 단기기억',
      shortName: '새우젓',
      badge: 'Lv.2',
      topPercent: '82',
      accent: '#D97706',
      bg: '#FEF3C7',
      comment: '문자로 온 인증번호 4자리 복사하다 중간에 증발하는 타입.'
    },
    {
      id: 'normal',
      level: 3,
      min: 5,
      max: 5,
      name: '동네 평범 뇌',
      shortName: '평범 뇌',
      badge: 'Lv.3',
      topPercent: '64',
      accent: '#0D9488',
      bg: '#CCFBF1',
      comment: '휴대폰 뒷자리와 생일 정도는 무난하게 지키는 안정권입니다.'
    },
    {
      id: 'clerk',
      level: 4,
      min: 6,
      max: 6,
      name: '편의점 알바 달인',
      shortName: '달인',
      badge: 'Lv.4',
      topPercent: '46',
      accent: '#2563EB',
      bg: '#DBEAFE',
      comment: '택배 송장 번호 한 번 스캔하고 손가락이 먼저 반응합니다.'
    },
    {
      id: 'student',
      level: 5,
      min: 7,
      max: 7,
      name: '집중력 모범생',
      shortName: '모범생',
      badge: 'Lv.5',
      topPercent: '30',
      accent: '#4F46E5',
      bg: '#E0E7FF',
      comment: '인간 단기기억 표준 구간(7자리)을 당당하게 정복했습니다!'
    },
    {
      id: 'calculator',
      level: 6,
      min: 8,
      max: 8,
      name: '암산왕',
      shortName: '암산왕',
      badge: 'Lv.6',
      topPercent: '18',
      accent: '#7C3AED',
      bg: '#EDE9FE',
      comment: '머릿속에 임시 메모장 탭이 하나 기본 탑재되어 있습니다.'
    },
    {
      id: 'calc_walk',
      level: 7,
      min: 9,
      max: 10,
      name: '걸어다니는 계산기',
      shortName: '계산기',
      badge: 'Lv.7',
      topPercent: '8',
      accent: '#C026D3',
      bg: '#FAE8FF',
      comment: '전화번호 한 통을 통째로 한 번에 찍어 누를 수 있는 클래스.'
    },
    {
      id: 'ssd',
      level: 8,
      min: 11,
      max: 12,
      name: '인간 SSD',
      shortName: '인간 SSD',
      badge: 'Lv.8',
      topPercent: '3',
      accent: '#059669',
      bg: '#D1FAE5',
      comment: '읽기·쓰기 속도 초당 7GB 체감. 뇌 속에 별도 저장장치가 의심됩니다.'
    },
    {
      id: 'mainframe',
      level: 9,
      min: 13,
      max: 14,
      name: '인간 메인프레임',
      shortName: '메인프레임',
      badge: 'Lv.9',
      topPercent: '0.8',
      accent: '#B45309',
      bg: '#FEF3C7',
      comment: '캐시 메모리 불법 증설 의혹이 제기될 수준의 경이로운 기록입니다.'
    },
    {
      id: 'quantum',
      level: 10,
      min: 15,
      max: 99,
      name: '초월적 양자 두뇌',
      shortName: '양자 두뇌',
      badge: 'Lv.10',
      topPercent: '0.1',
      accent: '#0F172A',
      bg: '#E2E8F0',
      comment: '검정소 서버가 오히려 당신의 뇌를 벤치마킹해야 할 수준입니다.'
    }
  ];

  var KEY_MILESTONES = [
    { digits: 1, label: '금붕어' },
    { digits: 5, label: '평범' },
    { digits: 8, label: '암산왕' },
    { digits: 11, label: '인간 SSD' },
    { digits: 15, label: '양자 두뇌' }
  ];

  function getTierForDigits(digits) {
    var d = Math.max(0, Math.floor(digits || 0));
    for (var i = TIERS.length - 1; i >= 0; i--) {
      if (d >= TIERS[i].min) {
        return TIERS[i];
      }
    }
    return TIERS[0];
  }

  function getNextTier(digits) {
    var current = getTierForDigits(digits);
    var idx = TIERS.indexOf(current);
    if (idx >= 0 && idx < TIERS.length - 1) {
      return TIERS[idx + 1];
    }
    return null;
  }

  function getFlashDurationMs(digits, mode) {
    var base = Math.max(1000, Math.round(700 + digits * 520));
    if (mode === 'hardcore') {
      return Math.max(650, Math.round(base * 0.6));
    }
    return base;
  }

  function generateNumberString(digits) {
    var len = Math.max(1, Math.floor(digits));
    var out = [];
    for (var i = 0; i < len; i++) {
      var candidate;
      var tries = 0;
      do {
        if (i === 0) {
          candidate = String(1 + Math.floor(Math.random() * 9));
        } else {
          candidate = String(Math.floor(Math.random() * 10));
        }
        tries++;
      } while (
        tries < 8 &&
        i >= 2 &&
        out[i - 1] === candidate &&
        out[i - 2] === candidate
      );
      out.push(candidate);
    }
    return out.join('');
  }

  function formatGroupedDigits(str) {
    if (!str) return '';
    if (str.length <= 6) return str;
    var groups = [];
    for (var i = 0; i < str.length; i += 4) {
      groups.push(str.slice(i, i + 4));
    }
    return groups.join(' ');
  }

  function buildDiff(target, input) {
    var maxLen = Math.max(target.length, input.length);
    var cells = [];
    var correctCount = 0;
    for (var i = 0; i < maxLen; i++) {
      var t = i < target.length ? target[i] : '';
      var u = i < input.length ? input[i] : '';
      var ok = t !== '' && t === u;
      if (ok) correctCount++;
      cells.push({
        index: i,
        target: t,
        input: u,
        status: ok ? 'match' : (u === '' ? 'missing' : (t === '' ? 'extra' : 'wrong'))
      });
    }
    return {
      cells: cells,
      correctCount: correctCount,
      total: target.length,
      exact: input === target
    };
  }

  function makeCertCode(digits, mode, ts) {
    var date = new Date(ts || Date.now());
    var yy = String(date.getFullYear()).slice(-2);
    var mm = String(date.getMonth() + 1).padStart(2, '0');
    var dd = String(date.getDate()).padStart(2, '0');
    var hash = ((digits * 73 + (mode === 'hardcore' ? 41 : 17) + (date.getHours() * 11 + date.getMinutes() * 7)) % 4096)
      .toString(16)
      .toUpperCase()
      .padStart(3, '0');
    return 'MZ-' + yy + mm + dd + '-' + String(digits).padStart(2, '0') + hash;
  }

  global.NumberMemoryTiers = {
    TIERS: TIERS,
    KEY_MILESTONES: KEY_MILESTONES,
    getTierForDigits: getTierForDigits,
    getNextTier: getNextTier,
    getFlashDurationMs: getFlashDurationMs,
    generateNumberString: generateNumberString,
    formatGroupedDigits: formatGroupedDigits,
    buildDiff: buildDiff,
    makeCertCode: makeCertCode
  };
})(window);
