/* 1080×1350 '프로 캠퍼 인증서' High-Resolution PNG Certificate Generator */
window.CAMP_CERT = (function () {
  const WIDTH = 1080;
  const HEIGHT = 1350;

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function renderToCanvas(saveState) {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d');

    const totalStars = window.CAMP_STORAGE.getTotalStars(saveState);
    const cleared = window.CAMP_STORAGE.getClearedCount(saveState);
    const rank = window.CAMP_DATA.getRank(totalStars, saveState.endlessBestTime);
    const camperName = (saveState.playerName || '불멍 마스터').trim() || '불멍 마스터';

    // 1. Deep Forest Outer Frame
    ctx.fillStyle = '#10241d';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle diagonal subtle woven pattern on border
    ctx.strokeStyle = 'rgba(255, 214, 150, 0.06)';
    ctx.lineWidth = 2;
    for (let i = -HEIGHT; i < WIDTH + HEIGHT; i += 28) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + HEIGHT, HEIGHT);
      ctx.stroke();
    }

    // 2. Warm Ivory Parchment Inner Card
    const pad = 48;
    const cardGrad = ctx.createLinearGradient(0, pad, 0, HEIGHT - pad);
    cardGrad.addColorStop(0, '#fdf7ea');
    cardGrad.addColorStop(1, '#f4e7ce');
    ctx.fillStyle = cardGrad;
    ctx.beginPath();
    ctx.roundRect(pad, pad, WIDTH - pad * 2, HEIGHT - pad * 2, 28);
    ctx.fill();

    // Inner double gold-copper decorative borders
    ctx.strokeStyle = '#b96a2a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(pad + 18, pad + 18, WIDTH - (pad + 18) * 2, HEIGHT - (pad + 18) * 2, 20);
    ctx.stroke();

    ctx.strokeStyle = '#1b3e32';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pad + 30, pad + 30, WIDTH - (pad + 30) * 2, HEIGHT - (pad + 30) * 2, 14);
    ctx.stroke();

    // 3. Top Illustrated Night-Campfire Emblem Medallion
    const cx = WIDTH * 0.5;
    const medY = 215;
    const medR = 96;

    const medGrad = ctx.createRadialGradient(cx, medY + 18, 12, cx, medY, medR);
    medGrad.addColorStop(0, '#2e2420');
    medGrad.addColorStop(0.55, '#132234');
    medGrad.addColorStop(1, '#0c1522');
    ctx.fillStyle = medGrad;
    ctx.beginPath();
    ctx.arc(cx, medY, medR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#d48634';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, medY, medR, 0, Math.PI * 2);
    ctx.stroke();

    // Stars inside medallion
    ctx.fillStyle = '#fff0bf';
    [[-46, -42, 3], [42, -48, 2.5], [56, -18, 2], [-58, -14, 2.2]].forEach(([dx, dy, r]) => {
      ctx.beginPath();
      ctx.arc(cx + dx, medY + dy, r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Crossed logs inside medallion
    ctx.strokeStyle = '#8b5128';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 38, medY + 46);
    ctx.lineTo(cx + 38, medY + 30);
    ctx.moveTo(cx + 38, medY + 46);
    ctx.lineTo(cx - 38, medY + 30);
    ctx.stroke();

    // Stylized flame inside medallion
    const flGrad = ctx.createLinearGradient(cx, medY + 36, cx, medY - 52);
    flGrad.addColorStop(0, '#e84c18');
    flGrad.addColorStop(0.55, '#ff9c2a');
    flGrad.addColorStop(1, '#ffe375');
    ctx.fillStyle = flGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 30, medY + 32);
    ctx.quadraticCurveTo(cx - 38, medY - 8, cx, medY - 54);
    ctx.quadraticCurveTo(cx + 38, medY - 8, cx + 30, medY + 32);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff8d4';
    ctx.beginPath();
    ctx.moveTo(cx - 14, medY + 28);
    ctx.quadraticCurveTo(cx - 16, medY + 4, cx, medY - 22);
    ctx.quadraticCurveTo(cx + 16, medY + 4, cx + 14, medY + 28);
    ctx.closePath();
    ctx.fill();

    // 4. Certificate Heading
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b96a2a';
    ctx.font = '800 24px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.fillText('OFFICIAL K-CAMPING SURVIVAL DIPLOMA', cx, 355);

    ctx.fillStyle = '#132a22';
    ctx.font = '900 68px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.fillText('프로 캠퍼 인증서', cx, 435);

    ctx.fillStyle = '#53625c';
    ctx.font = '700 26px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.fillText('K-캠핑장 모닥불 & 바비큐 생존기 공식 수료증', cx, 484);

    // Decorative Divider
    ctx.strokeStyle = '#d4a36a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(180, 518);
    ctx.lineTo(WIDTH - 180, 518);
    ctx.stroke();

    // 5. Camper Name & Rank Ribbon
    ctx.fillStyle = '#6b5542';
    ctx.font = '700 24px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.fillText('인증 캠퍼', cx, 570);

    ctx.fillStyle = '#18242c';
    ctx.font = '900 58px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.fillText(camperName, cx, 642);

    // Rank Pill Badge
    const pillText = `${rank.badge}  ${rank.title}`;
    ctx.font = '800 30px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    const pw = Math.max(360, ctx.measureText(pillText).width + 72);
    ctx.fillStyle = '#16352b';
    ctx.beginPath();
    ctx.roundRect(cx - pw * 0.5, 672, pw, 62, 999);
    ctx.fill();
    ctx.fillStyle = '#ffd68a';
    ctx.fillText(pillText, cx, 714);

    // 6. 2x2 Achievement Stat Cards
    const stats = [
      { label: '캠페인 클리어', value: `${cleared} / 10`, accent: '#1b4739' },
      { label: '총 획득 별점', value: `★ ${totalStars} / 30`, accent: '#c96f16' },
      { label: '완벽 황금 바비큐', value: `${saveState.totalGolden || 0}개`, accent: '#b8491a' },
      { label: '무한 캠핑 최고생존', value: formatTime(saveState.endlessBestTime || 0), accent: '#1d496e' }
    ];

    const gridW = 860;
    const boxW = 414;
    const boxH = 128;
    const startX = (WIDTH - gridW) * 0.5;
    const startY = 776;

    stats.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = startX + col * (boxW + 32);
      const by = startY + row * (boxH + 24);

      ctx.fillStyle = '#fffdf8';
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 18);
      ctx.fill();

      ctx.strokeStyle = 'rgba(185, 106, 42, 0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#6c6258';
      ctx.font = '700 22px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(st.label, bx + boxW * 0.5, by + 44);

      ctx.fillStyle = st.accent;
      ctx.font = '900 42px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
      ctx.fillText(st.value, bx + boxW * 0.5, by + 98);
    });

    // 7. Stage 1~10 Mini Star Strip
    const stripY = 1082;
    ctx.fillStyle = '#534a40';
    ctx.font = '800 22px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STAGE 1 ~ 10 생존 기록', cx, stripY);

    const cellW = 80;
    const gap = 8;
    const stripW = 10 * cellW + 9 * gap;
    const sx0 = (WIDTH - stripW) * 0.5;
    for (let i = 1; i <= 10; i++) {
      const sx = sx0 + (i - 1) * (cellW + gap);
      const sy = stripY + 18;
      const stCount = Number(saveState.stageStars[String(i)] || 0);
      ctx.fillStyle = stCount > 0 ? '#18382d' : '#e7dcc8';
      ctx.beginPath();
      ctx.roundRect(sx, sy, cellW, 66, 12);
      ctx.fill();

      ctx.fillStyle = stCount > 0 ? '#fff6e0' : '#857a6c';
      ctx.font = '800 18px sans-serif';
      ctx.fillText(`S${i}`, sx + cellW * 0.5, sy + 26);

      ctx.fillStyle = stCount > 0 ? '#ffc845' : '#bfb3a1';
      ctx.font = '700 18px sans-serif';
      ctx.fillText('★'.repeat(stCount) + '☆'.repeat(3 - stCount), sx + cellW * 0.5, sy + 52);
    }

    // 8. Footer Date + Official Red Korean Stamp Seal ("불멍 인증")
    const today = new Date();
    const dateStr = `${today.getFullYear()}. ${String(today.getMonth() + 1).padStart(2, '0')}. ${String(today.getDate()).padStart(2, '0')}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4e473e';
    ctx.font = '700 23px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.fillText(`발급일자: ${dateStr}`, 115, 1222);
    ctx.fillStyle = '#7a6f62';
    ctx.font = '600 20px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.fillText('위 캠퍼는 밤샘 불멍과 황금 바비큐 생존 임무를 성실히 수행하였음을 인증합니다.', 115, 1258);

    // Traditional Red Stamp Seal (낙관)
    const stampX = WIDTH - 175;
    const stampY = 1218;
    ctx.save();
    ctx.translate(stampX, stampY);
    ctx.rotate(-0.14);
    ctx.strokeStyle = '#c43228';
    ctx.lineWidth = 5;
    ctx.fillStyle = 'rgba(196, 50, 40, 0.08)';
    ctx.beginPath();
    ctx.roundRect(-48, -48, 96, 96, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#c43228';
    ctx.textAlign = 'center';
    ctx.font = '900 28px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.fillText('불멍', 0, -8);
    ctx.fillText('인증', 0, 28);
    ctx.restore();

    return canvas;
  }

  function toDataURL(saveState) {
    return renderToCanvas(saveState).toDataURL('image/png');
  }

  function downloadPNG(saveState) {
    const canvas = renderToCanvas(saveState);
    const filename = 'pro-camper-certificate-1080x1350.png';
    const dataUrl = canvas.toDataURL('image/png');

    let href = dataUrl;
    let shouldRevoke = false;
    try {
      const base64 = dataUrl.split(',')[1];
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'image/png' });
      href = URL.createObjectURL(blob);
      shouldRevoke = true;
    } catch (_) {
      // Fallback directly to dataUrl if Blob/URL unavailable
    }

    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (shouldRevoke) {
      setTimeout(() => URL.revokeObjectURL(href), 2500);
    }
    return { width: WIDTH, height: HEIGHT, filename };
  }

  return { WIDTH, HEIGHT, renderToCanvas, toDataURL, downloadPNG };
})();
