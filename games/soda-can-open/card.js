/* 1080x1350 '탄산 소믈리에 인증서' PNG generator. Zero external requests. */
(function (root) {
  'use strict';

  const FONT_FAMILY = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawMiniCan(ctx, cx, cy, scale, flavor, exploded) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    if (exploded) {
      // Foam splatter backdrop
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const rad = 58 + (i % 3) * 18;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * rad, Math.sin(ang) * rad - 18, 22 + (i % 4) * 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.rotate(-0.22);
    }

    // Soft drop shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 82, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Can body
    const bodyGrad = ctx.createLinearGradient(-46, 0, 46, 0);
    bodyGrad.addColorStop(0, flavor.bodyC);
    bodyGrad.addColorStop(0.28, flavor.bodyA);
    bodyGrad.addColorStop(0.54, '#ffffff');
    bodyGrad.addColorStop(0.72, flavor.bodyB);
    bodyGrad.addColorStop(1, flavor.bodyC);

    roundRectPath(ctx, -46, -68, 92, 146, 16);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    // Band stripe
    ctx.save();
    roundRectPath(ctx, -44, -22, 88, 52, 6);
    ctx.fillStyle = flavor.band;
    ctx.fill();
    ctx.fillStyle = flavor.ink;
    ctx.font = `900 18px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(flavor.name, 0, 5);
    ctx.restore();

    // Top metallic rim
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(0, -68, 44, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.ellipse(0, -68, 36, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pull-tab
    ctx.save();
    ctx.translate(0, -70);
    if (exploded) {
      ctx.rotate(-0.8);
      ctx.translate(-8, -14);
    }
    roundRectPath(ctx, -12, -16, 24, 16, 6);
    ctx.fillStyle = '#f1f5f9';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();
    ctx.restore();

    // Fizz puff or crown
    if (!exploded) {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      const puffs = [[-16, -96, 9], [0, -106, 12], [18, -94, 8], [-2, -124, 6], [14, -116, 5]];
      for (const [px, py, pr] of puffs) {
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Burst foam crown
      ctx.fillStyle = '#fff';
      const puffs = [[-22, -96, 18], [4, -110, 24], [26, -90, 17], [-34, -76, 13], [36, -72, 14]];
      for (const [px, py, pr] of puffs) {
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(14,165,233,0.28)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Specular shine
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    roundRectPath(ctx, -30, -52, 10, 114, 5);
    ctx.fill();

    ctx.restore();
  }

  function wrapKoreanText(ctx, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let current = '';
    for (const w of words) {
      const test = current ? current + ' ' + w : w;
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

  function drawCertificate(canvas, info) {
    const ctx = canvas.getContext('2d');
    const W = 1080;
    const H = 1350;
    const scaleX = canvas.width / W;
    const scaleY = canvas.height / H;

    ctx.save();
    ctx.scale(scaleX, scaleY);

    // Paper cream-teal background gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fffdf7');
    bg.addColorStop(0.55, '#f2fbff');
    bg.addColorStop(1, '#fff6ea');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Soft floating background bubbles
    const bubbles = [
      [110, 170, 62, 'rgba(14,165,233,0.08)'],
      [965, 220, 88, 'rgba(245,158,11,0.09)'],
      [140, 1140, 74, 'rgba(16,185,129,0.08)'],
      [940, 1160, 96, 'rgba(255,93,71,0.08)'],
      [540, 670, 290, 'rgba(14,165,233,0.04)'],
      [250, 420, 34, 'rgba(2,132,199,0.07)'],
      [850, 540, 44, 'rgba(245,158,11,0.08)'],
      [810, 910, 36, 'rgba(16,185,129,0.09)']
    ];
    for (const [bx, by, br, col] of bubbles) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer ornate double border
    roundRectPath(ctx, 42, 42, W - 84, H - 84, 34);
    ctx.strokeStyle = '#0f3047';
    ctx.lineWidth = 10;
    ctx.stroke();

    roundRectPath(ctx, 64, 64, W - 128, H - 128, 22);
    ctx.strokeStyle = info.streak >= 8 ? '#d97706' : '#0284c7';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Corner diamonds
    const corners = [[88, 88], [W - 88, 88], [88, H - 88], [W - 88, H - 88]];
    ctx.fillStyle = info.streak >= 8 ? '#d97706' : '#0284c7';
    for (const [cx, cy] of corners) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-10, -10, 20, 20);
      ctx.restore();
    }

    // Header pill
    roundRectPath(ctx, 310, 108, 460, 54, 27);
    ctx.fillStyle = '#0f3047';
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.font = `900 24px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MEMEZIP · 공식 감정 발급서', W / 2, 136);

    // Title
    ctx.fillStyle = '#0f2940';
    ctx.font = `900 72px ${FONT_FAMILY}`;
    ctx.fillText('탄산 소믈리에 인증서', W / 2, 238);

    // Divider line with wave dot
    ctx.strokeStyle = 'rgba(15, 41, 64, 0.2)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(150, 296);
    ctx.lineTo(W - 150, 296);
    ctx.stroke();

    // Subtitle label
    ctx.fillStyle = '#475569';
    ctx.font = `700 28px ${FONT_FAMILY}`;
    ctx.fillText('위 도전자는 흔들린 탄산 캔 앞에서 탁월한 평정심을 입증하여', W / 2, 344);
    ctx.fillText('아래와 같이 공식 등급을 수여합니다.', W / 2, 384);

    // Center hero card area (Mini Can + Grade emblem)
    roundRectPath(ctx, 118, 434, W - 236, 360, 30);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 41, 64, 0.14)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Left: miniature can
    const flavor = info.lastFlavor || root.SODA_DATA.FLAVORS[0];
    drawMiniCan(ctx, 315, 628, 1.48, flavor, info.streak === 0);

    // Right: grade badge + streak
    const badgeX = 695;
    const badgeY = 532;
    ctx.fillStyle = info.grade.color;
    roundRectPath(ctx, badgeX - 96, badgeY - 62, 192, 124, 30);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 76px ${FONT_FAMILY}`;
    ctx.fillText(info.grade.code, badgeX, badgeY + 4);

    ctx.fillStyle = '#0f2940';
    ctx.font = `900 44px ${FONT_FAMILY}`;
    ctx.fillText(info.grade.title, badgeX, 648);

    ctx.fillStyle = '#0284c7';
    ctx.font = `900 56px ${FONT_FAMILY}`;
    ctx.fillText(`연속 개봉 ${info.streak}캔`, badgeX, 728);

    // Quote ribbon
    roundRectPath(ctx, 118, 828, W - 236, 110, 22);
    ctx.fillStyle = '#e0f2fe';
    ctx.fill();
    ctx.fillStyle = '#0c4a6e';
    ctx.font = `800 31px ${FONT_FAMILY}`;
    const qLines = wrapKoreanText(ctx, `“${info.grade.quote}”`, W - 300);
    if (qLines.length === 1) {
      ctx.fillText(qLines[0], W / 2, 884);
    } else {
      ctx.fillText(qLines[0], W / 2, 864);
      ctx.fillText(qLines[1], W / 2, 906);
    }

    // 4 Stat boxes
    const stats = [
      ['총 점수', info.score.toLocaleString()],
      ['완벽 개봉', `${info.perfectCount}회`],
      ['진정 톡톡', `${info.tapCount}회`],
      ['최고 기록', `${info.bestStreak}캔 (${info.bestGrade})`]
    ];
    const boxW = 198;
    const gap = 18;
    const startX = (W - (boxW * 4 + gap * 3)) / 2;
    const boxY = 972;

    stats.forEach(([label, val], idx) => {
      const bx = startX + idx * (boxW + gap);
      roundRectPath(ctx, bx, boxY, boxW, 128, 22);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 41, 64, 0.14)';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.font = `700 24px ${FONT_FAMILY}`;
      ctx.fillText(label, bx + boxW / 2, boxY + 42);

      ctx.fillStyle = '#0f2940';
      ctx.font = `900 30px ${FONT_FAMILY}`;
      ctx.fillText(val, bx + boxW / 2, boxY + 88);
    });

    // Rotated official seal stamp
    ctx.save();
    ctx.translate(840, 1185);
    ctx.rotate(-0.18);
    ctx.strokeStyle = info.streak > 0 ? '#dc2626' : '#64748b';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = info.streak > 0 ? '#dc2626' : '#64748b';
    ctx.font = `900 23px ${FONT_FAMILY}`;
    ctx.fillText(info.streak > 0 ? '무폭발 인증' : '폭발 주의', 0, -12);
    ctx.font = `800 18px ${FONT_FAMILY}`;
    ctx.fillText(info.streak > 0 ? 'PASS' : 'RETRY', 0, 20);
    ctx.restore();

    // Footer date & watermark
    const d = new Date();
    const dateStr = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#334155';
    ctx.font = `800 28px ${FONT_FAMILY}`;
    ctx.fillText(`발급일: ${dateStr}`, 128, 1172);
    ctx.fillStyle = '#64748b';
    ctx.font = `700 24px ${FONT_FAMILY}`;
    ctx.fillText('탄산 캔 따기: 거품 폭발 피하기 · memezip.me', 128, 1216);

    ctx.restore();
  }

  function downloadCertificate(info) {
    return new Promise((resolve) => {
      const off = document.createElement('canvas');
      off.width = 1080;
      off.height = 1350;
      drawCertificate(off, info);
      const filename = `탄산-소믈리에-인증서-${info.streak}연승.png`;

      const triggerDownload = (url, revoke) => {
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        if (revoke) setTimeout(() => URL.revokeObjectURL(url), 4000);
        resolve({ filename, width: off.width, height: off.height });
      };

      if (off.toBlob) {
        off.toBlob((blob) => {
          if (blob) {
            triggerDownload(URL.createObjectURL(blob), true);
          } else {
            triggerDownload(off.toDataURL('image/png'), false);
          }
        }, 'image/png');
      } else {
        triggerDownload(off.toDataURL('image/png'), false);
      }
    });
  }

  root.SODA_CARD = {
    drawCertificate,
    downloadCertificate
  };
})(window);
