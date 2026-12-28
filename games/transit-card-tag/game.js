/* 「지하철 개찰구 교통카드 0.1초 태그 러시」 — Pure Vanilla JS Game Engine */
(function () {
  'use strict';

  const RECORD_KEY = 'transit_card_tag_records_v1';
  const GAME_DURATION = 60.0;

  /* 100% Original Fictional Card Catalog (Zero real brands/trademarks) */
  const TRANSIT_MAIN = {
    id: 'transit_main',
    kind: 'transit_main',
    name: '달빛패스',
    sub: '도시철도 교통',
    pill: '교통',
    emoji: '🌙',
    theme: 'theme-transit-main',
    hasChip: true
  };

  const TRANSIT_BACKUP = {
    id: 'transit_backup',
    kind: 'transit_backup',
    name: '구름카드',
    sub: '예비 교통카드',
    pill: '예비',
    emoji: '☁️',
    theme: 'theme-transit-backup',
    hasChip: true
  };

  const DECOYS = [
    {
      id: 'employee',
      kind: 'decoy',
      name: '사원증',
      sub: '(주)한결상사',
      pill: '출입',
      emoji: '🪪',
      theme: 'theme-employee',
      hasChip: false,
      errMsg: '사원증은 안 찍혀요!'
    },
    {
      id: 'library',
      kind: 'decoy',
      name: '도서관증',
      sub: '푸른숲 구립',
      pill: '도서',
      emoji: '📚',
      theme: 'theme-library',
      hasChip: false,
      errMsg: '책 빌리는 카드예요!'
    },
    {
      id: 'point',
      kind: 'decoy',
      name: '포인트카드',
      sub: '달달베이커리',
      pill: '적립',
      emoji: '🥐',
      theme: 'theme-point',
      hasChip: false,
      errMsg: '스탬프 7개 적립중!'
    },
    {
      id: 'phone',
      kind: 'decoy',
      name: '휴대폰',
      sub: 'NFC 꺼짐',
      pill: 'OFF',
      emoji: '📱',
      theme: 'theme-phone',
      hasChip: false,
      errMsg: 'NFC가 꺼져 있어요!'
    },
    {
      id: 'gym',
      kind: 'decoy',
      name: '헬스장권',
      sub: '튼튼짐 3개월',
      pill: '회원',
      emoji: '💪',
      theme: 'theme-gym',
      hasChip: false,
      errMsg: '운동하러 가는 거 아님!'
    }
  ];

  const CROWD_CALM = ['출근길 08:47', '순조로운 흐름!', '열차 곧 도착', '좋아요 빨라요~'];
  const CROWD_WARN = ['아 좀 빨리요!', '8시 52분 놓쳐요!', '지갑 좀 비켜봐요…', '뒷줄 밀려요!'];
  const CROWD_DANGER = ['비켜주세요!!', '삐빅 소리 무섭네!', '문이 닫힙니다!!', '아 지각 확정이다!'];
  const CROWD_FEVER = ['오 개찰구 고수!', '빛의 속도네ㄷㄷ', '박수 쳐야겠다', '전설의 출근러!'];

  const sound = new window.TransitSound();

  /* DOM Cache */
  const el = {
    app: document.getElementById('app'),
    timerBox: document.getElementById('timerBox'),
    timerText: document.getElementById('timerText'),
    scoreText: document.getElementById('scoreText'),
    comboBox: document.getElementById('comboBox'),
    comboText: document.getElementById('comboText'),
    bestText: document.getElementById('bestText'),
    muteBtn: document.getElementById('muteBtn'),
    muteIcon: document.getElementById('muteIcon'),
    crowdLane: document.querySelector('.crowd-lane'),
    crowdBubble: document.getElementById('crowdBubble'),
    pressureFill: document.getElementById('pressureFill'),
    gateNumBadge: document.getElementById('gateNumBadge'),
    modeBadge: document.getElementById('modeBadge'),
    lastSpeedBadge: document.getElementById('lastSpeedBadge'),
    turnstileWrap: document.getElementById('turnstileWrap'),
    turnstileBody: document.getElementById('turnstileBody'),
    ledScreen: document.getElementById('ledScreen'),
    ledMain: document.getElementById('ledMain'),
    ledSub: document.getElementById('ledSub'),
    readerPad: document.getElementById('readerPad'),
    readerLabel: document.getElementById('readerLabel'),
    overlapOverlay: document.getElementById('overlapOverlay'),
    peelBtn: document.getElementById('peelBtn'),
    overlapTopName: document.getElementById('overlapTopName'),
    rechargeOverlay: document.getElementById('rechargeOverlay'),
    rechargeBtn: document.getElementById('rechargeBtn'),
    rechargeDots: document.getElementById('rechargeDots'),
    rechargeCount: document.getElementById('rechargeCount'),
    gateArrow: document.getElementById('gateArrow'),
    fxLayer: document.getElementById('fxLayer'),
    walletGrid: document.getElementById('walletGrid'),
    walletTip: document.getElementById('walletTip'),
    startScreen: document.getElementById('startScreen'),
    startBtn: document.getElementById('startBtn'),
    startBestVal: document.getElementById('startBestVal'),
    startFastVal: document.getElementById('startFastVal'),
    resultScreen: document.getElementById('resultScreen'),
    resultRankPill: document.getElementById('resultRankPill'),
    newBestBadge: document.getElementById('newBestBadge'),
    resultTitle: document.getElementById('resultTitle'),
    resultSubtitle: document.getElementById('resultSubtitle'),
    resScore: document.getElementById('resScore'),
    resPassed: document.getElementById('resPassed'),
    resCombo: document.getElementById('resCombo'),
    resFastest: document.getElementById('resFastest'),
    resEvents: document.getElementById('resEvents'),
    resMistakes: document.getElementById('resMistakes'),
    resBestScore: document.getElementById('resBestScore'),
    resBestFast: document.getElementById('resBestFast'),
    retryBtn: document.getElementById('retryBtn'),
    certBtn: document.getElementById('certBtn'),
    certFeedback: document.getElementById('certFeedback'),
    certPreviewImg: document.getElementById('certPreviewImg')
  };

  /* Persistence */
  function loadRecords() {
    try {
      const raw = localStorage.getItem(RECORD_KEY);
      if (!raw) throw new Error('empty');
      const parsed = JSON.parse(raw);
      return {
        bestScore: Number(parsed.bestScore) || 0,
        bestPassed: Number(parsed.bestPassed) || 0,
        bestCombo: Number(parsed.bestCombo) || 0,
        fastestMs: parsed.fastestMs ? Number(parsed.fastestMs) : null,
        playCount: Number(parsed.playCount) || 0
      };
    } catch (_) {
      return { bestScore: 0, bestPassed: 0, bestCombo: 0, fastestMs: null, playCount: 0 };
    }
  }

  function saveRecords(rec) {
    try {
      localStorage.setItem(RECORD_KEY, JSON.stringify(rec));
    } catch (_) {}
  }

  let records = loadRecords();

  /* Game State */
  const state = {
    phase: 'start', // 'start' | 'playing' | 'gameover'
    timeLeft: GAME_DURATION,
    score: 0,
    combo: 0,
    maxCombo: 0,
    passed: 0,
    mistakes: 0,
    eventsCleared: 0,
    fastestMs: 99999,
    gateNumber: 0,
    gateMode: 'normal', // 'normal' | 'transfer' | 'overlap' | 'low_balance' | 'already_used'
    gateSubState: 'ready', // 'ready' | 'need_peel' | 'need_recharge' | 'need_backup' | 'transition'
    rechargeProgress: 0,
    gateStartAt: 0,
    pressure: 0, // 0..100
    lastSecondTick: 60,
    cards: [],
    lastResultStats: null,
    dragState: null,
    peelDrag: null,
    rafId: null,
    lastFrameTs: 0,
    nextGateTimeout: null
  };

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function updateMuteUI() {
    const m = sound.isMuted();
    el.muteIcon.textContent = m ? '🔇' : '🔊';
    el.muteBtn.setAttribute('aria-pressed', String(m));
  }

  function updateBestUI() {
    el.bestText.textContent = records.bestScore.toLocaleString();
    el.startBestVal.textContent = `${records.bestScore.toLocaleString()}점`;
    el.startFastVal.textContent = records.fastestMs ? `${(records.fastestMs / 1000).toFixed(2)}초` : '-';
  }

  function updateHUD() {
    el.timerText.textContent = Math.max(0, state.timeLeft).toFixed(1);
    el.timerBox.classList.toggle('urgent', state.phase === 'playing' && state.timeLeft <= 10);
    el.scoreText.textContent = state.score.toLocaleString();
    el.comboText.textContent = `${state.combo}x`;
    el.comboBox.classList.toggle('hot', state.combo >= 5);
    el.app.classList.toggle('fever', state.combo >= 10 && state.phase === 'playing');
  }

  function updateCrowdUI() {
    const pct = Math.max(0, Math.min(100, state.pressure));
    el.pressureFill.style.width = `${pct}%`;
    el.crowdLane.classList.toggle('warn', pct >= 48 && pct < 76);
    el.crowdLane.classList.toggle('danger', pct >= 76);
  }

  function setCrowdBubble(text) {
    el.crowdBubble.textContent = text;
  }

  function setLED(main, sub, variant = 'ok') {
    el.ledMain.textContent = main;
    el.ledSub.textContent = sub;
    el.ledScreen.classList.remove('state-err', 'state-warn', 'state-transfer', 'state-swap');
    if (variant === 'err') el.ledScreen.classList.add('state-err');
    else if (variant === 'warn') el.ledScreen.classList.add('state-warn');
    else if (variant === 'transfer') el.ledScreen.classList.add('state-transfer');
    else if (variant === 'swap') el.ledScreen.classList.add('state-swap');
  }

  function pulseTurnstile(cls, duration = 260) {
    el.turnstileBody.classList.remove('ok', 'err', 'warn', 'transfer');
    void el.turnstileBody.offsetWidth;
    el.turnstileBody.classList.add(cls);
    setTimeout(() => {
      el.turnstileBody.classList.remove(cls);
    }, duration);
  }

  function spawnFloatMsg(text, kind = 'good') {
    const node = document.createElement('div');
    node.className = `float-msg ${kind}`;
    node.textContent = text;
    el.fxLayer.appendChild(node);
    setTimeout(() => node.remove(), 800);
  }

  function spawnSparks(color = '#34d399', count = 12) {
    for (let i = 0; i < count; i++) {
      const sp = document.createElement('span');
      sp.className = 'spark';
      sp.style.background = color;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const dist = 46 + Math.random() * 68;
      sp.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      sp.style.setProperty('--dy', `${Math.sin(angle) * dist - 14}px`);
      el.fxLayer.appendChild(sp);
      setTimeout(() => sp.remove(), 580);
    }
  }

  function animateFlyToReader(cardEl) {
    if (!cardEl) return;
    const from = cardEl.getBoundingClientRect();
    const to = el.readerPad.getBoundingClientRect();
    const clone = cardEl.cloneNode(true);
    clone.classList.add('flying-card');
    clone.style.left = `${from.left}px`;
    clone.style.top = `${from.top}px`;
    clone.style.width = `${from.width}px`;
    clone.style.height = `${from.height}px`;
    document.body.appendChild(clone);

    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);

    requestAnimationFrame(() => {
      clone.style.transform = `translate(${dx}px, ${dy}px) scale(0.86) rotate(-6deg)`;
      clone.style.opacity = '0.2';
    });
    setTimeout(() => clone.remove(), 220);
  }

  /* Decide Gate Mode with paced variety & guaranteed fun surprise exposure */
  function pickNextGateMode(gateNum) {
    if (gateNum <= 2) return 'normal';
    if (gateNum === 3) return 'transfer';
    if (gateNum === 4) return 'overlap';
    if (gateNum === 5) return 'low_balance';
    if (gateNum === 6) return 'already_used';

    const r = Math.random();
    if (r < 0.40) return 'normal';
    if (r < 0.56) return 'transfer';
    if (r < 0.72) return 'overlap';
    if (r < 0.86) return 'low_balance';
    return 'already_used';
  }

  function buildWalletCards(mode) {
    const decoyPool = shuffle(DECOYS);
    if (mode === 'already_used') {
      // 3 decoys + main transit + backup transit
      return shuffle([TRANSIT_MAIN, TRANSIT_BACKUP, decoyPool[0], decoyPool[1], decoyPool[2]]);
    }
    // 4 decoys + main transit
    return shuffle([TRANSIT_MAIN, decoyPool[0], decoyPool[1], decoyPool[2], decoyPool[3]]);
  }

  function renderWallet() {
    el.walletGrid.innerHTML = '';
    state.cards.forEach((card, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `wallet-card ${card.theme}`;
      btn.dataset.slot = String(idx);
      btn.dataset.kind = card.kind;
      btn.setAttribute('aria-label', `${idx + 1}번 ${card.name} ${card.sub}`);

      const isDisabledMain =
        state.gateMode === 'already_used' &&
        state.gateSubState === 'need_backup' &&
        card.kind === 'transit_main';

      const isHintBackup =
        state.gateMode === 'already_used' &&
        state.gateSubState === 'need_backup' &&
        card.kind === 'transit_backup';

      if (isDisabledMain) btn.classList.add('card-disabled');
      if (isHintBackup) btn.classList.add('card-hint-backup');

      btn.innerHTML = `
        <span class="key-num">${idx + 1}</span>
        <div class="card-top">
          <span class="card-pill">${card.pill}</span>
        </div>
        <div class="card-art">
          ${card.hasChip ? '<span class="card-chip"></span>' : '<span></span>'}
          <span class="card-emoji">${card.emoji}</span>
        </div>
        <div class="card-bottom">
          <span class="card-name">${card.name}</span>
          <span class="card-sub">${card.sub}</span>
        </div>
      `;

      attachCardPointerHandlers(btn, idx);
      el.walletGrid.appendChild(btn);
    });
  }

  function attachCardPointerHandlers(btn, slotIdx) {
    btn.addEventListener('pointerdown', (e) => {
      if (state.phase !== 'playing' || state.gateSubState === 'transition') return;
      sound.ensure();
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (_) {}

      const startX = e.clientX;
      const startY = e.clientY;
      state.dragState = { slotIdx, pointerId: e.pointerId, startX, startY, moved: false, btn };

      const onMove = (me) => {
        if (!state.dragState || me.pointerId !== e.pointerId) return;
        const dx = me.clientX - startX;
        const dy = me.clientY - startY;
        if (Math.hypot(dx, dy) > 10) {
          state.dragState.moved = true;
          btn.style.zIndex = '40';
          btn.style.transition = 'none';
          btn.style.transform = `translate(${dx}px, ${dy}px) scale(1.06)`;
          el.readerPad.classList.toggle('drop-hot', isPointNearReader(me.clientX, me.clientY) || dy < -60);
        }
      };

      const finish = (ue, cancelled = false) => {
        btn.removeEventListener('pointermove', onMove);
        btn.removeEventListener('pointerup', onUp);
        btn.removeEventListener('pointercancel', onCancel);
        el.readerPad.classList.remove('drop-hot');

        btn.style.zIndex = '';
        btn.style.transition = '';
        btn.style.transform = '';

        const ds = state.dragState;
        state.dragState = null;
        if (!ds || cancelled) return;

        const dy = ue.clientY - startY;
        const droppedOnReader = isPointNearReader(ue.clientX, ue.clientY) || dy < -58;
        if (!ds.moved || droppedOnReader) {
          handleCardSelection(slotIdx, btn);
        }
      };

      const onUp = (ue) => finish(ue, false);
      const onCancel = (ce) => finish(ce, true);

      btn.addEventListener('pointermove', onMove);
      btn.addEventListener('pointerup', onUp);
      btn.addEventListener('pointercancel', onCancel);
    });
  }

  function isPointNearReader(x, y) {
    const r = el.readerPad.getBoundingClientRect();
    const pad = 28;
    return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
  }

  /* Overlap decoy peel interactions (click, swipe/drag, Space) */
  function setupPeelButton() {
    el.peelBtn.addEventListener('pointerdown', (e) => {
      if (state.phase !== 'playing' || state.gateSubState !== 'need_peel') return;
      sound.ensure();
      e.preventDefault();
      state.peelDrag = { startX: e.clientX, startY: e.clientY, pointerId: e.pointerId };
      try { el.peelBtn.setPointerCapture(e.pointerId); } catch (_) {}

      const onMove = (me) => {
        if (!state.peelDrag || me.pointerId !== e.pointerId) return;
        const dx = me.clientX - state.peelDrag.startX;
        const dy = me.clientY - state.peelDrag.startY;
        const top = document.getElementById('overlapTopCard');
        if (top) top.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx * 0.12}deg)`;
      };

      const onUp = () => {
        el.peelBtn.removeEventListener('pointermove', onMove);
        el.peelBtn.removeEventListener('pointerup', onUp);
        el.peelBtn.removeEventListener('pointercancel', onUp);
        const top = document.getElementById('overlapTopCard');
        if (top) top.style.transform = '';
        state.peelDrag = null;
        peelOverlappingCard();
      };

      el.peelBtn.addEventListener('pointermove', onMove);
      el.peelBtn.addEventListener('pointerup', onUp);
      el.peelBtn.addEventListener('pointercancel', onUp);
    });
    el.peelBtn.addEventListener('click', () => {
      if (state.phase === 'playing' && state.gateSubState === 'need_peel') {
        sound.ensure();
        peelOverlappingCard();
      }
    });
  }

  function peelOverlappingCard() {
    if (state.phase !== 'playing' || state.gateSubState !== 'need_peel') return;
    sound.playPeelCard();
    state.gateSubState = 'ready';
    state.eventsCleared++;
    state.pressure = Math.max(0, state.pressure - 18);
    el.overlapOverlay.classList.add('hidden');
    setLED('겹친 카드 제거 완료!', '이제 진짜 교통카드를 태그하세요!', 'ok');
    el.readerLabel.textContent = '달빛패스 태그';
    el.walletTip.textContent = '좋아요! 달빛패스 태그!';
    spawnFloatMsg('스윽! 분리 완료', 'good');
    spawnSparks('#fbbf24', 10);
  }

  /* Recharge rapid-tap mechanic */
  function setupRechargeButton() {
    el.rechargeBtn.addEventListener('click', () => {
      if (state.phase !== 'playing' || state.gateSubState !== 'need_recharge') return;
      sound.ensure();
      tapRecharge();
    });
  }

  function updateRechargeDots() {
    const dots = el.rechargeDots.querySelectorAll('.dot');
    dots.forEach((d, i) => d.classList.toggle('filled', i < state.rechargeProgress));
    const remain = Math.max(0, 3 - state.rechargeProgress);
    el.rechargeCount.textContent = remain > 0 ? `${remain}번 더 탭! (Space)` : '충전 완료!';
  }

  function tapRecharge() {
    if (state.phase !== 'playing' || state.gateSubState !== 'need_recharge') return;
    state.rechargeProgress++;
    sound.playRechargeTap(state.rechargeProgress);
    updateRechargeDots();
    state.pressure = Math.max(0, state.pressure - 8);

    if (state.rechargeProgress >= 3) {
      el.rechargeOverlay.classList.add('hidden');
      state.eventsCleared++;
      sound.playRechargeDone();
      completeGate(true, '충전 완료! 삑!');
    } else {
      spawnFloatMsg(`+${(state.rechargeProgress * 1667).toLocaleString()}원`, 'warn');
    }
  }

  /* Spawn Next Turnstile Gate */
  function nextGate() {
    if (state.phase !== 'playing') return;

    state.gateNumber++;
    state.gateMode = pickNextGateMode(state.gateNumber);
    state.gateSubState = state.gateMode === 'overlap' ? 'need_peel' : 'ready';
    state.rechargeProgress = 0;
    state.gateStartAt = performance.now();
    state.pressure = Math.max(0, state.pressure - 22);
    state.cards = buildWalletCards(state.gateMode);

    el.turnstileWrap.classList.remove('open');
    el.overlapOverlay.classList.add('hidden');
    el.rechargeOverlay.classList.add('hidden');
    el.readerPad.classList.toggle('transfer-mode', state.gateMode === 'transfer');

    el.gateNumBadge.textContent = `GATE #${state.gateNumber}`;
    el.modeBadge.className = `mode-badge ${state.gateMode}`;
    el.walletTip.classList.remove('swap');

    if (state.gateMode === 'normal') {
      el.modeBadge.textContent = '일반 통과';
      setLED('교통카드를 대주세요', '지갑에서 달빛패스를 빠르게 선택!', 'ok');
      el.readerLabel.textContent = '여기에 태그';
      el.walletTip.textContent = '진짜 교통카드를 찾으세요!';
    } else if (state.gateMode === 'transfer') {
      el.modeBadge.textContent = '환승 보너스 2x';
      setLED('환승 게이트 대기 중!', '지금 태그하면 점수 2배 + 1.5초!', 'transfer');
      el.readerLabel.textContent = '환승 태그!';
      el.walletTip.textContent = '환승 찬스! 서두르세요!';
    } else if (state.gateMode === 'overlap') {
      el.modeBadge.textContent = '카드 겹침 돌발';
      const decoyName = pickRandom(['포인트카드', '사원증', '도서관증']);
      el.overlapTopName.textContent = decoyName;
      el.overlapOverlay.classList.remove('hidden');
      setLED('카드를 한 장만 대주세요!', '겹친 가짜 카드를 먼저 떼어내세요!', 'warn');
      el.readerLabel.textContent = '분리 필요';
      el.walletTip.textContent = '단말기 위 겹친 카드 떼기!';
      setCrowdBubble('앗 카드 두 장 겹쳤다!');
    } else if (state.gateMode === 'low_balance') {
      el.modeBadge.textContent = '잔액 체크 주의';
      setLED('교통카드를 대주세요', '잔액이 간당간당해 보여요…', 'ok');
      el.readerLabel.textContent = '여기에 태그';
      el.walletTip.textContent = '달빛패스로 태그해 보세요!';
    } else if (state.gateMode === 'already_used') {
      el.modeBadge.textContent = '중복 태그 주의';
      setLED('교통카드를 대주세요', '혹시 이미 찍은 카드일지도?', 'ok');
      el.readerLabel.textContent = '여기에 태그';
      el.walletTip.textContent = '달빛패스 또는 예비카드 확인!';
    }

    if (state.combo >= 10) {
      setCrowdBubble(pickRandom(CROWD_FEVER));
    } else if (state.gateMode !== 'overlap') {
      setCrowdBubble(pickRandom(CROWD_CALM));
    }

    renderWallet();
    updateCrowdUI();
  }

  /* Handle Selecting / Tagging a Wallet Card */
  function handleCardSelection(slotIdx, cardEl) {
    if (state.phase !== 'playing' || state.gateSubState === 'transition') return;
    const card = state.cards[slotIdx];
    if (!card) return;

    // 1. If overlapping card still needs to be peeled first
    if (state.gateSubState === 'need_peel') {
      sound.playErrorBeep();
      pulseTurnstile('warn', 240);
      setLED('카드를 한 장만 대주세요!', '먼저 단말기 위 겹친 카드를 떼어내세요!', 'warn');
      spawnFloatMsg('한 장만 대주세요!', 'warn');
      state.pressure = Math.min(100, state.pressure + 12);
      updateCrowdUI();
      return;
    }

    // 2. If recharge overlay is active
    if (state.gateSubState === 'need_recharge') {
      tapRecharge();
      return;
    }

    // 3. Already-used mode waiting specifically for backup card
    if (state.gateSubState === 'need_backup') {
      if (card.kind === 'transit_backup') {
        animateFlyToReader(cardEl);
        state.eventsCleared++;
        completeGate(true, '예비 카드 통과!');
        return;
      }
      if (card.kind === 'transit_main') {
        sound.playAlreadyUsed();
        triggerCardMistake(cardEl, '이미 처리된 카드입니다! 구름카드 선택!');
        return;
      }
      triggerCardMistake(cardEl, card.errMsg);
      return;
    }

    // 4. Normal / Transfer / First tap of Low-Balance / Already-Used
    if (card.kind === 'decoy') {
      triggerCardMistake(cardEl, card.errMsg);
      return;
    }

    if (card.kind === 'transit_backup' && state.gateMode === 'already_used') {
      // Clever player guessed backup card right away!
      animateFlyToReader(cardEl);
      state.eventsCleared++;
      completeGate(true, '센스 만점! 예비 카드 통과!');
      return;
    }

    if (card.kind === 'transit_main') {
      animateFlyToReader(cardEl);
      if (state.gateMode === 'low_balance') {
        // Trigger authentic low balance interruption!
        state.gateSubState = 'need_recharge';
        state.rechargeProgress = 0;
        sound.playLowBalance();
        pulseTurnstile('err', 260);
        setLED('잔액이 부족합니다!', '300원 남음 · 빠른 충전 3회 탭!', 'err');
        el.rechargeOverlay.classList.remove('hidden');
        updateRechargeDots();
        el.walletTip.textContent = '단말기 [빠른 충전] 3번 탭!';
        setCrowdBubble('헐 잔액 부족이래!');
        spawnFloatMsg('잔액이 부족합니다!', 'err');
        return;
      }
      if (state.gateMode === 'already_used') {
        // Trigger already processed card -> swap to backup!
        state.gateSubState = 'need_backup';
        sound.playAlreadyUsed();
        pulseTurnstile('warn', 280);
        setLED('이미 처리된 카드입니다!', '지갑의 예비 [구름카드]로 교체하세요!', 'swap');
        el.walletTip.textContent = '예비 [구름카드]를 태그하세요!';
        el.walletTip.classList.add('swap');
        setCrowdBubble('다른 카드로 빨리 대요!');
        spawnFloatMsg('이미 처리된 카드!', 'warn');
        renderWallet();
        return;
      }
      // Clean normal or transfer pass!
      completeGate(false, null);
    }
  }

  function triggerCardMistake(cardEl, msg) {
    sound.playErrorBeep();
    state.mistakes++;
    state.combo = 0;
    state.score = Math.max(0, state.score - 50);
    state.pressure = Math.min(100, state.pressure + 24);

    pulseTurnstile('err', 300);
    if (cardEl) {
      cardEl.classList.remove('card-shake');
      void cardEl.offsetWidth;
      cardEl.classList.add('card-shake');
    }

    setLED('삐빅! 카드를 다시 대주세요', msg || '진짜 교통카드가 아니에요!', 'err');
    setCrowdBubble(pickRandom(CROWD_DANGER));
    spawnFloatMsg(`삐빅! -50`, 'err');
    spawnSparks('#ef4444', 8);
    updateHUD();
    updateCrowdUI();
  }

  function completeGate(isEventBonus, customMsg) {
    state.gateSubState = 'transition';
    const elapsedMs = Math.max(110, Math.round(performance.now() - state.gateStartAt));
    state.passed++;
    state.combo++;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    if (elapsedMs < state.fastestMs) state.fastestMs = elapsedMs;

    const isFast = elapsedMs <= 820;
    const isTransfer = state.gateMode === 'transfer';

    let base = 100;
    if (isFast) base += 60;
    if (isEventBonus) base += 90;
    const comboMult = state.combo >= 10 ? 2.5 : state.combo >= 5 ? 1.5 : 1.0;
    const transferMult = isTransfer ? 2.0 : 1.0;
    const earned = Math.round(base * comboMult * transferMult);
    state.score += earned;

    if (isTransfer) {
      state.timeLeft = Math.min(GAME_DURATION, state.timeLeft + 1.5);
      sound.playTagTransfer();
      pulseTurnstile('transfer', 300);
      setLED('환승입니다!', `+${earned}점 · 시간 +1.5초!`, 'transfer');
      spawnFloatMsg(`환승입니다! +${earned}`, 'transfer');
      spawnSparks('#38bdf8', 16);
    } else if (isFast) {
      sound.playTagPerfect(state.combo);
      pulseTurnstile('ok', 280);
      setLED(customMsg || '0.1초 컷! 통과!', `${(elapsedMs / 1000).toFixed(2)}초 · +${earned}점`, 'ok');
      spawnFloatMsg(`${customMsg ? customMsg + ' ' : '초고속! '}+${earned}`, 'perfect');
      spawnSparks('#34d399', 14);
    } else {
      sound.playTagNormal(state.combo);
      pulseTurnstile('ok', 240);
      setLED(customMsg || '삑! 통과하세요', `${(elapsedMs / 1000).toFixed(2)}초 · +${earned}점`, 'ok');
      spawnFloatMsg(`+${earned}점`, 'good');
      spawnSparks('#10b981', 10);
    }

    if (state.combo === 5 || state.combo === 10) {
      sound.playFever();
      spawnFloatMsg(state.combo === 10 ? 'FEVER 10콤보!' : '5콤보 탄력 ON!', 'transfer');
    }

    el.lastSpeedBadge.textContent = `${(elapsedMs / 1000).toFixed(2)}초`;
    el.turnstileWrap.classList.add('open');
    updateHUD();

    clearTimeout(state.nextGateTimeout);
    state.nextGateTimeout = setTimeout(() => {
      if (state.phase === 'playing') nextGate();
    }, 240);
  }

  function handleCrowdShove() {
    sound.playCrowdPush();
    state.mistakes++;
    state.combo = 0;
    state.score = Math.max(0, state.score - 60);
    state.pressure = 25;
    pulseTurnstile('err', 320);
    setLED('뒤에서 밀렸어요!!', '콤보 초기화 · 다음 게이트로 이동', 'err');
    setCrowdBubble('아 비켜요 좀!!');
    spawnFloatMsg('인파에 밀림! -60', 'err');
    updateHUD();
    updateCrowdUI();

    el.overlapOverlay.classList.add('hidden');
    el.rechargeOverlay.classList.add('hidden');
    state.gateSubState = 'transition';
    clearTimeout(state.nextGateTimeout);
    state.nextGateTimeout = setTimeout(() => {
      if (state.phase === 'playing') nextGate();
    }, 340);
  }

  /* Main Loop */
  function gameLoop(ts) {
    if (state.phase !== 'playing') return;
    if (!state.lastFrameTs) state.lastFrameTs = ts;
    const dt = Math.min(0.1, (ts - state.lastFrameTs) / 1000);
    state.lastFrameTs = ts;

    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      updateHUD();
      finishGame();
      return;
    }

    const wholeSec = Math.ceil(state.timeLeft);
    if (wholeSec !== state.lastSecondTick && wholeSec <= 5 && wholeSec >= 1) {
      state.lastSecondTick = wholeSec;
      sound.playCountdownTick(wholeSec <= 3);
    }

    // Crowd pressure climbs while gate is active
    if (state.gateSubState !== 'transition') {
      const rate = 12 + Math.min(18, state.gateNumber * 0.9);
      state.pressure += rate * dt;
      if (state.pressure >= 100) {
        handleCrowdShove();
      } else if (state.pressure >= 76) {
        setCrowdBubble(CROWD_DANGER[Math.floor(state.gateNumber + state.timeLeft) % CROWD_DANGER.length]);
      } else if (state.pressure >= 48 && state.gateSubState === 'ready') {
        setCrowdBubble(CROWD_WARN[Math.floor(state.gateNumber + state.timeLeft) % CROWD_WARN.length]);
      }
      updateCrowdUI();
    }

    updateHUD();
    state.rafId = requestAnimationFrame(gameLoop);
  }

  function startGame() {
    sound.ensure();
    sound.playStart();
    clearTimeout(state.nextGateTimeout);
    if (state.rafId) cancelAnimationFrame(state.rafId);

    state.phase = 'playing';
    state.timeLeft = GAME_DURATION;
    state.score = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.passed = 0;
    state.mistakes = 0;
    state.eventsCleared = 0;
    state.fastestMs = 99999;
    state.gateNumber = 0;
    state.pressure = 0;
    state.lastSecondTick = 60;
    state.lastFrameTs = 0;
    state.lastResultStats = null;

    el.lastSpeedBadge.textContent = '-';
    el.certFeedback.classList.add('hidden');
    el.startScreen.classList.add('hidden');
    el.resultScreen.classList.add('hidden');

    updateHUD();
    nextGate();
    state.rafId = requestAnimationFrame(gameLoop);
  }

  function finishGame() {
    state.phase = 'gameover';
    clearTimeout(state.nextGateTimeout);
    if (state.rafId) cancelAnimationFrame(state.rafId);
    el.overlapOverlay.classList.add('hidden');
    el.rechargeOverlay.classList.add('hidden');
    sound.playGameOver();

    const prevBest = records.bestScore;
    const isNewBest = state.score > prevBest;
    if (state.score > records.bestScore) records.bestScore = state.score;
    if (state.passed > records.bestPassed) records.bestPassed = state.passed;
    if (state.maxCombo > records.bestCombo) records.bestCombo = state.maxCombo;
    if (state.fastestMs < 99999 && (!records.fastestMs || state.fastestMs < records.fastestMs)) {
      records.fastestMs = state.fastestMs;
    }
    records.playCount++;
    saveRecords(records);
    updateBestUI();

    const rank = window.TransitCertificate.getRankInfo(state.score, state.passed);
    state.lastResultStats = {
      score: state.score,
      passed: state.passed,
      maxCombo: state.maxCombo,
      fastestMs: state.fastestMs < 99999 ? state.fastestMs : null,
      eventsCleared: state.eventsCleared,
      mistakes: state.mistakes,
      bestScore: records.bestScore,
      rank
    };

    el.resultRankPill.textContent = `등급 ${rank.grade}`;
    el.resultRankPill.style.background = rank.badgeColor;
    el.newBestBadge.classList.toggle('hidden', !isNewBest);
    el.resultTitle.textContent = rank.title;
    el.resultSubtitle.textContent = rank.subtitle;
    el.resScore.textContent = `${state.score.toLocaleString()}점`;
    el.resPassed.textContent = `${state.passed}회`;
    el.resCombo.textContent = `${state.maxCombo}x`;
    el.resFastest.textContent = state.fastestMs < 99999 ? `${(state.fastestMs / 1000).toFixed(2)}초` : '-';
    el.resEvents.textContent = `${state.eventsCleared}회`;
    el.resMistakes.textContent = `${state.mistakes}회`;
    el.resBestScore.textContent = `${records.bestScore.toLocaleString()}점`;
    el.resBestFast.textContent = records.fastestMs ? `${(records.fastestMs / 1000).toFixed(2)}초` : '-';

    el.resultScreen.classList.remove('hidden');
  }

  /* Global Keyboard Support (PC) */
  document.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (state.phase === 'start') {
        startGame();
      } else if (state.phase === 'playing') {
        sound.ensure();
        if (state.gateSubState === 'need_peel') peelOverlappingCard();
        else if (state.gateSubState === 'need_recharge') tapRecharge();
      }
      return;
    }

    if (e.key === 'Enter' && state.phase === 'start') {
      startGame();
      return;
    }

    if ((e.key === 'r' || e.key === 'R') && state.phase === 'gameover') {
      startGame();
      return;
    }

    if (e.key === 'm' || e.key === 'M') {
      sound.toggleMute();
      updateMuteUI();
      return;
    }

    if (state.phase === 'playing' && e.key >= '1' && e.key <= '5') {
      sound.ensure();
      const idx = Number(e.key) - 1;
      const btn = el.walletGrid.querySelector(`[data-slot="${idx}"]`);
      handleCardSelection(idx, btn);
    }
  });

  /* UI Button Wiring */
  el.startBtn.addEventListener('click', startGame);
  el.retryBtn.addEventListener('click', startGame);
  el.muteBtn.addEventListener('click', () => {
    sound.toggleMute();
    updateMuteUI();
  });

  el.certBtn.addEventListener('click', () => {
    if (!state.lastResultStats) return;
    sound.playClick();
    const res = window.TransitCertificate.downloadCertificate(state.lastResultStats);
    el.certPreviewImg.src = res.dataUrl;
    el.certFeedback.classList.remove('hidden');
  });

  setupPeelButton();
  setupRechargeButton();
  updateMuteUI();
  updateBestUI();
  updateHUD();
})();
