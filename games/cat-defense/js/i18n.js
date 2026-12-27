(function () {
  'use strict';
  const T = {
    ko: {
      title1: '고양이 물건 밀기', title2: '방어전', docTitle: '고양이 물건 밀기 방어전',
      rule1: '확! 밀 때만 막으세요', rule2: '톡톡 건드리기, 눈싸움, 그루밍은 전부 훼이크',
      ctlL: '왼쪽 막기', ctlR: '오른쪽 막기', ctlTouch: '화면 왼쪽, 오른쪽을 터치하거나 방향키를 누르세요',
      again: '다시 막기', goStage: 'STAGE {n} 도전', pickStage: '스테이지 선택', endless: '무한 모드', home: '처음으로', letsgo: '막으러 가기', retry: '바로 재도전', redo: '다시 하기', nextStage: '다음: STAGE {n}', toReceipt: '영수증', keepGoing: 'STAGE {n} 계속하기',
      goal: '{n}개 막으면 돌파', newTrick: '새 수법', newItem: '새 물건', boss: '보스', cleared: 'STAGE {n} 돌파!', allClear: '전설의 집사 등극!', failed: 'STAGE {n} 실패', failSub: '{a}/{b}개 방어. {c}개만 더 막으면 돌파', clearZero: '피해액 {d}. 완벽합니다', clearSome: '피해액 {d}. 0원이면 별 3개', allSub: '10단계를 전부 막아냈습니다', starsOf: '별 {n}개', locked: '잠김', starSum: '별 {n}/30',
      stages: ['아기 치즈냥', '눈치 보는 치즈냥', '목욕 마친 치즈냥', '시치미 떼는 턱시도냥', '눈싸움 챔피언 턱시도냥', '연기파 턱시도냥', '딴청 피우는 턱시도냥', '무법자 삼색냥', '마술사 삼색냥', '전설의 삼색냥'],
      tricks: { push: ['정직하게 밀기', '확! 밀 때 그쪽을 누르세요'], tok: ['톡톡 건드리기', '톡톡은 미끼. 확!을 기다리세요'], groom: ['그루밍 훼이크', '발을 들었다가 그냥 핥습니다'], away: ['딴 데 쳐다보기', '눈 말고 발을 보세요'], stare: ['식탁 끝 눈싸움', '1mm 앞에서 멈췄다가 확!'], bail: ['밀다 말기', '눈싸움만 하고 안 밀기도 합니다'], sneak: ['그루밍하다 기습', '핥는 척하다 반대쪽을 확!'], double: ['더블 펀치', '양쪽을 동시에 막으세요'], split: ['양발 들고 한쪽만', '어느 쪽인지 끝까지 보세요'], chain: ['노트북·게임기 연속 펀치', '한쪽을 막자마자 반대쪽도 확!'] },
      rcStage: '최고 돌파 스테이지', rcStageVal: 'STAGE {n} 돌파', rcStageNone: '아직 없음', rcTries: '도전 횟수', rcNone: '깨진 물건 없음', shareStage: 'STAGE {n} 돌파! ', save: 'PNG 저장', share: '공유하기', resume: '계속하기', paused: '잠깐 멈춤', pausedSub: '고양이도 기다려 주는 중',
      damage: '오늘의 피해액', mental: '집사 멘탈', defended: '방어', best: '최고 방어 {n}개', mute: '소리 끄기', unmute: '소리 켜기', pause: '일시정지',
      ready: '물건을 지켜라!', now: '지금!', wait: '기다려…', tok: '톡', shove: '확!', block: '방어!', perfect: '1mm 세이브!', whiff: '헛손질', whiff3: '민망', crash: '와장창!', combo: '{n}콤보', heal: '츄르 타임! 멘탈 +1',
      tier: { tuxedo: '턱시도냥 등판', calico: '삼색냥 등판' }, tierSub: { tuxedo: '더 빠르고 더 뻔뻔함', calico: '양발 동시 펀치 주의' }, dbl: '양쪽!',
      sayStall: ['…', '뭘 봐', '안 밀었는데?', '눈 깔아'], sayGroom: ['그루밍 중인데?', '발 닦는 거야', '오해하지 마'], sayWhiff: ['뭐 해?', '손 왜 그래?', '혼자 뭐 하냥', '풉'], sayHit: ['쳇', '앗', '이걸 막아?', '아 왜'], sayDrop: ['어머, 떨어졌네', '중력이 그랬어', '새로 사', '실수다냥'], sayOver: '치워',
      items: { water: '물컵', ramen: '방금 끓인 라면', mug: '최애 머그컵', cake: '생일 케이크', plant: '반려 화분', robot: '한정판 로봇', buds: '무선 이어폰', console: '휴대용 게임기', phone: '스마트폰', laptop: '노트북' },
      rcTitle: '깨진 물건 영수증', rcTotal: '총 피해액', rcMore: '그 외 {n}건', rcDef: '방어한 물건', rcSaved: '지켜낸 금액', rcCombo: '최대 콤보', rcWhiff: '민망한 헛손질', rcCount: '{n}개', rcTimes: '{n}번', rcStaff: '담당: {cat}', cats: { cheese: '치즈냥', tuxedo: '턱시도냥', calico: '삼색냥' },
      rcPay: '집사 카드 36개월 눈물 할부', rcRefund: '환불 불가 (고양이가 거부함)', rcNote: '가격은 게임용 예시', grade: '{g}급', newBest: '신기록',
      grades: { S: ['번개 집사', '고양이가 이직을 고민합니다'], A: ['철벽 집사', '식탁 위의 골키퍼'], B: ['눈치 백단 집사', '고양이가 살짝 긴장함'], C: ['반박자 늦은 집사', '손은 나갔는데 물건도 나감'], D: ['동공지진 집사', '카드값이 도착했습니다'], F: ['파산 직전 집사', '오늘부터 플라스틱 컵만 쓰세요'] },
      hold: '이미지를 길게 눌러도 저장돼요', saved: '영수증을 저장했어요', copied: '문구와 링크를 복사했어요', shareFail: '공유를 열지 못했어요. PNG를 저장해 올려 주세요',
      shareText: '고양이가 오늘 {d}어치 깨먹음. 나는 {g}급 {t}. 넌 몇 개 막아?', alt: '깨진 물건 영수증. 방어 {n}개, 총 피해액 {d}, {g}급 {t}'
    },
    en: {
      title1: 'Cat Push', title2: 'Defense', docTitle: 'Cat Push Defense',
      rule1: 'Block only the SHOVE', rule2: 'Taps, staring and grooming are all fakes',
      ctlL: 'Block left', ctlR: 'Block right', ctlTouch: 'Tap the left or right side, or use the arrow keys',
      again: 'Guard again', goStage: 'Play stage {n}', pickStage: 'Stages', endless: 'Endless', home: 'Home', letsgo: 'Guard my stuff', retry: 'Retry now', redo: 'Play again', nextStage: 'Next: stage {n}', toReceipt: 'Receipt', keepGoing: 'Continue stage {n}',
      goal: 'Block {n} to clear', newTrick: 'New trick', newItem: 'New item', boss: 'BOSS', cleared: 'Stage {n} cleared!', allClear: 'Legendary Butler!', failed: 'Stage {n} failed', failSub: '{a}/{b} blocked. Only {c} more to go', clearZero: 'Damage {d}. Flawless', clearSome: 'Damage {d}. Zero damage earns 3 stars', allSub: 'You survived all 10 stages', starsOf: '{n} stars', locked: 'Locked', starSum: '{n}/30 stars',
      stages: ['Baby orange cat', 'Shifty orange cat', 'Freshly bathed orange cat', 'Innocent tuxedo cat', 'Staring champion tuxedo', 'Method actor tuxedo', 'Distracted tuxedo cat', 'Outlaw calico', 'Magician calico', 'Legendary calico'],
      tricks: { push: ['Honest shove', 'Hit that side when it says SHOVE'], tok: ['Tap tap', 'Taps are bait. Wait for the SHOVE'], groom: ['Grooming fake', 'Lifts a paw, then just licks it'], away: ['Looking away', 'Watch the paw, not the eyes'], stare: ['Edge stare-down', 'Stops 1mm short, then SHOVE'], bail: ['Cold feet', 'Sometimes the stare is all you get'], sneak: ['Sneak attack', 'Licks one paw, shoves with the other'], double: ['Double punch', 'Block both sides at once'], split: ['Two paws, one shove', 'Wait and see which side goes'], chain: ['Laptop and handheld combo', 'Block one side, then the other'] },
      rcStage: 'Highest stage', rcStageVal: 'STAGE {n} CLEARED', rcStageNone: 'None yet', rcTries: 'Attempts', rcNone: 'Nothing broken', shareStage: 'Cleared stage {n}! ', save: 'Save PNG', share: 'Share', resume: 'Resume', paused: 'Paused', pausedSub: 'Even the cat is waiting',
      damage: "Today's damage", mental: 'Sanity', defended: 'Saved', best: 'Best: {n} saved', mute: 'Mute sound', unmute: 'Unmute sound', pause: 'Pause',
      ready: 'Guard your stuff!', now: 'NOW!', wait: 'Wait…', tok: 'tap', shove: 'SHOVE!', block: 'Blocked!', perfect: '1mm save!', whiff: 'Whiff', whiff3: 'awkward', crash: 'CRASH!', combo: '{n} combo', heal: 'Treat time! Sanity +1',
      tier: { tuxedo: 'Tuxedo cat steps in', calico: 'Calico cat steps in' }, tierSub: { tuxedo: 'Faster. Zero remorse.', calico: 'Watch for double punches' }, dbl: 'BOTH!',
      sayStall: ['…', 'What?', "I didn't push it", 'Blink first'], sayGroom: ['Just grooming', 'Washing my paw', 'Relax, human'], sayWhiff: ['You okay?', 'Nice hand', 'Who are you slapping?', 'lol'], sayHit: ['Tsk', 'Hey!', 'Rude', 'You saw that?'], sayDrop: ['Oh no. Anyway', 'Gravity did it', 'Buy a new one', 'Oopsie'], sayOver: 'Clean it up',
      items: { water: 'Glass of water', ramen: 'Fresh ramen', mug: 'Favorite mug', cake: 'Birthday cake', plant: 'House plant', robot: 'Limited robot', buds: 'Earbuds', console: 'Handheld', phone: 'Phone', laptop: 'Laptop' },
      rcTitle: 'Receipt of broken things', rcTotal: 'TOTAL DAMAGE', rcMore: '{n} more', rcDef: 'Items saved', rcSaved: 'Value protected', rcCombo: 'Best combo', rcWhiff: 'Awkward whiffs', rcCount: '{n}', rcTimes: '{n}', rcStaff: 'Server: {cat}', cats: { cheese: 'Orange cat', tuxedo: 'Tuxedo cat', calico: 'Calico cat' },
      rcPay: 'Paid in 36 tearful installments', rcRefund: 'No refunds (cat declined)', rcNote: 'Prices are made up for the game', grade: 'Rank {g}', newBest: 'New best',
      grades: { S: ['Lightning Butler', 'The cat is updating its resume'], A: ['Iron Wall Butler', 'Goalkeeper of the table'], B: ['Sharp-eyed Butler', 'The cat is slightly worried'], C: ['Half-beat-late Butler', 'Hand arrived. So did gravity'], D: ['Panicking Butler', 'Your card bill has arrived'], F: ['Nearly Bankrupt Butler', 'Plastic cups only from now on'] },
      hold: 'You can also long-press the image to save it', saved: 'Receipt saved', copied: 'Text and link copied', shareFail: 'Could not open sharing. Save the PNG and post it instead',
      shareText: 'My cat broke {d} worth of stuff today. I am a rank {g} {t}. How many can you save?', alt: 'Receipt of broken things. {n} saved, total damage {d}, rank {g} {t}'
    }
  };
  const PRICE = { water: [12000, 9], ramen: [4500, 4], mug: [28000, 22], cake: [42000, 38], plant: [45000, 35], robot: [320000, 240], buds: [359000, 249], console: [648000, 449], phone: [1550000, 1099], laptop: [2390000, 1599] };
  let lang = 'ko';
  const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => (o && k in o ? o[k] : m));
  window.I18N = {
    get lang() { return lang; },
    set lang(v) { lang = T[v] ? v : 'en'; },
    t(k, o) { const v = T[lang][k]; return typeof v === 'string' ? fmt(v, o) : v; },
    price: (id) => PRICE[id][lang === 'ko' ? 0 : 1],
    won: (id) => PRICE[id][0],
    sum: (ids) => ids.reduce((a, id) => a + PRICE[id][lang === 'ko' ? 0 : 1], 0),
    money: (n) => (lang === 'ko' ? '₩' : '$') + Math.round(n).toLocaleString('en-US')
  };
})();
