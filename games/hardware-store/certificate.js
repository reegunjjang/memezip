// certificate.js — 1080x1350 Official Neighborhood Master Repairman Certificate PNG Generator
(() => {
  const CERT_W = 1080;
  const CERT_H = 1350;

  function renderCertificateCanvas(state, shopNameOverride) {
    const canvas = document.createElement('canvas');
    canvas.width = CERT_W;
    canvas.height = CERT_H;
    const ctx = canvas.getContext('2d');

    const totalStars = window.HWStorage.getTotalStars(state);
    const clearedStages = window.HWStorage.getClearedStagesCount(state);
    const rank = window.HWStorage.getMasterRank(state);
    const shopName = (shopNameOverride || state.shopName || '우리동네 만능 철물점').trim();
    const totalRepairs = state.totalRepairs || 0;
    const perfectRepairs = state.perfectRepairs || 0;
    const precision = totalRepairs > 0 ? Math.round((perfectRepairs / totalRepairs) * 100) : 100;

    // 1. Warm archival certificate paper base
    ctx.fillStyle = '#FAF4E6';
    ctx.fillRect(0, 0, CERT_W, CERT_H);

    // Subtle paper fiber lines
    ctx.strokeStyle = 'rgba(139, 108, 66, 0.045)';
    ctx.lineWidth = 1;
    for (let y = 12; y < CERT_H; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CERT_W, y);
      ctx.stroke();
    }

    // 2. Outer workshop navy frame & inner brass double border
    ctx.strokeStyle = '#1E2A36';
    ctx.lineWidth = 18;
    ctx.strokeRect(36, 36, CERT_W - 72, CERT_H - 72);

    ctx.strokeStyle = '#C99022';
    ctx.lineWidth = 5;
    ctx.strokeRect(60, 60, CERT_W - 120, CERT_H - 120);

    ctx.strokeStyle = '#1E2A36';
    ctx.lineWidth = 2;
    ctx.strokeRect(72, 72, CERT_W - 144, CERT_H - 144);

    // Corner hexagonal brass bolts
    const corners = [
      [88, 88],
      [CERT_W - 88, 88],
      [88, CERT_H - 88],
      [CERT_W - 88, CERT_H - 88]
    ];
    for (const [bx, by] of corners) {
      ctx.beginPath();
      ctx.arc(bx, by, 14, 0, Math.PI * 2);
      ctx.fillStyle = '#D99B26';
      ctx.fill();
      ctx.strokeStyle = '#1E2A36';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx - 7, by);
      ctx.lineTo(bx + 7, by);
      ctx.moveTo(bx, by - 7);
      ctx.lineTo(bx, by + 7);
      ctx.stroke();
    }

    // 3. Top Header Ribbon & Custom Brass Emblem (Crossed Key + Wrench)
    const cx = CERT_W / 2;
    ctx.save();
    ctx.translate(cx, 178);
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fillStyle = '#1E2A36';
    ctx.fill();
    ctx.strokeStyle = '#D99B26';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Stylized brass key icon inside emblem
    ctx.rotate(-0.55);
    ctx.fillStyle = '#F2C14E';
    ctx.beginPath();
    ctx.arc(-22, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E2A36';
    ctx.beginPath();
    ctx.arc(-25, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F2C14E';
    ctx.fillRect(-8, -5, 42, 10);
    ctx.fillRect(14, 5, 7, 10);
    ctx.fillRect(25, 5, 7, 8);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#8C6214';
    ctx.font = '700 22px "Pretendard", "Noto Sans KR", sans-serif';
    ctx.fillText('NEIGHBORHOOD HARDWARE MASTER CERTIFICATE', cx, 272);

    ctx.fillStyle = '#18222C';
    ctx.font = '900 62px "Pretendard", "Noto Sans KR", sans-serif';
    ctx.fillText('동네 만능 수리공 인증서', cx, 352);

    // Divider bar
    ctx.fillStyle = '#D99B26';
    ctx.fillRect(cx - 210, 382, 420, 5);

    // 4. Recipient & Rank Block
    ctx.fillStyle = '#526273';
    ctx.font = '700 24px "Pretendard", "Noto Sans KR", sans-serif';
    ctx.fillText('상호 및 수여자', cx, 444);

    ctx.fillStyle = '#18222C';
    ctx.font = '900 44px "Pretendard", "Noto Sans KR", sans-serif';
    ctx.fillText(`${shopName} 사장님`, cx, 504);

    // Rank Badge Pill
    ctx.beginPath();
    ctx.roundRect(cx - 240, 534, 480, 74, 14);
    ctx.fillStyle = '#1E2A36';
    ctx.fill();
    ctx.strokeStyle = '#D99B26';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#F5CE6B';
    ctx.font = '800 30px "Pretendard", "Noto Sans KR", sans-serif';
    ctx.fillText(`[${rank.grade}등급] ${rank.title}`, cx, 582);

    // Citation body
    ctx.fillStyle = '#334155';
    ctx.font = '600 24px "Pretendard", "Noto Sans KR", sans-serif';
    ctx.fillText('위 사람은 열쇠 복사, 토크 나사 체결, 배관 누수 밀봉 및', cx, 666);
    ctx.fillText('전선 색깔 결선 작업을 신속·정확히 완수하여 동네 이웃의', cx, 704);
    ctx.fillText('생활 불편을 해결한 공로가 크므로 이 인증서를 수여합니다.', cx, 742);

    // 5. 4-Card Stats Ledger
    const cards = [
      { label: '캠페인 클리어', value: `${clearedStages} / 10`, sub: `획득 별 ★ ${totalStars} / 30` },
      { label: '무한 모드 최고점', value: `${(state.endlessBestScore || 0).toLocaleString()}점`, sub: `최대 연속 ${state.endlessMaxStreak || 0}건` },
      { label: '누적 수리 완료', value: `${totalRepairs.toLocaleString()}건`, sub: `완벽 수리 ${perfectRepairs.toLocaleString()}건` },
      { label: '작업 정밀도', value: `${precision}%`, sub: rank.badge }
    ];

    const startX = 126;
    const startY = 768;
    const cardW = 396;
    const cardH = 136;
    const gapX = 36;
    const gapY = 22;

    cards.forEach((c, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);

      ctx.beginPath();
      ctx.roundRect(x, y, cardW, cardH, 14);
      ctx.fillStyle = '#FFFDF7';
      ctx.fill();
      ctx.strokeStyle = '#D5C7A9';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#64748B';
      ctx.font = '700 19px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillText(c.label, x + 26, y + 36);

      ctx.fillStyle = '#18222C';
      ctx.font = '900 36px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillText(c.value, x + 26, y + 84);

      ctx.fillStyle = '#A16207';
      ctx.font = '700 18px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillText(c.sub, x + 26, y + 116);
    });

    // 6. 4 Skill Mastery Seals
    const mc = state.mechanicsCleared || {};
    const skills = [
      { label: '열쇠 복사', count: mc.key || 0, color: '#D99B26' },
      { label: '나사 토크', count: mc.screw || 0, color: '#3B7EA1' },
      { label: '파이프 밀봉', count: mc.pipe || 0, color: '#2E9E5C' },
      { label: '전선 결선', count: mc.wire || 0, color: '#C93B2B' }
    ];
    skills.forEach((sk, i) => {
      const sx = 186 + i * 236;
      const sy = 1114;
      ctx.beginPath();
      ctx.roundRect(sx - 98, sy - 24, 196, 48, 10);
      ctx.fillStyle = '#F3EAD5';
      ctx.fill();
      ctx.strokeStyle = sk.color;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#1E293B';
      ctx.font = '800 19px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillText(`${sk.label} ${sk.count}회`, sx, sy + 7);
    });

    // 7. Issue Date & Vermilion Stamp Seal
    const now = new Date();
    const dateStr = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#334155';
    ctx.font = '700 22px "Pretendard", "Noto Sans KR", sans-serif';
    ctx.fillText(`발급일자: ${dateStr}`, 126, 1200);
    ctx.fillStyle = '#18222C';
    ctx.font = '800 24px "Pretendard", "Noto Sans KR", sans-serif';
    ctx.fillText('동네 철물점 기술인증위원회', 126, 1236);

    // Traditional Vermilion Square Seal (fits strictly inside y=1162..1250, well above inner border y=1278)
    ctx.save();
    ctx.translate(876, 1206);
    ctx.rotate(-0.05);
    ctx.strokeStyle = '#C93B2B';
    ctx.lineWidth = 5;
    ctx.strokeRect(-44, -44, 88, 88);
    ctx.lineWidth = 2;
    ctx.strokeRect(-37, -37, 74, 74);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#C93B2B';
    ctx.font = '900 21px "Pretendard", "Noto Sans KR", sans-serif';
    ctx.fillText('만능장인', 0, -6);
    ctx.fillText('공식인증', 0, 24);
    ctx.restore();

    return canvas;
  }

  function downloadCertificatePNG(state, shopNameOverride) {
    const canvas = renderCertificateCanvas(state, shopNameOverride);
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'hardware-master-certificate-1080x1350.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return { width: canvas.width, height: canvas.height, dataUrl };
  }

  window.HWCertificate = {
    CERT_W,
    CERT_H,
    renderCertificateCanvas,
    downloadCertificatePNG
  };
})();
