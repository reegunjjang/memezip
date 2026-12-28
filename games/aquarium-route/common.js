'use strict';
const $=id=>document.getElementById(id),dialog=document.querySelector('dialog');
const canvas=$('scene'),g=canvas.getContext('2d'),ink='#182339';
g.scale(2,2);g.imageSmoothingEnabled=false;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let stage=1,free=false,finished=false,record=0,best=[],sound=true,audio,config,storeOK=true;
const cleared=()=>best.filter(Boolean).length,total=()=>best.reduce((n,k)=>n+k,0);
function init(c){
 config=c;let data={};
 try{data=JSON.parse(localStorage.getItem(config.key))||{}}catch{storeOK=false}
 sound=data.sound!==false;record=Number(data.record)||0;
 best=Array.from({length:10},(_,i)=>[1,2,3].includes(data.best?.[i])?data.best[i]:0);
 $('sound').setAttribute('aria-pressed',sound);
 start(Math.min(10,cleared()+1));
}
function save(){try{localStorage.setItem(config.key,JSON.stringify({sound,record,best}))}catch{storeOK=false}}
function tune(a,b,d=.13,w='triangle',v=.1,delay=0){
 if(!sound)return;
 try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});
 const t=audio.currentTime+delay,o=audio.createOscillator(),amp=audio.createGain();
 o.type=w;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);
 amp.gain.setValueAtTime(.0001,t);amp.gain.linearRampToValueAtTime(v,t+.009);amp.gain.exponentialRampToValueAtTime(.0001,t+d);
 o.connect(amp);amp.connect(audio.destination);o.start(t);o.stop(t+d+.01)}catch{}
}
function start(i=stage,isFree=false){
 dialog.close();stage=i;free=isFree;finished=false;
 $('stage').textContent=free?'무한':String(stage).padStart(2,'0')+' 단계';
 $('name').textContent=free?config.freeName:config.names[i-1];
 $('more').textContent=free?'단계 모드':'∞ 무한 모드';
 restart();
}
function modal(title,body){
 $('title').textContent=title;$('close').hidden=finished;
 $('inside').innerHTML=body;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function action(text,fn,pri=false){
 const button=document.createElement('button');button.textContent=text;
 button.onclick=fn;if(pri)button.className='primary';
 $('inside').append(button);if(pri)button.focus({preventScroll:true});
}
function stars(n){return '<span class="stars">'+'★'.repeat(n)+'</span><span class="dim">'+'☆'.repeat(3-n)+'</span>'}
function updateBest(value){if(value>record){record=value;save()}}
function finish(score,result){
 if(finished)return;
 finished=true;
 if(score){if(!free){best[stage-1]=Math.max(best[stage-1],score);save()}
 tune(490,1100,.24);tune(800,1550,.27,'sine',.09,.14)}
 else tune(280,58,.47,'sawtooth',.037);
 modal(free?config.freeName:score?config.win:config.lose,(free?'':'<div class="award">'+stars(score)+'</div>')+
 '<p>'+result+(storeOK?'':'<br>기록을 저장할 수 없어요.')+'</p>');
 if(score&&!free&&stage<10)action('다음 단계',()=>start(stage+1),true);
 if(score&&!free&&stage===10)action('인증서 보기',certificate,true);
 action('다시 도전',()=>start(stage,free),!score||free);
 action('단계 선택',menu);
 if((free||stage<10||!score)&&(cleared()||record))action('인증서 보기',certificate);
}
function menu(){
 modal('단계 선택','<p>완료 '+cleared()+' / 10　★ '+total()+' / 30</p><div class="grid"></div>');
 config.names.forEach((name,i)=>{
 const el=document.createElement('button');
 el.className='step'+(!free&&i+1===stage?' current':'');
 el.title=name;el.disabled=!!i&&!best[i-1];el.setAttribute('aria-label',(i+1)+'단계 '+name);
 el.innerHTML=String(i+1).padStart(2,'0')+'　'+(el.disabled?'잠김':best[i]?stars(best[i]):'도전');
 el.onclick=()=>start(i+1);document.querySelector('.grid').append(el)});
 action('∞ 무한 모드 · 최고 '+record+config.unit,endless,true);
 action('인증서 보기',certificate);
}
function endless(){
 modal(config.freeName,'<p>'+config.explain+'</p><p>최고 기록 '+record+config.unit+'</p>');
 action('무한 모드 시작',()=>start(1,true),true);action('단계 선택',menu);
}
function certificate(){
 if(!cleared()&&!record){modal(config.cert,'<p>첫 단계를 깨거나 무한 기록을 남기면<br>인증서를 받을 수 있어요.</p>');action('돌아가기',finished?menu:()=>dialog.close(),true);return}
 modal(config.cert,'<canvas width="1080" height="1350"></canvas>');
 const paper=$('inside').firstChild,ctx=paper.getContext('2d');
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 const write=(str,y,size,c=ink,x=540)=>{ctx.fillStyle=c;ctx.font=size+'px Bit,sans-serif';ctx.textAlign='center';ctx.fillText(str,x,y)};
 function draw(){
 ctx.imageSmoothingEnabled=false;
 rect(0,0,1080,1350,ink);rect(22,22,1036,1306,config.color);rect(54,54,972,1242,ink);rect(64,64,952,1222,'#fff6db');
 write(document.title,174,43);write(config.cert,295,78);rect(126,355,828,9,ink);
 ctx.drawImage(document.querySelector('h1 img'),394,406,292,292);
 write(config.ranks[cleared()===10?2:cleared()>=5||record>=20?1:0],795,57);
 rect(103,864,874,210,ink);rect(111,872,858,194,config.color);
 ['완료 단계','모은 별','무한 최고'].forEach((s,i)=>{let x=259+i*281;write(s,936,35,ink,x);write([cleared()+' / 10',total()+' / 30',record+config.unit][i],1015,43,ink,x)});
 write(config.note,1165,34);write(new Date().toLocaleDateString('ko-KR'),1240,30);
 }
 draw();document.fonts.ready.then(draw);
 action('PNG 저장',()=>{const a=document.createElement('a');a.href=paper.toDataURL();a.download=config.cert+'.png';a.click()},true);action('단계 선택',menu);
}
$('levels').onclick=menu;$('more').onclick=()=>free?menu():endless();$('cert').onclick=certificate;
$('retry').onclick=()=>start(stage,free);
$('sound').onclick=()=>{sound=!sound;$('sound').setAttribute('aria-pressed',sound);save();if(sound)tune(500,900);else audio?.suspend().catch(()=>{})};
$('help').onclick=()=>{modal('게임 방법',config.help);action('확인',()=>dialog.close(),true)};
$('close').onclick=()=>dialog.close();dialog.oncancel=e=>{if(finished)e.preventDefault()};
document.addEventListener('keydown',e=>{
 if(dialog.open||finished||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
 if(e.code==='KeyR')$('retry').click();else shortcut(e);
});
