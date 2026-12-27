'use strict';
(()=>{
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],home=$('#home'),game=$('#game'),pop=$('#popup'),arena=$('#arena'),room=$('#room'),king=$('#king canvas'),sound=$('#sound'),key='bugHunterRoom.v1',calm=matchMedia('(prefers-reduced-motion: reduce)').matches
const missions=['싱크대 잠복근무','침대 밑 스프린트','냉장고 뒤의 왕','야식의 대가','불 끄면 나온다','왕의 귀환','월세 내고 살아','공중 침투','이사 전날 밤','방주인 결정전']
const goals=[5,6,7,8,9,10,11,12,14,16],bossHP=[0,0,4,0,0,6,0,7,0,10]
let record={},storage=true
try{record=JSON.parse(localStorage.getItem(key))||{}}catch{storage=false}
const stars=missions.map((_,i)=>[1,2,3].includes(record.stars?.[i])?record.stars[i]:0)
let muted=!!record.muted,best=Number(record.best)||0
function persist(){try{localStorage.setItem(key,JSON.stringify({stars,best,muted}))}catch{storage=false}}
const total=()=>stars.reduce((s,v)=>s+v,0),unlocked=()=>stars.includes(0)?stars.indexOf(0)+1:10
const icon=n=>'<i data-art="'+n+'"></i>',rating=n=>[1,2,3].map(v=>icon(n>=v?'star':'offstar')).join('')
function paintIcons(root=document){root.querySelectorAll('[data-art]').forEach(i=>i.replaceChildren(Art.icon(i.dataset.art)))}
let ac
function noise(kind){
 if(muted)return
 try{
 ac??=new (window.AudioContext||window.webkitAudioContext)()
 if(ac.state==='suspended')ac.resume().catch(()=>{})
 const t=ac.currentTime,g=ac.createGain(),hiss=kind===1,duration=hiss?.34:kind===2?.11:.085
 const b=ac.createBuffer(1,Math.ceil(ac.sampleRate*duration),ac.sampleRate),data=b.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 const s=ac.createBufferSource(),f=ac.createBiquadFilter()
 s.buffer=b;f.type=hiss?'highpass':'bandpass';f.frequency.value=hiss?4800:kind===2?650:1800;f.Q.value=kind===2?5:.7
 s.connect(f);f.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(hiss?.21:.64,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);s.start()
 if(!hiss){const o=ac.createOscillator(),v=ac.createGain();o.frequency.setValueAtTime(kind===2?470:230,t);o.frequency.exponentialRampToValueAtTime(66,t+.074);v.gain.setValueAtTime(.19,t);v.gain.exponentialRampToValueAtTime(.001,t+.08);o.connect(v);v.connect(ac.destination);o.start();o.stop(t+.09)}
 }catch{}
}
function drawSound(){sound.innerHTML=icon(muted?'mute':'sound');sound.setAttribute('aria-label',muted?'소리 켜기':'소리 끄기');sound.setAttribute('aria-pressed',String(muted));paintIcons(sound)}
sound.onclick=()=>{muted=!muted;drawSound();persist();noise(2)}
let state='home',mode='',level=1,kills,lives,tool,gas,streak,maxStreak,elapsed,spawnTime,serial,misses,delay,last,ticks,targets=[],holes,area,dim,raf,hintUntil,cert
function resize(){
 holes=Art.room(room,state!=='home',level||10);area=arena.getBoundingClientRect()
 dim=Math.min(91,Math.max(61,Math.min(innerWidth,innerHeight)*.128),Math.max(46,area.height*.38))
 for(let b of targets){b.size=bugSize(b.type);b.x*=area.width/b.w;b.y*=area.height/b.h;b.w=area.width;b.h=area.height;position(b)}
}
function reset(){
 cancelAnimationFrame(raf);pop.close();targets=[];arena.replaceChildren();$('#hint').textContent='';mode=''
}
function menu(){
 reset();state='home';level=1;game.hidden=true;home.hidden=false;$('#sum').textContent=total();$('#start span').textContent=stars[0]&&!stars[9]?unlocked()+'단계 계속하기':'게임 시작'
 Art.boss(king,0,true);resize()
}
function dialog(kind,title,body){
 mode=kind;pop.innerHTML='<h2 id="title">'+title+'</h2>'+body;paintIcons(pop);if(!pop.open)pop.showModal();pop.scrollTop=0
}
const btn=(id,text,main=false)=>'<button data-do="'+id+'"'+(main?' class="primary"':'')+'>'+text+'</button>'
function select(){
 dialog('map','단계 선택','<p>획득한 별 '+total()+' / 30</p><div class="map">'+stars.map((n,i)=>'<button aria-label="'+(i+1)+'단계 '+(i>=unlocked()?'잠김':'별 '+n+'개')+'" data-level="'+(i+1)+'" '+(i>=unlocked()?'disabled':i===unlocked()-1?'class="next"':'')+'>'+(i+1)+(i>=unlocked()?icon('lock'):'<div>'+rating(n)+'</div>')+'</button>').join('')+'</div><p>3 · 6 · 8 · 10단계에 왕바퀴 출몰!<br>'+(storage?'한 단계를 깨면 다음 문이 열려요.':'저장소가 잠겨 이번 접속에서만 유지돼요.')+'</p>'+btn('home','처음으로'))
}
function help(){
 dialog('help','게임 방법','<p>도구를 고르고 벌레를 누르세요.<br>아래 막대가 다 줄면 도망가요. 3번 놓치면 끝!</p>'+
 [['shoe','슬리퍼','날벌레 한 방, 고속 바퀴 두 방. 왕바퀴에 피해 2.'],['can','벌레싹','주변 벌레에 피해 1과 둔화. 세 번 쓰면 충전이 필요해요.'],['cup','종이컵','고속 바퀴도 한 번에 포획! 왕바퀴는 피해 1.']].map(([n,t,d],i)=>'<div class="tip">'+icon(n)+'<div><b>'+(i+1)+' · '+t+'</b>'+d+'</div></div>').join('')+
 '<p>남은 하트 수만큼 별을 받아요.<br>숫자 1 · 2 · 3으로 도구 전환, Esc로 일시정지</p>'+btn('close','알겠어요',true))
}
function hint(text,d=1.8){$('#hint').textContent=text;hintUntil=elapsed+d}
function equip(n,show=true){
 tool=n;all('[data-tool]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)))
 if(show)hint(['슬리퍼 · 왕바퀴는 두 배 피해!','벌레싹 · 여러 마리를 한 번에!','종이컵 · 고속 바퀴도 한 방!'][n],1.15)
}
function start(n){
 if(n>unlocked())return
 reset();level=n;state='play';game.hidden=false;home.hidden=true
 elapsed=kills=serial=misses=streak=maxStreak=delay=ticks=0;lives=3;gas=3;spawnTime=.3;equip(0,false);resize()
 $('#wave').textContent=n?'STAGE '+String(n).padStart(2,'0'):'무한 방역'
 hint(n===1?'싱크대에 날벌레! 눌러서 잡으세요':n===2?'고속 바퀴는 종이컵으로 한 방!':n?n+'단계 · '+missions[n-1]:'하트가 남을 때까지 무한 방역!',2.4)
 hud();noise(2);last=performance.now();raf=requestAnimationFrame(loop)
}
function hud(){
 $('#lives').innerHTML=[1,2,3].map(n=>icon(lives>=n?'heart':'offheart')).join('');$('#lives').setAttribute('aria-label','남은 하트 '+lives);paintIcons($('#lives'))
 $('#counter').textContent=level?'퇴치 '+kills+' / '+goals[level-1]:'퇴치 '+kills+'   최고 '+Math.max(kills,best)
 $('#track div').style.width=(level?kills/goals[level-1]:kills%10/10)*100+'%'
 $('#gas').style.setProperty('--p',gas*100/3+'%')
}
function pause(){if(state!=='play')return;cancelAnimationFrame(raf);state='paused';dialog('pause','잠깐 휴식', '<p>'+(level?level+'단계 · '+missions[level-1]:'무한 방역')+'</p>'+btn('resume','계속하기',true)+btn('retry','다시 도전')+btn('home','처음으로'))}
function resume(){if(state!=='paused')return;pop.close();state='play';last=performance.now();raf=requestAnimationFrame(loop)}
function bugSize(type){return type==='boss'?Math.min(dim*2.04,area.width*.5,area.height*1.18):dim}
function position(b){
 const r=b.size/2,h=b.type==='boss'?r*.68:r
 b.x=Math.max(r,Math.min(area.width-r,b.x));b.y=Math.max(h,Math.min(area.height-h,b.y))
 Object.assign(b.el.style,{left:b.x+'px',top:b.y+'px',width:b.size+'px',height:2*h+'px'})
}
function aim(b){
 let x=area.width*(.08+.84*Math.random()),y=area.height*(b.type==='fast'?.54+Math.random()*.39:.1+Math.random()*.78)
 let angle=Math.atan2(y-b.y,x-b.x)
 b.vx=Math.cos(angle)*b.speed;b.vy=Math.sin(angle)*b.speed;b.turn=.55+Math.random()*.64
}
const sprites={}
function sprite(b,frame){
 const id=b.type+frame
 if(!sprites[id]){
  let temp=document.createElement('canvas');temp.width=b.cv.width;temp.height=b.cv.height
  Art.bug(temp,b.type,frame);sprites[id]=temp
 }
 const ctx=b.cv.getContext('2d');ctx.clearRect(0,0,b.cv.width,b.cv.height);ctx.drawImage(sprites[id],0,0)
}
function spawn(rank){
 let boss=level?bossHP[level-1]&&kills===goals[level-1]-1:(serial+1)%12===0
 let type=boss?'boss':rank>=2&&level!==4&&level!==8&&(serial%3!==1||level===2||level===7)?'fast':'fly'
 let origin=level===1?0:level===2?1:level===3?2:(serial+level)%3
 let [xx,yy]=holes[origin],size=bugSize(type),hp=boss?(level?bossHP[level-1]:Math.min(12,4+Math.floor(kills/12))):type==='fast'?2:1
 let ttl=boss?7+hp*.55:Math.max(2.65,6.4-rank*.29),speed=(type==='fast'?2.05:type==='boss'?1.72:1.03)*dim*(.75+rank*.07)
 let el=document.createElement('button'),label=boss?'왕바퀴':type==='fast'?'고속 바퀴':'날벌레'
 el.className='target '+type;el.setAttribute('aria-label',label);el.innerHTML='<canvas width="'+(boss?112:36)+'" height="'+(boss?70:36)+'"></canvas><span></span>'+(boss?'<strong>왕바퀴 ×'+hp+'</strong>':'')
 let b={el,type,x:xx*area.width,y:yy*innerHeight-area.top,w:area.width,h:area.height,hp,ttl,life:ttl,size,speed,slow:0,age:0,cv:el.firstChild,meter:el.children[1]}
 arena.append(el);targets.push(b);serial++;aim(b);position(b);sprite(b,0)
 if(level===4&&serial===3)hint('벌레싹으로 한꺼번에 잡아 보세요!')
 if(boss)hint('왕바퀴 출현! 슬리퍼로 연타!',1.45)
}
function loop(now){
 if(state!=='play')return
 let dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;elapsed+=dt;spawnTime-=dt;delay-=dt
 if(elapsed>hintUntil&&$('#hint').textContent)$('#hint').textContent=''
 if(gas<3){gas=Math.min(3,gas+dt*.43);$('#gas').style.setProperty('--p',gas*100/3+'%')}
 const rank=level||Math.min(16,3+kills/8),remaining=level?goals[level-1]-kills-(bossHP[level-1]?1:0):Infinity
 if(spawnTime<=0&&targets.length<Math.min(8,2+Math.ceil(rank/2),Math.max(1,remaining))){
 let burst=level===4||level===8||((level>=7||!level)&&serial%5===3)
 let count=burst?Math.min(level===8?3:2,remaining-targets.length,8-targets.length):1
 for(let j=0;j<Math.max(1,count);j++)spawn(rank)
 spawnTime=Math.max(.37,1.18-rank*.068)*(count>1?1.35:1)
 }
 let frame=Math.floor(elapsed*7)
 for(let b of [...targets]){
 b.age+=dt;b.slow-=dt;b.turn-=dt;b.life-=dt
 if(b.life<=0){remove(b);lives--;streak=0;effect(b.x,b.y,'놓쳤다!');hud();if(!lives){finish(false);return}continue}
 if(b.turn<=0)aim(b)
 let f=b.slow>0?.14:b.age<.24?.18:1
 b.x+=b.vx*dt*f;b.y+=b.vy*dt*f
 let r=b.size*.5,h=b.type==='boss'?r*.68:r
 if(b.x<r||b.x>area.width-r)b.vx*=-1
 if(b.y<h||b.y>area.height-h)b.vy*=-1
 position(b)
 if(frame!==ticks&&!calm)sprite(b,frame%2)
 b.meter.style.setProperty('--w',Math.round(b.life/b.ttl*100)+'%')
 b.meter.style.setProperty('--meter',b.life<1.4?'#ff544e':b.slow>0?'#60bdff':'#73ffbf')
 }
 ticks=frame;raf=requestAnimationFrame(loop)
}
function remove(b){b.el.remove();targets.splice(targets.indexOf(b),1)}
function effect(x,y,text,n,range=0){
 let e=document.createElement('div');e.className='fx'+(range?' cloud':'');e.style.left=x+'px';e.style.top=y+'px';e.style.setProperty('--diam',range*2+'px')
 if(n!=null){e.innerHTML=icon(['shoe','can','cup'][n]);paintIcons(e)}
 e.append(text);arena.append(e);setTimeout(()=>e.remove(),430)
}
function hit(x,y,direct){
 if(state!=='play'||delay>0)return
 if(tool===1&&gas<1){hint('벌레싹 충전 중! 다른 도구를 쓰세요',1);return}
 let hits=targets.filter(b=>b.el===direct||Math.hypot(x-b.x,y-b.y)<(tool===1?dim*1.68:b.size*.46))
 if(tool!==1)hits=hits.sort((a,b)=>a.el===direct?-1:b.el===direct?1:Math.hypot(x-a.x,y-a.y)-Math.hypot(x-b.x,y-b.y)).slice(0,1)
 noise(tool);delay=[.085,.24,.16][tool]
 if(tool===1){gas--;effect(x,y,'',null,dim*1.68)}
 if(!hits.length){streak=0;misses++;effect(x,y,'헛손질',tool);hud();return}
 for(let b of hits){
 b.hp-=((tool===2&&b.type==='fast')||(tool===0&&b.type==='boss'))?2:1;b.slow=tool===1?1.75:.38
 if(b.hp<=0){
 remove(b);kills++;streak++;maxStreak=Math.max(maxStreak,streak)
 effect(b.x,b.y,streak>=3?streak+' 연속!':['짝!','치익!','포획!'][tool],tool)
 if(!level&&kills>best){best=kills;persist()}
 }else{
 if(b.type==='boss')b.el.lastChild.textContent='왕바퀴 ×'+b.hp
 effect(x,y,['짝!','치익!','툭!'][tool],tool)
 }
 }
 hud();if(level&&kills===goals[level-1])finish(true)
}
arena.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();hit(e.clientX-area.left,e.clientY-area.top,e.target.closest('.target'))})
arena.addEventListener('click',e=>{if(e.detail!==0)return;let b=targets.find(b=>b.el===e.target.closest('.target'));if(b)hit(b.x,b.y,b.el)})
function finish(clear){
 state='end';cancelAnimationFrame(raf);$('#hint').textContent=''
 if(clear){stars[level-1]=Math.max(stars[level-1],lives);persist()}
 let title=clear?level===10?'전 구역 방역 완료!':'방역 성공!':level?'방역 실패':'무한 방역 종료'
 let score=clear?'<div class="earned">'+rating(lives)+'</div>':''
 let line=clear?level===10?'드디어 혼자 삽니다.':level+'단계 완료 · '+(level+1)+'단계 열림':level?'보증금도 안 낸 녀석들에게 방을 뺏겼다.':'최고 기록 '+best+'마리'
 cert={level,kills,lives,maxStreak,elapsed,total:total(),best}
 dialog('end',title,score+'<div class="stats">퇴치 '+kills+'마리 · 최대 '+maxStreak+'연속<br>'+elapsed.toFixed(1)+'초 · 헛손질 '+misses+'번</div><p>'+line+(!storage?'<br>기기에 기록을 저장할 수 없어요.':'')+'</p>'+
 (clear?btn('next',level===10?'무한 방역 도전':'다음 단계',true):btn('retry','즉시 재도전',true))+
 (clear||!level?'<button id="save" data-do="save">완료증 PNG 저장</button>':'')+
 '<div class="pair">'+(clear?btn('retry','다시 도전'):btn('map','단계 선택'))+btn('home','처음으로')+'</div>')
}
async function save(){
 const a=cert
 await document.fonts.ready
 let el=document.createElement('canvas');el.width=1080;el.height=1350
 let c=el.getContext('2d');c.imageSmoothingEnabled=false
 function bg(x,y,w,h,k){c.fillStyle=k;c.fillRect(x,y,w,h)}
 function text(t,y,s,k='#fff4dc'){c.fillStyle=k;c.font=s+'px pixel,monospace';c.textAlign='center';c.fillText(t,540,y,900)}
 const yellow='#ffcf3a',navy='#101a35'
 bg(0,0,1080,1350,navy);bg(32,32,1016,1286,yellow);bg(42,42,996,1266,navy)
 for(let x=64;x<995;x+=42){bg(x,64,24,14,yellow);bg(x,1272,24,14,yellow)}
 text('K-자취방 바퀴벌레 퇴치 특공대',166,39,'#80eada');text('자취방 방역 완료증',303,92,yellow)
 const kingArt=document.createElement('canvas');kingArt.width=112;kingArt.height=70;Art.boss(kingArt,0,true)
 c.drawImage(kingArt,260,339,560,350)
 text(a.level?a.level+'단계  /  '+missions[a.level-1]:'무한 방역  /  최고 '+a.best+'마리',765,48)
 if(a.level)for(let i=0;i<3;i++)c.drawImage(Art.icon(i<a.lives?'star':'offstar'),366+120*i,806,105,105)
 else text('무한 방역 기록',884,52,yellow)
 bg(104,947,872,166,'#253655')
 text('퇴치 '+a.kills+'마리    최대 '+a.maxStreak+'연속',1017,47,yellow)
 text('작전 시간 '+a.elapsed.toFixed(1)+'초    누적 별 '+a.total+' / 30',1081,35)
 text(a.level===10?'오늘부터 이 방은 다시 1인 가구입니다.':'월세는 나만 내는데 왜 같이 살아?',1212,41,'#80eada')
 let link=document.createElement('a');link.download='자취방-방역-완료증-'+(a.level?a.level+'단계':'무한')+'.png'
 link.href=el.toDataURL('image/png');pop.append(link);link.click();link.remove()
}
const act={home:menu,close:()=>pop.close(),resume,retry:()=>start(level),next:()=>start(level===10?0:level+1),map:select,save}
pop.onclick=e=>{let b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.level)start(+b.dataset.level);else act[b.dataset.do]?.()}
pop.oncancel=e=>{e.preventDefault();if(mode==='pause')resume();else if(mode==='end'||state!=='home')menu();else pop.close()}
$('#start').onclick=()=>start(stars[9]?1:unlocked());$('#infinite').onclick=()=>start(0);$('#levels').onclick=select;$('#help').onclick=help;$('#pause').onclick=pause
all('[data-tool]').forEach((b,i)=>b.onclick=()=>equip(i))
document.addEventListener('keydown',e=>{if(state!=='play'||e.repeat||e.altKey||e.metaKey||e.ctrlKey)return
 if(['1','2','3'].includes(e.key))equip(+e.key-1)
 if(e.key==='Escape'){e.preventDefault();pause()}})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('resize',resize)
paintIcons();drawSound();menu()
if(!calm){let f=0;setInterval(()=>{if(state==='home'&&!document.hidden&&!pop.open)Art.boss(king,f^=1,true)},175)}
})();
