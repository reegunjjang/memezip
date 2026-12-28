/* ============================================================
   동네 사진관: 1080×1350 '동네 인생샷 장인 인증서' PNG 생성기
   ============================================================ */

window.CertificateGenerator = (() => {
  const WIDTH = 1080;
  const HEIGHT = 1350;

  function render(canvas, stats, ownerName, samplePhotoDataUrl) {
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d');

    const rank = window.PhotoData.getRank(stats.totalStars, stats.endlessBestScore);
    const displayOwner = (ownerName || '햇살사진관 사장님').trim() || '햇살사진관 사장님';

    // 1. Warm archival certificate paper background
    const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    bg.addColorStop(0, '#FAF4E7');
    bg.addColorStop(0.5, '#FFFDF7');
    bg.addColorStop(1, '#F2E7D3');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle photographic paper grain lines
    ctx.strokeStyle = 'rgba(180, 155, 118, 0.08)';
    ctx.lineWidth = 1;
    for (let y = 24; y < HEIGHT; y += 28) {
      ctx.beginPath();
      ctx.moveTo(36, y);
      ctx.lineTo(WIDTH - 36, y);
      ctx.stroke();
    }

    // 2. Classic double studio certificate frame
    ctx.strokeStyle = '#212730';
    ctx.lineWidth = 8;
    ctx.strokeRect(44, 44, WIDTH - 88, HEIGHT - 88);

    ctx.strokeStyle = '#D9822B';
    ctx.lineWidth = 3;
    ctx.strokeRect(62, 62, WIDTH - 124, HEIGHT - 124);

    // Corner camera crop marks
    drawCornerOrnament(ctx, 76, 76, 1, 1);
    drawCornerOrnament(ctx, WIDTH - 76, 76, -1, 1);
    drawCornerOrnament(ctx, 76, HEIGHT - 76, 1, -1);
    drawCornerOrnament(ctx, WIDTH - 76, HEIGHT - 76, -1, -1);

    // 3. Top Studio Emblem
    ctx.fillStyle = '#1C222B';
    roundRect(ctx, WIDTH / 2 - 195, 102, 390, 50, 25);
    ctx.fill();
    ctx.fillStyle = '#FAF4E7';
    ctx.font = 'bold 23px "Noto Sans CJK KR", "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('햇살 동네 사진관 · 공식 마스터 인증', WIDTH / 2, 128);

    // 4. Main Certificate Title
    ctx.fillStyle = '#1B2028';
    ctx.font = '900 62px "Noto Sans CJK KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('동네 인생샷 장인 인증서', WIDTH / 2, 232);

    ctx.fillStyle = '#DC493A';
    ctx.font = 'bold 26px "Noto Sans CJK KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('증명사진 3초 보정 · 규격 크롭 · 색감 인화 마스터', WIDTH / 2, 288);

    // Divider line
    ctx.strokeStyle = '#DFD1BA';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(130, 326);
    ctx.lineTo(WIDTH - 130, 326);
    ctx.stroke();

    // 5. Recipient Name & Rank Ribbon
    ctx.fillStyle = '#6A655C';
    ctx.font = 'bold 24px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('인 증 성 명', WIDTH / 2, 370);

    ctx.fillStyle = '#1B2028';
    ctx.font = '900 54px "Noto Sans CJK KR", sans-serif';
    ctx.fillText(displayOwner, WIDTH / 2, 434);

    // Rank pill
    ctx.fillStyle = '#1D9A73';
    roundRect(ctx, WIDTH / 2 - 220, 480, 440, 58, 29);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 30px "Noto Sans CJK KR", sans-serif';
    ctx.fillText(`★ ${rank.title} ★`, WIDTH / 2, 510);

    // 6. Featured Sample Photo Proof Strip + Studio Quote
    drawPhotoStripFrame(ctx, WIDTH / 2 - 410, 574, 820, 212, samplePhotoDataUrl, rank.comment);

    // 7. Key Achievement Grid (2×3)
    const cards = [
      { label: '캠페인 획득 별', value: `★ ${stats.totalStars} / 30`, color: '#D9822B' },
      { label: '클리어 스테이지', value: `${stats.clearedStages} / 10`, color: '#1D9A73' },
      { label: '무한 모드 최고점', value: `${stats.endlessBestScore.toLocaleString()}점`, color: '#DC493A' },
      { label: '최대 연속 손님', value: `${stats.endlessBestStreak}명`, color: '#1F242B' },
      { label: '누적 인화 매수', value: `${stats.totalPrinted}장`, color: '#1F242B' },
      { label: 'S등급 인생샷', value: `${stats.totalPerfect}컷`, color: '#D9822B' }
    ];

    const startX = 110;
    const startY = 824;
    const cardW = 268;
    const cardH = 128;
    const gapX = 28;
    const gapY = 22;

    cards.forEach((c, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);

      ctx.fillStyle = '#F7EFE1';
      roundRect(ctx, x, y, cardW, cardH, 16);
      ctx.fill();
      ctx.strokeStyle = '#DFD1BA';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#6B6862';
      ctx.font = 'bold 21px "Noto Sans CJK KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(c.label, x + cardW / 2, y + 40);

      ctx.fillStyle = c.color;
      ctx.font = '900 34px "Noto Sans CJK KR", sans-serif';
      ctx.fillText(c.value, x + cardW / 2, y + 88);
    });

    // 8. Footer Date & Official Red Square Seal
    const today = new Date();
    const dateStr = `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일`;

    ctx.fillStyle = '#4E535D';
    ctx.font = 'bold 24px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`발급일자: ${dateStr}`, 114, 1170);
    ctx.fillText('위 사람은 동네 사진관 3초 보정·규격 크롭·인화 과정을', 114, 1212);
    ctx.fillText('탁월하게 수행하였기에 본 장인 인증서를 수여합니다.', 114, 1248);

    // Traditional Korean red stamp seal
    drawSealStamp(ctx, 886, 1188);

    // Subtle bottom serial
    ctx.fillStyle = '#969084';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PHOTO-STUDIO MASTER · 1080×1350 OFFICIAL EDITION', WIDTH / 2, 1286);
  }

  function drawPhotoStripFrame(ctx, x, y, w, h, dataUrl, comment) {
    ctx.fillStyle = '#1E242E';
    roundRect(ctx, x, y, w, h, 18);
    ctx.fill();

    // Film sprocket holes top/bottom
    ctx.fillStyle = '#333C4A';
    for (let sx = x + 22; sx < x + w - 24; sx += 34) {
      roundRect(ctx, sx, y + 10, 18, 10, 3);
      ctx.fill();
      roundRect(ctx, sx, y + h - 20, 18, 10, 3);
      ctx.fill();
    }

    // Left mini photo card placeholder or real photo
    const px = x + 36;
    const py = y + 32;
    const pw = 120;
    const ph = 148;
    ctx.fillStyle = '#FFFDF8';
    roundRect(ctx, px - 6, py - 6, pw + 12, ph + 12, 8);
    ctx.fill();

    if (dataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.save();
        roundRect(ctx, px, py, pw, ph, 4);
        ctx.clip();
        ctx.drawImage(img, px, py, pw, ph);
        ctx.restore();
      };
      img.src = dataUrl;
    } else {
      // Stylized camera aperture badge if no photo printed yet
      ctx.fillStyle = '#E8F0F8';
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#2A3340';
      ctx.beginPath();
      ctx.arc(px + pw / 2, py + ph / 2 - 12, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1D9A73';
      ctx.beginPath();
      ctx.arc(px + pw / 2, py + ph / 2 - 12, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2A3340';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('대표 컷', px + pw / 2, py + ph - 20);
    }

    // Right comment copy
    ctx.fillStyle = '#F2C166';
    ctx.font = 'bold 21px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('장인 한줄 심사평', x + 190, y + 66);

    ctx.fillStyle = '#FAF6EE';
    ctx.font = 'bold 25px "Noto Sans CJK KR", sans-serif';
    wrapText(ctx, comment, x + 190, y + 108, w - 224, 36);
  }

  function drawCornerOrnament(ctx, x, y, dx, dy) {
    ctx.strokeStyle = '#DC493A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y + dy * 30);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * 30, y);
    ctx.stroke();
  }

  function drawSealStamp(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.08);
    ctx.strokeStyle = '#C9372C';
    ctx.fillStyle = 'rgba(201, 55, 44, 0.08)';
    ctx.lineWidth = 6;
    roundRect(ctx, -56, -56, 112, 112, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#C9372C';
    ctx.font = '900 32px "Noto Sans CJK KR", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('인생샷', 0, -20);
    ctx.fillText('장인인', 0, 22);
    ctx.restore();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let curY = y;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, curY);
        line = words[i];
        curY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, curY);
  }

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

  function downloadPNG(canvas, filename = 'photo-studio-master-certificate-1080x1350.png') {
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return url;
  }

  return {
    WIDTH,
    HEIGHT,
    render,
    downloadPNG
  };
})();
