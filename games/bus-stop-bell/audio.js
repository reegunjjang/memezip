/**
 * 777번 초록달빛버스 - Web Audio API 합성 효과음 엔진
 * 외부 오디오 파일 0건, 100% 오리지널 합성음
 */
(function (global) {
  class BusAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.rumbleGain = null;
      this.rumbleOsc = null;
      try {
        this.muted = localStorage.getItem('bus_stop_bell_muted') === '1';
      } catch (_) {}
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = !!muted;
      try {
        localStorage.setItem('bus_stop_bell_muted', this.muted ? '1' : '0');
      } catch (_) {}
      if (this.rumbleGain && this.ctx) {
        this.rumbleGain.gain.setTargetAtTime(this.muted ? 0 : 0.018, this.ctx.currentTime, 0.06);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    startEngine() {
      if (this.muted) return;
      const ctx = this.unlock();
      if (!ctx || this.rumbleOsc) return;
      try {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = 54;
        filter.type = 'lowpass';
        filter.frequency.value = 115;
        gain.gain.value = 0.0001;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        gain.gain.linearRampToValueAtTime(0.018, ctx.currentTime + 0.4);
        this.rumbleOsc = osc;
        this.rumbleGain = gain;
      } catch (_) {}
    }

    stopEngine() {
      if (!this.rumbleOsc || !this.ctx) return;
      try {
        const now = this.ctx.currentTime;
        this.rumbleGain.gain.setTargetAtTime(0.0001, now, 0.08);
        const osc = this.rumbleOsc;
        this.rumbleOsc = null;
        this.rumbleGain = null;
        setTimeout(() => {
          try { osc.stop(); osc.disconnect(); } catch (_) {}
        }, 320);
      } catch (_) {}
    }

    tone(freq, startOffset, duration, type, volume, freqEnd) {
      if (this.muted) return;
      const ctx = this.unlock();
      if (!ctx) return;
      const now = ctx.currentTime + (startOffset || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd) {
        osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume || 0.14, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    }

    /** 오리지널 정류장 안내 방송 차임 ("딩-동!") */
    playAnnounceChime() {
      this.tone(783.99, 0.0, 0.24, 'triangle', 0.18);   // G5
      this.tone(1567.98, 0.0, 0.18, 'sine', 0.06);
      this.tone(1046.5, 0.19, 0.34, 'triangle', 0.2);   // C6
      this.tone(2093.0, 0.19, 0.22, 'sine', 0.05);
    }

    /** 훼이크 안내 방송 ("뚜둥~" 낮은 엇박자 톤) */
    playFakeChime() {
      this.tone(440, 0.0, 0.16, 'sine', 0.11, 392);
      this.tone(329.63, 0.16, 0.24, 'sine', 0.1, 293.66);
    }

    /** 실제 하차벨 누름 ("삐-빅!" + 딸깍) */
    playStopBell() {
      this.tone(180, 0.0, 0.04, 'square', 0.07, 90);     // 물리 딸깍
      this.tone(1480, 0.01, 0.09, 'square', 0.07);       // 삐
      this.tone(1975, 0.07, 0.28, 'sine', 0.18);         // 딩!
      this.tone(2960, 0.07, 0.16, 'triangle', 0.06);
    }

    /** 황금 0.1초 스파클 화음 */
    playGolden() {
      this.playStopBell();
      this.tone(1046.5, 0.14, 0.25, 'triangle', 0.14);
      this.tone(1318.5, 0.21, 0.28, 'triangle', 0.14);
      this.tone(1567.98, 0.28, 0.42, 'triangle', 0.16);
      this.tone(2093.0, 0.34, 0.48, 'sine', 0.1);
    }

    /** 부정 출발 / 훼이크 실수 ("뿌우!") */
    playFoul() {
      this.tone(210, 0.0, 0.18, 'sawtooth', 0.14, 155);
      this.tone(160, 0.14, 0.28, 'sawtooth', 0.15, 110);
    }

    /** 라이벌이 먼저 눌러서 졌을 때 */
    playRivalWin() {
      this.tone(1320, 0.0, 0.08, 'sine', 0.08);
      this.tone(392, 0.1, 0.22, 'triangle', 0.12, 261.6);
    }

    /** 버튼 클릭 UI */
    playClick() {
      this.tone(660, 0.0, 0.05, 'triangle', 0.07, 880);
    }

    /** 게임 완주 팡파르 */
    playFinish(highGrade) {
      const seq = highGrade
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : [523.25, 659.25, 783.99];
      seq.forEach((f, i) => {
        this.tone(f, i * 0.09, 0.34, 'triangle', 0.13);
      });
    }
  }

  global.BusAudio = BusAudio;
})(window);
