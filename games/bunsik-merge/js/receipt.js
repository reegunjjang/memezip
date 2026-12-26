(() => {
  'use strict';

  const { ITEMS, getRankTitle } = window.BunsikItems;
  const { drawBunsikArtwork } = window.BunsikRenderer;

  function formatDateTime(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function generateReceiptCanvas(stats) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Warm bunsik table mat backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#FFE9CA');
    bgGrad.addColorStop(1, '#F7D2A3');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle tabletop check pattern
    ctx.strokeStyle = 'rgba(186, 114, 54, 0.1)';
    ctx.lineWidth = 2;
    for (let x = 0; x < W; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Receipt paper geometry with serrated zig-zag top & bottom
    const rx = 108;
    const rw = W - rx * 2;
    const ry = 76;
    const rh = H - 152;
    const toothW = 24;
    const toothH = 14;

    ctx.save();
    ctx.shadowColor = 'rgba(59, 35, 20, 0.22)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;

    ctx.beginPath();
    ctx.moveTo(rx, ry + toothH);
    for (let x = rx; x < rx + rw; x += toothW) {
      ctx.lineTo(x + toothW / 2, ry);
      ctx.lineTo(Math.min(rx + rw, x + toothW), ry + toothH);
    }
    ctx.lineTo(rx + rw, ry + rh - toothH);
    for (let x = rx + rw; x > rx; x -= toothW) {
      ctx.lineTo(x - toothW / 2, ry + rh);
      ctx.lineTo(Math.max(rx, x - toothW), ry + rh - toothH);
    }
    ctx.closePath();
    ctx.fillStyle = '#FFFDF7';
    ctx.fill();
    ctx.restore();

    const ink = '#2B1B12';
    const soft = '#775945';
    const red = '#D94126';
    const mint = '#2D7A5E';

    // Header Title
    ctx.fillStyle = red;
    ctx.font = '700 24px "Jua", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ 밈집분식 본점 주문 영수증 ★', W / 2, 150);

    ctx.fillStyle = ink;
    ctx.font = '700 54px "Jua", "Noto Sans KR", sans-serif';
    ctx.fillText('K-분식 합치기', W / 2, 214);

    // Order meta line
    ctx.fillStyle = soft;
    ctx.font = '400 22px "Jua", "Noto Sans KR", sans-serif';
    const nowText = formatDateTime(new Date());
    ctx.fillText(`주문일시: ${nowText}   |   테이블 NO.${String((stats.score % 89) + 10)}`, W / 2, 254);

    // Dashed divider
    const drawDash = (y) => {
      ctx.save();
      ctx.setLineDash([10, 8]);
      ctx.strokeStyle = '#C9B39B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(rx + 46, y);
      ctx.lineTo(rx + rw - 46, y);
      ctx.stroke();
      ctx.restore();
    };

    drawDash(278);

    // Featured Best Dish Stamp Box
    const bestDef = ITEMS[stats.bestTier] || ITEMS[0];
    ctx.fillStyle = '#FFF5E5';
    ctx.strokeStyle = '#E6CCB0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(rx + 50, 298, rw - 100, 178, 18);
    ctx.fill();
    ctx.stroke();

    // Draw best achieved food illustration
    ctx.save();
    ctx.translate(rx + 150, 387);
    drawBunsikArtwork(ctx, bestDef.tier, 62);
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = red;
    ctx.font = '700 22px "Jua", "Noto Sans KR", sans-serif';
    ctx.fillText('오늘의 대표 완성 분식', rx + 238, 344);

    ctx.fillStyle = ink;
    ctx.font = '700 44px "Jua", "Noto Sans KR", sans-serif';
    ctx.fillText(bestDef.name, rx + 238, 398);

    ctx.fillStyle = mint;
    ctx.font = '400 23px "Jua", "Noto Sans KR", sans-serif';
    ctx.fillText(getRankTitle(stats.score, stats.bestTier), rx + 238, 442);

    // New record stamp if achieved
    if (stats.isNewRecord) {
      ctx.save();
      ctx.translate(rx + rw - 130, 336);
      ctx.rotate(0.14);
      ctx.strokeStyle = red;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-70, -24, 140, 48, 10);
      ctx.stroke();
      ctx.fillStyle = red;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 24px "Jua", "Noto Sans KR", sans-serif';
      ctx.fillText('신기록 달성!', 0, 1);
      ctx.restore();
    }

    // Itemized Receipt Table Header
    const col1 = rx + 58;
    const col2 = rx + 470;
    const col3 = rx + rw - 58;

    ctx.fillStyle = soft;
    ctx.font = '700 22px "Jua", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('합체한 메뉴', col1, 514);
    ctx.textAlign = 'center';
    ctx.fillText('횟수', col2, 514);
    ctx.textAlign = 'right';
    ctx.fillText('획득 점수', col3, 514);

    drawDash(530);

    // List all merged tiers (1..9, or show top items up to 8 rows cleanly)
    const rows = [];
    for (let t = 1; t < ITEMS.length; t++) {
      const cnt = stats.mergeCounts[t] || 0;
      if (cnt > 0 || t <= 4) {
        rows.push({
          tier: t,
          name: ITEMS[t].name,
          count: cnt,
          pts: cnt * ITEMS[t].score
        });
      }
    }
    // Always display up to 9 rows nicely spaced
    const visibleRows = rows.slice(0, 9);
    let rowY = 568;
    const rowStep = 44;

    visibleRows.forEach((row) => {
      ctx.save();
      ctx.translate(col1 + 14, rowY - 7);
      drawBunsikArtwork(ctx, row.tier, 14);
      ctx.restore();

      ctx.fillStyle = row.count > 0 ? ink : '#B09D8A';
      ctx.font = '400 24px "Jua", "Noto Sans KR", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(row.name, col1 + 38, rowY);

      ctx.textAlign = 'center';
      ctx.fillText(`${row.count}회`, col2, rowY);

      ctx.textAlign = 'right';
      ctx.fillText(`${row.pts.toLocaleString()}점`, col3, rowY);
      rowY += rowStep;
    });

    drawDash(974);

    // Combo & Best Stats
    ctx.fillStyle = soft;
    ctx.font = '400 23px "Jua", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`총 합체 ${stats.totalMerges}회 · 최대 ${stats.maxCombo}연속 콤보`, col1, 1012);
    ctx.textAlign = 'right';
    ctx.fillText(`역대 최고 ${stats.highScore.toLocaleString()}점`, col3, 1012);

    // Grand Total
    ctx.fillStyle = ink;
    ctx.font = '700 32px "Jua", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('총 결제 점수', col1, 1074);

    ctx.fillStyle = red;
    ctx.font = '700 60px "Jua", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${stats.score.toLocaleString()}점`, col3, 1080);

    drawDash(1108);

    // Thermal barcode graphic
    const barX = W / 2 - 220;
    const barY = 1126;
    const barH = 54;
    ctx.fillStyle = ink;
    let cx = barX;
    const seed = stats.score + 137;
    for (let i = 0; i < 56; i++) {
      const bw = ((seed * (i + 7)) % 5) + 2;
      const gap = ((seed * (i + 3)) % 4) + 2;
      if (cx + bw > barX + 440) break;
      ctx.fillRect(cx, barY, bw, barH);
      cx += bw + gap;
    }

    // Witty Receipt Footer
    ctx.textAlign = 'center';
    ctx.fillStyle = soft;
    ctx.font = '400 22px "Jua", "Noto Sans KR", sans-serif';
    ctx.fillText('"다이어트는 내일부터, 분식 합체는 지금부터!"', W / 2, 1212);

    ctx.fillStyle = mint;
    ctx.font = '700 21px "Jua", "Noto Sans KR", sans-serif';
    ctx.fillText('memezip.me · K-분식 합치기', W / 2, 1244);

    return canvas;
  }

  window.BunsikReceipt = {
    generateReceiptCanvas
  };
})();
