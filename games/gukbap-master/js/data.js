// 게임 자료: 재료, 손님, 영업일, 등급
const ITEMS={
 rice:{n:'토렴 밥',max:1},meat:{n:'고기',max:2},sun:{n:'순대',max:2},
 pa:{n:'파',max:1},dada:{n:'다대기',max:1},jeot:{n:'새우젓',max:1}
};
const KEYS=['rice','meat','sun','pa','dada','jeot'];
const PEOPLE={
 daeri:{n:'숙취 대리',ok:['속이 풀린다','이제 출근 가능'],bad:'해장은 글렀네'},
 banjang:{n:'작업반장',ok:['어으, 시원하다','이 맛에 일하지'],bad:'현장 들어가야 돼'},
 halmae:{n:'단골 어르신',ok:['국물이 진국이여','또 올게잉'],bad:'다리 아파 못 기다려'},
 gym:{n:'헬스인',ok:['단백질 확인','국물도 근손실 방지'],bad:'근육 빠진다'},
 student:{n:'시험기간 학생',ok:['교수님보다 따뜻해','시험은 망해도 든든'],bad:'도서관 자리 뺏겨요'},
 gisa:{n:'기사님',ok:['여기가 진짜지','배차 전에 완뚝'],bad:'차 빼야 돼요'},
 dundun:{n:'든든파 삼촌',ok:['뜨끈하고 든든하다','역시 이 돈이면 국밥'],bad:'그냥 굶고 말지'},
 night:{n:'야간 근무자',ok:['이제 자도 되겠다','눈이 떠진다'],bad:'서서 잠들겠어요'},
 judge:{n:'명장 심사위원',ok:['음. 합격.','뚝배기가 살아 있군'],bad:'기록해 두겠습니다'}
};
const CROWD=['daeri','banjang','halmae','gym','student','gisa','dundun','night'];
// f: 재료별 등장 확률, gap: 손님 간격(초), pat: 참는 시간(초), heat: 끓는 데 걸리는 시간(초)
const STAGES=[
 {at:'11:00',n:'첫 솥 걸기',sky:'day',dur:60,seats:2,gap:7.6,pat:40,heat:4.6,f:{pa:.7},add:'meat',tip:'육수를 붓고, 토렴 세 번, 고기와 파. 끓기 시작하면 10초 안에 집게로 나르세요.'},
 {at:'11:20',n:'얼큰파 입장',sky:'day',dur:65,seats:3,gap:6.8,pat:38,heat:4.6,f:{pa:.7,dada:.55},add:'dada',tip:'다대기를 찾는 손님이 옵니다. 넣어 달라는 주문서에만 넣으세요.'},
 {at:'11:40',n:'간은 새우젓',sky:'day',dur:70,seats:3,gap:6.2,pat:36,heat:4.4,f:{pa:.7,dada:.45,jeot:.55},add:'jeot',tip:'새우젓이 들어왔습니다. 싱거우면 싱겁다고 말하는 동네입니다.'},
 {at:'12:00',n:'깍두기 더요',sky:'day',dur:75,seats:3,gap:6,pat:35,heat:4.4,f:{pa:.7,dada:.45,jeot:.45},kk:.6,add:'kk',tip:'먹던 손님이 깍두기를 찾으면 깍두기 통이나 손님을 누르세요. 통이 비면 한 번 더 눌러 채웁니다.'},
 {at:'12:10',n:'순대 들어왔다',sky:'day',dur:80,seats:4,gap:5.5,pat:35,heat:4.2,f:{pa:.7,dada:.45,jeot:.45,sun:.45},kk:.5,add:'sun',tip:'순대국밥과 섞어국밥이 메뉴판에 붙었습니다. 네 자리가 다 열립니다.'},
 {at:'12:20',n:'작업반 단체 손님',sky:'day',dur:85,seats:4,gap:5.6,pat:36,heat:4.2,f:{pa:.7,dada:.5,jeot:.45,sun:.4},kk:.5,group:[14,46],add:'group',tip:'같은 주문이 네 그릇 한꺼번에 들어옵니다. 화구 네 개를 다 쓰세요.'},
 {at:'12:30',n:'곱빼기의 난',sky:'rain',dur:85,seats:4,gap:5.2,pat:35,heat:4,f:{pa:.7,dada:.45,jeot:.45,sun:.45,dbl:.45},kk:.5,add:'dbl',tip:'비가 오니 다들 곱빼기입니다. 주문서에 ×2가 보이면 고기나 순대를 두 번 넣으세요.'},
 {at:'12:50',n:'따로국밥 논쟁',sky:'rain',dur:90,seats:4,gap:4.9,pat:34,heat:4,f:{pa:.65,dada:.5,jeot:.5,sun:.45,dbl:.3,apart:.4},kk:.55,add:'apart',tip:'따로국밥은 밥을 말지 않습니다. 습관처럼 토렴하면 다시 끓여야 합니다.'},
 {at:'13:10',n:'가스불 오락가락',sky:'dusk',dur:90,seats:4,gap:4.8,pat:34,heat:4,f:{pa:.65,dada:.5,jeot:.5,sun:.45,dbl:.3,apart:.25},kk:.55,out:11,add:'fire',tip:'불이 꺼진 화구는 끓지 않습니다. 화구를 눌러 다시 붙이세요.'},
 {at:'13:30',n:'국밥 명장 심사',sky:'snow',dur:100,seats:4,gap:4.4,pat:31,heat:3.8,f:{pa:.65,dada:.5,jeot:.5,sun:.5,dbl:.35,apart:.3},kk:.6,out:16,group:[52],judge:[20,75],add:'judge',tip:'심사위원이 손님 틈에 앉습니다. 참을성은 짧고 값은 두 배로 칩니다.'}
];
const GOALS=[[40,60,71],[50,70,82],[60,85,100],[65,95,116],[80,120,138],[80,120,150],[95,145,175],[105,165,200],[110,165,205],[125,190,250]].map(a=>a.map(v=>v*1000));
const RANKS=[[0,'설거지 담당'],[4,'홀 서빙'],[10,'토렴 기술자'],[17,'주방 실세'],[23,'국밥 장인'],[28,'국밥 명장']];
if(typeof module!=='undefined')Object.assign(globalThis,{ITEMS,KEYS,PEOPLE,CROWD,STAGES,GOALS,RANKS});
