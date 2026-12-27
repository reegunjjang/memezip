/* 동네 코인노래방 100점 도전기 — Pure Web Audio Synthesizer
 * Zero external audio files. Safe in headless & mobile browsers.
 */

(function (global) {
  'use strict';

  class KaraokeAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.muted = false;
      this.vocalOsc = null;
      this.vocalGain = null;
      this.vocalFilter = null;
      this.lastBeatIndex = -1;
      this.noiseBuffer = null;
    }

    ensureContext() {
      if (this.muted) return null;
      try {
        if (!this.ctx) {
          const AudioCtx = global.AudioContext || global.webkitAudioContext;
          if (!AudioCtx) return null;
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = 0.38;
          this.masterGain.connect(this.ctx.destination);
          this._buildNoiseBuffer();
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(function () {});
        }
        return this.ctx;
      } catch (e) {
        return null;
      }
    }

    _buildNoiseBuffer() {
      if (!this.ctx) return;
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.4);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    setMuted(flag) {
      this.muted = Boolean(flag);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.38, this.ctx.currentTime, 0.02);
      }
      if (this.muted) {
        this.stopVocal();
      }
    }

    midiToFreq(midi) {
      return 440 * Math.pow(2, (midi - 69) / 12);
    }

    // 500원 동전 투입 효과음
    playCoinInsert() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [987.77, 1318.51, 1567.98];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.065);
        gain.gain.setValueAtTime(0.001, now + idx * 0.065);
        gain.gain.exponentialRampToValueAtTime(0.28, now + idx * 0.065 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.24);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + idx * 0.065);
        osc.stop(now + idx * 0.065 + 0.25);
      });
    }

    // 리모컨 버튼 클릭
    playRemoteBeep(pitch) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pitch || 740, now);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.08);
    }

    // 박자 치기 (탬버린/박수)
    playBeatHit(grade) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Crisp noise burst for tambourine/clap
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = grade === 'PERFECT' ? 4200 : grade === 'GREAT' ? 3000 : 1800;
        filter.Q.value = 1.6;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(grade === 'MISS' ? 0.08 : 0.34, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + (grade === 'PERFECT' ? 0.14 : 0.09));
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        src.start(now);
        src.stop(now + 0.16);
      }

      // Harmonic chime for PERFECT/GREAT
      if (grade === 'PERFECT' || grade === 'GREAT') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(grade === 'PERFECT' ? 1174.66 : 880, now);
        osc.frequency.exponentialRampToValueAtTime(grade === 'PERFECT' ? 1567.98 : 1046.5, now + 0.08);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.14);
      }
    }

    // 고음 폭발 연타 사운드 (단계별 피치 상승!)
    playHighNoteShout(stepRatio, baseFreq) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const freq = (baseFreq || 523.25) * (1 + stepRatio * 0.58);

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 1.5, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2600;

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.17);
      osc2.stop(now + 0.17);
    }

    // 간주점프 성공 효과음 (전형적 코노 리모컨 스킵 띠리링!)
    playInterludeJump(perfect) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const seq = perfect ? [587.33, 783.99, 1046.5, 1396.91] : [523.25, 659.25, 783.99];
      seq.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(f, now + i * 0.045);
        gain.gain.setValueAtTime(0.14, now + i * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.12);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + i * 0.045);
        osc.stop(now + i * 0.045 + 0.13);
      });
    }

    // 음정 바 홀드 실시간 보컬 신스
    updateVocal(active, freq, onPitch) {
      if (this.muted || !active) {
        this.stopVocal();
        return;
      }
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (!this.vocalOsc) {
        this.vocalOsc = ctx.createOscillator();
        this.vocalFilter = ctx.createBiquadFilter();
        this.vocalGain = ctx.createGain();

        this.vocalOsc.type = 'triangle';
        this.vocalFilter.type = 'lowpass';
        this.vocalFilter.frequency.value = 1800;
        this.vocalGain.gain.setValueAtTime(0.001, now);

        this.vocalOsc.connect(this.vocalFilter);
        this.vocalFilter.connect(this.vocalGain);
        this.vocalGain.connect(this.masterGain);
        this.vocalOsc.start(now);
      }

      const targetFreq = onPitch ? freq : freq * 0.94;
      this.vocalOsc.frequency.setTargetAtTime(targetFreq, now, 0.025);
      this.vocalFilter.frequency.setTargetAtTime(onPitch ? 2200 : 750, now, 0.03);
      this.vocalGain.gain.setTargetAtTime(onPitch ? 0.19 : 0.10, now, 0.03);
    }

    stopVocal() {
      if (this.vocalGain && this.ctx) {
        try {
          const now = this.ctx.currentTime;
          this.vocalGain.gain.setTargetAtTime(0.0001, now, 0.02);
          const oscRef = this.vocalOsc;
          this.vocalOsc = null;
          this.vocalGain = null;
          this.vocalFilter = null;
          setTimeout(() => {
            try { if (oscRef) oscRef.stop(); } catch (e) {}
          }, 90);
        } catch (e) {
          this.vocalOsc = null;
          this.vocalGain = null;
          this.vocalFilter = null;
        }
      }
    }

    // 반주 MR 비트 스케줄러 (실시간 박자별 드럼 + 베이스 + 코드)
    tickBackingTrack(songTime, chart) {
      if (this.muted || songTime < 0) return;
      const beatIndex = Math.floor(songTime / chart.beatDur);
      if (beatIndex === this.lastBeatIndex) return;
      this.lastBeatIndex = beatIndex;

      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const barIndex = Math.floor(beatIndex / 4);
      const beatInBar = beatIndex % 4;
      const chord = chart.prog[barIndex % chart.prog.length];

      // 1. Kick drum on beat 0 & 2
      if (beatInBar === 0 || beatInBar === 2) {
        const kick = ctx.createOscillator();
        const kGain = ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(135, now);
        kick.frequency.exponentialRampToValueAtTime(42, now + 0.11);
        kGain.gain.setValueAtTime(0.32, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        kick.connect(kGain);
        kGain.connect(this.masterGain);
        kick.start(now);
        kick.stop(now + 0.15);
      }

      // 2. Snare / Hi-hat on beat 1 & 3
      if (beatInBar === 1 || beatInBar === 3) {
        if (this.noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.value = 1900;
          const sGain = ctx.createGain();
          sGain.gain.setValueAtTime(0.11, now);
          sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
          src.connect(hp);
          hp.connect(sGain);
          sGain.connect(this.masterGain);
          src.start(now);
          src.stop(now + 0.09);
        }
      }

      // 3. Bassline on every beat
      const bassMidi = 36 + chord[0] + (beatInBar === 2 ? 7 : 0);
      const bass = ctx.createOscillator();
      const bGain = ctx.createGain();
      bass.type = 'triangle';
      bass.frequency.setValueAtTime(this.midiToFreq(bassMidi), now);
      bGain.gain.setValueAtTime(0.14, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + Math.min(0.28, chart.beatDur * 0.75));
      bass.connect(bGain);
      bGain.connect(this.masterGain);
      bass.start(now);
      bass.stop(now + Math.min(0.30, chart.beatDur * 0.8));

      // 4. Warm karaoke synth chord pad on beat 0
      if (beatInBar === 0) {
        chord.forEach((interval) => {
          const osc = ctx.createOscillator();
          const cGain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(this.midiToFreq(54 + interval), now);
          cGain.gain.setValueAtTime(0.055, now);
          cGain.gain.exponentialRampToValueAtTime(0.001, now + chart.beatDur * 3.4);
          osc.connect(cGain);
          cGain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + chart.beatDur * 3.5);
        });
      }
    }

    resetBackingTrack() {
      this.lastBeatIndex = -1;
      this.stopVocal();
    }

    // 결과 발표 팡파레
    playResultFanfare(score) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      if (score >= 90) {
        // Grand 100-pt karaoke fanfare!
        const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51];
        fanfare.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, now + idx * 0.09);
          g.gain.setValueAtTime(0.22, now + idx * 0.09);
          g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.55);
          osc.connect(g);
          g.connect(this.masterGain);
          osc.start(now + idx * 0.09);
          osc.stop(now + idx * 0.09 + 0.58);
        });
      } else if (score >= 70) {
        const ok = [440, 554.37, 659.25];
        ok.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, now + idx * 0.11);
          g.gain.setValueAtTime(0.18, now + idx * 0.11);
          g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.35);
          osc.connect(g);
          g.connect(this.masterGain);
          osc.start(now + idx * 0.11);
          osc.stop(now + idx * 0.11 + 0.36);
        });
      } else {
        // Comic karaoke fail trombone
        const fail = [349.23, 329.63, 311.13, 277.18];
        fail.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, now + idx * 0.18);
          g.gain.setValueAtTime(0.12, now + idx * 0.18);
          g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.18 + 0.25);
          osc.connect(g);
          g.connect(this.masterGain);
          osc.start(now + idx * 0.18);
          osc.stop(now + idx * 0.18 + 0.28);
        });
      }
    }
  }

  global.KaraokeAudio = KaraokeAudio;
})(window);
