/* 1080x1350 Certificate PNG generator ('자판기 구조대장 인증서') */
(function (global) {
  'use strict';

  const CERT_W = 1080;
  const CERT_H = 1350;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function formatDateKR(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}.${m}.${day}`;
  }

  function fileStamp(d) {
    return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  }

  function drawMiniVending(ctx, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Soft glow behind machine
    const glow = ctx.createRadialGradient(0, 0, 18, 0, 0, 130);
    glow.addColorStop(0, 'rgba(255, 203, 71, 0.36)');
    glow.addColorStop(1, 'rgba(255, 203, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 130, 0, Math.PI * 2);
    ctx.fill();

    // Machine body
    roundRect(ctx, -64, -84, 128, 168, 14);
    const bg = ctx.createLinearGradient(-64, 0, 64, 0);
    bg.addColorStop(0, '#c8312e');
    bg.addColorStop(0.5, '#e84c47');
    bg.addColorStop(1, '#a92522');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#6c1816';
    ctx.stroke();

    // Siren beacon
    ctx.fillStyle = '#ffcb47';
    roundRect(ctx, -18, -100, 36, 18, 8);
    ctx.fill();
    ctx.strokeStyle = '#8b5c00';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Showcase glass
    roundRect(ctx, -50, -64, 72, 92, 6);
    ctx.fillStyle = '#dff3f8';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Shelves
    ctx.fillStyle = '#7c93a8';
    ctx.fillRect(-48, -32, 68, 4);
    ctx.fillRect(-48, -1, 68, 4);

    // Colorful mini cans
    const miniColors = ['#ffd43b', '#2ed4b5', '#e03e52', '#ff8da1', '#74c0fc', '#ffcb2b'];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.save();
        ctx.translate(-35 + c * 21, -48 + r * 31);
        if (r === 1 && c === 1) ctx.rotate(0.28);
        roundRect(ctx, -7, -11, 14, 22, 3);
        ctx.fillStyle = miniColors[(r * 3 + c) % miniColors.length];
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Dispense flap
    roundRect(ctx, -48, 38, 68, 30, 5);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.fillStyle = '#2cd4b2';
    ctx.fillRect(-40, 44, 52, 6);

    // Right control panel
    roundRect(ctx, 29, -64, 26, 132, 4);
    ctx.fillStyle = '#24304a';
    ctx.fill();
    ctx.fillStyle = '#2cd4b2';
    ctx.fillRect(34, -52, 16, 12);
    ctx.fillStyle = '#ffcb47';
    ctx.beginPath();
    ctx.arc(42, -24, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(34 + (i % 2) * 9, -8 + Math.floor(i / 2) * 10, 6, 6);
    }

    // Celebratory sparkles
    ctx.fillStyle = '#ffbe0b';
    const stars = [[-86, -54, 10], [88, -38, 12], [-84, 34, 8], [84, 42, 9]];
    stars.forEach(([x, y, s]) => {
      ctx.beginPath();
      ctx.moveTo(x, y - s);
      ctx.lineTo(x + s * 0.32, y - s * 0.32);
      ctx.lineTo(x + s, y);
      ctx.lineTo(x + s * 0.32, y + s * 0.32);
      ctx.lineTo(x, y + s);
      ctx.lineTo(x - s * 0.32, y + s * 0.32);
      ctx.lineTo(x - s, y);
      ctx.lineTo(x - s * 0.32, y - s * 0.32);
      ctx.closePath();
      ctx.fill();
    });

    ctx.restore();
  }

  function renderCertificate(canvas, stats) {
    canvas.width = CERT_W;
    canvas.height = CERT_H;
    const ctx = canvas.getContext('2d');
    const now = stats.date || new Date();
    const serial = `VS-${fileStamp(now)}-${String(stats.score % 9000 + 1000)}`;

    // Warm ivory certificate background
    const bg = ctx.createLinearGradient(0, 0, 0, CERT_H);
    bg.addColorStop(0, '#fffaf0');
    bg.addColorStop(0.5, '#fdf3df');
    bg.addColorStop(1, '#f7e6c4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CERT_W, CERT_H);

    // Subtle diagonal watermark pattern
    ctx.save();
    ctx.fillStyle = 'rgba(196, 148, 56, 0.055)';
    ctx.font = '800 32px "Noto Sans CJK KR", sans-serif';
    ctx.translate(CERT_W / 2, CERT_H / 2);
    ctx.rotate(-0.35);
    for (let y = -800; y <= 800; y += 130) {
      for (let x = -800; x <= 800; x += 360) {
        ctx.fillText('24H 톡톡 자판기', x, y);
      }
    }
    ctx.restore();

    // Outer deep crimson border
    roundRect(ctx, 36, 36, CERT_W - 72, CERT_H - 72, 24);
    ctx.strokeStyle = '#9c2320';
    ctx.lineWidth = 10;
    ctx.stroke();

    // Inner gold ornate border
    roundRect(ctx, 56, 56, CERT_W - 112, CERT_H - 112, 16);
    ctx.strokeStyle = '#c89222';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Corner diamonds
    const corners = [
      [78, 78], [CERT_W - 78, 78],
      [78, CERT_H - 78], [CERT_W - 78, CERT_H - 78],
    ];
    ctx.fillStyle = '#9c2320';
    corners.forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 12);
      ctx.lineTo(cx + 12, cy);
      ctx.lineTo(cx, cy + 12);
      ctx.lineTo(cx - 12, cy);
      ctx.closePath();
      ctx.fill();
    });

    // Top serial & badge
    ctx.fillStyle = '#7a5220';
    ctx.font = '700 24px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`발급번호 ${serial}`, CERT_W / 2, 128);

    // Ribbon pill
    roundRect(ctx, 290, 152, 500, 56, 28);
    ctx.fillStyle = '#9c2320';
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '800 26px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('24H 톡톡 자판기 구조위원회', CERT_W / 2, 189);

    // Main Certificate Title
    ctx.fillStyle = '#2c1710';
    ctx.font = '900 72px "Noto Sans CJK KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('자판기 구조대장', CERT_W / 2, 296);
    ctx.fillStyle = '#b42824';
    ctx.font = '900 56px "Noto Sans CJK KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('공 식  인 증 서', CERT_W / 2, 366);

    // Divider line
    ctx.strokeStyle = '#c89222';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(150, 400);
    ctx.lineTo(CERT_W - 150, 400);
    ctx.stroke();

    // Mini vending machine artwork
    drawMiniVending(ctx, CERT_W / 2, 540, 1.18);

    // Rank & Score panel
    roundRect(ctx, 110, 682, CERT_W - 220, 178, 22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.fill();
    ctx.strokeStyle = '#c89222';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Rank badge circle
    const rkGrad = ctx.createLinearGradient(165, 710, 275, 830);
    rkGrad.addColorStop(0, '#e3413d');
    rkGrad.addColorStop(1, '#9c1c19');
    roundRect(ctx, 152, 712, 120, 120, 26);
    ctx.fillStyle = rkGrad;
    ctx.fill();
    ctx.strokeStyle = '#ffdf7e';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '900 62px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(stats.rank, 212, 774);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#7a5220';
    ctx.font = '700 24px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('수여 칭호', 308, 738);

    ctx.fillStyle = '#2c1710';
    ctx.font = '900 42px "Noto Sans CJK KR", sans-serif';
    ctx.fillText(stats.rankTitle, 308, 788);

    ctx.fillStyle = '#b42824';
    ctx.font = '900 46px "Noto Sans CJK KR", sans-serif';
    ctx.fillText(`${stats.score.toLocaleString('ko-KR')}점`, 308, 840);

    // Proclamation text
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3b2618';
    ctx.font = '600 28px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('위 도전자님은 스프링에 아슬아슬 걸린 캔 음료를', CERT_W / 2, 916);
    ctx.fillText('냉철한 타이밍 톡톡과 1+1 연쇄 낙하로 구출하여', CERT_W / 2, 956);
    ctx.fillText('본 공식 인증서를 영광스럽게 수여합니다.', CERT_W / 2, 996);

    // Stats grid (2x2)
    const cells = [
      { k: '클리어 라운드', v: `${stats.roundsCleared} / 5` },
      { k: '구출한 음료·과자', v: `${stats.rescued}개` },
      { k: '최대 연쇄 낙하', v: `${stats.maxChain}연쇄` },
      { k: '경보 울림 / 퍼펙트', v: `${stats.alarms}회 / ${stats.perfectHits}회` },
    ];
    cells.forEach((cell, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = 110 + col * 440;
      const by = 1034 + row * 82;
      roundRect(ctx, bx, by, 420, 68, 14);
      ctx.fillStyle = 'rgba(156, 35, 32, 0.07)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(156, 35, 32, 0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#70492e';
      ctx.font = '700 22px "Noto Sans CJK KR", sans-serif';
      ctx.fillText(cell.k, bx + 22, by + 43);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#24140d';
      ctx.font = '900 28px "Noto Sans CJK KR", sans-serif';
      ctx.fillText(cell.v, bx + 398, by + 45);
    });

    // Bottom Date & Official Red Seal Stamp
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4a3122';
    ctx.font = '800 28px "Noto Sans CJK KR", sans-serif';
    ctx.fillText(formatDateKR(now), 124, 1248);
    ctx.fillStyle = '#7d5736';
    ctx.font = '600 21px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('memezip.me · 자판기 캔 음료 걸림 탈출', 124, 1282);

    // Traditional Korean square red stamp (직인)
    ctx.save();
    ctx.translate(888, 1248);
    ctx.rotate(-0.08);
    roundRect(ctx, -56, -56, 112, 112, 14);
    ctx.strokeStyle = '#c92323';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = 'rgba(201, 35, 35, 0.09)';
    ctx.fill();
    ctx.fillStyle = '#c92323';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 29px "Noto Sans CJK KR", serif';
    ctx.fillText('자판기', 0, -20);
    ctx.fillText('구조인', 0, 20);
    ctx.restore();

    return {
      filename: `vending-shake-cert-${fileStamp(now)}.png`,
    };
  }

  function downloadCertificate(stats, onDone) {
    const off = document.createElement('canvas');
    const info = renderCertificate(off, stats);
    const trigger = (href) => {
      const a = document.createElement('a');
      a.download = info.filename;
      a.href = href;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => a.remove(), 250);
      if (onDone) onDone(info.filename, CERT_W, CERT_H);
    };

    if (off.toBlob) {
      off.toBlob((blob) => {
        if (!blob) {
          trigger(off.toDataURL('image/png'));
          return;
        }
        const url = URL.createObjectURL(blob);
        trigger(url);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }, 'image/png');
    } else {
      trigger(off.toDataURL('image/png'));
    }
  }

  global.VendingCert = {
    CERT_W,
    CERT_H,
    renderCertificate,
    downloadCertificate,
  };
})(window);
