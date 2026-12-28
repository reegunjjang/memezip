'use strict';

(function (global) {
  function wrap(inner, bg) {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" class="item-svg" aria-hidden="true">' +
      '<circle cx="60" cy="60" r="50" fill="' + (bg || '#F5F3EC') + '"/>' +
      inner +
      '</svg>'
    );
  }

  const ICONS = {
    'pet-clear': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="52" y="16" width="16" height="9" rx="2" fill="#93C5FD"/>' +
      '<path d="M51 25h18l3 10c4 4 8 8 8 16v42c0 6-5 10-10 10H50c-5 0-10-4-10-10V51c0-8 4-12 8-16l3-10z" fill="#E0F2FE"/>' +
      '<path d="M40 58h40v20H40z" fill="none" stroke="#60A5FA" stroke-dasharray="4 3" stroke-width="2.5"/>' +
      '<path d="M48 44c0-3 2-5 5-5M48 83v10" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M42 70h36" stroke="#93C5FD" stroke-width="2"/>' +
      '</g>',
      '#EFF6FF'
    ),
    'shampoo-bottle': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M42 40c0-6 5-10 18-10s18 4 18 10v52c0 6-4 10-10 10H52c-6 0-10-4-10-10V40z" fill="#60A5FA"/>' +
      '<rect x="53" y="21" width="14" height="9" rx="2" fill="#E2E8F0"/>' +
      '<path d="M46 21h28M70 21l12-4" fill="none" stroke="#94A3B8" stroke-width="4" stroke-dasharray="3 2"/>' +
      '<rect x="49" y="54" width="22" height="24" rx="4" fill="#FFFFFF"/>' +
      '<path d="M60 60c-3 4-5 6-5 9a5 5 0 0010 0c0-3-2-5-5-9z" fill="#93C5FD" stroke="none"/>' +
      '</g>',
      '#EFF6FF'
    ),
    'delivery-box-clean': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M22 48h76l-8 44H30L22 48z" fill="#F8FAFC"/>' +
      '<path d="M20 42h80v10H20z" fill="#FFFFFF"/>' +
      '<path d="M36 58h48l-4 24H40l-4-24z" fill="#FED7AA" opacity="0.55" stroke="none"/>' +
      '<path d="M78 24l6 8M88 26l-2 9M68 25l1 8" stroke="#38BDF8" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="44" cy="33" r="4" fill="#7DD3FC" stroke="none"/>' +
      '<circle cx="57" cy="27" r="3" fill="#BAE6FD" stroke="none"/>' +
      '</g>',
      '#EFF6FF'
    ),
    'egg-tray-pet': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="22" y="34" width="76" height="54" rx="10" fill="#E0F2FE" fill-opacity="0.85"/>' +
      '<circle cx="38" cy="50" r="9" fill="#FFFFFF" stroke="#60A5FA"/>' +
      '<circle cx="60" cy="50" r="9" fill="#FFFFFF" stroke="#60A5FA"/>' +
      '<circle cx="82" cy="50" r="9" fill="#FFFFFF" stroke="#60A5FA"/>' +
      '<circle cx="38" cy="72" r="9" fill="#FFFFFF" stroke="#60A5FA"/>' +
      '<circle cx="60" cy="72" r="9" fill="#FFFFFF" stroke="#60A5FA"/>' +
      '<circle cx="82" cy="72" r="9" fill="#FFFFFF" stroke="#60A5FA"/>' +
      '<path d="M28 40h64" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>' +
      '</g>',
      '#EFF6FF'
    ),
    'iced-cup': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M36 42h48l-8 56H44L36 42z" fill="#E0F2FE" fill-opacity="0.9"/>' +
      '<path d="M32 42c0-15 12-23 28-23s28 8 28 23z" fill="#F0F9FF" fill-opacity="0.85"/>' +
      '<ellipse cx="60" cy="24" rx="7" ry="3.5" fill="#93C5FD"/>' +
      '<path d="M40 58h40" stroke="#60A5FA" stroke-width="2.5" stroke-dasharray="4 3"/>' +
      '<path d="M46 49l5 39" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>' +
      '</g>',
      '#EFF6FF'
    ),
    'yogurt-bottle': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M44 30h32l-2 16c5 6 7 12 7 21v21c0 7-6 12-12 12H51c-6 0-12-5-12-12V67c0-9 2-15 7-21l-2-16z" fill="#FDE68A"/>' +
      '<path d="M41 56h38v22H41z" fill="#FFFFFF"/>' +
      '<path d="M41 30h38l4-8" fill="none" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>' +
      '<rect x="49" y="63" width="22" height="7" rx="3" fill="#F59E0B" stroke="none"/>' +
      '</g>',
      '#EFF6FF'
    ),
    'styrofoam-white': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M22 44l38-18 38 18v38l-38 18-38-18V44z" fill="#FFFFFF"/>' +
      '<path d="M22 44l38 18 38-18M60 62v38" fill="none"/>' +
      '<circle cx="36" cy="64" r="3" fill="#E2E8F0" stroke="none"/>' +
      '<circle cx="48" cy="78" r="2.5" fill="#E2E8F0" stroke="none"/>' +
      '<circle cx="76" cy="68" r="3" fill="#E2E8F0" stroke="none"/>' +
      '<circle cx="85" cy="56" r="2.2" fill="#E2E8F0" stroke="none"/>' +
      '<circle cx="60" cy="40" r="3" fill="#E2E8F0" stroke="none"/>' +
      '</g>',
      '#EFF6FF'
    ),
    'detergent-jug': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="48" y="18" width="18" height="10" rx="2" fill="#1D4ED8"/>' +
      '<path d="M44 28h28c14 0 22 10 22 24v36c0 8-6 12-12 12H38c-6 0-12-4-12-12V54c0-16 8-26 18-26z" fill="#3B82F6"/>' +
      '<path d="M74 44h10c3 0 4 3 4 10v10c0 6-2 8-5 8H74V44z" fill="#EFF6FF"/>' +
      '<rect x="36" y="54" width="30" height="28" rx="5" fill="#FFFFFF"/>' +
      '<path d="M43 66h16M43 73h10" stroke="#60A5FA" stroke-width="3.5" stroke-linecap="round"/>' +
      '</g>',
      '#EFF6FF'
    ),
    'laundry-basket': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M24 38h72l-9 52H33L24 38z" fill="#60A5FA"/>' +
      '<rect x="19" y="32" width="82" height="9" rx="4" fill="#93C5FD"/>' +
      '<g fill="#EFF6FF" stroke="none">' +
      '<rect x="36" y="48" width="9" height="14" rx="4"/>' +
      '<rect x="55" y="48" width="9" height="14" rx="4"/>' +
      '<rect x="74" y="48" width="9" height="14" rx="4"/>' +
      '<rect x="41" y="68" width="9" height="14" rx="4"/>' +
      '<rect x="60" y="68" width="9" height="14" rx="4"/>' +
      '</g>' +
      '<path d="M62 32l-4 14 7 9-6 12" fill="none" stroke="#1C2621" stroke-width="2.6" stroke-linecap="round"/>' +
      '</g>',
      '#EFF6FF'
    ),
    'side-dish-container': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="24" y="44" width="72" height="44" rx="10" fill="#DBEAFE"/>' +
      '<rect x="20" y="36" width="80" height="12" rx="5" fill="#FFFFFF"/>' +
      '<path d="M36 58h48v18H36z" fill="#FFFFFF" stroke="#93C5FD" stroke-width="2"/>' +
      '<path d="M74 28l10-8M84 30l6-3" stroke="#38BDF8" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="48" cy="67" r="4" fill="#60A5FA" stroke="none"/>' +
      '<circle cx="62" cy="67" r="4" fill="#93C5FD" stroke="none"/>' +
      '</g>',
      '#EFF6FF'
    ),

    // 비닐 (10)
    'onion-mesh': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M52 20h16l-3 14h-10l-3-14z" fill="#EF4444"/>' +
      '<path d="M54 34c-18 6-24 22-22 44 2 14 14 22 28 22s26-8 28-22c2-22-4-38-22-44H54z" fill="#FEE2E2" stroke="#DC2626"/>' +
      '<g stroke="#DC2626" stroke-width="2.2" fill="none">' +
      '<path d="M40 42l40 38M48 36l36 34M34 56l38 36M80 42L40 80M72 36L36 70M86 56L48 92"/>' +
      '</g>' +
      '<rect x="49" y="29" width="22" height="6" rx="3" fill="#F59E0B"/>' +
      '</g>',
      '#F5F3FF'
    ),
    'snack-bag': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M30 22l6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5-3 76-6-5-6 5-6-5-6 5-6-5-6 5-6-5-6 5-6-5-6 5 3-76z" fill="#A78BFA"/>' +
      '<rect x="36" y="42" width="48" height="36" rx="6" fill="#FFFFFF"/>' +
      '<circle cx="52" cy="60" r="8" fill="#FBBF24"/>' +
      '<circle cx="69" cy="56" r="5" fill="#F59E0B"/>' +
      '<path d="M62 67h14" stroke="#7C3AED" stroke-width="3" stroke-linecap="round"/>' +
      '</g>',
      '#F5F3FF'
    ),
    'ramen-bag': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M24 30h72v62H24z" fill="#F97316"/>' +
      '<path d="M24 30h72v10H24zM24 82h72v10H24z" fill="#DC2626"/>' +
      '<rect x="36" y="46" width="48" height="30" rx="14" fill="#FEF3C7"/>' +
      '<path d="M44 62c5-7 9 7 14 0s9 7 14 0 5 5 6 2" fill="none" stroke="#B45309" stroke-width="3" stroke-linecap="round"/>' +
      '</g>',
      '#F5F3FF'
    ),
    'bubble-wrap': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="24" y="24" width="72" height="72" rx="10" fill="#EDE9FE"/>' +
      '<g fill="#FFFFFF" stroke="#8B5CF6" stroke-width="2.2">' +
      '<circle cx="40" cy="40" r="8"/><circle cx="60" cy="40" r="8"/><circle cx="80" cy="40" r="8"/>' +
      '<circle cx="40" cy="60" r="8"/><circle cx="60" cy="60" r="8"/><circle cx="80" cy="60" r="8"/>' +
      '<circle cx="40" cy="80" r="8"/><circle cx="60" cy="80" r="8"/><circle cx="80" cy="80" r="8"/>' +
      '</g>' +
      '</g>',
      '#F5F3FF'
    ),
    'parcel-vinyl': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M26 30h68l6 62H20l6-62z" fill="#DDD6FE"/>' +
      '<path d="M26 30h68v10H26z" fill="#C4B5FD"/>' +
      '<path d="M42 54l12-6 18 10 12-6" fill="none" stroke="#7C3AED" stroke-width="2.5" stroke-linecap="round"/>' +
      '<rect x="38" y="62" width="40" height="18" rx="3" fill="none" stroke="#7C3AED" stroke-dasharray="4 3" stroke-width="2.5"/>' +
      '</g>',
      '#F5F3FF'
    ),
    'disposable-glove': wrap(
      '<g stroke="#1C2621" stroke-width="2.8" stroke-linejoin="round">' +
      '<path d="M36 96V58l-8-14c-2-4 3-8 6-4l9 14V32c0-5 7-5 7 0v22V26c0-5 8-5 8 0v28V30c0-5 8-5 8 0v26V39c0-5 8-4 8 1v36c0 10-6 20-16 20H36z" fill="#FFFFFF" fill-opacity="0.88"/>' +
      '<path d="M46 66c3 4 12 6 18 2M44 78c4 3 13 3 19 0" fill="none" stroke="#A78BFA" stroke-width="2.5" stroke-linecap="round"/>' +
      '</g>',
      '#F5F3FF'
    ),
    'coffee-mix-bag': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="24" y="42" width="72" height="36" rx="4" fill="#C4B5FD" transform="rotate(-14 60 60)"/>' +
      '<rect x="27" y="42" width="10" height="36" fill="#7C3AED" transform="rotate(-14 60 60)"/>' +
      '<circle cx="62" cy="59" r="10" fill="#FEF3C7" stroke="#92400E" stroke-width="2.5"/>' +
      '<path d="M55 59h14" stroke="#92400E" stroke-width="3" stroke-linecap="round"/>' +
      '</g>',
      '#F5F3FF'
    ),
    'icepack-water': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="26" y="28" width="68" height="68" rx="10" fill="#E0F2FE"/>' +
      '<path d="M26 68c14-8 24 8 36 0s22-8 32 0v18c0 6-4 10-10 10H36c-6 0-10-4-10-10V68z" fill="#7DD3FC" stroke="none"/>' +
      '<path d="M60 40c-6 8-9 12-9 17a9 9 0 0018 0c0-5-3-9-9-17z" fill="#FFFFFF" stroke="#0284C7" stroke-width="2.6"/>' +
      '<rect x="26" y="28" width="68" height="68" rx="10" fill="none"/>' +
      '</g>',
      '#F5F3FF'
    ),
    'pet-label': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M22 48c18-10 38 10 56 0 10-6 18-3 22 2v26c-12 8-34-8-52 0-10 5-20 4-26-2V48z" fill="#C4B5FD"/>' +
      '<path d="M36 52v18M44 50v18M52 52v18M62 56h18" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M28 32l8-6M84 34l8-4" stroke="#7C3AED" stroke-width="3" stroke-linecap="round"/>' +
      '</g>',
      '#F5F3FF'
    ),
    'ziplock-clean': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="26" y="24" width="68" height="72" rx="8" fill="#F8FAFC" fill-opacity="0.9"/>' +
      '<path d="M26 37h68" stroke="#7C3AED" stroke-width="5"/>' +
      '<path d="M26 43h68" stroke="#3B82F6" stroke-width="2.5"/>' +
      '<path d="M40 58l14 14M66 56l14 14" stroke="#C4B5FD" stroke-width="4" stroke-linecap="round"/>' +
      '</g>',
      '#F5F3FF'
    ),

    // 종이 (9)
    'parcel-box': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M20 42l40-18 40 18v38l-40 18-40-18V42z" fill="#E8B87D"/>' +
      '<path d="M20 42l40 18 40-18" fill="none"/>' +
      '<path d="M60 60v38" fill="none"/>' +
      '<path d="M20 42l40-18 40 18-40 18-40-18z" fill="#F3D2A2"/>' +
      '<path d="M44 31l36 16" stroke="#C26D10" stroke-width="4" stroke-dasharray="5 4"/>' +
      '</g>',
      '#FFFBEB'
    ),
    'newspaper': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="24" y="24" width="72" height="72" rx="6" fill="#FAF6EC"/>' +
      '<rect x="33" y="34" width="54" height="10" rx="2" fill="#475569" stroke="none"/>' +
      '<rect x="33" y="51" width="24" height="22" rx="3" fill="#FCD34D" stroke="#1C2621" stroke-width="2"/>' +
      '<g stroke="#64748B" stroke-width="3" stroke-linecap="round">' +
      '<path d="M64 53h22M64 62h22M64 71h16M33 81h53"/>' +
      '</g>' +
      '</g>',
      '#FFFBEB'
    ),
    'pizza-lid-clean': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M22 36l68-10 10 56-68 10L22 36z" fill="#F3D2A2"/>' +
      '<path d="M36 46l42-6 5 28-42 6-5-28z" fill="#FAF6EC" stroke="#C26D10" stroke-width="2.2"/>' +
      '<path d="M48 60l6 6 14-14" fill="none" stroke="#16A34A" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M84 22l8 12" stroke="#1C2621" stroke-width="2.5" stroke-dasharray="3 3"/>' +
      '</g>',
      '#FFFBEB'
    ),
    'egg-tray-paper': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="20" y="36" width="80" height="50" rx="8" fill="#D6C7B2"/>' +
      '<g fill="#EFE6D8" stroke="#8C7355" stroke-width="2.4">' +
      '<circle cx="38" cy="52" r="9"/><circle cx="60" cy="52" r="9"/><circle cx="82" cy="52" r="9"/>' +
      '<circle cx="38" cy="72" r="9"/><circle cx="60" cy="72" r="9"/><circle cx="82" cy="72" r="9"/>' +
      '</g>' +
      '</g>',
      '#FFFBEB'
    ),
    'paper-bag-clean': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M44 40c0-14 32-14 32 0" fill="none" stroke="#92400E" stroke-width="3.5" stroke-dasharray="4 3"/>' +
      '<path d="M30 40h60l6 56H24l6-56z" fill="#E8B87D"/>' +
      '<path d="M30 40l6 56M90 40l-6 56" stroke="#C26D10" stroke-width="2.2"/>' +
      '<path d="M46 66h28" stroke="#FAF6EC" stroke-width="4" stroke-linecap="round"/>' +
      '</g>',
      '#FFFBEB'
    ),
    'milk-carton': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M40 38l20-16 20 16v56H40V38z" fill="#FFFFFF"/>' +
      '<path d="M40 38h40v12H40z" fill="#3B82F6"/>' +
      '<path d="M40 76h40v18H40z" fill="#60A5FA"/>' +
      '<path d="M40 38l20-16 20 16" fill="#DBEAFE"/>' +
      '<rect x="52" y="56" width="16" height="14" rx="3" fill="#EFF6FF" stroke="#3B82F6" stroke-width="2"/>' +
      '</g>',
      '#FFFBEB'
    ),
    'note-paper': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="28" y="24" width="66" height="72" rx="5" fill="#FFFFFF"/>' +
      '<g stroke="#D97706" stroke-width="2.5">' +
      '<path d="M40 42h42M40 54h42M40 66h34M40 78h26"/>' +
      '</g>' +
      '<g fill="#FDE68A" stroke="#1C2621" stroke-width="2">' +
      '<circle cx="28" cy="36" r="4"/><circle cx="28" cy="52" r="4"/><circle cx="28" cy="68" r="4"/><circle cx="28" cy="84" r="4"/>' +
      '</g>' +
      '</g>',
      '#FFFBEB'
    ),
    'paper-cup-rinsed': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M36 38h48l-8 56H44L36 38z" fill="#FAF6EC"/>' +
      '<ellipse cx="60" cy="38" rx="24" ry="6" fill="#FFFFFF"/>' +
      '<path d="M41 58h38l-3 18H44l-3-18z" fill="#FDE68A" stroke="#C26D10" stroke-width="2"/>' +
      '<path d="M74 22l8-6M82 28l6-1" stroke="#38BDF8" stroke-width="3" stroke-linecap="round"/>' +
      '</g>',
      '#FFFBEB'
    ),
    'book-no-vinyl': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="28" y="22" width="64" height="76" rx="5" fill="#D97706"/>' +
      '<path d="M36 22v76" stroke="#92400E" stroke-width="3"/>' +
      '<rect x="44" y="34" width="38" height="16" rx="3" fill="#FEF3C7"/>' +
      '<path d="M44 62h34M44 72h24" stroke="#FEF3C7" stroke-width="3" stroke-linecap="round"/>' +
      '<rect x="34" y="88" width="54" height="8" rx="2" fill="#FFFFFF" stroke="#1C2621" stroke-width="2.4"/>' +
      '</g>',
      '#FFFBEB'
    ),

    // 캔·유리 (9)
    'soda-can': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="38" y="24" width="44" height="72" rx="10" fill="#14B8A6"/>' +
      '<ellipse cx="60" cy="27" rx="22" ry="6" fill="#E2E8F0"/>' +
      '<path d="M38 48l10 8-10 8M82 48l-10 8 10 8" fill="none" stroke="#0F766E" stroke-width="3"/>' +
      '<path d="M46 56h28" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>' +
      '<circle cx="60" cy="27" r="4" fill="#94A3B8" stroke="none"/>' +
      '</g>',
      '#F0FDFA'
    ),
    'tuna-can': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<ellipse cx="60" cy="76" rx="34" ry="12" fill="#94A3B8"/>' +
      '<rect x="26" y="48" width="68" height="28" fill="#CBD5E1"/>' +
      '<ellipse cx="60" cy="48" rx="34" ry="12" fill="#F1F5F9"/>' +
      '<ellipse cx="60" cy="48" rx="26" ry="8" fill="#64748B"/>' +
      '<path d="M44 65h32" stroke="#0D9488" stroke-width="6" stroke-linecap="round"/>' +
      '<ellipse cx="80" cy="30" rx="14" ry="7" transform="rotate(24 80 30)" fill="#E2E8F0"/>' +
      '</g>',
      '#F0FDFA'
    ),
    'butane-can': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="40" y="30" width="40" height="66" rx="8" fill="#F59E0B"/>' +
      '<path d="M40 36c0-8 40-8 40 0" fill="#CBD5E1"/>' +
      '<rect x="55" y="16" width="10" height="10" rx="2" fill="#EF4444"/>' +
      '<rect x="46" y="48" width="28" height="28" rx="4" fill="#FEF3C7"/>' +
      '<circle cx="60" cy="62" r="5" fill="#1C2621"/>' +
      '<path d="M52 54l16 16" stroke="#DC2626" stroke-width="3" stroke-linecap="round"/>' +
      '</g>',
      '#F0FDFA'
    ),
    'soju-bottle': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M52 16h16v18c0 5 14 14 14 26v30c0 5-4 8-8 8H46c-4 0-8-3-8-8V60c0-12 14-21 14-26V16z" fill="#10B981" fill-opacity="0.85"/>' +
      '<rect x="50" y="14" width="20" height="7" rx="2" fill="#E2E8F0"/>' +
      '<rect x="44" y="60" width="32" height="22" rx="3" fill="#FAF6EC"/>' +
      '<path d="M49 48c-4 4-5 7-5 10" stroke="#A7F3D0" stroke-width="4" stroke-linecap="round"/>' +
      '</g>',
      '#F0FDFA'
    ),
    'jam-glass-jar': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="34" y="36" width="52" height="58" rx="14" fill="#CCFBF1" fill-opacity="0.9"/>' +
      '<rect x="36" y="24" width="48" height="14" rx="5" fill="#0D9488"/>' +
      '<rect x="42" y="54" width="36" height="24" rx="4" fill="#FFFFFF" stroke="#5EEAD4" stroke-width="2"/>' +
      '<path d="M43 44v38" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>' +
      '</g>',
      '#F0FDFA'
    ),
    'frying-pan': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M70 64l28 16" stroke="#475569" stroke-width="11" stroke-linecap="round"/>' +
      '<circle cx="48" cy="56" r="28" fill="#475569"/>' +
      '<circle cx="48" cy="56" r="21" fill="#64748B" stroke="#334155" stroke-width="2"/>' +
      '<path d="M36 46c4-5 12-8 19-6" fill="none" stroke="#CBD5E1" stroke-width="3.5" stroke-linecap="round"/>' +
      '</g>',
      '#F0FDFA'
    ),
    'spray-can': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="42" y="38" width="36" height="58" rx="7" fill="#0EA5E9"/>' +
      '<path d="M42 40c0-10 36-10 36 0" fill="#CBD5E1"/>' +
      '<rect x="52" y="22" width="16" height="11" rx="3" fill="#F8FAFC"/>' +
      '<g stroke="#38BDF8" stroke-width="3" stroke-linecap="round">' +
      '<path d="M74 26h14M74 20l12-6M74 32l12 6"/>' +
      '</g>' +
      '<rect x="48" y="54" width="24" height="26" rx="4" fill="#E0F2FE" stroke="none"/>' +
      '</g>',
      '#F0FDFA'
    ),
    'metal-hanger': wrap(
      '<g fill="none" stroke="#1C2621" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M60 40c0-8 10-8 10-16a10 10 0 00-20 0" stroke="#64748B"/>' +
      '<path d="M60 40L20 74h80L60 40z" stroke="#475569"/>' +
      '</g>',
      '#F0FDFA'
    ),
    'wine-bottle': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M54 16h12v22c0 8 15 12 15 26v28c0 4-3 6-7 6H46c-4 0-7-2-7-6V64c0-14 15-18 15-26V16z" fill="#065F46"/>' +
      '<rect x="46" y="60" width="28" height="22" rx="3" fill="#FEF3C7"/>' +
      '<path d="M47 56c-2 6-2 14-2 22" stroke="#6EE7B7" stroke-width="3.5" stroke-linecap="round"/>' +
      '<rect x="53" y="13" width="14" height="6" rx="1.5" fill="#D97706"/>' +
      '</g>',
      '#F0FDFA'
    ),

    // 일반쓰레기 (20)
    'receipt': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M32 22l7 4 7-4 7 4 7-4 7 4 7-4 7 4 7-4v74l-7-4-7 4-7-4-7 4-7-4-7 4-7-4-7 4V22z" fill="#FFFFFF"/>' +
      '<g stroke="#64748B" stroke-width="3" stroke-linecap="round">' +
      '<path d="M42 40h36M42 52h24M72 52h6M42 62h20M70 62h8M42 74h36"/>' +
      '</g>' +
      '<path d="M42 84h28" stroke="#1C2621" stroke-width="3.5" stroke-linecap="round"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'broken-glass': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M34 32l12 22 14-16 14 18 12-24-8 60H42l-8-60z" fill="#E0F2FE"/>' +
      '<path d="M56 54l8 16-12 10" fill="none" stroke="#0284C7" stroke-width="2.5"/>' +
      '<path d="M72 22l10 8-12 6 2-14z" fill="#BAE6FD"/>' +
      '<path d="M22 66l12 4-8 10-4-14z" fill="#BAE6FD"/>' +
      '<path d="M26 28l10 10-12 2 2-12z" fill="#FFFFFF"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'pizza-box-greasy': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="20" y="28" width="80" height="66" rx="6" fill="#E8B87D"/>' +
      '<circle cx="48" cy="56" r="16" fill="#B45309" opacity="0.55" stroke="none"/>' +
      '<circle cx="70" cy="66" r="14" fill="#B45309" opacity="0.5" stroke="none"/>' +
      '<circle cx="62" cy="46" r="9" fill="#DC2626" opacity="0.45" stroke="none"/>' +
      '<path d="M36 44c6 4 12 2 16 8M62 74c4-3 10-2 15 2" stroke="#92400E" stroke-width="2.8" fill="none" stroke-linecap="round"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'toothbrush': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M22 88l58-58c4-4 10 2 6 6L28 94c-4 4-10-2-6-6z" fill="#38BDF8"/>' +
      '<path d="M74 26l14 14-8 8-14-14 8-8z" fill="#FFFFFF"/>' +
      '<path d="M78 30l-5 5M82 34l-5 5M86 38l-5 5" stroke="#1C2621" stroke-width="2.2"/>' +
      '<path d="M36 74l12-12" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'rubber-glove': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M36 96V56l-9-14c-2-4 3-8 6-4l9 14V30c0-5 7-5 7 0v22V24c0-5 8-5 8 0v28V28c0-5 8-5 8 0v26V38c0-5 8-4 8 1v37c0 10-6 20-16 20H36z" fill="#F43F5E"/>' +
      '<rect x="34" y="84" width="38" height="12" rx="3" fill="#FB7185"/>' +
      '<path d="M44 62l12 8M44 70l10-6" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'pill-blister': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="24" y="26" width="72" height="68" rx="10" fill="#CBD5E1"/>' +
      '<g fill="#FFFFFF" stroke="#64748B" stroke-width="2.5">' +
      '<ellipse cx="44" cy="46" rx="11" ry="7"/><ellipse cx="76" cy="46" rx="11" ry="7"/>' +
      '<ellipse cx="44" cy="72" rx="11" ry="7"/><ellipse cx="76" cy="72" rx="11" ry="7"/>' +
      '</g>' +
      '<path d="M39 43l10 6M49 43l-10 6M71 69l10 6" stroke="#94A3B8" stroke-width="2.4" stroke-linecap="round"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'eggshell': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M26 62c0-20 14-34 26-34 8 0 12 4 16 10l-8 10 8 8-10 10-12-6-10 10-10-8z" fill="#FEF3C7"/>' +
      '<path d="M62 72l12-10 10 8 10-6c2 18-10 30-26 30-10 0-16-4-20-12l14-10z" fill="#FDE68A"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'fruit-foam-net': wrap(
      '<g stroke="#1C2621" stroke-width="2.8" stroke-linejoin="round">' +
      '<path d="M40 28h40c10 18 10 46 0 64H40c-10-18-10-46 0-64z" fill="#FFFFFF"/>' +
      '<g stroke="#F472B6" stroke-width="3.2" fill="none">' +
      '<path d="M34 38l48 44M44 28l42 40M30 56l36 36M84 38L36 82M74 28L34 68M88 56L52 92"/>' +
      '</g>' +
      '<path d="M40 28h40c10 18 10 46 0 64H40c-10-18-10-46 0-64z" fill="none"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'coated-flyer': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="28" y="22" width="64" height="76" rx="4" fill="#FDE047"/>' +
      '<rect x="36" y="32" width="48" height="22" rx="3" fill="#EF4444" stroke="none"/>' +
      '<path d="M36 66h48M36 76h34" stroke="#1C2621" stroke-width="3.5" stroke-linecap="round"/>' +
      '<path d="M26 70L76 20l14 0L26 84z" fill="#FFFFFF" opacity="0.55" stroke="none"/>' +
      '<rect x="28" y="22" width="64" height="76" rx="4" fill="none"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'straw': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M28 94l34-62 28-8" fill="none" stroke="#1C2621" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M28 94l34-62 28-8" fill="none" stroke="#F43F5E" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M56 38l8 5M60 32l8 4" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'ballpen': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M24 88l58-58 10 10-58 58-14 4 4-14z" fill="#3B82F6"/>' +
      '<path d="M74 22l18 18-10 10-18-18 10-10z" fill="#CBD5E1"/>' +
      '<path d="M34 78l10 10" stroke="#1C2621" stroke-width="3"/>' +
      '<path d="M62 42l16-16" stroke="#1C2621" stroke-width="4" stroke-linecap="round"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'heatproof-glass': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M22 48h76v28c0 10-8 16-18 16H40c-10 0-18-6-18-16V48z" fill="#E0F2FE"/>' +
      '<rect x="14" y="48" width="12" height="10" rx="4" fill="#E0F2FE"/>' +
      '<rect x="94" y="48" width="12" height="10" rx="4" fill="#E0F2FE"/>' +
      '<path d="M44 26c0 5-5 8-5 13M60 22c0 6-5 9-5 16M76 26c0 5-5 8-5 13" fill="none" stroke="#F97316" stroke-width="3.2" stroke-linecap="round"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'cup-ramen-stained': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M30 42h60l-10 50H40L30 42z" fill="#FAF6EC"/>' +
      '<ellipse cx="60" cy="42" rx="30" ry="9" fill="#EF4444"/>' +
      '<ellipse cx="60" cy="42" rx="22" ry="6" fill="#F97316"/>' +
      '<path d="M36 58c8 4 14-2 22 6s14 0 24 4" fill="none" stroke="#DC2626" stroke-width="6" stroke-linecap="round" opacity="0.72"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'mirror': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M55 68h10v28H55z" fill="#64748B"/>' +
      '<circle cx="60" cy="46" r="26" fill="#94A3B8"/>' +
      '<circle cx="60" cy="46" r="20" fill="#E2E8F0"/>' +
      '<path d="M48 34l24 24M58 26l-4 18 14 2" fill="none" stroke="#1C2621" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M46 56l18-18" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'foil': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M32 48l12-20 26-4 20 18-4 28-18 18-28-4-14-18 6-18z" fill="#CBD5E1"/>' +
      '<path d="M44 28l10 26 22-8M54 54L36 70M54 54l16 30M76 46l10 22" fill="none" stroke="#64748B" stroke-width="2.6"/>' +
      '<path d="M46 38l14-4" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'wet-wipe': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="22" y="48" width="76" height="42" rx="10" fill="#38BDF8"/>' +
      '<ellipse cx="60" cy="54" rx="18" ry="8" fill="#FFFFFF"/>' +
      '<path d="M52 52c0-18-8-26 6-30 14-4 10 12 18 18-6 6-8 10-8 12" fill="#FFFFFF"/>' +
      '<circle cx="40" cy="72" r="4" fill="#BAE6FD" stroke="none"/>' +
      '<circle cx="80" cy="72" r="4" fill="#BAE6FD" stroke="none"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'ceramic-mug': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M74 46h10c9 0 12 7 12 14s-3 14-12 14H74" fill="none" stroke="#D97706" stroke-width="7"/>' +
      '<path d="M28 38l14 14 10-12 12 14 12-16v42c0 8-6 12-14 12H42c-8 0-14-4-14-12V38z" fill="#FDE68A"/>' +
      '<path d="M52 40l-4 22 10 10" fill="none" stroke="#92400E" stroke-width="2.4"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'wooden-chopsticks': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M26 88L84 22l8 4-54 68-12-6z" fill="#D9A066"/>' +
      '<path d="M40 94L92 32l8 4-46 64-14-6z" fill="#E8B87D"/>' +
      '<path d="M68 42l10-12" stroke="#92400E" stroke-width="2.5" stroke-linecap="round"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'toothpaste-tube': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M24 38l58 20-8 24-58-20 8-24z" fill="#FFFFFF" transform="rotate(-18 54 60)"/>' +
      '<path d="M44 50l28-9 6 18-28 9-6-18z" fill="#38BDF8" stroke="none"/>' +
      '<rect x="82" y="34" width="12" height="16" rx="3" fill="#0284C7" transform="rotate(-18 88 42)"/>' +
      '<path d="M22 60l6 22" stroke="#94A3B8" stroke-width="5" stroke-linecap="round"/>' +
      '</g>',
      '#F1F5F9'
    ),
    'icepack-gel': wrap(
      '<g stroke="#1C2621" stroke-width="3" stroke-linejoin="round">' +
      '<rect x="26" y="28" width="68" height="68" rx="12" fill="#A5F3FC"/>' +
      '<path d="M36 56c10-14 24 14 36 0s12 8 14 14v12c0 4-3 6-7 6H41c-4 0-7-2-7-6V62z" fill="#06B6D4" opacity="0.6" stroke="none"/>' +
      '<path d="M60 40v28M46 54h28M50 44l20 20M70 44L50 64" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="26" y="28" width="68" height="68" rx="12" fill="none"/>' +
      '</g>',
      '#F1F5F9'
    )
  };

  const BIN_ICONS = {
    plastic: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M11 4h6v3l2 3c1 1.5 2 3 2 5v8a2 2 0 01-2 2H9a2 2 0 01-2-2v-8c0-2 1-3.5 2-5l2-3V4z" fill="currentColor" opacity="0.22"/><path d="M11 4h6v3l2 3c1 1.5 2 3 2 5v8a2 2 0 01-2 2H9a2 2 0 01-2-2v-8c0-2 1-3.5 2-5l2-3V4z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M8 15h12" stroke="currentColor" stroke-width="2"/></svg>',
    vinyl: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M8 6h12l2 18H6L8 6z" fill="currentColor" opacity="0.2"/><path d="M8 6h12l2 18H6L8 6z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M10 12c2-2 6 2 8 0M10 17c2-2 6 2 8 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    paper: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4 9l10-5 10 5v11l-10 5-10-5V9z" fill="currentColor" opacity="0.2"/><path d="M4 9l10-5 10 5v11l-10 5-10-5V9zM4 9l10 5 10-5M14 14v11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>',
    canglass: '<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="5" y="9" width="9" height="15" rx="2.5" fill="currentColor" opacity="0.22"/><rect x="5" y="9" width="9" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.1"/><path d="M18 5h3v5c1.5 1 2 2.5 2 5v7a2 2 0 01-2 2h-3a2 2 0 01-2-2v-7c0-2.5.5-4 2-5V5z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/></svg>',
    general: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M6 9h16l-1.5 15h-13L6 9z" fill="currentColor" opacity="0.2"/><path d="M6 9h16l-1.5 15h-13L6 9zM4 9h20M11 5h6v4h-6z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M11 13v7M17 13v7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };

  function getItemIcon(id) {
    return ICONS[id] || wrap('<circle cx="60" cy="60" r="24" fill="#CBD5E1"/>');
  }

  function getBinIcon(catId) {
    return BIN_ICONS[catId] || '';
  }

  global.RECYCLE_ICONS = {
    ICONS: ICONS,
    BIN_ICONS: BIN_ICONS,
    getItemIcon: getItemIcon,
    getBinIcon: getBinIcon
  };
})(window);
