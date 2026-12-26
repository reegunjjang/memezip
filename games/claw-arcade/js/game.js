(function () {
  'use strict';
  const CA = (window.ClawArcade = window.ClawArcade || {});

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const WORLD = CA.WORLD;

  // DOM References
  const elCabinet = document.getElementById('cabinet');
  const elHudStage = document.getElementById('hudStage');
  const elHudGoal = document.getElementById('hudGoal');
  const elHudCoins = document.getElementById('hudCoins');
  const elHudTotalStars = document.getElementById('hudTotalStars');
  const elStageTitle = document.getElementById('stageTitleLabel');
  const elStageTip = document.getElementById('stageTipLabel');
  const elDexCountBadge = document.getElementById('dexCountBadge');

  const elBtnAction = document.getElementById('btnAction');
  const elBtnActionLabel = document.getElementById('btnActionLabel');
  const elBtnActionSub = document.getElementById('btnActionSub');
  const elBtnShake = document.getElementById('btnShake');
  const elShakeCountSub = document.getElementById('shakeCountSub');
  const elBtnLeft = document.getElementById('btnLeft');
  const elBtnRight = document.getElementById('btnRight');
  const elStickBase = document.getElementById('stickBase');
  const elStickKnob = document.getElementById('stickKnob');
  const elBtnMute = document.getElementById('btnMute');

  const elSideStageName = document.getElementById('sideStageName');
  const elSideStageSub = document.getElementById('sideStageSub');
  const elSideMission = document.getElementById('sideMission');
  const elSideStar3 = document.getElementById('sideStar3');
  const elSideStar2 = document.getElementById('sideStar2');
  const elSidePlayerTitle = document.getElementById('sidePlayerTitle');
  const elGrabbedTray = document.getElementById('grabbedTray');

  const elResultOverlay = document.getElementById('resultOverlay');
  const elResultRibbon = document.getElementById('resultRibbon');
  const elResultHeading = document.getElementById('resultHeading');
  const elResultStars = document.getElementById('resultStars');
  const elResultDesc = document.getElementById('resultDesc');
  const elResultPrizes = document.getElementById('resultPrizes');
  const elBtnNextStage = document.getElementById('btnNextStage');

  const elStagesModal = document.getElementById('stagesModal');
  const elStageGrid = document.getElementById('stageGrid');
  const elModalTotalStars = document.getElementById('modalTotalStars');

  const elDexModal = document.getElementById('dexModal');
  const elDexGrid = document.getElementById('dexGrid');
  const elDexTitleText = document.getElementById('dexTitleText');
  const elDexProgressText = document.getElementById('dexProgressText');
  const elPosterToast = document.getElementById('posterToast');

  // Game State
  let saveState = CA.Storage.load();
  CA.Audio.setMuted(saveState.muted);

  let currentStage = CA.Stages.get(saveState.lastStage || 1);
  let coinsLeft = currentStage.coins;
  let shakesLeft = currentStage.shakes;
  let stageScore = 0;
  let stageEnded = false;
  let grabbedThisRun = [];
  let resultOverlayTimer = null;

  // Visual FX
  const particles = [];
  const callouts = [];
  let chuteFlashTimer = 0;
  let lastMotorMode = null;

  // Input State
  const keys = { left: false, right: false };
  let pointerDir = 0; // -1..1 from virtual joystick or dir buttons

  const engine = new CA.PhysicsEngine({
    onDropStart() {
      CA.Audio.playCoin();
    },
    onTimingStart() {
      CA.Audio.stopMotor();
      addCallout(engine.claw.headX, Math.max(95, engine.claw.headY - 40), '타이밍 맞춰 잡기!', '#f59e0b');
    },
    onClamp(quality, label, power, x, y) {
      CA.Audio.playClamp(quality);
      const color = quality === 'perfect' ? '#f59e0b' : quality === 'good' ? '#16a34a' : '#ef4444';
      const text = quality === 'perfect' ? '⚡ 퍼펙트 그립!' : quality === 'good' ? '👍 안정 그립!' : '💦 힘 약함...';
      addCallout(x, Math.max(95, y - 26), text, color);
      if (quality === 'perfect') {
        saveState.perfectGrips = (saveState.perfectGrips || 0) + 1;
        CA.Storage.save(saveState);
        spawnSparks(x, y + 32, '#fde047', 16);
      }
    },
    onNudge(x, y, text) {
      CA.Audio.playNudge();
      addCallout(x, Math.max(100, y - 24), text || '밀치기!', '#0284c7');
      spawnSparks(x, y, '#38bdf8', 8);
    },
    onSlip(x, y) {
      CA.Audio.playSlip();
      addCallout(x, Math.max(110, y - 24), '앗, 미끄러졌다!', '#ef4444');
    },
    onRelease() {
      CA.Audio.playRelease();
    },
    onBump(intensity) {
      CA.Audio.playBump(intensity);
    },
    onShake(count) {
      CA.Audio.playShake();
      const lines = [
        '쿵! 기계 흔들기!',
        '사장님: 어허! 흔들지 마~!',
        '사장님: 삐뽀! 눈치 보인다!',
        '흔들기 신공 발동!'
      ];
      addCallout(270, 175, lines[(count - 1) % lines.length], '#ea580c');
      spawnSparks(136, WORLD.floorY - currentStage.chuteWallHeight, '#fbbf24', 12);
    },
    onPrizeScored(def, x, y) {
      CA.Audio.playPrizeDrop(def.rarity);
      chuteFlashTimer = 0.85;
      stageScore += def.points;
      grabbedThisRun.push(def);

      // Update persistent collection immediately (auto-save!)
      saveState.collection[def.id] = (saveState.collection[def.id] || 0) + 1;
      saveState.totalGrabbed = (saveState.totalGrabbed || 0) + 1;
      CA.Storage.save(saveState);

      const isNew = saveState.collection[def.id] === 1;
      addCallout(100, 445, `${isNew ? 'NEW! ' : ''}${def.name.replace(' (BOSS)', '')} GET!`, '#16a34a');
      spawnConfetti(88, 520, def.isBoss ? 48 : 26);

      updateHud();
      renderGrabbedTray();
      checkStageOutcome(false);
    },
    onTurnComplete() {
      // Bonus: slowly recharge 1 shake every 2 attempts? No, stage shakes are generous; check outcome
      checkStageOutcome(true);
    }
  });

  function addCallout(x, y, text, color) {
    callouts.push({
      x: Math.max(95, Math.min(WORLD.width - 95, x)),
      y,
      text,
      color: color || '#1e293b',
      life: 1.25,
      maxLife: 1.25
    });
  }

  function spawnSparks(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 55 + Math.random() * 140;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        size: 3 + Math.random() * 4,
        color,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        gravity: 340
      });
    }
  }

  function spawnConfetti(x, y, count) {
    const palette = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ec4899', '#a855f7'];
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const sp = 120 + Math.random() * 260;
      particles.push({
        x: x + (Math.random() - 0.5) * 35,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 90,
        size: 5 + Math.random() * 5,
        color: palette[i % palette.length],
        life: 0.9 + Math.random() * 0.6,
        maxLife: 1.5,
        gravity: 380,
        confetti: true,
        rot: Math.random() * Math.PI
      });
    }
  }

  function getGoalProgress() {
    if (currentStage.bossTargetId) {
      const gotBoss = grabbedThisRun.some((d) => d.id === currentStage.bossTargetId);
      return { current: gotBoss ? 1 : 0, target: 1, done: gotBoss };
    }
    const cur = grabbedThisRun.length;
    return { current: Math.min(cur, currentStage.goalCount), target: currentStage.goalCount, done: cur >= currentStage.goalCount };
  }

  function startStage(stageId) {
    if (resultOverlayTimer) {
      clearTimeout(resultOverlayTimer);
      resultOverlayTimer = null;
    }
    const st = CA.Stages.get(stageId);
    currentStage = st;
    saveState.lastStage = st.id;
    CA.Storage.save(saveState);

    coinsLeft = st.coins;
    shakesLeft = st.shakes;
    stageScore = 0;
    stageEnded = false;
    grabbedThisRun = [];
    callouts.length = 0;
    particles.length = 0;
    chuteFlashTimer = 0;

    elCabinet.style.setProperty('--cabinet-color', st.cabinetColor);
    elCabinet.style.setProperty('--cabinet-accent', st.cabinetAccent);
    document.documentElement.style.setProperty('--cabinet-color', st.cabinetColor);

    elResultOverlay.classList.add('hidden');
    engine.loadStage(st);
    updateHud();
    renderGrabbedTray();
    addCallout(270, 220, `STAGE ${st.id} · ${st.name}`, st.cabinetColor);
  }

  function checkStageOutcome(turnEnded) {
    if (stageEnded) return;
    const goal = getGoalProgress();
    if (goal.done) {
      stageEnded = true;
      CA.Audio.stopMotor();
      CA.Audio.playStageClear();

      // Calculate 1~3 stars based on remaining coins
      let stars = 1;
      if (coinsLeft >= currentStage.star3CoinsLeft) stars = 3;
      else if (coinsLeft >= currentStage.star2CoinsLeft) stars = 2;

      const key = String(currentStage.id);
      const prevStars = Number(saveState.stageStars[key] || 0);
      if (stars > prevStars) saveState.stageStars[key] = stars;

      const bonusScore = stageScore + coinsLeft * 150;
      if (bonusScore > (saveState.stageBestScore[key] || 0)) {
        saveState.stageBestScore[key] = bonusScore;
      }
      if (currentStage.id < 10 && saveState.unlockedStage < currentStage.id + 1) {
        saveState.unlockedStage = currentStage.id + 1;
      }
      CA.Storage.save(saveState);
      updateHud();

      // Show clear overlay after a tiny celebratory beat
      resultOverlayTimer = setTimeout(() => showResultOverlay(true, stars), 450);
      return;
    }

    // Check failure when turn is complete and no coins left
    if (turnEnded && coinsLeft <= 0) {
      stageEnded = true;
      CA.Audio.stopMotor();
      CA.Audio.playStageFail();
      resultOverlayTimer = setTimeout(() => showResultOverlay(false, 0), 350);
    }
  }

  function showResultOverlay(cleared, stars) {
    elResultOverlay.classList.remove('hidden');
    elResultPrizes.innerHTML = '';

    if (cleared) {
      const isFinalBoss = currentStage.id === 10;
      elResultRibbon.textContent = isFinalBoss ? '🏆 ALL CLEAR! LEGEND!' : 'STAGE CLEAR!';
      elResultRibbon.classList.remove('fail');
      elResultHeading.textContent = isFinalBoss
        ? '황금 왕피규어 정복 완료!'
        : `${currentStage.id}단계 클리어!`;
      elResultStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      elResultDesc.textContent = isFinalBoss
        ? `전설의 문방구 뽑기 신 등극! 남은 코인 ${coinsLeft}개 · 도감 PNG를 저장해 자랑해 보세요!`
        : `남은 코인 ${coinsLeft}개로 별 ${stars}개 획득! 다음 뽑기 기계가 해금됐습니다.`;
      elBtnNextStage.style.display = currentStage.id < 10 ? '' : 'none';
    } else {
      elResultRibbon.textContent = 'COIN EMPTY';
      elResultRibbon.classList.add('fail');
      elResultHeading.textContent = '500원 코인이 다 떨어졌어요!';
      elResultStars.textContent = '☆ ☆ ☆';
      elResultDesc.textContent = '집게 힘 타이밍(황금 존)과 흔들기(Shift)를 조합해서 다시 도전해 보세요!';
      elBtnNextStage.style.display = 'none';
    }

    grabbedThisRun.forEach((def) => {
      elResultPrizes.appendChild(createPrizeChip(def));
    });
  }

  function createPrizeChip(def) {
    const pill = document.createElement('span');
    pill.className = 'tray-pill';
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 48;
    const g = c.getContext('2d');
    g.translate(24, 24);
    CA.Prizes.drawPrize(g, def, def.isBoss ? 0.56 : 0.68, 0);
    const label = document.createElement('span');
    label.textContent = def.name.replace(' (BOSS)', '');
    pill.appendChild(c);
    pill.appendChild(label);
    return pill;
  }

  function renderGrabbedTray() {
    if (!elGrabbedTray) return;
    elGrabbedTray.innerHTML = '';
    if (grabbedThisRun.length === 0) {
      const empty = document.createElement('span');
      empty.className = 'tray-empty';
      empty.textContent = '아직 뽑은 경품이 없어요!';
      elGrabbedTray.appendChild(empty);
      return;
    }
    grabbedThisRun.forEach((def) => {
      elGrabbedTray.appendChild(createPrizeChip(def));
    });
  }

  function updateHud() {
    const goal = getGoalProgress();
    const totalStars = CA.Storage.getTotalStars(saveState);
    const uniqueCount = CA.Storage.getUniquePrizeCount(saveState);
    const totalPrizes = CA.Prizes.LIST.length;

    elHudStage.textContent = `${currentStage.id} / 10`;
    elHudGoal.textContent = `${goal.current} / ${goal.target}`;
    elHudCoins.textContent = String(coinsLeft);
    elHudTotalStars.textContent = `★ ${totalStars}`;
    elDexCountBadge.textContent = `${uniqueCount}/${totalPrizes}`;

    elStageTitle.textContent = `${currentStage.id}단계 · ${currentStage.name}`;
    elStageTip.textContent = currentStage.tip;

    if (elSideStageName) elSideStageName.textContent = `${currentStage.id}단계 · ${currentStage.name}`;
    if (elSideStageSub) elSideStageSub.textContent = currentStage.subtitle;
    if (elSideMission) {
      elSideMission.textContent = currentStage.bossTargetId
        ? '목표: 황금 왕피규어(BOSS) 출구로 뽑기!'
        : `목표: 경품 ${currentStage.goalCount}개 출구로 떨어뜨리기`;
    }
    if (elSideStar3) elSideStar3.textContent = String(currentStage.star3CoinsLeft);
    if (elSideStar2) elSideStar2.textContent = String(currentStage.star2CoinsLeft);
    if (elSidePlayerTitle) elSidePlayerTitle.textContent = CA.Storage.getPlayerTitle(saveState);

    elShakeCountSub.textContent = `×${shakesLeft} · SHIFT`;
    elBtnShake.disabled = shakesLeft <= 0 || stageEnded;
    elBtnMute.textContent = CA.Audio.isMuted() ? '🔇' : '🔊';
  }

  function updateActionButtonLabel() {
    const st = engine.claw.state;
    elBtnAction.classList.remove('timing-hot');
    if (stageEnded) {
      elBtnActionLabel.textContent = '완료';
      elBtnActionSub.textContent = '결과 확인';
      elBtnAction.disabled = true;
      return;
    }
    if (st === 'READY') {
      elBtnAction.disabled = coinsLeft <= 0;
      elBtnActionLabel.textContent = '하강!';
      elBtnActionSub.textContent = 'SPACE';
    } else if (st === 'DROPPING') {
      elBtnAction.disabled = false;
      elBtnActionLabel.textContent = '멈춤/잡기';
      elBtnActionSub.textContent = '높이 조절';
    } else if (st === 'TIMING') {
      elBtnAction.disabled = false;
      elBtnActionLabel.textContent = '⚡ 꽉 잡기!';
      elBtnActionSub.textContent = '지금 클릭!';
      elBtnAction.classList.add('timing-hot');
    } else {
      elBtnAction.disabled = true;
      elBtnActionLabel.textContent = st === 'LIFTING' ? '끌어올림' : st === 'RETURNING' ? '이동 중' : '대기';
      elBtnActionSub.textContent = '흔들기 가능';
    }
  }

  function handleActionPress() {
    if (stageEnded) return;
    const acted = engine.pressAction(() => {
      if (coinsLeft <= 0) return false;
      coinsLeft--;
      saveState.totalCoinsSpent = (saveState.totalCoinsSpent || 0) + 1;
      CA.Storage.save(saveState);
      updateHud();
      return true;
    });
    if (acted) updateActionButtonLabel();
  }

  function handleShakePress() {
    if (stageEnded || shakesLeft <= 0) return;
    if (engine.triggerShake()) {
      shakesLeft--;
      saveState.totalShakes = (saveState.totalShakes || 0) + 1;
      CA.Storage.save(saveState);
      updateHud();
    }
  }

  // Modals: Stages & Dex
  function openStagesModal() {
    CA.Audio.playClick();
    elModalTotalStars.textContent = `${CA.Storage.getTotalStars(saveState)} / 30`;
    elStageGrid.innerHTML = '';

    CA.Stages.LIST.forEach((st) => {
      const unlocked = st.id <= saveState.unlockedStage;
      const stars = Number(saveState.stageStars[String(st.id)] || 0);
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'stage-tile' + (st.id === currentStage.id ? ' current' : '') + (unlocked ? '' : ' locked');
      tile.disabled = !unlocked;
      tile.innerHTML = `
        <div class="stage-tile-top">
          <span class="stage-num-badge" style="background:${unlocked ? st.cabinetColor : '#9c8666'}">
            ${st.id === 10 ? '👑 BOSS 10' : `STAGE ${st.id}`}
          </span>
          <span class="stage-tile-stars">${unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '🔒 잠김'}</span>
        </div>
        <div class="stage-tile-name">${st.name}</div>
        <div class="stage-tile-sub">${st.subtitle}</div>
      `;
      if (unlocked) {
        tile.addEventListener('click', () => {
          CA.Audio.playClick();
          elStagesModal.classList.add('hidden');
          startStage(st.id);
        });
      }
      elStageGrid.appendChild(tile);
    });

    elStagesModal.classList.remove('hidden');
  }

  function openDexModal() {
    CA.Audio.playClick();
    const uniqueCount = CA.Storage.getUniquePrizeCount(saveState);
    elDexTitleText.textContent = CA.Storage.getPlayerTitle(saveState);
    elDexProgressText.textContent = `${uniqueCount} / ${CA.Prizes.LIST.length}`;
    elPosterToast.textContent = '';
    elDexGrid.innerHTML = '';

    CA.Prizes.LIST.forEach((prize) => {
      const count = (saveState.collection && saveState.collection[prize.id]) || 0;
      const owned = count > 0;
      const rmeta = CA.Prizes.RARITY_META[prize.rarity];

      const card = document.createElement('div');
      card.className = 'dex-card' + (owned ? '' : ' locked');

      const top = document.createElement('div');
      top.className = 'dex-card-top';
      top.innerHTML = `
        <span class="rarity-tag" style="color:${owned ? rmeta.color : '#8b7355'};background:${owned ? rmeta.bg : '#e2d5bc'}">${rmeta.label}</span>
        <span class="dex-count">${owned ? `×${count}` : `ST.${prize.stage}`}</span>
      `;
      card.appendChild(top);

      const thumb = document.createElement('canvas');
      thumb.className = 'dex-thumb';
      thumb.width = 144;
      thumb.height = 144;
      const tctx = thumb.getContext('2d');
      tctx.translate(72, 74);
      if (owned) {
        CA.Prizes.drawPrize(tctx, prize, prize.isBoss ? 1.35 : 1.65, 0);
      } else {
        tctx.fillStyle = '#d3c09d';
        tctx.beginPath();
        tctx.arc(0, 0, 38, 0, Math.PI * 2);
        tctx.fill();
        tctx.fillStyle = '#8b7355';
        tctx.font = '900 44px sans-serif';
        tctx.textAlign = 'center';
        tctx.fillText('?', 0, 15);
      }
      card.appendChild(thumb);

      const nameEl = document.createElement('div');
      nameEl.className = 'dex-name';
      nameEl.textContent = owned ? prize.name : '??? (미획득)';
      card.appendChild(nameEl);

      const descEl = document.createElement('div');
      descEl.className = 'dex-desc';
      descEl.textContent = owned ? prize.desc : `${prize.stage}단계 뽑기 기계에서 출몰!`;
      card.appendChild(descEl);

      elDexGrid.appendChild(card);
    });

    elDexModal.classList.remove('hidden');
  }

  async function triggerPosterDownload() {
    CA.Audio.playClick();
    const res = await CA.Poster.downloadPoster(saveState);
    if (elPosterToast) {
      elPosterToast.textContent = `✅ ${res.filename} (${res.width}×${res.height}) 저장 완료!`;
    }
    addCallout(270, 160, '🖼️ 1080×1350 도감 PNG 저장!', '#16a34a');
    return res;
  }

  // Event Bindings
  document.getElementById('btnStages').addEventListener('click', openStagesModal);
  document.getElementById('btnDex').addEventListener('click', openDexModal);
  document.getElementById('btnQuickRestart').addEventListener('click', () => {
    CA.Audio.playClick();
    startStage(currentStage.id);
  });
  document.getElementById('btnRetryStage').addEventListener('click', () => {
    CA.Audio.playClick();
    startStage(currentStage.id);
  });
  elBtnNextStage.addEventListener('click', () => {
    CA.Audio.playClick();
    if (currentStage.id < 10) startStage(currentStage.id + 1);
  });
  document.getElementById('btnOverlayPoster').addEventListener('click', triggerPosterDownload);
  document.getElementById('btnDownloadPoster').addEventListener('click', triggerPosterDownload);
  const btnSidePoster = document.getElementById('btnSidePoster');
  if (btnSidePoster) btnSidePoster.addEventListener('click', triggerPosterDownload);

  elBtnMute.addEventListener('click', () => {
    const next = !CA.Audio.isMuted();
    CA.Audio.setMuted(next);
    saveState.muted = next;
    CA.Storage.save(saveState);
    updateHud();
    if (!next) CA.Audio.playClick();
  });

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      CA.Audio.playClick();
      const target = document.getElementById(btn.getAttribute('data-close'));
      if (target) target.classList.add('hidden');
    });
  });

  [elStagesModal, elDexModal].forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  });

  // Action & Shake Buttons
  elBtnAction.addEventListener('click', handleActionPress);
  elBtnShake.addEventListener('click', handleShakePress);

  // Left / Right Hold Buttons
  function bindHoldButton(el, dir) {
    const start = (e) => {
      e.preventDefault();
      pointerDir = dir;
      el.classList.add('active');
      elStickKnob.style.transform = `translateX(${dir * 16}px)`;
    };
    const end = (e) => {
      if (e) e.preventDefault();
      if (pointerDir === dir) pointerDir = 0;
      el.classList.remove('active');
      elStickKnob.style.transform = 'translateX(0px)';
    };
    el.addEventListener('pointerdown', start);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointerleave', end);
    el.addEventListener('pointercancel', end);
  }
  bindHoldButton(elBtnLeft, -1);
  bindHoldButton(elBtnRight, 1);

  // Virtual Analog-Feel Joystick Drag
  let stickPointerId = null;
  let stickOriginX = 0;
  elStickBase.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    stickPointerId = e.pointerId;
    elStickBase.setPointerCapture(e.pointerId);
    const rect = elStickBase.getBoundingClientRect();
    stickOriginX = rect.left + rect.width / 2;
    updateStick(e.clientX);
  });
  elStickBase.addEventListener('pointermove', (e) => {
    if (e.pointerId !== stickPointerId) return;
    updateStick(e.clientX);
  });
  function releaseStick(e) {
    if (e.pointerId !== stickPointerId) return;
    stickPointerId = null;
    pointerDir = 0;
    elStickKnob.style.transform = 'translateX(0px)';
  }
  elStickBase.addEventListener('pointerup', releaseStick);
  elStickBase.addEventListener('pointercancel', releaseStick);

  function updateStick(clientX) {
    const dx = Math.max(-24, Math.min(24, clientX - stickOriginX));
    elStickKnob.style.transform = `translateX(${dx}px)`;
    pointerDir = Math.abs(dx) < 4 ? 0 : dx / 24;
  }

  // Keyboard Controls
  window.addEventListener('keydown', (e) => {
    if (!elStagesModal.classList.contains('hidden') || !elDexModal.classList.contains('hidden')) {
      if (e.key === 'Escape') {
        elStagesModal.classList.add('hidden');
        elDexModal.classList.add('hidden');
      }
      return;
    }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      keys.left = true;
      elStickKnob.style.transform = 'translateX(-16px)';
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      keys.right = true;
      elStickKnob.style.transform = 'translateX(16px)';
    } else if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'Enter') {
      e.preventDefault();
      if (!e.repeat) {
        elBtnAction.classList.add('pressed');
        handleActionPress();
      }
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE' || e.code === 'KeyW' || e.code === 'ArrowUp') {
      e.preventDefault();
      if (!e.repeat) {
        elBtnShake.classList.add('pressed');
        handleShakePress();
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      keys.left = false;
      if (!keys.right) elStickKnob.style.transform = 'translateX(0px)';
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      keys.right = false;
      if (!keys.left) elStickKnob.style.transform = 'translateX(0px)';
    } else if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'Enter') {
      elBtnAction.classList.remove('pressed');
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE' || e.code === 'KeyW' || e.code === 'ArrowUp') {
      elBtnShake.classList.remove('pressed');
    }
  });

  // Canvas Rendering
  function render() {
    ctx.save();

    // Apply camera shake offset when 흔들기 skill fires!
    if (engine.shakeEffect.timer > 0) {
      const mag = engine.shakeEffect.intensity * (engine.shakeEffect.timer / 0.42);
      const sx = (Math.random() - 0.5) * mag * 2;
      const sy = (Math.random() - 0.5) * mag * 1.2;
      ctx.translate(sx, sy);
    }

    // 1. Warm Arcade Interior Backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, WORLD.height);
    bgGrad.addColorStop(0, currentStage.bgTint || '#fff9ed');
    bgGrad.addColorStop(0.75, '#f6e7cc');
    bgGrad.addColorStop(1, '#e6cfa7');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);

    // Warm fluorescent top showcase light cone
    const lightGrad = ctx.createRadialGradient(270, 26, 20, 270, 120, 320);
    lightGrad.addColorStop(0, 'rgba(255, 255, 240, 0.85)');
    lightGrad.addColorStop(1, 'rgba(255, 255, 240, 0)');
    ctx.fillStyle = lightGrad;
    ctx.fillRect(0, 0, WORLD.width, 320);

    // Subtle checkered retro stationery wallpaper
    ctx.fillStyle = 'rgba(180, 130, 75, 0.065)';
    for (let y = 70; y < WORLD.floorY; y += 36) {
      for (let x = 20; x < WORLD.rightWall; x += 36) {
        if (((x / 36 + y / 36) | 0) % 2 === 0) {
          ctx.fillRect(x, y, 36, 36);
        }
      }
    }

    // Back-wall stage emblem watermark
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = currentStage.cabinetColor;
    ctx.font = '900 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`STAGE ${currentStage.id}`, 325, 260);
    ctx.font = '800 18px sans-serif';
    ctx.fillText(currentStage.name, 325, 290);
    ctx.restore();

    // 2. Prize Chute (Left Drop Zone)
    const wallTopY = WORLD.floorY - currentStage.chuteWallHeight;
    ctx.fillStyle = chuteFlashTimer > 0 ? 'rgba(74, 222, 128, 0.28)' : 'rgba(30, 41, 59, 0.14)';
    ctx.fillRect(WORLD.leftWall, wallTopY, WORLD.chuteRightX - WORLD.leftWall - WORLD.chuteWallHalfW, WORLD.height - wallTopY);

    // Chute dark drop tunnel bottom
    const chuteGrad = ctx.createLinearGradient(0, WORLD.floorY - 26, 0, WORLD.height);
    chuteGrad.addColorStop(0, 'rgba(15, 23, 42, 0.25)');
    chuteGrad.addColorStop(1, 'rgba(15, 23, 42, 0.82)');
    ctx.fillStyle = chuteGrad;
    ctx.fillRect(WORLD.leftWall, WORLD.floorY - 26, WORLD.chuteRightX - WORLD.leftWall - WORLD.chuteWallHalfW, WORLD.height - WORLD.floorY + 26);

    // Chute label & downward arrows
    ctx.save();
    ctx.fillStyle = chuteFlashTimer > 0 ? '#16a34a' : '#475569';
    ctx.font = '900 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('출구', 76, WORLD.floorY - 30);
    ctx.font = '900 18px sans-serif';
    ctx.fillText('▼', 76, WORLD.floorY - 10);
    ctx.restore();

    // 3. Machine Floor Deck (Right of chute)
    ctx.fillStyle = '#334155';
    ctx.fillRect(WORLD.chuteRightX, WORLD.floorY, WORLD.rightWall - WORLD.chuteRightX, WORLD.height - WORLD.floorY);
    // Floor top checkered trim
    for (let fx = WORLD.chuteRightX; fx < WORLD.rightWall; fx += 24) {
      ctx.fillStyle = ((fx / 24) | 0) % 2 === 0 ? '#facc15' : '#1e293b';
      ctx.fillRect(fx, WORLD.floorY, Math.min(24, WORLD.rightWall - fx), 8);
    }

    // 4. Ramps (Stages 3, 8, 10)
    (currentStage.ramps || []).forEach((ramp) => {
      ctx.save();
      ctx.strokeStyle = '#33241d';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ramp.x1, ramp.y1);
      ctx.lineTo(ramp.x2, ramp.y2);
      ctx.stroke();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(ramp.x1, ramp.y1);
      ctx.lineTo(ramp.x2, ramp.y2);
      ctx.stroke();
      ctx.restore();
    });

    // 5. Aiming Drop Guide Laser (subtle dashed line when READY)
    if (engine.claw.state === 'READY' && !stageEnded) {
      const tips = engine.getProngTips();
      ctx.save();
      ctx.strokeStyle = 'rgba(224, 62, 54, 0.34)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(tips.center.x, tips.center.y);
      ctx.lineTo(tips.center.x, WORLD.floorY - 6);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Draw Prizes (Non-held first, then held prize inside claw)
    engine.bodies.forEach((b) => {
      if (b.scored || b === engine.claw.heldBody) return;
      drawBody(b);
    });

    // 7. Draw Crane Gantry Rail, Cable, Held Prize, and Articulated Prongs
    drawClawSystem();

    // 8. Chute Divider Acrylic Wall (drawn cleanly over lower edge)
    const wallLeft = WORLD.chuteRightX - WORLD.chuteWallHalfW;
    ctx.save();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(wallLeft, wallTopY - WORLD.chuteWallHalfW, WORLD.chuteWallHalfW * 2, currentStage.chuteWallHeight + WORLD.chuteWallHalfW + 30, 7);
    ctx.fill();
    ctx.stroke();
    // Red safety cap on top of divider lip
    ctx.fillStyle = currentStage.cabinetColor;
    ctx.beginPath();
    ctx.arc(WORLD.chuteRightX, wallTopY, WORLD.chuteWallHalfW, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Stage Guard Bar (Stage 9 & 10)
    if (currentStage.guardBar) {
      const gb = currentStage.guardBar;
      ctx.save();
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#2b1a14';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(gb.x, gb.y, gb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2b1a14';
      ctx.beginPath();
      ctx.arc(gb.x, gb.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Inner side cabinet walls
    ctx.fillStyle = '#2b1a14';
    ctx.fillRect(0, 0, WORLD.leftWall, WORLD.height);
    ctx.fillRect(WORLD.rightWall, 0, WORLD.width - WORLD.rightWall, WORLD.height);
    ctx.fillStyle = '#475569';
    ctx.fillRect(WORLD.leftWall - 4, 0, 4, WORLD.height);
    ctx.fillRect(WORLD.rightWall, 0, 4, WORLD.height);

    // 9. Grip Force Timing Gauge Overlay (right above the claw during TIMING!)
    if (engine.claw.state === 'TIMING') {
      drawTimingGauge();
    }

    // 10. Particles & Floating Comic Callouts
    drawParticles();
    drawCallouts();

    // 11. Subtle Arcade Glass Reflection Streaks
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
    ctx.beginPath();
    ctx.moveTo(45, 0);
    ctx.lineTo(105, 0);
    ctx.lineTo(40, 260);
    ctx.lineTo(20, 260);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  function drawBody(b) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    // Soft drop shadow
    ctx.save();
    ctx.translate(2, 4);
    ctx.fillStyle = 'rgba(30, 20, 10, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, b.r * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    CA.Prizes.drawPrize(ctx, b.def, 1, engine.time);
    ctx.restore();

    // Boss crown arrow indicator if Boss Stage
    if (b.def.isBoss && !b.scored) {
      const bob = Math.sin(engine.time * 6) * 4;
      ctx.save();
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.font = '900 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText('👑 BOSS', b.x, b.y - b.r - 16 + bob);
      ctx.fillText('👑 BOSS', b.x, b.y - b.r - 16 + bob);
      ctx.restore();
    }
  }

  function drawClawSystem() {
    const c = engine.claw;

    // Top Chrome Gantry Rail
    ctx.fillStyle = '#64748b';
    ctx.fillRect(WORLD.leftWall, WORLD.railY - 12, WORLD.rightWall - WORLD.leftWall, 14);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(WORLD.leftWall, WORLD.railY - 9, WORLD.rightWall - WORLD.leftWall, 5);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.strokeRect(WORLD.leftWall, WORLD.railY - 12, WORLD.rightWall - WORLD.leftWall, 14);

    // Cable from rail trolley to swinging claw head
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(c.railX, WORLD.railY + 6);
    ctx.lineTo(c.headX, c.headY);
    ctx.stroke();

    // Trolley Carriage on Rail
    ctx.save();
    ctx.translate(c.railX, WORLD.railY - 4);
    ctx.fillStyle = currentStage.cabinetColor;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-24, -14, 48, 26, 7);
    ctx.fill();
    ctx.stroke();
    // Wheels
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(-14, -4, 4.5, 0, Math.PI * 2);
    ctx.arc(14, -4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Draw held prize right between back/front prongs
    if (c.heldBody) {
      drawBody(c.heldBody);
    }

    // Swinging Claw Head & Articulated Steel Prongs
    ctx.save();
    ctx.translate(c.headX, c.headY);
    ctx.rotate(c.swingAngle);

    const spread = 12 + c.openRatio * 27;
    const elbowX = spread + 10;
    const elbowY = 24;
    const tipX = spread;
    const tipY = 44 - c.openRatio * 7;

    // Left & Right 2-segment metallic prongs
    [-1, 1].forEach((side) => {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(side * 10, 6);
      ctx.lineTo(side * elbowX, elbowY);
      ctx.lineTo(side * tipX, tipY);
      ctx.stroke();

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(side * 10, 6);
      ctx.lineTo(side * elbowX, elbowY);
      ctx.lineTo(side * tipX, tipY);
      ctx.stroke();

      // Red rubber grip pad at tip
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(side * tipX, tipY, 4.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Claw Motor Hub
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-18, -10, 36, 22, 8);
    ctx.fill();
    ctx.stroke();

    // Status LED on Claw Hub
    ctx.fillStyle =
      c.state === 'TIMING'
        ? '#facc15'
        : c.heldBody
        ? '#4ade80'
        : '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, 1, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawTimingGauge() {
    const c = engine.claw;
    const gw = 160;
    const gh = 22;
    const gx = Math.max(36, Math.min(WORLD.width - gw - 36, c.headX - gw / 2));
    const gy = Math.max(72, c.headY - 56);

    ctx.save();
    // Backing panel
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(gx - 6, gy - 22, gw + 12, gh + 30, 11);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.font = '900 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚡ 집게 힘 타이밍! [SPACE]', gx + gw / 2, gy - 7);

    // Track
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, 7);
    ctx.fill();

    // Good Zone (green)
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(gx + gw * 0.22, gy, gw * 0.56, gh);

    // Perfect Sweet Spot (gold)
    ctx.fillStyle = '#fde047';
    ctx.fillRect(gx + gw * 0.36, gy, gw * 0.28, gh);

    // Moving Needle
    const nx = gx + c.timingVal * gw;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(nx - 5, gy - 4, 10, gh + 8, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      if (p.confetti) {
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawCallouts() {
    for (let i = callouts.length - 1; i >= 0; i--) {
      const co = callouts[i];
      const alpha = Math.min(1, (co.life / co.maxLife) * 1.6);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(co.text, co.x, co.y);
      ctx.fillStyle = co.color;
      ctx.fillText(co.text, co.x, co.y);
      ctx.restore();
    }
  }

  function updateFx(dt) {
    if (chuteFlashTimer > 0) chuteFlashTimer = Math.max(0, chuteFlashTimer - dt);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.confetti) p.rot += dt * 7;
    }

    for (let i = callouts.length - 1; i >= 0; i--) {
      const co = callouts[i];
      co.life -= dt;
      co.y -= 28 * dt;
      if (co.life <= 0) callouts.splice(i, 1);
    }
  }

  function updateMotorSound(inputDir) {
    const st = engine.claw.state;
    let mode = null;
    if (!stageEnded) {
      if (st === 'READY' && Math.abs(inputDir) > 0.1) mode = 'move';
      else if (st === 'DROPPING') mode = 'drop';
      else if (st === 'LIFTING') mode = 'lift';
      else if (st === 'RETURNING') mode = 'move';
    }
    if (mode !== lastMotorMode) {
      lastMotorMode = mode;
      if (mode) CA.Audio.startMotor(mode);
      else CA.Audio.stopMotor();
    }
  }

  // Main Animation Loop (rAF-primary with fallback stepper for throttled/embedded views)
  let lastTs = performance.now();
  function tickFrame(ts) {
    const rawDt = (ts - lastTs) / 1000;
    if (rawDt < 0.004) return;
    const dt = Math.min(0.033, rawDt);
    lastTs = ts;

    let inputDir = pointerDir;
    if (keys.left && !keys.right) inputDir = -1;
    else if (keys.right && !keys.left) inputDir = 1;

    if (!stageEnded) {
      engine.step(dt, inputDir);
    }
    updateMotorSound(inputDir);
    updateFx(dt);
    updateActionButtonLabel();
    render();
  }

  function loop(ts) {
    tickFrame(ts);
    requestAnimationFrame(loop);
  }

  // Fallback heartbeat only fires when rAF is throttled (e.g., offscreen browser view)
  setInterval(() => {
    const now = performance.now();
    if (now - lastTs >= 36) {
      tickFrame(now);
    }
  }, 16);

  // Expose clean inspection API for runtime state verification
  CA.Game = {
    startStage,
    getState() {
      return {
        stageId: currentStage.id,
        stageName: currentStage.name,
        coinsLeft,
        shakesLeft,
        stageEnded,
        clawState: engine.claw.state,
        timingVal: engine.claw.timingVal,
        railX: engine.claw.railX,
        grabbedCount: grabbedThisRun.length,
        goal: getGoalProgress(),
        save: saveState,
        activeBodies: engine.bodies.filter((b) => !b.scored).map((b) => ({
          id: b.def.id,
          name: b.def.name,
          x: Math.round(b.x),
          y: Math.round(b.y),
          isBoss: Boolean(b.def.isBoss)
        }))
      };
    },
    pressAction: handleActionPress,
    pressShake: handleShakePress,
    openStagesModal,
    openDexModal,
    downloadPoster: triggerPosterDownload,
    setPointerDir(d) {
      pointerDir = d;
    }
  };

  // Boot!
  startStage(saveState.lastStage || 1);
  requestAnimationFrame(loop);
})();
