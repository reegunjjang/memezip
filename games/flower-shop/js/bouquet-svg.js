/* ==========================================================================
   동네 꽃집 — Procedural Botanical SVG Renderer
   Draws live interactive bouquets, flower icons, customer avatars, and ribbons
   ========================================================================== */

(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function flowerIconMarkup(flowerId, size = 36) {
    switch (flowerId) {
      case 'rose':
        return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">
          <path d="M24 27 L24 44" stroke="#3F7852" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M24 35 Q16 32 14 26 Q21 26 24 33" fill="#4E9465"/>
          <path d="M24 37 Q32 34 34 29 Q27 29 24 35" fill="#3F7852"/>
          <circle cx="24" cy="18" r="11.5" fill="#C42536"/>
          <circle cx="20" cy="16" r="7" fill="#D93848"/>
          <circle cx="28" cy="17" r="6.8" fill="#E34B5A"/>
          <circle cx="24" cy="21" r="6.5" fill="#D93848"/>
          <path d="M19 17 C20 12 28 12 28 17 C28 21 21 22 21 18 C21 15 25 15 25 18" fill="none" stroke="#FF9BA5" stroke-width="2" stroke-linecap="round"/>
        </svg>`;
      case 'tulip':
        return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">
          <path d="M24 28 L24 44" stroke="#45855A" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M24 41 C15 36 13 27 17 21 C19 29 21 34 24 38" fill="#529B6B"/>
          <path d="M24 41 C33 36 35 28 31 23 C29 30 27 35 24 38" fill="#3E7C53"/>
          <path d="M14 14 C13 25 18 29 24 29 C30 29 35 25 34 14 L29 19 L24 10 L19 19 Z" fill="#F08A5D"/>
          <path d="M19 15 C19 23 21 28 24 28 C27 28 29 23 29 15 L24 10 Z" fill="#FCA97E"/>
          <path d="M16 16 C17 22 20 26 24 27" fill="none" stroke="#FFD6BD" stroke-width="1.6" stroke-linecap="round"/>
        </svg>`;
      case 'babysbreath':
        return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">
          <path d="M24 44 L24 24 M24 32 L15 20 M24 30 L33 19 M24 26 L19 13 M24 25 L29 12" stroke="#6B9E7B" stroke-width="2.2" stroke-linecap="round"/>
          <g fill="#FFFFFF" stroke="#7FB5C9" stroke-width="1.3">
            <circle cx="15" cy="19" r="4"/>
            <circle cx="20" cy="12" r="4.2"/>
            <circle cx="29" cy="12" r="4.2"/>
            <circle cx="34" cy="19" r="4"/>
            <circle cx="24" cy="18" r="4.4"/>
            <circle cx="13" cy="26" r="3.3"/>
            <circle cx="35" cy="26" r="3.3"/>
          </g>
          <g fill="#F6D87B">
            <circle cx="15" cy="19" r="1.1"/>
            <circle cx="20" cy="12" r="1.2"/>
            <circle cx="29" cy="12" r="1.2"/>
            <circle cx="34" cy="19" r="1.1"/>
            <circle cx="24" cy="18" r="1.3"/>
          </g>
        </svg>`;
      case 'sunflower':
        return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">
          <path d="M24 28 L24 44" stroke="#3F7852" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M24 37 Q15 35 14 29 Q21 29 24 35" fill="#4E9465"/>
          <g transform="translate(24,18)">
            <g fill="#F4B41A">
              <ellipse rx="3.4" ry="8.5" transform="rotate(0) translate(0,-8)"/>
              <ellipse rx="3.4" ry="8.5" transform="rotate(36) translate(0,-8)"/>
              <ellipse rx="3.4" ry="8.5" transform="rotate(72) translate(0,-8)"/>
              <ellipse rx="3.4" ry="8.5" transform="rotate(108) translate(0,-8)"/>
              <ellipse rx="3.4" ry="8.5" transform="rotate(144) translate(0,-8)"/>
              <ellipse rx="3.4" ry="8.5" transform="rotate(180) translate(0,-8)"/>
              <ellipse rx="3.4" ry="8.5" transform="rotate(216) translate(0,-8)"/>
              <ellipse rx="3.4" ry="8.5" transform="rotate(252) translate(0,-8)"/>
              <ellipse rx="3.4" ry="8.5" transform="rotate(288) translate(0,-8)"/>
              <ellipse rx="3.4" ry="8.5" transform="rotate(324) translate(0,-8)"/>
            </g>
            <circle r="7.2" fill="#5D3A22"/>
            <circle r="5.2" fill="#7A4F30" stroke="#422614" stroke-dasharray="1.5 2"/>
          </g>
        </svg>`;
      default:
        return '';
    }
  }

  function ribbonIconMarkup(ribbon) {
    return `<svg viewBox="0 0 44 26" width="36" height="22" aria-hidden="true">
      <path d="M22 14 L12 24 L16 24 L22 17 L28 24 L32 24 Z" fill="${ribbon.dark}"/>
      <path d="M22 13 C15 4 4 6 6 14 C8 20 17 18 22 14 Z" fill="${ribbon.color}" stroke="${ribbon.dark}" stroke-width="1"/>
      <path d="M22 13 C29 4 40 6 38 14 C36 20 27 18 22 14 Z" fill="${ribbon.color}" stroke="${ribbon.dark}" stroke-width="1"/>
      <circle cx="22" cy="13.5" r="3.8" fill="${ribbon.highlight}" stroke="${ribbon.dark}" stroke-width="1"/>
    </svg>`;
  }

  function customerAvatarMarkup(customer, mood = 'happy') {
    const mouth =
      mood === 'urgent'
        ? '<path d="M18 29 Q22 25 26 29" fill="none" stroke="#3B261C" stroke-width="2" stroke-linecap="round"/>'
        : mood === 'warn'
        ? '<line x1="18" y1="28" x2="26" y2="28" stroke="#3B261C" stroke-width="2" stroke-linecap="round"/>'
        : '<path d="M17.5 26.5 Q22 31 26.5 26.5" fill="none" stroke="#3B261C" stroke-width="2" stroke-linecap="round"/>';
    const sweat =
      mood === 'urgent'
        ? '<path d="M33 15 Q36 19 33 22 Q30 19 33 15 Z" fill="#6EC2E8"/>'
        : '';

    return `<svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">
      <rect width="44" height="44" rx="22" fill="#F5EBDC"/>
      <path d="M8 44 C10 34 34 34 36 44 Z" fill="${customer.shirt}"/>
      <circle cx="22" cy="21" r="11" fill="${customer.skin}"/>
      <path d="M11 20 C11 10 33 10 33 20 C31 15 26 14 22 14 C17 14 13 15 11 20 Z" fill="${customer.hair}"/>
      <circle cx="18" cy="21.5" r="1.6" fill="#2D211B"/>
      <circle cx="26" cy="21.5" r="1.6" fill="#2D211B"/>
      <circle cx="14.5" cy="24.5" r="2" fill="#F29EA6" opacity="0.55"/>
      <circle cx="29.5" cy="24.5" r="2" fill="#F29EA6" opacity="0.55"/>
      ${mouth}
      ${sweat}
    </svg>`;
  }

  // Deterministic pleasant bouquet fan layout slots (up to 10 stems)
  const BOUQUET_SLOTS = [
    { x: 160, y: 118, rot: 0, scale: 1.06 },
    { x: 120, y: 126, rot: -18, scale: 1.0 },
    { x: 200, y: 126, rot: 18, scale: 1.0 },
    { x: 140, y: 92, rot: -9, scale: 0.96 },
    { x: 180, y: 92, rot: 9, scale: 0.96 },
    { x: 96, y: 146, rot: -29, scale: 0.92 },
    { x: 224, y: 146, rot: 29, scale: 0.92 },
    { x: 160, y: 74, rot: 0, scale: 0.92 },
    { x: 112, y: 102, rot: -22, scale: 0.9 },
    { x: 208, y: 102, rot: 22, scale: 0.9 }
  ];

  function createBlossomGroup(flowerId, x, y, rot, scale) {
    let inner = '';
    if (flowerId === 'rose') {
      inner = `
        <circle cx="0" cy="0" r="20" fill="#BD2031"/>
        <circle cx="-7" cy="-3" r="12" fill="#D93848"/>
        <circle cx="7" cy="-2" r="12" fill="#E34B5A"/>
        <circle cx="0" cy="6" r="12" fill="#D93848"/>
        <circle cx="0" cy="-6" r="10.5" fill="#E85B69"/>
        <path d="M-8 -1 C-7 -10 8 -10 8 -1 C8 6 -5 8 -5 1 C-5 -4 4 -4 4 1" fill="none" stroke="#FFA5AE" stroke-width="2.6" stroke-linecap="round"/>
      `;
    } else if (flowerId === 'tulip') {
      inner = `
        <path d="M-17 -12 C-19 10 -10 18 0 18 C10 18 19 10 17 -12 L8 -3 L0 -20 L-8 -3 Z" fill="#EB7F52"/>
        <path d="M-9 -10 C-9 6 -5 16 0 16 C5 16 9 6 9 -10 L0 -20 Z" fill="#FCA97E"/>
        <path d="M-12 -8 C-11 4 -6 12 0 14" fill="none" stroke="#FFE0CB" stroke-width="2.2" stroke-linecap="round"/>
      `;
    } else if (flowerId === 'babysbreath') {
      inner = `
        <path d="M0 18 L0 -4 M0 10 L-14 -4 M0 8 L14 -5 M0 2 L-8 -15 M0 2 L9 -15" stroke="#689B78" stroke-width="2.2" stroke-linecap="round"/>
        <g fill="#FFFFFF" stroke="#7FB5C9" stroke-width="1.5">
          <circle cx="-14" cy="-5" r="6.2"/>
          <circle cx="-7" cy="-16" r="6.5"/>
          <circle cx="9" cy="-16" r="6.5"/>
          <circle cx="15" cy="-5" r="6.2"/>
          <circle cx="0" cy="-6" r="7"/>
          <circle cx="-16" cy="6" r="5"/>
          <circle cx="16" cy="6" r="5"/>
        </g>
        <g fill="#F4CF6A">
          <circle cx="-14" cy="-5" r="1.6"/>
          <circle cx="-7" cy="-16" r="1.7"/>
          <circle cx="9" cy="-16" r="1.7"/>
          <circle cx="15" cy="-5" r="1.6"/>
          <circle cx="0" cy="-6" r="1.9"/>
        </g>
      `;
    } else if (flowerId === 'sunflower') {
      const petals = [];
      for (let i = 0; i < 12; i++) {
        petals.push(`<ellipse rx="4.8" ry="13" transform="rotate(${i * 30}) translate(0,-13)"/>`);
      }
      inner = `
        <g fill="#F4B41A" stroke="#D9940B" stroke-width="0.7">${petals.join('')}</g>
        <circle r="11.5" fill="#59361F"/>
        <circle r="8.2" fill="#784C2E" stroke="#3F2412" stroke-width="1.2" stroke-dasharray="2 2.4"/>
      `;
    }
    return `<g transform="translate(${x}, ${y}) rotate(${rot}) scale(${scale})">${inner}</g>`;
  }

  /**
   * Renders the complete bouquet SVG into a target <svg> element.
   * @param {SVGSVGElement} svgEl
   * @param {Object} state - { stems: [{id, flowerId, thorns: [{id, side, t, trimmed}]}], paperId, ribbonId }
   * @param {Function} onThornClick - callback(stemId, thornId, clientX, clientY)
   */
  function renderBouquetSVG(svgEl, state, onThornClick) {
    if (!svgEl) return;
    const stems = state.stems || [];
    const paper = state.paperId ? global.FlowerData.getPaper(state.paperId) : null;
    const ribbon = state.ribbonId ? global.FlowerData.getRibbon(state.ribbonId) : null;

    const parts = [];

    // 1. Back Wrapping Paper Layer (crisp diamond/cone fan)
    if (paper) {
      parts.push(`
        <g class="bouquet-paper-back">
          <polygon points="160,304 54,118 118,54 160,82 202,54 266,118" fill="${paper.fill}" stroke="${paper.stroke}" stroke-width="2.5" stroke-linejoin="round"/>
          <polygon points="160,294 74,126 126,70 160,96 194,70 246,126" fill="${paper.inner}" opacity="0.88"/>
          <line x1="160" y1="295" x2="116" y2="78" stroke="${paper.shade}" stroke-width="1.5" opacity="0.5"/>
          <line x1="160" y1="295" x2="204" y2="78" stroke="${paper.shade}" stroke-width="1.5" opacity="0.5"/>
        </g>
      `);
    }

    // 2. Stems & Leaves (converging neatly at binding point 160, 232)
    const tieX = 160;
    const tieY = 232;
    const stemBottomY = 296;

    stems.forEach((stem, idx) => {
      const slot = BOUQUET_SLOTS[idx % BOUQUET_SLOTS.length];
      const tailX = tieX + (tieX - slot.x) * 0.24;
      const strokeW = stem.flowerId === 'sunflower' ? 5.2 : 3.8;
      parts.push(`
        <g class="bouquet-stem">
          <path d="M${slot.x} ${slot.y + 10} Q${(slot.x + tieX) / 2} ${(slot.y + tieY) / 2 + 12} ${tieX} ${tieY} L${tailX} ${stemBottomY}"
                fill="none" stroke="#3F7A52" stroke-width="${strokeW}" stroke-linecap="round"/>
          <ellipse cx="${(slot.x + tieX) / 2 - 8}" cy="${(slot.y + tieY) / 2 + 2}" rx="10" ry="4.5"
                   transform="rotate(${slot.rot - 26} ${(slot.x + tieX) / 2 - 8} ${(slot.y + tieY) / 2 + 2})"
                   fill="#529B6B" opacity="0.9"/>
        </g>
      `);
    });

    // 3. Blossoms (render baby's breath behind or interspersed nicely, then focal flowers)
    const indexedStems = stems.map((s, idx) => ({ stem: s, slot: BOUQUET_SLOTS[idx % BOUQUET_SLOTS.length], idx }));
    indexedStems.sort((a, b) => {
      const order = { babysbreath: 0, sunflower: 1, tulip: 2, rose: 3 };
      return (order[a.stem.flowerId] ?? 2) - (order[b.stem.flowerId] ?? 2);
    });
    indexedStems.forEach(({ stem, slot }) => {
      parts.push(createBlossomGroup(stem.flowerId, slot.x, slot.y, slot.rot, slot.scale));
    });

    // 4. Front Wrapping Paper Fold
    if (paper) {
      parts.push(`
        <g class="bouquet-paper-front">
          <polygon points="88,164 160,234 152,296 106,250" fill="${paper.shade}" stroke="${paper.stroke}" stroke-width="2" stroke-linejoin="round"/>
          <polygon points="232,164 160,234 168,296 214,250" fill="${paper.fill}" stroke="${paper.stroke}" stroke-width="2" stroke-linejoin="round"/>
          <polygon points="104,186 160,242 216,186 184,296 136,296" fill="${paper.fill}" stroke="${paper.stroke}" stroke-width="2.2" stroke-linejoin="round" opacity="0.96"/>
          <path d="M120 202 L160 242 L200 202" fill="none" stroke="${paper.inner}" stroke-width="3" stroke-linecap="round"/>
        </g>
      `);
    }

    // 5. Ribbon Bow (or twine when unwrapped)
    if (ribbon) {
      parts.push(`
        <g class="bouquet-ribbon">
          <rect x="131" y="224" width="58" height="14" rx="6" fill="${ribbon.color}" stroke="${ribbon.dark}" stroke-width="1.8"/>
          <path d="M156 236 L132 288 L145 282 L159 240 Z" fill="${ribbon.dark}"/>
          <path d="M164 236 L188 288 L175 282 L161 240 Z" fill="${ribbon.color}" stroke="${ribbon.dark}" stroke-width="1.2"/>
          <path d="M160 231 C138 206 106 214 114 236 C120 252 145 246 160 235 Z" fill="${ribbon.color}" stroke="${ribbon.dark}" stroke-width="1.8"/>
          <path d="M160 231 C182 206 214 214 206 236 C200 252 175 246 160 235 Z" fill="${ribbon.color}" stroke="${ribbon.dark}" stroke-width="1.8"/>
          <path d="M126 226 Q142 222 152 231" fill="none" stroke="${ribbon.highlight}" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M194 226 Q178 222 168 231" fill="none" stroke="${ribbon.highlight}" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="160" cy="232" r="8.5" fill="${ribbon.highlight}" stroke="${ribbon.dark}" stroke-width="1.8"/>
        </g>
      `);
    } else if (stems.length > 0 && !paper) {
      parts.push(`
        <rect x="142" y="227" width="36" height="8" rx="4" fill="#B58E63" opacity="0.85"/>
      `);
    }

    // 6. Interactive Untrimmed Thorns / Wild Stems (Always rendered on top so player can always tap to snip!)
    stems.forEach((stem, idx) => {
      const slot = BOUQUET_SLOTS[idx % BOUQUET_SLOTS.length];
      (stem.thorns || []).forEach((thorn) => {
        if (thorn.trimmed) return;
        const t = thorn.t; // 0.35 ~ 0.85 along stem
        const x = slot.x + (tieX - slot.x) * t;
        const y = slot.y + 14 + (tieY - slot.y - 10) * t;
        const dir = thorn.side === 'left' ? -1 : 1;
        parts.push(`
          <g class="thorn-hotspot" data-stem-id="${stem.id}" data-thorn-id="${thorn.id}" transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})">
            <circle r="15" fill="rgba(217, 56, 72, 0.16)" stroke="#D93848" stroke-width="1.5" stroke-dasharray="3 2"/>
            <path d="M0 -4 L${dir * 13} 0 L0 5 Z" fill="#C92A3A" stroke="#7A111C" stroke-width="1.2"/>
            <circle cx="${dir * 5}" cy="0" r="2" fill="#FFF0F2"/>
          </g>
        `);
      });
    });

    svgEl.innerHTML = parts.join('');

    // Attach direct click/tap handlers for thorns
    if (typeof onThornClick === 'function') {
      svgEl.querySelectorAll('.thorn-hotspot').forEach((el) => {
        el.addEventListener('click', (ev) => {
          ev.stopPropagation();
          onThornClick(el.dataset.stemId, el.dataset.thornId, ev.clientX, ev.clientY);
        });
      });
    }
  }

  function renderDemoBouquet(containerEl) {
    if (!containerEl) return;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 320 330');
    svg.setAttribute('aria-hidden', 'true');
    containerEl.innerHTML = '';
    containerEl.appendChild(svg);
    renderBouquetSVG(svg, {
      stems: [
        { id: 'd1', flowerId: 'rose', thorns: [] },
        { id: 'd2', flowerId: 'sunflower', thorns: [] },
        { id: 'd3', flowerId: 'tulip', thorns: [] },
        { id: 'd4', flowerId: 'babysbreath', thorns: [] },
        { id: 'd5', flowerId: 'rose', thorns: [] },
        { id: 'd6', flowerId: 'babysbreath', thorns: [] }
      ],
      paperId: 'pink',
      ribbonId: 'gold'
    });
  }

  global.BouquetRenderer = {
    flowerIconMarkup,
    ribbonIconMarkup,
    customerAvatarMarkup,
    renderBouquetSVG,
    renderDemoBouquet
  };
})(window);
