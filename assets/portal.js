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
    }
  };

  /* 단계가 없는 미니게임은 최고 기록을 한 줄로 보여 줍니다. 기록이 없으면 빈 문자열입니다 */
  function num(key) { var v = Number(read(key, 0)); return isFinite(v) && v > 0 ? v : 0; }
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
    'korean-speed-type': function () { return say(((read('korean-speed-type.v1', null) || {}).best || {}).speed, '최고 분당 ', '타'); }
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
