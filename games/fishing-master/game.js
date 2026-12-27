'use strict';
const $=id=>document.getElementById(id), pad=n=>String(n).padStart(2,'0');
const lake=$('lake'),pop=$('pop'),act=$('action'),key='localFish_v1';
const fish=['피라미','버들붕어','은어','쏘가리','산천어','무지개송어','잉어','메기','비단잉어','황금 대어'];
const places=['버들 개울','연꽃 둠벙','구름 여울','바위 소','단풍 계곡','물안개 호수','갈대 만','노을 늪','진홍 연못','왕관 호수'];
const lengths=[11,16,23,32,39,48,62,77,90,128];
const tips=['손가락만 한 녀석이 기세는 대어네!','수초 틈에 숨은 보석을 건졌다!','은빛 비늘에 햇살이 반짝!','바위 밑 매복의 달인을 낚았다!','계곡의 날쌘돌이도 여기까지!','물 위를 날던 무지개가 내 손에!','뜰채가 휘청, 팔뚝이 묵직!','수염 길이만큼 끈질긴 녀석!','연못의 꽃을 낚았다!','왕관까지 딸려 왔다!'];
let data={level:0,best:0,records:Array(10).fill(0),muted:false},storageOK=true;
try{
 const d=JSON.parse(localStorage.getItem(key));
 if(d&&Array.isArray(d.records)&&d.records.length===10){
  data.level=Math.min(10,Math.max(0,Math.floor(+d.level||0)));data.best=Math.max(0,+d.best||0);
  data.records=d.records.map(n=>Math.max(0,Number(n)||0));data.muted=!!d.muted
 }
}catch{storageOK=false}
let note;
function notice(text){clearTimeout(note);$('notice').textContent=text;note=setTimeout(()=>$('notice').textContent='',2600)}
function persist(){
 try{localStorage.setItem(key,JSON.stringify(data))}catch{storageOK=false}
 if(!storageOK)notice('이 브라우저에서는 기록이 임시로만 유지돼요.')
}
let sound;
function unlock(){
 if(data.muted)return;
 try{sound??=new AudioContext();if(sound.state==='suspended')sound.resume().catch(()=>{})}catch{}
}
function fx(freq,end,dur=.1,volume=.065,type='sine',delay=0){
 if(data.muted||!sound)return;
 const t=sound.currentTime+delay,o=sound.createOscillator(),g=sound.createGain();
 o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);o.type=type;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 o.connect(g);g.connect(sound.destination);o.start(t);o.stop(t+dur+.02)
}
document.addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('#action,#audio')){unlock();fx(450,700,.07)}},true);
function speaker(){
 $('audio').setAttribute('aria-label',data.muted?'소리 켜기':'소리 끄기');
 $('audio').querySelector('use').setAttribute('href',data.muted?'#i-off':'#i-speaker')
}
$('audio').onclick=()=>{data.muted=!data.muted;persist();speaker();unlock();fx(620,930)};
speaker();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let s={phase:'home',id:0},back,clock=0,last=performance.now(),lastPaint=-100,hold=null,chain=0,infinite=false,won=false,cm=0,record=false;
function resize(){
 let w=lake.clientWidth,h=lake.clientHeight;if(!w||!h)return;
 let scale=Math.max(1,w/580,h/335,Math.min(w,h)/218);
 s.side=w/h>=1.15&&h<=730;lake.width=Math.round(w/scale);lake.height=Math.round(h/scale);
 back=art.landscape(lake.width,lake.height,s.phase==='home'?0:s.id+1);
 art.scene(lake,back,clock,s)
}
new ResizeObserver(resize).observe(lake);
function release(){hold=null;act.classList.remove('down')}
function screen(name){
 release();
 if(pop.open)pop.close();
 for(let k of ['home','play','finish'])$(k).hidden=k!==name;
 $('top').hidden=name==='finish';$('pause').hidden=name!=='play';$('book').hidden=name!=='home';
 document.activeElement?.blur()
}
function home(){
 s={phase:'home',id:0};screen('home');resize();
 $('level').textContent=data.level===10?'완주':'STAGE '+pad(data.level+1);
 $('best').textContent='최고 '+data.best+'연속';
 $('count').textContent=data.records.filter(Boolean).length+'/10'
}
$('logo').getContext('2d').drawImage(art.title,0,0);
function popup(title,html){
 release();$('heading').textContent=title;$('body').innerHTML=html;
 pop.showModal();pop.querySelector('.paper').scrollTop=0
}
$('close').onclick=()=>pop.close();
pop.onclose=()=>{last=performance.now();release()};
$('help').onclick=()=>popup('낚시 방법','<ol><li><b>낚싯줄 던지기</b>버튼을 누르거나 스페이스 키를 눌러 찌를 던져요.</li><li><b>느낌표가 뜨면 챔질!</b>찌가 잠길 때 한 번 더 눌러요. 너무 이르면 물고기가 도망가요.</li><li><b>누르면 감고, 떼면 풀기</b>장력 바늘을 초록 구간에 두고 남은 거리를 0으로 줄여요. 양 끝에 닿으면 실패! 돌진할 때는 손을 떼세요.</li></ol><p>무한 모드는 한 번 놓치면 연속 기록이 끝나요.</p><button class="gold" onclick="this.closest(\'dialog\').close()">확인</button>');
function pause(){
 if(pop.open||$('play').hidden)return;
 popup('잠시 쉬기','<p>찌도 잠시 멈췄어요.</p><button class="gold" id="resume">계속 낚기</button><button class="plain" id="quit">이번 판을 끝내고 처음으로</button>');
 $('resume').onclick=()=>pop.close();$('quit').onclick=home
}
$('pause').onclick=pause;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('blur',release);
function list(book){
 popup(book?'물고기 도감':'낚시터 선택','<p>'+(book?'잡은 어종 '+data.records.filter(Boolean).length+' / 10 · 내 최대 길이':'캠페인 '+data.level+' / 10 단계 완료')+'</p><div class="grid"></div>');
 fish.forEach((name,i)=>{
  let b=document.createElement(book?'div':'button'),locked=book?!data.records[i]:i>data.level;
  if(book){
   b.innerHTML='<canvas width="110" height="76" class="'+(locked?'unknown':'')+'"></canvas><b>'+(locked?'???':name)+'</b><br><small>'+(locked?'STAGE '+pad(i+1):data.records[i].toFixed(1)+' cm')+'</small>';
   b.querySelector('canvas').getContext('2d').drawImage(art.sprites[i],0,0)
  }else{
   b.innerHTML='<small>'+(i<data.level?'✓ ':i===9?'BOSS ':'')+'STAGE '+pad(i+1)+'</small>'+places[i]+'<span>'+(locked?'잠김':name)+'</span>';
   b.disabled=locked;b.onclick=()=>start(i,false)
  }
  pop.querySelector('.grid').append(b)
 })
}
$('campaign').onclick=()=>list(false);$('book').onclick=()=>list(true);
$('endless').onclick=()=>{chain=0;start(Math.floor(Math.random()*4),true)};
function cue(text,label,alert=false){
 if($('cue').textContent!==text)$('cue').textContent=text;
 $('cue').classList.toggle('alert',alert);
 if(act.firstChild.textContent!==label)act.firstChild.textContent=label
}
function start(id,loop){
 infinite=loop;
 const power=loop?Math.min(15,chain*.85+id*.32):id;
 s={phase:'ready',elapsed:0,id,power,tension:42,remaining:1,meters:5+power*.83,time:15+power*.95+Math.max(0,power-9)*1.6,tick:0};
 screen('play');resize();
 $('mission').firstElementChild.textContent=loop?'무한 · '+chain+'연속':(id===9?'BOSS · ':'')+'STAGE '+pad(id+1);
 $('target').textContent=places[id]+' · '+fish[id];
 $('meter').hidden=true;
 cue('찌가 잠기고 ! 가 뜨면 챔질하세요','낚싯줄 던지기')
}
function down(token){
 if(pop.open||hold||$('play').hidden)return;
 unlock();hold=token;act.classList.add('down');
 if(s.phase==='ready'){
  s.phase='cast';s.elapsed=0;s.wait=1.5+Math.random()*2;
  fx(780,160,.36,.05,'triangle');cue('아직이에요. 느낌표를 기다려요','입질 기다리는 중')
 }else if(s.phase==='cast')finish(false,'너무 빨랐어요!','찌 위에 느낌표가 뜬 뒤 챔질해 보세요.');
 else if(s.phase==='bite'){
  s.phase='fight';s.elapsed=0;s.burstAt=2.5+Math.random();s.burstEnd=0;
  fx(215,880,.16,.09,'triangle');$('meter').hidden=false;hud()
 }
}
act.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary||hold)return;
 e.preventDefault();act.setPointerCapture(e.pointerId);down(e.pointerId)
};
for(let ev of ['pointerup','pointercancel','lostpointercapture'])act.addEventListener(ev,e=>{if(hold===e.pointerId)release()});
act.oncontextmenu=e=>e.preventDefault();
act.onclick=e=>{if(e.detail===0&&!hold){down('accessible');release()}};
document.addEventListener('keydown',e=>{
 if(pop.open)return;
 if(e.code==='Escape'){e.preventDefault();pause();return}
 if(e.code!=='Space'&&e.code!=='Enter')return;
 if(e.target.closest?.('button')&&e.target!==act&&(e.code==='Enter'||$('play').hidden))return;
 e.preventDefault();if(e.repeat)return;
 if(!$('play').hidden)down(e.code);
 else if(e.code==='Enter'){if(s.phase==='home')$('campaign').click();else $('next').click()}
});
document.addEventListener('keyup',e=>{if(hold===e.code){e.preventDefault();release()}});
function hud(){
 $('distance').textContent=(s.remaining*s.meters).toFixed(1)+' m';
 $('timer').textContent=Math.ceil(s.time)+'초';
 $('progress').style.transform='scaleX('+(1-s.remaining)+')';
 $('needle').style.left=s.tension+'%';
 const text=s.tension>77?'줄 끊겨요! 손을 떼세요':s.tension<22?'줄이 느슨해요! 꾹 누르세요':s.burstEnd>s.elapsed?(s.id===9?'왕의 돌진! 손을 떼세요':'돌진 중! 잠시 손을 떼세요'):s.burstAt-s.elapsed<.65?'곧 돌진! 장력을 낮춰요':hold?'초록 구간에서 감는 중!':'눌러서 감고, 떼서 풀어요';
 cue(text,hold?'감는 중 · 떼면 풀기':'꾹 눌러 릴 감기',s.tension>77||s.tension<22||s.burstEnd>s.elapsed)
}
function fight(dt){
 const p=s.power;
 s.time-=dt;
 if(s.elapsed>=s.burstAt){
  s.burstEnd=s.elapsed+.6+Math.min(p,9)*.023+(s.id===9?.12:0);s.burstAt=s.elapsed+Math.max(3.65,4.35-p*.077)+Math.random()*.7;
  fx(200,110,.27,.065,'triangle')
 }
 let rush=s.burstEnd>s.elapsed;
 let pull=3*Math.sin(s.elapsed*4.4)+2*Math.sin(s.elapsed*2.7)+ (rush?18+p*1.17+(s.id===9?5:0):0);
 s.tension+=dt*((hold?26+1.65*p:-23-1.23*p)+pull);
 if(hold){
  let safe=s.tension>=22&&s.tension<=75;
  s.remaining-=dt*(safe?1:.32)/(2.25+p*.34)*(rush?.62:1);
  if(s.elapsed>s.tick){fx(830,410,.044,.024,'triangle');s.tick=s.elapsed+.108}
 }else s.remaining=Math.min(1,s.remaining+dt*(rush?.042:.012));
 if(s.tension>=100)return finish(false,'줄이 끊어졌어요','바늘이 빨간 구간에 닿기 전에 손을 떼세요.');
 if(s.tension<=0)return finish(false,'바늘이 빠졌어요','파란 구간에 들어가면 다시 꾹 눌러 감아요.');
 if(s.time<=0)return finish(false,'시간이 다 됐어요','초록 구간에서 감아야 더 빨리 당길 수 있어요.');
 if(s.remaining<=0)return finish(true);
 hud()
}
function update(dt){
 s.elapsed+=dt;
 if(s.phase==='cast'&&s.elapsed>=s.wait){
  s.phase='bite';s.elapsed=0;
  cue('지금! 한 번 더 누르세요','챔질!',true);fx(410,1300,.19,.11);fx(820,1600,.11,.07,'sine',.13)
 }else if(s.phase==='bite'&&s.elapsed>Math.max(.78,1.96-s.power*.106))finish(false,'입질을 놓쳤어요','느낌표가 보이면 바로 눌러 챔질하세요.');
 else if(s.phase==='fight')fight(dt)
}
function frame(now){
 let dt=Math.max(0,Math.min(.12,(now-last)/1000));last=now;
 if(!pop.open&&s.phase!=='result'){
  if(!reduced.matches)clock+=dt;
  if(['cast','bite','fight'].includes(s.phase))update(dt);
  if(back&&now-lastPaint>(s.phase==="home"?48:31)&&(!reduced.matches||s.phase!=='home')){
   art.scene(lake,back,clock,s);lastPaint=now
  }
 }
 requestAnimationFrame(frame)
}
function finish(ok,title,reason){
 won=ok;s.phase='result';screen('finish');
 let id=s.id;
 if(ok){
  if(infinite){chain++;data.best=Math.max(chain,data.best)}else data.level=Math.max(data.level,id+1);
  cm=+(lengths[id]*(.84+Math.random()*.43)).toFixed(1);record=cm>data.records[id];
  data.records[id]=Math.max(cm,data.records[id]);persist();
  fx(340,1150,.34,.12,'triangle');fx(1500,2100,.26,.05,'sine',.13)
 }else fx(285,70,.38,.11,'triangle');
 $('resultTag').textContent=infinite?'무한 모드 · '+chain+'연속 성공':'STAGE '+pad(id+1)+' · '+places[id];
 $('headline').textContent=ok?(id===9&&!infinite?'캠페인 완주!':fish[id]+' 낚았다!'):title;
 $('catch').hidden=!ok;$('save').hidden=!ok;
 if(ok){
  const ctx=$('catch').getContext('2d');ctx.clearRect(0,0,110,76);ctx.drawImage(art.sprites[id],0,0)
 }
 $('size').textContent=ok?(id===9&&!infinite?'황금 대어 ':'')+cm.toFixed(1)+' cm':'';
 $('message').textContent=ok?(record?'어종 최고 기록! ':'')+tips[id]:reason;
 $('next').textContent=!ok?(infinite?'새 기록 도전':'다시 도전'):infinite?'다음 물고기':id===9?'도감 확인':'다음 낚시터  ›'
}
$('return').onclick=home;
$('next').onclick=()=>{
 if(!won&&infinite)return $('endless').click();
 if(won&&!infinite&&s.id===9){home();list(true);return}
 let id=infinite?(chain%5===4?9:(s.id+1+Math.floor(Math.random()*8))%9):s.id+Number(won);
 start(id,infinite)
};
function certificate(){
 const a=document.createElement('canvas');a.width=1080;a.height=1350;
 const c=a.getContext('2d'),navy='#102941';
 c.imageSmoothingEnabled=false;
 function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function text(str,y,size,color=navy){c.font='900 '+size+'px system-ui, sans-serif';c.textAlign='center';c.fillStyle=color;c.fillText(str,540,y,930)}
 box(0,0,1080,1350,navy);box(22,22,1036,1306,'#f9b940');box(32,32,1016,1286,'#fff6d8');
 box(56,56,968,1238,navy);box(60,60,960,1230,'#fff6d8');
 text('◆   우리 동네 낚시터   ◆',147,38,'#176678');text('강태공 인증서',274,94);
 c.drawImage(art.landscape(240,137,s.id+1),60,339,960,548);
 c.drawImage(art.sprites[s.id],155,346,770,532);
 box(60,339,960,6,navy);box(60,881,960,6,navy);
 text(fish[s.id]+'   '+cm.toFixed(1)+' cm',1007,78,'#a74114');
 text(infinite?'무한 모드  ·  '+chain+'연속 성공':'STAGE '+pad(s.id+1)+'  ·  '+places[s.id]+' 정복',1093,46);
 text('도감 '+data.records.filter(Boolean).length+' / 10     |     최고 '+data.best+'연속',1170,37,'#176678');
 const d=new Date();text([d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join(' . '),1250,32);
 return a
}
$('save').onclick=()=>{
 const link=document.createElement('a');link.href=certificate().toDataURL('image/png');
 link.download='강태공인증서_'+fish[s.id]+'_'+cm.toFixed(1)+'cm.png';document.body.append(link);link.click();link.remove()
};
home();requestAnimationFrame(frame);
