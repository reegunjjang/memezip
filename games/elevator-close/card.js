(function (global) {
  "use strict";

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = text.split(" ");
    const lines = [];
    let current = "";
    for (let i = 0; i < words.length; i++) {
      const test = current ? current + " " + words[i] : words[i];
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = words[i];
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function renderCardCanvas(data) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const fontStack = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
    const monoStack = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';

    // Metallic dark background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#151a24");
    bg.addColorStop(0.5, "#1f2736");
    bg.addColorStop(1, "#0e121a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle brushed steel horizontal lines
    ctx.fillStyle = "rgba(255,255,255,0.025)";
    for (let y = 0; y < H; y += 12) {
      ctx.fillRect(0, y, W, 3);
    }

    // Outer metallic frame
    ctx.strokeStyle = "#4b5568";
    ctx.lineWidth = 8;
    roundRect(ctx, 36, 36, W - 72, H - 72, 34);
    ctx.stroke();

    // Header LED bar
    ctx.fillStyle = "#090c12";
    roundRect(ctx, 76, 78, W - 152, 92, 20);
    ctx.fill();
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#ff9f1c";
    ctx.font = `800 32px ${fontStack}`;
    ctx.textAlign = "left";
    ctx.fillText("K-성급함 테스트 · 엘리베이터 닫힘 연타", 112, 136);

    // Mode pill on right of LED
    ctx.fillStyle = "rgba(255, 107, 43, 0.2)";
    roundRect(ctx, W - 290, 98, 180, 52, 26);
    ctx.fill();
    ctx.strokeStyle = "#ff7a33";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#fdba74";
    ctx.font = `800 24px ${fontStack}`;
    ctx.textAlign = "center";
    ctx.fillText(`${data.duration}초 모드`, W - 200, 133);

    // Mini Elevator Door Illustration
    const doorBoxX = 110;
    const doorBoxY = 205;
    const doorBoxW = W - 220;
    const doorBoxH = 260;

    ctx.fillStyle = "#101620";
    roundRect(ctx, doorBoxX, doorBoxY, doorBoxW, doorBoxH, 24);
    ctx.fill();
    ctx.strokeStyle = "#3c4659";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Left & Right metallic doors
    const dg1 = ctx.createLinearGradient(doorBoxX, 0, doorBoxX + doorBoxW / 2, 0);
    dg1.addColorStop(0, "#4c566a");
    dg1.addColorStop(0.55, "#78859b");
    dg1.addColorStop(1, "#3f4859");
    ctx.fillStyle = dg1;
    roundRect(ctx, doorBoxX + 18, doorBoxY + 18, doorBoxW / 2 - 26, doorBoxH - 36, 12);
    ctx.fill();

    const dg2 = ctx.createLinearGradient(doorBoxX + doorBoxW / 2, 0, doorBoxX + doorBoxW, 0);
    dg2.addColorStop(0, "#3f4859");
    dg2.addColorStop(0.45, "#78859b");
    dg2.addColorStop(1, "#4c566a");
    ctx.fillStyle = dg2;
    roundRect(ctx, doorBoxX + doorBoxW / 2 + 8, doorBoxY + 18, doorBoxW / 2 - 26, doorBoxH - 36, 12);
    ctx.fill();

    // Glowing ▶◀ close symbol badge in center of doors
    ctx.fillStyle = "#1c1310";
    ctx.beginPath();
    ctx.arc(W / 2, doorBoxY + doorBoxH / 2, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ff6b2b";
    ctx.lineWidth = 7;
    ctx.stroke();

    ctx.fillStyle = "#ff944d";
    ctx.font = `900 54px ${fontStack}`;
    ctx.textAlign = "center";
    ctx.fillText("▶◀", W / 2, doorBoxY + doorBoxH / 2 + 19);

    // Rank Section
    ctx.font = `400 84px ${fontStack}`;
    ctx.fillText(data.rankEmoji || "👑", W / 2, 570);

    ctx.fillStyle = "#fde68a";
    ctx.font = `900 56px ${fontStack}`;
    ctx.fillText(data.rankTitle, W / 2, 650);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = `600 28px ${fontStack}`;
    const commentLines = wrapLines(ctx, data.rankComment, W - 180);
    commentLines.slice(0, 2).forEach((line, idx) => {
      ctx.fillText(line, W / 2, 706 + idx * 40);
    });

    // 4 Stat Cards (2x2 grid)
    const stats = [
      { label: "평균 연타 속도", val: `${data.avgCps.toFixed(1)} CPS`, color: "#4ade80" },
      { label: "순간 최고 속도", val: `${data.peakCps.toFixed(1)} CPS`, color: "#fbbf24" },
      { label: "총 연타 / 최종 점수", val: `${data.hits}회 · ${data.score}점`, color: "#fb923c" },
      { label: "K-엘리베이터 매너", val: `${data.manner}점`, color: "#38bdf8" }
    ];

    const cardW = 438;
    const cardH = 165;
    const startX = 88;
    const startY = 795;
    const gap = 28;

    stats.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = startX + col * (cardW + gap);
      const y = startY + row * (cardH + gap);

      ctx.fillStyle = "#0b0f17";
      roundRect(ctx, x, y, cardW, cardH, 22);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#94a3b8";
      ctx.font = `700 25px ${fontStack}`;
      ctx.textAlign = "left";
      ctx.fillText(st.label, x + 28, y + 54);

      ctx.fillStyle = st.color;
      ctx.font = `900 44px ${monoStack}`;
      ctx.fillText(st.val, x + 28, y + 122);
    });

    // Detail summary bar
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    roundRect(ctx, 88, 1170, W - 176, 62, 16);
    ctx.fill();
    ctx.fillStyle = "#e2e8f0";
    ctx.font = `700 26px ${fontStack}`;
    ctx.textAlign = "center";
    ctx.fillText(
      `닫은 문 ${data.closedDoors}회  ·  태워준 사람 ${data.rescued}명  ·  문전박대 ${data.failed}명`,
      W / 2,
      1211
    );

    // Footer watermark
    ctx.fillStyle = "#64748b";
    ctx.font = `700 22px ${fontStack}`;
    ctx.fillText("한국인 엘리베이터 닫힘 버튼 연타  |  memezip.me", W / 2, 1280);

    return canvas;
  }

  function downloadResultCard(data) {
    return new Promise((resolve) => {
      const canvas = renderCardCanvas(data);
      const filename = `elevator-close-${data.duration}s-${Date.now()}.png`;
      canvas.toBlob((blob) => {
        if (!blob) {
          resolve({ ok: false, filename, width: canvas.width, height: canvas.height, size: 0 });
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        resolve({ ok: true, filename, width: canvas.width, height: canvas.height, size: blob.size });
      }, "image/png");
    });
  }

  global.ElevatorCard = { renderCardCanvas, downloadResultCard };
})(window);
