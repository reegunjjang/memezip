/* Web Audio API 합성 효과음 엔진 (외부 파일·네트워크 요청 0건) */
(function () {
  'use strict';

  const MUTE_KEY = 'memezip_group_chat_muted_v1';
  let ctx = null;
  let muted = false;

  try {
    muted = localStorage.getItem(MUTE_KEY) === '1';
  } catch (_) {
    muted = false;
  }

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type, volume, delay, endFreq) {
    const c = ensureContext();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(volume || 0.08, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function playPing(baseFreq) {
    const f = baseFreq || 620;
    tone(f, 0.09, 'sine', 0.075, 0, f * 1.04);
    tone(f * 1.33, 0.14, 'triangle', 0.065, 0.075, f * 1.38);
  }

  function playSend() {
    tone(440, 0.07, 'sine', 0.08, 0, 760);
    tone(880, 0.06, 'triangle', 0.04, 0.03, 980);
  }

  function playCombo(combo) {
    const step = Math.min(combo, 10);
    const base = 523.25 * Math.pow(1.06, step);
    tone(base, 0.1, 'triangle', 0.08, 0);
    tone(base * 1.25, 0.12, 'sine', 0.075, 0.06);
    if (combo >= 5 && combo % 5 === 0) {
      tone(base * 1.5, 0.18, 'triangle', 0.08, 0.12);
      tone(base * 2, 0.25, 'sine', 0.07, 0.18);
    }
  }

  function playMeh() {
    tone(310, 0.1, 'triangle', 0.06, 0, 260);
    tone(270, 0.12, 'sine', 0.05, 0.08, 240);
  }

  function playDisaster() {
    // 삐빅-! 오발송 경보
    tone(240, 0.11, 'sawtooth', 0.09, 0, 195);
    tone(180, 0.12, 'square', 0.075, 0.11, 140);
    tone(155, 0.26, 'sawtooth', 0.085, 0.23, 98);
  }

  function playTimeout() {
    tone(290, 0.09, 'square', 0.05, 0, 230);
    tone(220, 0.16, 'square', 0.05, 0.11, 170);
  }

  function playSwitch() {
    tone(500, 0.045, 'sine', 0.04, 0, 620);
  }

  function playTick() {
    tone(880, 0.03, 'triangle', 0.035, 0, 640);
  }

  function playStart() {
    tone(440, 0.08, 'triangle', 0.075, 0);
    tone(554.37, 0.08, 'triangle', 0.075, 0.07);
    tone(659.25, 0.16, 'sine', 0.085, 0.14);
  }

  function playFinish(isGood) {
    if (isGood) {
      tone(523.25, 0.12, 'triangle', 0.08, 0);
      tone(659.25, 0.12, 'triangle', 0.08, 0.1);
      tone(783.99, 0.12, 'triangle', 0.08, 0.2);
      tone(1046.5, 0.35, 'sine', 0.09, 0.3);
    } else {
      tone(392, 0.16, 'triangle', 0.07, 0);
      tone(349.23, 0.16, 'triangle', 0.07, 0.16);
      tone(293.66, 0.34, 'sawtooth', 0.055, 0.32, 220);
    }
  }

  function isMuted() {
    return muted;
  }

  function setMuted(val) {
    muted = !!val;
    try {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch (_) {}
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  window.CHAT_AUDIO = {
    unlock: ensureContext,
    playPing,
    playSend,
    playCombo,
    playMeh,
    playDisaster,
    playTimeout,
    playSwitch,
    playTick,
    playStart,
    playFinish,
    isMuted,
    setMuted,
    toggleMute
  };
})();
