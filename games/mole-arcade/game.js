/* K-오락실 두더지 잡기: 월급 도둑 퇴치 대작전 - Core Game Engine */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'mole_arcade_records_v1';
  const KEY_BINDINGS = [
    ['q', '7'], ['w', '8'], ['e', '9'],
    ['a', '4'], ['s', '5'], ['d', '6'],
    ['z', '1'], ['x', '2'], ['c', '3'],
  ];
  const KEY_LABELS = ['Q / 7', 'W / 8', 'E / 9', 'A / 4', 'S / 5', 'D / 6', 'Z / 1', 'X / 2', 'C / 3'];

  const TIPS = [
    '💡 팁: 철갑 할부 두더지는 2연타! 황금 피버 중에는 1방 컷!',
    '💡 팁: 초록색 월급 봉투를 끝까지 안 때리고 보내면 +150점 사수 보너스!',
    '💡 팁: PC에서는 QWE / ASD / ZXC 키보드로 오락실 초고속 연타가 가능합니다!',
    '💡 팁: 황금 보너스 두더지를 잡으면 월급 잔액 +10만원이 회복됩니다!',
    '💡 팁: Stage 5·10 보스는 사라지기 전에 뿅망치로 폭풍 연타하세요!',
  ];

  const { MOLE_META, CAMPAIGN_STAGES, getEndlessConfig, evaluateRank } = global.MoleStages;
  const { getMoleSvg, getHammerSvg } = global.MoleSprites;
  const { renderCertificate, downloadCertificate } = global.MoleCertificate;
  const audio = new global.ArcadeAudio();

  function loadRecords() {
    const fallback = {
      bestCampaignScore: 0,
      bestStageReached: 1,
      clearedStages: [],
      bestEndlessScore: 0,
      bestEndlessWave: 1,
      totalSmashed: 0,
      nickname: '월급 수호자',
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      return Object.assign(fallback, JSON.parse(raw));
    } catch (_) {
      return fallback;
    }
  }

  function saveRecords(rec) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rec));
    } catch (_) {}
  }

  // DOM References
  const el = {
    shell: document.getElementById('cabinetShell'),
    playfield: document.getElementById('playfieldWrap'),
    boardGrid: document.getElementById('boardGrid'),
    floatingHammer: document.getElementById('floatingHammer'),
    fxLayer: document.getElementById('fxLayer'),
    hudStage: document.getElementById('hudStage'),
    hudScore: document.getElementById('hudScore'),
    hudTimeLabel: document.getElementById('hudTimeLabel'),
    hudTime: document.getElementById('hudTime'),
    hudTimeCell: document.querySelector('.hud-time'),
    hudCombo: document.getElementById('hudCombo'),
    salaryMeter: document.querySelector('.salary-meter'),
    salaryText: document.getElementById('salaryText'),
    salaryBar: document.getElementById('salaryBar'),
    feverLabel: document.getElementById('feverLabel'),
    targetText: document.getElementById('targetText'),
    feverBar: document.getElementById('feverBar'),
    feverToast: document.getElementById('feverToast'),
    stageBanner: document.getElementById('stageBanner'),
    bossBanner: document.getElementById('bossBanner'),
    bossName: document.getElementById('bossName'),
    bossHpText: document.getElementById('bossHpText'),
    bossHpFill: document.getElementById('bossHpFill'),
    btnSound: document.getElementById('btnSound'),
    soundGlyph: document.getElementById('soundGlyph'),
    btnPause: document.getElementById('btnPause'),
    btnHelp: document.getElementById('btnHelp'),
    startOverlay: document.getElementById('startOverlay'),
    stageSelectOverlay: document.getElementById('stageSelectOverlay'),
    stageClearOverlay: document.getElementById('stageClearOverlay'),
    pauseOverlay: document.getElementById('pauseOverlay'),
    helpOverlay: document.getElementById('helpOverlay'),
    resultOverlay: document.getElementById('resultOverlay'),
    castPreview: document.getElementById('castPreview'),
    guideList: document.getElementById('guideList'),
    stageGrid: document.getElementById('stageGrid'),
    bestCampaignScore: document.getElementById('bestCampaignScore'),
    bestStageReached: document.getElementById('bestStageReached'),
    bestEndlessScore: document.getElementById('bestEndlessScore'),
    footerTotalSmashed: document.getElementById('footerTotalSmashed'),
    liveTip: document.getElementById('liveTip'),
    clearTitle: document.getElementById('clearTitle'),
    clearSubtitle: document.getElementById('clearSubtitle'),
    clearStats: document.getElementById('clearStats'),
    btnNextStage: document.getElementById('btnNextStage'),
    btnClearCertificate: document.getElementById('btnClearCertificate'),
    resultRibbon: document.getElementById('resultRibbon'),
    resultTitle: document.getElementById('resultTitle'),
    resultQuote: document.getElementById('resultQuote'),
    resultStats: document.getElementById('resultStats'),
    certCanvas: document.getElementById('certPreviewCanvas'),
    nicknameInput: document.getElementById('nicknameInput'),
    btnApplyNick: document.getElementById('btnApplyNick'),
    btnDownloadCert: document.getElementById('btnDownloadCert'),
    btnRetryResult: document.getElementById('btnRetryResult'),
    btnHomeResult: document.getElementById('btnHomeResult'),
    downloadStatus: document.getElementById('downloadStatus'),
  };

  let records = loadRecords();
  const holes = [];
  let tipIndex = 0;

  // Live Run State
  const state = {
    phase: 'title', // title | playing | paused | stageClear | result
    mode: 'campaign', // campaign | endless
    stageNum: 1,
    maxStageReachedInRun: 1,
    clearedAll: false,
    score: 0,
    stageStartScore: 0,
    salary: 100,
    maxSalary: 100,
    timeLeft: 24,
    elapsedEndless: 0,
    combo: 0,
    maxCombo: 0,
    fever: 0,
    feverLeft: 0,
    thievesSmashed: 0,
    totalClicks: 0,
    goodHits: 0,
    salarySaved: 0,
    salaryBroken: 0,
    spawnTimerMs: 500,
    bossSpawnedForStage: false,
    bossHoleIdx: -1,
    lastEndlessBossWave: 0,
    lastFrameTs: 0,
    loopTimerId: 0,
    lastSummary: null,
  };

  function stopLoop() {
    if (state.loopTimerId) {
      clearInterval(state.loopTimerId);
      state.loopTimerId = 0;
    }
  }

  function startLoop() {
    stopLoop();
    state.lastFrameTs = performance.now();
    state.loopTimerId = setInterval(() => tick(performance.now()), 25);
  }

  function buildBoard() {
    el.boardGrid.innerHTML = '';
    holes.length = 0;
    for (let i = 0; i < 9; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hole-btn';
      btn.dataset.index = String(i);
      btn.setAttribute('aria-label', `${i + 1}번 두더지 구멍`);
      btn.innerHTML = `
        <div class="hole-stage">
          <div class="hole-pit"></div>
          <div class="hole-mask">
            <div class="mole-slot">
              <span class="mole-tag" hidden></span>
              <div class="mole-svg-wrap"></div>
            </div>
          </div>
          <div class="hole-rim"></div>
          <span class="hole-keycap">${KEY_LABELS[i]}</span>
        </div>
      `;

      btn.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        if (state.phase !== 'playing') return;
        const rect = el.playfield.getBoundingClientRect();
        const x = ev.clientX - rect.left;
        const y = ev.clientY - rect.top;
        whackHole(i, x, y, ev.pointerType === 'mouse');
      });

      el.boardGrid.appendChild(btn);
      holes.push({
        index: i,
        btn,
        tagEl: btn.querySelector('.mole-tag'),
        svgWrap: btn.querySelector('.mole-svg-wrap'),
        active: false,
        type: null,
        hp: 0,
        maxHp: 0,
        cracked: false,
        remainingMs: 0,
        hitAnimMs: 0,
      });
    }
  }

  function populateStaticModals() {
    const previewTypes = [
      { type: 'bill', name: '고지서', hint: '때리면 +100' },
      { type: 'overtime', name: '야근', hint: '때리면 +160' },
      { type: 'impulse', name: '충동구매', hint: '때리면 +200' },
      { type: 'salary', name: '월급 봉투', hint: '절대 사수!', safe: true },
    ];
    el.castPreview.innerHTML = previewTypes.map((item) => `
      <div class="cast-item ${item.safe ? 'is-safe' : ''}">
        ${getMoleSvg(item.type, 'normal')}
        <div>
          <strong>${item.name}</strong>
          <span>${item.hint}</span>
        </div>
      </div>
    `).join('');

    const guideOrder = ['bill', 'overtime', 'impulse', 'armored', 'golden', 'salary', 'boss'];
    el.guideList.innerHTML = guideOrder.map((type) => {
      const m = MOLE_META[type];
      return `
        <div class="guide-row">
          ${getMoleSvg(type, 'normal')}
          <div>
            <strong>${m.name}</strong>
            <p>${m.desc}</p>
          </div>
        </div>
      `;
    }).join('');

    el.floatingHammer.innerHTML = getHammerSvg(false);
  }

  function refreshStageGrid() {
    el.stageGrid.innerHTML = CAMPAIGN_STAGES.map((st) => {
      const cleared = records.clearedStages.includes(st.stage);
      return `
        <button type="button" class="stage-pick-btn ${cleared ? 'is-cleared' : ''}" data-pick-stage="${st.stage}">
          <strong>${cleared ? '✅ ' : ''}Stage ${st.stage}. ${st.title}</strong>
          <span>목표 ${st.targetScore.toLocaleString('ko-KR')}점 · ${st.duration}초${st.bossHp ? ' · 보스전' : ''}</span>
        </button>
      `;
    }).join('');

    el.stageGrid.querySelectorAll('[data-pick-stage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        const stNum = Number(btn.dataset.pickStage);
        el.stageSelectOverlay.hidden = true;
        startCampaign(stNum);
      });
    });
  }

  function refreshRecordViews() {
    el.bestCampaignScore.textContent = `${records.bestCampaignScore.toLocaleString('ko-KR')}점`;
    el.bestStageReached.textContent = `Stage ${records.bestStageReached}`;
    el.bestEndlessScore.textContent = `${records.bestEndlessScore.toLocaleString('ko-KR')}점`;
    el.footerTotalSmashed.textContent = records.totalSmashed.toLocaleString('ko-KR');
    el.nicknameInput.value = records.nickname || '월급 수호자';
  }

  function refreshSoundButton() {
    el.soundGlyph.textContent = audio.muted ? '🔇' : '🔊';
    el.btnSound.setAttribute('aria-pressed', String(audio.muted));
  }

  function hideAllOverlays() {
    el.startOverlay.hidden = true;
    el.stageSelectOverlay.hidden = true;
    el.stageClearOverlay.hidden = true;
    el.pauseOverlay.hidden = true;
    el.helpOverlay.hidden = true;
    el.resultOverlay.hidden = true;
  }

  function clearAllHoles() {
    holes.forEach((h) => {
      h.active = false;
      h.type = null;
      h.hp = 0;
      h.maxHp = 0;
      h.cracked = false;
      h.remainingMs = 0;
      h.hitAnimMs = 0;
      h.btn.classList.remove('is-up', 'is-hit');
      h.tagEl.hidden = true;
      h.svgWrap.innerHTML = '';
    });
    state.bossHoleIdx = -1;
    el.bossBanner.hidden = true;
  }

  function showStageBanner(mainText, subText) {
    el.stageBanner.innerHTML = `${mainText}<small>${subText}</small>`;
    el.stageBanner.hidden = false;
    setTimeout(() => {
      el.stageBanner.hidden = true;
    }, 1450);
  }

  function spawnFx(x, y, text, variant = '') {
    const burst = document.createElement('div');
    burst.className = `fx-burst ${variant}`;
    burst.textContent = text;
    burst.style.left = `${x}px`;
    burst.style.top = `${y}px`;
    el.fxLayer.appendChild(burst);

    const ring = document.createElement('div');
    ring.className = `fx-ring ${variant === 'is-bad' ? 'is-bad' : ''}`;
    ring.style.left = `${x}px`;
    ring.style.top = `${y}px`;
    el.fxLayer.appendChild(ring);

    setTimeout(() => {
      burst.remove();
      ring.remove();
    }, 650);
  }

  function spawnLocalHammer(x, y) {
    const hammer = document.createElement('div');
    hammer.className = 'local-hammer';
    hammer.innerHTML = getHammerSvg(state.feverLeft > 0);
    hammer.style.left = `${x}px`;
    hammer.style.top = `${y}px`;
    el.fxLayer.appendChild(hammer);
    setTimeout(() => hammer.remove(), 260);
  }

  function triggerShake(hurt = false) {
    el.playfield.classList.remove('shake', 'hurt-flash');
    void el.playfield.offsetWidth;
    el.playfield.classList.add('shake');
    if (hurt) el.playfield.classList.add('hurt-flash');
  }

  function getStageConfig() {
    return CAMPAIGN_STAGES[Math.min(state.stageNum - 1, CAMPAIGN_STAGES.length - 1)];
  }

  function updateHud() {
    if (state.mode === 'campaign') {
      const cfg = getStageConfig();
      el.hudStage.textContent = `${state.stageNum} / 10`;
      el.hudTimeLabel.textContent = 'TIME';
      el.hudTime.textContent = Math.max(0, state.timeLeft).toFixed(1);
      el.hudTimeCell.classList.toggle('is-low', state.timeLeft <= 5 && state.phase === 'playing');
      const stageGain = state.score - state.stageStartScore;
      el.targetText.textContent = `목표 ${stageGain.toLocaleString('ko-KR')} / ${cfg.targetScore.toLocaleString('ko-KR')}`;
    } else {
      const wave = getEndlessConfig(state.elapsedEndless).wave;
      el.hudStage.textContent = `W-${wave}`;
      el.hudTimeLabel.textContent = 'SURVIVE';
      el.hudTime.textContent = `${Math.floor(state.elapsedEndless)}s`;
      el.hudTimeCell.classList.remove('is-low');
      el.targetText.textContent = `무한 생존 Wave ${wave}`;
    }

    el.hudScore.textContent = String(state.score).padStart(5, '0');
    el.hudCombo.textContent = `${state.combo}`;

    const salPct = Math.max(0, Math.min(100, (state.salary / state.maxSalary) * 100));
    el.salaryText.textContent = `${Math.max(0, Math.round(state.salary))}만원`;
    el.salaryBar.style.width = `${salPct}%`;
    el.salaryMeter.classList.toggle('is-danger', salPct <= 30);

    const isFever = state.feverLeft > 0;
    const feverPct = isFever ? (state.feverLeft / 6) * 100 : Math.min(100, state.fever);
    el.feverBar.style.width = `${Math.max(0, feverPct)}%`;
    el.feverLabel.textContent = isFever ? `⚡ 피버 발동! (${state.feverLeft.toFixed(1)}s)` : '🔥 황금 뿅망치 피버';
    el.shell.classList.toggle('is-fever', isFever);
    el.feverToast.hidden = !isFever;

    if (state.bossHoleIdx >= 0 && holes[state.bossHoleIdx].active) {
      const b = holes[state.bossHoleIdx];
      el.bossBanner.hidden = false;
      el.bossHpText.textContent = `${b.hp} / ${b.maxHp}`;
      el.bossHpFill.style.width = `${(b.hp / b.maxHp) * 100}%`;
    } else {
      el.bossBanner.hidden = true;
    }
  }

  function pickWeightedType(weights) {
    const entries = Object.entries(weights).filter(([, w]) => w > 0);
    let total = 0;
    for (const [, w] of entries) total += w;
    let r = Math.random() * total;
    for (const [type, w] of entries) {
      r -= w;
      if (r <= 0) return type;
    }
    return 'bill';
  }

  function spawnInHole(hole, type, stayMs, customHp = 0) {
    const meta = MOLE_META[type];
    hole.active = true;
    hole.type = type;
    hole.maxHp = customHp || meta.hp;
    hole.hp = hole.maxHp;
    hole.cracked = false;
    hole.remainingMs = stayMs;
    hole.hitAnimMs = 0;

    hole.svgWrap.innerHTML = getMoleSvg(type, 'normal');
    hole.tagEl.textContent = type === 'boss' ? `보스 HP ${hole.hp}` : meta.short;
    hole.tagEl.className = `mole-tag ${meta.tagClass || ''}`;
    hole.tagEl.hidden = false;
    hole.btn.classList.remove('is-hit');
    hole.btn.classList.add('is-up');
  }

  function trySpawnWave() {
    const isCampaign = state.mode === 'campaign';
    const cfg = isCampaign ? getStageConfig() : getEndlessConfig(state.elapsedEndless);
    const activeCount = holes.filter((h) => h.active).length;
    if (activeCount >= cfg.maxActive) return;

    const freeHoles = holes.filter((h) => !h.active && h.hitAnimMs <= 0);
    if (freeHoles.length === 0) return;

    // Campaign Boss Trigger (Stage 5 & Stage 10 around halfway point)
    if (isCampaign && cfg.bossHp > 0 && !state.bossSpawnedForStage && state.timeLeft <= cfg.duration * 0.56) {
      const centerOrFree = freeHoles.find((h) => h.index === 4) || freeHoles[Math.floor(Math.random() * freeHoles.length)];
      state.bossSpawnedForStage = true;
      state.bossHoleIdx = centerOrFree.index;
      el.bossName.textContent = cfg.bossName || '👑 월말 결산 대마왕 출현! 연타!';
      spawnInHole(centerOrFree, 'boss', 5200, cfg.bossHp);
      showStageBanner('👑 보스 출현!', '사라지기 전에 뿅망치 폭풍 연타!');
      audio.playFever();
      return;
    }

    // Endless periodic boss every 3 waves
    if (!isCampaign && cfg.wave >= 3 && cfg.wave % 3 === 0 && state.lastEndlessBossWave !== cfg.wave) {
      const targetHole = freeHoles.find((h) => h.index === 4) || freeHoles[Math.floor(Math.random() * freeHoles.length)];
      state.lastEndlessBossWave = cfg.wave;
      state.bossHoleIdx = targetHole.index;
      const bossHp = 5 + Math.min(8, Math.floor(cfg.wave / 2));
      el.bossName.textContent = `👑 Wave ${cfg.wave} 월말 결산 보스! (${bossHp}연타)`;
      spawnInHole(targetHole, 'boss', 5200, bossHp);
      showStageBanner(`👑 Wave ${cfg.wave} 보스!`, `${bossHp}연타로 격파하세요!`);
      audio.playFever();
      return;
    }

    const chosenHole = freeHoles[Math.floor(Math.random() * freeHoles.length)];
    const weights = Object.assign({}, cfg.weights);
    if (state.feverLeft > 0) {
      // During Fever, reduce salary traps and boost golden bonus moles
      weights.salary = Math.max(3, (weights.salary || 10) * 0.35);
      weights.golden = (weights.golden || 6) * 2.2;
    }

    const type = pickWeightedType(weights);
    let stayMs = cfg.stayMin + Math.random() * (cfg.stayMax - cfg.stayMin);
    if (type === 'impulse' || type === 'golden') stayMs *= 0.84;
    if (type === 'armored') stayMs *= 1.18;
    if (type === 'salary') stayMs *= 0.92;

    spawnInHole(chosenHole, type, stayMs);
  }

  function getHoleCenterInPlayfield(index) {
    const pRect = el.playfield.getBoundingClientRect();
    const hRect = holes[index].btn.getBoundingClientRect();
    return {
      x: hRect.left - pRect.left + hRect.width * 0.5,
      y: hRect.top - pRect.top + hRect.height * 0.45,
    };
  }

  function addFever(amount) {
    if (state.feverLeft > 0) return;
    state.fever = Math.min(100, state.fever + amount);
    if (state.fever >= 100) {
      state.fever = 0;
      state.feverLeft = 6.0;
      el.floatingHammer.innerHTML = getHammerSvg(true);
      audio.playFever();
      showStageBanner('⚡ 황금 뿅망치 피버!', '6초간 점수 2배 · 철갑 1방 컷!');
    }
  }

  function whackHole(index, fxX, fxY, isDesktopMouse = false) {
    if (state.phase !== 'playing') return;
    const hole = holes[index];
    const center = getHoleCenterInPlayfield(index);
    const x = typeof fxX === 'number' ? fxX : center.x;
    const y = typeof fxY === 'number' ? fxY : center.y;

    state.totalClicks += 1;

    // Hammer visual swing
    if (isDesktopMouse) {
      el.floatingHammer.classList.add('swing');
      setTimeout(() => el.floatingHammer.classList.remove('swing'), 95);
    } else {
      spawnLocalHammer(x, y);
    }

    if (!hole.active) {
      audio.playMissTap();
      spawnFx(x, y, '헛방!', '');
      state.combo = 0;
      updateHud();
      return;
    }

    const meta = MOLE_META[hole.type];
    const isFever = state.feverLeft > 0;

    // Oops! Whacked a friendly salary envelope!
    if (hole.type === 'salary') {
      state.salaryBroken += 1;
      state.combo = 0;
      state.salary = Math.max(0, state.salary - meta.penalty);
      hole.active = false;
      hole.hitAnimMs = 340;
      hole.svgWrap.innerHTML = getMoleSvg('salary', 'hit');
      hole.btn.classList.add('is-hit');
      audio.playSalaryHit();
      triggerShake(true);
      spawnFx(x, y, `으악! 월급 -${meta.penalty}만!`, 'is-bad');
      updateHud();
      if (state.salary <= 0) {
        finishRun(false);
      }
      return;
    }

    // Valid hit on a thief / bonus / boss
    state.goodHits += 1;
    const damage = isFever && hole.type === 'armored' ? 2 : 1;
    hole.hp -= damage;

    if (hole.hp > 0) {
      // Multi-HP enemy survived hit (armored crack or boss rush)
      if (hole.type === 'armored') {
        hole.cracked = true;
        hole.svgWrap.innerHTML = getMoleSvg('armored', 'cracked');
        hole.tagEl.textContent = '1방 남음!';
        const pts = (meta.crackScore || 80) * (isFever ? 2 : 1);
        state.score += pts;
        audio.playArmorHit();
        spawnFx(x, y, `깡! 투구 파손 +${pts}`, '');
      } else if (hole.type === 'boss') {
        hole.remainingMs = Math.min(5500, hole.remainingMs + 220);
        hole.tagEl.textContent = `보스 HP ${hole.hp}`;
        const pts = (meta.hitScore || 120) * (isFever ? 2 : 1);
        state.score += pts;
        state.combo += 1;
        state.maxCombo = Math.max(state.maxCombo, state.combo);
        audio.playBossHit(false);
        triggerShake(false);
        spawnFx(x, y, `연타! +${pts}`, 'is-crit');
      }
      updateHud();
      return;
    }

    // Defeated mole!
    state.combo += 1;
    state.maxCombo = Math.max(state.maxCombo, state.combo);
    state.thievesSmashed += 1;
    records.totalSmashed += 1;

    const comboBonus = Math.min(state.combo - 1, 15) * 15;
    const multiplier = isFever ? 2 : 1;
    const earned = (meta.score + comboBonus) * multiplier;
    state.score += earned;

    if (meta.heal) {
      state.salary = Math.min(state.maxSalary, state.salary + meta.heal);
    }
    addFever(meta.feverGain || 10);

    if (hole.type === 'boss') {
      state.bossHoleIdx = -1;
      audio.playBossHit(true);
      triggerShake(false);
      spawnFx(x, y, `👑 보스 격파! +${earned}`, 'is-crit');
    } else if (hole.type === 'golden') {
      audio.playGolden();
      spawnFx(x, y, `💰 황금! +${earned} (+10만)`, 'is-good');
    } else {
      audio.playWhack(state.combo, isFever);
      const shout = state.combo >= 8 ? '초연타 퍽!' : isFever ? '황금 뿅!' : '뿅!';
      spawnFx(x, y, `${shout} +${earned}`, isFever ? 'is-crit' : '');
    }

    hole.active = false;
    hole.hitAnimMs = 240;
    hole.svgWrap.innerHTML = getMoleSvg(hole.type, 'hit');
    hole.btn.classList.add('is-hit');
    updateHud();
  }

  function handleMoleTimeout(hole) {
    const type = hole.type;
    const meta = MOLE_META[type];
    const center = getHoleCenterInPlayfield(hole.index);

    hole.active = false;
    hole.type = null;
    hole.btn.classList.remove('is-up', 'is-hit');
    hole.tagEl.hidden = true;

    if (type === 'boss') {
      state.bossHoleIdx = -1;
    }

    if (type === 'salary') {
      state.salarySaved += 1;
      state.score += meta.score;
      audio.playSalarySaved();
      spawnFx(center.x, center.y, `월급 사수! +${meta.score}`, 'is-good');
      return;
    }

    if (meta.leak > 0) {
      state.salary = Math.max(0, state.salary - meta.leak);
      state.combo = 0;
      audio.playLeak();
      spawnFx(center.x, center.y, `털림 -${meta.leak}만`, 'is-bad');
      if (state.salary <= 0) {
        finishRun(false);
      }
    }
  }

  function tick(ts) {
    if (state.phase !== 'playing') return;
    if (!state.lastFrameTs) state.lastFrameTs = ts;
    const dtMs = Math.min(120, Math.max(0, ts - state.lastFrameTs));
    const dtSec = dtMs / 1000;
    state.lastFrameTs = ts;

    // Fever countdown
    if (state.feverLeft > 0) {
      state.feverLeft = Math.max(0, state.feverLeft - dtSec);
      if (state.feverLeft === 0) {
        el.floatingHammer.innerHTML = getHammerSvg(false);
      }
    }

    // Mode timer
    if (state.mode === 'campaign') {
      state.timeLeft -= dtSec;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        completeCampaignStage();
        return;
      }
    } else {
      state.elapsedEndless += dtSec;
      state.maxStageReachedInRun = getEndlessConfig(state.elapsedEndless).wave;
    }

    // Update holes
    for (const h of holes) {
      if (h.active) {
        h.remainingMs -= dtMs;
        if (h.remainingMs <= 0) {
          handleMoleTimeout(h);
          if (state.phase !== 'playing') return;
        }
      } else if (h.hitAnimMs > 0) {
        h.hitAnimMs -= dtMs;
        if (h.hitAnimMs <= 0) {
          h.btn.classList.remove('is-up', 'is-hit');
          h.tagEl.hidden = true;
          h.svgWrap.innerHTML = '';
        }
      }
    }

    // Spawner
    state.spawnTimerMs -= dtMs;
    if (state.spawnTimerMs <= 0) {
      trySpawnWave();
      const cfg = state.mode === 'campaign' ? getStageConfig() : getEndlessConfig(state.elapsedEndless);
      const jitter = 0.78 + Math.random() * 0.44;
      state.spawnTimerMs = cfg.spawnInterval * jitter * (state.feverLeft > 0 ? 0.78 : 1);
    }

    updateHud();
  }

  function startStage(stageNum) {
    const cfg = CAMPAIGN_STAGES[stageNum - 1];
    state.stageNum = stageNum;
    state.maxStageReachedInRun = Math.max(state.maxStageReachedInRun, stageNum);
    state.stageStartScore = state.score;
    state.timeLeft = cfg.duration;
    state.maxSalary = 100;
    state.salary = Math.min(100, Math.max(state.salary, 75)); // Partial refill between stages
    state.bossSpawnedForStage = false;
    state.spawnTimerMs = 450;
    state.lastFrameTs = 0;
    clearAllHoles();
    hideAllOverlays();
    state.phase = 'playing';
    el.btnPause.disabled = false;
    el.playfield.classList.add('playing-desktop');

    // Rotate live tip
    tipIndex = (tipIndex + 1) % TIPS.length;
    el.liveTip.textContent = TIPS[tipIndex];

    showStageBanner(`STAGE ${cfg.stage} · ${cfg.title}`, cfg.subtitle);
    updateHud();
    startLoop();
  }

  function startCampaign(fromStage = 1) {
    state.mode = 'campaign';
    state.score = 0;
    state.salary = 100;
    state.maxSalary = 100;
    state.combo = 0;
    state.maxCombo = 0;
    state.fever = 0;
    state.feverLeft = 0;
    state.thievesSmashed = 0;
    state.totalClicks = 0;
    state.goodHits = 0;
    state.salarySaved = 0;
    state.salaryBroken = 0;
    state.clearedAll = false;
    state.maxStageReachedInRun = fromStage;
    startStage(fromStage);
  }

  function startEndless() {
    state.mode = 'endless';
    state.stageNum = 1;
    state.maxStageReachedInRun = 1;
    state.score = 0;
    state.stageStartScore = 0;
    state.salary = 200;
    state.maxSalary = 200;
    state.elapsedEndless = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.fever = 0;
    state.feverLeft = 0;
    state.thievesSmashed = 0;
    state.totalClicks = 0;
    state.goodHits = 0;
    state.salarySaved = 0;
    state.salaryBroken = 0;
    state.clearedAll = false;
    state.lastEndlessBossWave = 0;
    state.spawnTimerMs = 450;
    state.lastFrameTs = 0;

    clearAllHoles();
    hideAllOverlays();
    state.phase = 'playing';
    el.btnPause.disabled = false;
    el.playfield.classList.add('playing-desktop');
    showStageBanner('♾️ 무한 오락실 모드', '월급 200만원을 들고 끝까지 버텨라!');
    updateHud();
    startLoop();
  }

  function completeCampaignStage() {
    stopLoop();
    clearAllHoles();
    el.playfield.classList.remove('playing-desktop');

    const cfg = getStageConfig();
    const stageEarned = state.score - state.stageStartScore;
    const passed = stageEarned >= cfg.targetScore && state.salary > 0;

    if (!passed) {
      finishRun(false);
      return;
    }

    // Record stage clear
    if (!records.clearedStages.includes(cfg.stage)) {
      records.clearedStages.push(cfg.stage);
    }
    records.bestStageReached = Math.max(records.bestStageReached, Math.min(10, cfg.stage + 1));
    records.bestCampaignScore = Math.max(records.bestCampaignScore, state.score);
    saveRecords(records);
    refreshRecordViews();

    audio.playStageClear();

    if (cfg.stage >= 10) {
      state.clearedAll = true;
      finishRun(true);
      return;
    }

    // Show Stage Clear Interstitial
    state.phase = 'stageClear';
    el.btnPause.disabled = true;
    el.clearTitle.textContent = `Stage ${cfg.stage} 방어 성공!`;
    el.clearSubtitle.textContent = `다음은 Stage ${cfg.stage + 1}: ${CAMPAIGN_STAGES[cfg.stage].title}`;
    el.clearStats.innerHTML = `
      <div class="stat-card"><span>이번 스테이지 점수</span><strong>+${stageEarned.toLocaleString('ko-KR')}점</strong></div>
      <div class="stat-card"><span>누적 총점</span><strong>${state.score.toLocaleString('ko-KR')}점</strong></div>
      <div class="stat-card"><span>남은 월급 잔액</span><strong>${Math.round(state.salary)}만원</strong></div>
      <div class="stat-card"><span>최대 콤보</span><strong>${state.maxCombo} COMBO</strong></div>
    `;
    el.stageClearOverlay.hidden = false;
  }

  function finishRun(clearedAll) {
    stopLoop();
    clearAllHoles();
    el.playfield.classList.remove('playing-desktop');
    el.btnPause.disabled = true;
    state.phase = 'result';
    state.clearedAll = Boolean(clearedAll);

    if (state.mode === 'campaign') {
      records.bestCampaignScore = Math.max(records.bestCampaignScore, state.score);
      records.bestStageReached = Math.max(records.bestStageReached, state.maxStageReachedInRun);
    } else {
      records.bestEndlessScore = Math.max(records.bestEndlessScore, state.score);
      records.bestEndlessWave = Math.max(records.bestEndlessWave, state.maxStageReachedInRun);
    }
    saveRecords(records);
    refreshRecordViews();

    if (clearedAll) {
      audio.playStageClear();
    } else {
      audio.playGameOver();
    }

    const accuracy = state.totalClicks > 0 ? Math.round((state.goodHits / state.totalClicks) * 100) : 0;
    const summary = {
      mode: state.mode,
      score: state.score,
      maxStage: state.maxStageReachedInRun,
      clearedAll: state.clearedAll,
      thievesSmashed: state.thievesSmashed,
      maxCombo: state.maxCombo,
      accuracy,
      salarySaved: state.salarySaved,
      salaryBroken: state.salaryBroken,
      nickname: records.nickname || '월급 수호자',
    };
    summary.rank = evaluateRank(summary);
    state.lastSummary = summary;

    el.resultRibbon.textContent = summary.rank.ribbon;
    el.resultTitle.textContent = `${summary.rank.grade}등급 · ${summary.rank.title}`;
    el.resultQuote.textContent = summary.rank.quote;
    el.resultStats.innerHTML = `
      <div class="stat-card"><span>최종 점수</span><strong>${summary.score.toLocaleString('ko-KR')}점</strong></div>
      <div class="stat-card"><span>도달 단계</span><strong>${state.mode === 'endless' ? `Wave ${summary.maxStage}` : `Stage ${summary.maxStage}/10`}</strong></div>
      <div class="stat-card"><span>퇴치 두더지</span><strong>${summary.thievesSmashed}마리</strong></div>
      <div class="stat-card"><span>최대 콤보 · 명중률</span><strong>${summary.maxCombo} / ${summary.accuracy}%</strong></div>
    `;
    el.downloadStatus.textContent = '';

    renderCertificate(el.certCanvas, summary);
    hideAllOverlays();
    el.resultOverlay.hidden = false;
    updateHud();
  }

  function pauseGame() {
    if (state.phase !== 'playing') return;
    state.phase = 'paused';
    stopLoop();
    el.playfield.classList.remove('playing-desktop');
    el.pauseOverlay.hidden = false;
  }

  function resumeGame() {
    if (state.phase !== 'paused') return;
    el.pauseOverlay.hidden = true;
    state.phase = 'playing';
    el.playfield.classList.add('playing-desktop');
    startLoop();
  }

  function goToTitle() {
    stopLoop();
    clearAllHoles();
    hideAllOverlays();
    el.playfield.classList.remove('playing-desktop');
    el.btnPause.disabled = true;
    state.phase = 'title';
    state.feverLeft = 0;
    refreshRecordViews();
    el.startOverlay.hidden = false;
    updateHud();
  }

  // Event Wiring
  function bindEvents() {
    // Desktop floating hammer tracker
    el.playfield.addEventListener('pointermove', (ev) => {
      if (ev.pointerType !== 'mouse' || state.phase !== 'playing') {
        el.floatingHammer.classList.remove('visible');
        return;
      }
      const rect = el.playfield.getBoundingClientRect();
      el.floatingHammer.style.left = `${ev.clientX - rect.left}px`;
      el.floatingHammer.style.top = `${ev.clientY - rect.top}px`;
      el.floatingHammer.classList.add('visible');
    });

    el.playfield.addEventListener('pointerleave', () => {
      el.floatingHammer.classList.remove('visible');
    });

    // Keyboard controls
    document.addEventListener('keydown', (ev) => {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      const key = ev.key.toLowerCase();

      if (key === 'm') {
        audio.toggleMute();
        refreshSoundButton();
        return;
      }
      if (key === 'p' || key === 'escape') {
        if (state.phase === 'playing') pauseGame();
        else if (state.phase === 'paused') resumeGame();
        else if (!el.helpOverlay.hidden) el.helpOverlay.hidden = true;
        else if (!el.stageSelectOverlay.hidden) {
          el.stageSelectOverlay.hidden = true;
          el.startOverlay.hidden = false;
        }
        return;
      }

      if (state.phase === 'playing') {
        for (let i = 0; i < KEY_BINDINGS.length; i++) {
          if (KEY_BINDINGS[i].includes(key)) {
            ev.preventDefault();
            const c = getHoleCenterInPlayfield(i);
            whackHole(i, c.x, c.y, false);
            return;
          }
        }
      } else if (state.phase === 'stageClear' && (key === ' ' || key === 'enter')) {
        ev.preventDefault();
        audio.playClick();
        startStage(state.stageNum + 1);
      }
    });

    // Header buttons
    el.btnSound.addEventListener('click', () => {
      audio.toggleMute();
      refreshSoundButton();
      audio.playClick();
    });

    el.btnPause.addEventListener('click', () => {
      audio.playClick();
      if (state.phase === 'playing') pauseGame();
      else if (state.phase === 'paused') resumeGame();
    });

    el.btnHelp.addEventListener('click', () => {
      audio.playClick();
      if (state.phase === 'playing') pauseGame();
      el.helpOverlay.hidden = false;
    });

    document.getElementById('btnCloseHelp').addEventListener('click', () => {
      audio.playClick();
      el.helpOverlay.hidden = true;
    });

    // Title & Stage Select buttons
    document.getElementById('btnStartCampaign').addEventListener('click', () => {
      audio.playClick();
      startCampaign(1);
    });

    document.getElementById('btnStartEndless').addEventListener('click', () => {
      audio.playClick();
      startEndless();
    });

    document.getElementById('btnStageSelect').addEventListener('click', () => {
      audio.playClick();
      refreshStageGrid();
      el.startOverlay.hidden = true;
      el.stageSelectOverlay.hidden = false;
    });

    document.getElementById('btnCloseStageSelect').addEventListener('click', () => {
      audio.playClick();
      el.stageSelectOverlay.hidden = true;
      el.startOverlay.hidden = false;
    });

    // Stage Clear buttons
    el.btnNextStage.addEventListener('click', () => {
      audio.playClick();
      startStage(state.stageNum + 1);
    });

    el.btnClearCertificate.addEventListener('click', () => {
      audio.playClick();
      finishRun(false);
    });

    // Pause buttons
    document.getElementById('btnResume').addEventListener('click', () => {
      audio.playClick();
      resumeGame();
    });

    document.getElementById('btnRestartRun').addEventListener('click', () => {
      audio.playClick();
      if (state.mode === 'endless') startEndless();
      else startCampaign(1);
    });

    document.getElementById('btnQuitToTitle').addEventListener('click', () => {
      audio.playClick();
      goToTitle();
    });

    // Result & Certificate controls
    const updateNickname = () => {
      const nick = el.nicknameInput.value.trim().slice(0, 12) || '월급 수호자';
      records.nickname = nick;
      saveRecords(records);
      if (state.lastSummary) {
        state.lastSummary.nickname = nick;
        renderCertificate(el.certCanvas, state.lastSummary);
      }
    };

    el.btnApplyNick.addEventListener('click', () => {
      audio.playClick();
      updateNickname();
      el.downloadStatus.textContent = `상장 닉네임이 "${records.nickname}"(으)로 반영되었습니다.`;
    });

    el.nicknameInput.addEventListener('change', updateNickname);

    el.btnDownloadCert.addEventListener('click', async () => {
      audio.playClick();
      updateNickname();
      const res = await downloadCertificate(el.certCanvas, records.nickname);
      if (res.ok) {
        el.downloadStatus.textContent = `✅ ${res.filename} (${res.width}×${res.height} PNG) 저장 완료!`;
      } else {
        el.downloadStatus.textContent = res.message;
      }
    });

    el.btnRetryResult.addEventListener('click', () => {
      audio.playClick();
      if (state.mode === 'endless') startEndless();
      else startCampaign(1);
    });

    el.btnHomeResult.addEventListener('click', () => {
      audio.playClick();
      goToTitle();
    });
  }

  // Expose read-only inspection & helper hook for QA verification
  global.__MOLE_ARCADE__ = {
    getState: () => ({
      phase: state.phase,
      mode: state.mode,
      stageNum: state.stageNum,
      score: state.score,
      salary: state.salary,
      timeLeft: state.timeLeft,
      combo: state.combo,
      thievesSmashed: state.thievesSmashed,
      activeHoles: holes.filter((h) => h.active).map((h) => ({ index: h.index, type: h.type, hp: h.hp })),
      records,
    }),
    openResultPreview: () => finishRun(state.clearedAll),
  };

  // Init
  buildBoard();
  populateStaticModals();
  refreshRecordViews();
  refreshSoundButton();
  bindEvents();
  updateHud();
})(window);
