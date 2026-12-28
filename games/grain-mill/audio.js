/* 동네 방앗간: Web Audio API 순수 절차적 효과음 엔진 (외부 오디오 파일 0건) */
(function (global) {
  'use strict';

  class MillAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.noiseBuffer = null;
      this.roastTimer = 0;
      this.pressOsc = null;
      this.pressGain = null;
      this.grindOsc = null;
      this.grindGain = null;
      this.grindNoise = null;
      this.grindNoiseGain = null;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      // 1초짜리 화이트 노이즈 버퍼 생성
      const length = this.ctx.sampleRate;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.muted) {
        this.stopPressLoop();
        this.stopGrindLoop();
      }
    }

    isMuted() {
      return this.muted;
    }

    canPlay() {
      if (this.muted) return false;
      this.init();
      return !!(this.ctx && this.ctx.state !== 'closed');
    }

    // 깨/건고추 투입 (와르르 소리)
    playSeedDrop() {
      if (!this.canPlay()) return;
      const now = this.ctx.currentTime;
      for (let i = 0; i < 6; i++) {
        const t = now + i * 0.032 + Math.random() * 0.01;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(620 + Math.random() * 480, t);
        osc.frequency.exponentialRampToValueAtTime(190, t + 0.035);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.045);
      }
    }

    // 깨 볶는 소리 (지글지글 + 타닥타닥 톡톡)
    playRoastSizzle(heatRatio) {
      if (!this.canPlay() || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1800 + heatRatio * 2400, now);
      filter.Q.setValueAtTime(2.2, now);

      const gain = this.ctx.createGain();
      const vol = 0.035 + heatRatio * 0.045;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now, Math.random() * 0.5, 0.15);

      // 가끔 깨 튀는 '톡' 소리
      if (Math.random() < 0.45 + heatRatio * 0.35) {
        const pop = this.ctx.createOscillator();
        const popGain = this.ctx.createGain();
        pop.type = 'sine';
        pop.frequency.setValueAtTime(1200 + Math.random() * 900, now + 0.02);
        pop.frequency.exponentialRampToValueAtTime(320, now + 0.055);
        popGain.gain.setValueAtTime(0.05, now + 0.02);
        popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        pop.connect(popGain);
        popGain.connect(this.ctx.destination);
        pop.start(now + 0.02);
        pop.stop(now + 0.065);
      }
    }

    // 착유기 웅웅 + 기름 쪼르륵 루프 제어
    updatePressLoop(active, pressureRatio, inSweetSpot) {
      if (!active || !this.canPlay()) {
        this.stopPressLoop();
        return;
      }
      const now = this.ctx.currentTime;
      if (!this.pressOsc) {
        this.pressOsc = this.ctx.createOscillator();
        this.pressGain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 340;
        this.pressOsc.type = 'sawtooth';
        this.pressOsc.frequency.value = 72;
        this.pressGain.gain.value = 0.001;
        this.pressOsc.connect(filter);
        filter.connect(this.pressGain);
        this.pressGain.connect(this.ctx.destination);
        this.pressOsc.start();
      }
      const targetFreq = 68 + pressureRatio * 68;
      this.pressOsc.frequency.setTargetAtTime(targetFreq, now, 0.05);
      this.pressGain.gain.setTargetAtTime(0.055, now, 0.04);

      // 적정 압력일 때 기름 쪼르륵 소리 간헐 재생
      if (inSweetSpot && Math.random() < 0.28) {
        this.playOilDrop();
      }
    }

    stopPressLoop() {
      if (this.pressOsc) {
        try {
          const now = this.ctx ? this.ctx.currentTime : 0;
          this.pressGain.gain.setTargetAtTime(0.0001, now, 0.03);
          const osc = this.pressOsc;
          setTimeout(() => {
            try { osc.stop(); osc.disconnect(); } catch (e) {}
          }, 90);
        } catch (e) {}
        this.pressOsc = null;
        this.pressGain = null;
      }
    }

    // 기름 쪼르륵 한 방울
    playOilDrop() {
      if (!this.canPlay()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const base = 520 + Math.random() * 280;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.65, now + 0.055);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    }

    // 고추 제분기 위이잉 루프
    updateGrindLoop(active, finenessRatio) {
      if (!active || !this.canPlay()) {
        this.stopGrindLoop();
        return;
      }
      const now = this.ctx.currentTime;
      if (!this.grindOsc) {
        this.grindOsc = this.ctx.createOscillator();
        this.grindGain = this.ctx.createGain();
        this.grindOsc.type = 'triangle';
        this.grindOsc.frequency.value = 135;
        this.grindGain.gain.value = 0.001;
        this.grindOsc.connect(this.grindGain);
        this.grindGain.connect(this.ctx.destination);
        this.grindOsc.start();

        if (this.noiseBuffer) {
          this.grindNoise = this.ctx.createBufferSource();
          this.grindNoise.buffer = this.noiseBuffer;
          this.grindNoise.loop = true;
          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1100;
          bp.Q.value = 1.4;
          this.grindNoiseGain = this.ctx.createGain();
          this.grindNoiseGain.gain.value = 0.001;
          this.grindNoise.connect(bp);
          bp.connect(this.grindNoiseGain);
          this.grindNoiseGain.connect(this.ctx.destination);
          this.grindNoise.start();
        }
      }
      this.grindOsc.frequency.setTargetAtTime(135 + finenessRatio * 140, now, 0.05);
      this.grindGain.gain.setTargetAtTime(0.05, now, 0.04);
      if (this.grindNoiseGain) {
        this.grindNoiseGain.gain.setTargetAtTime(0.032, now, 0.04);
      }
    }

    stopGrindLoop() {
      if (this.grindOsc) {
        try {
          const osc = this.grindOsc;
          osc.stop();
          osc.disconnect();
        } catch (e) {}
        this.grindOsc = null;
        this.grindGain = null;
      }
      if (this.grindNoise) {
        try {
          const n = this.grindNoise;
          n.stop();
          n.disconnect();
        } catch (e) {}
        this.grindNoise = null;
        this.grindNoiseGain = null;
      }
    }

    // 병 뚜껑 딸깍!
    playCapClick(isPerfect) {
      if (!this.canPlay()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);

      // 두 번째 금속 딸깍
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(isPerfect ? 1560 : 1220, now + 0.045);
      osc2.frequency.exponentialRampToValueAtTime(isPerfect ? 1840 : 960, now + 0.11);
      gain2.gain.setValueAtTime(0.12, now + 0.045);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc2.connect(gain2);
      gain2.connect(this.ctx.destination);
      osc2.start(now + 0.045);
      osc2.stop(now + 0.14);
    }

    // 고춧가루 봉투 지익~ 밀봉
    playBagSeal() {
      if (!this.canPlay() || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(4200, now + 0.14);
      filter.Q.value = 3.5;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now, 0, 0.17);
    }

    // 손님 전달 성공 (따뜻한 한국 5음계 종소리)
    playServeSuccess(combo) {
      if (!this.canPlay()) return;
      const now = this.ctx.currentTime;
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      const baseIdx = Math.min(combo, 3);
      const notes = [scale[baseIdx], scale[baseIdx + 1], scale[baseIdx + 2]];
      notes.forEach((freq, i) => {
        const t = now + i * 0.065;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.25);
      });
    }

    // 공정 완료 띵동
    playStepReady() {
      if (!this.canPlay()) return;
      const now = this.ctx.currentTime;
      [659.25, 880].forEach((freq, i) => {
        const t = now + i * 0.06;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.09, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.19);
      });
    }

    // 경고 / 탄 냄새 / 손님 이탈
    playWarning() {
      if (!this.canPlay()) return;
      const now = this.ctx.currentTime;
      [310, 240].forEach((freq, i) => {
        const t = now + i * 0.09;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.075, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.12);
      });
    }

    // 스테이지 클리어 팡파레
    playStageClear() {
      if (!this.canPlay()) return;
      const now = this.ctx.currentTime;
      const melody = [523.25, 659.25, 783.99, 1046.5];
      melody.forEach((freq, i) => {
        const t = now + i * 0.095;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.13, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.4);
      });
    }

    // 버튼 클릭 피드백
    playClick() {
      if (!this.canPlay()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.03);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    }
  }

  global.MillAudio = new MillAudio();
})(window);
