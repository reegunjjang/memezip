(function () {
  'use strict';
  var MZ = window.MZ, $ = function (id) { return document.getElementById(id); };
  var frame = $('gameFrame'), shell = $('shell'), root = document.documentElement;
  /* /play/<id>/ 는 본문이 미리 채워져 있고, play.html?g=<id> 는 여기서 해당 게임 주소로 보냅니다 */
  var id = document.body.dataset.game;
  if (!id) return;
  MZ.visit(id);

  function paint() { MZ.paintState(document); MZ.paintLikes(document); }

  /* 안 해 본 게임을 앞으로, 좋아요 누른 게임을 그다음으로 */
  var list = $('moreList');
  [].slice.call(list.children).map(function (li, i) {
    var x = li.dataset.id;
    return { li: li, s: (MZ.visited(x) ? 10 : 0) - (MZ.liked(x) ? 5 : 0) + i / 10 };
  }).sort(function (a, b) { return a.s - b.s; }).forEach(function (x) { list.appendChild(x.li); });

  frame.addEventListener('load', function () {
    shell.classList.add('is-ready');
    if (matchMedia('(hover: hover)').matches && document.activeElement === document.body) frame.focus({ preventScroll: true });
  });
  if (frame.contentDocument && frame.contentDocument.readyState === 'complete' && frame.contentDocument.URL !== 'about:blank') shell.classList.add('is-ready');

  $('restart').addEventListener('click', function () {
    shell.classList.remove('is-ready');
    try { frame.contentWindow.location.reload(); } catch (e) { frame.src = frame.getAttribute('src'); }
    frame.focus({ preventScroll: true });
  });

  var wide = $('wide');
  wide.addEventListener('click', function () {
    var on = root.classList.toggle('theater');
    wide.setAttribute('aria-pressed', on);
    if (on) shell.scrollIntoView({ block: 'start' });
  });

  /* 전체화면: 아이폰처럼 전체화면을 지원하지 않는 브라우저에서는 화면을 꽉 채우는 모드로 대신합니다 */
  function setFull(on) {
    root.classList.toggle('immersive', on);
    if (on) frame.focus({ preventScroll: true }); else $('full').focus({ preventScroll: true });
  }
  function enter() {
    setFull(true);
    var ask = shell.requestFullscreen || shell.webkitRequestFullscreen;
    if (ask) { try { var p = ask.call(shell); if (p && p.catch) p.catch(function () {}); } catch (e) { /* 꽉 채우기 모드로 계속 */ } }
  }
  function leave() {
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    setFull(false);
  }
  function changed() { if (!(document.fullscreenElement || document.webkitFullscreenElement)) setFull(false); }
  document.addEventListener('fullscreenchange', changed);
  document.addEventListener('webkitfullscreenchange', changed);
  document.querySelectorAll('[data-full]').forEach(function (b) { b.addEventListener('click', enter); });
  $('leave').addEventListener('click', leave);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('immersive')) leave(); });

  var copy = $('copy'), label = copy.querySelector('span'), before = label.textContent, back = 0;
  function say(t) { label.textContent = t; clearTimeout(back); back = setTimeout(function () { label.textContent = before; }, 1800); }
  copy.addEventListener('click', function () {
    var url = location.origin + '/play/' + id + '/';
    var old = function () {
      var t = document.createElement('textarea');
      t.value = url; t.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(t); t.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* 아래에서 안내 */ }
      t.remove();
      if (ok) say('복사했어요'); else window.prompt('아래 주소를 복사하세요', url);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { say('복사했어요'); }, old);
    else old();
  });

  paint();
  addEventListener('storage', paint);
  addEventListener('pageshow', paint);
})();
