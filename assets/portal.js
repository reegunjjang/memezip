/* 모든 페이지가 함께 쓰는 기능. 기록은 전부 이 브라우저의 localStorage에만 남습니다. */
(function () {
  'use strict';
  var games = window.MEMEZIP_GAMES || [];
  var byId = {};
  games.forEach(function (g) { byId[g.id] = g; });

  function read(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v === null ? fallback : v; } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }
  function lead(list, ok) {
    var n = 0;
    if (!Array.isArray(list)) return 0;
    while (n < list.length && ok(list[n], n)) n++;
    return n;
  }

  /* 게임마다 저장 형식이 달라서 여기서 "몇 단계까지 깼는지"로 통일합니다 */
  var SUBWAY_GOAL = [2, 4, 3, 3, 3, 4, 5];
  var TEN = [[300, 35], [500, 30], [700, 25], [750, 22], [800, 20], [850, 18], [900, 16], [930, 14], [960, 12], [1000, 10]];
  var SOMAEK = [3, 4, 2, 3, 5, 4, 2, 3, 4, 5];
  function stars(key, pick) {
    return function () { return { done: Math.min(10, lead(pick(read(key, null) || {}), function (n) { return n > 0; })), total: 10, unit: 'STAGE ' }; };
  }
  var own = function (d) { return d.stars; };
  /* 별을 { "1": 3, "2": 1 } 꼴로 적는 게임은 1단계부터 줄 세웁니다 */
  function rows(pick) {
    return function (d) { var o = pick(d) || {}, l = []; for (var i = 1; i <= 10; i++) l.push(o[i] || 0); return l; };
  }
  var progress = {
    'ramen': stars('ramen.save', own),
    'samgyeopsal': stars('samgyeop.stars', function (d) { return d; }),
    'bungeoppang': stars('bungeo-v1', own),
    'dalgona': stars('dalgona.cut.v1', own),
    'alt-tab': stars('alt-tab-survivor:1', own),
    'tanghulu': stars('tanghulu-craft-v1', own),
    'cvs-nightshift': function () { var p = stars('cvs-nightshift-v1', own)(); p.unit = 'DAY '; return p; },
    'claw-arcade': stars('claw_arcade_save_v1', rows(function (d) { return d.stageStars; })),
    'delivery-dash': stars('deliveryDashSaveV1', rows(own)),
    'holiday-defense': stars('holiday-defense-save-v1', own),
    'hanriver-defense': stars('hr_defense_save_v1', rows(function (d) { return d.stageStars; })),
    'pcbang-tycoon': function () { var p = stars('memezip-pcbang-v1', own)(); p.unit = 'DAY '; return p; },
    'parking-master': stars('parking-master-v1', rows(own)),
    'tteokbokki-cart': stars('memezip_tteokbokki_cart_v1', rows(function (d) { return d.stageStars; })),
    'ticketing-war': stars('ticket-war.01', function (d) { return d.best; }),
    'coin-karaoke': stars('coin_karaoke_save_v1', rows(function (d) { return d.clearedStages; })),
    'last-train-run': function () {
      var d = read('lastTrain.run.v1', null) || {};
      return { done: d.cleared ? 10 : Math.max(0, Math.min(9, Math.floor(+d.unlocked || 1) - 1)), total: 10, unit: 'STAGE ' };
    },
    'dodge-poop': function () { return { done: Math.max(0, Math.min(10, Math.floor(+(read('sprout.dodge.v1', null) || {}).stage) || 0)), total: 10, unit: 'STAGE ' }; },
    'battery-1pct': function () { return { done: Math.max(0, Math.min(10, Math.floor(+read('battery-1pct-best', 0)) || 0)), total: 10, unit: 'STAGE ' }; },
    'cat-defense': function () { return { done: lead(read('catpush.stars', []), function (s) { return s > 0; }), total: 10, unit: 'STAGE ' }; },
    'subway': function () {
      var p = read('seat.progress', {}) || {};
      return { done: Math.min(7, lead(p.best, function (b, i) { return b !== null && b >= SUBWAY_GOAL[i]; })), total: 7, unit: 'LV.' };
    },
    'ten-second': function () {
      return { done: lead(TEN, function (l, i) { var s = read('chaos-lv' + (i + 1), null); return s !== null && Math.abs(s - l[0]) <= l[1]; }), total: 10, unit: 'LV.' };
    },
    'somaek': function () {
      return { done: Math.min(10, lead(read('somaek.stages.v1', []), function (a, i) { return typeof a === 'number' && Math.abs(a - SOMAEK[i] * 10) <= 15; })), total: 10, unit: 'LV.' };
    },
    'arcade-dance': stars('arcade_dance_save_v1', rows(function (d) { var o = d.stages || {}, m = {}; for (var k in o) m[k] = (o[k] && o[k].stars) || 0; return m; })),
    'bakery-oven': function () { var p = stars('bakery-oven-v1', own)(); p.unit = 'DAY '; return p; },
    'banchan-market': stars('banchan-stall-v1', own),
    'bathhouse-master': stars('bathhouse-master-v1', own),
    'bingsu-tower': function () { var p = stars('bingsu-tower-v1', own)(); p.unit = 'DAY '; return p; },
    'bug-hunter': stars('bugHunterRoom.v1', own),
    'cafe-rush': function () { var p = stars('cafe-rush-v1', own)(); p.unit = 'DAY '; return p; },
    'camping-fire': stars('k_camping_fire_save_v1', rows(function (d) { return d.stageStars; })),
    'cat-cafe': function () { var p = stars('cat_cafe_butler_v1', own)(); p.unit = 'DAY '; return p; },
    'chicken-fryer': stars('chicken-fryer.v1', own),
    'exam-awake': stars('exam-awake.v1', own),
    'fishing-master': stars('localFish_v1', function (d) { return d.records; }),
    'flower-shop': stars('flower_shop_tycoon_save_v1', rows(function (d) { return d.stageStars; })),
    'gukbap-master': function () { var p = stars('gukbap-master-v1', own)(); p.unit = 'DAY '; return p; },
    'gym-pt': stars('k_gym_pt_save_v1', rows(function (d) { return d.stageStars; })),
    'hair-salon': stars('dongne_hair_salon_save_v1', rows(function (d) { return d.stageStars; })),
    'highway-toll': stars('toll-road-v1', own),
    'jjajang-wok': function () { var p = stars('jjajang-wok-v1', own)(); p.unit = 'DAY '; return p; },
    'laundry-master': stars('laundry-master.v1', own),
    'mole-arcade': function () {
      var c = (read('mole_arcade_records_v1', null) || {}).clearedStages || [];
      var n = 0; while (n < 10 && Array.isArray(c) && c.indexOf(n + 1) >= 0) n++;
      return { done: n, total: 10, unit: 'STAGE ' };
    },
    'moving-tetris': stars('k_moving_tetris_save_v1', rows(own)),
    'night-taxi': stars('night-taxi-v1', function (d) { return d.best; }),
    'school-canteen': stars('school_canteen_save_v1', rows(function (d) { return d.stageStars; })),
    'ski-slope': stars('kski-slope-save-v1', own)
  };

  /* 12월 28일 추가분: 별을 배열이나 { 단계: 별 } 꼴로 저장합니다. 별을 받은 단계 수를 셉니다 */
  var STAR_SAVES = {
    'apartment-water': ['apt-water-v1', 'best'],
    'aquarium-route': ['reef-route-v1', 'best'],
    'traffic-conductor': ['rush-junction-1', 'best'],
    'cinema-manager': ['cine-keeper-v1', 'stars'],
    'harbor-crane': ['port-tower-v1', 'stars'],
    'comic-rental': ['comic-shop-v1', 'stars'],
    'frame-workshop': ['frame-shop-v1', 'stars'],
    'grain-mill': ['grain_mill_save_v1', 'stageStars'],
    'night-market': ['night_market_tycoon_v1', 'stars'],
    'optician-shop': ['optician_shop_save_v1', 'stageStars'],
    'photo-studio': ['photoStudioSave_v1', 'stageStars'],
    'post-office': ['post_office_master_v1', 'stageStars'],
    'bike-repair': ['bike_repair_save_v1', 'stageStars'],
    'hardware-store': ['hw_store_master_v1', 'stageStars'],
    'library-sorter': ['k_library_sorter_v1', 'stageStars'],
    'stationery-shop': ['street.stationery.v1', 'stars'],
    'tailor-shop': ['tailor-progress-1', 'stars'],
    'ricecake-shop': ['rice.shop.v1', 'stars'],
    'print-shop': ['print-shop-v1', 'stars'],
    'pet-grooming': ['pet-grooming:v1', 'stars'],
    'neighborhood-pharmacy': ['dongne_pharmacy_master_v1', 'stages'],
    'car-wash': ['car-wash-v1', 'stars'],
    'herb-clinic': ['herb-clinic-v1', 'stars'],
    'instrument-shop': ['instrument-shop-v1', 'stars'],
    'jewelry-bench': ['jewelry-bench-v1', 'stars'],
    'leather-atelier': ['leather-atelier-v1', 'stars'],
    'pottery-studio': ['pottery-studio-v1', 'stars'],
    'shoe-repair': ['shoe-repair-v1', 'stars'],
    'subway-driver': ['metro.stopmaster.v1', 'stars'],
    'watchmaker-shop': ['watchmaker-shop-v1', 'stars'],
    'stamp-carver': ['stamp_carver_v1', 'records'],
    'woodshop-craft': ['woodshop-craft.v1', 'stars']
  };
  Object.keys(STAR_SAVES).forEach(function (id) {
    progress[id] = function () {
      var d = read(STAR_SAVES[id][0], null) || {}, o = d[STAR_SAVES[id][1]] || {};
      var n = Object.keys(o).filter(function (k) { var v = o[k]; return Number(v && typeof v === 'object' ? v.stars || v.bestStars : v) > 0; }).length;
      return { done: Math.min(10, n), total: 10, unit: 'STAGE ' };
    };
  });

  /* 단계가 없는 미니게임은 최고 기록을 한 줄로 보여 줍니다. 기록이 없으면 빈 문자열입니다 */
  function num(key) { var v = Number(read(key, 0)); return isFinite(v) && v > 0 ? v : 0; }
  function obj(key) { var d = read(key, null); return d && typeof d === 'object' ? d : {}; }
  function clock(ms) { var s = Math.floor(ms / 1000); return s < 60 ? s + '초' : Math.floor(s / 60) + '분 ' + s % 60 + '초'; }
  function say(v, before, after, digits) { v = Number(v); return isFinite(v) && v > 0 ? before + v.toLocaleString('ko-KR', { maximumFractionDigits: digits || 0 }) + after : ''; }
  var records = {
    'reaction-f1': function () { return say(num('reaction_f1_best_avg'), '최고 평균 ', 'ms'); },
    'bunsik-merge': function () { return say(num('bunsik_merge_best_score_v1'), '최고 ', '점'); },
    'perfect-circle': function () { return say(num('perfect_circle_best_v1'), '최고 ', '%', 1); },
    'elevator-close': function () {
      var d = read('k_elevator_close_v1', null) || {};
      return say(Math.max.apply(null, [15, 30].map(function (m) { return Number((d[m] || {}).bestAvgCps) || 0; })), '최고 1초에 ', '번', 1);
    },
    'wallet-mines': function () {
      var l = [['hard', '고급'], ['normal', '중급'], ['easy', '초급']];
      for (var i = 0; i < l.length; i++) { var ms = num('wallet-mines.best.' + l[i][0]); if (ms) return '최고 ' + l[i][1] + ' ' + clock(ms); }
      return '';
    },
    'mosquito-slap': function () { return say(num('mosquito.kills'), '최고 ', '마리'); },
    'gimbap-slice': function () { return say(num('gimbap.best'), '최고 ', '점', 1); },
    'cup-noodle-water': function () { var d = read('cupNoodleWater.best.v1', null); return d && typeof d.avg === 'number' ? '최고 오차 ' + d.avg.toFixed(2) + 'mm' : ''; },
    'call-bell-timing': function () { return say((read('memezip.call-bell.v1', null) || {}).best, '최고 ', '연속'); },
    'ac-war': function () { return say((read('memezip.acwar.v1', null) || {}).bestScore, '최고 ', '점'); },
    'ddakji-flip': function () { return say(num('memezip-ddakji-best'), '최고 ', '연승'); },
    'color-eye-test': function () {
      var d = read('colorEyeTest.records.v1', null) || {};
      return say(Math.max(Number((d.standard || {}).bestScore) || 0, Number((d.hard || {}).bestScore) || 0), '최고 ', '점');
    },
    'bus-stop-bell': function () { return say((read('bus_stop_bell_records_v1', null) || {}).bestScore, '최고 ', '점'); },
    'egg-fry-timing': function () { return say((read('egg_fry_timing_v1', null) || {}).bestScore, '최고 ', '점'); },
    'crosswalk-sprint': function () {
      var d = read('memezip_crosswalk_sprint_v1', null) || {};
      return say(d.bestStage, '최고 ', '개 연속 돌파') || say(d.bestOneSecDist, '최고 1초에 ', 'm', 1);
    },
    'parcel-unbox': function () { return say(num('parcelUnbox.best'), '최고 ', '점'); },
    'lunch-pinball': function () { return say(num('memezip.lunchPinball.best'), '최고 ', '점'); },
    'red-light-k': function () { return say(num('rlk_best'), '최고 ', 'm', 1); },
    'watermelon-seed': function () { return say((read('wmseed.record', null) || {}).best, '최고 ', 'm', 2); },
    'coin-flick': function () { return say((read('memezip.coin-flick.v1', null) || {}).best, '최고 ', '연승'); },
    'salary-2048': function () { return say((read('memezip-salary-2048-v1', null) || {}).record, '최고 ', '점'); },
    'bungeo-sort': function () { return say(num('bungeo-sort.v1.best'), '최고 ', '점'); },
    'korean-speed-type': function () { return say(((read('korean-speed-type.v1', null) || {}).best || {}).speed, '최고 분당 ', '타'); },
    'alkkagi-duel': function () { return say(obj('alkkagi-duel-v1').bestStage, '최고 ', '판 돌파'); },
    'arcade-hoop': function () { return say(num('arcade-hoop:best'), '최고 ', '점'); },
    'balloon-dart': function () { return say(obj('festival-darts-record-v1').score, '최고 ', '점'); },
    'bill-insert': function () { return say((obj('memezip.billInsert.v1').best || {}).score, '최고 ', '점'); },
    'bottle-flip': function () { return say(obj('bottle_flip_challenge_v1').bestStreak, '최고 ', '연승'); },
    'cafeteria-snake': function () { return say(obj('memezip.cafeteria-snake.v1').score, '최고 ', '점'); },
    'cake-divide': function () { return say(num('cakeDivide.best'), '최고 정확도 ', '%', 1); },
    'chopstick-split': function () { return say(obj('chopstick_split_v1').bestStreak, '최고 ', '연승'); },
    'choseong-quiz': function () { return say(obj('choseong-quiz-records-v1').score, '최고 ', '점'); },
    'coin-spin': function () { return say(num('coin-spin.best.v1'), '최고 ', '초', 2); },
    'coin-tower': function () { return say(obj('memezip_coin_tower_v1').bestFloors, '최고 ', '층'); },
    'cup-stacking': function () {
      var m = obj('cup_stacking_records_v1').modes || {}, l = [['363', '3-6-3'], ['333', '3-3-3'], ['random', '랜덤'], ['cycle', '연속']];
      for (var i = 0; i < l.length; i++) { var s = say((m[l[i][0]] || {}).bestSec, l[i][1] + ' ', '초', 2); if (s) return s; }
      return '';
    },
    'dart-bullseye': function () { return say(obj('dart-bullseye.v1').best, '최고 ', '점'); },
    'domino-chain': function () { return say(obj('memezip.domino-chain.v1').best, '최고 ', '점'); },
    'dumpling-flip': function () { return say(num('dumplingFlip.best'), '최고 ', '점'); },
    'exact-slider': function () { var a = obj('exact-slider-best-v1').average; return typeof a === 'number' ? '최고 오차 ' + a.toFixed(1) + '%p' : ''; },
    'fridge-pack': function () { return say(obj('fridge.best').round, '최고 ', '라운드 통과'); },
    'gonggi-master': function () { return say(num('gonggi.bestRound'), '최고 ', '라운드 완주'); },
    'honk-timing': function () { return say(obj('honk-timing.best.v1').average, '최고 평균 ', 'ms'); },
    'hotteok-press': function () { return say(obj('hotteok_press_master_v1').bestStreak, '최고 ', '연승'); },
    'idiom-blank': function () { return say(obj('k-idiom-blank-v1').score, '최고 ', '점'); },
    'jegi-kick': function () { return say(num('jegi.best'), '최고 ', '개'); },
    'jump-rope-double': function () { return say(num('jr2_best'), '최고 ', '개'); },
    'mart-exact-price': function () {
      var l = [[2, '매운맛'], [1, '보통맛'], [0, '순한맛']];
      for (var i = 0; i < l.length; i++) { var s = say(obj('mart9900.best' + l[i][0]).total, l[i][1] + ' 최고 ', '원'); if (s) return s; }
      return '';
    },
    'memory-maze': function () { return say(obj('memezip_memory_maze_v1').bestRound, '최고 ', '라운드 돌파'); },
    'monday-breaker': function () { return say(obj('monday-breaker.v1').best, '최고 ', '점'); },
    'noodle-lift': function () { return say(num('noodleLift.best'), '최고 ', 'cm'); },
    'number-memory': function () { var d = obj('memezip_number_memory_v1'); return say(Math.max(Number(d.bestDigits) || 0, Number(d.bestHardcoreDigits) || 0), '최고 ', '자리'); },
    'paper-plane': function () { return say(num('paper_plane_best_dist_v1'), '최고 ', 'm', 1); },
    'reverse-arrow': function () { return say(obj('reverse_arrow_v1').bestScore, '최고 ', '점'); },
    'rhythm-bpm': function () { return say(obj('memezip_rhythm_bpm_v1').bestMae, '최고 오차 ', 'ms', 1); },
    'rps-lose': function () { return say(obj('rps_lose_best_v1').bestScore, '최고 ', '점'); },
    'sandcastle-guard': function () { return say(num('sandcastle-best-floors'), '최고 ', '층'); },
    'screen-film': function () { return say(obj('memezip.screenFilm.v1').score, '최고 ', '점'); },
    'soda-can-open': function () { return say(obj('soda_can_open_v1').bestStreak, '최고 ', '캔 연속'); },
    'speed-1to25': function () { return say(obj('speed_1to25_best_v1_normal').totalMs / 1000, '최고 ', '초', 2) || say(obj('speed_1to25_best_v1_hard').totalMs / 1000, '하드 ', '초', 2); },
    'straight-line': function () { return say(obj('human-ruler-straight-line-v1').bestScore, '최고 ', '%', 1); },
    'subway-balance': function () { return say(obj('subway-balance-record-v1').time, '최고 ', '초', 1); },
    'sushi-stack': function () { return say(obj('sushi-stack-v1').best, '최고 ', '층'); },
    'three-min-sense': function () { return say(obj('human-clock-v1').best, '최고 평균 ', 'ms'); },
    'tiptoe-snack': function () { return say(obj('tiptoe.best').night, '최고 ', '번째 밤'); },
    'toothpaste-squeeze': function () { return say(num('tps-best-rate'), '최고 절약률 ', '%'); },
    'tuho-arrow': function () { return say(num('moonlight-tuho-record-v1'), '최고 ', '점'); },
    'typo-cancel': function () { return say(obj('mimtalk.typo-cancel.v1').best, '최고 ', '연속 방어'); },
    'umbrella-wind': function () { var d = obj('memezip.umbrella-wind.v1'); return say(Math.max(Number(d.best60) || 0, Number(d.bestEndless) || 0), '최고 ', '초', 1); },
    'watermelon-cut': function () { var a = obj('watermelon_cut_best_v1').avgError; return typeof a === 'number' ? '최고 오차 ' + a.toFixed(2) + '%' : ''; },
    'yasik-memory': function () { return say((read('yasik-memory:best-24', null) || read('yasik-memory:best-16', null) || {}).moves, '최고 ', '번 만에 완성'); },
    'yogurt-lid': function () { return say(obj('yogurt_lid_master_v1').bestStreak, '최고 ', '연승'); }
  };

  var MZ = window.MZ = {
    games: games,
    byId: byId,
    recent: function () { return read('mz.recent', []).filter(function (r) { return r && byId[r.id]; }); },
    visited: function (id) { return MZ.recent().some(function (r) { return r.id === id; }); },
    visit: function (id) {
      write('mz.recent', [{ id: id, t: Date.now() }].concat(MZ.recent().filter(function (r) { return r.id !== id; })));
    },
    likes: function () { var l = read('mz.likes', []); return Array.isArray(l) ? l : []; },
    liked: function (id) { return MZ.likes().indexOf(id) >= 0; },
    like: function (id) {
      var l = MZ.likes(), i = l.indexOf(id);
      if (i >= 0) l.splice(i, 1); else l.push(id);
      write('mz.likes', l);
      return i < 0;
    },
    record: function (id) { return records[id] ? records[id]() : ''; },
    state: function (id) {
      var best = MZ.record(id);
      if (best) return { text: best, done: 0, total: 0, cls: 'is-going' };
      var p = progress[id] ? progress[id]() : null;
      if (p && p.done >= p.total) return { text: '전부 깼어요', done: p.done, total: p.total, cls: 'is-clear' };
      if (p && p.done) return { text: p.unit + p.done + '까지 깼어요', done: p.done, total: p.total, cls: 'is-going' };
      if (id === 'snowman' && read('snowman-maker-v1', null)) return { text: '만들던 눈사람이 있어요', cls: 'is-going' };
      if (MZ.visited(id)) return { text: p ? '첫 단계 도전 중' : '해 본 게임', done: 0, total: p ? p.total : 0, cls: 'is-going' };
      return { text: '아직 안 해 봤어요', done: 0, total: p ? p.total : 0, cls: '' };
    },
    ago: function (t) {
      var m = Math.floor((Date.now() - t) / 60000);
      if (m < 1) return '방금 전';
      if (m < 60) return m + '분 전';
      if (m < 1440) return Math.floor(m / 60) + '시간 전';
      return Math.floor(m / 1440) + '일 전';
    },
    calm: function () { return matchMedia('(prefers-reduced-motion: reduce)').matches; },
    paintState: function (root) {
      root.querySelectorAll('[data-state]').forEach(function (el) {
        var s = MZ.state(el.dataset.state), bar = '';
        if (s.total) {
          for (var i = 0; i < s.total; i++) bar += '<i' + (i < s.done ? ' class="on"' : '') + '></i>';
          bar = '<span class="cells" aria-hidden="true">' + bar + '</span>';
        }
        el.className = 'state ' + s.cls;
        el.innerHTML = '<span>' + s.text + '</span>' + bar;
      });
    },
    paintLikes: function (root) {
      root.querySelectorAll('[data-like]').forEach(function (b) { b.setAttribute('aria-pressed', MZ.liked(b.dataset.like)); });
    }
  };

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-like]');
    if (!b) return;
    e.preventDefault();
    var on = MZ.like(b.dataset.like);
    MZ.paintLikes(document);
    if (on) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
  });

  /* 카드에 마우스를 올리거나 키보드로 고르면 실제 플레이 화면이 넘어갑니다 */
  document.querySelectorAll('[data-frames]').forEach(function (card) {
    var img = card.querySelector('.thumb img'), n = +card.dataset.frames, id = card.dataset.id;
    if (!n) return;
    var base = img.getAttribute('src'), timer = 0, at = 0, list = [base];
    for (var i = 1; i <= n; i++) list.push('/thumbs/' + id + '-' + i + '.webp');
    var loaded = false;
    function start() {
      if (timer || MZ.calm()) return;
      if (!loaded) { loaded = true; list.slice(1).forEach(function (s) { new Image().src = s; }); }
      card.classList.add('is-live');
      timer = setInterval(function () { at = (at + 1) % list.length; img.src = list[at]; }, 650);
    }
    function stop() { clearInterval(timer); timer = 0; at = 0; img.src = base; card.classList.remove('is-live'); }
    if (matchMedia('(hover: hover)').matches) { card.addEventListener('mouseenter', start); card.addEventListener('mouseleave', stop); }
    card.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) start(); });
    card.addEventListener('focusout', stop);
  });
})();
