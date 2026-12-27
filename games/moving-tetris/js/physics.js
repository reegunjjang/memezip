/* Physics, Support Graph, Center of Gravity, Stability & Star Rating Engine */
(function (global) {
  'use strict';

  function rotateCells(cells, times) {
    let res = cells.map(([x, y]) => [x, y]);
    const steps = ((times % 4) + 4) % 4;
    for (let i = 0; i < steps; i++) {
      res = res.map(([x, y]) => [-y, x]);
      const minX = Math.min(...res.map((c) => c[0]));
      const minY = Math.min(...res.map((c) => c[1]));
      res = res.map(([x, y]) => [x - minX, y - minY]);
    }
    res.sort((a, b) => (a[1] - b[1]) || (a[0] - b[0]));
    return res;
  }

  function getPieceBounds(cells) {
    const maxX = Math.max(...cells.map((c) => c[0]));
    const maxY = Math.max(...cells.map((c) => c[1]));
    return { w: maxX + 1, h: maxY + 1 };
  }

  function getAbsCells(piece) {
    const item = global.MovingData.ITEMS[piece.key];
    const rel = rotateCells(item.cells, piece.rot || 0);
    return rel.map(([dx, dy]) => [piece.x + dx, piece.y + dy]);
  }

  function buildGrid(cols, rows, placedPieces, ignoreUid = null) {
    const grid = Array.from({ length: rows }, () => Array(cols).fill(null));
    for (const p of placedPieces) {
      if (ignoreUid && p.uid === ignoreUid) continue;
      const cells = getAbsCells(p);
      for (const [x, y] of cells) {
        if (x >= 0 && x < cols && y >= 0 && y < rows) {
          grid[y][x] = p.uid;
        }
      }
    }
    return grid;
  }

  function canPlace(cols, rows, placedPieces, key, rot, ox, oy, ignoreUid = null) {
    const item = global.MovingData.ITEMS[key];
    const rel = rotateCells(item.cells, rot);
    const grid = buildGrid(cols, rows, placedPieces, ignoreUid);
    for (const [dx, dy] of rel) {
      const x = ox + dx;
      const y = oy + dy;
      if (x < 0 || x >= cols || y < 0 || y >= rows) return false;
      if (grid[y][x] !== null) return false;
    }
    return true;
  }

  function evaluateLoad(stage, placedPieces) {
    const { cols, rows, cogTol, minStab } = stage;
    const ITEMS = global.MovingData.ITEMS;
    const totalRequired = stage.items.length;
    const remaining = Math.max(0, totalRequired - placedPieces.length);

    if (placedPieces.length === 0) {
      return {
        empty: true,
        remaining,
        totalWeight: 0,
        usedCells: 0,
        density: 0,
        cogX: 0.5,
        cogY: 0,
        cogDiff: 0,
        cogPass: true,
        stability: 100,
        stabPass: true,
        floatingUids: [],
        crushedUids: [],
        overhangBadUids: [],
        overhangMildUids: [],
        heavyOnSoftUids: [],
        issues: [],
        pass: false,
        stars: 0
      };
    }

    const byUid = new Map();
    const grid = Array.from({ length: rows }, () => Array(cols).fill(null));
    let usedCells = 0;

    for (const p of placedPieces) {
      const absCells = getAbsCells(p);
      byUid.set(p.uid, { piece: p, item: ITEMS[p.key], absCells });
      for (const [x, y] of absCells) {
        if (x >= 0 && x < cols && y >= 0 && y < rows) {
          grid[y][x] = p.uid;
          usedCells++;
        }
      }
    }

    // Build support adjacency (piece -> pieces resting directly below it)
    const directSupportUids = new Map();
    const touchesFloor = new Set();
    const overhangBadUids = [];
    const overhangMildUids = [];
    const heavyOnSoftSet = new Set();
    const crushedSet = new Set();

    let totalWeight = 0;
    let weightedX = 0;
    let weightedY = 0;

    for (const [uid, info] of byUid.entries()) {
      const { item, absCells } = info;
      const cellSet = new Set(absCells.map(([x, y]) => x + ',' + y));

      // Center of mass of piece
      const meanX = absCells.reduce((s, [x]) => s + x + 0.5, 0) / absCells.length / cols;
      const meanYFromFloor = absCells.reduce((s, [, y]) => s + (rows - (y + 0.5)), 0) / absCells.length / rows;
      totalWeight += item.weight;
      weightedX += item.weight * meanX;
      weightedY += item.weight * meanYFromFloor;

      // Bottom exposed cells
      const bottomCells = absCells.filter(([x, y]) => !cellSet.has(x + ',' + (y + 1)));
      let supportedCount = 0;
      const belowSet = new Set();

      for (const [x, y] of bottomCells) {
        if (y === rows - 1) {
          supportedCount++;
          touchesFloor.add(uid);
        } else if (y + 1 < rows && grid[y + 1][x] !== null) {
          const bUid = grid[y + 1][x];
          supportedCount++;
          belowSet.add(bUid);
          const belowInfo = byUid.get(bUid);
          if (belowInfo) {
            if (item.heavy && belowInfo.item.soft) {
              heavyOnSoftSet.add(belowInfo.piece.uid);
            }
          }
        }
      }

      directSupportUids.set(uid, belowSet);

      if (supportedCount > 0) {
        const ratio = supportedCount / bottomCells.length;
        if (ratio < 0.5) overhangBadUids.push(uid);
        else if (ratio < 1.0) overhangMildUids.push(uid);
      }

      // Fragile check: anything sitting directly above any cell of this fragile piece
      if (item.fragile) {
        for (const [x, y] of absCells) {
          if (y - 1 >= 0 && grid[y - 1][x] !== null && grid[y - 1][x] !== uid) {
            crushedSet.add(uid);
            break;
          }
        }
      }
    }

    // Transitive grounding BFS from floor pieces upward
    const grounded = new Set(touchesFloor);
    let changed = true;
    while (changed) {
      changed = false;
      for (const [uid, belowSet] of directSupportUids.entries()) {
        if (grounded.has(uid)) continue;
        for (const bUid of belowSet) {
          if (grounded.has(bUid)) {
            grounded.add(uid);
            changed = true;
            break;
          }
        }
      }
    }

    const floatingUids = [];
    for (const uid of byUid.keys()) {
      if (!grounded.has(uid)) floatingUids.push(uid);
    }

    const crushedUids = Array.from(crushedSet);
    const heavyOnSoftUids = Array.from(heavyOnSoftSet);

    const cogX = totalWeight > 0 ? weightedX / totalWeight : 0.5;
    const cogY = totalWeight > 0 ? weightedY / totalWeight : 0;
    const cogDiff = Math.abs(cogX - 0.5);
    const cogPass = cogDiff <= cogTol + 1e-6;

    // Stability calculation
    let stability = 100;
    stability -= floatingUids.length * 40;
    stability -= crushedUids.length * 45;
    stability -= overhangBadUids.length * 18;
    stability -= overhangMildUids.length * 7;
    stability -= heavyOnSoftUids.length * 16;
    if (cogY > 0.48) {
      stability -= Math.round((cogY - 0.48) * 65);
    }
    stability -= Math.round(Math.max(0, cogDiff - 0.03) * 140);
    stability = Math.max(0, Math.min(100, stability));

    const stabPass = stability >= minStab;
    const density = Math.round((usedCells / (cols * rows)) * 100);

    const issues = [];
    if (remaining > 0) issues.push(`아직 싣지 않은 짐이 ${remaining}개 남아 있습니다.`);
    if (floatingUids.length > 0) issues.push(`공중에 떠 있는 짐 ${floatingUids.length}개! 바닥이나 다른 짐 위에 밀착하세요.`);
    if (crushedUids.length > 0) issues.push(`파손주의 품목(${crushedUids.length}개) 위에 짐이 올라가 파손 위험이 있습니다!`);
    if (!cogPass) {
      issues.push(
        cogX < 0.5
          ? `무게중심이 뒤쪽으로 쏠렸습니다 (${(cogX * 100).toFixed(1)}%). 무거운 짐을 앞(운전석) 쪽으로 옮겨주세요.`
          : `무게중심이 앞쪽으로 쏠렸습니다 (${(cogX * 100).toFixed(1)}%). 무거운 짐을 뒤쪽으로 분산해 주세요.`
      );
    }
    if (heavyOnSoftUids.length > 0) issues.push(`무거운 가전이 부드러운 박스/선풍기 위를 눌러 안정도가 떨어집니다.`);
    if (overhangBadUids.length > 0) issues.push(`받침 없이 크게 튀어나온 짐(${overhangBadUids.length}개)이 흔들립니다.`);
    if (!stabPass && floatingUids.length === 0 && crushedUids.length === 0) {
      issues.push(`적재 안정도 ${stability}% (목표 ${minStab}% 이상 필요). 무거운 짐을 아래쪽에 배치하세요.`);
    }

    const pass =
      remaining === 0 &&
      floatingUids.length === 0 &&
      crushedUids.length === 0 &&
      cogPass &&
      stabPass;

    let stars = 0;
    if (pass) {
      stars = 1;
      const star2Stab = Math.max(minStab + 7, 84);
      const star3Stab = Math.max(minStab + 12, 92);
      if (
        stability >= star2Stab &&
        cogDiff <= cogTol * 0.72 + 1e-6 &&
        heavyOnSoftUids.length === 0
      ) {
        stars = 2;
      }
      if (
        stability >= star3Stab &&
        cogDiff <= cogTol * 0.48 + 1e-6 &&
        overhangBadUids.length === 0 &&
        overhangMildUids.length === 0 &&
        heavyOnSoftUids.length === 0
      ) {
        stars = 3;
      }
    }

    return {
      empty: false,
      remaining,
      totalWeight,
      usedCells,
      density,
      cogX,
      cogY,
      cogDiff,
      cogPass,
      stability,
      stabPass,
      floatingUids,
      crushedUids,
      overhangBadUids,
      overhangMildUids,
      heavyOnSoftUids,
      issues,
      pass,
      stars
    };
  }

  global.MovingPhysics = {
    rotateCells,
    getPieceBounds,
    getAbsCells,
    buildGrid,
    canPlace,
    evaluateLoad
  };
})(window);
