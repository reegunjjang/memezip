(() => {
  const CERT_W = 1080;
  const CERT_H = 1350;

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawWheelEmblem(ctx, cx, cy, radius) {
    ctx.save();
    ctx.translate(cx, cy);

    // Outer tire
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = "#1D242B";
    ctx.lineWidth = 14;
    ctx.stroke();

    // Inner enamel rim
    ctx.beginPath();
    ctx.arc(0, 0, radius - 12, 0, Math.PI * 2);
    ctx.strokeStyle = "#1F6E5C";
    ctx.lineWidth = 5;
    ctx.stroke();

    // Spokes
    ctx.strokeStyle = "#5B6773";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.lineTo(Math.cos(a) * (radius - 14), Math.sin(a) * (radius - 14));
      ctx.stroke();
    }

    // Center hub + wrench highlight
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fillStyle = "#D9531E";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#FAF8F3";
    ctx.fill();

    ctx.restore();
  }

  function drawStamp(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.12);

    ctx.strokeStyle = "#C53030";
    ctx.fillStyle = "rgba(197, 48, 48, 0.08)";
    ctx.lineWidth = 5;
    drawRoundedRect(ctx, -64, -64, 128, 128, 16);
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 2;
    drawRoundedRect(ctx, -54, -54, 108, 108, 10);
    ctx.stroke();

    ctx.fillStyle = "#C53030";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "800 28px 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif";
    ctx.fillText("동네", 0, -20);
    ctx.fillText("명의인", 0, 18);
    ctx.restore();
  }

  function renderCertificate(canvas, save, customName) {
    const ctx = canvas.getContext("2d");
    canvas.width = CERT_W;
    canvas.height = CERT_H;

    const data = window.BikeRepairData;
    const totalStars = data.getTotalStars(save);
    const clearedStages = data.getClearedCount(save);
    const rank = data.getRankTitle(save);
    const holderName = (customName || save.shopName || "동네 수리방 사장님").trim() || "동네 수리방 사장님";
    const now = new Date();
    const dateStr = `${now.getFullYear()}년 ${String(now.getMonth() + 1).padStart(2, "0")}월 ${String(now.getDate()).padStart(2, "0")}일`;

    // Paper backdrop
    ctx.fillStyle = "#F7F3E9";
    ctx.fillRect(0, 0, CERT_W, CERT_H);

    // Subtle dot workshop texture
    ctx.fillStyle = "rgba(29, 36, 43, 0.045)";
    for (let y = 36; y < CERT_H - 36; y += 28) {
      for (let x = 36; x < CERT_W - 36; x += 28) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    // Top awning stripe accent
    const stripeW = 54;
    for (let x = 56; x < CERT_W - 56; x += stripeW * 2) {
      ctx.fillStyle = "#1F6E5C";
      ctx.fillRect(x, 56, Math.min(stripeW, CERT_W - 56 - x), 22);
    }

    // Double classic frame
    ctx.strokeStyle = "#1F6E5C";
    ctx.lineWidth = 8;
    ctx.strokeRect(56, 56, CERT_W - 112, CERT_H - 112);

    ctx.strokeStyle = "#D9531E";
    ctx.lineWidth = 3;
    ctx.strokeRect(74, 74, CERT_W - 148, CERT_H - 148);

    // Emblem
    drawWheelEmblem(ctx, CERT_W / 2, 186, 62);

    // Header Title
    ctx.textAlign = "center";
    ctx.fillStyle = "#1F6E5C";
    ctx.font = "700 24px 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif";
    ctx.fillText("OFFICIAL NEIGHBORHOOD BIKE WORKSHOP", CERT_W / 2, 294);

    ctx.fillStyle = "#1D242B";
    ctx.font = "800 56px 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif";
    ctx.fillText("동네 자전거 명의 인증서", CERT_W / 2, 366);

    // Divider line
    ctx.strokeStyle = "rgba(29, 36, 43, 0.18)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(180, 408);
    ctx.lineTo(CERT_W - 180, 408);
    ctx.stroke();

    // Holder box
    ctx.fillStyle = "#FAF8F3";
    ctx.strokeStyle = "rgba(29, 36, 43, 0.16)";
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 136, 444, CERT_W - 272, 174, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#525D68";
    ctx.font = "700 24px 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif";
    ctx.fillText("수여 대상", CERT_W / 2, 488);

    ctx.fillStyle = "#1D242B";
    ctx.font = "800 50px 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif";
    ctx.fillText(holderName, CERT_W / 2, 552);

    ctx.fillStyle = "#D9531E";
    ctx.font = "700 26px 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif";
    ctx.fillText(`인증 칭호: ${rank}`, CERT_W / 2, 598);

    // Citation copy
    ctx.fillStyle = "#2E3740";
    ctx.font = "600 28px 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif";
    ctx.fillText("위 정비사는 물통 기포 펑크 수리, 적정 PSI 펌프질,", CERT_W / 2, 686);
    ctx.fillText("빠진 체인 안착 및 브레이크 장력 조절을 훌륭히 수행하여", CERT_W / 2, 728);
    ctx.fillText("동네 주민의 안전한 두 바퀴를 지켰음을 증명합니다.", CERT_W / 2, 770);

    // Stats 2x2 Grid
    const metrics = [
      { label: "캠페인 획득 별", value: `${totalStars} / 30 ★` },
      { label: "클리어 스테이지", value: `${clearedStages} / 10 Stage` },
      { label: "무한 모드 최고 점수", value: `${(save.endlessBestScore || 0).toLocaleString("ko-KR")}점` },
      { label: "최대 연속 수리 / 누적", value: `${save.endlessBestStreak || 0}연속 · 총 ${save.totalBikesRepaired || 0}대` }
    ];

    const gridX = 136;
    const gridY = 824;
    const gap = 22;
    const cardW = (CERT_W - 272 - gap) / 2;
    const cardH = 128;

    metrics.forEach((m, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = gridX + col * (cardW + gap);
      const y = gridY + row * (cardH + gap);

      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "rgba(31, 110, 92, 0.25)";
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, x, y, cardW, cardH, 16);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#5E6B76";
      ctx.font = "700 22px 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif";
      ctx.fillText(m.label, x + 28, y + 44);

      ctx.fillStyle = "#1D242B";
      ctx.font = "800 34px 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif";
      ctx.fillText(m.value, x + 28, y + 96);
    });

    // Footer Date & Stamp
    ctx.textAlign = "left";
    ctx.fillStyle = "#4D5863";
    ctx.font = "600 26px 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif";
    ctx.fillText(`발급일: ${dateStr}`, 136, 1170);

    ctx.fillStyle = "#1F6E5C";
    ctx.font = "800 30px 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif";
    ctx.fillText("동네 자전거 수리방 연합회", 136, 1218);

    ctx.fillStyle = "#707C87";
    ctx.font = "600 20px 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif";
    ctx.fillText("펑크 때우기 · 체인 걸기 마스터 공식 기록 인증", 136, 1254);

    drawStamp(ctx, CERT_W - 210, 1196);
  }

  function downloadCertificatePng(canvas, holderName) {
    const safeName = (holderName || "bike-master").replace(/[^\w가-힣-]+/g, "_").slice(0, 20) || "bike-master";
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `동네자전거명의_${safeName}_1080x1350.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return dataUrl;
  }

  window.BikeCertificate = {
    CERT_W,
    CERT_H,
    renderCertificate,
    downloadCertificatePng
  };
})();
