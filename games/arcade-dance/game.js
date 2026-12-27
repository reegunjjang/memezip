// Main Game Engine: 5-Direction Arcade Rhythm Pump (Stage 1~10 Campaign + Infinite Challenge)

(function (global) {
  'use strict';

  const SAVE_KEY = 'arcade_dance_save_v1';
  const SPEED_OPTIONS = [1.0, 1.5, 2.0, 2.5];

  // Timing windows in seconds (responsive for keyboard & touch)
  const WIN_PERFECT = 0.060;
  const WIN_GREAT = 0.115;
  const WIN_GOOD = 0.165;
  const WIN_MISS = 0.215;

  const KEY_TO_LANE = {
    KeyZ: 0,
    Numpad1: 0,
    Digit1: 0,
    KeyQ: 1,
    Numpad7: 1,
    Digit7: 1,
    KeyS: 2,
    Numpad5: 2,
    Digit5: 2,
    Space: 2,
    KeyE: 3,
    Numpad9: 3,
    Digit9: 3,
    KeyC: 4,
    Numpad3: 4,
    Digit3: 4
  };

  function createDefaultSave() {
    return {
      unlockedStage: 1,
      stages: {},
      infinite: {
        bestScore: 0,
        bestCombo: 0,
        bestWave: 0,
        bestTime: 0,
        plays: 0
      },
      settings: {
        speed: 1.5,
        muted: false,
        nickname: '동네고수'
      },
      totalSteps: 0
    };
  }

  function loadSave() {
    try {
      const raw = global.localStorage.getItem(SAVE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw);
      const def = createDefaultSave();
      return {
        unlockedStage: Math.max(1, Math.min(10, Number(parsed.unlockedStage) || 1)),
        stages: parsed.stages && typeof parsed.stages === 'object' ? parsed.stages : {},
        infinite: Object.assign({}, def.infinite, parsed.infinite || {}),
        settings: Object.assign({}, def.settings, parsed.settings || {}),
        totalSteps: Number(parsed.totalSteps) || 0
      };
    } catch (_) {
      return createDefaultSave();
    }
  }

  function persistSave(saveData) {
    try {
      global.localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  function computeRank(accuracy, cleared, judges) {
    if (!cleared) return 'FAIL';
    if (judges.MISS === 0 && judges.GOOD === 0 && judges.GREAT === 0 && judges.PERFECT > 0) return 'SSS';
    if (judges.MISS === 0 && accuracy >= 95) return 'SS';
    if (accuracy >= 90) return 'S';
    if (accuracy >= 80) return 'A';
    if (accuracy >= 68) return 'B';
    return 'C';
  }

  function computeStars(accuracy, cleared) {
    if (!cleared) return 0;
    if (accuracy >= 90) return 3;
    if (accuracy >= 75) return 2;
    return 1;
  }

  class ArcadeDanceGame {
    constructor() {
      this.save = loadSave();
      this.audio = new global.ArcadeAudioEngine();
      this.audio.setMuted(this.save.settings.muted);

      this.selectedStageId = Math.min(this.save.unlockedStage, 10);
      this.activeTab = 'campaign';
      this.screen = 'lobby'; // lobby | play
      this.playState = 'idle'; // idle | countdown | playing | paused | finished

      this.run = null;
      this.lastRunResult = null;
      this.cardViewMode = 'last'; // last | summary
      this.currentCardObj = null;

      // Visual state
      this.laneFlash = [0, 0, 0, 0, 0];
      this.lanePressed = [false, false, false, false, false];
      this.activePointers = new Map(); // pointerId -> lane
      this.particles = [];
      this.shockwaves = [];
      this.judgePopup = null;
      this.comboScale = 1;
      this.shakeTime = 0;
      this.rafId = null;
      this.lastFrameTs = 0;

      this.bindDom();
      this.bindEvents();
      this.applySettingsUI();
      this.renderLobby();
    }

    bindDom() {
      this.el = {
        shell: document.getElementById('arcade-shell'),
        totalStarsText: document.getElementById('total-stars-text'),
        btnSpeed: document.getElementById('btn-speed'),
        speedValue: document.getElementById('speed-value'),
        btnMute: document.getElementById('btn-mute'),
        muteIcon: document.getElementById('mute-icon'),
        muteLabel: document.getElementById('mute-label'),
        btnOpenCardHeader: document.getElementById('btn-open-card-header'),

        screenLobby: document.getElementById('screen-lobby'),
        screenPlay: document.getElementById('screen-play'),
        tabCampaign: document.getElementById('tab-campaign'),
        tabInfinite: document.getElementById('tab-infinite'),
        panelCampaign: document.getElementById('panel-campaign'),
        panelInfinite: document.getElementById('panel-infinite'),
        nicknameInput: document.getElementById('nickname-input'),

        clearedCountBadge: document.getElementById('cleared-count-badge'),
        stageGrid: document.getElementById('stage-grid'),
        detailStageBadge: document.getElementById('detail-stage-badge'),
        detailLevelBadge: document.getElementById('detail-level-badge'),
        detailTitle: document.getElementById('detail-title'),
        detailSubtitle: document.getElementById('detail-subtitle'),
        detailBpm: document.getElementById('detail-bpm'),
        detailNotes: document.getElementById('detail-notes'),
        detailDuration: document.getElementById('detail-duration'),
        detailRank: document.getElementById('detail-rank'),
        detailStars: document.getElementById('detail-stars'),
        detailBestScore: document.getElementById('detail-best-score'),
        detailBestAcc: document.getElementById('detail-best-acc'),
        detailBestCombo: document.getElementById('detail-best-combo'),
        btnPlayStage: document.getElementById('btn-play-stage'),

        infBestScore: document.getElementById('inf-best-score'),
        infBestWave: document.getElementById('inf-best-wave'),
        infBestCombo: document.getElementById('inf-best-combo'),
        infBestTime: document.getElementById('inf-best-time'),
        btnPlayInfinite: document.getElementById('btn-play-infinite'),

        hudStageTag: document.getElementById('hud-stage-tag'),
        hudTrackName: document.getElementById('hud-track-name'),
        hudBpmTag: document.getElementById('hud-bpm-tag'),
        grooveFill: document.getElementById('groove-fill'),
        feverFill: document.getElementById('fever-fill'),
        feverBadge: document.getElementById('fever-badge'),
        hudScore: document.getElementById('hud-score'),
        songProgressFill: document.getElementById('song-progress-fill'),
        btnRetryHud: document.getElementById('btn-retry-hud'),
        btnPause: document.getElementById('btn-pause'),
        btnExitPlay: document.getElementById('btn-exit-play'),

        highwayWrap: document.getElementById('highway-wrap'),
        canvas: document.getElementById('game-canvas'),
        countdownOverlay: document.getElementById('countdown-overlay'),
        countdownText: document.getElementById('countdown-text'),
        pauseOverlay: document.getElementById('pause-overlay'),
        btnResume: document.getElementById('btn-resume'),
        btnRetryPause: document.getElementById('btn-retry-pause'),
        btnQuitPause: document.getElementById('btn-quit-pause'),
        deckLedStatus: document.getElementById('deck-led-status'),
        padDeck: document.getElementById('pad-deck'),
        padButtons: Array.from(document.querySelectorAll('.step-pad')),

        modalResult: document.getElementById('modal-result'),
        resModeBadge: document.getElementById('res-mode-badge'),
        resHeading: document.getElementById('res-heading'),
        resUnlockBanner: document.getElementById('res-unlock-banner'),
        resRankStamp: document.getElementById('res-rank-stamp'),
        resStars: document.getElementById('res-stars'),
        resScore: document.getElementById('res-score'),
        resNewRecord: document.getElementById('res-new-record'),
        resAccuracy: document.getElementById('res-accuracy'),
        resCombo: document.getElementById('res-combo'),
        resFever: document.getElementById('res-fever'),
        resPerfect: document.getElementById('res-perfect'),
        resGreat: document.getElementById('res-great'),
        resGood: document.getElementById('res-good'),
        resMiss: document.getElementById('res-miss'),
        btnResNext: document.getElementById('btn-res-next'),
        btnResRetry: document.getElementById('btn-res-retry'),
        btnResCard: document.getElementById('btn-res-card'),
        btnResLobby: document.getElementById('btn-res-lobby'),

        modalCard: document.getElementById('modal-card'),
        btnCloseCard: document.getElementById('btn-close-card'),
        btnCloseCardBottom: document.getElementById('btn-close-card-bottom'),
        btnCardLast: document.getElementById('btn-card-last'),
        btnCardSummary: document.getElementById('btn-card-summary'),
        cardNickInput: document.getElementById('card-nick-input'),
        cardPreviewImg: document.getElementById('card-preview-img'),
        btnDownloadCard: document.getElementById('btn-download-card')
      };
      this.ctx = this.el.canvas.getContext('2d');
    }

    bindEvents() {
      // Header controls
      this.el.btnSpeed.addEventListener('click', () => {
        const idx = SPEED_OPTIONS.indexOf(this.save.settings.speed);
        const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
        this.save.settings.speed = next;
        persistSave(this.save);
        this.applySettingsUI();
      });

      this.el.btnMute.addEventListener('click', () => this.toggleMute());

      this.el.btnOpenCardHeader.addEventListener('click', () => {
        this.openRankCardModal(this.lastRunResult ? 'last' : 'summary');
      });

      // Tabs
      this.el.tabCampaign.addEventListener('click', () => this.switchLobbyTab('campaign'));
      this.el.tabInfinite.addEventListener('click', () => this.switchLobbyTab('infinite'));

      // Nickname sync
      this.el.nicknameInput.addEventListener('input', (e) => {
        this.save.settings.nickname = e.target.value.slice(0, 10);
        this.el.cardNickInput.value = this.save.settings.nickname;
        persistSave(this.save);
      });

      this.el.cardNickInput.addEventListener('input', (e) => {
        this.save.settings.nickname = e.target.value.slice(0, 10);
        this.el.nicknameInput.value = this.save.settings.nickname;
        persistSave(this.save);
        this.refreshRankCardPreview();
      });

      // Play launch buttons
      this.el.btnPlayStage.addEventListener('click', () => {
        this.audio.unlock();
        this.startCampaignStage(this.selectedStageId);
      });

      this.el.btnPlayInfinite.addEventListener('click', () => {
        this.audio.unlock();
        this.startInfiniteMode();
      });

      // Gameplay HUD controls
      this.el.btnRetryHud.addEventListener('click', () => this.retryCurrentRun());
      this.el.btnPause.addEventListener('click', () => this.togglePause());
      this.el.btnExitPlay.addEventListener('click', () => this.exitToLobby());

      this.el.btnResume.addEventListener('click', () => this.togglePause(false));
      this.el.btnRetryPause.addEventListener('click', () => this.retryCurrentRun());
      this.el.btnQuitPause.addEventListener('click', () => this.exitToLobby());

      // Result modal buttons
      this.el.btnResNext.addEventListener('click', () => {
        this.el.modalResult.hidden = true;
        if (this.lastRunResult && this.lastRunResult.mode === 'campaign' && this.lastRunResult.stageId < 10) {
          this.selectedStageId = this.lastRunResult.stageId + 1;
          this.startCampaignStage(this.selectedStageId);
        }
      });

      this.el.btnResRetry.addEventListener('click', () => {
        this.el.modalResult.hidden = true;
        this.retryCurrentRun();
      });

      this.el.btnResCard.addEventListener('click', () => {
        this.openRankCardModal('last');
      });

      this.el.btnResLobby.addEventListener('click', () => {
        this.el.modalResult.hidden = true;
        this.exitToLobby();
      });

      // Card modal buttons
      this.el.btnCloseCard.addEventListener('click', () => {
        this.el.modalCard.hidden = true;
      });
      this.el.btnCloseCardBottom.addEventListener('click', () => {
        this.el.modalCard.hidden = true;
      });
      this.el.btnCardLast.addEventListener('click', () => {
        this.cardViewMode = 'last';
        this.refreshRankCardPreview();
      });
      this.el.btnCardSummary.addEventListener('click', () => {
        this.cardViewMode = 'summary';
        this.refreshRankCardPreview();
      });
      this.el.btnDownloadCard.addEventListener('click', () => {
        if (!this.currentCardObj) this.refreshRankCardPreview();
        const suffix = this.cardViewMode === 'summary' ? 'campaign' : (this.lastRunResult ? `stage${this.lastRunResult.stageId || 'inf'}` : 'rank');
        this.currentCardObj.download(`arcade-dance-${suffix}-1080x1350.png`);
      });

      // Multi-touch pointer controls for 5-direction arcade pads
      this.el.padButtons.forEach((btn) => {
        const lane = Number(btn.dataset.lane);
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          this.audio.unlock();
          this.activePointers.set(e.pointerId, lane);
          this.handleLanePress(lane);
        });
      });

      const releasePointer = (e) => {
        if (this.activePointers.has(e.pointerId)) {
          const lane = this.activePointers.get(e.pointerId);
          this.activePointers.delete(e.pointerId);
          this.handleLaneRelease(lane);
        }
      };
      global.addEventListener('pointerup', releasePointer);
      global.addEventListener('pointercancel', releasePointer);

      // Direct highway canvas touch (5 vertical columns also tappable!)
      this.el.canvas.addEventListener('pointerdown', (e) => {
        if (this.playState !== 'playing' && this.playState !== 'countdown') return;
        e.preventDefault();
        this.audio.unlock();
        const rect = this.el.canvas.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width;
        const lane = Math.max(0, Math.min(4, Math.floor(relX * 5)));
        this.activePointers.set(e.pointerId, lane);
        this.handleLanePress(lane);
      });

      // Keyboard controls
      global.addEventListener('keydown', (e) => {
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;

        if (e.code === 'KeyM') {
          e.preventDefault();
          this.toggleMute();
          return;
        }

        if (e.code === 'Escape') {
          if (!this.el.modalCard.hidden) {
            this.el.modalCard.hidden = true;
            return;
          }
          if (this.screen === 'play' && (this.playState === 'playing' || this.playState === 'paused')) {
            e.preventDefault();
            this.togglePause();
          }
          return;
        }

        if (e.code === 'KeyR') {
          if (this.screen === 'play' || !this.el.modalResult.hidden) {
            e.preventDefault();
            this.el.modalResult.hidden = true;
            this.retryCurrentRun();
          }
          return;
        }

        const lane = KEY_TO_LANE[e.code];
        if (lane !== undefined) {
          e.preventDefault();
          if (e.repeat) return;
          this.audio.unlock();
          if (this.screen === 'play') {
            this.handleLanePress(lane);
          }
        }
      });

      global.addEventListener('keyup', (e) => {
        const lane = KEY_TO_LANE[e.code];
        if (lane !== undefined && this.screen === 'play') {
          this.handleLaneRelease(lane);
        }
      });

      global.addEventListener('resize', () => {
        if (this.screen === 'play') {
          this.resizeCanvas();
        }
      });
    }

    applySettingsUI() {
      this.el.speedValue.textContent = `${this.save.settings.speed.toFixed(1)}x`;
      this.el.muteIcon.textContent = this.save.settings.muted ? '🔇' : '🔊';
      this.el.muteLabel.textContent = this.save.settings.muted ? '음소거' : '소리 켜짐';
      this.el.btnMute.setAttribute('aria-pressed', String(this.save.settings.muted));
      this.el.nicknameInput.value = this.save.settings.nickname || '동네고수';
      this.el.cardNickInput.value = this.save.settings.nickname || '동네고수';
    }

    toggleMute() {
      this.save.settings.muted = !this.save.settings.muted;
      this.audio.setMuted(this.save.settings.muted);
      persistSave(this.save);
      this.applySettingsUI();
    }

    switchLobbyTab(tab) {
      this.activeTab = tab;
      const isCamp = tab === 'campaign';
      this.el.tabCampaign.classList.toggle('active', isCamp);
      this.el.tabCampaign.setAttribute('aria-selected', String(isCamp));
      this.el.tabInfinite.classList.toggle('active', !isCamp);
      this.el.tabInfinite.setAttribute('aria-selected', String(!isCamp));
      this.el.panelCampaign.classList.toggle('active', isCamp);
      this.el.panelInfinite.classList.toggle('active', !isCamp);
    }

    renderLobby() {
      const stages = global.ArcadeTracks.CAMPAIGN_STAGES;
      const summaries = global.ArcadeTracks.STAGE_SUMMARIES;
      let totalStars = 0;
      let clearedCount = 0;

      this.el.stageGrid.innerHTML = '';

      stages.forEach((st, idx) => {
        const rec = this.save.stages[st.id];
        const unlocked = st.id <= this.save.unlockedStage;
        const stars = rec ? rec.stars || 0 : 0;
        if (rec && rec.cleared) clearedCount++;
        totalStars += stars;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'stage-card' +
          (st.id === this.selectedStageId ? ' selected' : '') +
          (!unlocked ? ' locked' : '');
        btn.dataset.stageId = String(st.id);
        btn.disabled = !unlocked;

        const starStr = unlocked
          ? '★'.repeat(stars) + '☆'.repeat(3 - stars)
          : '🔒 잠김';

        btn.innerHTML = `
          <div class="stage-card-top">
            <span class="stage-num">STAGE ${String(st.id).padStart(2, '0')} · LV.${st.level}</span>
            <span class="stage-bpm">${st.bpm} BPM</span>
          </div>
          <div class="stage-name">${st.title}</div>
          <div class="stage-card-bottom">
            <span class="stage-stars">${starStr}</span>
            <span class="stage-rank-pill">${rec && rec.bestRank ? rec.bestRank : (unlocked ? 'READY' : 'LOCK')}</span>
          </div>
        `;

        btn.addEventListener('click', () => {
          if (!unlocked) return;
          this.selectedStageId = st.id;
          this.renderLobby();
        });

        this.el.stageGrid.appendChild(btn);

        // Update detail panel if selected
        if (st.id === this.selectedStageId) {
          const sum = summaries[idx];
          this.el.detailStageBadge.textContent = `STAGE ${String(st.id).padStart(2, '0')}`;
          this.el.detailLevelBadge.textContent = `LV.${st.level}`;
          this.el.detailTitle.textContent = st.title;
          this.el.detailSubtitle.textContent = st.subtitle;
          this.el.detailBpm.textContent = String(st.bpm);
          this.el.detailNotes.textContent = String(sum.noteCount);
          this.el.detailDuration.textContent = `${sum.durationSec}s`;
          this.el.detailRank.textContent = rec && rec.bestRank ? rec.bestRank : '—';
          this.el.detailStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
          this.el.detailBestScore.textContent = rec ? (rec.bestScore || 0).toLocaleString() : '0';
          this.el.detailBestAcc.textContent = rec ? `${(rec.bestAccuracy || 0).toFixed(1)}%` : '0%';
          this.el.detailBestCombo.textContent = rec ? String(rec.bestCombo || 0) : '0';
        }
      });

      this.el.totalStarsText.textContent = `${totalStars} / 30`;
      this.el.clearedCountBadge.textContent = `${clearedCount} / 10 정복`;

      // Infinite panel stats
      this.el.infBestScore.textContent = (this.save.infinite.bestScore || 0).toLocaleString();
      this.el.infBestWave.textContent = `WAVE ${this.save.infinite.bestWave || 0}`;
      this.el.infBestCombo.textContent = String(this.save.infinite.bestCombo || 0);
      this.el.infBestTime.textContent = `${Math.round(this.save.infinite.bestTime || 0)}s`;
    }

    enterPlayScreen() {
      this.screen = 'play';
      this.el.shell.classList.add('is-playing');
      this.el.screenLobby.classList.remove('active');
      this.el.screenLobby.setAttribute('aria-hidden', 'true');
      this.el.screenPlay.classList.add('active');
      this.el.screenPlay.setAttribute('aria-hidden', 'false');
      this.el.pauseOverlay.hidden = true;
      this.el.modalResult.hidden = true;
      this.resizeCanvas();
    }

    exitToLobby() {
      this.stopLoop();
      this.playState = 'idle';
      this.run = null;
      this.audio.setFever(false);
      this.screen = 'lobby';
      this.el.shell.classList.remove('is-playing');
      this.el.screenPlay.classList.remove('active');
      this.el.screenPlay.setAttribute('aria-hidden', 'true');
      this.el.screenLobby.classList.add('active');
      this.el.screenLobby.setAttribute('aria-hidden', 'false');
      this.el.highwayWrap.classList.remove('fever-active');
      this.el.pauseOverlay.hidden = true;
      this.renderLobby();
    }

    resizeCanvas() {
      const wrap = this.el.highwayWrap;
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      const w = Math.max(280, Math.floor(rect.width));
      const h = Math.max(200, Math.floor(rect.height));
      this.el.canvas.width = Math.floor(w * dpr);
      this.el.canvas.height = Math.floor(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.canvasW = w;
      this.canvasH = h;
    }

    startCampaignStage(stageId) {
      const stage = global.ArcadeTracks.CAMPAIGN_STAGES.find((s) => s.id === stageId);
      if (!stage) return;
      const chart = global.ArcadeTracks.generateCampaignChart(stage);

      this.run = {
        mode: 'campaign',
        stageId: stage.id,
        stage,
        title: stage.title,
        bpm: stage.bpm,
        beatSec: chart.beatSec,
        totalDuration: chart.totalDuration,
        notes: chart.notes.map((n) => Object.assign({}, n, {
          hit: false,
          missed: false,
          holding: false,
          holdDone: false,
          lastHoldTick: 0
        })),
        songTime: 0,
        countdownSec: 1.5,
        lastCountdownMark: 4,
        score: 0,
        combo: 0,
        maxCombo: 0,
        groove: 76,
        fever: 0,
        feverActive: false,
        feverRemaining: 0,
        feverCount: 0,
        judges: { PERFECT: 0, GREAT: 0, GOOD: 0, MISS: 0 },
        wave: 1,
        waves: null
      };

      this.beginRunUI();
    }

    startInfiniteMode() {
      const firstWave = global.ArcadeTracks.createInfiniteWave(1, 2.0, 1);
      const secondWave = global.ArcadeTracks.createInfiniteWave(2, firstWave.endTimeSec, firstWave.nextNoteId);

      const notes = firstWave.notes.concat(secondWave.notes).map((n) => Object.assign({}, n, {
        hit: false,
        missed: false,
        holding: false,
        holdDone: false,
        lastHoldTick: 0
      }));

      this.run = {
        mode: 'infinite',
        stageId: 0,
        stage: firstWave.musicProfile,
        title: '무한 챌린지: 끝없는 동전',
        bpm: firstWave.bpm,
        beatSec: firstWave.beatSec,
        totalDuration: Infinity,
        notes,
        songTime: 0,
        countdownSec: 1.5,
        lastCountdownMark: 4,
        score: 0,
        combo: 0,
        maxCombo: 0,
        groove: 80,
        fever: 0,
        feverActive: false,
        feverRemaining: 0,
        feverCount: 0,
        judges: { PERFECT: 0, GREAT: 0, GOOD: 0, MISS: 0 },
        wave: 1,
        waves: [firstWave, secondWave],
        nextNoteId: secondWave.nextNoteId
      };

      this.beginRunUI();
    }

    beginRunUI() {
      this.enterPlayScreen();
      this.audio.resetSequencer();
      this.audio.setFever(false);
      this.particles = [];
      this.shockwaves = [];
      this.judgePopup = null;
      this.laneFlash = [0, 0, 0, 0, 0];
      this.lanePressed = [false, false, false, false, false];
      this.el.padButtons.forEach((b) => b.classList.remove('pressed'));

      this.el.hudStageTag.textContent = this.run.mode === 'campaign'
        ? `STAGE ${String(this.run.stageId).padStart(2, '0')}`
        : `WAVE ${this.run.wave}`;
      this.el.hudTrackName.textContent = this.run.title;
      this.el.hudBpmTag.textContent = `${this.run.bpm} BPM`;
      this.el.highwayWrap.classList.remove('fever-active');
      this.el.countdownOverlay.hidden = false;
      this.el.countdownText.textContent = 'READY';

      this.playState = 'countdown';
      this.updateHud();
      this.startLoop();
    }

    retryCurrentRun() {
      if (!this.run && this.lastRunResult) {
        if (this.lastRunResult.mode === 'infinite') {
          this.startInfiniteMode();
        } else {
          this.startCampaignStage(this.lastRunResult.stageId);
        }
        return;
      }
      if (!this.run) return;
      if (this.run.mode === 'infinite') {
        this.startInfiniteMode();
      } else {
        this.startCampaignStage(this.run.stageId);
      }
    }

    togglePause(forceState) {
      if (this.playState !== 'playing' && this.playState !== 'paused') return;
      const shouldPause = typeof forceState === 'boolean' ? forceState : this.playState === 'playing';
      this.playState = shouldPause ? 'paused' : 'playing';
      this.el.pauseOverlay.hidden = !shouldPause;
      if (!shouldPause) {
        this.lastFrameTs = performance.now();
      }
    }

    startLoop() {
      this.stopLoop();
      this.lastFrameTs = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0, (now - this.lastFrameTs) / 1000));
        this.lastFrameTs = now;
        this.update(dt);
        this.draw();
        if (this.screen === 'play') {
          this.rafId = global.requestAnimationFrame(tick);
        }
      };
      this.rafId = global.requestAnimationFrame(tick);
    }

    stopLoop() {
      if (this.rafId !== null) {
        global.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    handleLanePress(lane) {
      this.lanePressed[lane] = true;
      this.laneFlash[lane] = 1;
      const btn = this.el.padButtons.find((b) => Number(b.dataset.lane) === lane);
      if (btn) btn.classList.add('pressed');

      if (this.playState !== 'playing' || !this.run) {
        this.audio.playPadClick();
        return;
      }

      const t = this.run.songTime;
      // Find earliest unhit note in this lane within hit window
      let candidate = null;
      let bestAbs = Infinity;
      for (let i = 0; i < this.run.notes.length; i++) {
        const n = this.run.notes[i];
        if (n.hit || n.missed || n.lane !== lane) continue;
        const diff = Math.abs(n.time - t);
        if (diff <= WIN_MISS && diff < bestAbs) {
          bestAbs = diff;
          candidate = n;
        }
      }

      if (!candidate) {
        this.audio.playPadClick();
        return;
      }

      let judge = 'MISS';
      if (bestAbs <= WIN_PERFECT) judge = 'PERFECT';
      else if (bestAbs <= WIN_GREAT) judge = 'GREAT';
      else if (bestAbs <= WIN_GOOD) judge = 'GOOD';

      if (judge === 'MISS') {
        candidate.missed = true;
        this.applyJudgment('MISS', lane);
      } else {
        candidate.hit = true;
        if (candidate.duration > 0) {
          candidate.holding = true;
          candidate.lastHoldTick = t;
        }
        this.applyJudgment(judge, lane);
      }
    }

    handleLaneRelease(lane) {
      this.lanePressed[lane] = false;
      const btn = this.el.padButtons.find((b) => Number(b.dataset.lane) === lane);
      if (btn) btn.classList.remove('pressed');

      if (!this.run || this.playState !== 'playing') return;
      // Release any active hold note in this lane
      for (let i = 0; i < this.run.notes.length; i++) {
        const n = this.run.notes[i];
        if (n.holding && n.lane === lane) {
          const endT = n.time + n.duration;
          if (this.run.songTime >= endT - 0.16) {
            n.holding = false;
            n.holdDone = true;
            this.run.score += this.run.feverActive ? 300 : 150;
          } else {
            n.holding = false;
          }
        }
      }
    }

    applyJudgment(judge, lane) {
      const r = this.run;
      r.judges[judge]++;
      this.save.totalSteps = (this.save.totalSteps || 0) + (judge === 'MISS' ? 0 : 1);

      const laneInfo = global.ArcadeTracks.LANES[lane];
      const feverMult = r.feverActive ? 2 : 1;

      if (judge === 'MISS') {
        r.combo = 0;
        r.groove = Math.max(0, r.groove - 9.5);
        r.fever = Math.max(0, r.fever - 10);
        this.audio.playMiss();
        this.shakeTime = 0.14;
        this.el.deckLedStatus.textContent = 'MISS!';
        this.el.deckLedStatus.style.color = '#ff3b5c';
      } else {
        r.combo++;
        if (r.combo > r.maxCombo) r.maxCombo = r.combo;
        const comboBonus = 1 + Math.min(1.5, Math.floor(r.combo / 10) * 0.15);

        if (judge === 'PERFECT') {
          r.score += Math.round(300 * comboBonus * feverMult);
          r.groove = Math.min(100, r.groove + 3.6);
          if (!r.feverActive) r.fever = Math.min(100, r.fever + 7.5);
        } else if (judge === 'GREAT') {
          r.score += Math.round(200 * comboBonus * feverMult);
          r.groove = Math.min(100, r.groove + 2.2);
          if (!r.feverActive) r.fever = Math.min(100, r.fever + 4.5);
        } else {
          r.score += Math.round(100 * feverMult);
          r.groove = Math.min(100, r.groove + 0.6);
          if (!r.feverActive) r.fever = Math.min(100, r.fever + 2);
        }

        this.comboScale = 1.45;
        this.audio.playStepHit(judge, r.combo);
        this.spawnHitEffects(lane, laneInfo.color, judge);
        this.el.deckLedStatus.textContent = r.feverActive ? 'FEVER ×2' : `${r.combo} COMBO`;
        this.el.deckLedStatus.style.color = r.feverActive ? '#ffc83d' : '#39ff88';

        // Trigger Fever!
        if (!r.feverActive && r.fever >= 100) {
          r.feverActive = true;
          r.feverRemaining = 8.0;
          r.feverCount++;
          this.audio.setFever(true);
          this.audio.playFeverStart();
          this.el.highwayWrap.classList.add('fever-active');
          this.shakeTime = 0.22;
        }
      }

      this.judgePopup = {
        text: judge,
        color: judge === 'PERFECT' ? '#ffc83d' : judge === 'GREAT' ? '#00d4ff' : judge === 'GOOD' ? '#39ff88' : '#ff3b5c',
        ttl: 0.48,
        maxTtl: 0.48
      };

      this.updateHud();

      if (r.groove <= 0) {
        this.finishRun(false);
      }
    }

    spawnHitEffects(lane, color, judge) {
      const geo = this.getHighwayGeometry();
      const cx = geo.left + (lane + 0.5) * geo.laneW;
      const cy = geo.receptorY;

      this.shockwaves.push({ x: cx, y: cy, radius: 14, maxR: judge === 'PERFECT' ? 68 : 48, color, alpha: 1 });
      const count = judge === 'PERFECT' ? 14 : 8;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.3;
        const spd = 80 + Math.random() * 190;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 3 + Math.random() * 4,
          color: i % 3 === 0 ? '#fff7e8' : color,
          life: 0.36 + Math.random() * 0.22,
          maxLife: 0.55
        });
      }
    }

    update(dt) {
      // Decay visual effects
      for (let i = 0; i < 5; i++) {
        if (!this.lanePressed[i]) {
          this.laneFlash[i] = Math.max(0, this.laneFlash[i] - dt * 5.5);
        }
      }
      this.comboScale = Math.max(1, this.comboScale - dt * 2.4);
      this.shakeTime = Math.max(0, this.shakeTime - dt);

      if (this.judgePopup) {
        this.judgePopup.ttl -= dt;
        if (this.judgePopup.ttl <= 0) this.judgePopup = null;
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const s = this.shockwaves[i];
        s.radius += (s.maxR - s.radius) * Math.min(1, dt * 14);
        s.alpha -= dt * 3.1;
        if (s.alpha <= 0) this.shockwaves.splice(i, 1);
      }

      if (!this.run || this.playState === 'paused' || this.playState === 'finished') return;

      // Countdown before song starts
      if (this.playState === 'countdown') {
        this.run.countdownSec -= dt;
        const mark = Math.ceil(this.run.countdownSec * 2);
        if (mark !== this.run.lastCountdownMark) {
          this.run.lastCountdownMark = mark;
          if (mark >= 3) {
            this.el.countdownText.textContent = '3';
            this.audio.playCountdownBeep(false);
          } else if (mark === 2) {
            this.el.countdownText.textContent = '2';
            this.audio.playCountdownBeep(false);
          } else if (mark === 1) {
            this.el.countdownText.textContent = '1';
            this.audio.playCountdownBeep(false);
          } else {
            this.el.countdownText.textContent = 'STEP!';
            this.audio.playCountdownBeep(true);
          }
        }
        if (this.run.countdownSec <= 0) {
          this.el.countdownOverlay.hidden = true;
          this.playState = 'playing';
        }
        return;
      }

      // Active Gameplay
      const r = this.run;
      r.songTime += dt;

      // Fever timer
      if (r.feverActive) {
        r.feverRemaining -= dt;
        r.fever = Math.max(0, (r.feverRemaining / 8.0) * 100);
        if (r.feverRemaining <= 0) {
          r.feverActive = false;
          r.fever = 0;
          this.audio.setFever(false);
          this.el.highwayWrap.classList.remove('fever-active');
        }
      }

      // Music sequencer & Infinite wave management
      if (r.mode === 'campaign') {
        this.audio.updateMusic(r.stage, r.songTime, r.bpm);
      } else {
        // Ensure upcoming infinite waves exist
        const lastWave = r.waves[r.waves.length - 1];
        if (r.songTime > lastWave.startTimeSec - 4.0) {
          const nextWave = global.ArcadeTracks.createInfiniteWave(
            lastWave.waveIndex + 1,
            lastWave.endTimeSec,
            r.nextNoteId
          );
          r.nextNoteId = nextWave.nextNoteId;
          r.waves.push(nextWave);
          nextWave.notes.forEach((n) => {
            r.notes.push(Object.assign({}, n, {
              hit: false,
              missed: false,
              holding: false,
              holdDone: false,
              lastHoldTick: 0
            }));
          });
        }

        // Determine active wave
        let activeWave = r.waves[0];
        for (let i = 0; i < r.waves.length; i++) {
          if (r.songTime >= r.waves[i].startTimeSec) activeWave = r.waves[i];
        }
        if (activeWave.waveIndex !== r.wave) {
          r.wave = activeWave.waveIndex;
          r.bpm = activeWave.bpm;
          r.beatSec = activeWave.beatSec;
          r.stage = activeWave.musicProfile;
          this.el.hudStageTag.textContent = `WAVE ${r.wave}`;
          this.el.hudBpmTag.textContent = `${r.bpm} BPM`;
        }
        this.audio.updateInfiniteMusic(activeWave, r.songTime);
      }

      // Process hold ticks & missed notes
      for (let i = 0; i < r.notes.length; i++) {
        const n = r.notes[i];

        // Active hold bonus ticks
        if (n.holding && !n.holdDone) {
          const endT = n.time + n.duration;
          if (r.songTime - n.lastHoldTick >= r.beatSec * 0.5) {
            n.lastHoldTick = r.songTime;
            r.score += r.feverActive ? 120 : 60;
            r.groove = Math.min(100, r.groove + 0.6);
            this.spawnHitEffects(n.lane, global.ArcadeTracks.LANES[n.lane].color, 'GREAT');
          }
          if (r.songTime >= endT) {
            n.holding = false;
            n.holdDone = true;
            r.score += r.feverActive ? 300 : 150;
          }
        }

        // Check passed unhit notes -> MISS
        if (!n.hit && !n.missed && r.songTime - n.time > WIN_MISS) {
          n.missed = true;
          this.applyJudgment('MISS', n.lane);
          if (this.playState === 'finished') return;
        }
      }

      // Check Campaign Completion
      if (r.mode === 'campaign' && r.songTime >= r.totalDuration) {
        this.finishRun(true);
        return;
      }

      this.updateHud();
    }

    updateHud() {
      const r = this.run;
      if (!r) return;
      this.el.grooveFill.style.width = `${Math.max(0, Math.min(100, r.groove))}%`;
      this.el.feverFill.style.width = `${Math.max(0, Math.min(100, r.fever))}%`;
      this.el.feverBadge.classList.toggle('active', r.feverActive);
      this.el.hudScore.textContent = String(r.score).padStart(6, '0');
      if (r.mode === 'campaign') {
        const pct = Math.min(100, (r.songTime / r.totalDuration) * 100);
        this.el.songProgressFill.style.width = `${pct}%`;
      } else {
        this.el.songProgressFill.style.width = `${((r.songTime * 12) % 100)}%`;
      }
    }

    finishRun(cleared) {
      if (this.playState === 'finished' || !this.run) return;
      this.playState = 'finished';
      const r = this.run;
      this.audio.setFever(false);
      this.el.highwayWrap.classList.remove('fever-active');

      const totalJudged = Math.max(1, r.judges.PERFECT + r.judges.GREAT + r.judges.GOOD + r.judges.MISS);
      const weighted = r.judges.PERFECT * 1.0 + r.judges.GREAT * 0.75 + r.judges.GOOD * 0.4;
      const accuracy = (weighted / totalJudged) * 100;

      const isInfinite = r.mode === 'infinite';
      const effectiveCleared = isInfinite ? r.score > 0 : cleared;
      const rank = isInfinite
        ? (r.wave >= 7 ? 'SSS' : r.wave >= 5 ? 'SS' : r.wave >= 3 ? 'S' : r.wave >= 2 ? 'A' : 'B')
        : computeRank(accuracy, cleared, r.judges);
      const stars = isInfinite ? Math.min(3, Math.max(1, Math.floor(r.wave / 2) + 1)) : computeStars(accuracy, cleared);

      let isNewBest = false;
      let unlockedNext = false;

      if (!isInfinite) {
        const prev = this.save.stages[r.stageId] || {
          cleared: false,
          stars: 0,
          bestScore: 0,
          bestAccuracy: 0,
          bestCombo: 0,
          bestRank: ''
        };
        if (r.score > prev.bestScore) isNewBest = true;
        if (cleared) {
          this.audio.playStageClear();
          const rankOrder = ['C', 'B', 'A', 'S', 'SS', 'SSS'];
          const betterRank =
            rankOrder.indexOf(rank) >= rankOrder.indexOf(prev.bestRank) ? rank : prev.bestRank;
          this.save.stages[r.stageId] = {
            cleared: true,
            stars: Math.max(prev.stars || 0, stars),
            bestScore: Math.max(prev.bestScore || 0, r.score),
            bestAccuracy: Math.max(prev.bestAccuracy || 0, accuracy),
            bestCombo: Math.max(prev.bestCombo || 0, r.maxCombo),
            bestRank: betterRank
          };
          if (r.stageId < 10 && this.save.unlockedStage <= r.stageId) {
            this.save.unlockedStage = r.stageId + 1;
            unlockedNext = true;
          }
        } else {
          this.audio.playGameOver();
          this.save.stages[r.stageId] = Object.assign({}, prev, {
            bestScore: Math.max(prev.bestScore || 0, r.score),
            bestCombo: Math.max(prev.bestCombo || 0, r.maxCombo)
          });
        }
      } else {
        this.audio.playGameOver();
        this.save.infinite.plays = (this.save.infinite.plays || 0) + 1;
        if (r.score > (this.save.infinite.bestScore || 0)) {
          isNewBest = true;
          this.save.infinite.bestScore = r.score;
        }
        this.save.infinite.bestCombo = Math.max(this.save.infinite.bestCombo || 0, r.maxCombo);
        this.save.infinite.bestWave = Math.max(this.save.infinite.bestWave || 0, r.wave);
        this.save.infinite.bestTime = Math.max(this.save.infinite.bestTime || 0, r.songTime);
      }

      persistSave(this.save);

      this.lastRunResult = {
        mode: r.mode,
        stageId: r.stageId,
        title: r.title,
        bpm: r.bpm,
        speed: this.save.settings.speed.toFixed(1),
        wave: r.wave,
        cleared: effectiveCleared,
        rank,
        stars,
        score: r.score,
        accuracy,
        maxCombo: r.maxCombo,
        feverCount: r.feverCount,
        judges: Object.assign({}, r.judges)
      };

      // Populate Result Modal
      this.el.resModeBadge.textContent = isInfinite
        ? `무한 챌린지 · WAVE ${r.wave}`
        : `STAGE ${String(r.stageId).padStart(2, '0')} ${cleared ? 'CLEAR!' : 'FAILED'}`;
      this.el.resModeBadge.classList.toggle('fail', !isInfinite && !cleared);
      this.el.resHeading.textContent = r.title;
      this.el.resUnlockBanner.hidden = !unlockedNext;
      if (unlockedNext) {
        const nextSt = global.ArcadeTracks.CAMPAIGN_STAGES.find((s) => s.id === r.stageId + 1);
        this.el.resUnlockBanner.textContent = `🔓 STAGE ${String(r.stageId + 1).padStart(2, '0')} '${nextSt ? nextSt.title : ''}' 해금 완료!`;
      }

      this.el.resRankStamp.textContent = rank;
      this.el.resRankStamp.style.color = rank === 'FAIL' ? '#ff3b5c' : '#ffc83d';
      this.el.resStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      this.el.resScore.textContent = r.score.toLocaleString();
      this.el.resNewRecord.hidden = !isNewBest;
      this.el.resAccuracy.textContent = `${accuracy.toFixed(1)}%`;
      this.el.resCombo.textContent = String(r.maxCombo);
      this.el.resFever.textContent = `${r.feverCount}회`;
      this.el.resPerfect.textContent = String(r.judges.PERFECT);
      this.el.resGreat.textContent = String(r.judges.GREAT);
      this.el.resGood.textContent = String(r.judges.GOOD);
      this.el.resMiss.textContent = String(r.judges.MISS);

      this.el.btnResNext.hidden = !(!isInfinite && cleared && r.stageId < 10);
      this.el.modalResult.hidden = false;
    }

    openRankCardModal(defaultMode) {
      this.cardViewMode = defaultMode === 'last' && this.lastRunResult ? 'last' : 'summary';
      this.el.cardNickInput.value = this.save.settings.nickname || '동네고수';
      this.refreshRankCardPreview();
      this.el.modalCard.hidden = false;
    }

    refreshRankCardPreview() {
      const hasLast = !!this.lastRunResult;
      if (this.cardViewMode === 'last' && !hasLast) {
        this.cardViewMode = 'summary';
      }
      this.el.btnCardLast.classList.toggle('active', this.cardViewMode === 'last');
      this.el.btnCardSummary.classList.toggle('active', this.cardViewMode === 'summary');
      this.el.btnCardLast.disabled = !hasLast;

      this.currentCardObj = global.ArcadeRankCard.renderRankingCard({
        mode: this.cardViewMode,
        nickname: this.el.cardNickInput.value || this.save.settings.nickname,
        lastRun: this.lastRunResult,
        saveData: this.save
      });
      this.el.cardPreviewImg.src = this.currentCardObj.dataUrl;
    }

    getHighwayGeometry() {
      const w = this.canvasW || 400;
      const h = this.canvasH || 360;
      const maxHighwayW = Math.min(w - 20, 520);
      const laneW = maxHighwayW / 5;
      const left = (w - maxHighwayW) / 2;
      const receptorY = Math.max(46, Math.min(72, h * 0.17));
      return { w, h, highwayW: maxHighwayW, laneW, left, receptorY };
    }

    draw() {
      const ctx = this.ctx;
      const geo = this.getHighwayGeometry();
      const { w, h, highwayW, laneW, left, receptorY } = geo;
      const r = this.run;

      ctx.save();
      if (this.shakeTime > 0) {
        const mag = 5 * (this.shakeTime / 0.22);
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      // 1. Background Stage + Beat Pulse
      const beatPhase = r ? ((r.songTime / r.beatSec) % 1) : 0;
      const beatKick = Math.pow(Math.max(0, 1 - beatPhase * 2.2), 2);
      const themeColor = r ? r.stage.themeColor : '#00d4ff';

      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, r && r.feverActive ? '#24182b' : '#101626');
      bgGrad.addColorStop(1, '#080b13');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Side Arcade Equalizer / Subwoofer Glow (visible on desktop/tablet margins)
      if (left > 34) {
        const barCount = 8;
        const sideW = left - 18;
        for (let i = 0; i < barCount; i++) {
          const level = 0.22 + 0.68 * Math.abs(Math.sin((r ? r.songTime * 5 : 0) + i * 0.9)) * (0.5 + beatKick * 0.7);
          const bh = (h * 0.72) / barCount - 6;
          const by = h * 0.15 + i * (bh + 6);
          const bw = Math.max(10, sideW * level);
          ctx.fillStyle = r && r.feverActive
            ? (i % 2 === 0 ? 'rgba(255, 200, 61, 0.35)' : 'rgba(255, 59, 92, 0.35)')
            : 'rgba(0, 212, 255, 0.22)';
          ctx.fillRect(left - 12 - bw, by, bw, bh);
          ctx.fillRect(left + highwayW + 12, by, bw, bh);
        }
      }

      // 2. Highway Track Surface
      ctx.fillStyle = 'rgba(13, 18, 30, 0.92)';
      ctx.fillRect(left, 0, highwayW, h);

      // Vertical Lane Dividers & Active Lane Beams
      const lanes = global.ArcadeTracks.LANES;
      for (let i = 0; i < 5; i++) {
        const lx = left + i * laneW;
        if (this.laneFlash[i] > 0.02) {
          const g = ctx.createLinearGradient(0, receptorY, 0, h);
          g.addColorStop(0, lanes[i].color + '66');
          g.addColorStop(1, lanes[i].color + '08');
          ctx.fillStyle = g;
          ctx.fillRect(lx + 1, 0, laneW - 2, h);
        }
        ctx.strokeStyle = 'rgba(120, 145, 195, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, h);
        ctx.stroke();
      }
      ctx.strokeStyle = r && r.feverActive ? '#ffc83d' : '#4a5a7e';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(left, 0, highwayW, h);

      // Scroll speed pixels per second (scales with viewport height & user speed)
      const speedMult = this.save.settings.speed || 1.5;
      const pxPerSec = Math.max(240, h * 0.72) * speedMult;

      // 3. Beat Grid Lines (moving upward)
      if (r) {
        const firstBeat = Math.floor(r.songTime / r.beatSec);
        for (let b = firstBeat; b < firstBeat + 14; b++) {
          const bt = b * r.beatSec;
          const y = receptorY + (bt - r.songTime) * pxPerSec;
          if (y < 0 || y > h) continue;
          ctx.strokeStyle = b % 4 === 0 ? 'rgba(255, 200, 61, 0.25)' : 'rgba(255, 255, 255, 0.07)';
          ctx.lineWidth = b % 4 === 0 ? 2 : 1;
          ctx.beginPath();
          ctx.moveTo(left, y);
          ctx.lineTo(left + highwayW, y);
          ctx.stroke();
        }
      }

      // 4. Top Judgment Receptor Bar
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fillRect(left, receptorY - 26, highwayW, 52);

      for (let i = 0; i < 5; i++) {
        const cx = left + (i + 0.5) * laneW;
        const lInfo = lanes[i];
        const flash = this.laneFlash[i];
        const rad = Math.min(laneW * 0.37, 25) * (1 + beatKick * 0.05 + flash * 0.12);

        ctx.save();
        ctx.translate(cx, receptorY);
        ctx.fillStyle = flash > 0.1 ? lInfo.color : '#172033';
        ctx.strokeStyle = lInfo.color;
        ctx.lineWidth = flash > 0.1 ? 3.5 : 2.2;
        this.drawNoteShape(ctx, i, rad);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = flash > 0.1 ? '#111' : lInfo.color;
        ctx.font = `900 ${Math.round(rad * 0.95)}px "Noto Sans KR", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lInfo.arrow, 0, 1);

        // Subtle key hint above receptor
        ctx.fillStyle = 'rgba(255, 247, 232, 0.55)';
        ctx.font = '800 10px monospace';
        ctx.fillText(lInfo.key, 0, -rad - 9);
        ctx.restore();
      }

      // 5. Rising Notes & Hold Beams
      if (r) {
        const noteRad = Math.min(laneW * 0.36, 24);
        for (let i = 0; i < r.notes.length; i++) {
          const n = r.notes[i];
          if (n.missed && r.songTime > n.time + 0.35) continue;
          if (n.hit && n.duration === 0) continue;
          if (n.holdDone) continue;

          const headY = receptorY + (n.time - r.songTime) * pxPerSec;
          const tailY = n.duration > 0 ? receptorY + (n.time + n.duration - r.songTime) * pxPerSec : headY;

          if (tailY < -40 || headY > h + 50) continue;

          const cx = left + (n.lane + 0.5) * laneW;
          const lInfo = lanes[n.lane];

          // Draw hold beam first
          if (n.duration > 0) {
            const topY = n.holding ? receptorY : Math.max(receptorY - 12, headY);
            const beamH = Math.max(0, tailY - topY);
            if (beamH > 0) {
              const bw = noteRad * 0.85;
              ctx.fillStyle = n.holding ? '#fff7e8aa' : lInfo.color + '88';
              ctx.fillRect(cx - bw / 2, topY, bw, beamH);
              ctx.strokeStyle = lInfo.color;
              ctx.lineWidth = 2;
              ctx.strokeRect(cx - bw / 2, topY, bw, beamH);
            }
          }

          // Draw note head
          if (!n.hit || n.holding) {
            const drawY = n.holding ? receptorY : headY;
            ctx.save();
            ctx.translate(cx, drawY);
            ctx.shadowColor = lInfo.color;
            ctx.shadowBlur = r.feverActive ? 18 : 11;

            ctx.fillStyle = lInfo.color;
            ctx.strokeStyle = '#fff7e8';
            ctx.lineWidth = n.isJump ? 3 : 2;
            this.drawNoteShape(ctx, n.lane, noteRad);
            ctx.fill();
            ctx.stroke();

            ctx.shadowBlur = 0;
            ctx.fillStyle = n.lane === 2 ? '#1f1300' : '#ffffff';
            ctx.font = `900 ${Math.round(noteRad * 0.96)}px "Noto Sans KR", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(lInfo.arrow, 0, 1);
            ctx.restore();
          }
        }
      }

      // 6. Shockwaves & Hit Particles
      this.shockwaves.forEach((s) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      this.particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.restore();
      });

      // 7. Center Floating Combo & Judgment Text
      if (r && r.combo >= 2) {
        ctx.save();
        ctx.translate(w / 2, h * 0.54);
        ctx.scale(this.comboScale, this.comboScale);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = r.feverActive ? '#ffc83d' : '#fff7e8';
        ctx.shadowColor = r.feverActive ? '#ff3b5c' : themeColor;
        ctx.shadowBlur = 16;
        ctx.font = '900 50px monospace';
        ctx.fillText(String(r.combo), 0, 0);
        ctx.shadowBlur = 0;
        ctx.fillStyle = r.feverActive ? '#ffc83d' : '#9aa7c4';
        ctx.font = '900 13px monospace';
        ctx.fillText(r.feverActive ? 'FEVER COMBO ×2' : 'COMBO', 0, 32);
        ctx.restore();
      }

      if (this.judgePopup) {
        const prog = 1 - this.judgePopup.ttl / this.judgePopup.maxTtl;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - prog * 1.15);
        ctx.translate(w / 2, h * 0.41 - prog * 18);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '900 30px monospace';
        ctx.fillStyle = this.judgePopup.color;
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 10;
        ctx.fillText(this.judgePopup.text + (this.judgePopup.text === 'PERFECT' ? '!' : ''), 0, 0);
        ctx.restore();
      }

      ctx.restore();
    }

    drawNoteShape(ctx, lane, r) {
      ctx.beginPath();
      if (lane === 2) {
        // Octagon center step pad
        for (let i = 0; i < 8; i++) {
          const ang = (Math.PI / 4) * i + Math.PI / 8;
          const x = Math.cos(ang) * r;
          const y = Math.sin(ang) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
      } else {
        // Beveled arcade tile
        const k = r * 0.92;
        const c = r * 0.34;
        ctx.moveTo(-k + c, -k);
        ctx.lineTo(k - c, -k);
        ctx.lineTo(k, -k + c);
        ctx.lineTo(k, k - c);
        ctx.lineTo(k - c, k);
        ctx.lineTo(-k + c, k);
        ctx.lineTo(-k, k - c);
        ctx.lineTo(-k, -k + c);
        ctx.closePath();
      }
    }
  }

  global.addEventListener('DOMContentLoaded', () => {
    global.ArcadeDanceApp = new ArcadeDanceGame();
  });
})(window);
