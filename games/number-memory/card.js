(function (global) {
  'use strict';

  var FONT_KR = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", "NanumGothic", system-ui, sans-serif';
  var FONT_MONO = '"Noto Sans Mono CJK KR", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  function roundRect(ctx, x, y, w, h, r) {
    var radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function wrapKoreanText(ctx, text, maxWidth) {
    var words = String(text || '').split(' ');
    var lines = [];
    var current = '';
    for (var i = 0; i < words.length; i++) {
      var test = current ? current + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = words[i];
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function drawCornerRosette(ctx, cx, cy, size, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.56, 0, Math.PI * 2);
    ctx.stroke();
    for (var a = 0; a < 4; a++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(-size * 0.3, 0);
      ctx.lineTo(size * 0.3, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  function formatDateKR(ts) {
    var d = new Date(ts || Date.now());
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '.' + m + '.' + day;
  }

  function drawOfficialStamp(ctx, cx, cy, line1, line2) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.18);
    ctx.globalAlpha = 0.88;

    var r = 56;
    ctx.strokeStyle = '#C83232';
    ctx.fillStyle = 'rgba(200, 50, 50, 0.06)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r - 11, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#C83232';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 22px ' + FONT_KR;
    ctx.fillText(line1, 0, -14);

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-36, 4);
    ctx.lineTo(36, 4);
    ctx.stroke();

    ctx.font = '900 26px ' + FONT_KR;
    ctx.fillText(line2, 0, 26);

    ctx.restore();
  }

  function renderCertificateCanvas(payload) {
    var tiersApi = global.NumberMemoryTiers;
    var digits = Math.max(0, Math.floor(payload.digits || 0));
    var bestDigits = Math.max(digits, Math.floor(payload.bestDigits || 0));
    var mode = payload.mode === 'hardcore' ? 'hardcore' : 'normal';
    var nickname = (payload.nickname || '').trim() || '익명 도전자';
    var ts = payload.timestamp || Date.now();
    var tier = tiersApi.getTierForDigits(digits);
    var certCode = payload.certCode || tiersApi.makeCertCode(digits, mode, ts);
    var lastDiff = payload.lastDiff || null;

    var W = 1080;
    var H = 1350;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    // Outer midnight mat background
    var bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#0B1020');
    bgGrad.addColorStop(0.55, '#111A30');
    bgGrad.addColorStop(1, '#09111E');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle geometric accent glows on mat
    ctx.save();
    ctx.globalAlpha = 0.16;
    var g1 = ctx.createRadialGradient(180, 140, 20, 180, 140, 420);
    g1.addColorStop(0, '#38F2AF');
    g1.addColorStop(1, 'transparent');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);
    var g2 = ctx.createRadialGradient(930, 1200, 20, 930, 1200, 460);
    g2.addColorStop(0, '#FFB830');
    g2.addColorStop(1, 'transparent');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Main cream certificate sheet
    var mx = 52;
    var my = 52;
    var mw = W - mx * 2;
    var mh = H - my * 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 42;
    ctx.shadowOffsetY = 18;
    roundRect(ctx, mx, my, mw, mh, 28);
    ctx.fillStyle = '#FBF8F0';
    ctx.fill();
    ctx.restore();

    // Clip watermark inside certificate
    ctx.save();
    roundRect(ctx, mx, my, mw, mh, 28);
    ctx.clip();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.42);
    ctx.fillStyle = 'rgba(19, 32, 59, 0.03)';
    ctx.font = '800 34px ' + FONT_MONO;
    ctx.textAlign = 'center';
    for (var wy = -900; wy <= 900; wy += 120) {
      for (var wx = -900; wx <= 900; wx += 360) {
        ctx.fillText('MEMEZIP LAB · VERIFIED', wx, wy);
      }
    }
    ctx.restore();

    // Double engraved borders
    roundRect(ctx, mx + 22, my + 22, mw - 44, mh - 44, 18);
    ctx.strokeStyle = '#14223D';
    ctx.lineWidth = 4;
    ctx.stroke();

    roundRect(ctx, mx + 34, my + 34, mw - 68, mh - 68, 12);
    ctx.strokeStyle = '#C79B3B';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Corner rosettes
    drawCornerRosette(ctx, mx + 62, my + 62, 16, '#C79B3B');
    drawCornerRosette(ctx, mx + mw - 62, my + 62, 16, '#C79B3B');
    drawCornerRosette(ctx, mx + 62, my + mh - 62, 16, '#C79B3B');
    drawCornerRosette(ctx, mx + mw - 62, my + mh - 62, 16, '#C79B3B');

    // Top metadata pill
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    roundRect(ctx, W / 2 - 210, 124, 420, 44, 22);
    ctx.fillStyle = '#14223D';
    ctx.fill();
    ctx.fillStyle = '#E8C978';
    ctx.font = '700 21px ' + FONT_MONO;
    ctx.fillText('NO. ' + certCode, W / 2, 146);

    // Certificate main title
    ctx.fillStyle = '#14223D';
    ctx.font = '900 62px ' + FONT_KR;
    ctx.fillText('기억력 검정 인증서', W / 2, 228);

    ctx.fillStyle = '#52607A';
    ctx.font = '600 26px ' + FONT_KR;
    ctx.fillText('인간 기억력 한계 테스트 · 숫자 플래시 부문', W / 2, 286);

    // Gold divider
    ctx.strokeStyle = '#C79B3B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(190, 326);
    ctx.lineTo(W - 190, 326);
    ctx.stroke();

    // Examinee name line
    ctx.fillStyle = '#64748B';
    ctx.font = '600 24px ' + FONT_KR;
    ctx.fillText('응시자 성명', W / 2, 376);
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 40px ' + FONT_KR;
    ctx.fillText(nickname, W / 2, 424);

    // Hero Tier & Digits Box
    var boxX = 118;
    var boxY = 472;
    var boxW = W - boxX * 2;
    var boxH = 310;
    roundRect(ctx, boxX, boxY, boxW, boxH, 24);
    var heroGrad = ctx.createLinearGradient(boxX, boxY, boxX + boxW, boxY + boxH);
    heroGrad.addColorStop(0, '#101B33');
    heroGrad.addColorStop(1, '#192A4C');
    ctx.fillStyle = heroGrad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#C79B3B';
    ctx.stroke();

    // Mode + Rank pills inside hero
    var modeLabel = mode === 'hardcore' ? '찰나 플래시 ×0.6' : '일반 플래시';
    roundRect(ctx, W / 2 - 220, boxY + 26, 200, 42, 21);
    ctx.fillStyle = mode === 'hardcore' ? 'rgba(255, 77, 109, 0.22)' : 'rgba(56, 242, 175, 0.18)';
    ctx.fill();
    ctx.fillStyle = mode === 'hardcore' ? '#FF8EA2' : '#5CF5BF';
    ctx.font = '700 21px ' + FONT_KR;
    ctx.fillText(modeLabel, W / 2 - 120, boxY + 47);

    roundRect(ctx, W / 2 + 12, boxY + 26, 208, 42, 21);
    ctx.fillStyle = 'rgba(232, 201, 120, 0.2)';
    ctx.fill();
    ctx.fillStyle = '#F2D588';
    ctx.font = '700 21px ' + FONT_KR;
    ctx.fillText(tier.badge + ' · 추정 상위 ' + tier.topPercent + '%', W / 2 + 116, boxY + 47);

    // Big Digit Record (optically centered pair for 1-digit through 2-digit values)
    var numStr = String(digits);
    ctx.font = '900 120px ' + FONT_MONO;
    var numW = ctx.measureText(numStr).width;
    ctx.font = '800 44px ' + FONT_KR;
    var unitW = ctx.measureText('자리').width;
    var pairGap = 14;
    var pairStartX = (W - (numW + pairGap + unitW)) / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38F2AF';
    ctx.font = '900 120px ' + FONT_MONO;
    ctx.fillText(numStr, pairStartX, boxY + 150);
    ctx.fillStyle = '#DCE6F5';
    ctx.font = '800 44px ' + FONT_KR;
    ctx.fillText('자리', pairStartX + numW + pairGap, boxY + 162);
    ctx.textAlign = 'center';

    // Tier title
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 48px ' + FONT_KR;
    ctx.fillText(tier.name, W / 2, boxY + 252);

    // 3 compact stat tiles
    var statY = 816;
    var statGap = 20;
    var statW = (boxW - statGap * 2) / 3;
    var stats = [
      { label: '이번 기록', value: digits + '자리' },
      { label: '역대 최고', value: bestDigits + '자리' },
      { label: '검정 일자', value: formatDateKR(ts) }
    ];
    for (var s = 0; s < stats.length; s++) {
      var sx = boxX + s * (statW + statGap);
      roundRect(ctx, sx, statY, statW, 108, 16);
      ctx.fillStyle = '#F1ECE0';
      ctx.fill();
      ctx.strokeStyle = '#DDD2B8';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#64748B';
      ctx.font = '700 20px ' + FONT_KR;
      ctx.fillText(stats[s].label, sx + statW / 2, statY + 34);

      ctx.fillStyle = '#14223D';
      ctx.font = '900 32px ' + FONT_MONO;
      ctx.fillText(stats[s].value, sx + statW / 2, statY + 74);
    }

    // Tier progression bar (금붕어 → 암산왕 → 인간 SSD → 양자 두뇌)
    var barX = boxX + 24;
    var barY = 974;
    var barW = boxW - 48;
    ctx.fillStyle = '#475569';
    ctx.font = '700 21px ' + FONT_KR;
    ctx.textAlign = 'left';
    ctx.fillText('기억력 티어 위치', barX, barY - 22);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#14223D';
    ctx.fillText(digits + ' / 15+ 자리', barX + barW, barY - 22);

    // Track
    roundRect(ctx, barX, barY, barW, 18, 9);
    ctx.fillStyle = '#DFD7C4';
    ctx.fill();

    var progress = Math.max(0.04, Math.min(1, digits / 15));
    roundRect(ctx, barX, barY, barW * progress, 18, 9);
    var pGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    pGrad.addColorStop(0, '#E07A5F');
    pGrad.addColorStop(0.5, '#4F46E5');
    pGrad.addColorStop(1, '#059669');
    ctx.fillStyle = pGrad;
    ctx.fill();

    // Pointer dot
    var px = barX + barW * progress;
    ctx.beginPath();
    ctx.arc(px, barY + 9, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#14223D';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, barY + 9, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#38F2AF';
    ctx.fill();

    // Milestone labels
    ctx.textAlign = 'center';
    ctx.font = '700 18px ' + FONT_KR;
    ctx.fillStyle = '#64748B';
    var marks = [
      { ratio: 0.06, text: '금붕어' },
      { ratio: 0.33, text: '평범 뇌' },
      { ratio: 0.53, text: '암산왕' },
      { ratio: 0.74, text: '인간 SSD' },
      { ratio: 0.96, text: '양자 두뇌' }
    ];
    for (var m = 0; m < marks.length; m++) {
      ctx.fillText(marks[m].text, barX + barW * marks[m].ratio, barY + 42);
    }

    // Mini diff strip if player failed a round
    if (lastDiff && lastDiff.cells && lastDiff.cells.length > 0) {
      var stripY = 1072;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748B';
      ctx.font = '700 19px ' + FONT_KR;
      ctx.fillText('마지막 도전(' + lastDiff.total + '자리) 일치 현황', W / 2, stripY - 12);

      var count = Math.min(lastDiff.cells.length, 18);
      var dotSize = count > 13 ? 26 : 32;
      var dotGap = count > 13 ? 6 : 8;
      var totalW = count * dotSize + (count - 1) * dotGap;
      var startX = (W - totalW) / 2;

      for (var d = 0; d < count; d++) {
        var cell = lastDiff.cells[d];
        var dx = startX + d * (dotSize + dotGap);
        roundRect(ctx, dx, stripY + 6, dotSize, dotSize, 8);
        if (cell.status === 'match') {
          ctx.fillStyle = '#D1FAE5';
          ctx.strokeStyle = '#059669';
        } else {
          ctx.fillStyle = '#FFE4E6';
          ctx.strokeStyle = '#E11D48';
        }
        ctx.lineWidth = 2;
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = cell.status === 'match' ? '#065F46' : '#9F1239';
        ctx.font = '800 19px ' + FONT_MONO;
        ctx.fillText(cell.status === 'match' ? '✓' : '×', dx + dotSize / 2, stripY + 6 + dotSize / 2 + 1);
      }
    }

    // Witty quote (kept clear of the official stamp on the right)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1E293B';
    ctx.font = '700 24px ' + FONT_KR;
    var quoteLines = wrapKoreanText(ctx, '“' + tier.comment + '”', boxW - 230);
    var qStartY = lastDiff && lastDiff.cells ? 1152 : 1110;
    for (var q = 0; q < quoteLines.length; q++) {
      ctx.fillText(quoteLines[q], boxX + 20, qStartY + q * 33);
    }

    // Official red stamp
    drawOfficialStamp(ctx, W - 184, 1142, '검정완료', '인증필');

    // Bottom official issuer line
    ctx.strokeStyle = '#DFD7C4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(118, 1218);
    ctx.lineTo(W - 118, 1218);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#14223D';
    ctx.font = '800 21px ' + FONT_MONO;
    ctx.fillText('memezip.me · 숫자 플래시 검정소', 124, 1246);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#7A869A';
    ctx.font = '600 17px ' + FONT_KR;
    ctx.fillText('※ 등급·백분위는 오락용 자체 기준입니다', W - 124, 1246);

    return canvas;
  }

  function downloadCanvasPng(canvas, filename) {
    return new Promise(function (resolve, reject) {
      var safeName = filename || 'memory-certificate.png';
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (!blob) {
            reject(new Error('PNG blob 생성 실패'));
            return;
          }
          var url = URL.createObjectURL(blob);
          var link = document.createElement('a');
          link.href = url;
          link.download = safeName;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(function () {
            URL.revokeObjectURL(url);
          }, 1500);
          resolve({ blob: blob, url: url, filename: safeName });
        }, 'image/png');
      } else {
        try {
          var dataUrl = canvas.toDataURL('image/png');
          var link = document.createElement('a');
          link.href = dataUrl;
          link.download = safeName;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          resolve({ dataUrl: dataUrl, filename: safeName });
        } catch (err) {
          reject(err);
        }
      }
    });
  }

  global.NumberMemoryCard = {
    renderCertificateCanvas: renderCertificateCanvas,
    downloadCanvasPng: downloadCanvasPng
  };
})(window);
