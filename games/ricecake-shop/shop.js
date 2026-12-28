'use strict';
const $=id=>document.getElementById(id);
const A=Art, ctx=$('scene').getContext('2d'),back=document.createElement('canvas');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const food=['인절미','꿀송편','팥시루떡'], toppings=['콩가루','꿀','팥'];
const levels=[ // orders, seconds, hits, box size, taps
 [2,40,2,1,3],[3,42,2,1,3],[3,38,2,2,4],[4,44,3,2,4],[4,39,3,2,4],
 [5,48,3,3,4],[5,45,3,3,5],[6,50,4,3,5],[6,45,4,3,5],[7,49,4,3,6]
];
const upgrades=[['대나무 찜기','찌기 성공 구간 +4%p'],['참나무 떡메','떡메 성공 구간 +4%p'],['포장 끈','포장 횟수 1회 감소']];
const key='rice.shop.v1';
let save={stars:Array(10).fill(0),coins:0,up:[0,0,0],best:0,muted:false},stored=true;
try{const obj=JSON.parse(localStorage.getItem(key));if(obj?.stars?.length===10&&obj?.up?.length===3)Object.assign(save,obj)}catch{stored=false}
function persist(){try{localStorage.setItem(key,JSON.stringify(save));stored=true}catch{stored=false} purse()}
function purse(){$('coins').textContent=save.coins.toLocaleString('ko-KR')}
function reached(){let n=save.stars.indexOf(0);return n<0?10:n}
let audio;
function sound(f=510,to=720,d=.08,type='sine'){
 if(save.muted)return;
 try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();
 const osc=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
 osc.type=type;osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(to,t+d);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.18,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 osc.connect(g).connect(audio.destination);osc.start();osc.stop(t+d+.01)}catch{}
}
function volume(){
 $('waves').setAttribute('d',save.muted?'M22 12L30 20M30 12L22 20':'M21 11Q25 16 21 21M25 7Q32 16 25 25');
 $('sound').setAttribute('aria-label',save.muted?'소리 켜기':'소리 끄기');
}
$('sound').onclick=()=>{save.muted=!save.muted;volume();persist();sound()};
let w,h,scale,mode='home',g=null,last=0,impact=-1000,drawTime=0,flashAnim;
function resize(){
 let W=innerWidth,H=innerHeight;scale=Math.min(devicePixelRatio||1,2,2400/W,2200/H);
 $('scene').width=back.width=Math.round(W*scale);$('scene').height=back.height=Math.round(H*scale);
 w=900*W/H;h=900;
 for(let context of [ctx,back.getContext('2d')])context.setTransform(back.height/900,0,0,back.height/900,back.width/2,0);
 A.use(back.getContext('2d'));A.world(w,h);draw();
}
function draw(){
 let t=reduce.matches?0:drawTime;
 ctx.save();ctx.resetTransform();ctx.drawImage(back,0,0);ctx.restore();A.use(ctx);
 let playing=mode!=='home',sz=Math.min(1,w/575),k=Math.min(1,w/435),u=Math.min(1,w/900),hit=reduce.matches?0:Math.max(0,1-Math.abs(drawTime-impact-86)/90);
 let actor=playing?Math.min(.92,sz):Math.min(.94,k);
 let base=playing?543:567;
 if(innerHeight<540&&playing){base=464;actor*=.72}
 if(innerHeight<405&&playing){actor*=.88}
 if(!playing){
 const ys=Math.min(.84,w/795,innerHeight/510);A.logo(0,211-108*ys,ys);
 }
 A.leaves(w,t);
 let side=Math.min(w*.387,307);
 A.steamer(-side,559,.58+.37*u,t);
 A.plate(side,557,.62+.4*u,2);
 if(w>1080){A.plate(-532,587,1.08,1);A.steamer(539,548,.94,t)}
 A.rabbit(0,base,actor,t,hit,t%4270>4100,playing&&g?.phase===3);
 if(playing&&g?.phase===0)A.steamer(0,base+32,actor*.94,t*1.4);
 A.plate(-side*1.05,642,.51+.47*u,0);A.plate(side*1.03,634,.54+.5*u,1);
 for(let i of [-1,1]){
 A.glint(i*actor*175,455+12*i,1+.2*Math.sin(t*.004+i),'#fffde0');
 A.glint(i*actor*195,421-19*i,.53,'#fffcba');
 if(w>740){A.flower(i*365,724,1.1);A.flower(i*390,746,.56,'#fff');A.glint(i*439,603,.85)}
 }
}
function plateIcon(el,type){el.width=160;el.height=116;A.use(el.getContext('2d'));A.cake(type,80,71,1.67)}
function ingredientIcon(el,type){
 el.width=180;el.height=120;A.use(el.getContext('2d'));A.place(90,60,1.1,()=>{
 if(type===1){
 A.box(-36,-25,72,69,19,'#ffc22e');A.box(-29,-40,58,18,5,'#bd7735');
 A.box(-34,-9,68,35,7,'#fff4bf');A.path('M0 -5Q-25 21 0 21Q25 21 0 -5','#f4a520','#a95414',2)
 }else{
 A.oval(0,-6,62,18,'#669f91');
 if(!type){A.path('M-54 -5Q-40 -11 -21 -27Q0 -44 24 -25L54 -4Z','#ffca5f');for(let i=0;i<10;i++)A.dot(i*17%52-26,-6-i*13%20,2,'#b66a27')}
 else for(let i=0;i<15;i++)A.oval((i*19%89)-43,-8-i*13%24,11,7,'#b84940','#602622',2,i*.6);
 A.path('M-63 -6Q0 13 63 -6Q54 44 0 44Q-54 44 -63 -6','#fffce1');
 A.line('M-52 10Q0 26 52 10','#378373',6)
 }
 })}
