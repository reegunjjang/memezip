// Interactive 56-Strand Salon Canvas Engine & Physics
(function () {
  const LOGICAL_W = 520;
  const LOGICAL_H = 620;
  const CX = 260;
  const CY = 278;
  const PX_PER_CM = 12;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  function mixHex(c1, c2, t) {
    const [r1, g1, b1] = hexToRgb(c1);
    const [r2, g2, b2] = hexToRgb(c2);
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    return `rgb(${r},${g},${b})`;
  }

  function darkenHex(hex, amount) {
    return mixHex(hex, '#0D0A09', amount);
  }

  function lightenHex(hex, amount) {
    return mixHex(hex, '#FFFFFF', amount);
  }

  // Segment intersection helper (returns {x, y, t} along segment AB where it crosses CD)
  function segmentIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
    const rX = bx - ax;
    const rY = by - ay;
    const sX = dx - cx;
    const sY = dy - cy;
    const denom = rX * sY - rY * sX;
    if (Math.abs(denom) < 1e-6) return null;
    const u = ((cx - ax) * rY - (cy - ay) * rX) / denom;
    const t = ((cx - ax) * sY - (cy - ay) * sX) / denom;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return { x: ax + t * rX, y: ay + t * rY, t, u };
    }
    return null;
  }

  class HairEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks || {};
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.resizeCanvas();

      this.stage = null;
      this.strands = [];
      this.clippings = [];
      this.particles = [];

      this.tool = 'scissors';
      this.dyeColor = '#221D1B';
      this.showGuide = true;

      this.pointer = { x: CX, y: CY, px: CX, py: CY, startX: CX, startY: CY, moved: false, down: false, inside: false, isTouch: false };
      this.overcutCount = 0;
      this.lastOvercutSpeechAt = 0;
      this.lastGoodSpeechAt = 0;
      this.mood = 'calm'; // calm | nervous | happy | shock
      this.moodTimer = 0;
      this.blinkTimer = 2.4;
      this.blinking = false;

      // Sneeze / Fidget Quirk
      this.quirkPhase = 'idle'; // idle | warn | active
      this.quirkTimer = 5.5;
      this.headOffsetX = 0;
      this.headOffsetY = 0;
      this.headRot = 0;
      this.sneezeDodged = false;

      this.lastTime = performance.now();
      this.evalThrottle = 0;
      this.running = true;

      this.bindPointerEvents();
      requestAnimationFrame((t) => this.loop(t));
    }

    resizeCanvas() {
      this.canvas.width = LOGICAL_W * this.dpr;
      this.canvas.height = LOGICAL_H * this.dpr;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    setTool(tool) {
      this.tool = tool;
      window.SalonAudio.stopLoop();
    }

    setDyeColor(hex) {
      this.dyeColor = hex;
    }

    setShowGuide(show) {
      this.showGuide = show;
    }

    loadStage(stage) {
      this.stage = stage;
      this.strands = [];
      this.clippings = [];
      this.particles = [];
      this.overcutCount = 0;
      this.mood = 'calm';
      this.moodTimer = 0;
      this.quirkPhase = 'idle';
      this.quirkTimer = 5.2;
      this.headOffsetX = 0;
      this.headOffsetY = 0;
      this.headRot = 0;
      window.SalonAudio.stopLoop();

      this.buildStrands(stage);
      this.notifyEvaluation();
      if (this.callbacks.onQuirkChange) this.callbacks.onQuirkChange('idle', '');
    }

    buildStrands(stage) {
      const base = stage.baseColor || '#241E1C';
      const z = stage.zones;

      // 1. Back hair (14 strands behind head/neck)
      for (let i = 0; i < 14; i++) {
        const u = i / 13;
        const ax = CX - 98 + u * 196;
        const ay = 234;
        this.strands.push({
          zone: 'back',
          index: i,
          ax,
          ay,
          width: 17,
          length: z.back.startLen,
          startLen: z.back.startLen,
          targetLen: z.back.targetLen,
          tol: z.back.tol,
          density: 1.0,
          curl: 0.0,
          color: base,
          baseColor: base,
          dyeBlend: 0,
          dyeHex: base,
          sway: 0,
          swayVel: 0,
          overcutFlag: false,
          outward: (u - 0.5) * 18
        });
      }

      // 2. Left side hair (11 strands)
      for (let i = 0; i < 11; i++) {
        const u = i / 10; // 0 outer -> 1 near temple
        const ax = CX - 96 + u * 28;
        const ay = 212 + (1 - u) * 4;
        this.strands.push({
          zone: 'left',
          index: i,
          ax,
          ay,
          width: 11.5,
          length: z.left.startLen,
          startLen: z.left.startLen,
          targetLen: z.left.targetLen,
          tol: z.left.tol,
          density: 1.0,
          curl: 0.0,
          color: base,
          baseColor: base,
          dyeBlend: 0,
          dyeHex: base,
          sway: 0,
          swayVel: 0,
          overcutFlag: false,
          outward: -(1 - u) * 10 - 2
        });
      }

      // 3. Right side hair (11 strands)
      for (let i = 0; i < 11; i++) {
        const u = i / 10; // 0 near temple -> 1 outer
        const ax = CX + 68 + u * 28;
        const ay = 212 + u * 4;
        this.strands.push({
          zone: 'right',
          index: i,
          ax,
          ay,
          width: 11.5,
          length: z.right.startLen,
          startLen: z.right.startLen,
          targetLen: z.right.targetLen,
          tol: z.right.tol,
          density: 1.0,
          curl: 0.0,
          color: base,
          baseColor: base,
          dyeBlend: 0,
          dyeHex: base,
          sway: 0,
          swayVel: 0,
          overcutFlag: false,
          outward: u * 10 + 2
        });
      }

      // 4. Bangs (18 strands across forehead)
      for (let i = 0; i < 18; i++) {
        const u = i / 17;
        const ax = CX - 61 + u * 122;
        const arch = Math.sin(u * Math.PI) * 2.5;
        const ay = 190 - arch;
        this.strands.push({
          zone: 'bangs',
          index: i,
          ax,
          ay,
          width: 9.2,
          length: z.bangs.startLen,
          startLen: z.bangs.startLen,
          targetLen: z.bangs.targetLen,
          tol: z.bangs.tol,
          density: 1.0,
          curl: 0.0,
          color: base,
          baseColor: base,
          dyeBlend: 0,
          dyeHex: base,
          sway: 0,
          swayVel: 0,
          overcutFlag: false,
          outward: (u - 0.5) * 6
        });
      }
    }

    getStrandTip(s) {
      const lenPx = Math.max(4, s.length * PX_PER_CM);
      let curlX = 0;
      let curlY = 0;
      if (s.zone === 'left') {
        curlX = s.curl * 26;
        curlY = -s.curl * 10;
      } else if (s.zone === 'right') {
        curlX = -s.curl * 26;
        curlY = -s.curl * 10;
      } else if (s.zone === 'back') {
        curlX = (s.ax < CX ? 1 : -1) * s.curl * 14;
        curlY = -s.curl * 8;
      } else if (s.zone === 'bangs') {
        curlX = s.curl * (s.ax < CX ? -9 : 9);
        curlY = -s.curl * 10;
      }
      const rootX = s.ax + this.headOffsetX;
      const rootY = s.ay + this.headOffsetY;
      const tipX = rootX + s.outward + s.sway + curlX;
      const tipY = rootY + lenPx + curlY;
      return { rootX, rootY, tipX, tipY, lenPx };
    }

    bindPointerEvents() {
      const toLocal = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = LOGICAL_W / rect.width;
        const scaleY = LOGICAL_H / rect.height;
        return {
          x: (e.clientX - rect.left) * scaleX,
          y: (e.clientY - rect.top) * scaleY
        };
      };

      this.canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch (_) {}
        window.SalonAudio.init();
        const pt = toLocal(e);
        this.pointer.isTouch = e.pointerType === 'touch';
        this.pointer.x = pt.x;
        this.pointer.y = pt.y;
        this.pointer.px = pt.x;
        this.pointer.py = pt.y;
        this.pointer.startX = pt.x;
        this.pointer.startY = pt.y;
        this.pointer.moved = false;
        this.pointer.down = true;
        this.pointer.inside = true;

        if (this.tool === 'clipper' || this.tool === 'dryer') {
          window.SalonAudio.startLoop(this.tool);
          this.applyTool(pt.x, pt.y, pt.x, pt.y, true);
        }
      });

      this.canvas.addEventListener('pointermove', (e) => {
        const pt = toLocal(e);
        this.pointer.isTouch = e.pointerType === 'touch';
        this.pointer.inside = true;
        if (this.pointer.down) {
          e.preventDefault();
          if (Math.hypot(pt.x - this.pointer.startX, pt.y - this.pointer.startY) > 4) {
            this.pointer.moved = true;
          }
          this.applyTool(this.pointer.x, this.pointer.y, pt.x, pt.y, false);
        }
        this.pointer.px = this.pointer.x;
        this.pointer.py = this.pointer.y;
        this.pointer.x = pt.x;
        this.pointer.y = pt.y;
        this.updateCursorHud();
      });

      const endPointer = () => {
        if (this.pointer.down && !this.pointer.moved && this.tool !== 'clipper' && this.tool !== 'dryer') {
          this.applyTool(this.pointer.x - 8, this.pointer.y, this.pointer.x + 8, this.pointer.y, true);
        }
        this.pointer.down = false;
        window.SalonAudio.stopLoop();
      };

      this.canvas.addEventListener('pointerup', endPointer);
      this.canvas.addEventListener('pointercancel', endPointer);
      this.canvas.addEventListener('pointerleave', () => {
        this.pointer.inside = false;
        if (!this.pointer.down) {
          window.SalonAudio.stopLoop();
        }
      });
    }

    updateCursorHud() {
      if (!this.callbacks.onHudUpdate || !this.stage) return;
      const px = this.pointer.x;
      const py = this.pointer.y;
      let nearest = null;
      let bestDist = 42;
      for (const s of this.strands) {
        const { rootX, rootY, tipX, tipY } = this.getStrandTip(s);
        const midX = (rootX + tipX) * 0.5;
        if (Math.abs(px - midX) < bestDist && py >= rootY - 12 && py <= tipY + 34) {
          const d = Math.abs(px - midX);
          if (d < bestDist) {
            bestDist = d;
            nearest = s;
          }
        }
      }
      if (!nearest) {
        const labels = {
          scissors: '커트 가위 · 점선에 맞춰 쓱 드래그',
          thinning: '숱가위 · 앞머리 숱을 가볍게 빗어주세요',
          clipper: '바리깡 · 옆머리를 시원하게 밀어주세요',
          dryer: '드라이기 · 끝부분에 바람을 쐬어 C컬 완성',
          dye: '염색 붓 · 원하는 색으로 골고루 발라주세요'
        };
        this.callbacks.onHudUpdate(labels[this.tool] || '시술 준비 완료');
        return;
      }

      const zoneNames = { bangs: '앞머리', left: '왼쪽 옆머리', right: '오른쪽 옆머리', back: '뒷머리' };
      if (this.tool === 'scissors') {
        const cutLen = clamp((py - (nearest.ay + this.headOffsetY)) / PX_PER_CM, 0.8, nearest.startLen);
        const diffFromStart = Math.max(0, nearest.startLen - cutLen);
        const overAmt = nearest.targetLen - cutLen;
        if (overAmt > nearest.tol) {
          this.callbacks.onHudUpdate(`⚠️ ${zoneNames[nearest.zone]} 과컷 위험! (-${diffFromStart.toFixed(1)}cm)`);
        } else {
          this.callbacks.onHudUpdate(`✂️ ${zoneNames[nearest.zone]} · 현재 -${diffFromStart.toFixed(1)}cm / 목표 ${(nearest.startLen - nearest.targetLen).toFixed(1)}cm`);
        }
      } else if (this.tool === 'thinning') {
        this.callbacks.onHudUpdate(`🥢 ${zoneNames[nearest.zone]} 숱 ${Math.round(nearest.density * 100)}%`);
      } else if (this.tool === 'clipper') {
        this.callbacks.onHudUpdate(`🪒 ${zoneNames[nearest.zone]} 길이 ${nearest.length.toFixed(1)}cm`);
      } else if (this.tool === 'dryer') {
        this.callbacks.onHudUpdate(`💨 ${zoneNames[nearest.zone]} 볼륨/C컬 ${Math.round(nearest.curl * 100)}%`);
      } else if (this.tool === 'dye') {
        this.callbacks.onHudUpdate(`🖌️ ${zoneNames[nearest.zone]} 염색 ${Math.round(nearest.dyeBlend * 100)}%`);
      }
    }

    isBehindHeadForBack(x, y) {
      const hx = CX + this.headOffsetX;
      const hy = CY + this.headOffsetY;
      // Back hair behind skull/face/ears cannot be snipped through the customer's face!
      const nx = (x - hx) / 86;
      const ny = (y - hy) / 96;
      if (nx * nx + ny * ny < 0.96) return true;
      // Also shield upper-side back strands directly behind sideburns/ears
      if (y < hy + 18 && Math.abs(x - hx) < 104) return true;
      return false;
    }

    applyTool(x1, y1, x2, y2, isTap) {
      if (!this.stage) return;
      let didAct = false;
      let didOvercut = false;
      let hitTargetZone = false;

      if (this.tool === 'scissors') {
        // Precision cut along blade segment (x1,y1)-(x2,y2)
        for (const s of this.strands) {
          const { rootX, rootY, tipX, tipY } = this.getStrandTip(s);
          const hit = segmentIntersect(x1, y1, x2, y2, rootX, rootY, tipX, tipY);
          if (hit) {
            // Back strands behind head/ears are shielded unless cut cleanly below chin or outer drape
            if (s.zone === 'back' && this.isBehindHeadForBack(hit.x, hit.y)) {
              continue;
            }
            const newLen = clamp((hit.y - rootY) / PX_PER_CM, 0.9, s.length);
            if (s.length - newLen > 0.12) {
              const cutCm = s.length - newLen;
              this.spawnClippings(hit.x, hit.y, Math.min(4, Math.ceil(cutCm * 1.4)), s.color, s.width * 0.55);
              s.length = newLen;
              s.swayVel += (x2 - x1) * 0.18;
              didAct = true;

              const overLimit = s.targetLen - s.tol * 0.95;
              if (s.length < overLimit) {
                if (!s.overcutFlag) {
                  s.overcutFlag = true;
                  this.overcutCount += 1;
                }
                didOvercut = true;
              } else if (Math.abs(s.length - s.targetLen) <= s.tol) {
                hitTargetZone = true;
              }
            }
          }
        }
        if (didAct) window.SalonAudio.playSnip(false);
      } else if (this.tool === 'thinning') {
        const radius = isTap ? 22 : 18;
        const nowMs = performance.now();
        for (const s of this.strands) {
          if (s.zone === 'back' && this.isBehindHeadForBack(x2, y2)) continue;
          if (s.lastThinAt && nowMs - s.lastThinAt < 95) continue;
          const { rootX, rootY, tipX, tipY } = this.getStrandTip(s);
          const midX = (rootX + tipX) * 0.5;
          const midY = (rootY + tipY) * 0.55;
          const dx = x2 - midX;
          const dy = y2 - midY;
          if (Math.abs(dx) < radius && y2 >= rootY && y2 <= tipY + 12) {
            if (s.density > 0.24) {
              s.lastThinAt = nowMs;
              s.density = clamp(s.density - (isTap ? 0.08 : 0.095), 0.22, 1.0);
              s.swayVel += (x2 - x1) * 0.14;
              this.spawnClippings(x2, y2, 1, s.color, 3);
              didAct = true;
              if (s.zone === 'bangs' && this.stage.zones.bangs.targetDensity) {
                if (s.density < 0.30 && !s.overcutFlag) {
                  s.overcutFlag = true;
                  this.overcutCount += 1;
                  didOvercut = true;
                } else {
                  hitTargetZone = true;
                }
              }
            }
          }
        }
        if (didAct) window.SalonAudio.playSnip(true);
      } else if (this.tool === 'clipper') {
        const radius = 20;
        const hx = CX + this.headOffsetX;
        const inSideColumn = Math.abs(x2 - hx) >= 66 && Math.abs(x2 - hx) <= 116 && y2 < CY + 86;
        for (const s of this.strands) {
          // Shield back hair behind head & while buzzing side columns cleanly
          if (s.zone === 'back' && (this.isBehindHeadForBack(x2, y2) || inSideColumn)) continue;
          const { rootX, rootY, tipX, tipY } = this.getStrandTip(s);
          const nearX = Math.abs(x2 - rootX) < radius || Math.abs(x2 - tipX) < radius;
          if (nearX && y2 >= rootY - 6 && y2 <= tipY + 16) {
            const targetBuzz = clamp((y2 - rootY) / PX_PER_CM, 1.6, s.length);
            const nextLen = Math.min(s.length, Math.max(1.8, Math.min(targetBuzz, s.length - 1.8)));
            if (s.length - nextLen > 0.1) {
              this.spawnClippings(x2, y2, 3, s.color, 4);
              s.length = nextLen;
              s.swayVel += (Math.random() - 0.5) * 7;
              didAct = true;
              if (s.length < s.targetLen - s.tol) {
                if (!s.overcutFlag) {
                  s.overcutFlag = true;
                  this.overcutCount += 1;
                }
                didOvercut = true;
              } else {
                hitTargetZone = true;
              }
            }
          }
        }
      } else if (this.tool === 'dryer') {
        const radius = 62;
        for (const s of this.strands) {
          const { rootX, rootY, tipX, tipY } = this.getStrandTip(s);
          const dist = Math.hypot(x2 - tipX, y2 - tipY);
          const distMid = Math.hypot(x2 - (rootX + tipX) * 0.5, y2 - (rootY + tipY) * 0.5);
          if (dist < radius || distMid < radius) {
            s.curl = clamp(s.curl + (isTap ? 0.12 : 0.055), 0, 1.0);
            s.swayVel += (s.ax < CX ? -1.4 : 1.4) + (Math.random() - 0.5) * 2.2;
            didAct = true;
            hitTargetZone = true;
          }
        }
        // Spawn warm wind particles
        for (let i = 0; i < 3; i++) {
          this.particles.push({
            kind: 'wind',
            x: x2 + (Math.random() - 0.5) * 26,
            y: y2 + (Math.random() - 0.5) * 26,
            vx: (CX - x2) * 0.06 + (Math.random() - 0.5) * 35,
            vy: -18 + (Math.random() - 0.5) * 25,
            life: 0.45,
            maxLife: 0.45,
            size: 3 + Math.random() * 4
          });
        }
      } else if (this.tool === 'dye') {
        const radius = 38;
        for (const s of this.strands) {
          const { rootX, rootY, tipX, tipY } = this.getStrandTip(s);
          const midX = (rootX + tipX) * 0.5;
          const midY = (rootY + tipY) * 0.5;
          const dMid = Math.hypot(x2 - midX, y2 - midY);
          const dTip = Math.hypot(x2 - tipX, y2 - tipY);
          const dRoot = Math.hypot(x2 - rootX, y2 - rootY);
          if (dMid < radius || dTip < radius || dRoot < radius) {
            if (s.dyeHex !== this.dyeColor) {
              s.dyeHex = this.dyeColor;
              s.dyeBlend = Math.min(0.45, s.dyeBlend);
            }
            s.dyeBlend = clamp(s.dyeBlend + (isTap ? 0.5 : 0.28), 0, 1.0);
            s.color = mixHex(s.baseColor, s.dyeHex, s.dyeBlend);
            s.swayVel += (x2 - x1) * 0.08;
            didAct = true;
            hitTargetZone = true;
          }
        }
        if (didAct) {
          window.SalonAudio.playBrush();
          this.particles.push({
            kind: 'dye',
            x: x2 + (Math.random() - 0.5) * 18,
            y: y2 + (Math.random() - 0.5) * 18,
            vx: (Math.random() - 0.5) * 20,
            vy: -10 - Math.random() * 18,
            life: 0.5,
            maxLife: 0.5,
            color: this.dyeColor,
            size: 4 + Math.random() * 3
          });
        }
      }

      const now = performance.now();
      if (didOvercut) {
        this.mood = 'shock';
        this.moodTimer = 2.0;
        window.SalonAudio.playOvercut();
        if (now - this.lastOvercutSpeechAt > 1400 && this.callbacks.onSpeech) {
          this.lastOvercutSpeechAt = now;
          const shockLines = [
            '어어?! 원장님 방금 너무 많이 잘린 거 같은데요?!',
            '잠깐만요!! 내 앞머리 어디 갔어요!!',
            '원장님 1cm라면서요!! 눈썹이 추워요!!',
            '헉... 오늘 모자 쓰고 나가야 하나요?!'
          ];
          this.callbacks.onSpeech(shockLines[Math.floor(Math.random() * shockLines.length)], 'shock');
        }
      } else if (didAct && hitTargetZone) {
        if (this.mood !== 'shock') {
          this.mood = 'happy';
          this.moodTimer = 1.0;
        }
        if (now - this.lastGoodSpeechAt > 3600 && this.callbacks.onSpeech) {
          this.lastGoodSpeechAt = now;
          const niceLines = [
            '오! 딱 그 느낌이에요 원장님!',
            '손길이 엄청 섬세하시네요~',
            '좋아요 좋아요! 조금만 더 다듬어주세요!'
          ];
          this.callbacks.onSpeech(niceLines[Math.floor(Math.random() * niceLines.length)], 'nice');
        }
      }

      if (didAct) {
        this.notifyEvaluation();
      }
    }

    spawnClippings(x, y, count, color, width) {
      for (let i = 0; i < count; i++) {
        this.clippings.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 65,
          vy: -20 + Math.random() * 40,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 8,
          len: 10 + Math.random() * 14,
          w: Math.max(2.5, width * 0.55),
          color,
          life: 1.6 + Math.random() * 0.6
        });
      }
    }

    evaluate() {
      if (!this.stage) return { score: 0, stars: 0, checks: [], overcutCount: 0, fatalOvercut: false };
      const results = [];
      let totalWeighted = 0;
      let totalWeight = 0;
      let fatalOvercut = false;

      const byZone = (z) => this.strands.filter((s) => s.zone === z);

      for (const chk of this.stage.checks) {
        let pct = 0;
        let status = 'pending'; // pending | ok | warn

        if (chk.type === 'length') {
          const list = byZone(chk.zone);
          let sum = 0;
          let overSum = 0;
          for (const s of list) {
            const requiredCut = Math.max(0.25, s.startLen - s.targetLen);
            const cutDone = s.startLen - s.length;
            const diff = s.length - s.targetLen;
            if (Math.abs(diff) <= s.tol && cutDone > 0.08) {
              sum += 1;
            } else if (diff > 0) {
              // Under-cut (too long): scales strictly from 0% (untouched) to 85% at upper tol edge
              const neededToEdge = Math.max(0.15, requiredCut - s.tol);
              if (cutDone <= 0.06) {
                sum += 0;
              } else {
                sum += clamp((cutDone / neededToEdge) * 0.85, 0, 0.85);
              }
            } else {
              // Over-cut (too short): steep penalty!
              const over = Math.abs(diff) - s.tol;
              overSum += over;
              sum += clamp(1 - (over * 2.4) / Math.max(1.4, requiredCut * 0.85 + 0.8), 0, 0.78);
            }
          }
          pct = Math.round((sum / list.length) * 100);
          const avgOver = overSum / list.length;
          if (avgOver > 0.55) {
            status = 'warn';
            if (avgOver > 1.15) fatalOvercut = true;
          } else if (pct >= 84) {
            status = 'ok';
          }
        } else if (chk.type === 'intact') {
          const list = this.strands.filter((s) => chk.zones.includes(s.zone));
          let sum = 0;
          let ruined = 0;
          for (const s of list) {
            const lost = s.startLen - s.length;
            if (lost <= s.tol) {
              sum += 1;
            } else {
              ruined += 1;
              sum += clamp(1 - (lost - s.tol) * 0.45, 0, 1);
            }
          }
          pct = Math.round((sum / list.length) * 100);
          if (ruined >= 4) {
            status = 'warn';
            if (ruined >= 8) fatalOvercut = true;
          } else if (pct >= 90) {
            status = 'ok';
          }
        } else if (chk.type === 'symmetry') {
          const left = byZone('left');
          const right = byZone('right');
          const avgL = left.reduce((a, s) => a + s.length, 0) / left.length;
          const avgR = right.reduce((a, s) => a + s.length, 0) / right.length;
          const gap = Math.abs(avgL - avgR);
          pct = Math.round(clamp(1 - Math.max(0, gap - 0.35) / 3.4, 0, 1) * 100);
          status = pct >= 85 ? 'ok' : gap > 2.2 ? 'warn' : 'pending';
        } else if (chk.type === 'density') {
          const list = byZone(chk.zone);
          let sum = 0;
          let tooThin = 0;
          for (const s of list) {
            const diff = Math.abs(s.density - chk.target);
            if (diff <= chk.tol) {
              sum += 1;
            } else {
              sum += clamp(1 - (diff - chk.tol) / 0.36, 0, 1);
            }
            if (s.density < 0.28) tooThin += 1;
          }
          pct = Math.round((sum / list.length) * 100);
          if (tooThin > 5) status = 'warn';
          else if (pct >= 84) status = 'ok';
        } else if (chk.type === 'curl') {
          const list = this.strands.filter((s) => chk.zones.includes(s.zone));
          const avgCurl = list.reduce((a, s) => a + s.curl, 0) / list.length;
          pct = Math.round(clamp(avgCurl / chk.target, 0, 1) * 100);
          status = pct >= 85 ? 'ok' : 'pending';
        } else if (chk.type === 'dye') {
          const list = this.strands.filter((s) => chk.zones.includes(s.zone));
          let sum = 0;
          for (const s of list) {
            if (s.dyeHex.toLowerCase() === chk.color.toLowerCase()) {
              sum += s.dyeBlend;
            }
          }
          const avg = sum / list.length;
          pct = Math.round(clamp(avg / chk.target, 0, 1) * 100);
          status = pct >= 88 ? 'ok' : 'pending';
        }

        totalWeighted += pct * chk.weight;
        totalWeight += chk.weight;
        results.push({ label: chk.label, pct, status });
      }

      let rawScore = totalWeight > 0 ? totalWeighted / totalWeight : 0;
      // Extra penalty for blatant overcuts
      if (this.overcutCount > 4) {
        rawScore -= Math.min(20, (this.overcutCount - 4) * 2.4);
      }
      const score = Math.round(clamp(rawScore, 0, 100));

      let stars = 0;
      if (score >= 88 && !fatalOvercut) stars = 3;
      else if (score >= 72) stars = 2;
      else if (score >= 55) stars = 1;

      return {
        score,
        stars,
        checks: results,
        overcutCount: this.overcutCount,
        fatalOvercut
      };
    }

    notifyEvaluation() {
      if (this.callbacks.onEvaluate) {
        this.callbacks.onEvaluate(this.evaluate());
      }
    }

    update(dt) {
      // Blinking
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.blinking = !this.blinking;
        this.blinkTimer = this.blinking ? 0.13 : 2.2 + Math.random() * 2.5;
      }

      // Mood decay
      if (this.moodTimer > 0) {
        this.moodTimer -= dt;
        if (this.moodTimer <= 0) this.mood = 'calm';
      }

      // Quirk: Sneeze / Fidget
      if (this.stage && this.stage.quirk) {
        this.quirkTimer -= dt;
        if (this.quirkPhase === 'idle' && this.quirkTimer <= 0) {
          this.quirkPhase = 'warn';
          this.quirkTimer = 1.45;
          this.sneezeDodged = true;
          window.SalonAudio.playSneezeWarning();
          const msg = this.stage.quirk === 'sneeze'
            ? '⚠️ 에... 에... 재채기 직전! 가위 떼세요!'
            : '⚠️ 원장님 잠깐! 손님이 고개를 돌리려 합니다!';
          if (this.callbacks.onQuirkChange) this.callbacks.onQuirkChange('warn', msg);
        } else if (this.quirkPhase === 'warn') {
          this.headOffsetX = Math.sin(performance.now() * 0.045) * 3.5;
          this.headOffsetY = Math.cos(performance.now() * 0.04) * 1.5;
          if (this.quirkTimer <= 0) {
            this.quirkPhase = 'active';
            this.quirkTimer = 0.55;
            if (this.stage.quirk === 'sneeze') window.SalonAudio.playSneeze();
            if (this.callbacks.onQuirkChange) {
              this.callbacks.onQuirkChange('active', this.stage.quirk === 'sneeze' ? '🤧 에취!!' : '👀 까딱!');
            }
            // Check if player kept sharp tool pressed during sneeze!
            if (this.pointer.down && (this.tool === 'scissors' || this.tool === 'clipper')) {
              this.sneezeDodged = false;
              this.triggerSlipCut();
            } else if (this.callbacks.onSpeech) {
              this.callbacks.onSpeech('휴! 타이밍 좋게 가위를 떼셨네요!', 'nice');
            }
          }
        } else if (this.quirkPhase === 'active') {
          const p = this.quirkTimer / 0.55;
          this.headOffsetY = Math.sin(p * Math.PI) * 16;
          this.headOffsetX = (this.stage.quirk === 'fidget' ? 1 : 0.4) * Math.sin(p * Math.PI) * 18;
          if (this.quirkTimer <= 0) {
            this.quirkPhase = 'idle';
            this.quirkTimer = 6.2 + Math.random() * 2.5;
            this.headOffsetX = 0;
            this.headOffsetY = 0;
            if (this.callbacks.onQuirkChange) this.callbacks.onQuirkChange('idle', '');
          }
        }
      }

      // Strand spring sway physics
      for (const s of this.strands) {
        const force = -s.sway * 28 - s.swayVel * 6.5;
        s.swayVel += force * dt;
        s.sway += s.swayVel * dt;
        s.sway = clamp(s.sway, -22, 22);
      }

      // Clippings physics
      for (let i = this.clippings.length - 1; i >= 0; i--) {
        const c = this.clippings[i];
        c.vy += 380 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.rot += c.vrot * dt;
        c.life -= dt;
        if (c.life <= 0 || c.y > LOGICAL_H + 20) {
          this.clippings.splice(i, 1);
        }
      }

      // Particles (wind / dye)
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
    }

    triggerSlipCut() {
      const bangs = this.strands.filter((s) => s.zone === 'bangs');
      const start = Math.floor(Math.random() * (bangs.length - 5));
      for (let i = start; i < start + 5; i++) {
        const s = bangs[i];
        s.length = Math.max(2.2, s.length - 1.5);
        if (!s.overcutFlag) {
          s.overcutFlag = true;
          this.overcutCount += 1;
        }
        this.spawnClippings(s.ax, s.ay + s.length * PX_PER_CM, 2, s.color, 5);
      }
      this.mood = 'shock';
      this.moodTimer = 2.4;
      window.SalonAudio.playOvercut();
      if (this.callbacks.onSpeech) {
        this.callbacks.onSpeech('앗!! 재채기할 때 가위가 미끄러졌어요!!', 'shock');
      }
      this.notifyEvaluation();
    }

    draw() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
      if (!this.stage) return;

      this.drawMirrorBackground(ctx);
      this.drawCapeAndBody(ctx);

      // 1. Back hair strands
      this.drawStrandZone(ctx, 'back');

      // 2. Head, ears, face, accessories
      this.drawHeadAndFace(ctx);

      // 3. Side hair strands
      this.drawStrandZone(ctx, 'left');
      this.drawStrandZone(ctx, 'right');

      // 4. Hair Crown cap & Bangs
      this.drawHairCrown(ctx);
      this.drawStrandZone(ctx, 'bangs');

      // 5. Precision Cutting Guide Lines
      if (this.showGuide) {
        this.drawGuides(ctx);
      }

      // 6. Clippings & particles
      this.drawClippingsAndParticles(ctx);

      // 7. Active Tool Cursor
      if (this.pointer.inside || this.pointer.down) {
        this.drawToolCursor(ctx);
      }
    }

    drawMirrorBackground(ctx) {
      // Soft salon mirror reflection backdrop
      const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      grad.addColorStop(0, '#FFFDF9');
      grad.addColorStop(0.65, '#F9F1E4');
      grad.addColorStop(1, '#EFE2CE');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle mirror diagonal glass sheen
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.beginPath();
      ctx.moveTo(40, 0);
      ctx.lineTo(130, 0);
      ctx.lineTo(0, 220);
      ctx.lineTo(0, 120);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(160, 0);
      ctx.lineTo(192, 0);
      ctx.lineTo(0, 320);
      ctx.lineTo(0, 280);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Salon shelf silhouette at bottom corners
      ctx.fillStyle = 'rgba(180, 148, 112, 0.14)';
      ctx.fillRect(0, LOGICAL_H - 76, LOGICAL_W, 76);
      ctx.strokeStyle = 'rgba(155, 120, 82, 0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, LOGICAL_H - 76);
      ctx.lineTo(LOGICAL_W, LOGICAL_H - 76);
      ctx.stroke();

      // Subtle cm ruler scale on left mirror edge
      ctx.save();
      ctx.strokeStyle = 'rgba(125, 98, 72, 0.22)';
      ctx.fillStyle = 'rgba(125, 98, 72, 0.45)';
      ctx.font = '700 10px sans-serif';
      for (let cm = 0; cm <= 20; cm++) {
        const y = 192 + cm * PX_PER_CM;
        if (y > LOGICAL_H - 20) break;
        const longTick = cm % 5 === 0;
        ctx.beginPath();
        ctx.moveTo(10, y);
        ctx.lineTo(longTick ? 24 : 17, y);
        ctx.stroke();
        if (longTick && cm > 0) {
          ctx.fillText(`${cm}cm`, 27, y + 3);
        }
      }
      ctx.restore();
    }

    drawCapeAndBody(ctx) {
      const ox = this.headOffsetX * 0.25;
      const oy = this.headOffsetY * 0.25;

      // Neck
      ctx.fillStyle = darkenHex(this.stage.skinTone, 0.08);
      ctx.beginPath();
      ctx.roundRect(CX - 24 + ox, CY + 72 + oy, 48, 62, 16);
      ctx.fill();

      // Salon Cape
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(CX - 46 + ox, CY + 112 + oy);
      ctx.quadraticCurveTo(CX - 175 + ox, CY + 150 + oy, CX - 205 + ox, LOGICAL_H + 10);
      ctx.lineTo(CX + 205 + ox, LOGICAL_H + 10);
      ctx.quadraticCurveTo(CX + 175 + ox, CY + 150 + oy, CX + 46 + ox, CY + 112 + oy);
      ctx.closePath();
      ctx.fillStyle = this.stage.capeColor;
      ctx.fill();
      ctx.clip();

      // Cape vertical subtle stripes
      ctx.fillStyle = this.stage.capeStripe;
      for (let x = 40; x < LOGICAL_W; x += 38) {
        ctx.fillRect(x, CY + 100, 14, LOGICAL_H);
      }
      ctx.restore();

      // White neck tissue paper collar
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#DDD2C2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(CX + ox, CY + 114 + oy, 46, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pearl necklace accessory if applicable
      if (this.stage.accessory === 'pearls') {
        ctx.fillStyle = '#FFFDF5';
        ctx.strokeStyle = '#D5C7AE';
        ctx.lineWidth = 1.2;
        for (let i = -4; i <= 4; i++) {
          const px = CX + ox + i * 10;
          const py = CY + 128 + oy + Math.cos(i * 0.35) * 6;
          ctx.beginPath();
          ctx.arc(px, py, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    drawHeadAndFace(ctx) {
      const hx = CX + this.headOffsetX;
      const hy = CY + this.headOffsetY;

      // Ears
      ctx.fillStyle = this.stage.skinTone;
      ctx.strokeStyle = darkenHex(this.stage.skinTone, 0.22);
      ctx.lineWidth = 2;
      [-84, 84].forEach((dx) => {
        ctx.beginPath();
        ctx.ellipse(hx + dx, hy + 8, 13, 20, dx < 0 ? -0.15 : 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Earrings accessory
      if (this.stage.accessory === 'earrings') {
        ctx.fillStyle = '#E5B44B';
        ctx.beginPath();
        ctx.arc(hx - 85, hy + 28, 5, 0, Math.PI * 2);
        ctx.arc(hx + 85, hy + 28, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Face oval
      ctx.fillStyle = this.stage.skinTone;
      ctx.strokeStyle = '#4B372C';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(hx, hy, 82, 96, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Soft cheek blush
      ctx.fillStyle = this.stage.blush;
      ctx.globalAlpha = 0.36;
      ctx.beginPath();
      ctx.ellipse(hx - 44, hy + 26, 16, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(hx + 44, hy + 26, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Cheek bandaid accessory
      if (this.stage.accessory === 'bandaid') {
        ctx.save();
        ctx.translate(hx + 44, hy + 24);
        ctx.rotate(-0.18);
        ctx.fillStyle = '#F2C39B';
        ctx.strokeStyle = '#C99065';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-14, -6, 28, 12, 5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Eyebrows (reactive!)
      const isShock = this.mood === 'shock';
      const isWarn = this.quirkPhase === 'warn';
      ctx.strokeStyle = '#332520';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      [-32, 32].forEach((dx) => {
        ctx.beginPath();
        const lift = isShock ? -7 : isWarn ? 3 : 0;
        ctx.moveTo(hx + dx - 14, hy - 25 + lift);
        ctx.quadraticCurveTo(hx + dx, hy - 31 + lift, hx + dx + 14, hy - 25 + lift);
        ctx.stroke();
      });

      // Eyes
      [-32, 32].forEach((dx) => {
        const ex = hx + dx;
        const ey = hy - 4;
        if (this.blinking || this.quirkPhase === 'active') {
          ctx.strokeStyle = '#2B211E';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(ex - 11, ey);
          ctx.quadraticCurveTo(ex, ey + (this.quirkPhase === 'active' ? -6 : 5), ex + 11, ey);
          ctx.stroke();
        } else if (isShock) {
          // Wide shocked comic eyes
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#2B211E';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(ex, ey, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#1E1918';
          ctx.beginPath();
          ctx.arc(ex, ey, 3.8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#241D1B';
          ctx.beginPath();
          const rx = this.stage.eyeStyle === 'sharp' ? 9.5 : 8.2;
          const ry = this.stage.eyeStyle === 'calm' ? 6.5 : 8.5;
          ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          // Eye highlight
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(ex - 2.6, ey - 2.6, 2.6, 0, Math.PI * 2);
          ctx.fill();
          if (this.stage.eyeStyle === 'sparkle' || this.mood === 'happy') {
            ctx.beginPath();
            ctx.arc(ex + 2.8, ey + 2.4, 1.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });

      // Glasses accessory
      if (this.stage.accessory === 'glasses') {
        ctx.strokeStyle = '#3B302A';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(hx - 54, hy - 18, 42, 28, 8);
        ctx.roundRect(hx + 12, hy - 18, 42, 28, 8);
        ctx.moveTo(hx - 12, hy - 4);
        ctx.lineTo(hx + 12, hy - 4);
        ctx.stroke();
      }

      // Nose
      ctx.strokeStyle = '#B8896D';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 10);
      ctx.quadraticCurveTo(hx + 4, hy + 22, hx - 2, hy + 25);
      ctx.stroke();

      // Sweat drop when nervous/shocked
      if (isShock || this.overcutCount >= 2) {
        ctx.fillStyle = '#79C7F2';
        ctx.strokeStyle = '#3B82B6';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(hx + 58, hy - 22);
        ctx.quadraticCurveTo(hx + 66, hy - 6, hx + 58, hy - 2);
        ctx.quadraticCurveTo(hx + 50, hy - 6, hx + 58, hy - 22);
        ctx.fill();
        ctx.stroke();
      }

      // Mouth (dynamic!)
      ctx.strokeStyle = '#6B342E';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (isShock) {
        ctx.fillStyle = '#9E3A3A';
        ctx.ellipse(hx, hy + 54, 13, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (this.mood === 'happy') {
        ctx.moveTo(hx - 18, hy + 46);
        ctx.quadraticCurveTo(hx, hy + 64, hx + 18, hy + 46);
        ctx.stroke();
      } else if (isWarn) {
        ctx.arc(hx, hy + 52, 6, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.moveTo(hx - 13, hy + 50);
        ctx.quadraticCurveTo(hx, hy + 56, hx + 13, hy + 50);
        ctx.stroke();
      }
    }

    drawHairCrown(ctx) {
      const hx = CX + this.headOffsetX;
      const hy = CY + this.headOffsetY;
      // Blend crown color from bangs average
      const bangs = this.strands.filter((s) => s.zone === 'bangs');
      let avgBlend = 0;
      let dyeHex = this.stage.baseColor;
      for (const b of bangs) {
        avgBlend += b.dyeBlend;
        if (b.dyeBlend > 0.2) dyeHex = b.dyeHex;
      }
      avgBlend /= bangs.length || 1;
      const crownColor = mixHex(this.stage.baseColor, dyeHex, avgBlend);

      ctx.save();
      ctx.fillStyle = crownColor;
      ctx.strokeStyle = darkenHex(this.stage.baseColor, 0.35);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(hx, hy - 14, 98, 92, 0, Math.PI * 1.0, Math.PI * 2.0);
      ctx.quadraticCurveTo(hx, hy - 62, hx - 98, hy - 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glossy hair highlight arc
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(hx, hy - 18, 72, 66, 0, Math.PI * 1.24, Math.PI * 1.72);
      ctx.stroke();

      // Hairpin accessory
      if (this.stage.accessory === 'hairpin') {
        ctx.fillStyle = '#F2C94C';
        ctx.strokeStyle = '#9B7514';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(hx + 46, hy - 72, 26, 8, 4);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    drawStrandZone(ctx, zone) {
      const list = this.strands.filter((s) => s.zone === zone);
      for (const s of list) {
        const { rootX, rootY, tipX, tipY } = this.getStrandTip(s);
        const w = s.width * (0.45 + 0.55 * s.density);
        const alpha = zone === 'bangs' ? clamp(0.28 + s.density * 0.72, 0.28, 1) : 0.98;

        ctx.save();
        ctx.globalAlpha = alpha;

        // Shaved buzz stubble visual when very short in side zone
        if (s.length <= 2.8 && (zone === 'left' || zone === 'right')) {
          ctx.fillStyle = lightenHex(s.baseColor, 0.25);
          ctx.globalAlpha = 0.45;
          ctx.beginPath();
          ctx.roundRect(rootX - 5, rootY, 10, s.length * PX_PER_CM, 4);
          ctx.fill();
          ctx.restore();
          continue;
        }

        const ctrlX = (rootX + tipX) * 0.5 + (zone === 'left' ? -s.curl * 20 : zone === 'right' ? s.curl * 20 : 0);
        const ctrlY = (rootY + tipY) * 0.52;

        ctx.lineCap = 'round';
        ctx.lineWidth = w;
        ctx.strokeStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(rootX, rootY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
        ctx.stroke();

        // Subtle inner shadow / sheen per strand for rich depth
        ctx.lineWidth = Math.max(1.4, w * 0.22);
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.beginPath();
        ctx.moveTo(rootX - w * 0.14, rootY + 6);
        ctx.quadraticCurveTo(ctrlX - w * 0.14, ctrlY, tipX - w * 0.1, tipY - 6);
        ctx.stroke();

        // Subtle red warning tip if overcut
        if (s.overcutFlag && s.length < s.targetLen - s.tol) {
          ctx.strokeStyle = 'rgba(217, 56, 58, 0.85)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(tipX - 4, tipY);
          ctx.lineTo(tipX + 4, tipY);
          ctx.stroke();
        }

        ctx.restore();
      }
    }

    drawGuides(ctx) {
      const alpha = this.stage.guideAlpha ?? 0.85;
      const z = this.stage.zones;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 2.2;

      // Bangs cut guide
      if (z.bangs && z.bangs.mustCut) {
        const y = 189 + z.bangs.targetLen * PX_PER_CM + this.headOffsetY;
        ctx.strokeStyle = '#D9383A';
        ctx.beginPath();
        ctx.moveTo(CX - 66 + this.headOffsetX, y);
        ctx.lineTo(CX + 66 + this.headOffsetX, y);
        ctx.stroke();

        // Label badge
        ctx.setLineDash([]);
        ctx.fillStyle = '#D9383A';
        ctx.beginPath();
        ctx.roundRect(CX + 72 + this.headOffsetX, y - 11, 78, 22, 11);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 11px sans-serif';
        const cutCm = (z.bangs.startLen - z.bangs.targetLen).toFixed(1);
        ctx.fillText(`목표 -${cutCm}cm`, CX + 81 + this.headOffsetX, y + 4);
        ctx.setLineDash([6, 5]);
      }

      // Left / Right guides
      if (z.left && z.left.mustCut) {
        const yL = 214 + z.left.targetLen * PX_PER_CM + this.headOffsetY;
        ctx.strokeStyle = z.left.buzzZone ? '#2357A6' : '#D9383A';
        ctx.beginPath();
        ctx.moveTo(CX - 118 + this.headOffsetX, yL);
        ctx.lineTo(CX - 62 + this.headOffsetX, yL);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = z.left.buzzZone ? '#2357A6' : '#D9383A';
        ctx.beginPath();
        ctx.roundRect(CX - 194 + this.headOffsetX, yL - 11, 68, 22, 11);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 10.5px sans-serif';
        ctx.fillText(z.left.buzzZone ? '투블럭 밀기' : '옆머리 선', CX - 187 + this.headOffsetX, yL + 4);
        ctx.setLineDash([6, 5]);
      }

      if (z.right && z.right.mustCut) {
        const yR = 214 + z.right.targetLen * PX_PER_CM + this.headOffsetY;
        ctx.strokeStyle = z.right.buzzZone ? '#2357A6' : '#D9383A';
        ctx.beginPath();
        ctx.moveTo(CX + 62 + this.headOffsetX, yR);
        ctx.lineTo(CX + 118 + this.headOffsetX, yR);
        ctx.stroke();
      }

      // Back hair guide
      if (z.back && z.back.mustCut) {
        const yB = 234 + z.back.targetLen * PX_PER_CM + this.headOffsetY;
        ctx.strokeStyle = '#386B5E';
        ctx.beginPath();
        ctx.moveTo(CX - 108 + this.headOffsetX, yB);
        ctx.lineTo(CX + 108 + this.headOffsetX, yB);
        ctx.stroke();
      }

      ctx.restore();
    }

    drawClippingsAndParticles(ctx) {
      for (const c of this.clippings) {
        ctx.save();
        ctx.globalAlpha = clamp(c.life, 0, 1);
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.strokeStyle = c.color;
        ctx.lineWidth = c.w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-c.len * 0.5, 0);
        ctx.lineTo(c.len * 0.5, 0);
        ctx.stroke();
        ctx.restore();
      }

      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1) * 0.75;
        if (p.kind === 'wind') {
          ctx.strokeStyle = '#E8A838';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 0.25, p.y + p.vy * 0.25);
          ctx.stroke();
        } else if (p.kind === 'dye') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    drawToolCursor(ctx) {
      const x = this.pointer.x;
      const y = this.pointer.y;
      ctx.save();
      ctx.translate(x, y);

      if (this.tool === 'scissors' || this.tool === 'thinning') {
        const angle = this.pointer.down ? 0.14 : 0.36;
        ctx.strokeStyle = this.tool === 'thinning' ? '#386B5E' : '#2B2420';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-16, -angle * 18);
        ctx.lineTo(14, angle * 10);
        ctx.moveTo(-16, angle * 18);
        ctx.lineTo(14, -angle * 10);
        ctx.stroke();
        ctx.fillStyle = '#C9963B';
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.tool === 'clipper') {
        const vib = this.pointer.down ? (Math.random() - 0.5) * 3 : 0;
        ctx.translate(vib, vib);
        ctx.fillStyle = '#2357A6';
        ctx.strokeStyle = '#182438';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-14, -10, 28, 34, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#D7DCE3';
        ctx.fillRect(-15, -15, 30, 8);
      } else if (this.tool === 'dryer') {
        ctx.fillStyle = '#D9383A';
        ctx.strokeStyle = '#2B2420';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-16, -12, 30, 18, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F3C75F';
        ctx.fillRect(-22, -9, 7, 12);
      } else if (this.tool === 'dye') {
        ctx.fillStyle = '#2B2420';
        ctx.fillRect(-4, 0, 8, 26);
        ctx.fillStyle = this.dyeColor;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-12, -14, 24, 16, 4);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }

    // Export a crisp snapshot of the current mirror canvas for the 1080x1350 license!
    capturePortraitSnapshot() {
      const snap = document.createElement('canvas');
      snap.width = LOGICAL_W;
      snap.height = LOGICAL_H;
      const sctx = snap.getContext('2d');
      const prevGuide = this.showGuide;
      const prevInside = this.pointer.inside;
      this.showGuide = false;
      this.pointer.inside = false;
      this.draw();
      sctx.drawImage(this.canvas, 0, 0, LOGICAL_W, LOGICAL_H);
      this.showGuide = prevGuide;
      this.pointer.inside = prevInside;
      return snap;
    }

    loop(now) {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.update(dt);
      this.draw();
      requestAnimationFrame((t) => this.loop(t));
    }
  }

  window.HairEngine = HairEngine;
})();
