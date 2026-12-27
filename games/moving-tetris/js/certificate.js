/* 1080x1350 '이사의 신 수료증' Official Certificate Canvas Generator & PNG Downloader */
(function (global) {
  'use strict';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function computeRank(stats) {
    if (stats.clearedCount >= 10 && stats.totalStars >= 26) {
      return { title: '이사의 신 · 전설의 1톤 칼각 명장', grade: 'SSS급', badgeColor: '#D48800' };
    }
    if (stats.clearedCount >= 10) {
      return { title: '이사의 신 · 원룸 짐 싣기 달인', grade: 'SS급', badgeColor: '#195DA8' };
    }
    if (stats.clearedCount >= 6) {
      return { title: '프로 원룸 용달 적재 기사', grade: 'S급', badgeColor: '#1E9B63' };
    }
    if (stats.clearedCount >= 3) {
      return { title: '자취방 무게중심 수호자', grade: 'A급', badgeColor: '#2B74C8' };
    }
    return { title: '신입 1톤 용달 수습 기사', grade: 'B급', badgeColor: '#64748B' };
  }

  function renderCertificate(canvas, stats, playerName) {
    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const name = (playerName || '원룸 적재 장인').trim() || '원룸 적재 장인';
    const rank = computeRank(stats);

    // 1. Cream certificate paper background
    ctx.fillStyle = '#FAF5E8';
    ctx.fillRect(0, 0, W, H);

    // Subtle diagonal watermark pattern
    ctx.save();
    ctx.strokeStyle = 'rgba(25, 93, 168, 0.045)';
    ctx.lineWidth = 2;
    for (let i = -H; i < W + H; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + H, H);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Ornate multi-layer official border
    ctx.strokeStyle = '#195DA8';
    ctx.lineWidth = 18;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    ctx.strokeStyle = '#D49A2A';
    ctx.lineWidth = 5;
    ctx.strokeRect(58, 58, W - 116, H - 116);

    ctx.strokeStyle = '#1C2331';
    ctx.lineWidth = 3;
    ctx.strokeRect(72, 72, W - 144, H - 144);

    // Corner golden accents
    const corners = [
      [72, 72], [W - 72, 72], [72, H - 72], [W - 72, H - 72]
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = '#D49A2A';
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1C2331';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // 3. Top Ribbon & Serial Number
    const today = new Date();
    const dateStr = `${today.getFullYear()}년 ${String(today.getMonth() + 1).padStart(2, '0')}월 ${String(today.getDate()).padStart(2, '0')}일`;
    const serial = `제 ${today.getFullYear()}-${String(stats.totalStars).padStart(2, '0')}${String(stats.clearedCount).padStart(2, '0')}-1TON 호`;

    ctx.fillStyle = '#536074';
    ctx.font = '700 24px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(serial, 112, 130);

    ctx.textAlign = 'right';
    ctx.fillText('K-이사 트럭 짐 쌓기 공식 인증', W - 112, 130);

    // 4. Emblem Badge (Mini 1-Ton Truck Crest)
    ctx.save();
    ctx.translate(W / 2, 232);
    ctx.fillStyle = '#195DA8';
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#D49A2A';
    ctx.stroke();

    // Stylized 1-ton truck icon inside crest
    ctx.fillStyle = '#F4B800';
    ctx.fillRect(-46, -24, 52, 34);
    ctx.strokeStyle = '#1C2331';
    ctx.lineWidth = 3;
    ctx.strokeRect(-46, -24, 52, 34);

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(8, 10);
    ctx.lineTo(8, -22);
    ctx.lineTo(32, -22);
    ctx.lineTo(44, -4);
    ctx.lineTo(44, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1C2331';
    ctx.beginPath();
    ctx.arc(-26, 16, 11, 0, Math.PI * 2);
    ctx.arc(26, 16, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D5EEFF';
    ctx.beginPath();
    ctx.arc(-26, 16, 5, 0, Math.PI * 2);
    ctx.arc(26, 16, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 5. Main Title
    ctx.fillStyle = '#1C2331';
    ctx.textAlign = 'center';
    ctx.font = '900 76px "Noto Serif CJK KR", "Noto Sans CJK KR", serif';
    ctx.fillText('이사의 신 수료증', W / 2, 392);

    ctx.fillStyle = '#195DA8';
    ctx.font = '800 26px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('CERTIFICATE OF 1-TON MOVING TETRIS MASTERY', W / 2, 438);

    // Decorative divider
    ctx.strokeStyle = '#D49A2A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(210, 472);
    ctx.lineTo(W - 210, 472);
    ctx.stroke();

    // 6. Recipient Name Box
    ctx.fillStyle = '#536074';
    ctx.font = '800 26px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('수 료 자', W / 2, 532);

    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, 180, 554, W - 360, 102, 18);
    ctx.fill();
    ctx.strokeStyle = '#1C2331';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#1C2331';
    ctx.font = '900 50px "Noto Sans CJK KR", sans-serif';
    ctx.fillText(name, W / 2, 622);

    // Rank Pill
    ctx.fillStyle = rank.badgeColor;
    roundRect(ctx, 210, 682, W - 420, 62, 31);
    ctx.fill();
    ctx.strokeStyle = '#1C2331';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 28px "Noto Sans CJK KR", sans-serif';
    ctx.fillText(`[${rank.grade}] ${rank.title}`, W / 2, 722);

    // 7. Citation Paragraph
    ctx.fillStyle = '#2B3445';
    ctx.font = '700 27px "Noto Serif CJK KR", "Noto Sans CJK KR", serif';
    const lines = [
      '위 사람은 「K-이사 트럭 짐 쌓기: 원룸 짐 싣기 달인」에서',
      '침대·냉장고·세탁기·선풍기·라면박스·깨지기 쉬운 모니터를',
      '1톤 트럭 짐칸에 칼각으로 적재하고 무게중심과 적재 안정도를',
      '훌륭히 통과하였으므로 본 수료증을 수여합니다.'
    ];
    lines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, 792 + idx * 40);
    });

    // 8. Stats Grid (4 cards)
    const statCards = [
      { label: '캠페인 클리어', value: `${stats.clearedCount} / 10` },
      { label: '총 획득 별점', value: `★ ${stats.totalStars} / 30` },
      { label: '평균 적재 안정도', value: `${stats.avgStability}%` },
      { label: '무한 이사 최고', value: `${stats.endlessBest}대 연속` }
    ];
    const cardW = 415;
    const cardH = 92;
    const startX = 112;
    const startY = 950;

    statCards.forEach((sc, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = startX + col * (cardW + 26);
      const y = startY + row * (cardH + 18);

      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, x, y, cardW, cardH, 14);
      ctx.fill();
      ctx.strokeStyle = '#1C2331';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#536074';
      ctx.font = '800 20px "Noto Sans CJK KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(sc.label, x + cardW / 2, y + 32);

      ctx.fillStyle = i === 1 ? '#D48800' : '#195DA8';
      ctx.font = '900 32px "Noto Sans CJK KR", sans-serif';
      ctx.fillText(sc.value, x + cardW / 2, y + 72);
    });

    // 9. Date + Issuer + Official Red Stamp Seal (comfortably inside inner frame y <= 1278)
    ctx.fillStyle = '#1C2331';
    ctx.textAlign = 'center';
    ctx.font = '700 24px "Noto Serif CJK KR", serif';
    ctx.fillText(dateStr, W / 2, 1188);

    ctx.font = '900 32px "Noto Serif CJK KR", serif';
    ctx.fillText('대한 원룸 용달 적재 진흥원장', W / 2 - 48, 1238);

    // Red traditional square seal stamp
    ctx.save();
    ctx.translate(W / 2 + 242, 1218);
    ctx.rotate(-0.07);
    ctx.strokeStyle = '#C92A2A';
    ctx.fillStyle = 'rgba(201, 42, 42, 0.08)';
    ctx.lineWidth = 5;
    roundRect(ctx, -42, -42, 84, 84, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#C92A2A';
    ctx.font = '900 20px "Noto Serif CJK KR", serif';
    ctx.textAlign = 'center';
    ctx.fillText('이사의신', 0, -14);
    ctx.fillText('적재합격', 0, 10);
    ctx.fillText('공식인증', 0, 32);
    ctx.restore();
  }

  function downloadCertificatePng(canvas, playerName) {
    const safeName = (playerName || 'moving-master').replace(/[^\w가-힣-]+/g, '_').slice(0, 20);
    const filename = `k-moving-master-certificate-${safeName}.png`;
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return { filename, width: canvas.width, height: canvas.height, dataUrlLength: dataUrl.length };
  }

  global.CertificateMaker = {
    renderCertificate,
    downloadCertificatePng,
    computeRank
  };
})(window);
