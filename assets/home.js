(function () {
  'use strict';
  var MZ = window.MZ, $ = function (id) { return document.getElementById(id); };
  var cards = [].slice.call(document.querySelectorAll('.card[data-id]'));
  var tabs = [].slice.call(document.querySelectorAll('.tab'));
  var search = $('search'), cat = 'all', shelf = $('miniShelf'), flashShelf = $('flashShelf');
  var names = { all: '전체 게임', hot: '인기 BEST', mini: '미니게임·테스트', flash: '클래식 플래시', action: '순발력·타이밍', brain: '눈치·두뇌', cook: '요리·장사', casual: '꾸미기·풍자' };
  var flat = function (s) { return s.toLowerCase().replace(/[\s.·\-]/g, ''); };

  function filter() {
    var q = flat(search.value), n = 0, big = 0, small = 0, retro = 0;
    cards.forEach(function (c) {
      var g = MZ.byId[c.dataset.id];
      var inCat = cat === 'all' || (cat === 'hot' ? g.rank <= 6 : cat === 'mini' ? !!g.mini : cat === 'flash' ? !!g.flash : g.category === cat);
      var ok = inCat && (!q || flat(g.title + g.shortDesc + g.categoryLabel + g.keywords).indexOf(q) >= 0);
      c.hidden = !ok;
      if (ok) { n++; if (g.flash) retro++; else if (g.mini) small++; else big++; }
    });
    $('listTitle').textContent = names[cat];
    $('listCount').textContent = n + '개';
    $('miniCount').textContent = small + '개';
    $('flashCount').textContent = retro + '개';
    shelf.hidden = !small;
    shelf.classList.toggle('no-head', small === n);
    flashShelf.hidden = !retro;
    flashShelf.classList.toggle('no-head', retro === n);
    $('mainGrid').hidden = !big && (small > 0 || retro > 0);
    $('empty').hidden = n > 0;
    $('emptyWord').textContent = search.value.trim();
    $('drawTile').hidden = !(cat === 'all' && !q);
    $('ideaTile').hidden = !!q;
  }
  function pick(next, push) {
    cat = names[next] ? next : 'all';
    tabs.forEach(function (t) { t.setAttribute('aria-pressed', t.dataset.cat === cat); });
    if (push) history.replaceState(null, '', cat === 'all' ? location.pathname : '#' + cat);
    filter();
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { pick(t.dataset.cat, true); }); });
  search.addEventListener('input', filter);
  $('searchForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var shown = cards.filter(function (c) { return !c.hidden; });
    if (search.value.trim() && shown.length === 1) location.href = '/play/' + shown[0].dataset.id + '/';
    else $('list').scrollIntoView();
  });
  $('emptyReset').addEventListener('click', function () { search.value = ''; pick('all', true); search.focus(); });

  /* 오늘의 추천: 날짜로 정해서 하루 동안 같은 게임이 나옵니다 */
  (function () {
    var d = new Date(), day = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
    var g = MZ.games[(day + 1) % MZ.games.length];
    $('todayLink').href = '/play/' + g.id + '/';
    $('todayImg').src = '/thumbs/' + g.id + '.webp';
    $('todayName').textContent = g.title;
    $('todayDesc').textContent = g.shortDesc;
    $('todayDate').textContent = (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  })();

  function mine() {
    var r = MZ.recent().slice(0, 5);
    $('recentEmpty').hidden = r.length > 0;
    $('recentList').innerHTML = r.map(function (x) {
      var g = MZ.byId[x.id];
      return '<li><a class="mini" href="/play/' + g.id + '/"><img src="/thumbs/' + g.id + '.webp" alt="" width="80" height="42"><span><b>' + g.short + '</b><small>' + MZ.ago(x.t) + ' · ' + MZ.state(g.id).text + '</small></span></a></li>';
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
    reel.innerHTML = strip.map(function (x) { return '<img src="/thumbs/' + x.id + '.webp" alt="">'; }).join('');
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
    var id = img.dataset.id, l = ['/thumbs/' + id + '.webp'];
    for (var i = 1; i <= MZ.byId[id].frames; i++) l.push('/thumbs/' + id + '-' + i + '.webp');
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
