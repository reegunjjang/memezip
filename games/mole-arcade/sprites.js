/* Original Vector Sprite Factory for K-오락실 두더지 잡기 (100% original SVG, no real brands) */
(function (global) {
  'use strict';

  function baseMoleBody(coatColor, bellyColor, hit, extraHead = '', extraProp = '', cheekColor = '#f4897b') {
    const eyes = hit
      ? `<path d="M40 62 L50 72 M50 62 L40 72 M70 62 L80 72 M80 62 L70 72" stroke="#24160E" stroke-width="4" stroke-linecap="round"/>
         <ellipse cx="60" cy="83" rx="9" ry="6" fill="#24160E"/>`
      : `<circle cx="45" cy="66" r="5.5" fill="#24160E"/>
         <circle cx="43.5" cy="64" r="1.8" fill="#FFF"/>
         <circle cx="75" cy="66" r="5.5" fill="#24160E"/>
         <circle cx="73.5" cy="64" r="1.8" fill="#FFF"/>
         <path d="M48 80 Q60 88 72 80" fill="none" stroke="#24160E" stroke-width="3.5" stroke-linecap="round"/>`;

    const stars = hit
      ? `<g fill="#FFE26A" stroke="#24160E" stroke-width="2">
           <polygon points="22,30 26,38 35,39 28,44 30,53 22,48 14,53 16,44 9,39 18,38"/>
           <polygon points="98,26 101,33 109,34 103,39 105,47 98,42 91,47 93,39 87,34 95,33"/>
         </g>`
      : '';

    return `<svg viewBox="0 0 120 124" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      ${stars}
      <!-- Mole body -->
      <path d="M22 122 C22 52 34 32 60 32 C86 32 98 52 98 122 Z" fill="${coatColor}" stroke="#24160E" stroke-width="4"/>
      <ellipse cx="60" cy="96" rx="23" ry="20" fill="${bellyColor}"/>
      <!-- Ears -->
      <circle cx="29" cy="48" r="10" fill="${coatColor}" stroke="#24160E" stroke-width="3.5"/>
      <circle cx="29" cy="48" r="5" fill="#E8A491"/>
      <circle cx="91" cy="48" r="10" fill="${coatColor}" stroke="#24160E" stroke-width="3.5"/>
      <circle cx="91" cy="48" r="5" fill="#E8A491"/>
      <!-- Face -->
      <ellipse cx="36" cy="76" rx="6" ry="3.8" fill="${cheekColor}" opacity="0.7"/>
      <ellipse cx="84" cy="76" rx="6" ry="3.8" fill="${cheekColor}" opacity="0.7"/>
      <ellipse cx="60" cy="73" rx="7" ry="5" fill="#D9534F" stroke="#24160E" stroke-width="2.5"/>
      ${eyes}
      <!-- Paws -->
      <ellipse cx="29" cy="99" rx="10" ry="7" fill="${coatColor}" stroke="#24160E" stroke-width="3.2"/>
      <ellipse cx="91" cy="99" rx="10" ry="7" fill="${coatColor}" stroke="#24160E" stroke-width="3.2"/>
      ${extraHead}
      ${extraProp}
    </svg>`;
  }

  function getMoleSvg(type, state = 'normal') {
    const hit = state === 'hit';
    const cracked = state === 'cracked';

    switch (type) {
      case 'bill':
        return baseMoleBody(
          '#8E5A3C',
          '#F3DEC0',
          hit,
          `<g transform="translate(26,6)">
             <rect x="0" y="6" width="68" height="28" rx="6" fill="#FFF7E4" stroke="#24160E" stroke-width="3.5"/>
             <rect x="6" y="12" width="56" height="8" rx="3" fill="#D93829"/>
             <text x="34" y="30" text-anchor="middle" font-size="11" font-weight="900" fill="#24160E">고지서</text>
           </g>`,
          `<g transform="translate(76,82) rotate(12)">
             <rect x="0" y="0" width="28" height="32" rx="4" fill="#FFFDF6" stroke="#24160E" stroke-width="3"/>
             <line x1="6" y1="9" x2="22" y2="9" stroke="#D93829" stroke-width="3"/>
             <line x1="6" y1="16" x2="20" y2="16" stroke="#24160E" stroke-width="2.5"/>
             <line x1="6" y1="23" x2="18" y2="23" stroke="#24160E" stroke-width="2.5"/>
           </g>`
        );

      case 'overtime':
        return baseMoleBody(
          '#695349',
          '#E7D8C5',
          hit,
          `<g>
             <!-- Office glasses & sweat -->
             <circle cx="45" cy="66" r="10.5" fill="none" stroke="#24160E" stroke-width="3"/>
             <circle cx="75" cy="66" r="10.5" fill="none" stroke="#24160E" stroke-width="3"/>
             <line x1="55.5" y1="66" x2="64.5" y2="66" stroke="#24160E" stroke-width="3"/>
             <rect x="33" y="11" width="54" height="22" rx="6" fill="#24160E"/>
             <text x="60" y="26" text-anchor="middle" font-size="11" font-weight="900" fill="#FFE26A">야근당첨</text>
           </g>`,
          `<g>
             <!-- Crooked tie -->
             <polygon points="56,88 64,88 68,112 60,119 52,112" fill="#D93829" stroke="#24160E" stroke-width="2.5"/>
             <!-- Midnight clock -->
             <circle cx="95" cy="84" r="13" fill="#FFF7E4" stroke="#24160E" stroke-width="3"/>
             <line x1="95" y1="84" x2="95" y2="76" stroke="#D93829" stroke-width="2.5" stroke-linecap="round"/>
             <line x1="95" y1="84" x2="101" y2="84" stroke="#24160E" stroke-width="2.5" stroke-linecap="round"/>
           </g>`
        );

      case 'impulse':
        return baseMoleBody(
          '#B4623C',
          '#FCE4C4',
          hit,
          `<g>
             <!-- Bargain headband -->
             <rect x="26" y="34" width="68" height="14" rx="5" fill="#F5B700" stroke="#24160E" stroke-width="3"/>
             <text x="60" y="45" text-anchor="middle" font-size="10" font-weight="900" fill="#24160E">마감특가</text>
           </g>`,
          `<g transform="translate(72,78)">
             <!-- Parcel box -->
             <rect x="0" y="6" width="34" height="28" rx="4" fill="#D49A5A" stroke="#24160E" stroke-width="3"/>
             <line x1="0" y1="16" x2="34" y2="16" stroke="#24160E" stroke-width="2.5"/>
             <rect x="13" y="6" width="8" height="28" fill="#F5E4C3" stroke="#24160E" stroke-width="2"/>
           </g>`
        );

      case 'armored':
        return baseMoleBody(
          '#7C523B',
          '#ECD8BE',
          hit,
          cracked
            ? `<g>
                 <path d="M26 42 Q60 12 94 42 Z" fill="#8EA0A8" stroke="#24160E" stroke-width="3.5" transform="rotate(-14 60 32)"/>
                 <path d="M52 24 L62 35 L56 42" fill="none" stroke="#FFE26A" stroke-width="3"/>
               </g>`
            : `<g>
                 <!-- Steel Installment Helmet -->
                 <path d="M23 48 C24 14 96 14 97 48 Z" fill="#7D919A" stroke="#24160E" stroke-width="4"/>
                 <path d="M35 30 Q60 20 84 30" fill="none" stroke="#D5E3E9" stroke-width="4" stroke-linecap="round"/>
                 <rect x="33" y="33" width="54" height="15" rx="4" fill="#D93829" stroke="#24160E" stroke-width="2.5"/>
                 <text x="60" y="44" text-anchor="middle" font-size="10" font-weight="900" fill="#FFF">할부철갑</text>
               </g>`,
          `<rect x="40" y="95" width="40" height="16" rx="4" fill="#F5B700" stroke="#24160E" stroke-width="2.5"/>
           <text x="60" y="106" text-anchor="middle" font-size="9.5" font-weight="900" fill="#24160E">${cracked ? '1방 남음' : '2연타!'}</text>`
        );

      case 'golden':
        return baseMoleBody(
          '#F5B700',
          '#FFF5C0',
          hit,
          `<g>
             <polygon points="35,34 43,14 60,26 77,14 85,34" fill="#FFE26A" stroke="#24160E" stroke-width="3.5" stroke-linejoin="round"/>
             <circle cx="60" cy="24" r="4" fill="#D93829"/>
           </g>`,
          `<g>
             <circle cx="94" cy="84" r="12" fill="#FFE26A" stroke="#24160E" stroke-width="3"/>
             <text x="94" y="88" text-anchor="middle" font-size="12" font-weight="900" fill="#24160E">₩</text>
           </g>`,
          '#FF8E53'
        );

      case 'boss':
        return baseMoleBody(
          '#4B261C',
          '#F5D2A8',
          hit,
          `<g>
             <polygon points="24,38 34,10 50,26 60,8 70,26 86,10 96,38" fill="#F5B700" stroke="#24160E" stroke-width="4" stroke-linejoin="round"/>
             <rect x="26" y="36" width="68" height="14" rx="4" fill="#D93829" stroke="#24160E" stroke-width="3"/>
             <text x="60" y="47" text-anchor="middle" font-size="10.5" font-weight="900" fill="#FFE26A">결산 대마왕</text>
             <!-- Angry brows -->
             <line x1="34" y1="56" x2="53" y2="62" stroke="#24160E" stroke-width="4.5" stroke-linecap="round"/>
             <line x1="86" y1="56" x2="67" y2="62" stroke="#24160E" stroke-width="4.5" stroke-linecap="round"/>
           </g>`,
          `<rect x="31" y="92" width="58" height="22" rx="5" fill="#D93829" stroke="#24160E" stroke-width="3"/>
           <text x="60" y="107" text-anchor="middle" font-size="11" font-weight="900" fill="#FFF">연타로 격파!</text>`
        );

      case 'salary':
      default:
        return `<svg viewBox="0 0 120 124" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <!-- Sparkles -->
          <g fill="${hit ? '#FF5533' : '#FFE26A'}" stroke="#24160E" stroke-width="2">
            <circle cx="19" cy="34" r="5"/>
            <circle cx="101" cy="38" r="4.5"/>
          </g>
          <!-- Envelope body -->
          <rect x="22" y="24" width="76" height="92" rx="10" fill="${hit ? '#F7D0CB' : '#FFF7DA'}" stroke="#24160E" stroke-width="4"/>
          <path d="M22 36 L60 62 L98 36" fill="${hit ? '#E69F97' : '#F3DF9B'}" stroke="#24160E" stroke-width="3.5" stroke-linejoin="round"/>
          <!-- Green cash bills peeking out -->
          <rect x="33" y="12" width="54" height="16" rx="4" fill="#23B476" stroke="#24160E" stroke-width="3.5"/>
          <circle cx="60" cy="20" r="4" fill="#E8FFF3"/>
          <!-- Red Korean Stamp / Label -->
          <rect x="34" y="68" width="52" height="24" rx="6" fill="${hit ? '#D93829' : '#1D8A5E'}" stroke="#24160E" stroke-width="2.5"/>
          <text x="60" y="85" text-anchor="middle" font-size="14" font-weight="900" fill="#FFF">${hit ? '으악!' : '월 급'}</text>
          <!-- Cute face -->
          ${hit
            ? `<path d="M42 46 L50 54 M50 46 L42 54 M70 46 L78 54 M78 46 L70 54" stroke="#24160E" stroke-width="3.5" stroke-linecap="round"/>`
            : `<circle cx="46" cy="49" r="3.8" fill="#24160E"/>
               <circle cx="74" cy="49" r="3.8" fill="#24160E"/>
               <path d="M54 54 Q60 59 66 54" fill="none" stroke="#24160E" stroke-width="2.8" stroke-linecap="round"/>`}
          <text x="60" y="109" text-anchor="middle" font-size="10.5" font-weight="900" fill="#1D8A5E">${hit ? '지켜줘요ㅠ' : '절대 사수!'}</text>
        </svg>`;
    }
  }

  function getHammerSvg(isFever = false) {
    const headFill = isFever ? '#FFD43B' : '#E5392A';
    const ridgeFill = isFever ? '#FFF2A6' : '#F5B700';
    const handleFill = isFever ? '#FF8A1F' : '#F5B700';

    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <!-- Handle -->
      <rect x="46" y="45" width="14" height="46" rx="6" transform="rotate(-24 53 68)" fill="${handleFill}" stroke="#24160E" stroke-width="4"/>
      <!-- Squeaky accordion head -->
      <g transform="rotate(-24 44 34)">
        <rect x="14" y="14" width="62" height="36" rx="10" fill="${headFill}" stroke="#24160E" stroke-width="4"/>
        <rect x="10" y="18" width="12" height="28" rx="5" fill="${ridgeFill}" stroke="#24160E" stroke-width="3.5"/>
        <rect x="68" y="18" width="12" height="28" rx="5" fill="${ridgeFill}" stroke="#24160E" stroke-width="3.5"/>
        <line x1="33" y1="16" x2="33" y2="48" stroke="#24160E" stroke-width="3"/>
        <line x1="45" y1="16" x2="45" y2="48" stroke="#24160E" stroke-width="3"/>
        <line x1="57" y1="16" x2="57" y2="48" stroke="#24160E" stroke-width="3"/>
        <rect x="24" y="20" width="40" height="6" rx="3" fill="rgba(255,255,255,0.4)"/>
      </g>
    </svg>`;
  }

  global.MoleSprites = {
    getMoleSvg,
    getHammerSvg,
  };
})(window);
