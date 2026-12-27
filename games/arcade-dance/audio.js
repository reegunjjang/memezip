// Pure Web Audio API Original Arcade Synth & Rhythm Sequencer (Zero External Audio Files)

(function (global) {
  'use strict';

  class ArcadeAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.noiseBuffer = null;
      this.muted = false;
      this.feverActive = false;
      this._stepCursor = -1;
      this._lastInfiniteBeat = -1;
    }

    ensureContext() {
      if (this.ctx) return this.ctx;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.78;
        this.masterGain.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.62;
        this.musicGain.connect(this.masterGain);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.85;
        this.sfxGain.connect(this.masterGain);

        // Prebuild white noise buffer for snare/hihat/clap/cheer
        const sr = this.ctx.sampleRate;
        const buf = this.ctx.createBuffer(1, sr * 0.5, sr);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      } catch (_) {
        this.ctx = null;
      }
      return this.ctx;
    }

    unlock() {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.78, this.ctx.currentTime, 0.015);
      }
    }

    setFever(active) {
      this.feverActive = !!active;
    }

    resetSequencer() {
      this._stepCursor = -1;
      this._lastInfiniteBeat = -1;
    }

    // Called from game loop with songTimeSec to schedule original eighth-note synth beats cleanly
    updateMusic(stageProfile, songTimeSec, bpm) {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      if (songTimeSec < 0) return;

      const eighthSec = 60 / bpm / 2;
      const currentEighth = Math.floor(songTimeSec / eighthSec);
      if (currentEighth <= this._stepCursor) return;

      // Avoid huge catch-up bursts after tab switch
      if (currentEighth - this._stepCursor > 3) {
        this._stepCursor = currentEighth - 1;
      }

      const now = ctx.currentTime + 0.008;
      while (this._stepCursor < currentEighth) {
        this._stepCursor++;
        this._triggerSynthStep(stageProfile, this._stepCursor, now, eighthSec);
      }
    }

    // Dynamic music update for Infinite Challenge (handles changing BPM per wave)
    updateInfiniteMusic(waveObj, songTimeSec) {
      if (this.muted || !waveObj) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const localSec = songTimeSec - waveObj.startTimeSec;
      if (localSec < 0) return;
      const eighthSec = waveObj.beatSec / 2;
      const localEighth = Math.floor(localSec / eighthSec);
      const globalKey = waveObj.waveIndex * 1000 + localEighth;
      if (globalKey <= this._lastInfiniteBeat) return;

      this._lastInfiniteBeat = globalKey;
      const now = ctx.currentTime + 0.008;
      this._triggerSynthStep(waveObj.musicProfile, localEighth, now, eighthSec);
    }

    _triggerSynthStep(profile, stepIndex, t, eighthSec) {
      const stepInBar = stepIndex % 8; // 8 eighth-notes per 4/4 bar
      const stepIn16 = stepIndex % 16;
      const barIndex = Math.floor(stepIndex / 8);
      const feverBoost = this.feverActive ? 1.2 : 1.0;

      // 1. Kick drum (4-on-the-floor arcade pulse + style accents)
      const isKick =
        stepInBar === 0 ||
        stepInBar === 2 ||
        stepInBar === 4 ||
        stepInBar === 6 ||
        (profile.drumStyle === 'boss' && stepInBar === 7);
      if (isKick) {
        this._playKick(t, 0.42 * feverBoost);
      }

      // 2. Snare / Clap on beats 2 and 4
      if (stepInBar === 2 || stepInBar === 6) {
        this._playSnare(t, 0.24 * feverBoost);
      }

      // 3. Hi-hat groove
      if (stepInBar % 2 === 1) {
        this._playHat(t, true, 0.12 * feverBoost);
      } else if (profile.level >= 4) {
        this._playHat(t, false, 0.06);
      }

      // 4. Driving Arcade Bassline
      const bassIdx = Math.floor(stepIn16 / 2) % profile.bassLine.length;
      const bassMidi = profile.bassLine[bassIdx];
      const bassOctave = stepInBar % 2 === 1 && profile.level >= 5 ? 12 : 0;
      if (stepInBar % 2 === 0 || profile.level >= 3) {
        const hz = global.ArcadeTracks.midiToHz(bassMidi + bassOctave);
        this._playBass(t, hz, eighthSec * 0.88, 0.2 * feverBoost);
      }

      // 5. Catchy Original Lead Melody (kicks in after 4-beat intro or immediately in infinite)
      if (stepIndex >= 8 || barIndex >= 1) {
        const motifVal = profile.leadMotif[stepIn16 % profile.leadMotif.length];
        if (motifVal >= 0) {
          const scaleIdx = motifVal % profile.scale.length;
          const transpose = this.feverActive && stepIn16 % 4 === 0 ? 12 : 0;
          const leadHz = global.ArcadeTracks.midiToHz(profile.scale[scaleIdx] + transpose);
          this._playLead(t, leadHz, eighthSec * 1.1, 0.14 * feverBoost);
        }
      }

      // 6. Arcade Chord Stab on bar downbeats (extra shimmer during Fever)
      if (stepInBar === 0 || (this.feverActive && stepInBar === 4)) {
        const root = profile.scale[0] - 12;
        const third = profile.scale[2] - 12;
        const fifth = profile.scale[4] - 12;
        this._playChordStab(t, [root, third, fifth], eighthSec * 1.5, this.feverActive ? 0.11 : 0.07);
      }
    }

    _playKick(t, vol) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(155, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 0.17);
    }

    _playSnare(t, vol) {
      const ctx = this.ctx;
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1800;
        filter.Q.value = 0.8;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        src.start(t);
        src.stop(t + 0.14);
      }
      const osc = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.08);
      g2.gain.setValueAtTime(vol * 0.55, t);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(g2);
      g2.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 0.1);
    }

    _playHat(t, open, vol) {
      if (!this.noiseBuffer) return;
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 7200;
      const gain = ctx.createGain();
      const dur = open ? 0.11 : 0.045;
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      src.start(t);
      src.stop(t + dur + 0.01);
    }

    _playBass(t, hz, dur, vol) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(hz, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, t);
      filter.frequency.exponentialRampToValueAtTime(240, t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + dur + 0.015);
    }

    _playLead(t, hz, dur, vol) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(hz, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.feverActive ? 4200 : 2600, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    _playChordStab(t, midis, dur, vol) {
      const ctx = this.ctx;
      midis.forEach((m) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(global.ArcadeTracks.midiToHz(m), t);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      });
    }

    // Interactive SFX
    playStepHit(judge, combo) {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const pitchBoost = Math.min(260, combo * 5);

      if (judge === 'PERFECT') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(660 + pitchBoost, t);
        osc.frequency.exponentialRampToValueAtTime(1120 + pitchBoost, t + 0.075);
        gain.gain.setValueAtTime(0.24, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      } else if (judge === 'GREAT') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520 + pitchBoost * 0.6, t);
        osc.frequency.exponentialRampToValueAtTime(780 + pitchBoost * 0.6, t + 0.07);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(360, t);
        gain.gain.setValueAtTime(0.16, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      }

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.1);
    }

    playPadClick() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(90, t + 0.035);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.045);
    }

    playMiss() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.linearRampToValueAtTime(88, t + 0.14);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.16);
    }

    playFeverStart() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t + i * 0.045);
        gain.gain.setValueAtTime(0.18, t + i * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.045 + 0.26);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t + i * 0.045);
        osc.stop(t + i * 0.045 + 0.28);
      });
    }

    playCountdownBeep(isGo) {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(isGo ? 880 : 440, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (isGo ? 0.22 : 0.11));
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + (isGo ? 0.24 : 0.12));
    }

    playStageClear() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const st = t + idx * 0.085;
        osc.frequency.setValueAtTime(f, st);
        gain.gain.setValueAtTime(0.24, st);
        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.34);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(st);
        osc.stop(st + 0.36);
      });
    }

    playGameOver() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      [392, 349, 311, 233].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const st = t + idx * 0.12;
        osc.frequency.setValueAtTime(f, st);
        gain.gain.setValueAtTime(0.18, st);
        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.22);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(st);
        osc.stop(st + 0.24);
      });
    }
  }

  global.ArcadeAudioEngine = ArcadeAudioEngine;
})(window);
