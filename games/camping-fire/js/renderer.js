/* High-DPI Canvas 2D Renderer for K-캠핑장 모닥불 & 바비큐 생존기 */
window.CAMP_RENDERER = (function () {
  const stars = [];
  for (let i = 0; i < 64; i++) {
    stars.push({
      x: Math.random(),
      y: Math.random() * 0.48,
      r: 0.7 + Math.random() * 1.5,
      phase: Math.random() * Math.PI * 2,
      speed: 1.2 + Math.random() * 2.2
    });
  }

  function lerp(a, b, t) {
    return a + (b - a) * Math.max(0, Math.min(1, t));
  }

  function lerpColor(c1, c2, t) {
    const k = Math.max(0, Math.min(1, t));
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * k);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * k);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * k);
    return `rgb(${r},${g},${b})`;
  }

  // Compute responsive layout metrics for canvas (shared with hit-testing in game.js)
  function getLayout(w, h, slotCount) {
    const isMobile = w < 640;
    const hudTop = isMobile ? 186 : 122;
    const dockBottom = isMobile ? 130 : 118;
    const playH = Math.max(220, h - hudTop - dockBottom);

    const cx = w * 0.5;
    const pitY = hudTop + playH * 0.78;
    const pitR = Math.min(w * (isMobile ? 0.24 : 0.16), 112);

    const grillY = hudTop + playH * 0.37;
    const count = Math.max(2, slotCount || 2);
    const slotRadius = isMobile
      ? (count >= 4 ? Math.min(31, Math.floor((w - 28) / 11.2)) : 38)
      : (count >= 4 ? 44 : 48);

    const sideMargin = slotRadius + (isMobile ? 18 : 42);
    const availW = Math.max(80, w - sideMargin * 2);
    const idealSpread = (count - 1) * (isMobile ? 88 : 156);
    const maxSpread = Math.min(availW, idealSpread);

    const slots = [];
    for (let i = 0; i < count; i++) {
      const frac = count === 1 ? 0.5 : i / (count - 1);
      const sx = cx - maxSpread * 0.5 + frac * maxSpread;
      const archOffset = Math.sin(frac * Math.PI) * (isMobile ? -10 : -16);
      slots.push({
        index: i,
        x: sx,
        y: grillY + archOffset,
        r: slotRadius
      });
    }

    return {
      w, h, isMobile, hudTop, dockBottom, cx, pitY, pitR, grillY, slots
    };
  }

  function drawSkyAndMountains(ctx, layout, state) {
    const { w, h } = layout;
    const dawn = Math.max(0, Math.min(1, state.dawnProgress || 0));
    const rainDark = Math.min(0.45, (state.rainLevel || 0) * 0.28);

    // Sky gradient transitions from midnight pine-blue -> warm golden sunrise
    const topCol = lerpColor([8, 14, 26], [34, 48, 86], dawn);
    const midCol = lerpColor([16, 28, 46], [108, 72, 92], dawn);
    const horCol = lerpColor([22, 34, 48], [235, 138, 74], Math.pow(dawn, 1.35));

    const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    skyGrad.addColorStop(0, topCol);
    skyGrad.addColorStop(0.58, midCol);
    skyGrad.addColorStop(1, horCol);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Storm cloud darkening veil
    if (rainDark > 0.01) {
      ctx.fillStyle = `rgba(6, 12, 22, ${rainDark.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Lightning flash during heavy rain
    if (state.lightningFlash > 0.01) {
      ctx.fillStyle = `rgba(210, 232, 255, ${(state.lightningFlash * 0.36).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Stars (fade out at dawn or rain)
    const starAlpha = Math.max(0, (1 - dawn * 1.15) * (1 - rainDark * 1.6));
    if (starAlpha > 0.02) {
      for (const s of stars) {
        const twinkle = 0.45 + 0.55 * Math.sin(state.clock * s.speed + s.phase);
        ctx.fillStyle = `rgba(255, 246, 224, ${(starAlpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crescent Moon (clear of right-hand HUD cards)
      const mx = w * 0.14;
      const my = h * 0.23;
      ctx.save();
      ctx.globalAlpha = starAlpha * 0.9;
      ctx.fillStyle = '#fff3cf';
      ctx.beginPath();
      ctx.arc(mx, my, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = topCol;
      ctx.beginPath();
      ctx.arc(mx - 7, my - 3, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Distant Mountain Silhouettes (Gangwon pine ridges)
    const ridgeY = h * 0.58;
    ctx.fillStyle = lerpColor([13, 24, 34], [38, 36, 48], dawn);
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, ridgeY + 12);
    ctx.quadraticCurveTo(w * 0.18, ridgeY - 62, w * 0.38, ridgeY + 4);
    ctx.quadraticCurveTo(w * 0.62, ridgeY - 78, w * 0.85, ridgeY - 10);
    ctx.lineTo(w, ridgeY - 28);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Closer Pine Tree Line
    const treeBaseY = h * 0.66;
    ctx.fillStyle = '#0c1821';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, treeBaseY);
    const step = 28;
    for (let x = 0; x <= w + step; x += step) {
      const treeH = 22 + ((x * 37) % 34);
      ctx.lineTo(x + step * 0.5, treeBaseY - treeH);
      ctx.lineTo(x + step, treeBaseY + 4);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Ground / Campsite Clearing
    const groundGrad = ctx.createLinearGradient(0, treeBaseY - 10, 0, h);
    groundGrad.addColorStop(0, '#121d23');
    groundGrad.addColorStop(0.55, '#171d1e');
    groundGrad.addColorStop(1, '#0d1216');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, treeBaseY - 4, w, h - treeBaseY + 4);

    // Warm A-Frame Tent on Left Background
    const tx = Math.max(46, w * 0.13);
    const ty = treeBaseY + 26;
    const tw = layout.isMobile ? 74 : 112;
    const th = layout.isMobile ? 54 : 80;
    ctx.save();
    // Tent silhouette
    ctx.fillStyle = '#243542';
    ctx.beginPath();
    ctx.moveTo(tx, ty - th);
    ctx.lineTo(tx - tw * 0.55, ty);
    ctx.lineTo(tx + tw * 0.55, ty);
    ctx.closePath();
    ctx.fill();
    // Warm tent doorway glow
    const tentGlow = ctx.createRadialGradient(tx, ty - th * 0.25, 2, tx, ty - th * 0.25, tw * 0.55);
    tentGlow.addColorStop(0, 'rgba(255, 200, 108, 0.85)');
    tentGlow.addColorStop(0.6, 'rgba(255, 146, 52, 0.35)');
    tentGlow.addColorStop(1, 'rgba(255, 146, 52, 0)');
    ctx.fillStyle = tentGlow;
    ctx.beginPath();
    ctx.moveTo(tx, ty - th * 0.72);
    ctx.lineTo(tx - tw * 0.22, ty);
    ctx.lineTo(tx + tw * 0.22, ty);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Campfire String Fairy Lights across top-mid background
    const wireY = treeBaseY - 26;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 224, 178, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, wireY - 12);
    ctx.quadraticCurveTo(w * 0.5, wireY + 26, w, wireY - 8);
    ctx.stroke();

    const bulbs = layout.isMobile ? 8 : 14;
    for (let i = 1; i < bulbs; i++) {
      const t = i / bulbs;
      const bx = t * w;
      const by = (1 - t) * (1 - t) * (wireY - 12) + 2 * (1 - t) * t * (wireY + 26) + t * t * (wireY - 8);
      const pulse = 0.7 + 0.3 * Math.sin(state.clock * 2.5 + i);
      ctx.fillStyle = `rgba(255, 214, 130, ${(0.85 * pulse).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(bx, by + 3, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFirePitAndFlames(ctx, layout, state) {
    const { cx, pitY, pitR } = layout;
    const temp = Math.max(0, Math.min(100, state.fireTemp));
    const tNorm = temp / 100;
    const sway = Math.sin(state.clock * 6.5) * 4 + (state.gustStrength || 0) * 14 * Math.sin(state.clock * 14);

    // Dynamic radial firelight casting warm glow onto ground
    if (temp > 4) {
      const glowR = pitR * (1.8 + tNorm * 2.6) + Math.sin(state.clock * 11) * 8;
      const fireGlow = ctx.createRadialGradient(cx, pitY - 18, 10, cx, pitY - 10, glowR);
      fireGlow.addColorStop(0, `rgba(255, 168, 66, ${(0.38 * tNorm).toFixed(3)})`);
      fireGlow.addColorStop(0.45, `rgba(255, 96, 28, ${(0.18 * tNorm).toFixed(3)})`);
      fireGlow.addColorStop(1, 'rgba(255, 80, 20, 0)');
      ctx.fillStyle = fireGlow;
      ctx.beginPath();
      ctx.arc(cx, pitY - 10, glowR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fire pit shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx, pitY + pitR * 0.34, pitR * 1.15, pitR * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cast-iron Fire Pit Bowl (화로대)
    ctx.save();
    // Legs
    ctx.strokeStyle = '#2d3540';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - pitR * 0.72, pitY + pitR * 0.14);
    ctx.lineTo(cx - pitR * 0.9, pitY + pitR * 0.42);
    ctx.moveTo(cx + pitR * 0.72, pitY + pitR * 0.14);
    ctx.lineTo(cx + pitR * 0.9, pitY + pitR * 0.42);
    ctx.stroke();

    // Outer metallic bowl
    const bowlGrad = ctx.createLinearGradient(cx - pitR, pitY, cx + pitR, pitY + pitR * 0.35);
    bowlGrad.addColorStop(0, '#3a424d');
    bowlGrad.addColorStop(0.5, '#252c35');
    bowlGrad.addColorStop(1, '#1a2028');
    ctx.fillStyle = bowlGrad;
    ctx.beginPath();
    ctx.ellipse(cx, pitY + 4, pitR, pitR * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stone ring / rim highlight
    ctx.strokeStyle = '#535e6b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, pitY, pitR * 0.98, pitR * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner ash & glowing ember bed
    const emberCol = lerpColor([28, 25, 25], [255, 92, 24], tNorm);
    ctx.fillStyle = emberCol;
    ctx.beginPath();
    ctx.ellipse(cx, pitY + 1, pitR * 0.84, pitR * 0.23, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stacked Firewood Logs (reflects fuel level)
    const logCount = Math.max(1, Math.min(5, Math.ceil((state.fuel || 0) / 22)));
    const logAngles = [-0.26, 0.24, -0.06, 0.36, -0.35];
    for (let i = 0; i < logCount; i++) {
      ctx.save();
      const lx = cx + (i - (logCount - 1) * 0.5) * 14;
      const ly = pitY - 2 - (i % 2) * 5;
      ctx.translate(lx, ly);
      ctx.rotate(logAngles[i % logAngles.length]);
      const lw = pitR * 0.78;
      const lh = 13;
      const logGrad = ctx.createLinearGradient(-lw * 0.5, -lh * 0.5, lw * 0.5, lh * 0.5);
      logGrad.addColorStop(0, '#5a3622');
      logGrad.addColorStop(0.5, temp > 25 ? '#6e3418' : '#3d2518');
      logGrad.addColorStop(1, '#2b1910');
      ctx.fillStyle = logGrad;
      ctx.beginPath();
      ctx.roundRect(-lw * 0.5, -lh * 0.5, lw, lh, 6);
      ctx.fill();

      // Glowing charred underside when hot
      if (temp > 18) {
        ctx.strokeStyle = `rgba(255, 118, 36, ${(0.75 * tNorm).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-lw * 0.34, lh * 0.32);
        ctx.lineTo(lw * 0.34, lh * 0.32);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Multi-layered Procedural Flames
    if (temp > 5) {
      const baseH = pitR * (0.4 + tNorm * 1.45);
      const baseW = pitR * (0.34 + tNorm * 0.42);
      const tongues = [
        { ox: -baseW * 0.42, scale: 0.72, phase: 0.4 },
        { ox: baseW * 0.44, scale: 0.68, phase: 2.1 },
        { ox: 0, scale: 1.0, phase: 0 }
      ];

      for (const tg of tongues) {
        const fh = baseH * tg.scale * (0.9 + 0.14 * Math.sin(state.clock * 13 + tg.phase));
        const fw = baseW * tg.scale;
        const fx = cx + tg.ox;
        const tipX = fx + sway * tg.scale + Math.sin(state.clock * 15 + tg.phase) * 7;

        // Outer crimson-orange flame
        const fGrad = ctx.createLinearGradient(fx, pitY, fx, pitY - fh);
        fGrad.addColorStop(0, 'rgba(255, 94, 24, 0.95)');
        fGrad.addColorStop(0.55, 'rgba(255, 162, 42, 0.88)');
        fGrad.addColorStop(1, 'rgba(255, 224, 96, 0.15)');

        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.moveTo(fx - fw * 0.6, pitY - 2);
        ctx.quadraticCurveTo(fx - fw * 0.72, pitY - fh * 0.48, tipX, pitY - fh);
        ctx.quadraticCurveTo(fx + fw * 0.72, pitY - fh * 0.48, fx + fw * 0.6, pitY - 2);
        ctx.closePath();
        ctx.fill();

        // Inner bright golden-white core
        const ch = fh * 0.56;
        const cw = fw * 0.44;
        const cGrad = ctx.createLinearGradient(fx, pitY, fx, pitY - ch);
        cGrad.addColorStop(0, 'rgba(255, 252, 232, 0.95)');
        cGrad.addColorStop(0.7, 'rgba(255, 212, 92, 0.85)');
        cGrad.addColorStop(1, 'rgba(255, 152, 36, 0.1)');
        ctx.fillStyle = cGrad;
        ctx.beginPath();
        ctx.moveTo(fx - cw * 0.55, pitY - 3);
        ctx.quadraticCurveTo(fx - cw * 0.62, pitY - ch * 0.5, tipX * 0.4 + fx * 0.6, pitY - ch);
        ctx.quadraticCurveTo(fx + cw * 0.62, pitY - ch * 0.5, fx + cw * 0.55, pitY - 3);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Flying Log Drop Animation
    if (state.woodAnim > 0) {
      const p = 1 - state.woodAnim;
      const lx = lerp(cx - pitR * 1.15, cx, p);
      const ly = lerp(pitY - 95, pitY - 6, p * p);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(p * 2.2);
      ctx.fillStyle = '#734529';
      ctx.beginPath();
      ctx.roundRect(-24, -7, 48, 14, 6);
      ctx.fill();
      ctx.restore();
    }

    // Animated Traditional Bamboo Fan (대나무 부채)
    if (state.fanAnim > 0) {
      const p = state.fanAnim;
      const swing = Math.sin(p * Math.PI * 2.2) * 0.55;
      const fx = cx + pitR * 1.18;
      const fy = pitY - 12;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(-0.45 + swing);
      // Fan handle
      ctx.strokeStyle = '#c89d66';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(28, 18);
      ctx.stroke();
      // Fan leaf
      ctx.fillStyle = '#e7c98b';
      ctx.strokeStyle = '#9c713c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 38, Math.PI * 0.72, Math.PI * 1.48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Wind streaks towards fire
      ctx.strokeStyle = `rgba(210, 245, 255, ${(p * 0.75).toFixed(2)})`;
      ctx.lineWidth = 2.2;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(-42, k * 10);
        ctx.quadraticCurveTo(-68, k * 14 - 5, -90, k * 8);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // Draw BBQ Grill Rack & Interactive Food Slots
  function drawGrillSlots(ctx, layout, state) {
    if (!state.playing && !state.showDemoGrill) return;
    const { slots, pitY, cx } = layout;
    if (!slots.length) return;

    // Grill support legs & metal bar connecting slots (below slot captions)
    const leftX = slots[0].x - slots[0].r * 0.7;
    const rightX = slots[slots.length - 1].x + slots[slots.length - 1].r * 0.7;
    const barY = slots[0].y + slots[0].r + 28;

    ctx.save();
    ctx.strokeStyle = 'rgba(130, 146, 165, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(leftX, barY);
    ctx.lineTo(rightX, barY);
    ctx.moveTo(leftX + 12, barY);
    ctx.lineTo(cx - layout.pitR * 0.82, pitY + 2);
    ctx.moveTo(rightX - 12, barY);
    ctx.lineTo(cx + layout.pitR * 0.82, pitY + 2);
    ctx.stroke();
    ctx.restore();

    const foodsData = window.CAMP_DATA.FOODS;

    for (let i = 0; i < slots.length; i++) {
      const geo = slots[i];
      const slot = state.grillSlots[i];
      if (!slot) continue;

      ctx.save();
      const { x, y, r } = geo;

      // Determine slot visual state
      const isEmpty = !slot.foodId;
      const food = slot.foodId ? foodsData[slot.foodId] : null;
      const isGolden = food && !slot.burnt && slot.progress >= food.goldenMin && slot.progress <= food.goldenMax;
      const isDanger = food && !slot.burnt && slot.progress > food.goldenMax;

      // Golden pulsing halo when ready to pull!
      if (isGolden) {
        const pulse = 1 + 0.08 * Math.sin(state.clock * 11);
        const halo = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 1.42 * pulse);
        halo.addColorStop(0, 'rgba(255, 212, 82, 0.45)');
        halo.addColorStop(1, 'rgba(255, 160, 40, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(x, y, r * 1.42 * pulse, 0, Math.PI * 2);
        ctx.fill();
      } else if (isDanger) {
        const pulse = 0.5 + 0.5 * Math.sin(state.clock * 18);
        ctx.fillStyle = `rgba(255, 70, 70, ${(0.28 * pulse).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y, r * 1.25, 0, Math.PI * 2);
        ctx.fill();
      }

      // Slot circular backing plate
      ctx.fillStyle = isEmpty
        ? 'rgba(15, 25, 36, 0.62)'
        : (slot.burnt ? 'rgba(35, 18, 18, 0.88)' : 'rgba(24, 34, 46, 0.84)');
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      // Ring Border or Doneness Arc
      if (isEmpty) {
        ctx.strokeStyle = 'rgba(255, 214, 150, 0.42)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(x, y, r - 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Suggested next food icon
        const nextId = state.suggestedFoodId || 'marshmallow';
        const nextFood = foodsData[nextId];
        ctx.fillStyle = 'rgba(255, 234, 200, 0.88)';
        ctx.font = `700 ${Math.round(r * 0.52)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(nextFood ? nextFood.emoji : '+', x, y - 5);

        ctx.fillStyle = '#ffd79a';
        ctx.font = `800 ${layout.isMobile ? 10 : 11}px sans-serif`;
        ctx.fillText(`+ 올리기`, x, y + r * 0.45);
      } else {
        const startAng = -Math.PI * 0.5;
        const pct = Math.max(0, Math.min(1, slot.progress / 100));

        // Base track
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.arc(x, y, r - 3, 0, Math.PI * 2);
        ctx.stroke();

        // Highlight Golden Target Zone on Ring
        const gStart = startAng + (food.goldenMin / 100) * Math.PI * 2;
        const gEnd = startAng + (food.goldenMax / 100) * Math.PI * 2;
        ctx.strokeStyle = 'rgba(255, 209, 84, 0.45)';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.arc(x, y, r - 3, gStart, gEnd);
        ctx.stroke();

        // Active Progress Arc
        let arcCol = '#7cc8ff';
        if (slot.burnt) arcCol = '#474747';
        else if (isDanger) arcCol = '#ff5252';
        else if (isGolden) arcCol = '#ffc83d';
        else if (slot.progress > 30) arcCol = '#ff9c42';

        ctx.strokeStyle = arcCol;
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(x, y, r - 3, startAng, startAng + pct * Math.PI * 2);
        ctx.stroke();

        // Draw bespoke procedural food art inside the slot!
        drawFoodIllustration(ctx, x, y, r * 0.62, food.id, slot.progress, slot.burnt, state.clock);

        // Action Prompt Badge above/below slot
        if (slot.burnt) {
          drawPill(ctx, x, y + r + 13, '🔥 탄 숯덩이!', '#6b1d1d', '#ffc4c4');
        } else if (isGolden) {
          const bounce = Math.sin(state.clock * 14) * 2.5;
          drawPill(ctx, x, y - r - 14 + bounce, '✨ 노릇! 지금 꺼내!', '#c87308', '#fff8d6');
        } else if (isDanger) {
          drawPill(ctx, x, y - r - 14, '⚠️ 타기 직전!', '#b82424', '#ffe4e4');
        }
      }

      // Slot key badge & name below
      ctx.fillStyle = 'rgba(235, 240, 248, 0.85)';
      ctx.font = `700 ${layout.isMobile ? 10 : 11}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const caption = isEmpty
        ? `[${i + 1}] 빈 화로`
        : `[${i + 1}] ${food.name} ${Math.min(100, Math.round(slot.progress))}%`;
      if (!slot.burnt) {
        ctx.fillText(caption, x, y + r + 7);
      }

      ctx.restore();
    }
  }

  function drawPill(ctx, x, y, text, bg, fg) {
    ctx.save();
    ctx.font = '800 11px sans-serif';
    const tw = ctx.measureText(text).width + 14;
    const th = 20;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(x - tw * 0.5, y - th * 0.5, tw, th, 999);
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  // Bespoke illustrated BBQ foods that visually toast from raw -> golden -> charred
  function drawFoodIllustration(ctx, x, y, size, foodId, progress, burnt, clock) {
    const p = Math.max(0, Math.min(1, progress / 100));
    const wobble = Math.sin(clock * 6 + x) * 1.4;
    ctx.save();
    ctx.translate(x, y + wobble * 0.4);

    // Metal skewer stick
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-size * 1.12, size * 0.55);
    ctx.lineTo(size * 1.05, -size * 0.52);
    ctx.stroke();

    ctx.rotate(-0.46);

    if (foodId === 'marshmallow') {
      const col = burnt
        ? '#1d1b1a'
        : p < 0.6
          ? lerpColor([255, 253, 250], [250, 222, 168], p / 0.6)
          : lerpColor([245, 190, 96], [115, 58, 22], (p - 0.6) / 0.4);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(-size * 0.62, -size * 0.44, size * 1.24, size * 0.88, size * 0.24);
      ctx.fill();
      ctx.strokeStyle = burnt ? '#3b3634' : 'rgba(130, 70, 20, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Toasted sheen highlight
      if (!burnt) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath();
        ctx.roundRect(-size * 0.42, -size * 0.3, size * 0.84, size * 0.18, 5);
        ctx.fill();
      }
    } else if (foodId === 'sweetpotato') {
      // Foil-wrapped sweet potato -> opens golden center
      const skinCol = burnt
        ? '#201e1e'
        : p < 0.55
          ? lerpColor([142, 74, 114], [198, 134, 68], p / 0.55)
          : lerpColor([236, 174, 52], [110, 56, 20], (p - 0.55) / 0.45);
      ctx.fillStyle = skinCol;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.82, size * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      // Crinkled foil ends
      ctx.fillStyle = burnt ? '#464a52' : '#cfd8e3';
      ctx.beginPath();
      ctx.roundRect(-size * 0.88, -size * 0.28, size * 0.32, size * 0.56, 4);
      ctx.roundRect(size * 0.56, -size * 0.28, size * 0.32, size * 0.56, 4);
      ctx.fill();
      // Honey-gold split when in golden zone
      if (!burnt && p >= 0.58) {
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.ellipse(0, 0, size * 0.34, size * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (foodId === 'porkbelly') {
      // Layered K-pork belly cubes
      const meatCol = burnt
        ? '#1f1b1a'
        : p < 0.62
          ? lerpColor([228, 128, 124], [196, 114, 56], p / 0.62)
          : lerpColor([196, 114, 56], [92, 42, 18], (p - 0.62) / 0.38);
      const fatCol = burnt ? '#332d2b' : lerpColor([255, 238, 224], [242, 182, 82], p);
      for (let k = -1; k <= 1; k++) {
        const ox = k * size * 0.48;
        ctx.fillStyle = meatCol;
        ctx.beginPath();
        ctx.roundRect(ox - size * 0.2, -size * 0.42, size * 0.4, size * 0.84, 5);
        ctx.fill();
        ctx.fillStyle = fatCol;
        ctx.fillRect(ox - size * 0.2, -size * 0.08, size * 0.4, size * 0.2);
      }
    } else if (foodId === 'sausage') {
      const col = burnt
        ? '#1e1b1b'
        : p < 0.6
          ? lerpColor([216, 98, 86], [198, 72, 40], p / 0.6)
          : lerpColor([198, 72, 40], [92, 28, 16], (p - 0.6) / 0.4);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(-size * 0.82, -size * 0.32, size * 1.64, size * 0.64, size * 0.3);
      ctx.fill();
      // Diagonal score marks widen as it cooks
      ctx.strokeStyle = burnt ? '#3b3535' : '#ffcf96';
      ctx.lineWidth = p > 0.55 ? 2.6 : 1.5;
      for (let s = -0.45; s <= 0.45; s += 0.3) {
        ctx.beginPath();
        ctx.moveTo(s * size - 4, -size * 0.22);
        ctx.lineTo(s * size + 5, size * 0.22);
        ctx.stroke();
      }
    } else {
      // Rice cake (가래떡)
      const col = burnt
        ? '#201e1d'
        : p < 0.62
          ? lerpColor([252, 250, 245], [248, 214, 146], p / 0.62)
          : lerpColor([248, 214, 146], [126, 68, 24], (p - 0.62) / 0.38);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(-size * 0.72, -size * 0.38, size * 1.44, size * 0.34, 8);
      ctx.roundRect(-size * 0.72, size * 0.06, size * 1.44, size * 0.34, 8);
      ctx.fill();
      if (!burnt && p > 0.55) {
        ctx.fillStyle = 'rgba(204, 114, 34, 0.55)';
        ctx.beginPath();
        ctx.arc(-size * 0.2, -size * 0.2, 4, 0, Math.PI * 2);
        ctx.arc(size * 0.26, size * 0.22, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // Waterproof Camping Tarp Canopy (unfurls overhead when tarpAnim > 0)
  function drawTarp(ctx, layout, state) {
    const t = state.tarpAnim || 0;
    if (t <= 0.01) return;

    const { w, cx, hudTop } = layout;
    const canopyW = Math.min(w * 0.92, 660) * t;
    const topY = hudTop - 4;
    const sag = 18 + Math.sin(state.clock * 4) * (state.rainLevel > 0 ? 4 : 1.5);

    ctx.save();
    // Guy-lines
    ctx.strokeStyle = `rgba(214, 232, 248, ${(0.48 * t).toFixed(2)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - canopyW * 0.5, topY + 24);
    ctx.lineTo(Math.max(8, cx - canopyW * 0.66), layout.pitY + 20);
    ctx.moveTo(cx + canopyW * 0.5, topY + 24);
    ctx.lineTo(Math.min(w - 8, cx + canopyW * 0.66), layout.pitY + 20);
    ctx.stroke();

    // Tarp Canvas Roof
    const tarpGrad = ctx.createLinearGradient(cx, topY - 12, cx, topY + 42);
    tarpGrad.addColorStop(0, '#2a5678');
    tarpGrad.addColorStop(0.6, '#1e3e59');
    tarpGrad.addColorStop(1, '#152b3e');
    ctx.fillStyle = tarpGrad;
    ctx.beginPath();
    ctx.moveTo(cx, topY - 8);
    ctx.lineTo(cx + canopyW * 0.5, topY + 24);
    ctx.quadraticCurveTo(cx, topY + 24 + sag, cx - canopyW * 0.5, topY + 24);
    ctx.closePath();
    ctx.fill();

    // Reflective waterproof trim edge
    ctx.strokeStyle = '#7ec8ff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - canopyW * 0.5, topY + 24);
    ctx.quadraticCurveTo(cx, topY + 24 + sag, cx + canopyW * 0.5, topY + 24);
    ctx.stroke();

    // Smoke haze trapped under tarp if clear weather
    if (state.smokeLevel > 0.08) {
      ctx.fillStyle = `rgba(180, 190, 200, ${(Math.min(0.4, state.smokeLevel * 0.35)).toFixed(2)})`;
      ctx.fillRect(cx - canopyW * 0.45, topY + 24, canopyW * 0.9, 90);
    }

    ctx.restore();
  }

  // Particles: Sparks, Smoke, Steam, Raindrops, Confetti
  function drawParticlesAndRain(ctx, layout, state) {
    // 1. Particles
    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
      if (p.kind === 'spark') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'smoke' || p.kind === 'steam') {
        ctx.fillStyle = p.kind === 'steam' ? 'rgba(220, 238, 255, 0.65)' : 'rgba(155, 165, 178, 0.45)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'confetti') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
      }
      ctx.restore();
    }

    // 2. Raindrops (bounce off tarp roof if tarp is deployed!)
    if (state.rainLevel > 0.03) {
      const { w, h, cx, hudTop } = layout;
      const tarpSpan = (state.tarpAnim || 0) * Math.min(w * 0.92, 660) * 0.5;
      const tarpRoofY = hudTop + 26;

      ctx.save();
      ctx.strokeStyle = 'rgba(154, 212, 255, 0.58)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const d of state.rainDrops) {
        let endY = d.y + d.len;
        const underTarp = tarpSpan > 20 && Math.abs(d.x - cx) < tarpSpan;
        if (underTarp && d.y > tarpRoofY) {
          continue; // blocked by waterproof tarp!
        }
        if (underTarp && endY > tarpRoofY) {
          endY = tarpRoofY;
        }
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.vx * 0.03, endY);
      }
      ctx.stroke();

      // Splash ripples on top of tarp when blocking rain
      if (tarpSpan > 40) {
        ctx.fillStyle = 'rgba(186, 228, 255, 0.55)';
        for (let i = 0; i < 6; i++) {
          const rx = cx + Math.sin(state.clock * 9 + i * 2.1) * (tarpSpan * 0.85);
          ctx.beginPath();
          ctx.arc(rx, tarpRoofY - 2, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 3. Wind Gust Streaks
    if ((state.gustStrength || 0) > 0.1) {
      ctx.save();
      ctx.strokeStyle = `rgba(210, 236, 255, ${(Math.min(0.45, state.gustStrength * 0.25)).toFixed(2)})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const y = layout.hudTop + 40 + i * 58;
        const x = ((state.clock * 480 + i * 190) % (layout.w + 180)) - 90;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 48, y - 8, x + 96, y + 3);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Floating Feedback Popups
    for (const f of state.floats) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, f.alpha));
      ctx.font = `900 ${f.size || 17}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(10, 14, 22, 0.85)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color || '#fff3c4';
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  function render(ctx, w, h, state) {
    const layout = getLayout(w, h, state.slotCount || 2);
    ctx.clearRect(0, 0, w, h);

    drawSkyAndMountains(ctx, layout, state);
    drawFirePitAndFlames(ctx, layout, state);
    drawGrillSlots(ctx, layout, state);
    drawTarp(ctx, layout, state);
    drawParticlesAndRain(ctx, layout, state);

    return layout;
  }

  return { render, getLayout };
})();
