/* 1080x1350 Shareable PNG Certificate Renderer: "오락실 망치왕 상장" */
(function (global) {
  'use strict';

  const W = 1080;
  const H = 1350;
  const FONT_SANS = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
  const FONT_SERIF = '"Noto Serif KR", "Batang", "AppleMyungjo", Georgia, serif';

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function wrapKoreanText(ctx, text, maxWidth) {
    const chars = Array.from(text);
    const lines = [];
    let current = '';
    for (const ch of chars) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current.trim());
        current = ch;
      } else {
        current = test;
      }
    }
    if (current.trim()) lines.push(current.trim());
    return lines;
  }

  function drawHammerIcon(ctx, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.rotate(-0.35);

    // Handle
    ctx.fillStyle = '#F5B700';
    ctx.strokeStyle = '#24160E';
    ctx.lineWidth = 6;
    roundRect(ctx, -10, 12, 20, 74, 8);
    ctx.fill();
    ctx.stroke();

    // Accordion head
    ctx.fillStyle = '#D93829';
    roundRect(ctx, -50, -34, 100, 52, 14);
    ctx.fill();
    ctx.stroke();

    // Yellow caps
    ctx.fillStyle = '#FFE26A';
    roundRect(ctx, -60, -26, 18, 36, 7);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 42, -26, 18, 36, 7);
    ctx.fill();
    ctx.stroke();

    // Ridges
    ctx.beginPath();
    ctx.moveTo(-18, -32);
    ctx.lineTo(-18, 16);
    ctx.moveTo(0, -32);
    ctx.lineTo(0, 16);
    ctx.moveTo(18, -32);
    ctx.lineTo(18, 16);
    ctx.stroke();

    ctx.restore();
  }

  function drawEnvelopeIcon(ctx, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Cash peeking
    ctx.fillStyle = '#23B476';
    ctx.strokeStyle = '#24160E';
    ctx.lineWidth = 6;
    roundRect(ctx, -38, -56, 76, 28, 6);
    ctx.fill();
    ctx.stroke();

    // Envelope
    ctx.fillStyle = '#FFF7DA';
    roundRect(ctx, -50, -40, 100, 96, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F3DF9B';
    ctx.beginPath();
    ctx.moveTo(-48, -32);
    ctx.lineTo(0, 4);
    ctx.lineTo(48, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1D8A5E';
    roundRect(ctx, -34, 14, 68, 28, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 18px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('월 급', 0, 28);

    ctx.restore();
  }

  function renderCertificate(canvas, summary) {
    if (!canvas) return;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const nickname = (summary.nickname || '월급 수호자').trim() || '월급 수호자';
    const rank = summary.rank || { grade: 'A', title: '월급 사수 철벽 경비대장', quote: '' };
    const modeLabel = summary.mode === 'endless'
      ? `무한 오락실 Wave ${summary.maxStage}`
      : summary.clearedAll
        ? 'Stage 1~10 완전 정복!'
        : `Stage ${summary.maxStage} / 10`;

    // 1. Warm vintage cream background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#FDF7E7');
    bgGrad.addColorStop(0.5, '#FAF0D6');
    bgGrad.addColorStop(1, '#F3E3BC');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle decorative sunburst rays behind emblem
    ctx.save();
    ctx.translate(W / 2, 315);
    ctx.fillStyle = 'rgba(245, 183, 0, 0.09)';
    for (let i = 0; i < 24; i++) {
      ctx.rotate((Math.PI * 2) / 24);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-24, -420);
      ctx.lineTo(24, -420);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. Outer Crimson & Gold Frame
    ctx.strokeStyle = '#24160E';
    ctx.lineWidth = 10;
    roundRect(ctx, 34, 34, W - 68, H - 68, 28);
    ctx.stroke();

    ctx.strokeStyle = '#D93829';
    ctx.lineWidth = 14;
    roundRect(ctx, 54, 54, W - 108, H - 108, 20);
    ctx.stroke();

    ctx.strokeStyle = '#C68F00';
    ctx.lineWidth = 5;
    roundRect(ctx, 74, 74, W - 148, H - 148, 14);
    ctx.stroke();

    // Corner golden rivets
    const corners = [
      [96, 96], [W - 96, 96], [96, H - 96], [W - 96, H - 96],
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = '#F5B700';
      ctx.strokeStyle = '#24160E';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 3. Top Header Badge
    ctx.fillStyle = '#24160E';
    roundRect(ctx, W / 2 - 255, 108, 510, 50, 25);
    ctx.fill();
    ctx.fillStyle = '#FFE26A';
    ctx.font = `900 24px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('K-오락실 공식 인증 · 월급 도둑 퇴치 대작전', W / 2, 134);

    // 4. Giant Title "상  장"
    ctx.fillStyle = '#24160E';
    ctx.font = `900 108px ${FONT_SERIF}`;
    ctx.fillText('상   장', W / 2, 245);

    // Ribbon subtitle
    ctx.fillStyle = '#D93829';
    ctx.strokeStyle = '#24160E';
    ctx.lineWidth = 4;
    roundRect(ctx, W / 2 - 235, 315, 470, 56, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF9EC';
    ctx.font = `900 30px ${FONT_SANS}`;
    ctx.fillText('오락실 망치왕 공로상', W / 2, 344);

    // Side Illustrations (Hammer left, Salary Envelope right)
    drawHammerIcon(ctx, 200, 255, 1.05);
    drawEnvelopeIcon(ctx, W - 200, 255, 0.96);

    // 5. Recipient Box + Grade Seal
    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = '#24160E';
    ctx.lineWidth = 4;
    roundRect(ctx, 118, 405, W - 236, 178, 20);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#7A5B47';
    ctx.font = `800 24px ${FONT_SANS}`;
    ctx.fillText('수상자 닉네임', 158, 448);

    ctx.fillStyle = '#24160E';
    ctx.font = `900 50px ${FONT_SANS}`;
    ctx.fillText(nickname, 158, 502);

    ctx.fillStyle = '#D93829';
    ctx.font = `900 28px ${FONT_SANS}`;
    ctx.fillText(`칭호: ${rank.title}`, 158, 554);

    // Tilted Grade Stamp on right of Recipient Box
    ctx.save();
    ctx.translate(W - 220, 494);
    ctx.rotate(-0.14);
    ctx.fillStyle = rank.grade.startsWith('S') ? '#F5B700' : '#D93829';
    ctx.strokeStyle = '#24160E';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FFF9EC';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = rank.grade.startsWith('S') ? '#24160E' : '#FFF9EC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 20px ${FONT_SANS}`;
    ctx.fillText('등급', 0, -28);
    ctx.font = `900 52px ${FONT_SANS}`;
    ctx.fillText(rank.grade, 0, 14);
    ctx.restore();

    // 6. Formal Satirical Citation Body
    ctx.textAlign = 'center';
    ctx.fillStyle = '#24160E';
    ctx.font = `700 29px ${FONT_SERIF}`;
    const citation = `위 사람은 9개 구멍에서 쉴 새 없이 튀어나오는 고지서·야근·충동구매 두더지를 뿅망치로 단호히 격파하고, 소중한 월급 봉투를 끝까지 사수한 공로가 지대하므로 이에 오락실 망치왕 상장을 수여합니다.`;
    const lines = wrapKoreanText(ctx, citation, W - 250);
    lines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, 636 + idx * 45);
    });

    // 7. Arcade Record Board (2 rows x 3 cols)
    const stats = [
      { label: '최종 점수', value: `${summary.score.toLocaleString('ko-KR')}점`, accent: '#D93829' },
      { label: '도달 기록', value: modeLabel, accent: '#1D8A5E' },
      { label: '퇴치한 도둑', value: `${summary.thievesSmashed}마리`, accent: '#24160E' },
      { label: '최대 콤보', value: `${summary.maxCombo} COMBO`, accent: '#C67B00' },
      { label: '명중률', value: `${summary.accuracy}%`, accent: '#24160E' },
      { label: '월급 사수', value: `${summary.salarySaved}회 성공`, accent: '#1D8A5E' },
    ];

    const gridX = 118;
    const gridY = 825;
    const gap = 18;
    const colW = (W - 236 - gap * 2) / 3;
    const rowH = 116;

    stats.forEach((item, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = gridX + col * (colW + gap);
      const y = gridY + row * (rowH + gap);

      ctx.fillStyle = '#FFFDF7';
      ctx.strokeStyle = '#24160E';
      ctx.lineWidth = 4;
      roundRect(ctx, x, y, colW, rowH, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#6E5340';
      ctx.font = `800 21px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(item.label, x + colW / 2, y + 36);

      ctx.fillStyle = item.accent;
      ctx.font = `900 32px ${FONT_SANS}`;
      ctx.fillText(item.value, x + colW / 2, y + 80);
    });

    // 8. Date & Official Arcade Director Stamp
    const now = new Date();
    const dateStr = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일`;
    ctx.fillStyle = '#4A3628';
    ctx.font = `700 28px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText(dateStr, W / 2, 1118);

    ctx.fillStyle = '#24160E';
    ctx.font = `900 40px ${FONT_SERIF}`;
    ctx.fillText('동네 100원 오락실 명예 관장', W / 2 - 44, 1185);

    // Authentic Korean Red Square Stamp ("오락실 관장인")
    ctx.save();
    ctx.translate(W / 2 + 266, 1182);
    ctx.rotate(0.05);
    ctx.strokeStyle = '#CC241D';
    ctx.fillStyle = 'rgba(204, 36, 29, 0.1)';
    ctx.lineWidth = 5;
    roundRect(ctx, -46, -46, 92, 92, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#CC241D';
    ctx.font = `900 24px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('오락실', 0, -16);
    ctx.fillText('관장인', 0, 18);
    ctx.restore();

    // Footer tagline
    ctx.fillStyle = '#7A5B47';
    ctx.font = `800 20px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('K-오락실 두더지 잡기: 월급 도둑 퇴치 대작전 · 1080×1350 공식 기록 카드', W / 2, 1255);
  }

  function downloadCertificate(canvas, nickname) {
    return new Promise((resolve) => {
      if (!canvas) {
        resolve({ ok: false, message: '상장 캔버스를 찾을 수 없습니다.' });
        return;
      }
      const safeNick = (nickname || '월급수호자').replace(/[^가-힣a-zA-Z0-9_-]/g, '').slice(0, 12) || '월급수호자';
      const filename = `K-오락실-망치왕-상장-${safeNick}.png`;

      const triggerLink = (href, revokeLater) => {
        const a = document.createElement('a');
        a.href = href;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        if (revokeLater) {
          setTimeout(() => URL.revokeObjectURL(href), 2000);
        }
        resolve({ ok: true, filename, width: canvas.width, height: canvas.height });
      };

      if (typeof canvas.toBlob === 'function') {
        canvas.toBlob((blob) => {
          if (blob) {
            triggerLink(URL.createObjectURL(blob), true);
          } else {
            triggerLink(canvas.toDataURL('image/png'), false);
          }
        }, 'image/png');
      } else {
        triggerLink(canvas.toDataURL('image/png'), false);
      }
    });
  }

  global.MoleCertificate = {
    WIDTH: W,
    HEIGHT: H,
    renderCertificate,
    downloadCertificate,
  };
})(window);
