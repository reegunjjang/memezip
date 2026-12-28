'use strict';

(function (global) {
  const FONT = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", "Pretendard", system-ui, sans-serif';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fitLine(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let s = text;
    while (s.length > 2 && ctx.measureText(s + '…').width > maxWidth) {
      s = s.slice(0, -1);
    }
    return s.trimEnd() + '…';
  }

  function drawSeal(ctx, cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.14);
    ctx.strokeStyle = '#C8352E';
    ctx.fillStyle = 'rgba(200, 53, 46, 0.08)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r - 9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#C8352E';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 22px ' + FONT;
    ctx.fillText('동네반장', 0, -13);
    ctx.font = '800 25px ' + FONT;
    ctx.fillText('인증', 0, 17);
    ctx.restore();
  }

  function renderCertificate(result) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const data = global.RECYCLE_DATA;
    const rank = result.rank;
    const today = new Date();
    const dateStr = today.getFullYear() + '년 ' +
      String(today.getMonth() + 1).padStart(2, '0') + '월 ' +
      String(today.getDate()).padStart(2, '0') + '일';

    // Background parchment
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#FAF7EE');
    bg.addColorStop(1, '#EFEAD8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle dot grid
    ctx.fillStyle = 'rgba(29, 106, 78, 0.055)';
    for (let y = 40; y < H; y += 36) {
      for (let x = 40; x < W; x += 36) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Outer frame
    roundRect(ctx, 44, 44, W - 88, H - 88, 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#1D6A4E';
    ctx.stroke();

    // Inner gold hairline
    roundRect(ctx, 64, 64, W - 128, H - 128, 18);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#D4A843';
    ctx.stroke();

    // Corner motifs
    const corners = [[64, 64], [W - 64, 64], [64, H - 64], [W - 64, H - 64]];
    corners.forEach(function (pt) {
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 10, 0, Math.PI * 2);
      ctx.fillStyle = '#1D6A4E';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 4, 0, Math.PI * 2);
      ctx.fillStyle = '#F5B82E';
      ctx.fill();
    });

    // Top serial pill
    roundRect(ctx, 350, 98, 380, 48, 24);
    ctx.fillStyle = '#EAF5EE';
    ctx.fill();
    ctx.strokeStyle = '#1D6A4E';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#1D6A4E';
    ctx.font = '700 22px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('동네 분리수거 60초 팩트체크', W / 2, 123);

    // Certificate heading
    ctx.fillStyle = '#1C2621';
    ctx.font = '900 66px ' + FONT;
    ctx.fillText('동네 분리수거', W / 2, 224);
    ctx.fillStyle = '#1D6A4E';
    ctx.font = '900 72px ' + FONT;
    ctx.fillText('반장 인증서', W / 2, 308);

    // Divider line
    ctx.strokeStyle = '#D4A843';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(220, 366);
    ctx.lineTo(W - 220, 366);
    ctx.stroke();

    // Rank medal badge
    ctx.beginPath();
    ctx.arc(W / 2, 476, 86, 0, Math.PI * 2);
    ctx.fillStyle = rank.bg;
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = rank.color;
    ctx.stroke();

    ctx.fillStyle = rank.color;
    ctx.font = '900 84px ' + FONT;
    ctx.fillText(rank.badge, W / 2, 480);

    // Rank title
    ctx.fillStyle = '#1C2621';
    ctx.font = '800 42px ' + FONT;
    ctx.fillText(rank.title, W / 2, 608);

    ctx.fillStyle = '#53625A';
    ctx.font = '600 26px ' + FONT;
    ctx.fillText(rank.line, W / 2, 656);

    // Main score card
    roundRect(ctx, 112, 698, W - 224, 186, 22);
    ctx.fillStyle = '#1D6A4E';
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '700 24px ' + FONT;
    ctx.fillText('최종 팩트체크 점수', W / 2, 742);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 84px ' + FONT;
    ctx.fillText(result.score.toLocaleString('ko-KR') + '점', W / 2, 822);

    // Stat tiles row
    const stats = [
      { label: '정확도', value: Math.round(result.accuracy * 100) + '%' },
      { label: '정답 수', value: result.correct + '/' + result.total },
      { label: '최고 콤보', value: result.maxCombo + '연속' },
      { label: '함정 탈출', value: result.trapsCorrect + '/' + result.trapsTotal }
    ];
    const tileW = 198;
    const gap = 18;
    const startX = (W - (tileW * 4 + gap * 3)) / 2;
    stats.forEach(function (st, idx) {
      const tx = startX + idx * (tileW + gap);
      roundRect(ctx, tx, 910, tileW, 108, 16);
      ctx.fillStyle = '#F7F5EE';
      ctx.fill();
      ctx.strokeStyle = '#D9D4C2';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#5E6C64';
      ctx.font = '700 22px ' + FONT;
      ctx.fillText(st.label, tx + tileW / 2, 944);

      ctx.fillStyle = '#1C2621';
      ctx.font = '900 35px ' + FONT;
      ctx.fillText(st.value, tx + tileW / 2, 988);
    });

    // Missed tips box (or perfect clear box)
    roundRect(ctx, 112, 1044, W - 224, 126, 18);
    ctx.fillStyle = '#FFFBEB';
    ctx.fill();
    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#92400E';
    ctx.font = '800 21px ' + FONT;
    if (result.missedList.length === 0) {
      ctx.fillText('퍼펙트 팩트체크!', 140, 1080);
      ctx.fillStyle = '#1C2621';
      ctx.font = '600 23px ' + FONT;
      ctx.fillText('60초 동안 단 하나의 오답도 없이 모든 품목을 완벽 분류했습니다.', 140, 1126);
    } else {
      ctx.fillText('오늘의 핵심 팩트체크 메모', 140, 1074);
      const topMissed = result.missedList.slice(0, 2);
      ctx.font = '600 19.5px ' + FONT;
      ctx.fillStyle = '#1C2621';
      topMissed.forEach(function (entry, i) {
        const cat = data.CATEGORY_MAP[entry.item.cat];
        const txt = '• ' + entry.item.name + ' → [' + cat.label + '] ' + entry.item.tip;
        ctx.fillText(fitLine(ctx, txt, W - 280), 140, 1111 + i * 33);
      });
    }

    // Footer + Seal (clean separation below yellow memo box)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#53625A';
    ctx.font = '600 22px ' + FONT;
    ctx.fillText('발급일: ' + dateStr, 112, 1218);
    ctx.fillStyle = '#1D6A4E';
    ctx.font = '800 21px ' + FONT;
    ctx.fillText('동네 분리수거 60초 팩트체크 · memezip.me', 112, 1252);

    drawSeal(ctx, 892, 1226, 56);

    return canvas;
  }

  function downloadCertificate(result) {
    const canvas = renderCertificate(result);
    const filename = 'recycle-sort-certificate.png';
    return new Promise(function (resolve) {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (!blob) {
            const url = canvas.toDataURL('image/png');
            triggerDownload(url, filename);
            resolve({ dataUrl: url, filename: filename });
            return;
          }
          const objUrl = URL.createObjectURL(blob);
          triggerDownload(objUrl, filename);
          setTimeout(function () { URL.revokeObjectURL(objUrl); }, 5000);
          resolve({ dataUrl: canvas.toDataURL('image/png'), filename: filename });
        }, 'image/png');
      } else {
        const url = canvas.toDataURL('image/png');
        triggerDownload(url, filename);
        resolve({ dataUrl: url, filename: filename });
      }
    });
  }

  function triggerDownload(href, filename) {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  global.RECYCLE_CERT = {
    renderCertificate: renderCertificate,
    downloadCertificate: downloadCertificate
  };
})(window);
