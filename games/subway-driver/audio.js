'use strict';

// Pure Web Audio synthesizer for subway motor (VVVF), rail clacks, air brakes, rain, and chimes
window.SubwayAudio = (() => {
  let ctx = null;
  let muted = false;
  let motorOsc1 = null;
  let motorOsc2 = null;
  let motorGain = null;
  let brakeNoise = null;
  let brakeFilter = null;
  let brakeGain = null;
  let running = false;
  let lastClackDist = 0;

  function ensure() {
    if (muted) return null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    } catch {
      return null;
    }
  }

  function createNoiseBuffer(ac, seconds = 1.5) {
    const len = Math.floor(ac.sampleRate * seconds);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    return buf;
  }

  function startLoop() {
    const ac = ensure();
    if (!ac || running) return;
    try {
      motorOsc1 = ac.createOscillator();
      motorOsc2 = ac.createOscillator();
      motorGain = ac.createGain();
      motorOsc1.type = 'triangle';
      motorOsc2.type = 'sine';
      motorOsc1.frequency.value = 110;
      motorOsc2.frequency.value = 165;
      motorGain.gain.value = 0.0001;
      motorOsc1.connect(motorGain);
      motorOsc2.connect(motorGain);
      motorGain.connect(ac.destination);
      motorOsc1.start();
      motorOsc2.start();

      brakeNoise = ac.createBufferSource();
      brakeNoise.buffer = createNoiseBuffer(ac, 2.0);
      brakeNoise.loop = true;
      brakeFilter = ac.createBiquadFilter();
      brakeFilter.type = 'bandpass';
      brakeFilter.frequency.value = 1600;
      brakeFilter.Q.value = 1.6;
      brakeGain = ac.createGain();
      brakeGain.gain.value = 0.0001;
      brakeNoise.connect(brakeFilter).connect(brakeGain).connect(ac.destination);
      brakeNoise.start();
      running = true;
    } catch {
      running = false;
    }
  }

  function stopLoop() {
    if (!running) return;
    try {
      motorOsc1?.stop();
      motorOsc2?.stop();
      brakeNoise?.stop();
    } catch {}
    motorOsc1 = motorOsc2 = motorGain = brakeNoise = brakeFilter = brakeGain = null;
    running = false;
  }

  function updateDrive(speedKmh, notch, traveledMeters) {
    if (muted || !ctx) {
      if (running) stopLoop();
      return;
    }
    if (!running) startLoop();
    if (!running || !motorGain || !brakeGain) return;

    const now = ctx.currentTime;
    const sp = Math.max(0, speedKmh);

    // Korean metro style ascending VVVF inverter tone when powering or regenerative braking
    let baseFreq = 95 + sp * 4.8;
    if (sp < 18) {
      // Iconic stepped VVVF scale at low speed
      const step = Math.floor(sp / 3.5);
      const scale = [130.8, 146.8, 164.8, 174.6, 196.0, 220.0];
      baseFreq = scale[Math.min(scale.length - 1, step)];
    }
    const powerIntensity = notch > 0 ? (0.015 + notch * 0.012) : notch < 0 && sp > 3 ? (0.01 + Math.abs(notch) * 0.006) : (sp > 2 ? 0.006 : 0.0001);
    const targetMotorGain = sp > 0.3 || notch > 0 ? Math.min(0.055, powerIntensity) : 0.0001;
    motorOsc1.frequency.setTargetAtTime(baseFreq, now, 0.06);
    motorOsc2.frequency.setTargetAtTime(baseFreq * 1.498, now, 0.06);
    motorGain.gain.setTargetAtTime(targetMotorGain, now, 0.07);

    // Air brake friction hiss when braking & moving
    const brkIntensity = notch < 0 && sp > 0.4 ? Math.min(0.07, Math.abs(notch) * 0.012 * Math.min(1, sp / 18 + 0.25)) : 0.0001;
    brakeFilter.frequency.setTargetAtTime(1100 + Math.abs(notch) * 350 + sp * 12, now, 0.08);
    brakeGain.gain.setTargetAtTime(brkIntensity, now, 0.06);

    // Rail joint clack every 22 meters
    if (sp > 6 && traveledMeters - lastClackDist >= 22) {
      lastClackDist = traveledMeters;
      railClack(Math.min(1, sp / 60));
    }
  }

  function resetTrack() {
    lastClackDist = 0;
  }

  function railClack(vol = 0.5) {
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    [0, 0.085].forEach((offset, idx) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(idx === 0 ? 115 : 96, t + offset);
      o.frequency.exponentialRampToValueAtTime(42, t + offset + 0.05);
      g.gain.setValueAtTime(0.0001, t + offset);
      g.gain.linearRampToValueAtTime(0.05 * vol, t + offset + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.055);
      o.connect(g).connect(ac.destination);
      o.start(t + offset);
      o.stop(t + offset + 0.06);
    });
  }

  function tone(freq, dur = 0.08, type = 'sine', delay = 0, vol = 0.09, endFreq = freq) {
    const ac = ensure();
    if (!ac) return;
    try {
      const t = ac.currentTime + delay;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (endFreq !== freq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + dur + 0.015);
    } catch {}
  }

  function notchClick(notch) {
    const freq = notch === -5 ? 240 : notch < 0 ? 360 + Math.abs(notch) * 35 : notch === 0 ? 520 : 600 + notch * 55;
    tone(freq, 0.045, 'square', 0, 0.045, freq * 0.72);
    if (notch === -5) {
      // Emergency brake air release burst
      tone(180, 0.16, 'sawtooth', 0.02, 0.06, 85);
    }
  }

  function arrivalChime() {
    // Original bright 4-note metro arrival chime
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => tone(f, 0.34, 'sine', i * 0.11, 0.085));
  }

  function doorOpen() {
    const ac = ensure();
    if (!ac) return;
    tone(880, 0.11, 'sine', 0, 0.06);
    tone(660, 0.14, 'sine', 0.11, 0.06);
    try {
      const src = ac.createBufferSource();
      src.buffer = createNoiseBuffer(ac, 0.45);
      const filt = ac.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 950;
      const g = ac.createGain();
      const t = ac.currentTime + 0.18;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.045, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      src.connect(filt).connect(g).connect(ac.destination);
      src.start(t);
      src.stop(t + 0.42);
    } catch {}
  }

  function joltWarning() {
    tone(240, 0.12, 'sawtooth', 0, 0.065, 160);
    tone(190, 0.14, 'triangle', 0.09, 0.06, 120);
  }

  function failBuzz() {
    tone(260, 0.22, 'sawtooth', 0, 0.075, 175);
    tone(170, 0.34, 'sawtooth', 0.18, 0.075, 95);
  }

  function departureBell() {
    tone(740, 0.14, 'sine', 0, 0.07);
    tone(987.77, 0.24, 'sine', 0.12, 0.075);
  }

  function setMuted(v) {
    muted = !!v;
    if (muted) {
      stopLoop();
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
    } else {
      ensure();
    }
  }

  function isMuted() {
    return muted;
  }

  return {
    setMuted,
    isMuted,
    startLoop,
    stopLoop,
    updateDrive,
    resetTrack,
    notchClick,
    arrivalChime,
    doorOpen,
    joltWarning,
    failBuzz,
    departureBell
  };
})();
