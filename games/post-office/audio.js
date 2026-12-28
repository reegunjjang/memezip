/* 동네 우체국: Web Audio API 효과음 엔진 (외부 파일 0건) */

window.POST_AUDIO = (() => {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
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

  function setMuted(val) {
    muted = !!val;
  }

  function isMuted() {
    return muted;
  }

  function playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.1, gain = 0.14, delay = 0 }) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoise({ duration = 0.08, gain = 0.12, filterFreq = 1200, delay = 0 }) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ac.sampleRate * duration));
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start(now);
  }

  // ① 저울 삐빅! (택배 탁 + 디지털 저울 측정음)
  function playScaleWeigh() {
    playTone({ freq: 145, endFreq: 72, type: 'triangle', duration: 0.08, gain: 0.22 });
    playTone({ freq: 1180, type: 'square', duration: 0.055, gain: 0.07, delay: 0.09 });
    playTone({ freq: 1580, type: 'square', duration: 0.085, gain: 0.08, delay: 0.16 });
  }

  // ② 서비스 라벨 띠릭!
  function playLabelApply() {
    playNoise({ duration: 0.05, gain: 0.12, filterFreq: 2400 });
    playTone({ freq: 740, endFreq: 980, type: 'triangle', duration: 0.075, gain: 0.12, delay: 0.02 });
  }

  // ② 우표 착!
  function playStampStick(count = 1) {
    playNoise({ duration: 0.045, gain: 0.14, filterFreq: 1800 });
    const base = 520 + Math.min(count, 6) * 55;
    playTone({ freq: base, endFreq: base * 1.18, type: 'sine', duration: 0.07, gain: 0.13 });
  }

  // 우표 떼기/초기화
  function playStampReset() {
    playTone({ freq: 440, endFreq: 260, type: 'triangle', duration: 0.09, gain: 0.1 });
  }

  // ③ 취급 스탬프 쾅!
  function playInkStamp() {
    playTone({ freq: 130, endFreq: 48, type: 'sine', duration: 0.13, gain: 0.3 });
    playNoise({ duration: 0.07, gain: 0.18, filterFreq: 750 });
    playTone({ freq: 320, endFreq: 180, type: 'triangle', duration: 0.06, gain: 0.12, delay: 0.01 });
  }

  // ④ 분류함 슛!
  function playBinShoot() {
    playTone({ freq: 420, endFreq: 160, type: 'sine', duration: 0.12, gain: 0.15 });
    playNoise({ duration: 0.1, gain: 0.1, filterFreq: 1600 });
  }

  // 완벽 처리 성공 차임 (콤보에 따라 음정 상승)
  function playPerfect(combo = 1) {
    const step = Math.min(combo - 1, 8);
    const ratio = Math.pow(1.06, step);
    playTone({ freq: 523.25 * ratio, type: 'triangle', duration: 0.11, gain: 0.15, delay: 0.04 });
    playTone({ freq: 659.25 * ratio, type: 'triangle', duration: 0.11, gain: 0.15, delay: 0.11 });
    playTone({ freq: 783.99 * ratio, type: 'sine', duration: 0.18, gain: 0.17, delay: 0.18 });
  }

  // 피버 돌입
  function playFever() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      playTone({ freq: f, type: 'triangle', duration: 0.2, gain: 0.14, delay: idx * 0.06 });
    });
  }

  // 실수 / 반송 버저
  function playError() {
    playTone({ freq: 210, endFreq: 150, type: 'sawtooth', duration: 0.16, gain: 0.12 });
    playTone({ freq: 165, endFreq: 115, type: 'sawtooth', duration: 0.22, gain: 0.12, delay: 0.12 });
  }

  // 마감 임박 틱
  function playTick() {
    playTone({ freq: 920, type: 'square', duration: 0.035, gain: 0.055 });
  }

  // 스테이지 클리어 팡파레
  function playStageClear() {
    const seq = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    seq.forEach((f, i) => {
      playTone({ freq: f, type: 'triangle', duration: i === 4 ? 0.38 : 0.13, gain: 0.16, delay: i * 0.09 });
    });
  }

  // 시프트 종료 / 실패
  function playGameOver() {
    const seq = [392, 349.23, 311.13, 261.63];
    seq.forEach((f, i) => {
      playTone({ freq: f, type: 'triangle', duration: 0.22, gain: 0.13, delay: i * 0.13 });
    });
  }

  function playUiClick() {
    playTone({ freq: 620, endFreq: 740, type: 'sine', duration: 0.045, gain: 0.08 });
  }

  return {
    setMuted,
    isMuted,
    playScaleWeigh,
    playLabelApply,
    playStampStick,
    playStampReset,
    playInkStamp,
    playBinShoot,
    playPerfect,
    playFever,
    playError,
    playTick,
    playStageClear,
    playGameOver,
    playUiClick
  };
})();
