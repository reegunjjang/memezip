(function () {
  "use strict";

  const EPS = 1e-7;

  const ROUND_CONFIGS = [
    { round: 1, nodes: 5, targetEdges: 7, minCrossings: 3, timeLimit: 30, parMoves: 5, name: "외투 주머니 입문" },
    { round: 2, nodes: 6, targetEdges: 10, minCrossings: 5, timeLimit: 30, parMoves: 7, name: "바지 주머니 트위스트" },
    { round: 3, nodes: 7, targetEdges: 12, minCrossings: 8, timeLimit: 30, parMoves: 10, name: "출근길 지하철 매듭" },
    { round: 4, nodes: 8, targetEdges: 15, minCrossings: 11, timeLimit: 30, parMoves: 13, name: "후드티 주머니 보스" },
    { round: 5, nodes: 10, targetEdges: 19, minCrossings: 15, timeLimit: 30, parMoves: 17, name: "세탁기 직전 전설의 줄" }
  ];

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function pointToSegmentDist(p, a, b) {
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const lenSq = vx * vx + vy * vy;
    if (lenSq < EPS) return dist(p, a);
    let t = ((p.x - a.x) * vx + (p.y - a.y) * vy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
  }

  function orient(a, b, c) {
    return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  }

  function onSegment(a, b, p) {
    return (
      p.x >= Math.min(a.x, b.x) - EPS &&
      p.x <= Math.max(a.x, b.x) + EPS &&
      p.y >= Math.min(a.y, b.y) - EPS &&
      p.y <= Math.max(a.y, b.y) + EPS
    );
  }

  // Returns { x, y } if segments (p1,p2) and (p3,p4) intersect strictly (not only at shared endpoint)
  function segmentIntersection(p1, p2, p3, p4) {
    const d1 = orient(p3, p4, p1);
    const d2 = orient(p3, p4, p2);
    const d3 = orient(p1, p2, p3);
    const d4 = orient(p1, p2, p4);

    if (((d1 > EPS && d2 < -EPS) || (d1 < -EPS && d2 > EPS)) &&
        ((d3 > EPS && d4 < -EPS) || (d3 < -EPS && d4 > EPS))) {
      const denom = (p1.x - p2.x) * (p3.y - p4.y) - (p1.y - p2.y) * (p3.x - p4.x);
      if (Math.abs(denom) > EPS) {
        const t = ((p1.x - p3.x) * (p3.y - p4.y) - (p1.y - p3.y) * (p3.x - p4.x)) / denom;
        return { x: p1.x + t * (p2.x - p1.x), y: p1.y + t * (p2.y - p1.y) };
      }
      return { x: (p1.x + p2.x + p3.x + p4.x) / 4, y: (p1.y + p2.y + p3.y + p4.y) / 4 };
    }

    if (Math.abs(d1) <= EPS && onSegment(p3, p4, p1)) return { x: p1.x, y: p1.y };
    if (Math.abs(d2) <= EPS && onSegment(p3, p4, p2)) return { x: p2.x, y: p2.y };
    if (Math.abs(d3) <= EPS && onSegment(p1, p2, p3)) return { x: p3.x, y: p3.y };
    if (Math.abs(d4) <= EPS && onSegment(p1, p2, p4)) return { x: p4.x, y: p4.y };
    return null;
  }

  function analyzeCrossings(nodes, edges) {
    const edgeCrossed = new Array(edges.length).fill(false);
    const crossingPoints = [];
    const nodeCrossingCount = new Array(nodes.length).fill(0);
    let totalCrossings = 0;

    for (let i = 0; i < edges.length; i++) {
      const e1 = edges[i];
      for (let j = i + 1; j < edges.length; j++) {
        const e2 = edges[j];
        // Skip edges sharing a vertex
        if (e1[0] === e2[0] || e1[0] === e2[1] || e1[1] === e2[0] || e1[1] === e2[1]) {
          continue;
        }
        const hit = segmentIntersection(nodes[e1[0]], nodes[e1[1]], nodes[e2[0]], nodes[e2[1]]);
        if (hit) {
          edgeCrossed[i] = true;
          edgeCrossed[j] = true;
          totalCrossings++;
          crossingPoints.push(hit);
          nodeCrossingCount[e1[0]]++;
          nodeCrossingCount[e1[1]]++;
          nodeCrossingCount[e2[0]]++;
          nodeCrossingCount[e2[1]]++;
        }
      }
    }

    return { totalCrossings, edgeCrossed, crossingPoints, nodeCrossingCount };
  }

  function isConnected(nodeCount, edges) {
    if (nodeCount === 0) return true;
    const adj = Array.from({ length: nodeCount }, () => []);
    for (const [u, v] of edges) {
      adj[u].push(v);
      adj[v].push(u);
    }
    const seen = new Set([0]);
    const queue = [0];
    while (queue.length) {
      const cur = queue.shift();
      for (const nxt of adj[cur]) {
        if (!seen.has(nxt)) {
          seen.add(nxt);
          queue.push(nxt);
        }
      }
    }
    return seen.size === nodeCount;
  }

  function buildNodeKinds(count) {
    const kinds = [];
    for (let i = 0; i < count; i++) {
      if (i === 0) kinds.push({ type: "earbud-l", label: "L" });
      else if (i === 1) kinds.push({ type: "earbud-r", label: "R" });
      else if (i === 2) kinds.push({ type: "plug", label: "3.5" });
      else if (i === 3) kinds.push({ type: "remote", label: "±" });
      else if (i === 4) kinds.push({ type: "splitter", label: "Y" });
      else kinds.push({ type: "knot", label: String(i - 4) });
    }
    return kinds;
  }

  function generateSolvedLayout(nodeCount) {
    // Guaranteed cleanly spaced planar layout: outer ring + inner core when >= 7 nodes
    const outerCount = nodeCount <= 6 ? nodeCount : nodeCount <= 8 ? nodeCount - 1 : nodeCount - 2;
    const innerCount = nodeCount - outerCount;
    const pts = [];
    const rotOffset = Math.random() * Math.PI * 2;
    const outerRx = nodeCount >= 8 ? 0.37 : 0.34;
    const outerRy = nodeCount >= 8 ? 0.36 : 0.33;

    for (let i = 0; i < outerCount; i++) {
      const angle = rotOffset + (Math.PI * 2 * i) / outerCount + (Math.random() - 0.5) * 0.14;
      const radialJitter = 0.94 + Math.random() * 0.1;
      pts.push({
        x: Math.max(0.11, Math.min(0.89, 0.5 + Math.cos(angle) * outerRx * radialJitter)),
        y: Math.max(0.12, Math.min(0.88, 0.5 + Math.sin(angle) * outerRy * radialJitter))
      });
    }

    if (innerCount === 1) {
      pts.push({
        x: 0.5 + (Math.random() - 0.5) * 0.08,
        y: 0.5 + (Math.random() - 0.5) * 0.08
      });
    } else if (innerCount > 1) {
      for (let i = 0; i < innerCount; i++) {
        const angle = rotOffset + 0.4 + (Math.PI * 2 * i) / innerCount;
        pts.push({
          x: 0.5 + Math.cos(angle) * 0.15,
          y: 0.5 + Math.sin(angle) * 0.15
        });
      }
    }

    // Shuffle indices so L/R/plug are not always adjacent on the outer ring
    for (let i = pts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pts[i];
      pts[i] = pts[j];
      pts[j] = tmp;
    }

    return pts;
  }

  function buildPlanarEdges(solvedPts, targetEdges) {
    const n = solvedPts.length;
    const candidates = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        candidates.push({ u: i, v: j, d: dist(solvedPts[i], solvedPts[j]) });
      }
    }
    candidates.sort((a, b) => a.d - b.d);

    const edges = [];

    function canAdd(u, v) {
      const p1 = solvedPts[u];
      const p2 = solvedPts[v];
      // Prevent edge passing straight over a non-incident vertex
      for (let k = 0; k < n; k++) {
        if (k === u || k === v) continue;
        if (pointToSegmentDist(solvedPts[k], p1, p2) < 0.07) {
          return false;
        }
      }
      for (const [eu, ev] of edges) {
        if ((eu === u && ev === v) || (eu === v && ev === u)) return false;
        if (eu === u || eu === v || ev === u || ev === v) continue;
        if (segmentIntersection(p1, p2, solvedPts[eu], solvedPts[ev])) {
          return false;
        }
      }
      return true;
    }

    // First pass: Kruskal-like shortest edges so graph looks like a natural earphone web
    for (const c of candidates) {
      if (edges.length >= targetEdges) break;
      if (canAdd(c.u, c.v)) {
        edges.push([c.u, c.v]);
      }
    }

    // Guarantee connectedness even in odd cases
    if (!isConnected(n, edges)) {
      return null;
    }

    // Verify zero crossings in solved embedding
    const check = analyzeCrossings(solvedPts, edges);
    if (check.totalCrossings !== 0) {
      return null;
    }

    return edges;
  }

  function scramblePositions(solvedPts, edges, minCrossings) {
    const n = solvedPts.length;
    let bestPts = null;
    let bestCross = -1;

    for (let attempt = 0; attempt < 90; attempt++) {
      const candidate = [];
      const useCircle = attempt < 55;

      if (useCircle) {
        const order = Array.from({ length: n }, (_, i) => i);
        for (let i = n - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = order[i];
          order[i] = order[j];
          order[j] = tmp;
        }
        const rot = Math.random() * Math.PI * 2;
        for (let slot = 0; slot < n; slot++) {
          const angle = rot + (Math.PI * 2 * slot) / n + (Math.random() - 0.5) * 0.16;
          const r = 0.31 + Math.random() * 0.08;
          candidate[order[slot]] = {
            x: Math.max(0.11, Math.min(0.89, 0.5 + Math.cos(angle) * r)),
            y: Math.max(0.12, Math.min(0.88, 0.5 + Math.sin(angle) * r))
          };
        }
      } else {
        for (let i = 0; i < n; i++) {
          let placed = null;
          for (let tries = 0; tries < 40; tries++) {
            const p = {
              x: 0.12 + Math.random() * 0.76,
              y: 0.13 + Math.random() * 0.74
            };
            if (candidate.every((q) => dist(p, q) >= 0.16)) {
              placed = p;
              break;
            }
          }
          candidate.push(placed || { x: 0.14 + Math.random() * 0.72, y: 0.15 + Math.random() * 0.7 });
        }
      }

      // Enforce safe pairwise node spacing
      let minD = Infinity;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          minD = Math.min(minD, dist(candidate[i], candidate[j]));
        }
      }
      if (minD < 0.12) continue;

      const info = analyzeCrossings(candidate, edges);
      if (info.totalCrossings > bestCross) {
        bestCross = info.totalCrossings;
        bestPts = candidate;
      }
      if (info.totalCrossings >= minCrossings && info.totalCrossings <= minCrossings + Math.max(6, n)) {
        return candidate;
      }
    }

    return bestPts;
  }

  function generateRound(roundIndex) {
    const cfg = ROUND_CONFIGS[Math.max(0, Math.min(ROUND_CONFIGS.length - 1, roundIndex))];
    const kinds = buildNodeKinds(cfg.nodes);

    for (let retry = 0; retry < 40; retry++) {
      const solved = generateSolvedLayout(cfg.nodes);
      const edges = buildPlanarEdges(solved, cfg.targetEdges);
      if (!edges || edges.length < cfg.nodes) continue;

      const initial = scramblePositions(solved, edges, cfg.minCrossings);
      if (!initial) continue;

      const initialCheck = analyzeCrossings(initial, edges);
      if (initialCheck.totalCrossings >= 2) {
        return {
          config: cfg,
          edges,
          kinds,
          solved: solved.map((p) => ({ x: p.x, y: p.y })),
          initial: initial.map((p) => ({ x: p.x, y: p.y })),
          initialCrossings: initialCheck.totalCrossings
        };
      }
    }

    // Ultra-safe deterministic fallback (5-node planar house graph, 3 crossings)
    const solved = [
      { x: 0.25, y: 0.75 },
      { x: 0.75, y: 0.75 },
      { x: 0.75, y: 0.35 },
      { x: 0.25, y: 0.35 },
      { x: 0.5, y: 0.14 }
    ];
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [0, 2], [2, 4], [3, 4]
    ];
    const initial = [
      { x: 0.25, y: 0.25 },
      { x: 0.72, y: 0.78 },
      { x: 0.28, y: 0.78 },
      { x: 0.76, y: 0.28 },
      { x: 0.5, y: 0.82 }
    ];
    return {
      config: cfg,
      edges,
      kinds: buildNodeKinds(5),
      solved,
      initial,
      initialCrossings: analyzeCrossings(initial, edges).totalCrossings
    };
  }

  window.EarphonePuzzle = {
    ROUND_CONFIGS,
    analyzeCrossings,
    segmentIntersection,
    generateRound,
    scramblePositions,
    isConnected
  };
})();
