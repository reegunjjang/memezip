'use strict';
const $=s=>document.querySelector(s),app=$('#app'),dlg=$('#dialog'),street=$('#street')
const names=['멸치볶음','진미채','잡채','김치','장조림'],cost=[12,16,10,8,22]
const levels=['첫 손님','아침 장터','점심 대목','입소문','단체 주문','비 오는 날','저녁 찬거리','장날 특수','골목 잔치','시장 큰손']
const guests=['','단골 할머니','등산객','동네 언니','안경 아저씨','자취생']
const greetings=['','오늘도 맛있지?','산에 가져갈 거예요.','저녁 준비 좀 하려고요.','지난번에 잘 먹었어요.','딱 한 끼만 먹게요!']
const asks=['조금만 더 줘~','한 젓가락만 더!','오늘은 덤 좀 되죠?','단골인데 더 안 돼요?','딱 한 입만 더요!']
const cash=n=>n.toLocaleString('ko-KR')+'원',sign=n=>n>0?'+'+n:String(n)
const key='banchan-stall-v1'
let save={stars:Array(10).fill(0),mute:false,best:0},volatile=false
try{const s=JSON.parse(localStorage.getItem(key));if(s?.stars?.length===10)save=s}catch{volatile=true}
let screen='home',g,ac,noticeTimer,hold,holdTimer,lastResult
function persist(){
 try{localStorage.setItem(key,JSON.stringify(save))}catch{volatile=true}
}
function beep(type='tap'){
 if(save.mute)return
 try{
 ac??=new AudioContext()
 if(ac.state==='suspended')ac.resume().catch(()=>{})
 let notes={tap:[470],scoop:[620],exact:[1110,1480],sale:[1380,1970],error:[250,160]}[type]
 notes.forEach((hz,i)=>{
 const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+.09*i
 o.type=type==='sale'?'sine':'square';o.frequency.value=hz
 v.gain.setValueAtTime(.038,t);v.gain.exponentialRampToValueAtTime(.0001,t+(type==='sale'?.26:.075))
 o.connect(v);v.connect(ac.destination);o.start(t);o.stop(t+.28)
 })
 }catch{}
}
function notice(msg){clearTimeout(noticeTimer);$('#toast').textContent=msg;$('#toast').hidden=false;noticeTimer=setTimeout(()=>$('#toast').hidden=true,1500)}
function draw(){
 const W=document.documentElement.clientWidth,H=innerHeight,u=Math.min(W/232,H/332,3.8)
 document.documentElement.style.setProperty('--u',u+'px')
 document.documentElement.style.setProperty('--breath',Math.max(0,Math.min(19*u,(H-u*332)*.21))+'px')
 Art.scene(street,Math.round(W/u),Math.round(H/u),screen==='home')
}
addEventListener('resize',draw)
document.fonts.load('16px Pixel').then(draw,draw)
function show(page,html){
 stopHold();$('#toast').hidden=true
 const redraw=screen!==page;screen=page;app.innerHTML=html
 if(redraw||screen==='home')draw()
 window.scrollTo(0,0)
}
function soundIcon(){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path fill="currentColor" d="M3 9h4l5-5v16l-5-5H3z"/><path d="'+(save.mute?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 4q8 8 0 16')+'"/></svg>'}
function tools(home=false){return '<div class="tools '+(home?'homeTools':'')+'"><button data-act="sound" aria-label="음소거" aria-pressed="'+save.mute+'">'+soundIcon()+'</button><button data-act="help" aria-label="장사 방법">?</button>'+(home?'':'<button data-act="menu" aria-label="장사 메뉴">≡</button>')+'</div>'}
function btn(act,label,cls=''){return '<button class="'+cls+'" data-act="'+act+'">'+label+'</button>'}
const unlocked=()=>{let n=save.stars.indexOf(0);return n<0?10:n+1}
const starText=n=>'★'.repeat(n)+'☆'.repeat(3-n)
function home(){
 const label=save.run?'이어 하기 · '+(save.run.endless?'무한 '+save.run.day+'일':save.run.stage+'단계'):unlocked()===1?'장사 시작':save.stars[9]?'다시 장사하기':unlocked()+'단계 시작'
 show('home',tools(true)+'<section class="home"><h1 aria-label="전통시장 반찬가게 덤 눈치싸움 타이쿤"><span class="ribbon">전통시장</span><span class="big">반찬가게</span><span class="big second">덤 눈치싸움</span><span class="tag">타이쿤</span></h1><div class="homeMenu">'+btn('start','▶ '+label,'sun')+btn('map','단계 선택')+btn('endless','무한 장사','green')+'</div></section>')
 if(volatile)notice('브라우저 저장 불가 · 이 창에서만 유지돼요')
}
function map(){
 show('map','<section class="sheet panel"><h2>시장 도장판</h2><p>★ '+save.stars.reduce((a,b)=>a+b,0)+' / 30 · 한 별부터 다음 단계 열림</p><div class="map">'+levels.map((l,i)=>'<button data-act="level'+(i+1)+'" '+(i>=unlocked()?'disabled':i===unlocked()-1?'class="next"':'')+'>'+(i+1)+'. '+l+'<small>'+(i>=unlocked()?'잠김':starText(save.stars[i]))+'</small></button>').join('')+'</div>'+(save.award?btn('award','시장 큰손 상장 보기','green action'):'')+btn('home','가게 앞으로','action')+'</section>')
}
function modal(title,body,buttons){
 stopHold()
 dlg.innerHTML='<h2 id="dialogTitle">'+title+'</h2>'+body+buttons
 dlg.showModal()
}
function help(){
 modal('반찬가게 장사법','<p>① 주문받은 반찬을 누르면 25g씩 담겨요. 길게 누르면 연속으로 담아요. 저울 아래 ± 버튼으로 맞추세요.</p><p>② 정량이면 순익 200원과 만족 2점 추가! 연속 정량은 최대 150원을 더 받아요. 오차 1g당 40원과 만족 1점이 깎여요.</p><p>③ 주문에 맞춰 덤을 정해요. 반찬마다 원가가 달라요. 흥정할 때 남은 주문표에서 덤 예산을 확인하세요. 마감 때 순익과 만족 목표를 모두 넘기거나 맞추세요.</p><p>★ 두 목표 달성<br>★★ 정량 75% 이상까지 달성<br>★★★ 전부 정량에 만족 목표 +3점 이상</p><p>키보드 · 1~5 반찬 / ← → 1g / ↓ ↑ 5g / Enter 포장·진행 / 1~3 덤 선택</p>',btn('close','알겠어요','action sun'))
}
function create(stage,endless=false,day=1,total=0){
 const tier=endless?Math.min(10,day+2):stage,count=endless?5:Math.min(6,3+Math.floor((stage-1)/3))
 let seed=endless?Math.floor(Math.random()*100000)+1:stage*883
 const rand=n=>((seed=seed*16807%2147483647)%n)
 let orders=[],max=0,full=0
 for(let i=0;i<count;i++){
 let id=(i*3+tier-1+Math.floor(i/5))%5
 if(endless)id=(i*3+day)%5
 const target=75+25*rand(3+Math.floor(tier/2))+(tier>1?5*rand(5):0)+(tier>3?rand(5):0)
 const guest=(tier+i*2-1)%5+1,ask=10*(1+rand(Math.min(4,tier+1)))
 const base=1050+id*110+target*4,unit=cost[id]+(tier>=6?2:0)
 const hard=(i+tier)%3===0
 const moods=hard?[-12,-2,12]:[-6,3,8]
 orders.push({id,guest,target,ask,unit,base,moods})
 max+=base+200+Math.min(150,i*50);full+=unit*ask
 }
 // Price the daily target against the cheapest valid mix of gifts.
 const loveGoal=55+Math.round(count*(1+tier*.42))
 let best=Infinity
 function budget(i,love,spent){
 if(i===count){if(love>=loveGoal+3)best=Math.min(best,spent);return}
 const o=orders[i]
 o.moods.forEach((m,j)=>budget(i+1,Math.min(100,love+2+m),spent+o.ask*o.unit*j/2))
 }
 budget(0,55,0)
 const allowance=best+Math.round((full-best)*(.84-.075*tier))+Math.max(0,3-tier)*240
 g={stage,endless,day,total,orders,love:55,loveGoal,goal:max-allowance,profit:0,exact:0,combo:0,i:0,grams:0,phase:'weigh'}
 save.run=g;persist();play()
}
function newRun(stage,endless=false){
 if(save.run){modal('새 장사를 시작할까요?','<p>진행 중인 장사 한 판이 새 판으로 바뀌어요. 모은 별과 최고 기록은 유지돼요.</p><div class="row">'+btn('close','돌아가기')+btn('confirm'+stage+(endless?'E':''),'새로 시작','sun')+'</div>','');return}
 create(stage,endless)
}
function current(){return g.orders[g.i]}
function stageLabel(){return g.endless?'무한 '+g.day+'일차':g.stage+'단계 · '+levels[g.stage-1]}
function stats(){return '<div class="stats panel"><div><small>손님</small><strong>'+(g.i+1)+' / '+g.orders.length+'</strong></div><div><small>순익 목표 '+cash(g.goal)+'</small><strong class="'+(g.profit>=g.goal?'good':'')+'">'+cash(g.profit)+'</strong></div><div><small>만족 목표 '+g.loveGoal+'점</small><strong class="'+(g.love>=g.loveGoal?'good':'')+'">♥ '+g.love+'점</strong></div></div>'}
function estimate(j){
 const o=current(),d=Math.abs(o.target-g.grams),gift=j*o.ask/2
 const extra=d? -40*d : 200+Math.min(150,g.combo*50)
 const profit=o.base+extra-o.unit*gift
 const love=Math.min(100,Math.max(0,g.love+(d?-d:2)+o.moods[j]))
 return {profit,love,gift,extra,d}
}
function spare(){
 // Forecast the upper limit with no more giveaways and exact future weights.
 let n=g.profit+estimate(0).profit-g.goal
 let combo=g.grams===current().target?g.combo+1:0
 for(const o of g.orders.slice(g.i+1)){n+=o.base+200+Math.min(combo*50,150);combo++}
 return n
}
function queue(){
 const rows=g.orders.slice(g.i).map((o,k)=>'<div><span>'+(k?g.i+k+1+'번':'지금')+' '+names[o.id]+'</span><span>'+o.ask+'g · '+cash(o.ask*o.unit)+' · ♥+'+o.moods[2]+'</span></div>').join('')
 modal('남은 주문표','<p>요청한 덤을 전부 줄 때 드는 원가와 덤으로 오르는 만족도예요. 정량 보너스는 별도예요.</p><div class="ledger queue">'+rows+'</div><p>앞으로 모두 정량을 맞추면 '+(spare()>=0?'덤에 최대 '+cash(spare())+'까지 쓸 수 있어요.':'덤을 아껴도 순익이 '+cash(-spare())+' 부족해요.')+'</p>',btn('close','흥정하러 가기','sun action'))
}
function play(){
 const o=current(),weigh=g.phase==='weigh',deal=g.phase==='deal'
 let msg,work,keys,mood=0
 if(weigh){
 msg='<small>'+guests[o.guest]+' · '+(g.combo?g.combo+'연속 정량':greetings[o.guest])+'</small><p><strong>'+names[o.id]+' '+o.target+'g</strong> 주세요!</p>'
 work='<div class="tip" id="hint">주문한 반찬을 꾹 눌러 담아요 · 한 번에 25g</div><div class="trays">'+names.map((n,i)=>'<button data-food="'+i+'"><canvas width="50" height="35"></canvas>'+n+'</button>').join('')+'</div><div class="device"><div class="plate"><canvas width="64" height="32"></canvas></div><div class="lcd"><b id="grams"></b> g<small id="diff"></small></div></div><div class="row adjust">'+[-5,-1,1,5].map(n=>'<button data-step="'+n+'">'+sign(n)+'g</button>').join('')+'</div>'+btn('pack','포장하기','sun action')
 keys='1~5 반찬　← → 1g　↓ ↑ 5g　Enter 포장'
 }else if(deal){
 const v=estimate(0)
 msg='<small>'+guests[o.guest]+' · '+(o.moods[0]===-12?'덤에 진심':'살짝 기대 중')+'</small><p>'+asks[o.guest-1]+'<br><strong>'+o.ask+'g</strong>만 더 주면 안 돼요?</p>'
 work='<h3>'+names[o.id]+' '+g.grams+'g · '+(v.d?'오차 '+v.d+'g':'정량 성공!')+'</h3><div class="tip">덤 1g당 '+o.unit+'원 · 이번 순익과 만족 변화</div><div class="choices">'+['정량만','조금 더','통 크게'].map((s,j)=>{
 const a=estimate(j),delta=a.love-g.love
 return btn('sell'+j,'<span>'+(j?s+' +'+a.gift+'g':'덤 없이')+'</span><small>'+sign(a.profit).replace(/\d+/,m=>Number(m).toLocaleString('ko-KR'))+'원 <em class="'+(delta<0?'bad':'good')+'">♥ '+sign(delta)+'</em></small>')
 }).join('')+'</div>'+btn('queue','남은 주문표 · '+(spare()>=0?'덤 예산 '+cash(spare()):'순익 부족 '+cash(-spare())),'plan')
 keys='1 덤 없이　2 조금 더　3 통 크게'
 }else{
 const a=g.last;mood=Math.sign(a.delta)
 msg='<small>'+guests[o.guest]+' · 계산 완료</small><p>'+(mood<0?'아이고, 야박해라…':a.gift===o.ask?'이 집 인심 봐! 또 올게요.':'잘 먹을게요~')+'</p>'
 work='<h3>'+(a.d?'오차 '+a.d+'g':'정량 '+g.combo+'연속!')+' · '+names[o.id]+'</h3><div class="ledger"><div>기본 순익<span>'+cash(o.base)+'</span></div><div>저울 '+(a.d?'오차':'보너스')+'<span>'+cash(a.extra)+'</span></div><div>덤 '+a.gift+'g<span>'+cash(-a.gift*o.unit)+'</span></div><div class="good">이번 순익 '+cash(a.profit)+'<span class="'+(mood<0?'bad':'')+'">♥ '+sign(a.delta)+'</span></div></div>'+btn('next',g.i+1===g.orders.length?'장사 마감':'다음 손님 ▶','action sun')
 keys='Enter 계속'
 }
 show('play','<section class="play"><div class="head"><div class="stage">'+stageLabel()+'</div>'+tools()+'</div>'+stats()+'<div class="customer"><canvas width="76" height="90"></canvas><div class="talk">'+msg+'</div></div><div class="work panel">'+work+'</div><div class="keys">'+keys+'</div></section>')
 Art.paint($('.customer canvas'),'person',o.guest,mood)
 if(weigh){
 document.querySelectorAll('.trays canvas').forEach((t,i)=>Art.paint(t,'tray',i))
 weighUI()
 }
}
function weighUI(){
 const o=current(),diff=o.target-g.grams
 $('#grams').textContent=g.grams
 $('#diff').textContent=diff>0?diff+'g 부족':diff<0?-diff+'g 초과':'정량 딱 맞음!'
 $('.lcd').classList.toggle('exact',diff===0)
 const dish=$('[data-food="'+o.id+'"]')
 dish.classList.toggle('selected',g.grams>0)
 const bowl=$('.plate canvas')
 Art.paint(bowl,'bowl',g.grams?o.id:-1)
 bowl.style.transform='scale('+Math.min(1,.38+g.grams/o.target*.62)+')'
 $('#hint').textContent=!g.grams?'주문한 반찬을 꾹 눌러 담아요 · 한 번에 25g':Math.abs(diff)>25?'반찬을 더 담거나 아래 버튼으로 조절하세요':diff?'± 버튼으로 1g까지 맞춰 보세요':'정량 보너스 +'+(200+Math.min(150,g.combo*50))+'원 · 만족 +2'
 const b=$('[data-act="pack"]')
 b.disabled=Math.abs(diff)>10
 b.textContent=diff===0?'딱 맞게 포장하기':b.disabled?'오차 10g 이내로 담기':'그대로 포장 · '+(Math.abs(diff)*40)+'원 차감'
}
function adjust(n){
 const o=current(),prev=g.grams
 g.grams=Math.max(0,Math.min(o.target+75,g.grams+n))
 if(prev===g.grams){stopHold();return}
 weighUI();persist()
 const hit=g.grams===o.target
 beep(hit?'exact':'scoop')
 if(hit){
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('.lcd').animate([{boxShadow:'0 0 0 4px #ffcb32'},{boxShadow:'0 0 0 0 transparent'}],320)
 if(Math.abs(n)===1)stopHold()
 }
}
function stopHold(){
 clearTimeout(holdTimer);hold?.button?.classList.remove('pressed');hold=null
}
function startHold(button,key){
 if(hold||g?.phase!=='weigh'||screen!=='play')return
 let n=Number(button.dataset.step)
 if(button.dataset.food!=null){
 if(+button.dataset.food!==current().id){beep('error');notice('주문은 '+names[current().id]+'이에요!');return}
 n=25
 }
 hold={button,key};button.classList.add('pressed')
 function tick(delay){adjust(n);if(hold)holdTimer=setTimeout(()=>tick(Math.abs(n)===25?155:90),delay)}
 tick(340)
}
function pack(){
 if(g.phase!=='weigh'||Math.abs(g.grams-current().target)>10)return
 g.phase='deal';persist();play()
}
function sell(j){
 if(g.phase!=='deal')return
 const a=estimate(j);a.delta=a.love-g.love
 g.love=a.love;g.profit+=a.profit;g.last=a
 if(a.d)g.combo=0
 else {g.combo++;g.exact++}
 g.phase='receipt';persist();beep('sale');play()
}
function next(){
 if(g.phase!=='receipt')return
 if(g.i===g.orders.length-1){finish();return}
 g.i++;g.grams=0;g.phase='weigh';persist();play()
}
function finish(){
 const ok=g.love>=g.loveGoal&&g.profit>=g.goal
 const stars=!ok?0:g.exact===g.orders.length&&g.love>=g.loveGoal+3?3:g.exact>=.75*g.orders.length?2:1
 const total=g.total+g.profit
 if(ok&&!g.endless)save.stars[g.stage-1]=Math.max(save.stars[g.stage-1],stars)
 if(ok&&g.endless)save.best=Math.max(save.best,total)
 if(ok)save.award={label:stageLabel(),profit:total,love:g.love,stars,exact:g.exact,count:g.orders.length,date:new Date().toLocaleDateString('ko-KR')}
 lastResult={ok,stars,total}
 save.run=ok&&g.endless?{...g,phase:'closed'}:null
 persist();result()
}
function result(){
 const {ok,stars,total}=lastResult
 const final=!g.endless&&g.stage===10
 const verdict=ok?(final?'시장 큰손 등극!':'오늘 장사 성공!'):'목표 미달!'
 const detail=g.profit<g.goal?'순익이 '+cash(g.goal-g.profit)+' 부족해요. 비싼 반찬은 덤을 아껴 보세요.':g.love<g.loveGoal?'만족이 '+(g.loveGoal-g.love)+'점 부족해요. 덤에 진심인 손님을 챙겨 보세요.':stars===3?'저울도 인심도 만점이에요!':'전부 정량에 만족 '+(g.loveGoal+3)+'점이면 별 셋!'
 show('result','<section class="sheet panel"><small>'+stageLabel()+'</small><h2>'+verdict+'</h2><div class="stars">'+starText(stars)+'</div><div class="ledger"><div>오늘 순익<span class="'+(g.profit>=g.goal?'good':'bad')+'">'+cash(g.profit)+' / '+cash(g.goal)+'</span></div><div>단골 만족<span class="'+(g.love>=g.loveGoal?'good':'bad')+'">'+g.love+' / '+g.loveGoal+'점</span></div><div>정량 성공<span>'+g.exact+' / '+g.orders.length+'명</span></div></div>'+(g.endless?'<p>누적 '+cash(ok?total:g.total)+' · 최고 '+cash(save.best)+'</p>':'')+'<p>'+detail+'</p>'+(ok?btn('advance',g.endless?'다음 영업일 ▶':final?'무한 장사 시작':'다음 단계 ▶','sun action')+btn('award','시장 큰손 상장 저장','green action'):'')+'<div class="row">'+btn('retry','즉시 재도전',ok?'':'sun')+btn('home','가게 앞으로')+'</div></section>')
}
function award(){
 const a=save.award;if(!a)return
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;canvas.id='preview'
 const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false
 function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 function label(s,y,size,col='#38202a'){ctx.fillStyle=col;ctx.textAlign='center';ctx.font=size+'px Pixel,sans-serif';ctx.fillText(s,540,y)}
 rect(0,0,1080,1350,'#0b6850');rect(24,24,1032,1302,'#ffc147');rect(34,34,1012,1282,'#51272a');rect(44,44,992,1262,'#fff2c9')
 for(let i=0;i<16;i++)rect(60+i*60,60,60,56,i%2?'#ffdda2':'#ed4934')
 label('전통시장 반찬가게',205,48,'#096651')
 label('시장 큰손 상장',345,110,'#b32d20')
 label(starText(a.stars),460,86,'#b9620d')
 const p=document.createElement('canvas');p.width=90;p.height=90;Art.paint(p,'person',0,1)
 ctx.drawImage(p,315,490,450,450)
 for(let i=0;i<5;i++){p.width=50;p.height=34;Art.paint(p,'tray',i);ctx.drawImage(p,90+i*180,800,180,123)}
 label(a.label+' 성공',1000,52)
 label('순익 '+cash(a.profit)+'   ♥ '+a.love+'점',1090,53,'#096651')
 label('정량 '+a.exact+' / '+a.count+'명    '+a.date,1170,39)
 label('덤 눈치싸움 타이쿤',1260,42,'#a53626')
 modal('시장 큰손 상장','<div id="paper"></div>','<div class="row">'+btn('close','돌아가기')+btn('download','PNG 저장','sun')+'</div>')
 $('#paper').append(canvas)
}
function resume(){
 g=save.run
 if(g.phase==='closed'){finish();return}
 play()
}
function action(a){
 if(a==='sound'){save.mute=!save.mute;persist();const s=$('[data-act="sound"]');s.innerHTML=soundIcon();s.setAttribute('aria-pressed',save.mute);beep();return}
 if(!a.startsWith('sell'))beep()
 if(a==='download'){
 $('#preview').toBlob(blob=>{
 if(!blob)return
 const link=document.createElement('a')
 link.download='시장-큰손-상장.png';link.href=URL.createObjectURL(blob)
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 },'image/png')
 return
 }
 if(dlg.open)dlg.close()
 if(a==='home')home()
 if(a==='map')map()
 if(a==='help')help()
 if(a==='queue')queue()
 if(a==='start')save.run?resume():create(unlocked())
 if(a==='menu')modal(stageLabel(),'<p>'+(g.endless?'목표 달성 시 다음 날로 이어져요. 누적 순익 '+cash(g.total)+' · 최고 '+cash(save.best):'현재 장사를 이어 하거나 처음부터 다시 도전할 수 있어요.')+'</p>',btn('close','계속 장사하기','sun action')+'<div class="row">'+btn('retry','즉시 재도전')+btn('home','가게 앞으로')+'</div>')
 if(a==='endless'){
 if(save.run?.endless)resume()
 else modal('무한 장사','<p>하루 다섯 손님씩, 순익과 만족 목표를 지키는 한 장사는 계속돼요. 하루라도 목표에 못 미치면 영업 종료!</p><p>최고 누적 순익 '+cash(save.best)+'</p>','<div class="row">'+btn('close','돌아가기')+btn('infinite','영업 시작','sun')+'</div>')
 }
 if(a==='infinite')newRun(1,true)
 if(a.startsWith('level'))newRun(+a.slice(5))
 if(a.startsWith('confirm'))create(parseInt(a.slice(7)),a.endsWith('E'))
 if(a==='pack')pack()
 if(a.startsWith('sell'))sell(+a.slice(4))
 if(a==='next')next()
 if(a==='retry')create(g.stage,g.endless,g.day,g.total)
 if(a==='advance'){
 if(g.endless)create(1,true,g.day+1,lastResult.total)
 else if(g.stage===10)create(1,true)
 else create(g.stage+1)
 }
 if(a==='award')award()
}
const dose='button[data-food],button[data-step]'
document.addEventListener('pointerdown',e=>{
 const b=e.target.closest(dose)
 if(!b||e.button!==0||!e.isPrimary||dlg.open)return
 b.setPointerCapture(e.pointerId);startHold(b,e.pointerId)
})
for(const evt of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(evt,e=>{if(hold?.key===e.pointerId)stopHold()})
addEventListener('blur',stopHold)
document.addEventListener('visibilitychange',stopHold)
document.addEventListener('contextmenu',e=>{if(e.target.closest(dose))e.preventDefault()})
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||b.disabled)return
 if(b.matches(dose)&&!e.pointerType&&e.detail===0){startHold(b,'click');stopHold()}
 if(b.dataset.act)action(b.dataset.act)
})
document.addEventListener('keydown',e=>{
 if(dlg.open||e.ctrlKey||e.metaKey||e.altKey)return
 const k=e.key
 if(k==='Escape'&&!e.repeat){if(screen==='play')action('menu');else home();return}
 if(k==='Enter'&&e.repeat){e.preventDefault();return}
 if(screen==='home'&&k==='Enter'&&document.activeElement===document.body){e.preventDefault();action('start');return}
 if(screen!=='play')return
 if(g.phase==='weigh'){
 const n={ArrowRight:1,ArrowLeft:-1,ArrowUp:5,ArrowDown:-5}[k]
 const b=n?$('[data-step="'+n+'"]'):/^[1-5]$/.test(k)?$('[data-food="'+(+k-1)+'"]'):null
 if(b){e.preventDefault();if(!e.repeat)startHold(b,k);return}
 }
 if(e.repeat)return
 if(g.phase==='deal'&&/^[123]$/.test(k))action('sell'+(+k-1))
 if(k==='Enter'&&g.phase!=='deal'&&!document.activeElement.matches('button:focus-visible:not([data-step]):not([data-food])')){
 e.preventDefault();action(g.phase==='weigh'?'pack':'next')
 }
})
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 setInterval(()=>{
 if(document.hidden||screen!=='home'||dlg.open)return
 Art.scene(street,street.width,street.height,true,true)
 setTimeout(()=>{if(screen==='home')draw()},135)
 },4100)
}
document.addEventListener('keyup',e=>{if(e.key===hold?.key)stopHold()})
home()
