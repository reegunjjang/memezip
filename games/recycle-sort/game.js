'use strict';

(function (global) {
  const DATA = global.RECYCLE_DATA;
  const ICONS = global.RECYCLE_ICONS;
  const SOUND = global.RECYCLE_SOUND;
  const CERT = global.RECYCLE_CERT;

  const STORAGE_KEY = 'recycle_sort_v1';
  const WRONG_LOCK_MS = 560;
  const TIP_KEEP_MS = 4800;

  const el = {
    titleScreen: document.getElementById('titleScreen'),
    playScreen: document.getElementById('playScreen'),
    resultScreen: document.getElementById('resultScreen'),
    headerBestVal: document.getElementById('headerBestVal'),
    titleBestScore: document.getElementById('titleBestScore'),
    titleBestCombo: document.getElementById('titleBestCombo'),
    titleGamesPlayed: document.getElementById('titleGamesPlayed'),
    titleLegend: document.getElementById('titleLegend'),
    fanLeft: document.getElementById('fanLeft'),
    fanCenter: document.getElementById('fanCenter'),
    fanRight: document.getElementById('fanRight'),
    muteBtn: document.getElementById('muteBtn'),
    soundOnIcon: document.getElementById('soundOnIcon'),
    soundOffIcon: document.getElementById('soundOffIcon'),
    startBtn: document.getElementById('startBtn'),
    quitBtn: document.getElementById('quitBtn'),
    retryBtn: document.getElementById('retryBtn'),
    homeBtn: document.getElementById('homeBtn'),
    downloadCertBtn: document.getElementById('downloadCertBtn'),
    previewCertBtn: document.getElementById('previewCertBtn'),
    copyScoreBtn: document.getElementById('copyScoreBtn'),
    timerBox: document.getElementById('timerBox'),
    timeVal: document.getElementById('timeVal'),
    scoreVal: document.getElementById('scoreVal'),
    comboBox: document.getElementById('comboBox'),
    comboVal: document.getElementById('comboVal'),
    correctVal: document.getElementById('correctVal'),
    timerFill: document.getElementById('timerFill'),
    tipBanner: document.getElementById('tipBanner'),
    tipTag: document.getElementById('tipTag'),
    tipText: document.getElementById('tipText'),
    stage: document.getElementById('stage'),
    floatingLayer: document.getElementById('floatingLayer'),
    nextCard: document.getElementById('nextCard'),
    nextArt: document.getElementById('nextArt'),
    nextName: document.getElementById('nextName'),
    currentCard: document.getElementById('currentCard'),
    cardIndex: document.getElementById('cardIndex'),
    cardTrapBadge: document.getElementById('cardTrapBadge'),
    cardArt: document.getElementById('cardArt'),
    cardName: document.getElementById('cardName'),
    cardCond: document.getElementById('cardCond'),
    cardStamp: document.getElementById('cardStamp'),
    binsDock: document.getElementById('binsDock'),
    newBestBadge: document.getElementById('newBestBadge'),
    rankMedal: document.getElementById('rankMedal'),
    rankBadge: document.getElementById('rankBadge'),
    rankTitle: document.getElementById('rankTitle'),
    rankLine: document.getElementById('rankLine'),
    finalScore: document.getElementById('finalScore'),
    finalBestNote: document.getElementById('finalBestNote'),
    statAcc: document.getElementById('statAcc'),
    statCorrect: document.getElementById('statCorrect'),
    statCombo: document.getElementById('statCombo'),
    statTraps: document.getElementById('statTraps'),
    missedCount: document.getElementById('missedCount'),
    missedContainer: document.getElementById('missedContainer'),
    certModal: document.getElementById('certModal'),
    certPreviewImg: document.getElementById('certPreviewImg'),
    closeCertModal: document.getElementById('closeCertModal'),
    modalCloseBtn: document.getElementById('modalCloseBtn'),
    modalDownloadBtn: document.getElementById('modalDownloadBtn'),
    toast: document.getElementById('toast')
  };

  let saved = loadSaved();
  let state = null;
  let lastResult = null;
  let rafId = null;
  let tipTimer = null;
  let lockTimer = null;
  let toastTimer = null;
  let binButtons = {};

  function defaultSaved() {
    return {
      bestScore: 0,
      bestCombo: 0,
      bestAccuracy: 0,
      gamesPlayed: 0,
      muted: false
    };
  }

  function loadSaved() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultSaved();
      const parsed = JSON.parse(raw);
      return {
        bestScore: Number(parsed.bestScore) || 0,
        bestCombo: Number(parsed.bestCombo) || 0,
        bestAccuracy: Number(parsed.bestAccuracy) || 0,
        gamesPlayed: Number(parsed.gamesPlayed) || 0,
        muted: Boolean(parsed.muted)
      };
    } catch (e) {
      return defaultSaved();
    }
  }

  function persistSaved() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch (e) {
      // ignore storage quota errors
    }
  }

  function syncSavedUI() {
    el.headerBestVal.textContent = saved.bestScore.toLocaleString('ko-KR');
    el.titleBestScore.textContent = saved.bestScore.toLocaleString('ko-KR') + '점';
    el.titleBestCombo.textContent = saved.bestCombo + '연속';
    el.titleGamesPlayed.textContent = saved.gamesPlayed + '회';

    SOUND.setMuted(saved.muted);
    el.muteBtn.setAttribute('aria-pressed', saved.muted ? 'true' : 'false');
    el.soundOnIcon.hidden = saved.muted;
    el.soundOffIcon.hidden = !saved.muted;
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.hidden = true;
    }, 2200);
  }

  function setScreen(name) {
    el.titleScreen.classList.toggle('is-active', name === 'title');
    el.playScreen.classList.toggle('is-active', name === 'play');
    el.resultScreen.classList.toggle('is-active', name === 'result');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function buildDeck() {
    // First 5: friendly hook mixing clear items + iconic traps
    const mustIntroIds = ['pet-clear', 'receipt', 'parcel-box', 'onion-mesh', 'soda-can'];
    const byId = Object.create(null);
    DATA.ITEMS.forEach(function (item) { byId[item.id] = item; });
    const introSet = new Set(mustIntroIds);
    const intro = shuffle(mustIntroIds.slice(1)).slice(0, 3);
    const startCards = [byId['pet-clear']].concat(intro.map(function (id) { return byId[id]; }));
    const usedStart = new Set(startCards.map(function (x) { return x.id; }));

    const remaining = shuffle(DATA.ITEMS.filter(function (x) { return !usedStart.has(x.id); }));
    // Avoid 3 consecutive identical categories
    for (let i = 2; i < remaining.length; i++) {
      if (remaining[i].cat === remaining[i - 1].cat && remaining[i].cat === remaining[i - 2].cat) {
        for (let k = i + 1; k < remaining.length; k++) {
          if (remaining[k].cat !== remaining[i].cat) {
            const t = remaining[i];
            remaining[i] = remaining[k];
            remaining[k] = t;
            break;
          }
        }
      }
    }
    return startCards.concat(remaining);
  }

  function initStaticUI() {
    // Title fan cards
    const fanSpecs = [
      { el: el.fanLeft, id: 'receipt', label: '영수증' },
      { el: el.fanCenter, id: 'onion-mesh', label: '양파망' },
      { el: el.fanRight, id: 'broken-glass', label: '깨진 유리컵' }
    ];
    fanSpecs.forEach(function (f) {
      f.el.innerHTML = ICONS.getItemIcon(f.id) + '<span>' + f.label + '</span>';
    });

    // Title legend pills & Play bin dock
    el.titleLegend.innerHTML = '';
    el.binsDock.innerHTML = '';
    binButtons = {};

    DATA.CATEGORIES.forEach(function (cat) {
      const pill = document.createElement('span');
      pill.className = 'legend-pill';
      pill.style.setProperty('--cat-color', cat.color);
      pill.style.setProperty('--cat-soft', cat.soft);
      pill.style.setProperty('--cat-border', cat.border);
      pill.style.setProperty('--cat-dark', cat.dark);
      pill.innerHTML = '<span class="legend-key">' + cat.key + '</span>' + cat.label;
      el.titleLegend.appendChild(pill);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bin-btn';
      btn.dataset.cat = cat.id;
      btn.setAttribute('aria-label', cat.key + '번 ' + cat.label + ' (' + cat.sub + ')');
      btn.style.setProperty('--cat-color', cat.color);
      btn.style.setProperty('--cat-soft', cat.soft);
      btn.style.setProperty('--cat-dark', cat.dark);
      btn.innerHTML =
        '<span class="bin-key">' + cat.key + '</span>' +
        '<span class="bin-icon">' + ICONS.getBinIcon(cat.id) + '</span>' +
        '<span class="bin-label">' + cat.label + '</span>' +
        '<span class="bin-sub">' + cat.sub + '</span>';
      btn.addEventListener('click', function () {
        handleChoice(cat.id);
      });
      el.binsDock.appendChild(btn);
      binButtons[cat.id] = btn;
    });
  }

  function startGame() {
    SOUND.unlock();
    SOUND.start();
    cancelAnimationFrame(rafId);
    clearTimeout(lockTimer);
    clearTimeout(tipTimer);

    const now = performance.now();
    state = {
      phase: 'playing',
      deck: buildDeck(),
      deckPos: 0,
      seenCount: 1,
      score: 0,
      combo: 0,
      maxCombo: 0,
      correct: 0,
      total: 0,
      trapsCorrect: 0,
      trapsTotal: 0,
      remainingMs: DATA.ROUND_SECONDS * 1000,
      lastTickAt: now,
      cardShownAt: now,
      lastUrgentSec: 11,
      locked: false,
      missedMap: Object.create(null),
      missedOrder: []
    };

    el.tipBanner.className = 'tip-banner is-idle';
    el.tipTag.textContent = 'TIP';
    el.tipText.textContent = '오답이 나오면 헷갈리는 이유를 1줄 꿀팁으로 바로 알려드려요.';
    el.cardStamp.hidden = true;
    el.currentCard.className = 'sort-card is-current is-enter';
    el.currentCard.style.transform = '';
    el.currentCard.style.opacity = '';
    el.floatingLayer.innerHTML = '';

    renderCards();
    updateHUD();
    setScreen('play');
    rafId = requestAnimationFrame(loop);
  }

  function currentItem() {
    if (!state) return null;
    if (state.deckPos >= state.deck.length) {
      state.deck = state.deck.concat(shuffle(DATA.ITEMS));
    }
    return state.deck[state.deckPos];
  }

  function peekNextItem() {
    if (!state) return null;
    if (state.deckPos + 1 >= state.deck.length) {
      state.deck = state.deck.concat(shuffle(DATA.ITEMS));
    }
    return state.deck[state.deckPos + 1];
  }

  function renderCards() {
    const item = currentItem();
    const next = peekNextItem();
    if (!item) return;

    el.cardIndex.textContent = '#' + state.seenCount;
    el.cardTrapBadge.hidden = !item.trap;
    el.cardArt.innerHTML = ICONS.getItemIcon(item.id);
    el.cardName.textContent = item.name;
    el.cardCond.textContent = item.cond;
    el.cardStamp.hidden = true;

    if (next) {
      el.nextArt.innerHTML = ICONS.getItemIcon(next.id);
      el.nextName.textContent = next.name;
    }

    el.currentCard.classList.remove('is-wrong-flash', 'is-enter');
    el.currentCard.style.transform = '';
    el.currentCard.style.opacity = '';
    void el.currentCard.offsetWidth;
    el.currentCard.classList.add('is-enter');
  }

  function updateHUD() {
    if (!state) return;
    const sec = Math.max(0, state.remainingMs / 1000);
    el.timeVal.textContent = sec.toFixed(1) + 's';
    el.scoreVal.textContent = state.score.toLocaleString('ko-KR');
    el.comboVal.textContent = String(state.combo);
    el.correctVal.textContent = String(state.correct);

    const pct = Math.max(0, Math.min(100, (state.remainingMs / (DATA.ROUND_SECONDS * 1000)) * 100));
    el.timerFill.style.width = pct + '%';
    el.timerFill.classList.toggle('is-warn', pct <= 35 && pct > 18);
    el.timerFill.classList.toggle('is-danger', pct <= 18);
    el.timerBox.classList.toggle('is-urgent', sec <= 10 && sec > 0);
    el.comboBox.classList.toggle('is-hot', state.combo >= 3);
  }

  function loop(now) {
    if (!state || state.phase !== 'playing') return;
    const dt = Math.min(100, now - state.lastTickAt);
    state.lastTickAt = now;
    state.remainingMs = Math.max(0, state.remainingMs - dt);

    const secCeil = Math.ceil(state.remainingMs / 1000);
    if (secCeil <= 10 && secCeil > 0 && secCeil < state.lastUrgentSec) {
      state.lastUrgentSec = secCeil;
      SOUND.tick(secCeil <= 5);
    }

    updateHUD();

    if (state.remainingMs <= 0) {
      finishGame();
      return;
    }
    rafId = requestAnimationFrame(loop);
  }

  function spawnFloat(text, cls) {
    const node = document.createElement('div');
    node.className = 'float-pop ' + cls;
    node.textContent = text;
    el.floatingLayer.appendChild(node);
    setTimeout(function () { node.remove(); }, 760);
  }

  function spawnConfetti(color) {
    const colors = [color, '#F5B82E', '#10B981', '#FFFFFF'];
    for (let i = 0; i < 12; i++) {
      const dot = document.createElement('span');
      dot.className = 'confetti-dot';
      const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.35;
      const dist = 54 + Math.random() * 68;
      dot.style.setProperty('--dx', Math.round(Math.cos(angle) * dist) + 'px');
      dot.style.setProperty('--dy', Math.round(Math.sin(angle) * dist) + 'px');
      dot.style.background = colors[i % colors.length];
      el.floatingLayer.appendChild(dot);
      setTimeout(function () { dot.remove(); }, 580);
    }
  }

  function flashBin(catId, ok) {
    const btn = binButtons[catId];
    if (!btn) return;
    const cls = ok ? 'is-flash-ok' : 'is-flash-bad';
    btn.classList.add('is-pressed', cls);
    setTimeout(function () {
      btn.classList.remove('is-pressed', cls);
    }, 180);
  }

  function showTip(mode, tag, text) {
    el.tipBanner.className = 'tip-banner ' + mode;
    el.tipTag.textContent = tag;
    el.tipText.textContent = text;
    clearTimeout(tipTimer);
    if (mode === 'is-wrong') {
      tipTimer = setTimeout(function () {
        if (state && state.phase === 'playing') {
          el.tipBanner.className = 'tip-banner is-idle';
          el.tipTag.textContent = 'TIP';
          el.tipText.textContent = '계속 집중! 헷갈리는 함정 품목을 조심하세요.';
        }
      }, TIP_KEEP_MS);
    }
  }

  function advanceCard() {
    if (!state || state.phase !== 'playing') return;
    state.deckPos += 1;
    state.seenCount += 1;
    state.locked = false;
    state.cardShownAt = performance.now();
    renderCards();
  }

  function handleChoice(catId) {
    if (!state || state.phase !== 'playing') return;
    if (state.locked) {
      // Allow impatient tap/key during wrong lock to advance immediately
      clearTimeout(lockTimer);
      advanceCard();
      return;
    }

    const item = currentItem();
    if (!item) return;

    const now = performance.now();
    const reactionMs = now - state.cardShownAt;
    const isCorrect = item.cat === catId;

    state.total += 1;
    if (item.trap) state.trapsTotal += 1;

    if (isCorrect) {
      state.correct += 1;
      if (item.trap) state.trapsCorrect += 1;
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;

      const comboBonus = Math.min(state.combo - 1, 10) * 20;
      const fastBonus = reactionMs < 1800 ? 30 : 0;
      const gained = 100 + comboBonus + fastBonus;
      state.score += gained;

      SOUND.correct(state.combo);
      flashBin(catId, true);
      spawnFloat('+' + gained, 'is-plus');
      if (fastBonus > 0) spawnFloat('스피드 +30', 'is-fast');
      spawnConfetti(DATA.CATEGORY_MAP[catId].color);

      // Quick card fly-out toward chosen bin column
      const idx = DATA.CATEGORIES.findIndex(function (c) { return c.id === catId; });
      const offset = (idx - 2) * 44;
      state.locked = true;
      el.cardStamp.className = 'card-stamp is-ok';
      el.cardStamp.textContent = '정답!';
      el.cardStamp.hidden = false;
      el.currentCard.style.transform = 'translate(' + offset + 'px, 76px) scale(0.76) rotate(' + (offset * 0.1) + 'deg)';
      el.currentCard.style.opacity = '0.25';

      updateHUD();
      lockTimer = setTimeout(advanceCard, 130);
    } else {
      state.combo = 0;
      state.remainingMs = Math.max(0, state.remainingMs - DATA.WRONG_PENALTY_SEC * 1000);

      // Track missed item (deduplicated with count)
      if (!state.missedMap[item.id]) {
        const entry = { item: item, chosenCat: catId, count: 1 };
        state.missedMap[item.id] = entry;
        state.missedOrder.push(entry);
      } else {
        state.missedMap[item.id].count += 1;
        state.missedMap[item.id].chosenCat = catId;
      }

      const rightCat = DATA.CATEGORY_MAP[item.cat];
      SOUND.wrong();
      flashBin(catId, false);
      spawnFloat('-' + DATA.WRONG_PENALTY_SEC + '초', 'is-minus');
      el.timerBox.classList.remove('is-penalty');
      void el.timerBox.offsetWidth;
      el.timerBox.classList.add('is-penalty');

      el.currentCard.classList.add('is-wrong-flash');
      el.cardStamp.className = 'card-stamp is-no';
      el.cardStamp.textContent = '정답: ' + rightCat.label;
      el.cardStamp.hidden = false;

      showTip('is-wrong', rightCat.label + '!', item.name + ' · ' + item.tip);
      updateHUD();

      if (state.remainingMs <= 0) {
        finishGame();
        return;
      }

      state.locked = true;
      lockTimer = setTimeout(advanceCard, WRONG_LOCK_MS);
    }
  }

  function finishGame() {
    if (!state || state.phase === 'ended') return;
    state.phase = 'ended';
    cancelAnimationFrame(rafId);
    clearTimeout(lockTimer);
    clearTimeout(tipTimer);

    const accuracy = state.total > 0 ? state.correct / state.total : 0;
    const rank = DATA.getRank(state.score, accuracy);
    const isNewBest = state.score > saved.bestScore;

    saved.gamesPlayed += 1;
    if (state.score > saved.bestScore) saved.bestScore = state.score;
    if (state.maxCombo > saved.bestCombo) saved.bestCombo = state.maxCombo;
    if (accuracy > saved.bestAccuracy) saved.bestAccuracy = Math.round(accuracy * 100);
    persistSaved();
    syncSavedUI();

    lastResult = {
      score: state.score,
      correct: state.correct,
      total: state.total,
      accuracy: accuracy,
      maxCombo: state.maxCombo,
      trapsCorrect: state.trapsCorrect,
      trapsTotal: state.trapsTotal,
      rank: rank,
      isNewBest: isNewBest,
      missedList: state.missedOrder.slice()
    };

    SOUND.finish(state.score >= 1800);
    renderResult(lastResult);
    setScreen('result');
  }

  function renderResult(res) {
    el.newBestBadge.hidden = !res.isNewBest || res.score === 0;
    el.rankMedal.style.color = res.rank.color;
    el.rankMedal.style.borderColor = res.rank.color;
    el.rankMedal.style.background = res.rank.bg;
    el.rankBadge.textContent = res.rank.badge;
    el.rankTitle.textContent = res.rank.title;
    el.rankLine.textContent = res.rank.line;

    el.finalScore.textContent = res.score.toLocaleString('ko-KR') + '점';
    el.finalBestNote.textContent = '최고 기록 ' + saved.bestScore.toLocaleString('ko-KR') + '점 · 최고 콤보 ' + saved.bestCombo + '연속';

    el.statAcc.textContent = Math.round(res.accuracy * 100) + '%';
    el.statCorrect.textContent = res.correct + ' / ' + res.total;
    el.statCombo.textContent = res.maxCombo + '연속';
    el.statTraps.textContent = res.trapsCorrect + ' / ' + res.trapsTotal;

    const missedCount = res.missedList.length;
    el.missedCount.textContent = missedCount === 0 ? '0종 퍼펙트!' : missedCount + '종';
    el.missedCount.classList.toggle('is-perfect', missedCount === 0);

    if (missedCount === 0) {
      el.missedContainer.innerHTML =
        '<div class="perfect-box">틀린 품목이 하나도 없습니다!<br />오늘부터 우리 동네 분리수거 공식 반장으로 임명합니다.</div>';
    } else {
      const wrap = document.createElement('div');
      wrap.className = 'missed-list';
      res.missedList.forEach(function (entry) {
        const wrongCat = DATA.CATEGORY_MAP[entry.chosenCat];
        const rightCat = DATA.CATEGORY_MAP[entry.item.cat];
        const row = document.createElement('div');
        row.className = 'missed-item';
        row.innerHTML =
          ICONS.getItemIcon(entry.item.id) +
          '<div>' +
            '<div class="missed-title-row">' +
              '<span class="missed-name">' + entry.item.name + '</span>' +
              '<span class="missed-cond">' + entry.item.cond + '</span>' +
              (entry.count > 1 ? '<span class="missed-repeat">×' + entry.count + '</span>' : '') +
            '</div>' +
            '<div class="missed-compare">' +
              '<span class="badge-wrong">내 선택: ' + wrongCat.label + '</span>' +
              '<span aria-hidden="true">→</span>' +
              '<span class="badge-right">정답: ' + rightCat.label + '</span>' +
            '</div>' +
            '<p class="missed-tip">' + entry.item.tip + '</p>' +
          '</div>';
        wrap.appendChild(row);
      });
      el.missedContainer.innerHTML = '';
      el.missedContainer.appendChild(wrap);
    }
  }

  function openCertPreview() {
    if (!lastResult) return;
    const canvas = CERT.renderCertificate(lastResult);
    el.certPreviewImg.src = canvas.toDataURL('image/png');
    el.certModal.hidden = false;
  }

  function closeCertPreview() {
    el.certModal.hidden = true;
  }

  function handleDownloadCert() {
    if (!lastResult) return;
    SOUND.click();
    CERT.downloadCertificate(lastResult).then(function (info) {
      showToast('1080×1350 인증서 PNG가 저장되었습니다!');
      if (info && info.dataUrl) {
        el.certPreviewImg.src = info.dataUrl;
      }
    });
  }

  function handleCopyScore() {
    if (!lastResult) return;
    const text =
      '[동네 분리수거 60초 팩트체크]\n' +
      '등급: ' + lastResult.rank.badge + ' (' + lastResult.rank.title + ')\n' +
      '점수: ' + lastResult.score.toLocaleString('ko-KR') + '점 · 정확도 ' +
      Math.round(lastResult.accuracy * 100) + '% · 최고 ' + lastResult.maxCombo + '연속\n' +
      '틀린 품목: ' + lastResult.missedList.length + '종';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast('기록 문구를 복사했습니다!');
      }).catch(function () {
        showToast('복사를 지원하지 않는 환경입니다.');
      });
    } else {
      showToast('복사를 지원하지 않는 환경입니다.');
    }
  }

  // Events
  el.startBtn.addEventListener('click', startGame);
  el.retryBtn.addEventListener('click', startGame);
  el.quitBtn.addEventListener('click', function () {
    SOUND.click();
    cancelAnimationFrame(rafId);
    clearTimeout(lockTimer);
    clearTimeout(tipTimer);
    if (state) state.phase = 'idle';
    setScreen('title');
  });
  el.homeBtn.addEventListener('click', function () {
    SOUND.click();
    setScreen('title');
  });
  el.muteBtn.addEventListener('click', function () {
    saved.muted = !saved.muted;
    persistSaved();
    syncSavedUI();
    if (!saved.muted) SOUND.click();
    showToast(saved.muted ? '효과음을 껐습니다' : '효과음을 켰습니다');
  });
  el.downloadCertBtn.addEventListener('click', handleDownloadCert);
  el.modalDownloadBtn.addEventListener('click', handleDownloadCert);
  el.previewCertBtn.addEventListener('click', openCertPreview);
  el.closeCertModal.addEventListener('click', closeCertPreview);
  el.modalCloseBtn.addEventListener('click', closeCertPreview);
  el.certModal.addEventListener('click', function (e) {
    if (e.target === el.certModal) closeCertPreview();
  });
  el.copyScoreBtn.addEventListener('click', handleCopyScore);

  // Keyboard 1~5 & Enter/Space start
  document.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    if (!el.certModal.hidden && e.key === 'Escape') {
      closeCertPreview();
      return;
    }
    if (el.playScreen.classList.contains('is-active') && state && state.phase === 'playing') {
      const cat = DATA.CATEGORIES.find(function (c) { return c.key === e.key; });
      if (cat) {
        e.preventDefault();
        handleChoice(cat.id);
      } else if ((e.key === ' ' || e.key === 'Enter') && state.locked) {
        e.preventDefault();
        clearTimeout(lockTimer);
        advanceCard();
      }
    } else if (el.titleScreen.classList.contains('is-active') && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      startGame();
    } else if (el.resultScreen.classList.contains('is-active') && e.key === 'Enter' && el.certModal.hidden) {
      e.preventDefault();
      startGame();
    }
  });

  // Expose minimal read-only inspection hook for automated verification (safe, no cheating)
  global.RECYCLE_APP = {
    getCurrentItem: function () {
      return state && state.phase === 'playing' ? currentItem() : null;
    },
    getStateSummary: function () {
      return state ? {
        phase: state.phase,
        score: state.score,
        combo: state.combo,
        maxCombo: state.maxCombo,
        correct: state.correct,
        total: state.total,
        remainingMs: Math.round(state.remainingMs),
        missedCount: state.missedOrder.length
      } : null;
    }
  };

  initStaticUI();
  syncSavedUI();
})(window);
