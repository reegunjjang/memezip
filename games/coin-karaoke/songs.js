/* 동네 코인노래방 100점 도전기 — 10 Stages + Endless Mode Songbook & Chart Generator
 * 100% Original fictional songs, artists, and lyrics (AdSense & Trademark Safe)
 */

(function (global) {
  'use strict';

  // Musical note frequencies (Hz) for vocal pitch lanes [Low, Mid, High] per musical key
  const KEY_LANES = {
    C:  [261.63, 329.63, 392.00], // C4, E4, G4
    D:  [293.66, 369.99, 440.00], // D4, F#4, A4
    Eb: [311.13, 392.00, 466.16], // Eb4, G4, Bb4
    E:  [329.63, 415.30, 493.88], // E4, G#4, B4
    F:  [349.23, 440.00, 523.25], // F4, A4, C5
    G:  [392.00, 493.88, 587.33], // G4, B4, D5
    A:  [220.00, 277.18, 329.63], // A3, C#4, E4
    Bb: [233.08, 293.66, 349.23]  // Bb3, D4, F4
  };

  // Chord progressions (MIDI root offsets relative to C3=48)
  const PROGRESSIONS = {
    pop:     [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]],
    ballad:  [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]],
    trot:    [[9, 12, 16], [2, 5, 9], [4, 8, 11], [9, 12, 16]],
    indie:   [[5, 9, 12], [7, 11, 14], [4, 7, 11], [9, 12, 16]],
    rock:    [[0, 7, 12], [10, 17, 22], [5, 12, 17], [7, 14, 19]],
    dance:   [[9, 12, 16], [5, 9, 12], [0, 4, 7], [7, 11, 14]],
    hiphop:  [[2, 5, 9], [2, 5, 9], [10, 14, 17], [9, 13, 16]],
    finale:  [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]]
  };

  const STAGES = [
    {
      id: 1,
      code: '00101',
      title: '점심메뉴 못 고르는 노래',
      artist: '직장인 김대리',
      genre: '초보 워밍업',
      badge: '입문',
      bpm: 96,
      key: 'C',
      prog: 'pop',
      targetScore: 75,
      accent: '#00d9b5',
      difficulty: 1,
      highTaps: 6,
      patternDensity: 0.72,
      lyrics: [
        '열두 시 땡 치면 시작되는 고민',
        '제육이냐 돈까스냐 그것이 문제로다',
        '♪ 간주 중 · 메뉴판 넘기는 소리 ♪',
        '오늘도 결국엔 김치찌개 특사이즈!',
        '국물까지 싹 비우고 100점 가자!'
      ]
    },
    {
      id: 2,
      code: '00204',
      title: '지하철 2호선 문 닫히기 3초 전',
      artist: '환승요정',
      genre: '퇴근길 발라드',
      badge: '발라드',
      bpm: 102,
      key: 'D',
      prog: 'ballad',
      targetScore: 78,
      accent: '#38bdf8',
      difficulty: 2,
      highTaps: 7,
      patternDensity: 0.78,
      lyrics: [
        '에스컬레이터 끝에서 들려온 멜로디',
        '지금 뛰면 탈 수 있어 내 두 다리야',
        '♪ 간주 중 · 스크린도어 경고음 ♪',
        '아슬아슬 세이프! 자리는 없어도 행복해',
        '오늘 퇴근길의 주인공은 바로 나야!'
      ]
    },
    {
      id: 3,
      code: '00319',
      title: '아이스 아메리카노 샷 추가요',
      artist: '카페인 남작',
      genre: '동네 트로트',
      badge: '꺾기',
      bpm: 112,
      key: 'A',
      prog: 'trot',
      targetScore: 80,
      accent: '#ffb800',
      difficulty: 3,
      highTaps: 8,
      patternDensity: 0.82,
      lyrics: [
        '얼어 죽어도 아이스 얼음 가득 채워요',
        '오후 세 시 졸음 앞에 투샷으론 부족해',
        '♪ 간주 중 · 빨대 젓는 탬버린 타임 ♪',
        '카페인아 솟아라 쓰리샷의 기적이여!',
        '심장이 두근두근 밤샘도 거뜬하다!'
      ]
    },
    {
      id: 4,
      code: '00422',
      title: '새벽 2시 배달비 5천원의 눈물',
      artist: '야식시인',
      genre: '감성 인디',
      badge: '감성',
      bpm: 116,
      key: 'F',
      prog: 'indie',
      targetScore: 82,
      accent: '#fb923c',
      difficulty: 4,
      highTaps: 9,
      patternDensity: 0.86,
      lyrics: [
        '장바구니 담아놓고 십 분째 망설여',
        '음식값보다 무거운 배달비의 무게여',
        '♪ 간주 중 · 할인쿠폰 찾는 중 ♪',
        '최소주문 채우려고 치즈볼을 추가했네!',
        '초인종 울리는 순간 눈물이 싹 마른다!'
      ]
    },
    {
      id: 5,
      code: '00555',
      title: '단톡방 읽씹 7시간째',
      artist: '눈치밴드',
      genre: '노래방 락',
      badge: '락스피릿',
      bpm: 124,
      key: 'E',
      prog: 'rock',
      targetScore: 84,
      accent: '#ff5a36',
      difficulty: 5,
      highTaps: 10,
      patternDensity: 0.90,
      lyrics: [
        '숫자 일은 사라졌는데 답장이 안 온다',
        '혹시 내가 무슨 실수라도 했던 걸까',
        '♪ 간주 중 · 기타 솔로 부수는 중 ♪',
        '이모티콘 하나만이라도 찍어줘 제발!',
        '아 잠들었다고? 그럼 나도 이제 잘래!'
      ]
    },
    {
      id: 6,
      code: '00688',
      title: '월요일아 오지 마라 제발',
      artist: '주말수호대',
      genre: '떼창 댄스',
      badge: '떼창',
      bpm: 130,
      key: 'G',
      prog: 'dance',
      targetScore: 86,
      accent: '#22d3ee',
      difficulty: 6,
      highTaps: 11,
      patternDensity: 0.94,
      lyrics: [
        '일요일 밤 아홉 시 시계는 왜 이리 빨라',
        '알람을 다섯 개 맞춰도 마음이 불안해',
        '♪ 간주 중 · 미러볼 회전 최대치 ♪',
        '주말이여 멈춰라 월요일은 반품할래!',
        '지금 이 순간만은 코노가 천국이다!'
      ]
    },
    {
      id: 7,
      code: '00777',
      title: '목청 터지는 3단 고음의 전설',
      artist: '성대결절주의보',
      genre: '초고음 발라드',
      badge: '고음특화',
      bpm: 120,
      key: 'Eb',
      prog: 'ballad',
      targetScore: 88,
      accent: '#f43f5e',
      difficulty: 7,
      highTaps: 13,
      patternDensity: 0.92,
      lyrics: [
        '물 한 모금 마시고 마이크를 고쳐 잡아',
        '옆 방까지 울려 퍼질 전설의 한 소절',
        '♪ 간주 중 · 심호흡 3초 대기 ♪',
        '1단! 2단! 3단 고음 천장을 뚫어라!',
        '에코 최대로 올려 동네가 들썩인다!'
      ]
    },
    {
      id: 8,
      code: '00818',
      title: '카드값 명세서 속사포 랩',
      artist: '할부인생 MC',
      genre: '속사포 힙합',
      badge: '속사포',
      bpm: 138,
      key: 'Bb',
      prog: 'hiphop',
      targetScore: 90,
      accent: '#facc15',
      difficulty: 8,
      highTaps: 12,
      patternDensity: 1.0,
      lyrics: [
        '무이자 삼 개월이 쌓여 십이 개월 됐네',
        '과거의 내가 지른 걸 현재의 내가 갚아',
        '♪ 간주 중 · 영수증 프린터 폭주 ♪',
        '편의점 택배 커피 구독료 전부 체크!',
        '다음 달엔 진짜로 아껴 쓸게 리스펙트!'
      ]
    },
    {
      id: 9,
      code: '00999',
      title: '회식 2차 탬버린 지배자',
      artist: '부장님과 아이들',
      genre: '초고난도 메들리',
      badge: '광란',
      bpm: 144,
      key: 'D',
      prog: 'dance',
      targetScore: 92,
      accent: '#ff7849',
      difficulty: 9,
      highTaps: 14,
      patternDensity: 1.04,
      lyrics: [
        '조명 끄고 미러볼 켜 탬버린은 내 손에',
        '박자 하나 안 놓치고 분위기 접수한다',
        '♪ 간주 중 · 서비스 1곡 추가요! ♪',
        '흔들어라 흔들어 회식비 본전 뽑자!',
        '내일 목소리 쉬어도 오늘 밤은 전설!'
      ]
    },
    {
      id: 10,
      code: '10000',
      title: '동네 코노 100점의 신',
      artist: '황금마이크 마스터',
      genre: '명예의 전당 최종전',
      badge: '최종보스',
      bpm: 150,
      key: 'E',
      prog: 'finale',
      targetScore: 95,
      accent: '#ffb800',
      difficulty: 10,
      highTaps: 16,
      patternDensity: 1.08,
      lyrics: [
        '오백 원 동전 하나로 시작한 이 무대',
        '음정 박자 고음까지 단 하나도 안 놓쳐',
        '♪ 간주 중 · 전설의 앵콜 카운트다운 ♪',
        '천장을 뚫는 3단 고음 백 점의 기적!',
        '동네방네 코노 명예의 전당에 이름을 새겨라!'
      ]
    }
  ];

  const ENDLESS_TITLES = [
    '서비스 1곡 추가! 끝없는 앵콜',
    '동전 하나 더! 성대 한계돌파',
    '사장님 서비스 폭주 메들리',
    '새벽 코노 3번방 무한 열창',
    '옆 방과 자존심 대결 앵콜',
    '황금마이크 전설의 무한 루프'
  ];

  // Deterministic PRNG so every stage has a handcrafted, repeatable, learnable melody & chart!
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Build a playable rhythm chart for a campaign stage or an endless wave.
   * Timeline (seconds):
   *   0.0 .. introEnd          : Count-in / Intro (4 beats)
   *   introEnd .. verseEnd     : Verse 1 (Pitch bars + Beat hits)
   *   verseEnd .. interludeEnd : Interlude Jump window (skip to chorus!)
   *   interludeEnd .. climaxSt : Chorus build-up (faster pitch + beats)
   *   climaxSt .. climaxEnd    : High-Note Bonus Zone (3-stage shout mash!)
   *   climaxEnd .. outroEnd    : Final chorus bars + beats
   */
  function buildChart(stageConfig, waveNumber) {
    const isEndless = Boolean(waveNumber && waveNumber > 0);
    const bpm = stageConfig.bpm;
    const beatDur = 60 / bpm;
    const rng = mulberry32((stageConfig.id * 9137) + (isEndless ? waveNumber * 4099 : 1337));
    const lanes = KEY_LANES[stageConfig.key] || KEY_LANES.C;

    const introBeats = 2;
    const verseBeats = isEndless ? 16 : 18;
    const interludeBeats = 8; // Player can skip ~5 beats cleanly!
    const chorus1Beats = isEndless ? 12 : 14;
    const highZoneBeats = 8;
    const finaleBeats = isEndless ? 8 : 10;

    const introEnd = introBeats * beatDur;
    const verseEnd = introEnd + verseBeats * beatDur;
    const interludeStart = verseEnd;
    const interludeEnd = interludeStart + interludeBeats * beatDur;
    const chorus1End = interludeEnd + chorus1Beats * beatDur;
    const highStart = chorus1End;
    const highEnd = highStart + highZoneBeats * beatDur;
    const songEnd = highEnd + finaleBeats * beatDur + beatDur * 2;

    const pitchNotes = [];
    const beatNotes = [];

    // Helper to add a phrase of pitch bars + synchronized beats
    function populateSection(startBeat, countBeats, difficulty, isChorus) {
      let b = startBeat;
      let prevLane = isChorus ? 1 : 0;
      const endBeat = startBeat + countBeats;

      while (b < endBeat - 0.5) {
        // Choose note length in beats based on difficulty
        const remaining = endBeat - b;
        let lenOptions = difficulty <= 3
          ? [2, 2, 1.5, 3]
          : difficulty <= 7
            ? [1.5, 2, 1, 2.5]
            : [1, 1.5, 1, 2];
        let durBeats = lenOptions[Math.floor(rng() * lenOptions.length)];
        if (durBeats > remaining - 0.25) durBeats = Math.max(0.75, remaining - 0.25);

        // Choose lane (0=Low, 1=Mid, 2=High) with musical contour
        let lane = prevLane;
        const r = rng();
        if (isChorus && r < 0.48) {
          lane = 2; // Chorus favors higher energy lanes
        } else if (r < 0.34) {
          lane = (prevLane + 1) % 3;
        } else if (r < 0.68) {
          lane = (prevLane + 2) % 3;
        } else {
          lane = Math.floor(rng() * 3);
        }
        // Prevent impossible micro-jumps on easy stages
        if (difficulty <= 2 && Math.abs(lane - prevLane) === 2) {
          lane = 1;
        }
        prevLane = lane;

        const gapBeats = difficulty >= 8 ? 0.32 : 0.42;
        const noteStart = b * beatDur;
        const noteEnd = (b + Math.max(0.6, durBeats - gapBeats)) * beatDur;

        pitchNotes.push({
          id: 'p_' + pitchNotes.length,
          start: noteStart,
          end: noteEnd,
          lane: lane,
          freq: lanes[lane],
          hitTime: 0,
          totalTime: Math.max(0.1, noteEnd - noteStart)
        });

        b += durBeats;
      }

      // Beat notes (박자 치기 — tambourine / clap) on crisp musical beats
      const beatStep = difficulty <= 2 ? 4 : difficulty <= 5 ? 2 : (isChorus && difficulty >= 8 ? 1 : 2);
      for (let bt = startBeat + 1; bt < endBeat - 0.25; bt += beatStep) {
        // Keep rhythm fun and synced, avoid overcrowding on low difficulty
        if (beatStep === 1 && rng() < 0.35) continue;
        beatNotes.push({
          id: 'b_' + beatNotes.length,
          time: bt * beatDur,
          kind: (Math.round(bt) % 4 === 1) ? 'tambourine' : 'clap',
          judged: false,
          result: null
        });
      }
    }

    populateSection(introBeats, verseBeats, stageConfig.difficulty, false);
    populateSection(introBeats + verseBeats + interludeBeats, chorus1Beats, stageConfig.difficulty, true);
    populateSection(introBeats + verseBeats + interludeBeats + chorus1Beats + highZoneBeats, finaleBeats, stageConfig.difficulty, true);

    // Interlude Jump Window (sweet spot right in the middle of the interlude)
    const interludes = [
      {
        id: 'int_0',
        start: interludeStart + beatDur * 0.6,
        end: interludeEnd - beatDur * 0.8,
        sweetStart: interludeStart + beatDur * 2.4,
        sweetEnd: interludeStart + beatDur * 5.0,
        skipTo: interludeEnd - beatDur * 0.35,
        triggered: false,
        result: null
      }
    ];

    // High-Note Bonus Zone (3단 고음 샤우팅!)
    const highZones = [
      {
        id: 'hi_0',
        start: highStart,
        end: highEnd,
        targetTaps: stageConfig.highTaps,
        taps: 0,
        maxDb: 80,
        completed: false,
        baseFreq: lanes[2] * 1.25
      }
    ];

    // Synchronized 5-part lyrics timeline
    const lyr = stageConfig.lyrics;
    const lyricsTimeline = [
      { start: introEnd - beatDur * 0.5, end: introEnd + (verseBeats * 0.5) * beatDur, text: lyr[0], next: lyr[1], section: '1절' },
      { start: introEnd + (verseBeats * 0.5) * beatDur, end: interludeStart, text: lyr[1], next: lyr[2], section: '1절' },
      { start: interludeStart, end: interludeEnd, text: lyr[2], next: lyr[3], section: '간주 중' },
      { start: interludeEnd, end: highEnd, text: lyr[3], next: lyr[4], section: '하이라이트' },
      { start: highEnd, end: songEnd, text: lyr[4], next: '★ 엔딩 포즈! ★', section: '엔딩' }
    ];

    return {
      stage: stageConfig,
      isEndless: isEndless,
      wave: waveNumber || 0,
      bpm: bpm,
      beatDur: beatDur,
      lanes: lanes,
      prog: PROGRESSIONS[stageConfig.prog] || PROGRESSIONS.pop,
      introEnd: introEnd,
      interludeStart: interludeStart,
      interludeEnd: interludeEnd,
      highStart: highStart,
      highEnd: highEnd,
      duration: songEnd,
      pitchNotes: pitchNotes,
      beatNotes: beatNotes,
      interludes: interludes,
      highZones: highZones,
      lyricsTimeline: lyricsTimeline
    };
  }

  function createEndlessWaveStage(waveNumber) {
    const base = STAGES[(waveNumber - 1) % STAGES.length];
    const extraBpm = Math.min(48, (waveNumber - 1) * 6);
    const title = ENDLESS_TITLES[(waveNumber - 1) % ENDLESS_TITLES.length];
    return {
      id: 100 + waveNumber,
      code: '9' + String(waveNumber).padStart(4, '0'),
      title: 'WAVE ' + waveNumber + ' · ' + title,
      artist: '동네방네 무한 서비스',
      genre: '무한 앵콜 · ' + (104 + extraBpm) + ' BPM',
      badge: 'WAVE ' + waveNumber,
      bpm: 104 + extraBpm,
      key: base.key,
      prog: base.prog,
      targetScore: Math.min(95, 72 + waveNumber * 2),
      accent: waveNumber % 2 === 1 ? '#00d9b5' : '#ffb800',
      difficulty: Math.min(10, 2 + waveNumber),
      highTaps: Math.min(18, 7 + waveNumber),
      patternDensity: 0.8 + waveNumber * 0.04,
      lyrics: base.lyrics
    };
  }

  function getGradeInfo(score) {
    if (score >= 100) {
      return {
        rank: 'SSS',
        title: '전설의 코노 지배자',
        comment: '반주기 사장님이 무료 서비스 10곡을 쏩니다!',
        color: '#ffb800'
      };
    }
    if (score >= 95) {
      return {
        rank: 'SS',
        title: '동네 명예의 전당 각',
        comment: '옆 방에서 기립박수 소리가 벽을 뚫고 들립니다!',
        color: '#00d9b5'
      };
    }
    if (score >= 90) {
      return {
        rank: 'S',
        title: '고막 호강 보컬리스트',
        comment: '이 실력이면 회식 2차 에이스 자리 예약 완료!',
        color: '#38bdf8'
      };
    }
    if (score >= 80) {
      return {
        rank: 'A',
        title: '열창하는 동네 가수',
        comment: '감정은 이미 단독 콘서트 앵콜 무대급입니다!',
        color: '#fb923c'
      };
    }
    if (score >= 70) {
      return {
        rank: 'B',
        title: '음정 자유영혼',
        comment: '박자가 살짝 밀려도 필(Feel) 하나는 국보급!',
        color: '#a3e635'
      };
    }
    return {
      rank: 'C',
      title: '방음벽 긴급점검 요망',
      comment: '옆 방 손님이 리모컨으로 취소 버튼 누를 뻔!',
      color: '#f87171'
    };
  }

  global.KaraokeSongs = {
    STAGES: STAGES,
    buildChart: buildChart,
    createEndlessWaveStage: createEndlessWaveStage,
    getGradeInfo: getGradeInfo
  };
})(window);
