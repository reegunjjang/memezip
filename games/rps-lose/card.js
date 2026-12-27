/* 1080x1350 Shareable PNG Scorecard Renderer — "가위바위보 뇌지컬 성적표" */
(function (global) {
  'use strict';

  const FONT_FAMILY = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", "Pretendard", system-ui, sans-serif';

  function roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function fillBox(ctx, x, y, w, h, r, fill, stroke, lineWidth = 5, shadowOffset = 0) {
    if (shadowOffset > 0) {
      roundRectPath(ctx, x + shadowOffset, y + shadowOffset, w, h, r);
      ctx.fillStyle = '#16241B';
      ctx.fill();
    }
    roundRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke && lineWidth > 0) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 2) {
    const words = text.split(' ');
    let line = '';
    let lines = [];
    for (let i = 0; i < words.length; i++) {
      const test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = words[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = lines[maxLines - 1].replace(/.$/, '…');
    }
    lines.forEach((l, idx) => ctx.fillText(l, x, y + idx * lineHeight));
  }

  function drawMiniFrog(ctx, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Eyes domes
    ctx.fillStyle = '#32C87A';
    ctx.strokeStyle = '#16241B';
    ctx.lineWidth = 5;
    [-32, 32].forEach((ex) => {
      ctx.beginPath();
      ctx.arc(ex, -28, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Face
    ctx.beginPath();
    ctx.ellipse(0, 6, 56, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Headband
    ctx.fillStyle = '#FF3B4E';
    ctx.beginPath();
    ctx.moveTo(-52, -10);
    ctx.quadraticCurveTo(0, -20, 52, -10);
    ctx.lineTo(50, 0);
    ctx.quadraticCurveTo(0, -10, -50, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Eyes white
    [-32, 32].forEach((ex) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex, -28, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#16241B';
      ctx.beginPath();
      ctx.arc(ex + (ex < 0 ? 3 : -3), -27, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + (ex < 0 ? 5 : -1), -29.5, 2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Cheeks
    ctx.fillStyle = 'rgba(255, 130, 145, 0.85)';
    [-36, 36].forEach((cx2) => {
      ctx.beginPath();
      ctx.ellipse(cx2, 12, 8.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Smirk
    ctx.strokeStyle = '#16241B';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, 16);
    ctx.quadraticCurveTo(2, 31, 24, 12);
    ctx.stroke();

    ctx.restore();
  }

  function renderScorecard(canvas, stats, evaluation, recordInfo) {
    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Background dot grid stationery
    ctx.fillStyle = '#F2F9EE';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(22, 36, 27, 0.08)';
    for (let gx = 32; gx < W; gx += 44) {
      for (let gy = 32; gy < H; gy += 44) {
        ctx.beginPath();
        ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle colored corner blobs
    ctx.fillStyle = 'rgba(50, 200, 122, 0.14)';
    ctx.beginPath();
    ctx.arc(140, 110, 220, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 59, 78, 0.09)';
    ctx.beginPath();
    ctx.arc(980, 1260, 260, 0, Math.PI * 2);
    ctx.fill();

    // Outer Report Card Frame
    fillBox(ctx, 48, 48, W - 96, H - 96, 36, '#FFFFFF', '#16241B', 6, 12);

    // Top colored stripe
    ctx.save();
    roundRectPath(ctx, 51, 51, W - 102, 134, 32);
    ctx.clip();
    ctx.fillStyle = '#16241B';
    ctx.fillRect(48, 48, W - 96, 138);
    // Decorative tri-color bar
    ctx.fillStyle = '#1D6BFF';
    ctx.fillRect(48, 174, (W - 96) / 3, 12);
    ctx.fillStyle = '#FF3B4E';
    ctx.fillRect(48 + (W - 96) / 3, 174, (W - 96) / 3, 12);
    ctx.fillStyle = '#FFB800';
    ctx.fillRect(48 + ((W - 96) * 2) / 3, 174, (W - 96) / 3 + 2, 12);
    ctx.restore();

    // Header text
    ctx.fillStyle = '#9BF0BE';
    ctx.font = `800 24px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.fillText('MEMEZIP.ME · 공식 뇌지컬 감정서', 92, 98);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 46px ${FONT_FAMILY}`;
    ctx.fillText('가위바위보 뇌지컬 성적표', 92, 152);

    drawMiniFrog(ctx, 926, 120, 0.72);

    // Grade & Diagnosis Block
    fillBox(ctx, 88, 224, W - 176, 228, 26, '#F7FBF5', '#16241B', 5, 7);

    // Grade badge
    fillBox(ctx, 118, 254, 174, 168, 24, evaluation.tier.accent, '#16241B', 5, 6);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = `900 ${evaluation.tier.grade.length > 1 ? 84 : 102}px ${FONT_FAMILY}`;
    ctx.fillText(evaluation.tier.grade, 205, 366);
    ctx.font = `800 20px ${FONT_FAMILY}`;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText('종합 등급', 205, 402);

    // Title & comment
    ctx.textAlign = 'left';
    ctx.fillStyle = '#16241B';
    ctx.font = `900 44px ${FONT_FAMILY}`;
    ctx.fillText(evaluation.tier.title, 326, 304);

    // Archetype pill
    const pillText = `# ${evaluation.archetype}`;
    ctx.font = `800 24px ${FONT_FAMILY}`;
    const pillW = Math.min(430, ctx.measureText(pillText).width + 36);
    fillBox(ctx, 326, 324, pillW, 44, 22, '#FFF3B0', '#16241B', 3.5, 0);
    ctx.fillStyle = '#16241B';
    ctx.fillText(pillText, 344, 355);

    ctx.fillStyle = '#334639';
    ctx.font = `700 25px ${FONT_FAMILY}`;
    wrapText(ctx, evaluation.comment, 326, 402, 505, 34, 2);

    // Tilted Red Stamp Seal
    ctx.save();
    ctx.translate(904, 302);
    ctx.rotate(-0.18);
    ctx.strokeStyle = '#FF3B4E';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FF3B4E';
    ctx.textAlign = 'center';
    ctx.font = `900 27px ${FONT_FAMILY}`;
    ctx.fillText(evaluation.tier.stamp, 0, 9);
    ctx.restore();

    // Big Score Hero Banner
    fillBox(ctx, 88, 488, W - 176, 152, 26, '#FFFDF5', '#16241B', 5, 7);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4B6052';
    ctx.font = `800 24px ${FONT_FAMILY}`;
    ctx.fillText('60초 최종 점수', 124, 536);

    ctx.fillStyle = '#16241B';
    ctx.font = `900 80px ${FONT_FAMILY}`;
    ctx.fillText(stats.score.toLocaleString('ko-KR'), 122, 612);

    const scoreW = ctx.measureText(stats.score.toLocaleString('ko-KR')).width;
    ctx.font = `900 32px ${FONT_FAMILY}`;
    ctx.fillStyle = '#4B6052';
    ctx.fillText('점', 132 + scoreW, 608);

    // Best badge on right
    if (recordInfo.isNewBest) {
      fillBox(ctx, 738, 520, 212, 54, 18, '#FF3B4E', '#16241B', 4, 4);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = `900 26px ${FONT_FAMILY}`;
      ctx.fillText('NEW BEST!', 844, 557);
    } else {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#5B6F62';
      ctx.font = `800 22px ${FONT_FAMILY}`;
      ctx.fillText('역대 최고 기록', 954, 538);
      ctx.fillStyle = '#16241B';
      ctx.font = `900 34px ${FONT_FAMILY}`;
      ctx.fillText(`${recordInfo.next.bestScore.toLocaleString('ko-KR')}점`, 954, 582);
    }

    // Sub-stats line
    ctx.textAlign = 'right';
    ctx.fillStyle = '#5B6F62';
    ctx.font = `700 21px ${FONT_FAMILY}`;
    ctx.fillText(`정답 ${stats.correct} · 오답 ${stats.wrong} · 시간초과 ${stats.timeout}`, 954, 614);

    // 4 KPI Cards
    const kpis = [
      { label: '최고 콤보', value: `${stats.maxCombo}`, unit: '연속', bg: '#EBF2FF', accent: '#1D6BFF' },
      { label: '정확도', value: `${evaluation.accuracy}`, unit: '%', bg: '#EAF9EF', accent: '#159957' },
      { label: '평균 반응', value: stats.avgMs !== null ? `${stats.avgMs}` : '-', unit: stats.avgMs !== null ? 'ms' : '', bg: '#FFF7D6', accent: '#B87800' },
      { label: '최단 반응', value: stats.fastestMs !== null ? `${stats.fastestMs}` : '-', unit: stats.fastestMs !== null ? 'ms' : '', bg: '#FFECEE', accent: '#D62839' }
    ];
    const gap = 20;
    const kw = (W - 176 - gap * 3) / 4;
    kpis.forEach((k, i) => {
      const kx = 88 + i * (kw + gap);
      fillBox(ctx, kx, 672, kw, 126, 20, k.bg, '#16241B', 4.5, 5);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#334639';
      ctx.font = `800 22px ${FONT_FAMILY}`;
      ctx.fillText(k.label, kx + kw / 2, 712);
      ctx.fillStyle = k.accent;
      ctx.font = `900 46px ${FONT_FAMILY}`;
      ctx.fillText(k.value, kx + kw / 2, 766);
      if (k.unit) {
        ctx.font = `800 18px ${FONT_FAMILY}`;
        ctx.fillStyle = '#4B6052';
        ctx.fillText(k.unit, kx + kw / 2, 789);
      }
    });

    // Rule-by-rule Brain Breakdown Section
    fillBox(ctx, 88, 830, W - 176, 234, 24, '#FFFFFF', '#16241B', 5, 6);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#16241B';
    ctx.font = `900 28px ${FONT_FAMILY}`;
    ctx.fillText('규칙별 뇌지컬 분석 (이겨라 · 져라 · 비겨라)', 122, 878);

    const ruleRows = [
      { key: 'win', label: '▲ 이겨라', color: '#1D6BFF', tint: '#EBF2FF' },
      { key: 'lose', label: '▼ 져라', color: '#FF3B4E', tint: '#FFECEE' },
      { key: 'draw', label: '＝ 비겨라', color: '#E09A00', tint: '#FFF6D1' }
    ];
    ruleRows.forEach((rr, idx) => {
      const ry = 906 + idx * 50;
      const rStat = stats.rules[rr.key];
      const rate = evaluation.rates[rr.key];
      const avg = evaluation.avgMsByRule[rr.key];

      ctx.fillStyle = '#16241B';
      ctx.textAlign = 'left';
      ctx.font = `900 24px ${FONT_FAMILY}`;
      ctx.fillText(rr.label, 122, ry + 26);

      // Bar track
      const bx = 278;
      const bw = 420;
      fillBox(ctx, bx, ry + 6, bw, 28, 14, rr.tint, '#16241B', 3, 0);
      if (rate > 0) {
        const fw = Math.max(24, (bw * rate) / 100);
        roundRectPath(ctx, bx + 2, ry + 8, fw - 4, 24, 12);
        ctx.fillStyle = rr.color;
        ctx.fill();
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = '#16241B';
      ctx.font = `900 23px ${FONT_FAMILY}`;
      ctx.fillText(`${rate}% (${rStat.correct}/${rStat.total})`, 846, ry + 27);

      ctx.fillStyle = '#536759';
      ctx.font = `800 20px ${FONT_FAMILY}`;
      ctx.fillText(avg ? `${avg}ms` : '-', 952, ry + 26);
    });

    // 4-axis Frog Brain Stat Bars
    fillBox(ctx, 88, 1094, W - 176, 118, 22, '#F7FBF5', '#16241B', 4.5, 5);
    const mw = (W - 244) / 4;
    evaluation.metrics.forEach((m, idx) => {
      const mx = 122 + idx * mw;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#16241B';
      ctx.font = `800 22px ${FONT_FAMILY}`;
      ctx.fillText(`${m.label}`, mx, 1134);
      ctx.textAlign = 'right';
      ctx.fillStyle = m.color;
      ctx.font = `900 24px ${FONT_FAMILY}`;
      ctx.fillText(`${m.value}`, mx + mw - 24, 1134);

      fillBox(ctx, mx, 1152, mw - 24, 22, 11, '#E2EDE0', '#16241B', 2.5, 0);
      const fillW = Math.max(18, ((mw - 28) * m.value) / 100);
      roundRectPath(ctx, mx + 2, 1154, fillW, 18, 9);
      ctx.fillStyle = m.color;
      ctx.fill();
    });

    // Footer Challenge Line
    ctx.textAlign = 'left';
    ctx.fillStyle = '#16241B';
    ctx.font = `900 26px ${FONT_FAMILY}`;
    ctx.fillText('“이 점수 깨면 청개구리 인정!”', 92, 1264);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#4E6355';
    ctx.font = `800 22px ${FONT_FAMILY}`;
    ctx.fillText('가위바위보 청개구리 · 일부러 지기 60초', 988, 1264);

    return canvas;
  }

  global.RpsCard = {
    renderScorecard
  };
})(window);
