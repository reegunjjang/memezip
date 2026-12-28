// K-헬스장 PT 지옥: 득근 타이밍 생존기 — 핵심 게임 엔진 & UI 컨트롤러

import { EXERCISES, STAGES, pickLine, getEndlessSegment, getGradeInfo } from './stages.js?v=224893b8';
import { gymAudio } from './audio.js?v=224893b8';
import { loadSave, persistSave, recordStageClear, recordEndlessRun, getSummaryStats } from './storage.js?v=224893b8';
import { GymRenderer } from './renderer.js?v=224893b8';
import { renderCertificateCanvas, downloadCertificatePng } from './certificate.js?v=224893b8';

const $ = (sel) => document.querySelector(sel);

class GymPTGame {
  constructor() {
    this.save = loadSave();
    gymAudio.setMuted(this.save.muted);

    this.canvas = $('#game-canvas');
    this.renderer = new GymRenderer(this.canvas);

    this.state = this.createEmptyState();
    this.isHolding = false;
    this.lastFrame = 0;
    this.rafId = null;

    this.bindUI();
    this.updateHeaderAndMap();
    this.syncMuteButton();
    this.startLoop();

    // Expose read-only inspection helper for debugging/QA
    window.__GYM_PT__ = {
      getState: () => ({
        mode: this.state.mode,
        stageId: this.state.stage ? this.state.stage.id : null,
        currentType: this.state.currentType,
        segmentIndex: this.state.segmentIndex,
        repsDone: this.state.repsDone,
        targetReps: this.state.targetReps,
        oneMoreActive: this.state.oneMoreActive,
        oneMoreRemaining: this.state.oneMoreRemaining,
        stamina: Math.round(this.state.stamina),
        score: Math.round(this.state.score),
        combo: this.state.combo,
        save: this.save,
        squat: this.state.squat,
        bench: this.state.bench,
        pullup: this.state.pullup,
        treadmill: {
          elapsed: this.state.treadmill.elapsed,
          runnerPos: this.state.treadmill.runnerPos,
          nextNoteDt: (() => {
            const n = this.state.treadmill.notes.find((x) => !x.hit && !x.missed);
            return n ? n.time - this.state.treadmill.elapsed : null;
          })()
        },
        plank: this.state.plank
      }),
      pressAction: () => this.handleActionDown(),
      releaseAction: () => this.handleActionUp(),
      stepFrame: (dt = 1 / 60) => {
        this.update(dt);
        this.renderer.render(this.state);
      }
    };
  }

  createEmptyState() {
    return {
      mode: 'idle', // 'idle' | 'campaign' | 'endless' | 'result'
      stage: null,
      segments: [],
      segmentIndex: 0,
      currentType: null,
      weightLabel: '철근휘트니스 본점',
      weightKg: 60,
      stamina: 100,
      maxStamina: 100,
      score: 0,
      combo: 0,
      maxCombo: 0,
      repsDone: 0,
      targetReps: 0,
      totalRepsInRun: 0,
      perfectHits: 0,
      goodHits: 0,
      missHits: 0,
      oneMoreTriggered: false,
      oneMoreActive: false,
      oneMoreRemaining: 0,
      endlessRound: 0,
      time: 0,
      shake: 0,
      actionFlash: 0,
      trainerMood: 'normal', // 'normal' | 'happy' | 'angry'
      trainerMoodTimer: 0,
      bannerTimer: 0,
      bannerTitle: '',
      bannerSub: '',
      bannerColor: '#c8ff2e',
      particles: [],
      callouts: [],
      hitCooldown: 0,
      squat: { cursor: 0.1, dir: 1, phase: 0.1, speed: 1.1, perfectCenter: 0.72, perfectWidth: 0.16, goodWidth: 0.32, variableTempo: false },
      bench: { cursor: 0.1, dir: 1, phase: 0.5, speed: 1.2, perfectCenter: 0.5, perfectWidth: 0.15, goodWidth: 0.3, stalled: false, stallProgress: 0, stallTimer: 0, stallTaps: 6, stallChance: 0.25, stalledOnce: false },
      pullup: { height: 0, holdProgress: 0, gravity: 0.58, tapPower: 0.22, holdTime: 0.22, repTime: 0 },
      treadmill: { elapsed: 0, bpm: 110, incline: 12, speedKmh: 11.5, beltOffset: 0, stridePhase: 0, runnerPos: 0.65, notes: [], perfectWindow: 0.11, goodWindow: 0.21 },
      plank: { pos: 0.5, vel: 0, zoneCenter: 0.5, zoneSize: 0.28, driftSpeed: 0.75, gravity: 0.78, liftForce: 1.56, heldSec: 0, targetSec: 12, inZone: true, pokeTimer: 4, pokeInterval: 4, tickAccum: 0 }
    };
  }

