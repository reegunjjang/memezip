/* 단톡방 읽씹 금지: 60초 눈치 답장 챌린지 — 메인 게임 엔진 */
(function () {
  'use strict';

  const DATA = window.CHAT_GAME_DATA;
  const AUDIO = window.CHAT_AUDIO;
  const CERT = window.CHAT_CERT;

  const STORAGE_KEY = 'memezip_group_chat_best_v1';
  const GAME_DURATION = 60.0;
  const TICK_MS = 50;

  const el = {
    startScreen: document.getElementById('startScreen'),
    gameScreen: document.getElementById('gameScreen'),
    resultScreen: document.getElementById('resultScreen'),

    startBtn: document.getElementById('startBtn'),
    retryBtn: document.getElementById('retryBtn'),
    downloadCertBtn: document.getElementById('downloadCertBtn'),
    copyResultBtn: document.getElementById('copyResultBtn'),
    togglePreviewBtn: document.getElementById('togglePreviewBtn'),
    muteBtnStart: document.getElementById('muteBtnStart'),
    muteBtnGame: document.getElementById('muteBtnGame'),

    startBestScore: document.getElementById('startBestScore'),
    startBestRank: document.getElementById('startBestRank'),

    timeDisplay: document.getElementById('timeDisplay'),
    timeFill: document.getElementById('timeFill'),
    scoreDisplay: document.getElementById('scoreDisplay'),
    comboDisplay: document.getElementById('comboDisplay'),
    solvedCount: document.getElementById('solvedCount'),
    pingBanner: document.getElementById('pingBanner'),

    roomList: document.getElementById('roomList'),
    feverBox: document.getElementById('feverBox'),
    feverText: document.getElementById('feverText'),
    multiplierText: document.getElementById('multiplierText'),
    feverFill: document.getElementById('feverFill'),

    chatPanel: document.getElementById('chatPanel'),
    roomAvatar: document.getElementById('roomAvatar'),
    roomName: document.getElementById('roomName'),
    roomMembers: document.getElementById('roomMembers'),
    riskBadge: document.getElementById('riskBadge'),
    roomTagline: document.getElementById('roomTagline'),
    readIndicator: document.getElementById('readIndicator'),
    chatFeed: document.getElementById('chatFeed'),
    patienceLabel: document.getElementById('patienceLabel'),
    patienceText: document.getElementById('patienceText'),
    patienceFill: document.getElementById('patienceFill'),
    replyDeck: document.getElementById('replyDeck'),
    floatPopup: document.getElementById('floatPopup'),
    disasterOverlay: document.getElementById('disasterOverlay'),
    disasterSub: document.getElementById('disasterSub'),
    disasterPenalty: document.getElementById('disasterPenalty'),

    newBestPill: document.getElementById('newBestPill'),
    rankSeal: document.getElementById('rankSeal'),
    rankGrade: document.getElementById('rankGrade'),
    rankSealText: document.getElementById('rankSealText'),
    resultTitle: document.getElementById('resultTitle'),
    resultSubtitle: document.getElementById('resultSubtitle'),
    resultScore: document.getElementById('resultScore'),
    resultBestScore: document.getElementById('resultBestScore'),
    statMaxCombo: document.getElementById('statMaxCombo'),
    statBestRate: document.getElementById('statBestRate'),
    statAvgTime: document.getElementById('statAvgTime'),
    statErrors: document.getElementById('statErrors'),
    verdictBox: document.getElementById('verdictBox'),
    verdictKicker: document.getElementById('verdictKicker'),
    verdictText: document.getElementById('verdictText'),
    actionToast: document.getElementById('actionToast'),
    certPreviewImg: document.getElementById('certPreviewImg')
  };

  let bestRecord = loadBestRecord();

  const state = {
    phase: 'start', // start | playing | result
    timeLeft: GAME_DURATION,
    lastTickSec: 60,
    score: 0,
    combo: 0,
    maxCombo: 0,
    bestReplies: 0,
    totalAttempts: 0,
    disasters: 0,
    timeouts: 0,
    replyTimes: [],
    lastDisaster: null,

    deck: [],
    activeRoom: 'family',
    roomQueue: {}, // roomId -> scenario
    currentOptions: [],
    locked: false,
    promptStartedAt: 0,
    patienceLimit: 7.5,
    patienceLeft: 7.5,
    tickTimer: null,
    advanceTimer: null,
    popupTimer: null,
    pingTimer: null,
    lastStats: null
  };

  /* -------------------- 저장소 -------------------- */
  function loadBestRecord() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { score: 0, maxCombo: 0, grade: '-' };
      const parsed = JSON.parse(raw);
      return {
        score: Number(parsed.score) || 0,
        maxCombo: Number(parsed.maxCombo) || 0,
        grade: typeof parsed.grade === 'string' ? parsed.grade : '-'
      };
    } catch (_) {
      return { score: 0, maxCombo: 0, grade: '-' };
    }
  }

  function saveBestRecord(score, maxCombo, grade) {
    bestRecord = { score, maxCombo, grade };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bestRecord));
    } catch (_) {}
  }

  function refreshStartBest() {
    el.startBestScore.textContent = `${bestRecord.score.toLocaleString('ko-KR')}점`;
    if (bestRecord.score > 0) {
      const rank = DATA.getRank(bestRecord.score);
      el.startBestRank.textContent = `${rank.grade} · ${rank.title}`;
    } else {
      el.startBestRank.textContent = '도전 전';
    }
  }

  function updateMuteButtons() {
    const muted = AUDIO.isMuted();
    const icon = muted ? '🔇' : '🔊';
    const label = muted ? '소리 켜기' : '소리 끄기';
    [el.muteBtnStart, el.muteBtnGame].forEach((btn) => {
      if (!btn) return;
      btn.textContent = icon;
      btn.setAttribute('aria-label', label);
      btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    });
  }

  /* -------------------- 유틸 -------------------- */
  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function getMultiplier() {
    if (state.combo >= 10) return 3.0;
    if (state.combo >= 7) return 2.5;
    if (state.combo >= 5) return 2.0;
    if (state.combo >= 3) return 1.5;
    return 1.0;
  }

  function showScreen(name) {
    el.startScreen.classList.toggle('active', name === 'start');
    el.gameScreen.classList.toggle('active', name === 'game');
    el.resultScreen.classList.toggle('active', name === 'result');
  }

  function drawScenario(excludeRooms) {
    if (state.deck.length === 0) {
      state.deck = shuffle(DATA.SCENARIOS);
    }
    const excluded = excludeRooms || [];
    let idx = state.deck.findIndex((s) => !excluded.includes(s.room));
    if (idx === -1) idx = 0;
    return state.deck.splice(idx, 1)[0];
  }

  function showPopup(text, kind) {
    clearTimeout(state.popupTimer);
    el.floatPopup.textContent = text;
    el.floatPopup.className = `float-popup show ${kind}`;
    state.popupTimer = setTimeout(() => {
      el.floatPopup.classList.remove('show');
    }, 850);
  }

  function showPingBanner(text) {
    clearTimeout(state.pingTimer);
    el.pingBanner.textContent = text;
    el.pingBanner.hidden = false;
    state.pingTimer = setTimeout(() => {
      el.pingBanner.hidden = true;
    }, 2000);
  }

  /* -------------------- 방 탭 렌더링 -------------------- */
  function buildRoomTabs() {
    el.roomList.innerHTML = '';
    DATA.ROOM_ORDER.forEach((roomId) => {
      const room = DATA.ROOMS[roomId];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'room-tab';
      btn.dataset.room = roomId;
      btn.style.setProperty('--tab-color', room.color);
      btn.style.setProperty('--tab-soft', room.colorSoft);
      btn.innerHTML = `
        <span class="room-tab-icon">${room.icon}</span>
        <span class="room-tab-body">
          <span class="room-tab-top">
            <span class="room-tab-name">${room.shortName}</span>
            <span class="unread-badge empty" data-badge="${roomId}">0</span>
          </span>
          <span class="room-tab-preview" data-preview="${roomId}">대기 중</span>
        </span>
      `;
      btn.addEventListener('click', () => onRoomTabClick(roomId));
      el.roomList.appendChild(btn);
    });
  }

  function renderRoomTabs() {
    DATA.ROOM_ORDER.forEach((roomId) => {
      const tab = el.roomList.querySelector(`[data-room="${roomId}"]`);
      if (!tab) return;
      const queued = state.roomQueue[roomId];
      const isActive = state.activeRoom === roomId;
      tab.classList.toggle('active', isActive);
      tab.classList.toggle('queued', !!queued);

      const badge = tab.querySelector(`[data-badge="${roomId}"]`);
      const preview = tab.querySelector(`[data-preview="${roomId}"]`);
      if (queued) {
        badge.textContent = '1';
        badge.classList.remove('empty');
        preview.textContent = `${queued.sender}: ${queued.msg}`;
      } else {
        badge.textContent = '0';
        badge.classList.add('empty');
        preview.textContent = isActive ? '확인 중...' : '읽음 완료';
      }
    });
  }

  function onRoomTabClick(roomId) {
    if (state.phase !== 'playing' || state.locked) return;
    if (roomId === state.activeRoom) return;
    if (!state.roomQueue[roomId]) return;
    state.activeRoom = roomId;
    AUDIO.playSwitch();
    renderCurrentPrompt();
  }

  /* -------------------- HUD & 피버 -------------------- */
  function renderHUD() {
    const t = Math.max(0, state.timeLeft);
    el.timeDisplay.textContent = `${t.toFixed(1)}s`;
    el.timeFill.style.width = `${Math.max(0, Math.min(100, (t / GAME_DURATION) * 100))}%`;

    const isCrit = t <= 10;
    const isWarn = !isCrit && t <= 20;
    el.timeDisplay.classList.toggle('critical', isCrit);
    el.timeDisplay.classList.toggle('warning', isWarn);
    el.timeFill.classList.toggle('critical', isCrit);
    el.timeFill.classList.toggle('warning', isWarn);

    const progress = el.timeFill.parentElement;
    if (progress) progress.setAttribute('aria-valuenow', String(Math.ceil(t)));

    el.scoreDisplay.textContent = state.score.toLocaleString('ko-KR');
    el.comboDisplay.textContent = String(state.combo);
    el.comboDisplay.classList.toggle('hot', state.combo >= 3 && state.combo < 5);
    el.comboDisplay.classList.toggle('fever', state.combo >= 5);
    el.solvedCount.textContent = `${state.totalAttempts}건 답장`;

    const mult = getMultiplier();
    el.multiplierText.textContent = `×${mult.toFixed(1)}`;
    const isFever = state.combo >= 5;
    el.feverBox.classList.toggle('active', isFever);
    el.chatPanel.classList.toggle('fever-mode', isFever);
    el.feverText.textContent = isFever ? '🔥 피버 칼답 모드!' : '칼답 보너스';
    el.feverFill.style.width = `${Math.min(100, (state.combo / 10) * 100)}%`;
  }

  /* -------------------- 현재 메시지 렌더링 -------------------- */
  function applyRoomTheme(room) {
    const root = el.chatPanel.style;
    root.setProperty('--room-color', room.color);
    root.setProperty('--room-soft', room.colorSoft);
    root.setProperty('--room-border', room.colorBorder);
    root.setProperty('--room-dark', room.colorDark);

    el.roomAvatar.textContent = room.icon;
    el.roomName.textContent = room.name;
    el.roomMembers.textContent = `${room.members}명`;
    el.roomTagline.textContent = room.tagline;
    el.riskBadge.hidden = !room.highRisk;
    el.readIndicator.textContent = `안 읽음 1 · 전원 주시 중`;
  }

  function appendMessageRow({ side, avatar, sender, text, bubbleClass, metaText, metaClass }) {
    const row = document.createElement('div');
    row.className = `msg-row ${side === 'mine' ? 'mine' : 'other'}`;

    const col = document.createElement('div');
    col.className = 'msg-col';

    if (side !== 'mine' && sender) {
      const s = document.createElement('div');
      s.className = 'msg-sender';
      s.textContent = sender;
      col.appendChild(s);
    }

    const line = document.createElement('div');
    line.className = 'msg-bubble-line';

    const bubble = document.createElement('div');
    bubble.className = `msg-bubble ${bubbleClass || ''}`;
    bubble.textContent = text;
    line.appendChild(bubble);

    if (metaText) {
      const meta = document.createElement('span');
      meta.className = `msg-meta ${metaClass || ''}`;
      meta.textContent = metaText;
      line.appendChild(meta);
    }

    col.appendChild(line);

    if (side !== 'mine') {
      const av = document.createElement('div');
      av.className = 'msg-avatar';
      av.textContent = avatar || '💬';
      row.appendChild(av);
    }
    row.appendChild(col);
    el.chatFeed.appendChild(row);
    el.chatFeed.scrollTop = el.chatFeed.scrollHeight;
  }

  function renderCurrentPrompt() {
    const scenario = state.roomQueue[state.activeRoom];
    if (!scenario) return;
    const room = DATA.ROOMS[scenario.room];

    applyRoomTheme(room);
    renderRoomTabs();

    el.chatFeed.innerHTML = '';
    if (scenario.context) {
      const ctx = document.createElement('div');
      ctx.className = 'msg-context';
      ctx.textContent = scenario.context;
      el.chatFeed.appendChild(ctx);
    }

    appendMessageRow({
      side: 'other',
      avatar: scenario.avatar,
      sender: scenario.sender,
      text: scenario.msg,
      bubbleClass: 'incoming-main',
      metaText: '방금'
    });

    state.currentOptions = shuffle(scenario.options);
    el.replyDeck.innerHTML = '';
    state.currentOptions.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'reply-btn';
      btn.dataset.index = String(idx);
      btn.innerHTML = `
        <span class="key-badge">${idx + 1}</span>
        <span class="reply-text">${opt.text}</span>
      `;
      btn.addEventListener('click', () => handleChoice(idx));
      el.replyDeck.appendChild(btn);
    });

    // 시간이 지날수록 살짝 더 쫄깃한 읽씹 제한 시간
    const elapsed = GAME_DURATION - state.timeLeft;
    state.patienceLimit = Math.max(4.8, 7.6 - elapsed * 0.045);
    state.patienceLeft = state.patienceLimit;
    state.promptStartedAt = performance.now();
    state.locked = false;
    updatePatienceUI();
  }

  function updatePatienceUI() {
    const ratio = Math.max(0, Math.min(1, state.patienceLeft / state.patienceLimit));
    el.patienceFill.style.width = `${ratio * 100}%`;
    el.patienceFill.classList.toggle('urgent', ratio < 0.32);
    el.patienceText.textContent = `${Math.max(0, state.patienceLeft).toFixed(1)}s`;
    el.patienceLabel.textContent = ratio < 0.32 ? '읽씹 직전! 빨리 답장!' : '답장 제한 시간';
  }

  /* -------------------- 게임 시작 & 진행 -------------------- */
  function startGame() {
    AUDIO.unlock();
    AUDIO.playStart();

    clearInterval(state.tickTimer);
    clearTimeout(state.advanceTimer);
    clearTimeout(state.popupTimer);
    clearTimeout(state.pingTimer);

    state.phase = 'playing';
    state.timeLeft = GAME_DURATION;
    state.lastTickSec = 60;
    state.score = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.bestReplies = 0;
    state.totalAttempts = 0;
    state.disasters = 0;
    state.timeouts = 0;
    state.replyTimes = [];
    state.lastDisaster = null;
    state.roomQueue = {};
    state.locked = false;
    state.deck = shuffle(DATA.SCENARIOS);

    el.pingBanner.hidden = true;
    el.disasterOverlay.hidden = true;
    el.actionToast.hidden = true;

    // 첫 문제는 가볍게 직장/가족 등 랜덤 방으로 시작
    const first = drawScenario([]);
    state.roomQueue[first.room] = first;
    state.activeRoom = first.room;

    showScreen('game');
    renderHUD();
    renderCurrentPrompt();
    AUDIO.playPing(DATA.ROOMS[first.room].pitch);

    let lastFrame = performance.now();
    state.tickTimer = setInterval(() => {
      if (state.phase !== 'playing') return;
      const now = performance.now();
      const dt = Math.min(0.2, (now - lastFrame) / 1000);
      lastFrame = now;

      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        renderHUD();
        finishGame();
        return;
      }

      const secCeil = Math.ceil(state.timeLeft);
      if (secCeil < state.lastTickSec && secCeil <= 10 && secCeil > 0) {
        AUDIO.playTick();
      }
      state.lastTickSec = secCeil;

      if (!state.locked) {
        state.patienceLeft -= dt;
        updatePatienceUI();
        if (state.patienceLeft <= 0) {
          handleTimeout();
        }
      }

      renderHUD();
    }, TICK_MS);
  }

  function disableReplyButtons(pickedIndex, pickedType) {
    const buttons = el.replyDeck.querySelectorAll('.reply-btn');
    buttons.forEach((btn, i) => {
      btn.disabled = true;
      if (i === pickedIndex) {
        btn.classList.add(`picked-${pickedType}`);
      }
    });
  }

  function queueNextScenario() {
    const currentRoom = state.activeRoom;
    delete state.roomQueue[currentRoom];

    // 이미 대기 중인 다른 방이 있으면 바로 이동, 없으면 새 방에서 알림 도착!
    const waitingRooms = Object.keys(state.roomQueue);
    let nextRoom;

    if (waitingRooms.length > 0) {
      nextRoom = waitingRooms[0];
    } else {
      const next = drawScenario([currentRoom]);
      state.roomQueue[next.room] = next;
      nextRoom = next.room;
    }

    // 중반 이후엔 45% 확률로 다른 방에 추가 알림을 동시에 띄워 4방 멀티태스킹 재미 연출
    const elapsed = GAME_DURATION - state.timeLeft;
    if (elapsed > 8 && Object.keys(state.roomQueue).length < 2 && Math.random() < 0.48) {
      const bonus = drawScenario(Object.keys(state.roomQueue));
      if (!state.roomQueue[bonus.room]) {
        state.roomQueue[bonus.room] = bonus;
        const br = DATA.ROOMS[bonus.room];
        showPingBanner(`${br.icon} ${br.name} · ${bonus.sender}: 새 메시지 도착! (탭해서 전환 가능)`);
      }
    }

    state.activeRoom = nextRoom;
    renderCurrentPrompt();
    AUDIO.playPing(DATA.ROOMS[nextRoom].pitch);
  }

  function triggerDisasterEffect(room, option) {
    const penalty = option.penalty || 3.5;
    state.timeLeft = Math.max(0, state.timeLeft - penalty);
    state.combo = 0;
    state.disasters += 1;
    state.lastDisaster = {
      roomName: room.name,
      text: option.text,
      tag: option.tag || '오발송 대참사!'
    };

    AUDIO.playDisaster();
    el.chatPanel.classList.remove('shake');
    void el.chatPanel.offsetWidth;
    el.chatPanel.classList.add('shake');

    el.disasterSub.textContent = `${room.members}명 모두 읽음 · ${option.tag || '삭제 기능 고장'}`;
    el.disasterPenalty.textContent = `-${penalty.toFixed(1)}초 · 콤보 초기화`;
    el.disasterOverlay.hidden = false;
    setTimeout(() => {
      el.disasterOverlay.hidden = true;
    }, 880);

    showPopup(`-${penalty.toFixed(1)}s 오발송!`, 'disaster');
    el.readIndicator.textContent = `전원 읽음 (${room.members}/${room.members})`;
    return penalty;
  }

  function handleChoice(index) {
    if (state.phase !== 'playing' || state.locked) return;
    const scenario = state.roomQueue[state.activeRoom];
    const opt = state.currentOptions[index];
    if (!scenario || !opt) return;

    state.locked = true;
    const room = DATA.ROOMS[scenario.room];
    const reactionSec = (performance.now() - state.promptStartedAt) / 1000;
    state.totalAttempts += 1;
    state.replyTimes.push(reactionSec);

    disableReplyButtons(index, opt.type);
    AUDIO.playSend();

    let waitMs = 620;

    if (opt.type === 'best') {
      state.combo += 1;
      state.bestReplies += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;

      const mult = getMultiplier();
      const speedBonus = reactionSec < 1.8 ? 50 : reactionSec < 3.0 ? 25 : 0;
      const gained = Math.round((100 + speedBonus) * mult);
      state.score += gained;

      let timeBonusText = '';
      if (state.combo > 0 && state.combo % 5 === 0) {
        state.timeLeft = Math.min(GAME_DURATION, state.timeLeft + 1.5);
        timeBonusText = ' +1.5s!';
      }

      AUDIO.playCombo(state.combo);
      showPopup(`+${gained} 칼답!${timeBonusText}`, 'best');
      el.readIndicator.textContent = `반응 최고 · ${state.combo}연속!`;

      appendMessageRow({
        side: 'mine',
        text: opt.text,
        bubbleClass: 'mine-best',
        metaText: '읽음',
        metaClass: 'read-ok'
      });
      setTimeout(() => {
        if (state.phase !== 'playing') return;
        appendMessageRow({
          side: 'other',
          avatar: scenario.avatar,
          sender: scenario.sender,
          text: opt.reaction,
          bubbleClass: 'reaction-best'
        });
      }, 150);
    } else if (opt.type === 'meh') {
      state.combo = 0;
      const gained = 35;
      state.score += gained;
      AUDIO.playMeh();
      showPopup(`+${gained} 영혼없음`, 'meh');
      el.readIndicator.textContent = '어색한 정적...';

      appendMessageRow({
        side: 'mine',
        text: opt.text,
        bubbleClass: 'mine-meh',
        metaText: '1→0'
      });
      setTimeout(() => {
        if (state.phase !== 'playing') return;
        appendMessageRow({
          side: 'other',
          avatar: scenario.avatar,
          sender: scenario.sender,
          text: opt.reaction
        });
      }, 160);
      waitMs = 680;
    } else {
      triggerDisasterEffect(room, opt);
      appendMessageRow({
        side: 'mine',
        text: opt.text,
        bubbleClass: 'mine-disaster',
        metaText: `${room.members}명 읽음`,
        metaClass: 'read-all'
      });
      setTimeout(() => {
        if (state.phase !== 'playing') return;
        appendMessageRow({
          side: 'other',
          avatar: scenario.avatar,
          sender: scenario.sender,
          text: opt.reaction,
          bubbleClass: 'reaction-disaster'
        });
      }, 180);
      waitMs = 960;
    }

    renderHUD();

    if (state.timeLeft <= 0) {
      state.advanceTimer = setTimeout(finishGame, 500);
      return;
    }

    state.advanceTimer = setTimeout(() => {
      if (state.phase === 'playing') queueNextScenario();
    }, waitMs);
  }

  function handleTimeout() {
    if (state.phase !== 'playing' || state.locked) return;
    const scenario = state.roomQueue[state.activeRoom];
    if (!scenario) return;

    state.locked = true;
    state.totalAttempts += 1;
    state.timeouts += 1;
    state.combo = 0;
    state.timeLeft = Math.max(0, state.timeLeft - 2.0);
    disableReplyButtons(-1, '');

    AUDIO.playTimeout();
    showPopup('-2.0s 읽씹 경고!', 'timeout');
    el.readIndicator.textContent = '읽씹 감지됨!';

    const list = DATA.TIMEOUT_REACTIONS[scenario.room] || ['?? 읽씹인가요'];
    const msg = list[Math.floor(Math.random() * list.length)];
    appendMessageRow({
      side: 'other',
      avatar: scenario.avatar,
      sender: scenario.sender,
      text: msg,
      bubbleClass: 'reaction-disaster'
    });

    renderHUD();
    if (state.timeLeft <= 0) {
      state.advanceTimer = setTimeout(finishGame, 420);
      return;
    }
    state.advanceTimer = setTimeout(() => {
      if (state.phase === 'playing') queueNextScenario();
    }, 680);
  }

  /* -------------------- 게임 종료 & 결과 -------------------- */
  function finishGame() {
    if (state.phase === 'result') return;
    state.phase = 'result';
    clearInterval(state.tickTimer);
    clearTimeout(state.advanceTimer);
    el.disasterOverlay.hidden = true;
    el.pingBanner.hidden = true;

    const rank = DATA.getRank(state.score);
    const isNewBest = state.score > bestRecord.score;
    if (isNewBest) {
      saveBestRecord(state.score, state.maxCombo, rank.grade);
    }

    const bestRate = state.totalAttempts > 0
      ? Math.round((state.bestReplies / state.totalAttempts) * 100)
      : 0;
    const avgTime = state.replyTimes.length > 0
      ? state.replyTimes.reduce((a, b) => a + b, 0) / state.replyTimes.length
      : null;
    const avgTimeText = avgTime !== null ? `${avgTime.toFixed(1)}초` : '-';

    const stats = {
      score: state.score,
      bestScore: bestRecord.score,
      maxCombo: state.maxCombo,
      bestReplies: state.bestReplies,
      totalAttempts: state.totalAttempts,
      bestRate,
      avgTimeText,
      disasters: state.disasters,
      timeouts: state.timeouts,
      lastDisaster: state.lastDisaster,
      rank
    };
    state.lastStats = stats;

    // 결과 UI 채우기
    el.newBestPill.hidden = !isNewBest;
    el.rankSeal.style.borderColor = rank.color;
    el.rankSeal.style.color = rank.color;
    el.rankSeal.style.background = rank.color + '14';
    el.rankGrade.textContent = rank.grade;
    el.rankSealText.textContent = rank.seal;
    el.resultTitle.textContent = rank.title;
    el.resultSubtitle.textContent = rank.subtitle;
    el.resultScore.textContent = `${state.score.toLocaleString('ko-KR')}점`;
    el.resultBestScore.textContent = `${bestRecord.score.toLocaleString('ko-KR')}점`;
    el.statMaxCombo.textContent = `${state.maxCombo}연속`;
    el.statBestRate.textContent = `${bestRate}%`;
    el.statAvgTime.textContent = avgTimeText;
    el.statErrors.textContent = `${state.disasters} / ${state.timeouts}`;

    if (state.lastDisaster) {
      el.verdictBox.classList.add('disaster');
      el.verdictKicker.textContent = `🚨 오늘의 오발송 박제 · ${state.lastDisaster.roomName}`;
      el.verdictText.textContent = `"${state.lastDisaster.text}" → ${state.lastDisaster.tag}`;
    } else {
      el.verdictBox.classList.remove('disaster');
      el.verdictKicker.textContent = '✨ 무결점 클린 답장 달성 (오발송 0건)';
      el.verdictText.textContent = rank.comment;
    }

    // 1080×1350 인증서 미리보기 즉시 생성
    const previewCanvas = CERT.generateCertificateCanvas(stats);
    el.certPreviewImg.src = previewCanvas.toDataURL('image/png');
    el.certPreviewImg.classList.remove('collapsed');
    el.togglePreviewBtn.textContent = '접기';

    AUDIO.playFinish(state.score >= 300);
    refreshStartBest();
    showScreen('result');
  }

  function showToast(msg) {
    el.actionToast.textContent = msg;
    el.actionToast.hidden = false;
  }

  async function onDownloadCert() {
    if (!state.lastStats) return;
    AUDIO.unlock();
    const res = await CERT.downloadCertificate(state.lastStats);
    if (res.ok) {
      showToast(`인증서 PNG 저장 완료! (${res.width}×${res.height} · ${res.filename})`);
    } else {
      showToast('저장에 실패했습니다. 다시 시도해 주세요.');
    }
  }

  async function onCopyResult() {
    if (!state.lastStats) return;
    const s = state.lastStats;
    const text = `[단톡방 읽씹 금지: 60초 눈치 답장 챌린지]\n등급: ${s.rank.grade} (${s.rank.title})\n점수: ${s.score.toLocaleString('ko-KR')}점 (최고 ${s.bestScore.toLocaleString('ko-KR')}점)\n최대 콤보: ${s.maxCombo}연속 | 칼답률: ${s.bestRate}% | 오발송: ${s.disasters}회`;
    try {
      await navigator.clipboard.writeText(text);
      showToast('결과 문구를 클립보드에 복사했습니다!');
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('결과 문구를 복사했습니다!');
    }
  }

  /* -------------------- 이벤트 바인딩 -------------------- */
  function bindEvents() {
    el.startBtn.addEventListener('click', startGame);
    el.retryBtn.addEventListener('click', startGame);
    el.downloadCertBtn.addEventListener('click', onDownloadCert);
    el.copyResultBtn.addEventListener('click', onCopyResult);

    el.togglePreviewBtn.addEventListener('click', () => {
      const collapsed = el.certPreviewImg.classList.toggle('collapsed');
      el.togglePreviewBtn.textContent = collapsed ? '펼치기' : '접기';
    });

    const handleMute = () => {
      AUDIO.toggleMute();
      updateMuteButtons();
    };
    el.muteBtnStart.addEventListener('click', handleMute);
    el.muteBtnGame.addEventListener('click', handleMute);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        handleMute();
        return;
      }
      if (state.phase === 'playing') {
        if (['1', '2', '3', '4'].includes(e.key)) {
          e.preventDefault();
          handleChoice(Number(e.key) - 1);
        }
      } else if (state.phase === 'start' || state.phase === 'result') {
        if (e.key === 'Enter' || e.key === ' ') {
          // 버튼에 이미 포커스된 경우 중복 실행 방지
          if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
          e.preventDefault();
          startGame();
        }
      }
    });
  }

  /* -------------------- 초기화 -------------------- */
  buildRoomTabs();
  refreshStartBest();
  updateMuteButtons();
  bindEvents();
})();
