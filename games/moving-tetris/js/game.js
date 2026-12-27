/* Main Game Controller: Campaign 1~10, Endless Mode, LocalStorage Save, Touch/Mouse Drag & Keyboard */
(function (global) {
  'use strict';

  const SAVE_KEY = 'k_moving_tetris_save_v1';

  const DEFAULT_SAVE = {
    unlockedStage: 1,
    stars: {},          // { "1": 3, "2": 2, ... }
    bestStab: {},       // { "1": 100, ... }
    endlessBest: 0,
    endlessWeightBest: 0,
    playerName: '원룸 적재 장인'
  };

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return structuredCloneSafe(DEFAULT_SAVE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredCloneSafe(DEFAULT_SAVE),
        ...parsed,
        stars: { ...(parsed.stars || {}) },
        bestStab: { ...(parsed.bestStab || {}) }
      };
    } catch (_) {
      return structuredCloneSafe(DEFAULT_SAVE);
    }
  }

  function persistSave(save) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (_) {}
  }

  function structuredCloneSafe(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  class MovingTetrisGame {
    constructor() {
      this.save = loadSave();
      this.mode = 'campaign'; // 'campaign' | 'endless'
      this.stageIndex = Math.min(10, Math.max(1, this.save.unlockedStage || 1));
      this.endlessRound = 1;
      this.endlessTotalWeight = 0;

      this.stage = null;
      this.dockItems = [];     // [{ uid, key, rot }]
      this.placedPieces = [];  // [{ uid, key, rot, x, y }]
      this.history = [];       // Undo snapshots

      this.selectedDockUid = null;
      this.selectedPlacedUid = null;
      this.hoverPreview = null;
      this.kbdCursor = { active: false, x: 0, y: 0, key: null, rot: 0, valid: false };
      this.dragState = null;
      this.isDeparting = false;
      this.evalResult = null;

      this.uidCounter = 1;
      this.lastFrameTime = performance.now();

      this.bindElements();
      this.renderer = new global.TruckRenderer(this.el.canvas);
      this.renderer.resize();
      this.bindEvents();

      this.updateMuteButton();
      this.loadCampaignStage(Math.min(this.save.unlockedStage, 10));
      this.refreshTitleStats();
      this.startLoop();
    }

    bindElements() {
      const $ = (id) => document.getElementById(id);
      this.el = {
        canvas: $('truck-canvas'),
        dragGhost: $('drag-ghost'),
        modeBadge: $('hud-mode-badge'),
        stageName: $('hud-stage-name'),
        totalStars: $('hud-total-stars'),
        cogStatus: $('cog-status'),
        cogSafeZone: $('cog-safe-zone'),
        cogNeedle: $('cog-needle'),
        cogValue: $('cog-value'),
        stabStatus: $('stab-status'),
        stabFill: $('stab-fill'),
        stabThreshold: $('stab-threshold'),
        stabWarnings: $('stab-warnings'),
        stabValue: $('stab-value'),
        extraStat: $('hud-extra-stat'),
        remaining: $('hud-remaining'),
        density: $('hud-density'),
        previewStars: $('hud-preview-stars'),
        driverBubble: $('driver-bubble'),
        cargoDock: $('cargo-dock'),
        btnHome: $('btn-home'),
        btnStages: $('btn-stages'),
        btnEndless: $('btn-endless'),
        btnCert: $('btn-cert'),
        btnMute: $('btn-mute'),
        btnRotate: $('btn-rotate'),
        btnRemove: $('btn-remove'),
        btnUndo: $('btn-undo'),
        btnRetry: $('btn-retry'),
        btnHint: $('btn-hint'),
        btnDepart: $('btn-depart'),
        // Modals
        modalTitle: $('modal-title'),
        modalStages: $('modal-stages'),
        modalResult: $('modal-result'),
        modalCert: $('modal-cert'),
        // Title modal stats
        titleCleared: $('title-cleared-count'),
        titleStars: $('title-star-count'),
        titleEndlessBest: $('title-endless-best'),
        btnStartCampaign: $('btn-start-campaign'),
        btnStartEndless: $('btn-start-endless'),
        btnOpenCertTitle: $('btn-open-cert-title'),
        // Stage select
        stageGrid: $('stage-grid'),
        btnStagesEndless: $('btn-stages-endless'),
        btnResetSave: $('btn-reset-save'),
        // Result modal
        resultStamp: $('result-stamp'),
        resultTitle: $('result-title'),
        resultStars: $('result-stars'),
        resultQuote: $('result-quote'),
        resCog: $('res-cog'),
        resStab: $('res-stab'),
        resDens: $('res-dens'),
        resWeight: $('res-weight'),
        resultIssues: $('result-issues'),
        btnResRetry: $('btn-res-retry'),
        btnResNext: $('btn-res-next'),
        btnResCert: $('btn-res-cert'),
        // Certificate modal
        certCanvas: $('cert-preview-canvas'),
        certNameInput: $('cert-name-input'),
        certStatSummary: $('cert-stat-summary'),
        btnDownloadCert: $('btn-download-cert'),
        certDownloadMsg: $('cert-download-msg')
      };
    }

    bindEvents() {
      window.addEventListener('resize', () => this.renderer.resize());

      // Top bar buttons
      this.el.btnHome.addEventListener('click', () => {
        this.refreshTitleStats();
        this.openModal('modal-title');
      });
      this.el.btnStages.addEventListener('click', () => {
        this.renderStageSelect();
        this.openModal('modal-stages');
      });
      this.el.btnEndless.addEventListener('click', () => {
        this.closeAllModals();
        this.startEndlessMode();
      });
      this.el.btnCert.addEventListener('click', () => this.openCertificateModal());
      this.el.btnMute.addEventListener('click', () => {
        global.SoundEngine.toggleMute();
        this.updateMuteButton();
      });

      // Title buttons
      this.el.btnStartCampaign.addEventListener('click', () => {
        this.closeAllModals();
        const target = Math.min(10, Math.max(1, this.save.unlockedStage || 1));
        this.loadCampaignStage(target);
      });
      this.el.btnStartEndless.addEventListener('click', () => {
        this.closeAllModals();
        this.startEndlessMode();
      });
      this.el.btnOpenCertTitle.addEventListener('click', () => this.openCertificateModal());

      // Stage modal buttons
      this.el.btnStagesEndless.addEventListener('click', () => {
        this.closeAllModals();
        this.startEndlessMode();
      });
      this.el.btnResetSave.addEventListener('click', () => {
        if (window.confirm('저장된 스테이지 기록과 별점을 모두 초기화할까요?')) {
          this.save = structuredCloneSafe(DEFAULT_SAVE);
          persistSave(this.save);
          this.loadCampaignStage(1);
          this.renderStageSelect();
          this.refreshTitleStats();
        }
      });

      // Modal close buttons
      document.querySelectorAll('[data-close]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-close');
          this.closeModal(id);
        });
      });

      // Controls bar
      this.el.btnRotate.addEventListener('click', () => this.rotateSelected());
      this.el.btnRemove.addEventListener('click', () => this.removeSelectedPlaced());
      this.el.btnUndo.addEventListener('click', () => this.undo());
      this.el.btnRetry.addEventListener('click', () => this.retryStage());
      this.el.btnHint.addEventListener('click', () => this.showDriverTip());
      this.el.btnDepart.addEventListener('click', () => this.tryDepart());

      // Result modal buttons
      this.el.btnResRetry.addEventListener('click', () => {
        this.closeAllModals();
        this.retryStage();
      });
      this.el.btnResNext.addEventListener('click', () => {
        this.closeAllModals();
        if (this.mode === 'endless') {
          this.endlessRound++;
          this.loadEndlessRound(this.endlessRound);
        } else if (this.stage.id < 10) {
          this.loadCampaignStage(this.stage.id + 1);
        } else {
          this.openCertificateModal();
        }
      });
      this.el.btnResCert.addEventListener('click', () => {
        this.closeAllModals();
        this.openCertificateModal();
      });

      // Certificate controls
      this.el.certNameInput.value = this.save.playerName || '원룸 적재 장인';
      this.el.certNameInput.addEventListener('input', () => {
        this.save.playerName = this.el.certNameInput.value;
        persistSave(this.save);
        this.renderCertificatePreview();
      });
      this.el.btnDownloadCert.addEventListener('click', () => {
        this.renderCertificatePreview();
        const info = global.CertificateMaker.downloadCertificatePng(this.el.certCanvas, this.el.certNameInput.value);
        this.el.certDownloadMsg.textContent = `✅ 저장 완료! (${info.width}×${info.height} PNG · ${info.filename})`;
        global.SoundEngine.playClear();
      });

      // Canvas Pointer Events (Tap-to-place + Drag existing placed items)
      this.el.canvas.addEventListener('pointerdown', (e) => this.onCanvasPointerDown(e));
      this.el.canvas.addEventListener('pointermove', (e) => this.onCanvasHoverMove(e));
      this.el.canvas.addEventListener('pointerleave', () => {
        if (!this.dragState) this.hoverPreview = null;
      });
      this.el.canvas.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        // Right click rotates selected piece or removes hovered placed piece
        if (this.selectedDockUid) {
          this.rotateSelected();
        } else {
          const hit = this.findPlacedAtPointer(e.clientX, e.clientY);
          if (hit) this.returnPlacedToDock(hit.uid);
        }
      });

      // Global Pointer Move/Up for seamless Drag & Drop from Dock or Canvas
      window.addEventListener('pointermove', (e) => this.onGlobalPointerMove(e));
      window.addEventListener('pointerup', (e) => this.onGlobalPointerUp(e));
      window.addEventListener('pointercancel', () => this.cancelDrag());

      // Keyboard Controls (PC)
      window.addEventListener('keydown', (e) => this.onKeyDown(e));
    }

    getCampaignStats() {
      let clearedCount = 0;
      let totalStars = 0;
      let stabSum = 0;
      for (let i = 1; i <= 10; i++) {
        const s = this.save.stars[String(i)] || 0;
        if (s > 0) {
          clearedCount++;
          totalStars += s;
          stabSum += this.save.bestStab[String(i)] || 90;
        }
      }
      const avgStability = clearedCount > 0 ? Math.round(stabSum / clearedCount) : 0;
      return {
        clearedCount,
        totalStars,
        avgStability,
        endlessBest: this.save.endlessBest || 0
      };
    }

    refreshTitleStats() {
      const st = this.getCampaignStats();
      this.el.titleCleared.textContent = `${st.clearedCount}/10`;
      this.el.titleStars.textContent = `★ ${st.totalStars}/30`;
      this.el.titleEndlessBest.textContent = `${st.endlessBest}대`;
      this.el.totalStars.textContent = `★ ${st.totalStars}/30`;
    }

    updateMuteButton() {
      const m = global.SoundEngine.muted;
      this.el.btnMute.textContent = m ? '🔇' : '🔊';
      this.el.btnMute.setAttribute('aria-pressed', m ? 'true' : 'false');
    }

    openModal(id) {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.remove('hidden');
      el.setAttribute('aria-hidden', 'false');
    }

    closeModal(id) {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.add('hidden');
      el.setAttribute('aria-hidden', 'true');
    }

    closeAllModals() {
      ['modal-title', 'modal-stages', 'modal-result', 'modal-cert'].forEach((id) => this.closeModal(id));
    }

    loadCampaignStage(stageId) {
      const spec = global.MovingData.CAMPAIGN_STAGES.find((s) => s.id === stageId) || global.MovingData.CAMPAIGN_STAGES[0];
      this.mode = 'campaign';
      this.stageIndex = spec.id;
      this.startStage(spec);
    }

    startEndlessMode() {
      this.mode = 'endless';
      this.endlessRound = 1;
      this.endlessTotalWeight = 0;
      this.loadEndlessRound(1);
    }

    loadEndlessRound(round) {
      const spec = global.MovingData.generateEndlessStage(round);
      this.startStage(spec);
    }

    startStage(spec) {
      this.stage = spec;
      this.isDeparting = false;
      this.renderer.stopDeparture();
      this.placedPieces = [];
      this.history = [];
      this.selectedPlacedUid = null;
      this.hoverPreview = null;
      this.dragState = null;
      this.kbdCursor.active = false;

      this.dockItems = spec.items.map((key) => ({
        uid: 'item_' + (this.uidCounter++),
        key,
        rot: 0
      }));
      this.selectedDockUid = this.dockItems.length ? this.dockItems[0].uid : null;

      // Update header
      this.el.modeBadge.textContent = this.mode === 'endless' ? '무한 이사' : '캠페인';
      this.el.modeBadge.classList.toggle('mode-endless', this.mode === 'endless');
      this.el.stageName.textContent = this.mode === 'endless'
        ? spec.title
        : `Stage ${spec.id} · ${spec.title}`;

      this.setDriverBubble(`기사님: ${spec.tip}`, 'normal');
      this.recomputeAndRenderUI();
      this.refreshTitleStats();
    }

    retryStage() {
      if (!this.stage) return;
      global.SoundEngine.playPickup();
      this.startStage(this.stage);
    }

    pushHistory() {
      this.history.push({
        dockItems: structuredCloneSafe(this.dockItems),
        placedPieces: structuredCloneSafe(this.placedPieces)
      });
      if (this.history.length > 40) this.history.shift();
    }

    undo() {
      if (this.isDeparting || this.history.length === 0) return;
      const prev = this.history.pop();
      this.dockItems = prev.dockItems;
      this.placedPieces = prev.placedPieces;
      this.selectedPlacedUid = null;
      this.selectedDockUid = this.dockItems.length ? this.dockItems[0].uid : null;
      global.SoundEngine.playPickup();
      this.recomputeAndRenderUI();
    }

    showDriverTip() {
      if (!this.stage) return;
      global.SoundEngine.playPickup();
      this.setDriverBubble(`💡 기사님 팁: ${this.stage.tip}`, 'normal');
    }

    setDriverBubble(text, tone = 'normal') {
      this.el.driverBubble.textContent = text;
      this.el.driverBubble.classList.remove('bubble-danger', 'bubble-pass');
      if (tone === 'danger') this.el.driverBubble.classList.add('bubble-danger');
      if (tone === 'pass') this.el.driverBubble.classList.add('bubble-pass');
    }

    recomputeAndRenderUI() {
      this.evalResult = global.MovingPhysics.evaluateLoad(this.stage, this.placedPieces);
      const ev = this.evalResult;
      const st = this.stage;

      // Update CoG Gauge
      const safeLeft = (0.5 - st.cogTol) * 100;
      const safeWidth = st.cogTol * 200;
      this.el.cogSafeZone.style.left = `${safeLeft}%`;
      this.el.cogSafeZone.style.width = `${safeWidth}%`;
      const cogPct = Math.max(4, Math.min(96, ev.cogX * 100));
      this.el.cogNeedle.style.left = `${cogPct}%`;
      this.el.cogNeedle.classList.remove('needle-pass', 'needle-fail');
      this.el.cogValue.textContent = `${(ev.cogX * 100).toFixed(1)}%`;

      if (ev.empty) {
        this.setChip(this.el.cogStatus, '대기', 'chip-neutral');
      } else if (ev.cogPass) {
        this.setChip(this.el.cogStatus, '균형 합격', 'chip-pass');
        this.el.cogNeedle.classList.add('needle-pass');
      } else {
        this.setChip(this.el.cogStatus, ev.cogX < 0.5 ? '뒤쏠림 주의' : '앞쏠림 주의', 'chip-fail');
        this.el.cogNeedle.classList.add('needle-fail');
      }

      // Update Stability Gauge
      this.el.stabThreshold.style.left = `${st.minStab}%`;
      this.el.stabFill.style.width = `${ev.stability}%`;
      this.el.stabFill.classList.remove('fill-warn', 'fill-fail');
      this.el.stabValue.textContent = `${ev.stability}%`;

      if (ev.empty) {
        this.setChip(this.el.stabStatus, `목표 ${st.minStab}%`, 'chip-neutral');
        this.el.stabWarnings.textContent = '짐을 트럭에 실어주세요';
        this.el.stabWarnings.className = 'warn-text';
      } else if (ev.crushedUids.length > 0) {
        this.setChip(this.el.stabStatus, '파손 위험!', 'chip-fail');
        this.el.stabFill.classList.add('fill-fail');
        this.el.stabWarnings.textContent = '💥 모니터/거울 위에 짐 금지!';
        this.el.stabWarnings.className = 'warn-text is-danger';
      } else if (ev.floatingUids.length > 0) {
        this.setChip(this.el.stabStatus, '공중 부양!', 'chip-fail');
        this.el.stabFill.classList.add('fill-fail');
        this.el.stabWarnings.textContent = '⚠ 바닥이나 짐 위에 밀착하세요';
        this.el.stabWarnings.className = 'warn-text is-danger';
      } else if (!ev.stabPass) {
        this.setChip(this.el.stabStatus, `부족 (${st.minStab}%)`, 'chip-fail');
        this.el.stabFill.classList.add('fill-fail');
        this.el.stabWarnings.textContent = ev.heavyOnSoftUids.length
          ? '⚠ 무거운 가전이 박스를 누름'
          : '⚠ 무거운 짐을 아래로 내리세요';
        this.el.stabWarnings.className = 'warn-text is-danger';
      } else {
        this.setChip(this.el.stabStatus, '안정 합격', 'chip-pass');
        if (ev.stability < st.minStab + 8) this.el.stabFill.classList.add('fill-warn');
        this.el.stabWarnings.textContent = ev.heavyOnSoftUids.length
          ? '통과 가능 (박스 눌림 주의)'
          : '모든 짐 안전 지지 중';
        this.el.stabWarnings.className = 'warn-text is-ok';
      }

      // Summary stats
      this.el.extraStat.textContent = `${ev.totalWeight} kg`;
      this.el.remaining.textContent = `${ev.remaining}개`;
      this.el.density.textContent = `${ev.density}%`;
      this.el.previewStars.textContent = ev.pass
        ? '★'.repeat(ev.stars) + '☆'.repeat(3 - ev.stars)
        : '☆☆☆';

      // Buttons state
      this.el.btnUndo.disabled = this.history.length === 0 || this.isDeparting;
      this.el.btnRemove.disabled = !this.selectedPlacedUid || this.isDeparting;
      this.el.btnRotate.disabled = (!this.selectedDockUid && !this.selectedPlacedUid) || this.isDeparting;

      this.el.btnDepart.classList.remove('is-ready', 'is-risky');
      if (ev.remaining === 0) {
        this.el.btnDepart.disabled = this.isDeparting;
        if (ev.pass) {
          this.el.btnDepart.classList.add('is-ready');
          this.el.btnDepart.innerHTML = '<span>🚚 완벽 적재! 출발하기</span>';
          this.setDriverBubble(`기사님: 완벽해요! 무게중심 ${(ev.cogX * 100).toFixed(1)}% · 안정도 ${ev.stability}%! 출발 버튼 누르세요!`, 'pass');
        } else {
          this.el.btnDepart.classList.add('is-risky');
          this.el.btnDepart.innerHTML = '<span>⚠️ 이대로 출발 테스트</span>';
          if (ev.issues.length) this.setDriverBubble(`기사님: ${ev.issues[0]}`, 'danger');
        }
      } else {
        this.el.btnDepart.disabled = false;
        this.el.btnDepart.innerHTML = `<span>🚚 출발 (남은 짐 ${ev.remaining}개)</span>`;
      }

      this.renderDock();
    }

    setChip(el, text, cls) {
      el.textContent = text;
      el.className = 'status-chip ' + cls;
    }

    renderDock() {
      const dock = this.el.cargoDock;
      dock.innerHTML = '';

      if (this.dockItems.length === 0) {
        const msg = document.createElement('div');
        msg.className = 'dock-empty-msg';
        msg.textContent = this.evalResult.pass
          ? '✅ 모든 짐 적재 완료! 이제 [출발하기] 버튼을 눌러 이사를 출발하세요!'
          : '📦 모든 짐을 실었습니다! 트럭 안의 짐을 눌러 위치를 조정하거나 출발 테스트를 해보세요.';
        dock.appendChild(msg);
        return;
      }

      for (const entry of this.dockItems) {
        const item = global.MovingData.ITEMS[entry.key];
        const isSel = entry.uid === this.selectedDockUid;

        const card = document.createElement('div');
        card.className = 'cargo-card' + (isSel ? ' selected' : '') + (item.fragile ? ' is-fragile' : '');
        card.setAttribute('role', 'listitem');
        card.dataset.uid = entry.uid;

        const top = document.createElement('div');
        top.className = 'cargo-card-top';
        top.innerHTML = `<span class="cargo-weight">${item.weight}kg</span><span class="cargo-tag tag-${item.tagType}">${item.tagLabel}</span>`;
        card.appendChild(top);

        const mini = document.createElement('canvas');
        mini.className = 'cargo-mini-canvas';
        mini.width = 116;
        mini.height = 88;
        this.drawMiniPreview(mini, item, entry.rot);
        card.appendChild(mini);

        const nm = document.createElement('div');
        nm.className = 'cargo-name';
        nm.textContent = item.name;
        card.appendChild(nm);

        card.addEventListener('pointerdown', (e) => this.onDockCardPointerDown(e, entry));
        dock.appendChild(card);
      }
    }

    drawMiniPreview(canvas, item, rot) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const rel = global.MovingPhysics.rotateCells(item.cells, rot);
      const { w, h } = global.MovingPhysics.getPieceBounds(rel);
      const cs = Math.min(Math.floor((canvas.width - 14) / w), Math.floor((canvas.height - 10) / h), 28);
      const ox = Math.floor((canvas.width - w * cs) / 2);
      const oy = Math.floor((canvas.height - h * cs) / 2);
      global.drawIllustratedPiece(ctx, item, rel, ox, oy, cs, { mini: true, alpha: 1 });
    }

    // --- Interaction: Dock Drag & Select ---
    onDockCardPointerDown(e, entry) {
      if (this.isDeparting) return;
      e.preventDefault();
      this.selectedDockUid = entry.uid;
      this.selectedPlacedUid = null;
      this.kbdCursor.active = false;
      global.SoundEngine.playPickup();

      const isTouch = e.pointerType === 'touch';
      this.dragState = {
        source: 'dock',
        uid: entry.uid,
        key: entry.key,
        rot: entry.rot,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        isTouch
      };
      this.renderDock();
    }

    findPlacedAtPointer(clientX, clientY) {
      const cell = this.renderer.screenToCell(clientX, clientY, this.stage, 0);
      if (!cell.inside) return null;
      for (let i = this.placedPieces.length - 1; i >= 0; i--) {
        const p = this.placedPieces[i];
        const abs = global.MovingPhysics.getAbsCells(p);
        if (abs.some(([x, y]) => x === cell.col && y === cell.row)) {
          return p;
        }
      }
      return null;
    }

    onCanvasPointerDown(e) {
      if (this.isDeparting || e.button === 2) return;
      e.preventDefault();
      const hit = this.findPlacedAtPointer(e.clientX, e.clientY);

      if (hit) {
        // Select and start dragging placed piece
        this.selectedPlacedUid = hit.uid;
        this.selectedDockUid = null;
        this.kbdCursor.active = false;
        global.SoundEngine.playPickup();

        this.dragState = {
          source: 'placed',
          uid: hit.uid,
          key: hit.key,
          rot: hit.rot,
          origX: hit.x,
          origY: hit.y,
          startX: e.clientX,
          startY: e.clientY,
          moved: false,
          isTouch: e.pointerType === 'touch'
        };
        this.recomputeAndRenderUI();
        return;
      }

      // Otherwise, if a dock piece is selected, tap-to-place right where clicked!
      if (this.selectedDockUid) {
        const entry = this.dockItems.find((d) => d.uid === this.selectedDockUid);
        if (entry) {
          const anchor = this.computeAnchoredCell(e.clientX, e.clientY, entry.key, entry.rot, 0);
          if (anchor.valid) {
            this.placeFromDock(entry.uid, anchor.x, anchor.y);
          } else {
            global.SoundEngine.playError();
            this.setDriverBubble('기사님: 그 칸에는 겹치거나 짐칸 밖이라 놓을 수 없어요! 회전(R)해 보세요.', 'danger');
          }
        }
      } else {
        this.selectedPlacedUid = null;
        this.recomputeAndRenderUI();
      }
    }

    onCanvasHoverMove(e) {
      if (this.isDeparting || this.dragState) return;
      if (!this.selectedDockUid) {
        this.hoverPreview = null;
        return;
      }
      const entry = this.dockItems.find((d) => d.uid === this.selectedDockUid);
      if (!entry) return;
      const anchor = this.computeAnchoredCell(e.clientX, e.clientY, entry.key, entry.rot, 0);
      if (anchor.inside) {
        this.hoverPreview = {
          key: entry.key,
          rot: entry.rot,
          x: anchor.x,
          y: anchor.y,
          valid: anchor.valid
        };
      } else {
        this.hoverPreview = null;
      }
    }

    onGlobalPointerMove(e) {
      if (!this.dragState || this.isDeparting) return;
      const ds = this.dragState;
      const dist = Math.hypot(e.clientX - ds.startX, e.clientY - ds.startY);
      if (!ds.moved && dist > 7) {
        ds.moved = true;
        this.showDragGhost(ds.key, ds.rot);
      }
      if (!ds.moved) return;

      const yOffset = ds.isTouch ? -46 : 0;
      const gx = e.clientX;
      const gy = e.clientY + yOffset;
      this.el.dragGhost.style.left = `${gx}px`;
      this.el.dragGhost.style.top = `${gy}px`;

      const ignoreUid = ds.source === 'placed' ? ds.uid : null;
      const anchor = this.computeAnchoredCell(e.clientX, e.clientY, ds.key, ds.rot, yOffset, ignoreUid);
      if (anchor.inside) {
        this.hoverPreview = {
          key: ds.key,
          rot: ds.rot,
          x: anchor.x,
          y: anchor.y,
          valid: anchor.valid
        };
      } else {
        this.hoverPreview = null;
      }
    }

    onGlobalPointerUp(e) {
      if (!this.dragState) return;
      const ds = this.dragState;
      this.dragState = null;
      this.hideDragGhost();

      if (!ds.moved) {
        this.hoverPreview = null;
        return;
      }

      const yOffset = ds.isTouch ? -46 : 0;
      const ignoreUid = ds.source === 'placed' ? ds.uid : null;
      const anchor = this.computeAnchoredCell(e.clientX, e.clientY, ds.key, ds.rot, yOffset, ignoreUid);

      if (anchor.inside && anchor.valid) {
        if (ds.source === 'dock') {
          this.placeFromDock(ds.uid, anchor.x, anchor.y);
        } else {
          this.movePlacedPiece(ds.uid, anchor.x, anchor.y, ds.rot);
        }
      } else if (ds.source === 'placed' && !anchor.inside) {
        // Dragging a placed item outside the truck bed returns it to the dock!
        this.returnPlacedToDock(ds.uid);
      } else {
        global.SoundEngine.playError();
      }
      this.hoverPreview = null;
    }

    cancelDrag() {
      this.dragState = null;
      this.hoverPreview = null;
      this.hideDragGhost();
    }

    showDragGhost(key, rot) {
      const item = global.MovingData.ITEMS[key];
      const rel = global.MovingPhysics.rotateCells(item.cells, rot);
      const { w, h } = global.MovingPhysics.getPieceBounds(rel);
      const cs = Math.max(28, Math.min(44, this.renderer.metrics.cellSize));
      const ghost = this.el.dragGhost;
      ghost.width = w * cs + 12;
      ghost.height = h * cs + 12;
      ghost.style.width = `${ghost.width}px`;
      ghost.style.height = `${ghost.height}px`;
      const ctx = ghost.getContext('2d');
      ctx.clearRect(0, 0, ghost.width, ghost.height);
      global.drawIllustratedPiece(ctx, item, rel, 6, 6, cs, { alpha: 0.9 });
      ghost.classList.remove('hidden');
    }

    hideDragGhost() {
      this.el.dragGhost.classList.add('hidden');
    }

    computeAnchoredCell(clientX, clientY, key, rot, yOffset, ignoreUid = null) {
      const item = global.MovingData.ITEMS[key];
      const rel = global.MovingPhysics.rotateCells(item.cells, rot);
      const { w, h } = global.MovingPhysics.getPieceBounds(rel);
      const m = this.renderer.metrics;
      const rect = this.el.canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top + yOffset;

      const overBed =
        px >= m.bedX - m.cellSize * 0.45 &&
        px <= m.bedX + m.bedW + m.cellSize * 0.45 &&
        py >= m.bedY - m.cellSize * 0.45 &&
        py <= m.bedY + m.bedH + m.cellSize * 0.45;

      if (!overBed) return { inside: false, valid: false, x: 0, y: 0 };

      let gx = Math.round((px - m.bedX) / m.cellSize - w / 2);
      let gy = Math.round((py - m.bedY) / m.cellSize - h / 2);
      gx = Math.max(0, Math.min(this.stage.cols - w, gx));
      gy = Math.max(0, Math.min(this.stage.rows - h, gy));

      const valid = global.MovingPhysics.canPlace(
        this.stage.cols, this.stage.rows, this.placedPieces, key, rot, gx, gy, ignoreUid
      );
      return { inside: true, valid, x: gx, y: gy };
    }

    placeFromDock(uid, x, y) {
      const idx = this.dockItems.findIndex((d) => d.uid === uid);
      if (idx === -1) return false;
      const entry = this.dockItems[idx];
      if (!global.MovingPhysics.canPlace(this.stage.cols, this.stage.rows, this.placedPieces, entry.key, entry.rot, x, y)) {
        return false;
      }
      this.pushHistory();
      this.dockItems.splice(idx, 1);
      this.placedPieces.push({
        uid: entry.uid,
        key: entry.key,
        rot: entry.rot,
        x,
        y
      });

      const item = global.MovingData.ITEMS[entry.key];
      global.SoundEngine.playThud(item.weight, item.fragile);
      this.renderer.triggerBounce(item.weight);

      this.selectedPlacedUid = null;
      this.selectedDockUid = this.dockItems.length ? this.dockItems[0].uid : null;
      if (this.kbdCursor.active) this.syncKbdCursor();
      this.recomputeAndRenderUI();
      return true;
    }

    movePlacedPiece(uid, x, y, rot) {
      const p = this.placedPieces.find((it) => it.uid === uid);
      if (!p) return false;
      if (!global.MovingPhysics.canPlace(this.stage.cols, this.stage.rows, this.placedPieces, p.key, rot, x, y, uid)) {
        return false;
      }
      this.pushHistory();
      p.x = x;
      p.y = y;
      p.rot = rot;
      const item = global.MovingData.ITEMS[p.key];
      global.SoundEngine.playThud(item.weight, item.fragile);
      this.renderer.triggerBounce(item.weight * 0.7);
      this.recomputeAndRenderUI();
      return true;
    }

    returnPlacedToDock(uid) {
      const idx = this.placedPieces.findIndex((p) => p.uid === uid);
      if (idx === -1) return;
      this.pushHistory();
      const [removed] = this.placedPieces.splice(idx, 1);
      this.dockItems.unshift({ uid: removed.uid, key: removed.key, rot: removed.rot });
      this.selectedDockUid = removed.uid;
      this.selectedPlacedUid = null;
      global.SoundEngine.playPickup();
      this.recomputeAndRenderUI();
    }

    removeSelectedPlaced() {
      if (this.isDeparting || !this.selectedPlacedUid) return;
      this.returnPlacedToDock(this.selectedPlacedUid);
    }

    rotateSelected(delta = 1) {
      if (this.isDeparting) return;

      if (this.selectedDockUid) {
        const entry = this.dockItems.find((d) => d.uid === this.selectedDockUid);
        if (!entry) return;
        entry.rot = (entry.rot + delta + 4) % 4;
        global.SoundEngine.playRotate();
        if (this.hoverPreview) {
          this.hoverPreview.rot = entry.rot;
          this.hoverPreview.valid = global.MovingPhysics.canPlace(
            this.stage.cols, this.stage.rows, this.placedPieces,
            entry.key, entry.rot, this.hoverPreview.x, this.hoverPreview.y
          );
        }
        if (this.kbdCursor.active) this.syncKbdCursor();
        this.renderDock();
        return;
      }

      if (this.selectedPlacedUid) {
        const p = this.placedPieces.find((it) => it.uid === this.selectedPlacedUid);
        if (!p) return;
        const nextRot = (p.rot + delta + 4) % 4;
        const item = global.MovingData.ITEMS[p.key];
        const rel = global.MovingPhysics.rotateCells(item.cells, nextRot);
        const { w, h } = global.MovingPhysics.getPieceBounds(rel);
        // Try in-place or slight wall-kick offsets
        const kicks = [[0, 0], [-1, 0], [0, -1], [1, 0], [0, 1], [-2, 0], [0, -2]];
        for (const [kx, ky] of kicks) {
          const nx = Math.max(0, Math.min(this.stage.cols - w, p.x + kx));
          const ny = Math.max(0, Math.min(this.stage.rows - h, p.y + ky));
          if (global.MovingPhysics.canPlace(this.stage.cols, this.stage.rows, this.placedPieces, p.key, nextRot, nx, ny, p.uid)) {
            this.pushHistory();
            p.rot = nextRot;
            p.x = nx;
            p.y = ny;
            global.SoundEngine.playRotate();
            this.recomputeAndRenderUI();
            return;
          }
        }
        global.SoundEngine.playError();
        this.setDriverBubble('기사님: 공간이 좁아 그 자리에서는 회전할 수 없어요! 잠시 내렸다 돌려주세요.', 'danger');
      }
    }

    // --- Keyboard Controls ---
    syncKbdCursor() {
      const entry = this.dockItems.find((d) => d.uid === this.selectedDockUid);
      if (!entry) {
        this.kbdCursor.active = false;
        return;
      }
      const item = global.MovingData.ITEMS[entry.key];
      const rel = global.MovingPhysics.rotateCells(item.cells, entry.rot);
      const { w, h } = global.MovingPhysics.getPieceBounds(rel);
      this.kbdCursor.key = entry.key;
      this.kbdCursor.rot = entry.rot;
      this.kbdCursor.x = Math.max(0, Math.min(this.stage.cols - w, this.kbdCursor.x));
      this.kbdCursor.y = Math.max(0, Math.min(this.stage.rows - h, this.kbdCursor.y));
      this.kbdCursor.valid = global.MovingPhysics.canPlace(
        this.stage.cols, this.stage.rows, this.placedPieces,
        entry.key, entry.rot, this.kbdCursor.x, this.kbdCursor.y
      );
    }

    onKeyDown(e) {
      // Ignore typing in nickname input
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      // Ignore if any modal is open
      const modalOpen = ['modal-title', 'modal-stages', 'modal-result', 'modal-cert'].some(
        (id) => !document.getElementById(id).classList.contains('hidden')
      );
      if (modalOpen || this.isDeparting) return;

      const key = e.key.toLowerCase();
      if (key === 'r' || key === ' ' || key === 'e') {
        e.preventDefault();
        this.rotateSelected(1);
      } else if (key === 'q') {
        e.preventDefault();
        this.rotateSelected(-1);
      } else if (key === 'z') {
        e.preventDefault();
        this.undo();
      } else if (key === 'x') {
        e.preventDefault();
        this.retryStage();
      } else if (key === 'backspace' || key === 'delete') {
        e.preventDefault();
        if (this.selectedPlacedUid) this.removeSelectedPlaced();
        else this.undo();
      } else if (key === 'tab') {
        e.preventDefault();
        if (this.dockItems.length > 0) {
          const curIdx = this.dockItems.findIndex((d) => d.uid === this.selectedDockUid);
          const next = this.dockItems[(curIdx + 1) % this.dockItems.length];
          this.selectedDockUid = next.uid;
          this.selectedPlacedUid = null;
          this.kbdCursor.active = true;
          this.syncKbdCursor();
          this.renderDock();
        }
      } else if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'].includes(key)) {
        e.preventDefault();
        if (!this.selectedDockUid && this.dockItems.length) {
          this.selectedDockUid = this.dockItems[0].uid;
        }
        if (!this.selectedDockUid) return;
        this.kbdCursor.active = true;
        if (key === 'arrowleft' || key === 'a') this.kbdCursor.x--;
        if (key === 'arrowright' || key === 'd') this.kbdCursor.x++;
        if (key === 'arrowup' || key === 'w') this.kbdCursor.y--;
        if (key === 'arrowdown' || key === 's') this.kbdCursor.y++;
        this.syncKbdCursor();
      } else if (key === 'enter') {
        e.preventDefault();
        if (this.dockItems.length === 0) {
          this.tryDepart();
        } else if (this.kbdCursor.active && this.selectedDockUid) {
          if (!this.placeFromDock(this.selectedDockUid, this.kbdCursor.x, this.kbdCursor.y)) {
            global.SoundEngine.playError();
          }
        }
      }
    }

    // --- Departure Sequence ---
    tryDepart() {
      if (this.isDeparting) return;
      const ev = this.evalResult;
      if (ev.remaining > 0) {
        global.SoundEngine.playError();
        this.setDriverBubble(`기사님: 원룸에 짐이 ${ev.remaining}개 남았어요! 다 싣고 출발해야죠!`, 'danger');
        return;
      }

      this.isDeparting = true;
      this.hoverPreview = null;
      this.kbdCursor.active = false;
      this.recomputeAndRenderUI();

      global.SoundEngine.playHorn();
      global.SoundEngine.playEngineStart();
      this.renderer.startDeparture(ev.pass, ev);

      if (ev.pass) {
        this.setDriverBubble('🚚 빵빵! 1톤 용달 출발합니다~ 과속방지턱 통과 중...', 'pass');
      } else {
        this.setDriverBubble('⚠️ 부르릉... 어어, 트럭이 흔들리는데요?!', 'danger');
      }

      const waitMs = ev.pass ? 1550 : 1350;
      window.setTimeout(() => {
        this.finishDeparture(ev);
      }, waitMs);
    }

    finishDeparture(ev) {
      this.isDeparting = false;
      if (ev.pass) {
        global.SoundEngine.playClear();
        this.recordVictory(ev);
      } else {
        global.SoundEngine.playCrash();
      }
      this.showResultModal(ev);
    }

    recordVictory(ev) {
      if (this.mode === 'campaign') {
        const idKey = String(this.stage.id);
        const prevStars = this.save.stars[idKey] || 0;
        if (ev.stars > prevStars) this.save.stars[idKey] = ev.stars;
        const prevStab = this.save.bestStab[idKey] || 0;
        if (ev.stability > prevStab) this.save.bestStab[idKey] = ev.stability;
        if (this.stage.id >= this.save.unlockedStage && this.stage.id < 10) {
          this.save.unlockedStage = this.stage.id + 1;
        }
        persistSave(this.save);
      } else {
        this.endlessTotalWeight += ev.totalWeight;
        if (this.endlessRound > (this.save.endlessBest || 0)) {
          this.save.endlessBest = this.endlessRound;
        }
        if (this.endlessTotalWeight > (this.save.endlessWeightBest || 0)) {
          this.save.endlessWeightBest = this.endlessTotalWeight;
        }
        persistSave(this.save);
      }
      this.refreshTitleStats();
    }

    showResultModal(ev) {
      const stamp = this.el.resultStamp;
      const title = this.el.resultTitle;
      const starsEl = this.el.resultStars;
      const quoteEl = this.el.resultQuote;
      const issuesEl = this.el.resultIssues;

      this.el.resCog.textContent = `${(ev.cogX * 100).toFixed(1)}%`;
      this.el.resStab.textContent = `${ev.stability}%`;
      this.el.resDens.textContent = `${ev.density}%`;
      this.el.resWeight.textContent = `${ev.totalWeight} kg`;

      if (ev.pass) {
        stamp.textContent = '적재 합격 · 안전 출발!';
        stamp.className = 'result-stamp stamp-pass';
        title.textContent = this.mode === 'endless'
          ? `무한 이사 #${this.endlessRound} 배송 성공!`
          : this.stage.id === 10
            ? '🎉 Stage 10 최종 보스 클리어!'
            : `Stage ${this.stage.id} 클리어!`;
        starsEl.textContent = '★ '.repeat(ev.stars).trim() + (ev.stars < 3 ? ' ' + '☆ '.repeat(3 - ev.stars).trim() : '');
        const qCat = ev.stars === 3 ? 'star3' : ev.stars === 2 ? 'star2' : 'star1';
        quoteEl.textContent = global.MovingData.pickQuote(qCat);

        issuesEl.classList.add('hidden');
        issuesEl.innerHTML = '';

        this.el.btnResNext.classList.remove('hidden');
        if (this.mode === 'endless') {
          this.el.btnResNext.textContent = `다음 배차 (#${this.endlessRound + 1}) ➔`;
          this.el.btnResCert.classList.remove('hidden');
        } else if (this.stage.id < 10) {
          this.el.btnResNext.textContent = `Stage ${this.stage.id + 1} 도전 ➔`;
          this.el.btnResCert.classList.add('hidden');
        } else {
          this.el.btnResNext.classList.add('hidden');
          this.el.btnResCert.classList.remove('hidden');
        }
      } else {
        stamp.textContent = '출발 실패 · 재적재 필요';
        stamp.className = 'result-stamp stamp-fail';
        title.textContent = '과속방지턱 테스트 탈락!';
        starsEl.textContent = '☆ ☆ ☆';

        let qCat = 'failStab';
        if (ev.crushedUids.length > 0) qCat = 'failFragile';
        else if (ev.floatingUids.length > 0) qCat = 'failFloating';
        else if (!ev.cogPass) qCat = ev.cogX < 0.5 ? 'failCogBack' : 'failCogFront';
        quoteEl.textContent = global.MovingData.pickQuote(qCat);

        issuesEl.innerHTML = ev.issues.map((m) => `<li>• ${m}</li>`).join('');
        issuesEl.classList.remove('hidden');
        this.el.btnResNext.classList.add('hidden');
        this.el.btnResCert.classList.add('hidden');
      }

      this.openModal('modal-result');
    }

    // --- Stage Select Modal ---
    renderStageSelect() {
      const grid = this.el.stageGrid;
      grid.innerHTML = '';
      for (const st of global.MovingData.CAMPAIGN_STAGES) {
        const unlocked = st.id <= (this.save.unlockedStage || 1);
        const stars = this.save.stars[String(st.id)] || 0;
        const isCurrent = this.mode === 'campaign' && this.stage && this.stage.id === st.id;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'stage-card' + (!unlocked ? ' locked' : '') + (isCurrent ? ' current' : '');
        btn.disabled = !unlocked;

        btn.innerHTML = `
          <div class="stage-card-num">${unlocked ? st.id : '🔒'}</div>
          <div class="stage-card-info">
            <div class="stage-card-title">${st.title}</div>
            <div class="stage-card-meta">${st.cols}×${st.rows} 짐칸 · 짐 ${st.items.length}개 · 안정도 ${st.minStab}%+</div>
          </div>
          <div class="stage-card-stars">${unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '잠김'}</div>
        `;

        if (unlocked) {
          btn.addEventListener('click', () => {
            this.closeAllModals();
            this.loadCampaignStage(st.id);
          });
        }
        grid.appendChild(btn);
      }
    }

    // --- Certificate Modal ---
    openCertificateModal() {
      this.el.certDownloadMsg.textContent = '';
      this.el.certNameInput.value = this.save.playerName || '원룸 적재 장인';
      this.renderCertificatePreview();
      this.openModal('modal-cert');
    }

    renderCertificatePreview() {
      const stats = this.getCampaignStats();
      const rank = global.CertificateMaker.computeRank(stats);
      global.CertificateMaker.renderCertificate(this.el.certCanvas, stats, this.el.certNameInput.value);
      this.el.certStatSummary.innerHTML = `
        <div><strong>인증 등급:</strong> ${rank.grade} (${rank.title})</div>
        <div><strong>캠페인 클리어:</strong> ${stats.clearedCount} / 10 스테이지</div>
        <div><strong>총 획득 별점:</strong> ★ ${stats.totalStars} / 30</div>
        <div><strong>평균 적재 안정도:</strong> ${stats.avgStability}%</div>
        <div><strong>무한 이사 최고 기록:</strong> ${stats.endlessBest}대 연속</div>
      `;
    }

    // --- Animation Loop ---
    startLoop() {
      const tick = (now) => {
        const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
        this.lastFrameTime = now;
        this.renderer.update(dt, this.evalResult);
        this.renderer.render({
          stage: this.stage,
          placedPieces: this.placedPieces,
          evalResult: this.evalResult,
          hoverPreview: this.hoverPreview,
          selectedPlacedUid: this.selectedPlacedUid,
          kbdCursor: this.kbdCursor
        });
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.__movingGame = new MovingTetrisGame();
  });
})(window);
