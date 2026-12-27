/* 2D paper-plane aerodynamic physics & procedural world generator */
(function (root) {
  'use strict';

  const CONST = {
    LAUNCH_X: 0,
    LAUNCH_Y: 24,          // Rooftop height in meters
    MIN_ANGLE_DEG: 5,
    MAX_ANGLE_DEG: 72,
    DEFAULT_ANGLE_DEG: 28,
    DEFAULT_POWER: 0.85,
    MIN_SPEED: 13,
    MAX_SPEED: 37,
    GRAVITY: 8.2,
    GROUND_FRICTION: 11.5,
    MAX_ALTITUDE: 165,     // Soft ceiling so player stays visible and fun
    DT_STEP: 1 / 120
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function angleToLaunchVelocity(angleDeg, powerNorm) {
    const rad = (clamp(angleDeg, CONST.MIN_ANGLE_DEG, CONST.MAX_ANGLE_DEG) * Math.PI) / 180;
    const speed = lerp(CONST.MIN_SPEED, CONST.MAX_SPEED, clamp(powerNorm, 0.15, 1));
    return {
      vx: Math.cos(rad) * speed,
      vy: Math.sin(rad) * speed,
      speed,
      rad
    };
  }

  function createPlane(angleDeg, powerNorm) {
    const v = angleToLaunchVelocity(angleDeg, powerNorm);
    return {
      x: CONST.LAUNCH_X,
      y: CONST.LAUNCH_Y,
      vx: v.vx,
      vy: v.vy,
      theta: v.rad,
      omega: 0,
      time: 0,
      grounded: false,
      stopped: false,
      boostGlow: 0.5,
      inUpdraft: false,
      maxAlt: CONST.LAUNCH_Y,
      maxSpeed: v.speed,
      ringsHit: 0,
      updraftsHit: 0,
      combo: 0,
      launchAngle: Math.round(angleDeg),
      launchPower: Math.round(powerNorm * 100),
      lastUpdraftId: -1,
      trail: [{ x: CONST.LAUNCH_X, y: CONST.LAUNCH_Y, boost: 0 }],
      samples: [{ x: CONST.LAUNCH_X, y: CONST.LAUNCH_Y }] // For PNG flight graph
    };
  }

  function createWorld() {
    return {
      rings: [],
      updrafts: [],
      generatedUpTo: 24,
      nextRingId: 1,
      nextUpdraftId: 1,
      seed: Math.floor(Math.random() * 100000)
    };
  }

  function pseudoRand(world) {
    world.seed = (world.seed * 1664525 + 1013904223) >>> 0;
    return world.seed / 4294967296;
  }

  function ensureWorldAhead(world, planeX) {
    const horizon = planeX + 260;
    while (world.generatedUpTo < horizon) {
      const startX = world.generatedUpTo;
      const difficulty = clamp(startX / 900, 0, 1);

      // Guarantee generous early updraft & ring so first launch feels magical
      if (startX < 90) {
        world.rings.push({
          id: world.nextRingId++,
          x: 68,
          y: 47,
          radius: 10.2,
          isSuper: false,
          passed: false,
          pulse: 0
        });
        world.updrafts.push({
          id: world.nextUpdraftId++,
          x: 112,
          width: 24,
          height: 58,
          strength: 13.8,
          phase: 0.4
        });
        world.rings.push({
          id: world.nextRingId++,
          x: 158,
          y: 38,
          radius: 9.0,
          isSuper: false,
          passed: false,
          pulse: 0.8
        });
        world.generatedUpTo = 195;
        continue;
      }

      const gap = lerp(52, 76, pseudoRand(world)) + difficulty * 10;
      const x = startX + gap * 0.55;
      const roll = pseudoRand(world);

      // Updraft thermal columns
      if (roll < 0.62) {
        const w = lerp(19, 28, pseudoRand(world));
        const h = lerp(52, 86, pseudoRand(world));
        const strength = lerp(11.0, 15.8, pseudoRand(world)) + difficulty * 1.5;
        world.updrafts.push({
          id: world.nextUpdraftId++,
          x,
          width: w,
          height: h,
          strength,
          phase: pseudoRand(world) * Math.PI * 2
        });
      }

      // Wind rings (with occasional super gold ring every ~160m+)
      const ringX = x + lerp(16, 38, pseudoRand(world));
      const isSuper = ringX > 190 && pseudoRand(world) < 0.24;
      const ringY = clamp(
        lerp(18, 56 + difficulty * 18, pseudoRand(world)),
        15,
        84
      );
      world.rings.push({
        id: world.nextRingId++,
        x: ringX,
        y: ringY,
        radius: isSuper ? 7.6 : 9.0,
        isSuper,
        passed: false,
        pulse: pseudoRand(world) * Math.PI * 2
      });

      world.generatedUpTo = ringX + lerp(28, 48, pseudoRand(world));
    }

    // Prune far-behind objects for tiny memory footprint
    const minKeep = planeX - 140;
    if (world.rings.length > 40) {
      world.rings = world.rings.filter((r) => r.x > minKeep);
    }
    if (world.updrafts.length > 24) {
      world.updrafts = world.updrafts.filter((u) => u.x + u.width > minKeep);
    }
  }

  /**
   * Step physics by `dt` seconds (internally substepped for stability).
   * `pitchInput` in [-1, 1]: +1 pitches nose up (flare/climb), -1 dives down.
   * Returns events array: [{ type: 'ring'|'updraft'|'land', ... }]
   */
  function stepPlane(plane, world, dt, pitchInput) {
    const events = [];
    if (plane.stopped) return events;

    const total = clamp(dt, 0, 0.05);
    const steps = Math.max(1, Math.ceil(total / CONST.DT_STEP));
    const h = total / steps;

    for (let s = 0; s < steps; s++) {
      plane.time += h;
      plane.boostGlow = Math.max(0, plane.boostGlow - h * 1.45);

      if (!plane.grounded) {
        let vx = plane.vx;
        let vy = plane.vy;
        const speedSq = vx * vx + vy * vy;
        const speed = Math.sqrt(speedSq) || 0.001;
        const velAngle = Math.atan2(vy, vx);

        // Gentle auto-stabilizing glide toward slight nose-down glide path when hands-off
        const trimBias = 0.085; // ~5° positive angle-of-attack gives graceful glide!
        const userBias = clamp(pitchInput || 0, -1, 1) * 0.34;
        const stallFactor = speed < 14 ? (14 - speed) / 14 : 0;
        const targetTheta = clamp(
          velAngle + trimBias + userBias - stallFactor * 0.32,
          -0.95,
          0.92
        );

        // Smooth angular response
        const angErr = targetTheta - plane.theta;
        plane.omega += (angErr * 20 - plane.omega * 6.5) * h;
        plane.theta = clamp(plane.theta + plane.omega * h, -1.05, 1.05);

        // Aerodynamic lift & drag
        const aoa = clamp(plane.theta - velAngle, -0.75, 0.75);
        // Unit vectors along/normal to velocity
        const ux = vx / speed;
        const uy = vy / speed;
        const nx = -uy;
        const ny = ux;

        // Tuned paper-plane coefficients for floaty satisfying swoops
        const liftCoeff = 0.044;
        const liftMag = liftCoeff * speedSq * Math.sin(2 * aoa) * (aoa > 0 ? 1.08 : 0.78);
        const dragBase = 0.0046;
        const dragInduced = 0.0135 * Math.sin(aoa) * Math.sin(aoa);
        const dragMag = (dragBase + dragInduced) * speedSq;

        let ax = nx * liftMag - ux * dragMag;
        let ay = ny * liftMag - uy * dragMag - CONST.GRAVITY;

        // Gentle tail-breeze at high altitudes so soaring feels rewarding
        if (plane.y > 46 && vx > 0) {
          ax += 0.2 * clamp((plane.y - 46) / 50, 0, 1);
        }

        // Check updraft thermals
        let inThermal = false;
        for (let i = 0; i < world.updrafts.length; i++) {
          const u = world.updrafts[i];
          if (Math.abs(plane.x - u.x) < u.width * 0.5 && plane.y < u.height) {
            inThermal = true;
            const edgeFade = 1 - Math.pow(Math.abs(plane.x - u.x) / (u.width * 0.5), 2);
            const heightFade = clamp(1 - (plane.y / u.height) * 0.45, 0.35, 1);
            ay += u.strength * edgeFade * heightFade;
            ax += 2.2 * edgeFade;
            plane.boostGlow = Math.max(plane.boostGlow, 0.45);
            if (plane.lastUpdraftId !== u.id) {
              plane.lastUpdraftId = u.id;
              plane.updraftsHit += 1;
              events.push({ type: 'updraft', x: plane.x, y: plane.y });
            }
          }
        }
        plane.inUpdraft = inThermal;

        // Soft upper atmosphere cushion
        if (plane.y > CONST.MAX_ALTITUDE) {
          ay -= (plane.y - CONST.MAX_ALTITUDE) * 1.8;
        }

        vx += ax * h;
        vy += ay * h;

        // Prevent reversing backward unrealistically
        if (vx < 3.2) {
          vx = lerp(vx, 3.2, h * 4);
        }

        // Cap extreme speed
        const newSpeed = Math.hypot(vx, vy);
        if (newSpeed > 66) {
          const scale = 66 / newSpeed;
          vx *= scale;
          vy *= scale;
        }

        plane.vx = vx;
        plane.vy = vy;
        plane.x += vx * h;
        plane.y += vy * h;

        // Check wind ring passes
        for (let i = 0; i < world.rings.length; i++) {
          const r = world.rings[i];
          if (r.passed) continue;
          const dx = plane.x - r.x;
          const dy = plane.y - r.y;
          if (dx * dx + dy * dy <= (r.radius + 1.8) * (r.radius + 1.8)) {
            r.passed = true;
            plane.ringsHit += 1;
            plane.combo += 1;
            const boost = r.isSuper ? 14.5 : 10.2;
            const dir = clamp(Math.atan2(plane.vy, plane.vx), -0.15, 0.42);
            const targetAngle = lerp(dir, 0.24, 0.45);
            plane.vx = Math.max(plane.vx + Math.cos(targetAngle) * boost, r.isSuper ? 38 : 31);
            plane.vy = Math.max(plane.vy + (r.isSuper ? 6.5 : 4.2), r.isSuper ? 8.5 : 5.2);
            plane.boostGlow = 1.0;
            events.push({
              type: 'ring',
              x: r.x,
              y: r.y,
              isSuper: r.isSuper,
              combo: plane.combo
            });
          }
        }

        if (plane.y > plane.maxAlt) plane.maxAlt = plane.y;
        const spdNow = Math.hypot(plane.vx, plane.vy);
        if (spdNow > plane.maxSpeed) plane.maxSpeed = spdNow;

        // Landing check
        if (plane.y <= 0) {
          plane.y = 0;
          plane.grounded = true;
          plane.vy = 0;
          plane.theta = 0.04;
          plane.inUpdraft = false;
          // Give a gentle skid based on landing horizontal speed
          plane.vx = Math.max(0, plane.vx * 0.62);
          events.push({ type: 'land', x: plane.x, y: 0 });
        }
      } else {
        // Skidding smoothly along the ground
        plane.theta = lerp(plane.theta, 0.02, h * 12);
        plane.vx -= CONST.GROUND_FRICTION * h;
        if (plane.vx <= 0.15) {
          plane.vx = 0;
          plane.stopped = true;
          events.push({ type: 'stop', x: plane.x, y: 0 });
          break;
        }
        plane.x += plane.vx * h;
      }
    }

    // Record ribbon trail & sparse flight graph samples
    const lastTrail = plane.trail[plane.trail.length - 1];
    if (!lastTrail || Math.hypot(plane.x - lastTrail.x, plane.y - lastTrail.y) > 1.2) {
      plane.trail.push({ x: plane.x, y: plane.y, boost: plane.boostGlow });
      if (plane.trail.length > 95) plane.trail.shift();
    }

    const lastSample = plane.samples[plane.samples.length - 1];
    if (!lastSample || plane.x - lastSample.x >= 4.5 || plane.stopped) {
      plane.samples.push({ x: plane.x, y: plane.y });
      if (plane.samples.length > 260) {
        // Downsample keeping start & end
        plane.samples = plane.samples.filter((_, i) => i === 0 || i % 2 === 0 || i === plane.samples.length - 1);
      }
    }

    ensureWorldAhead(world, plane.x);
    return events;
  }

  function predictTrajectory(angleDeg, powerNorm, stepsCount) {
    const p = createPlane(angleDeg, powerNorm);
    const dummyWorld = { rings: [], updrafts: [], generatedUpTo: 999999, nextRingId: 1, nextUpdraftId: 1, seed: 1 };
    const pts = [{ x: p.x, y: p.y }];
    const count = stepsCount || 26;
    for (let i = 0; i < count; i++) {
      stepPlane(p, dummyWorld, 0.05, 0);
      pts.push({ x: p.x, y: p.y });
      if (p.grounded) break;
    }
    return pts;
  }

  function getRankTitle(distance) {
    if (distance >= 800) return { label: '전설의 성층권 조종사', tier: 6 };
    if (distance >= 520) return { label: '구름 찢는 접기 장인', tier: 5 };
    if (distance >= 320) return { label: '상승기류 조련사', tier: 4 };
    if (distance >= 180) return { label: '아파트 능선 활공가', tier: 3 };
    if (distance >= 80) return { label: '동네 바람 견습생', tier: 2 };
    return { label: '옥상 문턱 지킴이', tier: 1 };
  }

  const API = {
    CONST,
    clamp,
    lerp,
    angleToLaunchVelocity,
    createPlane,
    createWorld,
    ensureWorldAhead,
    stepPlane,
    predictTrajectory,
    getRankTitle
  };

  root.PlanePhysics = API;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  }
})(typeof window !== 'undefined' ? window : globalThis);
