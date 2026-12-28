/* 동네 방앗간: 메인 게임 엔진 (캠페인 1~10 + 무한 모드 + 캔버스 연출 + 저장 + PC/모바일 조작) */
(function (global) {
  'use strict';

  const Data = global.MillData;
  const Audio = global.MillAudio;
  const Cert = global.MillCertificate;

  // ===================== 저장소 관리 =====================
  function createDefaultSave() {
    return {
      unlockedStage: 1,
      stages: {},
      endless: {
        bestScore: 0,
        maxStreak: 0,
        bestServed: 0
      },
      stats: {
        totalServed: 0,
        perfectCount: 0,
        sesameMade: 0,
        perillaMade: 0,
        chiliMade: 0
      },
      settings: {
        muted: false,
        playerName: '방앗간 사장님'
      }
    };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(Data.STORAGE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw);
      const base = createDefaultSave();
      return {
        unlockedStage: Math.max(1, Math.min(10, Number(parsed.unlockedStage) || 1)),
        stages: parsed.stages && typeof parsed.stages === 'object' ? parsed.stages : {},
        endless: Object.assign(base.endless, parsed.endless || {}),
        stats: Object.assign(base.stats, parsed.stats || {}),
        settings: Object.assign(base.settings, parsed.settings || {})
      };
    } catch (e) {
      return createDefaultSave();
    }
  }

  let save = loadSave();

  function persistSave() {
    try {
      localStorage.setItem(Data.STORAGE_KEY, JSON.stringify(save));
    } catch (e) {
      // 스토리지 비활성 환경 방어
    }
  }

  Audio.setMuted(save.settings.muted);

  // ===================== DOM 참조 =====================
  const $ = (id) => document.getElementById(id);

  const screens = {
    home: $('screen-home'),
    stages: $('screen-stages'),
    game: $('screen-game')
  };

  const els = {
    homeRank: $('home-rank'),
    homeStars: $('home-stars'),
    homeEndlessBest: $('home-endless-best'),
    btnHomeMute: $('btn-home-mute'),
    btnGameMute: $('btn-game-mute'),
    stagesProgressText: $('stages-progress-text'),
    stageGrid: $('stage-grid'),
    hudModeLabel: $('hud-mode-label'),
    hudStageTitle: $('hud-stage-title'),
    hudTimeLabel: $('hud-time-label'),
    hudTimeValue: $('hud-time-value'),
    hudGoalLabel: $('hud-goal-label'),
    hudGoalValue: $('hud-goal-value'),
    hudScoreValue: $('hud-score-value'),
    hudComboValue: $('hud-combo-value'),
    hudComboBox: $('hud-combo-box'),
    liveBanner: $('live-banner'),
    customerList: $('customer-list'),
    trayItems: $('tray-items'),
    fxLayer: $('fx-layer'),

    // Roaster
    stationRoaster: $('station-roaster'),
    roastStatus: $('roast-status'),
    roastSeedTag: $('roast-seed-tag'),
    roastTempText: $('roast-temp-text'),
    roastGoldZone: $('roast-gold-zone'),
    roastBurnZone: $('roast-burn-zone'),
    roastTempNeedle: $('roast-temp-needle'),
    roastProgText: $('roast-prog-text'),
    roastProgFill: $('roast-prog-fill'),
    btnLoadSesame: $('btn-load-sesame'),
    btnLoadPerilla: $('btn-load-perilla'),
    btnRoastHold: $('btn-roast-hold'),
    btnRoastClear: $('btn-roast-clear'),
    canvasRoaster: $('canvas-roaster'),

    // Press & Cap
    stationPress: $('station-press'),
    pressStatus: $('press-status'),
    pressItemTag: $('press-item-tag'),
    pressPsiText: $('press-psi-text'),
    pressSweetZone: $('press-sweet-zone'),
    pressOverZone: $('press-over-zone'),
    pressNeedle: $('press-needle'),
    pressProgText: $('press-prog-text'),
    pressProgFill: $('press-prog-fill'),
    btnPressHold: $('btn-press-hold'),
    btnCapSeal: $('btn-cap-seal'),
    canvasPress: $('canvas-press'),

    // Chili
    stationChili: $('station-chili'),
    chiliStatus: $('chili-status'),
    chiliZoneTag: $('chili-zone-tag'),
    chiliLevelText: $('chili-level-text'),
    chiliNeedle: $('chili-needle'),
    chiliHintText: $('chili-hint-text'),
    btnLoadChili: $('btn-load-chili'),
    btnChiliSeal: $('btn-chili-seal'),
    btnChiliHold: $('btn-chili-hold'),
    btnChiliClear: $('btn-chili-clear'),
    canvasChili: $('canvas-chili'),

    // Modals
    modalResult: $('modal-result'),
    resultBadge: $('result-badge'),
    resultTitle: $('result-title'),
    resultStars: $('result-stars'),
    resultDesc: $('result-desc'),
    resultGrid: $('result-grid'),
    btnResultNext: $('btn-result-next'),
    btnResultRetry: $('btn-result-retry'),
    btnResultCert: $('btn-result-cert'),
    btnResultLobby: $('btn-result-lobby'),

    modalPause: $('modal-pause'),
    pauseTip: $('pause-tip'),
    modalGuide: $('modal-guide'),
    modalCert: $('modal-cert'),
    inputPlayerName: $('input-player-name'),
    certPreviewImg: $('cert-preview-img'),
    certDownloadStatus: $('cert-download-status')
  };

  // ===================== 게임 상태 =====================
  let state = null;
  let rafId = null;
  let fallbackTimerId = null;
  let lastTs = 0;
  let bannerTimer = 0;
  let customerRenderAccum = 0;

  function createSeedParticles(count, seedType) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: 75 + Math.random() * 170,
        y: 66 + Math.random() * 44,
        vx: (Math.random() - 0.5) * 40,
        vy: (Math.random() - 0.5) * 30,
        rot: Math.random() * Math.PI * 2,
        size: seedType === 'perilla' ? 4.2 : 3.4
      });
    }
    return arr;
  }

  function createSessionState(mode, stageId) {
    const stageConfig = mode === 'campaign'
      ? Data.STAGES.find((s) => s.id === stageId) || Data.STAGES[0]
      : {
          id: 0,
          title: '끝없는 장날',
          subtitle: '손님 3명 이탈 전까지 최고 점수에 도전하세요',
          goalServed: 9999,
          timeLimit: 0,
          maxSlots: 3,
          spawnDelay: 3.6,
          patienceSec: 48,
          zoneScale: 1.0,
          comboChance: 0.25,
          pool: ['sesame_oil', 'perilla_oil', 'chili_coarse', 'chili_medium', 'chili_fine'],
          stars: [1000, 2500, 4500],
          tip: '손님 3명이 화나서 돌아가기 전까지 최대한 많은 단골을 연속으로 대접하세요!'
        };

    return {
      mode, // 'campaign' | 'endless'
      stage: stageConfig,
      running: true,
      paused: false,
      ended: false,
      elapsed: 0,
      timeLeft: stageConfig.timeLimit,
      lives: 3,
      score: 0,
      servedCount: 0,
      missedCount: 0,
      perfectMade: 0,
      combo: 0,
      maxCombo: 0,
      nextCustomerId: 1,
      nextTrayId: 1,
      spawnCooldown: 0.6,
      customers: [],
      tray: [],

      // 작업대 1: 볶음
      roaster: {
        active: false,
        productId: null,
        seedType: null,
        temp: 18, // 0..100
        progress: 0, // 0..100
        burn: 0, // 0..100
        qualityAcc: 100,
        holding: false,
        sizzleCd: 0,
        doneWaitingTransfer: false,
        seeds: [],
        smoke: []
      },

      // 작업대 2: 착유 & 병입 밀봉
      press: {
        phase: 'idle', // 'idle' | 'pressing' | 'sealing'
        productId: null,
        roastQuality: 100,
        pressure: 0, // 0..100
        progress: 0, // 0..100
        overPenalty: 0,
        holding: false,
        sealRing: 1.0, // 1.0 -> 0.15 반복 수축
        sealDir: -1,
        dragStartX: null,
        drops: []
      },

      // 작업대 3: 고추 제분
      chili: {
        loaded: false,
        fineness: 0, // 0..100
        holding: false,
        overDust: 0,
        bladeAngle: 0,
        particles: []
      }
    };
  }

  // ===================== 화면 전환 & 로비 갱신 =====================
  function showScreen(name) {
    Object.keys(screens).forEach((k) => {
      screens[k].classList.toggle('screen-active', k === name);
    });
    if (name === 'home') updateHomeUI();
    if (name === 'stages') renderStageSelect();
    if (name !== 'game') {
      Audio.stopPressLoop();
      Audio.stopGrindLoop();
    }
  }

  function getTotalStars() {
    return Object.values(save.stages).reduce((acc, s) => acc + (s.stars || 0), 0);
  }

  function updateMuteButtons() {
    const muted = Audio.isMuted();
    els.btnHomeMute.textContent = muted ? '소리 꺼짐' : '소리 켜짐';
    els.btnHomeMute.setAttribute('aria-pressed', String(muted));
    els.btnGameMute.textContent = muted ? '소리 OFF' : '소리 ON';
    els.btnGameMute.setAttribute('aria-pressed', String(muted));
  }

  function updateHomeUI() {
    const rank = Data.getMasterRank(save);
    els.homeRank.textContent = `${rank.grade} · ${rank.title}`;
    els.homeStars.textContent = `★ ${getTotalStars()} / 30`;
    els.homeEndlessBest.textContent = `${(save.endless.bestScore || 0).toLocaleString()}점 (최대 ${save.endless.maxStreak || 0}연속)`;
    updateMuteButtons();
  }

  function renderStageSelect() {
    const totalStars = getTotalStars();
    els.stagesProgressText.textContent = `해금 ${save.unlockedStage} / 10 · 획득 별 ★ ${totalStars} / 30`;
    els.stageGrid.innerHTML = '';

    Data.STAGES.forEach((st) => {
      const rec = save.stages[st.id] || { stars: 0, bestScore: 0, cleared: false };
      const unlocked = st.id <= save.unlockedStage;
      const starStr = '★'.repeat(rec.stars || 0) + '☆'.repeat(3 - (rec.stars || 0));

      const card = document.createElement('div');
      card.className = 'stage-card' + (unlocked ? '' : ' stage-locked');
      card.innerHTML = `
        <div class="stage-top-row">
          <span class="stage-num-badge">STAGE ${st.id}</span>
          <span class="stage-stars" aria-label="별 ${rec.stars}개">${unlocked ? starStr : '잠김'}</span>
        </div>
        <h3>${st.title}</h3>
        <p>${st.subtitle}</p>
        <div class="stage-meta">
          <span>목표 ${st.goalServed}명 · ${st.timeLimit}초</span>
          <span>최고 ${(rec.bestScore || 0).toLocaleString()}</span>
        </div>
        <button class="btn ${unlocked ? 'btn-primary' : 'btn-outline'} btn-sm" type="button" ${unlocked ? '' : 'disabled'}>
          ${unlocked ? (rec.cleared ? '다시 도전' : '영업 시작') : `Stage ${st.id - 1} 클리어 필요`}
        </button>
      `;
      if (unlocked) {
        card.querySelector('button').addEventListener('click', () => {
          Audio.playClick();
          startGame('campaign', st.id);
        });
      }
      els.stageGrid.appendChild(card);
    });
  }

  // ===================== 배너 & FX =====================
  function setBanner(text, type) {
    els.liveBanner.textContent = text;
    els.liveBanner.className = 'live-banner' + (type ? ' banner-' + type : '');
    bannerTimer = 3.2;
  }

  function spawnFloatText(text, isBad) {
    const el = document.createElement('div');
    el.className = 'fx-float' + (isBad ? ' fx-bad' : '');
    el.textContent = text;
    els.fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }

  // ===================== 난이도 구간 계산 =====================
  function getZoneScale() {
    if (!state) return 1;
    if (state.mode === 'campaign') return state.stage.zoneScale;
    const wave = Math.floor(state.servedCount / 4);
    return Math.max(0.72, 1.04 - wave * 0.045);
  }

  function getRoastBounds(productId) {
    const p = Data.PRODUCTS[productId || 'sesame_oil'];
    const scale = getZoneScale();
    const center = (p.roastMin + p.roastMax) / 2;
    const half = ((p.roastMax - p.roastMin) / 2) * scale;
    const min = Math.max(25, center - half);
    const max = Math.min(82, center + half);
    const burn = Math.max(max + 5, p.roastBurn);
    return { min, max, burn };
  }

  function getPressBounds(productId) {
    const p = Data.PRODUCTS[productId || 'sesame_oil'];
    const scale = getZoneScale();
    const center = (p.pressMin + p.pressMax) / 2;
    const half = ((p.pressMax - p.pressMin) / 2) * scale;
    const min = Math.max(24, center - half);
    const max = Math.min(84, center + half);
    return { min, max, over: Math.min(92, max + 7) };
  }

  function updateGaugeZoneVisuals() {
    const rb = getRoastBounds(state.roaster.productId || 'sesame_oil');
    els.roastGoldZone.style.left = rb.min + '%';
    els.roastGoldZone.style.width = (rb.max - rb.min) + '%';
    els.roastBurnZone.style.left = rb.burn + '%';
    els.roastBurnZone.style.width = (100 - rb.burn) + '%';

    const pb = getPressBounds(state.press.productId || 'sesame_oil');
    els.pressSweetZone.style.left = pb.min + '%';
    els.pressSweetZone.style.width = (pb.max - pb.min) + '%';
    els.pressOverZone.style.left = pb.over + '%';
    els.pressOverZone.style.width = (100 - pb.over) + '%';
  }

  // ===================== 손님 생성 & 관리 =====================
  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function spawnCustomer() {
    if (!state || !state.running) return;
    const st = state.stage;
    const maxSlots = state.mode === 'endless' ? 3 : st.maxSlots;
    if (state.customers.length >= maxSlots) return;

    // 캠페인: 남은 목표 + 현재 손님 수가 목표를 넘지 않게 적절히 생성 (단, 이탈 대비 계속 리필)
    const wave = state.mode === 'endless' ? Math.floor(state.servedCount / 4) : 0;
    const comboChance = state.mode === 'endless'
      ? Math.min(0.7, 0.2 + wave * 0.08)
      : st.comboChance;

    const wantCombo = Math.random() < comboChance;
    const items = [];
    const firstId = pickRandom(st.pool);
    items.push({ productId: firstId, done: false });

    if (wantCombo && st.pool.length > 1) {
      const otherPool = st.pool.filter((id) => {
        const p1 = Data.PRODUCTS[firstId];
        const p2 = Data.PRODUCTS[id];
        return p1.category !== p2.category || id !== firstId;
      });
      const secondId = pickRandom(otherPool.length ? otherPool : st.pool);
      items.push({ productId: secondId, done: false });
    }

    const usedIds = new Set(state.customers.map((c) => c.profile.id));
    const candidates = Data.CUSTOMERS.filter((c) => !usedIds.has(c.id));
    const profile = pickRandom(candidates.length ? candidates : Data.CUSTOMERS);

    const basePatience = state.mode === 'endless'
      ? Math.max(30, 50 - wave * 2.2)
      : st.patienceSec;
    const totalPatience = basePatience + (items.length > 1 ? 14 : 0);

    const line = items.length > 1
      ? profile.lines.combo
      : (profile.lines[items[0].productId] || '맛있게 부탁드려요!');

    state.customers.push({
      id: state.nextCustomerId++,
      profile,
      line,
      items,
      maxPatience: totalPatience,
      patience: totalPatience
    });

    renderCustomers();
  }

  function renderCustomers() {
    if (!state) return;
    const maxSlots = state.mode === 'endless' ? 3 : state.stage.maxSlots;
    const trayProductSet = new Set(state.tray.map((t) => t.productId));
    els.customerList.innerHTML = '';

    for (let i = 0; i < maxSlots; i++) {
      const cust = state.customers[i];
      if (!cust) {
        const empty = document.createElement('div');
        empty.className = 'customer-empty';
        empty.textContent = '다음 단골 손님 입장 대기 중...';
        els.customerList.appendChild(empty);
        continue;
      }

      const ratio = Math.max(0, cust.patience / cust.maxPatience);
      const mood = ratio > 0.62 ? 'happy' : ratio > 0.34 ? 'normal' : ratio > 0.16 ? 'hurry' : 'angry';
      const canServe = cust.items.some((it) => !it.done && trayProductSet.has(it.productId));

      const card = document.createElement('div');
      card.className = 'customer-card' + (canServe ? ' can-serve' : '') + (ratio <= 0.22 ? ' is-hurry' : '');
      card.dataset.customerId = String(cust.id);

      const ordersHtml = cust.items.map((it) => {
        const p = Data.PRODUCTS[it.productId];
        return `
          <span class="order-pill ${it.done ? 'done' : ''}" style="background:${p.tagBg}; border-color:${p.tagBorder}">
            ${Data.renderProductIcon(it.productId)}
            <span>${p.shortName}${it.done ? ' ✓' : ''}</span>
          </span>
        `;
      }).join('');

      const barColor = ratio > 0.5 ? '#3B8E5F' : ratio > 0.25 ? '#E89E2A' : '#C4322B';

      card.innerHTML = `
        <div class="cust-top">
          ${Data.renderCustomerAvatar(cust.profile, mood)}
          <div class="cust-info">
            <div class="cust-name-row">
              <strong>${cust.profile.name}</strong>
              <span class="cust-badge">${canServe ? '전달 가능!' : cust.profile.badge}</span>
            </div>
            <p class="cust-line">${cust.line}</p>
          </div>
        </div>
        <div class="cust-orders">${ordersHtml}</div>
        <div class="patience-track">
          <div class="patience-fill" style="width:${(ratio * 100).toFixed(1)}%; background:${barColor}"></div>
        </div>
      `;

      card.addEventListener('click', () => {
        tryServeCustomerById(cust.id);
      });

      els.customerList.appendChild(card);
    }
  }

  // ===================== 완성품 선반 & 전달 =====================
  function addToTray(productId, qualityGrade, qualityScore) {
    if (state.tray.length >= 6) {
      state.tray.shift();
    }
    const item = {
      id: state.nextTrayId++,
      productId,
      grade: qualityGrade, // 'S' | 'A' | 'B'
      qualityScore
    };
    state.tray.push(item);

    // 통계 기록
    const p = Data.PRODUCTS[productId];
    if (p.id === 'sesame_oil') save.stats.sesameMade = (save.stats.sesameMade || 0) + 1;
    else if (p.id === 'perilla_oil') save.stats.perillaMade = (save.stats.perillaMade || 0) + 1;
    else save.stats.chiliMade = (save.stats.chiliMade || 0) + 1;
    if (qualityGrade === 'S') {
      state.perfectMade += 1;
      save.stats.perfectCount = (save.stats.perfectCount || 0) + 1;
    }

    renderTray();
    renderCustomers();
  }

  function renderTray() {
    if (!state) return;
    if (state.tray.length === 0) {
      els.trayItems.innerHTML = '<div class="tray-empty">완성된 기름·고춧가루가 여기에 놓입니다.</div>';
      return;
    }

    const neededSet = new Set();
    state.customers.forEach((c) => c.items.forEach((it) => { if (!it.done) neededSet.add(it.productId); }));

    els.trayItems.innerHTML = '';
    state.tray.forEach((item) => {
      const p = Data.PRODUCTS[item.productId];
      const isMatch = neededSet.has(item.productId);
      const gradeLabel = item.grade === 'S' ? '특상' : item.grade === 'A' ? '상' : '보통';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tray-item-btn' + (isMatch ? ' tray-match' : '');
      btn.innerHTML = `
        ${Data.renderProductIcon(item.productId)}
        <span>${p.shortName}</span>
        <span class="quality-tag q-${item.grade}">${gradeLabel}</span>
        <span class="tray-trash" title="버리기">✕</span>
      `;

      btn.addEventListener('click', (e) => {
        if (e.target.classList.contains('tray-trash')) {
          Audio.playClick();
          state.tray = state.tray.filter((t) => t.id !== item.id);
          renderTray();
          renderCustomers();
          return;
        }
        tryServeTrayItem(item.id);
      });

      els.trayItems.appendChild(btn);
    });
  }

  function completeDelivery(cust, orderItem, trayItem) {
    orderItem.done = true;
    state.tray = state.tray.filter((t) => t.id !== trayItem.id);

    const p = Data.PRODUCTS[trayItem.productId];
    const qualityMult = trayItem.grade === 'S' ? 1.35 : trayItem.grade === 'A' ? 1.1 : 0.85;
    const patienceRatio = cust.patience / cust.maxPatience;
    const speedBonus = Math.round(patienceRatio * 80);

    const allDone = cust.items.every((it) => it.done);
    if (allDone) {
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.servedCount += 1;
      save.stats.totalServed = (save.stats.totalServed || 0) + 1;

      const comboBonus = Math.min(250, (state.combo - 1) * 35);
      const setBonus = cust.items.length > 1 ? 120 : 0;
      const gained = Math.round(p.baseScore * qualityMult) + speedBonus + comboBonus + setBonus;
      state.score += gained;

      Audio.playServeSuccess(state.combo);
      spawnFloatText(`+${gained}점! ${trayItem.grade === 'S' ? '특상 ' : ''}${state.combo >= 2 ? `🔥${state.combo}연속!` : '만족!'}`, false);
      setBanner(`${cust.profile.name}께 ${p.name} 전달 완료! (+${gained}점)`, 'good');

      state.customers = state.customers.filter((c) => c.id !== cust.id);
      state.spawnCooldown = Math.min(state.spawnCooldown, 0.9);

      // 캠페인 목표 달성 체크
      if (state.mode === 'campaign' && state.servedCount >= state.stage.goalServed) {
        const timeBonus = Math.round(state.timeLeft * 8);
        state.score += timeBonus;
        finishSession(true, timeBonus);
        return;
      }
    } else {
      // 세트 주문의 첫 번째 품목 완료
      const partialScore = Math.round(p.baseScore * qualityMult * 0.85);
      state.score += partialScore;
      cust.patience = Math.min(cust.maxPatience, cust.patience + 8);
      Audio.playStepReady();
      spawnFloatText(`세트 1/2 전달 +${partialScore}점`, false);
      setBanner(`${cust.profile.name} 세트 첫 품목 전달! 나머지 품목도 챙겨주세요.`, 'good');
    }

    updateHUD();
    renderTray();
    renderCustomers();
  }

  function tryServeTrayItem(trayId) {
    if (!state || !state.running || state.paused) return false;
    const trayItem = state.tray.find((t) => t.id === trayId);
    if (!trayItem) return false;

    // 가장 인내심이 적게 남은 일치 손님 우선
    const matching = state.customers
      .filter((c) => c.items.some((it) => !it.done && it.productId === trayItem.productId))
      .sort((a, b) => a.patience - b.patience);

    if (!matching.length) {
      Audio.playWarning();
      setBanner('현재 이 품목을 주문한 손님이 없어요. 주문을 확인해 주세요!', 'warn');
      return false;
    }

    const targetCust = matching[0];
    const targetOrder = targetCust.items.find((it) => !it.done && it.productId === trayItem.productId);
    completeDelivery(targetCust, targetOrder, trayItem);
    return true;
  }

  function tryServeCustomerById(custId) {
    if (!state || !state.running || state.paused) return false;
    const cust = state.customers.find((c) => c.id === custId);
    if (!cust) return false;

    for (const orderItem of cust.items) {
      if (orderItem.done) continue;
      const trayItem = state.tray.find((t) => t.productId === orderItem.productId);
      if (trayItem) {
        completeDelivery(cust, orderItem, trayItem);
        return true;
      }
    }
    return false;
  }

  function tryServeFirstMatching() {
    if (!state || !state.running || state.paused) return;
    for (const item of state.tray) {
      const matched = state.customers.some((c) => c.items.some((it) => !it.done && it.productId === item.productId));
      if (matched) {
        tryServeTrayItem(item.id);
        return;
      }
    }
    if (state.tray.length > 0) {
      Audio.playWarning();
      setBanner('주문과 일치하는 완성품이 선반에 없습니다.', 'warn');
    }
  }

  // ===================== 작업대 1: 가마솥 로스터 =====================
  function loadRoaster(seedType) {
    if (!state || !state.running || state.paused) return;
    const r = state.roaster;
    if (r.active) {
      setBanner('이미 가마솥에서 깨를 볶고 있어요! 완료하거나 비우기 후 투입하세요.', 'warn');
      Audio.playWarning();
      return;
    }
    const productId = seedType === 'perilla' ? 'perilla_oil' : 'sesame_oil';
    r.active = true;
    r.seedType = seedType;
    r.productId = productId;
    r.temp = 24;
    r.progress = 0;
    r.burn = 0;
    r.qualityAcc = 100;
    r.doneWaitingTransfer = false;
    r.seeds = createSeedParticles(44, seedType);
    r.smoke = [];

    Audio.playSeedDrop();
    updateGaugeZoneVisuals();
    setBanner(`${Data.PRODUCTS[productId].seedName} 투입! 불+젓기를 눌러 황금 온도 구간을 유지하세요.`, '');
    syncStationButtons();
  }

  function clearRoaster() {
    if (!state) return;
    const r = state.roaster;
    r.active = false;
    r.productId = null;
    r.seedType = null;
    r.temp = 18;
    r.progress = 0;
    r.burn = 0;
    r.holding = false;
    r.doneWaitingTransfer = false;
    r.seeds = [];
    r.smoke = [];
    Audio.playClick();
    syncStationButtons();
  }

  function tryTransferRoastToPress() {
    const r = state.roaster;
    const pr = state.press;
    if (!r.doneWaitingTransfer || pr.phase !== 'idle') return false;

    pr.phase = 'pressing';
    pr.productId = r.productId;
    pr.roastQuality = Math.max(40, Math.round(r.qualityAcc));
    pr.pressure = 10;
    pr.progress = 0;
    pr.overPenalty = 0;
    pr.holding = false;
    pr.drops = [];

    r.active = false;
    r.productId = null;
    r.seedType = null;
    r.temp = 20;
    r.progress = 0;
    r.burn = 0;
    r.doneWaitingTransfer = false;
    r.seeds = [];

    updateGaugeZoneVisuals();
    Audio.playStepReady();
    setBanner(`${Data.PRODUCTS[pr.productId].seedName} 황금 볶음 완료! 착유기 압력을 조절해 기름을 짜세요.`, 'good');
    syncStationButtons();
    return true;
  }

  // ===================== 작업대 2: 착유기 & 병 뚜껑 밀봉 =====================
  function sealOilBottle() {
    if (!state || !state.running || state.paused) return;
    const pr = state.press;
    if (pr.phase !== 'sealing') return;

    // 황금 링 구간: 0.40 ~ 0.66 사이일 때 완벽 밀봉!
    const dist = Math.abs(pr.sealRing - 0.52);
    const isPerfectSeal = dist <= 0.16;
    const sealBonus = isPerfectSeal ? 14 : -4;
    const finalScore = Math.max(30, Math.min(100, pr.roastQuality - pr.overPenalty + sealBonus));
    const grade = finalScore >= 86 ? 'S' : finalScore >= 66 ? 'A' : 'B';

    Audio.playCapClick(isPerfectSeal);
    const prod = Data.PRODUCTS[pr.productId];
    addToTray(pr.productId, grade, finalScore);

    spawnFloatText(isPerfectSeal ? `딸깍! 완벽 밀봉 (${grade === 'S' ? '특상' : '상'})` : `딸깍! ${prod.shortName} 병입 완료`, false);
    setBanner(`${prod.name} 병입·밀봉 완료! 선반에서 손님께 전달하세요.`, 'good');

    pr.phase = 'idle';
    pr.productId = null;
    pr.pressure = 0;
    pr.progress = 0;
    pr.holding = false;
    pr.dragStartX = null;

    // 볶음 완료 대기 중인 깨가 있으면 즉시 이동
    if (state.roaster.doneWaitingTransfer) {
      tryTransferRoastToPress();
    }
    syncStationButtons();
  }

  // ===================== 작업대 3: 고춧가루 제분기 =====================
  function loadChili() {
    if (!state || !state.running || state.paused) return;
    const ch = state.chili;
    if (ch.loaded) {
      setBanner('이미 건고추가 들어가 있어요! 빻거나 비우기 후 투입하세요.', 'warn');
      Audio.playWarning();
      return;
    }
    ch.loaded = true;
    ch.fineness = 4;
    ch.overDust = 0;
    ch.particles = [];
    Audio.playSeedDrop();
    setBanner('햇건고추 투입! 분쇄기를 꾹 눌러 김치용·무침용·고운가루 구간에서 멈추세요.', '');
    syncStationButtons();
  }

  function clearChili() {
    if (!state) return;
    const ch = state.chili;
    ch.loaded = false;
    ch.fineness = 0;
    ch.holding = false;
    ch.overDust = 0;
    ch.particles = [];
    Audio.stopGrindLoop();
    Audio.playClick();
    syncStationButtons();
  }

  function getChiliZoneInfo(fineness) {
    if (fineness < 20) return { id: null, label: '통고추 (더 빻으세요)', center: 0, over: false };
    if (fineness < 44) return { id: 'chili_coarse', label: '김치용 (굵게)', center: 32, over: false };
    if (fineness < 68) return { id: 'chili_medium', label: '무침용 (중간)', center: 56, over: false };
    if (fineness <= 90) return { id: 'chili_fine', label: '고운가루 (곱게)', center: 79, over: false };
    return { id: 'chili_fine', label: '과분쇄! (가루 날림)', center: 79, over: true };
  }

  function sealChiliBag() {
    if (!state || !state.running || state.paused) return;
    const ch = state.chili;
    if (!ch.loaded) return;
    const info = getChiliZoneInfo(ch.fineness);
    if (!info.id) {
      Audio.playWarning();
      setBanner('아직 통고추 상태예요! 조금 더 빻은 뒤 봉투에 담아주세요.', 'warn');
      return;
    }

    let grade = 'A';
    let qScore = 82;
    if (info.over) {
      grade = 'B';
      qScore = 52;
    } else {
      const dist = Math.abs(ch.fineness - info.center);
      if (dist <= 7.5) {
        grade = 'S';
        qScore = 96;
      } else {
        grade = 'A';
        qScore = 80;
      }
    }

    ch.loaded = false;
    ch.holding = false;
    ch.fineness = 0;
    ch.particles = [];
    Audio.stopGrindLoop();
    Audio.playBagSeal();

    addToTray(info.id, grade, qScore);
    const prod = Data.PRODUCTS[info.id];
    spawnFloatText(`지익! ${prod.shortName} 포장 (${grade === 'S' ? '특상' : grade === 'A' ? '상' : '보통'})`, info.over);
    setBanner(`${prod.name} 포장 완료! 선반에서 손님께 전달하세요.`, info.over ? 'warn' : 'good');
    syncStationButtons();
  }

  function syncStationButtons() {
    if (!state) return;
    const r = state.roaster;
    const pr = state.press;
    const ch = state.chili;

    els.btnLoadSesame.disabled = r.active;
    els.btnLoadPerilla.disabled = r.active;
    els.btnRoastHold.disabled = !r.active || r.doneWaitingTransfer;
    els.btnRoastClear.disabled = !r.active;

    if (pr.phase === 'sealing') {
      els.btnPressHold.classList.add('btn-seal-hidden');
      els.btnPressHold.disabled = true;
      els.btnCapSeal.classList.remove('btn-seal-hidden');
      els.btnCapSeal.disabled = false;
      els.stationPress.classList.add('station-ready');
    } else {
      els.btnPressHold.classList.remove('btn-seal-hidden');
      els.btnPressHold.disabled = pr.phase !== 'pressing';
      els.btnCapSeal.classList.add('btn-seal-hidden');
      els.btnCapSeal.disabled = true;
      els.stationPress.classList.remove('station-ready');
    }

    els.btnLoadChili.disabled = ch.loaded;
    els.btnChiliHold.disabled = !ch.loaded;
    els.btnChiliClear.disabled = !ch.loaded;
    els.btnChiliSeal.disabled = !ch.loaded || ch.fineness < 20;
  }

  // ===================== 메인 게임 루프 =====================
  function updateHUD() {
    if (!state) return;
    if (state.mode === 'campaign') {
      els.hudModeLabel.textContent = `STAGE ${state.stage.id}`;
      els.hudStageTitle.textContent = state.stage.title;
      els.hudTimeLabel.textContent = '남은 시간';
      const sec = Math.max(0, Math.ceil(state.timeLeft));
      const mm = String(Math.floor(sec / 60)).padStart(2, '0');
      const ss = String(sec % 60).padStart(2, '0');
      els.hudTimeValue.textContent = `${mm}:${ss}`;
      els.hudTimeValue.classList.toggle('hud-danger', sec <= 15);
      els.hudGoalLabel.textContent = '목표 손님';
      els.hudGoalValue.textContent = `${state.servedCount} / ${state.stage.goalServed}`;
    } else {
      els.hudModeLabel.textContent = '무한 모드';
      els.hudStageTitle.textContent = '끝없는 장날';
      els.hudTimeLabel.textContent = '남은 기회';
      els.hudTimeValue.textContent = '♥'.repeat(state.lives) + '♡'.repeat(Math.max(0, 3 - state.lives));
      els.hudTimeValue.classList.toggle('hud-danger', state.lives <= 1);
      els.hudGoalLabel.textContent = '서빙 손님';
      els.hudGoalValue.textContent = `${state.servedCount}명`;
    }

    els.hudScoreValue.textContent = state.score.toLocaleString();
    els.hudComboValue.textContent = `x${state.combo}`;
    els.hudComboBox.classList.toggle('combo-hot', state.combo >= 3);
  }

  function stepSimulation(dt) {
    if (!state || !state.running || state.paused || state.ended) return;

    state.elapsed += dt;
    if (bannerTimer > 0) {
      bannerTimer -= dt;
    }

    // 타이머 (캠페인)
    if (state.mode === 'campaign') {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        finishSession(false, 0);
        return;
      }
    }

    // 손님 입장 스케줄
    state.spawnCooldown -= dt;
    if (state.spawnCooldown <= 0) {
      spawnCustomer();
      const wave = state.mode === 'endless' ? Math.floor(state.servedCount / 4) : 0;
      state.spawnCooldown = state.mode === 'endless'
        ? Math.max(2.0, 4.0 - wave * 0.22)
        : state.stage.spawnDelay;
    }

    // 손님 인내심 감소
    let customerChanged = false;
    for (let i = state.customers.length - 1; i >= 0; i--) {
      const c = state.customers[i];
      c.patience -= dt;
      if (c.patience <= 0) {
        state.customers.splice(i, 1);
        state.missedCount += 1;
        state.combo = 0;
        Audio.playWarning();
        spawnFloatText(`${c.profile.name} 기다리다 이탈!`, true);
        setBanner(`${c.profile.name}이(가) 오래 기다려 돌아갔어요! 콤보 초기화`, 'warn');
        customerChanged = true;

        if (state.mode === 'endless') {
          state.lives -= 1;
          if (state.lives <= 0) {
            finishSession(false, 0);
            return;
          }
        }
      }
    }

    customerRenderAccum += dt;
    if (customerChanged || customerRenderAccum >= 0.2) {
      customerRenderAccum = 0;
      renderCustomers();
    }

    // --- 1) 가마솥 로스터 물리 ---
    const r = state.roaster;
    if (r.active && !r.doneWaitingTransfer) {
      const prod = Data.PRODUCTS[r.productId];
      const bounds = getRoastBounds(r.productId);

      if (r.holding) {
        r.temp = Math.min(100, r.temp + 34 * dt);
        r.sizzleCd -= dt;
        if (r.sizzleCd <= 0) {
          Audio.playRoastSizzle(r.temp / 100);
          r.sizzleCd = 0.14;
        }
      } else {
        r.temp = Math.max(18, r.temp - 21 * dt);
      }

      const inGold = r.temp >= bounds.min && r.temp <= bounds.max;
      const inBurn = r.temp >= bounds.burn;

      if (inGold) {
        const rate = 100 / prod.roastTargetSec;
        r.progress = Math.min(100, r.progress + rate * dt);
        r.qualityAcc = Math.min(100, r.qualityAcc + 3 * dt);
      } else if (r.temp > bounds.min - 14 && !inBurn) {
        r.progress = Math.min(100, r.progress + (100 / (prod.roastTargetSec * 2.6)) * dt);
      } else if (inBurn) {
        r.progress = Math.min(100, r.progress + 18 * dt);
        r.burn = Math.min(100, r.burn + 38 * dt);
        r.qualityAcc = Math.max(30, r.qualityAcc - 26 * dt);
        if (Math.random() < 0.2) {
          r.smoke.push({ x: 110 + Math.random() * 100, y: 80, r: 7 + Math.random() * 6, alpha: 0.75 });
        }
      }

      // 깨 입자 볶기 움직임
      const speedMult = r.holding ? 3.2 : 0.4;
      for (const s of r.seeds) {
        s.x += s.vx * speedMult * dt;
        s.y += s.vy * speedMult * dt;
        s.rot += (r.holding ? 7 : 0.5) * dt;
        if (s.x < 68 || s.x > 252) s.vx *= -1;
        if (s.y < 60 || s.y > 112) s.vy *= -1;
      }

      // 연기 입자 업데이트
      for (let i = r.smoke.length - 1; i >= 0; i--) {
        const sm = r.smoke[i];
        sm.y -= 36 * dt;
        sm.r += 10 * dt;
        sm.alpha -= 0.75 * dt;
        if (sm.alpha <= 0) r.smoke.splice(i, 1);
      }

      if (r.burn >= 100) {
        Audio.playWarning();
        spawnFloatText('앗! 깨가 새까맣게 탔어요!', true);
        setBanner('너무 뜨거워 깨가 탔습니다! 새로 투입해 불을 끊어가며 볶으세요.', 'warn');
        clearRoaster();
      } else if (r.progress >= 100) {
        r.doneWaitingTransfer = true;
        r.holding = false;
        if (!tryTransferRoastToPress()) {
          Audio.playStepReady();
          setBanner('볶음 완료! 착유기가 비면 자동으로 이동합니다.', 'good');
          syncStationButtons();
        }
      }
    }

    // --- 2) 착유기 & 밀봉 물리 ---
    const pr = state.press;
    if (pr.phase === 'pressing') {
      const prod = Data.PRODUCTS[pr.productId];
      const bounds = getPressBounds(pr.productId);

      if (pr.holding) {
        pr.pressure = Math.min(100, pr.pressure + 48 * dt);
      } else {
        pr.pressure = Math.max(0, pr.pressure - 34 * dt);
      }

      const inSweet = pr.pressure >= bounds.min && pr.pressure <= bounds.max;
      const isOver = pr.pressure >= bounds.over;

      Audio.updatePressLoop(pr.holding || pr.pressure > 15, pr.pressure / 100, inSweet);

      if (inSweet) {
        pr.progress = Math.min(100, pr.progress + (100 / prod.pressTargetSec) * dt);
        if (Math.random() < 0.45) {
          pr.drops.push({ x: 160 + (Math.random() - 0.5) * 6, y: 62, vy: 110 + Math.random() * 40 });
        }
      } else if (pr.pressure > 18 && !isOver) {
        pr.progress = Math.min(100, pr.progress + (100 / (prod.pressTargetSec * 3.1)) * dt);
      } else if (isOver) {
        pr.progress = Math.min(100, pr.progress + 18 * dt);
        pr.overPenalty = Math.min(35, pr.overPenalty + 20 * dt);
      }

      for (let i = pr.drops.length - 1; i >= 0; i--) {
        pr.drops[i].y += pr.drops[i].vy * dt;
        if (pr.drops[i].y > 125) pr.drops.splice(i, 1);
      }

      if (pr.progress >= 100) {
        pr.phase = 'sealing';
        pr.holding = false;
        pr.sealRing = 0.95;
        pr.sealDir = -1;
        Audio.stopPressLoop();
        Audio.playStepReady();
        setBanner('기름 추출 완료! 황금 링에 맞춰 뚜껑 밀봉(F 또는 클릭/드래그)하세요!', 'good');
        syncStationButtons();
      }
    } else if (pr.phase === 'sealing') {
      const ringSpeed = state.mode === 'campaign' ? 0.95 + state.stage.id * 0.05 : 1.15;
      pr.sealRing += pr.sealDir * ringSpeed * dt;
      if (pr.sealRing <= 0.18) {
        pr.sealRing = 0.18;
        pr.sealDir = 1;
      } else if (pr.sealRing >= 1.0) {
        pr.sealRing = 1.0;
        pr.sealDir = -1;
      }
    } else {
      Audio.stopPressLoop();
    }

    // --- 3) 고추 제분기 물리 ---
    const ch = state.chili;
    if (ch.loaded) {
      if (ch.holding) {
        const grindSpeed = state.mode === 'campaign' ? 25 + state.stage.id * 0.8 : 29;
        ch.fineness = Math.min(100, ch.fineness + grindSpeed * dt);
        ch.bladeAngle += 18 * dt;
        Audio.updateGrindLoop(true, ch.fineness / 100);

        if (Math.random() < 0.7) {
          const pSize = ch.fineness < 44 ? 4.4 : ch.fineness < 68 ? 3.0 : 1.9;
          ch.particles.push({
            x: 160 + (Math.random() - 0.5) * 34,
            y: 66,
            vx: (Math.random() - 0.5) * 28,
            vy: 80 + Math.random() * 55,
            size: pSize
          });
        }
        if (ch.fineness > 90) {
          ch.overDust = Math.min(1, ch.overDust + 1.8 * dt);
        }
      } else {
        Audio.stopGrindLoop();
      }

      for (let i = ch.particles.length - 1; i >= 0; i--) {
        const pt = ch.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.y > 132) ch.particles.splice(i, 1);
      }

      if (ch.fineness >= 20 && els.btnChiliSeal.disabled) {
        syncStationButtons();
      }
    } else {
      Audio.stopGrindLoop();
    }

    updateHUD();
    updateStationDOM();
    drawAllCanvases();
  }

  function updateStationDOM() {
    const r = state.roaster;
    const pr = state.press;
    const ch = state.chili;

    // 1. Roaster UI
    const tempC = Math.round(25 + r.temp * 2.15);
    els.roastTempText.textContent = `${tempC}°C`;
    els.roastTempNeedle.style.left = `${r.temp}%`;
    els.roastProgText.textContent = `${Math.round(r.progress)}%`;
    els.roastProgFill.style.width = `${r.progress}%`;

    if (!r.active) {
      els.roastStatus.textContent = '대기 중';
      els.roastSeedTag.textContent = '재료 없음';
      els.stationRoaster.classList.remove('station-warn', 'station-ready');
    } else {
      const p = Data.PRODUCTS[r.productId];
      const b = getRoastBounds(r.productId);
      els.roastSeedTag.textContent = p.seedName;
      const isBurn = r.temp >= b.burn;
      const inGold = r.temp >= b.min && r.temp <= b.max;
      els.stationRoaster.classList.toggle('station-warn', isBurn);
      els.stationRoaster.classList.toggle('station-ready', r.doneWaitingTransfer);
      els.roastStatus.textContent = r.doneWaitingTransfer
        ? '착유 대기!'
        : isBurn ? '과열 주의!' : inGold ? '황금 온도!' : '볶는 중';
    }

    // 2. Press UI
    const barVal = Math.round(pr.pressure * 4.5);
    els.pressPsiText.textContent = `${barVal} bar`;
    els.pressNeedle.style.left = `${pr.pressure}%`;
    els.pressProgText.textContent = `${Math.round(pr.progress)}%`;
    els.pressProgFill.style.width = `${pr.progress}%`;

    if (pr.phase === 'idle') {
      els.pressStatus.textContent = '볶은 깨 대기';
      els.pressItemTag.textContent = '비어 있음';
      els.stationPress.classList.remove('station-warn');
    } else if (pr.phase === 'pressing') {
      const p = Data.PRODUCTS[pr.productId];
      const b = getPressBounds(pr.productId);
      els.pressItemTag.textContent = p.shortName + ' 착유 중';
      const isOver = pr.pressure >= b.over;
      const inSweet = pr.pressure >= b.min && pr.pressure <= b.max;
      els.stationPress.classList.toggle('station-warn', isOver);
      els.pressStatus.textContent = isOver ? '과압 주의!' : inSweet ? '쪼르륵 추출!' : '압력 조절';
    } else {
      const p = Data.PRODUCTS[pr.productId];
      els.pressItemTag.textContent = p.shortName + ' 병입 완료';
      els.pressStatus.textContent = '뚜껑 밀봉!';
      els.stationPress.classList.remove('station-warn');
    }

    // 3. Chili UI
    els.chiliNeedle.style.left = `${ch.fineness}%`;
    if (!ch.loaded) {
      els.chiliStatus.textContent = '대기 중';
      els.chiliZoneTag.textContent = '건고추 대기';
      els.chiliLevelText.textContent = '투입 전';
      els.chiliHintText.textContent = '건고추 투입 후 굵기 구간 맞추기';
      els.stationChili.classList.remove('station-warn', 'station-ready');
    } else {
      const info = getChiliZoneInfo(ch.fineness);
      els.chiliZoneTag.textContent = info.label;
      els.chiliLevelText.textContent = info.label;
      els.chiliStatus.textContent = info.over ? '과분쇄!' : info.id ? '밀봉 가능' : '분쇄 중';
      els.chiliHintText.textContent = info.over
        ? '매운 가루 날림! 품질 하락'
        : info.id ? '지금 [봉투 밀봉]을 누르세요!' : '조금 더 빻아주세요';
      els.stationChili.classList.toggle('station-warn', info.over);
      els.stationChili.classList.toggle('station-ready', !!info.id && !info.over);
    }
  }

  // ===================== 3대 작업대 캔버스 그래픽 =====================
  function drawAllCanvases() {
    drawRoasterCanvas();
    drawPressCanvas();
    drawChiliCanvas();
  }

  function drawRoasterCanvas() {
    const canvas = els.canvasRoaster;
    const ctx = canvas.getContext('2d');
    const r = state.roaster;
    ctx.clearRect(0, 0, 320, 148);

    // 주방 배경
    ctx.fillStyle = '#2B221C';
    ctx.fillRect(0, 0, 320, 148);

    // 화덕 불꽃
    if (r.holding && r.active) {
      for (let i = 0; i < 7; i++) {
        const fx = 86 + i * 24;
        const fh = 14 + Math.sin(state.elapsed * 24 + i) * 6;
        ctx.fillStyle = i % 2 === 0 ? '#FF7B1C' : '#FFD046';
        ctx.beginPath();
        ctx.moveTo(fx - 9, 138);
        ctx.quadraticCurveTo(fx, 138 - fh * 1.5, fx + 9, 138);
        ctx.fill();
      }
    }

    // 무쇠 가마솥
    ctx.fillStyle = '#47403B';
    ctx.beginPath();
    ctx.ellipse(160, 88, 112, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#6E645D';
    ctx.stroke();

    ctx.fillStyle = '#332D29';
    ctx.beginPath();
    ctx.ellipse(160, 86, 98, 33, 0, 0, Math.PI * 2);
    ctx.fill();

    // 깨 입자
    if (r.active) {
      const roastRatio = Math.min(1, r.progress / 100);
      const burnRatio = Math.min(1, r.burn / 100);
      let seedColor = r.seedType === 'perilla' ? '#8C7B52' : '#EADBB7';
      if (burnRatio > 0.35) {
        seedColor = '#2A211C';
      } else if (roastRatio > 0.55) {
        seedColor = r.seedType === 'perilla' ? '#6B5A28' : '#C98A2B';
      } else if (roastRatio > 0.25) {
        seedColor = r.seedType === 'perilla' ? '#7E6D3B' : '#DBB262';
      }

      ctx.fillStyle = seedColor;
      for (const s of r.seeds) {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, s.size, s.size * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 나무 주걱
      const stirOffset = r.holding ? Math.sin(state.elapsed * 16) * 28 : 0;
      ctx.save();
      ctx.translate(160 + stirOffset, 74);
      ctx.rotate(r.holding ? Math.sin(state.elapsed * 16) * 0.22 : -0.25);
      ctx.fillStyle = '#B87A42';
      ctx.fillRect(-5, -56, 10, 56);
      ctx.beginPath();
      ctx.roundRect(-14, -4, 28, 18, 6);
      ctx.fill();
      ctx.restore();

      // 고소한 김 / 탄 연기
      if (r.temp > 48 && r.burn < 25) {
        ctx.strokeStyle = 'rgba(255, 240, 200, 0.35)';
        ctx.lineWidth = 2.5;
        for (let i = 0; i < 3; i++) {
          const sx = 122 + i * 38;
          const wave = Math.sin(state.elapsed * 5 + i * 2) * 8;
          ctx.beginPath();
          ctx.moveTo(sx, 54);
          ctx.quadraticCurveTo(sx + wave, 34, sx - wave * 0.6, 16);
          ctx.stroke();
        }
      }
      for (const sm of r.smoke) {
        ctx.fillStyle = `rgba(38, 32, 30, ${sm.alpha})`;
        ctx.beginPath();
        ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawPressCanvas() {
    const canvas = els.canvasPress;
    const ctx = canvas.getContext('2d');
    const pr = state.press;
    ctx.clearRect(0, 0, 320, 148);

    ctx.fillStyle = '#26221F';
    ctx.fillRect(0, 0, 320, 148);

    // 착유기 프레임 기둥
    ctx.fillStyle = '#57504A';
    ctx.fillRect(72, 10, 14, 130);
    ctx.fillRect(234, 10, 14, 130);
    ctx.fillRect(66, 8, 188, 14);

    // 유압 피스톤
    const pistonY = pr.phase === 'pressing' ? 22 + (pr.pressure / 100) * 28 : 22;
    ctx.fillStyle = '#C8922E';
    ctx.fillRect(148, 22, 24, pistonY - 6);
    ctx.fillStyle = '#736A63';
    ctx.fillRect(108, pistonY, 104, 18);

    // 착유 실린더 & 노즐
    ctx.fillStyle = '#3F3A36';
    ctx.fillRect(114, 52, 92, 14);
    ctx.fillStyle = '#9C9288';
    ctx.fillRect(154, 66, 12, 10);

    const oilColor = pr.productId === 'perilla_oil' ? '#9B8924' : '#E39A1E';

    // 기름 줄기 & 방울
    if (pr.phase === 'pressing' && pr.pressure > 20) {
      ctx.fillStyle = oilColor;
      ctx.fillRect(158, 76, 4, 48);
      for (const d of pr.drops) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 유리병
    const bx = 136;
    const by = 84;
    const bw = 48;
    const bh = 54;
    ctx.fillStyle = 'rgba(255, 250, 238, 0.14)';
    ctx.strokeStyle = '#E5D5BA';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 8);
    ctx.fill();
    ctx.stroke();

    // 병 목
    ctx.fillRect(150, 74, 20, 10);
    ctx.strokeRect(150, 74, 20, 10);

    // 채워진 기름 높이
    if (pr.phase !== 'idle') {
      const fillRatio = pr.phase === 'sealing' ? 1 : pr.progress / 100;
      const fh = Math.max(2, (bh - 6) * fillRatio);
      ctx.fillStyle = oilColor;
      ctx.beginPath();
      ctx.roundRect(bx + 3, by + bh - 3 - fh, bw - 6, fh, 5);
      ctx.fill();
    }

    // 밀봉 단계: 황금 타이밍 링!
    if (pr.phase === 'sealing') {
      const cx = 160;
      const cy = 74;
      // 목표 황금 원 (반지름 26)
      ctx.strokeStyle = '#F4B942';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, 26, 0, Math.PI * 2);
      ctx.stroke();

      // 수축하는 링
      const rNow = 10 + pr.sealRing * 32;
      const inSweet = Math.abs(pr.sealRing - 0.52) <= 0.16;
      ctx.strokeStyle = inSweet ? '#4AD083' : '#FFFDF7';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy, rNow, 0, Math.PI * 2);
      ctx.stroke();

      // 뚜껑
      ctx.fillStyle = pr.productId === 'perilla_oil' ? '#2E6B47' : '#C4322B';
      ctx.beginPath();
      ctx.roundRect(147, 64, 26, 12, 3);
      ctx.fill();
      ctx.strokeStyle = '#FFF';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function drawChiliCanvas() {
    const canvas = els.canvasChili;
    const ctx = canvas.getContext('2d');
    const ch = state.chili;
    ctx.clearRect(0, 0, 320, 148);

    ctx.fillStyle = '#2A1D1B';
    ctx.fillRect(0, 0, 320, 148);

    // 제분기 상단 호퍼
    ctx.fillStyle = '#736A65';
    ctx.beginPath();
    ctx.moveTo(106, 12);
    ctx.lineTo(214, 12);
    ctx.lineTo(186, 56);
    ctx.lineTo(134, 56);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#A89F98';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 호퍼 안 건고추
    if (ch.loaded) {
      ctx.fillStyle = '#C92A2A';
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.translate(132 + i * 14, 26 + (i % 2) * 8);
        ctx.rotate((i - 2) * 0.35 + (ch.holding ? Math.sin(state.elapsed * 20 + i) * 0.25 : 0));
        ctx.beginPath();
        ctx.ellipse(0, 0, 11, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 회전 분쇄 날개
    ctx.save();
    ctx.translate(160, 62);
    ctx.rotate(ch.bladeAngle);
    ctx.fillStyle = '#D9D2CB';
    ctx.fillRect(-20, -3, 40, 6);
    ctx.fillRect(-3, -20, 6, 40);
    ctx.restore();

    // 떨어지는 고춧가루 입자
    ctx.fillStyle = ch.fineness > 70 ? '#E63B32' : '#C92A2A';
    for (const pt of ch.particles) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // 하단 고춧가루 봉투
    ctx.fillStyle = '#F7EFE2';
    ctx.strokeStyle = '#5C3A21';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(114, 86, 92, 54, 7);
    ctx.fill();
    ctx.stroke();

    // 봉투에 쌓이는 고춧가루
    if (ch.loaded) {
      const h = 10 + (ch.fineness / 100) * 34;
      ctx.fillStyle = ch.fineness > 90 ? '#7D1313' : ch.fineness >= 70 ? '#D42E2E' : '#C4322B';
      ctx.beginPath();
      ctx.roundRect(118, 136 - h, 84, h, 4);
      ctx.fill();

      // 과분쇄 매운 가루 날림 연기
      if (ch.fineness > 90) {
        ctx.fillStyle = `rgba(220, 50, 40, ${0.28 + Math.sin(state.elapsed * 12) * 0.1})`;
        ctx.beginPath();
        ctx.arc(160, 78, 42, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // ===================== 시작 / 종료 / 일시정지 =====================
  function startGame(mode, stageId) {
    Audio.init();
    Audio.stopPressLoop();
    Audio.stopGrindLoop();

    state = createSessionState(mode, stageId);
    showScreen('game');
    els.modalResult.classList.add('hidden');
    els.modalPause.classList.add('hidden');

    updateGaugeZoneVisuals();
    syncStationButtons();
    updateHUD();
    renderTray();
    spawnCustomer();
    setBanner(state.stage.tip, '');

    if (rafId) cancelAnimationFrame(rafId);
    if (fallbackTimerId) clearInterval(fallbackTimerId);
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
    fallbackTimerId = setInterval(() => {
      const now = performance.now();
      if (now - lastTs >= 40) {
        tickFrame(now);
      }
    }, 33);
  }

  function tickFrame(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    if (state && state.running && !state.paused && !state.ended) {
      stepSimulation(dt);
    } else if (state && !state.ended) {
      drawAllCanvases();
    }
  }

  function loop(ts) {
    tickFrame(ts);
    rafId = requestAnimationFrame(loop);
  }

  function finishSession(cleared, timeBonus) {
    if (!state || state.ended) return;
    state.ended = true;
    state.running = false;
    Audio.stopPressLoop();
    Audio.stopGrindLoop();

    let starsEarned = 0;
    if (state.mode === 'campaign') {
      if (cleared) {
        starsEarned = 1;
        if (state.score >= state.stage.stars[1]) starsEarned = 2;
        if (state.score >= state.stage.stars[2]) starsEarned = 3;

        const prev = save.stages[state.stage.id] || { stars: 0, bestScore: 0, cleared: false };
        save.stages[state.stage.id] = {
          stars: Math.max(prev.stars || 0, starsEarned),
          bestScore: Math.max(prev.bestScore || 0, state.score),
          cleared: true
        };
        if (state.stage.id < 10 && save.unlockedStage <= state.stage.id) {
          save.unlockedStage = state.stage.id + 1;
        }
        Audio.playStageClear();
      } else {
        Audio.playWarning();
      }
    } else {
      // 무한 모드 기록 저장
      save.endless.bestScore = Math.max(save.endless.bestScore || 0, state.score);
      save.endless.maxStreak = Math.max(save.endless.maxStreak || 0, state.maxCombo);
      save.endless.bestServed = Math.max(save.endless.bestServed || 0, state.servedCount);
      Audio.playStageClear();
    }

    persistSave();
    showResultModal(cleared, starsEarned, timeBonus);
  }

  function showResultModal(cleared, starsEarned, timeBonus) {
    const isCampaign = state.mode === 'campaign';
    if (isCampaign) {
      els.resultBadge.textContent = `STAGE ${state.stage.id} · ${state.stage.title}`;
      els.resultTitle.textContent = cleared ? '영업 대성공!' : '영업 시간 종료!';
      els.resultStars.textContent = cleared ? ('★'.repeat(starsEarned) + '☆'.repeat(3 - starsEarned)) : '☆☆☆';
      els.resultDesc.textContent = cleared
        ? (state.stage.id === 10
          ? '전설의 방앗간 명인전까지 완벽하게 클리어했습니다! 명인 인증서를 받아가세요.'
          : `다음 스테이지(Stage ${state.stage.id + 1})가 열렸습니다!`)
        : `목표 손님 ${state.stage.goalServed}명 중 ${state.servedCount}명을 대접했습니다. 다시 도전해 보세요!`;

      const hasNext = cleared && state.stage.id < 10;
      els.btnResultNext.style.display = hasNext ? 'inline-flex' : 'none';
    } else {
      els.resultBadge.textContent = '무한 모드 · 끝없는 장날';
      els.resultTitle.textContent = '오늘 장사 마감!';
      els.resultStars.textContent = `최고 ${save.endless.bestScore.toLocaleString()}점`;
      els.resultDesc.textContent = '기록이 브라우저에 자동 저장되었습니다. 명인 인증서로 자랑해 보세요!';
      els.btnResultNext.style.display = 'none';
    }

    const rows = [
      { label: '최종 점수', val: `${state.score.toLocaleString()}점` },
      { label: '서빙한 손님', val: `${state.servedCount}명` },
      { label: '최대 연속 콤보', val: `${state.maxCombo}연속` },
      { label: '특상(S급) 제작', val: `${state.perfectMade}개` }
    ];
    if (isCampaign && cleared && timeBonus > 0) {
      rows[0].val = `${state.score.toLocaleString()}점 (시간 +${timeBonus})`;
    }

    els.resultGrid.innerHTML = rows.map((r) => `
      <div class="result-stat">
        <span>${r.label}</span>
        <strong>${r.val}</strong>
      </div>
    `).join('');

    els.modalResult.classList.remove('hidden');
  }

  function togglePause(forcePause) {
    if (!state || state.ended) return;
    state.paused = typeof forcePause === 'boolean' ? forcePause : !state.paused;
    if (state.paused) {
      Audio.stopPressLoop();
      Audio.stopGrindLoop();
      els.pauseTip.textContent = state.stage.tip;
      els.modalPause.classList.remove('hidden');
    } else {
      els.modalPause.classList.add('hidden');
      lastTs = performance.now();
    }
  }

  function toggleMute() {
    const next = !Audio.isMuted();
    Audio.setMuted(next);
    save.settings.muted = next;
    persistSave();
    updateMuteButtons();
    if (!next) Audio.playClick();
  }

  // ===================== 명인 인증서 모달 =====================
  function openCertModal() {
    Audio.playClick();
    els.inputPlayerName.value = save.settings.playerName || '방앗간 사장님';
    els.certDownloadStatus.textContent = '';
    refreshCertPreview();
    els.modalCert.classList.remove('hidden');
  }

  function refreshCertPreview() {
    const name = els.inputPlayerName.value.trim() || '방앗간 사장님';
    save.settings.playerName = name;
    persistSave();
    const canvas = Cert.renderCertificateCanvas(save, name);
    els.certPreviewImg.src = canvas.toDataURL('image/png');
  }

  // ===================== 포인터 홀드 & 드래그 바인딩 =====================
  function bindHoldButton(btn, onStart, onEnd) {
    const start = (e) => {
      e.preventDefault();
      if (btn.disabled) return;
      Audio.init();
      btn.classList.add('is-holding');
      onStart();
    };
    const end = (e) => {
      if (e) e.preventDefault();
      btn.classList.remove('is-holding');
      onEnd();
    };

    btn.addEventListener('pointerdown', start);
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointerleave', end);
    btn.addEventListener('pointercancel', end);
  }

  function bindEvents() {
    // 홈 / 내비게이션
    $('btn-open-campaign').addEventListener('click', () => { Audio.playClick(); showScreen('stages'); });
    $('btn-start-endless').addEventListener('click', () => { Audio.playClick(); startGame('endless', 0); });
    $('btn-open-cert').addEventListener('click', openCertModal);
    $('btn-stages-cert').addEventListener('click', openCertModal);
    $('btn-open-guide').addEventListener('click', () => { Audio.playClick(); els.modalGuide.classList.remove('hidden'); });
    $('btn-guide-close').addEventListener('click', () => { Audio.playClick(); els.modalGuide.classList.add('hidden'); });
    $('btn-stages-back').addEventListener('click', () => { Audio.playClick(); showScreen('home'); });

    els.btnHomeMute.addEventListener('click', toggleMute);
    els.btnGameMute.addEventListener('click', toggleMute);
    $('btn-pause').addEventListener('click', () => { Audio.playClick(); togglePause(true); });
    $('btn-quick-retry').addEventListener('click', () => {
      Audio.playClick();
      if (state) startGame(state.mode, state.stage.id);
    });

    // 일시정지 모달
    $('btn-pause-resume').addEventListener('click', () => { Audio.playClick(); togglePause(false); });
    $('btn-pause-retry').addEventListener('click', () => {
      Audio.playClick();
      if (state) startGame(state.mode, state.stage.id);
    });
    $('btn-pause-stages').addEventListener('click', () => {
      Audio.playClick();
      els.modalPause.classList.add('hidden');
      if (state) state.running = false;
      showScreen('stages');
    });
    $('btn-pause-home').addEventListener('click', () => {
      Audio.playClick();
      els.modalPause.classList.add('hidden');
      if (state) state.running = false;
      showScreen('home');
    });

    // 결과 모달
    els.btnResultNext.addEventListener('click', () => {
      Audio.playClick();
      if (state && state.mode === 'campaign' && state.stage.id < 10) {
        startGame('campaign', state.stage.id + 1);
      }
    });
    els.btnResultRetry.addEventListener('click', () => {
      Audio.playClick();
      if (state) startGame(state.mode, state.stage.id);
    });
    els.btnResultCert.addEventListener('click', () => {
      els.modalResult.classList.add('hidden');
      openCertModal();
    });
    els.btnResultLobby.addEventListener('click', () => {
      Audio.playClick();
      els.modalResult.classList.add('hidden');
      showScreen('home');
    });

    // 인증서 모달
    $('btn-refresh-cert').addEventListener('click', () => { Audio.playClick(); refreshCertPreview(); });
    els.inputPlayerName.addEventListener('change', refreshCertPreview);
    $('btn-download-cert').addEventListener('click', async () => {
      Audio.playClick();
      refreshCertPreview();
      const name = els.inputPlayerName.value.trim() || '방앗간 사장님';
      const info = await Cert.downloadCertificatePng(save, name);
      els.certDownloadStatus.textContent = `저장 완료! (${info.filename} · ${info.width}×${info.height} PNG)`;
    });
    $('btn-cert-close').addEventListener('click', () => { Audio.playClick(); els.modalCert.classList.add('hidden'); });

    // 작업대 1: 로스터
    els.btnLoadSesame.addEventListener('click', () => loadRoaster('sesame'));
    els.btnLoadPerilla.addEventListener('click', () => loadRoaster('perilla'));
    els.btnRoastClear.addEventListener('click', clearRoaster);
    bindHoldButton(
      els.btnRoastHold,
      () => { if (state && state.roaster.active) state.roaster.holding = true; },
      () => { if (state) state.roaster.holding = false; }
    );

    // 작업대 2: 착유 & 밀봉 (클릭 + 드래그 밀봉 지원)
    bindHoldButton(
      els.btnPressHold,
      () => { if (state && state.press.phase === 'pressing') state.press.holding = true; },
      () => { if (state) state.press.holding = false; }
    );

    els.btnCapSeal.addEventListener('click', sealOilBottle);
    els.canvasPress.addEventListener('pointerdown', (e) => {
      if (!state || state.press.phase !== 'sealing') return;
      state.press.dragStartX = e.clientX;
    });
    els.canvasPress.addEventListener('pointermove', (e) => {
      if (!state || state.press.phase !== 'sealing' || state.press.dragStartX === null) return;
      if (Math.abs(e.clientX - state.press.dragStartX) >= 24) {
        state.press.dragStartX = null;
        sealOilBottle();
      }
    });
    els.canvasPress.addEventListener('pointerup', () => {
      if (!state || state.press.phase !== 'sealing') return;
      if (state.press.dragStartX !== null) {
        state.press.dragStartX = null;
        sealOilBottle();
      }
    });

    // 작업대 3: 고추 제분기
    els.btnLoadChili.addEventListener('click', loadChili);
    els.btnChiliClear.addEventListener('click', clearChili);
    els.btnChiliSeal.addEventListener('click', sealChiliBag);
    bindHoldButton(
      els.btnChiliHold,
      () => { if (state && state.chili.loaded) state.chili.holding = true; },
      () => { if (state) state.chili.holding = false; }
    );

    // 키보드 단축키 (PC 쾌적 조작)
    window.addEventListener('keydown', (e) => {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      if (!screens.game.classList.contains('screen-active')) return;
      if (!state || state.ended) return;

      const code = e.code;
      if (code === 'KeyP' || code === 'Escape') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (code === 'KeyM') {
        e.preventDefault();
        toggleMute();
        return;
      }
      if (state.paused) return;

      if (code === 'Digit1') { loadRoaster('sesame'); }
      else if (code === 'Digit2') { loadRoaster('perilla'); }
      else if (code === 'Digit3') { loadChili(); }
      else if (code === 'Space') {
        e.preventDefault();
        if (state.roaster.active && !state.roaster.doneWaitingTransfer) {
          state.roaster.holding = true;
          els.btnRoastHold.classList.add('is-holding');
        }
      } else if (code === 'KeyE') {
        if (state.press.phase === 'pressing') {
          state.press.holding = true;
          els.btnPressHold.classList.add('is-holding');
        }
      } else if (code === 'KeyF') {
        if (state.press.phase === 'sealing') sealOilBottle();
      } else if (code === 'KeyR') {
        if (state.chili.loaded) {
          state.chili.holding = true;
          els.btnChiliHold.classList.add('is-holding');
        }
      } else if (code === 'KeyG') {
        if (state.chili.loaded && state.chili.fineness >= 20) sealChiliBag();
      } else if (code === 'Enter') {
        e.preventDefault();
        tryServeFirstMatching();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (!state) return;
      if (e.code === 'Space') {
        state.roaster.holding = false;
        els.btnRoastHold.classList.remove('is-holding');
      } else if (e.code === 'KeyE') {
        state.press.holding = false;
        els.btnPressHold.classList.remove('is-holding');
      } else if (e.code === 'KeyR') {
        state.chili.holding = false;
        els.btnChiliHold.classList.remove('is-holding');
      }
    });

    window.addEventListener('blur', () => {
      if (!state) return;
      state.roaster.holding = false;
      state.press.holding = false;
      state.chili.holding = false;
      Audio.stopPressLoop();
      Audio.stopGrindLoop();
    });
  }

  // ===================== 초기화 =====================
  bindEvents();
  updateHomeUI();

  // 디버그/검증용 안전 인터페이스 (읽기 위주)
  global.GrainMillGame = {
    getSave: () => JSON.parse(JSON.stringify(save)),
    getState: () => state
  };
})(window);
