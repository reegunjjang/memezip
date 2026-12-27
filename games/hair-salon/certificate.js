// 1080x1350 '금손 디자이너 자격증' High-Resolution PNG Generator
(function () {
  function getRankInfo(totalStars, clearedCount) {
    if (totalStars >= 26) {
      return {
        rank: '전설의 1cm 금손 원장',
        stamp: '전설 금손',
        memo: '손님이 "딱 1cm만요"라 외쳐도 눈썹을 완벽 사수하는 경이로운 가위질을 인정함.'
      };
    }
    if (totalStars >= 18 || clearedCount >= 7) {
      return {
        rank: '골목 수석 디자이너',
        stamp: '금손 인증',
        memo: '단발·투블럭·시스루·염색까지 두루 섭렵한 동네 단골 예약 1순위 실력자임.'
      };
    }
    if (totalStars >= 8 || clearedCount >= 3) {
      return {
        rank: '동네 인기 가위손',
        stamp: '정식 면허',
        memo: '조금 떨리지만 손님 만족을 향해 정성껏 싹둑이는 유망주 디자이너임을 증명함.'
      };
    }
    return {
      rank: '은하수 헤어 견습 디자이너',
      stamp: '수습 면허',
      memo: '앞머리 1cm의 무게를 깨닫고 위대한 금손 원장으로 첫발을 내디딘 신예임.'
    };
  }

  function renderLicenseCanvas(canvas, data, portraitCanvas) {
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    const W = 1080;
    const H = 1350;

    // 1. Warm Diploma Parchment Background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#FFFDF7');
    bg.addColorStop(0.5, '#FBF3E4');
    bg.addColorStop(1, '#F3E5CC');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle vintage watermark diagonal lines
    ctx.save();
    ctx.strokeStyle = 'rgba(201, 150, 59, 0.08)';
    ctx.lineWidth = 2;
    for (let i = -H; i < W + H; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - H * 0.4, H);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Outer & Inner Ornate Double Borders
    ctx.strokeStyle = '#2B211C';
    ctx.lineWidth = 10;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    ctx.strokeStyle = '#C9963B';
    ctx.lineWidth = 5;
    ctx.strokeRect(56, 56, W - 112, H - 112);

    // Barber pole top ribbon bar
    ctx.save();
    ctx.beginPath();
    ctx.rect(58, 58, W - 116, 22);
    ctx.clip();
    for (let x = 30; x < W; x += 56) {
      ctx.fillStyle = '#D9383A';
      ctx.beginPath();
      ctx.moveTo(x, 58);
      ctx.lineTo(x + 18, 58);
      ctx.lineTo(x + 4, 80);
      ctx.lineTo(x - 14, 80);
      ctx.fill();

      ctx.fillStyle = '#2357A6';
      ctx.beginPath();
      ctx.moveTo(x + 28, 58);
      ctx.lineTo(x + 46, 58);
      ctx.lineTo(x + 32, 80);
      ctx.lineTo(x + 14, 80);
      ctx.fill();
    }
    ctx.restore();

    // 3. Header Crest & Title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#386B5E';
    ctx.font = '800 28px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('대한민국 동네 미용실 협회 · 은하수 헤어 공식 인증', W / 2, 148);

    ctx.fillStyle = '#1F1814';
    ctx.font = '900 66px "Noto Serif CJK KR", Georgia, serif';
    ctx.fillText('금손 디자이너 자격증', W / 2, 232);

    // Gold divider line
    ctx.strokeStyle = '#C9963B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(160, 268);
    ctx.lineTo(W - 160, 268);
    ctx.stroke();

    // 4. Portrait Frame + Designer Info Card
    const cardY = 306;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#DFCBB0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(102, cardY, W - 204, 370, 24);
    ctx.fill();
    ctx.stroke();

    // Portrait snapshot on left
    const pX = 136;
    const pY = cardY + 32;
    const pW = 256;
    const pH = 306;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pX, pY, pW, pH, 16);
    ctx.clip();
    if (portraitCanvas) {
      ctx.drawImage(portraitCanvas, 0, 0, portraitCanvas.width, portraitCanvas.height, pX, pY, pW, pH);
    } else {
      ctx.fillStyle = '#F7EFE2';
      ctx.fillRect(pX, pY, pW, pH);
    }
    ctx.restore();
    ctx.strokeStyle = '#C9963B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(pX, pY, pW, pH, 16);
    ctx.stroke();

    // Info Fields on right
    const rankInfo = getRankInfo(data.totalStars, data.clearedCount);
    const name = (data.designerName || '동네 금손 원장').trim() || '동네 금손 원장';

    ctx.textAlign = 'left';
    const infoX = 432;
    ctx.fillStyle = '#85715D';
    ctx.font = '700 24px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('성명 / 원장명', infoX, cardY + 76);

    ctx.fillStyle = '#1F1814';
    ctx.font = '900 46px "Noto Sans CJK KR", sans-serif';
    ctx.fillText(name, infoX, cardY + 132);

    ctx.fillStyle = '#85715D';
    ctx.font = '700 24px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('부여 등급', infoX, cardY + 196);

    ctx.fillStyle = '#D9383A';
    ctx.font = '900 36px "Noto Sans CJK KR", sans-serif';
    ctx.fillText(rankInfo.rank, infoX, cardY + 244);

    ctx.fillStyle = '#85715D';
    ctx.font = '700 22px "Noto Sans CJK KR", sans-serif';
    const licenseNo = `NO. 1CM-${String(data.totalStars).padStart(2, '0')}${String(data.clearedCount).padStart(2, '0')}-${String(data.bestScore || 0).padStart(3, '0')}`;
    ctx.fillText(`자격번호: ${licenseNo}`, infoX, cardY + 302);

    const today = new Date();
    const dateStr = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`;
    ctx.fillText(`발급일자: ${dateStr}`, infoX, cardY + 338);

    // 5. Stats 2x2 Grid
    const gridY = 714;
    const stats = [
      { label: '캠페인 별점', value: `★ ${data.totalStars} / 30`, sub: `Stage ${data.clearedCount} / 10 클리어` },
      { label: '최고 정밀도', value: `${data.bestScore || 0}점`, sub: '앞머리 1cm 사수 기록' },
      { label: '자유 영업 최고 연속', value: `${data.bestFreeStreak || 0}명`, sub: `누적 단골 ${data.totalServed || 0}명` },
      { label: '자유 영업 최고 매출', value: `${(data.bestFreeRevenue || 0).toLocaleString()}원`, sub: '동네 미용실 일매출' }
    ];

    const boxW = (W - 204 - 24) / 2;
    const boxH = 132;
    stats.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = 102 + col * (boxW + 24);
      const by = gridY + row * (boxH + 20);

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#E0CCB2';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 18);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#756456';
      ctx.font = '700 22px "Noto Sans CJK KR", sans-serif';
      ctx.fillText(st.label, bx + 26, by + 40);

      ctx.fillStyle = '#1F1814';
      ctx.font = '900 40px "Noto Sans CJK KR", sans-serif';
      ctx.fillText(st.value, bx + 26, by + 90);

      ctx.fillStyle = '#386B5E';
      ctx.font = '700 18px "Noto Sans CJK KR", sans-serif';
      ctx.fillText(st.sub, bx + 26, by + 118);
    });

    // 6. Official Certification Statement
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3A2E27';
    ctx.font = '700 27px "Noto Serif CJK KR", Georgia, serif';
    const memo = rankInfo.memo;
    if (memo.length > 26) {
      const splitAt = memo.indexOf(' ', 20) > 0 ? memo.indexOf(' ', 20) : 25;
      ctx.fillText(memo.slice(0, splitAt), W / 2, 1068);
      ctx.fillText(memo.slice(splitAt).trim(), W / 2, 1110);
    } else {
      ctx.fillText(memo, W / 2, 1085);
    }

    // 7. Footer Signature & Official Red Stamp
    ctx.fillStyle = '#2B211C';
    ctx.font = '800 32px "Noto Serif CJK KR", Georgia, serif';
    ctx.fillText('동네 미용실 · 앞머리 1cm 사수 위원회', W / 2 - 48, 1218);

    ctx.fillStyle = '#7C6958';
    ctx.font = '700 20px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('동네 미용실: 앞머리 1cm만 잘라주세요 (1080×1350 공식 인증서)', W / 2, 1272);

    // Official Red Square Stamp (도장)
    ctx.save();
    ctx.translate(W - 196, 1192);
    ctx.rotate(-0.08);
    ctx.strokeStyle = 'rgba(217, 56, 58, 0.88)';
    ctx.fillStyle = 'rgba(217, 56, 58, 0.08)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-58, -58, 116, 116, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(217, 56, 58, 0.92)';
    ctx.font = '900 34px "Noto Serif CJK KR", serif';
    ctx.textAlign = 'center';
    ctx.fillText(rankInfo.stamp.slice(0, 2), 0, -8);
    ctx.fillText(rankInfo.stamp.slice(2).trim() || '인증', 0, 36);
    ctx.restore();
  }

  function downloadLicensePng(canvas, designerName) {
    const safeName = (designerName || 'gold-hand')
      .replace(/[^a-zA-Z0-9가-힣_-]/g, '')
      .slice(0, 16) || 'gold-hand';
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `동네미용실-금손자격증-${safeName}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return dataUrl;
  }

  window.SalonCertificate = {
    renderLicenseCanvas,
    downloadLicensePng
  };
})();
