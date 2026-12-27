"use strict";
// 거실 그리기. S는 game.js의 현재 상태
const Scene = (() => {
  const cv = document.getElementById("scene"), c = cv.getContext("2d");
  let W = 420, H = 500;
  function resize() {
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    W = 420; H = 420 * r.height / r.width;
    c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  }
  const rr = (x, y, w, h, r, fill) => {
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    c.fillStyle = fill; c.fill();
  };
  const el = (x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); };
  const text = (s, x, y, size, color, align = "center") => {
    c.font = `900 ${size}px system-ui,"Noto Sans KR",sans-serif`; c.textAlign = align;
    c.lineWidth = 4; c.strokeStyle = "rgba(0,0,0,.7)"; c.strokeText(s, x, y); c.fillStyle = color; c.fillText(s, x, y);
  };

  function eye(x, y, open) {
    if (open) { el(x, y, 6, 7, "#fff"); el(x + 1, y + 1, 2.6, 3, "#111"); }
    else { c.beginPath(); c.arc(x, y - 2, 5, 0.25, Math.PI - 0.25); c.strokeStyle = "#2a1c18"; c.lineWidth = 2; c.stroke(); }
  }

  function draw(S, t) {
    const hy = H * 0.3, cx = W / 2;
    const alert = S.fam === "alert", warn = S.fam === "warn", woke = S.mode === "over" && S.woke;
    // 벽과 창문
    const g = c.createLinearGradient(0, 0, 0, hy); g.addColorStop(0, "#0d1330"); g.addColorStop(1, "#1a2348");
    c.fillStyle = g; c.fillRect(0, 0, W, hy);
    rr(24, hy * 0.14, 82, hy * 0.58, 6, "#2d3a6b"); rr(28, hy * 0.14 + 4, 74, hy * 0.58 - 8, 4, "#101c46");
    el(78, hy * 0.34, 13, 13, "#f5efc8"); el(84, hy * 0.31, 12, 12, "#101c46");
    c.fillStyle = "#2d3a6b"; c.fillRect(64, hy * 0.16, 3, hy * 0.54);
    rr(332, hy * 0.2, 56, 56, 28, "#27325c");
    c.strokeStyle = "#cdd8ff"; c.lineWidth = 3; c.beginPath(); c.moveTo(360, hy * 0.2 + 28); c.lineTo(375, hy * 0.2 + 28); c.moveTo(360, hy * 0.2 + 28); c.lineTo(360, hy * 0.2 + 10); c.stroke();
    // 바닥
    c.fillStyle = "#2b1d18"; c.fillRect(0, hy, W, H - hy);
    const back = S.dir === "back", remain = Math.max(0, S.total - S.shown);
    const yAt = d => hy + 26 + (H - hy - 26) * 1.5 / (1.5 + d);
    const first = Math.floor(S.shown);
    for (let i = first + 12; i >= first - 1; i--) {
      const near = Math.max(-0.6, i - S.shown), far = i + 1 - S.shown;
      if (far <= -0.6) continue;
      const y0 = yAt(far), y1 = yAt(near);
      c.fillStyle = (i % 2) ? "#3d2a20" : "#462f23"; c.fillRect(0, y0, W, y1 - y0);
      c.fillStyle = "#1c120e"; c.fillRect(0, y0, W, 1.5);
      const sx = ((i * 137) % 300) + 60; c.fillRect(sx, y0, 1.5, y1 - y0);
      if (S.creaky.has(i) && i < S.total) {
        const k = (y1 - y0);
        el(cx - 62, y0 + k * 0.5, 3, 2, "#b7a089"); el(cx + 62, y0 + k * 0.5, 3, 2, "#b7a089");
        c.strokeStyle = "#e0a15a"; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - 30, y0 + k * 0.3); c.lineTo(cx - 8, y0 + k * 0.62); c.lineTo(cx + 8, y0 + k * 0.4); c.lineTo(cx + 32, y0 + k * 0.68); c.stroke();
      }
    }
    // 목적지: 냉장고 또는 내 방 문
    const s = Math.min(1, 0.4 + 0.6 * 1.5 / (1.5 + remain * 0.45));
    const far = remain + 0.6; // 도착해도 발에 가리지 않게 살짝 뒤에
    const by = yAt(far) + 4;
    c.save(); c.translate(cx, by); c.scale(s, s);
    if (back) {
      rr(-62, -190, 124, 190, 6, "#6b5138"); rr(-52, -180, 104, 180, 4, "#f7c76b");
      c.fillStyle = "#8a6844"; c.fillRect(-52, -180, 70, 180); el(8, -90, 5, 5, "#ffe29a");
      text("내 방", -16, -130, 20, "#fff");
    } else {
      const open = S.door / 100;
      rr(-58, -196, 116, 196, 10, "#c9dcef");
      if (open > 0) {
        const lg = c.createRadialGradient(0, -100, 5, 0, -100, 170);
        lg.addColorStop(0, `rgba(255,250,210,${0.75 * open})`); lg.addColorStop(1, "rgba(255,250,210,0)");
        rr(-52, -190, 104, 184, 6, "#fffbe0");
        c.fillStyle = "#9db4c8"; for (let k = 1; k < 4; k++) c.fillRect(-52, -190 + k * 46, 104, 4);
        el(-22, -154, 14, 10, "#ffd35a"); el(20, -106, 20, 16, "#3fae5a"); el(-16, -62, 24, 9, "#a9613c");
        c.fillStyle = lg; c.fillRect(-170, -270, 340, 300);
      }
      const dw = 116 * (1 - open * 0.8);
      rr(-58, -196, dw, 196, 8, "#e4f0fb");
      c.fillStyle = "#8ea3bd"; c.fillRect(-58, -126, dw, 3); c.fillRect(-58 + dw - 14, -178, 6, 40); c.fillRect(-58 + dw - 14, -108, 6, 56);
    }
    c.restore();
    // 어둠
    const dk = c.createRadialGradient(cx, by - 80, 60, cx, by - 80, H * 0.9);
    dk.addColorStop(0, "rgba(3,6,20,0)"); dk.addColorStop(1, "rgba(3,6,20,.55)");
    c.fillStyle = dk; c.fillRect(0, 0, W, H);

    // 아빠 (소파, 왼쪽)
    const fy = hy + (H - hy) * 0.3, br = Math.sin(t * 2) * (S.fam === "snore" ? 5 : 2);
    const toss = warn ? Math.sin(t * 24) * 3 : 0;
    rr(-20, fy - 36, 126, 96, 18, "#35416f"); rr(-20, fy + 20, 142, 46, 14, "#414f86");
    el(58 + toss, fy + 20, 54, 24 + br, "#7b5ea7");
    el(52 + toss, fy - 14 - (alert || woke ? 8 : 0), 30, 29, "#e0ab85"); el(52 + toss, fy - 36 - (alert || woke ? 8 : 0), 28, 12, "#231915");
    const ey = fy - 16 - (alert || woke ? 8 : 0);
    eye(42 + toss, ey, alert || woke); eye(64 + toss, ey, alert || woke);
    el(53 + toss, ey + 16, 6, S.fam === "snore" ? 6 + br / 2 : 2, "#5a2a24");
    text("아빠", 30, fy + 84, 13, "#aab6e0");
    // 강아지 (방석, 오른쪽)
    const dy = hy + (H - hy) * 0.52;
    el(366, dy + 26, 58, 20, "#7a3f55"); el(372 - toss, dy + 10, 40, 22 + br / 2, "#d9a15c"); el(342 - toss, dy + 4 - (alert || woke ? 10 : 0), 22, 20, "#e8b670");
    const pe = dy + 1 - (alert || woke ? 10 : 0);
    el(324 - toss, pe - 6, 8, 16, "#a86c35", 0.5); el(360 - toss, pe - 6, 8, 16, "#a86c35", -0.5);
    eye(334 - toss, pe, alert || woke); eye(350 - toss, pe, alert || woke); el(342 - toss, pe + 12, 5, 4, "#231915");
    text("초코(개)", 368, dy + 64, 13, "#aab6e0");

    if (woke) { text("누구야…?!", 110, fy - 74, 30, "#ff6b78"); text("왈!!", 340, dy - 40, 30, "#ff6b78"); }
    else if (alert) { text("👀 !!", 62, fy - 66, 28, "#ff6b78"); text("!", 342, dy - 30, 34, "#ff6b78"); }
    else if (warn) { text("뒤척…", 72, fy - 62, 24, "#ffd35a"); }
    else if (S.fam === "snore") { const w = Math.sin(t * 9) * 3; text("드르러엉~", 86 + w, fy - 62, 26, "#8fd3ff"); }
    else { const p = (t * 0.6) % 1; c.globalAlpha = 1 - p; text("z", 84 + p * 20, fy - 38 - p * 36, 16 + p * 14, "#cdd8ff"); c.globalAlpha = 1; }

    // 내 양말 발
    for (let k = 0; k < 2; k++) {
      const moving = S.foot === k ? S.anim : 0;
      const lift = Math.sin(moving * Math.PI) * 46;
      const x = cx + (k ? 46 : -46), y = H - 14 - lift;
      el(x, H - 6, 27 - lift * 0.2, 9, "rgba(0,0,0,.4)");
      el(x, y - 26, 22, 36, "#eef1f8"); el(x, y - 54, 19, 17, "#eef1f8");
      c.fillStyle = "#ff6b78"; c.fillRect(x - 21, y - 16, 42, 7);
      rr(x - 17, y - 2, 34, 60, 6, "#4b5a8f");
    }
    // 들고 있는 야식
    if (S.snack && back) text(S.snack.icon, cx, H - 82 + Math.sin(t * 5) * 3, 46, "#fff");
    if (alert) { c.strokeStyle = `rgba(255,70,90,${0.55 + 0.35 * Math.sin(t * 14)})`; c.lineWidth = 10; c.strokeRect(0, 0, W, H); }
    if (S.noise > 70 && S.mode !== "over") { c.fillStyle = `rgba(255,60,60,${(S.noise - 70) / 200})`; c.fillRect(0, 0, W, H); }
  }
  return { resize, draw };
})();
