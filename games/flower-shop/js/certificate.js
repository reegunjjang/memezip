/* ==========================================================================
   동네 꽃집 — 1080×1350 Shareable Florist Certificate PNG Generator
   Pure HTML5 Canvas · 100% Offline · Zero External Assets
   ========================================================================== */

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

  function drawBouquetIllustration(ctx, cx, cy, scale = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Soft halo behind bouquet
    const halo = ctx.createRadialGradient(0, -10, 12, 0, -10, 145);
    halo.addColorStop(0, 'rgba(255, 250, 238, 0.95)');
    halo.addColorStop(0.7, 'rgba(242, 224, 196, 0.45)');
    halo.addColorStop(1, 'rgba(242, 224, 196, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -10, 145, 0, Math.PI * 2);
    ctx.fill();

    // Back Kraft/Pink wrap cone
    ctx.beginPath();
    ctx.moveTo(0, 138);
    ctx.lineTo(-104, -30);
    ctx.lineTo(-42, -96);
    ctx.lineTo(0, -68);
    ctx.lineTo(42, -96);
    ctx.lineTo(104, -30);
    ctx.closePath();
    ctx.fillStyle = '#F3C0CB';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#B86E7F';
    ctx.stroke();

    // Inner cream liner
    ctx.beginPath();
    ctx.moveTo(0, 125);
    ctx.lineTo(-84, -22);
    ctx.lineTo(-34, -76);
    ctx.lineTo(0, -52);
    ctx.lineTo(34, -76);
    ctx.lineTo(84, -22);
    ctx.closePath();
    ctx.fillStyle = '#FFF5F7';
    ctx.fill();

    // Foliage & Stems
    const stems = [
      [-64, -28], [-32, -56], [0, -62], [32, -56], [64, -28], [-18, -24], [22, -24]
    ];
    stems.forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(sx, sy + 14);
      ctx.quadraticCurveTo(sx * 0.45, 16, 0, 74);
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#3F7A52';
      ctx.stroke();

      ctx.save();
      ctx.translate(sx * 0.65, sy * 0.35 + 10);
      ctx.rotate(sx < 0 ? -0.5 : 0.5);
      ctx.fillStyle = '#53996A';
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Baby's breath stars
    const breathCoords = [[-72, -46], [-56, -68], [58, -68], [72, -44], [0, -86], [-20, -78], [22, -78]];
    breathCoords.forEach(([bx, by]) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#7FB5C9';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(bx, by, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F4CF6A';
      ctx.beginPath();
      ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Sunflower (left-top)
    const drawSunflower = (x, y, r) => {
      ctx.save();
      ctx.translate(x, y);
      for (let i = 0; i < 12; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 6);
        ctx.fillStyle = '#F4B41A';
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.85, r * 0.28, r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#5D3A22';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Tulip (right-top)
    const drawTulip = (x, y, s, rot) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(s, s);
      ctx.fillStyle = '#F08A5D';
      ctx.beginPath();
      ctx.moveTo(-18, -14);
      ctx.bezierCurveTo(-20, 10, -10, 20, 0, 20);
      ctx.bezierCurveTo(10, 20, 20, 10, 18, -14);
      ctx.lineTo(8, -4);
      ctx.lineTo(0, -22);
      ctx.lineTo(-8, -4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FCA97E';
      ctx.beginPath();
      ctx.moveTo(-9, -10);
      ctx.quadraticCurveTo(0, 24, 9, -10);
      ctx.lineTo(0, -22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    // Rose (center & accents)
    const drawRose = (x, y, r) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = '#BD2031';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#D93848';
      ctx.beginPath();
      ctx.arc(-r * 0.3, -r * 0.15, r * 0.62, 0, Math.PI * 2);
      ctx.arc(r * 0.32, -r * 0.1, r * 0.58, 0, Math.PI * 2);
      ctx.arc(0, r * 0.25, r * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFA8B1';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.36, 0.3, Math.PI * 1.75);
      ctx.stroke();
      ctx.restore();
    };

    drawSunflower(-44, -46, 22);
    drawTulip(46, -44, 1.15, 0.26);
    drawRose(0, -48, 25);
    drawRose(-26, -16, 22);
    drawRose(28, -16, 22);

    // Front wrapping fold
    ctx.beginPath();
    ctx.moveTo(-72, 10);
    ctx.lineTo(0, 82);
    ctx.lineTo(72, 10);
    ctx.lineTo(36, 134);
    ctx.lineTo(-36, 134);
    ctx.closePath();
    ctx.fillStyle = '#F5C4CE';
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#B86E7F';
    ctx.stroke();

    // Gold Ribbon Bow
    ctx.fillStyle = '#DCA32C';
    ctx.strokeStyle = '#96650D';
    ctx.lineWidth = 2.4;
    // Tails
    ctx.beginPath();
    ctx.moveTo(-4, 72);
    ctx.lineTo(-30, 128);
    ctx.lineTo(-14, 122);
    ctx.lineTo(0, 78);
    ctx.lineTo(14, 122);
    ctx.lineTo(30, 128);
    ctx.lineTo(4, 72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Loops
    ctx.beginPath();
    ctx.ellipse(-28, 66, 26, 15, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(28, 66, 26, 15, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Center knot
    ctx.fillStyle = '#F7D77E';
    ctx.beginPath();
    ctx.arc(0, 68, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function wrapKoreanText(ctx, text, maxWidth) {
    const words = String(text || '').split(' ');
    const lines = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function renderCertificateCanvas(canvas, payload) {
    if (!canvas) return;
    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const sans = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    const serif = '"Noto Serif CJK KR", "Batang", Georgia, serif';

    // 1. Archival warm paper background
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#FCF8F0');
    bgGrad.addColorStop(0.5, '#F8F0E2');
    bgGrad.addColorStop(1, '#F2E5CF');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle botanical corner wash
    const topGlow = ctx.createRadialGradient(180, 160, 20, 180, 160, 380);
    topGlow.addColorStop(0, 'rgba(244, 180, 26, 0.13)');
    topGlow.addColorStop(1, 'rgba(244, 180, 26, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, W, H);

    const btmGlow = ctx.createRadialGradient(900, 1150, 20, 900, 1150, 420);
    btmGlow.addColorStop(0, 'rgba(47, 107, 79, 0.11)');
    btmGlow.addColorStop(1, 'rgba(47, 107, 79, 0)');
    ctx.fillStyle = btmGlow;
    ctx.fillRect(0, 0, W, H);

    // 2. Double decorative gold-sage border
    roundRect(ctx, 44, 44, W - 88, H - 88, 28);
    ctx.strokeStyle = '#2F6B4F';
    ctx.lineWidth = 5;
    ctx.stroke();

    roundRect(ctx, 64, 64, W - 128, H - 128, 20);
    ctx.strokeStyle = '#D4A23A';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Corner botanical dots
    [[92, 92], [W - 92, 92], [92, H - 92], [W - 92, H - 92]].forEach(([x, y]) => {
      ctx.fillStyle = '#D4A23A';
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2F6B4F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.stroke();
    });

    // 3. Header Seal & Title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2F6B4F';
    ctx.font = `800 26px ${sans}`;
    ctx.fillText('SUNSHINE ALLEY FLORIST · 햇살 골목 꽃집 공식 인증', W / 2, 134);

    ctx.fillStyle = '#2D211B';
    ctx.font = `900 66px ${serif}`;
    ctx.fillText('플로리스트 인증서', W / 2, 214);

    // Thin divider with diamond
    ctx.strokeStyle = '#D4A23A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(220, 248);
    ctx.lineTo(490, 248);
    ctx.moveTo(590, 248);
    ctx.lineTo(860, 248);
    ctx.stroke();
    ctx.fillStyle = '#D93848';
    ctx.beginPath();
    ctx.moveTo(W / 2, 236);
    ctx.lineTo(W / 2 + 12, 248);
    ctx.lineTo(W / 2, 260);
    ctx.lineTo(W / 2 - 12, 248);
    ctx.closePath();
    ctx.fill();

    // 4. Bouquet Illustration + Gold Wax Grade Seal
    drawBouquetIllustration(ctx, W / 2, 412, 1.15);

    // Wax Seal Badge (Right of bouquet)
    const sx = 815;
    const sy = 380;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = '#D49B2A';
    ctx.beginPath();
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI * 2) / 20;
      const rad = i % 2 === 0 ? 78 : 68;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2D211B';
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F7D77E';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#F7D77E';
    ctx.font = `900 50px ${sans}`;
    ctx.fillText(payload.rankGrade || 'A', 0, 14);
    ctx.font = `700 16px ${sans}`;
    ctx.fillText('GRADE', 0, 36);
    ctx.restore();

    // 5. Recipient Name & Rank Title
    const playerName = (payload.playerName || '햇살 플로리스트').trim() || '햇살 플로리스트';
    ctx.fillStyle = '#685549';
    ctx.font = `700 24px ${sans}`;
    ctx.fillText('성 명', W / 2, 608);

    ctx.fillStyle = '#2D211B';
    ctx.font = `900 54px ${serif}`;
    ctx.fillText(playerName, W / 2, 672);

    // Rank Pill
    const rankTitle = payload.rankTitle || '인기 만점 동네 플로리스트';
    roundRect(ctx, 210, 700, 660, 58, 29);
    ctx.fillStyle = '#2F6B4F';
    ctx.fill();
    ctx.fillStyle = '#FFFDF8';
    ctx.font = `800 28px ${sans}`;
    ctx.fillText(`★ ${rankTitle} ★`, W / 2, 739);

    // Mode subtitle
    ctx.fillStyle = '#7A6355';
    ctx.font = `700 25px ${sans}`;
    ctx.fillText(payload.modeLabel || '기념일 캠페인 & 무한 모드 종합 기록', W / 2, 804);

    // 6. 4 KPI Cards (2x2 Grid)
    const stats = [
      { label: '최고 · 누적 매출', value: `₩ ${Number(payload.money || 0).toLocaleString('ko-KR')}`, accent: '#2F6B4F' },
      { label: '완성 꽃다발', value: `${payload.bouquets || 0} 다발`, accent: '#D93848' },
      { label: '퍼펙트 정확도', value: `${payload.accuracy || 0}%`, accent: '#C68A18' },
      { label: '최고 연속 콤보', value: `${payload.maxCombo || 0} COMBO`, accent: '#6B4E9B' }
    ];

    const cardW = 420;
    const cardH = 128;
    const gapX = 36;
    const gapY = 24;
    const startX = (W - (cardW * 2 + gapX)) / 2;
    const startY = 838;

    stats.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);

      roundRect(ctx, x, y, cardW, cardH, 20);
      ctx.fillStyle = '#FFFDF8';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#DFCDB4';
      ctx.stroke();

      // Left color tab
      roundRect(ctx, x + 16, y + 26, 8, cardH - 52, 4);
      ctx.fillStyle = st.accent;
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#7C685A';
      ctx.font = `700 22px ${sans}`;
      ctx.fillText(st.label, x + 42, y + 50);

      ctx.fillStyle = '#2D211B';
      ctx.font = `900 40px ${sans}`;
      ctx.fillText(st.value, x + 42, y + 102);
    });

    // 7. Evaluation Quote Box
    roundRect(ctx, 102, 1138, W - 204, 88, 18);
    ctx.fillStyle = '#FDF4DB';
    ctx.fill();
    ctx.strokeStyle = '#E5C474';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#533B1D';
    ctx.font = `700 24px ${sans}`;
    const commentLines = wrapKoreanText(ctx, `"${payload.comment || '기념일 꽃다발 포장의 진정한 장인입니다.'}"`, W - 260);
    if (commentLines.length === 1) {
      ctx.fillText(commentLines[0], W / 2, 1190);
    } else {
      ctx.fillText(commentLines[0], W / 2, 1175);
      ctx.fillText(commentLines[1], W / 2, 1207);
    }

    // 8. Footer Certificate Number & Date
    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
    const certNo = `NO. FSH-${now.getFullYear()}-${String((payload.bouquets || 1) * 137 + (payload.maxCombo || 1) * 29).slice(-4).padStart(4, '0')}`;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#7C685A';
    ctx.font = `700 20px ${sans}`;
    ctx.fillText(`발급일 ${dateStr} · ${certNo}`, 132, 1264);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#2F6B4F';
    ctx.font = `800 20px ${sans}`;
    ctx.fillText('동네 꽃집: 기념일 꽃다발 고속 포장 타이쿤', W - 132, 1264);
  }

  function downloadCertificatePNG(canvas, fileName = 'florist-certificate.png') {
    return new Promise((resolve) => {
      if (!canvas) {
        resolve(false);
        return;
      }
      const triggerLink = (href, revokeLater) => {
        const a = document.createElement('a');
        a.href = href;
        a.download = fileName;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          a.remove();
          if (revokeLater) URL.revokeObjectURL(href);
        }, 400);
        resolve(true);
      };

      if (typeof canvas.toBlob === 'function') {
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            triggerLink(url, true);
          } else {
            triggerLink(canvas.toDataURL('image/png'), false);
          }
        }, 'image/png');
      } else {
        triggerLink(canvas.toDataURL('image/png'), false);
      }
    });
  }

  global.FloristCertificate = {
    renderCertificateCanvas,
    downloadCertificatePNG
  };
})(window);
