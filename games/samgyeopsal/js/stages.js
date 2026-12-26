/* 재료: r 익는 속도 배율, steps 탭할 때마다 할 일 */
window.KINDS = {
  pork: { name: '삼겹살', r: 1, steps: ['flip', 'cut', 'serve'] },
  hang: { name: '항정살', r: 1.28, steps: ['flip', 'cut', 'serve'] },
  garlic: { name: '마늘', r: .82, steps: ['serve'] },
  kimchi: { name: '김치', r: .95, steps: ['flip', 'serve'] },
  mush: { name: '버섯', r: 1.05, steps: ['flip', 'serve'] },
  beef: { name: '한우', r: 1.75, steps: ['flip', 'serve'] }
};
/* slots 불판 자리, goal 대접할 접시, rate 초당 익는 정도, pat 손님이 기다리는 시간(초), ev 방해 요소, gap 방해 간격(초) */
window.STAGES = [
  { name: '혼밥 삼겹살', guests: ['belly'], items: { pork: 1 }, slots: 3, goal: 4, rate: .23, pat: 60, ev: [], gap: 9, news: ['굽고, 뒤집고, 자르기', '황금색일 때 고기를 탭하세요'], add: ['pork'] },
  { name: '입사 동기와 한 판', guests: ['dongi', 'maknae'], items: { pork: 1.4, hang: 1 }, slots: 3, goal: 6, rate: .235, pat: 44, ev: [], gap: 9, news: ['빨리 익는 항정살', '한눈팔면 바로 탑니다'], add: ['hang'] },
  { name: '마늘·김치 추가요', guests: ['dongi', 'maknae', 'daeri'], items: { pork: 1.6, hang: 1, garlic: 1, kimchi: 1.2 }, slots: 4, goal: 8, rate: .24, pat: 42, ev: [], gap: 9, news: ['사이드도 굽기', '마늘은 익으면 바로, 김치는 뒤집고 바로'], add: ['garlic', 'kimchi'] },
  { name: '젓가락 든 과장님', guests: ['gwajang', 'maknae', 'dongi'], items: { pork: 1.6, hang: 1.2, garlic: .8, kimchi: 1 }, slots: 4, goal: 8, rate: .245, pat: 40, ev: ['thief'], gap: 8.5, news: ['젓가락 기습', '고기를 노리면 탭해서 쳐내세요'], add: [] },
  { name: '부장님 등장', guests: ['bujang', 'gwajang', 'maknae'], items: { pork: 1.8, hang: 1.2, kimchi: 1, garlic: .6 }, slots: 4, goal: 9, rate: .25, pat: 38, ev: ['thief'], gap: 9, news: ['"노릇하게 줘"', '부장님은 황금 굽기만 받습니다'], add: [] },
  { name: '기름 폭발 불쇼', guests: ['daeri', 'timjang', 'maknae'], items: { pork: 1.6, hang: 1.2, mush: 1.4, kimchi: .8 }, slots: 4, goal: 10, rate: .255, pat: 37, ev: ['flame', 'flame', 'thief'], gap: 7.5, news: ['불쇼', '불이 붙으면 탭해서 끄세요'], add: ['mush'] },
  { name: '라떼는 말이야', guests: ['bujang', 'daeri', 'dongi'], items: { pork: 1.6, hang: 1.2, mush: 1, garlic: .8 }, slots: 5, goal: 11, rate: .26, pat: 36, ev: ['latte', 'latte', 'flame', 'thief'], gap: 7.5, news: ['부장님 연설', '말풍선을 3번 탭해 끄덕이세요'], add: [] },
  { name: '이모, 불판이요!', guests: ['timjang', 'gwajang', 'maknae', 'daeri'], items: { pork: 1.6, hang: 1, kimchi: 1.2, mush: .8 }, slots: 5, goal: 12, rate: .265, pat: 37, ev: ['flame', 'thief'], gap: 7.5, grime: .034, news: ['새까만 불판', '더러우면 빨리 탑니다. 불판을 가세요'], add: [] },
  { name: '법카로 한우', guests: ['bujang', 'timjang', 'dongi', 'maknae'], items: { beef: 1.8, pork: 1.2, hang: .8, garlic: .8 }, slots: 5, goal: 13, rate: .27, pat: 36, ev: ['toast', 'toast', 'latte', 'thief'], gap: 7, grime: .022, news: ['건배 제의', '잔이 뜨면 늦기 전에 짠!'], add: ['beef'] },
  { name: '전 직원 회식 대폭발', guests: ['daepyo', 'bujang', 'gwajang', 'maknae'], items: { pork: 1.6, beef: 1.3, hang: 1, kimchi: .8, garlic: .6 }, slots: 6, goal: 18, rate: .27, pat: 38, ev: ['toast', 'latte', 'flame', 'thief'], gap: 6.2, grime: .026, news: ['6점 동시 굽기', '대표님도 황금 굽기만 받습니다'], add: [] }
];
