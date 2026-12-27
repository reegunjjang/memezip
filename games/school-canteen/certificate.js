/* 1080x1350 '매점 스피드런 상장' High-Resolution PNG Generator */
(function (global) {
  'use strict';

  function roundRect(ctx, x, y, w, h, r) {
    const cr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + cr, y);
    ctx.arcTo(x + w, y, x + w, y + h, cr);
    ctx.arcTo(x + w, y + h, x, y + h, cr);
    ctx.arcTo(x, y + h, x, y, cr);
    ctx.arcTo(x, y, x + w, y, cr);
    ctx.closePath();
  }

  function getAwardRank(stats) {
    const cleared = stats.clearedCount || 0;
    const stars = stats.totalStars || 0;
    const speedRounds = stats.speedrunBestRounds || 0;
    if (cleared >= 10 && stars >= 27) return '전설의 10분 매점 대제';
    if (cleared >= 10) return '전설의 쉬는시간 마스터';
    if (speedRounds >= 5 || cleared >= 7) return '초음속 실내화 장인';
    if (cleared >= 4) return '선도부 따돌림 고수';
    if (cleared >= 1) return '피자빵 오픈런 챌린저';
    return '신입 매점 오픈런 도전자';
  }

  function drawPizzaArt(ctx, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    // Golden oval bun
    ctx.fillStyle = '#e89d42';
    ctx.strokeStyle = '#3b2412';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 42, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tomato sauce center
    ctx.fillStyle = '#d94528';
    ctx.beginPath();
    ctx.ellipse(0, -1, 31, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cheese drizzle & corn
    ctx.fillStyle = '#ffe066';
    [[-14, -5], [8, -8], [16, 4], [-5, 7], [2, -1]].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
    // Green pepper & sausage slices
    ctx.fillStyle = '#b92b27';
    [[-12, 6], [10, 8], [0, -10]].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.strokeStyle = '#3f9c4b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(-2, 0, 8, 0.2, 2.2);
    ctx.stroke();
    ctx.restore();
  }

  function drawChocoArt(ctx, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    // Milk carton body
    ctx.fillStyle = '#734227';
    ctx.strokeStyle = '#2d1a0f';
    ctx.lineWidth = 4;
    roundRect(ctx, -26, -24, 52, 58, 7);
    ctx.fill();
    ctx.stroke();
    // Gable top
    ctx.fillStyle = '#f8f0df';
    ctx.beginPath();
    ctx.moveTo(-26, -24);
    ctx.lineTo(-16, -42);
    ctx.lineTo(16, -42);
    ctx.lineTo(26, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cream label band
    ctx.fillStyle = '#f8f0df';
    ctx.fillRect(-24, -4, 48, 22);
    // Choco wave & label
    ctx.fillStyle = '#532b16';
    ctx.font = '900 13px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CHOCO', 0, 7);
    // Straw
    ctx.strokeStyle = '#e65245';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(10, -35);
    ctx.lineTo(18, -52);
    ctx.lineTo(28, -50);
    ctx.stroke();
    ctx.restore();
  }

  function drawSkewerArt(ctx, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.rotate(-0.55);
    // Wooden skewer stick
    ctx.strokeStyle = '#b98952';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(0, 50);
    ctx.stroke();
    // 4 glazed spicy-sweet rice cakes
    const ys = [-28, -10, 8, 26];
    ys.forEach((y) => {
      ctx.fillStyle = '#d93424';
      ctx.strokeStyle = '#4a120b';
      ctx.lineWidth = 3;
      roundRect(ctx, -18, y - 8, 36, 16, 7);
      ctx.fill();
      ctx.stroke();
      // Glossy highlight
      ctx.fillStyle = 'rgba(255, 220, 170, 0.55)';
      roundRect(ctx, -12, y - 5, 16, 4, 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawSchoolEmblem(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);

    // Outer gold seal wreath
    ctx.fillStyle = '#c89226';
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff9eb';
    ctx.beginPath();
    ctx.arc(0, 0, 53, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#9c2620';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.stroke();

    // Bell icon inside emblem
    ctx.fillStyle = '#d99a1e';
    ctx.strokeStyle = '#3b2412';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-22, 16);
    ctx.quadraticCurveTo(-22, -22, 0, -24);
    ctx.quadraticCurveTo(22, -22, 22, 16);
    ctx.lineTo(28, 22);
    ctx.lineTo(-28, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#3b2412';
    ctx.beginPath();
    ctx.arc(0, 26, 6, 0, Math.PI * 2);
    ctx.fill();

    // Bell ring waves
    ctx.strokeStyle = '#9c2620';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-25, -14, 10, Math.PI * 0.8, Math.PI * 1.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(25, -14, 10, -Math.PI * 0.35, Math.PI * 0.2);
    ctx.stroke();

    ctx.restore();
  }

  function drawCornerOrnament(ctx, x, y, sx, sy) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    ctx.strokeStyle = '#b98324';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 54);
    ctx.lineTo(0, 0);
    ctx.lineTo(54, 0);
    ctx.stroke();

    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, 42);
    ctx.lineTo(14, 14);
    ctx.lineTo(42, 14);
    ctx.stroke();

    ctx.fillStyle = '#9c2620';
    ctx.beginPath();
    ctx.arc(14, 14, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function renderAwardCertificate(canvas, options) {
    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const playerName = (options.playerName || '매점 오픈런 장인').trim() || '매점 오픈런 장인';
    const clearedCount = options.clearedCount || 0;
    const totalStars = options.totalStars || 0;
    const speedrunBestRounds = options.speedrunBestRounds || 0;
    const speedrunBestScore = options.speedrunBestScore || 0;
    const totalSnacks = options.totalSnacks || 0;
    const rankTitle = getAwardRank(options);

    // 1. Warm archival paper base
    const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.38, 80, W * 0.5, H * 0.5, 920);
    bgGrad.addColorStop(0, '#fffdf6');
    bgGrad.addColorStop(0.65, '#faf1dc');
    bgGrad.addColorStop(1, '#ede0c1');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle paper diagonal texture
    ctx.strokeStyle = 'rgba(165, 134, 80, 0.055)';
    ctx.lineWidth = 2;
    for (let i = -H; i < W + H; i += 28) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + H * 0.5, H);
      ctx.stroke();
    }

    // Center faint watermark crest
    ctx.save();
    ctx.translate(W / 2, H * 0.54);
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = '#8c5a2b';
    ctx.beginPath();
    ctx.arc(0, 0, 270, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffdf6';
    ctx.beginPath();
    ctx.arc(0, 0, 225, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8c5a2b';
    ctx.font = '900 130px "Noto Serif CJK KR", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('매점', 0, 0);
    ctx.restore();

    // 2. Ornate double frames
    ctx.strokeStyle = '#8c221d';
    ctx.lineWidth = 14;
    roundRect(ctx, 36, 36, W - 72, H - 72, 16);
    ctx.stroke();

    ctx.strokeStyle = '#c9942a';
    ctx.lineWidth = 5;
    roundRect(ctx, 56, 56, W - 112, H - 112, 10);
    ctx.stroke();

    ctx.strokeStyle = '#c9942a';
    ctx.lineWidth = 2;
    roundRect(ctx, 70, 70, W - 140, H - 140, 6);
    ctx.stroke();

    // Corner ornaments
    drawCornerOrnament(ctx, 84, 84, 1, 1);
    drawCornerOrnament(ctx, W - 84, 84, -1, 1);
    drawCornerOrnament(ctx, 84, H - 84, 1, -1);
    drawCornerOrnament(ctx, W - 84, H - 84, -1, -1);

    // 3. Serial number & School Emblem
    const now = new Date();
    const serial = `제 ${now.getFullYear()}-${String(1000 + clearedCount * 73 + totalStars * 17 + speedrunBestRounds * 31).slice(-4)} 호`;
    ctx.fillStyle = '#5c4b37';
    ctx.font = '700 24px "Noto Serif CJK KR", serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(serial, 114, 108);

    ctx.textAlign = 'right';
    ctx.fillText('학교 매점 쉬는시간 10분 쟁탈전', W - 114, 108);

    drawSchoolEmblem(ctx, W / 2, 198);

    // 4. Giant Title "상 장"
    ctx.fillStyle = '#241b15';
    ctx.font = '900 102px "Noto Serif CJK KR", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('상    장', W / 2, 336);

    // Crimson ribbon subtitle
    ctx.fillStyle = '#9c2620';
    roundRect(ctx, W / 2 - 220, 404, 440, 56, 28);
    ctx.fill();
    ctx.strokeStyle = '#d4a137';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#fff9eb';
    ctx.font = '800 28px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('매점 스피드런 부문', W / 2, 433);

    // 5. Recipient Name & Earned Rank
    ctx.fillStyle = '#735f47';
    ctx.font = '700 24px "Noto Sans CJK KR", sans-serif';
    ctx.fillText(`칭호 · ${rankTitle}`, W / 2, 505);

    ctx.fillStyle = '#1f1813';
    ctx.font = '900 56px "Noto Serif CJK KR", serif';
    ctx.fillText(playerName, W / 2, 574);

    // Gold underline under name
    ctx.strokeStyle = '#c9942a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 240, 616);
    ctx.lineTo(W / 2 + 240, 616);
    ctx.stroke();

    // 6. Citation Body Text
    ctx.fillStyle = '#2e251e';
    ctx.font = '600 28px "Noto Serif CJK KR", serif';
    const lines = [
      '위 학생은 쉬는시간 10분의 치열한 복도 인파와',
      '선도부의 매서운 단속, 대걸레 물웅덩이를 뚫고',
      '피자빵·초코우유·떡꼬치를 빛의 속도로 쟁취하여',
      '수업 종 치기 전 교실 복귀에 성공하였기에',
      '그 눈부신 실내화 질주를 기려 이 상장을 수여합니다.'
    ];
    lines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, 678 + idx * 45);
    });

    // 7. Three Iconic Snack Medallions
    const medals = [
      { x: W / 2 - 235, label: '피자빵', draw: drawPizzaArt },
      { x: W / 2, label: '초코우유', draw: drawChocoArt },
      { x: W / 2 + 235, label: '떡꼬치', draw: drawSkewerArt }
    ];
    medals.forEach((m) => {
      ctx.save();
      ctx.fillStyle = '#fff9ec';
      ctx.strokeStyle = '#c9942a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(m.x, 944, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      m.draw(ctx, m.x, 942, 0.90);
      ctx.fillStyle = '#4a3a29';
      ctx.font = '800 21px "Noto Sans CJK KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(m.label, m.x, 1026);
      ctx.restore();
    });

    // 8. Official Record Grid (4 cells)
    const gridY = 1052;
    const cellW = 205;
    const cellGap = 16;
    const gridStartX = (W - (cellW * 4 + cellGap * 3)) / 2;
    const statItems = [
      { label: '클리어 스테이지', value: `${clearedCount} / 10` },
      { label: '획득 별', value: `★ ${totalStars} / 30` },
      { label: '스피드런 최고', value: speedrunBestRounds > 0 ? `${speedrunBestRounds}라운드` : '도전 대기' },
      { label: '누적 구매 간식', value: `${totalSnacks}개` }
    ];
    statItems.forEach((item, i) => {
      const cx = gridStartX + i * (cellW + cellGap);
      ctx.fillStyle = 'rgba(255, 250, 238, 0.92)';
      ctx.strokeStyle = '#c8a974';
      ctx.lineWidth = 2.5;
      roundRect(ctx, cx, gridY, cellW, 88, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#6f5c43';
      ctx.font = '700 18px "Noto Sans CJK KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.label, cx + cellW / 2, gridY + 28);

      ctx.fillStyle = '#1f1813';
      ctx.font = '900 27px "Noto Sans CJK KR", sans-serif';
      ctx.fillText(item.value, cx + cellW / 2, gridY + 62);
    });

    if (speedrunBestScore > 0) {
      ctx.fillStyle = '#8c221d';
      ctx.font = '700 19px "Noto Sans CJK KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`스피드런 최고 점수 ${speedrunBestScore.toLocaleString('ko-KR')}점`, W / 2, 1160);
    }

    // 9. Date & Official Seal Stamp
    const dateStr = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일`;
    ctx.fillStyle = '#3b2f24';
    ctx.font = '700 25px "Noto Serif CJK KR", serif';
    ctx.textAlign = 'center';
    ctx.fillText(dateStr, W / 2, 1196);

    ctx.fillStyle = '#1e1712';
    ctx.font = '900 33px "Noto Serif CJK KR", serif';
    ctx.fillText('학교 매점 쉬는시간 위원회', W / 2 - 28, 1240);

    // Traditional Red Official Square Seal Stamp
    ctx.save();
    ctx.translate(W / 2 + 230, 1226);
    ctx.rotate(-0.08);
    ctx.strokeStyle = '#c92a22';
    ctx.fillStyle = 'rgba(201, 42, 34, 0.1)';
    ctx.lineWidth = 5;
    roundRect(ctx, -37, -37, 74, 74, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#c92a22';
    ctx.font = '900 24px "Noto Serif CJK KR", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('매점', 0, -13);
    ctx.fillText('장인', 0, 15);
    ctx.restore();

    return canvas;
  }

  function downloadAwardCertificate(canvas, filename) {
    const file = filename || 'school-canteen-award-1080x1350.png';
    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      }, 'image/png');
    } else {
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = file;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  }

  global.renderAwardCertificate = renderAwardCertificate;
  global.downloadAwardCertificate = downloadAwardCertificate;
})(window);
