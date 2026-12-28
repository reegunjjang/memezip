'use strict';
/* 의뢰서, 금속, 보석, 난이도 */
const METALS={
  silver:{n:'은',c:['#fdfdf8','#c9ccc9','#7d8584'],dull:'#a9aba4',soft:1},
  gold14:{n:'14K 금',c:['#fff3bd','#eebb4a','#a8701c'],dull:'#c79a4c',soft:.92},
  gold18:{n:'18K 금',c:['#fff0a6','#f0ae22','#a0620c'],dull:'#c8902f',soft:1.05},
  gold24:{n:'순금',c:['#fff29a','#ffbe0b','#b36a00'],dull:'#d79a1f',soft:1.4},
  rose:{n:'로즈골드',c:['#ffe9dc','#eda183','#a4533f'],dull:'#c48a72',soft:.95},
  plat:{n:'백금',c:['#ffffff','#d5dcdf','#707b86'],dull:'#9fa8ab',soft:.75}
};
/* 색상, 채도, 밝기 */
const COLORS={
  red:{n:'루비',h:350,s:78,l:46},blue:{n:'사파이어',h:214,s:76,l:45},green:{n:'에메랄드',h:155,s:66,l:35},
  white:{n:'다이아몬드',h:196,s:42,l:80},purple:{n:'자수정',h:284,s:46,l:50},yellow:{n:'토파즈',h:42,s:90,l:54},
  pink:{n:'장미석',h:340,s:78,l:70},sky:{n:'아쿠아마린',h:187,s:58,l:60}
};
const CUTS={round:'원형',oval:'타원',pear:'물방울',heart:'하트',emerald:'사각',marquise:'잎새'};

const g=(cut,color,r,n,o)=>({cut,color,r,n,...o});
/* 반지 보석은 a(꼭대기에서 잰 각도)와 lift, 펜던트 보석은 x, y로 자리를 잡는다 */
const STAGES=[
{name:'첫 커플링',who:'student',kind:'ring',shape:'circle',metal:'silver',size:12,time:90,
 gems:[g('round','blue',30,4,{a:0,lift:27})],
 say:'첫 월급으로 맞추는 커플링이에요. 12호, 잘 부탁드려요!',ok:'와, 월급 값 하네요!',bad:'여자친구 손가락이 놀라겠어요…'},
{name:'우리 아기 돌반지',who:'dad',kind:'dol',shape:'circle',metal:'gold24',size:2,time:88,
 gems:[g('round','red',25,4,{a:0,lift:20})],
 say:'순금은 물러서 살살 쳐야 한대요. 아기 손은 2호예요.',ok:'돌잡이에서 이 반지를 잡겠는데요?',bad:'아기가 울 것 같아요…'},
{name:'엄마 생신 펜던트',who:'daughter',kind:'pendant',shape:'drop',metal:'gold14',size:24,time:90,
 gems:[g('pear','green',34,3,{x:0,y:20})],
 say:'엄마가 초록색을 좋아하세요. 물방울 모양으로요.',ok:'엄마 우시겠다. 저도 울겠다.',bad:'이건 제가 걸어야겠네요…'},
{name:'결혼 10주년 커플링',who:'husband',kind:'ring',shape:'circle',metal:'rose',size:15,time:90,
 gems:[g('round','white',21,4,{a:-15,lift:17}),g('round','pink',21,4,{a:15,lift:17})],
 say:'아내 몰래 하는 겁니다. 문자로 연락 주지 마세요.',ok:'이제 설거지 면제입니까?',bad:'들키는 것보다 더 큰일입니다…'},
{name:'쌍둥이 돌반지',who:'mom',kind:'dol',shape:'circle',metal:'gold24',size:3,time:100,
 gems:[g('heart','pink',25,3,{a:0,lift:21}),g('round','sky',12,2,{a:-37,lift:5}),g('round','yellow',12,2,{a:37,lift:5})],
 say:'둘이 똑같아야 해요. 다르면 전쟁이에요.',ok:'우리 집에 평화가 왔어요!',bad:'전쟁입니다…'},
{name:'단짝 하트 펜던트',who:'girl',kind:'pendant',shape:'heart',metal:'silver',size:22,time:100,
 gems:[g('heart','red',29,3,{x:0,y:10}),g('round','white',12,2,{x:-46,y:-34}),g('round','white',12,2,{x:46,y:-34})],
 say:'전학 가는 단짝 거예요. 용돈 석 달 모았어요.',ok:'평생 우정 확정이에요!',bad:'우정에 금이 갔어요…'},
{name:'프러포즈 반지',who:'groom',kind:'ring',shape:'circle',metal:'plat',size:11,time:105,
 gems:[g('round','white',33,6,{a:0,lift:31}),g('round','blue',12,2,{a:-39,lift:5}),g('round','blue',12,2,{a:39,lift:5})],
 say:'오늘 저녁이에요. 저녁 여섯 시요. 손이 떨려요.',ok:'됐다! 이제 무릎만 꿇으면 돼요!',bad:'무릎만 꿇고 와야겠어요…'},
{name:'할머니 금가락지',who:'granny',kind:'band',shape:'circle',metal:'gold18',size:16,time:105,
 gems:[g('emerald','green',28,4,{a:0,lift:22}),g('marquise','yellow',16,2,{a:-42,lift:5}),g('marquise','yellow',16,2,{a:42,lift:5})],
 say:'영감이 준 가락지여. 손마디가 굵어졌으니 늘려 줘.',ok:'영감, 나 새색시 같수?',bad:'영감이 꿈에 나오겠구먼…'},
{name:'꽃집 간판 펜던트',who:'florist',kind:'pendant',shape:'flower',metal:'gold18',size:28,time:115,
 gems:[g('round','yellow',22,6,{x:0,y:0}),g('round','pink',13,2,{x:0,y:-54}),g('round','purple',13,2,{x:51,y:-17}),g('round','red',13,2,{x:-51,y:-17}),g('round','sky',13,2,{x:32,y:44}),g('round','white',13,2,{x:-32,y:44})],
 say:'시들지 않는 꽃 하나 주세요. 꽃집 주인이 할 말은 아니지만요.',ok:'우리 가게 꽃보다 예쁘면 곤란한데!',bad:'벌써 시들었네요…'},
{name:'시장 60주년 왕관 반지',who:'chief',kind:'crown',shape:'circle',metal:'gold18',size:18,time:120,
 gems:[g('oval','red',32,6,{a:0,lift:32}),g('round','white',14,2,{a:-36,lift:8}),g('round','white',14,2,{a:36,lift:8}),g('emerald','blue',14,2,{a:-61,lift:7}),g('emerald','blue',14,2,{a:61,lift:7})],
 say:'우리 시장 60년을 반지 하나에 담아 주시오.',ok:'이건 시장 입구에 걸어야겠소!',bad:'60년이 6개월로 보이는데…'}
];
const LAST=STAGES.length-1;

