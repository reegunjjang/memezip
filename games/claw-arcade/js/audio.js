(function () {
  'use strict';
  const CA = (window.ClawArcade = window.ClawArcade || {});

  let ctx = null;
  let muted = false;
  let motorOsc = null;
  let motorGain = null;
  let motorActive = false;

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

  function setMuted(isMuted) {
    muted = Boolean(isMuted);
    if (muted) stopMotor();
  }

  function isMuted() {
    return muted;
  }

  function tone(freq, duration, type, volume, delay, endFreq) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.12, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noiseBurst(duration, volume, filterFreq) {
    const ac = ensureContext();
    if (!ac) return;
    const sampleRate = ac.sampleRate;
    const len = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = ac.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 700;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(volume || 0.1, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start();
  }

  function startMotor(mode) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const targetFreq = mode === 'drop' ? 168 : mode === 'lift' ? 210 : 124;
    if (!motorActive) {
      motorOsc = ac.createOscillator();
      motorGain = ac.createGain();
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      motorOsc.type = 'sawtooth';
      motorOsc.frequency.setValueAtTime(targetFreq, ac.currentTime);
      motorGain.gain.setValueAtTime(0.0001, ac.currentTime);
      motorGain.gain.linearRampToValueAtTime(0.032, ac.currentTime + 0.06);
      motorOsc.connect(filter);
      filter.connect(motorGain);
      motorGain.connect(ac.destination);
      motorOsc.start();
      motorActive = true;
    } else if (motorOsc) {
      motorOsc.frequency.setTargetAtTime(targetFreq, ac.currentTime, 0.05);
    }
  }

  function stopMotor() {
    if (!motorActive) return;
    motorActive = false;
    try {
      if (motorGain && ctx) {
        motorGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
      }
      const oldOsc = motorOsc;
      motorOsc = null;
      motorGain = null;
      if (oldOsc && ctx) {
        oldOsc.stop(ctx.currentTime + 0.09);
      }
    } catch (_) {
      motorOsc = null;
      motorGain = null;
    }
  }

  function playCoin() {
    tone(1320, 0.09, 'sine', 0.13, 0);
    tone(1760, 0.16, 'sine', 0.14, 0.07);
    tone(2200, 0.12, 'triangle', 0.08, 0.12);
  }

  function playClick() {
    tone(520, 0.05, 'triangle', 0.08, 0, 380);
  }

  function playClamp(quality) {
    // Mechanical metallic snap
    noiseBurst(0.08, 0.14, 1400);
    tone(240, 0.09, 'square', 0.09, 0, 120);
    if (quality === 'perfect') {
      tone(660, 0.12, 'triangle', 0.13, 0.04);
      tone(880, 0.14, 'triangle', 0.14, 0.11);
      tone(1320, 0.22, 'sine', 0.14, 0.18);
    } else if (quality === 'good') {
      tone(523, 0.11, 'triangle', 0.11, 0.04);
      tone(659, 0.14, 'triangle', 0.11, 0.11);
    } else {
      tone(310, 0.13, 'sawtooth', 0.07, 0.05, 240);
    }
  }

  function playRelease() {
    noiseBurst(0.06, 0.08, 1800);
    tone(420, 0.09, 'triangle', 0.07, 0, 580);
  }

  function playBump(intensity) {
    const v = Math.min(0.11, Math.max(0.015, (intensity || 0.3) * 0.09));
    tone(150 + Math.random() * 70, 0.065, 'sine', v, 0, 75);
  }

  function playNudge() {
    tone(290, 0.09, 'triangle', 0.11, 0, 460);
    noiseBurst(0.05, 0.07, 900);
  }

  function playShake() {
    noiseBurst(0.18, 0.22, 260);
    tone(95, 0.16, 'sawtooth', 0.14, 0, 48);
    tone(135, 0.12, 'triangle', 0.1, 0.06, 65);
  }

  function playSlip() {
    tone(520, 0.16, 'sine', 0.1, 0, 210);
  }

  function playPrizeDrop(rarity) {
    // Arcade sensor beep + celebratory arpeggio!
    const notes =
      rarity === 'legendary'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : rarity === 'epic'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      tone(n, 0.18, 'triangle', 0.14, idx * 0.075);
      tone(n * 0.5, 0.18, 'sine', 0.06, idx * 0.075);
    });
  }

  function playStageClear() {
    const melody = [
      [523.25, 0.0, 0.14],
      [659.25, 0.11, 0.14],
      [783.99, 0.22, 0.14],
      [1046.5, 0.34, 0.26],
      [880.0, 0.52, 0.14],
      [1046.5, 0.66, 0.42]
    ];
    melody.forEach(([f, d, dur]) => {
      tone(f, dur, 'triangle', 0.15, d);
      tone(f * 0.5, dur, 'sine', 0.07, d);
    });
  }

  function playStageFail() {
    tone(392, 0.22, 'sawtooth', 0.09, 0, 370);
    tone(349, 0.22, 'sawtooth', 0.09, 0.22, 330);
    tone(311, 0.36, 'sawtooth', 0.09, 0.44, 240);
  }

  CA.Audio = {
    setMuted,
    isMuted,
    startMotor,
    stopMotor,
    playCoin,
    playClick,
    playClamp,
    playRelease,
    playBump,
    playNudge,
    playShake,
    playSlip,
    playPrizeDrop,
    playStageClear,
    playStageFail
  };
})();
