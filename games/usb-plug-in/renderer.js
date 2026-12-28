// High-craft Canvas 2D renderer for scenes, ports, plugs, flashlight, FX, and 1080x1350 certificate PNG
(function (global) {
  "use strict";

  const FONT_STACK = '"Pretendard", "Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

  const SCENES = [
    {
      id: "pc_rear",
      name: "데스크탑 본체 뒷면",
      shortName: "본체 뒷면",
      dark: 0.9,
      panelBg: "#1f2633",
      panelEdge: "#475569",
      bgTop: "#0c1018",
      bgBot: "#141a26",
      plateLabel: "REAR I/O PANEL",
      lightColor: "rgba(255, 224, 152, 0.24)",
      ambientLabel: "어둠 속 손전등 탐색!"
    },
    {
      id: "laptop_side",
      name: "노트북 옆구리",
      shortName: "노트북 옆면",
      dark: 0.0,
      panelBg: "#cbd5e1",
      panelEdge: "#94a3b8",
      bgTop: "#e2e8f0",
      bgBot: "#b48a60",
      plateLabel: "SIDE I/O",
      lightColor: "rgba(255, 255, 255, 0.0)",
      ambientLabel: "밝은 카페 책상 위"
    },
    {
      id: "charger",
      name: "침대 옆 멀티 충전기",
      shortName: "침대 충전기",
      dark: 0.52,
      panelBg: "#2e2c35",
      panelEdge: "#64748b",
      bgTop: "#1a1625",
      bgBot: "#2a202e",
      plateLabel: "NIGHT CHARGER",
      lightColor: "rgba(253, 186, 116, 0.22)",
      ambientLabel: "무드등 아래 감각으로!"
    },
    {
      id: "monitor_rear",
      name: "모니터 뒷면",
      shortName: "모니터 뒷면",
      dark: 0.68,
      panelBg: "#232934",
      panelEdge: "#525e73",
      bgTop: "#10151f",
      bgBot: "#1b2230",
      plateLabel: "DISPLAY BACK",
      lightColor: "rgba(186, 230, 253, 0.20)",
      ambientLabel: "고개 꺾어 뒤쪽 확인!"
    },
    {
      id: "power_strip",
      name: "사무실 멀티탭 구석",
      shortName: "멀티탭 구석",
      dark: 0.24,
      panelBg: "#d6d3d1",
      panelEdge: "#78716c",
      bgTop: "#2b2f38",
      bgBot: "#1f232b",
      plateLabel: "DESK STRIP",
      lightColor: "rgba(254, 240, 138, 0.16)",
      ambientLabel: "책상 밑 좁은 틈새!"
    }
  ];

  const PORT_META = {
    usb_a: { id: "usb_a", name: "USB-A", hint: "파란 블록 ↔ 노란 핀(빈 공간) 맞추기!", basePoints: 150, symmetric: 360 },
    micro_b: { id: "micro_b", name: "마이크로 5핀", hint: "넓은 면·사다리꼴 각 맞추기!", basePoints: 180, symmetric: 360 },
    hdmi: { id: "hdmi", name: "HDMI", hint: "비스듬한 모서리 방향 맞추기!", basePoints: 160, symmetric: 360 },
    usb_c: { id: "usb_c", name: "C타입 (양면)", hint: "가로·세로 방향만 맞추면 OK!", basePoints: 120, symmetric: 180 },
    aux: { id: "aux", name: "AUX 3.5mm", hint: "둥근 구멍! 아무 각도나 꽂기!", basePoints: 100, symmetric: 0 }
  };

  function normAngle(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function drawTrap(ctx, topW, botW, h) {
    const ht = h / 2;
    const tx = topW / 2;
    const bx = botW / 2;
    ctx.beginPath();
    ctx.moveTo(-tx, -ht);
    ctx.lineTo(tx, -ht);
    ctx.lineTo(tx, ht * 0.25);
    ctx.lineTo(bx, ht);
    ctx.lineTo(-bx, ht);
    ctx.lineTo(-tx, ht * 0.25);
    ctx.closePath();
  }

  function drawScrew(ctx, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r);
    g.addColorStop(0, "#cbd5e1");
    g.addColorStop(1, "#475569");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = Math.max(1.5, r * 0.22);
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, 0);
    ctx.lineTo(r * 0.55, 0);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(0, r * 0.55);
    ctx.stroke();
    ctx.restore();
  }

  class GameRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = 800;
      this.height = 600;
      this.dpr = 1;
      this.darkCanvas = document.createElement("canvas");
      this.darkCtx = this.darkCanvas.getContext("2d");
      this.dust = Array.from({ length: 28 }, (_, i) => ({
        x: Math.random(),
        y: Math.random(),
        r: 1 + (i % 3) * 0.7,
        vx: (Math.random() - 0.5) * 0.015,
        vy: -0.008 - Math.random() * 0.012,
        a: 0.2 + Math.random() * 0.45
      }));
    }

    resize(w, h) {
      this.dpr = Math.min(global.devicePixelRatio || 1, 2);
      this.width = Math.max(200, Math.floor(w));
      this.height = Math.max(200, Math.floor(h));
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.darkCanvas.width = Math.floor(this.width * this.dpr);
      this.darkCanvas.height = Math.floor(this.height * this.dpr);
    }

    getLayout() {
      const w = this.width;
      const h = this.height;
      const minDim = Math.min(w, h);
      const scale = Math.max(0.66, Math.min(1.22, minDim / 520));
      const portX = w * 0.5;
      const portY = h * 0.34;
      const plugX = w * 0.5;
      const plugY = h * 0.72;
      return { w, h, scale, portX, portY, plugX, plugY };
    }

    render(state, dt) {
      const ctx = this.ctx;
      const dpr = this.dpr;
      const { w, h, scale, portX, portY, plugX, plugY } = this.getLayout();

      // Update dust particles
      for (const p of this.dust) {
        p.x = (p.x + p.vx * dt + 1) % 1;
        p.y = (p.y + p.vy * dt + 1) % 1;
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Screen shake
      if (state.shake > 0.01) {
        const sx = (Math.random() - 0.5) * state.shake * 14;
        const sy = (Math.random() - 0.5) * state.shake * 10;
        ctx.translate(sx, sy);
      }

      const scene = state.scene || SCENES[0];
      const port = state.port;

      // 1. Background environment
      this.drawBackground(ctx, w, h, scene, state.time, state.isFever);

      // 2. Device panel / I/O shield around the target port
      this.drawDevicePanel(ctx, portX, portY, scale, scene, port, state);

      // 3. Target port socket
      if (port) {
        this.drawPortSocket(ctx, portX, portY, scale, port, state);
      }

      // 4. Darkness / flashlight overlay (applied ONLY to the panel/port, NOT the plug in your hand!)
      if (scene.dark > 0.01 && state.mode !== "title") {
        this.drawFlashlightMask(ctx, w, h, scale, scene, state, portX, portY);
      } else if (state.mode === "title") {
        this.drawTitleSpotlight(ctx, w, h, state.time, portX, portY);
      }

      // 5. Fever border glow
      if (state.isFever && state.mode === "playing") {
        ctx.save();
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 10);
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.35 + pulse * 0.35})`;
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, w - 10, h - 10);
        ctx.restore();
      }

      // 6. Red fail flash vignette
      if (state.failFlash > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(244, 63, 94, ${state.failFlash * 0.28})`;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // 7. Green success glow around port
      if (state.successFlash > 0.01) {
        ctx.save();
        const rad = 170 * scale;
        const g = ctx.createRadialGradient(portX, portY, 10, portX, portY, rad);
        g.addColorStop(0, `rgba(16, 185, 129, ${state.successFlash * 0.55})`);
        g.addColorStop(1, "rgba(16, 185, 129, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(portX, portY, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 8. Guide track between plug and port
      if (port && state.mode === "playing") {
        this.drawInsertionTrack(ctx, plugX, portY + 78 * scale, plugY - 62 * scale, state.isFever, state.time);
      }

      // 9. Hand-held plug connector (always softly lit so you can inspect it!)
      if (port) {
        this.drawPlugConnector(ctx, plugX, plugY, portX, portY, scale, port, state);
      }

      // 10. Port type chip, subtle hint & attempt counter
      if (port && state.mode === "playing") {
        this.drawStageBadges(ctx, w, h, scale, port, scene, state, portX, portY);
      }

      // 11. Particles (sparks & celebratory confetti ticks)
      this.drawParticles(ctx, state.particles);

      // 12. Floating popups & funny meme toast
      this.drawPopups(ctx, state.popups);
      if (state.toast && state.toast.alpha > 0.02 && state.mode === "playing") {
        this.drawToast(ctx, w, h, scale, state.toast);
      }

      ctx.restore();
    }

    drawBackground(ctx, w, h, scene, time, isFever) {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, scene.bgTop);
      grad.addColorStop(1, scene.bgBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle desk grid or wood grain depending on scene
      if (scene.id === "laptop_side") {
        // Upper bright wall + lower warm wooden desk
        ctx.fillStyle = "#dce3ec";
        ctx.fillRect(0, 0, w, h * 0.52);
        ctx.fillStyle = "#b08459";
        ctx.fillRect(0, h * 0.52, w, h * 0.48);
        ctx.fillStyle = "rgba(74, 48, 25, 0.14)";
        for (let y = h * 0.54; y < h; y += 18) {
          ctx.fillRect(0, y, w, 2);
        }
      } else {
        ctx.strokeStyle = isFever ? "rgba(251, 191, 36, 0.08)" : "rgba(255, 255, 255, 0.035)";
        ctx.lineWidth = 1;
        const step = 36;
        ctx.beginPath();
        for (let x = 0; x < w; x += step) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
        }
        for (let y = 0; y < h; y += step) {
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
        }
        ctx.stroke();
      }

      // Background hanging cable silhouette for vibe
      ctx.save();
      ctx.strokeStyle = scene.id === "laptop_side" ? "rgba(30,41,59,0.16)" : "rgba(0,0,0,0.28)";
      ctx.lineWidth = 12;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(w * 0.12, -10);
      ctx.bezierCurveTo(w * 0.06, h * 0.25, w * 0.22, h * 0.45, w * 0.04, h + 10);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.9, -10);
      ctx.bezierCurveTo(w * 0.95, h * 0.22, w * 0.82, h * 0.52, w * 0.96, h + 10);
      ctx.stroke();
      ctx.restore();

      // Subtle floating dust specks
      if (scene.dark > 0.2) {
        ctx.fillStyle = "rgba(255, 240, 200, 0.25)";
        for (const p of this.dust) {
          ctx.globalAlpha = p.a * 0.45;
          ctx.beginPath();
          ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Subtle bottom vignette separating plug hand area
      const floorGrad = ctx.createLinearGradient(0, h * 0.56, 0, h);
      floorGrad.addColorStop(0, "rgba(10, 14, 22, 0)");
      floorGrad.addColorStop(1, scene.id === "laptop_side" ? "rgba(32, 24, 16, 0.42)" : "rgba(8, 11, 18, 0.65)");
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, h * 0.56, w, h * 0.44);
    }

    drawDevicePanel(ctx, cx, cy, scale, scene, port, state) {
      const pw = 356 * scale;
      const ph = 204 * scale;
      const x = cx - pw / 2;
      const y = cy - ph / 2;

      ctx.save();
      // Drop shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      roundRect(ctx, x + 6, y + 12, pw, ph, 24 * scale);
      ctx.fill();

      // Outer chassis bezel
      const bodyGrad = ctx.createLinearGradient(x, y, x, y + ph);
      if (scene.id === "laptop_side" || scene.id === "power_strip") {
        bodyGrad.addColorStop(0, "#f1f5f9");
        bodyGrad.addColorStop(0.5, scene.panelBg);
        bodyGrad.addColorStop(1, "#94a3b8");
      } else {
        bodyGrad.addColorStop(0, "#333d4f");
        bodyGrad.addColorStop(1, scene.panelBg);
      }
      ctx.fillStyle = bodyGrad;
      roundRect(ctx, x, y, pw, ph, 22 * scale);
      ctx.fill();

      ctx.strokeStyle = scene.panelEdge;
      ctx.lineWidth = 3 * scale;
      ctx.stroke();

      // Recessed inner plate
      ctx.fillStyle = scene.id === "laptop_side" || scene.id === "power_strip"
        ? "rgba(30, 41, 59, 0.08)"
        : "rgba(9, 13, 21, 0.55)";
      roundRect(ctx, x + 16 * scale, y + 16 * scale, pw - 32 * scale, ph - 32 * scale, 14 * scale);
      ctx.fill();

      // Corner screws (or vents on laptop)
      if (scene.id === "laptop_side") {
        ctx.fillStyle = "rgba(51, 65, 85, 0.45)";
        for (let i = 0; i < 6; i++) {
          roundRect(ctx, x + 26 * scale + i * 11 * scale, y + 26 * scale, 6 * scale, 14 * scale, 3 * scale);
          ctx.fill();
        }
      } else {
        const off = 24 * scale;
        drawScrew(ctx, x + off, y + off, 7 * scale);
        drawScrew(ctx, x + pw - off, y + off, 7 * scale);
        drawScrew(ctx, x + off, y + ph - off, 7 * scale);
        drawScrew(ctx, x + pw - off, y + ph - off, 7 * scale);
      }

      // Status LED dot (amber waiting -> green plugged -> red on fail!)
      const ledX = x + pw - 48 * scale;
      const ledY = y + 32 * scale;
      const ledColor = state.successFlash > 0.1
        ? "#10b981"
        : state.failFlash > 0.1
          ? "#f43f5e"
          : (port && port.isQuantum && !port.observed)
            ? "#38bdf8"
            : "#f59e0b";
      ctx.save();
      ctx.fillStyle = ledColor;
      ctx.shadowColor = ledColor;
      ctx.shadowBlur = 10 * scale;
      ctx.beginPath();
      ctx.arc(ledX, ledY, 5.5 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Subtle decorative fake decoy slots on sides so it feels like a real hardware panel
      ctx.fillStyle = "rgba(15, 23, 42, 0.52)";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1.5 * scale;
      // Left dummy jack
      ctx.beginPath();
      ctx.arc(x + 48 * scale, cy, 13 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Right dummy vents / small slot
      for (let i = 0; i < 3; i++) {
        roundRect(ctx, x + pw - 58 * scale, cy - 22 * scale + i * 16 * scale, 22 * scale, 7 * scale, 3 * scale);
        ctx.fill();
      }

      // Plate engraving text
      ctx.fillStyle = scene.id === "laptop_side" || scene.id === "power_strip"
        ? "rgba(51, 65, 85, 0.65)"
        : "rgba(148, 163, 184, 0.55)";
      ctx.font = `700 ${Math.round(11 * scale)}px ${FONT_STACK}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const plateX = scene.id === "laptop_side" ? x + 102 * scale : x + 42 * scale;
      ctx.fillText(scene.plateLabel, plateX, y + 32 * scale);

      ctx.restore();
    }

    drawPortSocket(ctx, cx, cy, scale, port, state) {
      const isQuantumHidden = port.isQuantum && !port.observed;
      const rotRad = (port.targetRot * Math.PI) / 180;

      ctx.save();
      ctx.translate(cx, cy);

      // Subtle socket highlight ring
      ctx.strokeStyle = isQuantumHidden
        ? `rgba(56, 189, 248, ${0.45 + 0.35 * Math.sin(state.time * 8)})`
        : state.successFlash > 0.05
          ? "rgba(16, 185, 129, 0.85)"
          : "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = (isQuantumHidden ? 4 : 2) * scale;
      ctx.beginPath();
      ctx.arc(0, 0, 74 * scale, 0, Math.PI * 2);
      ctx.stroke();

      if (isQuantumHidden) {
        // Superposition blurred spinning question state until observed!
        const wobble = Math.sin(state.time * 12) * 0.25;
        ctx.rotate(wobble);
        const s = scale * 0.92;
        ctx.fillStyle = "#0b1322";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 4 * s;
        roundRect(ctx, -68 * s, -36 * s, 136 * s, 72 * s, 12 * s);
        ctx.fill();
        ctx.stroke();

        // Ghost shimmering bars
        for (let i = 0; i < 2; i++) {
          ctx.fillStyle = i === 0 ? "rgba(56, 189, 248, 0.32)" : "rgba(251, 191, 36, 0.32)";
          const dy = Math.sin(state.time * 14 + i * Math.PI) * 14 * s;
          roundRect(ctx, -50 * s, dy - 7 * s, 100 * s, 14 * s, 4 * s);
          ctx.fill();
        }
        ctx.fillStyle = "#f0f9ff";
        ctx.font = `900 ${Math.round(36 * s)}px ${FONT_STACK}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("?", 0, 2 * s);
        ctx.restore();
        return;
      }

      ctx.rotate(rotRad);
      ctx.scale(scale, scale);

      if (port.type === "usb_a") {
        // Outer recessed shield
        ctx.fillStyle = "#0a0e17";
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 5;
        roundRect(ctx, -66, -28, 132, 56, 6);
        ctx.fill();
        ctx.stroke();

        // Inner bevel rim
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 2;
        roundRect(ctx, -61, -23, 122, 46, 3);
        ctx.stroke();

        // TOP half: hollow dark cavity with 4 gold contact pins
        ctx.fillStyle = "#05070c";
        ctx.fillRect(-55, -20, 110, 21);
        for (let i = 0; i < 4; i++) {
          const px = -42 + i * 24;
          ctx.fillStyle = "#f5c542";
          ctx.fillRect(px, -17, 12, 13);
        }

        // BOTTOM half: solid bright blue USB tongue
        ctx.fillStyle = "#2563eb";
        roundRect(ctx, -54, 4, 108, 16, 3);
        ctx.fill();
        ctx.fillStyle = "#60a5fa";
        ctx.fillRect(-50, 5, 100, 3);

        // Two subtle square notch cutouts on top metal lip
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(-40, -29, 14, 5);
        ctx.fillRect(26, -29, 14, 5);
      } else if (port.type === "micro_b") {
        // Asymmetric trapezoid: wide flat TOP, narrow angled BOTTOM
        ctx.fillStyle = "#0a0f19";
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 5;
        drawTrap(ctx, 112, 74, 48);
        ctx.fill();
        ctx.stroke();

        // Inner bright pin tongue near wide TOP
        ctx.fillStyle = "#e2e8f0";
        roundRect(ctx, -38, -11, 76, 10, 3);
        ctx.fill();
        // Gold micro pins on top side
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = "#fbbf24";
          ctx.fillRect(-28 + i * 13, -10, 4, 7);
        }
        // Subtle amber bevel line on narrow bottom so orientation pops
        ctx.strokeStyle = "#fb923c";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-30, 17);
        ctx.lineTo(30, 17);
        ctx.stroke();
      } else if (port.type === "hdmi") {
        // Wide chamfered trapezoid: wide flat TOP, angled narrow BOTTOM
        ctx.fillStyle = "#090d16";
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 5;
        drawTrap(ctx, 140, 98, 52);
        ctx.fill();
        ctx.stroke();

        // Center gold pin bar
        ctx.fillStyle = "#1e293b";
        roundRect(ctx, -50, -6, 100, 14, 2);
        ctx.fill();
        for (let i = 0; i < 9; i++) {
          ctx.fillStyle = "#f5c542";
          ctx.fillRect(-44 + i * 10.5, -3, 5, 8);
        }
        // Top flat highlight edge
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(-54, -20, 108, 4);
      } else if (port.type === "usb_c") {
        // Symmetric rounded pill shape
        ctx.fillStyle = "#090d16";
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 5;
        roundRect(ctx, -60, -21, 120, 42, 21);
        ctx.fill();
        ctx.stroke();

        // Centered inner bar (symmetric top & bottom!)
        ctx.fillStyle = "#34d399";
        roundRect(ctx, -40, -5, 80, 10, 5);
        ctx.fill();
      } else if (port.type === "aux") {
        // Circular 3.5mm audio jack
        const ring = ctx.createRadialGradient(-8, -8, 4, 0, 0, 38);
        ring.addColorStop(0, "#f8fafc");
        ring.addColorStop(0.55, "#94a3b8");
        ring.addColorStop(1, "#334155");
        ctx.fillStyle = ring;
        ctx.beginPath();
        ctx.arc(0, 0, 38, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#10b981";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 31, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#05070c";
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    drawFlashlightMask(ctx, w, h, scale, scene, state, portX, portY) {
      const dpr = this.dpr;
      const dctx = this.darkCtx;
      dctx.save();
      dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dctx.clearRect(0, 0, w, h);

      // Darkness only over upper panel zone, fading smoothly before the plug zone
      const maskGrad = dctx.createLinearGradient(0, 0, 0, h * 0.7);
      maskGrad.addColorStop(0, `rgba(6, 9, 15, ${scene.dark})`);
      maskGrad.addColorStop(0.75, `rgba(6, 9, 15, ${scene.dark * 0.92})`);
      maskGrad.addColorStop(1, "rgba(6, 9, 15, 0)");
      dctx.fillStyle = maskGrad;
      dctx.fillRect(0, 0, w, h * 0.7);

      // Flashlight cutout
      const fx = state.lightX;
      const fy = state.lightY;
      const radius = (scene.id === "pc_rear" ? 132 : 165) * scale;
      dctx.globalCompositeOperation = "destination-out";
      const hole = dctx.createRadialGradient(fx, fy, radius * 0.25, fx, fy, radius);
      hole.addColorStop(0, "rgba(0,0,0,1)");
      hole.addColorStop(0.7, "rgba(0,0,0,0.86)");
      hole.addColorStop(1, "rgba(0,0,0,0)");
      dctx.fillStyle = hole;
      dctx.beginPath();
      dctx.arc(fx, fy, radius, 0, Math.PI * 2);
      dctx.fill();
      dctx.restore();

      ctx.drawImage(this.darkCanvas, 0, 0, w, h);

      // Warm flashlight beam glow + lens rim
      ctx.save();
      const beam = ctx.createRadialGradient(fx, fy, 8, fx, fy, radius);
      beam.addColorStop(0, scene.lightColor);
      beam.addColorStop(1, "rgba(255, 224, 152, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.arc(fx, fy, radius, 0, Math.PI * 2);
      ctx.fill();

      // Subtle dashed flashlight ring if far from port
      const dist = Math.hypot(fx - portX, fy - portY);
      if (dist > 95 * scale) {
        ctx.strokeStyle = "rgba(253, 224, 71, 0.35)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(fx, fy, 26 * scale, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawTitleSpotlight(ctx, w, h, time, portX, portY) {
      const fx = portX + Math.sin(time * 0.9) * 110;
      const fy = portY + Math.cos(time * 1.2) * 35;
      const rad = 210;
      const g = ctx.createRadialGradient(fx, fy, 10, fx, fy, rad);
      g.addColorStop(0, "rgba(255, 224, 152, 0.16)");
      g.addColorStop(1, "rgba(255, 224, 152, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(fx, fy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    drawInsertionTrack(ctx, x, yTop, yBot, isFever, time) {
      if (yBot <= yTop) return;
      ctx.save();
      ctx.strokeStyle = isFever ? "rgba(251, 191, 36, 0.55)" : "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -time * 36;
      ctx.beginPath();
      ctx.moveTo(x, yBot);
      ctx.lineTo(x, yTop);
      ctx.stroke();

      // Tiny upward chevron ticks
      ctx.setLineDash([]);
      ctx.fillStyle = isFever ? "rgba(251, 191, 36, 0.65)" : "rgba(148, 163, 184, 0.35)";
      const midY = (yTop + yBot) * 0.5;
      ctx.beginPath();
      ctx.moveTo(x, midY - 7);
      ctx.lineTo(x + 8, midY + 3);
      ctx.lineTo(x - 8, midY + 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawPlugConnector(ctx, plugX, plugY, portX, portY, scale, port, state) {
      // Animate plug sliding up into the port on insert/fail recoil!
      const prog = state.insertProgress || 0; // 0 = rest, 1 = touching/inside port
      const curX = plugX + (portX - plugX) * prog + (state.recoilX || 0) * scale;
      const curY = plugY + (portY - plugY) * prog;
      const shrink = state.insertSuccess ? (1 - prog * 0.14) : 1;
      const angleDeg = state.displayPlugRot;

      ctx.save();
      ctx.translate(curX, curY);

      // Subtle glow ring behind the held plug
      const glow = ctx.createRadialGradient(0, 0, 12 * scale, 0, 0, 96 * scale);
      glow.addColorStop(0, state.isFever ? "rgba(251, 191, 36, 0.28)" : "rgba(56, 189, 248, 0.16)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 96 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Trailing cable drawn downward toward player's hand (not rotated so it always feels grounded!)
      if (state.mode !== "title") {
        const cabTop = 36 * scale;
        const cabBot = Math.max(120 * scale, this.height - curY + 40);
        const cabGrad = ctx.createLinearGradient(-16 * scale, 0, 16 * scale, 0);
        cabGrad.addColorStop(0, "#1e293b");
        cabGrad.addColorStop(0.5, "#475569");
        cabGrad.addColorStop(1, "#0f172a");
        ctx.fillStyle = cabGrad;
        roundRect(ctx, -15 * scale, cabTop, 30 * scale, cabBot, 10 * scale);
        ctx.fill();
      }

      // Apply flip squash animation when flipping 180!
      const flipScale = 1 - Math.sin(Math.min(1, state.flipPulse || 0) * Math.PI) * 0.22;
      ctx.scale(scale * shrink * flipScale, scale * shrink);
      ctx.rotate((angleDeg * Math.PI) / 180);

      // Outer rubber housing framing the cross-section plug tip
      ctx.fillStyle = "#e2e8f0";
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 4;
      roundRect(ctx, -82, -46, 164, 92, 18);
      ctx.fill();
      ctx.stroke();

      // Draw exact cross-section matching the target port!
      if (port.type === "usb_a") {
        // Metallic outer tip rim
        ctx.fillStyle = "#cbd5e1";
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 4;
        roundRect(ctx, -66, -28, 132, 56, 6);
        ctx.fill();
        ctx.stroke();

        // TOP half: bright blue plastic block -> fits into port's TOP hollow cavity!
        ctx.fillStyle = "#2563eb";
        roundRect(ctx, -55, -20, 110, 18, 3);
        ctx.fill();
        ctx.fillStyle = "#93c5fd";
        ctx.fillRect(-48, -18, 96, 3);

        // BOTTOM half: hollow dark gap where port's blue tongue slides in!
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(-55, 2, 110, 19);

        // Tiny subtle orientation bump dots on the upper outer plastic bezel (front mark)
        ctx.fillStyle = "#334155";
        ctx.beginPath();
        ctx.arc(0, -37, 4, 0, Math.PI * 2);
        ctx.fill();

        // Two subtle square cutouts mirroring socket
        ctx.fillStyle = "#334155";
        ctx.fillRect(-40, 22, 14, 5);
        ctx.fillRect(26, 22, 14, 5);
      } else if (port.type === "micro_b") {
        // Asymmetric trapezoid plug tip matching socket directly!
        ctx.fillStyle = "#cbd5e1";
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 4;
        drawTrap(ctx, 112, 74, 48);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#0f172a";
        drawTrap(ctx, 96, 62, 36);
        ctx.fill();

        // Two tiny latch hooks on narrow angled edge + amber accent bar
        ctx.fillStyle = "#fb923c";
        ctx.fillRect(-26, 12, 52, 5);
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(-30, -19, 10, 5);
        ctx.fillRect(20, -19, 10, 5);
      } else if (port.type === "hdmi") {
        ctx.fillStyle = "#e2e8f0";
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 4;
        drawTrap(ctx, 140, 98, 52);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#0f172a";
        drawTrap(ctx, 122, 82, 38);
        ctx.fill();

        // Gold contact bar
        ctx.fillStyle = "#f5c542";
        roundRect(ctx, -46, -4, 92, 8, 2);
        ctx.fill();

        // Top flat cyan accent strip matching port top
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(-52, -16, 104, 4);
      } else if (port.type === "usb_c") {
        ctx.fillStyle = "#cbd5e1";
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 4;
        roundRect(ctx, -60, -21, 120, 42, 21);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#0f172a";
        roundRect(ctx, -48, -13, 96, 26, 13);
        ctx.fill();

        ctx.fillStyle = "#34d399";
        roundRect(ctx, -36, -4, 72, 8, 4);
        ctx.fill();
      } else if (port.type === "aux") {
        const outer = ctx.createRadialGradient(-6, -6, 3, 0, 0, 34);
        outer.addColorStop(0, "#fde047");
        outer.addColorStop(0.5, "#d97706");
        outer.addColorStop(1, "#78350f");
        ctx.fillStyle = outer;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#451a03";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = "#10b981";
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef3c7";
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // Tiny angle badge below the plug ("앞면 0°", "뒤집힘 180°", "세로 90°", etc.)
      if (state.mode === "playing") {
        const a = normAngle(port.plugRot);
        const labelMap = { 0: "정면 0°", 90: "우측 90°", 180: "뒤집힘 180°", 270: "좌측 270°" };
        ctx.save();
        ctx.font = `700 ${Math.round(12 * scale)}px ${FONT_STACK}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const chipW = 92 * scale;
        const chipH = 24 * scale;
        const chipY = Math.min(this.height - 20, curY + ((a === 90 || a === 270) ? 94 : 62) * scale);
        ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
        ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
        ctx.lineWidth = 1.5;
        roundRect(ctx, curX - chipW / 2, chipY - chipH / 2, chipW, chipH, 12 * scale);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#e2e8f0";
        ctx.fillText(labelMap[a] || `${a}°`, curX, chipY + 1);
        ctx.restore();
      }
    }

    drawStageBadges(ctx, w, h, scale, port, scene, state, portX, portY) {
      const meta = PORT_META[port.type];
      ctx.save();

      // Top-left of panel area: port type badge
      const badgeY = Math.max(24 * scale, portY - 122 * scale);
      const pillText = port.isQuantum && !port.observed
        ? `양자 중첩 ${meta.name}!`
        : meta.name;
      ctx.font = `800 ${Math.round(13.5 * scale)}px ${FONT_STACK}`;
      const tw = ctx.measureText(pillText).width;
      const bw = tw + 28 * scale;
      const bh = 28 * scale;

      ctx.fillStyle = port.isQuantum && !port.observed ? "#0284c7" : "#1e293b";
      ctx.strokeStyle = port.isQuantum && !port.observed ? "#7dd3fc" : "rgba(251, 191, 36, 0.65)";
      ctx.lineWidth = 2;
      roundRect(ctx, portX - bw / 2, badgeY - bh / 2, bw, bh, 14 * scale);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(pillText, portX, badgeY + 1);

      // Helper tip below panel (hidden while a toast pill occupies the exact same slot so zero overlap!)
      const hasToast = state.toast && state.toast.alpha > 0.08;
      if (!hasToast) {
        const tipY = portY + 124 * scale;
        let tipText = meta.hint;
        if (port.isQuantum && !port.observed) {
          tipText = scene.dark > 0.3
            ? "손전등을 비추거나 뒤집어 관측하세요!"
            : "뒤집기 또는 회전 버튼으로 관측하세요!";
        } else if (state.totalPlugged >= 4 && scene.dark >= 0.5) {
          tipText = scene.ambientLabel;
        }

        ctx.font = `700 ${Math.round(12.5 * scale)}px ${FONT_STACK}`;
        ctx.fillStyle = port.isQuantum && !port.observed
          ? "#7dd3fc"
          : scene.id === "laptop_side"
            ? "#1e293b"
            : "#cbd5e1";
        ctx.textAlign = "center";
        ctx.fillText(tipText, portX, tipY);
      }

      // Attempt pill (1트 / 2트 / 3트!) on right edge when attempts > 0
      if (port.attempts > 0) {
        const atText = `${port.attempts + 1}트 도전 중`;
        ctx.font = `800 ${Math.round(12 * scale)}px ${FONT_STACK}`;
        const aw = ctx.measureText(atText).width + 20 * scale;
        ctx.fillStyle = port.attempts >= 2 ? "#be123c" : "#b45309";
        roundRect(ctx, portX + bw / 2 + 8 * scale, badgeY - 12 * scale, aw, 24 * scale, 12 * scale);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.fillText(atText, portX + bw / 2 + 8 * scale + aw / 2, badgeY + 1);
      }

      ctx.restore();
    }

    drawParticles(ctx, particles) {
      for (const p of particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        if (p.shape === "rect") {
          ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    drawPopups(ctx, popups) {
      for (const pop of popups) {
        ctx.save();
        const alpha = Math.max(0, Math.min(1, pop.life / pop.maxLife));
        ctx.globalAlpha = alpha;
        ctx.font = `900 ${pop.size || 24}px ${FONT_STACK}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 5;
        ctx.strokeStyle = "rgba(9, 13, 21, 0.9)";
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color || "#fde047";
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }
    }

    drawToast(ctx, w, h, scale, toast) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, toast.alpha));
      ctx.font = `800 ${Math.round(14 * scale)}px ${FONT_STACK}`;
      const tw = ctx.measureText(toast.text).width;
      const bw = Math.min(w - 24, tw + 30 * scale);
      const bh = 34 * scale;
      const x = (w - bw) / 2;
      const y = h * 0.34 + 124 * scale - bh / 2;

      ctx.fillStyle = toast.kind === "fail"
        ? "rgba(190, 18, 60, 0.94)"
        : toast.kind === "meme"
          ? "rgba(124, 58, 237, 0.94)"
          : "rgba(5, 150, 105, 0.94)";
      roundRect(ctx, x, y, bw, bh, 17 * scale);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(toast.text, w / 2, y + bh / 2 + 1);
      ctx.restore();
    }
  }

  // 1080x1350 Result Certificate PNG renderer (pure Canvas, zero external assets)
  function drawCertificate(canvas, stats) {
    const ctx = canvas.getContext("2d");
    const W = 1080;
    const H = 1350;
    const sx = canvas.width / W;
    const sy = canvas.height / H;

    ctx.save();
    ctx.setTransform(sx, 0, 0, sy, 0, 0);

    // Warm ivory certificate base
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#fffdf7");
    bg.addColorStop(1, "#f3eee1");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle diagonal watermark pattern
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.025)";
    ctx.font = `900 42px ${FONT_STACK}`;
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.35);
    for (let y = -800; y <= 800; y += 160) {
      for (let x = -900; x <= 900; x += 380) {
        ctx.fillText("USB 1트 인증", x, y);
      }
    }
    ctx.restore();

    // Double ornamental border
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 12;
    roundRect(ctx, 36, 36, W - 72, H - 72, 24);
    ctx.stroke();

    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 5;
    roundRect(ctx, 58, 58, W - 116, H - 116, 16);
    ctx.stroke();

    // Top Navy Ribbon Header
    ctx.fillStyle = "#0f172a";
    roundRect(ctx, 110, 102, W - 220, 102, 16);
    ctx.fill();
    ctx.fillStyle = "#fbbf24";
    ctx.font = `800 32px ${FONT_STACK}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("밈집 아케이드 공식 기록증", W / 2, 154);

    // Main Certificate Title
    ctx.fillStyle = "#0f172a";
    ctx.font = `900 72px ${FONT_STACK}`;
    ctx.fillText("USB 1트 장인 인증서", W / 2, 286);

    ctx.fillStyle = "#64748b";
    ctx.font = `700 28px ${FONT_STACK}`;
    ctx.fillText("60초 단자 한 번에 꽂기 챌린지", W / 2, 344);

    // Grade Seal Emblem + USB graphic
    const gx = W / 2;
    const gy = 505;
    const medalGrad = ctx.createRadialGradient(gx - 25, gy - 30, 12, gx, gy, 118);
    if (stats.grade === "S+" || stats.grade === "S") {
      medalGrad.addColorStop(0, "#fef08a");
      medalGrad.addColorStop(0.65, "#f59e0b");
      medalGrad.addColorStop(1, "#b45309");
    } else if (stats.grade === "A" || stats.grade === "B") {
      medalGrad.addColorStop(0, "#bae6fd");
      medalGrad.addColorStop(0.65, "#0284c7");
      medalGrad.addColorStop(1, "#0c4a6e");
    } else {
      medalGrad.addColorStop(0, "#e2e8f0");
      medalGrad.addColorStop(1, "#64748b");
    }
    ctx.fillStyle = medalGrad;
    ctx.beginPath();
    ctx.arc(gx, gy, 112, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(gx, gy, 96, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = stats.grade === "S+" || stats.grade === "S" ? "#1e1b18" : "#fff";
    ctx.font = `900 84px ${FONT_STACK}`;
    ctx.fillText(stats.grade, gx, gy - 4);
    ctx.font = `800 24px ${FONT_STACK}`;
    ctx.fillText("GRADE", gx, gy + 54);

    // Rank Title Pill
    const rankW = Math.min(820, Math.max(460, stats.rankTitle.length * 46 + 90));
    ctx.fillStyle = "#1e293b";
    roundRect(ctx, (W - rankW) / 2, 650, rankW, 74, 37);
    ctx.fill();
    ctx.fillStyle = "#fde047";
    ctx.font = `800 38px ${FONT_STACK}`;
    ctx.fillText(stats.rankTitle, W / 2, 688);

    // Big Score Box
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 3;
    roundRect(ctx, 110, 758, W - 220, 146, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#64748b";
    ctx.font = `700 26px ${FONT_STACK}`;
    ctx.fillText("최종 기록 점수", W / 2, 800);
    ctx.fillStyle = "#0f172a";
    ctx.font = `900 76px ${FONT_STACK}`;
    ctx.fillText(`${stats.score.toLocaleString("ko-KR")} 점`, W / 2, 858);

    // 4 Stat Tiles (2x2 grid)
    const tiles = [
      { label: "꽂은 단자", val: `${stats.plugged}개` },
      { label: "1트 성공률", val: `${stats.oneTryRate}%` },
      { label: "최대 1트 연속", val: `${stats.maxStreak}콤보` },
      { label: "3트 법칙 발동", val: `${stats.threeTryCount}회` }
    ];
    const tw = 414;
    const th = 104;
    const gap = 32;
    const startX = 110;
    const startY = 930;
    tiles.forEach((tile, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const tx = startX + col * (tw + gap);
      const ty = startY + row * (th + 20);
      ctx.fillStyle = "#f8fafc";
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2.5;
      roundRect(ctx, tx, ty, tw, th, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#64748b";
      ctx.font = `700 22px ${FONT_STACK}`;
      ctx.fillText(tile.label, tx + tw / 2, ty + 32);
      ctx.fillStyle = "#0f172a";
      ctx.font = `900 40px ${FONT_STACK}`;
      ctx.fillText(tile.val, tx + tw / 2, ty + 72);
    });

    // Citation sentence
    ctx.fillStyle = "#334155";
    ctx.font = `700 24px ${FONT_STACK}`;
    ctx.fillText(stats.comment, W / 2, 1188);

    // Footer metadata + Red Korean Stamp Seal
    ctx.textAlign = "left";
    ctx.fillStyle = "#475569";
    ctx.font = `700 22px ${FONT_STACK}`;
    ctx.fillText(`발급일: ${stats.dateStr}`, 114, 1244);
    ctx.fillText(`인증번호: #USB-${stats.serial}`, 114, 1278);

    // Red stamp
    const rx = W - 182;
    const ry = 1230;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(-0.14);
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#dc2626";
    ctx.textAlign = "center";
    ctx.font = `900 22px ${FONT_STACK}`;
    ctx.fillText("인증", 0, -13);
    ctx.fillText("완료", 0, 15);
    ctx.restore();

    ctx.restore();
  }

  global.USB_SCENES = SCENES;
  global.USB_PORT_META = PORT_META;
  global.GameRenderer = GameRenderer;
  global.drawUSBCertificate = drawCertificate;
})(window);
