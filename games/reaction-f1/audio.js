(() => {
  const MUTE_KEY = "reaction_f1_muted";
  let ctx = null;
  let muted = false;

  try {
    muted = localStorage.getItem(MUTE_KEY) === "1";
  } catch (_) {
    muted = false;
  }

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = "sine", gainPeak = 0.14, delay = 0) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  window.ReactionAudio = {
    isMuted() {
      return muted;
    },
    setMuted(next) {
      muted = Boolean(next);
      try {
        localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
      } catch (_) {}
      return muted;
    },
    unlock() {
      ensureContext();
    },
    lightBeep(index) {
      // Classic F1 countdown beep (subtle pitch rise per pod)
      const freqs = [440, 466, 494, 523, 554];
      tone(freqs[index] || 480, 0.095, "triangle", 0.14);
    },
    lightsOut() {
      // Sharp dual-tone start signal
      tone(880, 0.14, "sine", 0.16, 0);
      tone(1318.5, 0.18, "triangle", 0.12, 0.015);
    },
    jumpStart() {
      // Warning double buzz
      tone(155, 0.16, "sawtooth", 0.13, 0);
      tone(130, 0.22, "sawtooth", 0.14, 0.14);
    },
    roundClear(ms) {
      if (ms < 210) {
        tone(784, 0.09, "sine", 0.12, 0);
        tone(1046.5, 0.14, "sine", 0.12, 0.07);
      } else {
        tone(587, 0.11, "sine", 0.11, 0);
      }
    },
    finishFanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => tone(n, 0.16, "triangle", 0.12, idx * 0.075));
    }
  };
})();
