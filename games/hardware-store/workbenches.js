// workbenches.js — 4 interactive tactile precision repair mini-games on a 800x460 logical canvas
(() => {
  const LOGICAL_W = 800;
  const LOGICAL_H = 460;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  // Particle helper for sparks, water droplets, stamps
  class ParticlePool {
    constructor() {
      this.items = [];
    }
    emit(x, y, vx, vy, color, size, life, gravity = 320) {
      this.items.push({ x, y, vx, vy, color, size, life, maxLife: life, gravity });
    }
    burstSparks(x, y, count = 12, color = '#F6C65B') {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 190;
        this.emit(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd - 40, color, 2.2 + Math.random() * 2.4, 0.28 + Math.random() * 0.25, 420);
      }
    }
    update(dt) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const p = this.items[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.items.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
    draw(ctx) {
      for (const p of this.items) {
        const alpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // =========================================================================
  // 1. KEY CUTTING BENCH (열쇠 톱니 홈 깎기)
  // =========================================================================
  class KeyBench {
    constructor(spec, callbacks) {
      this.pins = spec.pins || 4;
      this.callbacks = callbacks;
      this.target = [];
      for (let i = 0; i < this.pins; i++) {
        // Depths 1..4 so every tooth requires intentional shaping; avoid all identical
        this.target.push(1 + Math.floor(Math.random() * 4));
      }
      if (this.target.every((v) => v === this.target[0])) {
        this.target[Math.floor(this.pins / 2)] = (this.target[0] % 4) + 1;
      }
      this.current = new Array(this.pins).fill(0);
      this.selected = 0;
      this.mistakes = 0;
      this.badPins = new Set();
      this.flashTimer = 0;
      this.cutterX = 0;
      this.cutterSpin = 0;
      this.completed = false;
      this.completeAnim = 0;
      this.dragPin = -1;
      this.dragMoved = false;
      this.dragStartY = 0;
      this.particles = new ParticlePool();

      // Layout geometry
      this.bladeX = 240;
      this.bladeW = 470;
      this.slotW = this.bladeW / this.pins;
      this.origTopY = 58;
      this.blankTopY = 232;
      this.maxCutDepth = 56; // 4 steps -> 14px per step
      this.testBtn = { x: 562, y: 394, w: 204, h: 48 };
      this.resetBtn = { x: 34, y: 394, w: 146, h: 48 };
      this.cutterX = this.getSlotCenterX(0);
    }

    getSlotCenterX(i) {
      return this.bladeX + this.slotW * (i + 0.5);
    }

    setDepth(index, depth) {
      if (this.completed) return;
      const d = clamp(Math.round(depth), 0, 4);
      if (this.current[index] !== d) {
        this.current[index] = d;
        this.badPins.delete(index);
        this.selected = index;
        window.HWSound.playKeyCut(d);
        this.particles.burstSparks(
          this.getSlotCenterX(index),
          this.blankTopY + 78 - d * 11,
          10,
          '#F7CA5C'
        );
      }
    }

    stepDepth(index, delta) {
      if (this.completed) return;
      this.selected = index;
      const next = (this.current[index] + delta + 5) % 5;
      this.setDepth(index, next);
    }

    verifyKey() {
      if (this.completed) return;
      this.badPins.clear();
      for (let i = 0; i < this.pins; i++) {
        if (this.current[i] !== this.target[i]) {
          this.badPins.add(i);
        }
      }
      if (this.badPins.size === 0) {
        this.completed = true;
        this.completeAnim = 0.01;
        window.HWSound.playKeyUnlock();
        this.particles.burstSparks(460, 270, 26, '#4ADE80');
        this.callbacks.onFeedback('열쇠 홈 완벽 일치! 실린더 회전 통과', 'ok');
      } else {
        this.mistakes += 1;
        this.flashTimer = 0.45;
        const badNums = Array.from(this.badPins).map((i) => `${i + 1}번`).join(', ');
        window.HWSound.playError();
        this.callbacks.onFeedback(`${badNums} 톱니 깊이가 원본과 다릅니다!`, 'err');
      }
    }

    onPointerDown(x, y) {
      if (this.completed) return;
      // Check Test button
      const b = this.testBtn;
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        this.verifyKey();
        return;
      }
      // Check Reset button
      const r = this.resetBtn;
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        this.current.fill(0);
        this.badPins.clear();
        window.HWSound.playClick();
        this.callbacks.onFeedback('새 열쇠 블랭크로 교체했습니다.', 'info');
        return;
      }
      // Check tooth columns (generous hit area across blank key & indicators)
      if (x >= this.bladeX - 10 && x <= this.bladeX + this.bladeW + 10 && y >= 186 && y <= 382) {
        const idx = clamp(Math.floor((x - this.bladeX) / this.slotW), 0, this.pins - 1);
        this.selected = idx;
        this.dragPin = idx;
        this.dragStartY = y;
        this.dragMoved = false;
      }
    }

    onPointerMove(x, y) {
      if (this.dragPin < 0 || this.completed) return;
      if (Math.abs(y - this.dragStartY) > 10) {
        this.dragMoved = true;
      }
      if (this.dragMoved) {
        // Map vertical position on blank blade (higher y = deeper cut from bottom, wait: cut goes UP from bottom edge or DOWN from top edge! Let's make cuts go UP from bottom edge like real cylinder key, OR DOWN from top edge. Going DOWN from top edge is super intuitive: lower y = deeper!)
        const topEdge = this.blankTopY + 14;
        const rel = clamp((y - topEdge) / 68, 0, 1);
        const depth = Math.round(rel * 4);
        this.setDepth(this.dragPin, depth);
      }
    }

    onPointerUp() {
      if (this.dragPin >= 0 && !this.dragMoved && !this.completed) {
        this.stepDepth(this.dragPin, 1);
      }
      this.dragPin = -1;
      this.dragMoved = false;
    }

    onKeyDown(key) {
      if (this.completed) return false;
      if (key >= '1' && key <= String(this.pins)) {
        this.selected = Number(key) - 1;
        window.HWSound.playClick();
        return true;
      }
      if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
        this.selected = (this.selected - 1 + this.pins) % this.pins;
        window.HWSound.playClick();
        return true;
      }
      if (key === 'ArrowRight' || key === 'd' || key === 'D') {
        this.selected = (this.selected + 1) % this.pins;
        window.HWSound.playClick();
        return true;
      }
      if (key === 'ArrowDown' || key === 's' || key === 'S' || key === ' ') {
        this.stepDepth(this.selected, 1);
        return true;
      }
      if (key === 'ArrowUp' || key === 'w' || key === 'W') {
        this.setDepth(this.selected, this.current[this.selected] - 1);
        return true;
      }
      if (key === 'Enter') {
        this.verifyKey();
        return true;
      }
      return false;
    }

    onKeyUp() {}

    update(dt) {
      const targetX = this.getSlotCenterX(this.selected);
      this.cutterX += (targetX - this.cutterX) * Math.min(1, dt * 16);
      this.cutterSpin += dt * 14;
      if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
      this.particles.update(dt);

      if (this.completed && this.completeAnim > 0) {
        this.completeAnim += dt;
        if (this.completeAnim >= 0.32) {
          this.completeAnim = -1;
          this.callbacks.onComplete({
            type: 'key',
            mistakes: this.mistakes,
            perfect: this.mistakes === 0
          });
        }
      }
    }

    drawKeyShape(ctx, topY, depths, isOriginal) {
      const bowCx = 132;
      const bowCy = topY + 48;
      const bx = this.bladeX;
      const bw = this.bladeW;
      const bh = 86;

      // Key bow (head)
      ctx.save();
      const grad = ctx.createLinearGradient(bowCx - 56, topY, bowCx + 56, topY + bh);
      if (isOriginal) {
        grad.addColorStop(0, '#F3CA62');
        grad.addColorStop(0.5, '#D99B26');
        grad.addColorStop(1, '#A46E12');
      } else {
        grad.addColorStop(0, '#E2E8F0');
        grad.addColorStop(0.5, '#B6C2CE');
        grad.addColorStop(1, '#7D8B99');
      }
      ctx.fillStyle = grad;
      ctx.strokeStyle = isOriginal ? '#7A500B' : '#475569';
      ctx.lineWidth = 3;

      // Bow circle + shoulder
      ctx.beginPath();
      ctx.arc(bowCx, bowCy, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Key hole inside bow
      ctx.fillStyle = '#1E2730';
      roundRect(ctx, bowCx - 24, bowCy - 18, 18, 36, 8);
      ctx.fill();
      ctx.stroke();

      // Blade polygon with top-edge bitting cuts (depth 0..4 cuts DOWNWARD from topY)
      const bladeGrad = ctx.createLinearGradient(0, topY, 0, topY + bh);
      if (isOriginal) {
        bladeGrad.addColorStop(0, '#F7D77C');
        bladeGrad.addColorStop(0.55, '#D99B26');
        bladeGrad.addColorStop(1, '#9E6810');
      } else {
        bladeGrad.addColorStop(0, '#F1F5F9');
        bladeGrad.addColorStop(0.55, '#BCC7D3');
        bladeGrad.addColorStop(1, '#7D8B99');
      }

      ctx.beginPath();
      ctx.moveTo(bowCx + 42, topY + 6);
      ctx.lineTo(bx, topY + 6);
      for (let i = 0; i < this.pins; i++) {
        const sx = bx + i * this.slotW;
        const cutPx = depths[i] * 13;
        const pad = Math.min(14, this.slotW * 0.16);
        ctx.lineTo(sx + pad, topY + 6 + cutPx);
        ctx.lineTo(sx + this.slotW - pad, topY + 6 + cutPx);
        ctx.lineTo(sx + this.slotW, topY + 6);
      }
      ctx.lineTo(bx + bw + 26, topY + 6);
      ctx.lineTo(bx + bw + 42, topY + 26);
      ctx.lineTo(bx + bw + 42, topY + bh - 12);
      ctx.lineTo(bx + bw + 24, topY + bh);
      ctx.lineTo(bowCx + 42, topY + bh);
      ctx.closePath();

      ctx.fillStyle = bladeGrad;
      ctx.fill();
      ctx.stroke();

      // Longitudinal milled groove along lower blade
      ctx.fillStyle = isOriginal ? 'rgba(112, 70, 8, 0.35)' : 'rgba(51, 65, 85, 0.35)';
      roundRect(ctx, bx - 20, topY + bh - 24, bw + 42, 10, 4);
      ctx.fill();
      ctx.restore();
    }

    draw(ctx) {
      // Background steel machine bed
      ctx.fillStyle = '#1B242D';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle ruler grid lines behind slots
      for (let i = 0; i <= this.pins; i++) {
        const lx = this.bladeX + i * this.slotW;
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lx, 42);
        ctx.lineTo(lx, 376);
        ctx.stroke();
      }

      // Active column highlight
      const selX = this.bladeX + this.selected * this.slotW;
      ctx.fillStyle = 'rgba(217, 155, 38, 0.10)';
      ctx.fillRect(selX, 42, this.slotW, 336);
      ctx.strokeStyle = 'rgba(217, 155, 38, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(selX + 1, 42, this.slotW - 2, 336);

      // Section labels
      ctx.font = '700 14px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillStyle = '#EAB308';
      ctx.fillText('고객 원본 열쇠 (목표 홈)', 32, 34);
      ctx.fillStyle = '#94A3B8';
      ctx.fillText('복사 열쇠 가공대 (클릭·드래그로 홈 깊이 조절)', 32, 214);

      // Depth guide horizontal ticks on blank key
      for (let d = 1; d <= 4; d++) {
        const gy = this.blankTopY + 6 + d * 13;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(this.bladeX, gy);
        ctx.lineTo(this.bladeX + this.bladeW, gy);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Draw keys
      this.drawKeyShape(ctx, this.origTopY, this.target, true);
      this.drawKeyShape(ctx, this.blankTopY, this.current, false);

      // Draw per-slot depth badges between the two keys & on blank key
      let allMatched = true;
      for (let i = 0; i < this.pins; i++) {
        const cx = this.getSlotCenterX(i);
        const matched = this.current[i] === this.target[i];
        if (!matched) allMatched = false;
        const isBad = this.badPins.has(i);

        // Original target depth number
        ctx.font = '700 13px "Pretendard", "Noto Sans KR", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FDE68A';
        ctx.fillText(`${i + 1}번 · 깊이 ${this.target[i]}`, cx, this.origTopY + 108);

        // Current depth badge below blank key
        const pillY = this.blankTopY + 102;
        roundRect(ctx, cx - 34, pillY, 68, 28, 6);
        if (isBad) {
          ctx.fillStyle = 'rgba(201, 59, 43, 0.9)';
        } else if (matched) {
          ctx.fillStyle = 'rgba(34, 139, 78, 0.9)';
        } else {
          ctx.fillStyle = '#2A3644';
        }
        ctx.fill();
        ctx.strokeStyle = this.selected === i ? '#EAB308' : 'rgba(255,255,255,0.12)';
        ctx.lineWidth = this.selected === i ? 2 : 1;
        ctx.stroke();

        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(matched ? `깊이 ${this.current[i]} ✓` : `깊이 ${this.current[i]}`, cx, pillY + 19);
      }

      // Animated rotary cutter wheel hovering over active blank slot
      const wheelY = this.blankTopY + 6 + this.current[this.selected] * 13 - 10;
      ctx.save();
      ctx.translate(this.cutterX, wheelY);
      ctx.rotate(this.cutterSpin);
      ctx.fillStyle = '#64748B';
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let t = 0; t < 8; t++) {
        const a = (t * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
        ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.stroke();
      }
      ctx.restore();

      // Vise clamp overlay on blank key bow
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2;
      roundRect(ctx, 184, this.blankTopY + 56, 38, 44, 5);
      ctx.fill();
      ctx.stroke();

      // Bottom control bar inside canvas
      // Reset blank button
      const r = this.resetBtn;
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fillStyle = '#273442';
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = '700 15px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText('새 블랭크 교체', r.x + r.w / 2, r.y + 30);

      // Middle instruction readout
      ctx.fillStyle = allMatched ? '#4ADE80' : '#94A3B8';
      ctx.font = '600 14px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillText(
        allMatched ? '모든 홈이 일치합니다! 열쇠 검수를 누르세요' : '톱니를 탭·드래그하거나 [↑/↓]로 원본 깊이에 맞추세요',
        370,
        423
      );

      // Verify / Test Key button
      const b = this.testBtn;
      roundRect(ctx, b.x, b.y, b.w, b.h, 10);
      ctx.fillStyle = allMatched ? '#228B4E' : '#D99B26';
      ctx.fill();
      ctx.strokeStyle = allMatched ? '#86EFAC' : '#FDE68A';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = allMatched ? '#FFFFFF' : '#182028';
      ctx.font = '800 16px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillText('열쇠 검수 [Enter]', b.x + b.w / 2, b.y + 30);

      // Completion cylinder badge overlay
      if (this.completed) {
        ctx.fillStyle = 'rgba(22, 163, 74, 0.18)';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }
      if (this.flashTimer > 0) {
        ctx.fillStyle = `rgba(201, 59, 43, ${this.flashTimer * 0.45})`;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      this.particles.draw(ctx);
      ctx.textAlign = 'left';
    }
  }

  // =========================================================================
  // 2. SCREW TORQUE BENCH (헐거운 나사 토크 맞춰 조이기)
  // =========================================================================
  class ScrewBench {
    constructor(spec, callbacks) {
      this.count = spec.count || 3;
      this.zoneWidth = spec.zoneWidth || 0.2;
      this.speed = spec.speed || 0.65;
      this.callbacks = callbacks;
      this.mistakes = 0;
      this.completed = false;
      this.completeAnim = 0;
      this.holding = false;
      this.torque = 0; // 0..1
      this.tickAccum = 0;
      this.flashTimer = 0;
      this.particles = new ParticlePool();

      this.screws = [];
      const positions = this.getScrewPositions(this.count);
      for (let i = 0; i < this.count; i++) {
        const min = 0.56 + Math.random() * (0.76 - this.zoneWidth - 0.56);
        this.screws.push({
          id: i,
          x: positions[i].x,
          y: positions[i].y,
          angle: Math.random() * Math.PI,
          protrusion: 1, // 1 loose -> 0 flush
          targetMin: min,
          targetMax: min + this.zoneWidth,
          done: false,
          shake: 0
        });
      }
      this.selected = 0;
      this.holdBtn = { x: 540, y: 368, w: 220, h: 58 };
    }

    getScrewPositions(count) {
      if (count === 2) return [{ x: 170, y: 230 }, { x: 350, y: 230 }];
      if (count === 3) return [{ x: 140, y: 170 }, { x: 380, y: 170 }, { x: 260, y: 315 }];
      return [
        { x: 150, y: 155 },
        { x: 370, y: 155 },
        { x: 150, y: 315 },
        { x: 370, y: 315 }
      ];
    }

    selectNextPending() {
      const next = this.screws.findIndex((s) => !s.done);
      if (next >= 0) {
        this.selected = next;
      } else {
        this.completed = true;
        this.completeAnim = 0.01;
      }
    }

    startHold(screwIdx) {
      if (this.completed) return;
      if (screwIdx !== undefined && screwIdx >= 0 && !this.screws[screwIdx].done) {
        this.selected = screwIdx;
      }
      if (this.screws[this.selected].done) {
        this.selectNextPending();
        if (this.completed) return;
      }
      this.holding = true;
      this.tickAccum = 0;
    }

    releaseHold() {
      if (!this.holding || this.completed) return;
      this.holding = false;
      const sc = this.screws[this.selected];
      if (!sc || sc.done) {
        this.torque = 0;
        return;
      }

      if (this.torque >= sc.targetMin && this.torque <= sc.targetMax) {
        sc.done = true;
        sc.protrusion = 0;
        window.HWSound.playScrewSnap();
        this.particles.burstSparks(sc.x, sc.y, 16, '#4ADE80');
        this.callbacks.onFeedback(`${sc.id + 1}번 나사 적정 토크 체결 완료!`, 'ok');
        this.torque = 0;
        this.selectNextPending();
      } else if (this.torque < sc.targetMin) {
        window.HWSound.playClick();
        this.callbacks.onFeedback('토크가 부족합니다! 초록 구간까지 더 조이세요.', 'info');
        this.torque = 0;
        sc.protrusion = 1;
      } else {
        this.triggerStrip(sc);
      }
    }

    triggerStrip(sc) {
      this.holding = false;
      this.torque = 0;
      sc.protrusion = 1;
      sc.shake = 0.35;
      this.mistakes += 1;
      this.flashTimer = 0.4;
      window.HWSound.playScrewStrip();
      this.particles.burstSparks(sc.x, sc.y, 14, '#EF4444');
      this.callbacks.onFeedback('과토크로 나사산이 헛돌았습니다! 초록 구간에서 떼세요.', 'err');
    }

    onPointerDown(x, y) {
      if (this.completed) return;
      // Check hold button
      const hb = this.holdBtn;
      if (x >= hb.x && x <= hb.x + hb.w && y >= hb.y && y <= hb.y + hb.h) {
        this.startHold();
        return;
      }
      // Check clicking directly on any screw
      for (const sc of this.screws) {
        const dist = Math.hypot(x - sc.x, y - sc.y);
        if (dist <= 52 && !sc.done) {
          this.startHold(sc.id);
          return;
        }
      }
      // Also allow holding anywhere on the torque gauge area for mobile convenience
      if (x >= 510) {
        this.startHold();
      }
    }

    onPointerMove() {}

    onPointerUp() {
      this.releaseHold();
    }

    onKeyDown(key, repeat) {
      if (this.completed) return false;
      if (key >= '1' && key <= String(this.count)) {
        const idx = Number(key) - 1;
        if (!this.screws[idx].done) {
          this.selected = idx;
          this.torque = 0;
          window.HWSound.playClick();
        }
        return true;
      }
      if (key === ' ' || key === 'Enter') {
        if (!repeat) this.startHold();
        return true;
      }
      return false;
    }

    onKeyUp(key) {
      if (key === ' ' || key === 'Enter') {
        this.releaseHold();
        return true;
      }
      return false;
    }

    update(dt) {
      if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
      for (const sc of this.screws) {
        if (sc.shake > 0) sc.shake = Math.max(0, sc.shake - dt);
      }

      if (this.holding && !this.completed) {
        const sc = this.screws[this.selected];
        if (sc && !sc.done) {
          this.torque += this.speed * dt;
          sc.angle += dt * (9 + this.torque * 8);
          sc.protrusion = clamp(1 - this.torque / sc.targetMax, 0, 1);
          this.tickAccum += dt;
          if (this.tickAccum >= 0.085) {
            this.tickAccum = 0;
            window.HWSound.playScrewTick(this.torque);
          }
          if (this.torque >= 1.0) {
            this.triggerStrip(sc);
          }
        }
      }

      this.particles.update(dt);

      if (this.completed && this.completeAnim > 0) {
        this.completeAnim += dt;
        if (this.completeAnim >= 0.32) {
          this.completeAnim = -1;
          this.callbacks.onComplete({
            type: 'screw',
            mistakes: this.mistakes,
            perfect: this.mistakes === 0
          });
        }
      }
    }

    draw(ctx) {
      ctx.fillStyle = '#1B242D';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Left workbench wooden plank & heavy steel hinge plate
      roundRect(ctx, 32, 42, 456, 384, 14);
      ctx.fillStyle = '#4A3525';
      ctx.fill();
      ctx.strokeStyle = '#2B1D13';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Subtle wood grain lines
      ctx.strokeStyle = 'rgba(255, 224, 180, 0.06)';
      ctx.lineWidth = 2;
      for (let gy = 68; gy < 410; gy += 28) {
        ctx.beginPath();
        ctx.moveTo(42, gy);
        ctx.lineTo(478, gy);
        ctx.stroke();
      }

      // Steel bracket plate
      const plateGrad = ctx.createLinearGradient(74, 80, 446, 388);
      plateGrad.addColorStop(0, '#6E7D8B');
      plateGrad.addColorStop(0.5, '#536270');
      plateGrad.addColorStop(1, '#3A4652');
      roundRect(ctx, 74, 80, 372, 308, 12);
      ctx.fillStyle = plateGrad;
      ctx.fill();
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.font = '700 14px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillStyle = '#FDE68A';
      ctx.fillText('철제 경첩 브라켓 (나사를 꾹 눌러 조이기)', 52, 28);

      // Draw each screw
      for (const sc of this.screws) {
        const isSel = sc.id === this.selected && !sc.done;
        const jx = sc.shake > 0 ? Math.sin(sc.shake * 70) * 6 : 0;
        const sx = sc.x + jx;
        const sy = sc.y;

        // Selection ring
        if (isSel) {
          ctx.beginPath();
          ctx.arc(sx, sy, 46, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(234, 179, 8, 0.16)';
          ctx.fill();
          ctx.strokeStyle = '#EAB308';
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        // Countersunk hole shadow
        ctx.beginPath();
        ctx.arc(sx, sy + 6 * sc.protrusion, 34, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(12, 18, 24, 0.55)';
        ctx.fill();

        // Exposed threaded shank if loose
        if (sc.protrusion > 0.08) {
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(sx - 10, sy - 6, 20, 14 * sc.protrusion + 6);
        }

        // Screw head (rises slightly when loose)
        const headY = sy - 10 * sc.protrusion;
        ctx.save();
        ctx.translate(sx, headY);
        ctx.rotate(sc.angle);

        const hGrad = ctx.createRadialGradient(-8, -8, 4, 0, 0, 32);
        if (sc.done) {
          hGrad.addColorStop(0, '#D1FAE5');
          hGrad.addColorStop(0.6, '#6EE7B7');
          hGrad.addColorStop(1, '#1E7E4A');
        } else {
          hGrad.addColorStop(0, '#F1F5F9');
          hGrad.addColorStop(0.55, '#94A3B8');
          hGrad.addColorStop(1, '#475569');
        }
        ctx.beginPath();
        ctx.arc(0, 0, 30, 0, Math.PI * 2);
        ctx.fillStyle = hGrad;
        ctx.fill();
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Phillips cross slot
        ctx.fillStyle = '#1E293B';
        roundRect(ctx, -18, -4.5, 36, 9, 2);
        ctx.fill();
        roundRect(ctx, -4.5, -18, 9, 36, 2);
        ctx.fill();
        ctx.restore();

        // Screw label badge below
        ctx.textAlign = 'center';
        ctx.font = '700 13px "Pretendard", "Noto Sans KR", sans-serif';
        ctx.fillStyle = sc.done ? '#4ADE80' : isSel ? '#FDE68A' : '#CBD5E1';
        ctx.fillText(sc.done ? `#${sc.id + 1} 체결 완료 ✓` : `#${sc.id + 1} 헐거움`, sx, sy + 56);
      }

      // Right Panel: Analog Precision Torque Gauge
      roundRect(ctx, 514, 42, 260, 384, 14);
      ctx.fillStyle = '#24303C';
      ctx.fill();
      ctx.strokeStyle = '#3B4C5E';
      ctx.lineWidth = 2;
      ctx.stroke();

      const active = this.screws[this.selected] || this.screws[0];
      const cx = 644;
      const cy = 204;
      const radius = 92;
      const startAng = Math.PI * 0.78;
      const sweepAng = Math.PI * 1.44;

      ctx.textAlign = 'center';
      ctx.font = '800 15px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText('정밀 토크 게이지', cx, 74);

      // Base track
      ctx.beginPath();
      ctx.arc(cx, cy, radius, startAng, startAng + sweepAng);
      ctx.strokeStyle = '#141B22';
      ctx.lineWidth = 22;
      ctx.lineCap = 'butt';
      ctx.stroke();

      // Target green band
      const gStart = startAng + active.targetMin * sweepAng;
      const gEnd = startAng + active.targetMax * sweepAng;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, gStart, gEnd);
      ctx.strokeStyle = '#22C55E';
      ctx.lineWidth = 22;
      ctx.stroke();

      // Danger red band
      ctx.beginPath();
      ctx.arc(cx, cy, radius, gEnd, startAng + sweepAng);
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 22;
      ctx.stroke();

      // Tick marks
      for (let t = 0; t <= 10; t++) {
        const a = startAng + (t / 10) * sweepAng;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (radius - 16), cy + Math.sin(a) * (radius - 16));
        ctx.lineTo(cx + Math.cos(a) * (radius + 13), cy + Math.sin(a) * (radius + 13));
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = t % 5 === 0 ? 2.5 : 1.2;
        ctx.stroke();
      }

      // Live needle
      const needleAng = startAng + clamp(this.torque, 0, 1) * sweepAng;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(needleAng) * (radius - 10), cy + Math.sin(needleAng) * (radius - 10));
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#E2E8F0';
      ctx.fill();
      ctx.restore();

      // Numeric readout
      const inGreen = this.torque >= active.targetMin && this.torque <= active.targetMax;
      ctx.font = '800 26px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillStyle = inGreen ? '#4ADE80' : this.torque > active.targetMax ? '#F87171' : '#F8FAFC';
      ctx.fillText(`${Math.round(this.torque * 100)} N·m`, cx, cy + 56);

      ctx.font = '600 13px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillStyle = inGreen ? '#4ADE80' : '#94A3B8';
      ctx.fillText(
        inGreen ? '지금 손을 떼세요! (적정 토크)' : `목표: ${Math.round(active.targetMin * 100)}~${Math.round(active.targetMax * 100)} N·m`,
        cx,
        cy + 82
      );

      // Hold action button
      const hb = this.holdBtn;
      roundRect(ctx, hb.x, hb.y, hb.w, hb.h, 12);
      ctx.fillStyle = this.holding ? (inGreen ? '#16A34A' : '#EAB308') : '#D99B26';
      ctx.fill();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '800 16px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillStyle = this.holding && inGreen ? '#FFFFFF' : '#182028';
      ctx.fillText(this.holding ? '조이는 중… (떼면 체결)' : '꾹 눌러 조이기 [Space]', hb.x + hb.w / 2, hb.y + 35);

      if (this.flashTimer > 0) {
        ctx.fillStyle = `rgba(201, 59, 43, ${this.flashTimer * 0.45})`;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      this.particles.draw(ctx);
      ctx.textAlign = 'left';
    }
  }

  // =========================================================================
  // 3. PIPE SEAL TAPE BENCH (파이프 테이프 감기·누수 막기)
  // =========================================================================
  class PipeBench {
    constructor(spec, callbacks) {
      this.leakCount = spec.leaks || 2;
      this.targetWraps = spec.wraps || 5;
      this.callbacks = callbacks;
      this.mistakes = 0;
      this.completed = false;
      this.completeAnim = 0;
      this.selected = 0;
      this.draggingJoint = -1;
      this.dragDist = 0;
      this.lastX = 0;
      this.lastY = 0;
      this.waterTimer = 0;
      this.particles = new ParticlePool();

      const xs = this.leakCount === 2 ? [275, 525] : [205, 400, 595];
      this.joints = xs.map((x, idx) => ({
        id: idx,
        x,
        y: 222,
        wraps: 0,
        done: false,
        pulse: 0
      }));
      this.wrapBtn = { x: 266, y: 386, w: 268, h: 52 };
    }

    selectNextLeaking() {
      const next = this.joints.findIndex((j) => !j.done);
      if (next >= 0) {
        this.selected = next;
      } else {
        this.completed = true;
        this.completeAnim = 0.01;
        this.callbacks.onFeedback('모든 배관 누수 완벽 차단! 수압 테스트 정상', 'ok');
      }
    }

    addWrap(jointIdx) {
      if (this.completed) return;
      const j = this.joints[jointIdx];
      if (!j || j.done) {
        this.selectNextLeaking();
        return;
      }
      this.selected = jointIdx;
      j.wraps += 1;
      j.pulse = 0.25;
      window.HWSound.playTapeWrap(j.wraps);

      if (j.wraps >= this.targetWraps) {
        j.done = true;
        window.HWSound.playWaterStop();
        this.particles.burstSparks(j.x, j.y, 18, '#4ADE80');
        this.callbacks.onFeedback(`${j.id + 1}번 연결부 밀봉 완료!`, 'ok');
        this.selectNextLeaking();
      }
    }

    onPointerDown(x, y) {
      if (this.completed) return;
      const wb = this.wrapBtn;
      if (x >= wb.x && x <= wb.x + wb.w && y >= wb.y && y <= wb.y + wb.h) {
        this.addWrap(this.selected);
        return;
      }
      for (const j of this.joints) {
        if (!j.done && Math.abs(x - j.x) <= 72 && Math.abs(y - j.y) <= 85) {
          this.selected = j.id;
          this.draggingJoint = j.id;
          this.dragDist = 0;
          this.lastX = x;
          this.lastY = y;
          this.addWrap(j.id);
          return;
        }
      }
    }

    onPointerMove(x, y) {
      if (this.draggingJoint < 0 || this.completed) return;
      const j = this.joints[this.draggingJoint];
      if (!j || j.done) {
        this.draggingJoint = -1;
        return;
      }
      const d = Math.hypot(x - this.lastX, y - this.lastY);
      this.lastX = x;
      this.lastY = y;
      this.dragDist += d;
      if (this.dragDist >= 44) {
        this.dragDist = 0;
        this.addWrap(this.draggingJoint);
      }
    }

    onPointerUp() {
      this.draggingJoint = -1;
    }

    onKeyDown(key) {
      if (this.completed) return false;
      if (key >= '1' && key <= String(this.leakCount)) {
        const idx = Number(key) - 1;
        if (!this.joints[idx].done) {
          this.selected = idx;
          window.HWSound.playClick();
        }
        return true;
      }
      if (key === 'ArrowLeft') {
        this.selected = (this.selected - 1 + this.leakCount) % this.leakCount;
        return true;
      }
      if (key === 'ArrowRight') {
        this.selected = (this.selected + 1) % this.leakCount;
        return true;
      }
      if (key === ' ' || key === 'Enter') {
        this.addWrap(this.selected);
        return true;
      }
      return false;
    }

    onKeyUp() {}

    update(dt) {
      this.waterTimer += dt;
      for (const j of this.joints) {
        if (j.pulse > 0) j.pulse = Math.max(0, j.pulse - dt);
        if (!j.done) {
          // Spray pressurized water droplets proportional to remaining leaks
          const intensity = 1 - (j.wraps / this.targetWraps) * 0.75;
          if (Math.random() < dt * 28 * intensity) {
            const side = Math.random() < 0.5 ? -1 : 1;
            this.particles.emit(
              j.x + (Math.random() - 0.5) * 16,
              j.y + side * 26,
              (Math.random() - 0.5) * 95,
              side * (65 + Math.random() * 110) * intensity,
              '#60A5FA',
              2.8 + Math.random() * 2.2,
              0.42 + Math.random() * 0.25,
              300
            );
          }
        }
      }

      this.particles.update(dt);

      if (this.completed && this.completeAnim > 0) {
        this.completeAnim += dt;
        if (this.completeAnim >= 0.32) {
          this.completeAnim = -1;
          this.callbacks.onComplete({
            type: 'pipe',
            mistakes: this.mistakes,
            perfect: this.mistakes === 0
          });
        }
      }
    }

    draw(ctx) {
      // Dark tiled under-sink wall background
      ctx.fillStyle = '#18222C';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle ceramic tile grid
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < LOGICAL_W; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, 360);
        ctx.stroke();
      }
      for (let gy = 0; gy < 360; gy += 48) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(LOGICAL_W, gy);
        ctx.stroke();
      }

      // Header text
      ctx.font = '700 14px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillStyle = '#93C5FD';
      ctx.fillText('싱크대 급수 배관 (물 새는 연결부를 문지르거나 탭해 밀봉 테이프 감기)', 32, 34);

      // Wall flanges left & right
      ctx.fillStyle = '#475569';
      roundRect(ctx, 28, 174, 34, 96, 6);
      ctx.fill();
      roundRect(ctx, 738, 174, 34, 96, 6);
      ctx.fill();

      // Main copper pipe body
      const pipeGrad = ctx.createLinearGradient(0, 194, 0, 250);
      pipeGrad.addColorStop(0, '#E3A47B');
      pipeGrad.addColorStop(0.35, '#C4774B');
      pipeGrad.addColorStop(0.75, '#8F4C28');
      pipeGrad.addColorStop(1, '#5D2E15');
      ctx.fillStyle = pipeGrad;
      ctx.fillRect(58, 194, 684, 56);
      ctx.strokeStyle = '#3E1E0C';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(58, 194, 684, 56);

      // Pressure valve wheel on left
      ctx.save();
      ctx.translate(98, 152);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(-6, 12, 12, 30);
      ctx.fillStyle = this.completed ? '#22C55E' : '#C93B2B';
      roundRect(ctx, -30, -8, 60, 20, 8);
      ctx.fill();
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Drip basin at bottom
      roundRect(ctx, 130, 326, 540, 34, 10);
      ctx.fillStyle = '#243447';
      ctx.fill();
      ctx.strokeStyle = '#3B526B';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Draw joints
      for (const j of this.joints) {
        const isSel = j.id === this.selected && !j.done;

        // Highlight halo for active leaking joint
        if (isSel) {
          ctx.beginPath();
          ctx.arc(j.x, j.y, 64, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(234, 179, 8, 0.12)';
          ctx.fill();
          ctx.strokeStyle = '#EAB308';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Brass threaded collar
        const collarGrad = ctx.createLinearGradient(0, 184, 0, 260);
        collarGrad.addColorStop(0, '#F5CE6B');
        collarGrad.addColorStop(0.5, '#C48A1E');
        collarGrad.addColorStop(1, '#7D540B');
        roundRect(ctx, j.x - 36, 184, 72, 76, 6);
        ctx.fillStyle = collarGrad;
        ctx.fill();
        ctx.strokeStyle = '#4B3206';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // White PTFE seal tape layers wrapped around collar
        const ratio = clamp(j.wraps / this.targetWraps, 0, 1);
        if (j.wraps > 0) {
          const tapeW = 14 + ratio * 52;
          const expand = j.pulse * 12;
          roundRect(ctx, j.x - tapeW / 2, 180 - expand / 2, tapeW, 84 + expand, 5);
          ctx.fillStyle = '#F8FAFC';
          ctx.fill();
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Diagonal wrap crease lines
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
          ctx.lineWidth = 1.5;
          for (let w = 0; w < j.wraps; w++) {
            const wx = j.x - tapeW / 2 + ((w + 0.5) / Math.max(1, j.wraps)) * tapeW;
            ctx.beginPath();
            ctx.moveTo(wx - 4, 182);
            ctx.lineTo(wx + 4, 262);
            ctx.stroke();
          }
        }

        // Progress badge above joint
        ctx.textAlign = 'center';
        roundRect(ctx, j.x - 46, 118, 92, 34, 8);
        ctx.fillStyle = j.done ? '#166534' : '#1E293B';
        ctx.fill();
        ctx.strokeStyle = j.done ? '#4ADE80' : isSel ? '#EAB308' : '#475569';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = '800 14px "Pretendard", "Noto Sans KR", sans-serif';
        ctx.fillStyle = j.done ? '#BBF7D0' : '#F8FAFC';
        ctx.fillText(j.done ? '밀봉 완료 ✓' : `${j.wraps} / ${this.targetWraps} 바퀴`, j.x, 140);

        // Joint number below
        ctx.font = '700 13px "Pretendard", "Noto Sans KR", sans-serif';
        ctx.fillStyle = j.done ? '#4ADE80' : '#93C5FD';
        ctx.fillText(`#${j.id + 1} 연결부`, j.x, 286);
      }

      // Draw water droplets & sparks
      this.particles.draw(ctx);

      // Bottom quick wrap button for keyboard/tap convenience
      const wb = this.wrapBtn;
      roundRect(ctx, wb.x, wb.y, wb.w, wb.h, 12);
      ctx.fillStyle = this.completed ? '#16A34A' : '#D99B26';
      ctx.fill();
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = '800 16px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillStyle = this.completed ? '#FFFFFF' : '#182028';
      ctx.fillText(
        this.completed ? '수압 테스트 통과!' : `#${this.selected + 1} 테이프 감기 [Space]`,
        wb.x + wb.w / 2,
        wb.y + 32
      );
      ctx.textAlign = 'left';
    }
  }

  // =========================================================================
  // 4. WIRE CONNECTION BENCH (전선 색깔 연결 수리)
  // =========================================================================
  const WIRE_PALETTE = [
    { id: 'red', name: '빨강', color: '#E0483E', symbol: '●', code: 'R' },
    { id: 'blue', name: '파랑', color: '#3380D6', symbol: '▲', code: 'B' },
    { id: 'yellow', name: '노랑', color: '#E8B32A', symbol: '■', code: 'Y' },
    { id: 'green', name: '초록', color: '#2FA360', symbol: '◆', code: 'G' },
    { id: 'orange', name: '주황', color: '#E87A2A', symbol: '★', code: 'O' }
  ];
  const RIGHT_KEYS = ['Q', 'W', 'E', 'R', 'T'];

  class WireBench {
    constructor(spec, callbacks) {
      this.count = clamp(spec.count || 4, 3, 5);
      this.callbacks = callbacks;
      this.mistakes = 0;
      this.completed = false;
      this.completeAnim = 0;
      this.selectedLeft = -1;
      this.draggingLeft = -1;
      this.pointerX = 0;
      this.pointerY = 0;
      this.flashTimer = 0;
      this.particles = new ParticlePool();

      const chosen = WIRE_PALETTE.slice(0, this.count);
      const startY = this.count === 3 ? 132 : this.count === 4 ? 112 : 96;
      const gap = this.count === 3 ? 98 : this.count === 4 ? 78 : 66;

      this.leftNodes = chosen.map((w, i) => ({
        ...w,
        idx: i,
        x: 168,
        y: startY + i * gap,
        connectedTo: -1
      }));

      // Create shuffled right terminal order guaranteed not identical to left order
      const order = chosen.map((_, i) => i);
      for (let attempt = 0; attempt < 12; attempt++) {
        for (let i = order.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [order[i], order[j]] = [order[j], order[i]];
        }
        if (order.some((val, idx) => val !== idx)) break;
      }

      this.rightNodes = order.map((colorIdx, pos) => ({
        ...chosen[colorIdx],
        pos,
        keyHint: RIGHT_KEYS[pos],
        x: 632,
        y: startY + pos * gap,
        connected: false
      }));
    }

    tryConnect(leftIdx, rightPos) {
      if (this.completed) return;
      const left = this.leftNodes[leftIdx];
      const right = this.rightNodes[rightPos];
      if (!left || !right || left.connectedTo >= 0 || right.connected) return;

      if (left.id === right.id) {
        left.connectedTo = rightPos;
        right.connected = true;
        this.selectedLeft = -1;
        window.HWSound.playWireSnap();
        this.particles.burstSparks(right.x, right.y, 16, left.color);
        this.callbacks.onFeedback(`${left.name}(${left.symbol}) 전선 결선 완료!`, 'ok');

        if (this.leftNodes.every((n) => n.connectedTo >= 0)) {
          this.completed = true;
          this.completeAnim = 0.01;
          window.HWSound.playKeyUnlock();
          this.callbacks.onFeedback('전원 통전 테스트 정상! 램프 점등', 'ok');
        }
      } else {
        this.mistakes += 1;
        this.flashTimer = 0.4;
        this.selectedLeft = -1;
        window.HWSound.playSpark();
        this.particles.burstSparks(right.x, right.y, 18, '#FACC15');
        this.callbacks.onFeedback(`색상 불일치! ${left.name}(${left.symbol}) 단자에 연결하세요.`, 'err');
      }
    }

    onPointerDown(x, y) {
      if (this.completed) return;
      // Check left terminals
      for (const ln of this.leftNodes) {
        if (ln.connectedTo >= 0) continue;
        if (Math.hypot(x - ln.x, y - ln.y) <= 44 || (x <= ln.x + 28 && Math.abs(y - ln.y) <= 26)) {
          this.selectedLeft = ln.idx;
          this.draggingLeft = ln.idx;
          this.pointerX = x;
          this.pointerY = y;
          window.HWSound.playClick();
          return;
        }
      }
      // Check right terminals (for tap-left then tap-right play!)
      if (this.selectedLeft >= 0) {
        for (const rn of this.rightNodes) {
          if (rn.connected) continue;
          if (Math.hypot(x - rn.x, y - rn.y) <= 46 || (x >= rn.x - 28 && Math.abs(y - rn.y) <= 26)) {
            this.tryConnect(this.selectedLeft, rn.pos);
            return;
          }
        }
      }
    }

    onPointerMove(x, y) {
      if (this.draggingLeft >= 0) {
        this.pointerX = x;
        this.pointerY = y;
      }
    }

    onPointerUp(x, y) {
      if (this.draggingLeft >= 0 && !this.completed) {
        for (const rn of this.rightNodes) {
          if (rn.connected) continue;
          if (Math.hypot(x - rn.x, y - rn.y) <= 52 || (x >= rn.x - 32 && Math.abs(y - rn.y) <= 30)) {
            this.tryConnect(this.draggingLeft, rn.pos);
            break;
          }
        }
      }
      this.draggingLeft = -1;
    }

    onKeyDown(key) {
      if (this.completed) return false;
      if (key >= '1' && key <= String(this.count)) {
        const idx = Number(key) - 1;
        if (this.leftNodes[idx].connectedTo < 0) {
          this.selectedLeft = idx;
          window.HWSound.playClick();
        }
        return true;
      }
      const upper = key.toUpperCase();
      const rPos = RIGHT_KEYS.indexOf(upper);
      if (rPos >= 0 && rPos < this.count && this.selectedLeft >= 0) {
        this.tryConnect(this.selectedLeft, rPos);
        return true;
      }
      return false;
    }

    onKeyUp() {}

    update(dt) {
      if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
      this.particles.update(dt);
      if (this.completed && this.completeAnim > 0) {
        this.completeAnim += dt;
        if (this.completeAnim >= 0.32) {
          this.completeAnim = -1;
          this.callbacks.onComplete({
            type: 'wire',
            mistakes: this.mistakes,
            perfect: this.mistakes === 0
          });
        }
      }
    }

    drawCable(ctx, x1, y1, x2, y2, color) {
      const midX = (x1 + x2) / 2;
      ctx.save();
      ctx.lineCap = 'round';
      // Shadow
      ctx.beginPath();
      ctx.moveTo(x1, y1 + 4);
      ctx.bezierCurveTo(midX, y1 + 18, midX, y2 + 18, x2, y2 + 4);
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 12;
      ctx.stroke();
      // Main insulated jacket
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(midX, y1 + 14, midX, y2 + 14, x2, y2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 10;
      ctx.stroke();
      // Specular highlight along wire
      ctx.beginPath();
      ctx.moveTo(x1, y1 - 2);
      ctx.bezierCurveTo(midX, y1 + 11, midX, y2 + 11, x2, y2 - 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    draw(ctx) {
      ctx.fillStyle = '#18212A';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Opened steel junction box frame
      roundRect(ctx, 36, 46, 728, 384, 14);
      ctx.fillStyle = '#232F3B';
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Inner dark PCB / backplate
      roundRect(ctx, 198, 66, 404, 344, 10);
      ctx.fillStyle = '#141C24';
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Header + Test lamp indicator
      ctx.font = '700 14px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText('벽면 단자함 배선 수리 (같은 색·기호끼리 연결)', 44, 32);

      // Continuity Test Lamp top center
      const lampOn = this.completed;
      ctx.save();
      ctx.beginPath();
      ctx.arc(400, 96, 16, 0, Math.PI * 2);
      ctx.fillStyle = lampOn ? '#4ADE80' : '#334155';
      ctx.fill();
      ctx.strokeStyle = lampOn ? '#BBF7D0' : '#64748B';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = '700 12px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillStyle = lampOn ? '#4ADE80' : '#94A3B8';
      ctx.fillText(lampOn ? '통전 정상 ON' : '통전 대기', 400, 128);
      ctx.restore();

      // Left cable glands & nodes
      for (const ln of this.leftNodes) {
        const isSel = this.selectedLeft === ln.idx;
        // Cable stub entering from left
        ctx.fillStyle = ln.color;
        ctx.fillRect(46, ln.y - 7, ln.x - 46, 14);

        // Keycap badge [1..5]
        roundRect(ctx, 56, ln.y - 14, 28, 28, 6);
        ctx.fillStyle = '#18212A';
        ctx.fill();
        ctx.strokeStyle = isSel ? '#FACC15' : '#64748B';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.font = '800 13px "Pretendard", "Noto Sans KR", sans-serif';
        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(String(ln.idx + 1), 70, ln.y + 5);

        // Terminal node ring
        ctx.beginPath();
        ctx.arc(ln.x, ln.y, isSel ? 24 : 20, 0, Math.PI * 2);
        ctx.fillStyle = ln.color;
        ctx.fill();
        ctx.strokeStyle = isSel ? '#FEF08A' : '#0F172A';
        ctx.lineWidth = isSel ? 3.5 : 2.5;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 15px "Pretendard", "Noto Sans KR", sans-serif';
        ctx.fillText(ln.symbol, ln.x, ln.y + 5);
      }

      // Right terminal posts
      for (const rn of this.rightNodes) {
        // Right wire exit stub
        ctx.fillStyle = rn.color;
        ctx.fillRect(rn.x, rn.y - 7, 118, 14);

        // Brass terminal block
        ctx.beginPath();
        ctx.arc(rn.x, rn.y, 22, 0, Math.PI * 2);
        ctx.fillStyle = rn.connected ? rn.color : '#2A3644';
        ctx.fill();
        ctx.strokeStyle = rn.color;
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 15px "Pretendard", "Noto Sans KR", sans-serif';
        ctx.fillText(rn.symbol, rn.x, rn.y + 5);

        // Keycap badge [Q..T]
        roundRect(ctx, 714, rn.y - 14, 28, 28, 6);
        ctx.fillStyle = '#18212A';
        ctx.fill();
        ctx.strokeStyle = rn.connected ? '#4ADE80' : '#64748B';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = '800 13px "Pretendard", "Noto Sans KR", sans-serif';
        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(rn.keyHint, 728, rn.y + 5);
      }

      // Draw connected wires
      for (const ln of this.leftNodes) {
        if (ln.connectedTo >= 0) {
          const rn = this.rightNodes[ln.connectedTo];
          this.drawCable(ctx, ln.x + 14, ln.y, rn.x - 14, rn.y, ln.color);
        }
      }

      // Draw currently dragged wire
      if (this.draggingLeft >= 0) {
        const ln = this.leftNodes[this.draggingLeft];
        this.drawCable(ctx, ln.x + 14, ln.y, this.pointerX, this.pointerY, ln.color);
      }

      if (this.flashTimer > 0) {
        ctx.fillStyle = `rgba(220, 38, 38, ${this.flashTimer * 0.45})`;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      this.particles.draw(ctx);
      ctx.textAlign = 'left';
    }
  }

  function createBench(taskSpec, callbacks) {
    if (taskSpec.type === 'key') return new KeyBench(taskSpec, callbacks);
    if (taskSpec.type === 'screw') return new ScrewBench(taskSpec, callbacks);
    if (taskSpec.type === 'pipe') return new PipeBench(taskSpec, callbacks);
    if (taskSpec.type === 'wire') return new WireBench(taskSpec, callbacks);
    return new KeyBench(taskSpec, callbacks);
  }

  window.HWWorkbenches = {
    LOGICAL_W,
    LOGICAL_H,
    createBench
  };
})();
