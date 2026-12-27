(function () {
  'use strict';

  const FONT_FAMILY = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", "Pretendard", system-ui, sans-serif';

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function zoneColor(absNorm) {
    if (absNorm <= 0.011) return '#0d9f6e';
    if (absNorm <= 0.029) return '#d97706';
    return '#dc2626';
  }

  function drawMiniPreview(ctx, x, y, w, h, title, roundData, targetKind) {
    // Panel card
    roundRect(ctx, x, y, w, h, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(24, 49, 83, 0.2)';
    ctx.stroke();

    // Subtle inner drafting grid
    ctx.save();
    roundRect(ctx, x + 2, y + 2, w - 4, h - 4, 16);
    ctx.clip();
    ctx.strokeStyle = 'rgba(24, 49, 83, 0.05)';
    ctx.lineWidth = 1;
    const step = 20;
    for (let gx = x; gx < x + w; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
      ctx.stroke();
    }
    for (let gy = y; gy < y + h; gy += step) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
    }
    ctx.restore();

    // Header label
    ctx.fillStyle = '#4a607d';
    ctx.font = `700 22px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title, x + 20, y + 16);

    // Score top right
    ctx.textAlign = 'right';
    ctx.font = `900 26px ${FONT_FAMILY}`;
    if (roundData) {
      ctx.fillStyle = roundData.score >= 90 ? '#0d9f6e' : roundData.score >= 72 ? '#d97706' : '#dc2626';
      ctx.fillText(`${roundData.score.toFixed(1)}%`, x + w - 20, y + 14);
    } else {
      ctx.fillStyle = '#9aa8b8';
      ctx.fillText('미측정', x + w - 20, y + 14);
    }

    // Ideal segment geometry inside plot box
    const padX = 36;
    const plotTop = y + 60;
    const plotH = h - 94;
    const cx = x + w / 2;
    const cy = plotTop + plotH / 2;
    let ax, ay, bx, by;
    if (targetKind === 0) {
      // Horizontal
      ax = x + padX;
      ay = cy;
      bx = x + w - padX;
      by = cy;
    } else if (targetKind === 1) {
      // Vertical
      ax = cx;
      ay = plotTop + 12;
      bx = cx;
      by = plotTop + plotH - 12;
    } else {
      // Diagonal
      ax = x + padX + 10;
      ay = plotTop + plotH - 18;
      bx = x + w - padX - 10;
      by = plotTop + 18;
    }

    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;

    // Dashed ideal baseline
    ctx.save();
    ctx.strokeStyle = 'rgba(24, 49, 83, 0.4)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.restore();

    // Actual player stroke using normalized (u, v) points
    if (roundData && roundData.normPts && roundData.normPts.length > 1) {
      const vScale = Math.min(len * 1.15, plotH * 0.9);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 6;
      for (let i = 1; i < roundData.normPts.length; i++) {
        const p0 = roundData.normPts[i - 1];
        const p1 = roundData.normPts[i];
        const x0 = ax + ux * (p0.u * len) + nx * (p0.v * vScale);
        const y0 = ay + uy * (p0.u * len) + ny * (p0.v * vScale);
        const x1 = ax + ux * (p1.u * len) + nx * (p1.v * vScale);
        const y1 = ay + uy * (p1.u * len) + ny * (p1.v * vScale);
        const err = Math.max(Math.abs(p0.v), Math.abs(p1.v));
        ctx.strokeStyle = zoneColor(err);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Pins A & B
    ctx.fillStyle = '#183153';
    ctx.beginPath();
    ctx.arc(ax, ay, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fill();

    // Small error label
    ctx.fillStyle = '#4a607d';
    ctx.font = `600 18px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    if (roundData) {
      ctx.fillText(`최대 오차 ±${roundData.maxDevPx.toFixed(1)}px`, cx, y + h - 10);
    } else {
      ctx.fillText('기록 없음', cx, y + h - 10);
    }
  }

  function makeSerial(score) {
    const code = Math.floor(score * 100).toString(36).toUpperCase().padStart(4, '0');
    const tail = Math.floor(1000 + Math.random() * 8999);
    return `HR-${code}-${tail}`;
  }

  function generateCertificateCanvas(payload) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Paper background
    ctx.fillStyle = '#f6f2e9';
    ctx.fillRect(0, 0, W, H);

    // Soft radial accents
    const g1 = ctx.createRadialGradient(140, 120, 40, 140, 120, 560);
    g1.addColorStop(0, 'rgba(212, 161, 53, 0.14)');
    g1.addColorStop(1, 'rgba(212, 161, 53, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(940, 1200, 40, 940, 1200, 540);
    g2.addColorStop(0, 'rgba(13, 159, 110, 0.1)');
    g2.addColorStop(1, 'rgba(13, 159, 110, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // Drafting grid
    ctx.strokeStyle = 'rgba(24, 49, 83, 0.055)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 27) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 27) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(24, 49, 83, 0.11)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= W; x += 108) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 108) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Outer double certificate frame
    roundRect(ctx, 44, 44, W - 88, H - 88, 28);
    ctx.fillStyle = 'rgba(251, 249, 244, 0.72)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#183153';
    ctx.stroke();

    roundRect(ctx, 60, 60, W - 120, H - 120, 20);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(24, 49, 83, 0.45)';
    ctx.stroke();

    // Decorative ruler tick bar at top inside frame
    ctx.save();
    ctx.strokeStyle = '#183153';
    ctx.globalAlpha = 0.25;
    for (let rx = 120; rx <= W - 120; rx += 18) {
      const major = ((rx - 120) / 18) % 5 === 0;
      ctx.lineWidth = major ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(rx, 60);
      ctx.lineTo(rx, major ? 82 : 73);
      ctx.stroke();
    }
    ctx.restore();

    // Header badge
    const badgeW = 470;
    roundRect(ctx, (W - badgeW) / 2, 108, badgeW, 50, 25);
    ctx.fillStyle = '#183153';
    ctx.fill();
    ctx.fillStyle = '#f6f2e9';
    ctx.font = `800 22px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('공식 손떨림 정밀 검정 · HUMAN RULER', W / 2, 134);

    // Main certificate title
    ctx.fillStyle = '#183153';
    ctx.font = `900 72px ${FONT_FAMILY}`;
    ctx.textBaseline = 'top';
    ctx.fillText('인간 자 인증서', W / 2, 184);

    // Subtitle divider
    ctx.fillStyle = '#4a607d';
    ctx.font = `700 26px ${FONT_FAMILY}`;
    ctx.fillText('자 없이 한 번의 드래그로 증명한 직선 정확도 기록', W / 2, 274);

    // Main Score Box
    roundRect(ctx, 100, 336, W - 200, 260, 26);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#183153';
    ctx.stroke();

    const avg = payload.avgScore;
    const accent = avg >= 90 ? '#0d9f6e' : avg >= 72 ? '#d97706' : '#dc2626';

    // Grade pill inside score box
    const gLabel = `${payload.grade.code} · ${payload.grade.title}`;
    ctx.font = `900 28px ${FONT_FAMILY}`;
    const gWidth = Math.max(260, ctx.measureText(gLabel).width + 64);
    roundRect(ctx, (W - gWidth) / 2, 366, gWidth, 54, 27);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(gLabel, W / 2, 394);

    // Big percentage
    ctx.fillStyle = '#183153';
    ctx.font = `900 116px ${FONT_FAMILY}`;
    ctx.textBaseline = 'top';
    ctx.fillText(`${avg.toFixed(1)}%`, W / 2, 434);

    // Witty verdict line
    ctx.fillStyle = '#4a607d';
    ctx.font = `700 25px ${FONT_FAMILY}`;
    ctx.fillText(`"${payload.grade.comment}"`, W / 2, 558);

    // 3 Round visual previews (side-by-side)
    const panelGap = 24;
    const areaW = W - 200;
    const panelW = (areaW - panelGap * 2) / 3;
    const panelH = 266;
    const panelY = 636;
    const labels = ['1. 수평', '2. 수직', '3. 대각선'];
    for (let i = 0; i < 3; i++) {
      const px = 100 + i * (panelW + panelGap);
      drawMiniPreview(ctx, px, panelY, panelW, panelH, labels[i], payload.rounds[i] || null, i);
    }

    // Precision stats strip
    roundRect(ctx, 100, 940, W - 200, 118, 20);
    ctx.fillStyle = '#ece6d8';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(24, 49, 83, 0.16)';
    ctx.stroke();

    const stats = [
      { k: '최대 오차', v: `±${payload.maxDevPx.toFixed(1)}px` },
      { k: '평균 편차', v: `${payload.avgRmsPx.toFixed(1)}px` },
      { k: '총 소요 시간', v: `${payload.totalTime.toFixed(1)}초` },
      { k: '내 최고 기록', v: `${payload.bestScore.toFixed(1)}%` },
    ];
    const colW = (W - 200) / stats.length;
    stats.forEach((st, idx) => {
      const cx = 100 + colW * idx + colW / 2;
      if (idx > 0) {
        ctx.strokeStyle = 'rgba(24, 49, 83, 0.16)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(100 + colW * idx, 962);
        ctx.lineTo(100 + colW * idx, 1036);
        ctx.stroke();
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#4a607d';
      ctx.font = `700 20px ${FONT_FAMILY}`;
      ctx.fillText(st.k, cx, 960);
      ctx.fillStyle = '#183153';
      ctx.font = `900 32px ${FONT_FAMILY}`;
      ctx.fillText(st.v, cx, 994);
    });

    // Certification statement
    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
    const serial = makeSerial(avg);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#183153';
    ctx.font = `700 22px ${FONT_FAMILY}`;
    ctx.fillText('위 도전자는 어떠한 자·도구 없이 순수 손목과 눈대중만으로', 110, 1100);
    ctx.fillText('직선 정밀 검정에 응시하여 위 기록을 달성하였음을', 110, 1136);
    ctx.fillText('공식 인증합니다.', 110, 1172);

    ctx.fillStyle = '#4a607d';
    ctx.font = `600 20px ${FONT_FAMILY}`;
    ctx.fillText(`검정 일시  ${dateStr}`, 110, 1220);
    ctx.fillText(`발급 번호  ${serial}`, 110, 1248);

    // Tilted Red Official Stamp
    ctx.save();
    ctx.translate(856, 1176);
    ctx.rotate(-0.14);
    const stampColor = avg >= 72 ? '#dc2626' : '#b45309';
    const stampLine1 = avg >= 90 ? '인간 자' : avg >= 72 ? '검정필' : '손떨림';
    const stampLine2 = avg >= 90 ? '합격필' : avg >= 72 ? '통과' : '요주의';
    roundRect(ctx, -88, -66, 176, 132, 16);
    ctx.strokeStyle = stampColor;
    ctx.lineWidth = 7;
    ctx.fillStyle = avg >= 72 ? 'rgba(220, 38, 38, 0.08)' : 'rgba(180, 83, 9, 0.08)';
    ctx.fill();
    ctx.stroke();

    roundRect(ctx, -76, -54, 152, 108, 10);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = stampColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 34px ${FONT_FAMILY}`;
    ctx.fillText(stampLine1, 0, -18);
    ctx.font = `900 29px ${FONT_FAMILY}`;
    ctx.fillText(stampLine2, 0, 23);
    ctx.restore();

    // Footer tagline inside outer frame
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#4a607d';
    ctx.font = `700 20px ${FONT_FAMILY}`;
    ctx.fillText('인간 자: 100% 직선 긋기 챌린지', W / 2, H - 72);

    return canvas;
  }

  function downloadCertificate(payload) {
    const canvas = generateCertificateCanvas(payload);
    const stampScore = Math.round(payload.avgScore * 10);
    const filename = `human-ruler-cert-${stampScore}.png`;

    return new Promise((resolve) => {
      const trigger = (href, revoke) => {
        const a = document.createElement('a');
        a.href = href;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        if (revoke) {
          setTimeout(() => URL.revokeObjectURL(href), 1500);
        }
        resolve({ ok: true, filename, width: canvas.width, height: canvas.height });
      };

      if (canvas.toBlob) {
        canvas.toBlob((blob) => {
          if (blob) {
            trigger(URL.createObjectURL(blob), true);
          } else {
            trigger(canvas.toDataURL('image/png'), false);
          }
        }, 'image/png');
      } else {
        trigger(canvas.toDataURL('image/png'), false);
      }
    });
  }

  window.HumanRulerCert = {
    generateCertificateCanvas,
    downloadCertificate,
    drawMiniPreview,
  };
})();
