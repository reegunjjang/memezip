'use strict';
const $=id=>document.getElementById(id), room=$('room'),board=$('board'), pop=$('pop'), g=board.getContext('2d');
const icons={
 coin:'M3 8a9 5 0 1 0 18 0a9 5 0 1 0-18 0M3 8v8a9 5 0 0 0 18 0V8M3 12a9 5 0 0 0 18 0',
 star:'M12 2l3 6.4 7 .9-5 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-5 7-.9Z',
 on:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
 off:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6',
 list:'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',
 loop:'M12 12C6 1 2 8 2 12s5 10 10 0 10-4 10 0-4 11-10 0Z',
 play:'M6 3l14 9-14 9Z',pause:'M8 5v14m8-14v14',
 wood:'M2 10a6 6 0 1 0 12 0a6 6 0 1 0-12 0M5 10a3 3 0 1 0 6 0a3 3 0 1 0-6 0M9 4l9 3q7 4 1 11l-3 1-10-3',
 time:'M3 13a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 8v6l4 2M9 1h6',
 goal:'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 12h.1',
 lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3'
};
const ico=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(['star','play'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(k==='pause'?4:2)+'"><path d="'+icons[k]+'"/></svg>';
const catalog=[
 [0,'현관 스툴','신발 신을 때 잠깐 앉을게요.','소나무',36,43],
 [2,'찻상 소반','햇살 드는 창가에 놓고 싶어요.','은행나무',48,27],
 [1,'그림책 책꽂이','잠들기 전에 한 권씩 읽어 줘요.','자작나무',65,50],
 [0,'주방 스툴','국 끓는 동안 앉아 쉴래요.','물푸레',39,51],
 [3,'둘이 쓰는 식탁','마주 앉아서 아침을 먹으려고요.','참나무',85,72],
 [2,'다과 소반','송편이랑 식혜를 함께 올릴게요.','느티나무',56,30],
 [1,'서재 책꽂이','묵직한 사전까지 꽂아야 해요.','참나무',76,90],
 [3,'네 식구 식탁','저녁엔 다 같이 만두를 빚어요.','호두나무',140,74],
 [1,'거실 책꽂이','우리 집 거실에 작은 도서관을요.','호두나무',98,113],
 [3,'여섯 식구 식탁','명절엔 온 가족이 둘러앉을 거예요.','느티나무',185,76]
];
const key='woodshop-craft.v1',fresh={stars:Array(10).fill(0),coins:0,mute:false,chain:0,best:0,upgrade:0};
let data={...fresh};
try{let d=JSON.parse(localStorage.getItem(key));if(d&&Array.isArray(d.stars)&&d.stars.length===10)data={...data,...d}}catch{}
let toastId;
function toast(t){$('msg').textContent=t;$('msg').hidden=false;clearTimeout(toastId);toastId=setTimeout(()=>$('msg').hidden=true,2300)}
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{toast('저장 공간을 사용할 수 없어 이번 화면에서만 기록돼요.')}}
function unlock(){let n=data.stars.indexOf(0);return n<0?9:n}
let idx=unlock(),free=false,game=null,drag=null,held=null,ac,bus;
const pad=n=>String(n).padStart(2,'0'),clamp=(x,a=0,b=100)=>Math.min(b,Math.max(a,x));
function stats(){
 $('stats').innerHTML='<span>'+ico('star')+data.stars.reduce((a,b)=>a+b,0)+'/30</span><span>'+ico('coin')+data.coins+'</span>';
 $('sound').innerHTML=ico(data.mute?'off':'on');$('sound').ariaLabel=data.mute?'소리 켜기':'소리 끄기';$('sound').setAttribute('aria-pressed',String(data.mute));
 $('pause').innerHTML=ico('pause')
}
function sound(kind){
 if(data.mute)return;
 try{
 if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();bus=ac.createGain();bus.gain.value=.55;bus.connect(ac.destination)}
 if(ac.state==='suspended')ac.resume().catch(()=>{});
 function hit(f,len,vol,delay=0,noise=false){
 const t=ac.currentTime+delay,env=ac.createGain();let s;
 if(noise){
 let buf=ac.createBuffer(1,Math.floor(ac.sampleRate*len),ac.sampleRate),a=buf.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(.72+.28*Math.sin(i*(kind==='saw'?.007:.0007)));
 s=ac.createBufferSource();s.buffer=buf;let b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.frequency.exponentialRampToValueAtTime(f*.46,t+len);s.connect(b);b.connect(env)
 }else{s=ac.createOscillator();s.frequency.value=f;s.type='sine';s.connect(env)}
 env.gain.setValueAtTime(.0001,t);env.gain.linearRampToValueAtTime(vol,t+(noise?.036:.005));env.gain.exponentialRampToValueAtTime(.0001,t+len);env.connect(bus);s.start(t);s.stop(t+len+.01)
 }
 if(kind==='saw'){for(let i=0;i<3;i++)hit(i===1?2100:3500,.22,.6,i*.11,true)}
 else if(kind==='plane'||kind==='sand')hit(kind==='plane'?1500:4800,.38,.6,0,true);
 else if(kind==='oil'){hit(800,.44,.54,0,true);hit(585,.12,.08,.04)}
 else if(kind==='hammer'){for(let i of [0,.13]){hit(255,.14,.38,i);hit(880,.08,.1,i);hit(900,.16,.5,i,true)}}
 else if(kind==='win'){[659,988,1318,1661].forEach((f,i)=>hit(f,.8,.19,i<2?i*.1:.25))}
 else hit(kind==='bad'?135:465,.14,.16)
 }catch{}
}
$('sound').onclick=()=>{data.mute=!data.mute;if(bus)bus.gain.value=data.mute?0:.55;stats();save();sound('tap')};
const scene=document.createElement('canvas');scene.width=860;scene.height=560;Art.shop(scene.getContext('2d'));
const narrow=matchMedia('(max-width:820px),(max-aspect-ratio:1/1)'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
function picture(ctx,w,h,x,y,scale,t,type,level){
 ctx.imageSmoothingEnabled=false;
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale,scale);ctx.translate(-151,-201);
 ctx.fillStyle='#86432c';ctx.fillRect(-2000,-1500,4000,3000);
 ctx.drawImage(scene,-160,0);
 ctx.fillStyle='#21162677';ctx.beginPath();ctx.ellipse(151,230,44,9,0,0,7);ctx.fill();
 ctx.save();ctx.translate(151,229);let size=type===1&&level>=7?1.13:1.35;ctx.scale(size,size);Art.furniture(ctx,type,level);ctx.restore();
 ctx.save();ctx.translate(type===3?229:220,239);Art.cat(ctx,t%46>42);ctx.restore();
 for(let [u,v,i] of [[103,163,0],[192,154,4],[94,196,3],[205,188,8]])Art.bloom(ctx,u,v,2+Math.round(1.7+1.7*Math.cos((t+i)*.46)));
 for(let i=0;i<28;i++){ctx.fillStyle='#ffedacba';ctx.fillRect(72+(i*47)%157,60+(i*37+t*.5)%155,1.4,1.4)}
 ctx.restore()
}
function showRoom(){
 let w=document.documentElement.clientWidth,h=Math.ceil(Math.max(innerHeight,document.querySelector('main').offsetHeight)),s=narrow.matches?clamp(innerHeight*.48,290,620)/258:Math.max(w/610,h/300);
 if(!narrow.matches)s=Math.min(s,h/258);
 let x=narrow.matches?w/2:w*(w>1100?.31:.28),y=narrow.matches?s*201:Math.max(h*.68,s*201);
 if(innerHeight<=520&&innerWidth>innerHeight){x=w*.24;s=Math.min(w/405,h/280);y=h*.68}
 if(w/s>680)s=w/680;
 room.style.height=h+'px';if(room.width!==w||room.height!==h){room.width=w;room.height=h}let ctx=room.getContext('2d');
 picture(ctx,w,h,x,y,s,reduce.matches?0:Math.floor(performance.now()/130),catalog[idx][0],idx+1)
}
addEventListener('resize',()=>{showRoom();blueprint()});
setInterval(()=>{if(!document.hidden&&!game&&!pop.open&&!reduce.matches)showRoom()},135);
function blueprint(){
 let b=$('plan'),c=b.getContext('2d'),[type,,,,w,h]=catalog[idx];c.clearRect(0,0,320,160);c.save();c.translate(160,72);
 let a=[31,41,43,50][type],d=type===2?24:17,H=[62,79,40,55][type];
 c.strokeStyle='#fff9da';c.lineWidth=2;c.lineJoin='round';c.fillStyle='#326477';
 function poly(...p){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();c.stroke()}
 function seg(x,y,u,v){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 let y=-H/2;
 if(type===1){for(let j=0;j<=H;j+=H/(idx>=6?3:2)){poly([-a,y+j],[a,y+j],[a+12,y+j-9],[-a+12,y+j-9])}
 for(let x of [-a,a]){poly([x,y],[x+12,y-9],[x+12,y+H-9],[x,y+H]);c.strokeRect(x-3,y,4,H)}}
 else{
 for(let i of [-1,1])for(let j of [-1,1]){
 let x=i*(a-10)+j*4,v=y+j*9,dx=type===3?0:i*6;
 poly([x-3,v],[x+3,v],[x+dx+2,v+H],[x+dx-3,v+H])
 }
 for(let j of [6,0]){if(type===3)poly([-a-8,y+15+j],[a-8,y+15+j],[a+9,y-10+j],[-a+9,y-10+j]);
 else{c.beginPath();c.ellipse(0,y+j,a,d,0,0,7);c.fill();c.stroke()}}
 }
 c.lineWidth=1;seg(-a,53,a,53);for(let i of [-a,a])seg(i,49,i,57);
 c.font='bold 14px monospace';c.fillStyle='#fffbe8';c.textAlign='center';c.fillText(w+' cm',0,73);
 if(narrow.matches){c.font='bold 14px monospace';c.fillText(h+' cm',0,-55)}
 else{seg(82,y,82,y+H);for(let i of [y,y+H])seg(78,i,86,i);c.fillText(h+' cm',114,4)}
 c.restore()
}
function order(){
 let n=free?Math.min(10,data.chain+1):idx+1;
 return {n,limit:67-3*n+data.upgrade*3,target:53+3*n,locked:!free&&idx>unlock(),label:free?'무한 주문 '+(data.chain+1):'주문서 '+pad(idx+1)+' / 10'}
}
function home(){
 if(pop.open)pop.close();game=drag=held=null;$('stats').disabled=false;$('work').hidden=$('pause').hidden=true;$('home').hidden=$('help').hidden=false;
 const [,name,q,wood]=catalog[idx],o=order();
 $('orders').textContent=o.label;$('name').textContent=name;$('request').textContent='“'+q+'”';
 $('spec').innerHTML=['wood','time','goal'].map((k,i)=>'<span>'+ico(k)+[wood,o.limit+'초',o.target+'점 이상'][i]+'</span>').join('');
 $('start').disabled=o.locked;$('start').innerHTML=o.locked?ico('lock')+'앞 주문을 완료하세요':ico('play')+(free?'무한 주문 시작':data.stars[idx]?'다시 만들기':'제작 시작');
 $('list').innerHTML=ico('list')+'주문 목록';$('endless').innerHTML=ico('loop')+(free?'캠페인 복귀':'무한 주문');
 $('prev').disabled=free||idx===0;$('next').disabled=free||idx===9;
 stats();blueprint();showRoom();scrollTo(0,0)
}
function select(n){idx=clamp(n,0,9);free=false;home();sound('tap')}
$('prev').onclick=()=>select(idx-1);$('next').onclick=()=>select(idx+1);
function endless(){free=true;idx=(data.chain*7+3)%10;home()}
$('endless').onclick=()=>free?select(unlock()):endless();
function modal(html,buttons){
 pop.innerHTML=html;
 for(let [label,fn,k='secondary'] of buttons){let b=document.createElement('button');b.className=k;b.textContent=label;b.onclick=fn;pop.append(b)}
 if(!pop.open)pop.showModal();pop.scrollTop=0
}
function list(){
 modal('<h2>동네 주문 목록</h2><p>무한 주문 최고 기록 · '+data.best+'건 연속</p><div class="grid">'+catalog.map((v,i)=>'<button data-idx="'+i+'" '+(i>unlock()?'disabled':'')+'>'+pad(i+1)+' '+v[1]+'<b>'+(i>unlock()?'잠김':'★'.repeat(data.stars[i])+'☆'.repeat(3-data.stars[i]))+'</b></button>').join('')+'</div>',[['닫기',()=>pop.close()]]);
 pop.querySelectorAll('[data-idx]').forEach(b=>b.onclick=()=>select(+b.dataset.idx))
}
$('list').onclick=$('orders').onclick=list;
function help(){
 let cost=(data.upgrade+1)*120;
 modal('<h2>목공방 수첩</h2><div class="guide"><p>① 톱날을 점선에 놓고 재단하세요.<br>② 결을 따라 대패와 사포를 밀어요.<br>③ 장부를 홈에 맞추고 망치로 고정해요.<br>④ 오일을 칠하다가 금색 선에서 떼세요.</p><p>목표 점수부터 별 하나, 85점부터 둘, 95점부터 셋이에요. 무한 주문은 한 번 실패하면 연속 기록이 끝나요.</p><p>납품해서 모은 동전으로 작업대를 넓히면 주문마다 3초씩 더 쓸 수 있어요.</p></div><b>보유 '+data.coins+'닢 · 작업대 '+data.upgrade+'/3</b>',[...(data.upgrade<3?[[cost+'닢으로 확장하기',()=>{if(data.coins>=cost){data.coins-=cost;data.upgrade++;save();home();sound('hammer');help()}else pop.querySelector('.secondary').textContent=(cost-data.coins)+'닢 더 필요해요'}]]:[]),['공방으로',()=>pop.close(),'primary']])
}
$('stats').onclick=$('help').onclick=help;

// Each operation contributes a quarter of the order's quality.
const titles=['톱질 재단','결 따라 다듬기','장부 짜맞춤','오일 마감'],actions=['톱질하기','밀기','망치로 고정','누르고 떼기'];
const position=p=>80+6.4*p;
function start(){
 if(order().locked)return;
 pop.close();$('stats').disabled=true;sound('tap');let o=order(),n=o.n,t=catalog[idx][0];
 game={...o,phase:0,step:0,counts:[1+Math.floor(n/4),2+Math.floor(n/4),1+(t===3?1:0)+(n>=6?1:0),1+Math.floor(n/5)],results:[[],[],[],[]],end:performance.now()+o.limit*1000,paused:false,finished:false,miss:0};
 $('home').hidden=$('help').hidden=true;$('work').hidden=$('pause').hidden=false;
 $('job').textContent=(free?'∞ '+(data.chain+1):pad(idx+1))+' · '+catalog[idx][1];
 setTask();showRoom();scrollTo(0,0);board.focus({preventScroll:true});tick()
}
$('start').onclick=start;
function setTask(){
 let a=game,p=a.phase,j=a.step;
 a.goal=p===3?65+(idx*11+j*17)%26:25+(idx*13+j*31+p*17+37)%51;
 a.pos=p===3?0:a.goal>50?15:85;
 a.dir=(j+idx)%2?-1:1;a.sand=j>=Math.ceil(a.counts[1]/2);
 a.tol=(p===3?9:6)-a.n*.42;
 a.charge=false;a.stroke=0;drag=held=null;
 let tool=a.sand?'사포질':'대패질',dir=a.dir>0?'오른쪽':'왼쪽';
 $('steps').innerHTML=['재단','다듬기','짜맞춤','마감'].map((s,i)=>'<span class="'+(i===p?'active':i<p?'done':'')+'">'+(i<p?'✓ ':i+1+' ')+s+'</span>').join('');
 $('progress').textContent=(j+1)+' / '+a.counts[p];
 $('action').textContent=p===1?tool:titles[p];
 $('hint').textContent=['톱날을 점선에 맞추고 아래로 긋거나 톱질 버튼을 눌러요.','결을 따라 '+dir+'으로 길게 쓸거나 방향 버튼을 눌러요.','위쪽 장부를 아래 홈 가운데로 옮기고 망치로 고정해요.','버튼을 꾹 누르다가 오일이 금색 선에 닿으면 떼세요.'][p];
 $('apply').textContent=p===1?dir+'으로 밀기':actions[p];
 $('left').hidden=$('right').hidden=p===3;
 $('keyhint').textContent=['나무를 눌러 위치 조절 · ← → 미세 조절 · Space 재단','화살표 방향으로 쓸기 · ← → 방향키','나무를 눌러 위치 조절 · ← → 미세 조절 · Space 고정','왼쪽 끝에서 선까지 쓸기 · Space 길게 누르기'][p];
 board.ariaLabel=$('action').textContent+'. '+$('hint').textContent;
 updateQuality();draw()
}
function quality(){let a=game,means=a.results.filter(x=>x.length).map(x=>x.reduce((u,v)=>u+v,0)/x.length);return means.length?Math.round(means.reduce((u,v)=>u+v,0)/means.length):100}
function updateQuality(){
 const a=game;
 $('score').textContent='품질 '+quality()+' / 목표 '+a.target;
 $('feedback').textContent=a.feedback||['점선을 찾아보세요','결 방향을 확인하세요','홈 가운데에 맞추세요','금색 선을 노려요'][a.phase]
}
function ready(){return game&&!game.finished&&!game.paused}
// Leave a short, non-blocking imprint of the completed stroke.
function imprint(a){
 if(reduce.matches)return;
 const b=document.createElement('canvas');b.width=800;b.height=384;b.className='echo';b.ariaHidden='true';
 const c=b.getContext('2d'),x=position(a.pos),p=a.phase;
 c.drawImage(board,0,0);board.parentNode.append(b);
 if(p===0){
 c.fillStyle='#422129';c.fillRect(x-5,121,10,158)
 }else if(p===1){
 c.fillStyle='#fff2bb44';c.fillRect(51,111,697,174)
 }else if(p===2){
 c.drawImage(board,x-74,26,148,165,x-74,116,148,165);
 c.translate(x,105);c.rotate(-.18);c.fillStyle='#532b1e';c.fillRect(-15,-30,181,30);c.fillRect(-43,-67,82,100);
 c.fillStyle='#e2a554';c.fillRect(-37,-61,70,88);c.fillRect(40,-25,120,20);
 c.fillStyle='#ffdc86';c.fillRect(-28,-60,10,86);c.resetTransform()
 }
 for(let j=0;j<24;j++){
 let cx=(p===1||p===3)?95+j*26:x+Math.cos(j*4)*82,cy=130+Math.sin(j*19)*70;
 if(p===3&&cx>x)break;
 if(p===3||j%6===0)Art.bloom(c,Math.round(cx),Math.round(cy),9,'#fff7ba');
 else{c.fillStyle=j%2?'#ffdf85':'#f2ad4d';c.fillRect(cx,cy,10+j%7,7)}
 }
 b.animate([{opacity:1,transform:'translateY(-3px)'},{offset:.42,opacity:1,transform:'translateY(1px)'},{opacity:0,transform:'translateY(0)'}],{duration:255}).onfinish=()=>b.remove()
}
function submit(dir){
 if(!ready())return;
 let a=game,p=a.phase;
 if(performance.now()>=a.end)return finish(false);
 if(p===1&&dir!==a.dir){
 a.miss+=18;a.feedback='역결이에요! 반대쪽으로 밀어요';sound('bad');updateQuality();return
 }
 let d=Math.abs(a.goal-a.pos),q=p===1?100-a.miss:100-Math.max(0,d-a.tol*.4)*(p===3?3.7:4.8);
 imprint(a);q=clamp(Math.round(q));a.results[p].push(q);a.miss=0;
 a.feedback=(q>=95?'딱 맞아요! ':q>=80?'좋아요! ':'조금 아쉬워요 ')+q+'점';
 sound(['saw',a.sand?'sand':'plane','hammer','oil'][p]);
 if(!reduce.matches)board.animate([{transform:'translateY(2px)'},{transform:'translateY(-2px)'},{transform:'translateY(0)'}],{duration:155});
 if(++a.step>=a.counts[p]){a.step=0;a.phase++}
 if(a.phase===4)return finish(true);
 setTask()
}
function nudge(dir){
 if(!ready())return;
 let a=game;if(a.phase===1)return submit(dir);
 if(a.phase===3)return;
 a.pos=clamp(Math.round(a.pos)+dir);draw()
}
function charge(){
 if(!ready()||game.phase!==3||game.charge||drag)return;
 game.charge=true;game.since=performance.now();game.pos=0;sound('tap')
}
function release(){
 if(!ready()||!game.charge)return;
 oilPosition();game.charge=false;submit()
}
function oilPosition(){game.pos=clamp((performance.now()-game.since)*(.04+.002*game.n))}
function tick(){
 if(!ready())return;
 let a=game,left=a.end-performance.now();
 if(left<=0)return finish(false);
 $('time').textContent=(left/1000).toFixed(1)+'초';$('time').style.color=left<10000?'#ae3920':'';
 $('track').firstElementChild.style.transform='scaleX('+Math.min(1,left/(1000*a.limit))+')';
 if(a.charge){oilPosition();draw();if(a.pos>=100)release()}
 if(held&&performance.now()>held.next){held.next=performance.now()+48;nudge(held.dir)}
 if(ready())game.frame=requestAnimationFrame(tick)
}
function pause(){
 if(!ready())return;let a=game;
 a.remaining=a.end-performance.now();a.paused=true;cancelAnimationFrame(a.frame);drag=held=null;a.charge=false;
 modal('<h2>잠깐 쉬는 중</h2><p>'+a.label+' · '+catalog[idx][1]+'</p><p>다시 시작하거나 나가면 이 주문은 처음부터 진행해요.</p>',[['계속 만들기',resume,'primary'],['다시 도전',start],['공방으로',home]])
}
function resume(){if(!game?.paused)return;pop.close();game.paused=false;game.end=performance.now()+game.remaining;board.focus({preventScroll:true});tick()}
$('pause').onclick=pause;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('blur',()=>{held=null;if(ready()&&(game.charge||drag))pause()});
pop.oncancel=e=>{e.preventDefault();if(game?.paused)resume();else if(game?.finished)home();else pop.close()};
function point(e){let b=board.getBoundingClientRect();return {x:clamp(((e.clientX-b.left-3)/(b.width-6)*800-80)/6.4),y:(e.clientY-b.top)/b.height*384}}
board.onpointerdown=e=>{
 if(!ready()||drag||game.charge||e.button!==0||!e.isPrimary)return;
 if(game.phase===3&&point(e).x>23){game.feedback='왼쪽 붓부터 끌어 주세요';updateQuality();return}
 board.setPointerCapture(e.pointerId);drag={id:e.pointerId,...point(e)};
 if(game.phase!==1)game.pos=drag.x;else game.stroke=0;draw()
};
board.onpointermove=e=>{
 if(!ready()||drag?.id!==e.pointerId)return;
 let b=point(e),a=game;
 if(a.phase===1)a.stroke=(b.x-drag.x)*a.dir;
 else if(a.phase!==0||b.y-drag.y<34)a.pos=b.x;
 draw()
};
board.onpointerup=e=>{
 if(!ready()||drag?.id!==e.pointerId)return;
 let b=point(e),a=game,d=drag;drag=null;
 if(a.phase===1){
 a.stroke=0;
 if(Math.abs(b.x-d.x)<43){a.feedback='절반 정도 길게 밀어요';updateQuality();draw();return}
 submit(Math.sign(b.x-d.x))
 }else if((a.phase===0||a.phase===2)&&b.y-d.y>74)submit();
 else{a.pos=b.x;if(a.phase===3)submit();else draw()}
};
board.onpointercancel=()=>{drag=null;if(ready()){game.stroke=0;draw()}};
for(let id of ['left','right']){
 let b=$(id),dir=id==='left'?-1:1;
 b.onpointerdown=e=>{if(!ready()||held||drag||e.button!==0||!e.isPrimary)return;b.setPointerCapture(e.pointerId);if(game.phase!==1)held={dir,next:performance.now()+300};nudge(dir)};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>held=null;
 b.onclick=e=>{if(!e.detail)nudge(dir)}
}
$('apply').onpointerdown=e=>{if(e.button===0&&e.isPrimary&&game?.phase===3){e.currentTarget.setPointerCapture(e.pointerId);charge()}};
$('apply').onpointerup=release;
$('apply').onpointercancel=()=>{if(game)game.charge=false};
$('apply').onclick=e=>{if(ready()&&!drag&&game.phase!==3)submit(game.dir)};
document.addEventListener('keydown',e=>{
 if(pop.open||e.altKey||e.metaKey||e.ctrlKey)return;
 if(!game){
 if(!free&&['ArrowLeft','ArrowRight'].includes(e.code))select(idx+(e.code==='ArrowLeft'?-1:1));
 if(e.code==='Enter'&&e.target===document.body&&!e.repeat)start();return
 }
 if(!ready())return;
 if(e.code==='Escape'){pause();return}
 if(['ArrowLeft','ArrowRight'].includes(e.code)){
 e.preventDefault();if(!e.repeat||game.phase!==1)nudge(e.code==='ArrowLeft'?-1:1)
 }else if(e.code==='Space'||(e.code==='Enter'&&e.target===board)){
 if(e.target.closest('header'))return;
 e.preventDefault();if(e.repeat)return;if(game.phase===3)charge();else submit(game.dir)
 }
});
document.addEventListener('keyup',e=>{if(['Space','Enter'].includes(e.code))release()});

function draw(){
 const a=game,p=a.phase,x=position(a.pos),t=position(a.goal),u=a.tol*6.4;
 const dark='#3d2020',cream='#fff4c8',green='#195d51',red='#b73925';
 const rect=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)};
 function box(x,y,w,h,f){rect(x,y,w,h,dark);rect(x+4,y+4,w-8,h-8,f)}
 function text(s,x,y,color=cream,size=30){g.textAlign='center';g.fillStyle=color;g.font='bold '+size+'px system-ui,sans-serif';g.fillText(s,x,y)}
 function plank(x,y,w,h){
 box(x,y,w,h,'#aa5534');rect(x+4,y+4,w-8,h-22,idx>5?'#e39854':'#f7b969');rect(x+4,y+4,w-8,6,'#ffdb8a');
 g.save();g.beginPath();g.rect(x+5,y+5,w-10,h-24);g.clip();g.strokeStyle='#a4532a70';g.lineWidth=2;
 for(let j=0;j<14;j++){let v=y+13+j*17;g.beginPath();g.moveTo(x,v);g.bezierCurveTo(x+w*.43,v+32*Math.sin(j),x+w*.58,v-40*Math.cos(j),x+w,v);g.stroke()}
 for(let j=0;j<4;j++){g.beginPath();g.ellipse(x+w*.23,y+h*.48,13+j*17,4+j*4,.08,0,7);g.stroke()}
 g.restore()
 }
 function marker(y,h){
 rect(t-u,y,u*2,h,p===3?'#ffed6899':'#24805e66');g.setLineDash([11,9]);g.strokeStyle=p===3?'#fff232':green;g.lineWidth=6;g.beginPath();g.moveTo(t,y);g.lineTo(t,y+h);g.stroke();g.setLineDash([]);
 for(let j=0;j<8;j++)rect(t-16+j*2,y-17+j*2,32-j*4,2,'#ffe476')
 }
 for(let i=0;i<6;i++){
 let y=i*64;rect(0,y,800,64,i%2?'#834b33':'#77402e');rect(0,y,800,4,'#542c24');
 for(let j=0;j<12;j++)rect((j*71+i*53)%800,y+10+j*41%51,52+j*5,3,'#e8ae6640')
 }
 if(p===0){
 plank(46,119,708,166);marker(99,206);
 for(let i=0;i<=100;i++){let h=i%10===0?28:i%5===0?19:10;rect(position(i)-1,252-h,2,h,dark)}
 let len=catalog[idx][a.step%2?5:4];
 text('도면  '+len+' cm',t,61);
 rect(x-3,104,6,194,red);
 box(x-14,108,27,99,'#d7e4dd');for(let j=0;j<8;j++)rect(x+10,118+j*11,8,5,cream);
 box(x-34,75,69,47,'#b84b28');box(x-19,87,39,20,'#ffd07a');
 text('현재  '+(len+(a.pos-a.goal)*.3).toFixed(1)+' cm',400,353)
 }else if(p===1){
 plank(43,96,714,215);
 let dir=a.dir,z=(dir>0?142:658)+dir*clamp(a.stroke||0,0,80)*6.4;
 rect(dir>0?85:z,109,Math.abs(z-(dir>0?85:715)),178,'#ffefba7f');
 for(let i=0;i<3;i++){
 let k=325+i*75;g.beginPath();g.moveTo(k-dir*18,164);g.lineTo(k+dir*14,195);g.lineTo(k-dir*18,226);g.lineWidth=15;g.strokeStyle=green;g.stroke()
 }
 if(a.sand){box(z-61,140,122,105,'#8a4c38');box(z-52,128,104,79,'#e6ae65');for(let j=0;j<30;j++)rect(z-48+(17*j)%89,136+(11*j)%58,6,5,'#b26737')}
 else{box(z-72,184,144,42,'#b36938');rect(z-68,189,136,10,'#ffe69d');box(z-18,124,39,66,'#436563');box(z-62,151,37,36,'#a15429');box(z+31,154,30,33,'#e79a4c')}
 text(a.dir>0?'나뭇결   →':'←   나뭇결',400,62);
 text(a.sand?'사포로 매끈하게':'대패로 얇게',400,358)
 }else if(p===2){
 plank(45,226,710,105);
 box(t-36,226,72,65,'#642e21');rect(t-30,230,60,47,dark);
 marker(200,110);
 plank(x-72,28,144,110);box(x-30,132,60,57,'#f8c476');rect(x-3,135,6,49,red);
 text(Math.abs(a.pos-a.goal)<a.tol?'딱 맞아요!':(x<t?'오른쪽으로  →':'←  왼쪽으로'),400,370)
 }else{
 plank(58,97,684,224);rect(80,109,x-80,183,'#a5390cb3');
 for(let j=0;j<10;j++){let w=Math.max(0,(x-80)*.7-j*3);rect(84,116+j*18,w,3,'#ffdf7577')}
 marker(88,230);text('목표  '+a.goal+'%',t,55,'#ffec7d');
 box(x-24,127,48,149,'#fcda92');box(x-28,135,34,133,'#63312b');box(x-16,161,60,80,'#a9b8a2');box(x+23,180,54,40,'#d67b37');
 text('오일  '+Math.round(a.pos)+'%',400,364)
 }
}
function finish(full){
 let a=game;if(!a||a.finished)return;
 a.finished=true;drag=held=null;cancelAnimationFrame(a.frame);
 let q=quality(),ok=full&&q>=a.target,stars=ok?1+(q>=85)+(q>=95):0,reward=stars*15+a.n*5;
 if(ok){
 data.coins+=reward;
 if(free){data.chain++;data.best=Math.max(data.best,data.chain)}
 else data.stars[idx]=Math.max(data.stars[idx],stars)
 }else if(free)data.chain=0;
 save();stats();sound(ok?'win':'bad');
 let next=free?'다음 무한 주문':idx===9?'무한 주문 시작':'다음 주문';
 let info=a.results.map((s,i)=>['재단','다듬기','조립','마감'][i]+' '+(s.length?Math.round(s.reduce((p,v)=>p+v,0)/s.length):'·')).join('　');
 let headline=ok?(idx===9&&!free?'열 번째 가구 완성!':'납품 완료!'):full?'품질이 부족해요':'시간이 다 됐어요';
 let title=ok?'<div class="stars">'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'</div><canvas id="made" width="134" height="85"></canvas>':'';
 let msg=ok?(free?data.chain+'건 연속 성공 · ':'')+'동전 '+reward+'닢을 받았어요.':(free?'연속 기록이 끝났어요. ':'')+(full?'정확히 맞힐수록 점수가 올라요.':'시간 안에 네 공정을 마쳐야 해요.');
 let retry=()=>{if(free)endless();start()};
 modal('<b>'+a.label+'</b><h2>'+headline+'</h2>'+title+'<b>'+catalog[idx][1]+(full?' · '+q+'점':'')+'</b><p class="small">'+info+'</p><p>'+msg+'</p><div id="download"></div>',ok?[[next,()=>{if(free){endless();start()}else if(idx===9)endless();else select(idx+1)},'primary'],['제작 인증서 저장',()=>certificate(q,stars,a.label)],...(!free?[['다시 도전',retry,'']]:[]),['공방으로',home,'']]:[['바로 재도전',retry,'primary'],['공방으로',home]]);
 if(ok){let c=$('made').getContext('2d');c.translate(67,78);Art.furniture(c,catalog[idx][0],idx+1)}
}
function certificate(q,stars,label){
 const b=document.createElement('canvas');b.width=1080;b.height=1350;
 let c=b.getContext('2d'),ink='#502920',teal='#185d50';
 c.fillStyle='#fff0c6';c.fillRect(0,0,1080,1350);
 for(let i of [35,54,69]){c.strokeStyle=i===54?'#ba8243':ink;c.lineWidth=i===35?13:4;c.strokeRect(i,i,1080-2*i,1350-2*i)}
 function txt(s,y,size,color=ink){c.textAlign='center';c.fillStyle=color;c.font='bold '+size+'px system-ui,sans-serif';c.fillText(s,540,y)}
 txt('동 네   목 공 방',171,44,teal);txt('가구 제작 인증서',308,93);
 c.save();c.beginPath();c.rect(99,377,882,475);c.clip();picture(c,882,475,540,690,3.94,0,catalog[idx][0],idx+1);c.restore();
 txt(label+'  ·  '+catalog[idx][1],947,51);
 txt('★'.repeat(stars)+'☆'.repeat(3-stars)+'   '+q+'점',1059,76,teal);
 txt('재단부터 오일 마감까지 직접 완성했습니다.',1161,38);
 txt(new Date().toLocaleDateString('ko-KR'),1238,33);
 const link=document.createElement('a');link.href=b.toDataURL('image/png');link.download='동네목공방-'+catalog[idx][1]+'-'+q+'점.png';document.body.append(link);link.click();link.remove();
 $('download').textContent='인증서 PNG · 1080 × 1350'
}
home();
