/* Crisp 2D Canvas renderer for Paper Plane Rooftop Flight */
(function () {
  'use strict';

  const { clamp, lerp } = window.PlanePhysics;

  function rgbLerp(c1, c2, t) {
    const k = clamp(t, 0, 1);
    const r = Math.round(lerp(c1[0], c2[0], k));
    const g = Math.round(lerp(c1[1], c2[1], k));
    const b = Math.round(lerp(c1[2], c2[2], k));
    return `rgb(${r},${g},${b})`;
  }

  function blendPalette(stops, val) {
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i];
      const b = stops[i + 1];
      if (val <= b.at) {
        const t = (val - a.at) / Math.max(0.0001, b.at - a.at);
        return {
          top: rgbLerp(a.top, b.top, t),
          mid: rgbLerp(a.mid, b.mid, t),
          bot: rgbLerp(a.bot, b.bot, t),
          sunAlpha: lerp(a.sunAlpha, b.sunAlpha, t)
        };
      }
    }
    const last = stops[stops.length - 1];
    return {
      top: `rgb(${last.top.join(',')})`,
      mid: `rgb(${last.mid.join(',')})`,
      bot: `rgb(${last.bot.join(',')})`,
      sunAlpha: last.sunAlpha
    };
  }

  const SKY_STOPS = [
    { at: 0,    top: [54, 130, 224], mid: [122, 189, 248], bot: [226, 244, 255], sunAlpha: 0.95 },
    { at: 280,  top: [44, 118, 212], mid: [130, 188, 242], bot: [255, 229, 198], sunAlpha: 0.95 },
    { at: 560,  top: [62, 76, 158],  mid: [232, 128, 112], bot: [255, 210, 142], sunAlpha: 0.88 },
    { at: 900,  top: [23, 33, 76],   mid: [64, 72, 138],   bot: [204, 116, 128], sunAlpha: 0.25 },
    { at: 1300, top: [12, 20, 48],   mid: [26, 42, 88],    bot: [54, 78, 130],   sunAlpha: 0.08 }
  ];

  class GameRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = 960;
      this.height = 600;
      this.dpr = 1;

      this.camX = -16;
      this.camY = 20;
      this.ppm = 9.5; // pixels per meter
      this.shake = 0;

      this.particles = [];
      this.popups = [];
      this.stars = this._makeStars(48);
      this.clouds = this._makeClouds(18);
      this.resize();
    }

    _makeStars(n) {
      const arr = [];
      for (let i = 0; i < n; i++) {
        arr.push({
          x: Math.random(),
          y: Math.random() * 0.65,
          r: 0.9 + Math.random() * 1.8,
          phase: Math.random() * Math.PI * 2
        });
      }
      return arr;
    }

    _makeClouds(n) {
      const arr = [];
      for (let i = 0; i < n; i++) {
        arr.push({
          x: i * 130 + Math.random() * 70,
          y: 28 + Math.random() * 115,
          scale: 0.7 + Math.random() * 1.05,
          layer: i % 2 === 0 ? 0.14 : 0.28
        });
      }
      return arr;
    }

    resize() {
      const w = Math.max(300, Math.floor(window.innerWidth || document.documentElement.clientWidth || 960));
      const h = Math.max(300, Math.floor(window.innerHeight || document.documentElement.clientHeight || 600));
      this.width = w;
      this.height = h;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
    }

    spawnBurst(wx, wy, color, count, speed) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (speed || 10) * (0.35 + Math.random() * 0.9);
        this.particles.push({
          x: wx,
          y: wy,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp + 2,
          life: 0.55 + Math.random() * 0.45,
          age: 0,
          r: 2.5 + Math.random() * 3.5,
          color
        });
      }
    }

    spawnDust(wx, wy, count) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: wx + (Math.random() - 0.5) * 2,
          y: wy + 0.4,
          vx: -3 + Math.random() * 8,
          vy: 1.5 + Math.random() * 5,
          life: 0.5 + Math.random() * 0.4,
          age: 0,
          r: 3 + Math.random() * 4.5,
          color: 'rgba(235, 228, 212, 0.85)'
        });
      }
    }

    addPopup(wx, wy, text, color) {
      this.popups.push({
        x: wx,
        y: wy,
        text,
        color: color || '#ffffff',
        age: 0,
        life: 1.15
      });
    }

    addShake(amount) {
      this.shake = Math.min(12, Math.max(this.shake, amount));
    }

    updateEffects(dt) {
      this.shake = Math.max(0, this.shake - dt * 28);
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy -= 9 * dt;
        if (p.age >= p.life) this.particles.splice(i, 1);
      }
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.age += dt;
        pop.y += 6.5 * dt;
        if (pop.age >= pop.life) this.popups.splice(i, 1);
      }
    }

    worldToScreen(wx, wy) {
      const groundScreenY = this.height * 0.82;
      return {
        x: this.width * 0.24 + (wx - this.camX) * this.ppm,
        y: groundScreenY - (wy - this.camY) * this.ppm
      };
    }

    updateCamera(plane, state, dt) {
      const isNarrow = this.width < 560;
      const basePpm = isNarrow ? clamp(this.width / 66, 5.4, 7.6) : clamp(this.width / 108, 7.8, 10.6);

      if (state === 'title' || state === 'aim') {
        const targetPpm = basePpm * 1.1;
        this.ppm = lerp(this.ppm, targetPpm, clamp(dt * 6, 0, 1));
        this.camX = lerp(this.camX, isNarrow ? 2 : 16, clamp(dt * 6, 0, 1));
        this.camY = lerp(this.camY, 12, clamp(dt * 6, 0, 1));
        return;
      }

      const speed = Math.hypot(plane.vx, plane.vy);
      const altZoom = clamp(1 - (plane.y - 26) / 145, 0.52, 1.0);
      const spdZoom = clamp(1 - (speed - 24) / 140, 0.8, 1.04);
      const targetPpm = basePpm * Math.min(altZoom, spdZoom);
      this.ppm = lerp(this.ppm, targetPpm, clamp(dt * 3.5, 0, 1));

      const lookAhead = clamp(plane.vx * 0.55, 4, 24);
      const targetX = plane.x + lookAhead - (isNarrow ? 2 : 0);
      const visibleHeightMeters = (this.height * 0.72) / this.ppm;
      const targetY = Math.max(0, plane.y - visibleHeightMeters * 0.34);

      this.camX = lerp(this.camX, targetX, clamp(dt * 7.5, 0, 1));
      this.camY = lerp(this.camY, targetY, clamp(dt * 5.0, 0, 1));
    }

    render(opts) {
      const { plane, world, state, time, bestDist, previewPts, aimAngle, aimPower, isDragging } = opts;
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      const shakeX = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
      const shakeY = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
      ctx.translate(shakeX, shakeY);

      const distForSky = plane ? plane.x : 0;
      const pal = blendPalette(SKY_STOPS, distForSky);

      // 1. Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, this.height);
      skyGrad.addColorStop(0, pal.top);
      skyGrad.addColorStop(0.58, pal.mid);
      skyGrad.addColorStop(1, pal.bot);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(-16, -16, this.width + 32, this.height + 32);

      // 2. Stars (appear softly at dusk/night or very high altitude)
      const nightFactor = clamp((distForSky - 520) / 380, 0, 1);
      const altStar = plane ? clamp((plane.y - 95) / 55, 0, 0.55) : 0;
      const starAlpha = Math.max(nightFactor, altStar);
      if (starAlpha > 0.02) {
        for (const st of this.stars) {
          const twinkle = 0.55 + 0.45 * Math.sin(time * 2.1 + st.phase);
          ctx.fillStyle = `rgba(255,252,235,${starAlpha * twinkle})`;
          ctx.beginPath();
          ctx.arc(st.x * this.width, st.y * this.height, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Sun glow
      const sunX = this.width * 0.78;
      const sunY = this.height * (0.2 + clamp(distForSky / 900, 0, 0.45));
      if (pal.sunAlpha > 0.05) {
        const sg = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 150);
        sg.addColorStop(0, `rgba(255, 250, 210, ${pal.sunAlpha})`);
        sg.addColorStop(0.28, `rgba(255, 224, 130, ${pal.sunAlpha * 0.5})`);
        sg.addColorStop(1, 'rgba(255, 224, 130, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 150, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 251, 232, ${pal.sunAlpha})`;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 28, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Parallax Clouds
      this._drawClouds(ctx, time, nightFactor);

      // 5. Distant Mountains & Mid City Skyline (Parallax)
      this._drawMountains(ctx, nightFactor);
      this._drawCityParallax(ctx, nightFactor);

      // 6. Ground, Road, Distance Markers
      this._drawGround(ctx, nightFactor);

      // 7. Rooftop Launch Building
      this._drawRooftop(ctx, time, nightFactor);

      // 8. Previous Best Record Flag
      if (bestDist > 2) {
        this._drawBestFlag(ctx, bestDist, time);
      }

      // 9. Updraft Thermal Columns
      for (const u of world.updrafts) {
        this._drawUpdraft(ctx, u, time);
      }

      // 10. Wind Rings (back half)
      for (const r of world.rings) {
        this._drawRing(ctx, r, time, false);
      }

      // 11. Trajectory Preview & Slingshot vector during Aim
      if (state === 'aim' && previewPts && previewPts.length > 1) {
        this._drawAimGuides(ctx, previewPts, aimAngle, aimPower, isDragging);
      }

      // 12. Paper Plane Ribbon Trail
      if (plane && plane.trail.length > 1 && state !== 'title') {
        this._drawTrail(ctx, plane);
      }

      // 13. Paper Plane
      const drawX = state === 'title' ? 2.4 : plane ? plane.x : 0;
      const drawY = state === 'title'
        ? 25.4 + Math.sin(time * 2.2) * 0.9
        : state === 'aim'
          ? 24.8
          : plane.y;
      const drawTheta = state === 'title'
        ? 0.24 + Math.sin(time * 2.2) * 0.05
        : state === 'aim'
          ? (aimAngle * Math.PI) / 180
          : plane.theta;
      this._drawPlane(ctx, drawX, drawY, drawTheta, plane ? plane.boostGlow : 0, state === 'aim');

      // 14. Wind Rings (front half so plane flies THROUGH the ring!)
      for (const r of world.rings) {
        this._drawRing(ctx, r, time, true);
      }

      // 15. Particles & Popups
      this._drawParticles(ctx);
      this._drawPopups(ctx);

      ctx.restore();
    }

    _drawClouds(ctx, time, nightFactor) {
      const alpha = lerp(0.92, 0.26, nightFactor);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fffdf9';
      for (const c of this.clouds) {
        const span = this.width + 520;
        const rawX = (c.x + time * (6 + c.layer * 18) - this.camX * c.layer * this.ppm) % span;
        const sx = rawX < -220 ? rawX + span : rawX;
        const sy = this.height * 0.56 - (c.y - this.camY * 0.22) * 3.1;
        if (sy < -80 || sy > this.height + 60) continue;
        const s = c.scale * 26;
        ctx.beginPath();
        ctx.arc(sx, sy, s, 0, Math.PI * 2);
        ctx.arc(sx + s * 0.85, sy - s * 0.25, s * 0.78, 0, Math.PI * 2);
        ctx.arc(sx + s * 1.58, sy + s * 0.08, s * 0.65, 0, Math.PI * 2);
        ctx.arc(sx - s * 0.82, sy + s * 0.14, s * 0.68, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawMountains(ctx, nightFactor) {
      const groundY = this.worldToScreen(0, 0).y;
      if (groundY > this.height + 160) return;

      const offset = -((this.camX * 0.12 * this.ppm) % 420);
      ctx.fillStyle = rgbLerp([143, 189, 232], [38, 52, 92], nightFactor);
      ctx.beginPath();
      ctx.moveTo(-20, this.height + 20);
      for (let x = offset - 420; x < this.width + 460; x += 210) {
        ctx.lineTo(x, groundY - 40);
        ctx.quadraticCurveTo(x + 105, groundY - 175, x + 210, groundY - 45);
      }
      ctx.lineTo(this.width + 20, this.height + 20);
      ctx.closePath();
      ctx.fill();
    }

    _drawCityParallax(ctx, nightFactor) {
      const groundY = this.worldToScreen(0, 0).y;
      if (groundY > this.height + 220) return;

      const step = 68;
      const scroll = this.camX * 0.35 * this.ppm;
      const firstIdx = Math.floor((scroll - 100) / step);
      const count = Math.ceil(this.width / step) + 4;

      const bodyColor = rgbLerp([108, 150, 198], [26, 38, 70], nightFactor);
      const winColor = nightFactor > 0.35
        ? `rgba(255, 224, 130, ${clamp((nightFactor - 0.2) * 1.1, 0, 0.85)})`
        : 'rgba(225, 243, 255, 0.45)';

      for (let i = firstIdx; i < firstIdx + count; i++) {
        if (i < -2) continue;
        const hash = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
        const w = 36 + Math.floor(hash * 28);
        const h = 42 + Math.floor(((hash * 7.3) % 1) * 115);
        const sx = i * step - scroll;
        const sy = groundY - h;

        ctx.fillStyle = bodyColor;
        ctx.fillRect(sx, sy, w, h + 160);

        // Simple window dots
        ctx.fillStyle = winColor;
        for (let wy = sy + 12; wy < groundY - 12; wy += 16) {
          for (let wx = sx + 7; wx < sx + w - 9; wx += 11) {
            if (((i + wx + wy) % 3) !== 0) {
              ctx.fillRect(wx, wy, 5, 8);
            }
          }
        }
      }
    }

    _drawGround(ctx, nightFactor) {
      const gScreen = this.worldToScreen(0, 0);
      const gy = gScreen.y;
      if (gy > this.height + 20) return;

      // Grassy park strip
      ctx.fillStyle = rgbLerp([88, 184, 114], [38, 86, 68], nightFactor);
      ctx.fillRect(-16, gy, this.width + 32, 18);

      // Sidewalk & road
      ctx.fillStyle = rgbLerp([216, 224, 232], [58, 68, 86], nightFactor);
      ctx.fillRect(-16, gy + 18, this.width + 32, 14);

      ctx.fillStyle = rgbLerp([76, 86, 102], [28, 34, 48], nightFactor);
      ctx.fillRect(-16, gy + 32, this.width + 32, this.height - gy + 40);

      // Road dashed lines
      const dashWorld = 12;
      const minX = Math.floor((this.camX - 60) / dashWorld) * dashWorld;
      const maxX = this.camX + this.width / this.ppm + 30;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      for (let x = minX; x < maxX; x += dashWorld) {
        const p = this.worldToScreen(x, 0);
        ctx.fillRect(p.x, gy + 48, Math.max(12, 5 * this.ppm), 5);
      }

      // Distance marker signposts every 50m
      const startSign = Math.max(50, Math.floor((this.camX - 40) / 50) * 50);
      const endSign = this.camX + this.width / this.ppm + 50;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let d = startSign; d <= endSign; d += 50) {
        const p = this.worldToScreen(d, 0);
        // Pole
        ctx.fillStyle = '#475569';
        ctx.fillRect(p.x - 2, gy - 38, 4, 40);
        // Signboard
        const isMilestone = d % 200 === 0;
        const bw = d >= 1000 ? 58 : 48;
        ctx.fillStyle = isMilestone ? '#f59e0b' : '#ffffff';
        ctx.strokeStyle = isMilestone ? '#b45309' : '#2563eb';
        ctx.lineWidth = 2;
        this._roundRect(ctx, p.x - bw / 2, gy - 58, bw, 22, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isMilestone ? '#ffffff' : '#1e3a8a';
        ctx.font = '800 12px system-ui, "Noto Sans CJK KR", sans-serif';
        ctx.fillText(`${d}m`, p.x, gy - 47);
      }

      // Park trees every ~42m
      const startTree = Math.max(22, Math.floor((this.camX - 40) / 42) * 42 + 22);
      for (let tx = startTree; tx <= endSign; tx += 42) {
        const p = this.worldToScreen(tx, 0);
        const h = 18 + (tx % 3) * 5;
        ctx.fillStyle = '#7c5335';
        ctx.fillRect(p.x - 3, gy - h, 6, h + 2);
        ctx.fillStyle = rgbLerp([64, 166, 98], [32, 82, 60], nightFactor);
        ctx.beginPath();
        ctx.arc(p.x, gy - h - 8, 13, 0, Math.PI * 2);
        ctx.arc(p.x - 8, gy - h - 2, 9, 0, Math.PI * 2);
        ctx.arc(p.x + 8, gy - h - 2, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawRooftop(ctx, time, nightFactor) {
      const rightEdge = this.worldToScreen(2.2, 22.8);
      const ground = this.worldToScreen(0, 0);
      if (rightEdge.x < -40) return;

      const bWidth = Math.max(180, 26 * this.ppm);
      const bx = rightEdge.x - bWidth;
      const by = rightEdge.y;
      const bh = Math.max(120, ground.y - by + 6);

      // Building main facade
      ctx.fillStyle = rgbLerp([234, 226, 212], [68, 78, 102], nightFactor);
      ctx.fillRect(bx, by, bWidth, bh);

      // Side shaded trim
      ctx.fillStyle = rgbLerp([212, 200, 184], [52, 60, 82], nightFactor);
      ctx.fillRect(rightEdge.x - 14, by, 14, bh);

      // Windows on building
      const rows = Math.floor(bh / (4.4 * this.ppm));
      for (let r = 1; r <= Math.min(rows, 8); r++) {
        for (let c = 0; c < 4; c++) {
          const wx = rightEdge.x - (c + 1) * (5.2 * this.ppm) - 10;
          const wy = by + r * (4.1 * this.ppm) - 10;
          if (wx < bx + 12) continue;
          ctx.fillStyle = nightFactor > 0.4 ? '#fde68a' : '#8ec5fc';
          ctx.fillRect(wx, wy, 2.8 * this.ppm, 2.2 * this.ppm);
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.fillRect(wx + 2, wy + 2, 0.8 * this.ppm, 1.5 * this.ppm);
        }
      }

      // Rooftop green waterproof floor cap
      ctx.fillStyle = rgbLerp([79, 168, 134], [38, 92, 78], nightFactor);
      ctx.fillRect(bx - 6, by - 5, bWidth + 12, 9);

      // Parapet / concrete railing
      ctx.fillStyle = rgbLerp([245, 240, 232], [110, 120, 140], nightFactor);
      ctx.fillRect(bx - 6, by - 12, bWidth + 10, 7);

      // Water tank silhouette on the left of the roof
      const wtX = rightEdge.x - 16 * this.ppm;
      const wtY = by - 5;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wtX + 6, wtY);
      ctx.lineTo(wtX + 10, wtY - 18);
      ctx.moveTo(wtX + 34, wtY);
      ctx.lineTo(wtX + 30, wtY - 18);
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(wtX + 2, wtY - 50, 36, 32);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(wtX + 2, wtY - 50, 36, 7);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(wtX + 8, wtY - 40, 8, 18);

      // Fluttering rooftop pennant flag (wind direction cue!)
      const poleX = rightEdge.x - 14;
      const poleTop = by - 56;
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(poleX, by - 10);
      ctx.lineTo(poleX, poleTop);
      ctx.stroke();

      const wave = Math.sin(time * 7) * 5;
      ctx.fillStyle = '#ff6b35';
      ctx.beginPath();
      ctx.moveTo(poleX, poleTop + 2);
      ctx.quadraticCurveTo(poleX + 16, poleTop + 6 + wave, poleX + 30, poleTop + 9 - wave * 0.5);
      ctx.lineTo(poleX, poleTop + 18);
      ctx.closePath();
      ctx.fill();

      // Cute stylized paper-plane launcher silhouette (abstract minimal character)
      const px = rightEdge.x - 36;
      const py = by - 12;
      ctx.fillStyle = '#1e293b';
      // Legs
      ctx.fillRect(px - 7, py - 16, 4, 16);
      ctx.fillRect(px + 2, py - 16, 4, 16);
      // Hoodie torso
      ctx.fillStyle = '#2563eb';
      this._roundRect(ctx, px - 10, py - 34, 19, 20, 6);
      ctx.fill();
      // Head
      ctx.fillStyle = '#fde6c4';
      ctx.beginPath();
      ctx.arc(px, py - 42, 8.5, 0, Math.PI * 2);
      ctx.fill();
      // Cap
      ctx.fillStyle = '#ff6b35';
      ctx.beginPath();
      ctx.arc(px - 1, py - 44, 8.8, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(px - 2, py - 45, 13, 3.2);
    }

    _drawBestFlag(ctx, bestDist, time) {
      const p = this.worldToScreen(bestDist, 0);
      if (p.x < -60 || p.x > this.width + 60) return;

      // Vertical translucent guide line so player sees record approaching in the air!
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p.x, 0);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.restore();

      // Flag at ground
      const wave = Math.sin(time * 5.2) * 4;
      ctx.fillStyle = '#d97706';
      ctx.fillRect(p.x - 2, p.y - 84, 4, 84);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(p.x + 2, p.y - 84);
      ctx.quadraticCurveTo(p.x + 26, p.y - 78 + wave, p.x + 48, p.y - 70 - wave * 0.4);
      ctx.lineTo(p.x + 2, p.y - 54);
      ctx.closePath();
      ctx.fill();

      // Tag badge floating near top
      const label = `이전 최고 ${bestDist.toFixed(1)}m`;
      ctx.font = '800 12px system-ui, "Noto Sans CJK KR", sans-serif';
      const tw = ctx.measureText(label).width + 18;
      const by = Math.max(76, Math.min(p.y - 108, 150));
      ctx.fillStyle = '#f59e0b';
      this._roundRect(ctx, p.x - tw / 2, by, tw, 24, 999);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, p.x, by + 12);
    }

    _drawUpdraft(ctx, u, time) {
      const left = this.worldToScreen(u.x - u.width * 0.5, u.height);
      const right = this.worldToScreen(u.x + u.width * 0.5, 0);
      const w = right.x - left.x;
      const h = right.y - left.y;
      if (right.x < -40 || left.x > this.width + 40) return;

      // Soft vertical translucent column
      const grad = ctx.createLinearGradient(left.x, right.y, left.x, left.y);
      grad.addColorStop(0, 'rgba(125, 211, 252, 0.36)');
      grad.addColorStop(0.65, 'rgba(186, 230, 253, 0.22)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(left.x, left.y, w, h);

      // Rising wind streaks & chevron arrows
      const lines = 4;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let i = 0; i < lines; i++) {
        const cx = left.x + (w * (i + 0.5)) / lines;
        const speed = 58 + (i % 2) * 18;
        const travel = (time * speed + u.phase * 40 + i * 37) % Math.max(40, h);
        const sy = right.y - travel;
        const alpha = clamp(1 - travel / h, 0, 1) * 0.75;
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(cx, sy + 24);
        ctx.lineTo(cx, sy);
        ctx.stroke();
        // Up chevron
        if (i % 2 === 0) {
          ctx.beginPath();
          ctx.moveTo(cx - 5, sy + 6);
          ctx.lineTo(cx, sy);
          ctx.lineTo(cx + 5, sy + 6);
          ctx.stroke();
        }
      }
    }

    _drawRing(ctx, r, time, frontHalf) {
      const c = this.worldToScreen(r.x, r.y);
      const ry = r.radius * this.ppm;
      const rx = ry * 0.42;
      if (c.x < -ry - 20 || c.x > this.width + ry + 20) return;

      const pulse = 1 + Math.sin(time * 4.5 + r.pulse) * 0.04;
      const baseColor = r.passed
        ? 'rgba(148, 163, 184, 0.45)'
        : r.isSuper
          ? '#f59e0b'
          : '#06b6d4';
      const glowColor = r.isSuper ? 'rgba(251, 191, 36, 0.35)' : 'rgba(56, 189, 248, 0.32)';

      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(pulse, pulse);

      const start = frontHalf ? -Math.PI / 2 : Math.PI / 2;
      const end = frontHalf ? Math.PI / 2 : (Math.PI * 3) / 2;

      if (!r.passed) {
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = r.isSuper ? 14 : 11;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, start, end);
        ctx.stroke();
      }

      ctx.strokeStyle = baseColor;
      ctx.lineWidth = r.isSuper ? 6.5 : 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, start, end);
      ctx.stroke();

      // Inner bright highlight
      if (!r.passed) {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, start, end);
        ctx.stroke();
      }

      // Super star badge at top of gold ring
      if (frontHalf && r.isSuper && !r.passed) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(0, -ry - 4, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawAimGuides(ctx, pts, angleDeg, powerNorm, isDragging) {
      // Dotted trajectory preview
      for (let i = 1; i < pts.length; i++) {
        const p = this.worldToScreen(pts[i].x, pts[i].y);
        const t = i / pts.length;
        ctx.fillStyle = `rgba(255, 255, 255, ${(1 - t * 0.8) * 0.92})`;
        ctx.strokeStyle = `rgba(18, 35, 61, ${(1 - t * 0.8) * 0.35})`;
        ctx.lineWidth = 1.5;
        const rad = lerp(5.2, 2.2, t);
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Aim vector arrow from rooftop
      const origin = this.worldToScreen(0, 24);
      const rad = (angleDeg * Math.PI) / 180;
      const len = lerp(34, 86, powerNorm);
      const tx = origin.x + Math.cos(rad) * len;
      const ty = origin.y - Math.sin(rad) * len;

      ctx.strokeStyle = isDragging ? '#ff6b35' : '#fde047';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      // Angle badge right next to the tip
      const label = `${Math.round(angleDeg)}° · ${Math.round(powerNorm * 100)}%`;
      ctx.font = '800 12px system-ui, "Noto Sans CJK KR", sans-serif';
      const w = ctx.measureText(label).width + 14;
      ctx.fillStyle = 'rgba(18, 35, 61, 0.82)';
      this._roundRect(ctx, tx + 8, ty - 26, w, 22, 999);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, tx + 8 + w / 2, ty - 15);
    }

    _drawTrail(ctx, plane) {
      const tr = plane.trail;
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < tr.length; i++) {
        const a = this.worldToScreen(tr[i - 1].x, tr[i - 1].y);
        const b = this.worldToScreen(tr[i].x, tr[i].y);
        const t = i / tr.length;
        const boost = tr[i].boost || 0;
        ctx.strokeStyle = boost > 0.35
          ? `rgba(255, 228, 120, ${t * 0.85})`
          : `rgba(255, 255, 255, ${t * 0.65})`;
        ctx.lineWidth = lerp(1.5, boost > 0.35 ? 6.5 : 4.2, t);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawPlane(ctx, wx, wy, theta, boostGlow, gentlePulse) {
      const p = this.worldToScreen(wx, wy);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(-theta);

      const scale = clamp(this.ppm / 8.5, 0.72, 1.35);
      ctx.scale(scale, scale);

      if (boostGlow > 0.1 || gentlePulse) {
        const r = gentlePulse ? 28 : 34;
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
        const alpha = gentlePulse ? 0.3 : boostGlow * 0.6;
        g.addColorStop(0, `rgba(255, 232, 120, ${alpha})`);
        g.addColorStop(1, 'rgba(255, 232, 120, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Shadow under plane
      ctx.fillStyle = 'rgba(18, 35, 61, 0.16)';
      ctx.beginPath();
      ctx.moveTo(22, 4);
      ctx.lineTo(-18, -8);
      ctx.lineTo(-12, 12);
      ctx.closePath();
      ctx.fill();

      // Main upper wing
      ctx.fillStyle = '#fffdf7';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(24, 0);      // Nose
      ctx.lineTo(-19, -11);   // Wingtip top-back
      ctx.lineTo(-12, 0);     // Center rear
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner fold shadow keel
      ctx.fillStyle = '#c9d7e8';
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(-12, 0);
      ctx.lineTo(-10, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bright lower wing accent stripe (orange racing fold!)
      ctx.fillStyle = '#ff6b35';
      ctx.beginPath();
      ctx.moveTo(15, -2.5);
      ctx.lineTo(-16, -9.8);
      ctx.lineTo(-14.5, -7.2);
      ctx.lineTo(12, -1.8);
      ctx.closePath();
      ctx.fill();

      // Top lower folded crease
      ctx.fillStyle = '#e7eff8';
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(-10, 9);
      ctx.lineTo(-19, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    _drawParticles(ctx) {
      for (const pt of this.particles) {
        const s = this.worldToScreen(pt.x, pt.y);
        const alpha = clamp(1 - pt.age / pt.life, 0, 1);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, pt.r * (0.5 + alpha * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    _drawPopups(ctx) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const pop of this.popups) {
        const s = this.worldToScreen(pop.x, pop.y);
        const alpha = clamp(1 - pop.age / pop.life, 0, 1);
        const scale = 1 + Math.sin(Math.min(1, pop.age * 4) * Math.PI * 0.5) * 0.14;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.scale(scale, scale);
        ctx.globalAlpha = alpha;
        ctx.font = '900 18px system-ui, "Noto Sans CJK KR", sans-serif';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(18, 35, 61, 0.72)';
        ctx.strokeText(pop.text, 0, 0);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, 0, 0);
        ctx.restore();
      }
    }

    _roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  }

  window.GameRenderer = GameRenderer;
})();
