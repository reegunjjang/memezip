/* =====================================================================
   card.js — 1080×1350 '좌뇌·우뇌 성적표' PNG Generator (Zero External Assets)
   ===================================================================== */
(function (global) {
  'use strict';

  const FONT_STACK = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", "Pretendard", system-ui, sans-serif';

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function boxShadowRect(ctx, x, y, w, h, r, fill, stroke = '#151828', lineW = 5, sx = 0, sy = 8) {
    if (sx || sy) {
      roundRect(ctx, x + sx, y + sy, w, h, r);
      ctx.fillStyle = stroke;
      ctx.fill();
    }
    roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = lineW;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }

  function drawArrowIcon(ctx, cx, cy, size, fill, stroke = '#151828', rotDeg = 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((rotDeg * Math.PI) / 180);
    const s = size / 100;
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(38, 2);
    ctx.lineTo(15, 2);
    ctx.lineTo(15, 40);
    ctx.lineTo(-15, 40);
    ctx.lineTo(-15, 2);
    ctx.lineTo(-38, 2);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = stroke;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  function wrapKoreanText(ctx, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let current = '';
    for (let i = 0; i < words.length; i++) {
      const candidate = current ? current + ' ' + words[i] : words[i];
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = words[i];
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function renderScorecard(canvas, report, options = {}) {
    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const { isNewBest = false, bestScore = report.score } = options;

    // Background paper
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(0, 0, W, H);

    // Subtle graph grid
    ctx.strokeStyle = 'rgba(21, 24, 40, 0.055)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Top accent bar with 3 semantic colors
    ctx.fillStyle = '#1F6BFF';
    ctx.fillRect(0, 0, 360, 22);
    ctx.fillStyle = '#FF3B4E';
    ctx.fillRect(360, 0, 360, 22);
    ctx.fillStyle = '#FFD43B';
    ctx.fillRect(720, 0, 360, 22);

    // Outer frame card
    boxShadowRect(ctx, 48, 56, W - 96, H - 112, 42, '#FFFFFF', '#151828', 7, 10, 14);

    // Header band inside card
    roundRect(ctx, 84, 92, W - 168, 128, 28);
    ctx.fillStyle = '#151828';
    ctx.fill();

    // 3 colored mini dots + label
    const dotColors = ['#1F6BFF', '#FF3B4E', '#FFD43B'];
    dotColors.forEach((c, i) => {
      ctx.beginPath();
      ctx.arc(136 + i * 32, 134, 11, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
    });

    ctx.fillStyle = '#FFD43B';
    ctx.font = `900 24px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText('MEMEZIP.ME · 60초 두뇌 반사신경 검정', 238, 143);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 44px ${FONT_STACK}`;
    ctx.fillText('좌뇌 · 우뇌 성적표', 124, 196);

    // Date badge on right of header
    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `700 24px ${FONT_STACK}`;
    ctx.fillText(dateStr, W - 124, 143);

    // Grade & Tier hero panel
    boxShadowRect(ctx, 84, 250, W - 168, 224, 30, '#FFF7D6', '#151828', 5, 0, 8);

    // Grade circle badge
    ctx.beginPath();
    ctx.arc(204, 362, 78, 0, Math.PI * 2);
    ctx.fillStyle = '#FFD43B';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#151828';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#151828';
    ctx.font = `900 ${report.tier.grade.length > 1 ? 66 : 82}px ${FONT_STACK}`;
    ctx.fillText(report.tier.grade, 204, 389);

    // Tier Title + NEW BEST badge
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4F566B';
    ctx.font = `800 24px ${FONT_STACK}`;
    ctx.fillText('화살표 청기백기 반대로 누르기', 316, 314);

    ctx.fillStyle = '#151828';
    ctx.font = `900 54px ${FONT_STACK}`;
    ctx.fillText(report.tier.title, 314, 378);

    ctx.fillStyle = '#1046B8';
    ctx.font = `800 28px ${FONT_STACK}`;
    ctx.fillText(`판정: ${report.brainType}`, 314, 428);

    // Stamp seal on right corner
    ctx.save();
    ctx.translate(W - 188, 344);
    ctx.rotate(-0.18);
    roundRect(ctx, -78, -42, 156, 84, 16);
    ctx.strokeStyle = '#FF3B4E';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 59, 78, 0.08)';
    ctx.fill();
    ctx.fillStyle = '#FF3B4E';
    ctx.textAlign = 'center';
    ctx.font = `900 29px ${FONT_STACK}`;
    ctx.fillText(report.tier.stamp, 0, 10);
    ctx.restore();

    if (isNewBest) {
      boxShadowRect(ctx, W - 266, 412, 158, 42, 21, '#FF3B4E', '#151828', 4, 0, 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = `900 22px ${FONT_STACK}`;
      ctx.fillText('NEW BEST!', W - 187, 441);
    }

    // 4 Stat Tiles
    const tiles = [
      { label: '최종 점수', val: `${report.score.toLocaleString()}`, sub: `BEST ${bestScore.toLocaleString()}`, bg: '#E8F0FF' },
      { label: '최대 콤보', val: `${report.maxCombo}`, sub: '연속 정답', bg: '#FFE9EC' },
      { label: '정확도', val: `${report.accuracy}%`, sub: `${report.totalCorrect}/${report.totalAttempts}회`, bg: '#E9FAF2' },
      { label: '평균 반응', val: report.avgMs ? `${report.avgMs}ms` : '--', sub: '입력 속도', bg: '#F6F3EA' }
    ];

    const tileW = 212;
    const tileGap = 20;
    const tilesX = 84;
    const tilesY = 508;
    tiles.forEach((t, i) => {
      const tx = tilesX + i * (tileW + tileGap);
      boxShadowRect(ctx, tx, tilesY, tileW, 148, 22, t.bg, '#151828', 5, 0, 6);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#4F566B';
      ctx.font = `800 22px ${FONT_STACK}`;
      ctx.fillText(t.label, tx + tileW / 2, tilesY + 42);

      ctx.fillStyle = '#151828';
      ctx.font = `900 48px ${FONT_STACK}`;
      ctx.fillText(t.val, tx + tileW / 2, tilesY + 98);

      ctx.fillStyle = '#4F566B';
      ctx.font = `700 20px ${FONT_STACK}`;
      ctx.fillText(t.sub, tx + tileW / 2, tilesY + 129);
    });

    // Left / Right Brain Balance Card
    boxShadowRect(ctx, 84, 692, W - 168, 206, 26, '#F6F3EA', '#151828', 5, 0, 6);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#C2182B';
    ctx.font = `900 28px ${FONT_STACK}`;
    ctx.fillText(`좌뇌 (규칙 변환) ${report.leftPct}%`, 122, 742);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#1046B8';
    ctx.fillText(`${report.rightPct}% 우뇌 (직관 반사)`, W - 122, 742);

    // Split bar
    const barX = 122;
    const barY = 764;
    const barW = W - 244;
    const barH = 44;
    const leftW = Math.round((barW * report.leftPct) / 100);

    ctx.save();
    roundRect(ctx, barX, barY, barW, barH, 22);
    ctx.clip();
    ctx.fillStyle = '#FF3B4E';
    ctx.fillRect(barX, barY, leftW, barH);
    ctx.fillStyle = '#1F6BFF';
    ctx.fillRect(barX + leftW, barY, barW - leftW, barH);
    // Center divider stripe
    ctx.fillStyle = '#151828';
    ctx.fillRect(barX + leftW - 3, barY, 6, barH);
    ctx.restore();

    roundRect(ctx, barX, barY, barW, barH, 22);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#151828';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#151828';
    ctx.font = `800 26px ${FONT_STACK}`;
    ctx.fillText(report.brainNote, W / 2, 862);

    // 3 Color Breakdown Cards
    const colorRows = [
      { key: 'blue', label: '파랑 = 그대로', bg: '#E8F0FF', fill: '#1F6BFF', textFill: '#FFFFFF', deg: 0 },
      { key: 'red', label: '빨강 = 정반대', bg: '#FFE9EC', fill: '#FF3B4E', textFill: '#FFFFFF', deg: 180 },
      { key: 'yellow', label: '노랑 = 시계 90°', bg: '#FFF7D6', fill: '#FFD43B', textFill: '#151828', deg: 90 }
    ];

    const cW = 286;
    const cGap = 27;
    const cY = 932;
    colorRows.forEach((cr, i) => {
      const cx = 84 + i * (cW + cGap);
      const stat = report.colorSummary[cr.key];
      boxShadowRect(ctx, cx, cY, cW, 186, 22, cr.bg, '#151828', 5, 0, 6);

      // Small arrow badge
      ctx.beginPath();
      ctx.arc(cx + 52, cY + 48, 28, 0, Math.PI * 2);
      ctx.fillStyle = cr.fill;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#151828';
      ctx.stroke();
      drawArrowIcon(ctx, cx + 52, cY + 48, 36, cr.textFill, '#151828', cr.deg);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#151828';
      ctx.font = `900 23px ${FONT_STACK}`;
      ctx.fillText(cr.label, cx + 92, cY + 56);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#151828';
      ctx.font = `900 52px ${FONT_STACK}`;
      ctx.fillText(`${stat.accuracy}%`, cx + cW / 2, cY + 128);

      ctx.fillStyle = '#4F566B';
      ctx.font = `700 21px ${FONT_STACK}`;
      const detail = stat.total > 0 ? `${stat.correct}/${stat.total}회 · ${stat.avgMs}ms` : '미출제';
      ctx.fillText(detail, cx + cW / 2, cY + 162);
    });

    // Diagnosis Box (한줄 소견)
    boxShadowRect(ctx, 84, 1148, W - 168, 92, 22, '#151828', '#151828', 4, 0, 0);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFD43B';
    ctx.font = `900 22px ${FONT_STACK}`;
    ctx.fillText('한줄 소견', W / 2, 1184);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 26px ${FONT_STACK}`;
    const lines = wrapKoreanText(ctx, report.weaknessLine, W - 224);
    ctx.fillText(lines[0] || '', W / 2, 1221);

    // Footer brand line inside card
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4F566B';
    ctx.font = `800 22px ${FONT_STACK}`;
    ctx.fillText('화살표 청기백기 반대로 누르기 · 내 60초 기록 깰 수 있음? · memezip.me', W / 2, 1274);
  }

  function downloadScorecard(canvas, score) {
    const filename = `reverse-arrow-scorecard-${score}.png`;
    return new Promise((resolve) => {
      try {
        if (canvas.toBlob) {
          canvas.toBlob((blob) => {
            if (!blob) {
              fallbackDataUrl(canvas, filename);
              resolve(filename);
              return;
            }
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1500);
            resolve(filename);
          }, 'image/png');
        } else {
          fallbackDataUrl(canvas, filename);
          resolve(filename);
        }
      } catch (_) {
        fallbackDataUrl(canvas, filename);
        resolve(filename);
      }
    });
  }

  function fallbackDataUrl(canvas, filename) {
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  global.ReverseArrowCard = {
    renderScorecard,
    downloadScorecard
  };
})(window);
