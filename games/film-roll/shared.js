'use strict';

function createGame({ key, title, certificate, accent, dark, light }) {
  const $ = (id) => document.getElementById(id);
  function read(name) {
    try { return localStorage.getItem(key + '-' + name); } catch { return null; }
  }
  function write(name, value) {
    try { localStorage.setItem(key + '-' + name, String(value)); return true; } catch { return false; }
  }
  let muted = read('mute') === 'true';
  let audio;
  let best = Number(read('best')) || 0;
  function tone(cue) {
    if (muted || !window.AudioContext) return;
    try {
      audio ||= new AudioContext();
      audio.resume().catch(() => {});
      const frequencies = { tap:[430], good:[540,825], bad:[245,175], shift:[320] };
      frequencies[cue].forEach((frequency, index) => {
        const time = audio.currentTime + index * .08;
        const voice = audio.createOscillator();
        const fade = audio.createGain();
        voice.type = cue === 'bad' ? 'triangle' : 'sine';
        voice.frequency.value = frequency;
        fade.gain.setValueAtTime(.001, time);
        fade.gain.exponentialRampToValueAtTime(.095, time + .013);
        fade.gain.exponentialRampToValueAtTime(.001, time + .13);
        voice.connect(fade).connect(audio.destination);
        voice.start(time);
        voice.stop(time + .14);
      });
    } catch {
      // The game can run without audio.
    }
  }
  function refreshSound() {
    $('sound').textContent = muted ? '소리 꺼짐' : '소리 켜짐';
    $('sound').setAttribute('aria-pressed', String(muted));
  }
  $('sound').addEventListener('click', () => {
    muted = !muted;
    write('mute', muted);
    refreshSound();
    tone('tap');
  });
  refreshSound();
  function bestLabel() { $('best').textContent = '최고 ' + best + '점'; }
  bestLabel();
  function record(score) {
    best = Math.max(score, best, Number(read('best')) || 0);
    $('save-status').textContent = write('best', best) ? '' : '이 브라우저에서는 기록을 저장할 수 없어요.';
    bestLabel();
  }
  function download({ grade, scoreText, lines }) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    if (!ctx) { $('save-status').textContent = '이미지를 만들 수 없어요.'; return; }
    function box(x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
    function text(value, x, y, size, color) {
      ctx.font = '800 ' + size + 'px system-ui, "Noto Sans CJK KR", sans-serif';
      ctx.fillStyle = color;
      ctx.fillText(value, x, y, 840);
    }
    box(0, 0, 1080, 1350, dark);
    box(60, 62, 960, 1226, light);
    box(102, 107, 876, 8, accent);
    text(title, 120, 202, 43, dark);
    text(certificate, 120, 325, 72, dark);
    box(120, 387, 840, 275, dark);
    text(grade, 163, 491, 48, accent);
    text(scoreText, 163, 593, 69, light);
    lines.forEach((line, index) => {
      const y = 765 + index * 72;
      box(120, y - 45, 840, 2, dark + '33');
      text(line, 121, y, 35, dark);
    });
    text('최고 기록 ' + best + '점', 120, 1213, 37, dark);
    canvas.toBlob((blob) => {
      if (!blob) { $('save-status').textContent = 'PNG 저장에 실패했어요.'; return; }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = certificate.replaceAll(' ', '-') + '.png';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }, 'image/png');
  }
  return { $, tone, record, download };
}
