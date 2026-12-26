/* 데굴데굴 눈사람 - 같이 만들기 연결.
   평소에는 서버가 소식을 전해 주고(relay), 붐비면 방장의 브라우저와 직접 잇는다(host).
   직접 잇기가 안 되는 사람은 서버를 거쳐 방장과 이야기한다. */
(function () {
  'use strict';
  const SM = window.SM, { Room, Order } = SM.room, copy = (m) => JSON.parse(JSON.stringify(m)), same = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);
  const ICE = { iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] };
  const N = { on: false, me: null, mode: 'off', host: null, who: [], doc: {}, holds: {}, direct: false, pub: false, own: '', ev: {} };
  let ws = null, room = '', name = '', seed = null, make = false, e = -1, tx = 0, rx = null, pend = new Map(), my = new Set(), tries = 0, retry = 0, core = null, pc = null, dc = null, links = new Map(), key = '', timer = 0;
  const emit = (k, ...a) => { if (N.ev[k]) N.ev[k](...a); };
  const wire = (m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
  const address = () => SM.relay || (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';

  /* 방의 주인(서버 또는 방장)에게 보내기 */
  const tell = (m) => { m = Object.assign({}, m, { e }); if (core) { const c = copy(m), k = core; queueMicrotask(() => k === core && k.recv(N.me, c)); } else if (dc && dc.readyState === 'open') dc.send(JSON.stringify(m)); else wire({ a: m }); };
  const sure = (m) => { if (e >= 0) tell(Object.assign(m, { n: ++tx })); return tx; };

  /* 방의 주인에게서 받기 */
  const hear = (m) => {
    if (!m || !N.on || typeof m.e !== 'number') return; if (m.t === 'm') { if (m.e === e) emit('moves', m.m); return; }
    if (m.e < e) return; if (m.e > e) { e = m.e; rx = new Order(act); tx = 0; } rx.push(m);
  };
  const over = (doc, p) => { for (const k in p) if (p[k] === null) delete doc[k]; else doc[k] = p[k]; };
  const busyKey = (k) => { for (const q of pend.values()) if (k in q.p) return true; return false; };
  const take = (p, by, back) => { const got = {}; for (const k in p) { if (busyKey(k)) continue; if (same(N.doc[k], p[k])) continue; got[k] = p[k]; } over(N.doc, got); if (Object.keys(got).length) emit('patch', got, by, back); };
  const act = (m) => {
    if (m.t === 'reset') {
      const old = [...pend.values()]; if (!m.same) pend = new Map(); N.doc = m.doc; N.holds = m.holds; N.who = m.who; N.live = true; tries = 0;
      if (m.same) old.forEach((q) => over(N.doc, q.p));
      const again = m.same ? [] : old.filter((q) => !q.was || Object.keys(q.was).every((k) => same(q.was[k], N.doc[k]))); again.forEach((q) => over(N.doc, q.p));
      emit('reset', N.doc, N.holds); emit('who'); if (!m.same) { my.forEach((k) => { if (N.holds[k] && N.holds[k] !== N.me) { my.delete(k); emit('denied', k); } else sure({ t: 'h', k }); }); again.forEach((q) => post(q.p, q.was)); }
    } else if (m.t === 'p') take(m.p, m.by);
    else if (m.t === 'ok') { if (!pend.has(m.k)) { sure({ t: 'sync' }); return; } pend.delete(m.k); if (m.fix && Object.keys(m.fix).length) take(m.fix, null, true); }
    else if (m.t === 'no') { pend.clear(); N.doc = m.doc; N.holds = m.holds; emit('reset', N.doc, N.holds, true); }
    else if (m.t === 'h') { if (m.id) N.holds[m.k] = m.id; else delete N.holds[m.k]; if (m.id !== N.me) { my.delete(m.k); emit('hold', m.k, m.id); } }
    else if (m.t === 'hno') { my.delete(m.k); N.holds[m.k] = m.id; emit('denied', m.k, m.id); }
    else if (m.t === 'who') { N.who = m.who; emit('who'); }
  };
  const post = (p, was) => { const n = sure(was ? { t: 'p', p, was } : { t: 'p', p }); pend.set(e >= 0 ? n : -1 - pend.size, { p, was }); };
  /* 쌓은 것이 바뀌는 묶음에는 바꾸기 전 모습을 함께 보내, 그 사이 남이 먼저 바꿨는지 알아본다 */
  N.push = (p) => { let was = null; if (Object.keys(p).some((k) => k[0] === 'b')) { was = {}; for (const k in p) if (k[0] === 'b' || k[0] === 'y') was[k] = N.doc[k] || null; was = copy(was); } over(N.doc, p); post(copy(p), was); };
  N.hold = (k) => { if (!N.on || my.has(k)) return true; if (N.holds[k] && N.holds[k] !== N.me) return false; my.add(k); sure({ t: 'h', k }); return true; };
  N.release = () => { my.forEach((k) => sure({ t: 'r', k })); my.clear(); };
  N.holding = () => my.size > 0; N.mine = (k) => my.has(k);
  N.move = (m) => { if (e >= 0) tell(Object.assign({ t: 'm' }, m)); };
  N.nick = (s) => { name = s; sure({ t: 'nick', name: s }); wire({ t: 'name', name: s }); };

  /* ---------- 직접 잇기 ---------- */
  const cut = () => { clearTimeout(timer); if (dc) { dc.onclose = dc.onmessage = null; } if (pc) { try { pc.close(); } catch (x) { /* 이미 닫힘 */ } } pc = dc = null; links.forEach((l) => { try { l.pc.close(); } catch (x) { /* 이미 닫힘 */ } }); links.clear(); N.direct = false; };
  const report = () => { let n = 0; links.forEach((l) => { if (l.dc && l.dc.readyState === 'open') n++; }); wire({ t: 'direct', n }); emit('state'); };
  const sig = (to, d) => wire({ t: 'sig', to, d });
  const dial = async () => {
    if (!window.RTCPeerConnection) return; const p = (pc = new RTCPeerConnection(ICE)), h = N.host, at = e; dc = p.createDataChannel('snow'); const ch = dc;
    p.onicecandidate = (x) => { if (x.candidate) sig(h, { c: x.candidate.toJSON() }); };
    ch.onopen = () => { N.direct = true; emit('state'); }; ch.onmessage = (x) => { try { hear(JSON.parse(x.data)); } catch (er) { /* 깨진 소식 */ } };
    /* 직접 잇던 길이 끊겼는데 방장이 바뀐 것도 아니면 처음부터 다시 들어간다 */
    ch.onclose = () => { if (dc !== ch) return; N.direct = false; emit('state'); timer = setTimeout(() => { if (dc === ch && ws) ws.close(); }, 1500); };
    try { await p.setLocalDescription(await p.createOffer()); if (pc === p) sig(h, { s: p.localDescription.toJSON() }); } catch (er) { /* 서버를 거쳐 계속 */ } void at;
  };
  const signal = async (from, d) => {
    try {
      if (core) {
        let l = links.get(from); if (d.s && d.s.type === 'offer') { if (l) l.pc.close(); const p = new RTCPeerConnection(ICE); l = { pc: p, dc: null, ice: [] }; links.set(from, l); const L = l; p.onicecandidate = (x) => { if (x.candidate) sig(from, { c: x.candidate.toJSON() }); };
          p.ondatachannel = (x) => { L.dc = x.channel; x.channel.onopen = report; x.channel.onclose = () => { if (links.get(from) === L) links.delete(from); report(); }; x.channel.onmessage = (y) => { if (!core || y.data.length > 262144) return; try { core.recv(from, JSON.parse(y.data)); } catch (er) { /* 깨진 소식 */ } }; if (x.channel.readyState === 'open') report(); };
          await p.setRemoteDescription(d.s); await p.setLocalDescription(await p.createAnswer()); sig(from, { s: p.localDescription.toJSON() }); for (const c of l.ice.splice(0)) await p.addIceCandidate(c); return; }
        if (d.c && l) { if (l.pc.remoteDescription) await l.pc.addIceCandidate(d.c); else l.ice.push(d.c); }
      } else if (pc && from === N.host) { if (d.s && d.s.type === 'answer') { await pc.setRemoteDescription(d.s); for (const c of (pc.wait || []).splice(0)) await pc.addIceCandidate(c); } else if (d.c) { if (pc.remoteDescription) await pc.addIceCandidate(d.c); else (pc.wait = pc.wait || []).push(d.c); } }
    } catch (er) { /* 이어지지 않으면 서버를 거친다 */ }
  };
  const lead = (m) => {
    core = new Room({ e: m.e, doc: copy(m.doc), save: (p) => wire({ t: 'save', e: m.e, p }), send: (id, a) => {
      if (id === N.me) { const c = copy(a); queueMicrotask(() => hear(c)); return; } const l = links.get(id); const s = l && l.dc && l.dc.readyState === 'open' ? JSON.stringify(a) : ''; if (s && s.length < 60000) l.dc.send(s); else wire({ to: id, a }); } });
    m.who.forEach((p) => core.join(p.id, p.name, p.c));
  };
  const drop = () => { if (core) { core.stop(); core = null; } cut(); };

  /* ---------- 서버와 잇기 ---------- */
  /* 내 눈사람을 알아보는 열쇠. 서버는 이것을 바로 쓰지 않고 뒤섞은 값만 남에게 보여 준다 */
  const secret = () => { let s = ''; try { s = localStorage.getItem('snowman-own') || ''; } catch (er) { /* 저장 공간 없음 */ } if (!/^[a-z0-9]{24}$/.test(s)) { s = secret.v || (secret.v = Array.from(crypto.getRandomValues(new Uint8Array(24)), (x) => (x % 36).toString(36)).join('')); try { localStorage.setItem('snowman-own', s); } catch (er) { /* 저장 공간 없음 */ } } return s; };
  const open = () => {
    clearTimeout(retry); const s = (ws = (SM.socket || ((u) => new WebSocket(u)))(address())); let gone = false;
    s.onopen = () => wire({ t: 'hello', room, name, key, seed, make, pub: N.pub, own: secret(), rtc: !!window.RTCPeerConnection, mob: matchMedia('(pointer: coarse)').matches });
    s.onmessage = (x) => {
      if (ws !== s) return; let m; try { m = JSON.parse(x.data); } catch (er) { return; }
      if (m.t === 'hi') { e = -1; N.me = m.id; N.own = m.o || ''; N.pub = !!m.pub; N.room = room = m.room; N.mode = m.mode; N.host = m.host; make = true; wire({ t: 'vis', v: !document.hidden }); if (m.mode === 'host') dial(); emit('state'); }
      else if (m.t === 'role') { drop(); N.mode = m.mode; N.host = m.host || null; if (m.me) lead(m); else if (m.mode === 'host') dial(); emit('state'); }
      else if (m.t === 'gone' || m.t === 'full') { gone = true; N.stop(); emit(m.t); }
      else if (m.t === 'in') { if (core) core.join(m.id, m.name, m.c); } else if (m.t === 'out') { if (core) core.leave(m.id); const l = links.get(m.id); if (l) { links.delete(m.id); l.pc.close(); } report(); }
      else if (m.t === 'sig') signal(m.from, m.d);
      else if (m.f) { if (core) core.recv(m.f, m.a); } else if (m.a) { if (!core) hear(m.a); }
    };
    s.onclose = () => { if (ws !== s || gone) return; ws = null; drop(); e = -1; seed = copy(N.doc); N.live = false; N.mode = 'lost'; emit('state'); retry = setTimeout(open, Math.min(12e3, 700 * 2 ** tries++)); };
  };
  /* id 가 없으면 모두의 행성으로 */
  N.start = (id, nick, first) => { N.stop(); room = id || ''; N.pub = !id; name = nick; seed = first || null; make = !!first; N.on = true; N.live = false; N.room = room; N.mode = 'wait'; N.doc = {}; N.holds = {}; N.who = []; tries = 0; e = -1; key = Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, '0')).join(''); open(); emit('state'); };
  N.stop = () => { clearTimeout(retry); drop(); N.on = N.live = false; N.mode = 'off'; pend = new Map(); my = new Set(); e = -1; const s = ws; ws = null; if (s) s.close(); };
  N.find = async () => { if (SM.relay) return true; if (!/^http/.test(location.protocol)) return false; try { const r = await fetch('/together', { cache: 'no-store' }); return r.ok && (await r.json()).ok === true; } catch (er) { return false; } };
  setInterval(() => { if (core) report(); }, 3000);
  document.addEventListener('visibilitychange', () => { if (N.on) wire({ t: 'vis', v: !document.hidden }); });
  SM.net = N;
})();
