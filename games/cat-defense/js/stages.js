/* 스테이지 10개. win 막을 수 있는 시간(초), pace 동작 길이 배율, pats 패턴별 출현 비중, add 새로 나오는 물건, trick 새 패턴 */
window.STAGES = [
  { cat: 'cheese', acc: 'sprout', goal: 5, win: 1.15, pace: 1.12, items: ['water'], add: ['water'], trick: 'push', pats: { push: 1 } },
  { cat: 'cheese', acc: null, goal: 7, win: .95, pace: 1, items: ['buds', 'water'], add: ['buds'], trick: 'tok', pats: { push: 1.5, tok: 2.5 } },
  { cat: 'cheese', acc: 'towel', goal: 8, win: .84, pace: .95, items: ['plant', 'buds', 'water'], add: ['plant'], trick: 'groom', pats: { push: 1, tok: 1.5, groom: 2.4 } },
  { cat: 'tuxedo', acc: 'monocle', goal: 8, win: .76, pace: .9, items: ['ramen', 'mug', 'plant', 'buds'], add: ['ramen', 'mug'], trick: 'away', pats: { tok: 1.5, groom: 1.4, away: 3 } },
  { cat: 'tuxedo', acc: 'band', goal: 9, win: .7, pace: .86, items: ['cake', 'ramen', 'mug', 'buds'], add: ['cake'], trick: 'stare', pats: { tok: 1, groom: 1.2, away: 1.3, stare: 3 } },
  { cat: 'tuxedo', acc: 'beret', goal: 10, win: .64, pace: .82, items: ['robot', 'cake', 'mug', 'buds'], add: ['robot'], trick: 'bail', pats: { tok: 1, groom: .8, away: 1.3, stare: 1.8, bail: 2 } },
  { cat: 'tuxedo', acc: 'shades', goal: 10, win: .6, pace: .78, items: ['console', 'robot', 'cake', 'plant'], add: ['console'], trick: 'sneak', pats: { groom: 1, away: 1.2, stare: 1.2, bail: .8, sneak: 3 } },
  { cat: 'calico', acc: 'cowboy', goal: 12, win: .58, pace: .74, items: ['phone', 'console', 'robot', 'buds'], add: ['phone'], trick: 'double', pats: { groom: .8, away: 1, stare: 1.2, bail: .6, sneak: 1.2, double: 3 } },
  { cat: 'calico', acc: 'tophat', goal: 12, win: .53, pace: .7, items: ['laptop', 'phone', 'console', 'buds'], add: ['laptop'], trick: 'split', pats: { groom: .8, stare: 1.2, bail: .6, sneak: 1.2, double: 1.6, split: 2.6 } },
  { cat: 'calico', acc: 'crown', goal: 15, win: .49, pace: .66, items: ['laptop', 'console'], add: ['laptop', 'console'], trick: 'chain', pats: { groom: .8, stare: 1, sneak: 1, split: 1, double: 3.6, chain: 2 } }
];