function home(){
 mode='home';g=null;$('modal').close();$('home').hidden=false;$('game').hidden=true;
 $('pause').hidden=true;$('info').hidden=$('upgrades').hidden=false;
 $('day').textContent=Math.min(10,reached()+1)+'일차';purse();volume();draw()
}
function modal(title,body,buttons){
 $('content').innerHTML='<h2>'+title+'</h2>'+body+buttons.map(group=>'<div class="row">'+group.map(([name,action,cls])=>'<button data-act="'+action+'" class="'+(cls||'')+'">'+name+'</button>').join('')+'</div>').join('');
 if(!$('modal').open)$('modal').showModal()
}
const backHome=[['가게로','home']];
function stages(){
 modal('명절 장사 열흘','<p>모은 별 '+save.stars.reduce((a,b)=>a+b,0)+' / 30 · 무한 영업 최고 '+save.best+'세트</p><div id="map">'+save.stars.map((s,i)=>'<button aria-label="'+(i+1)+'일차 '+(i>reached()?'잠김':'별 '+s+'개')+'" data-act="lv'+i+'" '+(i>reached()?'disabled':i===reached()?'class="primary"':'')+'>'+(i+1)+'<small>'+(i>reached()?'잠김':'★'.repeat(s)+'☆'.repeat(3-s))+'</small></button>').join('')+'</div><p>목표를 채우면 다음 날이 열려요.<br>실수 2번 이하면 별 두 개, 실수가 없고<br>시간이 20% 이상 남으면 별 세 개!</p>',[backHome])
}
function shop(){
 modal('가게 단장','<p>가진 돈 '+save.coins+'냥 · 모든 영업에 적용돼요.</p>'+upgrades.map(([name,perk],i)=>{
 let n=save.up[i],cost=(n+1)*80,full=n===(i===2?1:3);
 return '<div class="buy"><div><strong>'+name+' '+n+'단계</strong><small>'+perk+'</small></div><button data-act="buy'+i+'" '+(full||save.coins<cost?'disabled':'')+'>'+(full?'완료':cost+'냥')+'</button></div>'
 }).join(''),[backHome])
}
function help(){modal('떡집 영업 비법','<div class="how"><p><b>① 찌기</b>　찹쌀을 올리고 바늘이 초록 칸에 오면 꺼내요.</p><p><b>② 떡메</b>　바늘이 초록 칸을 지날 때마다 쿵! 빗나가면 1초가 줄어요.</p><p><b>③ 빚기</b>　주문을 왼쪽부터 읽고 떡마다 맞는 재료를 눌러요. 인절미는 콩가루, 꿀송편은 꿀, 팥시루떡은 팥!</p><p><b>④ 포장</b>　연달아 눌러 끈을 묶어요. 한 세트에 20냥, 무실수로 10냥, 빠른 포장으로 5냥을 더 벌어요.</p><p>버튼을 누르거나 스페이스바와 숫자 1·2·3을 쓰세요. Esc로 잠시 쉴 수 있어요.</p></div>',[[['알겠어요','home','primary']]])}
function infinite(){modal('무한 명절 영업','<p>최고 기록 '+save.best+'세트</p><p>20초로 시작해 한 세트마다 시간을 벌어요.<br>처음에는 7초, 주문이 늘수록 4초까지 줄어요.<br>시간이 다 될 때까지 몇 세트를 팔 수 있을까요?</p>',[[['도전 시작','lv-1','primary']],backHome])}
function start(i){
 $('modal').close();mode='play';$('game').hidden=false;$('home').hidden=true;
 $('pause').hidden=false;$('info').hidden=$('upgrades').hidden=true;
 const [target,limit]=levels[i]||[Infinity,20];
 g={i,target,limit,time:limit,total:0,miss:0,earned:0,elapsed:0,phase:0,ready:false,combo:0,perfect:0};
 $('level').textContent=i<0?'무한 영업':(i+1)+'일차';
 $('feedback').textContent='';newOrder();last=performance.now();updateHUD();draw();sound()
}
function newOrder(){
 const d=g.i<0?Math.min(9,2+Math.floor(g.total/2)):g.i;
 const [, ,hits,length,taps]=levels[d];
 g.d=d;g.hits=hits;g.taps=taps-save.up[2];g.good=0;g.chosen=0;g.packed=0;g.clean=true;
 g.order=Array.from({length},(_,j)=>d<2?(g.total+d)%3:Math.floor(Math.random()*3));
 if(length>1&&g.order.every(n=>n===g.order[0]))g.order[1]=(g.order[0]+1)%3;
 $('orderLabel').textContent='주문서  ·  '+(g.total+1)+'번 선물세트';
 $('items').replaceChildren(...g.order.map(n=>{let item=document.createElement('div');item.className='item';item.innerHTML='<canvas></canvas>'+food[n]+'<small>'+toppings[n]+'</small>';plateIcon(item.firstChild,n);return item}));
 phase(0)
}
function phase(n){
 g.phase=n;g.begin=g.elapsed;g.ready=n!==0;g.latched=false;g.hitBeat=-1;
 g.span=n===0?1.26-difficulty()*.022:.88-difficulty()*.033;
 g.width=(n===0?.37:.4)-difficulty()*.017+save.up[n]*.04;
 g.center=n===0?.68:.5;
 if(n>=2)g.width=1;
 controls()
}
function difficulty(){return g.d}
function controls(){
 const n=g.phase;
 [...document.querySelectorAll('.phases span')].forEach((e,i)=>e.className=i===n?'current':'');
 [...$('items').children].forEach((item,i)=>item.className='item'+(i<g.chosen?' finished':n===2&&i===g.chosen?' next':''));
 $('ingredients').hidden=n!==2;$('action').hidden=$('gauge').hidden=n===2;$('needle').hidden=n===3;
 $('hint').textContent=[g.ready?'초록 칸에서 찹쌀을 꺼내세요':g.total?'찜기에 찹쌀을 올려 주세요':'찹쌀을 올리면 시간이 흐르기 시작해요','초록 칸을 지날 때마다 한 번씩 쿵!',(g.chosen+1)+'번째 떡에 넣을 재료를 고르세요','연타로 포장! 1.8초 안에 끝내면 +5냥'][n];
 $('action').innerHTML=[g.ready?'찹쌀 꺼내기':'찹쌀 찌기','떡메치기  '+g.good+' / '+g.hits,'','포장하기  '+g.packed+' / '+g.taps][n]+' <kbd>Space</kbd>';
 $('zone').style.left=(n===3?0:(g.center-g.width/2)*100)+'%';$('zone').style.width=(n===3?100*g.packed/g.taps:g.width*100)+'%';
 pointer()
}
function pointer(){
 const p=g.ready?(g.elapsed-g.begin)/g.span:0;
 g.pos=1-Math.abs(1-p%2);
 if(g.phase<2){$('needle').style.left=g.pos*100+'%';g.latched=g.hitBeat===Math.floor(p)}
}
function updateHUD(){
 $('done').textContent=g.total+(g.i<0?'':' / '+g.target)+'세트';
 $('timer').textContent=Math.max(0,g.time).toFixed(1)+'초';
 $('timebar').style.transform='scaleX('+Math.min(1,Math.max(0,g.time/g.limit))+')';
 $('timebar').style.background=g.time<7?'#db432c':'#128660'
}
function flash(t,bad=false){
 const e=$('feedback');e.textContent=t;e.style.color=bad?'#ffb19a':'#fff694';flashAnim?.cancel();
 flashAnim=e.animate([{opacity:1,transform:'translate(-50%,0)'},{opacity:1,offset:.66},{opacity:0,transform:'translate(-50%,'+(reduce.matches?0:-42)+'px)'}],{duration:700,fill:'forwards'})
}
function fail(){
 g.miss++;g.clean=false;g.time-=1;g.combo=0;flash('앗!  −1초',true);sound(270,80,.18,'triangle');updateHUD();if(g.time<=0)finish(false)
}
function input(n=-1){
 if(mode!=='play')return;
 tick(performance.now());if(mode!=='play')return;
 if(g.phase===2){
 if(n<0)return;
 if(n!==g.order[g.chosen]){fail();return}
 sound(600,1050,.12);g.chosen++;if(g.chosen===g.order.length)phase(3);else controls();return
 }
 if(n!==-1)return;
 if(g.phase===3){
 sound(360+g.packed*70,520+g.packed*100,.06,'triangle');g.packed++;
 if(g.packed<g.taps){controls();return}
 const award=(g.clean?30:20)+(g.elapsed-g.begin<=1.8?5:0);g.earned+=award;save.coins+=award;g.total++;g.combo=g.clean?g.combo+1:0;
 if(g.i<0){g.time=Math.min(30,g.time+Math.max(4,7-Math.floor(g.total/4)*.5));save.best=Math.max(save.best,g.total)}
 persist();updateHUD();sound(750,1450,.22);
 if(g.total>=g.target){finish(true);return}
 flash((g.combo>1?g.combo+'연속!  ':'')+'+'+award+'냥');newOrder();return
 }
 if(!g.ready){g.ready=true;g.begin=g.elapsed;controls();sound(250,480,.21,'triangle');return}
 if(g.latched)return;
 const diff=Math.abs(g.pos-g.center);
 if(g.phase===1)impact=drawTime;
 if(diff>g.width/2){fail();return}
 if(diff<g.width*.2)g.perfect++;
 if(!g.phase){sound(490,840,.14);phase(1);flash('잘 쪄졌어요!');return}
 g.latched=true;g.hitBeat=Math.floor((g.elapsed-g.begin)/g.span);g.good++;sound(182,46,.15,'triangle');flash(diff<g.width*.2?'찰떡!':'쿵!');
 if(g.good===g.hits)phase(2);else controls()
}
function tick(now){
 const dt=Math.max(0,now-last)/1000;last=now;
 if(mode==='pause'||mode==='result')return;
 drawTime+=dt*1000;
 if(mode!=='play')return;
 if(g.ready||g.total>0){g.time-=dt;g.elapsed+=dt}
 if(g.time<=0){finish(false);return}
 pointer();updateHUD()
}
let painted=-1000;
function loop(){
 tick(performance.now());
 if(mode!=='pause'&&mode!=='result'&&(drawTime-painted>32||drawTime-impact<200)){draw();painted=drawTime}
 requestAnimationFrame(loop)
}
function pause(){
 if(mode!=='play')return;mode='pause';
 modal('잠시 쉬는 중','<p>완성한 선물세트와 번 돈은 그대로 남아요.</p>',[[['계속 영업','resume','primary']],[['다시 도전','retry'],['가게로','home']]])
}
function resume(){if(mode!=='pause')return;$('modal').close();last=performance.now();mode='play'}
function finish(win){
 mode='result';updateHUD();g.win=win;g.star=win?(g.miss===0&&g.time>=g.limit*.2?3:g.miss<=2?2:1):0;
 if(win)save.stars[g.i]=Math.max(save.stars[g.i],g.star);persist();
 const inf=g.i<0,final=g.i===9&&win;
 let title=inf?'명절 영업 마감':final?'열흘 장사 대성공!':(g.i+1)+'일차 '+(win?'영업 성공!':'시간 종료');
 const sub=win?(final?'모든 스테이지를 통과했어요.':(g.i+2)+'일차 영업을 할 수 있어요.'):inf?'무한 최고 기록 '+save.best+'세트':'목표까지 '+(g.target-g.total)+'세트 남았어요.';
 let rows=[['판매한 선물세트',g.total+'세트'],['찰떡 판정 / 실수',g.perfect+'회 / '+g.miss+'회'],['오늘 번 돈',g.earned+'냥']];
 modal(title,(win?'<div class="stars">'+'★'.repeat(g.star)+'☆'.repeat(3-g.star)+'</div>':'')+'<p>'+sub+'</p><div>'+rows.map(([k,v])=>'<div class="summary">'+k+'<strong>'+v+'</strong></div>').join('')+'</div>'+(!stored?'<p>브라우저 저장 공간을 사용할 수 없어요.</p>':''),
 [[win?[final?'무한 영업 도전':'다음 날 영업',final?'endless':'next','primary']:['다시 도전','retry','primary']],[['떡 명장 인증서 저장','save']],win?[['다시 도전','retry'],['가게로','home']]:backHome]);
 sound(win?540:330,win?1300:105,.3)
}
$('content').onclick=e=>{
 let a=e.target.closest('button')?.dataset.act;if(!a)return;
 if(a.startsWith('lv'))return start(Number(a.slice(2)));
 if(a.startsWith('buy')){
 const i=Number(a.slice(3)),cost=80*(save.up[i]+1);if(save.coins>=cost&&save.up[i]<(i===2?1:3)){save.coins-=cost;save.up[i]++;persist();sound();shop()}return
 }
 ;({home,resume,retry:()=>start(g.i),next:()=>start(g.i+1),endless:infinite,save:certificate})[a]()
}
$('modal').oncancel=e=>{e.preventDefault();mode==='pause'?resume():home()};
$('start').onclick=()=>start(Math.min(9,reached()));$('infinite').onclick=infinite;
$('pause').onclick=pause;$('stages').onclick=stages;$('info').onclick=help;$('upgrades').onclick=shop;
$('action').onclick=()=>input();
[...$('ingredients').children].forEach((e,i)=>{ingredientIcon(e.firstChild,i);e.onclick=()=>input(i)});
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||$('modal').open)return;
 if(mode==='play'){
 if(e.code==='Space'||e.key==='Escape'||/^[123]$/.test(e.key)){
 e.preventDefault();if(!e.repeat)e.key==='Escape'?pause():input(e.code==='Space'?-1:Number(e.key)-1)}
 }else if(mode==='home'&&e.code==='Space'&&document.activeElement===document.body){e.preventDefault();if(!e.repeat)$('start').click()}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
