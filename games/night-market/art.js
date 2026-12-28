/* Procedural Canvas 2D Art & 1080x1350 Certificate Renderer for Night Market Food Truck */
(() => {
  'use strict';

  const FOODS = {
    chicken: { id: 'chicken', name: '닭꼬치', short: '닭꼬치', basePrice: 1800, cookSpeed: 1.0 },
    heart:   { id: 'heart',   name: '염통꼬치', short: '염통', basePrice: 2000, cookSpeed: 1.15 },
    tako:    { id: 'tako',    name: '타코야키', short: '타코', basePrice: 2300, cookSpeed: 0.92 }
  };

  const SAUCES = {
    soy:    { id: 'soy',    name: '달콤간장', short: '간장', color: '#7b3f16', hi: '#b5672c', text: '#fff5e6' },
    spicy:  { id: 'spicy',  name: '화끈고추', short: '고추', color: '#d92b2b', hi: '#ff6347', text: '#fff5f5' },
    garlic: { id: 'garlic', name: '마늘크림', short: '마늘', color: '#f4e8c8', hi: '#fffbf0', text: '#3a2917' },
    cheese: { id: 'cheese', name: '고소치즈', short: '치즈', color: '#f5b01e', hi: '#ffe066', text: '#331c00' }
  };

  const CUSTOMER_PALETTES = [
    { hair: '#2a1d33', skin: '#ffdec4', coat: '#e05a47', hat: '#ffd166', style: 'beanie' },
    { hair: '#4a2c20', skin: '#f8d2b4', coat: '#3c8dad', hat: null, style: 'bob' },
    { hair: '#1d263b', skin: '#ffdfc8', coat: '#52b788', hat: '#264653', style: 'cap' },
    { hair: '#6b3e26', skin: '#f7cfb0', coat: '#d97742', hat: null, style: 'bun' },
    { hair: '#231942', skin: '#ffe2cc', coat: '#c8557a', hat: '#f4a261', style: 'beret' }
  ];

  const FONT_SANS = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  const FONT_SERIF = '"Noto Serif CJK KR", "Batang", Georgia, serif';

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

  function lerpColor(a, b, t) {
    const c = Math.max(0, Math.min(1, t));
    const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
    const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
    const r = Math.round(ar + (br - ar) * c);
    const g = Math.round(ag + (bg - ag) * c);
    const bl = Math.round(ab + (bb - ab) * c);
    return `rgb(${r},${g},${bl})`;
  }

  function drawFoodItem(ctx, foodId, x, y, scale, cookLevel, sauces, burnt, flipSpin) {
    ctx.save();
    ctx.translate(x, y);
    if (flipSpin > 0) {
      const arc = Math.sin(flipSpin * Math.PI);
      ctx.translate(0, -arc * 22 * scale);
      ctx.scale(scale, scale * (0.35 + 0.65 * Math.abs(Math.cos(flipSpin * Math.PI))));
      ctx.rotate(arc * 0.25);
    } else {
      ctx.scale(scale, scale);
    }

    const doneT = Math.min(1, cookLevel);
    if (foodId === 'chicken') {
      // Bamboo skewer stick
      ctx.strokeStyle = '#d9b37c';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-44, 10);
      ctx.lineTo(44, -10);
      ctx.stroke();

      // Chicken chunks & green scallion alternating along skewer
      const meatCol = burnt ? '#231b1a' : lerpColor(0xf4c2a1, 0xc86422, doneT);
      const charCol = burnt ? '#0f0b0a' : 'rgba(65, 25, 8, 0.55)';
      const pieces = [
        { x: -25, y: 6, type: 'meat' },
        { x: -11, y: 2.5, type: 'green' },
        { x: 3, y: -1, type: 'meat' },
        { x: 17, y: -4.2, type: 'green' },
        { x: 29, y: -7, type: 'meat' }
      ];
      pieces.forEach(p => {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(-0.22);
        if (p.type === 'meat') {
          ctx.fillStyle = meatCol;
          roundRect(ctx, -9, -10, 18, 20, 6);
          ctx.fill();
          ctx.strokeStyle = '#47210f';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          if (doneT > 0.35 || burnt) {
            ctx.strokeStyle = charCol;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-6, -4); ctx.lineTo(6, -1);
            ctx.moveTo(-6, 3); ctx.lineTo(6, 6);
            ctx.stroke();
          }
        } else {
          ctx.fillStyle = burnt ? '#2d2922' : lerpColor(0x52b768, 0x3b8648, doneT * 0.7);
          roundRect(ctx, -6, -8, 12, 16, 4);
          ctx.fill();
          ctx.strokeStyle = '#1f4526';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        ctx.restore();
      });
    } else if (foodId === 'heart') {
      // Skewered chicken hearts (4 glossy plump hearts)
      ctx.strokeStyle = '#d9b37c';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-42, 9);
      ctx.lineTo(42, -9);
      ctx.stroke();

      const col = burnt ? '#221819' : lerpColor(0xd67c7c, 0x87292c, doneT);
      [-23, -8, 7, 22].forEach((px, idx) => {
        const py = 5 - idx * 3.3;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(-0.22);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(0, 0, 8.5, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3d1215';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        if (!burnt && doneT > 0.4) {
          ctx.fillStyle = 'rgba(255, 224, 180, 0.35)';
          ctx.beginPath();
          ctx.ellipse(-2.5, -3.5, 2.5, 4, -0.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
    } else {
      // Takoyaki (4 crispy golden octopus balls in tray/pan)
      const ballCol = burnt ? '#261e1c' : lerpColor(0xffe7b3, 0xcf7a26, doneT);
      const pts = [
        { x: -16, y: -9 }, { x: 15, y: -9 },
        { x: -16, y: 12 }, { x: 15, y: 12 }
      ];
      pts.forEach(pt => {
        ctx.fillStyle = ballCol;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 13.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#4e270c';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        if (!burnt) {
          ctx.fillStyle = 'rgba(255,244,205,0.45)';
          ctx.beginPath();
          ctx.arc(pt.x - 4, pt.y - 4, 3.8, 0, Math.PI * 2);
          ctx.fill();
          if (doneT > 0.5) {
            // Subtle crispy flecks / seaweed
            ctx.fillStyle = '#2d6a4f';
            ctx.fillRect(pt.x + 1, pt.y - 2, 3, 2);
            ctx.fillRect(pt.x - 5, pt.y + 3, 3, 2);
          }
        }
      });
    }

    // Sauce glaze overlay
    if (sauces && sauces.length > 0 && !burnt) {
      sauces.forEach((sid, idx) => {
        const s = SAUCES[sid];
        if (!s) return;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const off = idx === 0 ? -4 : 5;
        ctx.moveTo(-26, off + 5);
        ctx.quadraticCurveTo(-10, off - 8, 2, off + 3);
        ctx.quadraticCurveTo(14, off - 9, 26, off - 3);
        ctx.stroke();
        ctx.strokeStyle = s.hi;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      });
    }

    ctx.restore();
  }

  function drawChef(ctx, x, y, scale, t, state) {
    ctx.save();
    ctx.translate(x, y);
    const bounce = state.fireShowTimer > 0 ? Math.abs(Math.sin(t * 14)) * 7 : Math.sin(t * 3.2) * 2.2;
    ctx.translate(0, -bounce);
    ctx.scale(scale, scale);

    // Body & Charcoal Apron
    ctx.fillStyle = '#fff5e4';
    roundRect(ctx, -28, 12, 56, 46, 14);
    ctx.fill();
    ctx.fillStyle = '#261c2e';
    roundRect(ctx, -22, 18, 44, 40, 8);
    ctx.fill();
    // Flame emblem on apron
    ctx.fillStyle = '#ff6b2b';
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.quadraticCurveTo(9, 36, 0, 44);
    ctx.quadraticCurveTo(-9, 36, 0, 26);
    ctx.fill();

    // Arms (raised in Fire Show!)
    ctx.strokeStyle = '#ffdfc4';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    if (state.fireShowTimer > 0) {
      ctx.beginPath();
      ctx.moveTo(-26, 24); ctx.lineTo(-42, -4);
      ctx.moveTo(26, 24); ctx.lineTo(42, -4);
      ctx.stroke();
    } else if (state.fanAnim > 0) {
      // Fanning arm with woven fan
      const swing = Math.sin(state.fanAnim * Math.PI * 3) * 14;
      ctx.beginPath();
      ctx.moveTo(24, 24); ctx.lineTo(40, 14 + swing * 0.4);
      ctx.moveTo(-24, 24); ctx.lineTo(-34, 34);
      ctx.stroke();
      ctx.save();
      ctx.translate(44, 12 + swing * 0.4);
      ctx.rotate(swing * 0.04);
      ctx.fillStyle = '#f4a261';
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7f4f24';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.moveTo(-24, 24); ctx.lineTo(-34, 38);
      ctx.moveTo(24, 24); ctx.lineTo(34, 38);
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = '#ffdfc4';
    ctx.beginPath();
    ctx.arc(0, -10, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4a281d';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Hair tuft
    ctx.fillStyle = '#2b1e30';
    ctx.beginPath();
    ctx.arc(0, -16, 23, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();

    // Red Chef Headband with trailing ribbons
    ctx.fillStyle = '#e63946';
    roundRect(ctx, -24, -24, 48, 9, 4);
    ctx.fill();
    // Ribbon flutter
    const flutter = Math.sin(t * 9) * 3;
    ctx.beginPath();
    ctx.moveTo(22, -20);
    ctx.lineTo(36, -24 + flutter);
    ctx.lineTo(33, -15 + flutter);
    ctx.closePath();
    ctx.fill();
    // White circle mark on headband
    ctx.fillStyle = '#fff5e0';
    ctx.beginPath();
    ctx.arc(0, -19.5, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Expressive Face
    ctx.fillStyle = '#2b1815';
    if (state.fireShowTimer > 0) {
      // Starry excited eyes
      ctx.strokeStyle = '#2b1815';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-11, -9); ctx.lineTo(-7, -12); ctx.lineTo(-4, -9);
      ctx.moveTo(4, -9); ctx.lineTo(8, -12); ctx.lineTo(11, -9);
      ctx.stroke();
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.arc(0, -1, 6, 0, Math.PI);
      ctx.fill();
    } else if (state.burnFlash > 0) {
      // Surprised smoke cough
      ctx.strokeStyle = '#2b1815';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-11, -11); ctx.lineTo(-5, -7);
      ctx.moveTo(-5, -11); ctx.lineTo(-11, -7);
      ctx.moveTo(5, -11); ctx.lineTo(11, -7);
      ctx.moveTo(11, -11); ctx.lineTo(5, -7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 1, 4.5, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-8, -9, 2.8, 0, Math.PI * 2);
      ctx.arc(8, -9, 2.8, 0, Math.PI * 2);
      ctx.fill();
      // Rosy cheeks
      ctx.fillStyle = 'rgba(230, 80, 90, 0.35)';
      ctx.beginPath();
      ctx.ellipse(-14, -4, 4, 2.5, 0, 0, Math.PI * 2);
      ctx.ellipse(14, -4, 4, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Smile
      ctx.strokeStyle = '#4a281d';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -4, 6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    // Sweat drop during rush
    if (state.isRush && state.fireShowTimer <= 0) {
      ctx.fillStyle = '#7ad4ff';
      ctx.beginPath();
      ctx.moveTo(-18, -17);
      ctx.quadraticCurveTo(-15, -10, -18, -9);
      ctx.quadraticCurveTo(-21, -10, -18, -17);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawCustomer(ctx, cust, x, y, scale, t) {
    const pal = CUSTOMER_PALETTES[cust.avatar % CUSTOMER_PALETTES.length];
    const ratio = Math.max(0, Math.min(1, cust.patience / cust.maxPatience));
    const bob = Math.sin(t * (ratio < 0.3 ? 11 : 4) + cust.id) * 2;

    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(scale, scale);

    // Shoulders
    ctx.fillStyle = pal.coat;
    roundRect(ctx, -20, 12, 40, 26, 12);
    ctx.fill();

    // Head
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(0, -4, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#332026';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Hair / Hat
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(0, -8, 17, Math.PI * 0.98, Math.PI * 2.02);
    ctx.fill();
    if (pal.hat) {
      ctx.fillStyle = pal.hat;
      roundRect(ctx, -16, -24, 32, 11, 5);
      ctx.fill();
    }

    // Eyes & Mouth based on patience
    ctx.fillStyle = '#24171a';
    ctx.beginPath();
    ctx.arc(-5.5, -3, 2.2, 0, Math.PI * 2);
    ctx.arc(5.5, -3, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3a1d1f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (ratio > 0.5) {
      ctx.arc(0, 1, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
    } else if (ratio > 0.25) {
      ctx.moveTo(-4, 4); ctx.lineTo(4, 4);
    } else {
      ctx.arc(0, 6.5, 4.2, 1.15 * Math.PI, 1.85 * Math.PI);
    }
    ctx.stroke();

    ctx.restore();
  }

  function drawOrderBubble(ctx, cust, cx, topY, bubbleW, bubbleH) {
    const ratio = Math.max(0, Math.min(1, cust.patience / cust.maxPatience));
    const x = cx - bubbleW / 2;
    const y = topY;

    ctx.save();
    // Shadow + Cream Bubble
    ctx.fillStyle = 'rgba(10, 6, 18, 0.45)';
    roundRect(ctx, x + 2, y + 3, bubbleW, bubbleH, 12);
    ctx.fill();

    ctx.fillStyle = cust.isVip ? '#fff5cf' : '#fff9ee';
    ctx.strokeStyle = ratio < 0.28 ? '#e63946' : (cust.isVip ? '#ff9f1c' : '#d8b98b');
    ctx.lineWidth = ratio < 0.28 ? 2.5 : 1.8;
    roundRect(ctx, x, y, bubbleW, bubbleH, 12);
    ctx.fill();
    ctx.stroke();

    // Tail pointing down to customer
    ctx.fillStyle = cust.isVip ? '#fff5cf' : '#fff9ee';
    ctx.beginPath();
    ctx.moveTo(cx - 6, y + bubbleH - 1);
    ctx.lineTo(cx, y + bubbleH + 7);
    ctx.lineTo(cx + 6, y + bubbleH - 1);
    ctx.closePath();
    ctx.fill();

    // Food icon + name
    const food = FOODS[cust.food];
    drawFoodItem(ctx, cust.food, x + 28, y + bubbleH * 0.44, 0.44, 0.85, cust.sauces, false, 0);

    ctx.fillStyle = '#24151e';
    ctx.font = `800 12px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(food ? food.short : '', x + 54, y + 15);

    // Sauce badges
    let sx = x + 54;
    const sy = y + 32;
    cust.sauces.forEach(sid => {
      const s = SAUCES[sid];
      if (!s) return;
      ctx.fillStyle = s.color;
      roundRect(ctx, sx, sy - 8, 30, 16, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = s.text;
      ctx.font = `800 9.5px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(s.short, sx + 15, sy + 0.5);
      sx += 33;
    });

    // Patience bar inside bottom of bubble
    const barW = bubbleW - 14;
    const barX = x + 7;
    const barY = y + bubbleH - 9;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    roundRect(ctx, barX, barY, barW, 4.5, 3);
    ctx.fill();
    ctx.fillStyle = ratio > 0.5 ? '#2ec4b6' : (ratio > 0.25 ? '#f59e0b' : '#e63946');
    roundRect(ctx, barX, barY, Math.max(3, barW * ratio), 4.5, 3);
    ctx.fill();

    ctx.restore();
  }

  function drawLantern(ctx, x, y, sway, glowMult, isRed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);

    // Halo
    const r = 26 * glowMult;
    const g = ctx.createRadialGradient(0, 14, 3, 0, 14, r);
    g.addColorStop(0, isRed ? 'rgba(255, 115, 70, 0.52)' : 'rgba(255, 209, 102, 0.55)');
    g.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 14, r, 0, Math.PI * 2);
    ctx.fill();

    // Cord
    ctx.strokeStyle = '#3a221c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, 6);
    ctx.stroke();

    // Lantern Body
    ctx.fillStyle = isRed ? '#e63946' : '#ffae34';
    ctx.beginPath();
    ctx.ellipse(0, 15, 9.5, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isRed ? '#7a1622' : '#9c5206';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Caps & tassel
    ctx.fillStyle = '#2d1a22';
    ctx.fillRect(-5, 4, 10, 3);
    ctx.fillRect(-4.5, 25, 9, 2.5);
    ctx.strokeStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(0, 27.5); ctx.lineTo(0, 33);
    ctx.stroke();

    ctx.restore();
  }

  const NightArt = {
    FOODS,
    SAUCES,
    slotRects: [],

    drawScene(ctx, w, h, state, nowSec) {
      ctx.save();

      // 1. Night Sky Gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      if (state.fireShowTimer > 0) {
        sky.addColorStop(0, '#2a1019');
        sky.addColorStop(0.5, '#4c1b18');
        sky.addColorStop(1, '#1c101b');
      } else if (state.isRush) {
        sky.addColorStop(0, '#1e0f29');
        sky.addColorStop(0.55, '#3b152a');
        sky.addColorStop(1, '#1a1120');
      } else {
        sky.addColorStop(0, '#0e0b1a');
        sky.addColorStop(0.52, '#221533');
        sky.addColorStop(1, '#160f20');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Stars
      for (let i = 0; i < 18; i++) {
        const sx = ((i * 97 + 23) % 100) / 100 * w;
        const sy = ((i * 53 + 11) % 34) / 100 * h;
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(nowSec * 2.2 + i));
        ctx.fillStyle = `rgba(255, 240, 200, ${alpha.toFixed(2)})`;
        ctx.fillRect(sx, sy, 2, 2);
      }

      // Distant night-market stall silhouettes with warm glowing windows
      ctx.fillStyle = 'rgba(12, 8, 22, 0.72)';
      const horizonY = h * 0.48;
      for (let i = 0; i < 8; i++) {
        const bx = (w / 8) * i;
        const bw = w / 8 + 2;
        const bh = 32 + ((i * 37) % 42);
        ctx.fillStyle = 'rgba(14, 9, 25, 0.78)';
        ctx.fillRect(bx, horizonY - bh, bw, bh + 34);
        // Subtle warm market window lights
        ctx.fillStyle = 'rgba(255, 196, 98, 0.24)';
        for (let wy = horizonY - bh + 8; wy < horizonY - 6; wy += 14) {
          for (let wx = bx + 8; wx < bx + bw - 10; wx += 16) {
            if (((i + Math.floor(wx) + Math.floor(wy)) % 3) !== 0) {
              ctx.fillRect(wx, wy, 7, 5);
            }
          }
        }
      }

      // 2. Striped Food Truck Awning at Top
      const awningH = Math.max(26, Math.min(38, h * 0.1));
      const stripes = Math.max(8, Math.floor(w / 44));
      const stripeW = w / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#c92a2a' : '#fff0d6';
        ctx.beginPath();
        ctx.moveTo(i * stripeW, 0);
        ctx.lineTo((i + 1) * stripeW, 0);
        ctx.lineTo((i + 1) * stripeW, awningH - 6);
        ctx.quadraticCurveTo((i + 0.5) * stripeW, awningH + 7, i * stripeW, awningH - 6);
        ctx.closePath();
        ctx.fill();
      }
      // Awning warm shadow & string lights
      ctx.strokeStyle = 'rgba(40, 15, 10, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, awningH + 2);
      ctx.quadraticCurveTo(w * 0.5, awningH + 14, w, awningH + 2);
      ctx.stroke();

      // Swaying Lanterns
      const lanternCount = w < 440 ? 5 : 7;
      const glowMult = state.fireShowTimer > 0 ? 1.45 : (state.isRush ? 1.25 : 1.0);
      for (let i = 0; i < lanternCount; i++) {
        const lx = ((i + 0.5) / lanternCount) * w;
        const ly = awningH - 2 + Math.sin((i / (lanternCount - 1)) * Math.PI) * 8;
        const sway = Math.sin(nowSec * 2.1 + i * 0.9) * 0.08;
        drawLantern(ctx, lx, ly, sway, glowMult, i % 2 === 0);
      }

      // 3. Fire Show dramatic flame pillar behind truck counter
      const counterY = h * 0.56;
      if (state.fireShowTimer > 0) {
        const intensity = Math.min(1, state.fireShowTimer / 0.8);
        for (let i = 0; i < 9; i++) {
          const fx = (w * 0.12) + (w * 0.76) * (i / 8);
          const fh = (75 + Math.sin(nowSec * 16 + i * 1.3) * 28) * intensity;
          const fg = ctx.createRadialGradient(fx, counterY, 6, fx, counterY - fh * 0.45, fh);
          fg.addColorStop(0, 'rgba(255, 245, 165, 0.92)');
          fg.addColorStop(0.4, 'rgba(255, 118, 30, 0.72)');
          fg.addColorStop(1, 'rgba(230, 35, 25, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.ellipse(fx, counterY - fh * 0.35, 34, fh * 0.75, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4. Chef & Customers behind/at counter
      const chefScale = Math.max(0.75, Math.min(1.05, h / 370));
      drawChef(ctx, w * 0.5, counterY - 34 * chefScale, chefScale, nowSec, state);

      // Draw Customers (Home mode shows 2 cheerful sample visitors; Playing mode shows active queue)
      const customers = state.mode === 'home' ? state.demoCustomers : state.customers;
      const custPositions = customers.length === 1
        ? [w * 0.26]
        : (customers.length === 2 ? [w * 0.24, w * 0.76] : [w * 0.175, w * 0.5, w * 0.825]);
      const bubbleW = w < 420 ? Math.floor((w - 22) / 3) : Math.min(138, Math.floor((w - 34) / 3));
      const bubbleH = 54;

      customers.forEach((cust, idx) => {
        const cx = custPositions[idx] || w * 0.5;
        const cy = counterY - 19 * chefScale;
        drawCustomer(ctx, cust, cx, cy, chefScale * 0.9, nowSec);
        if (state.mode !== 'home') {
          const bx = Math.max(bubbleW / 2 + 6, Math.min(w - bubbleW / 2 - 6, cx));
          const by = Math.max(awningH + 14, cy - 30 * chefScale - bubbleH);
          drawOrderBubble(ctx, cust, bx, by, bubbleW, bubbleH);
        }
      });

      // 5. Food Truck Counter & Glowing Charcoal Grill Deck
      const counterGrad = ctx.createLinearGradient(0, counterY, 0, h);
      counterGrad.addColorStop(0, '#4e2f1e');
      counterGrad.addColorStop(0.14, '#362018');
      counterGrad.addColorStop(1, '#1a1118');
      ctx.fillStyle = counterGrad;
      ctx.fillRect(0, counterY, w, h - counterY);

      // Wooden top ledge
      ctx.fillStyle = '#8b5a34';
      ctx.fillRect(0, counterY, w, 7);
      ctx.fillStyle = '#c48a52';
      ctx.fillRect(0, counterY, w, 2);

      // Charcoal bed glow reflecting current heat
      const heatRatio = Math.max(0.08, Math.min(1, state.heat / 100));
      const grillY = counterY + 14;
      const grillH = h - grillY - 12;
      const grillMargin = Math.max(10, w * 0.035);
      const grillW = w - grillMargin * 2;

      // Cast-iron charcoal trough
      ctx.fillStyle = '#1b141a';
      ctx.strokeStyle = '#5a434a';
      ctx.lineWidth = 2.5;
      roundRect(ctx, grillMargin, grillY, grillW, grillH, 14);
      ctx.fill();
      ctx.stroke();

      // Embers glow inside trough
      const emberAlpha = state.fireShowTimer > 0 ? 0.92 : (0.18 + heatRatio * 0.62);
      const emberGrad = ctx.createLinearGradient(0, grillY + grillH, 0, grillY);
      emberGrad.addColorStop(0, `rgba(255, 72, 18, ${emberAlpha.toFixed(2)})`);
      emberGrad.addColorStop(0.55, `rgba(255, 152, 32, ${(emberAlpha * 0.65).toFixed(2)})`);
      emberGrad.addColorStop(1, 'rgba(60, 20, 12, 0.15)');
      ctx.fillStyle = emberGrad;
      roundRect(ctx, grillMargin + 4, grillY + 4, grillW - 8, grillH - 8, 10);
      ctx.fill();

      // Glowing charcoal briquettes
      const coalCount = 14;
      for (let i = 0; i < coalCount; i++) {
        const cx = grillMargin + 18 + ((grillW - 36) / (coalCount - 1)) * i;
        const cy = grillY + grillH - 12 - (i % 2) * 5;
        const pulse = 0.65 + 0.35 * Math.sin(nowSec * 5.5 + i * 1.7);
        ctx.fillStyle = state.heat > 30 ? `rgba(255, ${Math.round(90 + 95 * heatRatio * pulse)}, 24, 0.85)` : '#3b2422';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 11, 6, (i % 3 - 1) * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. 3 Interactive Grill Slots
      const slotGap = Math.max(8, grillW * 0.025);
      const slotW = (grillW - slotGap * 4) / 3;
      const slotH = Math.max(66, grillH - 22);
      const slotY = grillY + 11;
      this.slotRects = [];

      const slots = state.mode === 'home' ? state.demoSlots : state.slots;
      for (let i = 0; i < 3; i++) {
        const sx = grillMargin + slotGap + i * (slotW + slotGap);
        const slot = slots[i];
        this.slotRects.push({ x: sx, y: slotY, w: slotW, h: slotH, index: i });

        const isSelected = state.mode !== 'home' && state.selectedSlot === i;
        const inFlipZone = slot && slot.phase === 'side1' && slot.progress >= state.flipMin && slot.progress <= state.flipMax;
        const isReady = slot && slot.phase === 'ready';
        const isBurnt = slot && slot.phase === 'burnt';

        // Slot plate/grate background
        ctx.save();
        ctx.fillStyle = i === 2 ? 'rgba(28, 22, 30, 0.86)' : 'rgba(24, 16, 20, 0.72)';
        roundRect(ctx, sx, slotY, slotW, slotH, 10);
        ctx.fill();

        if (i < 2) {
          // Skewer iron bars
          ctx.strokeStyle = 'rgba(170, 145, 138, 0.36)';
          ctx.lineWidth = 2;
          for (let b = 1; b <= 4; b++) {
            const bx = sx + (slotW / 5) * b;
            ctx.beginPath();
            ctx.moveTo(bx, slotY + 5);
            ctx.lineTo(bx, slotY + slotH - 5);
            ctx.stroke();
          }
        } else {
          // Takoyaki cast-iron wells
          ctx.fillStyle = 'rgba(10, 7, 12, 0.55)';
          for (let r = 0; r < 2; r++) {
            for (let c = 0; c < 3; c++) {
              ctx.beginPath();
              ctx.arc(sx + slotW * (0.25 + c * 0.25), slotY + slotH * (0.34 + r * 0.34), Math.min(slotW, slotH) * 0.11, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // Border feedback highlight
        ctx.lineWidth = isSelected ? 3 : 2;
        if (isBurnt) ctx.strokeStyle = '#ff595e';
        else if (isReady) ctx.strokeStyle = '#4cd995';
        else if (inFlipZone) ctx.strokeStyle = '#ffd166';
        else if (isSelected) ctx.strokeStyle = '#fff3c4';
        else ctx.strokeStyle = 'rgba(255, 200, 140, 0.22)';
        roundRect(ctx, sx, slotY, slotW, slotH, 10);
        ctx.stroke();

        // Slot number badge
        ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
        roundRect(ctx, sx + 5, slotY + 4, 20, 15, 5);
        ctx.fill();
        ctx.fillStyle = '#ffe5b4';
        ctx.font = `800 10px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), sx + 15, slotY + 11.5);

        if (slot) {
          const cx = sx + slotW / 2;
          const cy = slotY + slotH * 0.52;
          const cookVisual = slot.phase === 'side1'
            ? slot.progress * 0.45
            : (slot.phase === 'side2' ? 0.45 + slot.progress * 0.55 : 1.0);
          const itemScale = Math.min(1.0, slotW / 118, slotH / 84);
          drawFoodItem(ctx, slot.food, cx, cy, itemScale, cookVisual, slot.sauces, isBurnt, slot.flipAnim || 0);

          // Circular / horizontal progress & action pill
          if (state.mode !== 'home') {
            const barW = slotW - 14;
            const barX = sx + 7;
            const barY = slotY + slotH - 11;
            ctx.fillStyle = 'rgba(0,0,0,0.55)';
            roundRect(ctx, barX, barY, barW, 6, 3);
            ctx.fill();

            if (slot.phase === 'side1') {
              // Golden flip window marker
              ctx.fillStyle = 'rgba(255, 209, 102, 0.35)';
              ctx.fillRect(barX + barW * state.flipMin, barY, barW * (state.flipMax - state.flipMin), 6);
              ctx.fillStyle = inFlipZone ? '#ffd166' : '#ff8c32';
              roundRect(ctx, barX, barY, barW * Math.min(1, slot.progress), 6, 3);
              ctx.fill();
            } else if (slot.phase === 'side2') {
              ctx.fillStyle = '#ff9f2e';
              roundRect(ctx, barX, barY, barW * Math.min(1, slot.progress), 6, 3);
              ctx.fill();
            } else if (slot.phase === 'ready') {
              // Grace burn bar
              const graceRatio = Math.max(0, 1 - slot.overcook);
              ctx.fillStyle = graceRatio < 0.35 ? '#ff595e' : '#4cd995';
              roundRect(ctx, barX, barY, barW * graceRatio, 6, 3);
              ctx.fill();
            }

            // Action badge on top right of slot
            let badgeText = '';
            let badgeBg = '';
            let badgeFg = '#fff';
            if (inFlipZone) { badgeText = '뒤집기!'; badgeBg = '#ffd166'; badgeFg = '#241000'; }
            else if (isReady) { badgeText = slot.sauces.length ? '소스+1' : '소스!'; badgeBg = '#4cd995'; badgeFg = '#092417'; }
            else if (isBurnt) { badgeText = '폐기 ×'; badgeBg = '#e63946'; badgeFg = '#fff'; }

            if (badgeText) {
              ctx.font = `800 10.5px ${FONT_SANS}`;
              const tw = ctx.measureText(badgeText).width + 10;
              ctx.fillStyle = badgeBg;
              roundRect(ctx, sx + slotW - tw - 4, slotY + 4, tw, 16, 8);
              ctx.fill();
              ctx.fillStyle = badgeFg;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(badgeText, sx + slotW - tw / 2 - 4, slotY + 12);
            }
          }
        } else if (state.mode !== 'home') {
          ctx.fillStyle = 'rgba(255, 224, 185, 0.24)';
          ctx.font = `700 11px ${FONT_SANS}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('메뉴 올리기', sx + slotW / 2, slotY + slotH / 2);
        }
        ctx.restore();
      }

      // 7. Particles (sparks, smoke, steam, floating popups)
      if (state.particles) {
        state.particles.forEach(p => {
          const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
          ctx.save();
          ctx.globalAlpha = alpha;
          if (p.kind === 'spark') {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === 'smoke' || p.kind === 'steam') {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * (1.4 - alpha * 0.4), 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === 'text') {
            ctx.font = `900 ${p.size}px ${FONT_SANS}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.strokeStyle = 'rgba(16, 8, 22, 0.85)';
            ctx.lineWidth = 4;
            ctx.strokeText(p.text, p.x, p.y);
            ctx.fillStyle = p.color;
            ctx.fillText(p.text, p.x, p.y);
          }
          ctx.restore();
        });
      }

      ctx.restore();
    },

    getSlotAtPoint(x, y) {
      for (const r of this.slotRects) {
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          return r.index;
        }
      }
      return -1;
    },

    renderCertificate(stats) {
      // 1080 x 1350 High-Resolution '야시장 미식 명장 인증서'
      const W = 1080;
      const H = 1350;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d');

      // Deep night market background
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#160e24');
      bg.addColorStop(0.45, '#26142c');
      bg.addColorStop(1, '#120b1c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle radiant glow behind top emblem
      const glow = ctx.createRadialGradient(W / 2, 260, 20, W / 2, 260, 420);
      glow.addColorStop(0, 'rgba(255, 136, 48, 0.34)');
      glow.addColorStop(1, 'rgba(255, 136, 48, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, 680);

      // Swaying Lantern Garland across top
      ctx.strokeStyle = '#5c3424';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(50, 52);
      ctx.quadraticCurveTo(W / 2, 108, W - 50, 52);
      ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const lx = 95 + i * 111;
        const ly = 56 + Math.sin((i / 8) * Math.PI) * 28;
        drawLantern(ctx, lx, ly, (i % 2 === 0 ? 0.04 : -0.04), 1.35, i % 2 === 0);
      }

      // Warm Parchment Inner Certificate Frame
      const pad = 64;
      const cardY = 148;
      const cardH = H - cardY - 64;
      ctx.fillStyle = '#fff8ea';
      roundRect(ctx, pad, cardY, W - pad * 2, cardH, 28);
      ctx.fill();

      // Double ornamental gold & crimson borders
      ctx.strokeStyle = '#d98a2b';
      ctx.lineWidth = 8;
      roundRect(ctx, pad + 14, cardY + 14, W - (pad + 14) * 2, cardH - 28, 20);
      ctx.stroke();

      ctx.strokeStyle = '#c9382b';
      ctx.lineWidth = 2.5;
      roundRect(ctx, pad + 28, cardY + 28, W - (pad + 28) * 2, cardH - 56, 14);
      ctx.stroke();

      // Header ribbon
      ctx.fillStyle = '#c9382b';
      roundRect(ctx, W / 2 - 190, cardY + 54, 380, 48, 24);
      ctx.fill();
      ctx.fillStyle = '#fff5df';
      ctx.font = `800 24px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('야시장 푸드트럭 공식 인증', W / 2, cardY + 79);

      // Certificate Main Title
      ctx.fillStyle = '#25141c';
      ctx.font = `900 58px ${FONT_SERIF}`;
      ctx.fillText('야시장 미식 명장 인증서', W / 2, cardY + 162);

      // Decorative divider
      ctx.strokeStyle = '#e0a243';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(220, cardY + 206);
      ctx.lineTo(W - 220, cardY + 206);
      ctx.stroke();

      // Illustrated Emblem Medallion (Skewer + Takoyaki + Flame)
      const medY = cardY + 322;
      ctx.fillStyle = '#23162b';
      ctx.beginPath();
      ctx.arc(W / 2, medY, 96, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e69f32';
      ctx.lineWidth = 6;
      ctx.stroke();

      // Flame glow inside medallion
      const mg = ctx.createRadialGradient(W / 2, medY + 16, 10, W / 2, medY, 84);
      mg.addColorStop(0, 'rgba(255, 198, 70, 0.78)');
      mg.addColorStop(0.55, 'rgba(232, 72, 36, 0.42)');
      mg.addColorStop(1, 'rgba(35, 22, 43, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(W / 2, medY, 88, 0, Math.PI * 2);
      ctx.fill();

      drawFoodItem(ctx, 'chicken', W / 2 - 22, medY - 10, 1.35, 0.95, ['soy', 'spicy'], false, 0);
      drawFoodItem(ctx, 'tako', W / 2 + 28, medY + 22, 1.05, 0.95, ['garlic', 'cheese'], false, 0);

      // Rank Title
      ctx.fillStyle = '#b83227';
      ctx.font = `800 24px ${FONT_SANS}`;
      ctx.fillText('수여 칭호', W / 2, cardY + 458);

      ctx.fillStyle = '#1f121b';
      ctx.font = `900 48px ${FONT_SERIF}`;
      ctx.fillText(stats.rankTitle, W / 2, cardY + 516);

      // Progress Pill
      ctx.fillStyle = '#261830';
      roundRect(ctx, W / 2 - 290, cardY + 558, 580, 62, 31);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.font = `800 28px ${FONT_SANS}`;
      ctx.fillText(stats.stageHeadline, W / 2, cardY + 590);

      // 4-Stat Cards Grid
      const gridX = pad + 62;
      const gridY = cardY + 654;
      const colW = (W - gridX * 2 - 28) / 2;
      const boxH = 128;
      const cells = [
        { label: '획득 별점', value: `★ ${stats.totalStars} / 30` },
        { label: '누적 영업 매출', value: `₩${stats.totalCoins.toLocaleString('ko-KR')}` },
        { label: '판매 꼬치·타코야키', value: `${stats.totalServed}그릇` },
        { label: '최고 콤보 · 불쇼', value: `${stats.bestCombo}콤보 · ${stats.fireShows}회` }
      ];

      cells.forEach((cell, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = gridX + col * (colW + 28);
        const by = gridY + row * (boxH + 22);
        ctx.fillStyle = '#f6ebd4';
        ctx.strokeStyle = '#dfbe84';
        ctx.lineWidth = 2.5;
        roundRect(ctx, bx, by, colW, boxH, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#735742';
        ctx.font = `700 22px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.fillText(cell.label, bx + colW / 2, by + 40);

        ctx.fillStyle = '#24141c';
        ctx.font = `900 32px ${FONT_SANS}`;
        ctx.fillText(cell.value, bx + colW / 2, by + 88);
      });

      // Endless mode record line
      const endlessY = gridY + boxH * 2 + 56;
      ctx.fillStyle = '#5c4132';
      ctx.font = `700 23px ${FONT_SANS}`;
      const endlessText = stats.endlessWave > 0
        ? `무한 야시장 최고 기록: WAVE ${stats.endlessWave} · ${stats.endlessServed}그릇 · ₩${stats.endlessScore.toLocaleString('ko-KR')}`
        : '무한 야시장 영업 모드에도 도전해 전설의 기록을 남겨 보세요!';
      ctx.fillText(endlessText, W / 2, endlessY);

      // Footer Date & Red Stamp Seal
      const footY = cardY + cardH - 108;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6f5645';
      ctx.font = `700 22px ${FONT_SANS}`;
      ctx.fillText(`발급일: ${stats.dateStr}`, pad + 72, footY);
      ctx.fillStyle = '#2c1922';
      ctx.font = `800 25px ${FONT_SERIF}`;
      ctx.fillText('야시장 푸드트럭: 꼬치·타코야키 불쇼 타이쿤', pad + 72, footY + 38);

      // Crimson Official Stamp
      const stampX = W - pad - 135;
      const stampY = footY + 8;
      ctx.save();
      ctx.translate(stampX, stampY);
      ctx.rotate(-0.14);
      ctx.strokeStyle = '#c92a2a';
      ctx.lineWidth = 5;
      roundRect(ctx, -56, -56, 112, 112, 16);
      ctx.stroke();
      ctx.fillStyle = 'rgba(201, 42, 42, 0.1)';
      ctx.fill();
      ctx.fillStyle = '#c92a2a';
      ctx.font = `900 30px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('미식', 0, -18);
      ctx.fillText('명장', 0, 20);
      ctx.restore();

      return c;
    }
  };

  window.NightArt = NightArt;
})();
