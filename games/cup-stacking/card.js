/* 1080x1350 Shareable PNG Record Certificate Generator (pure Canvas API) */
(function () {
  "use strict";

  const THEME_PALETTES = {
    kraft: { stripe: "#e86446", stripe2: "#f4b428", body: "#fff7ea", shade: "#e8dac5", stroke: "#2b211a", rim: "#e86446", accent: "#1b5e4f" },
    mint:  { stripe: "#16a085", stripe2: "#f4d03f", body: "#f4fffa", shade: "#ccebe0", stroke: "#143831", rim: "#16a085", accent: "#1b5e4f" },
    berry: { stripe: "#e04f8a", stripe2: "#ff9ec4", body: "#fff5f9", shade: "#f3d5e2", stroke: "#3b1c2a", rim: "#e04f8a", accent: "#9e2b5e" },
    soda:  { stripe: "#2563eb", stripe2: "#60a5fa", body: "#f3f8ff", shade: "#d4e3fa", stroke: "#162a4a", rim: "#2563eb", accent: "#1d4ed8" }
  };

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawPaperCup(ctx, cx, bottomY, w, h, palette) {
    const topW = w * 0.72;
    const rimH = Math.max(7, h * 0.14);
    const topY = bottomY - h;

    ctx.save();
    // Subtle drop shadow
    ctx.fillStyle = "rgba(18, 45, 38, 0.18)";
    ctx.beginPath();
    ctx.ellipse(cx, bottomY + 3, w * 0.48, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cup body (inverted speed-stacking paper cup)
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, bottomY);
    ctx.lineTo(cx - topW / 2, topY);
    ctx.lineTo(cx + topW / 2, topY);
    ctx.lineTo(cx + w / 2, bottomY);
    ctx.closePath();

    const grad = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.32, palette.body);
    grad.addColorStop(0.75, palette.shade);
    grad.addColorStop(1, palette.body);
    ctx.fillStyle = grad;
    ctx.fill();

    // Clip decorative stripes inside cup
    ctx.save();
    ctx.clip();
    ctx.fillStyle = palette.stripe;
    ctx.fillRect(cx - w, bottomY - h * 0.46, w * 2, h * 0.11);
    ctx.fillStyle = palette.stripe2;
    ctx.fillRect(cx - w, bottomY - h * 0.31, w * 2, h * 0.06);
    ctx.restore();

    ctx.strokeStyle = palette.stroke;
    ctx.lineWidth = 3.5;
    ctx.lineJoin = "round";
    ctx.stroke();

    // Rolled bottom lip (speed stacking cup mouth)
    roundRectPath(ctx, cx - w / 2 - 4, bottomY - rimH, w + 8, rimH, rimH / 2);
    ctx.fillStyle = palette.rim;
    ctx.fill();
    ctx.strokeStyle = palette.stroke;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Top inner hole shadow (base recess)
    ctx.fillStyle = "rgba(40, 30, 20, 0.14)";
    ctx.beginPath();
    ctx.ellipse(cx, topY + 2, topW * 0.35, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawMiniPyramid(ctx, centerX, baseY, rows, cupW, cupH, gapX, palette) {
    for (let r = 0; r < rows; r++) {
      const count = rows - r;
      const rowY = baseY - r * (cupH - 5);
      const totalW = (count - 1) * gapX;
      for (let i = 0; i < count; i++) {
        const cx = centerX - totalW / 2 + i * gapX;
        drawPaperCup(ctx, cx, rowY, cupW, cupH, palette);
      }
    }
  }

  function generateRecordCardBlob(payload) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const palette = THEME_PALETTES[payload.theme] || THEME_PALETTES.kraft;
    const fontFamily = "'Noto Sans CJK KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

    // Outer cream certificate background
    ctx.fillStyle = "#f4efe2";
    ctx.fillRect(0, 0, W, H);

    // Soft dot paper texture
    ctx.fillStyle = "rgba(27, 94, 79, 0.055)";
    for (let y = 30; y < H; y += 36) {
      for (let x = 30; x < W; x += 36) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Outer emerald frame
    roundRectPath(ctx, 42, 42, W - 84, H - 84, 34);
    ctx.fillStyle = "#fffdf7";
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#1b5e4f";
    ctx.stroke();

    // Inner dashed gold frame
    ctx.save();
    roundRectPath(ctx, 68, 68, W - 136, H - 136, 22);
    ctx.setLineDash([14, 10]);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#d9a441";
    ctx.stroke();
    ctx.restore();

    // Top banner strip
    roundRectPath(ctx, 106, 110, W - 212, 74, 37);
    ctx.fillStyle = "#1b5e4f";
    ctx.fill();
    ctx.fillStyle = "#fff7e2";
    ctx.font = `700 28px ${fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("MEMEZIP.ME  ·  스피드 스태킹 공식 기록증", W / 2, 148);

    // Main title
    ctx.fillStyle = "#18362f";
    ctx.font = `900 58px ${fontFamily}`;
    ctx.fillText("종이컵 쌓기 스피드 스태킹", W / 2, 248);

    // Mode pill
    roundRectPath(ctx, W / 2 - 170, 294, 340, 48, 24);
    ctx.fillStyle = "#ebe3d0";
    ctx.fill();
    ctx.fillStyle = "#1b5e4f";
    ctx.font = `800 24px ${fontFamily}`;
    ctx.fillText(`종목 · ${payload.modeLabel}`, W / 2, 319);

    // Emerald mat hero illustration box
    roundRectPath(ctx, 104, 372, W - 208, 250, 26);
    const matGrad = ctx.createLinearGradient(0, 372, 0, 622);
    matGrad.addColorStop(0, "#1f6e5c");
    matGrad.addColorStop(1, "#164e42");
    ctx.fillStyle = matGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#103b32";
    ctx.stroke();

    // Subtle mat line
    ctx.strokeStyle = "rgba(255, 247, 226, 0.22)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(140, 588);
    ctx.lineTo(W - 140, 588);
    ctx.stroke();

    // Draw pyramids matching mode
    if (payload.mode === "333") {
      drawMiniPyramid(ctx, 295, 582, 2, 66, 70, 74, palette);
      drawMiniPyramid(ctx, 540, 582, 2, 66, 70, 74, palette);
      drawMiniPyramid(ctx, 785, 582, 2, 66, 70, 74, palette);
    } else {
      drawMiniPyramid(ctx, 265, 582, 2, 58, 62, 65, palette);
      drawMiniPyramid(ctx, 540, 582, 3, 56, 60, 63, palette);
      drawMiniPyramid(ctx, 815, 582, 2, 58, 62, 65, palette);
    }

    // Time readout card
    roundRectPath(ctx, 104, 654, W - 208, 210, 28);
    ctx.fillStyle = "#132924";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#2b594d";
    ctx.stroke();

    ctx.fillStyle = "#a3d9c6";
    ctx.font = `700 24px ${fontFamily}`;
    ctx.fillText("최종 기록 (페널티 포함)", W / 2, 704);

    ctx.fillStyle = "#ffcf5c";
    ctx.font = `900 102px 'Courier New', monospace, ${fontFamily}`;
    ctx.fillText(`${payload.finalSec.toFixed(3)}s`, W / 2, 786);

    ctx.fillStyle = "#d9eee5";
    ctx.font = `600 22px ${fontFamily}`;
    ctx.fillText(
      `순수 ${payload.rawSec.toFixed(3)}s  +  페널티 ${payload.penaltySec.toFixed(2)}s`,
      W / 2,
      836
    );

    // New best ribbon if applicable
    if (payload.isNewBest) {
      ctx.save();
      roundRectPath(ctx, W - 310, 632, 198, 48, 24);
      ctx.fillStyle = "#e85d3f";
      ctx.fill();
      ctx.strokeStyle = "#fffdf7";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = "#fffdf7";
      ctx.font = `900 22px ${fontFamily}`;
      ctx.fillText("★ 신기록!", W - 211, 657);
      ctx.restore();
    }

    // Rank & meme title row
    roundRectPath(ctx, 104, 898, W - 208, 154, 24);
    ctx.fillStyle = "#f5ede0";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#e0d5be";
    ctx.stroke();

    // Rank badge circle
    ctx.beginPath();
    ctx.arc(204, 975, 58, 0, Math.PI * 2);
    ctx.fillStyle = payload.rankColor || "#1b5e4f";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#fffdf7";
    ctx.stroke();
    ctx.fillStyle = "#fffdf7";
    ctx.font = `900 50px ${fontFamily}`;
    ctx.fillText(payload.rank, 204, 978);

    ctx.textAlign = "left";
    ctx.fillStyle = "#18362f";
    ctx.font = `900 42px ${fontFamily}`;
    ctx.fillText(payload.rankTitle, 290, 956);

    ctx.fillStyle = "#52635c";
    ctx.font = `600 24px ${fontFamily}`;
    ctx.fillText(payload.rankComment, 290, 1004);

    // 3 Stat boxes
    ctx.textAlign = "center";
    const stats = [
      { label: "초당 속도", value: `${payload.cps.toFixed(1)}회/s` },
      { label: "실수 횟수", value: `${payload.mistakes}회` },
      { label: "개인 최고", value: `${payload.bestSec.toFixed(3)}s` }
    ];
    const boxW = 266;
    const gap = 24;
    const startX = (W - (boxW * 3 + gap * 2)) / 2;
    stats.forEach((st, idx) => {
      const bx = startX + idx * (boxW + gap);
      roundRectPath(ctx, bx, 1082, boxW, 112, 20);
      ctx.fillStyle = "#fffdf7";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#d9cdb5";
      ctx.stroke();

      ctx.fillStyle = "#6c7a74";
      ctx.font = `700 22px ${fontFamily}`;
      ctx.fillText(st.label, bx + boxW / 2, 1118);
      ctx.fillStyle = "#18362f";
      ctx.font = `900 34px ${fontFamily}`;
      ctx.fillText(st.value, bx + boxW / 2, 1164);
    });

    // Red official-style seal stamp (bottom-right)
    ctx.save();
    ctx.translate(W - 196, 982);
    ctx.rotate(-0.18);
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(214, 65, 51, 0.82)";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 47, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(214, 65, 51, 0.72)";
    ctx.stroke();
    ctx.fillStyle = "rgba(214, 65, 51, 0.88)";
    ctx.font = `900 21px ${fontFamily}`;
    ctx.fillText("기록인증", 0, -9);
    ctx.font = `700 17px ${fontFamily}`;
    ctx.fillText(payload.isNewBest ? "신기록" : "완주필", 0, 18);
    ctx.restore();

    // Footer date & URL
    ctx.fillStyle = "#6b7670";
    ctx.font = `600 22px ${fontFamily}`;
    ctx.textAlign = "left";
    ctx.fillText(`측정일시  ${payload.dateText}`, 108, 1244);

    ctx.textAlign = "right";
    ctx.fillStyle = "#1b5e4f";
    ctx.font = `800 24px ${fontFamily}`;
    ctx.fillText("memezip.me/cup-stacking", W - 108, 1244);

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/png");
    });
  }

  window.CupRecordCard = {
    generateRecordCardBlob
  };
})();
