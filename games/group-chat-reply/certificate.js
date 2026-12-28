/* 1080×1350 인증서/상장 PNG 생성기 (순수 Canvas API, 외부 요청 0건) */
(function () {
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

  function wrapText(ctx, text, maxWidth) {
    const words = String(text || '').split(' ');
    const lines = [];
    let current = '';
    for (let i = 0; i < words.length; i++) {
      const test = current ? current + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = words[i];
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function generateCertificateCanvas(stats) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const rank = stats.rank;
    const fontBase = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';

    // 배경 그라데이션 (따뜻한 상장 한지 톤)
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fffaf1');
    bg.addColorStop(0.5, '#f9f2e4');
    bg.addColorStop(1, '#f4ead8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 미세한 도트 패턴
    ctx.fillStyle = 'rgba(180, 145, 95, 0.11)';
    for (let y = 36; y < H; y += 36) {
      for (let x = 36; x < W; x += 36) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 외곽 이중 테두리
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 10;
    roundRect(ctx, 42, 42, W - 84, H - 84, 30);
    ctx.stroke();

    ctx.strokeStyle = rank.color;
    ctx.lineWidth = 4;
    roundRect(ctx, 64, 64, W - 128, H - 128, 22);
    ctx.stroke();

    // 모서리 장식
    const corners = [
      [82, 82],
      [W - 82, 82],
      [82, H - 82],
      [W - 82, H - 82]
    ];
    ctx.fillStyle = rank.color;
    corners.forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
    });

    // 상단 리본 배지
    roundRect(ctx, 300, 108, 480, 56, 28);
    ctx.fillStyle = '#1f2937';
    ctx.fill();

    ctx.fillStyle = '#fde68a';
    ctx.font = `700 24px ${fontBase}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('단톡방 눈치 협회 공식 인증', W / 2, 136);

    // 메인 타이틀
    ctx.fillStyle = '#111827';
    ctx.font = `900 62px ${fontBase}`;
    ctx.fillText('단톡방 눈치 만렙', W / 2, 240);
    ctx.fillText('인증서', W / 2, 316);

    // 서브 타이틀 라인
    ctx.fillStyle = rank.color;
    ctx.font = `800 32px ${fontBase}`;
    ctx.fillText(rank.title + ' · ' + rank.subtitle, W / 2, 384);

    // 구분선
    ctx.strokeStyle = 'rgba(31, 41, 55, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(140, 428);
    ctx.lineTo(W - 140, 428);
    ctx.stroke();

    // 중앙 등급 카드 + 도장
    roundRect(ctx, 118, 464, W - 236, 250, 28);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = 'rgba(31, 41, 55, 0.12)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 왼쪽: 점수 강조
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6b7280';
    ctx.font = `700 25px ${fontBase}`;
    ctx.fillText('최종 눈치 점수', 174, 532);

    ctx.fillStyle = '#111827';
    ctx.font = `900 86px ${fontBase}`;
    ctx.fillText(stats.score.toLocaleString('ko-KR') + '점', 170, 616);

    ctx.fillStyle = '#6b7280';
    ctx.font = `600 24px ${fontBase}`;
    ctx.fillText(`최고 기록 ${stats.bestScore.toLocaleString('ko-KR')}점`, 176, 686);

    // 오른쪽: 등급 원형 도장
    const sx = 805;
    const sy = 588;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.14);
    ctx.beginPath();
    ctx.arc(0, 0, 88, 0, Math.PI * 2);
    ctx.fillStyle = rank.color + '15';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = rank.color;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = rank.color;
    ctx.font = `900 54px ${fontBase}`;
    ctx.fillText(rank.grade, 0, -14);
    ctx.font = `800 24px ${fontBase}`;
    ctx.fillText(rank.seal, 0, 38);
    ctx.restore();

    // 스탯 4칸 그리드
    const cards = [
      { label: '최대 칼답 콤보', value: `${stats.maxCombo}연속`, color: '#e85d3f' },
      { label: '칼답 성공률', value: `${stats.bestRate}%`, color: '#0d9488' },
      { label: '평균 답장 속도', value: stats.avgTimeText, color: '#2563eb' },
      { label: '오발송 대참사', value: `${stats.disasters}회`, color: stats.disasters > 0 ? '#dc2626' : '#059669' }
    ];
    const gridX = 118;
    const gridY = 748;
    const cw = 406;
    const ch = 128;
    const gap = 32;

    cards.forEach((c, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = gridX + col * (cw + gap);
      const y = gridY + row * (ch + 24);
      roundRect(ctx, x, y, cw, ch, 22);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = 'rgba(31, 41, 55, 0.1)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = c.color;
      roundRect(ctx, x + 20, y + 26, 8, ch - 52, 4);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#6b7280';
      ctx.font = `700 23px ${fontBase}`;
      ctx.fillText(c.label, x + 46, y + 44);

      ctx.fillStyle = '#111827';
      ctx.font = `900 44px ${fontBase}`;
      ctx.fillText(c.value, x + 46, y + 92);
    });

    // 한줄 심사평 / 오발송 박제 영수증
    roundRect(ctx, 118, 1026, W - 236, 146, 22);
    ctx.fillStyle = stats.lastDisaster ? '#fef2f2' : '#f0fdf4';
    ctx.fill();
    ctx.strokeStyle = stats.lastDisaster ? '#fecaca' : '#bbf7d0';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'center';
    if (stats.lastDisaster) {
      ctx.fillStyle = '#b91c1c';
      ctx.font = `800 23px ${fontBase}`;
      ctx.fillText(`오늘의 오발송 박제 · ${stats.lastDisaster.roomName}`, W / 2, 1066);
      ctx.fillStyle = '#7f1d1d';
      ctx.font = `700 26px ${fontBase}`;
      const lines = wrapText(ctx, `"${stats.lastDisaster.text}"`, W - 320);
      ctx.fillText(lines[0] || '', W / 2, 1110);
      ctx.fillStyle = '#991b1b';
      ctx.font = `600 21px ${fontBase}`;
      ctx.fillText(`→ ${stats.lastDisaster.tag || '전원 읽음 처리됨'}`, W / 2, 1148);
    } else {
      ctx.fillStyle = '#047857';
      ctx.font = `800 24px ${fontBase}`;
      ctx.fillText('✨ 무결점 클린 답장 달성 (오발송 0건)', W / 2, 1066);
      ctx.fillStyle = '#065f46';
      ctx.font = `700 25px ${fontBase}`;
      const lines = wrapText(ctx, rank.comment, W - 320);
      ctx.fillText(lines[0] || '', W / 2, 1110);
      if (lines[1]) ctx.fillText(lines[1], W / 2, 1146);
    }

    // 4개 단톡방 배지 바
    const roomTags = ['🏠 가족', '💼 직장', '🎓 동창회', '⚡ 동호회'];
    ctx.font = `700 22px ${fontBase}`;
    roomTags.forEach((label, i) => {
      const rx = 148 + i * 204;
      roundRect(ctx, rx, 1192, 172, 42, 21);
      ctx.fillStyle = '#1f2937';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(label, rx + 86, 1213);
    });

    // 날짜 + 일련번호
    const d = new Date();
    const dateStr = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    const serial = `NO.${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}-${String(stats.score % 9999).padStart(4, '0')}`;
    ctx.fillStyle = '#6b7280';
    ctx.font = `600 20px ${fontBase}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${dateStr} 발급 · ${serial}`, 118, 1258);

    ctx.textAlign = 'right';
    ctx.fillText('단톡방 읽씹 금지: 60초 눈치 답장 챌린지', W - 118, 1258);

    return canvas;
  }

  function downloadCertificate(stats) {
    const canvas = generateCertificateCanvas(stats);
    const filename = `group-chat-certificate-${stats.score}.png`;
    return new Promise((resolve) => {
      if (canvas.toBlob) {
        canvas.toBlob((blob) => {
          if (!blob) {
            resolve({ ok: false, filename });
            return;
          }
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1500);
          resolve({ ok: true, filename, width: canvas.width, height: canvas.height, bytes: blob.size });
        }, 'image/png');
      } else {
        const url = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        resolve({ ok: true, filename, width: canvas.width, height: canvas.height });
      }
    });
  }

  window.CHAT_CERT = {
    generateCertificateCanvas,
    downloadCertificate
  };
})();
