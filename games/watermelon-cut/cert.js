// 1080x1350 Shareable PNG Certificate Generator: 수박 칼각 장인 인증서
(function () {
  const FONT_STACK = '"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", "Noto Sans KR", sans-serif';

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

  function formatDateKR(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}.${m}.${d}`;
  }

  function makeSerial(summary) {
    const seed = Math.round(summary.avgError * 1000) + summary.perfectCount * 97 + summary.maxCombo * 31 + Date.now() % 9999;
    const code = (Math.abs(seed * 2654435761) >>> 0).toString(36).toUpperCase().padStart(6, "0").slice(0, 6);
    return `WM-${new Date().getFullYear()}-${code}`;
  }

  function drawWatermelonBadge(ctx, cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    // Green outer rind half
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI, false);
    ctx.closePath();
    ctx.fillStyle = "#166534";
    ctx.fill();
    // White pith
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.86, 0, Math.PI, false);
    ctx.closePath();
    ctx.fillStyle = "#f9f7ea";
    ctx.fill();
    // Coral flesh
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.74, 0, Math.PI, false);
    ctx.closePath();
    ctx.fillStyle = "#ff4b5c";
    ctx.fill();
    // Seeds
    ctx.fillStyle = "#241919";
    [-0.4, -0.15, 0.15, 0.4].forEach((a, i) => {
      const sx = a * r * 0.9;
      const sy = r * (i === 1 || i === 2 ? 0.44 : 0.28);
      ctx.beginPath();
      ctx.ellipse(sx, sy, r * 0.055, r * 0.085, a * 0.7, 0, Math.PI * 2);
      ctx.fill();
    });
    // Vertical shine cut line
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.16);
    ctx.lineTo(0, r * 0.92);
    ctx.stroke();
    ctx.restore();
  }

  function drawOfficialStamp(ctx, cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.14);
    ctx.globalAlpha = 0.88;

    ctx.strokeStyle = "#d62828";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r - 11, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#d62828";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `900 ${Math.round(r * 0.34)}px ${FONT_STACK}`;
    ctx.fillText("칼각 인증", 0, -r * 0.2);
    ctx.font = `800 ${Math.round(r * 0.22)}px ${FONT_STACK}`;
    ctx.fillText("밈집 과일검정원", 0, r * 0.2);
    ctx.font = `800 ${Math.round(r * 0.17)}px ${FONT_STACK}`;
    ctx.fillText("★ OFFICIAL ★", 0, r * 0.5);

    ctx.restore();
  }

  function generateCertificateCanvas(summary) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // 1. Background warm cream gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#eef9f0");
    bg.addColorStop(0.5, "#fffef6");
    bg.addColorStop(1, "#fff2d8");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle watermelon diagonal stripes on corners
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = "#166534";
    for (let i = -H; i < W + H; i += 64) {
      ctx.fillRect(i, 0, 22, H);
    }
    ctx.restore();

    // 2. Outer certificate paper frame
    roundRect(ctx, 48, 48, W - 96, H - 96, 36);
    ctx.fillStyle = "#fffdf6";
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#14532d";
    ctx.stroke();

    // Inner gold decorative border
    roundRect(ctx, 74, 74, W - 148, H - 148, 24);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#d4a017";
    ctx.stroke();

    // Corner dots
    const corners = [
      [104, 104],
      [W - 104, 104],
      [104, H - 104],
      [W - 104, H - 104],
    ];
    corners.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#d4a017";
      ctx.fill();
    });

    // 3. Header emblem & titles
    drawWatermelonBadge(ctx, W / 2, 162, 58);

    ctx.textAlign = "center";
    ctx.fillStyle = "#166534";
    ctx.font = `800 24px ${FONT_STACK}`;
    ctx.fillText("밈집 과일검정원 · 제 5회 여름 정밀절단 평가", W / 2, 266);

    ctx.fillStyle = "#18281d";
    ctx.font = `900 58px ${FONT_STACK}`;
    ctx.fillText("수박 칼각 장인 인증서", W / 2, 340);

    // Decorative divider line
    ctx.strokeStyle = "#d4a017";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(220, 376);
    ctx.lineTo(W - 220, 376);
    ctx.stroke();

    // 4. Grade Medal + Rank Title
    const medalX = W / 2;
    const medalY = 486;
    const medalR = 78;

    const tierColors = {
      "S+": ["#fff2a6", "#ffae00", "#ff595e", "#7c2d12"],
      S: ["#ffe882", "#f5a600", "#e38b00", "#7c4700"],
      A: ["#a7f3d0", "#10b981", "#059669", "#065f46"],
      B: ["#bfdbfe", "#3b82f6", "#2563eb", "#1e3a8a"],
      C: ["#e5e7eb", "#9ca3af", "#6b7280", "#374151"],
      D: ["#fde2e4", "#f87171", "#dc2626", "#7f1d1d"],
    };
    const tc = tierColors[summary.grade] || tierColors.B;

    const mg = ctx.createRadialGradient(medalX - 24, medalY - 24, 12, medalX, medalY, medalR);
    mg.addColorStop(0, tc[0]);
    mg.addColorStop(0.65, tc[1]);
    mg.addColorStop(1, tc[2]);
    ctx.beginPath();
    ctx.arc(medalX, medalY, medalR, 0, Math.PI * 2);
    ctx.fillStyle = mg;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = tc[3];
    ctx.stroke();

    ctx.fillStyle = tc[3];
    ctx.textBaseline = "middle";
    ctx.font = `900 ${summary.grade.length > 1 ? 60 : 72}px ${FONT_STACK}`;
    ctx.fillText(summary.grade, medalX, medalY + 3);
    ctx.textBaseline = "alphabetic";

    ctx.fillStyle = "#d9263a";
    ctx.font = `900 44px ${FONT_STACK}`;
    ctx.fillText(summary.rankName || summary.name || "수박 칼각 도전자", W / 2, 622);

    ctx.fillStyle = "#4b5f50";
    ctx.font = `700 25px ${FONT_STACK}`;
    ctx.fillText(`“${summary.rankDesc || summary.desc || "다음 도전에서 정중앙을 노려보세요!"}”`, W / 2, 664);

    // 5. Stats 2x2 Grid
    const gridX = 112;
    const gridY = 702;
    const cardW = 414;
    const cardH = 122;
    const gap = 28;

    const cards = [
      { label: "평균 오차율", value: `${summary.avgError.toFixed(2)}%`, accent: true },
      { label: "최고 한 방 컷", value: summary.bestCutLabel, accent: false },
      { label: "퍼펙트 (≤0.8%)", value: `${summary.perfectCount} / ${summary.totalRounds}회`, accent: false },
      { label: "최대 칼각 콤보", value: `${summary.maxCombo}연속`, accent: false },
    ];

    cards.forEach((c, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = gridX + col * (cardW + gap);
      const y = gridY + row * (cardH + 20);
      roundRect(ctx, x, y, cardW, cardH, 20);
      ctx.fillStyle = c.accent ? "#fff2f3" : "#f4faf5";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = c.accent ? "rgba(217,38,58,0.38)" : "rgba(20,83,45,0.2)";
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#526658";
      ctx.font = `700 21px ${FONT_STACK}`;
      ctx.fillText(c.label, x + 26, y + 44);

      ctx.fillStyle = c.accent ? "#d9263a" : "#14351f";
      ctx.font = `900 36px ${FONT_STACK}`;
      ctx.fillText(c.value, x + 26, y + 92);
    });

    // 6. 7-Fruit Cut Ratio Strip
    const stripX = 112;
    const stripY = 964;
    const stripW = W - 224;
    const stripH = 166;
    roundRect(ctx, stripX, stripY, stripW, stripH, 20);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "rgba(20,83,45,0.16)";
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#166534";
    ctx.font = `800 20px ${FONT_STACK}`;
    ctx.fillText("7과일 50:50 절단 기록", stripX + 24, stripY + 34);

    ctx.textAlign = "right";
    ctx.fillStyle = "#4b5f50";
    ctx.font = `800 20px ${FONT_STACK}`;
    ctx.fillText(`칼각 지수 ${summary.accuracy.toFixed(1)}점`, stripX + stripW - 24, stripY + 34);

    const n = summary.results.length;
    const barAreaX = stripX + 24;
    const barAreaW = stripW - 48;
    const slotW = barAreaW / Math.max(1, n);

    summary.results.forEach((r, i) => {
      const cx = barAreaX + slotW * i + slotW / 2;
      const bw = slotW - 14;
      const bx = cx - bw / 2;
      const by = stripY + 48;
      const bh = 56;

      // Mini fruit split card
      roundRect(ctx, bx, by, bw, bh, 12);
      ctx.fillStyle = r.missed ? "#fee2e2" : "#f5f5f4";
      ctx.fill();

      if (!r.missed) {
        const leftPct = Math.max(0.05, Math.min(0.95, r.leftPct / 100));
        const fillColor = r.type === "melon" ? "#7cc463" : r.type === "chamoe" ? "#f5c41f" : "#ff4b5c";
        ctx.save();
        roundRect(ctx, bx, by, bw, bh, 12);
        ctx.clip();
        ctx.fillStyle = fillColor;
        ctx.fillRect(bx, by, bw * leftPct, bh);
        ctx.fillStyle = r.type === "chamoe" ? "#fde68a" : r.type === "melon" ? "#b7e49e" : "#ff8591";
        ctx.fillRect(bx + bw * leftPct, by, bw * (1 - leftPct), bh);
        ctx.restore();

        // Exact 50% line
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, by + 3);
        ctx.lineTo(cx, by + bh - 3);
        ctx.stroke();

        // Actual cut tick
        const cutX = bx + bw * leftPct;
        ctx.strokeStyle = "#18281d";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cutX, by + 6);
        ctx.lineTo(cutX, by + bh - 6);
        ctx.stroke();
      } else {
        ctx.textAlign = "center";
        ctx.fillStyle = "#b91c1c";
        ctx.font = `900 16px ${FONT_STACK}`;
        ctx.fillText("허탕", cx, by + 40);
      }

      ctx.textAlign = "center";
      ctx.fillStyle = "#223426";
      ctx.font = `800 16px ${FONT_STACK}`;
      ctx.fillText(r.label, cx, by + bh + 22);

      ctx.fillStyle = r.error <= 0.8 ? "#b77b00" : r.error <= 3.5 ? "#166534" : "#b91c1c";
      ctx.font = `900 15px ${FONT_STACK}`;
      ctx.fillText(r.missed ? "MISS" : `±${r.error.toFixed(1)}%`, cx, by + bh + 41);
    });

    // 7. Official stamp & Footer (cleanly inside inner gold border!)
    drawOfficialStamp(ctx, W - 222, 1196, 56);

    ctx.textAlign = "left";
    ctx.fillStyle = "#1b2a1f";
    ctx.font = `800 21px ${FONT_STACK}`;
    ctx.fillText(`발급일: ${formatDateKR(new Date())}`, 128, 1178);

    ctx.fillStyle = "#526658";
    ctx.font = `700 18px ${FONT_STACK}`;
    ctx.fillText(`인증 번호: ${makeSerial(summary)}`, 128, 1207);

    ctx.fillStyle = "#166534";
    ctx.font = `800 18px ${FONT_STACK}`;
    ctx.fillText("memezip.me · 수박 칼로 50:50 딱 쪼개기", 128, 1236);

    return canvas;
  }

  function downloadCertificatePNG(summary, filename) {
    const canvas = generateCertificateCanvas(summary);
    const outName = filename || "watermelon-cut-cert.png";
    return new Promise((resolve) => {
      const finish = (blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = outName;
          a.style.display = "none";
          document.body.appendChild(a);
          a.click();
          setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          }, 1000);
          resolve({ ok: true, method: "blob", size: blob.size, width: canvas.width, height: canvas.height });
        } else {
          const dataUrl = canvas.toDataURL("image/png");
          const a = document.createElement("a");
          a.href = dataUrl;
          a.download = outName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          resolve({ ok: true, method: "dataUrl", size: dataUrl.length, width: canvas.width, height: canvas.height });
        }
      };
      if (canvas.toBlob) {
        canvas.toBlob(finish, "image/png");
      } else {
        finish(null);
      }
    });
  }

  window.CertGenerator = {
    generateCertificateCanvas,
    downloadCertificatePNG,
  };
})();
