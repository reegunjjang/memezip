// 100% Original 10-Stage Arcade Rhythm Campaign + Infinite Challenge Generator
// Lane indices: 0 = ↙ (Z/1), 1 = ↖ (Q/7), 2 = ● (S/5), 3 = ↗ (E/9), 4 = ↘ (C/3)

(function (global) {
  'use strict';

  const LANES = [
    { id: 0, arrow: '↙', key: 'Z', numpad: '1', label: '좌하', color: '#00d4ff', dark: '#006885' },
    { id: 1, arrow: '↖', key: 'Q', numpad: '7', label: '좌상', color: '#ff3b5c', dark: '#8d1129' },
    { id: 2, arrow: '●', key: 'S', numpad: '5', label: '중앙', color: '#ffc83d', dark: '#946200' },
    { id: 3, arrow: '↗', key: 'E', numpad: '9', label: '우상', color: '#ff3b5c', dark: '#8d1129' },
    { id: 4, arrow: '↘', key: 'C', numpad: '3', label: '우하', color: '#00d4ff', dark: '#006885' }
  ];

  // Musical note helper (MIDI -> Hz)
  function midiToHz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // Deterministic PRNG for reproducible original charts & music
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const CAMPAIGN_STAGES = [
    {
      id: 1,
      title: '동전 한 닢의 시작',
      subtitle: '500원 넣고 첫 스텝 · 기본 5방향 발판 워밍업',
      bpm: 104,
      level: 1,
      totalBeats: 40,
      themeColor: '#00d4ff',
      accentColor: '#ffc83d',
      scale: [60, 62, 64, 67, 69, 72, 74, 76], // C major pentatonic
      bassLine: [36, 36, 43, 43, 45, 45, 41, 43],
      leadMotif: [0, -1, 2, -1, 3, -1, 4, 2, 5, -1, 4, -1, 3, 2, 0, -1],
      drumStyle: 'basic',
      mechanics: { subdivisions: 1, jumpChance: 0, holdChance: 0, streamChance: 0, seed: 1011 }
    },
    {
      id: 2,
      title: '방과 후 떡볶이 스텝',
      subtitle: '분식집 앞 경쾌한 워킹 · 대각선과 중앙 리듬',
      bpm: 112,
      level: 2,
      totalBeats: 44,
      themeColor: '#ff7b29',
      accentColor: '#ffc83d',
      scale: [65, 67, 69, 72, 74, 77, 79, 81], // F major pentatonic
      bassLine: [41, 41, 48, 48, 46, 46, 48, 43],
      leadMotif: [0, 2, 3, -1, 4, 3, 2, -1, 5, 4, 3, 2, 3, -1, 0, -1],
      drumStyle: 'bounce',
      mechanics: { subdivisions: 1, jumpChance: 0.08, holdChance: 0, streamChance: 0.12, seed: 2022 }
    },
    {
      id: 3,
      title: '코인 부스 에코 펑크',
      subtitle: '옆 부스 에코 타고 8비트 펑크 · 첫 롱노트 등장',
      bpm: 120,
      level: 3,
      totalBeats: 48,
      themeColor: '#39ff88',
      accentColor: '#00d4ff',
      scale: [55, 58, 60, 62, 65, 67, 70, 72], // G minor pentatonic
      bassLine: [43, 43, 46, 48, 43, 41, 38, 41],
      leadMotif: [0, -1, 2, 3, 4, -1, 3, 2, 5, -1, 4, 3, 2, 1, 0, -1],
      drumStyle: 'funk',
      mechanics: { subdivisions: 2, jumpChance: 0.1, holdChance: 0.14, streamChance: 0.22, seed: 3033 }
    },
    {
      id: 4,
      title: '오락실 선풍기 강풍',
      subtitle: '땀 식히는 강풍 스핀 · 양발 동시 점프 해금',
      bpm: 128,
      level: 4,
      totalBeats: 52,
      themeColor: '#00d4ff',
      accentColor: '#ff3b5c',
      scale: [62, 65, 67, 69, 72, 74, 77, 79], // D minor pentatonic
      bassLine: [38, 38, 45, 45, 46, 46, 43, 45],
      leadMotif: [0, 2, 3, 4, 5, -1, 4, 3, 2, 4, 5, 6, 5, 4, 2, 0],
      drumStyle: 'euro',
      mechanics: { subdivisions: 2, jumpChance: 0.18, holdChance: 0.15, streamChance: 0.3, seed: 4044 }
    },
    {
      id: 5,
      title: '비 오는 날 우산 크로스',
      subtitle: '빗소리 사이로 양발 교차 크로스오버 리듬',
      bpm: 134,
      level: 5,
      totalBeats: 56,
      themeColor: '#4da3ff',
      accentColor: '#ffc83d',
      scale: [57, 60, 62, 64, 67, 69, 72, 76], // A minor
      bassLine: [45, 45, 41, 41, 43, 43, 40, 43],
      leadMotif: [0, 3, 2, 4, 5, 4, 3, -1, 6, 5, 4, 2, 3, 2, 0, -1],
      drumStyle: 'house',
      mechanics: { subdivisions: 2, jumpChance: 0.2, holdChance: 0.16, streamChance: 0.38, seed: 5055 }
    },
    {
      id: 6,
      title: '야간 문방구 네온 디스코',
      subtitle: '셔터 내리기 직전 피버 타임 · 8비트 연속 스텝',
      bpm: 140,
      level: 6,
      totalBeats: 60,
      themeColor: '#ff4d94',
      accentColor: '#ffc83d',
      scale: [64, 67, 69, 71, 74, 76, 79, 81], // E minor
      bassLine: [40, 47, 43, 47, 45, 47, 42, 47],
      leadMotif: [0, 2, 4, 5, 4, 2, 3, 4, 6, 5, 4, 3, 5, 4, 2, 0],
      drumStyle: 'disco',
      mechanics: { subdivisions: 2, jumpChance: 0.22, holdChance: 0.16, streamChance: 0.48, seed: 6066 }
    },
    {
      id: 7,
      title: '막차 3분 전 전력 질주',
      subtitle: '계단 두 칸씩 뛰는 스태미나 런 · 빠른 교대 스텝',
      bpm: 148,
      level: 7,
      totalBeats: 64,
      themeColor: '#ff7b29',
      accentColor: '#39ff88',
      scale: [60, 63, 65, 67, 70, 72, 75, 79], // C minor
      bassLine: [36, 48, 39, 46, 41, 48, 43, 46],
      leadMotif: [0, 2, 3, 5, 4, 3, 2, 3, 6, 5, 4, 3, 5, 6, 7, 5],
      drumStyle: 'rave',
      mechanics: { subdivisions: 2, jumpChance: 0.24, holdChance: 0.14, streamChance: 0.56, seed: 7077 }
    },
    {
      id: 8,
      title: '동네 형의 전설 콤보',
      subtitle: '뒤에 구경꾼 몰려드는 테크니컬 5발판 쇼타임',
      bpm: 154,
      level: 8,
      totalBeats: 68,
      themeColor: '#ffc83d',
      accentColor: '#ff3b5c',
      scale: [66, 69, 71, 73, 76, 78, 81, 83], // F# minor
      bassLine: [42, 42, 45, 47, 49, 47, 45, 44],
      leadMotif: [0, 3, 5, 4, 6, 5, 3, 2, 4, 6, 7, 6, 5, 4, 3, 0],
      drumStyle: 'tech',
      mechanics: { subdivisions: 2, jumpChance: 0.28, holdChance: 0.16, streamChance: 0.64, seed: 8088 }
    },
    {
      id: 9,
      title: '새벽 2시 컵라면 하이퍼',
      subtitle: '잠 싹 깨는 초고속 비트 러시 · 멈추지 않는 발재간',
      bpm: 162,
      level: 9,
      totalBeats: 72,
      themeColor: '#ff3b5c',
      accentColor: '#00d4ff',
      scale: [59, 62, 64, 66, 69, 71, 74, 78], // B minor
      bassLine: [35, 47, 38, 45, 40, 47, 42, 46],
      leadMotif: [0, 2, 4, 6, 5, 4, 3, 5, 7, 6, 5, 4, 6, 5, 3, 2],
      drumStyle: 'hyper',
      mechanics: { subdivisions: 2, jumpChance: 0.3, holdChance: 0.14, streamChance: 0.72, seed: 9099 }
    },
    {
      id: 10,
      title: '동네 오락실 발판의 제왕',
      subtitle: 'FINAL BOSS · 기계가 흔들리는 최후의 5방향 파이널',
      bpm: 170,
      level: 10,
      totalBeats: 80,
      themeColor: '#ffc83d',
      accentColor: '#ff3b5c',
      scale: [62, 65, 67, 68, 69, 72, 74, 77], // D minor blues/boss
      bassLine: [38, 50, 41, 48, 43, 50, 45, 49],
      leadMotif: [0, 3, 4, 6, 7, 6, 4, 5, 6, 7, 5, 4, 3, 2, 4, 0],
      drumStyle: 'boss',
      mechanics: { subdivisions: 2, jumpChance: 0.32, holdChance: 0.15, streamChance: 0.8, seed: 10101 }
    }
  ];

  // Classic playable 5-panel footwork phrases (crossover, pivot, spin, drill)
  const PHRASES = {
    warmup: [
      [0, 2, 4, 2],
      [1, 2, 3, 2],
      [0, 1, 3, 4],
      [4, 3, 1, 0]
    ],
    crossover: [
      [0, 2, 3, 2, 4, 2, 1, 2],
      [1, 2, 4, 2, 3, 2, 0, 2],
      [0, 1, 2, 3, 4, 3, 2, 1],
      [4, 3, 2, 1, 0, 1, 2, 3]
    ],
    whirlwind: [
      [0, 1, 3, 4, 2, 4, 3, 1],
      [1, 3, 4, 2, 0, 2, 1, 3],
      [0, 2, 1, 3, 2, 4, 3, 2],
      [4, 2, 3, 1, 2, 0, 1, 2]
    ]
  };

  const JUMP_PAIRS = [
    [0, 4], // bottom corners
    [1, 3], // top corners
    [0, 3], // diagonal ↙ + ↗
    [1, 4], // diagonal ↖ + ↘
    [0, 2], // left-bottom + center
    [2, 4]  // center + right-bottom
  ];

  function generateCampaignChart(stage) {
    const rng = mulberry32(stage.mechanics.seed);
    const beatSec = 60 / stage.bpm;
    const leadInBeats = 4; // 4-beat musical count-in before first note
    const notes = [];
    let noteId = 1;
    let cursor = leadInBeats;
    const endBeat = leadInBeats + stage.totalBeats - 4;

    const pool = stage.level <= 2
      ? PHRASES.warmup
      : stage.level <= 6
        ? PHRASES.warmup.concat(PHRASES.crossover)
        : PHRASES.crossover.concat(PHRASES.whirlwind);

    let activePhrase = pool[Math.floor(rng() * pool.length)];
    let phraseIdx = 0;

    while (cursor <= endBeat) {
      const progress = (cursor - leadInBeats) / (stage.totalBeats - 4);
      const isClimax = progress >= 0.55 && progress <= 0.88;
      const inMeasureBeat = cursor % 4;

      if (phraseIdx >= activePhrase.length) {
        activePhrase = pool[Math.floor(rng() * pool.length)];
        phraseIdx = 0;
      }

      const lane = activePhrase[phraseIdx++];
      const roll = rng();

      // Measure downbeat or climax jump
      if (
        stage.mechanics.jumpChance > 0 &&
        (inMeasureBeat === 0 || inMeasureBeat === 2) &&
        roll < stage.mechanics.jumpChance * (isClimax ? 1.25 : 0.9)
      ) {
        const pair = JUMP_PAIRS[Math.floor(rng() * JUMP_PAIRS.length)];
        pair.forEach((l) => {
          notes.push({
            id: noteId++,
            lane: l,
            beat: cursor,
            time: cursor * beatSec,
            duration: 0,
            holdBeats: 0,
            isJump: true
          });
        });
        cursor += stage.level >= 8 && isClimax ? 0.5 : 1;
        continue;
      }

      // Hold note on clean beats
      if (
        stage.mechanics.holdChance > 0 &&
        inMeasureBeat % 1 === 0 &&
        cursor + 2 <= endBeat &&
        roll > 1 - stage.mechanics.holdChance
      ) {
        const holdBeats = stage.level >= 6 ? 1.5 : 2;
        notes.push({
          id: noteId++,
          lane,
          beat: cursor,
          time: cursor * beatSec,
          duration: holdBeats * beatSec,
          holdBeats,
          isJump: false
        });
        cursor += Math.ceil(holdBeats) + (stage.level >= 7 ? 0 : 0.5);
        continue;
      }

      // Regular tap note
      notes.push({
        id: noteId++,
        lane,
        beat: cursor,
        time: cursor * beatSec,
        duration: 0,
        holdBeats: 0,
        isJump: false
      });

      // Step forward (whole beat or half beat 8th-note stream)
      const wantStream =
        stage.mechanics.subdivisions >= 2 &&
        rng() < stage.mechanics.streamChance * (isClimax ? 1.2 : 0.85);

      if (wantStream) {
        cursor += 0.5;
      } else if (stage.level === 1 && inMeasureBeat === 3 && rng() < 0.35) {
        cursor += 1.5; // brief breather on Stage 1
      } else {
        cursor += 1;
      }
    }

    // Final climax finish jump on last downbeat
    const finishBeat = leadInBeats + stage.totalBeats - 2;
    const finalPair = stage.level === 1 ? [2] : [1, 3];
    finalPair.forEach((l) => {
      notes.push({
        id: noteId++,
        lane: l,
        beat: finishBeat,
        time: finishBeat * beatSec,
        duration: 0,
        holdBeats: 0,
        isJump: finalPair.length > 1
      });
    });

    const totalDuration = (leadInBeats + stage.totalBeats + 1.5) * beatSec;

    return {
      notes,
      beatSec,
      leadInBeats,
      totalBeats: leadInBeats + stage.totalBeats,
      totalDuration
    };
  }

  // Infinite Challenge Wave Generator (generates 16 beats per wave with escalating BPM)
  function createInfiniteWave(waveIndex, startTimeSec, startNoteId) {
    const bpm = Math.min(188, 116 + (waveIndex - 1) * 8);
    const beatSec = 60 / bpm;
    const waveBeats = 16;
    const rng = mulberry32(77700 + waveIndex * 919);
    const notes = [];
    let noteId = startNoteId;

    const pool = waveIndex <= 2
      ? PHRASES.warmup.concat(PHRASES.crossover)
      : PHRASES.crossover.concat(PHRASES.whirlwind);
    let phrase = pool[Math.floor(rng() * pool.length)];
    let idx = 0;

    const streamChance = Math.min(0.78, 0.2 + waveIndex * 0.09);
    const jumpChance = Math.min(0.32, 0.08 + waveIndex * 0.04);
    const holdChance = waveIndex >= 2 ? 0.12 : 0;

    let localBeat = 0;
    while (localBeat < waveBeats - 0.5) {
      if (idx >= phrase.length) {
        phrase = pool[Math.floor(rng() * pool.length)];
        idx = 0;
      }
      const lane = phrase[idx++];
      const roll = rng();
      const noteTime = startTimeSec + localBeat * beatSec;

      if (localBeat % 2 === 0 && roll < jumpChance) {
        const pair = JUMP_PAIRS[Math.floor(rng() * JUMP_PAIRS.length)];
        pair.forEach((l) => {
          notes.push({
            id: noteId++,
            lane: l,
            beat: localBeat,
            time: noteTime,
            duration: 0,
            holdBeats: 0,
            isJump: true,
            wave: waveIndex
          });
        });
        localBeat += waveIndex >= 5 ? 0.5 : 1;
        continue;
      }

      if (holdChance > 0 && localBeat % 1 === 0 && localBeat + 2 < waveBeats && roll > 1 - holdChance) {
        const holdBeats = 1.5;
        notes.push({
          id: noteId++,
          lane,
          beat: localBeat,
          time: noteTime,
          duration: holdBeats * beatSec,
          holdBeats,
          isJump: false,
          wave: waveIndex
        });
        localBeat += 2;
        continue;
      }

      notes.push({
        id: noteId++,
        lane,
        beat: localBeat,
        time: noteTime,
        duration: 0,
        holdBeats: 0,
        isJump: false,
        wave: waveIndex
      });

      localBeat += rng() < streamChance ? 0.5 : 1;
    }

    const scaleStage = CAMPAIGN_STAGES[(waveIndex - 1) % CAMPAIGN_STAGES.length];
    return {
      waveIndex,
      bpm,
      beatSec,
      waveBeats,
      startTimeSec,
      endTimeSec: startTimeSec + waveBeats * beatSec,
      notes,
      nextNoteId: noteId,
      musicProfile: scaleStage
    };
  }

  // Precompute metadata for lobby display
  const STAGE_SUMMARIES = CAMPAIGN_STAGES.map((st) => {
    const ch = generateCampaignChart(st);
    return {
      id: st.id,
      noteCount: ch.notes.length,
      durationSec: Math.round(ch.totalDuration)
    };
  });

  global.ArcadeTracks = {
    LANES,
    CAMPAIGN_STAGES,
    STAGE_SUMMARIES,
    midiToHz,
    generateCampaignChart,
    createInfiniteWave
  };
})(window);
