/* 동네 코인노래방 100점 도전기 — 1080×1350 '노래방 점수표' PNG Generator
 * Renders a crisp, shareable Instagram/SNS 4:5 portrait PNG card purely on Canvas 2D.
 */

(function (global) {
  'use strict';

  const FONT_STACK = "'Noto Sans CJK KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function formatDateKR(date) {
    const d = date || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${y}.${m}.${day} ${hh}:${mm}`;
  }

  function renderScoreCardCanvas(result, saveData, nickname) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const grade = global.KaraokeSongs.getGradeInfo(result.score);
    const nick = (nickname || '동네열창러').trim().slice(0, 14) || '동네열창러';

    // 1. Background — authentic dark karaoke booth monitor
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#0b101d');
    bgGrad.addColorStop(0.55, '#131d33');
    bgGrad.addColorStop(1, '#181421');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle booth acoustic grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 45) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y <= H; y += 45) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Warm cove glow behind score
    const glowGrad = ctx.createRadialGradient(W / 2, 410, 40, W / 2, 410, 460);
    glowGrad.addColorStop(0, result.score >= 100 ? 'rgba(255, 184, 0, 0.32)' : 'rgba(0, 217, 181, 0.22)');
    glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, W, H);

    // Outer brass booth frame
    roundRect(ctx, 36, 36, W - 72, H - 72, 36);
    ctx.strokeStyle = result.score >= 100 ? '#ffb800' : 'rgba(255, 184, 0, 0.45)';
    ctx.lineWidth = 4;
    ctx.stroke();

    // 2. Top Machine Header
    roundRect(ctx, 72, 72, W - 144, 96, 20);
    ctx.fillStyle = 'rgba(8, 12, 22, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#ffb800';
    ctx.font = `900 30px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText('동네방네 코노 · 3번방', 108, 130);

    ctx.fillStyle = '#94a3b8';
    ctx.font = `700 22px ${FONT_STACK}`;
    ctx.textAlign = 'right';
    ctx.fillText('K-999 반주기  |  ' + formatDateKR(new Date()), W - 108, 128);

    // 3. Mode & Song Info Banner
    const modeLabel = result.isEndless
      ? `무한 서비스 모드 · WAVE ${result.wave} 도달`
      : `STAGE ${result.stage.id} / 10  ·  곡번 ${result.stage.code}`;

    roundRect(ctx, 72, 192, W - 144, 132, 24);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = `800 24px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText(modeLabel, 108, 238);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 38px ${FONT_STACK}`;
    const songTitleText = result.stage.title.length > 21
      ? result.stage.title.slice(0, 20) + '…'
      : result.stage.title;
    ctx.fillText(songTitleText, 108, 294);

    // Challenger pill on right
    roundRect(ctx, W - 360, 222, 256, 72, 16);
    ctx.fillStyle = 'rgba(255, 184, 0, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 184, 0, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffd15c';
    ctx.font = `700 18px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('도전자', W - 232, 249);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 26px ${FONT_STACK}`;
    ctx.fillText(nick, W - 232, 281);

    // 4. Giant Karaoke TV Score Box
    roundRect(ctx, 72, 352, W - 144, 340, 32);
    ctx.fillStyle = '#070b14';
    ctx.fill();
    ctx.strokeStyle = grade.color;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Confetti dots if high score
    if (result.score >= 85) {
      const confettiColors = ['#ffb800', '#00d9b5', '#ff5a36', '#38bdf8', '#fde047'];
      for (let i = 0; i < 34; i++) {
        const cx = 100 + ((i * 89) % (W - 200));
        const cy = 376 + ((i * 53) % 290);
        if (cx > 200 && cx < 880 && cy > 395 && cy < 690) continue;
        ctx.fillStyle = confettiColors[i % confettiColors.length];
        ctx.globalAlpha = 0.7;
        ctx.fillRect(cx, cy, 10, 10);
      }
      ctx.globalAlpha = 1;
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = `800 24px ${FONT_STACK}`;
    ctx.fillText(result.isEndless ? 'ENDLESS ENCORE SCORE' : "TODAY'S KARAOKE SCORE", W / 2, 408);

    // Giant Score Number
    ctx.save();
    ctx.shadowColor = grade.color;
    ctx.shadowBlur = 32;
    ctx.fillStyle = grade.color;
    ctx.font = `900 172px ${FONT_STACK}`;
    const scoreMain = result.isEndless ? String(result.rawScore) : String(result.score);
    ctx.fillText(scoreMain, W / 2 - (result.isEndless ? 0 : 28), 570);
    ctx.restore();

    if (!result.isEndless) {
      ctx.fillStyle = '#f8fafc';
      ctx.font = `900 54px ${FONT_STACK}`;
      ctx.textAlign = 'left';
      ctx.fillText('점', W / 2 + (result.score >= 100 ? 132 : 84), 566);
    }

    // Rank badge & Title
    ctx.textAlign = 'center';
    const clearTag = result.isEndless
      ? `★ ${grade.title} (WAVE ${result.wave}) ★`
      : (result.cleared ? `★ ${grade.title} · STAGE CLEAR ★` : `${grade.title} · 목표 ${result.stage.targetScore}점`);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 34px ${FONT_STACK}`;
    ctx.fillText(clearTag, W / 2, 634);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = `600 23px ${FONT_STACK}`;
    ctx.fillText(`"${grade.comment}"`, W / 2, 672);

    // 5. Four Core Mechanic Stat Bars
    const statsY = 724;
    roundRect(ctx, 72, statsY, W - 144, 344, 26);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const stats = [
      {
        label: '음정 바 홀드 정확도',
        valueText: `${result.pitchPct}%`,
        ratio: result.pitchPct / 100,
        color: '#00d9b5'
      },
      {
        label: '박자 치기 적중률',
        valueText: `${result.beatPct}%`,
        ratio: result.beatPct / 100,
        color: '#ffb800'
      },
      {
        label: '3단 고음 폭발력',
        valueText: `${result.highDb} dB (${result.highPct}%)`,
        ratio: result.highPct / 100,
        color: '#ff5a36'
      },
      {
        label: '간주 점프 타이밍',
        valueText: result.interludeLabel,
        ratio: result.interludeSuccess ? 1 : 0.15,
        color: '#38bdf8'
      }
    ];

    stats.forEach((st, idx) => {
      const rowY = statsY + 46 + idx * 76;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `800 24px ${FONT_STACK}`;
      ctx.fillText(st.label, 112, rowY);

      ctx.textAlign = 'right';
      ctx.fillStyle = st.color;
      ctx.font = `900 24px ${FONT_STACK}`;
      ctx.fillText(st.valueText, W - 112, rowY);

      // Bar background
      const barX = 112;
      const barY = rowY + 14;
      const barW = W - 224;
      const barH = 20;
      roundRect(ctx, barX, barY, barW, barH, 10);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fill();

      // Bar fill
      const fillW = Math.max(18, Math.round(barW * Math.max(0, Math.min(1, st.ratio))));
      roundRect(ctx, barX, barY, fillW, barH, 10);
      ctx.fillStyle = st.color;
      ctx.fill();
    });

    // 6. Combo & Hall of Fame 10-Stage Strip
    const hofY = 1094;
    roundRect(ctx, 72, hofY, W - 144, 134, 24);
    ctx.fillStyle = 'rgba(8, 12, 22, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 184, 0, 0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const clearedCount = Object.keys(saveData.clearedStages || {}).length;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd15c';
    ctx.font = `800 23px ${FONT_STACK}`;
    ctx.fillText(`명예의 전당 정복 현황 (${clearedCount}/10)`, 112, hofY + 44);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#00d9b5';
    ctx.font = `800 23px ${FONT_STACK}`;
    ctx.fillText(`MAX COMBO ${result.maxCombo}  ·  총점 ${result.rawScore.toLocaleString()}`, W - 112, hofY + 44);

    // 10 mini stage circles
    const circleGap = 86;
    const startX = 148;
    const circleY = hofY + 90;
    for (let s = 1; s <= 10; s++) {
      const cx = startX + (s - 1) * circleGap;
      const best = (saveData.bestScores && saveData.bestScores[s]) ? saveData.bestScores[s].score : 0;
      const isCleared = Boolean(saveData.clearedStages && saveData.clearedStages[s]);
      const is100 = best >= 100;

      ctx.beginPath();
      ctx.arc(cx, circleY, 26, 0, Math.PI * 2);
      ctx.fillStyle = is100 ? '#ffb800' : isCleared ? '#00d9b5' : 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = is100 ? '#fff3c4' : isCleared ? '#6ef7df' : 'rgba(148,163,184,0.35)';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = (is100 || isCleared) ? '#09101d' : '#94a3b8';
      ctx.font = `900 20px ${FONT_STACK}`;
      ctx.fillText(String(s), cx, circleY + 7);
    }

    // 7. Footer signature
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = `700 22px ${FONT_STACK}`;
    ctx.fillText('동네 코인노래방 100점 도전기  ·  100% 오리지널 웹 리듬게임', W / 2, 1280);

    return canvas;
  }

  function downloadScoreCard(result, saveData, nickname, onDone) {
    const canvas = renderScoreCardCanvas(result, saveData, nickname);
    const stageTag = result.isEndless ? `wave${result.wave}` : `stage${result.stage.id}`;
    const scoreTag = result.isEndless ? `${result.rawScore}pts` : `${result.score}점`;
    const filename = `kono-scorecard-${stageTag}-${scoreTag}.png`;

    if (canvas.toBlob) {
      canvas.toBlob(function (blob) {
        if (!blob) {
          fallbackDataUrl(canvas, filename, onDone);
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        if (onDone) onDone(filename, canvas.toDataURL('image/png'));
      }, 'image/png');
    } else {
      fallbackDataUrl(canvas, filename, onDone);
    }
  }

  function fallbackDataUrl(canvas, filename, onDone) {
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (onDone) onDone(filename, dataUrl);
  }

  global.KaraokeScoreCard = {
    renderScoreCardCanvas: renderScoreCardCanvas,
    downloadScoreCard: downloadScoreCard
  };
})(window);
