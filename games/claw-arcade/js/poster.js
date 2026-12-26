(function () {
  'use strict';
  const CA = (window.ClawArcade = window.ClawArcade || {});

  function rrect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function renderPosterCanvas(saveState) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const fontStack = "'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif";

    // 1. Warm nostalgic cream stationery paper background with subtle dot grid
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#fff7e6');
    bgGrad.addColorStop(1, '#f8e6c4');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(180, 120, 60, 0.08)';
    for (let y = 30; y < H; y += 32) {
      for (let x = 30; x < W; x += 32) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Retro Arcade Awning Top Border (Red & Cream stripes)
    const stripeW = 54;
    for (let i = 0; i < Math.ceil(W / stripeW); i++) {
      ctx.fillStyle = i % 2 === 0 ? '#e03e36' : '#fff7e6';
      ctx.fillRect(i * stripeW, 0, stripeW, 38);
      ctx.beginPath();
      ctx.arc(i * stripeW + stripeW / 2, 38, stripeW / 2, 0, Math.PI);
      ctx.fill();
    }

    // Outer double border frame
    ctx.strokeStyle = '#c8322b';
    ctx.lineWidth = 8;
    rrect(ctx, 28, 66, W - 56, H - 96, 28);
    ctx.stroke();

    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 3;
    rrect(ctx, 40, 78, W - 80, H - 120, 22);
    ctx.stroke();

    // 3. Header Marquee Plaque
    ctx.fillStyle = '#1e293b';
    rrect(ctx, 64, 98, W - 128, 168, 22);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Decorative marquee bulbs along header
    for (let i = 0; i < 16; i++) {
      const bx = 92 + i * 59.5;
      ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#fb923c';
      ctx.beginPath();
      ctx.arc(bx, 112, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx, 252, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = `900 54px ${fontStack}`;
    ctx.fillText('뽑기 신의 손 도감', W / 2, 178);

    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 24px ${fontStack}`;
    ctx.fillText('동네 문방구 뽑기 & 인형뽑기 오락실 공식 인증서', W / 2, 224);

    // 4. Player Title & Stats Row
    const title = CA.Storage.getPlayerTitle(saveState);
    const cleared = CA.Storage.getClearedStagesCount(saveState);
    const stars = CA.Storage.getTotalStars(saveState);
    const uniqueCount = CA.Storage.getUniquePrizeCount(saveState);
    const totalPrizes = CA.Prizes.LIST.length;

    // Title pill
    ctx.fillStyle = '#e03e36';
    rrect(ctx, 240, 286, 600, 52, 26);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 27px ${fontStack}`;
    ctx.fillText(`칭호: ${title}`, W / 2, 321);

    // 4 Stat cards
    const stats = [
      { label: '캠페인 클리어', value: `${cleared} / 10` },
      { label: '획득 별', value: `★ ${stars} / 30` },
      { label: '경품 도감', value: `${uniqueCount} / ${totalPrizes}` },
      { label: '총 뽑은 경품', value: `${saveState.totalGrabbed || 0}개` }
    ];
    const cardW = 218;
    const cardGap = 20;
    const startX = (W - (cardW * 4 + cardGap * 3)) / 2;
    stats.forEach((st, idx) => {
      const cx = startX + idx * (cardW + cardGap);
      ctx.fillStyle = '#ffffff';
      rrect(ctx, cx, 356, cardW, 88, 16);
      ctx.fill();
      ctx.strokeStyle = '#e2c99d';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#785a3c';
      ctx.font = `700 18px ${fontStack}`;
      ctx.fillText(st.label, cx + cardW / 2, 388);

      ctx.fillStyle = '#1e293b';
      ctx.font = `900 30px ${fontStack}`;
      ctx.fillText(st.value, cx + cardW / 2, 428);
    });

    // 5. Prize Collection Showcase Grid (22 prizes -> 5 cols x 4 rows + 2 big featured bottom slots!)
    // Actually 6 columns x 4 rows (24 slots -> 22 prizes + 2 special seal/stamp slots) looks super neat & spacious!
    const gridX = 64;
    const gridY = 468;
    const cols = 6;
    const gapX = 14;
    const gapY = 14;
    const cellW = (W - 128 - gapX * (cols - 1)) / cols; // ~147px
    const cellH = 184;

    CA.Prizes.LIST.forEach((prize, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = gridX + col * (cellW + gapX);
      const y = gridY + row * (cellH + gapY);
      const count = (saveState.collection && saveState.collection[prize.id]) || 0;
      const owned = count > 0;
      const rmeta = CA.Prizes.RARITY_META[prize.rarity];

      ctx.fillStyle = owned ? '#ffffff' : '#f1e5ce';
      rrect(ctx, x, y, cellW, cellH, 14);
      ctx.fill();
      ctx.strokeStyle = owned ? rmeta.color : '#d6c29f';
      ctx.lineWidth = owned ? 2.8 : 1.8;
      ctx.stroke();

      // Rarity badge top-left
      ctx.fillStyle = owned ? rmeta.bg : '#e6d8bc';
      rrect(ctx, x + 8, y + 8, 48, 22, 8);
      ctx.fill();
      ctx.fillStyle = owned ? rmeta.color : '#9c8666';
      ctx.font = `800 12px ${fontStack}`;
      ctx.textAlign = 'center';
      ctx.fillText(rmeta.label, x + 32, y + 23);

      // Count badge top-right
      if (owned) {
        ctx.fillStyle = '#1e293b';
        rrect(ctx, x + cellW - 44, y + 8, 36, 22, 8);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.font = `800 12px ${fontStack}`;
        ctx.fillText(`×${count}`, x + cellW - 26, y + 23);
      }

      // Draw Prize illustration or mystery silhouette
      ctx.save();
      ctx.translate(x + cellW / 2, y + 86);
      if (owned) {
        CA.Prizes.drawPrize(ctx, prize, prize.isBoss ? 0.92 : 1.05, 0);
      } else {
        ctx.fillStyle = '#d3c09d';
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#9c8666';
        ctx.font = `900 32px ${fontStack}`;
        ctx.fillText('?', 0, 11);
      }
      ctx.restore();

      // Name label
      ctx.fillStyle = owned ? '#1e293b' : '#9c8666';
      ctx.font = `800 14px ${fontStack}`;
      ctx.textAlign = 'center';
      const label = owned ? prize.name.replace(' (BOSS)', '') : '미획득 경품';
      ctx.fillText(label.length > 9 ? label.slice(0, 9) + '…' : label, x + cellW / 2, y + 150);

      // Stage hint
      ctx.fillStyle = '#8b7355';
      ctx.font = `600 12px ${fontStack}`;
      ctx.fillText(`STAGE ${prize.stage}`, x + cellW / 2, y + 170);
    });

    // Bottom-right 2 slots combined (row 3, col 4..5): Official Arcade Owner Stamp Card!
    const stampX = gridX + 4 * (cellW + gapX);
    const stampY = gridY + 3 * (cellH + gapY);
    const stampW = cellW * 2 + gapX;
    const stampH = cellH;

    ctx.fillStyle = '#fff3d6';
    rrect(ctx, stampX, stampY, stampW, stampH, 16);
    ctx.fill();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Red circular seal stamp
    ctx.save();
    ctx.translate(stampX + stampW - 76, stampY + 92);
    ctx.rotate(-0.18);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.font = `900 19px ${fontStack}`;
    ctx.textAlign = 'center';
    ctx.fillText('사장님', 0, -4);
    ctx.fillText('공식인증', 0, 20);
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#92400e';
    ctx.font = `900 22px ${fontStack}`;
    ctx.fillText('동네 문방구', stampX + 20, stampY + 62);
    ctx.fillText('명예의 전당', stampX + 20, stampY + 92);
    ctx.fillStyle = '#785a3c';
    ctx.font = `700 15px ${fontStack}`;
    const pct = Math.round((uniqueCount / totalPrizes) * 100);
    ctx.fillText(`도감 달성률 ${pct}%`, stampX + 20, stampY + 128);
    ctx.fillText(`퍼펙트 그립 ${saveState.perfectGrips || 0}회`, stampX + 20, stampY + 154);

    // 6. Footer bar
    const today = new Date();
    const dateStr = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#785a3c';
    ctx.font = `700 20px ${fontStack}`;
    ctx.fillText(`발급일 ${dateStr}  ·  동네 문방구 뽑기 & 인형뽑기 오락실 (1080×1350)`, W / 2, H - 54);

    return canvas;
  }

  function downloadPoster(saveState) {
    const canvas = renderPosterCanvas(saveState);
    const filename = 'claw-arcade-dex-1080x1350.png';
    return new Promise((resolve) => {
      if (canvas.toBlob) {
        canvas.toBlob((blob) => {
          if (!blob) {
            const dataUrl = canvas.toDataURL('image/png');
            triggerAnchor(dataUrl, filename);
            resolve({ width: canvas.width, height: canvas.height, filename, dataUrl });
            return;
          }
          const url = URL.createObjectURL(blob);
          triggerAnchor(url, filename);
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          resolve({ width: canvas.width, height: canvas.height, filename, size: blob.size });
        }, 'image/png');
      } else {
        const dataUrl = canvas.toDataURL('image/png');
        triggerAnchor(dataUrl, filename);
        resolve({ width: canvas.width, height: canvas.height, filename, dataUrl });
      }
    });
  }

  function triggerAnchor(href, filename) {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  CA.Poster = {
    renderPosterCanvas,
    downloadPoster
  };
})();
