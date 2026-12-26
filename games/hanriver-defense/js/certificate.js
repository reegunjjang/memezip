'use strict';

window.HR_CERT = (function () {
  const WIDTH = 1080;
  const HEIGHT = 1350;

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function formatDate() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '.' + m + '.' + day;
  }

  function drawSkyline(ctx, x, y, w, h) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, 28);
    ctx.clip();

    // Warm Han River sunset sky
    const sky = ctx.createLinearGradient(x, y, x, y + h);
    sky.addColorStop(0, '#164d8c');
    sky.addColorStop(0.42, '#2d82c7');
    sky.addColorStop(0.68, '#f6a868');
    sky.addColorStop(1, '#ffd48a');
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, h);

    // Sun glow
    ctx.fillStyle = 'rgba(255, 246, 204, 0.92)';
    ctx.beginPath();
    ctx.arc(x + w * 0.78, y + h * 0.44, 46, 0, Math.PI * 2);
    ctx.fill();

    // Distant Seoul skyline (Namsan Tower + 63 Building)
    ctx.fillStyle = 'rgba(22, 54, 92, 0.55)';
    const horizon = y + h * 0.62;
    ctx.fillRect(x + 60, horizon - 54, 42, 54);
    ctx.fillRect(x + 112, horizon - 82, 50, 82);
    // 63 building
    ctx.fillStyle = 'rgba(180, 128, 38, 0.72)';
    ctx.fillRect(x + 210, horizon - 110, 44, 110);
    ctx.fillStyle = 'rgba(22, 54, 92, 0.55)';
    ctx.fillRect(x + 275, horizon - 64, 56, 64);
    // Namsan hill + tower
    ctx.beginPath();
    ctx.moveTo(x + 420, horizon);
    ctx.quadraticCurveTo(x + 520, horizon - 58, x + 630, horizon);
    ctx.fill();
    ctx.fillRect(x + 516, horizon - 115, 8, 70);
    ctx.fillRect(x + 506, horizon - 102, 28, 18);
    ctx.fillRect(x + 519, horizon - 134, 2, 22);

    // Han River water band
    const river = ctx.createLinearGradient(x, horizon, x, y + h);
    river.addColorStop(0, '#1d6eb5');
    river.addColorStop(1, '#12467a');
    ctx.fillStyle = river;
    ctx.fillRect(x, horizon, w, y + h - horizon);

    // Water sparkles
    ctx.strokeStyle = 'rgba(255, 232, 178, 0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const sx = x + 55 + ((i * 71) % (w - 110));
      const sy = horizon + 14 + (i % 5) * 16;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 28 + (i % 3) * 14, sy);
      ctx.stroke();
    }

    // Grass strip at bottom of scene
    ctx.fillStyle = '#4e9b45';
    ctx.fillRect(x, y + h - 42, w, 42);

    // Mini picnic mat illustration on grass
    ctx.fillStyle = '#d94136';
    roundRectPath(ctx, x + w * 0.5 - 125, y + h - 54, 250, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#fff5e1';
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(x + w * 0.5 - 118 + i * 31, y + h - 48, 15, 32);
    }

    // Cute icons on mat
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🍗   🍜   🍺', x + w * 0.5, y + h - 40);

    // Stylized seagull silhouettes in sky
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 4;
    const birds = [
      [x + 150, y + 66, 18],
      [x + 210, y + 48, 13],
      [x + 710, y + 72, 16]
    ];
    birds.forEach(function (b) {
      ctx.beginPath();
      ctx.moveTo(b[0] - b[2], b[1]);
      ctx.quadraticCurveTo(b[0] - b[2] * 0.4, b[1] - b[2] * 0.65, b[0], b[1]);
      ctx.quadraticCurveTo(b[0] + b[2] * 0.4, b[1] - b[2] * 0.65, b[0] + b[2], b[1]);
      ctx.stroke();
    });

    ctx.restore();
  }

  function drawSeal(ctx, cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.14);

    // Outer scalloped gold seal
    ctx.fillStyle = '#d94136';
    ctx.beginPath();
    const teeth = 24;
    for (let i = 0; i < teeth * 2; i++) {
      const ang = (i * Math.PI) / teeth;
      const rad = i % 2 === 0 ? r : r - 7;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Inner ring
    ctx.strokeStyle = '#ffe599';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r - 17, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#fff9e6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 20px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    ctx.fillText('한강 수호 본부', 0, -24);
    ctx.font = '900 32px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    ctx.fillText('치맥 인증', 0, 8);
    ctx.font = '700 16px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    ctx.fillText('OFFICIAL', 0, 38);

    ctx.restore();
  }

  function render(canvas, data) {
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d');
    const font = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';

    // 1) Outer picnic gingham frame
    ctx.fillStyle = '#1b5f9e';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle checkered red-cream outer border pattern
    const sq = 36;
    for (let gx = 0; gx < WIDTH; gx += sq) {
      for (let gy = 0; gy < HEIGHT; gy += sq) {
        const isEdge = gx < 48 || gx >= WIDTH - 48 || gy < 48 || gy >= HEIGHT - 48;
        if (isEdge) {
          const even = ((gx / sq) + (gy / sq)) % 2 === 0;
          ctx.fillStyle = even ? '#d94136' : '#fff5e4';
          ctx.fillRect(gx, gy, sq, sq);
        }
      }
    }

    // 2) Inner cream certificate parchment
    ctx.save();
    ctx.shadowColor = 'rgba(12, 26, 44, 0.35)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 10;
    roundRectPath(ctx, 54, 54, WIDTH - 108, HEIGHT - 108, 34);
    ctx.fillStyle = '#fffbf2';
    ctx.fill();
    ctx.restore();

    // Inner gold double border
    roundRectPath(ctx, 74, 74, WIDTH - 148, HEIGHT - 148, 24);
    ctx.strokeStyle = '#d99a26';
    ctx.lineWidth = 4;
    ctx.stroke();

    roundRectPath(ctx, 86, 86, WIDTH - 172, HEIGHT - 172, 18);
    ctx.strokeStyle = 'rgba(217, 154, 38, 0.38)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 3) Header Pill + Main Title
    ctx.fillStyle = '#e5f2ff';
    roundRectPath(ctx, WIDTH / 2 - 205, 114, 410, 46, 23);
    ctx.fill();
    ctx.fillStyle = '#145896';
    ctx.font = '800 22px ' + font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('여의도 · 반포 한강공원 공식 발급', WIDTH / 2, 137);

    ctx.fillStyle = '#172330';
    ctx.font = '900 66px ' + font;
    ctx.fillText('한강 피크닉 수호증', WIDTH / 2, 218);

    ctx.fillStyle = '#5c6e80';
    ctx.font = '700 24px ' + font;
    ctx.fillText('HAN RIVER CHIMAEK DEFENSE CERTIFICATE', WIDTH / 2, 266);

    // 4) Illustrated Han River Banner
    drawSkyline(ctx, 118, 306, WIDTH - 236, 250);

    // 5) Recipient & Rank Block
    const playerName = (data.playerName || '한강 치맥러').trim() || '한강 치맥러';
    const rankTitle = data.rankTitle || '한강 피크닉 수습생';

    ctx.fillStyle = '#5c6e80';
    ctx.font = '700 24px ' + font;
    ctx.textAlign = 'center';
    ctx.fillText('수호자 성명', WIDTH / 2, 606);

    ctx.fillStyle = '#172330';
    ctx.font = '900 56px ' + font;
    ctx.fillText(playerName, WIDTH / 2, 666);

    // Rank Ribbon
    roundRectPath(ctx, WIDTH / 2 - 260, 706, 520, 62, 31);
    const ribGrad = ctx.createLinearGradient(WIDTH / 2 - 260, 706, WIDTH / 2 + 260, 768);
    ribGrad.addColorStop(0, '#f59e0b');
    ribGrad.addColorStop(1, '#d94136');
    ctx.fillStyle = ribGrad;
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.font = '900 30px ' + font;
    ctx.fillText('칭호 · ' + rankTitle, WIDTH / 2, 738);

    // 6) Stats Grid (2x3)
    const stats = [
      { label: '캠페인 달성', value: (data.highestCleared || 0) + ' / 10 단계' },
      { label: '획득 별점', value: '★ ' + (data.totalStars || 0) + ' / 30' },
      { label: '누적 퇴치', value: (data.totalRepelled || 0).toLocaleString() + ' 회' },
      { label: '최고 콤보', value: (data.bestCombo || 0) + ' COMBO' },
      { label: '누적 총점', value: (data.totalScore || 0).toLocaleString() + ' 점' },
      { label: '무한 피크닉', value: data.endlessBestScore > 0 ? data.endlessBestScore.toLocaleString() + ' 점' : '도전 대기' }
    ];

    const gridX = 118;
    const gridY = 804;
    const cellW = 266;
    const cellH = 122;
    const gapX = 23;
    const gapY = 20;

    stats.forEach(function (st, idx) {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const cx = gridX + col * (cellW + gapX);
      const cy = gridY + row * (cellH + gapY);

      roundRectPath(ctx, cx, cy, cellW, cellH, 18);
      ctx.fillStyle = '#f5eee0';
      ctx.fill();
      ctx.strokeStyle = 'rgba(23, 35, 48, 0.08)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#5c6e80';
      ctx.font = '700 21px ' + font;
      ctx.textAlign = 'center';
      ctx.fillText(st.label, cx + cellW / 2, cy + 40);

      ctx.fillStyle = '#172330';
      ctx.font = '900 32px ' + font;
      ctx.fillText(st.value, cx + cellW / 2, cy + 84);
    });

    // 7) Breakdown line
    ctx.fillStyle = '#3b4e61';
    ctx.font = '700 22px ' + font;
    ctx.textAlign = 'center';
    const breakdown =
      '비둘기 ' + (data.pigeonsRepelled || 0) + '마리  ·  갈매기 ' +
      (data.seagullsRepelled || 0) + '마리  ·  칼바람/침범 ' +
      (data.hazardsRepelled || 0) + '회 격퇴';
    ctx.fillText(breakdown, WIDTH / 2, 1106);

    // 8) Footer certification text + Official Seal
    ctx.strokeStyle = 'rgba(23, 35, 48, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(122, 1144);
    ctx.lineTo(WIDTH - 122, 1144);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#172330';
    ctx.font = '800 25px ' + font;
    ctx.fillText('위 수호자는 한강 치맥 돗자리의 평화를', 124, 1188);
    ctx.fillText('훌륭히 지켜냈음을 이에 인증합니다.', 124, 1222);

    ctx.fillStyle = '#5c6e80';
    ctx.font = '700 21px ' + font;
    ctx.fillText('발급일 ' + formatDate() + '  |  한강 치맥 자리 사수', 124, 1262);

    drawSeal(ctx, WIDTH - 208, 1212, 82);
  }

  function download(canvas, filename) {
    const outName = filename || 'hanriver-picnic-certificate.png';
    return new Promise(function (resolve) {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (!blob) {
            const url = canvas.toDataURL('image/png');
            triggerLink(url, outName);
            resolve({ ok: true, size: url.length, filename: outName });
            return;
          }
          const url = URL.createObjectURL(blob);
          triggerLink(url, outName);
          setTimeout(function () {
            URL.revokeObjectURL(url);
          }, 4000);
          resolve({ ok: true, size: blob.size, filename: outName });
        }, 'image/png');
      } else {
        const url = canvas.toDataURL('image/png');
        triggerLink(url, outName);
        resolve({ ok: true, size: url.length, filename: outName });
      }
    });
  }

  function triggerLink(href, filename) {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  return {
    WIDTH,
    HEIGHT,
    render,
    download
  };
})();
