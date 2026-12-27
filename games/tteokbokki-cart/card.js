'use strict';

window.CERT_CARD = (() => {
  const WIDTH = 1080;
  const HEIGHT = 1350;

  function getRank(score) {
    const ranks = window.GAME_DATA.RANKS;
    for (const r of ranks) {
      if (score >= r.minScore) return r;
    }
    return ranks[ranks.length - 1];
  }

  function formatWon(n) {
    return '₩' + Math.round(n || 0).toLocaleString('ko-KR');
  }

  function getFavoriteSpice(stats) {
    const counts = stats.spiceCounts || { mild: 0, medium: 0, lava: 0 };
    let best = 'medium';
    let maxVal = -1;
    for (const [k, v] of Object.entries(counts)) {
      if (v > maxVal) {
        maxVal = v;
        best = k;
      }
    }
    const found = window.GAME_DATA.SPICES.find((s) => s.id === best);
    return found ? found.name : '중간맛';
  }

  function renderToCanvas(canvas, payload) {
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d');

    const nickname = (payload.nickname || '골목길 단골').trim().slice(0, 14) || '골목길 단골';
    const score = payload.score || 0;
    const rank = getRank(score);
    const stageLabel = payload.mode === 'endless'
      ? `무한 야시장 (${payload.orders || 0}그릇)`
      : `STAGE ${payload.stage || 1} / 10`;
    const favSpice = getFavoriteSpice(payload);
    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;

    // 1. Warm retro certificate cream background
    const bg = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    bg.addColorStop(0, '#fff9ee');
    bg.addColorStop(0.5, '#fff3dc');
    bg.addColorStop(1, '#fbe6c4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle paper grain dots
    ctx.fillStyle = 'rgba(165, 92, 34, 0.045)';
    for (let y = 30; y < HEIGHT; y += 36) {
      for (let x = 24; x < WIDTH; x += 44) {
        ctx.beginPath();
        ctx.arc(x + ((y % 72) ? 16 : 0), y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Top Pojangmacha Orange Awning Stripes
    const stripeCount = 12;
    const stripeW = WIDTH / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#e8431a' : '#ff8c2e';
      ctx.fillRect(i * stripeW, 0, stripeW + 1, 92);
      ctx.beginPath();
      ctx.arc(i * stripeW + stripeW / 2, 92, stripeW / 2, 0, Math.PI);
      ctx.fill();
    }

    // Double ornamental border frame
    ctx.strokeStyle = '#c83418';
    ctx.lineWidth = 8;
    ctx.strokeRect(46, 144, WIDTH - 92, HEIGHT - 196);
    ctx.strokeStyle = '#e59a3a';
    ctx.lineWidth = 3;
    ctx.strokeRect(62, 160, WIDTH - 124, HEIGHT - 228);

    // Corner rivets
    const corners = [
      [78, 176], [WIDTH - 78, 176],
      [78, HEIGHT - 84], [WIDTH - 78, HEIGHT - 84]
    ];
    ctx.fillStyle = '#c83418';
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Header Badge & Title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c83418';
    ctx.beginPath();
    ctx.roundRect(WIDTH / 2 - 220, 192, 440, 52, 26);
    ctx.fill();

    ctx.fillStyle = '#fff9ee';
    ctx.font = '800 26px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('떡볶이 포장마차 공식 인증', WIDTH / 2, 227);

    ctx.fillStyle = '#2a1510';
    ctx.font = '900 72px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('분식집 단골 인증서', WIDTH / 2, 326);

    ctx.fillStyle = '#8c3b20';
    ctx.font = '700 28px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('매운맛 & 튀김 타이쿤 명예의 전당', WIDTH / 2, 374);

    // 4. Center Hero Illustration: Iconic Green Plate with Tteokbokki + Steam
    const plateY = 548;
    ctx.save();
    // Glowing halo
    const halo = ctx.createRadialGradient(WIDTH / 2, plateY, 40, WIDTH / 2, plateY, 210);
    halo.addColorStop(0, 'rgba(255, 134, 46, 0.28)');
    halo.addColorStop(1, 'rgba(255, 134, 46, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(WIDTH / 2, plateY, 210, 0, Math.PI * 2);
    ctx.fill();

    // Steam curves
    ctx.strokeStyle = 'rgba(200, 74, 30, 0.35)';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    [-70, 0, 70].forEach((ox, idx) => {
      ctx.beginPath();
      ctx.moveTo(WIDTH / 2 + ox, plateY - 96);
      ctx.bezierCurveTo(
        WIDTH / 2 + ox - 20, plateY - 128,
        WIDTH / 2 + ox + 20, plateY - 146,
        WIDTH / 2 + ox, plateY - 178 - (idx === 1 ? 16 : 0)
      );
      ctx.stroke();
    });

    // Plate shadow
    ctx.fillStyle = 'rgba(54, 24, 14, 0.18)';
    ctx.beginPath();
    ctx.ellipse(WIDTH / 2, plateY + 26, 225, 86, 0, 0, Math.PI * 2);
    ctx.fill();

    // Green melamine plate
    const plateGrad = ctx.createLinearGradient(WIDTH / 2, plateY - 90, WIDTH / 2, plateY + 90);
    plateGrad.addColorStop(0, '#2bb884');
    plateGrad.addColorStop(1, '#136b4a');
    ctx.fillStyle = plateGrad;
    ctx.beginPath();
    ctx.ellipse(WIDTH / 2, plateY, 220, 92, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e8f7ef';
    ctx.beginPath();
    ctx.ellipse(WIDTH / 2, plateY, 184, 72, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rich red sauce
    const sauceGrad = ctx.createRadialGradient(WIDTH / 2 - 40, plateY - 20, 20, WIDTH / 2, plateY, 178);
    sauceGrad.addColorStop(0, '#f03422');
    sauceGrad.addColorStop(1, '#9c1009');
    ctx.fillStyle = sauceGrad;
    ctx.beginPath();
    ctx.ellipse(WIDTH / 2, plateY, 168, 62, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tteok sticks
    const tteoks = [
      { x: -72, y: -12, a: -0.25 },
      { x: -24, y: 12, a: 0.18 },
      { x: 24, y: -16, a: -0.14 },
      { x: -86, y: 18, a: 0.22 }
    ];
    tteoks.forEach((t) => {
      ctx.save();
      ctx.translate(WIDTH / 2 + t.x, plateY + t.y);
      ctx.rotate(t.a);
      ctx.fillStyle = '#fff4e0';
      ctx.strokeStyle = '#c42114';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-36, -13, 72, 26, 13);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Boiled Egg
    ctx.save();
    ctx.translate(WIDTH / 2 + 86, plateY - 6);
    ctx.fillStyle = '#fffef8';
    ctx.strokeStyle = '#d4b484';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 38, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffae19';
    ctx.beginPath();
    ctx.arc(0, 5, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Golden Tempura
    ctx.save();
    ctx.translate(WIDTH / 2 + 24, plateY + 24);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#f6b93b';
    ctx.strokeStyle = '#a85f0a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 48, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Green onion speckles
    ctx.fillStyle = '#62db6b';
    [[-45, -24], [8, 2], [50, -24], [-14, 30], [64, 22]].forEach(([gx, gy]) => {
      ctx.beginPath();
      ctx.arc(WIDTH / 2 + gx, plateY + gy, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // 5. Recipient Name & Rank Banner
    ctx.fillStyle = '#6e3b26';
    ctx.font = '700 28px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('위 사람은 밤낮없는 화력과 손맛으로 아래 기록을 달성하였기에', WIDTH / 2, 704);

    // Name underline box
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#d98a4a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(140, 728, WIDTH - 280, 108, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#22110c';
    ctx.font = '900 56px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(nickname, WIDTH / 2, 801);

    // Rank Ribbon
    ctx.fillStyle = '#1e7e59';
    ctx.beginPath();
    ctx.roundRect(180, 862, WIDTH - 360, 74, 37);
    ctx.fill();

    ctx.fillStyle = '#ffef9f';
    ctx.font = '900 36px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(`[${rank.grade}등급]  ${rank.title}`, WIDTH / 2, 912);

    // 6. Stats 2x2 Grid
    const cards = [
      { label: '달성 매출', value: formatWon(score) },
      { label: '도전 구간', value: stageLabel },
      { label: '최대 콤보 / 서빙', value: `${payload.maxCombo || 0}콤보 · ${payload.orders || 0}그릇` },
      { label: '최애 매운맛', value: favSpice }
    ];

    const startX = 110;
    const startY = 968;
    const cardW = 415;
    const cardH = 104;
    const gapX = 30;
    const gapY = 22;

    cards.forEach((c, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.strokeStyle = '#e4c298';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, cardH, 16);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#9a5330';
      ctx.font = '700 22px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
      ctx.fillText(c.label, x + 26, y + 38);

      ctx.fillStyle = '#24120c';
      ctx.font = '900 34px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
      ctx.fillText(c.value, x + 26, y + 84);
    });

    // 7. Footer Signature + Official Red Stamp
    ctx.textAlign = 'left';
    ctx.fillStyle = '#73422b';
    ctx.font = '700 24px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(`발급일: ${dateStr}`, 114, 1244);
    ctx.fillStyle = '#a65d38';
    ctx.font = '700 22px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('memezip.me · 떡볶이 포장마차: 매운맛 & 튀김 타이쿤', 114, 1280);

    // Official Circular Red Seal Stamp
    ctx.save();
    ctx.translate(WIDTH - 196, 1244);
    ctx.rotate(-0.14);
    ctx.strokeStyle = '#d1261b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d1261b';
    ctx.font = '900 24px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(rank.stamp.slice(0, 2), 0, -4);
    ctx.fillText(rank.stamp.slice(2).trim() || '인증', 0, 26);
    ctx.restore();
  }

  function downloadPNG(canvas, filename = 'tteokbokki-certificate.png') {
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return dataUrl;
  }

  return {
    WIDTH,
    HEIGHT,
    renderToCanvas,
    downloadPNG,
    getRank
  };
})();
