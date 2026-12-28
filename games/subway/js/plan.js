// 한 역의 대본: 누가 언제 어떤 신호와 페이크를 보일지, 옆사람이 언제 어디를 노릴지
import { CAST, actLength } from './rig.js?v=7f0674f4';

export const rnd = (a, b) => a + Math.random() * (b - a);
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// lv: { dur, reals, fakes, bluff }, asleep: 자리별로 자고 있는지
export function writeScript(lv, cast, target, transfer, asleep = []) {
  const { dur, reals, bluff } = lv;
  for (let fakes = lv.fakes; fakes >= 1; fakes--) {
    for (let tries = 0; tries < 250; tries++) {
      const mine = reals + (bluff ? 1 : 0), total = mine + fakes, gap = (dur - 3.9) / (total - 1);
      const times = Array.from({ length: total }, (_, i) => 1.2 + i * gap + (i && i < total - 1 ? rnd(-0.22, 0.22) : 0));
      const own = shuffle([...times.keys()]).slice(0, mine).sort((a, b) => a - b), used = cast.map(() => new Set());
      if (own[mine - 1] < total - 2 || times[own[bluff ? 1 : 0]] > dur * 0.6) continue;
      const list = [], busy = cast.map(() => -9), count = cast.map(() => 0);
      let ok = true;
      for (let i = 0; i < total && ok; i++) {
        const t = times[i], at = own.indexOf(i), isMine = at >= 0, real = isMine && !(bluff && at === 0);
        const seats = isMine ? [target] : shuffle([0, 1, 2, 3, 4].filter((s) => s !== target && count[s] < 2));
        ok = false;
        for (const s of seats) {
          if (busy[s] > t) continue;
          const pool = CAST[cast[s]][real ? 'acts' : 'fakes'].filter((a) => !used[s].has(a) && (a !== 'nod' || (transfer && t > dur * 0.45)) && !(used[s].has('unplug') && a === 'replug') && !(asleep[s] && (a === 'pocket' || a === 'sleep')));
          if (!pool.length) continue;
          const id = pick(pool);
          used[s].add(id); count[s]++;
          busy[s] = id === 'sleep' && !isMine ? 99 : t + actLength(id) + 0.2;
          list.push({ t, seat: s, id, real }); ok = true; break;
        }
      }
      if (ok && new Set(list.filter((x) => !x.real).map((x) => x.id)).size >= Math.min(2, fakes)) return list;
    }
  }
  return [{ t: 1.6, seat: target, id: 'strap', real: true }, { t: dur * 0.55, seat: target, id: 'door', real: true }];
}

// 옆사람 이동 계획. hard: 0(쉬움)~1(어려움)
export function planRivals(n, dur, script, target, hard) {
  const decoys = [...new Set(script.filter((s) => !s.real && s.seat !== target).map((s) => s.seat))];
  const other = () => (decoys.length ? pick(decoys) : (target + 1 + Math.floor(Math.random() * 4)) % 5);
  const sniper = Math.random() < 0.3 + hard * 0.4 ? Math.floor(Math.random() * n) : -1;
  return Array.from({ length: n }, (_, i) => {
    const moves = [];
    if (hard > 0.25 && Math.random() < 0.6) moves.push({ t: dur * rnd(0.44, 0.54), col: other() });
    moves.push({ t: dur * rnd(0.8, 0.86) - i * 0.25, col: i === sniper ? target : pick([0, 1, 2, 3, 4].filter((c) => c !== target)) });
    return moves;
  });
}
