/* High-DPI 2D Canvas Truck & Custom-Illustrated K-Moving Cargo Renderer */
(function (global) {
  'use strict';

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  class TruckRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = 800;
      this.height = 360;

      // Dynamic suspension physics
      this.tiltAngle = 0;
      this.targetTilt = 0;
      this.bounceY = 0;
      this.bounceVel = 0;

      // Departure animation state
      this.departAnim = null; // { active, progress, pass, wheelAngle, dust: [], crackTime }

      // Computed grid metrics (updated every resize/render)
      this.metrics = {
        cellSize: 44,
        bedX: 60,
        bedY: 50,
        bedW: 264,
        bedH: 176,
        truckPivotX: 300,
        truckPivotY: 260,
        roadY: 300
      };
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      this.width = Math.max(300, Math.floor(rect.width));
      this.height = Math.max(230, Math.floor(rect.height));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
    }

    triggerBounce(weight = 20) {
      this.bounceVel += Math.min(7.5, 2.2 + weight * 0.075);
    }

    startDeparture(pass, evalResult) {
      this.departAnim = {
        active: true,
        elapsed: 0,
        duration: pass ? 1.55 : 1.35,
        pass,
        evalResult,
        truckOffsetX: 0,
        wheelAngle: 0,
        bumpY: 0,
        bumpTilt: 0,
        dust: []
      };
    }

    stopDeparture() {
      this.departAnim = null;
    }

    computeMetrics(stage) {
      const W = this.width;
      const H = this.height;
      const isCompact = W < 540;
      const cabRatio = isCompact ? 0.25 : 0.27;
      const sidePad = isCompact ? 16 : 36;
      const topPad = isCompact ? 18 : 24;
      const roadHeight = isCompact ? 46 : 56;
      const chassisHeight = isCompact ? 26 : 34;

      const availW = (W - sidePad * 2) * (1 - cabRatio) - 10;
      const availH = H - topPad - roadHeight - chassisHeight - 16;

      const cellSize = Math.max(
        24,
        Math.min(54, Math.floor(Math.min(availW / stage.cols, availH / stage.rows)))
      );

      const bedW = cellSize * stage.cols;
      const bedH = cellSize * stage.rows;
      const cabW = Math.max(92, Math.min(160, Math.floor(cellSize * 2.85)));
      const totalTruckW = bedW + cabW + 10;

      const startX = Math.max(sidePad, Math.floor((W - totalTruckW) / 2));
      const roadY = H - roadHeight;
      const bedY = roadY - chassisHeight - bedH;

      this.metrics = {
        cellSize,
        bedX: startX,
        bedY,
        bedW,
        bedH,
        cabX: startX + bedW + 8,
        cabW,
        cabH: Math.max(106, Math.min(bedH + 8, Math.floor(cellSize * 3.1))),
        chassisH: chassisHeight,
        roadY,
        truckPivotX: startX + totalTruckW * 0.48,
        truckPivotY: roadY - 18
      };
      return this.metrics;
    }

    screenToCell(clientX, clientY, stage, yOffsetPx = 0) {
      const rect = this.canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top + yOffsetPx;
      const m = this.metrics;
      const col = Math.floor((px - m.bedX) / m.cellSize);
      const row = Math.floor((py - m.bedY) / m.cellSize);
      const inside = col >= 0 && col < stage.cols && row >= 0 && row < stage.rows;
      return { col, row, inside, px, py };
    }

    update(dt, evalResult) {
      // Target chassis tilt from horizontal CoG
      if (evalResult && !evalResult.empty) {
        const diff = evalResult.cogX - 0.5;
        // Positive diff = front-heavy -> tilts clockwise slightly
        this.targetTilt = Math.max(-0.085, Math.min(0.085, diff * 0.34));
      } else {
        this.targetTilt = 0;
      }

      // Spring-damper for tilt & vertical bounce
      this.tiltAngle += (this.targetTilt - this.tiltAngle) * Math.min(1, dt * 9);
      const springK = 140;
      const damping = 14;
      const acc = -springK * this.bounceY - damping * this.bounceVel;
      this.bounceVel += acc * dt;
      this.bounceY += this.bounceVel * dt;

      if (this.departAnim && this.departAnim.active) {
        const a = this.departAnim;
        a.elapsed += dt;
        const t = Math.min(1, a.elapsed / a.duration);

        if (a.pass) {
          // Smooth acceleration rightwards over speedbump
          const ease = t < 0.25 ? (t / 0.25) * 0.14 : 0.14 + Math.pow((t - 0.25) / 0.75, 1.8) * 1.15;
          a.truckOffsetX = ease * (this.width * 0.78);
          a.wheelAngle += dt * (4 + t * 22);
          // Speedbump hop around t = 0.35..0.52
          if (t > 0.32 && t < 0.54) {
            const bt = (t - 0.32) / 0.22;
            a.bumpY = -Math.sin(bt * Math.PI) * 11;
            a.bumpTilt = Math.sin(bt * Math.PI * 2) * 0.03;
          } else {
            a.bumpY = 0;
            a.bumpTilt = 0;
          }
          // Exhaust / road dust puffs
          if (Math.random() < 0.45) {
            a.dust.push({
              x: this.metrics.bedX + a.truckOffsetX - 6,
              y: this.metrics.roadY - 8 - Math.random() * 10,
              r: 5 + Math.random() * 7,
              vx: -40 - Math.random() * 40,
              vy: -15 - Math.random() * 20,
              alpha: 0.7
            });
          }
        } else {
          // Fail animation: drives slightly forward, hits speedbump, violent wobble/tilt & brake!
          if (t < 0.45) {
            const p = t / 0.45;
            a.truckOffsetX = p * 56;
            a.wheelAngle += dt * 9;
          } else {
            const p = (t - 0.45) / 0.55;
            a.truckOffsetX = 56 - Math.sin(p * Math.PI * 3) * 8 * (1 - p);
            a.bumpY = -Math.abs(Math.sin(p * Math.PI * 4)) * 12 * (1 - p * 0.4);
            const failDir = a.evalResult && a.evalResult.cogX < 0.5 ? -1 : 1;
            a.bumpTilt = failDir * (0.09 + Math.sin(p * Math.PI * 5) * 0.05) * Math.min(1, p * 2.2);
          }
        }

        // Update dust particles
        for (const d of a.dust) {
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.r += dt * 10;
          d.alpha -= dt * 1.1;
        }
        a.dust = a.dust.filter((d) => d.alpha > 0);
      }
    }

    render(state) {
      const { stage, placedPieces, evalResult, hoverPreview, selectedPlacedUid, kbdCursor } = state;
      const ctx = this.ctx;
      const m = this.computeMetrics(stage);

      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, this.width, this.height);

      // Background skyline & clouds (subtle Korean neighborhood moving day)
      this.drawBackground(ctx, m);

      // Road & Speedbump
      this.drawRoad(ctx, m);

      // Dust behind truck
      if (this.departAnim && this.departAnim.dust.length) {
        for (const d of this.departAnim.dust) {
          ctx.fillStyle = `rgba(255,255,255,${Math.max(0, d.alpha)})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const anim = this.departAnim && this.departAnim.active ? this.departAnim : null;
      const offsetX = anim ? anim.truckOffsetX : 0;
      const extraY = (anim ? anim.bumpY : 0) + this.bounceY;
      const totalTilt = this.tiltAngle + (anim ? anim.bumpTilt : 0);
      const wheelAngle = anim ? anim.wheelAngle : 0;

      // Truck assembly with suspension transform
      ctx.save();
      ctx.translate(m.truckPivotX + offsetX, m.truckPivotY + extraY);
      ctx.rotate(totalTilt);
      ctx.translate(-m.truckPivotX, -m.truckPivotY);

      // Draw truck cargo bed backdrop & grid
      this.drawTruckBed(ctx, m, stage);

      // Draw placed furniture pieces
      const warnSet = new Set([
        ...(evalResult.floatingUids || []),
        ...(evalResult.crushedUids || []),
        ...(evalResult.overhangBadUids || []),
        ...(evalResult.heavyOnSoftUids || [])
      ]);

      for (const p of placedPieces) {
        const isSelected = p.uid === selectedPlacedUid;
        const isCrushed = (evalResult.crushedUids || []).includes(p.uid);
        const isFloating = (evalResult.floatingUids || []).includes(p.uid);
        const isWarn = warnSet.has(p.uid);
        this.drawPieceOnBed(ctx, m, p, { isSelected, isCrushed, isFloating, isWarn, animFail: anim && !anim.pass && anim.elapsed > 0.55 });
      }

      // Draw hover / keyboard placement ghost
      if (hoverPreview && !anim) {
        this.drawGhostPreview(ctx, m, hoverPreview);
      } else if (kbdCursor && kbdCursor.active && !anim) {
        this.drawKeyboardCursor(ctx, m, kbdCursor);
      }

      // Draw cargo bed front steel frame & tailgate lip
      this.drawTruckBedFrame(ctx, m, stage);

      // Draw 1-ton Blue Korean Truck Cab (운전석)
      this.drawTruckCab(ctx, m, evalResult, anim);

      // Draw Chassis Beam & Mudguards
      this.drawChassis(ctx, m);

      ctx.restore();

      // Wheels sit on the road (slight compression relative to chassis)
      this.drawWheels(ctx, m, offsetX, wheelAngle, extraY * 0.25);

      ctx.restore();
    }

    drawBackground(ctx, m) {
      const W = this.width;
      const roadY = m.roadY;

      // Soft apartment & villa silhouettes in distance
      ctx.fillStyle = '#D5E2EC';
      const buildings = [
        [24, 92, 54], [86, 68, 46], [148, 108, 62], [230, 74, 52],
        [W - 220, 96, 58], [W - 150, 72, 48], [W - 92, 114, 68]
      ];
      for (const [bx, bh, bw] of buildings) {
        ctx.fillRect(bx, roadY - bh - 12, bw, bh + 12);
        // tiny windows
        ctx.fillStyle = '#EAF3FA';
        for (let wy = roadY - bh; wy < roadY - 24; wy += 16) {
          for (let wx = bx + 8; wx < bx + bw - 12; wx += 14) {
            ctx.fillRect(wx, wy, 7, 9);
          }
        }
        ctx.fillStyle = '#D5E2EC';
      }

      // Fluffy clouds
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      const drawCloud = (cx, cy, s) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 14 * s, 0, Math.PI * 2);
        ctx.arc(cx + 16 * s, cy - 5 * s, 18 * s, 0, Math.PI * 2);
        ctx.arc(cx + 34 * s, cy, 13 * s, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCloud(48, 38, 0.9);
      drawCloud(W * 0.62, 30, 0.85);
      drawCloud(W - 110, 46, 0.75);

      // Curb strip
      ctx.fillStyle = '#CFC7B5';
      ctx.fillRect(0, roadY - 10, W, 10);
      ctx.fillStyle = '#1C2331';
      ctx.fillRect(0, roadY - 10, W, 2);
    }

    drawRoad(ctx, m) {
      const W = this.width;
      const H = this.height;
      const roadY = m.roadY;

      ctx.fillStyle = '#333B48';
      ctx.fillRect(0, roadY, W, H - roadY);

      ctx.fillStyle = '#1C2331';
      ctx.fillRect(0, roadY, W, 2.5);

      // Dashed road lane markings
      ctx.fillStyle = '#F2EFE9';
      const dashY = roadY + (H - roadY) * 0.52;
      for (let x = 14; x < W; x += 56) {
        ctx.fillRect(x, dashY, 30, 4);
      }

      // Yellow-black speedbump (과속방지턱) ahead of truck
      const bumpX = Math.min(W - 58, m.cabX + m.cabW + 26);
      if (bumpX < W - 20) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(bumpX + 18, roadY + 2, 22, 7, 0, Math.PI, 0);
        ctx.closePath();
        ctx.fillStyle = '#F4B800';
        ctx.fill();
        ctx.strokeStyle = '#1C2331';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Diagonal black stripes
        ctx.fillStyle = '#1C2331';
        ctx.fillRect(bumpX + 6, roadY - 4, 6, 6);
        ctx.fillRect(bumpX + 20, roadY - 4, 6, 6);
        ctx.restore();
      }
    }

    drawTruckBed(ctx, m, stage) {
      const { bedX, bedY, bedW, bedH, cellSize } = m;

      // Wooden cargo bed backing
      ctx.fillStyle = '#FBF7EE';
      roundRectPath(ctx, bedX - 4, bedY - 4, bedW + 8, bedH + 8, 6);
      ctx.fill();

      // Subtle cargo grid cells
      for (let r = 0; r < stage.rows; r++) {
        for (let c = 0; c < stage.cols; c++) {
          const cx = bedX + c * cellSize;
          const cy = bedY + r * cellSize;
          ctx.fillStyle = (r + c) % 2 === 0 ? '#F4EEE0' : '#EFE7D6';
          ctx.fillRect(cx, cy, cellSize, cellSize);
          ctx.strokeStyle = 'rgba(28, 35, 49, 0.16)';
          ctx.lineWidth = 1;
          ctx.strokeRect(cx + 0.5, cy + 0.5, cellSize - 1, cellSize - 1);
        }
      }

      // Center CoG reference vertical guide inside bed
      const centerX = bedX + bedW / 2;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(25, 93, 168, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(centerX, bedY);
      ctx.lineTo(centerX, bedY + bedH);
      ctx.stroke();
      ctx.restore();

      // Floor plank strip at bottom of bed
      ctx.fillStyle = '#9E6E3B';
      ctx.fillRect(bedX - 4, bedY + bedH, bedW + 10, 7);
    }

    drawTruckBedFrame(ctx, m) {
      const { bedX, bedY, bedW, bedH } = m;

      // Steel protective ladder bar against cab (적재함 앞 보호대)
      ctx.fillStyle = '#195DA8';
      ctx.strokeStyle = '#1C2331';
      ctx.lineWidth = 2.5;
      ctx.fillRect(bedX + bedW + 1, bedY - 8, 7, bedH + 15);
      ctx.strokeRect(bedX + bedW + 1, bedY - 8, 7, bedH + 15);

      // Rear tailgate bar (적재함 뒤 문짝)
      ctx.fillStyle = '#195DA8';
      ctx.fillRect(bedX - 8, bedY + bedH * 0.52, 7, bedH * 0.48 + 7);
      ctx.strokeRect(bedX - 8, bedY + bedH * 0.52, 7, bedH * 0.48 + 7);

      // Dashed upper safety line
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#195DA8';
      ctx.lineWidth = 2;
      ctx.strokeRect(bedX, bedY, bedW, bedH);
      ctx.restore();
    }

    drawTruckCab(ctx, m, evalResult, anim) {
      const { cabX, cabW, cabH, bedY, bedH } = m;
      const cabBottom = bedY + bedH + 7;
      const cabTop = cabBottom - cabH;

      ctx.save();
      // Main blue 1-ton cab silhouette (classic Korean Yongdal cab shape)
      ctx.beginPath();
      ctx.moveTo(cabX, cabBottom);
      ctx.lineTo(cabX, cabTop + 10);
      ctx.quadraticCurveTo(cabX, cabTop, cabX + 10, cabTop);
      ctx.lineTo(cabX + cabW * 0.62, cabTop);
      ctx.quadraticCurveTo(cabX + cabW * 0.76, cabTop, cabX + cabW * 0.84, cabTop + cabH * 0.34);
      ctx.lineTo(cabX + cabW - 6, cabTop + cabH * 0.52);
      ctx.quadraticCurveTo(cabX + cabW, cabTop + cabH * 0.56, cabX + cabW, cabTop + cabH * 0.66);
      ctx.lineTo(cabX + cabW, cabBottom);
      ctx.closePath();

      const grad = ctx.createLinearGradient(cabX, cabTop, cabX, cabBottom);
      grad.addColorStop(0, '#2B74C8');
      grad.addColorStop(1, '#154C8C');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#1C2331';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Windshield window
      ctx.beginPath();
      ctx.moveTo(cabX + cabW * 0.18, cabTop + 12);
      ctx.lineTo(cabX + cabW * 0.58, cabTop + 12);
      ctx.lineTo(cabX + cabW * 0.76, cabTop + cabH * 0.44);
      ctx.lineTo(cabX + cabW * 0.18, cabTop + cabH * 0.44);
      ctx.closePath();
      ctx.fillStyle = '#D5EEFF';
      ctx.fill();
      ctx.strokeStyle = '#1C2331';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Driver face inside window!
      const dx = cabX + cabW * 0.42;
      const dy = cabTop + cabH * 0.31;
      const driverR = Math.max(9, Math.min(13, cabW * 0.1));
      ctx.fillStyle = '#F7C99B';
      ctx.beginPath();
      ctx.arc(dx, dy, driverR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1C2331';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Driver cap
      ctx.fillStyle = '#1C2331';
      ctx.beginPath();
      ctx.arc(dx, dy - 2, driverR, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(dx, dy - 4, driverR + 4, 3);

      // Driver expression (sweat drop when risky, happy when ready!)
      const isDanger = evalResult && !evalResult.empty && (!evalResult.cogPass || evalResult.crushedUids.length > 0 || evalResult.floatingUids.length > 0);
      ctx.fillStyle = '#1C2331';
      ctx.beginPath();
      ctx.arc(dx + 3, dy + 1, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      if (isDanger || (anim && !anim.pass)) {
        // Worried O mouth + sweat drop
        ctx.arc(dx + 3, dy + 6, 2.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(dx - 5, dy - 1, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Confident smile
        ctx.arc(dx + 3, dy + 4, 3.2, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }

      // Door handle & trim line
      ctx.fillStyle = '#1C2331';
      ctx.fillRect(cabX + 12, cabTop + cabH * 0.56, 12, 4);

      // Door badge: "용달 1톤"
      ctx.fillStyle = '#FFFFFF';
      roundRectPath(ctx, cabX + 10, cabTop + cabH * 0.66, cabW * 0.52, 20, 4);
      ctx.fill();
      ctx.strokeStyle = '#1C2331';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#195DA8';
      ctx.font = `900 ${Math.max(9, Math.min(11, cabW * 0.09))}px "Noto Sans CJK KR", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('용달 1톤', cabX + 10 + cabW * 0.26, cabTop + cabH * 0.66 + 10.5);

      // Headlight
      ctx.fillStyle = '#FDE047';
      roundRectPath(ctx, cabX + cabW - 10, cabTop + cabH * 0.64, 10, 14, 3);
      ctx.fill();
      ctx.strokeStyle = '#1C2331';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Yellow Korean commercial license plate
      ctx.fillStyle = '#F4B800';
      roundRectPath(ctx, cabX + cabW - 22, cabBottom - 13, 22, 10, 2);
      ctx.fill();
      ctx.strokeStyle = '#1C2331';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.restore();
    }

    drawChassis(ctx, m) {
      const { bedX, bedY, bedH, bedW, cabW } = m;
      const y = bedY + bedH + 7;
      const totalW = bedW + cabW + 10;

      // Steel blue side skirt under bed
      ctx.fillStyle = '#164E8E';
      ctx.strokeStyle = '#1C2331';
      ctx.lineWidth = 2.5;
      roundRectPath(ctx, bedX - 8, y, bedW + 16, 16, 4);
      ctx.fill();
      ctx.stroke();

      // Dark undercarriage frame beam
      ctx.fillStyle = '#252E3D';
      ctx.fillRect(bedX + 6, y + 14, totalW - 22, 9);
      ctx.strokeRect(bedX + 6, y + 14, totalW - 22, 9);

      // Rear reflector strip
      ctx.fillStyle = '#E03E36';
      ctx.fillRect(bedX - 8, y + 4, 8, 8);
      ctx.fillStyle = '#F4B800';
      ctx.fillRect(bedX + 2, y + 4, 12, 8);
    }

    drawWheels(ctx, m, offsetX, wheelAngle, squashY) {
      const { bedX, bedW, cabX, cabW, roadY } = m;
      const wheelR = Math.max(17, Math.min(24, m.chassisH * 0.72));
      const rearX = bedX + bedW * 0.25 + offsetX;
      const frontX = cabX + cabW * 0.56 + offsetX;
      const wy = roadY - wheelR + 2 + Math.max(0, squashY);

      const drawOneWheel = (cx) => {
        ctx.save();
        ctx.translate(cx, wy);
        ctx.rotate(wheelAngle);

        // Tire
        ctx.fillStyle = '#1F2633';
        ctx.beginPath();
        ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0F131A';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Rim
        ctx.fillStyle = '#CFD7E3';
        ctx.beginPath();
        ctx.arc(0, 0, wheelR * 0.52, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1C2331';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Lug spokes (visible spin!)
        ctx.strokeStyle = '#4B5563';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const ang = (i * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 3, Math.sin(ang) * 3);
          ctx.lineTo(Math.cos(ang) * wheelR * 0.44, Math.sin(ang) * wheelR * 0.44);
          ctx.stroke();
        }

        // Hub cap
        ctx.fillStyle = '#195DA8';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      };

      drawOneWheel(rearX);
      drawOneWheel(frontX);
    }

    drawPieceOnBed(ctx, m, piece, flags) {
      const item = global.MovingData.ITEMS[piece.key];
      const rel = global.MovingPhysics.rotateCells(item.cells, piece.rot || 0);
      const { cellSize, bedX, bedY } = m;

      ctx.save();
      if (flags.animFail && (flags.isWarn || flags.isCrushed || flags.isFloating)) {
        const jx = (Math.random() - 0.5) * 6;
        const jy = (Math.random() - 0.5) * 6;
        ctx.translate(jx, jy);
      }

      const ox = bedX + piece.x * cellSize;
      const oy = bedY + piece.y * cellSize;
      drawIllustratedPiece(ctx, item, rel, ox, oy, cellSize, {
        selected: flags.isSelected,
        warn: flags.isWarn,
        crushed: flags.isCrushed,
        floating: flags.isFloating,
        alpha: 1
      });
      ctx.restore();
    }

    drawGhostPreview(ctx, m, preview) {
      const item = global.MovingData.ITEMS[preview.key];
      const rel = global.MovingPhysics.rotateCells(item.cells, preview.rot || 0);
      const { cellSize, bedX, bedY } = m;
      const ox = bedX + preview.x * cellSize;
      const oy = bedY + preview.y * cellSize;

      ctx.save();
      drawIllustratedPiece(ctx, item, rel, ox, oy, cellSize, {
        alpha: 0.58,
        ghostValid: preview.valid,
        ghostInvalid: !preview.valid
      });
      ctx.restore();
    }

    drawKeyboardCursor(ctx, m, cursor) {
      const item = global.MovingData.ITEMS[cursor.key];
      if (!item) return;
      const rel = global.MovingPhysics.rotateCells(item.cells, cursor.rot || 0);
      const { cellSize, bedX, bedY } = m;
      const ox = bedX + cursor.x * cellSize;
      const oy = bedY + cursor.y * cellSize;

      ctx.save();
      drawIllustratedPiece(ctx, item, rel, ox, oy, cellSize, {
        alpha: 0.65,
        ghostValid: cursor.valid,
        ghostInvalid: !cursor.valid
      });
      ctx.restore();
    }
  }

  // Shared detailed furniture piece renderer (used on truck bed, drag ghost, and dock mini preview!)
  function drawIllustratedPiece(ctx, item, relCells, ox, oy, cellSize, opts = {}) {
    const alpha = opts.alpha !== undefined ? opts.alpha : 1;
    const pad = Math.max(1.5, cellSize * 0.045);

    ctx.save();
    ctx.globalAlpha = alpha;

    // Bounding box in local coordinates
    const maxX = Math.max(...relCells.map((c) => c[0]));
    const maxY = Math.max(...relCells.map((c) => c[1]));
    const bw = (maxX + 1) * cellSize;
    const bh = (maxY + 1) * cellSize;

    const cellSet = new Set(relCells.map(([x, y]) => x + ',' + y));

    // Fill each cell of polyomino cleanly
    for (const [dx, dy] of relCells) {
      const cx = ox + dx * cellSize;
      const cy = oy + dy * cellSize;

      ctx.fillStyle = opts.ghostInvalid
        ? '#F87171'
        : opts.ghostValid
          ? '#6EE7B7'
          : item.color;
      ctx.fillRect(cx + pad, cy + pad, cellSize - pad * 2, cellSize - pad * 2);

      // Connect adjacent cells seamlessly (fill seams between internal cells)
      if (cellSet.has((dx + 1) + ',' + dy)) {
        ctx.fillRect(cx + cellSize - pad - 1, cy + pad, pad * 2 + 2, cellSize - pad * 2);
      }
      if (cellSet.has(dx + ',' + (dy + 1))) {
        ctx.fillRect(cx + pad, cy + cellSize - pad - 1, cellSize - pad * 2, pad * 2 + 2);
      }
    }

    // Custom artwork details clipped to piece cells
    if (!opts.ghostInvalid && !opts.ghostValid && cellSize >= 18) {
      ctx.save();
      ctx.beginPath();
      for (const [dx, dy] of relCells) {
        ctx.rect(ox + dx * cellSize + pad, oy + dy * cellSize + pad, cellSize - pad * 2, cellSize - pad * 2);
      }
      ctx.clip();

      drawPieceTexture(ctx, item, ox, oy, bw, bh, cellSize, relCells);
      ctx.restore();
    }

    // Crisp outer silhouette border along exposed edges
    ctx.strokeStyle = opts.ghostInvalid
      ? '#B91C1C'
      : opts.ghostValid
        ? '#047857'
        : opts.crushed || opts.floating
          ? '#DC2626'
          : opts.selected
            ? '#195DA8'
            : item.border;
    ctx.lineWidth = opts.selected || opts.crushed || opts.floating ? 3 : Math.max(1.8, cellSize * 0.055);

    ctx.beginPath();
    for (const [dx, dy] of relCells) {
      const x1 = ox + dx * cellSize + pad;
      const y1 = oy + dy * cellSize + pad;
      const x2 = ox + (dx + 1) * cellSize - pad;
      const y2 = oy + (dy + 1) * cellSize - pad;

      if (!cellSet.has(dx + ',' + (dy - 1))) { ctx.moveTo(x1, y1); ctx.lineTo(x2, y1); }
      if (!cellSet.has(dx + ',' + (dy + 1))) { ctx.moveTo(x1, y2); ctx.lineTo(x2, y2); }
      if (!cellSet.has((dx - 1) + ',' + dy)) { ctx.moveTo(x1, y1); ctx.lineTo(x1, y2); }
      if (!cellSet.has((dx + 1) + ',' + dy)) { ctx.moveTo(x2, y1); ctx.lineTo(x2, y2); }
    }
    ctx.stroke();

    // Label & weight badge on truck bed (only when cellSize is large enough)
    if (cellSize >= 24 && !opts.mini) {
      // Find best cell near center for label
      const midCell = relCells[Math.floor(relCells.length / 2)];
      const lx = ox + (midCell[0] + 0.5) * cellSize;
      const ly = oy + (midCell[1] + 0.5) * cellSize;

      // Label pill
      const fontSize = Math.max(9.5, Math.min(12, cellSize * 0.27));
      ctx.font = `900 ${fontSize}px "Noto Sans CJK KR", sans-serif`;
      const text = item.shortName;
      const tw = ctx.measureText(text).width + 8;
      const th = fontSize + 5;

      ctx.fillStyle = item.fragile ? 'rgba(220, 38, 38, 0.92)' : 'rgba(28, 35, 49, 0.82)';
      roundRectPath(ctx, lx - tw / 2, ly - th / 2, tw, th, 4);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, lx, ly + 0.5);

      // Fragile or Warning badge in corner of first cell
      const fc = relCells[0];
      const bx = ox + fc[0] * cellSize + 5;
      const by = oy + fc[1] * cellSize + 5;

      if (opts.crushed) {
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(bx, by, 18, 16);
        ctx.fillStyle = '#FFF';
        ctx.font = '900 11px sans-serif';
        ctx.fillText('💥', bx + 9, by + 9);
      } else if (opts.floating) {
        ctx.fillStyle = '#D97706';
        ctx.fillRect(bx, by, 18, 16);
        ctx.fillStyle = '#FFF';
        ctx.font = '900 11px sans-serif';
        ctx.fillText('⚠', bx + 9, by + 9);
      } else if (item.fragile) {
        ctx.fillStyle = '#FEE2E2';
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 1.2;
        roundRectPath(ctx, bx, by, 16, 14, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#DC2626';
        ctx.font = '900 9px sans-serif';
        ctx.fillText('유리', bx + 8, by + 7.5);
      }
    }

    ctx.restore();
  }

  function drawPieceTexture(ctx, item, ox, oy, bw, bh, cs) {
    const s = item.style;
    if (s === 'bed') {
      // Quilted mattress stitching + navy edge band
      ctx.fillStyle = item.accent;
      ctx.fillRect(ox, oy + bh - cs * 0.25, bw, cs * 0.25);
      ctx.strokeStyle = 'rgba(43, 91, 132, 0.25)';
      ctx.lineWidth = 1.4;
      for (let x = ox + 10; x < ox + bw; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x, oy + 4);
        ctx.lineTo(x + 8, oy + bh - 8);
        ctx.stroke();
      }
    } else if (s === 'fridge') {
      // Two-door split + silver handles + cute fridge magnet
      const splitY = oy + bh * 0.38;
      ctx.strokeStyle = item.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox + 4, splitY);
      ctx.lineTo(ox + bw - 4, splitY);
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.fillRect(ox + bw - 10, splitY - 14, 4, 10);
      ctx.fillRect(ox + bw - 10, splitY + 6, 4, 16);
      // Little yellow sticky note on fridge
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(ox + 9, oy + 9, 9, 9);
    } else if (s === 'washer') {
      // Top control bar + round glass front-load drum
      ctx.fillStyle = item.accent;
      ctx.fillRect(ox + 2, oy + 2, bw - 4, cs * 0.34);
      const cx = ox + bw / 2;
      const cy = oy + bh * 0.6;
      const r = Math.min(bw, bh) * 0.27;
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#60A5FA';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.45, Math.PI * 1.1, Math.PI * 1.65);
      ctx.stroke();
    } else if (s === 'ramen') {
      // Kraft box with red packing tape & stripe
      ctx.fillStyle = '#C93B2B';
      ctx.fillRect(ox + 2, oy + bh * 0.68, bw - 4, bh * 0.22);
      ctx.fillStyle = 'rgba(244, 184, 0, 0.75)';
      ctx.fillRect(ox + bw * 0.43, oy + 2, bw * 0.14, bh - 4);
    } else if (s === 'monitor') {
      // Sleek screen bezel + red fragile diagonal tape
      ctx.fillStyle = '#111827';
      ctx.fillRect(ox + 6, oy + 6, bw - 12, bh - 12);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox + 10, oy + bh - 10);
      ctx.lineTo(ox + 22, oy + 10);
      ctx.stroke();
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(ox + 3, oy + 3, bw - 6, bh - 6);
    } else if (s === 'fan') {
      // Circular fan head cage + neck
      const cx = ox + bw / 2;
      const cy = oy + (bh > bw ? bh * 0.32 : bh * 0.5);
      const r = Math.min(bw, bh) * 0.34;
      ctx.strokeStyle = item.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - r, cy);
      ctx.lineTo(cx + r, cy);
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx, cy + r);
      ctx.stroke();
    } else if (s === 'water') {
      // 6-pack blue bottle caps
      ctx.fillStyle = '#1570B8';
      const cols = Math.max(2, Math.floor(bw / 16));
      for (let i = 0; i < cols; i++) {
        ctx.beginPath();
        ctx.arc(ox + (i + 0.5) * (bw / cols), oy + bh * 0.34, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(ox + 4, oy + bh * 0.52, bw - 8, 5);
    } else if (s === 'mirror') {
      // Glass shine diagonal bars + fragile red corner
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ox + 4, oy + bh * 0.3);
      ctx.lineTo(ox + bw - 4, oy + bh * 0.15);
      ctx.moveTo(ox + 4, oy + bh * 0.65);
      ctx.lineTo(ox + bw - 4, oy + bh * 0.5);
      ctx.stroke();
    } else if (s === 'microwave') {
      ctx.fillStyle = '#1F2937';
      ctx.fillRect(ox + 6, oy + 6, bw * 0.62, bh - 12);
      ctx.fillStyle = '#9CA3AF';
      ctx.fillRect(ox + bw * 0.74, oy + 7, bw * 0.18, bh - 14);
    } else if (s === 'wardrobe' || s === 'bookshelf' || s === 'wood') {
      // Wood grain planks & cabinet line
      ctx.strokeStyle = 'rgba(92, 56, 24, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ox + bw / 2, oy + 4);
      ctx.lineTo(ox + bw / 2, oy + bh - 4);
      ctx.stroke();
      for (let y = oy + 12; y < oy + bh; y += 14) {
        ctx.beginPath();
        ctx.moveTo(ox + 5, y);
        ctx.lineTo(ox + bw - 5, y);
        ctx.stroke();
      }
    } else {
      // Subtle diagonal stripe for soft/box items
      ctx.strokeStyle = 'rgba(28, 35, 49, 0.12)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox + 4, oy + bh - 4);
      ctx.lineTo(ox + bw - 4, oy + 4);
      ctx.stroke();
    }
  }

  global.TruckRenderer = TruckRenderer;
  global.drawIllustratedPiece = drawIllustratedPiece;
})(window);
