/* 동네 코인노래방 100점 도전기 — Core 60fps Rhythm Engine & Booth Controller
 * Pure Vanilla JS, zero external dependencies.
 */

(function (global) {
  'use strict';

  const SAVE_KEY = 'coin_karaoke_save_v1';
  const PLAYHEAD_RATIO = 0.24; // X position of the mic judgement line on canvas
  const LOOKAHEAD_SEC = 3.2;   // Seconds visible ahead of playhead
  const LANE_COLORS = ['#00d9b5', '#38bdf8', '#ffb800'];
  const LANE_LABELS = ['저음', '중음', '고음'];

  function defaultSave() {
    return {
      clearedStages: {},
      bestScores: {},
      endlessBest: { wave: 0, rawScore: 0, maxCombo: 0 },
      totalPlays: 0,
      perfect100Count: 0,
      muted: false,
      nickname: '동네열창러'
    };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultSave(), parsed, {
        clearedStages: parsed.clearedStages || {},
        bestScores: parsed.bestScores || {},
        endlessBest: Object.assign({ wave: 0, rawScore: 0, maxCombo: 0 }, parsed.endlessBest || {})
      });
    } catch (e) {
      return defaultSave();
    }
  }

  function persistSave(data) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (e) {
      // Ignore storage quota / private mode failures
    }
  }

  class CoinKaraokeGame {
    constructor() {
      this.save = loadSave();
      this.audio = new global.KaraokeAudio();
      this.audio.setMuted(this.save.muted);

      this.mode = 'campaign'; // 'campaign' | 'endless'
      this.freeSelect = false;
      this.state = 'lobby';   // 'lobby' | 'playing' | 'paused' | 'result'

      this.chart = null;
      this.currentStage = null;
      this.songTime = 0;
      this.lastFrameTs = 0;
      this.rafId = null;

      // Active play stats
      this.activeLane = -1; // -1 = not singing, 0/1/2 = low/mid/high
      this.heldLanes = new Set();
      this.pointerCanvasLane = -1;
      this.combo = 0;
      this.maxCombo = 0;
      this.rawScore = 0;
      this.fever = 0; // 0..100
      this.vocalHp = 100; // Endless HP
      this.endlessWave = 0;
      this.endlessTotalRaw = 0;
      this.endlessHitPitch = 0;
      this.endlessTotPitch = 0;
      this.endlessBeatHits = 0;
      this.endlessBeatTotal = 0;
      this.endlessMaxDb = 80;
      this.endlessJumpCount = 0;

      // Visual juice
      this.particles = [];
      this.popups = [];
      this.shakeTime = 0;
      this.beatRingPulse = 0;
      this.bannerFlash = null; // { text, sub, color, life }
      this.lastResult = null;
      this.resetConfirmArmed = false;

      this._bindDOM();
      this._bindInputs();
      this._syncMuteUI();
      this.renderLobby();
      this._resizeCanvas();
    }

    _bindDOM() {
      this.el = {
        screenLobby: document.getElementById('screen-lobby'),
        screenPlay: document.getElementById('screen-play'),
        screenResult: document.getElementById('screen-result'),

        hofCount: document.getElementById('hof-count'),
        lobbyCleared: document.getElementById('lobby-cleared'),
        lobbyPerfect100: document.getElementById('lobby-perfect100'),
        lobbyEndless: document.getElementById('lobby-endless'),

        tabCampaign: document.getElementById('tab-campaign'),
        tabEndless: document.getElementById('tab-endless'),
        panelCampaign: document.getElementById('panel-campaign'),
        panelEndless: document.getElementById('panel-endless'),
        chkFreeSelect: document.getElementById('chk-free-select'),
        songGrid: document.getElementById('song-grid'),

        endlessBestWave: document.getElementById('endless-best-wave'),
        endlessBestScore: document.getElementById('endless-best-score'),
        endlessBestCombo: document.getElementById('endless-best-combo'),
        btnStartEndless: document.getElementById('btn-start-endless'),

        btnHof: document.getElementById('btn-hof'),
        btnHelp: document.getElementById('btn-help'),
        btnMute: document.getElementById('btn-mute'),

        hudCode: document.getElementById('hud-code'),
        hudTitle: document.getElementById('hud-title'),
        hudSub: document.getElementById('hud-sub'),
        hudScoreLabel: document.getElementById('hud-score-label'),
        hudScore: document.getElementById('hud-score'),
        hudCombo: document.getElementById('hud-combo'),
        hudHpWrap: document.getElementById('hud-hp-wrap'),
        hudHpFill: document.getElementById('hud-hp-fill'),

        btnPause: document.getElementById('btn-pause'),
        btnQuit: document.getElementById('btn-quit'),
        pauseOverlay: document.getElementById('pause-overlay'),
        btnResume: document.getElementById('btn-resume'),
        btnRestartPause: document.getElementById('btn-restart-pause'),
        btnExitPause: document.getElementById('btn-exit-pause'),

        monitorWrap: document.getElementById('monitor-wrap'),
        canvas: document.getElementById('game-canvas'),

        lyricsSection: document.getElementById('lyrics-section'),
        lyricBase: document.getElementById('lyric-current-base'),
        lyricFill: document.getElementById('lyric-current-fill'),
        lyricNext: document.getElementById('lyric-next'),

        padLanes: [
          document.getElementById('pad-lane-0'),
          document.getElementById('pad-lane-1'),
          document.getElementById('pad-lane-2')
        ],
        padBeat: document.getElementById('pad-beat'),
        padHighBonus: document.getElementById('pad-high-bonus'),
        padInterlude: document.getElementById('pad-interlude'),

        resModeKicker: document.getElementById('res-mode-kicker'),
        resSongTitle: document.getElementById('res-song-title'),
        resStamp: document.getElementById('res-stamp'),
        resScoreNum: document.getElementById('res-score-num'),
        resGradeTitle: document.getElementById('res-grade-title'),
        resComment: document.getElementById('res-comment'),
        resPitch: document.getElementById('res-pitch'),
        resBeat: document.getElementById('res-beat'),
        resHigh: document.getElementById('res-high'),
        resJump: document.getElementById('res-jump'),
        resCombo: document.getElementById('res-combo'),
        resRaw: document.getElementById('res-raw'),

        btnNextStage: document.getElementById('btn-next-stage'),
        btnRetry: document.getElementById('btn-retry'),
        btnBackLobby: document.getElementById('btn-back-lobby'),

        inputNickname: document.getElementById('input-nickname'),
        scorecardPreview: document.getElementById('scorecard-preview'),
        btnDownloadPng: document.getElementById('btn-download-png'),
        downloadStatus: document.getElementById('download-status'),

        modalHof: document.getElementById('modal-hof'),
        btnCloseHof: document.getElementById('btn-close-hof'),
        hofSummary: document.getElementById('hof-summary'),
        hofGrid: document.getElementById('hof-grid'),
        btnResetSave: document.getElementById('btn-reset-save'),

        modalHelp: document.getElementById('modal-help'),
        btnCloseHelp: document.getElementById('btn-close-help'),
        btnCloseHelpOk: document.getElementById('btn-close-help-ok'),

        toast: document.getElementById('toast')
      };

      this.ctx = this.el.canvas.getContext('2d');
      this.el.inputNickname.value = this.save.nickname || '동네열창러';
    }

    _bindInputs() {
      // Header actions
      this.el.btnMute.addEventListener('click', () => {
        this.save.muted = !this.save.muted;
        this.audio.setMuted(this.save.muted);
        persistSave(this.save);
        this._syncMuteUI();
        this.showToast(this.save.muted ? '소리를 껐습니다 (음소거)' : '소리를 켰습니다');
      });

      this.el.btnHof.addEventListener('click', () => this.openHofModal());
      this.el.btnCloseHof.addEventListener('click', () => this.el.modalHof.classList.add('is-hidden'));
      this.el.modalHof.addEventListener('click', (e) => {
        if (e.target === this.el.modalHof) this.el.modalHof.classList.add('is-hidden');
      });

      this.el.btnHelp.addEventListener('click', () => this.el.modalHelp.classList.remove('is-hidden'));
      this.el.btnCloseHelp.addEventListener('click', () => this.el.modalHelp.classList.add('is-hidden'));
      this.el.btnCloseHelpOk.addEventListener('click', () => this.el.modalHelp.classList.add('is-hidden'));
      this.el.modalHelp.addEventListener('click', (e) => {
        if (e.target === this.el.modalHelp) this.el.modalHelp.classList.add('is-hidden');
      });

      this.el.btnResetSave.addEventListener('click', () => {
        if (!this.resetConfirmArmed) {
          this.resetConfirmArmed = true;
          this.el.btnResetSave.textContent = '정말 초기화? 한 번 더 클릭';
          setTimeout(() => {
            this.resetConfirmArmed = false;
            this.el.btnResetSave.textContent = '기록 초기화';
          }, 4000);
          return;
        }
        this.resetConfirmArmed = false;
        this.el.btnResetSave.textContent = '기록 초기화';
        this.save = defaultSave();
        persistSave(this.save);
        this._syncMuteUI();
        this.renderLobby();
        this.openHofModal();
        this.showToast('저장된 모든 기록을 초기화했습니다.');
      });

      // Mode tabs
      this.el.tabCampaign.addEventListener('click', () => this.switchLobbyTab('campaign'));
      this.el.tabEndless.addEventListener('click', () => this.switchLobbyTab('endless'));
      this.el.chkFreeSelect.addEventListener('change', (e) => {
        this.freeSelect = e.target.checked;
        this.renderSongGrid();
      });

      this.el.btnStartEndless.addEventListener('click', () => this.startEndless());

      // Play pause/quit
      this.el.btnPause.addEventListener('click', () => this.togglePause());
      this.el.btnResume.addEventListener('click', () => this.togglePause(false));
      this.el.btnRestartPause.addEventListener('click', () => {
        this.el.pauseOverlay.classList.add('is-hidden');
        if (this.chart && this.chart.isEndless) this.startEndless();
        else if (this.currentStage) this.startStage(this.currentStage.id);
      });
      this.el.btnExitPause.addEventListener('click', () => this.returnToLobby());
      this.el.btnQuit.addEventListener('click', () => this.returnToLobby());

      // Result navigation
      this.el.btnNextStage.addEventListener('click', () => {
        if (this.lastResult && !this.lastResult.isEndless && this.lastResult.stage.id < 10) {
          this.startStage(this.lastResult.stage.id + 1);
        } else {
          this.returnToLobby();
        }
      });
      this.el.btnRetry.addEventListener('click', () => {
        if (this.lastResult && this.lastResult.isEndless) this.startEndless();
        else if (this.lastResult) this.startStage(this.lastResult.stage.id);
      });
      this.el.btnBackLobby.addEventListener('click', () => this.returnToLobby());

      // Score Card Nickname & Download
      this.el.inputNickname.addEventListener('input', () => {
        this.save.nickname = this.el.inputNickname.value.trim().slice(0, 14) || '동네열창러';
        persistSave(this.save);
        this._refreshScoreCardPreview();
      });

      this.el.btnDownloadPng.addEventListener('click', () => {
        if (!this.lastResult) return;
        this.audio.playRemoteBeep(980);
        const nick = this.el.inputNickname.value.trim() || '동네열창러';
        this.save.nickname = nick;
        persistSave(this.save);
        global.KaraokeScoreCard.downloadScoreCard(this.lastResult, this.save, nick, (filename) => {
          this.el.downloadStatus.textContent = `✓ ${filename} 저장 완료!`;
          this.showToast('1080×1350 노래방 점수표 PNG 저장 완료!');
        });
      });

      // Pitch Pad Pointer Events (Multi-touch & mouse hold friendly)
      this.el.padLanes.forEach((btn, laneIdx) => {
        const down = (e) => {
          e.preventDefault();
          this.heldLanes.add(laneIdx);
          this.activeLane = laneIdx;
          this._syncPadVisuals();
          this.audio.ensureContext();
        };
        const up = (e) => {
          e.preventDefault();
          this.heldLanes.delete(laneIdx);
          this._recomputeActiveLane();
          this._syncPadVisuals();
        };
        btn.addEventListener('pointerdown', down);
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
        btn.addEventListener('pointerleave', (e) => {
          if (e.buttons === 0 && e.pointerType === 'mouse') {
            this.heldLanes.delete(laneIdx);
            this._recomputeActiveLane();
            this._syncPadVisuals();
          }
        });
      });

      // Direct canvas touch/drag pitch selection
      const handleCanvasPointer = (e) => {
        if (this.state !== 'playing') return;
        const rect = this.el.canvas.getBoundingClientRect();
        const relY = (e.clientY - rect.top) / rect.height;
        if (relY < 0.72) {
          // Map top..bottom of pitch monitor to High(2), Mid(1), Low(0)
          let lane = 1;
          if (relY < 0.31) lane = 2;
          else if (relY > 0.50) lane = 0;
          this.pointerCanvasLane = lane;
          this.activeLane = lane;
          this._syncPadVisuals();
        }
      };

      this.el.canvas.addEventListener('pointerdown', (e) => {
        if (this.state !== 'playing') return;
        e.preventDefault();
        this.audio.ensureContext();
        handleCanvasPointer(e);
      });
      this.el.canvas.addEventListener('pointermove', (e) => {
        if (this.state !== 'playing' || this.pointerCanvasLane === -1) return;
        handleCanvasPointer(e);
      });
      const releaseCanvasPointer = () => {
        if (this.pointerCanvasLane !== -1) {
          this.pointerCanvasLane = -1;
          this._recomputeActiveLane();
          this._syncPadVisuals();
        }
      };
      this.el.canvas.addEventListener('pointerup', releaseCanvasPointer);
      this.el.canvas.addEventListener('pointercancel', releaseCanvasPointer);

      // Action buttons (Beat / High-Note / Interlude Jump)
      const bindActionPad = (btn, handler) => {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          btn.classList.add('is-pressed');
          handler();
        });
        const rel = () => btn.classList.remove('is-pressed');
        btn.addEventListener('pointerup', rel);
        btn.addEventListener('pointercancel', rel);
        btn.addEventListener('pointerleave', rel);
      };

      bindActionPad(this.el.padBeat, () => this.triggerBeatHit());
      bindActionPad(this.el.padHighBonus, () => this.triggerHighNoteTap());
      bindActionPad(this.el.padInterlude, () => this.triggerInterludeJump());

      // Keyboard Controls
      window.addEventListener('keydown', (e) => {
        if (document.activeElement === this.el.inputNickname) return;
        if (e.code === 'Escape') {
          if (!this.el.modalHof.classList.contains('is-hidden')) {
            this.el.modalHof.classList.add('is-hidden');
            return;
          }
          if (!this.el.modalHelp.classList.contains('is-hidden')) {
            this.el.modalHelp.classList.add('is-hidden');
            return;
          }
          if (this.state === 'playing' || this.state === 'paused') {
            this.togglePause();
          }
          return;
        }
        if (this.state !== 'playing') return;

        // Prevent scroll on Space/Arrow keys while playing
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
          e.preventDefault();
        }
        if (e.repeat) return;

        // Pitch hold keys
        if (e.code === 'KeyA' || e.code === 'Digit1' || e.code === 'ArrowDown') {
          this.heldLanes.add(0);
          this.activeLane = 0;
          this._syncPadVisuals();
        } else if (e.code === 'KeyS' || e.code === 'Digit2' || e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
          this.heldLanes.add(1);
          this.activeLane = 1;
          this._syncPadVisuals();
        } else if (e.code === 'KeyD' || e.code === 'Digit3' || e.code === 'ArrowUp') {
          this.heldLanes.add(2);
          this.activeLane = 2;
          this._syncPadVisuals();
        } else if (e.code === 'Space' || e.code === 'KeyJ') {
          this._flashPad(this.el.padBeat);
          // If inside high zone with no nearby beat note, allow Space to assist shouting too!
          const inHigh = this._getActiveHighZone();
          if (inHigh && !this._hasNearbyBeat(0.32)) {
            this._flashPad(this.el.padHighBonus);
            this.triggerHighNoteTap();
          } else {
            this.triggerBeatHit();
          }
        } else if (e.code === 'KeyK' || e.code === 'KeyW') {
          this._flashPad(this.el.padHighBonus);
          this.triggerHighNoteTap();
        } else if (e.code === 'KeyE' || e.code === 'KeyL' || e.code === 'Enter') {
          this._flashPad(this.el.padInterlude);
          this.triggerInterludeJump();
        }
      });

      window.addEventListener('keyup', (e) => {
        if (e.code === 'KeyA' || e.code === 'Digit1' || e.code === 'ArrowDown') {
          this.heldLanes.delete(0);
          this._recomputeActiveLane();
          this._syncPadVisuals();
        } else if (e.code === 'KeyS' || e.code === 'Digit2' || e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
          this.heldLanes.delete(1);
          this._recomputeActiveLane();
          this._syncPadVisuals();
        } else if (e.code === 'KeyD' || e.code === 'Digit3' || e.code === 'ArrowUp') {
          this.heldLanes.delete(2);
          this._recomputeActiveLane();
          this._syncPadVisuals();
        }
      });

      window.addEventListener('resize', () => this._resizeCanvas());
    }

    _recomputeActiveLane() {
      if (this.pointerCanvasLane !== -1) {
        this.activeLane = this.pointerCanvasLane;
        return;
      }
      if (this.heldLanes.size === 0) {
        this.activeLane = -1;
      } else {
        // Use the most recently added lane in Set
        let last = -1;
        this.heldLanes.forEach((v) => { last = v; });
        this.activeLane = last;
      }
    }

    _syncPadVisuals() {
      this.el.padLanes.forEach((btn, idx) => {
        btn.classList.toggle('is-pressed', this.activeLane === idx);
      });
    }

    _flashPad(btn) {
      btn.classList.add('is-pressed');
      setTimeout(() => btn.classList.remove('is-pressed'), 110);
    }

    _syncMuteUI() {
      this.el.btnMute.textContent = this.save.muted ? '🔇' : '🔊';
      this.el.btnMute.setAttribute('aria-pressed', String(this.save.muted));
    }

    showToast(msg) {
      this.el.toast.textContent = msg;
      this.el.toast.classList.remove('is-hidden');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => {
        this.el.toast.classList.add('is-hidden');
      }, 2400);
    }

    _switchScreen(name) {
      this.el.screenLobby.classList.toggle('is-active', name === 'lobby');
      this.el.screenPlay.classList.toggle('is-active', name === 'play');
      this.el.screenResult.classList.toggle('is-active', name === 'result');
      if (name === 'play') {
        setTimeout(() => this._resizeCanvas(), 0);
      }
    }

    switchLobbyTab(tab) {
      this.mode = tab;
      const isCampaign = tab === 'campaign';
      this.el.tabCampaign.classList.toggle('is-active', isCampaign);
      this.el.tabEndless.classList.toggle('is-active', !isCampaign);
      this.el.tabCampaign.setAttribute('aria-selected', String(isCampaign));
      this.el.tabEndless.setAttribute('aria-selected', String(!isCampaign));
      this.el.panelCampaign.classList.toggle('is-hidden', !isCampaign);
      this.el.panelEndless.classList.toggle('is-hidden', isCampaign);
      this.audio.playRemoteBeep(isCampaign ? 660 : 840);
    }

    getHighestUnlockedStage() {
      let maxCleared = 0;
      for (let i = 1; i <= 10; i++) {
        if (this.save.clearedStages[i]) maxCleared = i;
      }
      return Math.min(10, maxCleared + 1);
    }

    renderLobby() {
      const clearedCount = Object.keys(this.save.clearedStages).length;
      this.el.hofCount.textContent = `${clearedCount}/10`;
      this.el.lobbyCleared.textContent = `${clearedCount} / 10`;
      this.el.lobbyPerfect100.textContent = `${this.save.perfect100Count || 0}회`;
      this.el.lobbyEndless.textContent = `WAVE ${this.save.endlessBest.wave || 0}`;

      this.el.endlessBestWave.textContent = `WAVE ${this.save.endlessBest.wave || 0}`;
      this.el.endlessBestScore.textContent = `${(this.save.endlessBest.rawScore || 0).toLocaleString()}점`;
      this.el.endlessBestCombo.textContent = String(this.save.endlessBest.maxCombo || 0);

      this.renderSongGrid();
    }

    renderSongGrid() {
      const highest = this.getHighestUnlockedStage();
      const grid = this.el.songGrid;
      grid.innerHTML = '';

      global.KaraokeSongs.STAGES.forEach((st) => {
        const isUnlocked = this.freeSelect || st.id <= highest;
        const bestObj = this.save.bestScores[st.id];
        const bestScore = bestObj ? bestObj.score : 0;
        const isCleared = Boolean(this.save.clearedStages[st.id]);
        const is100 = bestScore >= 100;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'song-card'
          + (is100 ? ' is-perfect' : isCleared ? ' is-cleared' : '')
          + (!isUnlocked ? ' is-locked' : '');
        btn.disabled = !isUnlocked;

        let statusHtml = `<span class="song-status">목표 ${st.targetScore}점</span>`;
        if (!isUnlocked) {
          statusHtml = `<span class="song-status">🔒 STAGE ${st.id - 1} 클리어</span>`;
        } else if (is100) {
          statusHtml = `<span class="song-status st-100">★ 100점 만점</span>`;
        } else if (isCleared) {
          statusHtml = `<span class="song-status st-clear">CLEAR · ${bestScore}점</span>`;
        } else if (bestScore > 0) {
          statusHtml = `<span class="song-status">최고 ${bestScore}점 / 목표 ${st.targetScore}</span>`;
        }

        btn.innerHTML = `
          <div class="song-card-top">
            <span class="stage-pill">STAGE ${st.id} <span class="song-code">#${st.code}</span></span>
            ${statusHtml}
          </div>
          <div class="song-title">${st.title}</div>
          <div class="song-meta-row">
            <span>${st.artist}</span>
            <div class="song-tags">
              <span class="tag-chip">${st.badge}</span>
              <span class="tag-chip">${st.bpm} BPM</span>
            </div>
          </div>
        `;

        if (isUnlocked) {
          btn.addEventListener('click', () => this.startStage(st.id));
        }
        grid.appendChild(btn);
      });
    }

    openHofModal() {
      const stages = global.KaraokeSongs.STAGES;
      const clearedCount = Object.keys(this.save.clearedStages).length;
      let sumBest = 0;
      let bestCount = 0;
      stages.forEach((st) => {
        if (this.save.bestScores[st.id]) {
          sumBest += this.save.bestScores[st.id].score;
          bestCount++;
        }
      });
      const avg = bestCount > 0 ? Math.round(sumBest / bestCount) : 0;

      this.el.hofSummary.innerHTML = `
        <div class="hof-sum-box"><span>정복 스테이지</span><strong>${clearedCount} / 10</strong></div>
        <div class="hof-sum-box"><span>평균 최고점</span><strong>${avg}점</strong></div>
        <div class="hof-sum-box"><span>100점 달성</span><strong>${this.save.perfect100Count || 0}회</strong></div>
        <div class="hof-sum-box"><span>무한 최고</span><strong>WAVE ${this.save.endlessBest.wave || 0}</strong></div>
      `;

      this.el.hofGrid.innerHTML = '';
      stages.forEach((st) => {
        const best = this.save.bestScores[st.id];
        const cleared = Boolean(this.save.clearedStages[st.id]);
        const is100 = best && best.score >= 100;
        const card = document.createElement('div');
        card.className = 'hof-plaque' + (is100 ? ' is-100' : cleared ? ' is-cleared' : '');
        card.innerHTML = `
          <div>
            <div class="hof-plaque-name">ST.${st.id} ${st.title}</div>
            <div class="hof-plaque-sub">${st.artist} · 목표 ${st.targetScore}점</div>
          </div>
          <div class="hof-plaque-score">${best ? (is100 ? '★ 100점' : best.score + '점') : '미도전'}</div>
        `;
        this.el.hofGrid.appendChild(card);
      });

      this.el.modalHof.classList.remove('is-hidden');
    }

    // --- GAME START / LIFECYCLE ---

    startStage(stageId) {
      const stage = global.KaraokeSongs.STAGES.find((s) => s.id === stageId);
      if (!stage) return;

      this.audio.ensureContext();
      this.audio.playCoinInsert();
      this.audio.resetBackingTrack();

      this.currentStage = stage;
      this.chart = global.KaraokeSongs.buildChart(stage, 0);
      this._resetPlaySession(false);
      this._setupPlayHUD();
      this._switchScreen('play');
      this._startLoop();
    }

    startEndless() {
      this.audio.ensureContext();
      this.audio.playCoinInsert();
      this.audio.resetBackingTrack();

      this.endlessWave = 1;
      this.endlessTotalRaw = 0;
      this.endlessHitPitch = 0;
      this.endlessTotPitch = 0;
      this.endlessBeatHits = 0;
      this.endlessBeatTotal = 0;
      this.endlessMaxDb = 80;
      this.endlessJumpCount = 0;
      this.vocalHp = 100;

      const waveStage = global.KaraokeSongs.createEndlessWaveStage(1);
      this.currentStage = waveStage;
      this.chart = global.KaraokeSongs.buildChart(waveStage, 1);
      this._resetPlaySession(true);
      this._setupPlayHUD();
      this._switchScreen('play');
      this._startLoop();
    }

    _advanceEndlessWave() {
      // Accumulate wave stats before moving to next wave
      const wMetrics = this._computeCurrentChartMetrics();
      this.endlessHitPitch += wMetrics.pitchHitSec;
      this.endlessTotPitch += wMetrics.pitchTotalSec;
      this.endlessBeatHits += wMetrics.beatHitCount;
      this.endlessBeatTotal += wMetrics.beatTotalCount;
      this.endlessMaxDb = Math.max(this.endlessMaxDb, wMetrics.highDb);
      if (wMetrics.interludeSuccess) this.endlessJumpCount++;

      this.endlessWave++;
      this.rawScore += 1000;
      this.vocalHp = Math.min(100, this.vocalHp + 24);
      this.audio.playInterludeJump(true);
      this.audio.resetBackingTrack();

      const nextStage = global.KaraokeSongs.createEndlessWaveStage(this.endlessWave);
      this.currentStage = nextStage;
      this.chart = global.KaraokeSongs.buildChart(nextStage, this.endlessWave);
      this.songTime = 0;
      this._setupPlayHUD();
      this._flashBanner(`서비스 1곡 추가!! WAVE ${this.endlessWave}`, `${nextStage.bpm} BPM 가속 · 목청 HP +24 회복!`, '#ffb800');
    }

    _resetPlaySession(isEndless) {
      this.state = 'playing';
      this.songTime = 0;
      this.activeLane = -1;
      this.heldLanes.clear();
      this.pointerCanvasLane = -1;
      this.combo = 0;
      this.maxCombo = 0;
      this.rawScore = 0;
      this.fever = 0;
      this.particles = [];
      this.popups = [];
      this.shakeTime = 0;
      this.beatRingPulse = 0;
      this.el.pauseOverlay.classList.add('is-hidden');
      this._syncPadVisuals();
      this.el.padHighBonus.classList.remove('is-cue');
      this.el.padInterlude.classList.remove('is-cue');

      if (!isEndless) {
        this._flashBanner(`STAGE ${this.currentStage.id} · ${this.currentStage.title}`, `목표 ${this.currentStage.targetScore}점 · 500원 투입 완료!`, '#00d9b5');
      } else {
        this._flashBanner('무한 서비스 앵콜 시작! WAVE 1', '목청 HP를 지키며 최대한 많은 곡을 정복하세요!', '#ffb800');
      }
    }

    _setupPlayHUD() {
      const st = this.currentStage;
      this.el.hudCode.textContent = '#' + st.code;
      this.el.hudTitle.textContent = st.title;
      this.el.hudSub.textContent = this.chart.isEndless
        ? `${st.artist} · ${st.bpm} BPM · 무한 앵콜`
        : `${st.artist} · ${st.bpm} BPM · 목표 ${st.targetScore}점`;
      this.el.hudScoreLabel.textContent = this.chart.isEndless ? '누적 점수' : '현재 점수';
      this.el.hudHpWrap.classList.toggle('is-hidden', !this.chart.isEndless);
      this.el.hudHpFill.style.width = `${Math.max(0, Math.min(100, this.vocalHp))}%`;
    }

    togglePause(forcePause) {
      if (this.state !== 'playing' && this.state !== 'paused') return;
      const shouldPause = typeof forcePause === 'boolean' ? forcePause : this.state === 'playing';
      if (shouldPause) {
        this.state = 'paused';
        this.audio.stopVocal();
        this.el.pauseOverlay.classList.remove('is-hidden');
      } else {
        this.state = 'playing';
        this.lastFrameTs = performance.now();
        this.el.pauseOverlay.classList.add('is-hidden');
      }
    }

    returnToLobby() {
      this._stopLoop();
      this.state = 'lobby';
      this.audio.stopVocal();
      this.heldLanes.clear();
      this.activeLane = -1;
      this._syncPadVisuals();
      this.renderLobby();
      this._switchScreen('lobby');
    }

    _startLoop() {
      this._stopLoop();
      this.lastFrameTs = performance.now();
      const step = (ts) => {
        const dt = Math.min(0.12, Math.max(0.001, (ts - this.lastFrameTs) / 1000));
        this.lastFrameTs = ts;
        if (this.state === 'playing') {
          this.update(dt);
        }
        if (this.state === 'playing' || this.state === 'paused') {
          this.render();
          this.rafId = requestAnimationFrame(step);
        }
      };
      this.rafId = requestAnimationFrame(step);
    }

    _stopLoop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    _resizeCanvas() {
      const wrap = this.el.monitorWrap;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      this.el.canvas.width = Math.round(rect.width * dpr);
      this.el.canvas.height = Math.round(rect.height * dpr);
      this.canvasW = rect.width;
      this.canvasH = rect.height;
      this.dpr = dpr;
    }

    // --- CORE MECHANICS ---

    _getActiveHighZone() {
      if (!this.chart) return null;
      for (let i = 0; i < this.chart.highZones.length; i++) {
        const z = this.chart.highZones[i];
        if (this.songTime >= z.start && this.songTime <= z.end) return z;
      }
      return null;
    }

    _getActiveInterlude() {
      if (!this.chart) return null;
      for (let i = 0; i < this.chart.interludes.length; i++) {
        const it = this.chart.interludes[i];
        if (!it.triggered && this.songTime >= it.start && this.songTime <= it.end) return it;
      }
      return null;
    }

    _hasNearbyBeat(windowSec) {
      if (!this.chart) return false;
      for (let i = 0; i < this.chart.beatNotes.length; i++) {
        const b = this.chart.beatNotes[i];
        if (!b.judged && Math.abs(b.time - this.songTime) <= windowSec) return true;
      }
      return false;
    }

    triggerBeatHit() {
      if (this.state !== 'playing' || !this.chart) return;
      this.audio.ensureContext();
      this.beatRingPulse = 1;

      let bestNote = null;
      let bestDiff = 999;
      for (let i = 0; i < this.chart.beatNotes.length; i++) {
        const b = this.chart.beatNotes[i];
        if (b.judged) continue;
        const diff = Math.abs(b.time - this.songTime);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestNote = b;
        }
      }

      const playheadX = (this.canvasW || 600) * PLAYHEAD_RATIO;
      const railY = (this.canvasH || 300) * 0.84;

      if (!bestNote || bestDiff > 0.25) {
        // Free jam tambourine tap (no penalty!)
        this.audio.playBeatHit('GOOD');
        this._spawnParticles(playheadX, railY, '#94a3b8', 4);
        return;
      }

      bestNote.judged = true;
      if (bestDiff <= 0.09) {
        bestNote.result = 'PERFECT';
        this.combo++;
        this.rawScore += 180 + Math.min(120, this.combo * 6);
        this.fever = Math.min(100, this.fever + 10);
        if (this.chart.isEndless) this.vocalHp = Math.min(100, this.vocalHp + 2);
        this.audio.playBeatHit('PERFECT');
        this._spawnPopup('PERFECT! 짝!', playheadX, railY - 26, '#ffb800');
        this._spawnParticles(playheadX, railY, '#ffb800', 14);
      } else if (bestDiff <= 0.165) {
        bestNote.result = 'GREAT';
        this.combo++;
        this.rawScore += 135 + Math.min(80, this.combo * 4);
        this.fever = Math.min(100, this.fever + 6);
        this.audio.playBeatHit('GREAT');
        this._spawnPopup('GREAT!', playheadX, railY - 24, '#00d9b5');
        this._spawnParticles(playheadX, railY, '#00d9b5', 10);
      } else {
        bestNote.result = 'GOOD';
        this.combo++;
        this.rawScore += 85;
        this.fever = Math.min(100, this.fever + 3);
        this.audio.playBeatHit('GOOD');
        this._spawnPopup('GOOD', playheadX, railY - 22, '#38bdf8');
        this._spawnParticles(playheadX, railY, '#38bdf8', 6);
      }
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    }

    triggerHighNoteTap() {
      if (this.state !== 'playing' || !this.chart) return;
      this.audio.ensureContext();
      const zone = this._getActiveHighZone();
      const cx = (this.canvasW || 600) * 0.5;
      const cy = (this.canvasH || 300) * 0.42;

      if (!zone) {
        this.audio.playRemoteBeep(520);
        return;
      }

      zone.taps++;
      const ratio = Math.min(1.25, zone.taps / zone.targetTaps);
      zone.maxDb = Math.min(124, Math.round(80 + Math.min(1, ratio) * 40 + (zone.taps > zone.targetTaps ? 4 : 0)));
      this.combo++;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.rawScore += 120 + Math.round(ratio * 80);
      this.fever = Math.min(100, this.fever + 8);
      this.shakeTime = 0.09;

      this.audio.playHighNoteShout(Math.min(1, ratio), zone.baseFreq);
      this._spawnParticles(cx, cy, ratio >= 1 ? '#ffb800' : '#ff5a36', 12);

      if (zone.taps === Math.ceil(zone.targetTaps * 0.35)) {
        this._spawnPopup('1단 고음!!', cx, cy - 20, '#fb923c');
      } else if (zone.taps === Math.ceil(zone.targetTaps * 0.7)) {
        this._spawnPopup('2단 고음 폭발!!', cx, cy - 26, '#ff5a36');
      } else if (zone.taps === zone.targetTaps) {
        zone.completed = true;
        this.rawScore += 450;
        if (this.chart.isEndless) this.vocalHp = Math.min(100, this.vocalHp + 10);
        this._spawnPopup('★ 3단 고음 돌파!! 120dB ★', cx, cy - 34, '#ffb800');
        this._spawnParticles(cx, cy, '#ffb800', 26);
      } else {
        this._spawnPopup(`${zone.maxDb}dB!`, cx + (Math.random() - 0.5) * 90, cy - 10, '#ffd15c');
      }
    }

    triggerInterludeJump() {
      if (this.state !== 'playing' || !this.chart) return;
      this.audio.ensureContext();
      const it = this._getActiveInterlude();
      const cx = (this.canvasW || 600) * 0.5;
      const cy = (this.canvasH || 300) * 0.44;

      if (!it) {
        this.audio.playRemoteBeep(440);
        return;
      }

      it.triggered = true;
      const isSweet = this.songTime >= it.sweetStart && this.songTime <= it.sweetEnd;
      it.result = isSweet ? 'PERFECT' : 'GOOD';

      // Fast-forward cleanly past dead air into the chorus!
      this.songTime = Math.max(this.songTime, it.skipTo);
      this.audio.resetBackingTrack();
      this.audio.playInterludeJump(isSweet);

      this.combo += isSweet ? 3 : 1;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.rawScore += isSweet ? 500 : 280;
      this.fever = Math.min(100, this.fever + (isSweet ? 28 : 14));
      if (this.chart.isEndless) this.vocalHp = Math.min(100, this.vocalHp + (isSweet ? 16 : 8));
      this.shakeTime = 0.12;

      this._spawnPopup(isSweet ? '» 칼타이밍 간주점프! +500' : '» 간주점프 성공! +280', cx, cy, '#00d9b5');
      this._spawnParticles(cx, cy, '#00d9b5', 24);
    }

    // --- UPDATE & SCORING ---

    update(dt) {
      if (!this.chart) return;
      this.songTime += dt;

      // Backing track MR beats
      this.audio.tickBackingTrack(this.songTime, this.chart);

      // Update cue highlights on Remote buttons
      const activeHigh = this._getActiveHighZone();
      const activeInt = this._getActiveInterlude();
      this.el.padHighBonus.classList.toggle('is-cue', Boolean(activeHigh));
      this.el.padInterlude.classList.toggle('is-cue', Boolean(activeInt));

      // 1. Pitch bar hold evaluation
      let activePitchNote = null;
      for (let i = 0; i < this.chart.pitchNotes.length; i++) {
        const pn = this.chart.pitchNotes[i];
        if (this.songTime >= pn.start && this.songTime <= pn.end) {
          activePitchNote = pn;
          break;
        }
      }

      if (activePitchNote) {
        // Generous transition grace at the start of a new bar
        const inGrace = (this.songTime - activePitchNote.start) < 0.11;
        const onPitch = this.activeLane === activePitchNote.lane;
        if (onPitch) {
          activePitchNote.hitTime = Math.min(activePitchNote.totalTime, activePitchNote.hitTime + dt);
          this.rawScore += Math.round(dt * (220 + this.fever * 1.4));
          this.fever = Math.min(100, this.fever + dt * 5);

          // Spawn vocal glow spark along playhead
          if (Math.random() < 0.45) {
            const px = (this.canvasW || 600) * PLAYHEAD_RATIO;
            const py = this._laneToY(activePitchNote.lane);
            this._spawnParticles(px, py, LANE_COLORS[activePitchNote.lane], 1);
          }
        } else if (!inGrace && this.chart.isEndless) {
          // Gentle HP drain in Endless if missing active pitch bar
          this.vocalHp = Math.max(0, this.vocalHp - dt * 6.5);
        }

        // Vocal synth sound when player holds any pitch button
        if (this.activeLane !== -1) {
          this.audio.updateVocal(true, this.chart.lanes[this.activeLane], onPitch);
        } else {
          this.audio.stopVocal();
        }
      } else {
        if (this.activeLane !== -1 && !activeHigh) {
          this.audio.updateVocal(true, this.chart.lanes[this.activeLane], true);
        } else {
          this.audio.stopVocal();
        }
      }

      // 2. Check missed beat notes
      for (let i = 0; i < this.chart.beatNotes.length; i++) {
        const b = this.chart.beatNotes[i];
        if (!b.judged && this.songTime - b.time > 0.25) {
          b.judged = true;
          b.result = 'MISS';
          this.combo = 0;
          this.fever = Math.max(0, this.fever - 16);
          if (this.chart.isEndless) {
            this.vocalHp = Math.max(0, this.vocalHp - 13);
          }
          const px = (this.canvasW || 600) * PLAYHEAD_RATIO;
          const ry = (this.canvasH || 300) * 0.84;
          this._spawnPopup('MISS', px, ry - 20, '#f87171');
        }
      }

      // 3. Endless HP game-over check
      if (this.chart.isEndless && this.vocalHp <= 0) {
        this.finishSong();
        return;
      }

      // 4. Update particles, popups, timers
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      this.beatRingPulse = Math.max(0, this.beatRingPulse - dt * 5);
      if (this.bannerFlash) {
        this.bannerFlash.life -= dt;
        if (this.bannerFlash.life <= 0) this.bannerFlash = null;
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.y -= 42 * dt;
        pop.life -= dt;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }

      // 5. Update HUD & Lyrics
      const liveMetrics = this._computeCurrentChartMetrics();
      this.el.hudScore.textContent = this.chart.isEndless
        ? `${this.rawScore.toLocaleString()}점`
        : `${liveMetrics.score100}점`;
      this.el.hudCombo.textContent = String(this.combo);
      if (this.chart.isEndless) {
        this.el.hudHpFill.style.width = `${Math.max(0, Math.min(100, this.vocalHp))}%`;
      }
      this._updateLyricsBar();

      // 6. Song completion check
      if (this.songTime >= this.chart.duration) {
        if (this.chart.isEndless) {
          this._advanceEndlessWave();
        } else {
          this.finishSong();
        }
      }
    }

    _updateLyricsBar() {
      if (!this.chart) return;
      const tl = this.chart.lyricsTimeline;
      let active = null;
      for (let i = 0; i < tl.length; i++) {
        if (this.songTime >= tl[i].start && this.songTime <= tl[i].end) {
          active = tl[i];
          break;
        }
      }
      if (!active) {
        this.el.lyricsSection.textContent = '전주';
        this.el.lyricBase.textContent = `♪ ${this.currentStage.title} — 준비하세요! ♪`;
        this.el.lyricFill.textContent = this.el.lyricBase.textContent;
        this.el.lyricFill.style.width = `${Math.min(100, (this.songTime / Math.max(0.5, this.chart.introEnd)) * 100)}%`;
        this.el.lyricNext.textContent = '다음: ' + (tl[0] ? tl[0].text : '');
        return;
      }
      this.el.lyricsSection.textContent = active.section;
      this.el.lyricBase.textContent = active.text;
      this.el.lyricFill.textContent = active.text;
      const pct = Math.max(0, Math.min(100, ((this.songTime - active.start) / Math.max(0.1, active.end - active.start)) * 100));
      this.el.lyricFill.style.width = `${pct.toFixed(1)}%`;
      this.el.lyricNext.textContent = '다음: ' + active.next;
    }

    _computeCurrentChartMetrics() {
      const c = this.chart;
      // Pitch accuracy
      let pitchHitSec = 0;
      let pitchTotalSec = 0;
      for (let i = 0; i < c.pitchNotes.length; i++) {
        pitchHitSec += c.pitchNotes[i].hitTime;
        pitchTotalSec += c.pitchNotes[i].totalTime;
      }
      const pitchRatio = pitchTotalSec > 0 ? Math.min(1, pitchHitSec / pitchTotalSec) : 0;

      // Beat accuracy
      let beatWeighted = 0;
      let beatHitCount = 0;
      const beatTotalCount = c.beatNotes.length;
      for (let i = 0; i < beatTotalCount; i++) {
        const r = c.beatNotes[i].result;
        if (r === 'PERFECT') { beatWeighted += 1; beatHitCount++; }
        else if (r === 'GREAT') { beatWeighted += 0.8; beatHitCount++; }
        else if (r === 'GOOD') { beatWeighted += 0.5; beatHitCount++; }
      }
      const beatRatio = beatTotalCount > 0 ? Math.min(1, beatWeighted / beatTotalCount) : 0;

      // High-note bonus
      const hz = c.highZones[0];
      const highRatio = hz ? Math.min(1, hz.taps / Math.max(1, hz.targetTaps)) : 0;
      const highDb = hz ? hz.maxDb : 80;

      // Interlude jump
      const it = c.interludes[0];
      let interludeRatio = 0;
      let interludeLabel = '미사용';
      let interludeSuccess = false;
      if (it && it.triggered) {
        interludeSuccess = true;
        if (it.result === 'PERFECT') {
          interludeRatio = 1;
          interludeLabel = '칼타이밍!';
        } else {
          interludeRatio = 0.65;
          interludeLabel = '성공';
        }
      }

      // Weighted 0~100 karaoke machine score (with +4 combo/fever cushion so skillful players hit 100!)
      const comboCushion = Math.min(4, (this.maxCombo / 18) * 4);
      const raw100 = pitchRatio * 46 + beatRatio * 30 + highRatio * 14 + interludeRatio * 10 + (pitchRatio + beatRatio > 0.3 ? comboCushion : 0);
      const score100 = Math.min(100, Math.round(raw100));

      return {
        score100,
        pitchPct: Math.round(pitchRatio * 100),
        beatPct: Math.round(beatRatio * 100),
        highPct: Math.round(highRatio * 100),
        highDb,
        interludeLabel,
        interludeSuccess,
        pitchHitSec,
        pitchTotalSec,
        beatHitCount,
        beatTotalCount
      };
    }

    finishSong() {
      this._stopLoop();
      this.state = 'result';
      this.audio.stopVocal();
      this.heldLanes.clear();
      this.activeLane = -1;
      this._syncPadVisuals();
      this.el.padHighBonus.classList.remove('is-cue');
      this.el.padInterlude.classList.remove('is-cue');

      const m = this._computeCurrentChartMetrics();
      const isEndless = this.chart.isEndless;

      let finalResult;
      if (isEndless) {
        const totPitch = this.endlessTotPitch + m.pitchTotalSec;
        const hitPitch = this.endlessHitPitch + m.pitchHitSec;
        const totBeats = this.endlessBeatTotal + m.beatTotalCount;
        const hitBeats = this.endlessBeatHits + m.beatHitCount;
        const maxDb = Math.max(this.endlessMaxDb, m.highDb);
        const jumps = this.endlessJumpCount + (m.interludeSuccess ? 1 : 0);
        const endlessScoreEquiv = Math.min(100, 68 + this.endlessWave * 5);

        finalResult = {
          isEndless: true,
          wave: this.endlessWave,
          stage: this.currentStage,
          score: endlessScoreEquiv,
          rawScore: this.rawScore,
          cleared: this.endlessWave >= 2,
          pitchPct: totPitch > 0 ? Math.round((hitPitch / totPitch) * 100) : m.pitchPct,
          beatPct: totBeats > 0 ? Math.round((hitBeats / totBeats) * 100) : m.beatPct,
          highPct: Math.min(100, Math.round(((maxDb - 80) / 40) * 100)),
          highDb: maxDb,
          interludeSuccess: jumps > 0,
          interludeLabel: jumps > 0 ? `${jumps}회 성공` : '0회',
          maxCombo: this.maxCombo
        };

        // Save Endless Best
        if (this.endlessWave > (this.save.endlessBest.wave || 0) ||
            (this.endlessWave === this.save.endlessBest.wave && this.rawScore > (this.save.endlessBest.rawScore || 0))) {
          this.save.endlessBest = {
            wave: this.endlessWave,
            rawScore: this.rawScore,
            maxCombo: this.maxCombo
          };
        }
      } else {
        const cleared = m.score100 >= this.currentStage.targetScore;
        finalResult = {
          isEndless: false,
          wave: 0,
          stage: this.currentStage,
          score: m.score100,
          rawScore: this.rawScore,
          cleared: cleared,
          pitchPct: m.pitchPct,
          beatPct: m.beatPct,
          highPct: m.highPct,
          highDb: m.highDb,
          interludeSuccess: m.interludeSuccess,
          interludeLabel: m.interludeLabel,
          maxCombo: this.maxCombo
        };

        // Save Campaign Progress
        const sid = this.currentStage.id;
        if (cleared) {
          this.save.clearedStages[sid] = true;
        }
        const prev = this.save.bestScores[sid];
        if (!prev || m.score100 > prev.score) {
          this.save.bestScores[sid] = {
            score: m.score100,
            rawScore: this.rawScore,
            maxCombo: this.maxCombo
          };
        }
        if (m.score100 >= 100) {
          this.save.perfect100Count = (this.save.perfect100Count || 0) + 1;
        }
      }

      this.save.totalPlays = (this.save.totalPlays || 0) + 1;
      persistSave(this.save);
      this.el.hofCount.textContent = `${Object.keys(this.save.clearedStages).length}/10`;
      this.lastResult = finalResult;

      this.audio.playResultFanfare(finalResult.score);
      this._renderResultScreen(finalResult);
      this._switchScreen('result');
    }

    _renderResultScreen(res) {
      const grade = global.KaraokeSongs.getGradeInfo(res.score);
      this.el.resModeKicker.textContent = res.isEndless
        ? `무한 서비스 모드 · WAVE ${res.wave} 도달`
        : `STAGE ${res.stage.id} / 10 · 곡번 #${res.stage.code}`;
      this.el.resSongTitle.textContent = res.stage.title;

      // Stamp
      this.el.resStamp.className = 'result-stamp';
      if (res.isEndless) {
        this.el.resStamp.textContent = `WAVE ${res.wave} 완주!`;
      } else if (res.score >= 100) {
        this.el.resStamp.classList.add('is-100');
        this.el.resStamp.textContent = '★ 전설의 100점 만점! ★';
      } else if (res.cleared) {
        this.el.resStamp.textContent = `STAGE ${res.stage.id} CLEAR!`;
      } else {
        this.el.resStamp.classList.add('is-fail');
        this.el.resStamp.textContent = `아깝다! 목표 ${res.stage.targetScore}점`;
      }

      // Score display
      this.el.resScoreNum.innerHTML = res.isEndless
        ? `${res.rawScore.toLocaleString()}<span>pts</span>`
        : `${res.score}<span>점</span>`;
      this.el.resGradeTitle.textContent = grade.title;
      this.el.resComment.textContent = grade.comment;

      this.el.resPitch.textContent = `${res.pitchPct}%`;
      this.el.resBeat.textContent = `${res.beatPct}%`;
      this.el.resHigh.textContent = `${res.highDb} dB`;
      this.el.resJump.textContent = res.interludeLabel;
      this.el.resCombo.textContent = `${res.maxCombo} 콤보`;
      this.el.resRaw.textContent = res.rawScore.toLocaleString();

      // Next stage button visibility
      const showNext = !res.isEndless && res.cleared && res.stage.id < 10;
      this.el.btnNextStage.classList.toggle('is-hidden', !showNext);
      if (showNext) {
        this.el.btnNextStage.textContent = `STAGE ${res.stage.id + 1} 도전 »`;
      }

      this.el.downloadStatus.textContent = '';
      this._refreshScoreCardPreview();
    }

    _refreshScoreCardPreview() {
      if (!this.lastResult) return;
      const nick = this.el.inputNickname.value.trim() || '동네열창러';
      const c = global.KaraokeScoreCard.renderScoreCardCanvas(this.lastResult, this.save, nick);
      this.el.scorecardPreview.src = c.toDataURL('image/png');
    }

    // --- CANVAS RENDERING (60FPS KARAOKE MONITOR) ---

    _laneToY(lane) {
      // Top area: 14%..68% height for 3 lanes (High=2 top, Mid=1 middle, Low=0 bottom)
      const h = this.canvasH || 300;
      const top = h * 0.24;
      const mid = h * 0.43;
      const low = h * 0.62;
      if (lane === 2) return top;
      if (lane === 1) return mid;
      return low;
    }

    _spawnParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 65 + Math.random() * 190;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          size: 3 + Math.random() * 4,
          color,
          life: 0.35 + Math.random() * 0.3
        });
      }
    }

    _spawnPopup(text, x, y, color) {
      this.popups.push({ text, x, y, color, life: 0.78 });
    }

    _flashBanner(text, sub, color) {
      this.bannerFlash = { text, sub, color, life: 2.1 };
    }

    render() {
      const ctx = this.ctx;
      const W = this.canvasW || 600;
      const H = this.canvasH || 300;
      const dpr = this.dpr || 1;
      if (!this.chart) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Subtle camera shake on high-note / interlude jump
      if (this.shakeTime > 0) {
        const mag = this.shakeTime * 32;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // 1. Booth Monitor Background
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#09101f');
      bg.addColorStop(1, '#060a13');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Fever / High-Note Cove Light Aura
      const activeHigh = this._getActiveHighZone();
      if (this.fever > 40 || activeHigh) {
        const auraAlpha = activeHigh ? 0.24 : ((this.fever - 40) / 60) * 0.16;
        const aura = ctx.createRadialGradient(W * 0.5, H * 0.4, 20, W * 0.5, H * 0.4, W * 0.55);
        aura.addColorStop(0, activeHigh ? `rgba(255,90,54,${auraAlpha})` : `rgba(255,184,0,${auraAlpha})`);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, W, H);
      }

      // Top Song Progress Bar
      const progRatio = Math.max(0, Math.min(1, this.songTime / this.chart.duration));
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(14, 10, W - 28, 6);
      ctx.fillStyle = this.fever >= 80 ? '#ffb800' : '#00d9b5';
      ctx.fillRect(14, 10, (W - 28) * progRatio, 6);

      // Fever Meter Tag (top right)
      ctx.font = '800 11px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillStyle = this.fever >= 80 ? '#ffb800' : '#94a3b8';
      ctx.fillText(this.fever >= 80 ? `★ FEVER MAX (${Math.round(this.fever)}%)` : `FEVER ${Math.round(this.fever)}%`, W - 16, 30);

      // 2. Pitch Guide Lanes (Low / Mid / High)
      const playheadX = W * PLAYHEAD_RATIO;
      const pxPerSec = (W - playheadX - 18) / LOOKAHEAD_SEC;

      for (let lane = 0; lane < 3; lane++) {
        const y = this._laneToY(lane);
        const isHeld = this.activeLane === lane;
        ctx.fillStyle = isHeld ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.02)';
        ctx.fillRect(12, y - 18, W - 24, 36);

        ctx.strokeStyle = isHeld ? LANE_COLORS[lane] : 'rgba(148,163,184,0.16)';
        ctx.lineWidth = isHeld ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(12, y);
        ctx.lineTo(W - 12, y);
        ctx.stroke();

        // Lane tag on left
        ctx.fillStyle = isHeld ? LANE_COLORS[lane] : '#64748b';
        ctx.font = '800 11px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(LANE_LABELS[lane], 18, y + 4);
      }

      // 3. Draw Pitch Bars
      for (let i = 0; i < this.chart.pitchNotes.length; i++) {
        const pn = this.chart.pitchNotes[i];
        const x1 = playheadX + (pn.start - this.songTime) * pxPerSec;
        const x2 = playheadX + (pn.end - this.songTime) * pxPerSec;
        if (x2 < 12 || x1 > W + 20) continue;

        const y = this._laneToY(pn.lane);
        const barH = 22;
        const drawX = Math.max(12, x1);
        const drawW = Math.max(8, Math.min(W - 12, x2) - drawX);
        const isCurrent = this.songTime >= pn.start && this.songTime <= pn.end;
        const isHitNow = isCurrent && this.activeLane === pn.lane;
        const color = LANE_COLORS[pn.lane];

        // Bar base
        ctx.save();
        ctx.fillStyle = isHitNow ? color : 'rgba(255,255,255,0.14)';
        ctx.strokeStyle = color;
        ctx.lineWidth = isHitNow ? 2.5 : 1.8;
        if (isHitNow) {
          ctx.shadowColor = color;
          ctx.shadowBlur = 16;
        }
        this._roundRect(ctx, drawX, y - barH / 2, drawW, barH, 8);
        ctx.fill();
        ctx.stroke();

        // Fill portion already sung accurately
        const fillRatio = pn.hitTime / pn.totalTime;
        if (fillRatio > 0.01 && !isHitNow) {
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.65;
          this._roundRect(ctx, drawX, y - barH / 2, Math.max(6, drawW * fillRatio), barH, 8);
          ctx.fill();
        }
        ctx.restore();
      }

      // 4. Vertical Microphone Playhead & Live Vocal Cursor
      ctx.save();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(playheadX, 34);
      ctx.lineTo(playheadX, H * 0.71);
      ctx.stroke();

      if (this.activeLane !== -1) {
        const cy = this._laneToY(this.activeLane);
        ctx.shadowColor = LANE_COLORS[this.activeLane];
        ctx.shadowBlur = 18;
        ctx.fillStyle = LANE_COLORS[this.activeLane];
        ctx.beginPath();
        ctx.arc(playheadX, cy, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(playheadX, cy, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(148,163,184,0.45)';
        ctx.beginPath();
        ctx.arc(playheadX, this._laneToY(1), 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 5. Rhythm Beat Rail (Bottom Section)
      const railY = H * 0.84;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(12, railY - 22, W - 24, 44);
      ctx.strokeStyle = 'rgba(255, 184, 0, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(12, railY - 22, W - 24, 44);

      ctx.fillStyle = '#ffb800';
      ctx.font = '800 11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('박자 레일', 18, railY + 4);

      // Target Beat Hit Ring at playhead
      const ringScale = 1 + this.beatRingPulse * 0.28;
      ctx.save();
      ctx.strokeStyle = this.beatRingPulse > 0.1 ? '#ffd75e' : 'rgba(255, 184, 0, 0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(playheadX, railY, 15 * ringScale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Draw scrolling Beat Notes
      for (let i = 0; i < this.chart.beatNotes.length; i++) {
        const b = this.chart.beatNotes[i];
        if (b.judged && b.result !== 'MISS') continue;
        const bx = playheadX + (b.time - this.songTime) * pxPerSec;
        if (bx < 12 || bx > W + 20) continue;

        ctx.save();
        ctx.fillStyle = b.result === 'MISS' ? 'rgba(248,113,113,0.4)' : (b.kind === 'tambourine' ? '#ffb800' : '#ff5a36');
        ctx.shadowColor = b.kind === 'tambourine' ? '#ffb800' : '#ff5a36';
        ctx.shadowBlur = b.result === 'MISS' ? 0 : 10;
        ctx.beginPath();
        ctx.arc(bx, railY, 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#090f1d';
        ctx.font = '900 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('짝', bx, railY + 4);
        ctx.restore();
      }

      // 6. Special Overlay: INTERLUDE JUMP WINDOW
      const activeInt = this._getActiveInterlude();
      if (activeInt) {
        const boxW = Math.min(360, W - 40);
        const boxH = 84;
        const bx = (W - boxW) / 2;
        const by = H * 0.30;

        ctx.save();
        ctx.fillStyle = 'rgba(7, 13, 26, 0.94)';
        ctx.strokeStyle = '#00d9b5';
        ctx.lineWidth = 2.5;
        this._roundRect(ctx, bx, by, boxW, boxH, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#00d9b5';
        ctx.font = '900 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('♪ 간주 중 · 황금 구간에서 [간주 점프 (E)]! ♪', W / 2, by + 26);

        // Timing bar
        const barX = bx + 20;
        const barY = by + 44;
        const barW = boxW - 40;
        const barH = 20;
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        this._roundRect(ctx, barX, barY, barW, barH, 8);
        ctx.fill();

        // Sweet spot gold segment
        const dur = activeInt.end - activeInt.start;
        const sw1 = (activeInt.sweetStart - activeInt.start) / dur;
        const sw2 = (activeInt.sweetEnd - activeInt.start) / dur;
        ctx.fillStyle = '#ffb800';
        this._roundRect(ctx, barX + barW * sw1, barY, barW * (sw2 - sw1), barH, 6);
        ctx.fill();

        // Moving marker
        const pos = Math.max(0, Math.min(1, (this.songTime - activeInt.start) / dur));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(barX + barW * pos - 3, barY - 4, 6, barH + 8);
        ctx.restore();
      }

      // 7. Special Overlay: HIGH-NOTE SHOUTING BONUS
      if (activeHigh) {
        const boxW = Math.min(360, W - 40);
        const boxH = 92;
        const bx = (W - boxW) / 2;
        const by = H * 0.27;
        const ratio = Math.min(1, activeHigh.taps / Math.max(1, activeHigh.targetTaps));

        ctx.save();
        ctx.fillStyle = 'rgba(28, 10, 14, 0.94)';
        ctx.strokeStyle = ratio >= 1 ? '#ffb800' : '#ff5a36';
        ctx.lineWidth = 3;
        this._roundRect(ctx, bx, by, boxW, boxH, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = ratio >= 1 ? '#ffb800' : '#ff8569';
        ctx.font = '900 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          ratio >= 1 ? '★ 3단 고음 돌파 완료!! (추가 연타 보너스!) ★' : '▲ 3단 고음 폭발! [고음 버튼 / K] 연타! ▲',
          W / 2, by + 26
        );

        // Decibel meter bar
        const barX = bx + 20;
        const barY = by + 40;
        const barW = boxW - 40;
        const barH = 22;
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        this._roundRect(ctx, barX, barY, barW, barH, 10);
        ctx.fill();

        const g = ctx.createLinearGradient(barX, 0, barX + barW, 0);
        g.addColorStop(0, '#fb923c');
        g.addColorStop(0.6, '#ff5a36');
        g.addColorStop(1, '#ffb800');
        ctx.fillStyle = g;
        this._roundRect(ctx, barX, barY, Math.max(14, barW * ratio), barH, 10);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 13px sans-serif';
        ctx.fillText(`${activeHigh.maxDb} dB  (${activeHigh.taps} / ${activeHigh.targetTaps} 연타)`, W / 2, by + 80);
        ctx.restore();
      }

      // 8. Particles & Hit Popups
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life * 2);
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      for (let i = 0; i < this.popups.length; i++) {
        const pop = this.popups[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, pop.life * 1.8));
        ctx.font = '900 17px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#070b14';
        ctx.fillText(pop.text, pop.x + 1.5, pop.y + 1.5);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      // 9. Stage/Wave Intro Flash Banner
      if (this.bannerFlash) {
        const alpha = Math.min(1, this.bannerFlash.life * 1.4);
        ctx.save();
        ctx.globalAlpha = alpha;
        const bw = Math.min(420, W - 36);
        const bx = (W - bw) / 2;
        const by = 40;
        ctx.fillStyle = 'rgba(7, 11, 20, 0.92)';
        ctx.strokeStyle = this.bannerFlash.color;
        ctx.lineWidth = 2;
        this._roundRect(ctx, bx, by, bw, 56, 12);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = this.bannerFlash.color;
        ctx.font = '900 15px sans-serif';
        ctx.fillText(this.bannerFlash.text, W / 2, by + 24);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 12px sans-serif';
        ctx.fillText(this.bannerFlash.sub, W / 2, by + 44);
        ctx.restore();
      }

      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  }

  // Expose singleton for clean debugging/testing if needed
  global.addEventListener('DOMContentLoaded', function () {
    global.__coinKaraoke = new CoinKaraokeGame();
  });
})(window);
