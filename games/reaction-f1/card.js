(() => {
  const SANS = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
  const MONO = '"JetBrains Mono", "SFMono-Regular", "Noto Sans Mono CJK KR", Consolas, monospace';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function renderScorecard(canvas, summary) {
    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // 1. Background gradient & telemetry grid
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0b0d13");
    bg.addColorStop(0.5, "#111622");
    bg.addColorStop(1, "#090b10");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial red glow behind gantry area
    const glow = ctx.createRadialGradient(W / 2, 230, 30, W / 2, 230, 440);
    glow.addColorStop(0, "rgba(225, 6, 0, 0.25)");
    glow.addColorStop(1, "rgba(225, 6, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 620);

    // Grid lines
    ctx.strokeStyle = "rgba(255,255,255,0.035)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 54) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 54) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Racing top stripe
    ctx.fillStyle = "#e10600";
    ctx.fillRect(0, 0, W, 14);

    // Header
    ctx.fillStyle = "#00e5ff";
    ctx.font = `700 24px ${MONO}`;
    ctx.fillText("F1 SIGNAL REACTION TEST // TELEMETRY REPORT", 72, 86);

    ctx.fillStyle = "#98a4b8";
    ctx.font = `500 24px ${MONO}`;
    ctx.textAlign = "right";
    ctx.fillText(summary.dateStr, W - 72, 86);
    ctx.textAlign = "left";

    ctx.fillStyle = "#ffffff";
    ctx.font = `800 54px ${SANS}`;
    ctx.fillText("반응속도 성적표", 72, 152);

    // Mini 5-pod F1 lights graphic (lights-out celebratory style)
    const gantryX = 72;
    const gantryY = 186;
    const gantryW = W - 144;
    const gantryH = 122;
    roundRect(ctx, gantryX, gantryY, gantryW, gantryH, 24);
    ctx.fillStyle = "#151a25";
    ctx.fill();
    ctx.strokeStyle = "#2d3548";
    ctx.lineWidth = 3;
    ctx.stroke();

    const podW = 110;
    const podGap = (gantryW - 80 - podW * 5) / 4;
    for (let i = 0; i < 5; i++) {
      const px = gantryX + 40 + i * (podW + podGap);
      const py = gantryY + 18;
      roundRect(ctx, px, py, podW, 86, 14);
      ctx.fillStyle = "#080a0f";
      ctx.fill();
      ctx.strokeStyle = "#272f40";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Draw 2 glowing red circles for visual punch
      for (let j = 0; j < 2; j++) {
        const cx = px + podW / 2;
        const cy = py + 24 + j * 38;
        const lg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 20);
        lg.addColorStop(0, "#ff9b93");
        lg.addColorStop(0.45, "#ff1e14");
        lg.addColorStop(1, "#800000");
        ctx.beginPath();
        ctx.arc(cx, cy, 15, 0, Math.PI * 2);
        ctx.fillStyle = lg;
        ctx.fill();
      }
    }

    // Tier banner card
    const tierY = 344;
    roundRect(ctx, 72, tierY, W - 144, 210, 26);
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    ctx.fill();
    ctx.strokeStyle = summary.tier.color;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = summary.tier.color;
    ctx.font = `700 24px ${MONO}`;
    ctx.fillText(`TIER CLASS // ${summary.tier.code}`, 108, tierY + 52);

    ctx.fillStyle = "#ffffff";
    ctx.font = `800 56px ${SANS}`;
    ctx.fillText(summary.tier.title, 108, tierY + 122);

    ctx.fillStyle = "#c8d2e3";
    ctx.font = `500 26px ${SANS}`;
    ctx.fillText(summary.tier.desc, 108, tierY + 172);

    if (summary.isNewRecord) {
      roundRect(ctx, W - 306, tierY + 26, 200, 44, 22);
      ctx.fillStyle = "#ffb020";
      ctx.fill();
      ctx.fillStyle = "#111111";
      ctx.font = `800 22px ${MONO}`;
      ctx.textAlign = "center";
      ctx.fillText("NEW RECORD!", W - 206, tierY + 56);
      ctx.textAlign = "left";
    }

    // Hero KPI boxes
    const kpiY = 588;
    const boxW = (W - 144 - 36) / 3;
    const metrics = [
      { label: "5라운드 평균", val: `${summary.avgMs} ms`, accent: "#00e5ff" },
      { label: "최고 단일 기록", val: `${summary.bestSingleMs} ms`, accent: "#00e676" },
      { label: "부정 출발", val: `${summary.jumpStarts}회`, accent: summary.jumpStarts > 0 ? "#ffb020" : "#f3f6fc" }
    ];

    metrics.forEach((m, idx) => {
      const bx = 72 + idx * (boxW + 18);
      roundRect(ctx, bx, kpiY, boxW, 174, 22);
      ctx.fillStyle = idx === 0 ? "rgba(0, 229, 255, 0.09)" : "#161b26";
      ctx.fill();
      ctx.strokeStyle = idx === 0 ? "rgba(0, 229, 255, 0.55)" : "rgba(255,255,255,0.12)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#98a4b8";
      ctx.font = `600 24px ${SANS}`;
      ctx.textAlign = "center";
      ctx.fillText(m.label, bx + boxW / 2, kpiY + 54);

      ctx.fillStyle = m.accent;
      ctx.font = `800 52px ${MONO}`;
      ctx.fillText(m.val, bx + boxW / 2, kpiY + 128);
    });
    ctx.textAlign = "left";

    // Round telemetry bars
    const chartY = 796;
    roundRect(ctx, 72, chartY, W - 144, 412, 26);
    ctx.fillStyle = "#121620";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.1)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = `700 28px ${SANS}`;
    ctx.fillText("라운드별 반응속도 (1ms 정밀 측정)", 108, chartY + 54);

    ctx.fillStyle = "#98a4b8";
    ctx.font = `500 22px ${MONO}`;
    ctx.textAlign = "right";
    ctx.fillText("F1 AVG ~200ms", W - 108, chartY + 54);
    ctx.textAlign = "left";

    const maxBarMs = Math.max(420, ...summary.rounds) * 1.05;
    const barAreaX = 185;
    const barAreaW = W - 144 - 275;

    // 200ms benchmark dashed line
    const f1X = barAreaX + Math.min(1, 200 / maxBarMs) * barAreaW;
    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = "rgba(255, 176, 32, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(f1X, chartY + 76);
    ctx.lineTo(f1X, chartY + 372);
    ctx.stroke();
    ctx.restore();

    summary.rounds.forEach((ms, i) => {
      const ry = chartY + 98 + i * 56;
      const isBest = ms === summary.bestSingleMs;

      ctx.fillStyle = isBest ? "#ffb020" : "#98a4b8";
      ctx.font = `700 24px ${MONO}`;
      ctx.fillText(`R${i + 1}`, 108, ry + 26);

      // Track
      roundRect(ctx, barAreaX, ry + 4, barAreaW, 28, 14);
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fill();

      // Fill bar
      const fillW = Math.max(28, (ms / maxBarMs) * barAreaW);
      roundRect(ctx, barAreaX, ry + 4, fillW, 28, 14);
      const barGrad = ctx.createLinearGradient(barAreaX, 0, barAreaX + fillW, 0);
      if (isBest) {
        barGrad.addColorStop(0, "#ffd54f");
        barGrad.addColorStop(1, "#ff9100");
      } else {
        barGrad.addColorStop(0, "#00e5ff");
        barGrad.addColorStop(1, "#00e676");
      }
      ctx.fillStyle = barGrad;
      ctx.fill();

      ctx.fillStyle = isBest ? "#ffd54f" : "#ffffff";
      ctx.font = `700 24px ${MONO}`;
      ctx.textAlign = "right";
      ctx.fillText(`${ms} ms`, W - 108, ry + 26);
      ctx.textAlign = "left";
    });

    // Footer
    ctx.fillStyle = "#7b879b";
    ctx.font = `600 24px ${MONO}`;
    ctx.fillText("memezip.me · F1 신호등 출발 챌린지", 72, 1284);

    ctx.fillStyle = "#98a4b8";
    ctx.textAlign = "right";
    ctx.fillText(`PERSONAL BEST AVG: ${summary.personalBestAvg} ms`, W - 72, 1284);
    ctx.textAlign = "left";

    return canvas;
  }

  window.ReactionCard = {
    drawPreview(previewCanvas, summary) {
      const offscreen = document.createElement("canvas");
      renderScorecard(offscreen, summary);
      const pctx = previewCanvas.getContext("2d");
      pctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      pctx.drawImage(offscreen, 0, 0, previewCanvas.width, previewCanvas.height);
      return offscreen;
    },
    downloadPng(summary) {
      const offscreen = document.createElement("canvas");
      renderScorecard(offscreen, summary);

      const triggerDownload = (url, revokeAfter) => {
        const a = document.createElement("a");
        a.href = url;
        a.download = `f1-reaction-${summary.avgMs}ms.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        if (revokeAfter) {
          setTimeout(() => URL.revokeObjectURL(url), 4000);
        }
      };

      if (offscreen.toBlob) {
        offscreen.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            triggerDownload(url, true);
          } else {
            triggerDownload(offscreen.toDataURL("image/png"), false);
          }
        }, "image/png");
      } else {
        triggerDownload(offscreen.toDataURL("image/png"), false);
      }
    }
  };
})();
