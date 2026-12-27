// K-헬스장 PT 지옥 — 60fps HTML5 Canvas 2D 렌더러

const W = 720;
const H = 480;

export class GymRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.resize();
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = W * this.dpr;
    this.canvas.height = H * this.dpr;
  }

  render(state) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Micro screen shake
    if (state.shake > 0.2) {
      const sx = (Math.random() - 0.5) * state.shake * 2;
      const sy = (Math.random() - 0.5) * state.shake * 2;
      ctx.translate(sx, sy);
    }

    this.drawBackdrop(ctx, state);

    const ex = state.currentType;
    if (ex === 'squat') this.drawSquat(ctx, state);
    else if (ex === 'bench') this.drawBench(ctx, state);
    else if (ex === 'pullup') this.drawPullup(ctx, state);
    else if (ex === 'treadmill') this.drawTreadmill(ctx, state);
    else if (ex === 'plank') this.drawPlank(ctx, state);
    else this.drawIdleShowcase(ctx, state);

    // Tiger Trainer on the right (always supervising!)
    this.drawTigerTrainer(ctx, state);

    // Particles (chalk, sweat, iron sparks)
    this.drawParticles(ctx, state.particles);

    // Floating hit callouts
    this.drawCallouts(ctx, state.callouts);

    // "하나만 더!!" dramatic gym alarm banner
    if (state.oneMoreActive) {
      this.drawOneMoreOverlay(ctx, state);
    }

    // Brief segment transition flash
    if (state.bannerTimer > 0) {
      this.drawCenterBanner(ctx, state);
    }

    ctx.restore();
  }

  drawBackdrop(ctx, state) {
    // Concrete gym wall
    const wallGrad = ctx.createLinearGradient(0, 0, 0, H);
    wallGrad.addColorStop(0, '#171b21');
    wallGrad.addColorStop(0.72, '#1f242c');
    wallGrad.addColorStop(0.721, '#121519');
    wallGrad.addColorStop(1, '#0d0f13');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, W, H);

    // Overhead gym fluorescent fixtures
    ctx.fillStyle = '#2a313b';
    ctx.fillRect(90, 12, 170, 10);
    ctx.fillRect(430, 12, 170, 10);
    ctx.fillStyle = 'rgba(244, 242, 236, 0.72)';
    ctx.fillRect(96, 15, 158, 4);
    ctx.fillRect(436, 15, 158, 4);

    // Soft light cones
    const cone = ctx.createLinearGradient(0, 22, 0, 240);
    cone.addColorStop(0, 'rgba(244, 242, 236, 0.055)');
    cone.addColorStop(1, 'rgba(244, 242, 236, 0)');
    ctx.fillStyle = cone;
    ctx.fillRect(60, 22, 230, 220);
    ctx.fillRect(400, 22, 230, 220);

    // Tall gym wall mirror
    ctx.fillStyle = '#232a34';
    ctx.fillRect(40, 74, 410, 248);
    ctx.strokeStyle = '#363f4d';
    ctx.lineWidth = 3;
    ctx.strokeRect(40, 74, 410, 248);

    // Mirror vertical seams & diagonal reflection sheen
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(176, 74);
    ctx.lineTo(176, 322);
    ctx.moveTo(314, 74);
    ctx.lineTo(314, 322);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
    ctx.beginPath();
    ctx.moveTo(75, 74);
    ctx.lineTo(145, 74);
    ctx.lineTo(92, 322);
    ctx.lineTo(40, 322);
    ctx.closePath();
    ctx.fill();

    // Korean gym motivation banner on top-left wall
    ctx.fillStyle = '#14171c';
    ctx.fillRect(48, 34, 242, 30);
    ctx.strokeStyle = '#ff9f1c';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(48, 34, 242, 30);
    ctx.fillStyle = '#f5f3ed';
    ctx.font = '700 13px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('철근휘트니스 · 중량은 배신하지 않는다', 169, 54);

    // Right wall red slogan placard
    ctx.fillStyle = '#241416';
    ctx.fillRect(470, 74, 212, 54);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(470, 74, 212, 54);
    ctx.fillStyle = '#fca5a5';
    ctx.font = '700 11px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.fillText('PT 수칙 제1조', 576, 94);
    ctx.fillStyle = '#f5f3ed';
    ctx.font = '800 14px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.fillText('회원님 아직 1개도 안 했습니다', 576, 116);

    // Background dumbbell rack (left)
    ctx.fillStyle = '#151920';
    ctx.fillRect(44, 280, 108, 66);
    ctx.fillStyle = '#2a313c';
    ctx.fillRect(44, 294, 108, 6);
    ctx.fillRect(44, 320, 108, 6);
    for (let i = 0; i < 4; i++) {
      const dx = 56 + i * 24;
      ctx.fillStyle = '#3b4454';
      ctx.fillRect(dx, 286, 14, 8);
      ctx.fillRect(dx - 2, 311, 18, 9);
    }

    // Rubber mat floor grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 72) {
      ctx.beginPath();
      ctx.moveTo(x, 346);
      ctx.lineTo(x - 24, H);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, 346);
    ctx.lineTo(W, 346);
    ctx.strokeStyle = '#2e3542';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Combo heat border glow (subtle industrial accent)
    if (state.combo >= 4 || state.oneMoreActive) {
      ctx.strokeStyle = state.oneMoreActive ? 'rgba(239, 68, 68, 0.65)' : 'rgba(200, 255, 46, 0.32)';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, W - 6, H - 6);
    }

    // Live Weight/Stage Badge inside Canvas top-center
    if (state.mode !== 'idle') {
      ctx.fillStyle = 'rgba(17, 19, 22, 0.85)';
      roundRect(ctx, 304, 34, 152, 30, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#c8ff2e';
      ctx.font = '800 13px "Noto Sans KR", "Noto Sans CJK KR", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(state.weightLabel || 'PT 진행 중', 380, 54);
    }
  }

  // ===== 1. SQUAT =====
  drawSquat(ctx, state) {
    const cx = 250;
    const floorY = 398;
    const phase = state.squat.phase; // 0 = standing top, 1 = deep bottom
    const squatDrop = phase * 62;
    const bounceLift = state.actionFlash > 0 ? Math.sin(state.actionFlash * Math.PI) * 14 : 0;

    // Power Rack uprights
    ctx.fillStyle = '#2b323d';
    ctx.fillRect(cx - 98, 134, 12, floorY - 134);
    ctx.fillRect(cx + 86, 134, 12, floorY - 134);
    ctx.fillRect(cx - 104, 130, 208, 12);
    // Safety pin bars
    ctx.fillStyle = '#ff9f1c';
    ctx.fillRect(cx - 88, 290, 14, 6);
    ctx.fillRect(cx + 74, 290, 14, 6);

    // Depth target laser line
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(200, 255, 46, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 86, 266);
    ctx.lineTo(cx + 86, 266);
    ctx.stroke();
    ctx.restore();

    // Lifter character
    const hipY = 278 + squatDrop - bounceLift;
    const shoulderY = hipY - 64;
    const kneeSpread = 22 + phase * 18;
    const headY = shoulderY - 26;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, floorY + 2, 46 + phase * 10, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Left leg
    ctx.beginPath();
    ctx.moveTo(cx - 14, hipY);
    ctx.lineTo(cx - kneeSpread - 8, hipY + 34 - phase * 12);
    ctx.lineTo(cx - 28, floorY - 8);
    ctx.stroke();
    // Right leg
    ctx.beginPath();
    ctx.moveTo(cx + 14, hipY);
    ctx.lineTo(cx + kneeSpread + 8, hipY + 34 - phase * 12);
    ctx.lineTo(cx + 28, floorY - 8);
    ctx.stroke();

    // Gym Shoes
    ctx.fillStyle = '#f5f3ed';
    roundRect(ctx, cx - 40, floorY - 12, 24, 12, 4);
    ctx.fill();
    roundRect(ctx, cx + 16, floorY - 12, 24, 12, 4);
    ctx.fill();

    // Torso (pump tank top)
    ctx.fillStyle = state.combo >= 3 ? '#ff9f1c' : '#3b82f6';
    roundRect(ctx, cx - 24, shoulderY, 48, 68, 12);
    ctx.fill();
    // Chest stripe
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(cx - 12, shoulderY + 18, 24, 6);

    // Head + sweat headband
    ctx.fillStyle = '#f2c6a0';
    ctx.beginPath();
    ctx.arc(cx, headY, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cx - 19, headY - 11, 38, 6);
    // Strained face expression
    ctx.fillStyle = '#18181b';
    if (phase > 0.65) {
      // Straining > < eyes
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#18181b';
      ctx.beginPath();
      ctx.moveTo(cx - 9, headY - 2); ctx.lineTo(cx - 4, headY + 1); ctx.lineTo(cx - 9, headY + 4);
      ctx.moveTo(cx + 9, headY - 2); ctx.lineTo(cx + 4, headY + 1); ctx.lineTo(cx + 9, headY + 4);
      ctx.stroke();
      ctx.fillStyle = '#991b1b';
      roundRect(ctx, cx - 7, headY + 7, 14, 6, 3);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(cx - 6, headY, 2.5, 0, Math.PI * 2);
      ctx.arc(cx + 6, headY, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 5, headY + 8, 10, 2.5);
    }

    // Barbell across shoulders
    const barY = shoulderY + 6;
    const plateCount = Math.min(4, Math.max(1, Math.round((state.weightKg || 60) / 45)));
    this.drawBarbell(ctx, cx, barY, 178, plateCount, phase > 0.72 ? 4 : 1);

    // Hands gripping barbell
    ctx.fillStyle = '#f2c6a0';
    ctx.beginPath();
    ctx.arc(cx - 46, barY, 7, 0, Math.PI * 2);
    ctx.arc(cx + 46, barY, 7, 0, Math.PI * 2);
    ctx.fill();

    // === Vertical Timing Gauge ===
    const gx = 78;
    const gy = 128;
    const gw = 34;
    const gh = 250;
    this.drawVerticalTimingGauge(ctx, gx, gy, gw, gh, state.squat.cursor, state.squat.perfectCenter, state.squat.perfectWidth, state.squat.goodWidth, '풀스쿼트 타이밍');
  }

  // ===== 2. BENCH PRESS =====
  drawBench(ctx, state) {
    const cx = 255;
    const floorY = 398;
    const b = state.bench;
    // bar height: 0 = on chest, 1 = locked out high
    const liftRatio = b.stalled ? 0.12 + b.stallProgress * 0.45 : (1 - b.phase * 0.85);
    const barY = 264 - liftRatio * 74 + (b.stalled ? (Math.random() - 0.5) * 4 : 0);

    // Bench uprights
    ctx.fillStyle = '#2b323d';
    ctx.fillRect(cx - 72, 232, 12, floorY - 232);
    ctx.fillRect(cx + 60, 232, 12, floorY - 232);

    // Bench pad & legs
    ctx.fillStyle = '#363f4d';
    ctx.fillRect(cx - 64, 336, 12, 62);
    ctx.fillRect(cx + 52, 336, 12, 62);
    ctx.fillStyle = '#b91c1c';
    roundRect(ctx, cx - 92, 316, 184, 24, 8);
    ctx.fill();
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Lifter lying on bench (side-angle view)
    // Legs planted
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 55, 314);
    ctx.lineTo(cx + 96, 332);
    ctx.lineTo(cx + 102, floorY - 8);
    ctx.stroke();

    // Torso lying flat
    ctx.fillStyle = state.combo >= 3 ? '#ff9f1c' : '#3b82f6';
    roundRect(ctx, cx - 54, 294, 114, 26, 10);
    ctx.fill();

    // Head on bench left
    ctx.fillStyle = '#f2c6a0';
    ctx.beginPath();
    ctx.arc(cx - 68, 304, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cx - 76, 289, 8, 30);

    // Pushing arms connecting shoulder to barbell
    ctx.strokeStyle = '#f2c6a0';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(cx - 32, 298);
    ctx.lineTo(cx - 42, (298 + barY) * 0.52);
    ctx.lineTo(cx - 36, barY);
    ctx.moveTo(cx + 26, 298);
    ctx.lineTo(cx + 36, (298 + barY) * 0.52);
    ctx.lineTo(cx + 32, barY);
    ctx.stroke();

    // Heavy Barbell
    const plateCount = Math.min(4, Math.max(1, Math.round((state.weightKg || 70) / 35)));
    this.drawBarbell(ctx, cx, barY, 196, plateCount, b.stalled ? 6 : 2);

    // Horizontal timing bar OR Stall rescue gauge
    if (b.stalled) {
      const rx = 74;
      const ry = 104;
      const rw = 360;
      const rh = 44;
      ctx.fillStyle = '#2b1215';
      roundRect(ctx, rx, ry, rw, rh, 10);
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#ef4444';
      roundRect(ctx, rx + 4, ry + 4, (rw - 8) * Math.min(1, b.stallProgress), rh - 8, 7);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 17px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`깔림 위기! 빠르게 연타 (${Math.round(b.stallProgress * 100)}%)`, rx + rw / 2, ry + 28);
    } else {
      this.drawHorizontalTimingGauge(ctx, 74, 114, 360, 30, b.cursor, b.perfectCenter, b.perfectWidth, b.goodWidth, '벤치프레스 밀기 타이밍');
    }
  }

  // ===== 3. PULL-UP =====
  drawPullup(ctx, state) {
    const cx = 250;
    const p = state.pullup;
    const barY = 148;
    const floorY = 398;

    // Pull-up rig frame
    ctx.fillStyle = '#2c3440';
    ctx.fillRect(cx - 110, 128, 14, floorY - 128);
    ctx.fillRect(cx + 96, 128, 14, floorY - 128);
    // Steel pull-up bar
    ctx.fillStyle = '#cbd5e1';
    roundRect(ctx, cx - 114, barY - 6, 228, 12, 6);
    ctx.fill();
    // Knurling grip wraps
    ctx.fillStyle = '#111316';
    ctx.fillRect(cx - 56, barY - 6, 24, 12);
    ctx.fillRect(cx + 32, barY - 6, 24, 12);

    // Chin target line (glows volt when chin is above bar!)
    const overBar = p.height >= 0.84;
    ctx.save();
    ctx.setLineDash([8, 5]);
    ctx.strokeStyle = overBar ? '#c8ff2e' : 'rgba(56, 189, 248, 0.7)';
    ctx.lineWidth = overBar ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(cx - 95, barY - 12);
    ctx.lineTo(cx + 95, barY - 12);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = overBar ? '#c8ff2e' : '#7dd3fc';
    ctx.font = '800 12px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('턱걸침 인정선', cx + 106, barY - 8);

    // Lifter body rising with p.height (0..1)
    const headY = 236 - p.height * 102;
    const shoulderY = headY + 26;
    const hipY = shoulderY + 62;
    const shakeX = p.height > 0.2 ? (Math.random() - 0.5) * 3 : 0;

    // Arms reaching up to bar
    ctx.strokeStyle = '#f2c6a0';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Left arm
    ctx.beginPath();
    ctx.moveTo(cx - 22 + shakeX, shoulderY + 6);
    ctx.lineTo(cx - 58 + shakeX, (shoulderY + barY) * 0.54 + p.height * 16);
    ctx.lineTo(cx - 44, barY);
    ctx.stroke();
    // Right arm
    ctx.beginPath();
    ctx.moveTo(cx + 22 + shakeX, shoulderY + 6);
    ctx.lineTo(cx + 58 + shakeX, (shoulderY + barY) * 0.54 + p.height * 16);
    ctx.lineTo(cx + 44, barY);
    ctx.stroke();

    // Hanging legs
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(cx - 12 + shakeX, hipY);
    ctx.lineTo(cx - 16 + shakeX, hipY + 58);
    ctx.moveTo(cx + 12 + shakeX, hipY);
    ctx.lineTo(cx + 16 + shakeX, hipY + 58);
    ctx.stroke();

    // Torso
    ctx.fillStyle = overBar ? '#c8ff2e' : '#3b82f6';
    roundRect(ctx, cx - 23 + shakeX, shoulderY, 46, 66, 11);
    ctx.fill();

    // Head
    ctx.fillStyle = '#f2c6a0';
    ctx.beginPath();
    ctx.arc(cx + shakeX, headY, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cx - 18 + shakeX, headY - 10, 36, 5);
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(cx - 6 + shakeX, headY, 2.4, 0, Math.PI * 2);
    ctx.arc(cx + 6 + shakeX, headY, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Vertical Ascent Gauge on left
    const gx = 74;
    const gy = 130;
    const gw = 30;
    const gh = 248;
    ctx.fillStyle = '#111419';
    roundRect(ctx, gx, gy, gw, gh, 8);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Target hold top zone
    ctx.fillStyle = 'rgba(200, 255, 46, 0.25)';
    roundRect(ctx, gx + 3, gy + 3, gw - 6, gh * 0.17, 5);
    ctx.fill();

    const fillH = Math.max(8, (gh - 8) * Math.min(1, p.height));
    ctx.fillStyle = overBar ? '#c8ff2e' : '#38bdf8';
    roundRect(ctx, gx + 4, gy + gh - 4 - fillH, gw - 8, fillH, 5);
    ctx.fill();

    // Hold completion ring when chin is over bar
    if (p.holdProgress > 0) {
      ctx.beginPath();
      ctx.arc(cx, headY - 34, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, p.holdProgress));
      ctx.strokeStyle = '#c8ff2e';
      ctx.lineWidth = 5;
      ctx.stroke();
    }

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 12px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('연타 상승', gx + gw / 2, gy - 10);
  }

  // ===== 4. TREADMILL =====
  drawTreadmill(ctx, state) {
    const t = state.treadmill;
    const baseY = 342;

    // Treadmill console & handrail (right side facing runner)
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(395, baseY - 22);
    ctx.lineTo(418, 198);
    ctx.lineTo(372, 192);
    ctx.stroke();

    // LED Display Console
    ctx.fillStyle = '#111419';
    roundRect(ctx, 356, 158, 92, 50, 8);
    ctx.fill();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.font = '800 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${t.speedKmh.toFixed(1)} km/h`, 402, 180);
    ctx.fillStyle = '#c8ff2e';
    ctx.font = '700 11px monospace';
    ctx.fillText(`경사 ${t.incline}%`, 402, 198);

    // Inclined belt deck
    ctx.save();
    ctx.translate(250, baseY);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#1f252e';
    roundRect(ctx, -172, -16, 336, 34, 14);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Moving rubber belt stripes
    ctx.fillStyle = '#334155';
    const offset = (t.beltOffset % 36);
    for (let x = -152 + offset; x < 148; x += 36) {
      ctx.fillRect(x, -12, 10, 24);
    }
    // Danger rear zone marker
    ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
    ctx.fillRect(-166, -13, 46, 26);
    ctx.restore();

    // Animated Runner positioned by t.runnerPos (0 = danger edge, 1 = front)
    const rx = 136 + t.runnerPos * 190;
    const ry = baseY - 12 - (t.runnerPos * 14);
    const stride = Math.sin(t.stridePhase) * 24;
    const bob = Math.abs(Math.cos(t.stridePhase)) * 7;

    // Runner legs
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rx, ry - 48 - bob);
    ctx.lineTo(rx + stride, ry - 6);
    ctx.moveTo(rx, ry - 48 - bob);
    ctx.lineTo(rx - stride, ry - 6);
    ctx.stroke();

    // Runner torso
    ctx.fillStyle = t.runnerPos < 0.25 ? '#ef4444' : '#f97316';
    roundRect(ctx, rx - 16, ry - 102 - bob, 32, 54, 10);
    ctx.fill();

    // Runner arms
    ctx.strokeStyle = '#f2c6a0';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(rx, ry - 88 - bob);
    ctx.lineTo(rx - stride * 0.8, ry - 62 - bob);
    ctx.moveTo(rx, ry - 88 - bob);
    ctx.lineTo(rx + stride * 0.8, ry - 62 - bob);
    ctx.stroke();

    // Runner head
    ctx.fillStyle = '#f2c6a0';
    ctx.beginPath();
    ctx.arc(rx + 4, ry - 120 - bob, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c8ff2e';
    ctx.fillRect(rx - 13, ry - 129 - bob, 34, 5);

    // === Rhythm Footstep Track (Bottom Bar) ===
    const tx = 54;
    const ty = 404;
    const tw = 420;
    const th = 50;
    ctx.fillStyle = '#101318';
    roundRect(ctx, tx, ty, tw, th, 10);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Strike Zone on left of track
    const strikeX = tx + 68;
    ctx.fillStyle = 'rgba(200, 255, 46, 0.16)';
    ctx.fillRect(strikeX - 24, ty + 4, 48, th - 8);
    ctx.strokeStyle = '#c8ff2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(strikeX, ty + 3);
    ctx.lineTo(strikeX, ty + th - 3);
    ctx.stroke();

    ctx.fillStyle = '#c8ff2e';
    ctx.font = '800 11px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STEP', strikeX, ty - 6);

    // Draw upcoming beat notes
    t.notes.forEach((note) => {
      if (note.hit || note.missed) return;
      const dt = note.time - t.elapsed;
      if (dt < -0.25 || dt > 1.75) return;
      const nx = strikeX + dt * 210;
      if (nx > tx + tw - 12 || nx < tx + 10) return;

      const isClose = Math.abs(dt) <= 0.12;
      ctx.fillStyle = isClose ? '#c8ff2e' : '#ff9f1c';
      ctx.beginPath();
      ctx.arc(nx, ty + th / 2, isClose ? 16 : 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#111419';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#111419';
      ctx.font = '900 11px monospace';
      ctx.fillText(note.foot === 'L' ? '왼' : '오', nx, ty + th / 2 + 4);
    });
  }

  // ===== 5. PLANK =====
  drawPlank(ctx, state) {
    const p = state.plank;
    const floorY = 392;
    const inZone = p.inZone;

    // Gym Mat
    ctx.fillStyle = '#1e3a5f';
    roundRect(ctx, 88, floorY - 8, 344, 16, 6);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Lifter holding plank (hip height tilts with p.pos: 0.5 = straight, 0 = sagging, 1 = pike up)
    const hipOffset = (0.5 - p.pos) * 58; // positive = sagging down, negative = too high
    const tremble = (Math.random() - 0.5) * (inZone ? 2.5 : 6);
    const hipX = 246;
    const hipY = 336 + hipOffset + tremble;
    const shoulderX = 338;
    const shoulderY = 338 + tremble * 0.5;
    const footX = 132;
    const footY = floorY - 12;

    // Legs from foot to hip
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(footX, footY);
    ctx.lineTo(hipX, hipY);
    ctx.stroke();

    // Torso from hip to shoulder
    ctx.strokeStyle = inZone ? '#a3e635' : '#ef4444';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(shoulderX, shoulderY);
    ctx.stroke();

    // Weight plate balanced on back!
    const midX = (hipX + shoulderX) * 0.5;
    const midY = (hipY + shoulderY) * 0.5 - 16;
    ctx.save();
    ctx.translate(midX, midY);
    ctx.rotate(Math.atan2(shoulderY - hipY, shoulderX - hipX));
    ctx.fillStyle = '#181c22';
    roundRect(ctx, -26, -12, 52, 14, 3);
    ctx.fill();
    ctx.strokeStyle = '#ff9f1c';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ff9f1c';
    ctx.font = '800 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('10KG', 0, -2);
    ctx.restore();

    // Forearms planted on mat
    ctx.strokeStyle = '#f2c6a0';
    ctx.lineWidth = 11;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY + 4);
    ctx.lineTo(shoulderX + 4, floorY - 10);
    ctx.lineTo(shoulderX + 34, floorY - 10);
    ctx.stroke();

    // Head
    ctx.fillStyle = '#f2c6a0';
    ctx.beginPath();
    ctx.arc(shoulderX + 26, shoulderY - 6, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(shoulderX + 18, shoulderY - 21, 8, 28);

    // Core Stability Hold Progress Bar (top)
    const px = 86;
    const py = 112;
    const pw = 340;
    const ph = 24;
    ctx.fillStyle = '#111419';
    roundRect(ctx, px, py, pw, ph, 8);
    ctx.fill();
    ctx.strokeStyle = inZone ? '#c8ff2e' : '#ef4444';
    ctx.lineWidth = 2;
    ctx.stroke();

    const pct = Math.min(1, p.heldSec / Math.max(0.1, p.targetSec));
    ctx.fillStyle = inZone ? '#c8ff2e' : '#f97316';
    roundRect(ctx, px + 3, py + 3, (pw - 6) * pct, ph - 6, 6);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 12px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      inZone ? `코어 유지 중! ${p.heldSec.toFixed(1)}s / ${p.targetSec}s` : '구역 이탈! 눌러서 중심 잡기!',
      px + pw / 2,
      py - 8
    );

    // Vertical Core Balance Gauge on left
    const gx = 54;
    const gy = 152;
    const gw = 34;
    const gh = 224;
    ctx.fillStyle = '#101318';
    roundRect(ctx, gx, gy, gw, gh, 8);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Moving green safe zone
    const zTop = gy + (1 - (p.zoneCenter + p.zoneSize / 2)) * gh;
    const zH = p.zoneSize * gh;
    ctx.fillStyle = inZone ? 'rgba(200, 255, 46, 0.38)' : 'rgba(200, 255, 46, 0.18)';
    roundRect(ctx, gx + 3, zTop, gw - 6, zH, 5);
    ctx.fill();
    ctx.strokeStyle = '#c8ff2e';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Player core puck
    const puckY = gy + (1 - p.pos) * gh;
    ctx.fillStyle = inZone ? '#ffffff' : '#ef4444';
    roundRect(ctx, gx - 5, puckY - 7, gw + 10, 14, 5);
    ctx.fill();
    ctx.strokeStyle = '#111419';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Idle title showcase on Canvas
  drawIdleShowcase(ctx, state) {
    const cx = 250;
    const t = state.time || 0;
    const bob = Math.sin(t * 3.2) * 8;

    // Power rack silhouette
    ctx.fillStyle = '#252c36';
    ctx.fillRect(cx - 102, 134, 12, 264);
    ctx.fillRect(cx + 90, 134, 12, 264);
    ctx.fillRect(cx - 108, 130, 216, 12);

    // Ready Barbell hovering
    this.drawBarbell(ctx, cx, 238 + bob, 192, 3, 2);

    ctx.fillStyle = '#f5f3ed';
    ctx.font = '900 26px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('철근휘트니스 PT 지옥', cx, 326);
    ctx.fillStyle = '#c8ff2e';
    ctx.font = '700 14px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.fillText('호랑이 관장의 "하나만 더!!"를 버텨 3대 500을 찍으세요', cx, 354);
  }

  // ===== TIGER TRAINER (마호랑 관장) =====
  drawTigerTrainer(ctx, state) {
    const tx = 588;
    const ty = 320;
    const t = state.time || 0;
    const excited = state.trainerMood === 'angry' || state.oneMoreActive;
    const happy = state.trainerMood === 'happy';
    const bounce = Math.sin(t * (excited ? 14 : 4)) * (excited ? 5 : 2.5);

    // Floor shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(tx, 404, 48, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Muscular legs in gym joggers
    ctx.fillStyle = '#1e242d';
    roundRect(ctx, tx - 28, ty + 20, 22, 64, 8);
    ctx.fill();
    roundRect(ctx, tx + 6, ty + 20, 22, 64, 8);
    ctx.fill();

    // Broad muscular trainer torso (Caution Orange PT Polo)
    const torsoY = ty - 62 + bounce;
    ctx.fillStyle = excited ? '#ef4444' : '#ff9f1c';
    ctx.beginPath();
    ctx.moveTo(tx - 46, torsoY);
    ctx.lineTo(tx + 46, torsoY);
    ctx.lineTo(tx + 34, torsoY + 86);
    ctx.lineTo(tx - 34, torsoY + 86);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#111419';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Polo collar & "관장" badge
    ctx.fillStyle = '#14171c';
    ctx.fillRect(tx - 16, torsoY, 32, 12);
    ctx.fillStyle = '#111419';
    roundRect(ctx, tx - 26, torsoY + 28, 52, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#c8ff2e';
    ctx.font = '900 13px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('호랑PT', tx, torsoY + 45);

    // Whistle lanyard
    ctx.strokeStyle = '#f5f3ed';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx - 10, torsoY + 8);
    ctx.lineTo(tx, torsoY + 26);
    ctx.lineTo(tx + 10, torsoY + 8);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(tx, torsoY + 26, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Pointing arm (shouting toward lifter!)
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx - 40, torsoY + 18);
    if (excited) {
      ctx.lineTo(tx - 78, torsoY - 12 + Math.sin(t * 20) * 6);
    } else if (happy) {
      ctx.lineTo(tx - 68, torsoY - 20);
    } else {
      ctx.lineTo(tx - 66, torsoY + 28);
    }
    ctx.stroke();

    // Tiger Head
    const hy = torsoY - 34;
    // Tiger ears
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(tx - 24, hy - 22, 12, 0, Math.PI * 2);
    ctx.arc(tx + 24, hy - 22, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14171c';
    ctx.beginPath();
    ctx.arc(tx - 24, hy - 22, 6, 0, Math.PI * 2);
    ctx.arc(tx + 24, hy - 22, 6, 0, Math.PI * 2);
    ctx.fill();

    // Face base
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(tx, hy, 31, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#14171c';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Tiger forehead stripes ("王" vibe)
    ctx.strokeStyle = '#14171c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx - 10, hy - 24); ctx.lineTo(tx + 10, hy - 24);
    ctx.moveTo(tx - 7, hy - 18); ctx.lineTo(tx + 7, hy - 18);
    ctx.moveTo(tx, hy - 26); ctx.lineTo(tx, hy - 14);
    // Side cheek stripes
    ctx.moveTo(tx - 29, hy - 2); ctx.lineTo(tx - 19, hy);
    ctx.moveTo(tx - 28, hy + 6); ctx.lineTo(tx - 18, hy + 7);
    ctx.moveTo(tx + 29, hy - 2); ctx.lineTo(tx + 19, hy);
    ctx.moveTo(tx + 28, hy + 6); ctx.lineTo(tx + 18, hy + 7);
    ctx.stroke();

    // Cream muzzle
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.ellipse(tx, hy + 10, 17, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes & eyebrows
    ctx.fillStyle = '#14171c';
    ctx.beginPath();
    ctx.arc(tx - 10, hy - 4, 3.5, 0, Math.PI * 2);
    ctx.arc(tx + 10, hy - 4, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#14171c';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    if (excited) {
      ctx.moveTo(tx - 18, hy - 13); ctx.lineTo(tx - 4, hy - 7);
      ctx.moveTo(tx + 18, hy - 13); ctx.lineTo(tx + 4, hy - 7);
    } else if (happy) {
      ctx.moveTo(tx - 16, hy - 11); ctx.lineTo(tx - 5, hy - 14);
      ctx.moveTo(tx + 16, hy - 11); ctx.lineTo(tx + 5, hy - 14);
    } else {
      ctx.moveTo(tx - 17, hy - 11); ctx.lineTo(tx - 4, hy - 10);
      ctx.moveTo(tx + 17, hy - 11); ctx.lineTo(tx + 4, hy - 10);
    }
    ctx.stroke();

    // Nose & roaring/smiling mouth
    ctx.fillStyle = '#14171c';
    ctx.beginPath();
    ctx.moveTo(tx - 6, hy + 3);
    ctx.lineTo(tx + 6, hy + 3);
    ctx.lineTo(tx, hy + 9);
    ctx.closePath();
    ctx.fill();

    if (excited) {
      ctx.fillStyle = '#991b1b';
      roundRect(ctx, tx - 11, hy + 10, 22, 13, 5);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(tx - 8, hy + 10, 4, 4);
      ctx.fillRect(tx + 4, hy + 10, 4, 4);
    } else if (happy) {
      ctx.strokeStyle = '#14171c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(tx, hy + 12, 8, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#14171c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(tx - 7, hy + 15);
      ctx.lineTo(tx + 7, hy + 15);
      ctx.stroke();
    }
  }

  // ===== SHARED HELPERS =====
  drawBarbell(ctx, cx, y, width, plateCount, bend = 0) {
    const half = width / 2;
    // Slight bar whip bend under heavy weight
    ctx.strokeStyle = '#d4dae3';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - half, y + bend);
    ctx.quadraticCurveTo(cx, y - bend * 0.4, cx + half, y + bend);
    ctx.stroke();

    const colors = ['#ef4444', '#3b82f6', '#eab308', '#22c55e'];
    for (let i = 0; i < plateCount; i++) {
      const h = 44 - i * 5;
      const offset = 54 + i * 11;
      ctx.fillStyle = colors[i % colors.length];
      roundRect(ctx, cx - offset - 8, y + bend - h / 2, 9, h, 2.5);
      ctx.fill();
      roundRect(ctx, cx + offset - 1, y + bend - h / 2, 9, h, 2.5);
      ctx.fill();
      ctx.strokeStyle = '#111419';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - offset - 8, y + bend - h / 2, 9, h);
      ctx.strokeRect(cx + offset - 1, y + bend - h / 2, 9, h);
    }
  }

  drawVerticalTimingGauge(ctx, x, y, w, h, cursor, center, pWidth, gWidth, label) {
    ctx.fillStyle = '#101318';
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = '#364152';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Good zone
    const gy = y + (center - gWidth / 2) * h;
    const gh = gWidth * h;
    ctx.fillStyle = 'rgba(255, 159, 28, 0.34)';
    ctx.fillRect(x + 3, gy, w - 6, gh);

    // Perfect zone
    const py = y + (center - pWidth / 2) * h;
    const ph = pWidth * h;
    ctx.fillStyle = '#c8ff2e';
    ctx.fillRect(x + 3, py, w - 6, ph);

    // Center tick
    ctx.fillStyle = '#111419';
    ctx.fillRect(x + 3, y + center * h - 1, w - 6, 2);

    // Sweeping cursor
    const cy = y + cursor * h;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, x - 6, cy - 5, w + 12, 10, 4);
    ctx.fill();
    ctx.strokeStyle = '#111419';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 11px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y - 10);
  }

  drawHorizontalTimingGauge(ctx, x, y, w, h, cursor, center, pWidth, gWidth, label) {
    ctx.fillStyle = '#101318';
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = '#364152';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Good zone
    const gx = x + (center - gWidth / 2) * w;
    ctx.fillStyle = 'rgba(255, 159, 28, 0.35)';
    ctx.fillRect(gx, y + 3, gWidth * w, h - 6);

    // Perfect zone
    const px = x + (center - pWidth / 2) * w;
    ctx.fillStyle = '#c8ff2e';
    ctx.fillRect(px, y + 3, pWidth * w, h - 6);

    // Sweeping cursor
    const cx = x + cursor * w;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, cx - 5, y - 5, 10, h + 10, 4);
    ctx.fill();
    ctx.strokeStyle = '#111419';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 12px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y - 10);
  }

  drawParticles(ctx, particles) {
    particles.forEach((pt) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  drawCallouts(ctx, callouts) {
    callouts.forEach((c) => {
      ctx.save();
      const alpha = Math.min(1, c.life / 0.35);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `900 ${c.size || 24}px "Noto Sans KR", "Noto Sans CJK KR", sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#0c0e12';
      ctx.lineWidth = 5;
      ctx.strokeText(c.text, c.x, c.y);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
      ctx.restore();
    });
  }

  drawOneMoreOverlay(ctx, state) {
    const pulse = 0.72 + Math.sin((state.time || 0) * 16) * 0.28;
    ctx.save();
    ctx.fillStyle = `rgba(239, 68, 68, ${0.18 * pulse})`;
    ctx.fillRect(0, 0, W, 32);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(0, 0, W, 28);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 15px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`호랑이 관장 발동!! "하나만 더!!" (보너스 ${state.oneMoreRemaining}개 생존)`, W / 2, 19);
    ctx.restore();
  }

  drawCenterBanner(ctx, state) {
    ctx.save();
    const alpha = Math.min(1, state.bannerTimer / 0.25);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(13, 15, 19, 0.88)';
    roundRect(ctx, 130, 186, 460, 88, 14);
    ctx.fill();
    ctx.strokeStyle = state.bannerColor || '#c8ff2e';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = state.bannerColor || '#c8ff2e';
    ctx.font = '900 28px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.bannerTitle || '', W / 2, 226);

    ctx.fillStyle = '#f5f3ed';
    ctx.font = '700 15px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.fillText(state.bannerSub || '', W / 2, 256);
    ctx.restore();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}
