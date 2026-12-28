(() => {
  'use strict';

  const STORAGE_KEY = 'morning_alarm_war_v1';
  const TOTAL_TIME = 60.0;
  const SNOOZE_TARDINESS_PENALTY = 22;
  const SNOOZE_TIME_PENALTY = 3.0;
  const MATH_WRONG_PENALTY = 10;
  const FAKE_MATCH_PENALTY = 12;

  const ALARMS = [
    { time: '07:00', name: '진짜 일어남 (예고편)', type: 'slide', guide: '슬라이더를 오른쪽 끝까지 밀어 해제하세요', trapTop: false, snoozeSub: '딱 5분만 눈 감으면 개운할 텐데…' },
    { time: '07:02', name: '이번엔 진짜 일어남', type: 'catch', dodges: 1, guide: '도망가는 알람 끄기 버튼을 잡으세요!', trapTop: false, snoozeSub: '2분밖에 안 지났잖아, 괜찮아' },
    { time: '07:05', name: '안 일어나면 오늘 끝', type: 'math', level: 1, guide: '잠 깨는 암산 정답을 고르세요 (1~4)', trapTop: false, snoozeSub: '계산은 5분 뒤에 하는 게 국룰' },
    { time: '07:07', name: '씻는 시간 포기함', type: 'shake', target: 8, guide: '버튼을 빠르게 연타하거나 폰을 흔드세요!', trapTop: false, snoozeSub: '세수는 물티슈로 대체 가능함' },
    { time: '07:10', name: '최종_진짜최종_기상', type: 'match', count: 4, guide: '함정 버튼 사이에서 진짜 해제를 찾으세요!', trapTop: false, snoozeSub: '이불이 당신을 강력하게 지지합니다' },
    { time: '07:13', name: '머리 감기 생략 확정', type: 'catch', dodges: 2, guide: '더 빨라진 알람 끄기 버튼을 잡으세요!', trapTop: false, snoozeSub: '모자 쓰면 아무도 모릅니다' },
    { time: '07:15', name: '택시비 18,000원 경보', type: 'math', level: 2, guide: '뇌를 깨우는 암산 정답을 고르세요 (1~4)', trapTop: false, snoozeSub: '그냥 오늘 택시 플렉스할까…' },
    { time: '07:18', name: '엘리베이터 뛰어야 함', type: 'slide', guide: '함정 위치 주의! 슬라이더를 끝까지 미세요', trapTop: true, snoozeSub: '습관대로 위쪽 누르면 바로 지각!' },
    { time: '07:20', name: '팀장님 눈치 레이더 ON', type: 'shake', target: 12, guide: '전력 질주로 12회 연타해 끄세요!', trapTop: false, snoozeSub: '아직 꿈속이면 출근 안 해도 됨' },
    { time: '07:25', name: '지각 사유서 작성 직전', type: 'match', count: 6, guide: '마지막 관문! 진짜 해제 버튼을 누르세요!', trapTop: true, snoozeSub: '최종 유혹: 지하철 파업 기도하기' }
  ];

  const SNOOZE_QUOTES = [
    '5분 더 자려다 버스 떠남!',
    '그 5분이 30분이 됩니다!',
    '이불이 당신을 포획했습니다!',
    '지각 게이지 수직 상승!',
    '스누즈는 미래의 나에게 떠넘기기!'
  ];

  const DODGE_QUOTES = ['어딜 만져!', '못 잡겠지~', '살짝 비킴!', '조금 더 빠르게!'];
  const FAKE_LABELS = ['5분 뒤 다시', '일단 묵음', '다음에 끄기', '5분만 더', '알람 연기', '잠시 멈춤'];

  // DOM references
  const $ = (id) => document.getElementById(id);
  const dom = {
    phoneFrame: $('phoneFrame'),
    roomBg: $('roomBg'),
    confettiCanvas: $('confettiCanvas'),
    alarmProgressPill: $('alarmProgressPill'),
    comboBadge: $('comboBadge'),
    timerDisplay: $('timerDisplay'),
    muteBtn: $('muteBtn'),
    muteIcon: $('muteIcon'),
    tardinessValue: $('tardinessValue'),
    tardinessFill: $('tardinessFill'),
    tardinessTrack: $('tardinessTrack'),
    startView: $('startView'),
    playView: $('playView'),
    resultView: $('resultView'),
    startBtn: $('startBtn'),
    startBestScore: $('startBestScore'),
    startBestDetail: $('startBestDetail'),
    deskBestScore: $('deskBestScore'),
    deskBestMeta: $('deskBestMeta'),
    toastLayer: $('toastLayer'),
    alarmClockText: $('alarmClockText'),
    alarmName: $('alarmName'),
    missionGuide: $('missionGuide'),
    playStack: $('playStack'),
    missionArena: $('missionArena'),
    snoozeBtn: $('snoozeBtn'),
    snoozeSub: $('snoozeSub'),
    alarmDots: $('alarmDots'),
    resultBadge: $('resultBadge'),
    resultTitle: $('resultTitle'),
    resultComment: $('resultComment'),
    newRecordRibbon: $('newRecordRibbon'),
    resCleared: $('resCleared'),
    resScore: $('resScore'),
    resCombo: $('resCombo'),
    resTime: $('resTime'),
    resSnooze: $('resSnooze'),
    resTardiness: $('resTardiness'),
    resultBestLine: $('resultBestLine'),
    certPreviewImg: $('certPreviewImg'),
    downloadCertBtn: $('downloadCertBtn'),
    retryBtn: $('retryBtn'),
    downloadStatus: $('downloadStatus')
  };

  // Persistent record
  const defaultRecord = {
    bestScore: 0,
    bestCleared: 0,
    bestCombo: 0,
    bestTime: null,
    bestGrade: '',
    plays: 0,
    muted: false
  };

  function loadRecord() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultRecord };
      const parsed = JSON.parse(raw);
      return { ...defaultRecord, ...parsed };
    } catch {
      return { ...defaultRecord };
    }
  }

  function saveRecord(rec) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rec));
    } catch {
      // Ignore storage quota/privacy failures gracefully
    }
  }

  let record = loadRecord();

  // Web Audio API synthesizer (zero external assets)
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.ringInterval = null;
    }

    ensure() {
      if (record.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, startOffset, duration, type = 'sine', gainPeak = 0.14, freqEnd = null) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + startOffset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playAlarmPulse() {
      if (record.muted || state.phase !== 'playing') return;
      const panic = state.tardiness >= 55 || state.timeLeft <= 15;
      const base = panic ? 1040 : 880;
      this.tone(base, 0, 0.08, 'square', 0.045);
      this.tone(base * 1.18, 0.09, 0.08, 'square', 0.04);
      this.tone(base, 0.18, 0.08, 'square', 0.035);
    }

    startRinging() {
      this.stopRinging();
      this.playAlarmPulse();
      this.ringInterval = window.setInterval(() => this.playAlarmPulse(), 1450);
    }

    stopRinging() {
      if (this.ringInterval !== null) {
        clearInterval(this.ringInterval);
        this.ringInterval = null;
      }
    }

    playClear(combo) {
      const boost = Math.min(combo, 10) * 32;
      this.tone(587 + boost, 0, 0.12, 'triangle', 0.16);
      this.tone(880 + boost, 0.08, 0.22, 'sine', 0.18);
    }

    playSnooze() {
      this.tone(170, 0, 0.24, 'sawtooth', 0.15, 92);
      this.tone(130, 0.18, 0.28, 'sawtooth', 0.14, 72);
    }

    playMistake() {
      this.tone(240, 0, 0.12, 'sawtooth', 0.1, 160);
    }

    playDodge() {
      this.tone(520, 0, 0.08, 'sine', 0.11, 780);
    }

    playTap(progress) {
      const freq = 340 + progress * 380;
      this.tone(freq, 0, 0.06, 'triangle', 0.11);
    }

    playVictory() {
      [523, 659, 784, 1046].forEach((f, i) => {
        this.tone(f, i * 0.11, 0.28, 'triangle', 0.16);
      });
    }

    playFail() {
      [392, 330, 262, 196].forEach((f, i) => {
        this.tone(f, i * 0.14, 0.26, 'sawtooth', 0.12, f * 0.88);
      });
    }
  }

  const sfx = new SoundEngine();

  // Game state
  const state = {
    phase: 'start', // start | playing | result
    alarmIndex: 0,
    cleared: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    snoozeHits: 0,
    mistakes: 0,
    tardiness: 0,
    timeLeft: TOTAL_TIME,
    elapsed: 0,
    lastTick: 0,
    rafId: null,
    activeMission: null,
    lastCertDataUrl: '',
    lastResult: null,
    lastShakeAt: 0
  };

  // Confetti particle engine
  const confetti = {
    particles: [],
    rafId: null,
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      dom.confettiCanvas.width = Math.floor(window.innerWidth * dpr);
      dom.confettiCanvas.height = Math.floor(window.innerHeight * dpr);
    },
    burst(count = 70) {
      this.resize();
      const colors = ['#ff5a4e', '#ffbe26', '#2ed89a', '#4db8ff', '#ffffff', '#ff85c0'];
      const w = dom.confettiCanvas.width;
      const h = dom.confettiCanvas.height;
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: w * (0.2 + Math.random() * 0.6),
          y: h * 0.28,
          vx: (Math.random() - 0.5) * 14,
          vy: -8 - Math.random() * 12,
          size: 7 + Math.random() * 8,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.26,
          color: colors[i % colors.length],
          life: 1
        });
      }
      if (!this.rafId) this.loop();
    },
    loop() {
      const ctx = dom.confettiCanvas.getContext('2d');
      const w = dom.confettiCanvas.width;
      const h = dom.confettiCanvas.height;
      ctx.clearRect(0, 0, w, h);
      this.particles = this.particles.filter((p) => p.life > 0.02);
      for (const p of this.particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.38;
        p.rot += p.vrot;
        p.life -= 0.012;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }
      if (this.particles.length > 0) {
        this.rafId = requestAnimationFrame(() => this.loop());
      } else {
        ctx.clearRect(0, 0, w, h);
        this.rafId = null;
      }
    }
  };
  window.addEventListener('resize', () => confetti.resize());

  // UI helpers
  function updateMuteUI() {
    dom.muteIcon.innerHTML = record.muted
      ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M23 9l-6 6M17 9l6 6"/></svg>'
      : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
    dom.muteBtn.setAttribute('aria-label', record.muted ? '소리 켜기' : '소리 끄기');
  }

  function updateBestDisplays() {
    const scoreText = `${record.bestScore.toLocaleString('ko-KR')}점`;
    dom.startBestScore.textContent = scoreText;
    dom.deskBestScore.textContent = scoreText;
    if (record.plays > 0) {
      const timePart = record.bestTime !== null ? ` · ${record.bestTime.toFixed(1)}초` : '';
      const detail = `${record.bestCleared}/10${timePart}`;
      dom.startBestDetail.textContent = detail;
      dom.deskBestMeta.textContent = `${record.bestGrade || '도전 완료'} · ${detail}`;
    } else {
      dom.startBestDetail.textContent = '첫 도전 대기';
      dom.deskBestMeta.textContent = '아직 기록 없음';
    }
  }

  function showView(name) {
    dom.startView.classList.toggle('active', name === 'start');
    dom.playView.classList.toggle('active', name === 'play');
    dom.resultView.classList.toggle('active', name === 'result');
  }

  function showToast(text, kind = 'info') {
    const el = document.createElement('div');
    el.className = `toast-msg ${kind}`;
    el.textContent = text;
    dom.toastLayer.appendChild(el);
    window.setTimeout(() => el.remove(), 1080);
  }

  function triggerPhoneClass(cls, ms = 360) {
    dom.phoneFrame.classList.remove(cls);
    void dom.phoneFrame.offsetWidth;
    dom.phoneFrame.classList.add(cls);
    window.setTimeout(() => dom.phoneFrame.classList.remove(cls), ms);
  }

  function updateMood() {
    document.body.classList.remove('mood-dawn', 'mood-sunrise', 'mood-morning', 'mood-panic');
    if (state.phase === 'playing') {
      if (state.tardiness >= 66 || state.timeLeft <= 12) {
        document.body.classList.add('mood-panic');
      } else if (state.cleared >= 7) {
        document.body.classList.add('mood-morning');
      } else if (state.cleared >= 3) {
        document.body.classList.add('mood-sunrise');
      } else {
        document.body.classList.add('mood-dawn');
      }
    } else if (state.phase === 'result' && state.lastResult && state.lastResult.success) {
      document.body.classList.add('mood-morning');
    } else {
      document.body.classList.add('mood-dawn');
    }
  }

  function renderHud() {
    dom.alarmProgressPill.textContent = `${state.cleared} / ${ALARMS.length}`;
    dom.timerDisplay.textContent = `${Math.max(0, state.timeLeft).toFixed(1)}s`;
    dom.timerDisplay.classList.toggle('urgent', state.phase === 'playing' && state.timeLeft <= 15);
    const t = Math.min(100, Math.round(state.tardiness));
    dom.tardinessValue.textContent = `${t}%`;
    dom.tardinessFill.style.width = `${t}%`;
    dom.tardinessTrack.setAttribute('aria-valuenow', String(t));

    if (state.combo >= 2 && state.phase === 'playing') {
      dom.comboBadge.textContent = `x${state.combo}`;
      dom.comboBadge.classList.remove('hidden');
    } else {
      dom.comboBadge.classList.add('hidden');
    }
    updateMood();
  }

  function renderAlarmDots() {
    dom.alarmDots.innerHTML = '';
    ALARMS.forEach((_, idx) => {
      const dot = document.createElement('span');
      dot.className = 'alarm-dot';
      if (idx < state.cleared) dot.classList.add('done');
      else if (idx === state.alarmIndex && state.phase === 'playing') dot.classList.add('active');
      dom.alarmDots.appendChild(dot);
    });
  }

  // Mission builders
  function buildCatchMission(alarm) {
    let dodgesLeft = alarm.dodges || 1;
    const wrap = document.createElement('div');
    wrap.className = 'catch-wrap';

    const status = document.createElement('div');
    status.className = 'catch-status';
    status.textContent = `도망 회피 남음: ${dodgesLeft}회`;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'catch-btn';
    btn.textContent = '알람 끄기!';
    btn.style.left = 'calc(50% - 63px)';
    btn.style.top = 'calc(54% - 24px)';

    function moveRandomly() {
      const bw = btn.offsetWidth || 138;
      const bh = btn.offsetHeight || 52;
      const maxX = Math.max(8, wrap.clientWidth - bw - 8);
      const minY = 38;
      const maxY = Math.max(minY + 8, wrap.clientHeight - bh - 8);
      const curX = parseFloat(btn.style.left) || 0;
      const curY = parseFloat(btn.style.top) || 0;
      let nextX = 8 + Math.random() * Math.max(0, maxX - 8);
      let nextY = minY + Math.random() * Math.max(0, maxY - minY);
      if (Math.hypot(nextX - curX, nextY - curY) < 70) {
        nextX = maxX > 16 ? ((curX + maxX * 0.55) % maxX) : 8;
      }
      btn.style.left = `${Math.round(nextX)}px`;
      btn.style.top = `${Math.round(nextY)}px`;
    }

    function activate() {
      if (state.phase !== 'playing') return;
      if (dodgesLeft > 0) {
        dodgesLeft -= 1;
        sfx.playDodge();
        moveRandomly();
        if (dodgesLeft === 0) {
          status.textContent = '지금이야! 잡아서 끄세요!';
          btn.textContent = '진짜 끄기!';
          btn.classList.add('final');
        } else {
          status.textContent = `도망 회피 남음: ${dodgesLeft}회`;
        }
        showToast(DODGE_QUOTES[Math.floor(Math.random() * DODGE_QUOTES.length)], 'info');
      } else {
        completeCurrentAlarm();
      }
    }

    btn.addEventListener('click', activate);
    wrap.append(status, btn);
    dom.missionArena.appendChild(wrap);

    state.activeMission = {
      type: 'catch',
      onKey: (key) => {
        if (key === ' ' || key === 'Enter') activate();
      }
    };
  }

  function buildSlideMission() {
    const wrap = document.createElement('div');
    wrap.className = 'slide-wrap';

    const track = document.createElement('div');
    track.className = 'slide-track';

    const progress = document.createElement('div');
    progress.className = 'slide-progress';

    const label = document.createElement('div');
    label.className = 'slide-label';
    label.textContent = '>>> 밀어서 알람 해제 >>>';

    const knob = document.createElement('div');
    knob.className = 'slide-knob';
    knob.setAttribute('role', 'slider');
    knob.setAttribute('aria-label', '밀어서 알람 해제');
    knob.setAttribute('aria-valuemin', '0');
    knob.setAttribute('aria-valuemax', '100');
    knob.setAttribute('aria-valuenow', '0');
    knob.textContent = '➜';

    const hint = document.createElement('div');
    hint.className = 'slide-hint';
    hint.textContent = '드래그하거나 키보드 → / D 키를 연타하세요';

    track.append(progress, label, knob);
    wrap.append(track, hint);
    dom.missionArena.appendChild(wrap);

    let pct = 0;
    let dragging = false;
    let startX = 0;
    let startPct = 0;
    let lastTickPct = 0;

    function applyPct(next) {
      pct = Math.max(0, Math.min(100, next));
      const maxOffset = Math.max(10, track.clientWidth - knob.offsetWidth - 12);
      knob.style.left = `${6 + (maxOffset * pct) / 100}px`;
      progress.style.width = `${pct}%`;
      knob.setAttribute('aria-valuenow', String(Math.round(pct)));
      if (Math.abs(pct - lastTickPct) >= 18) {
        lastTickPct = pct;
        sfx.playTap(pct / 100);
      }
      if (pct >= 84 && state.phase === 'playing') {
        dragging = false;
        completeCurrentAlarm();
      }
    }

    const onDown = (e) => {
      if (state.phase !== 'playing') return;
      dragging = true;
      startX = e.clientX;
      startPct = pct;
      if (knob.setPointerCapture) {
        try { knob.setPointerCapture(e.pointerId); } catch {}
      }
    };

    const onMove = (e) => {
      if (!dragging || state.phase !== 'playing') return;
      const maxOffset = Math.max(10, track.clientWidth - knob.offsetWidth - 12);
      const deltaPct = ((e.clientX - startX) / maxOffset) * 100;
      applyPct(startPct + deltaPct);
    };

    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      if (pct < 84) applyPct(0);
    };

    knob.addEventListener('pointerdown', onDown);
    knob.addEventListener('pointermove', onMove);
    knob.addEventListener('pointerup', onUp);
    knob.addEventListener('pointercancel', onUp);
    track.addEventListener('pointerdown', (e) => {
      if (e.target === knob) return;
      if (state.phase !== 'playing') return;
      const rect = track.getBoundingClientRect();
      const ratio = ((e.clientX - rect.left - 32) / Math.max(10, rect.width - 64)) * 100;
      applyPct(Math.max(pct + 24, ratio));
    });

    state.activeMission = {
      type: 'slide',
      onKey: (key) => {
        if (key === 'ArrowRight' || key === 'd' || key === 'D') {
          applyPct(pct + 30);
        }
      }
    };
  }

  function buildMathMission(alarm) {
    const level = alarm.level || 1;
    let a, b, op, answer;
    if (level === 1) {
      a = 11 + Math.floor(Math.random() * 14);
      b = 6 + Math.floor(Math.random() * 13);
      op = '+';
      answer = a + b;
    } else {
      const mode = Math.random() < 0.5 ? 'mul' : 'sub';
      if (mode === 'mul') {
        a = 4 + Math.floor(Math.random() * 6);
        b = 4 + Math.floor(Math.random() * 6);
        op = '×';
        answer = a * b;
      } else {
        a = 28 + Math.floor(Math.random() * 25);
        b = 9 + Math.floor(Math.random() * 15);
        op = '-';
        answer = a - b;
      }
    }

    const choices = new Set([answer]);
    while (choices.size < 4) {
      const offset = (Math.floor(Math.random() * 7) + 1) * (Math.random() < 0.5 ? 1 : -1);
      const candidate = answer + offset;
      if (candidate > 0) choices.add(candidate);
    }
    const shuffled = Array.from(choices).sort(() => Math.random() - 0.5);

    const wrap = document.createElement('div');
    wrap.className = 'math-wrap';

    const q = document.createElement('div');
    q.className = 'math-question';
    q.textContent = `${a} ${op} ${b} = ?`;

    const grid = document.createElement('div');
    grid.className = 'math-options';

    const buttons = [];
    shuffled.forEach((val, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'math-btn';
      btn.innerHTML = `<span class="math-key">${idx + 1}</span>${val}`;
      btn.addEventListener('click', () => pick(val));
      grid.appendChild(btn);
      buttons.push({ btn, val });
    });

    function pick(val) {
      if (state.phase !== 'playing') return;
      if (val === answer) {
        completeCurrentAlarm();
      } else {
        state.mistakes += 1;
        state.combo = 0;
        addTardiness(MATH_WRONG_PENALTY, '오답! 아직 꿈속이신가요? (+10%)');
        sfx.playMistake();
        triggerPhoneClass('shake-hard', 320);
        renderHud();
      }
    }

    wrap.append(q, grid);
    dom.missionArena.appendChild(wrap);

    state.activeMission = {
      type: 'math',
      onKey: (key) => {
        const idx = Number(key) - 1;
        if (idx >= 0 && idx < buttons.length) {
          pick(buttons[idx].val);
        }
      }
    };
  }

  function buildShakeMission(alarm) {
    const target = alarm.target || 10;
    let count = 0;

    const wrap = document.createElement('div');
    wrap.className = 'shake-wrap';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'shake-btn';
    btn.innerHTML = `<span class="shake-btn-icon">📳</span><span class="shake-btn-label">연타 해제!</span><span class="shake-count">${count} / ${target}</span>`;
    const countEl = btn.querySelector('.shake-count');

    const track = document.createElement('div');
    track.className = 'shake-bar-track';
    const fill = document.createElement('div');
    fill.className = 'shake-bar-fill';
    track.appendChild(fill);

    function hit() {
      if (state.phase !== 'playing') return;
      count += 1;
      const pct = Math.min(100, (count / target) * 100);
      countEl.textContent = `${Math.min(count, target)} / ${target}`;
      fill.style.width = `${pct}%`;
      sfx.playTap(pct / 100);
      triggerPhoneClass('shake-tap', 120);
      if (count >= target) {
        completeCurrentAlarm();
      }
    }

    btn.addEventListener('click', hit);
    wrap.append(btn, track);
    dom.missionArena.appendChild(wrap);

    state.activeMission = {
      type: 'shake',
      onShake: hit,
      onKey: (key) => {
        if (key === ' ' || key === 'Enter') hit();
      }
    };
  }

  function buildMatchMission(alarm) {
    const count = alarm.count || 4;
    const realIndex = Math.floor(Math.random() * count);
    const wrap = document.createElement('div');
    wrap.className = 'match-wrap';

    const shuffledFakes = [...FAKE_LABELS].sort(() => Math.random() - 0.5);
    let fakePtr = 0;
    const actions = [];

    for (let i = 0; i < count; i++) {
      const isReal = i === realIndex;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = isReal ? 'match-btn real' : 'match-btn';
      const label = isReal ? '진짜 알람 해제' : shuffledFakes[fakePtr++ % shuffledFakes.length];
      btn.innerHTML = `<span class="match-key">${i + 1}</span>${label}`;
      const act = () => {
        if (state.phase !== 'playing') return;
        if (isReal) {
          completeCurrentAlarm();
        } else {
          state.mistakes += 1;
          state.combo = 0;
          addTardiness(FAKE_MATCH_PENALTY, '함정 버튼! 지각 +12%');
          sfx.playMistake();
          triggerPhoneClass('shake-hard', 320);
          renderHud();
        }
      };
      btn.addEventListener('click', act);
      actions.push(act);
      wrap.appendChild(btn);
    }

    dom.missionArena.appendChild(wrap);

    state.activeMission = {
      type: 'match',
      onKey: (key) => {
        const idx = Number(key) - 1;
        if (idx >= 0 && idx < actions.length) actions[idx]();
      }
    };
  }

  function mountCurrentAlarm() {
    const alarm = ALARMS[state.alarmIndex];
    if (!alarm) return;
    dom.alarmClockText.textContent = alarm.time;
    dom.alarmName.textContent = alarm.name;
    dom.missionGuide.textContent = alarm.guide;
    dom.snoozeSub.textContent = alarm.snoozeSub;
    dom.playStack.classList.toggle('trap-top', Boolean(alarm.trapTop));
    dom.missionArena.innerHTML = '';

    if (alarm.type === 'catch') buildCatchMission(alarm);
    else if (alarm.type === 'slide') buildSlideMission(alarm);
    else if (alarm.type === 'math') buildMathMission(alarm);
    else if (alarm.type === 'shake') buildShakeMission(alarm);
    else buildMatchMission(alarm);

    renderAlarmDots();
    renderHud();
  }

  function addTardiness(amount, message) {
    state.tardiness = Math.min(100, state.tardiness + amount);
    showToast(message, 'bad');
    if (state.tardiness >= 100) {
      finishGame(false, 'tardiness');
    }
  }

  function handleSnoozeHit() {
    if (state.phase !== 'playing') return;
    state.snoozeHits += 1;
    state.combo = 0;
    state.timeLeft = Math.max(0, state.timeLeft - SNOOZE_TIME_PENALTY);
    sfx.playSnooze();
    triggerPhoneClass('shake-hard', 360);
    triggerPhoneClass('flash-snooze', 360);
    const quote = SNOOZE_QUOTES[Math.floor(Math.random() * SNOOZE_QUOTES.length)];
    addTardiness(SNOOZE_TARDINESS_PENALTY, `${quote} (-3초 · +22%)`);
    if (state.phase === 'playing' && state.timeLeft <= 0) {
      finishGame(false, 'timeout');
    }
    renderHud();
  }

  function completeCurrentAlarm() {
    if (state.phase !== 'playing') return;
    state.cleared += 1;
    state.combo += 1;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;

    const gained = 150 + state.combo * 35;
    state.score += gained;
    sfx.playClear(state.combo);
    triggerPhoneClass('flash-clear', 280);
    showToast(
      state.combo >= 2 ? `해제 완료! +${gained}점 (${state.combo}콤보)` : `해제 완료! +${gained}점`,
      'good'
    );

    if (state.cleared >= ALARMS.length) {
      finishGame(true, 'cleared');
      return;
    }

    state.alarmIndex += 1;
    mountCurrentAlarm();
  }

  function computeGrade(success, reason) {
    if (success && state.snoozeHits === 0 && state.tardiness === 0) {
      return {
        grade: '칼기상 프로',
        certTitle: '칼기상 프로 인증서',
        stampTop: '칼기상',
        stampBot: '완벽제압',
        comment: '스누즈 유혹을 0회로 짓밟은 인간 알람 시계입니다!'
      };
    }
    if (success && state.timeLeft >= 20) {
      return {
        grade: '아침의 지배자',
        certTitle: '칼기상 프로 인증서',
        stampTop: '기상',
        stampBot: '성공인증',
        comment: '씻고 여유롭게 아침 커피까지 가능한 수준입니다.'
      };
    }
    if (success) {
      return {
        grade: '아슬아슬 출근러',
        certTitle: '기상 전쟁 생존 인증서',
        stampTop: '생존',
        stampBot: '통과완료',
        comment: '지각 직전에 극적으로 이불 중력을 탈출했습니다!'
      };
    }
    if (reason === 'tardiness') {
      return {
        grade: '스누즈 중독자',
        certTitle: '이불 속 포획 인증서',
        stampTop: '지각',
        stampBot: '위험경보',
        comment: '노란색 5분 뒤 다시 울림 버튼과 너무 친하셨습니다.'
      };
    }
    return {
      grade: '이불 속 영혼',
      certTitle: '아침 기상 재도전장',
      stampTop: '시간',
      stampBot: '초과됨',
      comment: '알람은 이겼고 당신은 조금 더 잤습니다. 다시 도전!'
    };
  }

  // Generate 1080x1350 PNG certificate on offscreen Canvas
  function generateCertificate(res) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const font = 'system-ui, "Noto Sans CJK KR", "Malgun Gothic", sans-serif';

    // Warm cream background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, res.success ? '#fff9ee' : '#fff3f2');
    bgGrad.addColorStop(1, res.success ? '#ffefd4' : '#ffe4e6');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle sunburst rays behind emblem
    ctx.save();
    ctx.translate(W / 2, 250);
    ctx.fillStyle = res.success ? 'rgba(255, 190, 38, 0.13)' : 'rgba(255, 71, 87, 0.09)';
    for (let i = 0; i < 16; i++) {
      ctx.rotate((Math.PI * 2) / 16);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-42, -520);
      ctx.lineTo(42, -520);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Outer & inner ornate borders
    ctx.strokeStyle = res.success ? '#1e2245' : '#6c1e2a';
    ctx.lineWidth = 18;
    ctx.strokeRect(42, 42, W - 84, H - 84);

    ctx.strokeStyle = res.success ? '#ffbe26' : '#ff5a4e';
    ctx.lineWidth = 6;
    ctx.strokeRect(72, 72, W - 144, H - 144);

    // Top banner pill
    ctx.fillStyle = res.success ? '#1e2245' : '#6c1e2a';
    roundRect(ctx, W / 2 - 220, 114, 440, 56, 28);
    ctx.fill();
    ctx.fillStyle = '#ffd56b';
    ctx.font = `800 26px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('지각방지위원회 비공식 인증', W / 2, 143);

    // Alarm clock vector emblem
    drawClockEmblem(ctx, W / 2, 268, 72, res.success);

    // Main title
    ctx.fillStyle = res.success ? '#1e2245' : '#6c1e2a';
    ctx.font = `900 72px ${font}`;
    ctx.fillText(res.certTitle, W / 2, 412);

    ctx.fillStyle = res.success ? '#e24b3f' : '#c02d3e';
    ctx.font = `900 40px ${font}`;
    ctx.fillText(`등급: ${res.grade}`, W / 2, 488);

    // Subtitle line
    ctx.strokeStyle = 'rgba(30, 34, 69, 0.2)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(150, 540);
    ctx.lineTo(W - 150, 540);
    ctx.stroke();

    // Citation text
    ctx.fillStyle = '#2d3258';
    ctx.font = `600 32px ${font}`;
    ctx.fillText('위 사람은 07:00부터 07:25까지 울리는', W / 2, 606);
    ctx.fillText('아침 알람 10개 60초 기상 전쟁에 참가하여', W / 2, 654);
    ctx.fillStyle = res.success ? '#0f7f56' : '#a82233';
    ctx.font = `800 34px ${font}`;
    ctx.fillText(`총 ${res.cleared} / 10개 알람을 제압하였기에 이를 인증합니다.`, W / 2, 706);

    // 2x2 Stats Grid
    const stats = [
      { label: '최종 점수', value: `${res.score.toLocaleString('ko-KR')}점`, color: '#1e2245' },
      { label: '최대 콤보', value: `x${res.maxCombo}`, color: '#e24b3f' },
      { label: '소요 시간', value: `${res.elapsed.toFixed(1)}초`, color: '#146cb5' },
      { label: '스누즈 함정', value: `${res.snoozeHits}회`, color: res.snoozeHits === 0 ? '#0f7f56' : '#c95e00' }
    ];

    const boxW = 392;
    const boxH = 148;
    const gapX = 32;
    const gapY = 26;
    const startX = (W - (boxW * 2 + gapX)) / 2;
    const startY = 768;

    stats.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = startX + col * (boxW + gapX);
      const y = startY + row * (boxH + gapY);

      ctx.fillStyle = '#ffffff';
      roundRect(ctx, x, y, boxW, boxH, 24);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30, 34, 69, 0.14)';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#687096';
      ctx.font = `700 26px ${font}`;
      ctx.fillText(st.label, x + boxW / 2, y + 48);

      ctx.fillStyle = st.color;
      ctx.font = `900 48px ${font}`;
      ctx.fillText(st.value, x + boxW / 2, y + 104);
    });

    // Witty comment
    ctx.fillStyle = '#3a3f66';
    ctx.font = `700 29px ${font}`;
    ctx.fillText(`“${res.comment}”`, W / 2, 1138);

    // Date & Footer
    const now = new Date();
    const dateStr = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일`;
    ctx.fillStyle = '#1e2245';
    ctx.font = `800 30px ${font}`;
    ctx.fillText(dateStr, W / 2, 1206);

    ctx.fillStyle = '#6a7196';
    ctx.font = `700 24px ${font}`;
    ctx.fillText('아침 알람 10개 60초 기상 전쟁 · memezip.me', W / 2, 1260);

    // Red official-style stamp
    ctx.save();
    ctx.translate(W - 196, 1188);
    ctx.rotate(-0.18);
    ctx.strokeStyle = '#d9363e';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#d9363e';
    ctx.font = `900 30px ${font}`;
    ctx.fillText(res.stampTop, 0, -18);
    ctx.fillText(res.stampBot, 0, 22);
    ctx.restore();

    return canvas.toDataURL('image/png');
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawClockEmblem(ctx, cx, cy, r, success) {
    ctx.save();
    ctx.strokeStyle = '#ffbe26';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.85, cy - r * 0.72);
    ctx.lineTo(cx - r * 0.45, cy - r * 1.05);
    ctx.moveTo(cx + r * 0.85, cy - r * 0.72);
    ctx.lineTo(cx + r * 0.45, cy - r * 1.05);
    ctx.stroke();

    ctx.fillStyle = success ? '#2ed89a' : '#ff5a4e';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fffaf2';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.76, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1e2245';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.46);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + r * 0.36, cy + r * 0.2);
    ctx.stroke();
    ctx.restore();
  }

  function finishGame(success, reason) {
    if (state.phase === 'result') return;
    state.phase = 'result';
    sfx.stopRinging();
    if (state.rafId !== null) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }

    const timeBonus = success ? Math.round(state.timeLeft * 35) : 0;
    const noSnoozeBonus = success && state.snoozeHits === 0 ? 500 : 0;
    const totalScore = state.score + timeBonus + noSnoozeBonus;
    state.score = totalScore;

    const gradeInfo = computeGrade(success, reason);
    const res = {
      success,
      reason,
      cleared: state.cleared,
      score: totalScore,
      maxCombo: state.maxCombo,
      elapsed: Math.min(TOTAL_TIME, state.elapsed),
      snoozeHits: state.snoozeHits,
      tardiness: Math.min(100, Math.round(state.tardiness)),
      ...gradeInfo
    };
    state.lastResult = res;

    // Update persistent best record
    let isNewRecord = false;
    record.plays += 1;
    if (totalScore > record.bestScore) {
      record.bestScore = totalScore;
      record.bestGrade = gradeInfo.grade;
      isNewRecord = true;
    }
    if (state.cleared > record.bestCleared) {
      record.bestCleared = state.cleared;
    }
    if (state.maxCombo > record.bestCombo) {
      record.bestCombo = state.maxCombo;
    }
    if (success && (record.bestTime === null || res.elapsed < record.bestTime)) {
      record.bestTime = Number(res.elapsed.toFixed(1));
    }
    saveRecord(record);
    updateBestDisplays();

    // Result DOM
    dom.resultBadge.textContent = success ? '기상 성공!' : '지각 경보!';
    dom.resultBadge.classList.toggle('fail', !success);
    dom.resultTitle.textContent = gradeInfo.grade;
    dom.resultComment.textContent = gradeInfo.comment;
    dom.newRecordRibbon.classList.toggle('hidden', !isNewRecord);

    dom.resCleared.textContent = `${res.cleared} / ${ALARMS.length}`;
    dom.resScore.textContent = `${res.score.toLocaleString('ko-KR')}점`;
    dom.resCombo.textContent = `x${res.maxCombo}`;
    dom.resTime.textContent = `${res.elapsed.toFixed(1)}초`;
    dom.resSnooze.textContent = `${res.snoozeHits}회`;
    dom.resTardiness.textContent = `${res.tardiness}%`;
    dom.resultBestLine.textContent = `저장된 최고 기록: ${record.bestScore.toLocaleString('ko-KR')}점 (${record.bestCleared}/10)`;
    dom.downloadStatus.textContent = '';

    // Certificate PNG
    state.lastCertDataUrl = generateCertificate(res);
    dom.certPreviewImg.src = state.lastCertDataUrl;

    showView('result');
    renderHud();

    if (success) {
      sfx.playVictory();
      confetti.burst(85);
    } else {
      sfx.playFail();
    }
  }

  function tick(now) {
    if (state.phase !== 'playing') return;
    const dt = Math.min(0.1, Math.max(0, (now - state.lastTick) / 1000));
    state.lastTick = now;
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    state.elapsed += dt;

    if (state.timeLeft <= 0) {
      finishGame(false, 'timeout');
      return;
    }

    renderHud();
    state.rafId = requestAnimationFrame(tick);
  }

  function startGame() {
    state.phase = 'playing';
    state.alarmIndex = 0;
    state.cleared = 0;
    state.score = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.snoozeHits = 0;
    state.mistakes = 0;
    state.tardiness = 0;
    state.timeLeft = TOTAL_TIME;
    state.elapsed = 0;
    state.lastResult = null;
    dom.toastLayer.innerHTML = '';

    showView('play');
    mountCurrentAlarm();
    sfx.ensure();
    sfx.startRinging();

    state.lastTick = performance.now();
    if (state.rafId !== null) cancelAnimationFrame(state.rafId);
    state.rafId = requestAnimationFrame(tick);
  }

  function downloadCertificate() {
    if (!state.lastCertDataUrl) return;
    const a = document.createElement('a');
    a.href = state.lastCertDataUrl;
    a.download = 'morning-alarm-certificate.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    dom.downloadStatus.textContent = '1080×1350 인증서 PNG 다운로드를 시작했습니다!';
  }

  // Event bindings
  dom.startBtn.addEventListener('click', startGame);
  dom.retryBtn.addEventListener('click', startGame);
  dom.snoozeBtn.addEventListener('click', handleSnoozeHit);
  dom.downloadCertBtn.addEventListener('click', downloadCertificate);
  dom.muteBtn.addEventListener('click', () => {
    record.muted = !record.muted;
    saveRecord(record);
    updateMuteUI();
    if (record.muted) sfx.stopRinging();
    else if (state.phase === 'playing') sfx.startRinging();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') {
      dom.muteBtn.click();
      return;
    }
    if (state.phase === 'start' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      startGame();
      return;
    }
    if (state.phase === 'playing' && state.activeMission && state.activeMission.onKey) {
      if ([' ', 'ArrowRight', 'Enter'].includes(e.key)) e.preventDefault();
      state.activeMission.onKey(e.key);
    }
  });

  // Optional mobile accelerometer shake support
  window.addEventListener('devicemotion', (e) => {
    if (state.phase !== 'playing' || !state.activeMission || !state.activeMission.onShake) return;
    const acc = e.accelerationIncludingGravity;
    if (!acc) return;
    const mag = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
    const now = performance.now();
    if (mag > 22 && now - state.lastShakeAt > 140) {
      state.lastShakeAt = now;
      state.activeMission.onShake();
    }
  });

  // Init
  updateMuteUI();
  updateBestDisplays();
  renderHud();
  confetti.resize();

  // Lightweight state hook for inspection (read-only)
  window.__MORNING_ALARM__ = {
    getState: () => ({
      phase: state.phase,
      alarmIndex: state.alarmIndex,
      cleared: state.cleared,
      score: state.score,
      combo: state.combo,
      maxCombo: state.maxCombo,
      snoozeHits: state.snoozeHits,
      tardiness: state.tardiness,
      timeLeft: Number(state.timeLeft.toFixed(2)),
      missionType: state.activeMission ? state.activeMission.type : null
    })
  };
})();
