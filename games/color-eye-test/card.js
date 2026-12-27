/**
 * 1080×1350 '색감 티어 진단서' PNG generator using pure HTML5 Canvas.
 * Zero external assets or network requests.
 */
(function (global) {
  "use strict";

  const FONT_SANS = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';
  const FONT_MONO = 'ui-monospace, "SFMono-Regular", "Noto Sans Mono CJK KR", Menlo, monospace';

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

  function drawCalibrationBar(ctx, x, y, w, h) {
    const palette = ["#d95652", "#e48341", "#e4b838", "#3f9b6f", "#3b8ea5", "#3e78c8", "#8b63c7", "#191a1e"];
    const sw = w / palette.length;
    palette.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(x + i * sw, y, Math.ceil(sw + 0.5), h);
    });
  }

  function drawRadar(ctx, cx, cy, maxR, families, familyStats) {
    const count = families.length;
    const angles = families.map((_, i) => -Math.PI / 2 + (Math.PI * 2 * i) / count);

    // Concentric hexagon grid
    [0.25, 0.5, 0.75, 1].forEach((lvl) => {
      ctx.beginPath();
      angles.forEach((a, i) => {
        const px = cx + Math.cos(a) * maxR * lvl;
        const py = cy + Math.sin(a) * maxR * lvl;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fillStyle = lvl === 1 ? "rgba(25,26,30,0.03)" : "transparent";
      ctx.fill();
      ctx.strokeStyle = lvl === 1 ? "rgba(25,26,30,0.18)" : "rgba(25,26,30,0.09)";
      ctx.lineWidth = lvl === 1 ? 2 : 1.5;
      ctx.stroke();
    });

    // Spokes
    angles.forEach((a) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
      ctx.strokeStyle = "rgba(25,26,30,0.1)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // Data polygon
    const values = families.map((f) => {
      const st = familyStats[f.id] || { hits: 0, misses: 0 };
      const total = st.hits + st.misses;
      if (total === 0) return 0.14;
      const acc = st.hits / total;
      const volumeBoost = Math.min(1, st.hits / 5);
      return Math.max(0.16, Math.min(1, acc * 0.65 + volumeBoost * 0.35));
    });

    ctx.beginPath();
    angles.forEach((a, i) => {
      const px = cx + Math.cos(a) * maxR * values[i];
      const py = cy + Math.sin(a) * maxR * values[i];
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = "rgba(224, 79, 62, 0.20)";
    ctx.fill();
    ctx.strokeStyle = "#e04f3e";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Vertices & labels
    angles.forEach((a, i) => {
      const f = families[i];
      const st = familyStats[f.id] || { hits: 0, misses: 0 };
      const px = cx + Math.cos(a) * maxR * values[i];
      const py = cy + Math.sin(a) * maxR * values[i];

      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fillStyle = f.color;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();

      const lx = cx + Math.cos(a) * (maxR + 40);
      const ly = cy + Math.sin(a) * (maxR + 34);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#191a1e";
      ctx.font = `800 21px ${FONT_SANS}`;
      ctx.fillText(f.short, lx, ly - 10);

      ctx.fillStyle = "#6e727c";
      ctx.font = `700 17px ${FONT_MONO}`;
      ctx.fillText(`${st.hits}승/${st.hits + st.misses}`, lx, ly + 15);
    });
  }

  function drawStamp(ctx, cx, cy, tierBadge) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.18);

    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(224, 79, 62, 0.06)";
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = "rgba(224, 79, 62, 0.85)";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(224, 79, 62, 0.65)";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#d94333";
    ctx.font = `800 16px ${FONT_MONO}`;
    ctx.fillText("CERTIFIED", 0, -18);

    ctx.font = `900 24px ${FONT_SANS}`;
    ctx.fillText("색감인증", 0, 6);

    ctx.font = `800 15px ${FONT_MONO}`;
    ctx.fillText(tierBadge, 0, 29);

    ctx.restore();
  }

  function renderCertificate(canvas, result) {
    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Paper background
    ctx.fillStyle = "#f5f3ee";
    ctx.fillRect(0, 0, W, H);

    // Subtle calibration grid lines
    ctx.strokeStyle = "rgba(25, 26, 30, 0.035)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Main outer card
    const pad = 44;
    roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 34);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "rgba(25, 26, 30, 0.14)";
    ctx.stroke();

    // Top color bar inside card (clipped cleanly to card's rounded corners)
    ctx.save();
    roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 34);
    ctx.clip();
    drawCalibrationBar(ctx, pad, pad, W - pad * 2, 18);
    ctx.restore();

    // Header row
    const xL = pad + 50;
    const xR = W - pad - 50;
    ctx.textBaseline = "middle";

    // Mini logo
    ctx.fillStyle = "#191a1e";
    roundRect(ctx, xL, 102, 46, 46, 11);
    ctx.fill();
    ctx.fillStyle = "#e04f3e";
    ctx.fillRect(xL + 8, 110, 13, 13);
    ctx.fillRect(xL + 25, 110, 13, 13);
    ctx.fillRect(xL + 8, 127, 13, 13);
    ctx.fillStyle = "#f29d93";
    ctx.fillRect(xL + 25, 127, 13, 13);

    ctx.textAlign = "left";
    ctx.fillStyle = "#191a1e";
    ctx.font = `900 24px ${FONT_SANS}`;
    ctx.fillText("절대색감 테스트", xL + 60, 116);
    ctx.fillStyle = "#7a7e88";
    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.fillText("MEMEZIP OPTICAL LAB · COLOR CERTIFICATE", xL + 60, 140);

    ctx.textAlign = "right";
    ctx.fillStyle = "#6e727c";
    ctx.font = `700 17px ${FONT_MONO}`;
    ctx.fillText(result.serial, xR, 115);
    ctx.font = `600 17px ${FONT_SANS}`;
    ctx.fillText(`${result.dateText} · ${result.modeLabel}`, xR, 140);

    // Divider
    ctx.beginPath();
    ctx.moveTo(xL, 178);
    ctx.lineTo(xR, 178);
    ctx.strokeStyle = "rgba(25,26,30,0.1)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Tier headline block
    ctx.textAlign = "left";
    const tierBadgeText = `색감 티어 진단서 · ${result.tier.badge}`;
    ctx.font = `800 18px ${FONT_SANS}`;
    const tierBadgeW = Math.ceil(ctx.measureText(tierBadgeText).width) + 40;
    roundRect(ctx, xL, 206, tierBadgeW, 40, 20);
    ctx.fillStyle = "rgba(224,79,62,0.12)";
    ctx.fill();
    ctx.fillStyle = "#d94333";
    ctx.fillText(tierBadgeText, xL + 20, 227);

    if (result.isNewBest) {
      const nbText = "NEW BEST";
      ctx.font = `800 17px ${FONT_MONO}`;
      const nbW = Math.ceil(ctx.measureText(nbText).width) + 40;
      const nbX = xL + tierBadgeW + 14;
      roundRect(ctx, nbX, 206, nbW, 40, 20);
      ctx.fillStyle = "#191a1e";
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillText(nbText, nbX + 20, 227);
    }

    ctx.fillStyle = "#191a1e";
    ctx.font = `900 66px ${FONT_SANS}`;
    ctx.fillText(result.tier.name, xL, 304);

    ctx.fillStyle = "#565a64";
    ctx.font = `600 28px ${FONT_SANS}`;
    ctx.fillText(`“${result.tier.comment}”`, xL, 366);

    // Official stamp on top-right of tier section
    drawStamp(ctx, xR - 86, 290, result.tier.badge);

    // Tier ladder bar
    const tiers = global.ColorLab.TIERS;
    const tierIdx = global.ColorLab.getTierIndex(result.tier);
    const barY = 414;
    const barW = xR - xL;
    const segGap = 8;
    const segW = (barW - segGap * (tiers.length - 1)) / tiers.length;

    tiers.forEach((t, i) => {
      const sx = xL + i * (segW + segGap);
      roundRect(ctx, sx, barY, segW, 14, 7);
      ctx.fillStyle = i <= tierIdx ? (i === tierIdx ? "#e04f3e" : "#191a1e") : "rgba(25,26,30,0.09)";
      ctx.fill();
    });
    ctx.textAlign = "left";
    ctx.fillStyle = "#7d818b";
    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.fillText("LV.1 야간모드 적응형", xL, barY + 34);
    ctx.textAlign = "right";
    ctx.fillText("MAX 절대색감 신", xR, barY + 34);

    // 4 KPI Cards
    const kpiY = 482;
    const kpiGap = 18;
    const kpiW = (barW - kpiGap * 3) / 4;
    const kpiH = 132;
    const kpis = [
      { label: "최종 점수", value: result.score.toLocaleString("ko-KR"), sub: `${result.modeLabel} 60초` },
      { label: "도달 스테이지", value: `ST.${result.stage}`, sub: `최고 ${result.maxGrid}×${result.maxGrid} 격자` },
      { label: "최소 감지 ΔE", value: result.bestDelta !== null ? `ΔE ${result.bestDelta.toFixed(2)}` : "-", sub: "낮을수록 초정밀" },
      { label: "정확도 · 속도", value: `${result.accuracy}%`, sub: result.avgMs > 0 ? `평균 ${(result.avgMs / 1000).toFixed(2)}초` : "기록 없음" }
    ];

    kpis.forEach((item, idx) => {
      const kx = xL + idx * (kpiW + kpiGap);
      roundRect(ctx, kx, kpiY, kpiW, kpiH, 20);
      ctx.fillStyle = "#f7f5f0";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(25,26,30,0.09)";
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#787c86";
      ctx.font = `700 18px ${FONT_SANS}`;
      ctx.fillText(item.label, kx + 20, kpiY + 32);

      ctx.fillStyle = idx === 2 ? "#d94333" : "#191a1e";
      ctx.font = `900 32px ${FONT_MONO}`;
      ctx.fillText(item.value, kx + 20, kpiY + 74);

      ctx.fillStyle = "#8a8e98";
      ctx.font = `600 15px ${FONT_SANS}`;
      ctx.fillText(item.sub, kx + 20, kpiY + 107);
    });

    // Lower 2-column section: Radar Chart (left) + Hardest Swatch & Insights (right)
    const lowerY = 648;
    const lowerH = 492;
    const leftW = 472;
    const rightX = xL + leftW + 24;
    const rightW = xR - rightX;

    // Radar card
    roundRect(ctx, xL, lowerY, leftW, lowerH, 24);
    ctx.fillStyle = "#faf9f6";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(25,26,30,0.09)";
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#191a1e";
    ctx.font = `800 23px ${FONT_SANS}`;
    ctx.fillText("6대 색상 계열 감도 레이더", xL + 28, lowerY + 42);
    ctx.fillStyle = "#7a7e88";
    ctx.font = `600 16px ${FONT_SANS}`;
    ctx.fillText("이번 판 실제 정답/시도 데이터 기반", xL + 28, lowerY + 70);

    drawRadar(ctx, xL + leftW / 2, lowerY + 282, 134, global.ColorLab.FAMILIES, result.familyStats);

    // Right column: hardest color swatch card
    roundRect(ctx, rightX, lowerY, rightW, 256, 24);
    ctx.fillStyle = "#faf9f6";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(25,26,30,0.09)";
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#191a1e";
    ctx.font = `800 22px ${FONT_SANS}`;
    ctx.fillText("내가 구분한 최소 색차", rightX + 26, lowerY + 40);

    if (result.hardestPair) {
      const pair = result.hardestPair;
      const boxY = lowerY + 72;
      const vsGap = 36;
      const boxW = (rightW - 52 - vsGap) / 2;
      const boxH = 112;

      roundRect(ctx, rightX + 26, boxY, boxW, boxH, 16);
      ctx.fillStyle = pair.baseCss;
      ctx.fill();
      ctx.strokeStyle = "rgba(25,26,30,0.12)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      roundRect(ctx, rightX + 26 + boxW + vsGap, boxY, boxW, boxH, 16);
      ctx.fillStyle = pair.oddCss;
      ctx.fill();
      ctx.strokeStyle = "rgba(25,26,30,0.12)";
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = "#7a7e88";
      ctx.font = `800 15px ${FONT_MONO}`;
      ctx.fillText("VS", rightX + rightW / 2, boxY + boxH / 2);

      ctx.fillStyle = "#191a1e";
      ctx.font = `800 18px ${FONT_MONO}`;
      ctx.fillText(pair.baseHex, rightX + 26 + boxW / 2, boxY + boxH + 28);
      ctx.fillText(pair.oddHex, rightX + 26 + boxW + vsGap + boxW / 2, boxY + boxH + 28);

      ctx.fillStyle = "#7d818b";
      ctx.font = `600 15px ${FONT_SANS}`;
      ctx.fillText("기준색", rightX + 26 + boxW / 2, boxY + boxH + 52);
      ctx.fillText(`정답색 · ΔE ${pair.deltaE.toFixed(2)}`, rightX + 26 + boxW + vsGap + boxW / 2, boxY + boxH + 52);
    } else {
      ctx.textAlign = "center";
      ctx.fillStyle = "#8d919b";
      ctx.font = `700 20px ${FONT_SANS}`;
      ctx.fillText("정답 기록이 아직 없습니다", rightX + rightW / 2, lowerY + 148);
    }

    // Right column bottom: Strengths / Weaknesses & Stats
    const insY = lowerY + 276;
    roundRect(ctx, rightX, insY, rightW, 216, 24);
    ctx.fillStyle = "#191a1e";
    ctx.fill();

    ctx.textAlign = "left";
    ctx.fillStyle = "#9da2ad";
    ctx.font = `700 16px ${FONT_MONO}`;
    ctx.fillText("OPTICAL SUMMARY", rightX + 28, insY + 38);

    ctx.fillStyle = "#6de2ae";
    ctx.font = `700 18px ${FONT_SANS}`;
    ctx.fillText("최강 계열", rightX + 28, insY + 80);
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 26px ${FONT_SANS}`;
    ctx.fillText(result.strongFamily, rightX + 122, insY + 80);

    ctx.fillStyle = "#ff9d8f";
    ctx.font = `700 18px ${FONT_SANS}`;
    ctx.fillText("보완 계열", rightX + 28, insY + 126);
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 26px ${FONT_SANS}`;
    ctx.fillText(result.weakFamily, rightX + 122, insY + 126);

    ctx.beginPath();
    ctx.moveTo(rightX + 28, insY + 158);
    ctx.lineTo(rightX + rightW - 28, insY + 158);
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#c9cdd6";
    ctx.font = `700 17px ${FONT_MONO}`;
    ctx.fillText(`HIT ${result.hits}   MISS ${result.misses}   MAX COMBO x${result.maxCombo}`, rightX + 28, insY + 188);

    // Footer bar inside certificate
    ctx.beginPath();
    ctx.moveTo(xL, 1184);
    ctx.lineTo(xR, 1184);
    ctx.strokeStyle = "rgba(25,26,30,0.1)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#191a1e";
    ctx.font = `900 26px ${FONT_MONO}`;
    ctx.fillText("memezip.me", xL, 1228);
    ctx.fillStyle = "#7a7e88";
    ctx.font = `600 19px ${FONT_SANS}`;
    ctx.fillText("친구에게 이 진단서를 보여주고 60초 기록에 도전시켜 보세요", xL, 1262);

    // Small QR-like decorative optical target mark (purely graphic, zero fake URL scan claim)
    const bx = xR - 148;
    const by = 1204;
    roundRect(ctx, bx, by, 148, 68, 14);
    ctx.fillStyle = "#f5f3ee";
    ctx.fill();
    ctx.strokeStyle = "rgba(25,26,30,0.12)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#191a1e";
    ctx.font = `800 16px ${FONT_MONO}`;
    ctx.fillText("COLOR EYE", bx + 74, by + 26);
    ctx.fillStyle = "#d94333";
    ctx.font = `800 15px ${FONT_MONO}`;
    ctx.fillText("60S TEST", bx + 74, by + 48);

    return canvas;
  }

  function downloadCanvasPng(canvas, filename) {
    return new Promise((resolve) => {
      if (canvas.toBlob) {
        canvas.toBlob((blob) => {
          if (!blob) {
            const url = canvas.toDataURL("image/png");
            triggerAnchor(url, filename);
            resolve({ ok: true, method: "dataUrl", size: url.length });
            return;
          }
          const url = URL.createObjectURL(blob);
          triggerAnchor(url, filename);
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          resolve({ ok: true, method: "blob", size: blob.size });
        }, "image/png");
      } else {
        const url = canvas.toDataURL("image/png");
        triggerAnchor(url, filename);
        resolve({ ok: true, method: "dataUrl", size: url.length });
      }
    });
  }

  function triggerAnchor(href, filename) {
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  global.ColorCard = {
    renderCertificate,
    downloadCanvasPng
  };
})(window);