addEventListener('resize',resize);resize();home();requestAnimationFrame(loop);
function certificate(){
 const sheet=document.createElement('canvas');sheet.width=1080;sheet.height=1350;
 const c=sheet.getContext('2d');A.use(c);const ink='#52291e',pine='#136554',red='#ba3926';
 A.box(0,0,1080,1350,0,pine,null);
 for(let i=0;i<35;i++)for(let j=0;j<2;j++){A.flower(31+30*i,24+j*1302,.66,'#ffffff29');A.flower(25+1030*j,36+38*i,.63,'#ffffff29')}
 A.box(46,46,988,1258,36,'#fff1c8','#f7bc5d',9);A.box(64,64,952,1222,24,null,ink,4);
 for(let x of [120,960])for(let y of [119,1232])A.flower(x,y,1.85,red);
 A.label('동 네   떡 집',540,144,42,pine);
 A.label('떡 명장 인증서',540,259,106,ink,ink,3);
 A.line('M165 355H915','#bd813b',4);
 A.dot(540,558,180,'#ffda80');
 A.steamer(291,635,.85,440);A.plate(793,657,.95,1);A.rabbit(540,614,.71,0,0,false,false);
 A.plate(340,710,.74,0);A.plate(726,719,.76,2);
 A.glint(301,493,1.5,red);A.glint(776,477,1.5,pine);
 A.box(194,771,692,94,47,pine,null);
 const rank=g.i===-1?'무한 영업 · '+g.total+'세트':(g.i+1)+'일차 '+(g.win?'돌파  '+'★'.repeat(g.star):'도전');
 A.label(rank,540,815,50,'#fff5cc');
 const rows=[['오늘의 판매',g.total+'세트 · '+g.earned+'냥'],['최고 돌파',reached()+'일차  /  별 '+save.stars.reduce((a,b)=>a+b,0)+'개'],['무한 영업 최고',save.best+'세트']];
 rows.forEach(([k,v],i)=>{let y=930+i*81;c.font='bold 40px sans-serif';c.fillStyle='#875337';c.textAlign='left';c.fillText(k,154,y);c.textAlign='right';c.fillStyle=ink;c.fillText(v,926,y);A.line('M154 '+(y+40)+'h772','#deb778',2)});
 A.label('찹쌀처럼 찰떡같은 손맛을 인정합니다.',496,1200,34,ink);
 A.place(860,1205,1,()=>{A.box(-53,-53,106,106,9,null,red,6);A.label('떡집',0,-24,41,red);A.label('인증',0,20,41,red)},-.1);
 const anchor=document.createElement('a');anchor.download='떡 명장 인증서.png';sheet.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob);anchor.href=url;document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)},'image/png');
 sound()
}
