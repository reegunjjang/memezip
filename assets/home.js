(function () {
  'use strict';
  var MZ = window.MZ, $ = function (id) { return document.getElementById(id); };
  var grid = $('mainGrid');
  var cards = [].slice.call(grid.querySelectorAll('.card[data-id]'));
  var tabs = [].slice.call(document.querySelectorAll('.tab'));
  var chips = [].slice.call(document.querySelectorAll('[data-sub]'));
  var search = $('search'), cat = 'all', sub = '', extra = 0;
  var names = { all: '전체 게임', hot: '인기 BEST', 'new': '새 게임', mini: '미니게임·테스트', flash: '클래식 플래시', action: '순발력·타이밍', brain: '눈치·두뇌', cook: '요리·장사', casual: '꾸미기·풍자' };
  var flat = function (s) { return s.toLowerCase().replace(/[\s.·\-]/g, ''); };
  var matched = [];

  /* 검색과 탭은 전체 게임이 대상이고, 화면에는 FIRST 개부터 보여 주고 '더 보기'로 STEP 개씩 늘립니다 */
  var STEP = 30;
  function inCat(g) {
    if (cat === 'all') return true;
    if (cat === 'hot') return g.rank <= 6;
    if (cat === 'new') return !!g.fresh;
    if (cat === 'flash') return !!g.flash;
    if (cat === 'mini') return !!g.mini && (!sub || (sub === '60' ? !!g.s60 : g.sub === sub));
    return g.category === cat;
  }
  function filter() {
    var q = flat(search.value), home = cat === 'all' && !q, limit = (home ? 18 : STEP) + extra;
    matched = cards.filter(function (c) {
      var g = MZ.byId[c.dataset.id];
      return inCat(g) && (!q || flat(g.title + g.shortDesc + g.categoryLabel + g.keywords).indexOf(q) >= 0);
    });
    cards.forEach(function (c) { c.classList.remove('later'); c.hidden = true; });
    matched.slice(0, limit).forEach(function (c) { c.hidden = false; });
    var left = matched.length - limit;
    $('more').hidden = left <= 0;
    $('more').textContent = '더 보기 (' + left + '개 남음)';
    $('featured').hidden = !home;
    $('subs').hidden = cat !== 'mini';
    $('listTitle').textContent = names[cat];
    $('listCount').textContent = matched.length + '개';
    grid.hidden = !matched.length;
    $('empty').hidden = matched.length > 0;
    $('emptyWord').textContent = search.value.trim();
    $('drawTile').hidden = !home;
    $('ideaTile').hidden = !!q;
  }
  function pick(next, push) {
    var p = String(next).split('-');
    cat = names[p[0]] ? p[0] : 'all';
    sub = cat === 'mini' && p[1] ? p[1] : '';
    extra = 0;
    tabs.forEach(function (t) { t.setAttribute('aria-pressed', t.dataset.cat === cat); });
    chips.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.sub === sub); });
    if (push) history.replaceState(null, '', cat === 'all' ? location.pathname : '#' + cat + (sub ? '-' + sub : ''));
    filter();
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { pick(t.dataset.cat, true); }); });
  chips.forEach(function (b) { b.addEventListener('click', function () { pick('mini-' + b.dataset.sub, true); }); });
  $('more').addEventListener('click', function () {
    var shown = matched.filter(function (c) { return !c.hidden; }).length;
    extra += STEP;
    filter();
    if (matched[shown]) matched[shown].querySelector('a').focus({ preventScroll: true });
  });
  search.addEventListener('input', function () { extra = 0; filter(); });
  $('searchForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (search.value.trim() && matched.length === 1) location.href = '/play/' + matched[0].dataset.id + '/';
    else $('list').scrollIntoView();
  });
  $('emptyReset').addEventListener('click', function () { search.value = ''; pick('all', true); search.focus(); });

  /* 오늘의 추천: 날짜로 정해서 하루 동안 같은 게임이 나옵니다 */
  (function () {
    var d = new Date(), day = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
    var g = MZ.games[(day + 1) % MZ.games.length];
    $('todayLink').href = '/play/' + g.id + '/';
    $('todayImg').src = g.img[0];
    $('todayName').textContent = g.title;
    $('todayDesc').textContent = g.shortDesc;
    $('todayDate').textContent = (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  })();

  function mine() {
    var r = MZ.recent().slice(0, 5);
    $('recentEmpty').hidden = r.length > 0;
    $('recentList').innerHTML = r.map(function (x) {
      var g = MZ.byId[x.id];
      return '<li><a class="mini" href="/play/' + g.id + '/"><img src="' + g.img[0] + '" alt="" width="80" height="42"><span><b>' + g.short + '</b><small>' + MZ.ago(x.t) + ' · ' + MZ.state(g.id).text + '</small></span></a></li>';
    }).join('');
    document.querySelectorAll('[data-record]').forEach(function (el) { var t = MZ.record(el.dataset.record); if (t) el.textContent = '내 ' + t; });
    MZ.paintState(document);
    MZ.paintLikes(document);
  }

  /* 동전 뽑기 */
  var dlg = $('draw'), reel = $('reel'), go = $('drawGo'), last = -1, spinId = 0;
  function spin() {
    var n = MZ.games.length, to;
    do { to = Math.floor(Math.random() * n); } while (to === last);
    last = to;
    var g = MZ.games[to], run = ++spinId, from = Math.floor(Math.random() * n), strip = [];
    /* 게임이 많아져도 그림을 한꺼번에 다 부르지 않도록 24장만 돌립니다. 당첨은 전체 게임에서 고릅니다 */
    for (var i = 0; i < 24; i++) strip.push(MZ.games[(from + i * 5) % n]);
    strip.push(g);
    reel.style.transition = 'none';
    reel.style.transform = 'none';
    reel.innerHTML = strip.map(function (x) { return '<img src="' + x.img[0] + '" alt="">'; }).join('');
    $('drawName').textContent = '두구두구두구…';
    go.hidden = true;
    dlg.classList.remove('is-done');
    dlg.classList.add('is-spin');
    var finish = function () {
      if (run !== spinId) return;
      dlg.classList.remove('is-spin');
      dlg.classList.add('is-done');
      $('drawName').textContent = g.title;
      go.href = '/play/' + g.id + '/';
      go.hidden = false;
      if (dlg.open) go.focus();
    };
    var end = 'translateY(-' + (strip.length - 1) * 100 / strip.length + '%)';
    if (MZ.calm()) { reel.style.transform = end; finish(); return; }
    void reel.offsetWidth;
    reel.style.transition = 'transform 1.7s cubic-bezier(.16,.7,.2,1)';
    reel.style.transform = end;
    setTimeout(finish, 1750);
  }
  document.querySelectorAll('[data-draw]').forEach(function (b) {
    b.addEventListener('click', function () { if (!dlg.open) dlg.showModal(); spin(); });
  });
  $('drawAgain').addEventListener('click', spin);
  $('drawClose').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { spinId++; });

  /* 간판 오락기 화면과 전광판. 멈춤 버튼 하나로 둘 다 멈춥니다 */
  var screens = [].slice.call(document.querySelectorAll('.cab-screen img')).map(function (img) {
    var l = MZ.byId[img.dataset.id].img;
    return { img: img, list: l, at: 0 };
  });
  var still = MZ.calm(), turn = 0, stopBtn = $('tickerStop');
  function paintStill() {
    document.documentElement.classList.toggle('still', still);
    stopBtn.setAttribute('aria-pressed', still);
    stopBtn.setAttribute('aria-label', still ? '전광판 움직이기' : '전광판 멈추기');
  }
  stopBtn.addEventListener('click', function () { still = !still; paintStill(); });
  setInterval(function () {
    if (still || document.hidden || !screens.length) return;
    var s = screens[turn++ % screens.length];
    s.at = (s.at + 1) % s.list.length;
    s.img.src = s.list[s.at];
  }, 1100);

  paintStill();
  mine();
  pick(location.hash.slice(1));
  addEventListener('hashchange', function () { pick(location.hash.slice(1)); if (location.hash) $('list').scrollIntoView(); });
  addEventListener('pageshow', function (e) { if (e.persisted) mine(); });
  addEventListener('storage', mine);
})();
