/* ============================================================
   동네 사진관: 프로시저럴 캔버스 인물·반려동물 & 뷰파인더 렌더러
   ============================================================ */

window.PortraitRenderer = (() => {
  const SKIN_TONES = ['#FBE0CE', '#F6D3BC', '#F2C7AB', '#FADBC6', '#EAC0A4'];
  const HAIR_COLORS = ['#1F2229', '#2E2622', '#443227', '#26232C', '#563D2E'];
  const HAIR_STYLES = ['short_part', 'bob', 'wave', 'ponytail', 'bangs', 'pomade'];

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function createSubject(typeId, defectRange) {
    const type = window.PhotoData.CUSTOMER_TYPES[typeId];
    const name = pick(type.names);
    const quote = pick(type.quotes);
    const isPet = Boolean(type.isPet);

    const subject = {
      typeId,
      type,
      name,
      quote,
      isPet,
      skin: pick(SKIN_TONES),
      hairColor: pick(HAIR_COLORS),
      hairStyle: pick(HAIR_STYLES),
      outfit: isPet ? 'pet_bow' : pick(type.outfitPool),
      petKind: isPet ? pick(type.petPool) : null,
      glasses: !isPet && (typeId === 'idcard' || typeId === 'passport' || Math.random() < 0.34),
      blush: Math.random() < 0.65,
      defects: []
    };

    // Build distinct retouch defects at natural face/hair/collar spots
    const minD = defectRange[0];
    const maxD = defectRange[1];
    const count = minD + Math.floor(Math.random() * (maxD - minD + 1));
    const candidates = buildDefectCandidates(subject);
    // Shuffle
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    subject.defects = candidates.slice(0, Math.min(count, candidates.length)).map((d, idx) => ({
      ...d,
      id: idx + 1,
      fixed: false
    }));

    return subject;
  }

  function buildDefectCandidates(subject) {
    if (subject.isPet) {
      return [
        { kind: 'petfur', label: '날린 털', lx: -68, ly: -52 },
        { kind: 'petfur', label: '삐친 귀털', lx: 66, ly: -64 },
        { kind: 'peteye', label: '눈곱 정리', lx: -24, ly: -12 },
        { kind: 'peteye', label: '눈물 자국', lx: 28, ly: -10 },
        { kind: 'collar', label: '리본 정렬', lx: 6, ly: 86 }
      ];
    }

    const list = [];
    const pool = subject.type.defectPool;

    if (pool.includes('blemish')) {
      list.push({ kind: 'blemish', label: '볼 잡티', lx: -34, ly: 8 });
      list.push({ kind: 'blemish', label: '이마 트러블', lx: 22, ly: -54 });
    }
    if (pool.includes('darkcircle')) {
      list.push({ kind: 'darkcircle', label: '다크서클', lx: -26, ly: -8 });
      list.push({ kind: 'darkcircle', label: '눈밑 그늘', lx: 27, ly: -8 });
    }
    if (pool.includes('strayhair')) {
      list.push({ kind: 'strayhair', label: '잔머리 정리', lx: 56, ly: -86 });
      list.push({ kind: 'strayhair', label: '삐친 옆머리', lx: -64, ly: -52 });
    }
    if (pool.includes('glare')) {
      list.push({
        kind: 'glare',
        label: subject.glasses ? '안경 빛반사' : '이마 번들거림',
        lx: subject.glasses ? 27 : -14,
        ly: subject.glasses ? -24 : -56
      });
    }
    if (pool.includes('collar')) {
      list.push({ kind: 'collar', label: '옷깃·넥타이', lx: 0, ly: 108 });
    }

    return list;
  }

  function getFrameRect(aspect, canvasW = 520, canvasH = 560) {
    const cx = canvasW / 2;
    const cy = canvasH / 2;
    let h = 404;
    let w = Math.round(h * aspect);
    if (w > 360) {
      w = 360;
      h = Math.round(w / aspect);
    }
    return {
      x: Math.round(cx - w / 2),
      y: Math.round(cy - h / 2),
      w,
      h,
      cx,
      cy
    };
  }

  function drawBackdrop(ctx, bgColor, w, h) {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.36, 30, w * 0.5, h * 0.5, w * 0.82);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.55, bgColor);
    grad.addColorStop(1, shadeHex(bgColor, -14));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  function shadeHex(hex, amt) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = Math.min(255, Math.max(0, (num >> 16) + amt));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amt));
    const b = Math.min(255, Math.max(0, (num & 0xff) + amt));
    return `rgb(${r},${g},${b})`;
  }

  /* ==================== HUMAN DRAWING ==================== */
  function drawHuman(ctx, subject, pose, showDefects) {
    const skin = subject.skin;
    const hair = subject.hairColor;
    const tiltRad = (pose.tiltDeg * Math.PI) / 180;

    // Torso / Shoulders (moves less than head tilt)
    ctx.save();
    ctx.rotate(tiltRad * 0.28);
    drawOutfit(ctx, subject);
    ctx.restore();

    // Neck
    ctx.save();
    ctx.rotate(tiltRad * 0.45);
    ctx.fillStyle = shadeHex(skin, -12);
    roundRect(ctx, -22, 54, 44, 52, 16);
    ctx.fill();
    ctx.restore();

    // Head group
    ctx.save();
    ctx.rotate(tiltRad);

    // Back hair layer
    drawBackHair(ctx, subject.hairStyle, hair);

    // Ears
    ctx.fillStyle = shadeHex(skin, -6);
    ctx.beginPath();
    ctx.ellipse(-66, -12, 11, 18, -0.1, 0, Math.PI * 2);
    ctx.ellipse(66, -12, 11, 18, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Face shape
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(-64, -34);
    ctx.bezierCurveTo(-66, -98, 66, -98, 64, -34);
    ctx.bezierCurveTo(64, 34, 38, 76, 0, 78);
    ctx.bezierCurveTo(-38, 76, -64, 34, -64, -34);
    ctx.closePath();
    ctx.fill();

    // Soft chin shadow
    ctx.fillStyle = 'rgba(130, 75, 50, 0.08)';
    ctx.beginPath();
    ctx.ellipse(0, 62, 34, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cheek blush
    if (subject.blush) {
      ctx.fillStyle = 'rgba(235, 125, 115, 0.16)';
      ctx.beginPath();
      ctx.ellipse(-36, 12, 16, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(36, 12, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyebrows
    ctx.strokeStyle = hair;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-42, -41);
    ctx.quadraticCurveTo(-27, -46, -13, -41);
    ctx.moveTo(13, -41);
    ctx.quadraticCurveTo(27, -46, 42, -41);
    ctx.stroke();

    // Eyes with blink & gaze shift
    const gazeX = pose.gazeX || 0;
    drawHumanEye(ctx, -27, -23, pose.blink, gazeX);
    drawHumanEye(ctx, 27, -23, pose.blink, gazeX);

    // Nose
    ctx.strokeStyle = 'rgba(140, 88, 66, 0.45)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(-3, 8);
    ctx.quadraticCurveTo(0, 12, 5, 9);
    ctx.stroke();

    // Mouth
    drawHumanMouth(ctx, pose.mouthState, subject.type.neutralMouthRequired);

    // Glasses
    if (subject.glasses) {
      ctx.strokeStyle = '#2B313C';
      ctx.lineWidth = 3.2;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      roundRect(ctx, -50, -37, 42, 27, 8);
      ctx.fill();
      ctx.stroke();
      roundRect(ctx, 8, -37, 42, 27, 8);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8, -25);
      ctx.lineTo(8, -25);
      ctx.moveTo(-50, -25);
      ctx.lineTo(-62, -21);
      ctx.moveTo(50, -25);
      ctx.lineTo(62, -21);
      ctx.stroke();
    }

    // Front hair layer
    drawFrontHair(ctx, subject.hairStyle, hair);

    // Unfixed head defects
    if (showDefects) {
      for (const d of subject.defects) {
        if (!d.fixed && d.kind !== 'collar') {
          drawDefectVisual(ctx, d);
        }
      }
    }

    ctx.restore();

    // Unfixed collar defect
    if (showDefects) {
      for (const d of subject.defects) {
        if (!d.fixed && d.kind === 'collar') {
          drawDefectVisual(ctx, d);
        }
      }
    }
  }

  function drawHumanEye(ctx, x, y, blink, gazeX) {
    if (blink > 0.65) {
      // Eyes shut!
      ctx.strokeStyle = '#1E2229';
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 12, y + 1);
      ctx.quadraticCurveTo(x, y + 7, x + 12, y + 1);
      ctx.stroke();
      return;
    }

    const openH = Math.max(2.5, 9.5 * (1 - blink * 0.85));
    // Sclera
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(x, y, 12.5, openH, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iris + pupil
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, 12.5, openH, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#251E1B';
    ctx.beginPath();
    ctx.arc(x + gazeX, y, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(x + gazeX - 2.2, y - 2.2, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Upper eyelid
    ctx.strokeStyle = '#1E2229';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(x, y, 12.8, openH, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }

  function drawHumanMouth(ctx, mouthState, neutralPreferred) {
    ctx.lineCap = 'round';
    if (mouthState === 'open') {
      // Talking / awkward open mouth!
      ctx.fillStyle = '#B84B4B';
      ctx.beginPath();
      ctx.ellipse(0, 34, 13, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-8, 28, 16, 4);
      return;
    }
    if (mouthState === 'awkward') {
      ctx.strokeStyle = '#9C4E47';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, 34);
      ctx.quadraticCurveTo(0, 29, 14, 36);
      ctx.stroke();
      return;
    }
    // Natural studio smile / passport gentle closed smile
    ctx.strokeStyle = '#A84E49';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    if (neutralPreferred) {
      ctx.moveTo(-14, 34);
      ctx.quadraticCurveTo(0, 37, 14, 34);
    } else {
      ctx.moveTo(-16, 31);
      ctx.quadraticCurveTo(0, 42, 16, 31);
    }
    ctx.stroke();
  }

  function drawOutfit(ctx, subject) {
    const outfit = subject.outfit;
    const collarCrooked = subject.defects.some((d) => d.kind === 'collar' && !d.fixed);

    // Base shoulders silhouette
    let bodyColor = '#283446';
    let innerColor = '#FFFFFF';
    let tieColor = '#C6433B';

    if (outfit === 'suit_charcoal') { bodyColor = '#3A404A'; tieColor = '#2A5B84'; }
    else if (outfit === 'blouse_cream') { bodyColor = '#EFE4D4'; innerColor = '#FFFDF8'; tieColor = null; }
    else if (outfit === 'knit_dark') { bodyColor = '#2E3B39'; innerColor = '#DCE4E2'; tieColor = null; }
    else if (outfit === 'shirt_navy') { bodyColor = '#2F4668'; innerColor = '#E7EFF8'; tieColor = null; }
    else if (outfit === 'jacket_slate') { bodyColor = '#465261'; innerColor = '#F4F6F9'; tieColor = null; }
    else if (outfit === 'shirt_blue') { bodyColor = '#6B8FB8'; innerColor = '#FFFFFF'; tieColor = null; }
    else if (outfit === 'uniform_navy') { bodyColor = '#23314B'; innerColor = '#FFFFFF'; tieColor = '#C94D46'; }
    else if (outfit === 'hoodie_sage') { bodyColor = '#5E8475'; innerColor = '#496B5E'; tieColor = null; }
    else if (outfit === 'hoodie_coral') { bodyColor = '#C96E5B'; innerColor = '#A85444'; tieColor = null; }

    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(-155, 250);
    ctx.quadraticCurveTo(-150, 118, -56, 94);
    ctx.lineTo(56, 94);
    ctx.quadraticCurveTo(150, 118, 155, 250);
    ctx.closePath();
    ctx.fill();

    // Inner V-neck shirt
    ctx.fillStyle = innerColor;
    ctx.beginPath();
    ctx.moveTo(-36, 92);
    ctx.lineTo(0, 165);
    ctx.lineTo(36, 92);
    ctx.closePath();
    ctx.fill();

    // Collar flaps
    ctx.save();
    if (collarCrooked) ctx.rotate(0.14);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = 'rgba(30,36,44,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-38, 92);
    ctx.lineTo(-10, 128);
    ctx.lineTo(-4, 102);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(38, 92);
    ctx.lineTo(10, 128);
    ctx.lineTo(4, 102);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (tieColor) {
      ctx.fillStyle = tieColor;
      ctx.beginPath();
      ctx.moveTo(-8, 106);
      ctx.lineTo(8, 106);
      ctx.lineTo(12, 185);
      ctx.lineTo(0, 200);
      ctx.lineTo(-12, 185);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBackHair(ctx, style, color) {
    ctx.fillStyle = color;
    if (style === 'bob') {
      roundRect(ctx, -78, -96, 156, 174, 58);
      ctx.fill();
    } else if (style === 'wave') {
      roundRect(ctx, -84, -98, 168, 210, 62);
      ctx.fill();
    } else if (style === 'ponytail') {
      ctx.beginPath();
      ctx.ellipse(0, -40, 74, 68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(42, 42, 26, 56, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(0, -42, 72, 66, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFrontHair(ctx, style, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    if (style === 'bangs' || style === 'bob') {
      ctx.moveTo(-69, -30);
      ctx.bezierCurveTo(-72, -112, 72, -112, 69, -30);
      ctx.lineTo(54, -42);
      ctx.lineTo(42, -55);
      ctx.lineTo(20, -48);
      ctx.lineTo(0, -56);
      ctx.lineTo(-24, -46);
      ctx.lineTo(-46, -54);
      ctx.closePath();
    } else if (style === 'pomade') {
      ctx.moveTo(-66, -34);
      ctx.bezierCurveTo(-74, -118, 70, -118, 67, -34);
      ctx.quadraticCurveTo(44, -76, 14, -72);
      ctx.quadraticCurveTo(-24, -84, -66, -34);
      ctx.closePath();
    } else {
      // Natural side part
      ctx.moveTo(-68, -28);
      ctx.bezierCurveTo(-74, -114, 74, -114, 68, -28);
      ctx.quadraticCurveTo(50, -68, 16, -68);
      ctx.lineTo(8, -50);
      ctx.quadraticCurveTo(-28, -72, -68, -28);
      ctx.closePath();
    }
    ctx.fill();

    // Soft hair highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -58, 46, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  }

  /* ==================== PET DRAWING ==================== */
  function drawPet(ctx, subject, pose, showDefects) {
    const kind = subject.petKind || 'shiba';
    const tiltRad = (pose.tiltDeg * Math.PI) / 180;
    const isCat = kind === 'cheese_cat' || kind === 'tux_cat';

    const palette = {
      shiba: { fur: '#DF9B55', muzzle: '#FFF4E2', earIn: '#F3B8A2', nose: '#272220' },
      poodle: { fur: '#C78A5B', muzzle: '#E2AC7E', earIn: '#B67749', nose: '#2A211C' },
      cheese_cat: { fur: '#E8A551', muzzle: '#FFF6E6', earIn: '#F4B6AA', nose: '#DE7F7B' },
      tux_cat: { fur: '#2B3038', muzzle: '#F8F9FA', earIn: '#E6A7A7', nose: '#E28988' }
    }[kind];

    // Cute shoulders + bowtie
    ctx.save();
    ctx.rotate(tiltRad * 0.25);
    ctx.fillStyle = palette.fur;
    ctx.beginPath();
    ctx.ellipse(0, 155, 118, 95, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.muzzle;
    ctx.beginPath();
    ctx.ellipse(0, 155, 58, 70, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Bowtie collar
    const collarCrooked = subject.defects.some((d) => d.kind === 'collar' && !d.fixed);
    ctx.save();
    ctx.translate(0, 88);
    if (collarCrooked) ctx.rotate(0.28);
    ctx.fillStyle = '#DC493A';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-26, -13);
    ctx.lineTo(-26, 13);
    ctx.closePath();
    ctx.moveTo(0, 0);
    ctx.lineTo(26, -13);
    ctx.lineTo(26, 13);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#B53023';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();

    // Head
    ctx.save();
    ctx.rotate(tiltRad);

    // Ears
    if (kind === 'poodle') {
      ctx.fillStyle = shadeHex(palette.fur, -14);
      ctx.beginPath();
      ctx.ellipse(-74, -22, 26, 54, 0.22, 0, Math.PI * 2);
      ctx.ellipse(74, -22, 26, 54, -0.22, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Pointy ears (shiba / cat)
      drawTriEar(ctx, -56, -72, -1, palette.fur, palette.earIn);
      drawTriEar(ctx, 56, -72, 1, palette.fur, palette.earIn);
    }

    // Head main circle
    ctx.fillStyle = palette.fur;
    ctx.beginPath();
    ctx.ellipse(0, -10, 76, 72, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fluffy cheeks / muzzle
    ctx.fillStyle = palette.muzzle;
    ctx.beginPath();
    ctx.ellipse(0, 18, 52, 40, 0, 0, Math.PI * 2);
    ctx.fill();

    if (kind === 'cheese_cat') {
      // Forehead tabby stripes
      ctx.strokeStyle = '#C47E2F';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -76); ctx.lineTo(0, -56);
      ctx.moveTo(-14, -72); ctx.lineTo(-10, -54);
      ctx.moveTo(14, -72); ctx.lineTo(10, -54);
      ctx.stroke();
    }

    // Eyes
    const gazeX = pose.gazeX || 0;
    [-28, 28].forEach((ex) => {
      if (pose.blink > 0.65) {
        ctx.strokeStyle = '#1E1D1B';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(ex - 11, -18);
        ctx.quadraticCurveTo(ex, -12, ex + 11, -18);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#1C1917';
        ctx.beginPath();
        ctx.arc(ex + gazeX * 0.9, -18, 10.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex + gazeX * 0.9 - 3.2, -21.5, 3.3, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Nose & mouth
    ctx.fillStyle = palette.nose;
    ctx.beginPath();
    ctx.ellipse(0, 6, 9, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3B2F2B';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(0, 18);
    ctx.moveTo(0, 18);
    ctx.quadraticCurveTo(-11, 27, -18, 20);
    ctx.moveTo(0, 18);
    ctx.quadraticCurveTo(11, 27, 18, 20);
    ctx.stroke();

    if (pose.mouthState === 'open') {
      // Cute tongue sticking out
      ctx.fillStyle = '#F07C84';
      ctx.beginPath();
      ctx.ellipse(0, 29, 8.5, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isCat) {
      // Whiskers
      ctx.strokeStyle = 'rgba(60,50,45,0.45)';
      ctx.lineWidth = 1.8;
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * 34, 12); ctx.lineTo(dir * 68, 6);
        ctx.moveTo(dir * 36, 18); ctx.lineTo(dir * 70, 19);
        ctx.moveTo(dir * 34, 24); ctx.lineTo(dir * 64, 30);
        ctx.stroke();
      });
    }

    if (showDefects) {
      for (const d of subject.defects) {
        if (!d.fixed && d.kind !== 'collar') {
          drawDefectVisual(ctx, d);
        }
      }
    }

    ctx.restore();

    if (showDefects) {
      for (const d of subject.defects) {
        if (!d.fixed && d.kind === 'collar') {
          drawDefectVisual(ctx, d);
        }
      }
    }
  }

  function drawTriEar(ctx, x, y, dir, outer, inner) {
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.moveTo(x - dir * 18, y + 26);
    ctx.lineTo(x + dir * 14, y - 34);
    ctx.lineTo(x + dir * 24, y + 32);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.moveTo(x - dir * 8, y + 20);
    ctx.lineTo(x + dir * 11, y - 18);
    ctx.lineTo(x + dir * 16, y + 24);
    ctx.closePath();
    ctx.fill();
  }

  /* ==================== DEFECT VISUALS ==================== */
  function drawDefectVisual(ctx, d) {
    ctx.save();
    ctx.translate(d.lx, d.ly);

    if (d.kind === 'blemish') {
      ctx.fillStyle = 'rgba(218, 72, 68, 0.78)';
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(240, 130, 120, 0.45)';
      ctx.beginPath();
      ctx.arc(4, 4, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'darkcircle') {
      ctx.strokeStyle = 'rgba(72, 64, 96, 0.52)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -6, 13, Math.PI * 0.16, Math.PI * 0.84);
      ctx.stroke();
    } else if (d.kind === 'strayhair' || d.kind === 'petfur') {
      ctx.strokeStyle = d.kind === 'petfur' ? '#A86D38' : '#262226';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, 10);
      ctx.quadraticCurveTo(4, -6, 14, -14);
      ctx.moveTo(-2, 12);
      ctx.quadraticCurveTo(10, 0, 18, -3);
      ctx.stroke();
    } else if (d.kind === 'glare') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 6, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'peteye') {
      ctx.fillStyle = 'rgba(130, 96, 72, 0.72)';
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'collar') {
      ctx.strokeStyle = 'rgba(220, 73, 58, 0.78)';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawSubject(ctx, subject, pose, showDefects = true) {
    if (subject.isPet) {
      drawPet(ctx, subject, pose, showDefects);
    } else {
      drawHuman(ctx, subject, pose, showDefects);
    }
  }

  function applyToneFilterOverlay(ctx, rect, bright, warmth) {
    // Brightness overlay
    if (bright > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(bright / 40) * 0.24})`;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    } else if (bright < 0) {
      ctx.fillStyle = `rgba(14, 18, 26, ${(Math.abs(bright) / 40) * 0.34})`;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    }

    // Warmth (amber) vs Cool (cyan-blue) tint overlay
    if (warmth > 0) {
      ctx.fillStyle = `rgba(255, 168, 76, ${(warmth / 40) * 0.22})`;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    } else if (warmth < 0) {
      ctx.fillStyle = `rgba(74, 168, 255, ${(Math.abs(warmth) / 40) * 0.22})`;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    }
  }

  /* ==================== MAIN SCENE RENDER ==================== */
  function renderStage(ctx, state, nowMs) {
    const W = 520;
    const H = 560;
    const subject = state.subject;
    const rect = getFrameRect(subject.type.aspect, W, H);

    ctx.clearRect(0, 0, W, H);

    if (state.step === 1) {
      // Live camera viewfinder
      drawBackdrop(ctx, subject.type.bgColor, W, H);
      ctx.save();
      ctx.translate(W / 2 + state.livePose.shiftX, H / 2 + 20 + state.livePose.shiftY);
      drawSubject(ctx, subject, state.livePose, true);
      ctx.restore();
      drawViewfinderHUD(ctx, W, H, rect, state.afScore, state.livePose, subject);
    } else {
      // Steps 2, 3, 4: Cropped photo composition
      const tx = rect.cx + state.cropX;
      const ty = rect.cy + 18 + state.cropY;
      const sc = state.cropScale;

      if (state.step === 2) {
        // Show full photo behind dark translucent mask so player sees where to drag
        drawBackdrop(ctx, subject.type.bgColor, W, H);
        ctx.save();
        ctx.translate(tx, ty);
        ctx.scale(sc, sc);
        drawSubject(ctx, subject, state.capturedPose, true);
        ctx.restore();

        drawCropOverlay(ctx, W, H, rect, state.cropAccuracy, subject.type.specLabel);
      } else {
        // Steps 3 & 4: Clean darkroom desk + framed ID photo print
        ctx.fillStyle = '#181D25';
        ctx.fillRect(0, 0, W, H);

        // White photographic paper border
        ctx.fillStyle = '#FFFDF8';
        roundRect(ctx, rect.x - 10, rect.y - 10, rect.w + 20, rect.h + 20, 8);
        ctx.fill();

        // Clipped ID photo
        ctx.save();
        ctx.beginPath();
        ctx.rect(rect.x, rect.y, rect.w, rect.h);
        ctx.clip();

        drawBackdrop(ctx, subject.type.bgColor, W, H);
        ctx.save();
        ctx.translate(tx, ty);
        ctx.scale(sc, sc);
        drawSubject(ctx, subject, state.capturedPose, true);
        ctx.restore();

        if (state.step === 4) {
          applyToneFilterOverlay(ctx, rect, state.bright, state.warmth);
        }
        ctx.restore();

        // Step 3: Interactive Retouch Markers
        if (state.step === 3) {
          drawRetouchMarkers(ctx, state, rect, nowMs);
        }

        // Step 4: Studio Tone Badge & Target Preview
        if (state.step === 4) {
          drawToneHUD(ctx, rect, state);
        }
      }
    }

    // Active sparkle particles
    if (state.particles.length > 0) {
      drawParticles(ctx, state.particles);
    }
  }

  function getDefectScreenPos(defect, state, rect) {
    const tx = rect.cx + state.cropX;
    const ty = rect.cy + 18 + state.cropY;
    const sc = state.cropScale;
    const tiltRad = ((state.capturedPose ? state.capturedPose.tiltDeg : 0) * Math.PI) / 180;
    const r = defect.kind === 'collar' ? tiltRad * 0.28 : tiltRad;
    const cos = Math.cos(r);
    const sin = Math.sin(r);
    const rx = defect.lx * cos - defect.ly * sin;
    const ry = defect.lx * sin + defect.ly * cos;

    // Clamp cleanly inside photo frame so every defect is always tappable
    const sx = Math.min(rect.x + rect.w - 22, Math.max(rect.x + 22, tx + rx * sc));
    const sy = Math.min(rect.y + rect.h - 22, Math.max(rect.y + 22, ty + ry * sc));
    return { x: sx, y: sy };
  }

  function drawRetouchMarkers(ctx, state, rect, nowMs) {
    const pulse = 1 + Math.sin(nowMs * 0.008) * 0.14;
    for (const d of state.subject.defects) {
      if (d.fixed) continue;
      const pos = getDefectScreenPos(d, state, rect);

      // Pulsing outer ring
      ctx.save();
      ctx.strokeStyle = '#DC493A';
      ctx.lineWidth = 2.6;
      ctx.fillStyle = 'rgba(220, 73, 58, 0.14)';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 20 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Number badge
      ctx.fillStyle = '#DC493A';
      ctx.beginPath();
      ctx.arc(pos.x + 15, pos.y - 15, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(d.id), pos.x + 15, pos.y - 14.5);
      ctx.restore();
    }
  }

  function drawViewfinderHUD(ctx, W, H, rect, afScore, pose, subject) {
    // Subtle dark vignette frame
    ctx.strokeStyle = 'rgba(20, 24, 31, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, W - 40, H - 40);

    // Rule of thirds light lines
    ctx.strokeStyle = 'rgba(23, 27, 34, 0.10)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W / 3, 24); ctx.lineTo(W / 3, H - 24);
    ctx.moveTo((W * 2) / 3, 24); ctx.lineTo((W * 2) / 3, H - 24);
    ctx.moveTo(24, H / 3); ctx.lineTo(W - 24, H / 3);
    ctx.moveTo(24, (H * 2) / 3); ctx.lineTo(W - 24, (H * 2) / 3);
    ctx.stroke();

    // AF Lock Box around face
    const color = afScore >= 82 ? '#1FC784' : afScore >= 56 ? '#E6A924' : '#E04A3A';
    const bx = W / 2 - 96;
    const by = H / 2 - 122;
    const bw = 192;
    const bh = 216;
    const cl = 24;

    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'square';
    ctx.beginPath();
    // TL
    ctx.moveTo(bx, by + cl); ctx.lineTo(bx, by); ctx.lineTo(bx + cl, by);
    // TR
    ctx.moveTo(bx + bw - cl, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + cl);
    // BL
    ctx.moveTo(bx, by + bh - cl); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + cl, by + bh);
    // BR
    ctx.moveTo(bx + bw - cl, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by + bh - cl);
    ctx.stroke();

    // Telemetry strip at bottom
    ctx.fillStyle = 'rgba(20, 24, 31, 0.78)';
    roundRect(ctx, 28, H - 52, W - 56, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#F5EFE4';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`AF-C  1/250s  F2.8  ISO200`, 42, H - 37);

    let alertText = '초점 완벽! 지금 찰칵!';
    if (pose.blink > 0.55) alertText = '눈 감음 주의!';
    else if (Math.abs(pose.tiltDeg) > 6.5) alertText = '고개 기울어짐!';
    else if (pose.mouthState === 'open') alertText = subject.isPet ? '혀 내밈 주의!' : '입 벌어짐 주의!';
    else if (afScore < 82) alertText = '조금만 더 정면...';

    ctx.fillStyle = color;
    ctx.textAlign = 'right';
    ctx.fillText(alertText, W - 42, H - 37);
  }

  function drawCropOverlay(ctx, W, H, rect, acc, specLabel) {
    // Dark mask outside crop frame
    ctx.fillStyle = 'rgba(14, 18, 24, 0.72)';
    ctx.fillRect(0, 0, W, rect.y);
    ctx.fillRect(0, rect.y + rect.h, W, H - (rect.y + rect.h));
    ctx.fillRect(0, rect.y, rect.x, rect.h);
    ctx.fillRect(rect.x + rect.w, rect.y, W - (rect.x + rect.w), rect.h);

    const color = acc >= 88 ? '#24D692' : acc >= 68 ? '#F0B23A' : '#EF5B4C';

    // Frame border
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

    // Spec guide lines inside frame: crown line, eye line, chin line, head oval
    ctx.save();
    ctx.strokeStyle = color;
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.8;

    const crownY = rect.cy - 92;
    const eyeY = rect.cy - 6;
    const chinY = rect.cy + 96;

    // Head oval guide
    ctx.beginPath();
    ctx.ellipse(rect.cx, rect.cy + 2, 74, 94, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Horizontal ticks
    ctx.beginPath();
    ctx.moveTo(rect.x + 14, crownY); ctx.lineTo(rect.x + rect.w - 14, crownY);
    ctx.moveTo(rect.x + 14, eyeY); ctx.lineTo(rect.x + rect.w - 14, eyeY);
    ctx.moveTo(rect.x + 14, chinY); ctx.lineTo(rect.x + rect.w - 14, chinY);
    // Vertical centerline
    ctx.moveTo(rect.cx, rect.y + 12); ctx.lineTo(rect.cx, rect.y + rect.h - 12);
    ctx.stroke();
    ctx.restore();

    // Spec labels
    ctx.fillStyle = 'rgba(18, 22, 29, 0.82)';
    roundRect(ctx, rect.x + 8, rect.y + 8, 126, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`규격: ${specLabel}`, rect.x + 15, rect.y + 19);

    ctx.fillStyle = color;
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('정수리', rect.x + rect.w - 16, crownY - 9);
    ctx.fillText('눈높이', rect.x + rect.w - 16, eyeY - 9);
    ctx.fillText('턱선', rect.x + rect.w - 16, chinY - 9);
  }

  function drawToneHUD(ctx, rect, state) {
    const acc = state.toneAccuracy;
    const color = acc >= 88 ? '#24D692' : acc >= 68 ? '#F0B23A' : '#EF5B4C';
    ctx.fillStyle = 'rgba(18, 22, 29, 0.84)';
    roundRect(ctx, rect.x + 10, rect.y + rect.h - 36, rect.w - 20, 26, 7);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      acc >= 88 ? `인화 톤 완벽! (${acc}%) 지금 출력하세요` : `타깃 톤 일치 ${acc}% · 슬라이더를 초록 구간에 맞추세요`,
      rect.cx,
      rect.y + rect.h - 23
    );
  }

  function drawParticles(ctx, particles) {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /* ==================== PRINT 4-CUT SHEET RENDER ==================== */
  function renderPrintSheet(canvas, state) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#F7F2E8';
    ctx.fillRect(0, 0, W, H);

    // Create single crisp photo snapshot offscreen
    const snap = renderSinglePhotoCanvas(state, 160, 200);

    // 4-cut layout (4 portraits in a row)
    const padX = 12;
    const gap = 8;
    const cellW = Math.floor((W - padX * 2 - gap * 3) / 4);
    const cellH = Math.round(cellW * (1 / state.subject.type.aspect));
    const clampedH = Math.min(H - 28, cellH);
    const topY = Math.round((H - clampedH) / 2);

    for (let i = 0; i < 4; i++) {
      const x = padX + i * (cellW + gap);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x - 2, topY - 2, cellW + 4, clampedH + 4);
      ctx.drawImage(snap, x, topY, cellW, clampedH);
      ctx.strokeStyle = 'rgba(30,36,44,0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, topY, cellW, clampedH);
    }

    // Return single photo dataURL so certificate can embed latest best cut
    return snap.toDataURL('image/png');
  }

  function renderSinglePhotoCanvas(state, outW = 240, outH = 300) {
    const off = document.createElement('canvas');
    off.width = outW;
    off.height = outH;
    const octx = off.getContext('2d');
    const rect = getFrameRect(state.subject.type.aspect, 520, 560);

    drawBackdrop(octx, state.subject.type.bgColor, outW, outH);

    const scaleX = outW / rect.w;
    const scaleY = outH / rect.h;
    const s = Math.min(scaleX, scaleY);

    octx.save();
    octx.translate(outW / 2 + state.cropX * s, outH / 2 + (18 + state.cropY) * s);
    octx.scale(state.cropScale * s, state.cropScale * s);
    drawSubject(octx, state.subject, state.capturedPose, true);
    octx.restore();

    applyToneFilterOverlay(octx, { x: 0, y: 0, w: outW, h: outH }, state.bright, state.warmth);
    return off;
  }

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

  return {
    createSubject,
    getFrameRect,
    getDefectScreenPos,
    renderStage,
    renderPrintSheet,
    roundRect
  };
})();
