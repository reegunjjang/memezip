/* 동네 우체국: 1080x1350 에이스 인증서/상장 PNG 생성기 */

window.POST_CERT = (() => {
  const WIDTH = 1080;
  const HEIGHT = 1350;

  function getRankInfo(saveData) {
    const stars = window.POST_STORAGE.getTotalStars(saveData);
    const cleared = window.POST_STORAGE.getClearedStagesCount(saveData);
    const endless = saveData.endlessBestScore || 0;

    if (stars >= 27 || (cleared >= 10 && endless >= 5000)) {
      return {
        rank: '전설의 우체국 에이스',
        grade: 'S+ 명예 국장급',
        comment: '명절 대란과 월말 등기 폭주를 오차 없이 제압한 전설적인 창구 마스터임을 증명합니다.'
      };
    }
    if (stars >= 18 || cleared >= 7 || endless >= 3000) {
      return {
        rank: '특급 분류 마스터',
        grade: 'A+ 특급 주무관',
        comment: '저울 측정부터 국제 항공 분류까지 번개처럼 처리하는 우리 동네 핵심 인재임을 증명합니다.'
      };
    }
    if (stars >= 9 || cleared >= 4 || endless >= 1500) {
      return {
        rank: '베테랑 우편 주임',
        grade: 'B+ 창구 해결사',
        comment: '파손주의·냉장·익일특급 폭주 속에서도 침착하게 업무를 완수한 우수 직원임을 증명합니다.'
      };
    }
    return {
      rank: '열혈 우체국 주무관',
      grade: 'C+ 유망 에이스',
      comment: '동네 우체국 창구에 첫 발을 내디뎌 정확한 무게 측정과 분류의 기본기를 다졌음을 증명합니다.'
    };
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawAirmailBorder(ctx) {
    const stripeW = 36;
    const thickness = 18;
    const colors = ['#D93829', '#FBF7EE', '#1D4ED8', '#FBF7EE'];

    ctx.save();
    // Top & Bottom stripes
    for (let x = 28; x < WIDTH - 28; x += stripeW) {
      const idx = Math.floor((x - 28) / stripeW) % colors.length;
      ctx.fillStyle = colors[idx];
      ctx.fillRect(x, 28, Math.min(stripeW, WIDTH - 28 - x), thickness);
      ctx.fillRect(x, HEIGHT - 28 - thickness, Math.min(stripeW, WIDTH - 28 - x), thickness);
    }
    // Left & Right stripes
    for (let y = 28; y < HEIGHT - 28; y += stripeW) {
      const idx = Math.floor((y - 28) / stripeW) % colors.length;
      ctx.fillStyle = colors[idx];
      ctx.fillRect(28, y, thickness, Math.min(stripeW, HEIGHT - 28 - y));
      ctx.fillRect(WIDTH - 28 - thickness, y, thickness, Math.min(stripeW, HEIGHT - 28 - y));
    }
    ctx.restore();
  }

  function drawPostmark(ctx, cx, cy, dateText) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.18);
    ctx.strokeStyle = 'rgba(29, 78, 216, 0.45)';
    ctx.fillStyle = 'rgba(29, 78, 216, 0.5)';
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-64, -18);
    ctx.lineTo(64, -18);
    ctx.moveTo(-64, 18);
    ctx.lineTo(64, 18);
    ctx.stroke();

    ctx.font = '700 18px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('동네 우체국', 0, -37);
    ctx.font = '800 19px monospace';
    ctx.fillText(dateText, 0, 1);
    ctx.font = '700 17px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('특급 인증', 0, 38);

    // Wavy cancellation lines
    ctx.lineWidth = 3;
    for (let row = -24; row <= 24; row += 16) {
      ctx.beginPath();
      for (let x = 84; x <= 210; x += 6) {
        const wy = row + Math.sin((x - 84) * 0.12) * 5;
        if (x === 84) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRedSeal(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(0.05);
    const size = 104;
    ctx.strokeStyle = '#C81E1E';
    ctx.fillStyle = 'rgba(200, 30, 30, 0.08)';
    ctx.lineWidth = 5;
    roundRect(ctx, -size / 2, -size / 2, size, size, 10);
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 2;
    roundRect(ctx, -size / 2 + 8, -size / 2 + 8, size - 16, size - 16, 6);
    ctx.stroke();

    ctx.fillStyle = '#C81E1E';
    ctx.font = '900 25px "Malgun Gothic", "Apple SD Gothic Neo", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('동네우체', 0, -18);
    ctx.fillText('국장지인', 0, 18);
    ctx.restore();
  }

  function renderToCanvas(canvas, saveData, sessionBonus = null) {
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d');

    const stars = window.POST_STORAGE.getTotalStars(saveData);
    const cleared = window.POST_STORAGE.getClearedStagesCount(saveData);
    const rankInfo = getRankInfo(saveData);
    const playerName = saveData.playerName || '동네 에이스';

    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;

    // Paper background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    bgGrad.addColorStop(0, '#FDF9F0');
    bgGrad.addColorStop(1, '#F4EAD6');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle horizontal grain lines
    ctx.fillStyle = 'rgba(139, 105, 62, 0.035)';
    for (let y = 0; y < HEIGHT; y += 8) {
      ctx.fillRect(0, y, WIDTH, 2);
    }

    // Airmail border & inner gold frame
    drawAirmailBorder(ctx);
    ctx.strokeStyle = '#B8894A';
    ctx.lineWidth = 4;
    ctx.strokeRect(62, 62, WIDTH - 124, HEIGHT - 124);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(72, 72, WIDTH - 144, HEIGHT - 144);

    // Top postal emblem ribbon
    ctx.fillStyle = '#D93829';
    roundRect(ctx, WIDTH / 2 - 190, 106, 380, 56, 28);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 24px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('동네 우체국 공식 인증서', WIDTH / 2, 134);

    // Main title
    ctx.fillStyle = '#1B222C';
    ctx.font = '900 66px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('우체국 에이스 상장', WIDTH / 2, 232);

    ctx.fillStyle = '#6B7280';
    ctx.font = '700 24px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('무게 측정 · 우표 · 특급 분류 마스터 공식 기록증', WIDTH / 2, 286);

    // Divider
    ctx.strokeStyle = '#D93829';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(160, 326);
    ctx.lineTo(WIDTH - 160, 326);
    ctx.stroke();

    // Rank card
    ctx.fillStyle = '#FFFDF9';
    ctx.strokeStyle = '#DFC7A0';
    ctx.lineWidth = 3;
    roundRect(ctx, 110, 360, WIDTH - 220, 224, 24);
    ctx.fill();
    ctx.stroke();

    // Grade pill
    ctx.fillStyle = '#FEF3C7';
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 2;
    roundRect(ctx, WIDTH / 2 - 140, 388, 280, 44, 22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#B45309';
    ctx.font = '800 23px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(rankInfo.grade, WIDTH / 2, 411);

    // Recipient Name
    ctx.fillStyle = '#1B222C';
    ctx.font = '900 54px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(`${playerName} 님`, WIDTH / 2, 480);

    // Rank Title
    ctx.fillStyle = '#D93829';
    ctx.font = '900 38px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(`「${rankInfo.rank}」`, WIDTH / 2, 542);

    // Citation paragraph (wrapped)
    ctx.fillStyle = '#374151';
    ctx.font = '600 26px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    const words = rankInfo.comment.split(' ');
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > WIDTH - 240) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    lines.forEach((line, i) => {
      ctx.fillText(line, WIDTH / 2, 634 + i * 40);
    });

    // Stats Grid (2x2)
    const stats = [
      { label: '캠페인 획득 별', value: `${stars} / 30 ★`, sub: `스테이지 ${cleared} / 10 클리어`, accent: '#D97706' },
      { label: '무한 모드 최고 점수', value: `${(saveData.endlessBestScore || 0).toLocaleString()}점`, sub: `최대 처리 ${saveData.endlessBestProcessed || 0}건`, accent: '#D93829' },
      { label: '최대 연속 완벽 처리', value: `${Math.max(saveData.endlessMaxStreak || 0, saveData.bestStreakOverall || 0)}연속`, sub: '오분류 없는 콤보 기록', accent: '#0F766E' },
      { label: '누적 완벽 우편 처리', value: `${(saveData.totalPerfect || 0).toLocaleString()}건`, sub: sessionBonus ? `최근 기록: ${sessionBonus}` : '우리 동네 우편 수호자', accent: '#2563EB' }
    ];

    const cardW = 412;
    const cardH = 162;
    const startX = 110;
    const startY = 740;
    const gapX = 36;
    const gapY = 28;

    stats.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#E5D5BA';
      ctx.lineWidth = 2.5;
      roundRect(ctx, x, y, cardW, cardH, 20);
      ctx.fill();
      ctx.stroke();

      // Top accent strip
      ctx.fillStyle = st.accent;
      roundRect(ctx, x + 22, y + 18, 48, 8, 4);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#6B7280';
      ctx.font = '700 22px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
      ctx.fillText(st.label, x + 24, y + 54);

      ctx.fillStyle = '#111827';
      ctx.font = '900 42px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
      ctx.fillText(st.value, x + 24, y + 104);

      ctx.fillStyle = '#6B7280';
      ctx.font = '600 19px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
      ctx.fillText(st.sub, x + 24, y + 140);
    });

    // Footer & Official Stamps
    drawPostmark(ctx, 255, 1180, dateStr);
    drawRedSeal(ctx, 845, 1185);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#374151';
    ctx.font = '700 25px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(`발급일: ${dateStr}`, WIDTH / 2, 1152);

    ctx.fillStyle = '#1B222C';
    ctx.font = '900 32px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('우리 동네 우체국장', WIDTH / 2, 1206);

    ctx.fillStyle = '#9CA3AF';
    ctx.font = '600 18px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('동네 우체국: 무게 측정·우표·특급 분류 마스터 (1080×1350 공식 기록증)', WIDTH / 2, 1272);

    return canvas;
  }

  function downloadPng(saveData, sessionBonus = null) {
    const canvas = document.createElement('canvas');
    renderToCanvas(canvas, saveData, sessionBonus);
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    const safeDate = new Date().toISOString().slice(0, 10);
    link.download = `post-office-ace-${safeDate}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return { width: canvas.width, height: canvas.height, dataUrl };
  }

  return {
    WIDTH,
    HEIGHT,
    getRankInfo,
    renderToCanvas,
    downloadPng
  };
})();
