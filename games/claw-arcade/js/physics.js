(function () {
  'use strict';
  const CA = (window.ClawArcade = window.ClawArcade || {});

  const WORLD = {
    width: 540,
    height: 620,
    leftWall: 20,
    rightWall: 520,
    railY: 44,
    floorY: 576,
    chuteRightX: 136,
    chuteWallHalfW: 7,
    chuteDropX: 76,
    minRailX: 72,
    maxRailX: 472,
    minCable: 44,
    maxCable: 478
  };

  class PhysicsEngine {
    constructor(callbacks) {
      this.cb = callbacks || {};
      this.stage = null;
      this.bodies = [];
      this.nextBodyId = 1;
      this.time = 0;

      this.claw = {
        railX: 280,
        railVx: 0,
        cableLen: WORLD.minCable,
        swingAngle: 0,
        swingVel: 0,
        openRatio: 0.75, // 0 = closed, 1 = wide open
        state: 'READY',  // READY, DROPPING, TIMING, CLOSING, LIFTING, RETURNING, RELEASING, SETTLING
        stateTimer: 0,
        timingPhase: 0,
        timingVal: 0.5,
        gripPower: 0.8,
        gripLabel: 'GOOD',
        heldBody: null,
        grabOffsetX: 0,
        grabOffsetY: 0,
        holdStrength: 1,
        slipTimer: 0,
        slippedThisTurn: false,
        stopRequested: false,
        headX: 280,
        headY: WORLD.railY + WORLD.minCable
      };

      this.shakeEffect = {
        timer: 0,
        intensity: 0,
        cooldown: 0,
        warningCount: 0
      };

      this.collectedThisStage = [];
      this.pendingDropCheck = false;
    }

    loadStage(stage) {
      this.stage = stage;
      this.bodies = [];
      this.collectedThisStage = [];
      this.nextBodyId = 1;

      this.claw.railX = 270;
      this.claw.railVx = 0;
      this.claw.cableLen = WORLD.minCable;
      this.claw.swingAngle = 0;
      this.claw.swingVel = 0;
      this.claw.openRatio = 0.75;
      this.claw.state = 'READY';
      this.claw.stateTimer = 0;
      this.claw.heldBody = null;
      this.claw.stopRequested = false;
      this.updateClawHead();

      this.shakeEffect.timer = 0;
      this.shakeEffect.intensity = 0;
      this.shakeEffect.cooldown = 0;
      this.shakeEffect.warningCount = 0;

      stage.spawns.forEach((sp) => {
        const def = CA.Prizes.MAP[sp.id];
        if (!def) return;
        this.spawnBody(def, sp.x, sp.y);
      });

      // Settle initial physics quietly for a few frames so towers rest cleanly
      for (let i = 0; i < 18; i++) {
        this.stepBodies(1 / 60, true);
      }
    }

    spawnBody(def, x, y) {
      const body = {
        uid: this.nextBodyId++,
        def,
        x,
        y,
        vx: 0,
        vy: 0,
        angle: (Math.random() - 0.5) * 0.08,
        angVel: 0,
        r: def.radius,
        mass: def.mass || 1,
        invMass: 1 / (def.mass || 1),
        friction: def.friction || 0.5,
        restitution: def.restitution || 0.25,
        slip: def.slip || 0.2,
        comY: def.comY || 0,
        inChute: false,
        scored: false,
        fallingOut: false,
        wobble: 0
      };
      this.bodies.push(body);
      return body;
    }

    updateClawHead() {
      const c = this.claw;
      c.headX = c.railX + Math.sin(c.swingAngle) * c.cableLen;
      c.headY = WORLD.railY + Math.cos(c.swingAngle) * c.cableLen;
    }

    getProngTips() {
      const c = this.claw;
      const spread = 12 + c.openRatio * 27; // 12px closed -> 39px open
      const drop = 44 - c.openRatio * 7;
      const cos = Math.cos(c.swingAngle);
      const sin = Math.sin(c.swingAngle);
      // Left tip in local coords: (-spread, drop), Right tip: (spread, drop)
      return {
        left: {
          x: c.headX + (-spread * cos - drop * sin),
          y: c.headY + (-spread * sin + drop * cos)
        },
        right: {
          x: c.headX + (spread * cos - drop * sin),
          y: c.headY + (spread * sin + drop * cos)
        },
        center: {
          x: c.headX - (drop - 8) * sin,
          y: c.headY + (drop - 8) * cos
        }
      };
    }

    // Player actions
    pressAction(canSpendCoin) {
      const c = this.claw;
      if (c.state === 'READY') {
        if (canSpendCoin && !canSpendCoin()) return false;
        c.state = 'DROPPING';
        c.stateTimer = 0;
        c.stopRequested = false;
        c.openRatio = 1.0;
        c.slippedThisTurn = false;
        if (this.cb.onDropStart) this.cb.onDropStart();
        return true;
      }
      if (c.state === 'DROPPING') {
        // Early stop at custom height once halfway down (prevents accidental double-tap at ceiling!)
        if (c.cableLen > 240) {
          this.enterTimingState();
          return true;
        }
        return false;
      }
      if (c.state === 'TIMING') {
        this.lockGripTiming(false);
        return true;
      }
      return false;
    }

    enterTimingState() {
      const c = this.claw;
      c.state = 'TIMING';
      c.stateTimer = 0;
      c.timingPhase = -Math.PI / 2; // sweeps cleanly from left -> gold center -> right
      c.timingVal = 0.0;
      if (this.cb.onTimingStart) this.cb.onTimingStart();
    }

    lockGripTiming(timedOut) {
      const c = this.claw;
      if (c.state !== 'TIMING') return;
      let val = c.timingVal;
      let power = 0.72;
      let label = 'GOOD';
      let quality = 'good';

      if (timedOut) {
        // Friendly auto-lock so casual 1-tap play still feels fun
        power = 0.74;
        label = 'AUTO GRIP';
        quality = 'good';
      } else {
        const dist = Math.abs(val - 0.5);
        if (dist <= 0.14) {
          power = 1.0;
          label = 'PERFECT!';
          quality = 'perfect';
        } else if (dist <= 0.28) {
          power = 0.84;
          label = 'GOOD!';
          quality = 'good';
        } else {
          power = 0.58;
          label = 'WEAK...';
          quality = 'weak';
        }
      }

      c.gripPower = power;
      c.gripLabel = label;
      c.state = 'CLOSING';
      c.stateTimer = 0;
      if (this.cb.onClamp) this.cb.onClamp(quality, label, power, c.headX, c.headY);
    }

    triggerShake() {
      if (this.shakeEffect.cooldown > 0) return false;
      this.shakeEffect.timer = 0.42;
      this.shakeEffect.intensity = 10;
      this.shakeEffect.cooldown = 0.75;
      this.shakeEffect.warningCount++;

      // Apply leftward + slight upward cabinet jolt to all prizes!
      const wallTopY = WORLD.floorY - this.stage.chuteWallHeight;
      this.bodies.forEach((b) => {
        if (b.scored || b === this.claw.heldBody) return;
        const nearChute = b.x < WORLD.chuteRightX + 120;
        const highUp = b.y < wallTopY + 35;
        const leftBoost = nearChute ? -155 : -105;
        const upBoost = highUp ? -165 : -130;
        b.vx += (leftBoost + (Math.random() - 0.5) * 45) * b.invMass;
        b.vy += (upBoost + (Math.random() - 0.5) * 30) * b.invMass;
        b.angVel += (-3.5 - Math.random() * 2.5) * b.invMass;
      });

      // Also swing the claw towards the chute!
      this.claw.swingVel -= 2.3;

      if (this.cb.onShake) {
        this.cb.onShake(this.shakeEffect.warningCount);
      }
      return true;
    }

    attemptGrab() {
      const c = this.claw;
      const tips = this.getProngTips();
      const cx = tips.center.x;
      const cy = tips.center.y;

      let best = null;
      let bestScore = Infinity;
      let nudgedAny = false;

      this.bodies.forEach((b) => {
        if (b.scored || b.fallingOut) return;
        const dx = b.x - cx;
        const dy = b.y - cy;
        const dist = Math.hypot(dx, dy);
        const reach = b.r + 28;

        if (dist <= reach && Math.abs(dx) <= b.r + 18 && dy >= -b.r - 16 && dy <= b.r + 28) {
          const score = Math.abs(dx) * 1.3 + Math.abs(dy) * 0.7;
          if (score < bestScore) {
            bestScore = score;
            best = b;
          }
        } else if (dist <= b.r + 48) {
          // Prong edge push (밀치기!)
          const dir = dx < 0 ? -1 : 1;
          // If claw is to the right of the prize, closing right prong nudges it left toward chute!
          const pushX = dir * 135 * c.gripPower * b.invMass;
          const pushY = -55 * b.invMass;
          b.vx += pushX;
          b.vy += pushY;
          b.angVel += dir * 3.2 * b.invMass;
          nudgedAny = true;
        }
      });

      if (best) {
        const dx = best.x - cx;
        const dy = best.y - cy;
        const offCenterRatio = Math.min(1, Math.abs(dx) / (best.r + 14));

        // If very off-center and weak grip, instead of lifting cleanly, do a strong push/tip!
        if (offCenterRatio > 0.74 && c.gripPower < 0.7) {
          const pushDir = dx < 0 ? -1 : 1;
          best.vx += pushDir * 190 * best.invMass;
          best.vy -= 85 * best.invMass;
          best.angVel += pushDir * 5.0 * best.invMass;
          if (this.cb.onNudge) this.cb.onNudge(best.x, best.y, '밀치기!');
          return;
        }

        // Attach prize to claw!
        c.heldBody = best;
        c.grabOffsetX = Math.max(-14, Math.min(14, dx * 0.55));
        c.grabOffsetY = Math.max(-6, Math.min(14, dy * 0.45));

        // Calculate hold strength based on grip timing, stage claw strength, mass, slipperiness, and COM offset
        const stageStr = this.stage.clawStrength || 1.0;
        const rawStrength =
          c.gripPower * stageStr * 1.24 -
          best.slip * 0.34 -
          offCenterRatio * 0.25 -
          Math.max(0, best.mass - 1.15) * 0.2;

        c.holdStrength = Math.max(0.22, Math.min(1.25, rawStrength));
        c.slipTimer = 0;

        // Tilt held prize realistically by center-of-mass off-center torque
        best.angVel = (dx / Math.max(12, best.r)) * 2.5;
        best.vx = 0;
        best.vy = 0;
      } else if (nudgedAny) {
        if (this.cb.onNudge) this.cb.onNudge(cx, cy, '밀치기 톡!');
      }
    }

    releaseHeldPrize(isSlip) {
      const c = this.claw;
      const b = c.heldBody;
      if (!b) return;
      c.heldBody = null;
      // Inherit crane velocity + pendulum swing tangential velocity!
      const tangVx = Math.cos(c.swingAngle) * c.swingVel * c.cableLen * 0.65;
      b.vx = c.railVx * 0.75 + tangVx + (isSlip ? (Math.random() - 0.5) * 40 : 0);
      b.vy = isSlip ? 45 : 25;
      b.angVel += c.swingVel * 2.2;
      if (isSlip) {
        c.slippedThisTurn = true;
        if (this.cb.onSlip) this.cb.onSlip(b.x, b.y);
      } else {
        if (this.cb.onRelease) this.cb.onRelease();
      }
    }

    step(dt, inputDir) {
      const clampedDt = Math.min(dt, 0.033);
      this.time += clampedDt;

      if (this.shakeEffect.timer > 0) {
        this.shakeEffect.timer = Math.max(0, this.shakeEffect.timer - clampedDt);
      }
      if (this.shakeEffect.cooldown > 0) {
        this.shakeEffect.cooldown = Math.max(0, this.shakeEffect.cooldown - clampedDt);
      }

      this.stepClaw(clampedDt, inputDir);

      // Sub-step rigid body physics for rock-solid stacking & zero tunneling
      const subSteps = 3;
      const subDt = clampedDt / subSteps;
      for (let i = 0; i < subSteps; i++) {
        this.stepBodies(subDt, false);
      }
    }

    stepClaw(dt, inputDir) {
      const c = this.claw;
      const prevVx = c.railVx;

      if (c.state === 'READY') {
        const targetVx = (inputDir || 0) * 205;
        c.railVx += (targetVx - c.railVx) * Math.min(1, dt * 15);
        c.railX += c.railVx * dt;
        if (c.railX < WORLD.minRailX) {
          c.railX = WORLD.minRailX;
          c.railVx = 0;
        } else if (c.railX > WORLD.maxRailX) {
          c.railX = WORLD.maxRailX;
          c.railVx = 0;
        }
        c.openRatio += (0.78 - c.openRatio) * Math.min(1, dt * 8);
      } else if (c.state === 'DROPPING') {
        c.railVx *= Math.pow(0.05, dt);
        c.railX = Math.max(WORLD.minRailX, Math.min(WORLD.maxRailX, c.railX + c.railVx * dt));
        c.openRatio += (1.0 - c.openRatio) * Math.min(1, dt * 10);
        c.cableLen += 265 * dt;
        this.updateClawHead();

        // Check collision with chute divider top, ramps, floor, or prizes!
        let hitSomething = false;
        const tips = this.getProngTips();
        const wallTopY = WORLD.floorY - this.stage.chuteWallHeight;

        // Allow claw basket to reach down to cup floor prizes deeply (floorY = 576)
        const maxAllowedY = WORLD.floorY - 22;
        if (tips.center.y >= maxAllowedY || c.cableLen >= WORLD.maxCable) {
          hitSomething = true;
        }

        // Check guard bar collision
        if (this.stage.guardBar) {
          const gb = this.stage.guardBar;
          if (
            Math.hypot(tips.center.x - gb.x, tips.center.y - gb.y) < gb.r + 14 ||
            Math.hypot(tips.left.x - gb.x, tips.left.y - gb.y) < gb.r + 8 ||
            Math.hypot(tips.right.x - gb.x, tips.right.y - gb.y) < gb.r + 8
          ) {
            hitSomething = true;
          }
        }

        // Check chute divider wall top collision (only stop if claw center directly hits the 14px acrylic lip)
        if (
          Math.abs(tips.center.x - WORLD.chuteRightX) < 10 &&
          tips.center.y >= wallTopY - 4
        ) {
          hitSomething = true;
        }

        // Check ramp collision
        (this.stage.ramps || []).forEach((ramp) => {
          const dist = pointToSegmentDist(tips.center.x, tips.center.y, ramp.x1, ramp.y1, ramp.x2, ramp.y2);
          if (dist < 14) hitSomething = true;
        });

        // Check prize contact: let open prongs wrap around prize sides until claw hub nears prize top!
        for (let i = 0; i < this.bodies.length; i++) {
          const b = this.bodies[i];
          if (b.scored || b.fallingOut) continue;
          const dx = b.x - tips.center.x;
          const dy = b.y - tips.center.y;
          // Stop once the basket center wraps down to prize center-upper body
          if (Math.abs(dx) < b.r + 10 && dy <= 6 && dy >= -b.r) {
            hitSomething = true;
            break;
          }
          // Prong side brush -> realistic nudge!
          const distL = Math.hypot(b.x - tips.left.x, b.y - tips.left.y);
          const distR = Math.hypot(b.x - tips.right.x, b.y - tips.right.y);
          if (distL < b.r + 3) {
            b.vx -= 34 * b.invMass;
            b.angVel -= 1.1 * b.invMass;
          }
          if (distR < b.r + 3) {
            b.vx += 34 * b.invMass;
            b.angVel += 1.1 * b.invMass;
          }
        }

        if (hitSomething) {
          this.enterTimingState();
        }
      } else if (c.state === 'TIMING') {
        c.railVx *= Math.pow(0.02, dt);
        c.stateTimer += dt;
        const speed = 3.2 * (this.stage.timingSpeed || 1.0);
        c.timingPhase += dt * speed;
        // Smooth ping-pong [0..1]
        c.timingVal = 0.5 + 0.5 * Math.sin(c.timingPhase);
        if (c.stateTimer >= 1.12) {
          this.lockGripTiming(true);
        }
      } else if (c.state === 'CLOSING') {
        c.stateTimer += dt;
        const targetOpen = c.heldBody ? 0.24 : 0.08;
        c.openRatio += (targetOpen - c.openRatio) * Math.min(1, dt * 16);
        if (c.stateTimer >= 0.24) {
          this.attemptGrab();
          c.state = 'LIFTING';
          c.stateTimer = 0;
        }
      } else if (c.state === 'LIFTING') {
        c.stateTimer += dt;
        const liftSpeed = c.heldBody ? Math.max(150, 215 / Math.sqrt(c.heldBody.mass)) : 260;
        c.cableLen -= liftSpeed * dt;
        const targetOpen = c.heldBody ? 0.26 : 0.1;
        c.openRatio += (targetOpen - c.openRatio) * Math.min(1, dt * 10);

        // Slip check for weak/slippery/off-center grabs
        if (c.heldBody && c.holdStrength < 0.62) {
          c.slipTimer += dt;
          c.heldBody.wobble = Math.sin(this.time * 42) * 0.18;
          // Higher chance to slip mid-lift if grip was weak or prize very heavy/slippery
          if (c.slipTimer > 0.42 && c.cableLen < WORLD.maxCable - 90) {
            const slipProb = (0.64 - c.holdStrength) * 1.9 * dt;
            if (Math.random() < slipProb) {
              this.releaseHeldPrize(true);
            }
          }
        }

        if (c.cableLen <= WORLD.minCable) {
          c.cableLen = WORLD.minCable;
          c.state = 'RETURNING';
          c.stateTimer = 0;
        }
      } else if (c.state === 'RETURNING') {
        const dx = WORLD.chuteDropX - c.railX;
        const returnSpeed = 225;
        if (Math.abs(dx) <= 4) {
          c.railX = WORLD.chuteDropX;
          c.railVx = 0;
          c.state = 'RELEASING';
          c.stateTimer = 0;
          if (c.heldBody) {
            this.releaseHeldPrize(false);
          } else if (this.cb.onRelease) {
            this.cb.onRelease();
          }
        } else {
          const dir = Math.sign(dx);
          c.railVx = dir * returnSpeed;
          c.railX += c.railVx * dt;

          // Slight slip risk on sudden acceleration if grip is shaky
          if (c.heldBody && c.holdStrength < 0.54) {
            c.heldBody.wobble = Math.sin(this.time * 46) * 0.2;
            if (Math.random() < (0.56 - c.holdStrength) * 0.85 * dt) {
              this.releaseHeldPrize(true);
            }
          }
        }
      } else if (c.state === 'RELEASING') {
        c.stateTimer += dt;
        c.openRatio += (1.0 - c.openRatio) * Math.min(1, dt * 12);
        if (c.stateTimer >= 0.42) {
          c.state = 'SETTLING';
          c.stateTimer = 0;
        }
      } else if (c.state === 'SETTLING') {
        c.stateTimer += dt;
        c.openRatio += (0.78 - c.openRatio) * Math.min(1, dt * 8);
        // Glide rail smoothly back out of chute area so next aim starts comfortably
        if (c.railX < 185) {
          c.railVx = 165;
          c.railX = Math.min(185, c.railX + c.railVx * dt);
        } else {
          c.railVx = 0;
        }
        const anyFast = this.bodies.some(
          (b) => !b.scored && (Math.hypot(b.vx, b.vy) > 48 || b.inChute)
        );
        if ((c.stateTimer > 0.6 && !anyFast) || c.stateTimer > 1.6) {
          c.railVx = 0;
          c.state = 'READY';
          c.stateTimer = 0;
          if (this.cb.onTurnComplete) this.cb.onTurnComplete();
        }
      }

      // Pendulum physics for crane cable & claw!
      const railAccel = (c.railVx - prevVx) / Math.max(0.008, dt);
      const effLen = Math.max(60, c.cableLen);
      const gravity = 1150;
      const angAccel = -(gravity / effLen) * Math.sin(c.swingAngle) - (railAccel / effLen) * Math.cos(c.swingAngle) * 0.36;
      c.swingVel += angAccel * dt;
      // Realistic cable-extension Coriolis damping so deep drops stay controllable while keeping lively top sway
      const dampBase = (c.state === 'DROPPING' || c.state === 'TIMING') ? 0.04 : 0.18;
      c.swingVel *= Math.pow(dampBase, dt);
      c.swingAngle += c.swingVel * dt;
      if (c.state === 'DROPPING' || c.state === 'TIMING') {
        c.swingAngle *= Math.pow(0.28, dt);
      }
      c.swingAngle = Math.max(-0.46, Math.min(0.46, c.swingAngle));

      this.updateClawHead();

      // Update held prize position to follow claw basket
      if (c.heldBody) {
        const tips = this.getProngTips();
        const b = c.heldBody;
        const targetX = tips.center.x + c.grabOffsetX;
        const targetY = tips.center.y + c.grabOffsetY + 2;
        b.x += (targetX - b.x) * Math.min(1, dt * 28);
        b.y += (targetY - b.y) * Math.min(1, dt * 28);
        b.vx = 0;
        b.vy = 0;
        const desiredAngle = c.swingAngle * 1.15 + (c.grabOffsetX / Math.max(18, b.r)) * 0.35 + (b.wobble || 0);
        b.angle += (desiredAngle - b.angle) * Math.min(1, dt * 14);
        b.angVel = 0;
      }
    }

    stepBodies(dt, silent) {
      const gravity = 860;
      const wallTopY = WORLD.floorY - this.stage.chuteWallHeight;
      const wallLeft = WORLD.chuteRightX - WORLD.chuteWallHalfW;
      const wallRight = WORLD.chuteRightX + WORLD.chuteWallHalfW;

      // Integrate velocities and positions
      for (let i = 0; i < this.bodies.length; i++) {
        const b = this.bodies[i];
        if (b.scored || b === this.claw.heldBody) continue;

        b.vy += gravity * dt;

        // Center-of-mass self-righting / tipping torque!
        // Positive comY = bottom heavy (stabilizes upright); negative comY = top heavy (tips easily!)
        const comTorque = -Math.sin(b.angle) * (b.comY * 0.95);
        b.angVel += comTorque * dt;

        // Mild air drag
        b.vx *= Math.pow(0.86, dt);
        b.vy *= Math.pow(0.96, dt);
        b.angVel *= Math.pow(0.32, dt);

        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.angVel * dt;

        // Left & Right outer glass walls
        if (b.x - b.r < WORLD.leftWall) {
          b.x = WORLD.leftWall + b.r;
          if (b.vx < -45 && !silent && this.cb.onBump) this.cb.onBump(Math.abs(b.vx) / 300);
          b.vx = Math.abs(b.vx) * b.restitution;
        }
        if (b.x + b.r > WORLD.rightWall) {
          b.x = WORLD.rightWall - b.r;
          if (b.vx > 45 && !silent && this.cb.onBump) this.cb.onBump(Math.abs(b.vx) / 300);
          b.vx = -Math.abs(b.vx) * b.restitution;
        }

        // Ceiling
        if (b.y - b.r < WORLD.railY + 20) {
          b.y = WORLD.railY + 20 + b.r;
          b.vy = Math.abs(b.vy) * 0.3;
        }

        // Floor (ONLY right of the chute divider! Chute on left is open!)
        if (b.x > wallLeft && b.y + b.r > WORLD.floorY) {
          b.y = WORLD.floorY - b.r;
          if (b.vy > 60 && !silent && this.cb.onBump) this.cb.onBump(Math.abs(b.vy) / 360);
          b.vy = -Math.abs(b.vy) * b.restitution;
          if (Math.abs(b.vy) < 18) b.vy = 0;
          // Floor rolling friction
          b.vx *= Math.max(0.4, 1 - b.friction * 5.2 * dt);
          b.angVel += (b.vx / Math.max(16, b.r) - b.angVel) * Math.min(1, dt * 8);
        }

        // Chute Divider Wall (rounded top cap so prizes can balance & tip over!)
        // 1) Top rounded cap circle at (WORLD.chuteRightX, wallTopY) with radius chuteWallHalfW
        this.resolveCircleObstacle(b, WORLD.chuteRightX, wallTopY, WORLD.chuteWallHalfW, silent);

        // 2) Vertical wall sides below wallTopY
        if (b.y > wallTopY) {
          if (b.x > WORLD.chuteRightX && b.x - b.r < wallRight) {
            b.x = wallRight + b.r;
            if (b.vx < -45 && !silent && this.cb.onBump) this.cb.onBump(Math.abs(b.vx) / 300);
            b.vx = Math.abs(b.vx) * b.restitution;
          } else if (b.x <= WORLD.chuteRightX && b.x + b.r > wallLeft) {
            b.x = wallLeft - b.r;
            b.vx = -Math.abs(b.vx) * 0.25;
          }
        }

        // Stage Guard Bar (Stage 9 & 10)
        if (this.stage.guardBar) {
          const gb = this.stage.guardBar;
          this.resolveCircleObstacle(b, gb.x, gb.y, gb.r, silent);
        }

        // Stage Ramps (Stage 3, 8, 10)
        const ramps = this.stage.ramps || [];
        for (let r = 0; r < ramps.length; r++) {
          this.resolveSegmentObstacle(b, ramps[r], silent);
        }

        // Check Chute Sensor!
        if (b.x < wallLeft - 2 && b.y > wallTopY + 12) {
          b.inChute = true;
          b.fallingOut = true;
          // Guide smoothly down chute
          if (b.y > WORLD.floorY + 10) {
            b.scored = true;
            this.collectedThisStage.push(b.def);
            if (!silent && this.cb.onPrizeScored) {
              this.cb.onPrizeScored(b.def, b.x, WORLD.floorY - 12);
            }
          }
        }
      }

      // Prize-to-Prize collisions
      for (let i = 0; i < this.bodies.length; i++) {
        const a = this.bodies[i];
        if (a.scored || a === this.claw.heldBody) continue;
        for (let j = i + 1; j < this.bodies.length; j++) {
          const b = this.bodies[j];
          if (b.scored || b === this.claw.heldBody) continue;

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = a.r + b.r - 2; // slight plush squish overlap
          const distSq = dx * dx + dy * dy;
          if (distSq >= minDist * minDist || distSq < 0.0001) continue;

          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;

          const totalInvMass = a.invMass + b.invMass;
          const sep = overlap / totalInvMass;
          a.x -= nx * sep * a.invMass;
          a.y -= ny * sep * a.invMass;
          b.x += nx * sep * b.invMass;
          b.y += ny * sep * b.invMass;

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;
          if (velAlongNormal > 0) continue;

          const e = Math.min(a.restitution, b.restitution);
          const impulse = (-(1 + e) * velAlongNormal) / totalInvMass;
          a.vx -= impulse * nx * a.invMass;
          a.vy -= impulse * ny * a.invMass;
          b.vx += impulse * nx * b.invMass;
          b.vy += impulse * ny * b.invMass;

          // Tangential friction & spin
          const tx = -ny;
          const ty = nx;
          const vt = rvx * tx + rvy * ty;
          const mu = (a.friction + b.friction) * 0.32;
          const jt = Math.max(-impulse * mu, Math.min(impulse * mu, -vt / totalInvMass));
          a.vx -= jt * tx * a.invMass;
          a.vy -= jt * ty * a.invMass;
          b.vx += jt * tx * b.invMass;
          b.vy += jt * ty * b.invMass;

          a.angVel -= (jt / Math.max(18, a.r)) * 0.4;
          b.angVel += (jt / Math.max(18, b.r)) * 0.4;

          if (!silent && Math.abs(velAlongNormal) > 95 && this.cb.onBump) {
            this.cb.onBump(Math.abs(velAlongNormal) / 340);
          }
        }
      }
    }

    resolveCircleObstacle(b, ox, oy, or, silent) {
      const dx = b.x - ox;
      const dy = b.y - oy;
      const minDist = b.r + or;
      const distSq = dx * dx + dy * dy;
      if (distSq >= minDist * minDist || distSq < 0.0001) return;
      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = minDist - dist;
      b.x += nx * overlap;
      b.y += ny * overlap;

      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) {
        if (!silent && Math.abs(vn) > 70 && this.cb.onBump) this.cb.onBump(Math.abs(vn) / 320);
        b.vx -= (1 + b.restitution) * vn * nx;
        b.vy -= (1 + b.restitution) * vn * ny;
        // Rolling nudge over lip
        const tx = -ny;
        const ty = nx;
        const vt = b.vx * tx + b.vy * ty;
        b.angVel += (vt / Math.max(16, b.r) - b.angVel) * 0.15;
      }
    }

    resolveSegmentObstacle(b, seg, silent) {
      const vx = seg.x2 - seg.x1;
      const vy = seg.y2 - seg.y1;
      const lenSq = vx * vx + vy * vy;
      if (lenSq < 0.001) return;
      let t = ((b.x - seg.x1) * vx + (b.y - seg.y1) * vy) / lenSq;
      t = Math.max(0, Math.min(1, t));
      const cx = seg.x1 + vx * t;
      const cy = seg.y1 + vy * t;
      this.resolveCircleObstacle(b, cx, cy, 6, silent);
    }
  }

  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const lenSq = vx * vx + vy * vy;
    let t = lenSq > 0 ? ((px - x1) * vx + (py - y1) * vy) / lenSq : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + vx * t), py - (y1 + vy * t));
  }

  CA.WORLD = WORLD;
  CA.PhysicsEngine = PhysicsEngine;
})();
