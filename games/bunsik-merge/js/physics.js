(() => {
  'use strict';

  const WORLD_W = 420;
  const WORLD_H = 580;
  const DANGER_Y = 94;
  const SPAWN_Y = 44;
  const GRAVITY = 1480;
  const SUBSTEPS = 8;
  const RESTITUTION = 0.22;
  const FRICTION = 0.36;
  const DANGER_LIMIT_SEC = 2.2;

  class PhysicsWorld {
    constructor(items, callbacks = {}) {
      this.items = items;
      this.onMerge = callbacks.onMerge || (() => {});
      this.onImpact = callbacks.onImpact || (() => {});
      this.bodies = [];
      this.nextId = 1;
      this.elapsed = 0;
      this.dangerTimer = 0;
      this.isDanger = false;
      this.gameOver = false;
    }

    reset() {
      this.bodies = [];
      this.nextId = 1;
      this.elapsed = 0;
      this.dangerTimer = 0;
      this.isDanger = false;
      this.gameOver = false;
    }

    spawnBody(tier, x, y, opts = {}) {
      const def = this.items[tier];
      const r = def.radius;
      const clampedX = Math.max(r + 1, Math.min(WORLD_W - r - 1, x));
      const clampedY = Math.min(WORLD_H - r - 1, y);
      const mass = r * r;
      const inertia = 0.5 * mass * r * r;

      const body = {
        id: this.nextId++,
        tier,
        x: clampedX,
        y: clampedY,
        vx: opts.vx || 0,
        vy: opts.vy || 0,
        angle: opts.angle !== undefined ? opts.angle : (Math.random() - 0.5) * 0.35,
        omega: opts.omega || 0,
        r,
        mass,
        invMass: 1 / mass,
        invInertia: 1 / inertia,
        merged: false,
        spawnTime: this.elapsed,
        graceUntil: this.elapsed + (opts.graceSec !== undefined ? opts.graceSec : 0.95),
        scale: opts.startScale !== undefined ? opts.startScale : 1,
        scaleVel: opts.scaleVel || 0,
        hitFlash: 0
      };
      this.bodies.push(body);
      return body;
    }

    // Raycast downward from (x, SPAWN_Y) to find landing Y for guideline preview
    findDropTargetY(x, radius) {
      let bestY = WORLD_H - radius;
      for (let i = 0; i < this.bodies.length; i++) {
        const b = this.bodies[i];
        const dx = x - b.x;
        const sumR = radius + b.r;
        if (Math.abs(dx) < sumR) {
          const dy = Math.sqrt(sumR * sumR - dx * dx);
          const contactY = b.y - dy;
          if (contactY >= SPAWN_Y && contactY < bestY) {
            bestY = contactY;
          }
        }
      }
      return bestY;
    }

    step(dt) {
      if (this.gameOver) return;

      const clampedDt = Math.min(dt, 0.04);
      this.elapsed += clampedDt;
      const subDt = clampedDt / SUBSTEPS;

      // Update spring pop animations
      for (let i = 0; i < this.bodies.length; i++) {
        const b = this.bodies[i];
        if (Math.abs(1 - b.scale) > 0.002 || Math.abs(b.scaleVel) > 0.002) {
          const force = (1 - b.scale) * 260;
          b.scaleVel = (b.scaleVel + force * clampedDt) * Math.exp(-13 * clampedDt);
          b.scale += b.scaleVel * clampedDt;
        } else {
          b.scale = 1;
          b.scaleVel = 0;
        }
        if (b.hitFlash > 0) {
          b.hitFlash = Math.max(0, b.hitFlash - clampedDt * 4);
        }
      }

      const pendingMerges = [];

      for (let s = 0; s < SUBSTEPS; s++) {
        // 1. Integrate velocities & positions
        for (let i = 0; i < this.bodies.length; i++) {
          const b = this.bodies[i];
          if (b.merged) continue;
          b.vy += GRAVITY * subDt;
          b.x += b.vx * subDt;
          b.y += b.vy * subDt;
          b.angle += b.omega * subDt;

          // Subtle damping for pile stability
          b.vx *= 0.9994;
          b.vy *= 0.9994;
          b.omega *= 0.9975;
        }

        // 2. Wall & Floor collisions
        for (let i = 0; i < this.bodies.length; i++) {
          const b = this.bodies[i];
          if (b.merged) continue;

          // Floor
          if (b.y + b.r > WORLD_H) {
            b.y = WORLD_H - b.r;
            if (b.vy > 0) {
              if (b.vy > 190 && s === 0) this.onImpact(b.vy);
              const e = b.vy > 48 ? RESTITUTION : 0;
              const jn = -(1 + e) * b.vy * b.mass;
              b.vy = -b.vy * e;

              const vt = b.vx - b.omega * b.r;
              const kt = b.invMass + (b.r * b.r) * b.invInertia;
              let jt = -vt / kt;
              const maxF = FRICTION * Math.abs(jn);
              if (jt > maxF) jt = maxF;
              if (jt < -maxF) jt = -maxF;
              b.vx += jt * b.invMass;
              b.omega -= (b.r * jt) * b.invInertia;
            }
            if (Math.abs(b.vy) < 4) b.vy = 0;
          }

          // Left wall
          if (b.x - b.r < 0) {
            b.x = b.r;
            if (b.vx < 0) {
              const e = b.vx < -48 ? RESTITUTION : 0;
              const jn = (1 + e) * (-b.vx) * b.mass;
              b.vx = -b.vx * e;

              const vt = b.vy - b.omega * b.r;
              const kt = b.invMass + (b.r * b.r) * b.invInertia;
              let jt = -vt / kt;
              const maxF = FRICTION * jn;
              if (jt > maxF) jt = maxF;
              if (jt < -maxF) jt = -maxF;
              b.vy += jt * b.invMass;
              b.omega -= (b.r * jt) * b.invInertia;
            }
          }

          // Right wall
          if (b.x + b.r > WORLD_W) {
            b.x = WORLD_W - b.r;
            if (b.vx > 0) {
              const e = b.vx > 48 ? RESTITUTION : 0;
              const jn = (1 + e) * b.vx * b.mass;
              b.vx = -b.vx * e;

              const vt = b.vy + b.omega * b.r;
              const kt = b.invMass + (b.r * b.r) * b.invInertia;
              let jt = -vt / kt;
              const maxF = FRICTION * jn;
              if (jt > maxF) jt = maxF;
              if (jt < -maxF) jt = -maxF;
              b.vy += jt * b.invMass;
              b.omega += (b.r * jt) * b.invInertia;
            }
          }
        }

        // 3. Circle-circle collisions & merge detection
        const len = this.bodies.length;
        for (let i = 0; i < len; i++) {
          const a = this.bodies[i];
          if (a.merged) continue;
          for (let j = i + 1; j < len; j++) {
            const b = this.bodies[j];
            if (b.merged) continue;

            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const minDist = a.r + b.r;
            const distSq = dx * dx + dy * dy;

            if (distSq >= minDist * minDist) continue;

            // Matching tier -> schedule merge immediately!
            if (a.tier === b.tier) {
              a.merged = true;
              b.merged = true;
              pendingMerges.push([a, b]);
              break;
            }

            let dist = Math.sqrt(distSq);
            let nx, ny;
            if (dist < 0.0001) {
              nx = 0;
              ny = -1;
              dist = 0.0001;
            } else {
              nx = dx / dist;
              ny = dy / dist;
            }

            const overlap = minDist - dist;
            const invMassSum = a.invMass + b.invMass;

            // Positional correction
            const slop = 0.2;
            const corr = Math.max(0, overlap - slop) / invMassSum * 0.72;
            a.x -= corr * a.invMass * nx;
            a.y -= corr * a.invMass * ny;
            b.x += corr * b.invMass * nx;
            b.y += corr * b.invMass * ny;

            // Contact velocity
            const rax = nx * a.r;
            const ray = ny * a.r;
            const rbx = -nx * b.r;
            const rby = -ny * b.r;

            const vax = a.vx - a.omega * ray;
            const vay = a.vy + a.omega * rax;
            const vbx = b.vx - b.omega * rby;
            const vby = b.vy + b.omega * rbx;

            const rvx = vbx - vax;
            const rvy = vby - vay;
            const vn = rvx * nx + rvy * ny;

            if (vn > 0) continue;

            if (vn < -220 && s === 0) {
              this.onImpact(-vn);
            }

            const e = vn < -46 ? RESTITUTION : 0;
            const jn = -(1 + e) * vn / invMassSum;

            a.vx -= jn * a.invMass * nx;
            a.vy -= jn * a.invMass * ny;
            b.vx += jn * b.invMass * nx;
            b.vy += jn * b.invMass * ny;

            // Tangential friction & spin
            const tx = -ny;
            const ty = nx;
            const vt = rvx * tx + rvy * ty;
            const kt = invMassSum + (a.r * a.r) * a.invInertia + (b.r * b.r) * b.invInertia;
            let jt = -vt / kt;
            const maxF = FRICTION * jn;
            if (jt > maxF) jt = maxF;
            if (jt < -maxF) jt = -maxF;

            a.vx -= jt * a.invMass * tx;
            a.vy -= jt * a.invMass * ty;
            a.omega -= (a.r * jt) * a.invInertia;

            b.vx += jt * b.invMass * tx;
            b.vy += jt * b.invMass * ty;
            b.omega += (b.r * jt) * b.invInertia;
          }
        }

        // Apply pending merges right away so newly spawned body interacts smoothly
        if (pendingMerges.length > 0) {
          this.bodies = this.bodies.filter((b) => !b.merged);
          while (pendingMerges.length > 0) {
            const [a, b] = pendingMerges.shift();
            this._handleMergePair(a, b);
          }
        }
      }

      // 4. Danger line overflow check
      let anyAboveDanger = false;
      for (let i = 0; i < this.bodies.length; i++) {
        const b = this.bodies[i];
        if (this.elapsed < b.graceUntil) continue;
        if (b.y - b.r < DANGER_Y) {
          anyAboveDanger = true;
          break;
        }
      }

      if (anyAboveDanger) {
        this.dangerTimer += clampedDt;
        this.isDanger = this.dangerTimer > 0.35;
        if (this.dangerTimer >= DANGER_LIMIT_SEC) {
          this.gameOver = true;
        }
      } else {
        this.dangerTimer = Math.max(0, this.dangerTimer - clampedDt * 2.2);
        this.isDanger = false;
      }
    }

    _handleMergePair(a, b) {
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const tier = a.tier;
      const isMaxClear = tier >= this.items.length - 1;

      if (!isMaxClear) {
        const nextTier = tier + 1;
        const spawned = this.spawnBody(nextTier, mx, my, {
          vx: (a.vx + b.vx) * 0.25,
          vy: Math.min(-70, (a.vy + b.vy) * 0.2 - 65),
          omega: (a.omega + b.omega) * 0.3,
          graceSec: 0.75,
          startScale: 0.58,
          scaleVel: 4.5
        });
        spawned.hitFlash = 1;
        this.onMerge({
          fromTier: tier,
          toTier: nextTier,
          x: spawned.x,
          y: spawned.y,
          isMaxClear: false
        });
      } else {
        // Two 왕족발 collide -> explosive legend clear!
        this.onMerge({
          fromTier: tier,
          toTier: tier,
          x: mx,
          y: my,
          isMaxClear: true
        });
      }
    }
  }

  window.BunsikPhysics = {
    WORLD_W,
    WORLD_H,
    DANGER_Y,
    SPAWN_Y,
    DANGER_LIMIT_SEC,
    PhysicsWorld
  };
})();
