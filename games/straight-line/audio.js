(function () {
  'use strict';

  const MUTE_KEY = 'human-ruler-muted-v1';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.noiseBuffer = null;
      this.scratchSource = null;
      this.scratchGain = null;
      this.scratchFilter = null;
      this.scratchActive = false;

      try {
        this.muted = localStorage.getItem(MUTE_KEY) === '1';
      } catch (_) {
        this.muted = false;
      }
    }

    ensureContext() {
      if (this.muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.noiseBuffer) {
        const len = Math.floor(this.ctx.sampleRate * 1.5);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          // Slightly pink-tinted paper grain texture
          last = last * 0.28 + white * 0.72;
          const grain = 0.8 + 0.2 * Math.sin(i * 0.041);
          data[i] = last * grain;
        }
        this.noiseBuffer = buf;
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = !!muted;
      try {
        localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
      } catch (_) {}
      if (this.muted) {
        this.stopScratch();
      }
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    isMuted() {
      return this.muted;
    }

    // Crisp wooden pencil tap on start
    playStartPin() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.055);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    }

    // Subtle UI warning blip when starting away from A or ending short
    playHint() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.setValueAtTime(260, now + 0.06);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    startScratch() {
      const ctx = this.ensureContext();
      if (!ctx || this.scratchActive) return;

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 900;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2500;
      bp.Q.value = 1.6;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      src.connect(hp);
      hp.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.scratchSource = src;
      this.scratchFilter = bp;
      this.scratchGain = gain;
      this.scratchActive = true;
    }

    // Modulate pencil-on-paper sound by speed (px/sec) and error zone ('good'|'mid'|'bad')
    updateScratch(speed, zone) {
      if (this.muted || !this.scratchActive || !this.ctx || !this.scratchGain) return;
      const now = this.ctx.currentTime;
      const norm = Math.max(0, Math.min(1, speed / 950));
      const targetGain = speed < 15 ? 0.0001 : 0.022 + norm * 0.095;
      const baseFreq = zone === 'good' ? 2750 : zone === 'mid' ? 2150 : 1480;
      const targetFreq = baseFreq + norm * 900 + (Math.random() - 0.5) * 180;

      this.scratchGain.gain.setTargetAtTime(targetGain, now, 0.028);
      this.scratchFilter.frequency.setTargetAtTime(targetFreq, now, 0.032);
    }

    stopScratch() {
      if (!this.scratchActive) return;
      const src = this.scratchSource;
      const gain = this.scratchGain;
      this.scratchSource = null;
      this.scratchFilter = null;
      this.scratchGain = null;
      this.scratchActive = false;

      if (this.ctx && gain) {
        const now = this.ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0.0001, now, 0.02);
      }
      if (src) {
        setTimeout(() => {
          try {
            src.stop();
            src.disconnect();
          } catch (_) {}
        }, 120);
      }
    }

    // Verdict fanfare based on score (0..100)
    playVerdict(score) {
      this.stopScratch();
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (score >= 95) {
        // Laser precision triumph chord
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
          const t = now + idx * 0.065;
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.45);
        });
      } else if (score >= 82) {
        // Clean steady pass chime
        const notes = [440, 554.37, 659.25];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          const t = now + idx * 0.07;
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.linearRampToValueAtTime(0.095, t + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.35);
        });
      } else if (score >= 60) {
        // Neutral wooden stamp double-note
        [392, 349.23].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          const t = now + idx * 0.1;
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.09, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.22);
        });
      } else {
        // Playful shaky wobble drop
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(270, now);
        osc.frequency.exponentialRampToValueAtTime(125, now + 0.42);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 680;

        lfo.frequency.value = 14;
        lfoGain.gain.value = 12;
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        gain.gain.setValueAtTime(0.085, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

        osc.connect(lp);
        lp.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.48);
        lfo.stop(now + 0.48);
      }
    }

    // Crisp rubber stamp thud when exporting certificate
    playStamp() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);

      // Subtle paper slap transient
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1100;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.09, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.07);
      }
    }
  }

  window.HumanRulerAudio = new SoundEngine();
})();
