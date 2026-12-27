/* 1080×1350 '종이비행기 비행 기록증' PNG Generator */
(function () {
  'use strict';

  const FONT = 'system-ui, -apple-system, "Apple SD Gothic Neo", "Noto Sans CJK KR", "Malgun Gothic", sans-serif';

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function formatDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${y}.${m}.${day} ${hh}:${mm}`;
  }

  function buildCertificateCanvas(summary) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Outer sunny-sky backdrop
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#2563c9');
    bg.addColorStop(0.45, '#59a5f5');
    bg.addColorStop(1, '#dbeeff');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle diagonal paper stripes
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = -H; i < W + H; i += 84) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 32, 0);
      ctx.lineTo(i + 32 - H * 0.45, H);
      ctx.lineTo(i - H * 0.45, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Main certificate sheet
    const pad = 54;
    const cx = pad;
    const cy = pad;
    const cw = W - pad * 2;
    const ch = H - pad * 2;

    ctx.save();
    ctx.shadowColor = 'rgba(13, 35, 71, 0.25)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = '#fffdf7';
    roundRect(ctx, cx, cy, cw, ch, 40);
    ctx.fill();
    ctx.restore();

    // Inner double-line frame
    ctx.strokeStyle = '#cfe2fa';
    ctx.lineWidth = 4;
    roundRect(ctx, cx + 24, cy + 24, cw - 48, ch - 48, 26);
    ctx.stroke();

    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = '#e6eef8';
    ctx.lineWidth = 2;
    roundRect(ctx, cx + 38, cy + 38, cw - 76, ch - 76, 20);
    ctx.stroke();
    ctx.setLineDash([]);

    // Top badge
    const badgeW = 310;
    ctx.fillStyle = '#e1f0ff';
    roundRect(ctx, W / 2 - badgeW / 2, cy + 72, badgeW, 48, 24);
    ctx.fill();
    ctx.fillStyle = '#195ab0';
    ctx.font = `800 23px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('공식 비행 기록 발급', W / 2, cy + 96);

    // Title
    ctx.fillStyle = '#12233d';
    ctx.font = `900 58px ${FONT}`;
    ctx.fillText('종이비행기 비행 기록증', W / 2, cy + 178);

    ctx.fillStyle = '#4f6582';
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText('옥상 멀리날리기 · 공식 거리 인증서', W / 2, cy + 228);

    // Illustrated Sky Flight Path Panel
    const px = cx + 68;
    const py = cy + 276;
    const pw = cw - 136;
    const ph = 350;

    ctx.save();
    roundRect(ctx, px, py, pw, ph, 26);
    ctx.clip();

    const pGrad = ctx.createLinearGradient(0, py, 0, py + ph);
    pGrad.addColorStop(0, '#2a72d6');
    pGrad.addColorStop(0.62, '#79bff9');
    pGrad.addColorStop(1, '#dcf2ff');
    ctx.fillStyle = pGrad;
    ctx.fillRect(px, py, pw, ph);

    // Sun in corner
    const sg = ctx.createRadialGradient(px + pw - 110, py + 76, 8, px + pw - 110, py + 76, 95);
    sg.addColorStop(0, 'rgba(255,248,196,0.95)');
    sg.addColorStop(0.35, 'rgba(255,224,130,0.45)');
    sg.addColorStop(1, 'rgba(255,224,130,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(px + pw - 110, py + 76, 95, 0, Math.PI * 2);
    ctx.fill();

    // Soft clouds
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    [[140, 88, 28], [460, 120, 22], [690, 210, 25]].forEach(([ox, oy, rr]) => {
      ctx.beginPath();
      ctx.arc(px + ox, py + oy, rr, 0, Math.PI * 2);
      ctx.arc(px + ox + rr * 0.8, py + oy - 6, rr * 0.8, 0, Math.PI * 2);
      ctx.arc(px + ox + rr * 1.5, py + oy + 4, rr * 0.65, 0, Math.PI * 2);
      ctx.fill();
    });

    // Ground & miniature launch building
    ctx.fillStyle = '#53b870';
    ctx.fillRect(px, py + ph - 46, pw, 46);
    ctx.fillStyle = '#e5dccb';
    ctx.fillRect(px + 28, py + ph - 112, 46, 72);
    ctx.fillStyle = '#4fa886';
    ctx.fillRect(px + 24, py + ph - 118, 54, 8);

    // Subtle grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.5;
    for (let g = 1; g <= 3; g++) {
      const gy = py + (ph - 46) * (g / 4);
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px + pw, gy);
      ctx.stroke();
    }

    // Actual flight curve!
    const samples = (summary.samples && summary.samples.length > 2)
      ? summary.samples
      : [{ x: 0, y: 24 }, { x: summary.distance * 0.35, y: 42 }, { x: summary.distance, y: 0 }];
    const maxX = Math.max(10, summary.distance);
    const maxY = Math.max(52, summary.maxAlt * 1.18);

    const mapX = (mx) => px + 62 + (mx / maxX) * (pw - 130);
    const mapY = (my) => py + ph - 46 - (my / maxY) * (ph - 102);

    ctx.strokeStyle = '#ffec99';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    samples.forEach((pt, idx) => {
      const sx = mapX(pt.x);
      const sy = mapY(pt.y);
      if (idx === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw decorative paper plane at apex / mid-end of path
    const peakIdx = Math.max(1, Math.min(samples.length - 1, Math.floor(samples.length * 0.55)));
    const pp = samples[peakIdx];
    const pPrev = samples[peakIdx - 1];
    const pAng = Math.atan2(-(mapY(pp.y) - mapY(pPrev.y)), mapX(pp.x) - mapX(pPrev.x));

    ctx.save();
    ctx.translate(mapX(pp.x), mapY(pp.y));
    ctx.rotate(-pAng);
    ctx.fillStyle = '#fffdf7';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(-22, -13);
    ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff6b35';
    ctx.beginPath();
    ctx.moveTo(16, -3);
    ctx.lineTo(-18, -11);
    ctx.lineTo(-16, -8);
    ctx.lineTo(13, -2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-12, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Panel label
    ctx.fillStyle = 'rgba(18, 35, 61, 0.72)';
    roundRect(ctx, px + 18, py + 18, 178, 38, 19);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `800 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('실제 비행 궤적', px + 107, py + 37);

    // Peak alt marker text
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `800 18px ${FONT}`;
    ctx.fillText(`최고 ${Math.round(summary.maxAlt)}m`, px + pw - 22, py + ph - 18);

    ctx.restore();

    // Big distance display
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (summary.isNewRecord) {
      ctx.fillStyle = '#ff6b35';
      roundRect(ctx, W / 2 - 110, cy + 654, 220, 42, 21);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `800 21px ${FONT}`;
      ctx.fillText('★ 신기록 달성 ★', W / 2, cy + 675);
    }

    const distY = summary.isNewRecord ? cy + 758 : cy + 736;
    ctx.fillStyle = '#12233d';
    ctx.font = `900 124px ${FONT}`;
    const distStr = `${summary.distance.toFixed(1)}`;
    const dWidth = ctx.measureText(distStr).width;
    ctx.textAlign = 'center';
    ctx.fillText(distStr, W / 2 - 36, distY);
    ctx.fillStyle = '#ff6b35';
    ctx.font = `900 62px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('m', W / 2 - 36 + dWidth / 2 + 12, distY + 18);

    // Rank title pill
    ctx.textAlign = 'center';
    const rankText = `등급 · ${summary.rankLabel}`;
    ctx.font = `800 28px ${FONT}`;
    const rw = Math.max(300, ctx.measureText(rankText).width + 64);
    ctx.fillStyle = '#fff4df';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    roundRect(ctx, W / 2 - rw / 2, cy + 840, rw, 56, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b45309';
    ctx.fillText(rankText, W / 2, cy + 868);

    // Official red stamp seal on the right
    ctx.save();
    ctx.translate(cx + cw - 150, cy + 748);
    ctx.rotate(-0.18);
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.78)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(220, 38, 38, 0.85)';
    ctx.font = `900 24px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('비행', 0, -13);
    ctx.fillText('인정', 0, 15);
    ctx.restore();

    // Stats grid (2 rows × 3 cols)
    const stats = [
      { k: '최고 고도', v: `${Math.round(summary.maxAlt)}m` },
      { k: '통과 바람 링', v: `${summary.ringsHit}개` },
      { k: '상승기류 탑승', v: `${summary.updraftsHit}회` },
      { k: '최고 속도', v: `${Math.round(summary.maxSpeed)}m/s` },
      { k: '발사 각도/파워', v: `${summary.launchAngle}° / ${summary.launchPower}%` },
      { k: '개인 최고 기록', v: `${summary.bestDistance.toFixed(1)}m` }
    ];
    const gx0 = cx + 68;
    const gy0 = cy + 932;
    const gap = 18;
    const bw = (cw - 136 - gap * 2) / 3;
    const bh = 98;

    stats.forEach((st, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const bx = gx0 + col * (bw + gap);
      const by = gy0 + row * (bh + gap);
      ctx.fillStyle = '#f1f6fc';
      roundRect(ctx, bx, by, bw, bh, 18);
      ctx.fill();

      ctx.fillStyle = '#536b89';
      ctx.font = `700 20px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(st.k, bx + bw / 2, by + 32);

      ctx.fillStyle = '#12233d';
      ctx.font = `900 28px ${FONT}`;
      ctx.fillText(st.v, bx + bw / 2, by + 68);
    });

    // Footer metadata
    ctx.fillStyle = '#64748b';
    ctx.font = `700 21px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`발급 일시  ${formatDate(new Date())}`, cx + 72, cy + ch - 76);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#195ab0';
    ctx.font = `800 22px ${FONT}`;
    ctx.fillText('종이비행기 옥상 멀리날리기', cx + cw - 72, cy + ch - 76);

    return canvas;
  }

  function downloadCertificate(summary) {
    return new Promise((resolve) => {
      const canvas = buildCertificateCanvas(summary);
      const filename = `종이비행기-비행기록증-${Math.round(summary.distance)}m.png`;

      const triggerDownload = (url, revokeLater) => {
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        if (revokeLater) {
          setTimeout(() => URL.revokeObjectURL(url), 4000);
        }
        resolve({ ok: true, filename, width: canvas.width, height: canvas.height });
      };

      if (canvas.toBlob) {
        canvas.toBlob((blob) => {
          if (blob) {
            triggerDownload(URL.createObjectURL(blob), true);
          } else {
            triggerDownload(canvas.toDataURL('image/png'), false);
          }
        }, 'image/png');
      } else {
        triggerDownload(canvas.toDataURL('image/png'), false);
      }
    });
  }

  window.FlightCard = {
    buildCertificateCanvas,
    downloadCertificate
  };
})();
