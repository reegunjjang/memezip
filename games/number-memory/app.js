(function () {
  'use strict';

  var STORAGE_KEY = 'memezip_number_memory_v1';
  var T = window.NumberMemoryTiers;
  var C = window.NumberMemoryCard;
  var A = window.NumberMemoryAudio;

  var DEFAULT_STORE = {
    bestDigits: 0,
    bestHardcoreDigits: 0,
    bestTierId: 'potato',
    totalPlays: 0,
    totalClearedRounds: 0,
    nickname: '',
    muted: false,
    history: []
  };

  function loadStore() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, DEFAULT_STORE, { history: [] });
      var parsed = JSON.parse(raw);
      return {
        bestDigits: Number(parsed.bestDigits) || 0,
        bestHardcoreDigits: Number(parsed.bestHardcoreDigits) || 0,
        bestTierId: typeof parsed.bestTierId === 'string' ? parsed.bestTierId : 'potato',
        totalPlays: Number(parsed.totalPlays) || 0,
        totalClearedRounds: Number(parsed.totalClearedRounds) || 0,
        nickname: typeof parsed.nickname === 'string' ? parsed.nickname.slice(0, 10) : '',
        muted: !!parsed.muted,
        history: Array.isArray(parsed.history) ? parsed.history.slice(0, 5) : []
      };
    } catch (e) {
      return Object.assign({}, DEFAULT_STORE, { history: [] });
    }
  }

  function saveStore(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // Ignore storage quota or private mode failures
    }
  }

  var store = loadStore();
  var audio = A.createAudio(store.muted);

  var state = {
    phase: 'start', // start | flash | input | clear | result
    mode: 'normal', // normal | hardcore
    round: 1,
    clearedDigits: 0,
    targetNumber: '',
    userInput: '',
    flashDurationMs: 1220,
    flashStartTs: 0,
    rafId: 0,
    lastTickSecond: -1,
    lastDiff: null,
    lastRunPayload: null,
    previousBestForMode: 0,
    tierUpInRound: false,
    prevTierId: 'potato',
    demoTimerId: 0,
    toastTimerId: 0
  };

  // DOM References
  var el = {
    headerBestDigits: document.getElementById('headerBestDigits'),
    muteBtn: document.getElementById('muteBtn'),
    soundOnIcon: document.getElementById('soundOnIcon'),
    soundOffIcon: document.getElementById('soundOffIcon'),

    views: {
      start: document.getElementById('viewStart'),
      flash: document.getElementById('viewFlash'),
      input: document.getElementById('viewInput'),
      clear: document.getElementById('viewClear'),
      result: document.getElementById('viewResult')
    },

    demoDigits: document.getElementById('demoDigits'),
    modeNormalBtn: document.getElementById('modeNormalBtn'),
    modeHardcoreBtn: document.getElementById('modeHardcoreBtn'),
    startBtn: document.getElementById('startBtn'),
    startTierBadge: document.getElementById('startTierBadge'),
    startTierName: document.getElementById('startTierName'),
    startRecordSub: document.getElementById('startRecordSub'),
    startCertBtn: document.getElementById('startCertBtn'),

    flashRoundPill: document.getElementById('flashRoundPill'),
    flashModeChip: document.getElementById('flashModeChip'),
    flashTierPill: document.getElementById('flashTierPill'),
    flashDigitsCount: document.getElementById('flashDigitsCount'),
    flashNumber: document.getElementById('flashNumber'),
    flashFuseFill: document.getElementById('flashFuseFill'),
    flashTimeLeft: document.getElementById('flashTimeLeft'),
    skipFlashBtn: document.getElementById('skipFlashBtn'),

    inputRoundPill: document.getElementById('inputRoundPill'),
    inputModeChip: document.getElementById('inputModeChip'),
    inputCountPill: document.getElementById('inputCountPill'),
    inputTargetLen: document.getElementById('inputTargetLen'),
    digitDisplayBox: document.getElementById('digitDisplayBox'),
    digitDisplayText: document.getElementById('digitDisplayText'),
    slotRow: document.getElementById('slotRow'),
    keypad: document.getElementById('keypad'),
    submitBtn: document.getElementById('submitBtn'),

    clearBurst: document.getElementById('clearBurst'),
    clearStatusTag: document.getElementById('clearStatusTag'),
    clearNumber: document.getElementById('clearNumber'),
    clearDigitsChip: document.getElementById('clearDigitsChip'),
    clearTierChip: document.getElementById('clearTierChip'),
    tierUpBanner: document.getElementById('tierUpBanner'),
    tierUpName: document.getElementById('tierUpName'),
    nextPreview: document.getElementById('nextPreview'),
    nextRoundBtn: document.getElementById('nextRoundBtn'),

    resultStatusTag: document.getElementById('resultStatusTag'),
    newBestPill: document.getElementById('newBestPill'),
    resultDigits: document.getElementById('resultDigits'),
    resultTierBadge: document.getElementById('resultTierBadge'),
    resultTierName: document.getElementById('resultTierName'),
    resultPercentile: document.getElementById('resultPercentile'),
    resultComment: document.getElementById('resultComment'),
    diffRoundLabel: document.getElementById('diffRoundLabel'),
    diffMatchCount: document.getElementById('diffMatchCount'),
    diffTargetCells: document.getElementById('diffTargetCells'),
    diffInputCells: document.getElementById('diffInputCells'),
    resultBestDigits: document.getElementById('resultBestDigits'),
    resultNextTier: document.getElementById('resultNextTier'),
    resultTotalPlays: document.getElementById('resultTotalPlays'),
    nicknameInput: document.getElementById('nicknameInput'),
    downloadCertBtn: document.getElementById('downloadCertBtn'),
    previewCertBtn: document.getElementById('previewCertBtn'),
    retryBtn: document.getElementById('retryBtn'),
    homeBtn: document.getElementById('homeBtn'),
    historyBox: document.getElementById('historyBox'),
    historyList: document.getElementById('historyList'),

    certModal: document.getElementById('certModal'),
    closeCertModalBtn: document.getElementById('closeCertModalBtn'),
    certPreviewImg: document.getElementById('certPreviewImg'),
    modalDownloadBtn: document.getElementById('modalDownloadBtn'),
    modalShareBtn: document.getElementById('modalShareBtn'),
    toast: document.getElementById('toast')
  };

  var latestCertCanvas = null;
  var latestCertFilename = 'memory-certificate.png';

  function showToast(msg) {
    if (state.toastTimerId) clearTimeout(state.toastTimerId);
    el.toast.textContent = msg;
    el.toast.hidden = false;
    state.toastTimerId = setTimeout(function () {
      el.toast.hidden = true;
    }, 2400);
  }

  function updateSoundUI() {
    var muted = audio.isMuted();
    el.soundOnIcon.hidden = muted;
    el.soundOffIcon.hidden = !muted;
    el.muteBtn.setAttribute('aria-pressed', String(muted));
    el.muteBtn.setAttribute('aria-label', muted ? '효과음 켜기' : '효과음 끄기');
  }

  function getBestOverall() {
    return Math.max(store.bestDigits, store.bestHardcoreDigits);
  }

  function getBestForMode(mode) {
    return mode === 'hardcore' ? store.bestHardcoreDigits : store.bestDigits;
  }

  function updateStartUI() {
    var bestAll = getBestOverall();
    el.headerBestDigits.textContent = String(bestAll);

    var modeBest = getBestForMode(state.mode);
    if (modeBest > 0 || store.totalPlays > 0) {
      var tier = T.getTierForDigits(modeBest);
      el.startTierBadge.textContent = tier.badge;
      el.startTierName.textContent = tier.name + ' (' + modeBest + '자리)';
      var modeName = state.mode === 'hardcore' ? '찰나 모드' : '일반 플래시';
      el.startRecordSub.textContent = modeName + ' 최고 기록 · 총 ' + store.totalPlays + '회 검정 완료';
      el.startCertBtn.hidden = false;
    } else {
      el.startTierBadge.textContent = 'Lv.0';
      el.startTierName.textContent = '아직 검정 기록이 없습니다';
      el.startRecordSub.textContent = '첫 기록을 남기고 인증서를 발급받으세요';
      el.startCertBtn.hidden = true;
    }
  }

  function showView(name) {
    state.phase = name;
    Object.keys(el.views).forEach(function (k) {
      el.views[k].hidden = k !== name;
    });
    if (name !== 'flash' && state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
  }

  function setMode(mode) {
    state.mode = mode === 'hardcore' ? 'hardcore' : 'normal';
    var isHard = state.mode === 'hardcore';
    el.modeNormalBtn.classList.toggle('is-active', !isHard);
    el.modeNormalBtn.setAttribute('aria-checked', String(!isHard));
    el.modeHardcoreBtn.classList.toggle('is-active', isHard);
    el.modeHardcoreBtn.setAttribute('aria-checked', String(isHard));
    updateStartUI();
  }

  function calcFlashFontSize(digits) {
    if (digits <= 3) return 'clamp(4rem, 18vw, 5.6rem)';
    if (digits <= 5) return 'clamp(3rem, 13vw, 4.2rem)';
    if (digits <= 7) return 'clamp(2.35rem, 10vw, 3.25rem)';
    if (digits <= 9) return 'clamp(1.95rem, 8.2vw, 2.75rem)';
    if (digits <= 12) return 'clamp(1.6rem, 6.8vw, 2.2rem)';
    if (digits <= 15) return 'clamp(1.32rem, 5.6vw, 1.85rem)';
    return 'clamp(1.1rem, 4.7vw, 1.55rem)';
  }

  function startDemoTicker() {
    if (state.demoTimerId) clearInterval(state.demoTimerId);
    state.demoTimerId = setInterval(function () {
      if (state.phase !== 'start') return;
      var sample = T.generateNumberString(5).split('').join(' ');
      el.demoDigits.textContent = sample;
    }, 2600);
  }

  function startGame() {
    audio.unlock();
    audio.startGame();
    state.round = 1;
    state.clearedDigits = 0;
    state.lastDiff = null;
    state.prevTierId = 'potato';
    state.previousBestForMode = getBestForMode(state.mode);
    beginRound(1);
  }

  function beginRound(roundNum) {
    state.round = roundNum;
    state.targetNumber = T.generateNumberString(roundNum);
    state.userInput = '';
    state.flashDurationMs = T.getFlashDurationMs(roundNum, state.mode);
    state.flashStartTs = performance.now();
    state.lastTickSecond = -1;

    var modeLabel = state.mode === 'hardcore' ? '찰나 ×0.6' : '일반 플래시';
    el.flashRoundPill.textContent = 'ROUND ' + roundNum;
    el.flashModeChip.textContent = modeLabel;
    el.flashTierPill.textContent = state.clearedDigits > 0
      ? T.getTierForDigits(state.clearedDigits).shortName + ' 달성'
      : '도전 시작';
    el.flashDigitsCount.textContent = roundNum + '자리';
    el.flashNumber.textContent = T.formatGroupedDigits(state.targetNumber);
    el.flashNumber.style.fontSize = calcFlashFontSize(roundNum);
    el.flashFuseFill.classList.remove('is-urgent');
    el.flashFuseFill.style.transform = 'scaleX(1)';
    el.flashTimeLeft.textContent = (state.flashDurationMs / 1000).toFixed(1) + '초 남음';

    showView('flash');
    audio.flashStart(roundNum);

    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.rafId = requestAnimationFrame(tickFlash);
  }

  function tickFlash(now) {
    if (state.phase !== 'flash') return;
    var elapsed = now - state.flashStartTs;
    var remaining = Math.max(0, state.flashDurationMs - elapsed);
    var ratio = remaining / state.flashDurationMs;

    el.flashFuseFill.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    el.flashTimeLeft.textContent = (remaining / 1000).toFixed(1) + '초 남음';

    if (ratio <= 0.3) {
      el.flashFuseFill.classList.add('is-urgent');
      var secStep = Math.ceil(remaining / 350);
      if (secStep !== state.lastTickSecond && remaining > 120) {
        state.lastTickSecond = secStep;
        audio.countdownTick();
      }
    }

    if (remaining <= 0) {
      enterInputPhase();
    } else {
      state.rafId = requestAnimationFrame(tickFlash);
    }
  }

  function enterInputPhase() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
    audio.flashHide();

    var modeLabel = state.mode === 'hardcore' ? '찰나 ×0.6' : '일반 플래시';
    el.inputRoundPill.textContent = 'ROUND ' + state.round;
    el.inputModeChip.textContent = modeLabel;
    el.inputTargetLen.textContent = String(state.round);

    renderInputDisplay();
    showView('input');
  }

  function renderInputDisplay() {
    var len = state.userInput.length;
    el.inputCountPill.textContent = len + ' / ' + state.round + '자리';
    el.digitDisplayText.textContent = T.formatGroupedDigits(state.userInput);

    // Render slot indicator dots (cap visual dots nicely for extreme rounds)
    var totalDots = Math.max(state.round, len);
    var frag = document.createDocumentFragment();
    for (var i = 0; i < totalDots; i++) {
      var dot = document.createElement('span');
      dot.className = 'slot-dot';
      if (i < len && i < state.round) {
        dot.classList.add('is-filled');
      } else if (i >= state.round) {
        dot.classList.add('is-overflow');
      }
      frag.appendChild(dot);
    }
    el.slotRow.innerHTML = '';
    el.slotRow.appendChild(frag);
  }

  function appendDigit(digitChar) {
    if (state.phase !== 'input') return;
    if (state.userInput.length >= 30) return;
    state.userInput += digitChar;
    audio.digitPress(digitChar);
    renderInputDisplay();
    pulseKeyButton('[data-key="' + digitChar + '"]');
  }

  function deleteDigit() {
    if (state.phase !== 'input') return;
    if (state.userInput.length === 0) return;
    state.userInput = state.userInput.slice(0, -1);
    audio.backspace();
    renderInputDisplay();
    pulseKeyButton('[data-action="backspace"]');
  }

  function clearInput() {
    if (state.phase !== 'input') return;
    if (state.userInput.length === 0) return;
    state.userInput = '';
    audio.clear();
    renderInputDisplay();
    pulseKeyButton('[data-action="clear"]');
  }

  function pulseKeyButton(selector) {
    var btn = el.keypad.querySelector(selector);
    if (!btn) return;
    btn.classList.add('is-pressed');
    setTimeout(function () {
      btn.classList.remove('is-pressed');
    }, 90);
  }

  function submitAnswer() {
    if (state.phase !== 'input') return;
    if (state.userInput.length === 0) {
      el.digitDisplayBox.classList.remove('shake');
      void el.digitDisplayBox.offsetWidth;
      el.digitDisplayBox.classList.add('shake');
      showToast('숫자를 한 자리 이상 입력해 주세요');
      return;
    }

    var diff = T.buildDiff(state.targetNumber, state.userInput);
    if (diff.exact) {
      handleRoundClear();
    } else {
      handleGameOver(diff);
    }
  }

  function spawnConfettiBurst() {
    var colors = ['#38F2AF', '#FFB830', '#E8C56E', '#60A5FA', '#FF4D6D'];
    el.clearBurst.innerHTML = '';
    for (var i = 0; i < 18; i++) {
      var dot = document.createElement('span');
      dot.className = 'burst-dot';
      var angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.25;
      var dist = 70 + Math.random() * 110;
      dot.style.background = colors[i % colors.length];
      dot.style.setProperty('--tx', Math.round(Math.cos(angle) * dist) + 'px');
      dot.style.setProperty('--ty', Math.round(Math.sin(angle) * dist) + 'px');
      dot.style.setProperty('--rot', Math.round(Math.random() * 320 - 160) + 'deg');
      el.clearBurst.appendChild(dot);
    }
  }

  function handleRoundClear() {
    var prevTier = T.getTierForDigits(state.clearedDigits);
    state.clearedDigits = state.round;
    var nextTier = T.getTierForDigits(state.clearedDigits);
    var leveledUp = nextTier.level > prevTier.level;
    state.tierUpInRound = leveledUp;

    store.totalClearedRounds += 1;
    saveStore(store);

    el.clearStatusTag.textContent = state.round + '자리 정답 통과!';
    el.clearNumber.textContent = T.formatGroupedDigits(state.targetNumber);
    el.clearDigitsChip.textContent = state.round + '자리 성공';
    el.clearTierChip.textContent = nextTier.badge + ' ' + nextTier.name;

    if (leveledUp) {
      el.tierUpBanner.hidden = false;
      el.tierUpName.textContent = nextTier.name;
      audio.tierUp();
    } else {
      el.tierUpBanner.hidden = true;
      audio.roundClear();
    }

    var nextLen = state.round + 1;
    var nextSec = (T.getFlashDurationMs(nextLen, state.mode) / 1000).toFixed(1);
    el.nextPreview.innerHTML = '다음은 <strong>' + nextLen + '자리</strong> · 노출 ' + nextSec + '초';

    showView('clear');
    spawnConfettiBurst();
  }

  function renderDiffCells(diff) {
    el.diffRoundLabel.textContent = diff.total + '자리 도전에서 오답';
    el.diffMatchCount.textContent = diff.correctCount + ' / ' + diff.total + ' 일치';

    var tFrag = document.createDocumentFragment();
    var uFrag = document.createDocumentFragment();

    diff.cells.forEach(function (cell) {
      var tc = document.createElement('span');
      tc.className = 'diff-cell is-target';
      tc.textContent = cell.target === '' ? '·' : cell.target;
      tFrag.appendChild(tc);

      var uc = document.createElement('span');
      uc.className = 'diff-cell is-' + cell.status;
      uc.textContent = cell.input === '' ? '–' : cell.input;
      uFrag.appendChild(uc);
    });

    el.diffTargetCells.innerHTML = '';
    el.diffTargetCells.appendChild(tFrag);
    el.diffInputCells.innerHTML = '';
    el.diffInputCells.appendChild(uFrag);
  }

  function renderHistory() {
    if (!store.history || store.history.length === 0) {
      el.historyBox.hidden = true;
      return;
    }
    el.historyBox.hidden = false;
    var frag = document.createDocumentFragment();
    store.history.forEach(function (item) {
      var li = document.createElement('li');
      li.className = 'history-item';
      var left = document.createElement('span');
      var modeStr = item.mode === 'hardcore' ? '찰나' : '일반';
      left.textContent = item.date + ' · ' + modeStr + ' · ' + item.tierName;
      var right = document.createElement('strong');
      right.textContent = item.digits + '자리';
      li.appendChild(left);
      li.appendChild(right);
      frag.appendChild(li);
    });
    el.historyList.innerHTML = '';
    el.historyList.appendChild(frag);
  }

  function formatShortDate(ts) {
    var d = new Date(ts);
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return m + '/' + day;
  }

  function handleGameOver(diff) {
    audio.fail();
    state.lastDiff = diff;

    var digits = state.clearedDigits;
    var tier = T.getTierForDigits(digits);
    var nextTier = T.getNextTier(digits);
    var modeBestBefore = getBestForMode(state.mode);
    var isNewBest = digits > modeBestBefore;
    var nowTs = Date.now();

    store.totalPlays += 1;
    if (state.mode === 'hardcore') {
      if (digits > store.bestHardcoreDigits) store.bestHardcoreDigits = digits;
    } else {
      if (digits > store.bestDigits) store.bestDigits = digits;
    }
    var bestAll = getBestOverall();
    store.bestTierId = T.getTierForDigits(bestAll).id;

    store.history.unshift({
      digits: digits,
      mode: state.mode,
      tierName: tier.shortName,
      date: formatShortDate(nowTs)
    });
    store.history = store.history.slice(0, 5);
    saveStore(store);

    state.lastRunPayload = {
      digits: digits,
      bestDigits: getBestForMode(state.mode),
      mode: state.mode,
      nickname: store.nickname || '',
      timestamp: nowTs,
      lastDiff: diff,
      certCode: T.makeCertCode(digits, state.mode, nowTs)
    };

    el.headerBestDigits.textContent = String(bestAll);
    el.newBestPill.hidden = !(isNewBest && digits > 0);
    el.resultStatusTag.textContent = digits === 0 ? '첫 라운드 탈락' : (state.round + '단계에서 종료');
    el.resultDigits.textContent = String(digits);
    el.resultTierBadge.textContent = tier.badge;
    el.resultTierName.textContent = tier.name;
    el.resultPercentile.textContent = '추정 상위 ' + tier.topPercent + '% · ' + (state.mode === 'hardcore' ? '찰나 플래시 ×0.6' : '일반 플래시');
    el.resultComment.textContent = tier.comment;
    el.resultBestDigits.textContent = getBestForMode(state.mode) + '자리';
    el.resultNextTier.textContent = nextTier ? (nextTier.min + '자리 ' + nextTier.shortName) : '최고 등급 달성!';
    el.resultTotalPlays.textContent = store.totalPlays + '회';
    el.nicknameInput.value = store.nickname;

    renderDiffCells(diff);
    renderHistory();

    showView('result');
    el.views.result.classList.remove('shake');
    void el.views.result.offsetWidth;
    el.views.result.classList.add('shake');
  }

  function buildCurrentCertPayload() {
    var nick = (el.nicknameInput.value || store.nickname || '').trim().slice(0, 10);
    if (nick !== store.nickname) {
      store.nickname = nick;
      saveStore(store);
    }
    if (state.lastRunPayload) {
      return Object.assign({}, state.lastRunPayload, {
        nickname: nick,
        bestDigits: getBestForMode(state.lastRunPayload.mode)
      });
    }
    var modeBest = getBestForMode(state.mode);
    return {
      digits: modeBest,
      bestDigits: modeBest,
      mode: state.mode,
      nickname: nick,
      timestamp: Date.now(),
      lastDiff: null,
      certCode: T.makeCertCode(modeBest, state.mode, Date.now())
    };
  }

  function generateCertificate() {
    var payload = buildCurrentCertPayload();
    latestCertCanvas = C.renderCertificateCanvas(payload);
    latestCertFilename = 'memory-certificate-' + payload.digits + 'digits-' + payload.mode + '.png';
    return { canvas: latestCertCanvas, filename: latestCertFilename, payload: payload };
  }

  function downloadCertificate() {
    try {
      var res = generateCertificate();
      audio.certReady();
      C.downloadCanvasPng(res.canvas, res.filename)
        .then(function () {
          showToast('인증서 PNG 저장 완료! (1080×1350)');
        })
        .catch(function () {
          showToast('저장에 실패했습니다. 미리보기를 길게 눌러 저장해 주세요');
        });
    } catch (e) {
      showToast('인증서 생성 중 오류가 발생했습니다');
    }
  }

  function openCertPreview() {
    try {
      var res = generateCertificate();
      el.certPreviewImg.src = res.canvas.toDataURL('image/png');
      el.certModal.hidden = false;
      audio.certReady();

      if (navigator.canShare && typeof File === 'function') {
        el.modalShareBtn.hidden = false;
      } else {
        el.modalShareBtn.hidden = true;
      }
    } catch (e) {
      showToast('미리보기를 열 수 없습니다');
    }
  }

  function closeCertPreview() {
    el.certModal.hidden = true;
  }

  function shareCertificate() {
    if (!latestCertCanvas || !latestCertCanvas.toBlob || !navigator.share) {
      downloadCertificate();
      return;
    }
    latestCertCanvas.toBlob(function (blob) {
      if (!blob) return;
      var file = new File([blob], latestCertFilename, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({
          title: '인간 기억력 한계 테스트 인증서',
          text: '숫자 플래시 기억력 검정 인증서를 공유합니다!',
          files: [file]
        }).catch(function () {});
      } else {
        downloadCertificate();
      }
    }, 'image/png');
  }

  // Event Wiring
  el.muteBtn.addEventListener('click', function () {
    var muted = audio.toggleMute();
    store.muted = muted;
    saveStore(store);
    updateSoundUI();
  });

  el.modeNormalBtn.addEventListener('click', function () {
    setMode('normal');
  });

  el.modeHardcoreBtn.addEventListener('click', function () {
    setMode('hardcore');
  });

  el.startBtn.addEventListener('click', startGame);
  el.startCertBtn.addEventListener('click', function () {
    state.lastRunPayload = null;
    openCertPreview();
  });

  el.skipFlashBtn.addEventListener('click', enterInputPhase);

  el.keypad.addEventListener('click', function (ev) {
    var btn = ev.target.closest('button');
    if (!btn) return;
    audio.unlock();
    var key = btn.getAttribute('data-key');
    var action = btn.getAttribute('data-action');
    if (key !== null) {
      appendDigit(key);
    } else if (action === 'backspace') {
      deleteDigit();
    } else if (action === 'clear') {
      clearInput();
    }
  });

  el.submitBtn.addEventListener('click', submitAnswer);

  el.nextRoundBtn.addEventListener('click', function () {
    audio.unlock();
    beginRound(state.round + 1);
  });

  el.nicknameInput.addEventListener('input', function () {
    store.nickname = el.nicknameInput.value.slice(0, 10);
    saveStore(store);
  });

  el.downloadCertBtn.addEventListener('click', downloadCertificate);
  el.previewCertBtn.addEventListener('click', openCertPreview);
  el.retryBtn.addEventListener('click', startGame);
  el.homeBtn.addEventListener('click', function () {
    updateStartUI();
    showView('start');
  });

  el.closeCertModalBtn.addEventListener('click', closeCertPreview);
  el.certModal.addEventListener('click', function (ev) {
    if (ev.target === el.certModal) closeCertPreview();
  });
  el.modalDownloadBtn.addEventListener('click', downloadCertificate);
  el.modalShareBtn.addEventListener('click', shareCertificate);

  // PC Keyboard Support
  document.addEventListener('keydown', function (ev) {
    // Allow normal typing in nickname field
    if (document.activeElement === el.nicknameInput) {
      if (ev.key === 'Escape') el.nicknameInput.blur();
      return;
    }

    if (!el.certModal.hidden) {
      if (ev.key === 'Escape') closeCertPreview();
      return;
    }

    if (state.phase === 'start') {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        startGame();
      }
      return;
    }

    if (state.phase === 'flash') {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        enterInputPhase();
      }
      return;
    }

    if (state.phase === 'input') {
      if (/^[0-9]$/.test(ev.key)) {
        ev.preventDefault();
        appendDigit(ev.key);
      } else if (ev.key === 'Backspace') {
        ev.preventDefault();
        deleteDigit();
      } else if (ev.key === 'Delete' || ev.key === 'Escape') {
        ev.preventDefault();
        clearInput();
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        submitAnswer();
      }
      return;
    }

    if (state.phase === 'clear') {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        beginRound(state.round + 1);
      }
      return;
    }

    if (state.phase === 'result') {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        startGame();
      }
    }
  });

  // Init
  updateSoundUI();
  setMode('normal');
  el.nicknameInput.value = store.nickname;
  startDemoTicker();
})();
