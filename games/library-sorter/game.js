// game.js — 동네 도서관 사서: 반납 도서 3초 분류 대작전 핵심 엔진
// 캠페인 Stage 1~10 + 무한 야근 모드 + PC 키보드/클릭 + 모바일 터치/드래그/스와이프 + localStorage 자동저장

(function (global) {
  'use strict';

  const STORAGE_KEY = 'k_library_sorter_v1';
  const FAST_CUT_SECONDS = 3.0;
  const MAX_HEARTS = 3;

  const { CATEGORIES, COVER_THEMES, BOOK_POOL, RESERVATION_NAMES, NOISY_PATRONS, STAGES } = global.LibraryData;
  const audio = new global.LibraryAudio();

  // ================= 저장 데이터 관리 =================
  function createDefaultSave() {
    return {
      unlockedStage: 1,
      stageStars: {},
      stageBestScores: {},
      endlessBestScore: 0,
      endlessBestCombo: 0,
      endlessBestBooks: 0,
      totalBooksSorted: 0,
      totalFastSorts: 0,
      totalShushes: 0,
      muted: false,
      playerName: '',
    };
  }

  function loadSave() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw);
      return Object.assign(createDefaultSave(), parsed, {
        stageStars: Object.assign({}, parsed.stageStars || {}),
        stageBestScores: Object.assign({}, parsed.stageBestScores || {}),
      });
    } catch (e) {
      return createDefaultSave();
    }
  }

  function persistSave(saveData) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
    } catch (e) {
      // 스토리지 비활성 환경 무시
    }
  }

  function getTotalStars(saveData) {
    let sum = 0;
    for (let i = 1; i <= STAGES.length; i++) {
      sum += Number(saveData.stageStars[i] || 0);
    }
    return sum;
  }

  let save = loadSave();
  audio.setMuted(save.muted);

  // ================= DOM 요소 캐시 =================
  const el = {
    screenHome: document.getElementById('screen-home'),
    screenGame: document.getElementById('screen-game'),

    btnHomeMute: document.getElementById('btn-home-mute'),
    btnStartCampaign: document.getElementById('btn-start-campaign'),
    campaignCtaSub: document.getElementById('campaign-cta-sub'),
    btnStartEndless: document.getElementById('btn-start-endless'),
    btnOpenCertHome: document.getElementById('btn-open-cert-home'),
    stageGrid: document.getElementById('stage-grid'),
    stageProgressHint: document.getElementById('stage-progress-hint'),
    homeStatStars: document.getElementById('home-stat-stars'),
    homeStatBest: document.getElementById('home-stat-best'),
    homeStatCombo: document.getElementById('home-stat-combo'),
    homeStatBooks: document.getElementById('home-stat-books'),

    btnGameBack: document.getElementById('btn-game-back'),
    btnGameMute: document.getElementById('btn-game-mute'),
    btnGamePause: document.getElementById('btn-game-pause'),
    hudModeBadge: document.getElementById('hud-mode-badge'),
    hudRushBadge: document.getElementById('hud-rush-badge'),
    hudStageTitle: document.getElementById('hud-stage-title'),
    hudProgressLabel: document.getElementById('hud-progress-label'),
    hudProgressValue: document.getElementById('hud-progress-value'),
    hudScoreValue: document.getElementById('hud-score-value'),
    hudComboBox: document.getElementById('hud-combo-box'),
    hudComboValue: document.getElementById('hud-combo-value'),
    hudHearts: document.getElementById('hud-hearts'),

    noiseSlot: document.getElementById('noise-slot'),
    noiseCalmView: document.getElementById('noise-calm-view'),
    deskStatusTip: document.getElementById('desk-status-tip'),
    noiseAlertView: document.getElementById('noise-alert-view'),
    patronName: document.getElementById('patron-name'),
    patronDb: document.getElementById('patron-db'),
    patronLine: document.getElementById('patron-line'),
    noiseMeterFill: document.getElementById('noise-meter-fill'),
    btnShush: document.getElementById('btn-shush'),

    queueList: document.getElementById('queue-list'),
    floatingFeedback: document.getElementById('floating-feedback'),
    activeBookCard: document.getElementById('active-book-card'),
    bookOverdueSlip: document.getElementById('book-overdue-slip'),
    overdueDays: document.getElementById('overdue-days'),
    bookReservedRibbon: document.getElementById('book-reserved-ribbon'),
    reservedHolder: document.getElementById('reserved-holder'),
    bookTearOverlay: document.getElementById('book-tear-overlay'),
    bookTapeApplied: document.getElementById('book-tape-applied'),
    bookStampApplied: document.getElementById('book-stamp-applied'),
    bookTagPill: document.getElementById('book-tag-pill'),
    bookHintIcons: document.getElementById('book-hint-icons'),
    bookTitle: document.getElementById('book-title'),
    bookAuthor: document.getElementById('book-author'),
    bookCallSticker: document.getElementById('book-call-sticker'),
    bookCallText: document.getElementById('book-call-text'),
    bookTimerFill: document.getElementById('book-timer-fill'),
    fastCutMarker: document.getElementById('fast-cut-marker'),
    bookElapsedText: document.getElementById('book-elapsed-text'),
    bookTimeLeft: document.getElementById('book-time-left'),

    btnToolStamp: document.getElementById('btn-tool-stamp'),
    btnToolTape: document.getElementById('btn-tool-tape'),
    shelvesDock: document.getElementById('shelves-dock'),
    flyLayer: document.getElementById('fly-layer'),

    modalResult: document.getElementById('modal-result'),
    resultBadge: document.getElementById('result-badge'),
    resultTitle: document.getElementById('result-title'),
    resultStars: document.getElementById('result-stars'),
    resultComment: document.getElementById('result-comment'),
    resScore: document.getElementById('res-score'),
    resCombo: document.getElementById('res-combo'),
    resAccuracy: document.getElementById('res-accuracy'),
    resFast: document.getElementById('res-fast'),
    resNewRecord: document.getElementById('res-new-record'),
    btnResultNext: document.getElementById('btn-result-next'),
    btnResultRetry: document.getElementById('btn-result-retry'),
    btnResultCert: document.getElementById('btn-result-cert'),
    btnResultHome: document.getElementById('btn-result-home'),

    modalPause: document.getElementById('modal-pause'),
    btnPauseResume: document.getElementById('btn-pause-resume'),
    btnPauseRetry: document.getElementById('btn-pause-retry'),
    btnPauseHome: document.getElementById('btn-pause-home'),

    modalCertificate: document.getElementById('modal-certificate'),
    certNameInput: document.getElementById('cert-name-input'),
    certCanvas: document.getElementById('cert-canvas'),
    btnCertDownload: document.getElementById('btn-cert-download'),
    btnCertClose: document.getElementById('btn-cert-close'),
    btnCertCloseBottom: document.getElementById('btn-cert-close-bottom'),
  };

  // ================= 런타임 게임 상태 =================
  const state = {
    screen: 'home', // 'home' | 'game'
    mode: 'campaign', // 'campaign' | 'endless'
    stageId: 1,
    stageConfig: null,
    activeShelves: [],
    shelfCounts: {},
    focusedShelfIdx: 0,

    running: false,
    paused: false,
    rafId: null,
    lastFrameTs: 0,

    hearts: MAX_HEARTS,
    score: 0,
    combo: 0,
    maxCombo: 0,
    booksSorted: 0,
    attempts: 0,
    correctSorts: 0,
    fastSorts: 0,
    shushes: 0,

    currentBook: null,
    queue: [],
    bookTimeLimit: 6.0,
    bookElapsed: 0,

    // 돌발 소음 이벤트 상태
    noiseActive: false,
    noiseCooldown: 0,
    noiseElapsed: 0,
    noiseDuration: 5.5,
    currentPatron: null,

    // 반납 폭주 러시 상태
    rushRemaining: 0,
    rushTriggered: false,
    nextEndlessRushAt: 15,

    // 직전 플레이 세션 요약 (인증서 표시용)
    lastSession: {
      score: 0,
      combo: 0,
    },
  };

  // ================= 유틸리티 =================
  function randItem(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function renderMuteUI() {
    const muted = audio.isMuted();
    const icon = muted ? '🔇' : '🔊';
    el.btnHomeMute.querySelector('.mute-icon').textContent = icon;
    el.btnHomeMute.querySelector('.mute-label').textContent = muted ? '소리 꺼짐' : '소리 켜짐';
    el.btnGameMute.textContent = icon;
  }

  function toggleMute() {
    const next = !audio.isMuted();
    audio.setMuted(next);
    save.muted = next;
    persistSave(save);
    renderMuteUI();
    if (!next) audio.playClick();
  }

  function showFeedback(text, variant) {
    const toast = document.createElement('div');
    toast.className = 'fb-toast is-' + (variant || 'good');
    toast.textContent = text;
    el.floatingFeedback.appendChild(toast);
    // 과도한 중첩 방지
    while (el.floatingFeedback.children.length > 3) {
      el.floatingFeedback.removeChild(el.floatingFeedback.firstChild);
    }
    setTimeout(function () {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 960);
  }

  // ================= 홈 화면 렌더링 =================
  function renderHome() {
    const totalStars = getTotalStars(save);
    el.homeStatStars.textContent = '★ ' + totalStars + ' / ' + STAGES.length * 3;
    el.homeStatBest.textContent = save.endlessBestScore.toLocaleString() + '점';
    el.homeStatCombo.textContent = save.endlessBestCombo + ' COMBO';
    el.homeStatBooks.textContent = save.totalBooksSorted + '권';

    const nextStage = Math.min(save.unlockedStage, STAGES.length);
    el.campaignCtaSub.textContent = 'Stage ' + nextStage + ' 도전';
    el.stageProgressHint.textContent =
      save.unlockedStage >= STAGES.length
        ? '전체 10스테이지 해금 완료! 별 30개 만점에 도전해 보세요.'
        : '현재 Stage ' + save.unlockedStage + '까지 열려 있습니다.';

    el.stageGrid.innerHTML = '';
    STAGES.forEach(function (stg) {
      const unlocked = stg.id <= save.unlockedStage;
      const stars = Number(save.stageStars[stg.id] || 0);
      const isCurrent = stg.id === save.unlockedStage && stars === 0;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stage-tile';
      if (isCurrent) btn.classList.add('is-current');
      if (stars > 0) btn.classList.add('is-cleared');
      btn.disabled = !unlocked;
      btn.dataset.stageId = String(stg.id);

      let starsHtml = '';
      if (!unlocked) {
        starsHtml = '<span class="star-empty">🔒</span>';
      } else {
        for (let s = 1; s <= 3; s++) {
          starsHtml += s <= stars ? '★' : '<span class="star-empty">★</span>';
        }
      }

      btn.innerHTML =
        '<div class="stage-tile-top">' +
        '<span class="stage-num">ST.' + stg.id + '</span>' +
        '<span class="stage-stars" aria-label="별 ' + stars + '개">' + starsHtml + '</span>' +
        '</div>' +
        '<strong class="stage-tile-name">' + stg.title + '</strong>' +
        '<span class="stage-tile-meta">' + stg.shelves.length + '서가 · ' + stg.targetBooks + '권</span>';

      if (unlocked) {
        btn.addEventListener('click', function () {
          audio.playClick();
          startCampaignStage(stg.id);
        });
      }
      el.stageGrid.appendChild(btn);
    });
  }

  function showScreen(name) {
    state.screen = name;
    el.screenHome.classList.toggle('is-active', name === 'home');
    el.screenGame.classList.toggle('is-active', name === 'game');
    if (name === 'home') {
      stopLoop();
      hideAllModals();
      renderHome();
    }
  }

  function hideAllModals() {
    el.modalResult.classList.add('is-hidden');
    el.modalPause.classList.add('is-hidden');
    el.modalCertificate.classList.add('is-hidden');
  }

  // ================= 도서 생성기 =================
  function getDynamicParams() {
    if (state.mode === 'campaign') {
      const cfg = state.stageConfig;
      return {
        shelves: cfg.shelves.slice(),
        timePerBook: cfg.timePerBook,
        overdueChance: cfg.overdueChance,
        damagedChance: cfg.damagedChance,
        doubleDefectChance: cfg.doubleDefectChance,
        reservedChance: cfg.reservedChance,
        noiseInterval: cfg.noiseInterval,
        noiseDuration: cfg.noiseDuration,
        mixedCovers: cfg.mixedCovers,
        fadedCall: cfg.fadedCall,
      };
    }

    // 무한 모드: 정리 권수에 따라 점진적으로 서가 확장 & 난이도 상승
    const n = state.booksSorted;
    let shelves = ['literature', 'science', 'comic'];
    if (n >= 10) shelves = ['literature', 'science', 'comic', 'history'];
    if (n >= 20) shelves = ['literature', 'science', 'comic', 'history', 'reserved'];

    const level = Math.floor(n / 6);
    return {
      shelves: shelves,
      timePerBook: Math.max(2.9, 5.4 - level * 0.28),
      overdueChance: n >= 4 ? Math.min(0.36, 0.2 + level * 0.025) : 0,
      damagedChance: n >= 8 ? Math.min(0.34, 0.18 + level * 0.025) : 0,
      doubleDefectChance: n >= 18 ? Math.min(0.24, 0.08 + (level - 2) * 0.025) : 0,
      reservedChance: n >= 20 ? 0.24 : 0,
      noiseInterval: n >= 12 ? Math.max(6.2, 11.5 - level * 0.6) : 0,
      noiseDuration: Math.max(4.4, 6.2 - level * 0.22),
      mixedCovers: n >= 8,
      fadedCall: n >= 28,
    };
  }

  function generateBook(params) {
    const shelves = params.shelves;
    const hasReserved = shelves.indexOf('reserved') !== -1;
    const nonReserved = shelves.filter(function (id) {
      return id !== 'reserved';
    });

    let targetCategory = randItem(nonReserved);
    let isReserved = false;
    let template = null;

    if (hasReserved && Math.random() < params.reservedChance) {
      isReserved = true;
      targetCategory = 'reserved';
      // 절반은 예약 전용 인기작, 절반은 일반 분야 도서에 예약 띠지가 붙은 함정 케이스!
      if (Math.random() < 0.5) {
        template = randItem(BOOK_POOL.reserved);
      } else {
        const fakeCat = randItem(nonReserved);
        template = randItem(BOOK_POOL[fakeCat]);
      }
    } else {
      template = randItem(BOOK_POOL[targetCategory]);
    }

    // 전처리 상태 (연체 / 훼손 / 이중 불량)
    let overdue = false;
    let damaged = false;
    const roll = Math.random();
    if (params.doubleDefectChance > 0 && roll < params.doubleDefectChance) {
      overdue = true;
      damaged = true;
    } else {
      if (Math.random() < params.overdueChance) overdue = true;
      if (Math.random() < params.damagedChance) damaged = true;
      if (overdue && damaged && params.doubleDefectChance === 0) {
        // 이중 불량 미해금 스테이지에서는 둘 중 하나만 나오도록 정돈
        if (Math.random() < 0.5) overdue = false;
        else damaged = false;
      }
    }

    // 표지 색상 결정 (초반은 서가 색과 조화, 중반부터 다채로운 출판사 표지색)
    let theme;
    if (!params.mixedCovers) {
      const cat = CATEGORIES[isReserved ? 'reserved' : targetCategory];
      theme = {
        top: cat.color,
        bottom: cat.spine,
        spine: cat.spine,
        text: '#FFFDF8',
      };
    } else {
      theme = randItem(COVER_THEMES);
    }

    const fadedCall = params.fadedCall && !isReserved && Math.random() < 0.52;

    return {
      id: Math.random().toString(36).slice(2, 9),
      title: template.title,
      author: template.author,
      call: template.call,
      tag: template.tag,
      targetCategory: targetCategory,
      isReserved: isReserved,
      reservedHolder: isReserved ? randItem(RESERVATION_NAMES) + ' 대기' : '',
      overdue: overdue,
      overdueDays: overdue ? Math.floor(Math.random() * 14) + 3 : 0,
      stamped: false,
      damaged: damaged,
      taped: false,
      fadedCall: fadedCall,
      theme: theme,
    };
  }

  // ================= 서가 & HUD 렌더링 =================
  function renderShelves(shelfIds) {
    state.activeShelves = shelfIds.slice();
    if (state.focusedShelfIdx >= shelfIds.length) {
      state.focusedShelfIdx = 0;
    }
    el.shelvesDock.style.setProperty('--shelf-count', String(shelfIds.length));
    el.shelvesDock.innerHTML = '';

    shelfIds.forEach(function (catId, index) {
      const cat = CATEGORIES[catId];
      const count = state.shelfCounts[catId] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shelf-btn';
      btn.dataset.category = catId;
      btn.dataset.index = String(index);
      btn.style.setProperty('--shelf-color', cat.color);
      btn.style.setProperty('--shelf-bg', cat.bg);
      btn.style.setProperty('--shelf-border', cat.border);
      btn.setAttribute('aria-label', cat.name + ' 서가 (단축키 ' + (index + 1) + ')');

      btn.innerHTML =
        '<span class="shelf-key">' + (index + 1) + '</span>' +
        '<span class="shelf-count-badge">' + count + '</span>' +
        '<span class="shelf-icon">' + cat.iconSvg + '</span>' +
        '<span class="shelf-name">' + cat.name + '</span>' +
        '<span class="shelf-code">' + cat.code + '</span>';

      btn.addEventListener('click', function () {
        if (!state.running || state.paused) return;
        state.focusedShelfIdx = index;
        updateShelfFocusUI();
        attemptSort(catId, btn);
      });

      el.shelvesDock.appendChild(btn);
    });
    updateShelfFocusUI();
  }

  function updateShelfFocusUI() {
    const btns = el.shelvesDock.querySelectorAll('.shelf-btn');
    btns.forEach(function (b, idx) {
      b.classList.toggle('is-focused', idx === state.focusedShelfIdx);
      const catId = b.dataset.category;
      const badge = b.querySelector('.shelf-count-badge');
      if (badge) badge.textContent = String(state.shelfCounts[catId] || 0);
    });
  }

  function renderHearts() {
    el.hudHearts.innerHTML = '';
    for (let i = 0; i < MAX_HEARTS; i++) {
      const span = document.createElement('span');
      span.className = 'heart-item' + (i >= state.hearts ? ' is-lost' : '');
      span.textContent = '❤️';
      el.hudHearts.appendChild(span);
    }
  }

  function renderHud() {
    if (state.mode === 'campaign') {
      const left = Math.max(0, state.stageConfig.targetBooks - state.booksSorted);
      el.hudModeBadge.textContent = 'STAGE ' + state.stageId;
      el.hudStageTitle.textContent = state.stageConfig.title;
      el.hudProgressLabel.textContent = '남은 책';
      el.hudProgressValue.textContent = left + '권';
    } else {
      el.hudModeBadge.textContent = '무한 야근';
      el.hudStageTitle.textContent = '끝없는 야간 반납함';
      el.hudProgressLabel.textContent = '분류 권수';
      el.hudProgressValue.textContent = state.booksSorted + '권';
    }

    el.hudRushBadge.classList.toggle('is-hidden', state.rushRemaining <= 0);
    el.hudScoreValue.textContent = state.score.toLocaleString();
    el.hudComboValue.textContent = state.combo > 0 ? 'x' + state.combo : '0';
    el.hudComboBox.classList.toggle('is-hot', state.combo >= 5);
    renderHearts();
  }

  function renderQueue() {
    el.queueList.innerHTML = '';
    const preview = state.queue.slice(0, 2);
    if (preview.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'queue-item';
      empty.innerHTML = '<div class="queue-item-title">마지막 책!</div>';
      el.queueList.appendChild(empty);
      return;
    }

    preview.forEach(function (bk) {
      const item = document.createElement('div');
      item.className = 'queue-item';
      item.style.borderLeftColor = bk.theme.top;

      let flags = '';
      if (bk.isReserved) flags += '<span class="q-flag is-reserved">★예약</span>';
      if (bk.overdue) flags += '<span class="q-flag is-overdue">연체</span>';
      if (bk.damaged) flags += '<span class="q-flag is-damaged">훼손</span>';

      item.innerHTML =
        '<div class="queue-item-title">' + bk.title + '</div>' +
        (flags ? '<div class="queue-item-flags">' + flags + '</div>' : '');
      el.queueList.appendChild(item);
    });
  }

  function renderActiveBook(animateEnter) {
    const bk = state.currentBook;
    if (!bk) return;

    const card = el.activeBookCard;
    card.style.background = 'linear-gradient(155deg, ' + bk.theme.top + ' 0%, ' + bk.theme.bottom + ' 100%)';
    card.style.borderLeftColor = bk.theme.spine;
    card.style.color = bk.theme.text;
    card.style.transform = '';

    el.bookTagPill.textContent = bk.tag;
    el.bookTitle.textContent = bk.title;
    el.bookAuthor.textContent = bk.author + ' 지음';

    el.bookCallText.textContent = bk.fadedCall ? '???\n흐려짐' : bk.call;
    el.bookCallSticker.classList.toggle('is-faded', bk.fadedCall);

    // 힌트 아이콘 (전처리 상태 안내)
    const hints = [];
    if (bk.overdue && !bk.stamped) hints.push('🔴연체');
    if (bk.damaged && !bk.taped) hints.push('🩹훼손');
    if (bk.isReserved) hints.push('★예약');
    el.bookHintIcons.textContent = hints.join(' ');

    // 오버레이 상태 갱신
    el.bookOverdueSlip.classList.toggle('is-hidden', !bk.overdue || bk.stamped);
    el.overdueDays.textContent = String(bk.overdueDays);
    el.bookStampApplied.classList.toggle('is-hidden', !bk.stamped);

    el.bookTearOverlay.classList.toggle('is-hidden', !bk.damaged || bk.taped);
    el.bookTapeApplied.classList.toggle('is-hidden', !bk.taped);

    el.bookReservedRibbon.classList.toggle('is-hidden', !bk.isReserved);
    el.reservedHolder.textContent = bk.reservedHolder;

    // 도구 버튼 하이라이트 & 활성화
    const params = getDynamicParams();
    const stampUnlocked = state.mode === 'endless' || params.overdueChance > 0 || params.doubleDefectChance > 0;
    const tapeUnlocked = state.mode === 'endless' || params.damagedChance > 0 || params.doubleDefectChance > 0;

    el.btnToolStamp.disabled = !stampUnlocked;
    el.btnToolTape.disabled = !tapeUnlocked;
    el.btnToolStamp.classList.toggle('is-needed', bk.overdue && !bk.stamped);
    el.btnToolTape.classList.toggle('is-needed', bk.damaged && !bk.taped);

    // 3초 컷 마커 위치 계산 (남은 시간 막대 기준: limit - 3.0 지점)
    const markerRatio = Math.max(0, Math.min(1, (state.bookTimeLimit - FAST_CUT_SECONDS) / state.bookTimeLimit));
    el.fastCutMarker.style.left = (markerRatio * 100).toFixed(1) + '%';
    el.fastCutMarker.classList.toggle('is-hidden', state.bookTimeLimit <= FAST_CUT_SECONDS);

    if (animateEnter) {
      card.classList.remove('is-entering', 'is-shaking');
      void card.offsetWidth;
      card.classList.add('is-entering');
    }
  }

  function renderTimerBar() {
    const remaining = Math.max(0, state.bookTimeLimit - state.bookElapsed);
    const ratio = state.bookTimeLimit > 0 ? remaining / state.bookTimeLimit : 0;

    el.bookTimerFill.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    el.bookTimerFill.classList.toggle('is-warn', ratio <= 0.45 && ratio > 0.22);
    el.bookTimerFill.classList.toggle('is-danger', ratio <= 0.22);

    const isFast = state.bookElapsed <= FAST_CUT_SECONDS;
    el.bookElapsedText.textContent = isFast
      ? '⚡ 3초 컷 보너스 구간 (' + state.bookElapsed.toFixed(1) + '초)'
      : '차분하게 정확히 분류하세요';
    el.bookElapsedText.classList.toggle('is-expired', !isFast);
    el.bookTimeLeft.textContent = remaining.toFixed(1) + '초';
  }

  function renderNoiseBar() {
    if (!state.noiseActive || !state.currentPatron) {
      el.noiseSlot.classList.remove('is-alert');
      el.noiseSlot.classList.add('is-calm');
      el.noiseCalmView.classList.remove('is-hidden');
      el.noiseAlertView.classList.add('is-hidden');
      return;
    }

    el.noiseSlot.classList.add('is-alert');
    el.noiseSlot.classList.remove('is-calm');
    el.noiseCalmView.classList.add('is-hidden');
    el.noiseAlertView.classList.remove('is-hidden');

    const ratio = Math.min(1, state.noiseElapsed / state.noiseDuration);
    const db = Math.round(58 + ratio * 38);
    el.patronName.textContent = state.currentPatron.name;
    el.patronLine.textContent = '"' + state.currentPatron.line + '"';
    el.patronDb.textContent = db + ' dB';
    el.noiseMeterFill.style.width = Math.max(12, Math.round(ratio * 100)) + '%';
  }

  // ================= 게임 시작 / 흐름 =================
  function startCampaignStage(stageId) {
    const cfg = STAGES.find(function (s) { return s.id === stageId; }) || STAGES[0];
    state.mode = 'campaign';
    state.stageId = cfg.id;
    state.stageConfig = cfg;
    beginSession();
  }

  function startEndlessMode() {
    state.mode = 'endless';
    state.stageId = 0;
    state.stageConfig = null;
    beginSession();
  }

  function beginSession() {
    stopLoop();
    hideAllModals();
    showScreen('game');

    state.hearts = MAX_HEARTS;
    state.score = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.booksSorted = 0;
    state.attempts = 0;
    state.correctSorts = 0;
    state.fastSorts = 0;
    state.shushes = 0;
    state.shelfCounts = {};
    state.focusedShelfIdx = 0;

    state.noiseActive = false;
    state.currentPatron = null;
    state.noiseElapsed = 0;
    state.rushRemaining = 0;
    state.rushTriggered = false;
    state.nextEndlessRushAt = 15;

    const params = getDynamicParams();
    state.noiseCooldown = params.noiseInterval > 0 ? params.noiseInterval * 0.72 : 9999;

    renderShelves(params.shelves);

    // 대기열 채우기
    state.queue = [];
    const queueSeed = state.mode === 'campaign' ? Math.min(3, state.stageConfig.targetBooks) : 3;
    for (let i = 0; i < queueSeed; i++) {
      state.queue.push(generateBook(params));
    }

    el.deskStatusTip.textContent =
      state.mode === 'campaign'
        ? state.stageConfig.tip
        : '무한 야근 모드 · 10권·20권마다 서가가 확장되고 속도가 빨라집니다!';

    pullNextBook();
    renderHud();
    renderNoiseBar();

    state.running = true;
    state.paused = false;
    state.lastFrameTs = performance.now();
    state.rafId = requestAnimationFrame(gameLoop);
  }

  function pullNextBook() {
    const params = getDynamicParams();

    // 무한 모드 서가 동적 확장 확인
    if (state.mode === 'endless' && params.shelves.length !== state.activeShelves.length) {
      const addedId = params.shelves[params.shelves.length - 1];
      const addedCat = CATEGORIES[addedId];
      renderShelves(params.shelves);
      showFeedback('📚 [' + addedCat.name + '] 서가 오픈!', 'info');
      // 대기열 책도 새 서가 구성 반영하도록 보충
      state.queue = [generateBook(params), generateBook(params)];
    }

    // 반납 폭주 러시 발동 체크
    if (state.mode === 'campaign' && state.stageConfig.rushAt > 0 && !state.rushTriggered && state.booksSorted >= state.stageConfig.rushAt) {
      state.rushTriggered = true;
      state.rushRemaining = 10.0;
      showFeedback('🔥 반납 폭주 러시! 10초간 점수 2배!', 'fast');
      audio.playNoiseAlert();
    } else if (state.mode === 'endless' && state.booksSorted >= state.nextEndlessRushAt) {
      state.nextEndlessRushAt += 15;
      state.rushRemaining = 10.0;
      showFeedback('🔥 야간 반납 폭주! 10초간 점수 2배!', 'fast');
      audio.playNoiseAlert();
    }

    if (state.queue.length === 0) {
      state.queue.push(generateBook(params));
    }

    state.currentBook = state.queue.shift();

    // 캠페인 남은 권수에 맞춰 대기열 보충
    if (state.mode === 'campaign') {
      const totalSpawned = state.booksSorted + 1 + state.queue.length;
      if (totalSpawned < state.stageConfig.targetBooks) {
        state.queue.push(generateBook(params));
      }
    } else {
      while (state.queue.length < 2) {
        state.queue.push(generateBook(params));
      }
    }

    // 러시 중에는 제한시간이 살짝 빠듯해짐 (최소 2.8초)
    const rushFactor = state.rushRemaining > 0 ? 0.88 : 1.0;
    state.bookTimeLimit = Math.max(2.8, Number((params.timePerBook * rushFactor).toFixed(2)));
    state.bookElapsed = 0;

    renderQueue();
    renderActiveBook(true);
    renderTimerBar();
    renderHud();
  }

  function stopLoop() {
    state.running = false;
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  function gameLoop(ts) {
    if (!state.running) return;
    const dt = Math.min(0.1, Math.max(0, (ts - state.lastFrameTs) / 1000));
    state.lastFrameTs = ts;

    if (!state.paused) {
      // 1. 러시 타이머
      if (state.rushRemaining > 0) {
        state.rushRemaining = Math.max(0, state.rushRemaining - dt);
        if (state.rushRemaining === 0) {
          el.hudRushBadge.classList.add('is-hidden');
        }
      }

      // 2. 현재 도서 제한시간
      state.bookElapsed += dt;
      renderTimerBar();
      if (state.bookElapsed >= state.bookTimeLimit) {
        handleBookTimeout();
        if (!state.running) return;
      }

      // 3. 떠드는 이용객 돌발 이벤트
      const params = getDynamicParams();
      if (params.noiseInterval > 0) {
        if (!state.noiseActive) {
          if (state.noiseCooldown > params.noiseInterval * 1.5) {
            state.noiseCooldown = params.noiseInterval * 0.55;
          }
          state.noiseCooldown -= dt;
          if (state.noiseCooldown <= 0) {
            triggerNoiseEvent(params);
          }
        } else {
          state.noiseElapsed += dt;
          renderNoiseBar();
          if (state.noiseElapsed >= state.noiseDuration) {
            handleNoiseFail(params);
            if (!state.running) return;
          }
        }
      }
    }

    state.rafId = requestAnimationFrame(gameLoop);
  }

  // ================= 플레이어 액션 =================
  function useStampTool() {
    if (!state.running || state.paused || !state.currentBook) return;
    const bk = state.currentBook;
    if (!bk.overdue) {
      audio.playClick();
      showFeedback('연체 띠지가 없는 정상 도서예요!', 'info');
      return;
    }
    if (bk.stamped) {
      audio.playClick();
      return;
    }
    bk.stamped = true;
    audio.playStamp();
    state.score += 30;
    showFeedback('쾅! 연체 스탬프 처리 (+30)', 'good');
    renderActiveBook(false);
    renderHud();
  }

  function useTapeTool() {
    if (!state.running || state.paused || !state.currentBook) return;
    const bk = state.currentBook;
    if (!bk.damaged) {
      audio.playClick();
      showFeedback('찢어진 곳이 없는 멀쩡한 책이에요!', 'info');
      return;
    }
    if (bk.taped) {
      audio.playClick();
      return;
    }
    bk.taped = true;
    audio.playTape();
    state.score += 30;
    showFeedback('찌익— 표지 테이프 수선 완료 (+30)', 'good');
    renderActiveBook(false);
    renderHud();
  }

  function triggerNoiseEvent(params) {
    state.noiseActive = true;
    state.noiseElapsed = 0;
    state.noiseDuration = params.noiseDuration || 5.5;
    state.currentPatron = randItem(NOISY_PATRONS);
    audio.playNoiseAlert();
    renderNoiseBar();
  }

  function useShushAction() {
    if (!state.running || state.paused) return;
    if (!state.noiseActive) {
      audio.playClick();
      return;
    }
    const params = getDynamicParams();
    state.noiseActive = false;
    state.currentPatron = null;
    state.noiseElapsed = 0;
    state.noiseCooldown = params.noiseInterval * (0.85 + Math.random() * 0.35);

    state.shushes += 1;
    save.totalShushes += 1;
    state.combo += 1;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;

    const bonus = state.rushRemaining > 0 ? 240 : 120;
    state.score += bonus;
    audio.playShush();
    showFeedback('🤫 쉿!! 열람실 정숙 회복 (+' + bonus + ')', 'fast');
    renderNoiseBar();
    renderHud();
  }

  function handleNoiseFail(params) {
    state.noiseActive = false;
    state.currentPatron = null;
    state.noiseElapsed = 0;
    state.noiseCooldown = params.noiseInterval;
    renderNoiseBar();
    applyMistake('소음 민원 발생! 떠드는 이용객에 "쉿!"을 눌러주세요!');
  }

  function handleBookTimeout() {
    state.attempts += 1;
    applyMistake('시간 초과! 반납함이 밀렸어요!');
    if (!state.running) return;
    // 캠페인에서는 시간 초과 책은 다시 맨 뒤로 가지 않고 다음 책으로 진행 (체력 페널티)
    pullNextBook();
  }

  function shakeBookCard() {
    const card = el.activeBookCard;
    card.classList.remove('is-shaking');
    void card.offsetWidth;
    card.classList.add('is-shaking');
  }

  function spawnFlyAnimation(targetBtn, bk) {
    if (!targetBtn) return;
    const fromRect = el.activeBookCard.getBoundingClientRect();
    const toRect = targetBtn.getBoundingClientRect();

    const ghost = document.createElement('div');
    ghost.className = 'fly-ghost';
    ghost.style.left = fromRect.left + 'px';
    ghost.style.top = fromRect.top + 'px';
    ghost.style.width = fromRect.width + 'px';
    ghost.style.height = fromRect.height + 'px';
    ghost.style.background = 'linear-gradient(155deg, ' + bk.theme.top + ', ' + bk.theme.bottom + ')';
    ghost.style.borderLeft = '14px solid ' + bk.theme.spine;
    el.flyLayer.appendChild(ghost);

    const dx = toRect.left + toRect.width / 2 - (fromRect.left + fromRect.width / 2);
    const dy = toRect.top + toRect.height / 2 - (fromRect.top + fromRect.height / 2);

    requestAnimationFrame(function () {
      ghost.style.transform = 'translate(' + dx + 'px, ' + dy + 'px) scale(0.24) rotate(8deg)';
      ghost.style.opacity = '0';
    });

    targetBtn.classList.remove('is-bouncing');
    void targetBtn.offsetWidth;
    targetBtn.classList.add('is-bouncing');

    setTimeout(function () {
      if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
    }, 260);
  }

  function attemptSort(categoryId, shelfBtn) {
    if (!state.running || state.paused || !state.currentBook) return;
    const bk = state.currentBook;
    state.attempts += 1;

    // 1. 전처리 누락 검사
    if (bk.overdue && !bk.stamped) {
      shakeBookCard();
      applyMistake('연체 도서! [Q] 연체 스탬프를 먼저 찍어주세요!');
      return;
    }
    if (bk.damaged && !bk.taped) {
      shakeBookCard();
      applyMistake('표지 훼손! [W] 수선 테이프로 먼저 고쳐주세요!');
      return;
    }

    // 2. 서가 일치 검사
    if (categoryId !== bk.targetCategory) {
      shakeBookCard();
      if (bk.isReserved) {
        applyMistake('보라색 [★ 예약 1순위] 책은 예약 서가로 보내세요!');
      } else {
        const rightName = CATEGORIES[bk.targetCategory].name;
        applyMistake('오분류! 이 책은 [' + rightName + '] 서가 도서입니다!');
      }
      return;
    }

    // 3. 정답 분류!
    const isFast = state.bookElapsed <= FAST_CUT_SECONDS;
    state.correctSorts += 1;
    state.booksSorted += 1;
    state.combo += 1;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    if (isFast) state.fastSorts += 1;

    state.shelfCounts[categoryId] = (state.shelfCounts[categoryId] || 0) + 1;
    save.totalBooksSorted += 1;
    if (isFast) save.totalFastSorts += 1;

    const basePts = 100;
    const fastPts = isFast ? 50 : 0;
    const comboPts = Math.min(state.combo, 20) * 10;
    const rushMult = state.rushRemaining > 0 ? 2 : 1;
    const gained = (basePts + fastPts + comboPts) * rushMult;
    state.score += gained;

    const btn = shelfBtn || el.shelvesDock.querySelector('.shelf-btn[data-category="' + categoryId + '"]');
    spawnFlyAnimation(btn, bk);
    audio.playSortSuccess(state.combo, isFast);

    const msg = isFast
      ? '⚡ 3초 컷! +' + gained + (state.combo >= 3 ? ' (' + state.combo + ' COMBO)' : '')
      : '정리 완료! +' + gained;
    showFeedback(msg, isFast ? 'fast' : 'good');

    updateShelfFocusUI();
    renderHud();

    // 캠페인 목표 달성 체크
    if (state.mode === 'campaign' && state.booksSorted >= state.stageConfig.targetBooks) {
      finishGame(true);
      return;
    }

    pullNextBook();
  }

  function applyMistake(reason) {
    state.hearts = Math.max(0, state.hearts - 1);
    state.combo = 0;
    audio.playError();
    showFeedback(reason, 'bad');
    renderHud();

    if (state.hearts <= 0) {
      finishGame(false);
    }
  }

  // ================= 게임 종료 & 별점/기록 저장 =================
  function finishGame(isWin) {
    stopLoop();
    state.noiseActive = false;
    renderNoiseBar();

    const accuracy = state.attempts > 0 ? Math.round((state.correctSorts / state.attempts) * 100) : 100;
    const fastRatio = state.booksSorted > 0 ? state.fastSorts / state.booksSorted : 0;

    state.lastSession = {
      score: state.score,
      combo: state.maxCombo,
    };

    let stars = 0;
    let isNewRecord = false;

    if (state.mode === 'campaign') {
      if (isWin) {
        stars = 1;
        if (state.hearts >= 2 && accuracy >= 75) stars = 2;
        if (state.hearts === MAX_HEARTS || (accuracy >= 90 && fastRatio >= 0.6)) stars = 3;

        const prevStars = Number(save.stageStars[state.stageId] || 0);
        if (stars > prevStars) {
          save.stageStars[state.stageId] = stars;
          isNewRecord = true;
        }
        const prevBest = Number(save.stageBestScores[state.stageId] || 0);
        if (state.score > prevBest) {
          save.stageBestScores[state.stageId] = state.score;
          isNewRecord = true;
        }
        if (state.stageId >= save.unlockedStage && state.stageId < STAGES.length) {
          save.unlockedStage = state.stageId + 1;
        }
        if (state.maxCombo > save.endlessBestCombo) {
          save.endlessBestCombo = state.maxCombo;
        }
        audio.playStageClear();
      } else {
        audio.playGameOver();
      }
    } else {
      // 무한 모드 종료
      if (state.score > save.endlessBestScore) {
        save.endlessBestScore = state.score;
        isNewRecord = true;
      }
      if (state.maxCombo > save.endlessBestCombo) {
        save.endlessBestCombo = state.maxCombo;
        isNewRecord = true;
      }
      if (state.booksSorted > save.endlessBestBooks) {
        save.endlessBestBooks = state.booksSorted;
      }
      if (state.booksSorted >= 10) {
        audio.playStageClear();
      } else {
        audio.playGameOver();
      }
    }

    persistSave(save);
    openResultModal(isWin, stars, accuracy, isNewRecord);
  }

  function openResultModal(isWin, stars, accuracy, isNewRecord) {
    if (state.mode === 'campaign') {
      el.resultBadge.textContent = isWin
        ? 'STAGE ' + state.stageId + ' CLEAR!'
        : 'STAGE ' + state.stageId + ' 민원 초과';
      el.resultBadge.classList.toggle('is-fail', !isWin);

      if (isWin) {
        el.resultTitle.textContent =
          stars === 3 ? '완벽한 3초 컷 사서!' : stars === 2 ? '훌륭한 반납 정리!' : '아슬아슬 마감 성공!';
        let starHtml = '';
        for (let i = 1; i <= 3; i++) {
          starHtml += i <= stars ? '★' : '<span class="star-empty">★</span>';
        }
        el.resultStars.innerHTML = starHtml;
        el.resultComment.textContent =
          state.stageId === STAGES.length
            ? '전설의 Stage 10 정복! 지금 바로 1080×1350 전설의 동네 사서 인증서를 발급받으세요!'
            : 'Stage ' + (state.stageId + 1) + '이 열렸습니다. 다음 반납 러시도 접수해 볼까요?';
      } else {
        el.resultTitle.textContent = '반납함이 넘쳐버렸어요!';
        el.resultStars.innerHTML = '<span class="star-empty">★★★</span>';
        el.resultComment.textContent = '연체 스탬프[Q]·수선 테이프[W]·"쉿!"[Space] 리듬을 맞추면 금방 돌파할 수 있어요!';
      }

      const hasNext = isWin && state.stageId < STAGES.length;
      el.btnResultNext.classList.toggle('is-hidden', !hasNext);
      if (hasNext) {
        el.btnResultNext.textContent = 'Stage ' + (state.stageId + 1) + ' 바로 도전 →';
      }
    } else {
      el.resultBadge.textContent = '무한 야근 모드 종료';
      el.resultBadge.classList.remove('is-fail');
      el.resultTitle.textContent = state.booksSorted + '권 정리 완료!';
      el.resultStars.innerHTML = '📚 ' + state.score.toLocaleString() + '점';
      el.resultComment.textContent =
        isNewRecord
          ? '최고 기록을 경신했습니다! 야근 수당 대신 영광의 사서 인증서를 받아가세요.'
          : '오늘도 동네 도서관의 밤을 지켜냈습니다. 한 번 더 신기록에 도전해 볼까요?';
      el.btnResultNext.classList.add('is-hidden');
    }

    el.resScore.textContent = state.score.toLocaleString() + '점';
    el.resCombo.textContent = state.maxCombo + ' COMBO';
    el.resAccuracy.textContent = accuracy + '%';
    el.resFast.textContent = state.fastSorts + '권';
    el.resNewRecord.classList.toggle('is-hidden', !isNewRecord);

    el.modalResult.classList.remove('is-hidden');
  }

  // ================= 일시정지 & 인증서 모달 =================
  function setPaused(paused) {
    if (!state.running) return;
    state.paused = paused;
    el.modalPause.classList.toggle('is-hidden', !paused);
    if (!paused) {
      state.lastFrameTs = performance.now();
    }
  }

  function getCertificateStats() {
    return {
      totalStars: getTotalStars(save),
      unlockedStage: save.unlockedStage,
      endlessBestScore: save.endlessBestScore,
      endlessBestCombo: save.endlessBestCombo,
      totalBooksSorted: save.totalBooksSorted,
      totalFastSorts: save.totalFastSorts,
      totalShushes: save.totalShushes,
      sessionScore: state.lastSession.score,
      sessionCombo: state.lastSession.combo,
    };
  }

  function openCertificateModal() {
    audio.playClick();
    el.certNameInput.value = save.playerName || '';
    global.LibraryCertificate.render(el.certCanvas, getCertificateStats(), el.certNameInput.value);
    el.modalCertificate.classList.remove('is-hidden');
  }

  // ================= 드래그 & 스와이프 1:1 터치 제스처 =================
  const drag = {
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    startTime: 0,
    hoverCategory: null,
  };

  function clearDropTargets() {
    el.shelvesDock.querySelectorAll('.shelf-btn.is-drop-target').forEach(function (b) {
      b.classList.remove('is-drop-target');
    });
  }

  function findDropShelf(clientX, clientY, dx, dy) {
    const btns = Array.prototype.slice.call(el.shelvesDock.querySelectorAll('.shelf-btn'));
    if (btns.length === 0) return null;

    // 1. 포인터가 서가 버튼 영역 안에 직접 들어왔는지 확인 (여유 패딩 18px)
    for (let i = 0; i < btns.length; i++) {
      const r = btns[i].getBoundingClientRect();
      if (
        clientX >= r.left - 14 &&
        clientX <= r.right + 14 &&
        clientY >= r.top - 22 &&
        clientY <= r.bottom + 24
      ) {
        return btns[i];
      }
    }

    // 2. 아래쪽(서가 방향)으로 충분히 끌었을 때 가장 가까운 X축 서가 자동 매칭
    if (dy > 52) {
      let bestBtn = null;
      let bestDist = Infinity;
      btns.forEach(function (b) {
        const r = b.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const dist = Math.abs(clientX - cx);
        if (dist < bestDist) {
          bestDist = dist;
          bestBtn = b;
        }
      });
      return bestBtn;
    }

    // 3. 좌/우 빠른 스와이프 제스처 지원 (모바일 한 손 조작)
    if (Math.abs(dx) > 74 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      return dx < 0 ? btns[0] : btns[btns.length - 1];
    }

    return null;
  }

  el.activeBookCard.addEventListener('pointerdown', function (e) {
    if (!state.running || state.paused) return;
    if (e.button !== undefined && e.button !== 0) return;

    audio.unlock();
    drag.active = true;
    drag.pointerId = e.pointerId;
    drag.startX = e.clientX;
    drag.startY = e.clientY;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.startTime = performance.now();
    drag.hoverCategory = null;

    el.activeBookCard.classList.add('is-dragging');
    try {
      el.activeBookCard.setPointerCapture(e.pointerId);
    } catch (err) {}
  });

  el.activeBookCard.addEventListener('pointermove', function (e) {
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const rot = Math.max(-16, Math.min(16, dx * 0.065));

    el.activeBookCard.style.transform = 'translate3d(' + dx + 'px, ' + dy + 'px, 0) rotate(' + rot.toFixed(1) + 'deg)';

    clearDropTargets();
    const targetBtn = findDropShelf(e.clientX, e.clientY, dx, dy);
    if (targetBtn) {
      targetBtn.classList.add('is-drop-target');
      drag.hoverCategory = targetBtn.dataset.category;
    } else {
      drag.hoverCategory = null;
    }
  });

  function finishPointerDrag(e) {
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    drag.active = false;
    el.activeBookCard.classList.remove('is-dragging');

    const dx = drag.lastX - drag.startX;
    const dy = drag.lastY - drag.startY;
    const targetBtn = findDropShelf(drag.lastX, drag.lastY, dx, dy);

    clearDropTargets();
    el.activeBookCard.style.transform = '';

    if (targetBtn) {
      attemptSort(targetBtn.dataset.category, targetBtn);
    }
  }

  el.activeBookCard.addEventListener('pointerup', finishPointerDrag);
  el.activeBookCard.addEventListener('pointercancel', finishPointerDrag);

  // ================= 키보드 컨트롤 (숫자 1~5, 방향키, Q/W, Space, P/Esc) =================
  global.addEventListener('keydown', function (e) {
    // 인증서 이름 입력 중에는 단축키 무시
    if (document.activeElement === el.certNameInput) {
      if (e.key === 'Escape') {
        el.modalCertificate.classList.add('is-hidden');
      }
      return;
    }

    if (!el.modalCertificate.classList.contains('is-hidden')) {
      if (e.key === 'Escape') el.modalCertificate.classList.add('is-hidden');
      return;
    }

    if (state.screen !== 'game') return;

    if (!el.modalResult.classList.contains('is-hidden')) {
      if (e.key === 'Enter') {
        if (!el.btnResultNext.classList.contains('is-hidden')) {
          el.btnResultNext.click();
        } else {
          el.btnResultRetry.click();
        }
      }
      return;
    }

    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      setPaused(!state.paused);
      return;
    }

    if (!state.running || state.paused) return;

    // 숫자키 1~5 즉시 분류
    if (e.key >= '1' && e.key <= '5') {
      const idx = Number(e.key) - 1;
      if (idx < state.activeShelves.length) {
        e.preventDefault();
        state.focusedShelfIdx = idx;
        updateShelfFocusUI();
        attemptSort(state.activeShelves[idx]);
      }
      return;
    }

    // 방향키 좌/우: 서가 포커스 이동, 아래/Enter: 선택된 서가로 즉시 분류
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      state.focusedShelfIdx = (state.focusedShelfIdx - 1 + state.activeShelves.length) % state.activeShelves.length;
      updateShelfFocusUI();
      audio.playClick();
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      state.focusedShelfIdx = (state.focusedShelfIdx + 1) % state.activeShelves.length;
      updateShelfFocusUI();
      audio.playClick();
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      const catId = state.activeShelves[state.focusedShelfIdx];
      if (catId) attemptSort(catId);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (state.noiseActive) {
        useShushAction();
      } else if (state.activeShelves.indexOf('reserved') !== -1) {
        attemptSort('reserved');
      }
      return;
    }

    // 전처리 도구 & 쉿! 단축키
    const lower = e.key.toLowerCase();
    if (lower === 'q' || lower === 'a' || e.key === 'ㅂ') {
      e.preventDefault();
      useStampTool();
    } else if (lower === 'w' || lower === 's' || e.key === 'ㅈ') {
      e.preventDefault();
      useTapeTool();
    } else if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      useShushAction();
    }
  });

  // ================= 버튼 이벤트 바인딩 =================
  el.btnHomeMute.addEventListener('click', toggleMute);
  el.btnGameMute.addEventListener('click', toggleMute);

  el.btnStartCampaign.addEventListener('click', function () {
    audio.playClick();
    startCampaignStage(Math.min(save.unlockedStage, STAGES.length));
  });

  el.btnStartEndless.addEventListener('click', function () {
    audio.playClick();
    startEndlessMode();
  });

  el.btnOpenCertHome.addEventListener('click', openCertificateModal);

  el.btnGameBack.addEventListener('click', function () {
    audio.playClick();
    showScreen('home');
  });

  el.btnGamePause.addEventListener('click', function () {
    audio.playClick();
    setPaused(!state.paused);
  });

  el.btnToolStamp.addEventListener('click', useStampTool);
  el.btnToolTape.addEventListener('click', useTapeTool);
  el.btnShush.addEventListener('click', useShushAction);

  el.btnResultNext.addEventListener('click', function () {
    audio.playClick();
    startCampaignStage(Math.min(state.stageId + 1, STAGES.length));
  });

  el.btnResultRetry.addEventListener('click', function () {
    audio.playClick();
    if (state.mode === 'campaign') {
      startCampaignStage(state.stageId);
    } else {
      startEndlessMode();
    }
  });

  el.btnResultCert.addEventListener('click', openCertificateModal);

  el.btnResultHome.addEventListener('click', function () {
    audio.playClick();
    showScreen('home');
  });

  el.btnPauseResume.addEventListener('click', function () {
    audio.playClick();
    setPaused(false);
  });

  el.btnPauseRetry.addEventListener('click', function () {
    audio.playClick();
    if (state.mode === 'campaign') startCampaignStage(state.stageId);
    else startEndlessMode();
  });

  el.btnPauseHome.addEventListener('click', function () {
    audio.playClick();
    showScreen('home');
  });

  el.certNameInput.addEventListener('input', function () {
    save.playerName = el.certNameInput.value;
    persistSave(save);
    global.LibraryCertificate.render(el.certCanvas, getCertificateStats(), el.certNameInput.value);
  });

  el.btnCertDownload.addEventListener('click', function () {
    audio.playStageClear();
    global.LibraryCertificate.render(el.certCanvas, getCertificateStats(), el.certNameInput.value);
    global.LibraryCertificate.download(el.certCanvas, 'legendary-librarian-certificate-1080x1350.png');
  });

  el.btnCertClose.addEventListener('click', function () {
    audio.playClick();
    el.modalCertificate.classList.add('is-hidden');
  });

  el.btnCertCloseBottom.addEventListener('click', function () {
    audio.playClick();
    el.modalCertificate.classList.add('is-hidden');
  });

  // 모달 바깥 클릭 시 인증서 닫기
  el.modalCertificate.addEventListener('click', function (e) {
    if (e.target === el.modalCertificate) {
      el.modalCertificate.classList.add('is-hidden');
    }
  });

  // 테스트 및 QA 편의를 위한 읽기 전용 디버그 핸들 (전역 오염 최소화)
  global.__LIBRARY_GAME__ = {
    getState: function () {
      return {
        screen: state.screen,
        mode: state.mode,
        stageId: state.stageId,
        running: state.running,
        score: state.score,
        combo: state.combo,
        hearts: state.hearts,
        booksSorted: state.booksSorted,
        activeShelves: state.activeShelves.slice(),
        currentBook: state.currentBook
          ? {
              title: state.currentBook.title,
              targetCategory: state.currentBook.targetCategory,
              overdue: state.currentBook.overdue,
              stamped: state.currentBook.stamped,
              damaged: state.currentBook.damaged,
              taped: state.currentBook.taped,
              isReserved: state.currentBook.isReserved,
            }
          : null,
        noiseActive: state.noiseActive,
      };
    },
    getSave: function () {
      return loadSave();
    },
  };

  // 초기 렌더링
  renderMuteUI();
  renderHome();
})(window);
