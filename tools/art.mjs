/* 픽셀 그림: 문자열 격자를 SVG로 바꿉니다. 한 글자가 한 픽셀입니다. */
const draw = (rows, colors, attrs) => {
  const by = {};
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const c = row[x]; let n = 1;
      while (row[x + n] === c) n++;
      if (colors[c]) (by[c] ||= []).push(`M${x} ${y}h${n}v1h-${n}z`);
      x += n;
    }
  });
  const w = Math.max(...rows.map((r) => r.length));
  const body = Object.entries(by).map(([c, d]) => `<path fill="${colors[c]}" d="${d.join('')}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${rows.length}" shape-rendering="crispEdges" ${attrs}>${body}</svg>`;
};

/* 마스코트 집이: 지붕이 조이스틱인 집 */
const HOUSE = `
..........yyyy..........
.........yyyyyy.........
.........yyyyoo.........
..........yooo..........
...........gg...........
.........kkggkk.........
.......kkrrggrrkk.......
.....kkrrrrrrrrrrkk.....
...kkrlrrrrrrrrrrrrkk...
.kkrlrrrrrrrrrrrrrrrrkk.
krrrrrrrrrrrrrrrrrrrrrRk
kkkkkkkkkkkkkkkkkkkkkkkk
..kwwwwwwwwwwwwwwwwwsk..
..kwwwwwwwwwwwwwwwwwsk..
..kwwwkkwwwwwwwkkwwwsk..
..kwwwkkwwwwwwwkkwwwsk..
..kwwwkkwwwwwwwkkwwwsk..
..kwppwwwkwwwkwwwppwsk..
kkkwppwwwwkkkwwwwppwskkk
kwkwwwwwwwwwwwwwwwwwskwk
kkkssssssssssssssssssKkk
..kkkkkkkkkkkkkkkkkkkk..
.....kbbk......kbbk.....
....kbbbk......kbbbk....
....kkkkk......kkkkk....`.trim().split('\n');
const HC = { k: '#16203a', K: '#16203a', r: '#f0443a', R: '#c22e2a', l: '#ff8a7a', w: '#fff6dd', s: '#ecd9ab', p: '#ff9db0', y: '#ffd02e', o: '#e0a412', g: '#aeb9cf', b: '#2b7bf0' };
export const mascot = (attrs = 'aria-hidden="true"') => draw(HOUSE, HC, attrs);

const COIN = `
...kkkkkk...
..kyyyyyyk..
.kylllyyyok.
kylyyyyyyyok
kylyykkyyyok
kyyykyykyyok
kyyykyykyyok
kyyyykkyyyok
kyyyyyyyyyok
.kyyyyyyook.
..koooooook.
...kkkkkk...`.trim().split('\n').map((r) => r.slice(0, 12));
export const coin = (attrs = 'aria-hidden="true"') => draw(COIN, { k: '#16203a', y: '#ffd02e', l: '#fff3b8', o: '#dc9b0c' }, attrs);

const I = {
  heart: '..##...##..|.####.####.|###########|###########|###########|.#########.|..#######..|...#####...|....###....|.....#.....',
  search: '..####.....|.#....#....|#......#...|#......#...|#......#...|#......#...|.#....#....|..####.#...|.......##..|........##.|.........##',
  back: '....#......|...##......|..#########|.##########|..#########|...##......|....#......',
  wide: '############|#..........#|#..#....#..#|#.##....##.#|#..#....#..#|#..........#|############',
  full: '####...####|#.........#|#.........#|#.........#|...........|...........|...........|#.........#|#.........#|#.........#|####...####',
  redo: '...#####.#.|..#.....##.|.#.....###.|.#.........|#..........|#..........|#.........#|.#.......#.|.#.......#.|..#.....#..|...#####...',
  copy: '########...|#......#...|#..########|#..#......#|#..#......#|#..#......#|#..#......#|####......#|...#......#|...########',
  out: '####...####|#.......###|#......#.##|#.....#...#|#....#.....|#...#......|#.........#|#.........#|#.........#|###########',
  pause: '##..##|##..##|##..##|##..##|##..##|##..##|##..##|##..##',
  play: '##......|####....|######..|########|########|######..|####....|##......',
  close: '##.....##|###...###|.###.###.|..#####..|...###...|..#####..|.###.###.|###...###|##.....##'
};
export const icon = (n) => draw(I[n].split('|'), { '#': 'currentColor' }, `class="ico ico-${n}" aria-hidden="true"`);

/* 오락기. 화면 자리는 비워 두고 HTML이 실제 게임 화면을 얹습니다 */
export const cabinet = ([main, dark, light]) => `<svg viewBox="0 0 96 144" shape-rendering="crispEdges" aria-hidden="true">
<path fill="#0c1430" d="M4 0h88v4h4v140H0V4h4z"/>
<path fill="${main}" d="M4 4h88v136H4z"/><path fill="${light}" d="M4 4h4v136H4z"/><path fill="${dark}" d="M88 4h4v136h-4z"/>
<path fill="#0c1430" d="M8 6h80v16H8z"/><path fill="#fff3c4" d="M10 8h76v12H10z"/><path fill="#ffd02e" d="M10 17h76v3H10z"/>
<path fill="#0c1430" d="M8 26h80v50H8z"/><path fill="#2a3557" d="M10 28h76v2H10z"/>
<path fill="${dark}" d="M4 80h88v22H4z"/><path fill="${light}" d="M4 80h88v2H4z"/>
<path fill="#0c1430" d="M20 93h12v3H20zM24 86h4v8h-4z"/><path fill="#f0443a" d="M23 81h6v6h-6z"/><path fill="#ffb3ab" d="M24 82h2v2h-2z"/>
<path fill="#0c1430" d="M48 87h8v6h-8zM60 85h8v6h-8zM72 87h8v6h-8zM48 95h8v5h-8zM60 93h8v6h-8zM72 95h8v5h-8z"/>
<path fill="#ffd02e" d="M49 87h6v4h-6z"/><path fill="#5fd38a" d="M61 85h6v4h-6z"/><path fill="#7cc4ff" d="M73 87h6v4h-6z"/><path fill="#fff" d="M49 95h6v3h-6zM61 93h6v4h-6zM73 95h6v3h-6z"/>
<path fill="#0c1430" d="M26 108h44v28H26z"/><path fill="#39466e" d="M28 110h19v24H28zM49 110h19v24H49z"/>
<path fill="#0c1430" d="M36 113h3v8h-3zM57 113h3v8h-3z"/><path fill="#ffd02e" d="M33 125h9v5h-9zM54 125h9v5h-9z"/>
</svg>`;
