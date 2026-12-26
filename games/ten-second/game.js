'use strict';
const $=id=>document.getElementById(id);
const modes=[...$('modes').children], level=['순한맛','매운맛','지옥맛'];
const clockCtx=$('clock').getContext('2d');
let mode=1, phase='idle',round,previous,frame,origin,visible={},lastText='',toastUntil=0;
// All scores, goals and tolerances use the same displayed hundredths.
const levels=[
 [300,35,'눈으로 맞추기'],
 [500,30,'숫자 실종'],
 [700,25,'엄마의 톡'],
 [750,22,'배터리 1%'],
 [800,20,'엇박자 시계'],
 [850,18,'기우뚱 화면'],
 [900,16,'도망가는 버튼'],
 [930,14,'멈춤 버튼 셋'],
 [960,12,'거짓 카운트'],
 [1000,10,'방해 총공세']
].map(([target,limit,title],i)=>({lv:i+1,target,limit,title}));
const format=cs=>(cs/100).toFixed(2);
const errorText=diff=>(diff>0?'+':'')+format(diff)+'초';
const sessionScores=new Map();
function read(key){
 if(sessionScores.has(key))return sessionScores.get(key);
 try{return localStorage.getItem('chaos-'+key)}
 catch{return null}
}
function store(key,v){
 try{localStorage.setItem('chaos-'+key,v);sessionScores.delete(key)}
 catch{
 sessionScores.set(key,String(v));
 $('storageHint').textContent='저장 공간을 쓸 수 없어 진도는 이 탭을 새로고침할 때까지만 유지돼요.'
 }
}
function stars(stage,score){
 if(score===null)return 0;
 const error=Math.abs(score-stage.target);
 return error>stage.limit?0:error<=5?3:error*3<=stage.limit*2?2:1
}
function bestStars(stage){return stars(stage,read('lv'+stage.lv))}
function cleared(){
 const n=levels.findIndex(s=>!bestStars(s));
 return n<0?levels.length:n
}
const stageName=n=>'LV.'+n;
const starText=n=>'★'.repeat(n)+'☆'.repeat(3-n);
let lv=Math.min(cleared()+1,levels.length); // 0 is free play
let resume=lv;
const controls=[...modes,$('campaign'),$('free'),$('route')];
function select(n,next=lv){
 if(phase!=='idle'||next<0||next>levels.length||next>cleared()+1)return;
 mode=n;lv=next;if(lv)resume=lv;
 modes.forEach((b,i)=>b.setAttribute('aria-pressed',i===mode));
 $('campaign').setAttribute('aria-pressed',!!lv);
 $('free').setAttribute('aria-pressed',!lv);
 $('route').hidden=!lv;$('modes').hidden=!!lv;
 const stage=levels[lv-1],best=read(lv?'lv'+lv:'best'+n);
 $('record').textContent=best?format(+best)+'초':'--.--초';
 $('target').textContent=format(stage?.target??1000)+'초';
 $('limit').textContent=stage?'±'+format(stage.limit)+'초 이내':'3.5초 뒤 숫자 가림';
 if(!stage)return;
 const done=cleared(),rating=bestStars(stage);
 $('mission').textContent=stageName(lv)+'  '+stage.title;
 $('stars').textContent=rating?starText(rating):'';
 $('route').setAttribute('aria-label',stageName(lv)+' '+stage.title+', '+done+'단계 클리어. 레벨 선택');
 $('steps').replaceChildren(...levels.map(s=>{
 const step=document.createElement('i');
 step.classList.toggle('passed',s.lv<=done);
 step.classList.toggle('current',s.lv===lv);
 return step
 }))
}
$('campaign').onclick=()=>{select(mode,resume);$('campaign').blur()};
$('free').onclick=()=>{select(mode,0);$('free').blur()};
$('route').onclick=()=>{
 const done=cleared();
 $('tally').textContent=(done===10?'ALL CLEAR':done+' / 10 클리어')+'　★ '+levels.reduce((sum,s)=>sum+bestStars(s),0)+' / 30';
 $('map').replaceChildren(...levels.map(s=>{
 const button=document.createElement('button'),rating=bestStars(s);
 button.disabled=s.lv>done+1;
 button.setAttribute('aria-pressed',s.lv===lv);
 button.innerHTML='<b>'+stageName(s.lv)+'</b><span></span><strong>'+s.title+'</strong><small>'+format(s.target)+'초　±'+format(s.limit)+'초</small>';
 const status=button.querySelector('span');
 if(button.disabled){
 const lock=document.createElement('canvas');icon(lock,'lock');
 lock.setAttribute('role','img');lock.setAttribute('aria-label','잠김');status.append(lock)
 }else{
 status.textContent=rating?starText(rating):'도전';
 button.onclick=()=>{$('levels').close();select(mode,s.lv);$('start').focus({preventScroll:true})}
 }
 return button
 }));
 $('levels').showModal()
};
$('levels').querySelector('.close').onclick=()=>$('levels').close();
let timeline,track;
let audio,muted=read('mute')==='true',voice;
function prepare(){
 if(muted)return;
 try{
 if(!audio)audio=new AudioContext();
 if(audio.state==='suspended')audio.resume().catch(()=>{});
 if(window.speechSynthesis)voice=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('ko'))
 }catch{}
}
function note(hz,seconds,delay=0,type='sine',gain=.08){
 if(muted||!audio)return;
 const osc=audio.createOscillator(),env=audio.createGain(),start=audio.currentTime+delay;
 osc.type=type;osc.frequency.value=hz;
 env.gain.setValueAtTime(.0001,start);env.gain.exponentialRampToValueAtTime(gain,start+.004);
 env.gain.exponentialRampToValueAtTime(.0001,start+seconds);
 osc.connect(env).connect(track||audio.destination);osc.start(start);osc.stop(start+seconds+.01)
}
// Pre-schedule ticks on the audio clock. Slow paints cannot drop individual beats.
function cancelTrack(){
 if(track){track.disconnect();track=null}
}
function queueTicks(){
 cancelTrack();
 if(!audio||muted||!['play','replay'].includes(phase))return;
 track=audio.createGain();track.connect(audio.destination);
 const offset=(performance.now()-origin)/1000;
 for(const e of round.events){
 if(e.type!=='tick'||e.at/1000<=offset)continue;
 const delay=e.at/1000-offset;
 note(1270,.065,delay,'triangle',.16);note(630,.038,delay)
 }
}
// A tiny robot voice for 구 / 십 on devices without a Korean speech pack.
function robot(ten){
 if(!audio||!track)return;
 const t=audio.currentTime,lead=ten?.13:.035,span=ten?.19:.32;
 const consonant=audio.createBufferSource(),data=audio.createBuffer(1,Math.floor(audio.sampleRate*lead),audio.sampleRate);
 const samples=data.getChannelData(0);
 for(let i=0;i<samples.length;i++)samples[i]=(Math.random()-.5)*.22;
 consonant.buffer=data;
 const hiss=audio.createBiquadFilter();hiss.type='bandpass';hiss.frequency.value=ten?4700:1600;
 consonant.connect(hiss).connect(track);consonant.start(t);
 const source=audio.createOscillator();source.type='sawtooth';
 source.frequency.setValueAtTime(ten?252:182,t+lead);
 source.frequency.linearRampToValueAtTime(ten?190:214,t+lead+span);
 for(const [freq,gain] of (ten?[[305,.42],[2350,.35],[3100,.22]]:[[380,.68],[880,.32],[2280,.09]])){
 const f=audio.createBiquadFilter(),vol=audio.createGain();
 f.type='bandpass';f.frequency.value=freq;f.Q.value=5;
 vol.gain.setValueAtTime(.001,t+lead);vol.gain.linearRampToValueAtTime(gain,t+lead+.023);
 vol.gain.setValueAtTime(gain,t+lead+span-(ten?.022:.09));
 vol.gain.linearRampToValueAtTime(0,t+lead+span);source.connect(f).connect(vol).connect(track)
 }
 source.start(t+lead);source.stop(t+lead+span)
}
function noise(type){
 if(muted)return;

 if(type==='chat'){note(880,.27);note(1250,.25,.085)}
 if(type==='battery'||type==='trap'){note(175,.14,0,'square',.04);note(135,.22,.13,'square',.04)}
 if(type==='nine'||type==='ten'){
 note(type==='nine'?690:920,.23,0,'square',.04);
 if(!voice)robot(type==='ten');
 else{
 const say=new SpeechSynthesisUtterance(type==='nine'?'구!':'십! 지금 눌러!');
 say.voice=voice;say.lang='ko-KR';say.rate=1.25;speechSynthesis.speak(say)
 }
 }
}
function silence(){cancelTrack();if(voice)window.speechSynthesis.cancel()}
function soundIcon(){
 const text=muted?'소리 켜기':'소리 끄기';
 $('sound').title=text;$('sound').setAttribute('aria-label',text);
 icon($('sound').firstElementChild,muted?'muted':'speaker')
}
$('sound').onclick=e=>{
 muted=!muted;store('mute',muted);soundIcon();
 if(muted){silence();if(audio)audio.suspend().catch(()=>{})}
 else{prepare();queueTicks();note(840,.1)}
 e.currentTarget.blur()
};
modes.forEach((b,i)=>b.onclick=()=>{select(i);prepare();note(610+i*120,.1);b.blur()});
$('help').onclick=()=>{if(phase==='idle')$('guide').showModal()};
document.querySelectorAll('#guide button').forEach(b=>b.onclick=()=>{$('guide').close();$('start').focus({preventScroll:true})});
$('guide').onclose=()=>$('help').blur();
const names={blind:'숫자 가리기',chat:'엄마의 톡',battery:'배터리 경고',nine:'거짓 카운트',ten:'거짓 카운트',tilt:'화면 기울기',move:'도망가는 버튼',fakes:'가짜 멈춤',rhythm:'박자 교란'};
const random=(a,b)=>Math.floor(a+Math.random()*(b-a));
function schedule(){
 const events=[];
 const add=(type,at,len)=>events.push({type,at,end:at+len});
 const count=at=>{add('nine',at,670);add('ten',at+670,1050)};
 if(lv){
 // Introduce one trick per level, then vary the finale on each attempt.
 const goal=levels[lv-1].target*10;
 const jitter=()=>lv===10?random(-160,161):0;
 if(lv>=2)add('blind',lv===2?2600:3000,60000);
 if(lv>=3)add('chat',3150+jitter(),1650);
 if(lv>=4)add('battery',goal-2900+jitter(),1460);
 if(lv>=5)add('rhythm',3800,56000);
 if(lv>=6)add('tilt',goal-1980+jitter(),1180);
 if(lv>=7)add('move',goal-1250+jitter(),1020);
 if(lv>=8)add('fakes',goal-1080+jitter(),2100);
 if(lv>=9)count(5010+jitter());
 if(lv===10)add('chat',random(8080,8580),1770);
 }else{
 add('blind',3500,60000);
 if(mode){
 add('rhythm',3800,56000);
 if(mode===1){
 add('chat',3680,1750);count(5350);add('battery',7200,1540);
 add('tilt',8050,1180);add('move',8610,1000);add('fakes',8960,2100)
 }else{
 const group=['battery','ten','battery','ten'];
 if(Math.random()<.5)group.reverse();
 group.forEach((k,i)=>{const at=3650+i*1830+random(0,120);k==='ten'?count(at):add(k,at,1460)});
 add('chat',random(3500,4600),1650);add('chat',random(7100,8600),1650);
 for(let i=0;i<2;i++){
 add('tilt',random(4200,5650)+i*3400,1180);add('move',random(4500,5700)+i*3550,1050);
 add('fakes',random(5100,5980)+i*3320,1950)
 }
 }
 }
 }
 const tricky=lv?lv>=5:mode!==0,chaotic=lv?lv===10:mode===2;
 let beat=1000;
 while(beat<60000){
 add('tick',beat,95);
 beat+=!tricky||beat<3000?1000:chaotic?random(570,1230):beat<6500?855:1110;
 }
 return events.sort((a,b)=>a.at-b.at)
}
function display(cs){
 const text=format(cs).padStart(5,'0');
 if(text===lastText)return;
 lastText=text;dial(clockCtx,text);$('time').textContent=text+'초'
}
function show(k,on){
 if(visible[k]===on)return;
 visible[k]=on;
 if(k==='blind'){
 $('blind').hidden=!on;$('machine').classList.toggle('masked',on);
 $('time').textContent=on?'숫자가 가려졌어요':'';
 }
 if(['chat','battery','fakes'].includes(k))$(k).hidden=!on;
 if(k==='tilt')$('machine').style.transform=on?'rotate('+round.dir*3.5+'deg)':'';
 if(k==='move')$('start').style.transform=on?'translateX('+round.dir*6+'%)':'';
}
function render(ms){
 const current=new Set();
 for(const e of round.events){
 if(e.at>ms)break;
 if(!e.seen){
 e.seen=true;
 if(e.end>ms){noise(e.type);if(names[e.type]&&(e.type!=='rhythm'||!muted))round.seen.add(names[e.type])}
 }
 if(e.end>ms&&!e.closed)current.add(e.type)
 }
 for(const k of ['blind','chat','battery','fakes','tilt','move'])show(k,current.has(k));
 const bait=current.has('ten')?'10!! 지금 눌러!!':current.has('nine')?'9…':'';
 if($('bait').textContent!==bait){$('bait').textContent=bait;$('bait').hidden=!bait}
 
 if(ms>=toastUntil&&$('toast').textContent)$('toast').textContent='';
}
function loop(){
 const ms=performance.now()-origin;
 if(phase==='replay'){
 while(round.hitIndex<previous.hits.length&&previous.hits[round.hitIndex].ms<=ms){
 const hit=previous.hits[round.hitIndex++];trap(hit.k,hit.ms)
 }
 if(ms>=previous.ms){cleanup();showResult();return}
 }else if(ms>=60000){stop(60000);return}
 render(ms);
 const end=phase==='replay'?previous.ms:60000;
 let next=end;
 for(const e of round.events){
 if(e.type==='tick')continue;
 if(e.at>ms)next=Math.min(next,e.at);
 if(e.end>ms)next=Math.min(next,e.end);
 }
 if(phase==='replay'&&previous.hits[round.hitIndex])next=Math.min(next,previous.hits[round.hitIndex].ms);
 if(toastUntil>ms)next=Math.min(next,toastUntil);
 timeline=setTimeout(loop,Math.max(1,Math.ceil(next+origin-performance.now())))
}
function animateDigits(){
 const ms=performance.now()-origin;
 if(ms>=round.hideAt)return;
 display(Math.max(0,Math.floor(ms/10)));
 frame=requestAnimationFrame(animateDigits)
}
function start(replay=false,now=performance.now()){
 if(phase!=='idle')return;
 origin=now;phase=replay?'replay':'play';prepare();
 round={events:replay?previous.events.map(({type,at,end})=>({type,at,end})):schedule(),hits:[],hitIndex:0,seen:new Set(),dir:replay?previous.dir:(lv?lv===10:mode===2)&&Math.random()<.5?-1:1};
 round.hideAt=round.events.find(e=>e.type==='blind')?.at??Infinity;
 document.body.classList.add('playing');
 $('help').disabled=true;controls.forEach(b=>b.disabled=true);
 $('state').textContent=replay?'REPLAY':'RUNNING';
 $('start').lastElementChild.textContent=replay?'리플레이 종료':'멈추기';
 icon($('start').firstElementChild,'stop');
 queueTicks();note(780,.1);animateDigits();loop()
}
function cleanup(){
 clearTimeout(timeline);cancelAnimationFrame(frame);silence();toastUntil=0;$('toast').textContent='';
 for(const k of Object.keys(visible))show(k,false);
 $('bait').hidden=true;$('bait').textContent='';
 document.body.classList.remove('playing');
 $('help').disabled=false;controls.forEach(b=>b.disabled=false);
 $('start').style.transform='';$('start').lastElementChild.textContent='시작하기';
 icon($('start').firstElementChild,'play');$('state').textContent='READY';
 phase='idle';lastText='';display(0);select(mode)
}
function trap(k,ms){
 const e=round.events.find(e=>e.type===k&&e.at<=ms&&e.end>=ms&&!e.closed);
 if(!e)return;
 e.closed=true;round.hits.push({k,ms});
 $('toast').textContent='낚였다! 아직 시간이 가는 중…';toastUntil=ms+1260;
 noise('trap')
}
for(const k of ['battery','fakes'])$(k).onclick=e=>{
 if(e.target.closest('button')&&phase==='play'){trap(k,performance.now()-origin);clearTimeout(timeline);loop()}
};
function grade(cs,target){
 const delta=Math.abs(cs-target);
 return delta<=5?'인간 원자시계':delta<=15?'시간의 지배자':delta<=35?'타이밍 고수':delta<=75?'아차상':delta<=150?'흔들린 시간 감각':'훼이크 먹잇감'
}
function stop(ms){
 const cs=Math.round(ms/10),stage=levels[lv-1],target=stage?.target??1000;
 const hit=round.hits.map(h=>names[h.k]),active=round.events.filter(e=>e.seen&&!e.closed&&e.at<=ms&&ms<e.end&&['nine','ten','chat','battery','fakes','move','tilt'].includes(e.type));
 const focus=active.find(e=>e.type==='ten')||active.at(-1);
 const key=lv?'lv'+lv:'best'+mode,best=read(key),rating=stage?stars(stage,cs):0;
 previous={...round,ms,cs,mode,lv,target,rating,hit,focus:focus&&names[focus.type],grade:grade(cs,target)};
 if(best===null||Math.abs(cs-target)<Math.abs(+best-target))store(key,cs);
 cleanup();note(rating||Math.abs(cs-target)<=5?1200:430,.32);
 makeCard(previous);showResult()
}
function showResult(){
 phase='result';
 const next=previous.rating&&lv<levels.length;
 $('again').lastElementChild.textContent=next?'다음 레벨':lv===10&&previous.rating?'레벨 선택':'다시 도전';
 icon($('again').firstElementChild,previous.rating?'play':'retry');
 $('improve').hidden=!previous.rating;
 $('result').showModal();
 $('again').focus({preventScroll:true})
}
function input(now){
 if($('guide').open||$('levels').open)return;
 if(phase==='play')stop(Math.min(60000,Math.max(0,now-origin)));
 else if(phase==='idle')start(false,now);
 else if(phase==='replay'){cleanup();showResult()}
}
// Use the input timestamp so a busy animation frame cannot change a close call.
function stamp(e){const now=performance.now();return e.timeStamp>0&&e.timeStamp<=now&&now-e.timeStamp<1000?e.timeStamp:now}
$('start').addEventListener('pointerdown',e=>{
 if(e.isPrimary&&e.button===0){e.preventDefault();input(stamp(e))}
});
$('start').onclick=e=>{if(e.detail===0)input(stamp(e))};
window.addEventListener('keydown',e=>{
 if(e.code!=='Space'||e.altKey||e.ctrlKey||e.metaKey||($('guide').open||$('levels').open))return;
 if(e.repeat){e.preventDefault();return}
 if(phase==='result'||(phase==='idle'&&e.target.closest('button')&&e.target!==$('start')))return;
 e.preventDefault();input(stamp(e))
});
$('result').onclose=()=>{if(phase==='result'&&!$('result').open)phase='idle'};
function exitResult(){phase='idle';$('result').close();$('start').focus({preventScroll:true})}
$('result').querySelector('.close').onclick=exitResult;
$('improve').onclick=()=>{exitResult();start()};
$('again').onclick=()=>{
 exitResult();
 if(!previous.rating)start();
 else if(lv===levels.length)$('route').click();
 else select(mode,lv+1)
};
$('replay').onclick=()=>{exitResult();start(true)};
function makeCard(r){
 const canvas=$('card'),c=canvas.getContext('2d'),diff=r.cs-r.target,delta=errorText(diff);
 const stage=levels[r.lv-1],goal=format(r.target)+'초';
 const verdict=!stage?level[r.mode]:!r.rating?stageName(r.lv)+' 실패':r.lv===10?'ALL CLEAR':stageName(r.lv)+' 돌파';
 const subtitle=stage?'목표 '+goal+'   /   ±'+format(stage.limit)+'초 이내':verdict+'   /   목표 '+goal;
 const attack=[...new Set(r.hit)];
 const advice=r.ms>=60000?'60초가 지나 자동 종료됐어요':r.focus?'멈춘 순간  ·  '+r.focus+' 진행 중':!diff?'정확히 '+goal+'! 소수점까지 완벽해요':Math.abs(diff)<=5?'오차 ±0.05초 안에 들어왔어요!':diff<0?format(-diff)+'초만 더 버텼다면!':format(diff)+'초만 더 빨리 눌렀다면!';
 const history=attack.length?attack.join(' · ')+'  ('+r.hit.length+'회)':'없음';
 const avoided=[...r.seen].filter(n=>!attack.includes(n));
 canvas.setAttribute('aria-label',['10초 챌린지 기록증',verdict,subtitle,r.rating?'별 '+r.rating+'개':'',r.grade,format(r.cs)+'초','오차 '+delta,advice,'누른 함정 '+history,'등장한 다른 방해 '+(avoided.join(', ')||'없음')].filter(Boolean).join('. '));
 c.save();c.scale(4,4);skyline(c,270,338);c.restore();
 const fade=c.createLinearGradient(0,0,0,1350);fade.addColorStop(0,'#241d4800');fade.addColorStop(1,'#241d48');rect(c,fade,0,0,1080,1350);
 function label(str,y,size,color=snow,weight=800,max=950){
 c.textAlign='center';c.font=weight+' '+size+'px system-ui, "Noto Sans CJK KR",sans-serif';c.fillStyle=color;c.fillText(str,540,y,max)
 }
 label('10초 챌린지 기록증',118,60,gold);
 sprite(c,'star',189,65,7,gold);sprite(c,'star',842,65,7,gold);
 if(stage){
 sprite(c,'imp',444,159,6);
 sprite(c,'bolt',350,198,8);sprite(c,'star',664,251,8,mint);
 label(verdict,443,109,r.rating?mint:'#ff89ac',950);
 label((r.rating?starText(r.rating)+'   ':'')+r.grade,525,55,gold);
 }else{
 sprite(c,'imp',412,169,8);
 sprite(c,'bolt',303,232,9);sprite(c,'star',691,282,10,mint);
 label(r.grade,495,84,snow,950);
 }
 label(subtitle,stage?591:572,43,'#e1c9ff');
 rect(c,'#8264c6',69,626,942,310);rect(c,'#11132b',75,632,930,298);
 const timer=document.createElement('canvas');timer.width=125;timer.height=33;
 dial(timer.getContext('2d'),format(r.cs).padStart(5,'0'));
 c.imageSmoothingEnabled=false;c.drawImage(timer,165,652,750,198);
 label('오차  '+delta,897,49,gold);
 label(advice,1016,44,snow);
 for(let x=80;x<1000;x+=27)rect(c,'#8269b0',x,1063,14,4);
 label('누른 함정   '+history,1140,43,'#ff9ecf',800,928);
 label('그 외 등장한 방해',1210,36,'#c6b2f4');
 if(avoided.length>4){
 label(avoided.slice(0,4).join(' · '),1265,38,snow,700,922);
 label(avoided.slice(4).join(' · '),1319,38,snow,700,922)
 }else label(avoided.join(' · ')||'없음',1284,40,snow,700,922);
 const save=$('save');
 if(save.href)URL.revokeObjectURL(save.href);
 save.removeAttribute('href');save.setAttribute('aria-disabled','true');
 canvas.toBlob(blob=>{
 if(r!==previous)return;
 save.href=blob?URL.createObjectURL(blob):canvas.toDataURL('image/png');
 save.removeAttribute('aria-disabled')
 },'image/png');
 save.download='10second-'+(stage?'LV'+r.lv+(r.rating?r.lv===10?'-ALL-CLEAR':'-clear':'-retry'):level[r.mode])+'-'+format(r.cs)+'.png'
}
display(0);select(1);soundIcon();
