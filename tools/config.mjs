/* 포털 전체 설정. 바꾼 뒤에는 ./sync.sh → 커밋 → memezip-server/deploy.sh 순서로 반영합니다. */

/* 클래식 플래시 44종 스위치. true 로 바꾸면 목록·탭·검색·뽑기·추천·sitemap·실행 화면·Ruffle 배포가 한 번에 돌아옵니다 */
export const FLASH = false;

/* 첫 화면 묶음: 방문 통계가 없어 밈집지기가 직접 고릅니다 (조회수 같은 수치는 표시하지 않습니다) */
export const POPULAR = ['cat-defense', 'ramen', 'alt-tab', 'subway', 'samgyeopsal', 'bungeoppang'];
export const LATEST = ['night-market', 'tangerine-peel', 'pet-grooming', 'k-dialect-quiz', 'apartment-water', 'usb-plug-in'];

/* 미니게임·테스트 세부 분류. 새 미니게임은 여기에 id 를 넣으세요 (빠지면 빌드가 멈춥니다).
   '60초 도전'은 게임 배지·시간에 60초가 있으면 자동으로 함께 묶입니다 */
export const SUBS = {
  quiz: ['퀴즈·눈치문제', 'k-dialect-quiz k-proverb-quiz k-spelling-quiz office-slang-quiz choseong-quiz idiom-blank group-chat-reply recycle-sort dinner-split korean-speed-type'],
  timing: ['타이밍', 'clock-stop fan-aim microwave-stop pager-buzz honk-timing dart-bullseye jegi-kick jump-rope-double three-min-sense rhythm-bpm bus-stop-bell egg-fry-timing hotteok-press dumpling-flip reaction-f1 call-bell-timing watermelon-cut coin-tower sushi-stack self-gas-pump cup-noodle-water stove-flame chopstick-split gimbap-slice ddakji-flip balloon-dart tuho-arrow battery-1pct'],
  life: ['손끝·생활', 'barcode-scan blind-angle boiled-egg-peel egg-carton ice-cup-pour kimchi-lid label-erase milk-carton paper-jam pencil-sharpen pill-pop produce-bag ramen-packet remote-battery sauce-bottle shoelace-tie shower-temp snack-bag-open stapler-punch sticker-smooth straw-unwrap tangerine-peel tape-peel thread-needle tissue-pull toast-catch tray-scoop triangle-kimbap under-sofa usb-plug-in vending-shake zipper-rescue screen-film soda-can-open toothpaste-squeeze yogurt-lid noodle-lift parcel-unbox bill-insert plate-slide mosquito-coil doorlock-code'],
  brain: ['두뇌·퍼즐', 'film-roll duvet-cover earphone-untangle hanger-untangle keyring-match origami-fold power-strip sock-match spot-diff-han domino-chain fridge-pack mart-exact-price memory-maze number-memory reverse-arrow rps-lose speed-1to25 yasik-memory color-eye-test salary-2048 wallet-mines bunsik-merge typo-cancel exact-slider cake-divide'],
  play: ['던지기·놀이', 'coin-slot alkkagi-duel arcade-hoop bottle-flip coin-spin cup-stacking gonggi-master paper-plane coin-flick lunch-pinball watermelon-seed straight-line perfect-circle monday-breaker cafeteria-snake bungeo-sort'],
  rush: ['순발력·버티기', 'bubble-wrap floor-cancel karaoke-remote morning-alarm transit-card-tag ac-war crosswalk-sprint elevator-close mosquito-slap red-light-k sandcastle-guard subway-balance tiptoe-snack umbrella-wind rainy-clothesline']
};
