/**
 * Pure color science helpers (sRGB <-> CIE Lab ΔE76),
 * balanced stage difficulty generator, color families, and tier system.
 */
(function (global) {
  "use strict";

  const FAMILIES = [
    { id: "red", label: "로즈·레드", short: "레드", color: "#d95652", hues: [[342, 360], [0, 18]], sat: [38, 72], light: [38, 66] },
    { id: "yellow", label: "앰버·옐로", short: "옐로", color: "#d99d2b", hues: [[26, 62]], sat: [42, 76], light: [42, 68] },
    { id: "green", label: "세이지·그린", short: "그린", color: "#3f9b6f", hues: [[82, 160]], sat: [26, 62], light: [36, 65] },
    { id: "blue", label: "코발트·블루", short: "블루", color: "#3e78c8", hues: [[182, 238]], sat: [34, 70], light: [36, 66] },
    { id: "purple", label: "플럼·바이올렛", short: "보라", color: "#8b63c7", hues: [[255, 326]], sat: [28, 64], light: [38, 66] },
    { id: "slate", label: "스톤·슬레이트", short: "슬레이트", color: "#6c727d", hues: [[0, 360]], sat: [4, 15], light: [34, 68] }
  ];

  const TIERS = [
    { id: "night", minStage: 0, name: "야간모드 적응형", comment: "다크모드를 너무 사랑한 편안한 눈", color: "#686d78", badge: "LV.1" },
    { id: "tired", minStage: 5, name: "피곤한 모니터 눈", comment: "화면 밝기부터 살짝 올려보세요", color: "#8f7a64", badge: "LV.2" },
    { id: "daily", minStage: 9, name: "준수한 일상 색감", comment: "일상 속 포인트 컬러는 무리 없이 구분", color: "#3b8ea5", badge: "LV.3" },
    { id: "detective", minStage: 14, name: "예리한 시선 탐정", comment: "평균을 훌쩍 넘는 예민한 동공", color: "#2a9d7c", badge: "LV.4" },
    { id: "curator", minStage: 19, name: "감각파 컬러 큐레이터", comment: "페인트 톤 한 방울 차이도 캐치", color: "#d68c28", badge: "LV.5" },
    { id: "director", minStage: 25, name: "매의 눈 아트디렉터", comment: "미묘한 채도 변화 절대 못 참음", color: "#d95b43", badge: "LV.6" },
    { id: "calibrator", minStage: 31, name: "초정밀 캘리브레이터", comment: "RGB 숫자가 눈앞에 떠다니는 수준", color: "#9c4fc4", badge: "LV.7" },
    { id: "god", minStage: 38, name: "절대색감 신", comment: "모니터 공장에서 스카우트 연락 올 눈", color: "#191a1e", badge: "MAX" }
  ];

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function hslToRgb(h, s, l) {
    const hue = ((h % 360) + 360) % 360;
    const sat = clamp(s, 0, 100) / 100;
    const light = clamp(l, 0, 100) / 100;
    const c = (1 - Math.abs(2 * light - 1)) * sat;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = light - c / 2;
    let r1 = 0, g1 = 0, b1 = 0;

    if (hue < 60) { r1 = c; g1 = x; }
    else if (hue < 120) { r1 = x; g1 = c; }
    else if (hue < 180) { g1 = c; b1 = x; }
    else if (hue < 240) { g1 = x; b1 = c; }
    else if (hue < 300) { r1 = x; b1 = c; }
    else { r1 = c; b1 = x; }

    return [
      Math.round((r1 + m) * 255),
      Math.round((g1 + m) * 255),
      Math.round((b1 + m) * 255)
    ];
  }

  function rgbToHex(rgb) {
    return "#" + rgb.map((n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0")).join("").toUpperCase();
  }

  function rgbToCss(rgb) {
    return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
  }

  function linearize(channel) {
    const c = clamp(channel, 0, 255) / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function rgbToLab(rgb) {
    const r = linearize(rgb[0]);
    const g = linearize(rgb[1]);
    const b = linearize(rgb[2]);

    let x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
    let y = (r * 0.2126729 + g * 0.7151522 + b * 0.0721750) / 1.0;
    let z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883;

    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const fx = f(x);
    const fy = f(y);
    const fz = f(z);

    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }

  function deltaE(rgb1, rgb2) {
    const l1 = rgbToLab(rgb1);
    const l2 = rgbToLab(rgb2);
    const dL = l1[0] - l2[0];
    const da = l1[1] - l2[1];
    const db = l1[2] - l2[2];
    return Math.sqrt(dL * dL + da * da + db * db);
  }

  function getStageSpec(stage, mode) {
    if (mode === "hard") {
      let grid = 4;
      if (stage >= 3) grid = 5;
      if (stage >= 7) grid = 6;
      if (stage >= 12) grid = 7;
      if (stage >= 19) grid = 8;
      if (stage >= 27) grid = 9;

      // Exponential decay down to ultra-fine floor
      const targetDE = Math.max(0.85, 11.5 * Math.pow(0.895, stage - 1));
      return { grid, targetDE };
    }

    let grid = 2;
    if (stage >= 3) grid = 3;
    if (stage >= 5) grid = 4;
    if (stage >= 8) grid = 5;
    if (stage >= 12) grid = 6;
    if (stage >= 17) grid = 7;
    if (stage >= 23) grid = 8;
    if (stage >= 31) grid = 9;

    const targetDE = Math.max(1.05, 25.0 * Math.pow(0.902, stage - 1));
    return { grid, targetDE };
  }

  function pickFamily(prevIds) {
    const blocked = (prevIds || []).slice(-2);
    const pool = FAMILIES.filter((f) => !blocked.includes(f.id));
    const list = pool.length ? pool : FAMILIES;
    return list[Math.floor(Math.random() * list.length)];
  }

  function shiftRgbToTargetDE(baseRgb, targetDE, familyId) {
    // Choose a fair shift direction: mostly luminance shift with occasional subtle chroma/hue tint
    const roll = Math.random();
    let dir;
    if (familyId === "slate" || roll < 0.6) {
      // Luminance shift (all channels same direction, slight natural skew)
      const sign = Math.random() < 0.5 ? 1 : -1;
      dir = [sign * rand(0.88, 1.12), sign * rand(0.88, 1.12), sign * rand(0.88, 1.12)];
    } else if (roll < 0.84) {
      // Single/dual channel hue-chroma shift
      const idx = Math.floor(Math.random() * 3);
      const sign = Math.random() < 0.5 ? 1 : -1;
      dir = [sign * 0.28, sign * 0.28, sign * 0.28];
      dir[idx] = sign * 1.15;
    } else {
      // Warm/cool cross shift
      const sign = Math.random() < 0.5 ? 1 : -1;
      dir = [sign * 0.95, sign * 0.12, -sign * 0.95];
    }

    // If base color is bright, prefer darkening slightly; if dark, prefer brightening
    const avg = (baseRgb[0] + baseRgb[1] + baseRgb[2]) / 3;
    if (avg > 192 && dir[0] + dir[1] + dir[2] > 0) {
      dir = dir.map((v) => -v);
    } else if (avg < 68 && dir[0] + dir[1] + dir[2] < 0) {
      dir = dir.map((v) => -v);
    }

    const norm = Math.sqrt(dir[0] * dir[0] + dir[1] * dir[1] + dir[2] * dir[2]) || 1;
    dir = dir.map((v) => v / norm);

    // Binary search for magnitude yielding closest actual CIE76 ΔE
    let lo = 1;
    let hi = 135;
    let bestRgb = baseRgb.slice();
    let bestDiff = Infinity;
    let bestDE = 0;

    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) * 0.5;
      const cand = [
        clamp(Math.round(baseRgb[0] + dir[0] * mid), 0, 255),
        clamp(Math.round(baseRgb[1] + dir[1] * mid), 0, 255),
        clamp(Math.round(baseRgb[2] + dir[2] * mid), 0, 255)
      ];
      const de = deltaE(baseRgb, cand);
      const err = Math.abs(de - targetDE);
      if (cand[0] !== baseRgb[0] || cand[1] !== baseRgb[1] || cand[2] !== baseRgb[2]) {
        if (err < bestDiff) {
          bestDiff = err;
          bestRgb = cand;
          bestDE = de;
        }
      }
      if (de < targetDE) lo = mid;
      else hi = mid;
    }

    // Ultimate safety guarantee: never return identical RGB
    if (bestRgb[0] === baseRgb[0] && bestRgb[1] === baseRgb[1] && bestRgb[2] === baseRgb[2]) {
      const nudge = avg > 128 ? -4 : 4;
      bestRgb = [
        clamp(baseRgb[0] + nudge, 0, 255),
        clamp(baseRgb[1] + nudge, 0, 255),
        clamp(baseRgb[2] + nudge, 0, 255)
      ];
      bestDE = deltaE(baseRgb, bestRgb);
    }

    return { rgb: bestRgb, de: bestDE };
  }

  function generateRound(stage, mode, recentFamilies) {
    const spec = getStageSpec(stage, mode);
    const family = pickFamily(recentFamilies);
    const hueRange = family.hues[Math.floor(Math.random() * family.hues.length)];
    const h = rand(hueRange[0], hueRange[1]);
    const s = rand(family.sat[0], family.sat[1]);
    const l = rand(family.light[0], family.light[1]);

    const baseRgb = hslToRgb(h, s, l);
    const jitterDE = spec.targetDE * rand(0.92, 1.08);
    const shifted = shiftRgbToTargetDE(baseRgb, jitterDE, family.id);
    const total = spec.grid * spec.grid;
    const oddIndex = Math.floor(Math.random() * total);

    return {
      stage,
      grid: spec.grid,
      total,
      oddIndex,
      family,
      baseRgb,
      oddRgb: shifted.rgb,
      baseCss: rgbToCss(baseRgb),
      oddCss: rgbToCss(shifted.rgb),
      baseHex: rgbToHex(baseRgb),
      oddHex: rgbToHex(shifted.rgb),
      deltaE: Number(shifted.de.toFixed(2))
    };
  }

  function getTier(stage, mode, bestDelta) {
    // Hard mode rewards equivalent visual sharpness generously
    const effectiveStage = mode === "hard" ? stage + 5 : stage;
    let chosen = TIERS[0];
    for (const tier of TIERS) {
      if (effectiveStage >= tier.minStage) {
        chosen = tier;
      }
    }
    if (effectiveStage >= 32 && bestDelta !== null && bestDelta <= 2.1) {
      chosen = TIERS[TIERS.length - 1];
    }
    return chosen;
  }

  function getTierIndex(tier) {
    const idx = TIERS.findIndex((t) => t.id === tier.id);
    return idx >= 0 ? idx : 0;
  }

  global.ColorLab = {
    FAMILIES,
    TIERS,
    rgbToHex,
    deltaE,
    generateRound,
    getTier,
    getTierIndex
  };
})(window);
