/* =========================================================================
   certificate.js — 1080×1350 '동네 명의 약사 인증서' PNG 생성 & 다운로드
   ========================================================================= */

window.PharmacyCertificate = (() => {
  function getGrade(summary) {
    if (summary.totalStars >= 26 || summary.endlessBestScore >= 12000) {
      return { rank: 'S+', title: '전설의 골목 명의 약사', stamp: '전설명의', accent: '#0F9D76' };
    }
    if (summary.totalStars >= 15 || summary.endlessBestScore >= 6000) {
      return { rank: 'A+', title: '3초 번개 조제 마스터', stamp: '번개조제', accent: '#0D9488' };
    }
    if (summary.totalStars >= 5 || summary.endlessBestScore >= 2000) {
      return { rank: 'B+', title: '믿음직한 우리동네 약사', stamp: '동네명의', accent: '#D97706' };
    }
    return { rank: 'C+', title: '성실한 신입 수습 약사', stamp: '수습합격', accent: '#2563EB' };
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function render(canvas, summary) {
    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const grade = getGrade(summary);
    const fontSans = '"Pretendard", "Noto Sans CJK KR", "Noto Sans KR", "Malgun Gothic", sans-serif';

    // 1. Warm Cream Certificate Paper Background
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#FCF9F0');
    bgGrad.addColorStop(0.5, '#F8F3E4');
    bgGrad.addColorStop(1, '#EFF6F2');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle diagonal watermark pattern
    ctx.save();
    ctx.fillStyle = 'rgba(15, 157, 118, 0.04)';
    ctx.font = `900 44px ${fontSans}`;
    ctx.rotate(-0.26);
    for (let y = -100; y < H + 400; y += 170) {
      for (let x = -300; x < W + 300; x += 340) {
        ctx.fillText('우리동네 똑딱약국', x, y);
      }
    }
    ctx.restore();

    // 2. Ornamental Double Frame
    ctx.strokeStyle = '#0F9D76';
    ctx.lineWidth = 10;
    roundRect(ctx, 42, 42, W - 84, H - 84, 28);
    ctx.stroke();

    ctx.strokeStyle = '#C9A258';
    ctx.lineWidth = 3;
    roundRect(ctx, 62, 62, W - 124, H - 124, 20);
    ctx.stroke();

    // Corner Medallions
    const corners = [
      [88, 88], [W - 88, 88], [88, H - 88], [W - 88, H - 88]
    ];
    corners.forEach(([cx, cy]) => {
      ctx.fillStyle = '#0F9D76';
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
    });

    // 3. Top Pharmacy Cross Emblem
    ctx.save();
    ctx.fillStyle = '#0F9D76';
    roundRect(ctx, W / 2 - 58, 106, 116, 116, 26);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(W / 2 - 16, 128, 32, 72);
    ctx.fillRect(W / 2 - 36, 148, 72, 32);
    ctx.restore();

    // Header Label & Main Title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0A785A';
    ctx.font = `800 28px ${fontSans}`;
    ctx.fillText('OUR NEIGHBORHOOD PHARMACY LICENSE', W / 2, 268);

    ctx.fillStyle = '#17232E';
    ctx.font = `900 68px ${fontSans}`;
    ctx.fillText('동네 명의 약사 인증서', W / 2, 348);

    // Divider Ribbon
    ctx.fillStyle = '#D97706';
    ctx.fillRect(W / 2 - 120, 376, 240, 5);

    // 4. Pharmacist Name Box
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = 'rgba(23, 35, 46, 0.14)';
    ctx.lineWidth = 2.5;
    roundRect(ctx, 130, 418, W - 260, 178, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = `700 26px ${fontSans}`;
    ctx.fillText('성 명 · 칭 호', W / 2, 466);

    ctx.fillStyle = '#17232E';
    ctx.font = `900 58px ${fontSans}`;
    ctx.fillText(summary.playerName || '김똑딱 약사', W / 2, 535);

    ctx.fillStyle = grade.accent;
    ctx.font = `800 30px ${fontSans}`;
    ctx.fillText(`[ ${grade.rank} 등급 ] ${grade.title}`, W / 2, 578);

    // 5. Citation Body Text
    ctx.fillStyle = '#334155';
    ctx.font = `600 30px ${fontSans}`;
    ctx.fillText('위 약사는 감기·소화불량·야근 피로·어린이 시럽 손님들의', W / 2, 658);
    ctx.fillText('처방전을 번개처럼 정확히 조제하고 따스한 복약지도를', W / 2, 704);
    ctx.fillText('실천하였기에 우리동네 공식 명의로 인증합니다.', W / 2, 750);

    // 6. 2x2 Stats Cards
    const stats = [
      { label: '캠페인 별점', val: `★ ${summary.totalStars} / 30` },
      { label: '클리어 스테이지', val: `${summary.clearedCount} / 10 탄` },
      { label: '무한 모드 최고점', val: `${summary.endlessBestScore.toLocaleString()} 점` },
      { label: '최대 연속 손님', val: `${summary.endlessMaxStreak} 명 연속` }
    ];

    const cardW = 396;
    const cardH = 128;
    const gap = 28;
    const startX = (W - (cardW * 2 + gap)) / 2;
    const startY = 800;

    stats.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = startX + col * (cardW + gap);
      const y = startY + row * (cardH + gap);

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = 'rgba(15, 157, 118, 0.25)';
      ctx.lineWidth = 2.5;
      roundRect(ctx, x, y, cardW, cardH, 18);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#64748B';
      ctx.font = `700 24px ${fontSans}`;
      ctx.fillText(st.label, x + cardW / 2, y + 48);

      ctx.fillStyle = '#0A785A';
      ctx.font = `900 42px ${fontSans}`;
      ctx.fillText(st.val, x + cardW / 2, y + 102);
    });

    // 7. Witty Medicine Envelope Footer Note
    ctx.fillStyle = '#F5E6C8';
    ctx.strokeStyle = '#D49B4B';
    ctx.lineWidth = 2.5;
    roundRect(ctx, 130, 1102, W - 260, 82, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#784E14';
    ctx.font = `800 26px ${fontSans}`;
    ctx.fillText(`💊 특별 복약지도: 누적 ${summary.totalDispensed}건 조제 완료! (정확도 ${summary.overallAccuracy}%)`, W / 2, 1152);

    // 8. Date + Issuing Organization + Red Korean Seal Stamp
    const today = new Date();
    const dateStr = `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일`;
    ctx.fillStyle = '#475569';
    ctx.font = `700 26px ${fontSans}`;
    ctx.fillText(dateStr, W / 2, 1230);

    ctx.fillStyle = '#17232E';
    ctx.font = `900 36px ${fontSans}`;
    ctx.fillText('우리동네 똑딱약국 협회', W / 2 - 42, 1278);

    // Red Seal Stamp (낙관)
    ctx.save();
    ctx.translate(W / 2 + 195, 1262);
    ctx.rotate(-0.08);
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 5;
    roundRect(ctx, -44, -44, 88, 88, 12);
    ctx.stroke();
    ctx.fillStyle = 'rgba(220, 38, 38, 0.08)';
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.font = `900 26px ${fontSans}`;
    ctx.fillText(grade.stamp.slice(0, 2), 0, -6);
    ctx.fillText(grade.stamp.slice(2, 4), 0, 28);
    ctx.restore();
  }

  function downloadPNG(canvas, playerName) {
    const safeName = (playerName || 'pharmacist').replace(/[^a-zA-Z0-9가-힣_-]/g, '');
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `동네명의약사_인증서_${safeName || '약사'}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return dataUrl;
  }

  return {
    render,
    downloadPNG
  };
})();
