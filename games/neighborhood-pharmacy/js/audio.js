/* =========================================================================
   audio.js — Web Audio API 절차적 효과음 (알약 달그락·시럽 따르기·스티커 착·차임)
   ========================================================================= */

window.PharmacyAudio = (() => {
  let ctx = null;
  let enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
  }

  function isEnabled() {
    return enabled;
  }

  function playTone(freq, duration, type = 'sine', gainPeak = 0.14, delay = 0, slideTo = null) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // 알약 달그락 (두 번 튕기는 플라스틱 알약 소리)
  function playPillDrop() {
    playTone(980, 0.055, 'triangle', 0.16, 0, 620);
    playTone(1320, 0.045, 'sine', 0.11, 0.045, 860);
  }

  // 알약 빼기 / 접시 비우기
  function playPillUndo() {
    playTone(540, 0.07, 'triangle', 0.11, 0, 320);
  }

  // 시럽 따르기 (눈금이 올라갈수록 맑은 물방울 피치 상승)
  function playSyrupTick(ratio = 0.5) {
    const base = 310 + Math.max(0, Math.min(1, ratio)) * 440;
    playTone(base, 0.06, 'sine', 0.09, 0, base * 1.18);
  }

  // 복용법 스티커 "착!" 부착
  function playStickerSnap() {
    const c = ensureContext();
    if (!c) return;
    // Short filtered noise burst + crisp pop
    const now = c.currentTime;
    const bufferSize = Math.floor(c.sampleRate * 0.045);
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = c.createBufferSource();
    noise.buffer = buffer;

    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1750, now);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    noise.start(now);

    playTone(520, 0.06, 'triangle', 0.12, 0.01, 780);
  }

  // 주의사항 체크 클릭
  function playCheckClick() {
    playTone(740, 0.05, 'sine', 0.12, 0, 1020);
  }

  // 조제 완료 차임 (콤보에 따라 반짝이는 화음 상승)
  function playSuccess(isPerfect = true, combo = 1) {
    const shift = Math.min(combo - 1, 8) * 28;
    if (isPerfect) {
      playTone(587 + shift, 0.14, 'triangle', 0.15, 0);
      playTone(740 + shift, 0.15, 'triangle', 0.15, 0.07);
      playTone(880 + shift, 0.22, 'sine', 0.16, 0.14);
      playTone(1174 + shift, 0.26, 'sine', 0.12, 0.2);
    } else {
      playTone(523 + shift, 0.14, 'triangle', 0.14, 0);
      playTone(659 + shift, 0.2, 'sine', 0.14, 0.09);
    }
  }

  // 오조제 / 시간초과 부저
  function playFail() {
    playTone(230, 0.15, 'sawtooth', 0.1, 0, 195);
    playTone(175, 0.22, 'sawtooth', 0.1, 0.12, 130);
  }

  // 스테이지 클리어 팡파르
  function playStageClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      playTone(n, 0.24, 'triangle', 0.15, idx * 0.085);
    });
  }

  // 게임 종료
  function playGameOver() {
    const notes = [440, 392, 349.23, 293.66];
    notes.forEach((n, idx) => {
      playTone(n, 0.2, 'sine', 0.12, idx * 0.1);
    });
  }

  return {
    setEnabled,
    isEnabled,
    playPillDrop,
    playPillUndo,
    playSyrupTick,
    playStickerSnap,
    playCheckClick,
    playSuccess,
    playFail,
    playStageClear,
    playGameOver
  };
})();
