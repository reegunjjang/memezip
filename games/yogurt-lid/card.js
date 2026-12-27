/* 1080×1350 '뚜껑 개봉 장인 인증서' PNG generator */
(function () {
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCupIllustration(ctx, cx, cy, perfect) {
    ctx.save();
    ctx.translate(cx, cy);

    // Table shadow
    ctx.fillStyle = 'rgba(84, 52, 22, 0.12)';
    ctx.beginPath();
    ctx.ellipse(0, 74, 108, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cup body
    const bodyGrad = ctx.createLinearGradient(-85, 0, 85, 0);
    bodyGrad.addColorStop(0, '#eef2f6');
    bodyGrad.addColorStop(0.35, '#ffffff');
    bodyGrad.addColorStop(1, '#dce3ec');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-90, -10);
    ctx.lineTo(-68, 72);
    ctx.quadraticCurveTo(0, 90, 68, 72);
    ctx.lineTo(90, -10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Label band on cup
    ctx.fillStyle = perfect ? '#e05a28' : '#3b82f6';
    ctx.beginPath();
    ctx.moveTo(-80, 22);
    ctx.lineTo(-74, 48);
    ctx.quadraticCurveTo(0, 62, 74, 48);
    ctx.lineTo(80, 22);
    ctx.quadraticCurveTo(0, 36, -80, 22);
    ctx.closePath();
    ctx.fill();

    // Top rim
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -10, 98, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glossy yogurt inside
    const yg = ctx.createRadialGradient(-16, -14, 10, 0, -10, 82);
    yg.addColorStop(0, '#ffffff');
    yg.addColorStop(1, '#f3ece0');
    ctx.fillStyle = yg;
    ctx.beginPath();
    ctx.ellipse(0, -10, 80, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Floating peeled metallic lid above!
    ctx.save();
    ctx.translate(18, -76);
    ctx.rotate(-0.18);
    const foil = ctx.createLinearGradient(-95, -26, 95, 26);
    foil.addColorStop(0, '#cbd5e1');
    foil.addColorStop(0.28, '#ffffff');
    foil.addColorStop(0.52, '#94a3b8');
    foil.addColorStop(0.75, '#f8fafc');
    foil.addColorStop(1, '#94a3b8');
    ctx.fillStyle = foil;
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 86, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute pull tab
    ctx.beginPath();
    ctx.moveTo(-82, 4);
    ctx.lineTo(-108, 18);
    ctx.lineTo(-76, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Sparkles
    const sparkles = [
      [-115, -62, 14, '#f59e0b'],
      [126, -86, 16, '#eab308'],
      [112, -26, 10, '#fb7185'],
      [-104, 18, 9, '#1ea884']
    ];
    for (const [sx, sy, sr, col] of sparkles) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr);
      ctx.quadraticCurveTo(sx, sy, sx + sr, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy + sr);
      ctx.quadraticCurveTo(sx, sy, sx - sr, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy - sr);
      ctx.fill();
    }

    ctx.restore();
  }

  function renderCertificateDataUrl(stats) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const fontFamily = '"Apple SD Gothic Neo", "Noto Sans CJK KR", "Malgun Gothic", sans-serif';

    // Warm cream background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fff9f0');
    bg.addColorStop(0.55, '#fff4e5');
    bg.addColorStop(1, '#fae8d2');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle polka texture
    ctx.fillStyle = 'rgba(218, 178, 132, 0.22)';
    for (let y = 40; y < H; y += 52) {
      for (let x = 40; x < W; x += 52) {
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Main certificate sheet
    ctx.save();
    ctx.shadowColor = 'rgba(84, 52, 22, 0.16)';
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#fffdf9';
    roundRect(ctx, 56, 56, W - 112, H - 112, 42);
    ctx.fill();
    ctx.restore();

    // Double ornate border
    ctx.strokeStyle = '#e05a28';
    ctx.lineWidth = 8;
    roundRect(ctx, 78, 78, W - 156, H - 156, 30);
    ctx.stroke();

    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    roundRect(ctx, 98, 98, W - 196, H - 196, 22);
    ctx.stroke();
    ctx.setLineDash([]);

    // Top metallic ribbon pill
    const ribbon = ctx.createLinearGradient(290, 0, 790, 0);
    ribbon.addColorStop(0, '#cbd5e1');
    ribbon.addColorStop(0.32, '#f8fafc');
    ribbon.addColorStop(0.65, '#cbd5e1');
    ribbon.addColorStop(1, '#94a3b8');
    ctx.fillStyle = ribbon;
    roundRect(ctx, 300, 134, 480, 56, 28);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.font = `800 24px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OFFICIAL PEEL CERTIFICATE', W / 2, 163);

    // Main title
    ctx.fillStyle = '#2c241d';
    ctx.font = `900 72px ${fontFamily}`;
    ctx.fillText('뚜껑 개봉 장인 인증서', W / 2, 266);

    ctx.fillStyle = '#e05a28';
    ctx.font = `800 30px ${fontFamily}`;
    ctx.fillText('요거트 뚜껑 안 찢고 완벽 개봉', W / 2, 326);

    // Cup illustration
    drawCupIllustration(ctx, W / 2, 488, stats.streak >= 3);

    // Official red stamp
    ctx.save();
    ctx.translate(822, 470);
    ctx.rotate(-0.16);
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(225, 29, 72, 0.08)';
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e11d48';
    ctx.font = `900 28px ${fontFamily}`;
    ctx.fillText(stats.streak >= 5 ? '완벽' : '개봉', 0, -14);
    ctx.fillText('인증', 0, 22);
    ctx.restore();

    // Rank banner
    const rank = window.CupCatalog.getRank(stats.streak);
    ctx.fillStyle = '#fff5d6';
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 4;
    roundRect(ctx, 140, 616, W - 280, 128, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#92400e';
    ctx.font = `800 24px ${fontFamily}`;
    ctx.fillText('수여 등급', W / 2, 654);
    ctx.fillStyle = '#451a03';
    ctx.font = `900 50px ${fontFamily}`;
    ctx.fillText(rank.title, W / 2, 704);

    // Stat cards (2x2)
    const cards = [
      { label: '연속 성공', value: `${stats.streak}연승`, color: '#e05a28', bg: '#fff3ec', bd: '#f7c1a5' },
      { label: '깔끔함 점수', value: `${stats.score.toLocaleString()}점`, color: '#158b6d', bg: '#ecfdf5', bd: '#a7f3d0' },
      { label: '평균 깔끔함', value: `${stats.avgNeatness}%`, color: '#0369a1', bg: '#f0f9ff', bd: '#bae6fd' },
      { label: '최고 연속 성공', value: `${stats.bestStreak}연승`, color: '#92400e', bg: '#fffbeb', bd: '#fde68a' }
    ];
    const cw = 392;
    const ch = 138;
    const gapX = 28;
    const gapY = 20;
    const startX = (W - (cw * 2 + gapX)) / 2;
    const startY = 774;

    cards.forEach((c, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = startX + col * (cw + gapX);
      const y = startY + row * (ch + gapY);
      ctx.fillStyle = c.bg;
      ctx.strokeStyle = c.bd;
      ctx.lineWidth = 3.5;
      roundRect(ctx, x, y, cw, ch, 24);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#6b5c4d';
      ctx.font = `800 24px ${fontFamily}`;
      ctx.fillText(c.label, x + cw / 2, y + 42);

      ctx.fillStyle = c.color;
      ctx.font = `900 48px ${fontFamily}`;
      ctx.fillText(c.value, x + cw / 2, y + 95);
    });

    // Opened cup category counts
    const counts = stats.counts || { yogurt: 0, pudding: 0, jelly: 0, family: 0 };
    const pillY = 1098;
    const items = [
      `요거트 ${counts.yogurt || 0}`,
      `푸딩 ${counts.pudding || 0}`,
      `컵젤리 ${counts.jelly || 0}`,
      `대용량 ${counts.family || 0}`
    ];
    const pw = 192;
    const pGap = 16;
    const px0 = (W - (pw * 4 + pGap * 3)) / 2;
    items.forEach((txt, i) => {
      const x = px0 + i * (pw + pGap);
      ctx.fillStyle = '#f5efe7';
      ctx.strokeStyle = '#e5d5c3';
      ctx.lineWidth = 2.5;
      roundRect(ctx, x, pillY, pw, 50, 25);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4f4033';
      ctx.font = `800 24px ${fontFamily}`;
      ctx.fillText(txt, x + pw / 2, pillY + 26);
    });

    // Footer statement + date (cleanly inside dashed inner border at y=1252)
    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
    ctx.fillStyle = '#5b4d40';
    ctx.font = `700 24px ${fontFamily}`;
    ctx.fillText(`위 사람은 은박 뚜껑 개봉 시 인내와 손기술을 발휘하였음을 인증합니다.`, W / 2, 1184);

    ctx.fillStyle = '#8b7a69';
    ctx.font = `700 21px ${fontFamily}`;
    ctx.fillText(`${dateStr}  ·  밈집 (memezip.me)  ·  당신의 최고 기록을 공유하세요`, W / 2, 1222);

    return canvas.toDataURL('image/png');
  }

  function downloadCertificate(stats) {
    const dataUrl = renderCertificateDataUrl(stats);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `yogurt-lid-certificate-${stats.streak}streak.png`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 120);
    return dataUrl;
  }

  window.LidCard = {
    renderCertificateDataUrl,
    downloadCertificate
  };
})();