const STEPS=[
 {n:'성형',t:'모양 늘리기',tip:'빈 곳을 꾹 눌렀다가, 예상 선이 점선에 닿을 때 떼세요.',key:'← → 자리 고르기 · Space 꾹 누르고 떼기 · ↓ 조이기 · Enter 확정'},
 {n:'세팅',t:'보석 물리기',tip:'의뢰서에 적힌 보석을 자리에 끌어다 놓으세요.',tip2:'발을 꾹 눌러 초록 칸에서 떼세요. 마주 보는 발부터!',key:'← → 고르기 · Enter 놓기',key2:'← → 발 고르기 · Space 꾹 누르고 떼기'},
 {n:'세척',t:'초음파 세척',tip:'끌어서 때 묻은 곳을 거품에 대세요. 벽에 부딪히면 흠집이 나요.',key:'방향키로 옮기기 · Enter 꺼내기'},
 {n:'광택',t:'거울 광택',tip:'금속만 둥글게 문지르세요. 한 곳만 문지르면 타요.',key:'← → 돌며 문지르기 · Enter 완성'}
];

const TOOLS=[
 {n:'수제 망치',d:'망치 힘이 천천히 차올라요'},
 {n:'머리 돋보기',d:'초록 칸이 넓어져요'},
 {n:'초음파 발진기',d:'때가 빨리 떨어져요'},
 {n:'양털 버프',d:'덜 뜨거워져요'}
];
const PRICES=[15000,40000,90000];

const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, TAU=Math.PI*2;
const won=n=>Math.round(n).toLocaleString('ko-KR')+'원';
const starsOf=s=>s>=92?3:s>=80?2:s>=60?1:0;

/* d: 0(1단계)부터 9(10단계), 무한 의뢰는 14까지 */
function tune(d,lv=[0,0,0,0]){
  return {
    ham:(.72+.05*d)*(1-.12*lv[0]), tol:.034-.0015*Math.min(d,11), from:.17+.006*d, rough:.025+.004*d,
    zone:(.21-.0095*Math.min(d,12))*(1+.14*lv[1]), press:.5+.045*d,
    jet:50-1.6*Math.min(d,12), drift:.45+.07*d, wash:.9*(1+.2*lv[2]), spots:Math.round(7+.8*d),
    heat:(.0036+.00025*d)*(1-.14*lv[3])
  };
}

const pick=a=>a[Math.random()*a.length|0], shuffle=a=>{a=a.slice();for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
/* 무한 의뢰: 앞 단계 디자인을 뼈대로 금속, 호수, 보석 색을 새로 뽑는다 */
function randomOrder(k){
  const base=STAGES[Math.floor(Math.random()*Math.min(STAGES.length,3+k))], cs=Object.keys(COLORS), pend=base.kind==='pendant';
  const metal=base.kind==='dol'?'gold24':pick(Object.keys(METALS).filter(m=>m!=='gold24'));
  const size=base.kind==='dol'?1+(Math.random()*4|0):pend?20+(Math.random()*10|0):8+(Math.random()*12|0);
  const main=pick(cs), side=pick(cs.filter(c=>c!==main));
  const noun={ring:'반지',dol:'돌반지',pendant:'펜던트',band:'금가락지',crown:'왕관 반지'}[base.kind];
  return {...base,name:`${COLORS[main].n} ${noun==='금가락지'?'가락지':noun}`,metal,size,who:pick(Object.keys(PEOPLE).filter(p=>p!=='master')),
    gems:base.gems.map((x,i)=>({...x,color:i?side:main})),time:Math.max(55,base.time-3*k),
    say:pick(['소문 듣고 왔어요. 여기가 그렇게 꼼꼼하다면서요?','옆 동네에서 버스 두 번 갈아타고 왔어요.','급한 건 아닌데 빨리 되면 좋겠어요.','사진이랑 똑같이는 말고, 더 예쁘게요.','지난번 그 집은 돌이 사흘 만에 빠졌어요.']),
    ok:pick(['또 올게요. 친구 데리고요!','어머, 이 집 잘하네!','버스비가 안 아깝네요.']),bad:pick(['음… 생각 좀 해 볼게요.','사흘은 가겠죠…?'])};
}
