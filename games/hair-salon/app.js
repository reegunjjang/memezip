// Main Game Controller, Auto-Save (localStorage), Campaign & Free Salon Flow
(function () {
  const STORAGE_KEY = 'dongne_hair_salon_save_v1';

  const DEFAULT_SAVE = {
    unlockedStage: 1,
    stageStars: {},      // { "1": 3, "2": 2, ... }
    stageBestScore: {},  // { "1": 96, ... }
    bestFreeStreak: 0,
    bestFreeRevenue: 0,
    totalServed: 0,
    designerName: '동네 금손 원장',
    muted: false,
    showGuide: true
  };

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SAVE, stageStars: {}, stageBestScore: {} };
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_SAVE,
        ...parsed,
        stageStars: { ...(parsed.stageStars || {}) },
        stageBestScore: { ...(parsed.stageBestScore || {}) }
      };
    } catch (_) {
      return { ...DEFAULT_SAVE, stageStars: {}, stageBestScore: {} };
    }
  }

  function persistSave(save) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (_) {}
  }

  // DOM Elements
  const el = {
    canvas: document.getElementById('salonCanvas'),
    btnModeCampaign: document.getElementById('btnModeCampaign'),
    btnModeFree: document.getElementById('btnModeFree'),
    btnStageMap: document.getElementById('btnStageMap'),
    headerStars: document.getElementById('headerStars'),
    btnOpenLicense: document.getElementById('btnOpenLicense'),
    btnGuideToggle: document.getElementById('btnGuideToggle'),
    btnSoundToggle: document.getElementById('btnSoundToggle'),

    stageBadge: document.getElementById('stageBadge'),
    customerTag: document.getElementById('customerTag'),
    stageTitle: document.getElementById('stageTitle'),
    customerQuote: document.getElementById('customerQuote'),
    freeStats: document.getElementById('freeStats'),
    freeStreak: document.getElementById('freeStreak'),
    freeRevenue: document.getElementById('freeRevenue'),
    freeBestStreak: document.getElementById('freeBestStreak'),
    overcutPill: document.getElementById('overcutPill'),
    reqList: document.getElementById('reqList'),
    salonTip: document.getElementById('salonTip'),

    speechOverlay: document.getElementById('speechOverlay'),
    warningBanner: document.getElementById('warningBanner'),
    cutHud: document.getElementById('cutHud'),

    toolGrid: document.getElementById('toolGrid'),
    dyePalette: document.getElementById('dyePalette'),

    btnRetryDesktop: document.getElementById('btnRetryDesktop'),
    btnFinishDesktop: document.getElementById('btnFinishDesktop'),
    btnRetryMobile: document.getElementById('btnRetryMobile'),
    btnFinishMobile: document.getElementById('btnFinishMobile'),

    welcomeModal: document.getElementById('welcomeModal'),
    btnStartCampaign: document.getElementById('btnStartCampaign'),
    btnStartFree: document.getElementById('btnStartFree'),

    resultModal: document.getElementById('resultModal'),
    resultStars: document.getElementById('resultStars'),
    resultStamp: document.getElementById('resultStamp'),
    resultHeadline: document.getElementById('resultHeadline'),
    resultScore: document.getElementById('resultScore'),
    resultVerdict: document.getElementById('resultVerdict'),
    resultReview: document.getElementById('resultReview'),
    resultBreakdown: document.getElementById('resultBreakdown'),
    btnResultRetry: document.getElementById('btnResultRetry'),
    btnResultLicense: document.getElementById('btnResultLicense'),
    btnResultNext: document.getElementById('btnResultNext'),

    stageModal: document.getElementById('stageModal'),
    btnCloseStageModal: document.getElementById('btnCloseStageModal'),
    stageGrid: document.getElementById('stageGrid'),

    licenseModal: document.getElementById('licenseModal'),
    btnCloseLicenseModal: document.getElementById('btnCloseLicenseModal'),
    designerNameInput: document.getElementById('designerNameInput'),
    btnRefreshLicense: document.getElementById('btnRefreshLicense'),
    btnDownloadLicense: document.getElementById('btnDownloadLicense'),
    licensePreviewCanvas: document.getElementById('licensePreviewCanvas'),
    downloadStatus: document.getElementById('downloadStatus')
  };

  let save = loadSave();
  let mode = 'campaign'; // 'campaign' | 'free'
  let currentStageId = Math.min(save.unlockedStage || 1, 10);
  let currentStage = null;
  let freeGuestIndex = 1;
  let freeStreak = 0;
  let freeRevenue = 0;
  let speechTimeout = null;
  let latestPortrait = null;

  // Apply initial audio & guide state
  window.SalonAudio.setMuted(save.muted);
  el.btnSoundToggle.setAttribute('aria-pressed', String(!save.muted));
  el.btnSoundToggle.textContent = save.muted ? '🔇' : '🔊';
  el.btnGuideToggle.setAttribute('aria-pressed', String(save.showGuide));

  const engine = new window.HairEngine(el.canvas, {
    onEvaluate: (evalRes) => renderChecklist(evalRes),
    onSpeech: (text, tone) => showSpeech(text, tone),
    onHudUpdate: (text) => {
      el.cutHud.textContent = text;
    },
    onQuirkChange: (phase, text) => {
      if (phase === 'idle') {
        el.warningBanner.classList.add('hidden');
      } else {
        el.warningBanner.textContent = text;
        el.warningBanner.classList.remove('hidden');
      }
    }
  });
  engine.setShowGuide(save.showGuide);

  function getTotalStars() {
    return Object.values(save.stageStars).reduce((a, b) => a + Number(b || 0), 0);
  }

  function getClearedCount() {
    return Object.values(save.stageStars).filter((s) => Number(s) >= 1).length;
  }

  function getBestScore() {
    const vals = Object.values(save.stageBestScore).map(Number);
    return vals.length ? Math.max(...vals) : 0;
  }

  function updateHeaderStats() {
    el.headerStars.textContent = `${getTotalStars()}/30`;
    el.freeStreak.textContent = `${freeStreak}명`;
    el.freeRevenue.textContent = `${freeRevenue.toLocaleString()}원`;
    el.freeBestStreak.textContent = `${save.bestFreeStreak || 0}명`;
  }

  function showSpeech(text, tone = '') {
    clearTimeout(speechTimeout);
    el.speechOverlay.innerHTML = '';
    const pill = document.createElement('div');
    pill.className = `speech-pill ${tone}`;
    pill.textContent = text;
    el.speechOverlay.appendChild(pill);
    speechTimeout = setTimeout(() => {
      el.speechOverlay.innerHTML = '';
    }, 2400);
  }

  function selectTool(toolName) {
    engine.setTool(toolName);
    el.toolGrid.querySelectorAll('.tool-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tool === toolName);
    });
    el.dyePalette.classList.toggle('hidden', toolName !== 'dye');
    window.SalonAudio.playClick();
  }

  function selectDyeColor(hex) {
    engine.setDyeColor(hex);
    el.dyePalette.querySelectorAll('.swatch-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.color.toLowerCase() === hex.toLowerCase());
    });
  }

  function startStage(stageObj) {
    currentStage = stageObj;
    el.resultModal.classList.add('hidden');
    el.stageModal.classList.add('hidden');

    if (mode === 'campaign') {
      el.stageBadge.textContent = `STAGE ${stageObj.id} / 10`;
      el.freeStats.classList.add('hidden');
    } else {
      el.stageBadge.textContent = `자유 영업 · #${stageObj.guestIndex}`;
      el.freeStats.classList.remove('hidden');
    }

    el.customerTag.textContent = stageObj.customerName;
    el.stageTitle.textContent = stageObj.title;
    el.customerQuote.textContent = stageObj.quote;
    el.salonTip.textContent = stageObj.tip;

    // Highlight recommended tools for this customer
    const rec = stageObj.recommendedTools || ['scissors'];
    el.toolGrid.querySelectorAll('.tool-btn').forEach((btn) => {
      btn.classList.toggle('recommended', rec.includes(btn.dataset.tool));
    });
    selectTool(rec[0] || 'scissors');
    if (stageObj.recommendedDye) {
      selectDyeColor(stageObj.recommendedDye);
    }

    engine.loadStage(stageObj);
    updateHeaderStats();
    showSpeech('원장님 잘 부탁드려요~', '');
  }

  function loadCampaignStage(id) {
    mode = 'campaign';
    currentStageId = id;
    el.btnModeCampaign.classList.add('active');
    el.btnModeCampaign.setAttribute('aria-selected', 'true');
    el.btnModeFree.classList.remove('active');
    el.btnModeFree.setAttribute('aria-selected', 'false');

    const st = window.SalonStages.CAMPAIGN_STAGES.find((s) => s.id === id) || window.SalonStages.CAMPAIGN_STAGES[0];
    startStage(st);
  }

  function startFreeMode(resetRun = false) {
    mode = 'free';
    el.btnModeFree.classList.add('active');
    el.btnModeFree.setAttribute('aria-selected', 'true');
    el.btnModeCampaign.classList.remove('active');
    el.btnModeCampaign.setAttribute('aria-selected', 'false');

    if (resetRun) {
      freeGuestIndex = 1;
      freeStreak = 0;
      freeRevenue = 0;
    }
    const st = window.SalonStages.generateFreeStage(freeGuestIndex);
    startStage(st);
  }

  function renderChecklist(evalRes) {
    el.overcutPill.textContent = `과컷 ${evalRes.overcutCount}회`;
    el.overcutPill.classList.toggle('danger', evalRes.overcutCount > 0);

    el.reqList.innerHTML = '';
    for (const c of evalRes.checks) {
      const li = document.createElement('li');
      li.className = `req-item ${c.status}`;
      li.innerHTML = `
        <div class="req-top">
          <span>${c.status === 'ok' ? '✓ ' : c.status === 'warn' ? '⚠ ' : ''}${c.label}</span>
          <span class="req-pct">${c.pct}%</span>
        </div>
        <div class="req-bar">
          <div class="req-fill" style="width:${c.pct}%"></div>
        </div>
      `;
      el.reqList.appendChild(li);
    }
  }

  function finishCut() {
    window.SalonAudio.stopLoop();
    const res = engine.evaluate();
    latestPortrait = engine.capturePortraitSnapshot();
    window.SalonAudio.playResult(res.stars);

    // Update Save Data
    save.totalServed = (save.totalServed || 0) + 1;
    if (mode === 'campaign') {
      const key = String(currentStage.id);
      const prevStars = Number(save.stageStars[key] || 0);
      const prevBest = Number(save.stageBestScore[key] || 0);
      if (res.stars > prevStars) save.stageStars[key] = res.stars;
      if (res.score > prevBest) save.stageBestScore[key] = res.score;
      if (res.stars >= 1 && currentStage.id >= save.unlockedStage && currentStage.id < 10) {
        save.unlockedStage = currentStage.id + 1;
      }
    } else {
      if (res.stars >= 1) {
        freeStreak += 1;
        const tipBonus = res.stars === 3 ? 10000 : res.stars === 2 ? 4000 : 0;
        freeRevenue += (currentStage.fee || 20000) + tipBonus;
        if (freeStreak > (save.bestFreeStreak || 0)) save.bestFreeStreak = freeStreak;
        if (freeRevenue > (save.bestFreeRevenue || 0)) save.bestFreeRevenue = freeRevenue;
      } else {
        freeStreak = 0;
      }
    }
    persistSave(save);
    updateHeaderStats();

    // Populate Result Modal
    const starText = '★'.repeat(res.stars) + '☆'.repeat(3 - res.stars);
    el.resultStars.textContent = starText;
    el.resultScore.textContent = `${res.score}점`;

    if (res.stars === 3) {
      el.resultStamp.textContent = '금손 원장 인증';
      el.resultStamp.className = 'result-stamp good';
      el.resultHeadline.textContent = mode === 'campaign' && currentStage.id === 10
        ? '전설의 동네 미용실 완주!'
        : '완벽한 금손 시술!';
      el.resultVerdict.textContent = '3성 완벽 클리어';
      el.resultReview.textContent = '"세상에 원장님... 진짜 주문한 그대로 해주셨어요! 평생 단골 예약하고 별점 5개 남깁니다!"';
    } else if (res.stars === 2) {
      el.resultStamp.textContent = '단골 인정';
      el.resultStamp.className = 'result-stamp good';
      el.resultHeadline.textContent = '깔끔하게 성공!';
      el.resultVerdict.textContent = '2성 클리어';
      el.resultReview.textContent = '"오~ 거울 보니까 꽤 마음에 들어요! 다음엔 딱 0.2cm만 더 아껴주세요 원장님!"';
    } else if (res.stars === 1) {
      el.resultStamp.textContent = '아슬아슬 통과';
      el.resultStamp.className = 'result-stamp';
      el.resultHeadline.textContent = '간신히 손님 만족!';
      el.resultVerdict.textContent = '1성 클리어 (다음 해금)';
      el.resultReview.textContent = '"음... 살짝 예상보다 짧아진 것 같기도 하지만... 뭐 이 정도면 모자 안 써도 되겠어요!"';
    } else {
      el.resultStamp.textContent = '모자 필수 엔딩';
      el.resultStamp.className = 'result-stamp';
      el.resultHeadline.textContent = res.fatalOvercut ? '처피뱅 대참사 발생!' : '아쉽지만 재시술 필요!';
      el.resultVerdict.textContent = '0성 실패 (55점 이상 클리어)';
      el.resultReview.textContent = res.fatalOvercut
        ? '"원장님... 앞머리 1cm만 잘라달랬더니 눈썹이 완전 독립했어요... 모자 좀 빌려주세요..."'
        : '"원장님 아직 손님 주문이 덜 끝난 것 같아요! 다시 한 번만 예쁘게 다듬어주세요!"';
    }

    el.resultBreakdown.innerHTML = '';
    res.checks.forEach((c) => {
      const row = document.createElement('div');
      row.className = 'breakdown-row';
      row.innerHTML = `<span>${c.label}</span><strong>${c.pct}%</strong>`;
      el.resultBreakdown.appendChild(row);
    });
    const overRow = document.createElement('div');
    overRow.className = 'breakdown-row';
    overRow.innerHTML = `<span>과컷 횟수</span><strong>${res.overcutCount}회</strong>`;
    el.resultBreakdown.appendChild(overRow);

    // Next button label & behavior
    if (mode === 'campaign') {
      if (res.stars >= 1 && currentStage.id < 10) {
        el.btnResultNext.textContent = `Stage ${currentStage.id + 1} 다음 손님 →`;
        el.btnResultNext.disabled = false;
        el.btnResultNext.classList.remove('hidden');
      } else if (res.stars >= 1 && currentStage.id === 10) {
        el.btnResultNext.textContent = '🏪 자유 영업 모드 시작 →';
        el.btnResultNext.disabled = false;
        el.btnResultNext.classList.remove('hidden');
      } else {
        el.btnResultNext.classList.add('hidden');
      }
    } else {
      el.btnResultNext.textContent = `다음 자유 손님 #${freeGuestIndex + 1} →`;
      el.btnResultNext.disabled = false;
      el.btnResultNext.classList.remove('hidden');
    }

    el.resultModal.classList.remove('hidden');
  }

  function openStageMap() {
    el.stageGrid.innerHTML = '';
    window.SalonStages.CAMPAIGN_STAGES.forEach((st) => {
      const unlocked = st.id <= (save.unlockedStage || 1);
      const stars = Number(save.stageStars[String(st.id)] || 0);
      const best = Number(save.stageBestScore[String(st.id)] || 0);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `stage-tile ${mode === 'campaign' && currentStage && currentStage.id === st.id ? 'current' : ''}`;
      btn.disabled = !unlocked;
      btn.innerHTML = `
        <div class="tile-top">
          <span>STAGE ${st.id}</span>
          <span class="tile-stars">${unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '🔒 잠금'}</span>
        </div>
        <div class="tile-name">${st.title}</div>
        <div class="tile-sub">${st.customerName}${best > 0 ? ` · 최고 ${best}점` : ''}</div>
      `;
      btn.addEventListener('click', () => {
        window.SalonAudio.playClick();
        loadCampaignStage(st.id);
      });
      el.stageGrid.appendChild(btn);
    });
    el.stageModal.classList.remove('hidden');
  }

  function renderLicensePreview() {
    save.designerName = el.designerNameInput.value.trim() || '동네 금손 원장';
    persistSave(save);
    if (!latestPortrait) {
      latestPortrait = engine.capturePortraitSnapshot();
    }
    window.SalonCertificate.renderLicenseCanvas(
      el.licensePreviewCanvas,
      {
        designerName: save.designerName,
        totalStars: getTotalStars(),
        clearedCount: getClearedCount(),
        bestScore: getBestScore(),
        bestFreeStreak: save.bestFreeStreak || 0,
        bestFreeRevenue: save.bestFreeRevenue || 0,
        totalServed: save.totalServed || 0
      },
      latestPortrait
    );
  }

  function openLicenseModal() {
    el.designerNameInput.value = save.designerName || '동네 금손 원장';
    el.downloadStatus.textContent = '';
    renderLicensePreview();
    el.licenseModal.classList.remove('hidden');
  }

  // Event Wiring
  el.toolGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.tool-btn');
    if (btn && btn.dataset.tool) {
      selectTool(btn.dataset.tool);
    }
  });

  el.dyePalette.addEventListener('click', (e) => {
    const btn = e.target.closest('.swatch-btn');
    if (btn && btn.dataset.color) {
      selectDyeColor(btn.dataset.color);
      window.SalonAudio.playClick();
    }
  });

  el.btnStartCampaign.addEventListener('click', () => {
    window.SalonAudio.init();
    window.SalonAudio.playClick();
    el.welcomeModal.classList.add('hidden');
    loadCampaignStage(currentStageId);
  });

  el.btnStartFree.addEventListener('click', () => {
    window.SalonAudio.init();
    window.SalonAudio.playClick();
    el.welcomeModal.classList.add('hidden');
    startFreeMode(true);
  });

  el.btnModeCampaign.addEventListener('click', () => {
    window.SalonAudio.playClick();
    loadCampaignStage(currentStageId);
  });

  el.btnModeFree.addEventListener('click', () => {
    window.SalonAudio.playClick();
    startFreeMode(false);
  });

  const handleRetry = () => {
    window.SalonAudio.playClick();
    if (currentStage) startStage(currentStage);
  };
  el.btnRetryDesktop.addEventListener('click', handleRetry);
  el.btnRetryMobile.addEventListener('click', handleRetry);
  el.btnResultRetry.addEventListener('click', handleRetry);

  el.btnFinishDesktop.addEventListener('click', finishCut);
  el.btnFinishMobile.addEventListener('click', finishCut);

  el.btnResultNext.addEventListener('click', () => {
    window.SalonAudio.playClick();
    if (mode === 'campaign') {
      if (currentStage.id < 10) {
        loadCampaignStage(currentStage.id + 1);
      } else {
        startFreeMode(true);
      }
    } else {
      freeGuestIndex += 1;
      startFreeMode(false);
    }
  });

  el.btnResultLicense.addEventListener('click', () => {
    window.SalonAudio.playClick();
    el.resultModal.classList.add('hidden');
    openLicenseModal();
  });

  el.btnStageMap.addEventListener('click', () => {
    window.SalonAudio.playClick();
    openStageMap();
  });

  el.btnCloseStageModal.addEventListener('click', () => {
    el.stageModal.classList.add('hidden');
  });

  el.btnOpenLicense.addEventListener('click', () => {
    window.SalonAudio.playClick();
    openLicenseModal();
  });

  el.btnCloseLicenseModal.addEventListener('click', () => {
    el.licenseModal.classList.add('hidden');
  });

  el.btnRefreshLicense.addEventListener('click', () => {
    window.SalonAudio.playClick();
    renderLicensePreview();
    el.downloadStatus.textContent = '미리보기를 갱신했습니다.';
  });

  el.btnDownloadLicense.addEventListener('click', () => {
    window.SalonAudio.playClick();
    renderLicensePreview();
    window.SalonCertificate.downloadLicensePng(el.licensePreviewCanvas, save.designerName);
    el.downloadStatus.textContent = '✓ 1080×1350 금손 디자이너 자격증 PNG 저장 완료!';
  });

  el.btnGuideToggle.addEventListener('click', () => {
    save.showGuide = !save.showGuide;
    persistSave(save);
    engine.setShowGuide(save.showGuide);
    el.btnGuideToggle.setAttribute('aria-pressed', String(save.showGuide));
    window.SalonAudio.playClick();
  });

  el.btnSoundToggle.addEventListener('click', () => {
    save.muted = !save.muted;
    persistSave(save);
    window.SalonAudio.setMuted(save.muted);
    el.btnSoundToggle.setAttribute('aria-pressed', String(!save.muted));
    el.btnSoundToggle.textContent = save.muted ? '🔇' : '🔊';
    if (!save.muted) window.SalonAudio.playClick();
  });

  // Keyboard shortcuts (1~5 tools, R retry, Enter finish)
  window.addEventListener('keydown', (e) => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    if (!el.welcomeModal.classList.contains('hidden')) return;
    const toolMap = { '1': 'scissors', '2': 'thinning', '3': 'clipper', '4': 'dryer', '5': 'dye' };
    if (toolMap[e.key]) {
      selectTool(toolMap[e.key]);
    } else if (e.key.toLowerCase() === 'r' && el.resultModal.classList.contains('hidden')) {
      handleRetry();
    }
  });

  // Boot stage behind welcome modal so mirror looks alive immediately
  loadCampaignStage(currentStageId);
})();
