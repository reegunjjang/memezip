(function () {
  "use strict";

  const WIDTH = 1080;
  const HEIGHT = 1350;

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

  function renderCertificateCanvas(payload) {
    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext("2d");

    // 1. Background denim border
    const bgGrad = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    bgGrad.addColorStop(0, "#15253a");
    bgGrad.addColorStop(0.5, "#1e3554");
    bgGrad.addColorStop(1, "#0f1c2e");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle diagonal weave
    ctx.strokeStyle = "rgba(255,255,255,0.035)";
    ctx.lineWidth = 2;
    for (let i = -HEIGHT; i < WIDTH + HEIGHT; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + HEIGHT, HEIGHT);
      ctx.stroke();
    }

    // 2. Cream certificate parchment
    roundRect(ctx, 56, 56, WIDTH - 112, HEIGHT - 112, 36);
    const paperGrad = ctx.createLinearGradient(0, 56, 0, HEIGHT - 56);
    paperGrad.addColorStop(0, "#fffef9");
    paperGrad.addColorStop(1, "#f6efde");
    ctx.fillStyle = paperGrad;
    ctx.fill();

    // Outer & inner ornamental frames
    roundRect(ctx, 74, 74, WIDTH - 148, HEIGHT - 148, 28);
    ctx.strokeStyle = "#d4a13e";
    ctx.lineWidth = 6;
    ctx.stroke();

    roundRect(ctx, 90, 90, WIDTH - 180, HEIGHT - 180, 22);
    ctx.strokeStyle = "#1d3557";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([12, 8]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Corner rivets
    const corners = [
      [114, 114], [WIDTH - 114, 114],
      [114, HEIGHT - 114], [WIDTH - 114, HEIGHT - 114]
    ];
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#d4a13e";
      ctx.fill();
      ctx.strokeStyle = "#7c5712";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    const fontFamily = '"Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';

    // Top badge (auto-sized so text never overflows)
    const badgeText = payload.clearedAll ? "OFFICIAL MASTER CERTIFICATE" : "CHALLENGE RECORD CARD";
    ctx.font = `900 22px ${fontFamily}`;
    const badgeW = Math.max(360, ctx.measureText(badgeText).width + 76);
    roundRect(ctx, WIDTH / 2 - badgeW / 2, 128, badgeW, 54, 27);
    ctx.fillStyle = payload.clearedAll ? "#059669" : "#475569";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(badgeText, WIDTH / 2, 155);

    // Main Title
    ctx.fillStyle = "#0f172a";
    ctx.font = `900 58px ${fontFamily}`;
    ctx.fillText("이어폰 줄풀기", WIDTH / 2, 250);
    ctx.fillStyle = "#0369a1";
    ctx.font = `900 54px ${fontFamily}`;
    ctx.fillText("마스터 인증서", WIDTH / 2, 318);

    // Illustration: clean untangled earphone loop
    ctx.save();
    ctx.translate(WIDTH / 2, 468);
    // Soft halo
    ctx.beginPath();
    ctx.arc(0, 0, 112, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(16, 185, 129, 0.11)";
    ctx.fill();
    ctx.strokeStyle = "rgba(16, 185, 129, 0.35)";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Smooth untangled green cord
    ctx.beginPath();
    ctx.moveTo(-150, -32);
    ctx.bezierCurveTo(-90, -108, -28, 86, 0, 0);
    ctx.bezierCurveTo(28, -86, 90, 108, 150, -10);
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-150, 40);
    ctx.bezierCurveTo(-90, 96, -30, 56, 0, 0);
    ctx.strokeStyle = "#059669";
    ctx.lineWidth = 12;
    ctx.lineCap = "round";
    ctx.stroke();

    // L earbud
    ctx.beginPath();
    ctx.arc(-150, -32, 26, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "#0284c7";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = "#0369a1";
    ctx.font = `900 22px ${fontFamily}`;
    ctx.fillText("L", -150, -31);

    // R earbud
    ctx.beginPath();
    ctx.arc(-150, 40, 26, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "#e11d48";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = "#be123c";
    ctx.fillText("R", -150, 41);

    // Y-splitter
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fillStyle = "#fef3c7";
    ctx.fill();
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = "#92400e";
    ctx.font = `900 18px ${fontFamily}`;
    ctx.fillText("Y", 0, 1);

    // 3.5mm Plug
    roundRect(ctx, 134, -26, 44, 30, 9);
    ctx.fillStyle = "#334155";
    ctx.fill();
    roundRect(ctx, 178, -19, 28, 16, 4);
    ctx.fillStyle = "#f59e0b";
    ctx.fill();
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(190, -19, 4, 16);
    ctx.restore();

    // Rank medallion
    ctx.beginPath();
    ctx.arc(WIDTH / 2, 650, 62, 0, Math.PI * 2);
    const rankGrad = ctx.createLinearGradient(WIDTH / 2 - 50, 600, WIDTH / 2 + 50, 700);
    if (payload.clearedAll) {
      rankGrad.addColorStop(0, "#fbbf24");
      rankGrad.addColorStop(1, "#d97706");
    } else {
      rankGrad.addColorStop(0, "#64748b");
      rankGrad.addColorStop(1, "#334155");
    }
    ctx.fillStyle = rankGrad;
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = `900 50px ${fontFamily}`;
    ctx.fillText(payload.rank, WIDTH / 2, 652);

    // Rank Title
    ctx.fillStyle = "#0f172a";
    ctx.font = `900 40px ${fontFamily}`;
    ctx.fillText(payload.rankTitle, WIDTH / 2, 756);

    ctx.fillStyle = "#475569";
    ctx.font = `600 25px ${fontFamily}`;
    ctx.fillText(
      payload.clearedAll
        ? "위 사람은 주머니 속 마법의 매듭을 교차 0개로 완벽 해체하였음을 증명합니다."
        : `위 사람은 ${payload.clearedRounds} / ${payload.totalRounds} 라운드를 해체하며 끈기를 증명하였습니다.`,
      WIDTH / 2,
      808
    );

    // Stats grid
    const stats = [
      { label: "총 점수", value: `${payload.score.toLocaleString()}점` },
      { label: "소요 시간", value: `${payload.totalTime.toFixed(1)}초` },
      { label: "총 이동 횟수", value: `${payload.totalMoves}회` },
      { label: "최대 콤보", value: `${payload.maxCombo}x` }
    ];

    const gridX = 128;
    const gridY = 868;
    const cardW = 396;
    const cardH = 112;
    const gap = 32;

    stats.forEach((st, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = gridX + col * (cardW + gap);
      const y = gridY + row * (cardH + 22);

      roundRect(ctx, x, y, cardW, cardH, 20);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#e2d5bc";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#64748b";
      ctx.font = `700 22px ${fontFamily}`;
      ctx.fillText(st.label, x + cardW / 2, y + 36);

      ctx.fillStyle = "#0f172a";
      ctx.font = `900 38px ${fontFamily}`;
      ctx.fillText(st.value, x + cardW / 2, y + 78);
    });

    // Stamp seal
    ctx.save();
    ctx.translate(822, 1188);
    ctx.rotate(-0.14);
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#dc2626";
    ctx.font = `900 22px ${fontFamily}`;
    ctx.fillText("줄풀기", 0, -14);
    ctx.fillText("인증완료", 0, 16);
    ctx.restore();

    // Footer metadata (clear of bottom-left corner rivet)
    ctx.textAlign = "left";
    ctx.fillStyle = "#334155";
    ctx.font = `700 22px ${fontFamily}`;
    const dateStr = payload.dateStr || new Date().toISOString().slice(0, 10);
    ctx.fillText(`발급일: ${dateStr}`, 144, 1140);
    ctx.fillText(`달성 라운드: ${payload.clearedRounds} / ${payload.totalRounds}`, 144, 1176);
    ctx.fillStyle = "#64748b";
    ctx.font = `600 18.5px ${fontFamily}`;
    ctx.fillText(`MEMEZIP.ME · 이어폰 줄 엉킴 30초 탈출 퍼즐 · NO.${payload.serial}`, 144, 1212);

    return canvas;
  }

  function downloadCertificate(payload) {
    const canvas = renderCertificateCanvas(payload);
    const filename = `earphone-untangle-certificate-${payload.rank}.png`;
    const dataUrl = canvas.toDataURL("image/png");

    try {
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (_err) {
      // Fallback handled by returning dataUrl
    }

    return {
      width: canvas.width,
      height: canvas.height,
      filename,
      dataUrlLength: dataUrl.length
    };
  }

  window.EarphoneCertificate = {
    WIDTH,
    HEIGHT,
    renderCertificateCanvas,
    downloadCertificate
  };
})();
