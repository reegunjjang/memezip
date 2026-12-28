/* 동네 방앗간: 1080×1350 명인 인증서/상장 PNG 생성기 */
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

  function drawCornerOrnament(ctx, cx, cy, flipX, flipY) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(flipX, flipY);
    ctx.strokeStyle = '#C8922E';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 44);
    ctx.lineTo(0, 0);
    ctx.lineTo(44, 0);
    ctx.moveTo(12, 34);
    ctx.lineTo(12, 12);
    ctx.lineTo(34, 12);
    ctx.stroke();
    ctx.fillStyle = '#B83227';
    ctx.fillRect(20, 20, 8, 8);
    ctx.restore();
  }

  function drawCrest(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    // 금빛 원형 메달
    const grad = ctx.createRadialGradient(0, -10, 10, 0, 0, 74);
    grad.addColorStop(0, '#FFF6DA');
    grad.addColorStop(0.7, '#E8BA55');
    grad.addColorStop(1, '#A66E14');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#5C3A21';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 61, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#FFF7E2';
    ctx.stroke();

    // 중앙 참기름 병 일러스트
    ctx.fillStyle = '#B83227';
    roundRect(ctx, -11, -44, 22, 11, 3);
    ctx.fill();
    ctx.fillStyle = '#F6EFE2';
    ctx.fillRect(-8, -33, 16, 10);
    ctx.fillStyle = '#D98A1A';
    ctx.beginPath();
    ctx.moveTo(-16, -23);
    ctx.lineTo(16, -23);
    ctx.lineTo(24, -4);
    ctx.lineTo(24, 34);
    ctx.quadraticCurveTo(24, 42, 16, 42);
    ctx.lineTo(-16, 42);
    ctx.quadraticCurveTo(-24, 42, -24, 34);
    ctx.lineTo(-24, -4);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#3D2514';
    ctx.stroke();

    // 병 라벨
    ctx.fillStyle = '#FBF7EE';
    roundRect(ctx, -16, -2, 32, 26, 4);
    ctx.fill();
    ctx.strokeStyle = '#5C3A21';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#B83227';
    ctx.font = '900 18px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('명인', 0, 11);
    ctx.restore();
  }

  function drawSeal(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.04);
    ctx.strokeStyle = '#B82520';
    ctx.fillStyle = 'rgba(184, 37, 32, 0.08)';
    ctx.lineWidth = 6;
    roundRect(ctx, -56, -56, 112, 112, 8);
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.strokeRect(-46, -46, 92, 92);

    ctx.fillStyle = '#B82520';
    ctx.font = '900 28px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('방앗', -19, -20);
    ctx.fillText('간명', 19, -20);
    ctx.fillText('인인', -19, 20);
    ctx.fillText('증印', 19, 20);
    ctx.restore();
  }

  function renderCertificateCanvas(save, playerName) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');

    // 1. 한지 배경
    const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1350);
    bgGrad.addColorStop(0, '#FBF6EA');
    bgGrad.addColorStop(0.5, '#F5EBDA');
    bgGrad.addColorStop(1, '#EFE0C6');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 1350);

    // 한지 미세 섬유 질감
    ctx.save();
    ctx.globalAlpha = 0.07;
    for (let i = 0; i < 420; i++) {
      const rx = (i * 197) % 1080;
      const ry = (i * 353) % 1350;
      const len = 18 + (i % 40);
      ctx.strokeStyle = i % 2 === 0 ? '#8C6740' : '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + len, ry + ((i % 5) - 2) * 3);
      ctx.stroke();
    }
    ctx.restore();

    // 2. 외곽 전통 이중 프레임
    ctx.strokeStyle = '#3D2514';
    ctx.lineWidth = 14;
    ctx.strokeRect(36, 36, 1008, 1278);

    ctx.strokeStyle = '#C8922E';
    ctx.lineWidth = 5;
    ctx.strokeRect(56, 56, 968, 1238);

    ctx.strokeStyle = '#B83227';
    ctx.lineWidth = 2;
    ctx.strokeRect(68, 68, 944, 1214);

    // 네 모서리 전통 장식
    drawCornerOrnament(ctx, 84, 84, 1, 1);
    drawCornerOrnament(ctx, 996, 84, -1, 1);
    drawCornerOrnament(ctx, 84, 1266, 1, -1);
    drawCornerOrnament(ctx, 996, 1266, -1, -1);

    // 3. 상단 엠블럼 & 문서 번호
    drawCrest(ctx, 540, 185);

    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');

    ctx.fillStyle = '#7A4E2D';
    ctx.font = '700 24px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`제 ${y}-${m}${d}-01 호  ·  전통시장 장인인증위원회`, 540, 295);

    // 4. 타이틀
    ctx.fillStyle = '#2C1E14';
    ctx.font = '900 66px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('동네 방앗간 명인 인증서', 540, 382);

    // 장식 구분선
    ctx.strokeStyle = '#C8922E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(220, 418);
    ctx.lineTo(860, 418);
    ctx.stroke();

    // 5. 수상자 성명 & 칭호
    const rank = global.MillData.getMasterRank(save);
    const displayName = (playerName || (save.settings && save.settings.playerName) || '방앗간 사장님').trim().slice(0, 16) || '방앗간 사장님';

    ctx.fillStyle = '#B83227';
    roundRect(ctx, 360, 448, 360, 52, 26);
    ctx.fill();
    ctx.fillStyle = '#FFF9EC';
    ctx.font = '800 26px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(`${rank.grade} · ${rank.title}`, 540, 482);

    ctx.fillStyle = '#5C3A21';
    ctx.font = '700 28px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('성 명', 540, 550);

    ctx.fillStyle = '#1E140D';
    ctx.font = '900 64px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(displayName, 540, 628);

    // 6. 인증 문구
    ctx.fillStyle = '#3D2514';
    ctx.font = '600 29px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('위 사람은 타지 않는 황금 참깨 로스팅과', 540, 706);
    ctx.fillText('칼같은 고춧가루 굵기 조절로 온 동네 명절·김장철', 540, 750);
    ctx.fillText('밥상을 고소하게 책임졌기에 이 인증서를 수여합니다.', 540, 794);

    // 7. 기록 요약 카드 4칸
    const stagesObj = save.stages || {};
    const clearedCount = Object.values(stagesObj).filter((s) => s.cleared).length;
    const totalStars = Object.values(stagesObj).reduce((acc, s) => acc + (s.stars || 0), 0);
    const endlessBest = (save.endless && save.endless.bestScore) || 0;
    const maxStreak = (save.endless && save.endless.maxStreak) || 0;
    const totalServed = (save.stats && save.stats.totalServed) || 0;
    const perfectCount = (save.stats && save.stats.perfectCount) || 0;

    const cards = [
      { label: '캠페인 달성', value: `${clearedCount} / 10 스테이지`, sub: `획득 별 ★ ${totalStars} / 30` },
      { label: '무한 모드 최고 점수', value: `${endlessBest.toLocaleString()} 점`, sub: `최대 연속 ${maxStreak}명` },
      { label: '누적 단골 서빙', value: `${totalServed.toLocaleString()} 명`, sub: '전통시장 손님 만족' },
      { label: '특상(S급) 제작', value: `${perfectCount.toLocaleString()} 개`, sub: '황금빛 완벽 품질' }
    ];

    const startX = 114;
    const startY = 848;
    const cardW = 412;
    const cardH = 132;
    const gapX = 28;
    const gapY = 24;

    cards.forEach((c, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = startX + col * (cardW + gapX);
      const yPos = startY + row * (cardH + gapY);

      ctx.fillStyle = '#FFFBF2';
      roundRect(ctx, x, yPos, cardW, cardH, 16);
      ctx.fill();
      ctx.strokeStyle = '#D5BC94';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#7A4E2D';
      ctx.font = '700 22px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(c.label, x + 26, yPos + 38);

      ctx.fillStyle = '#2C1E14';
      ctx.font = '900 36px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
      ctx.fillText(c.value, x + 26, yPos + 84);

      ctx.fillStyle = '#B83227';
      ctx.font = '700 20px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
      ctx.fillText(c.sub, x + 26, yPos + 114);
    });

    // 8. 하단 발급일자 & 직인
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4A3321';
    ctx.font = '700 28px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(`${y}년 ${m}월 ${d}일`, 540, 1185);

    ctx.fillStyle = '#2C1E14';
    ctx.font = '900 36px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('전통시장 동네 방앗간 협회', 485, 1244);

    drawSeal(ctx, 790, 1212);

    return canvas;
  }

  function downloadCertificatePng(save, playerName) {
    const canvas = renderCertificateCanvas(save, playerName);
    const filename = 'dongne-bangatgan-certificate.png';
    return new Promise((resolve) => {
      if (canvas.toBlob) {
        canvas.toBlob((blob) => {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 1500);
          resolve({ width: canvas.width, height: canvas.height, filename, dataUrl: canvas.toDataURL('image/png') });
        }, 'image/png');
      } else {
        const dataUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        resolve({ width: canvas.width, height: canvas.height, filename, dataUrl });
      }
    });
  }

  global.MillCertificate = {
    renderCertificateCanvas,
    downloadCertificatePng
  };
})(window);