  bindUI() {
    // Primary action button (supports touch + mouse seamlessly)
    const actionBtn = $('#btn-action');
    const onDown = (e) => {
      if (e.cancelable) e.preventDefault();
      this.handleActionDown();
    };
    const onUp = (e) => {
      if (e.cancelable) e.preventDefault();
      this.handleActionUp();
    };

    actionBtn.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    // Canvas direct tap/hold during gameplay
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.state.mode === 'campaign' || this.state.mode === 'endless') {
        if (e.cancelable) e.preventDefault();
        this.handleActionDown();
      }
    });

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyZ') {
        e.preventDefault();
        if (!e.repeat) {
          if (this.state.mode === 'campaign' || this.state.mode === 'endless') {
            this.handleActionDown();
          } else if (this.state.mode === 'result' && !$('#cert-modal').classList.contains('open')) {
            this.retryCurrent();
          }
        }
      } else if (e.code === 'KeyR') {
        if (this.state.mode === 'campaign' || this.state.mode === 'endless' || this.state.mode === 'result') {
          e.preventDefault();
          this.retryCurrent();
        }
      } else if (e.code === 'KeyM') {
        this.toggleMute();
      } else if (e.code === 'Escape') {
        this.closeModals();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyZ') {
        this.handleActionUp();
      }
    });

    // Header buttons
    $('#btn-mute').addEventListener('click', () => this.toggleMute());
    $('#btn-map').addEventListener('click', () => this.openStageMap());
    $('#btn-retry-top').addEventListener('click', () => this.retryCurrent());
    $('#btn-cert-top').addEventListener('click', () => this.openCertModal());

    // Start overlay buttons
    $('#btn-start-campaign').addEventListener('click', () => {
      const nextStageId = Math.min(10, this.save.unlockedStage || 1);
      this.startCampaignStage(nextStageId);
    });
    $('#btn-start-endless').addEventListener('click', () => this.startEndlessMode());
    $('#btn-open-map-home').addEventListener('click', () => this.openStageMap());
    $('#btn-open-cert-home').addEventListener('click', () => this.openCertModal());

    // Stage Map modal buttons
    $('#btn-close-map').addEventListener('click', () => $('#map-modal').classList.remove('open'));
    $('#btn-map-endless').addEventListener('click', () => {
      $('#map-modal').classList.remove('open');
      this.startEndlessMode();
    });

    // Result modal buttons
    $('#btn-result-retry').addEventListener('click', () => this.retryCurrent());
    $('#btn-result-next').addEventListener('click', () => {
      if (this.state.stage && this.state.stage.id < 10) {
        this.startCampaignStage(this.state.stage.id + 1);
      } else {
        this.startEndlessMode();
      }
    });
    $('#btn-result-map').addEventListener('click', () => {
      $('#result-modal').classList.remove('open');
      this.openStageMap();
    });
    $('#btn-result-cert').addEventListener('click', () => this.openCertModal());

    // Certificate modal
    $('#btn-close-cert').addEventListener('click', () => $('#cert-modal').classList.remove('open'));
    $('#cert-nickname').addEventListener('input', (e) => {
      this.save.nickname = e.target.value.slice(0, 12);
      persistSave(this.save);
      this.refreshCertPreview();
    });
    $('#btn-download-cert').addEventListener('click', () => {
      const nick = $('#cert-nickname').value || this.save.nickname;
      this.save.nickname = nick.trim() || '득근회원';
      persistSave(this.save);
      downloadCertificatePng(this.save, this.save.nickname);
      gymAudio.playClang(0.8);
      this.showToast('3대 측정 기록증 PNG (1080×1350) 저장 완료');
    });
  }

  closeModals() {
    $('#map-modal').classList.remove('open');
    $('#cert-modal').classList.remove('open');
  }

  toggleMute() {
    this.save.muted = !this.save.muted;
    gymAudio.setMuted(this.save.muted);
    persistSave(this.save);
    this.syncMuteButton();
  }

  syncMuteButton() {
    const btn = $('#btn-mute');
    btn.textContent = this.save.muted ? '소리 끔' : '소리 켬';
    btn.setAttribute('aria-pressed', String(this.save.muted));
    btn.classList.toggle('muted', this.save.muted);
  }

  showToast(text) {
    const el = $('#toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  updateHeaderAndMap() {
    const stats = getSummaryStats(this.save);
    const grade = getGradeInfo(stats.totalBig3Kg, stats.clearedCount, stats.totalStars);

    $('#home-big3').textContent = `${stats.totalBig3Kg} kg`;
    $('#home-stars').textContent = `★ ${stats.totalStars} / 30`;
    $('#home-rank').textContent = `${grade.rank} · ${grade.title}`;
    $('#home-endless-best').textContent = `${this.save.endlessBestReps}회`;

    const nextId = Math.min(10, this.save.unlockedStage || 1);
    const nextStage = STAGES[nextId - 1];
    $('#btn-start-campaign').textContent = stats.clearedCount >= 10
      ? 'FINAL 10단계 다시 도전'
      : `Stage ${nextId} 시작 · ${nextStage.title}`;

    // Build stage grid
    const grid = $('#stage-grid');
    grid.innerHTML = '';
    STAGES.forEach((st) => {
      const unlocked = st.id <= (this.save.unlockedStage || 1);
      const stars = this.save.stageStars[String(st.id)] || 0;
      const exNames = [...new Set(st.segments.map((s) => EXERCISES[s.type].short))].join('·');

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `stage-card${unlocked ? '' : ' locked'}${stars > 0 ? ' cleared' : ''}`;
      card.disabled = !unlocked;
      card.dataset.stageId = String(st.id);

      const starStr = [1, 2, 3].map((i) => `<span class="star${i <= stars ? ' on' : ''}">★</span>`).join('');
      card.innerHTML = `
        <div class="stage-card-top">
          <span class="stage-code">${st.code}</span>
          <span class="stage-stars">${unlocked ? starStr : '잠금'}</span>
        </div>
        <div class="stage-card-title">${st.title}</div>
        <div class="stage-card-meta">${exNames} · ${st.weightLabel}</div>
      `;
      card.addEventListener('click', () => {
        $('#map-modal').classList.remove('open');
        this.startCampaignStage(st.id);
      });
      grid.appendChild(card);
    });
  }

  openStageMap() {
    $('#result-modal').classList.remove('open');
    $('#cert-modal').classList.remove('open');
    this.updateHeaderAndMap();
    $('#map-modal').classList.add('open');
  }

  openCertModal() {
    $('#cert-nickname').value = this.save.nickname || '득근회원';
    this.refreshCertPreview();
    $('#cert-modal').classList.add('open');
  }

  refreshCertPreview() {
    const certCanvas = renderCertificateCanvas(this.save, $('#cert-nickname').value);
    const previewImg = $('#cert-preview-img');
    previewImg.src = certCanvas.toDataURL('image/png');
  }

  // ===== START CAMPAIGN STAGE =====
  startCampaignStage(stageId) {
    const stage = STAGES.find((s) => s.id === stageId) || STAGES[0];
    this.isHolding = false;
    $('#home-overlay').classList.remove('open');
    $('#result-modal').classList.remove('open');
    $('#map-modal').classList.remove('open');

    this.state = this.createEmptyState();
    this.state.mode = 'campaign';
    this.state.stage = stage;
    this.state.segments = stage.segments.map((seg) => ({ ...seg }));
    this.state.segmentIndex = 0;
    this.state.weightLabel = `${stage.code} · ${stage.weightLabel}`;
    this.state.weightKg = stage.weightKg;
    this.state.maxStamina = stage.maxStamina;
    this.state.stamina = stage.maxStamina;

    this.loadSegment(this.state.segments[0], true);
    this.setDialogue(stage.banner, 'normal');
    this.showBanner(`STAGE ${stage.id}: ${stage.title}`, stage.subtitle, '#c8ff2e', 1.25);
    gymAudio.playWhistle(0.32, 2660);
    this.updateHUD();
  }

  // ===== START ENDLESS MODE =====
  startEndlessMode() {
    this.isHolding = false;
    $('#home-overlay').classList.remove('open');
    $('#result-modal').classList.remove('open');
    $('#map-modal').classList.remove('open');

    this.state = this.createEmptyState();
    this.state.mode = 'endless';
    this.state.endlessRound = 0;
    this.state.stamina = 100;
    this.state.maxStamina = 100;

    const seg = getEndlessSegment(0);
    this.state.segments = [seg];
    this.state.segmentIndex = 0;
    this.state.weightLabel = `무한 R1 · ${seg.weightKg} kg`;
    this.state.weightKg = seg.weightKg;

    this.loadSegment(seg, true);
    this.setDialogue('무한 득근 모드 시작! 쓰러질 때까지 돌립니다!', 'normal');
    this.showBanner('무한 득근 모드', '5종 순환 지옥 루틴 · 생존 한계 도전', '#ff9f1c', 1.25);
    gymAudio.playWhistle(0.35, 2780);
    this.updateHUD();
  }

  retryCurrent() {
    if (this.state.mode === 'endless' || (!this.state.stage && this.state.mode === 'result')) {
      this.startEndlessMode();
    } else if (this.state.stage) {
      this.startCampaignStage(this.state.stage.id);
    } else {
      this.startCampaignStage(Math.min(10, this.save.unlockedStage || 1));
    }
  }

  loadSegment(seg, isFirst = false) {
    const s = this.state;
    s.currentType = seg.type;
    s.repsDone = 0;
    s.targetReps = seg.target;
    s.oneMoreTriggered = false;
    s.oneMoreActive = false;
    s.oneMoreRemaining = 0;
    s.hitCooldown = 0.25;
    this.isHolding = false;

    if (seg.type === 'squat') {
      s.squat = {
        cursor: 0.08,
        dir: 1,
        phase: 0.08,
        speed: seg.speed,
        perfectCenter: 0.72,
        perfectWidth: seg.perfectWidth,
        goodWidth: seg.goodWidth,
        variableTempo: Boolean(seg.variableTempo)
      };
    } else if (seg.type === 'bench') {
      s.bench = {
        cursor: 0.08,
        dir: 1,
        phase: 0.4,
        speed: seg.speed,
        perfectCenter: 0.5,
        perfectWidth: seg.perfectWidth,
        goodWidth: seg.goodWidth,
        stalled: false,
        stallProgress: 0,
        stallTimer: 0,
        stallTaps: seg.stallTaps || 6,
        stallChance: seg.stallChance || 0.25,
        stalledOnce: false
      };
    } else if (seg.type === 'pullup') {
      s.pullup = {
        height: 0.04,
        holdProgress: 0,
        gravity: seg.gravity,
        tapPower: seg.tapPower,
        holdTime: seg.holdTime,
        repTime: 0
      };
    } else if (seg.type === 'treadmill') {
      const interval = 60 / seg.bpm;
      const notes = [];
      for (let i = 0; i < seg.target; i++) {
        notes.push({
          time: 1.05 + i * interval,
          foot: i % 2 === 0 ? 'L' : 'R',
          hit: false,
          missed: false
        });
      }
      s.treadmill = {
        elapsed: 0,
        bpm: seg.bpm,
        incline: seg.incline,
        speedKmh: seg.speedKmh,
        beltOffset: 0,
        stridePhase: 0,
        runnerPos: 0.68,
        notes,
        perfectWindow: seg.perfectWindow,
        goodWindow: seg.goodWindow
      };
    } else if (seg.type === 'plank') {
      s.plank = {
        pos: 0.5,
        vel: 0,
        zoneCenter: 0.5,
        zoneSize: seg.zoneSize,
        driftSpeed: seg.driftSpeed,
        gravity: seg.gravity,
        liftForce: seg.liftForce,
        heldSec: 0,
        targetSec: seg.target,
        inZone: true,
        pokeTimer: seg.pokeInterval,
        pokeInterval: seg.pokeInterval,
        tickAccum: 0
      };
    }

    if (!isFirst) {
      const exInfo = EXERCISES[seg.type];
      this.showBanner(`다음 종목: ${exInfo.name}`, exInfo.hint, exInfo.accent, 1.05);
      this.setDialogue(`쉬는 시간 없습니다! 바로 ${exInfo.name} 들어갑니다!`, 'normal');
      gymAudio.playWhistle(0.24, 2720);
    }

    this.updateActionDeckUI();
  }

  updateActionDeckUI() {
    const ex = EXERCISES[this.state.currentType];
    if (!ex) return;
    $('#action-ex-badge').textContent = `${ex.name} · ${ex.badge}`;
    $('#action-hint').textContent = ex.hint;
    const btnMain = $('#btn-action-main');
    if (this.state.currentType === 'bench' && this.state.bench.stalled) {
      btnMain.textContent = '깔림 탈출 연타!!';
      $('#btn-action').classList.add('danger');
    } else {
      btnMain.textContent = ex.actionLabel;
      $('#btn-action').classList.remove('danger');
    }
  }

  setDialogue(text, mood = 'normal') {
    $('#trainer-speech').textContent = text;
    this.state.trainerMood = mood;
    this.state.trainerMoodTimer = 1.4;
  }

  showBanner(title, sub, color = '#c8ff2e', duration = 1.1) {
    this.state.bannerTitle = title;
    this.state.bannerSub = sub;
    this.state.bannerColor = color;
    this.state.bannerTimer = duration;
  }

  spawnParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 170;
      this.state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 45,
        size: 2.5 + Math.random() * 4,
        color,
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75
      });
    }
  }

  addCallout(text, x, y, color = '#c8ff2e', size = 24) {
    this.state.callouts.push({ text, x, y, color, size, life: 0.85, vy: -48 });
  }

  // ===== UNIFIED PLAYER INPUT =====
  handleActionDown() {
    const s = this.state;
    if (s.mode !== 'campaign' && s.mode !== 'endless') return;
    this.isHolding = true;
    $('#btn-action').classList.add('pressed');

    const ex = s.currentType;
    if (ex === 'squat') {
      this.judgeSquat();
    } else if (ex === 'bench') {
      this.judgeBench();
    } else if (ex === 'pullup') {
      this.tapPullup();
    } else if (ex === 'treadmill') {
      this.judgeTreadmill();
    } else if (ex === 'plank') {
      gymAudio.playTap(310);
    }
  }

  handleActionUp() {
    this.isHolding = false;
    $('#btn-action').classList.remove('pressed');
  }

  // ===== EXERCISE JUDGMENT LOGIC =====
  judgeSquat() {
    const s = this.state;
    if (s.hitCooldown > 0) return;
    const sq = s.squat;
    const diff = Math.abs(sq.cursor - sq.perfectCenter);
    s.hitCooldown = 0.2;

    if (diff <= sq.perfectWidth / 2) {
      this.registerSuccess('PERFECT', 250, 210, 150, 5);
      s.actionFlash = 1;
      sq.cursor = 0.1;
      sq.dir = 1;
    } else if (diff <= sq.goodWidth / 2) {
      this.registerSuccess('GOOD', 250, 220, 95, 2);
      s.actionFlash = 0.7;
      sq.cursor = 0.1;
      sq.dir = 1;
    } else {
      this.registerMiss('반개 무효!', 250, 220, 15);
    }
  }

  judgeBench() {
    const s = this.state;
    const b = s.bench;
    if (b.stalled) {
      b.stallProgress += 1 / b.stallTaps;
      s.shake = 4;
      gymAudio.playTap(300 + b.stallProgress * 220);
      this.spawnParticles(255, 250, '#ff9f1c', 6);
      if (b.stallProgress >= 1) {
        b.stalled = false;
        b.stallProgress = 0;
        b.cursor = 0.08;
        b.dir = 1;
        this.updateActionDeckUI();
        this.registerSuccess('깔림 탈출!!', 255, 210, 185, 8, true);
      }
      return;
    }

    if (s.hitCooldown > 0) return;
    const diff = Math.abs(b.cursor - b.perfectCenter);
    s.hitCooldown = 0.2;

    if (diff <= b.perfectWidth / 2) {
      this.registerSuccess('PERFECT', 255, 210, 155, 5);
      b.cursor = 0.08;
      b.dir = 1;
    } else if (diff <= b.goodWidth / 2) {
      // Chance to trigger exciting spotter stall rescue!
      if (!b.stalledOnce && Math.random() < b.stallChance && s.repsDone >= 1) {
        b.stalled = true;
        b.stalledOnce = true;
        b.stallProgress = 0.08;
        b.stallTimer = 3.6;
        s.shake = 7;
        gymAudio.playWhistle(0.24, 2480);
        this.setDialogue(pickLine('stall'), 'angry');
        this.addCallout('깔림 위기! 연타!', 255, 195, '#ef4444', 26);
        this.updateActionDeckUI();
      } else {
        this.registerSuccess('GOOD', 255, 220, 95, 2);
        b.cursor = 0.08;
        b.dir = 1;
      }
    } else {
      this.registerMiss('바벨 흔들림!', 255, 220, 16);
    }
  }

  tapPullup() {
    const s = this.state;
    const p = s.pullup;
    p.height = Math.min(1.04, p.height + p.tapPower);
    gymAudio.playTap(250 + p.height * 220);
    this.spawnParticles(250, 152, '#f5f3ed', 5);
  }

  judgeTreadmill() {
    const s = this.state;
    const t = s.treadmill;
    // Find closest unhit note
    let best = null;
    let bestAbs = Infinity;
    for (const note of t.notes) {
      if (note.hit || note.missed) continue;
      const absDt = Math.abs(note.time - t.elapsed);
      if (absDt < bestAbs) {
        bestAbs = absDt;
        best = note;
      }
    }

    if (best && bestAbs <= t.perfectWindow) {
      best.hit = true;
      t.runnerPos = Math.min(0.88, t.runnerPos + 0.08);
      this.registerSuccess('PERFECT', 250, 225, 120, 3);
    } else if (best && bestAbs <= t.goodWindow) {
      best.hit = true;
      t.runnerPos = Math.min(0.86, t.runnerPos + 0.02);
      this.registerSuccess('GOOD', 250, 235, 75, 1);
    } else {
      t.runnerPos = Math.max(0.02, t.runnerPos - 0.11);
      this.registerMiss('박자 헛발!', 250, 235, 11);
    }
  }

  registerSuccess(label, x, y, baseScore, staminaHeal, forcePerfect = false) {
    const s = this.state;
    const isPerfect = forcePerfect || label === 'PERFECT';
    s.combo += 1;
    s.maxCombo = Math.max(s.maxCombo, s.combo);
    const mult = 1 + Math.min(1.5, Math.floor(s.combo / 3) * 0.25);
    const pts = Math.round(baseScore * mult);
    s.score += pts;
    s.stamina = Math.min(s.maxStamina, s.stamina + staminaHeal);

    if (isPerfect) {
      s.perfectHits += 1;
      gymAudio.playPerfect();
      this.spawnParticles(x, y, '#c8ff2e', 18);
      this.addCallout(`${label}! +${pts}`, x, y, '#c8ff2e', 25);
      this.setDialogue(pickLine('perfect'), 'happy');
      s.shake = 5;
    } else {
      s.goodHits += 1;
      gymAudio.playGood();
      this.spawnParticles(x, y, '#ff9f1c', 10);
      this.addCallout(`${label} +${pts}`, x, y, '#ff9f1c', 22);
      this.setDialogue(pickLine('good'), 'normal');
      s.shake = 2.5;
    }

    s.totalRepsInRun += 1;
    if (s.oneMoreActive) {
      s.oneMoreRemaining = Math.max(0, s.oneMoreRemaining - 1);
      if (s.oneMoreRemaining <= 0) {
        this.completeCurrentSegment();
      }
    } else {
      s.repsDone += 1;
      if (s.repsDone >= s.targetReps) {
        this.handleSegmentTargetReached();
      }
    }
    this.updateHUD();
  }

  registerMiss(label, x, y, staminaLoss) {
    const s = this.state;
    s.combo = 0;
    s.missHits += 1;
    s.stamina = Math.max(0, s.stamina - staminaLoss);
    s.shake = 9;
    gymAudio.playMiss();
    this.spawnParticles(x, y, '#ef4444', 12);
    this.addCallout(label, x, y, '#ef4444', 24);
    this.setDialogue(pickLine('miss'), 'angry');
    this.updateHUD();

    if (s.stamina <= 0) {
      this.finishRun(false);
    }
  }

  handleSegmentTargetReached() {
    const s = this.state;
    const isLastSegment = s.segmentIndex >= s.segments.length - 1;

    // Campaign final segment triggers iconic Tiger Trainer "하나만 더!!"
    if (s.mode === 'campaign' && isLastSegment && !s.oneMoreTriggered && s.stage.oneMoreReps > 0) {
      s.oneMoreTriggered = true;
      s.oneMoreActive = true;
      s.oneMoreRemaining = s.stage.oneMoreReps;

      if (s.currentType === 'squat') s.squat.speed *= 1.12;
      if (s.currentType === 'bench') s.bench.speed *= 1.12;
      if (s.currentType === 'treadmill') {
        const interval = 60 / (s.treadmill.bpm * 1.08);
        const startT = s.treadmill.elapsed + 0.72;
        for (let i = 0; i < s.oneMoreRemaining; i++) {
          s.treadmill.notes.push({
            time: startT + i * interval,
            foot: i % 2 === 0 ? 'L' : 'R',
            hit: false,
            missed: false
          });
        }
      }
      if (s.currentType === 'plank') {
        s.plank.targetSec += 3.0;
        s.plank.driftSpeed *= 1.18;
      }

      gymAudio.playOneMore();
      s.shake = 8;
      this.setDialogue(pickLine('oneMore'), 'angry');
      this.showBanner('호랑이 관장 발동!!', '"회원님, 하나만 더!! 진짜 마지막!!"', '#ef4444', 1.2);
      this.updateHUD();
      return;
    }

    this.completeCurrentSegment();
  }

  completeCurrentSegment() {
    const s = this.state;
    s.oneMoreActive = false;

    if (s.mode === 'endless') {
      // Advance endless round!
      s.endlessRound += 1;
      s.stamina = Math.min(s.maxStamina, s.stamina + 18);
      s.score += 220;
      const nextSeg = getEndlessSegment(s.endlessRound);
      s.segments = [nextSeg];
      s.segmentIndex = 0;
      s.weightLabel = `무한 R${s.endlessRound + 1} · ${nextSeg.weightKg} kg`;
      s.weightKg = nextSeg.weightKg;
      this.loadSegment(nextSeg, false);
      this.updateHUD();
      return;
    }

    if (s.segmentIndex < s.segments.length - 1) {
      s.segmentIndex += 1;
      s.stamina = Math.min(s.maxStamina, s.stamina + 14);
      this.loadSegment(s.segments[s.segmentIndex], false);
      this.updateHUD();
    } else {
      this.finishRun(true);
    }
  }

  // ===== MAIN UPDATE LOOP =====
  startLoop() {
    const tick = (now) => {
      const dt = Math.min(0.05, this.lastFrame ? (now - this.lastFrame) / 1000 : 0.016);
      this.lastFrame = now;
      this.update(dt);
      this.renderer.render(this.state);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  update(dt) {
    const s = this.state;
    s.time += dt;
    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 24);
    if (s.actionFlash > 0) s.actionFlash = Math.max(0, s.actionFlash - dt * 3.4);
    if (s.hitCooldown > 0) s.hitCooldown = Math.max(0, s.hitCooldown - dt);
    if (s.bannerTimer > 0) s.bannerTimer = Math.max(0, s.bannerTimer - dt);
    if (s.trainerMoodTimer > 0) {
      s.trainerMoodTimer -= dt;
      if (s.trainerMoodTimer <= 0) s.trainerMood = 'normal';
    }

    // Update particles & callouts
    for (let i = s.particles.length - 1; i >= 0; i--) {
      const pt = s.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 320 * dt;
      pt.life -= dt;
      if (pt.life <= 0) s.particles.splice(i, 1);
    }
    for (let i = s.callouts.length - 1; i >= 0; i--) {
      const c = s.callouts[i];
      c.y += c.vy * dt;
      c.life -= dt;
      if (c.life <= 0) s.callouts.splice(i, 1);
    }

    if (s.mode !== 'campaign' && s.mode !== 'endless') return;

    // Exercise-specific physics
    if (s.currentType === 'squat') {
      this.updateSquat(dt);
    } else if (s.currentType === 'bench') {
      this.updateBench(dt);
    } else if (s.currentType === 'pullup') {
      this.updatePullup(dt);
    } else if (s.currentType === 'treadmill') {
      this.updateTreadmill(dt);
    } else if (s.currentType === 'plank') {
      this.updatePlank(dt);
    }
  }

  updateSquat(dt) {
    const sq = this.state.squat;
    let spd = sq.speed;
    if (sq.variableTempo) {
      // Eccentric slow-down near bottom, faster rebound
      spd *= sq.dir > 0 ? (0.78 + Math.sin(this.state.time * 2.5) * 0.22) : 1.22;
    }
    sq.cursor += sq.dir * spd * dt;
    if (sq.cursor >= 0.96) {
      sq.cursor = 0.96;
      sq.dir = -1;
    } else if (sq.cursor <= 0.04) {
      sq.cursor = 0.04;
      sq.dir = 1;
    }
    sq.phase = sq.cursor;
  }

  updateBench(dt) {
    const s = this.state;
    const b = s.bench;
    if (b.stalled) {
      b.stallTimer -= dt;
      b.stallProgress = Math.max(0.02, b.stallProgress - dt * 0.14);
      if (b.stallTimer <= 0) {
        b.stalled = false;
        b.stallProgress = 0;
        this.updateActionDeckUI();
        this.registerMiss('바벨에 깔림!!', 255, 220, 24);
      }
      return;
    }
    b.cursor += b.dir * b.speed * dt;
    if (b.cursor >= 0.96) {
      b.cursor = 0.96;
      b.dir = -1;
    } else if (b.cursor <= 0.04) {
      b.cursor = 0.04;
      b.dir = 1;
    }
    b.phase = 1 - Math.abs(b.cursor - 0.5) * 1.8;
  }

  updatePullup(dt) {
    const s = this.state;
    const p = s.pullup;
    p.repTime += dt;
    p.height = Math.max(0, p.height - p.gravity * dt);

    if (p.height >= 0.84) {
      p.holdProgress += dt / p.holdTime;
      if (p.holdProgress >= 1) {
        const isFast = p.repTime <= 2.7;
        p.height = 0.06;
        p.holdProgress = 0;
        p.repTime = 0;
        this.registerSuccess(isFast ? 'PERFECT' : 'GOOD', 250, 170, isFast ? 160 : 105, 8, isFast);
      }
    } else {
      p.holdProgress = Math.max(0, p.holdProgress - dt * 2.2);
    }

    // Gentle fatigue drain during hanging
    s.stamina = Math.max(0, s.stamina - dt * 2.1);
    this.updateStaminaBar();
    if (s.stamina <= 0) this.finishRun(false);
  }

  updateTreadmill(dt) {
    const s = this.state;
    const t = s.treadmill;
    t.elapsed += dt;
    t.beltOffset -= t.speedKmh * 16 * dt;
    t.stridePhase += (t.bpm / 60) * Math.PI * 2 * dt;

    let unresolved = 0;
    for (const note of t.notes) {
      if (note.hit || note.missed) continue;
      if (t.elapsed - note.time > t.goodWindow) {
        note.missed = true;
        t.runnerPos = Math.max(0.02, t.runnerPos - 0.14);
        this.registerMiss('발 헛디딤!', 250, 240, 12);
        if (s.mode !== 'campaign' && s.mode !== 'endless') return;
      } else {
        unresolved += 1;
      }
    }

    if (t.runnerPos <= 0.04) {
      this.finishRun(false);
      return;
    }

    // If all scheduled notes resolved (even if some were missed) and still alive
    if (unresolved === 0 && t.notes.length > 0) {
      if (s.oneMoreActive) {
        s.oneMoreRemaining = 0;
        this.completeCurrentSegment();
      } else {
        s.repsDone = s.targetReps;
        this.handleSegmentTargetReached();
      }
    }
  }

  updatePlank(dt) {
    const s = this.state;
    const p = s.plank;

    // One-button balance physics (hold = lift up, release = lower)
    if (this.isHolding) {
      p.vel += p.liftForce * dt;
    } else {
      p.vel -= p.gravity * dt;
    }
    p.vel *= Math.pow(0.22, dt);
    p.vel = Math.max(-0.95, Math.min(0.95, p.vel));
    p.pos += p.vel * dt;
    if (p.pos < 0.04) {
      p.pos = 0.04;
      p.vel = 0;
    } else if (p.pos > 0.96) {
      p.pos = 0.96;
      p.vel = 0;
    }

    // Drifting safe zone
    p.zoneCenter = 0.5 + Math.sin(s.time * p.driftSpeed) * 0.19 + Math.sin(s.time * p.driftSpeed * 0.47) * 0.08;

    // Trainer poke disturbance
    p.pokeTimer -= dt;
    if (p.pokeTimer <= 0) {
      p.pokeTimer = p.pokeInterval;
      const push = (Math.random() < 0.5 ? -1 : 1) * 0.34;
      p.vel += push;
      s.shake = 5;
      gymAudio.playTap(180);
      this.setDialogue(pickLine('plankPoke'), 'angry');
      this.addCallout('관장 원판 투척!', 280, 260, '#ff9f1c', 20);
    }

    p.inZone = Math.abs(p.pos - p.zoneCenter) <= p.zoneSize / 2;
    if (p.inZone) {
      p.heldSec += dt;
      p.tickAccum += dt;
      s.stamina = Math.min(s.maxStamina, s.stamina + dt * 2.8);
      if (p.tickAccum >= 1.0) {
        p.tickAccum -= 1.0;
        s.score += 95;
        s.perfectHits += 1;
        s.totalRepsInRun += 1;
        s.combo += 1;
        gymAudio.playGood();
        this.spawnParticles(280, 315, '#c8ff2e', 8);
      }
      if (p.heldSec >= p.targetSec) {
        if (s.oneMoreActive) {
          s.oneMoreRemaining = 0;
          this.completeCurrentSegment();
        } else {
          s.repsDone = s.targetReps;
          this.handleSegmentTargetReached();
        }
      }
    } else {
      s.combo = 0;
      s.stamina = Math.max(0, s.stamina - dt * 13.5);
      p.tickAccum = 0;
      if (s.stamina <= 0) {
        this.finishRun(false);
        return;
      }
    }

    this.updateHUD();
  }

  updateStaminaBar() {
    const pct = Math.max(0, Math.min(100, (this.state.stamina / this.state.maxStamina) * 100));
    const bar = $('#hud-stamina-fill');
    bar.style.width = `${pct}%`;
    bar.classList.toggle('low', pct < 30);
    $('#hud-stamina-val').textContent = `${Math.round(pct)}%`;
  }

  updateHUD() {
    const s = this.state;
    this.updateStaminaBar();
    $('#hud-score').textContent = Math.round(s.score).toLocaleString();
    $('#hud-combo').textContent = s.combo > 0 ? `${s.combo} COMBO` : '0';

    if (s.mode === 'campaign' && s.stage) {
      $('#hud-stage-label').textContent = `STAGE ${s.stage.id}/10`;
      if (s.currentType === 'plank') {
        $('#hud-progress').textContent = `${s.plank.heldSec.toFixed(1)} / ${s.plank.targetSec}초`;
      } else if (s.oneMoreActive) {
        $('#hud-progress').textContent = `하나만 더! -${s.oneMoreRemaining}`;
      } else {
        const segNote = s.segments.length > 1 ? `(${s.segmentIndex + 1}/${s.segments.length}) ` : '';
        $('#hud-progress').textContent = `${segNote}${s.repsDone} / ${s.targetReps}`;
      }
    } else if (s.mode === 'endless') {
      $('#hud-stage-label').textContent = `무한 R${s.endlessRound + 1}`;
      if (s.currentType === 'plank') {
        $('#hud-progress').textContent = `${s.plank.heldSec.toFixed(1)}/${s.plank.targetSec}초`;
      } else {
        $('#hud-progress').textContent = `누적 ${s.totalRepsInRun}회`;
      }
    }
  }

  // ===== FINISH RUN & SAVE =====
  finishRun(cleared) {
    const s = this.state;
    if (s.mode === 'result') return;
    const prevMode = s.mode;
    s.mode = 'result';
    this.isHolding = false;
    $('#btn-action').classList.remove('pressed');

    const totalHits = s.perfectHits + s.goodHits + s.missHits;
    const acc = totalHits > 0
      ? Math.round(((s.perfectHits + s.goodHits * 0.65) / totalHits) * 100)
      : (cleared ? 100 : 0);

    if (prevMode === 'campaign' && s.stage) {
      let stars = 0;
      if (cleared) {
        stars = 1;
        if (acc >= s.stage.star2Acc && s.stamina >= 40) stars = 2;
        if (acc >= s.stage.star3Acc && s.stamina >= 62) stars = 3;
        recordStageClear(this.save, s.stage, {
          stars,
          score: s.score,
          repsDone: s.totalRepsInRun,
          perfectHits: s.perfectHits,
          totalHits: Math.max(1, totalHits)
        });
        gymAudio.playClear();
        this.setDialogue(pickLine('clear'), 'happy');
      } else {
        persistSave(this.save);
        gymAudio.playFail();
        this.setDialogue(pickLine('fail'), 'angry');
      }

      this.showResultModal({
        isEndless: false,
        cleared,
        stage: s.stage,
        stars,
        score: Math.round(s.score),
        acc,
        repsDone: s.totalRepsInRun,
        maxCombo: s.maxCombo
      });
    } else {
      // Endless run ended
      recordEndlessRun(this.save, {
        repsDone: s.totalRepsInRun,
        score: s.score,
        perfectHits: s.perfectHits,
        totalHits: Math.max(1, totalHits)
      });
      gymAudio.playClear();
      this.setDialogue(`무한 득근 ${s.totalRepsInRun}회 생존! 대단합니다 회원님!`, 'happy');
      this.showResultModal({
        isEndless: true,
        cleared: true,
        stage: null,
        stars: s.totalRepsInRun >= 25 ? 3 : s.totalRepsInRun >= 12 ? 2 : 1,
        score: Math.round(s.score),
        acc,
        repsDone: s.totalRepsInRun,
        maxCombo: s.maxCombo
      });
    }

    this.updateHeaderAndMap();
  }

  showResultModal({ isEndless, cleared, stage, stars, score, acc, repsDone, maxCombo }) {
    const stats = getSummaryStats(this.save);
    $('#result-badge').textContent = isEndless
      ? '무한 득근 기록 달성'
      : cleared ? `STAGE ${stage.id} 클리어!` : `STAGE ${stage.id} 근손실 실패`;
    $('#result-badge').className = `result-badge ${cleared ? 'win' : 'lose'}`;

    $('#result-title').textContent = isEndless
      ? `${repsDone}회 생존 · ${this.state.endlessRound + 1}라운드`
      : cleared ? stage.title : '체력이 바닥났습니다';

    const starsEl = $('#result-stars');
    starsEl.innerHTML = [1, 2, 3]
      .map((i) => `<span class="big-star${i <= stars ? ' on' : ''}">★</span>`)
      .join('');
    starsEl.style.display = cleared ? 'flex' : 'none';

    $('#res-score').textContent = `${score.toLocaleString()}점`;
    $('#res-acc').textContent = `${acc}%`;
    $('#res-combo').textContent = `${maxCombo} COMBO`;
    $('#res-big3').textContent = `${stats.totalBig3Kg} kg`;

    const nextBtn = $('#btn-result-next');
    if (isEndless) {
      nextBtn.style.display = 'none';
    } else if (cleared && stage.id < 10) {
      nextBtn.style.display = 'inline-flex';
      nextBtn.textContent = `다음 Stage ${stage.id + 1}`;
    } else if (cleared && stage.id === 10) {
      nextBtn.style.display = 'inline-flex';
      nextBtn.textContent = '무한 득근 도전';
    } else {
      nextBtn.style.display = 'none';
    }

    $('#result-modal').classList.add('open');
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new GymPTGame();
});
