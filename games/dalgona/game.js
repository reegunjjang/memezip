'use strict';
const board=$('board'),g=board.getContext('2d'),box=$('box'),key='dalgona.cut.v1';
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const record={wins:0,total:0,broken:0,stars:Array(10).fill(0),muted:false};
let persistent=true;
try{
 const saved=JSON.parse(localStorage.getItem(key));
 if(saved&&Array.isArray(saved.stars)&&saved.stars.length===10&&saved.stars.every(n=>Number.isInteger(n)&&n>=0&&n<=3))
  for(let k of Object.keys(record))if(typeof saved[k]===typeof record[k])record[k]=saved[k]
}catch{persistent=false}
function save(){try{localStorage.setItem(key,JSON.stringify(record))}catch{persistent=false}}
const cleared=()=>record.stars.filter(Boolean).length,unlocked=()=>Math.min(9,cleared());
const pad=n=>String(n).padStart(2,'0');
const starText=n=>'★'.repeat(n)+'☆'.repeat(3-n);
let audio,master,noise,brush;
function audioInit(){
 if(record.muted||!window.AudioContext)return;
 if(!audio){
  audio=new AudioContext();master=audio.createGain();master.gain.value=.6;master.connect(audio.destination);
  noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
  let data=noise.getChannelData(0);for(let j=0;j<data.length;j++)data[j]=(Math.random()*2-1)*(.35+.65*Math.pow(Math.sin(j*.0011),8));
  brush=audio.createGain();brush.gain.value=0;brush.connect(master);
  let src=audio.createBufferSource(),filter=audio.createBiquadFilter();filter.type='bandpass';filter.frequency.value=3900;filter.Q.value=.7;src.buffer=noise;src.loop=true;src.connect(filter).connect(brush);src.start()
 }
 if(audio.state==='suspended')audio.resume().catch(()=>{})
}
function scratch(v=0){
 if(!brush)return;
 let t=audio.currentTime,k=brush.gain;k.cancelScheduledValues(t);k.setTargetAtTime(v,t,.009);if(v)k.setTargetAtTime(0,t+.038,.025)
}
function snap(shatter=false,clean=false){
 if(!audio||record.muted)return;
 for(let j=0;j<(shatter?16:clean?1:4);j++){
  let source=audio.createBufferSource(),v=audio.createGain(),f=audio.createBiquadFilter(),t=audio.currentTime+j*(shatter?.021:.012);
  source.buffer=noise;f.type='bandpass';f.frequency.value=j%2?5400:1250;v.gain.setValueAtTime(j?.49:1.3,t);v.gain.exponentialRampToValueAtTime(.0001,t+.08);source.connect(f).connect(v).connect(master);source.start(t,j*.06,.09)
 }
 let o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;o.frequency.setValueAtTime(clean?990:340,t);o.frequency.exponentialRampToValueAtTime(84,t+.1);v.gain.setValueAtTime(.33,t);v.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(v).connect(master);o.start();o.stop(t+.13)
}
function soundButton(){
 $('mute').firstElementChild.innerHTML=icon(record.muted?'off':'audio');$('mute').setAttribute('aria-label',record.muted?'효과음 켜기':'효과음 끄기')
}
$('mute').onclick=()=>{record.muted=!record.muted;audioInit();if(master)master.gain.value=record.muted?0:.6;save();soundButton()};
soundButton();
let s,drag=null,hover=null,particles=[],pausedAt=null,frame=0;
const now=()=>performance.now();
function hint(text){$('say').innerHTML=text}
function redraw(){if(!frame)frame=requestAnimationFrame(paint)}
function reset(i){
 release();hover=null;particles=[];pausedAt=null;
 const points=stamp(i);
 s={i,points,path:new Path2D(stamps[i][2]),hits:new Uint8Array(points.length),count:0,quality:0,cracks:[],remaining:stamps[i][1],phase:'ready',force:0,last:0};
 prepare(s.path);
 $('level').textContent='STAGE '+pad(i+1);$('name').textContent=stamps[i][0];$('pop').textContent='';
 hint('홈을 누른 채<br> 천천히 긁어냥!');
 update();redraw()
}
function update(){
 $('lives').innerHTML=[0,1,2].map(j=>j<3-s.cracks.length?icon('heart'):'<i style="filter:grayscale(1);opacity:.38">'+icon('heart')+'</i>').join('');
 $('lives').setAttribute('aria-label','남은 기회 '+(3-s.cracks.length)+'번');
 updateTime();progress()
}
function progress(){
 let v=s.phase==='win'?100:Math.min(99,Math.floor(100*s.count/s.points.length));
 $('done').style.width=v+'%';$('percent').textContent=v+'%'
}
function updateTime(){
 let v='00:'+pad(Math.ceil(s.remaining));
 if(v!==$('timer').textContent)$('timer').textContent=v;
 $('timer').parentElement.classList.toggle('hurry',s.remaining<=5)
}
function clock(t){
 if(s.phase!=='play'||pausedAt!==null)return;
 s.remaining=Math.max(0,(s.end-t)/1000);updateTime();
 if(!s.remaining)finish('timeout')
}
function freeze(){
 release();hover=null;
 if(pausedAt===null&&s.phase==='play')pausedAt=now();
 redraw()
}
function thaw(){
 if(document.hidden||box.open)return;
 if(pausedAt!==null&&s.phase==='play')s.end+=now()-pausedAt;
 pausedAt=null;redraw()
}
document.addEventListener('visibilitychange',()=>document.hidden?freeze():thaw());
window.addEventListener('blur',()=>{release();hover=null;redraw()});
function release(){
 if(drag&&board.hasPointerCapture(drag.id))board.releasePointerCapture(drag.id);
 drag=null;scratch();redraw()
}
function scatter(p,n){
 if(reduce.matches)return;
 for(let j=0;j<n;j++)particles.push({x:p.x,y:p.y,t:now(),vx:(Math.random()-.5)*6,vy:-1-Math.random()*5,w:Math.random()*5+2,k:['#ffc34c','#fff7ba','#ae480e'][j%3]})
}
function crack(p,fast){
 let at=nearest(p);s.cracks.push(fracture(s.points[at.index]));scatter(p,26);s.last=now();s.force=1;
 release();update();hint(fast?'너무 빨라!<br> 살살 긁어냥.':'홈에서 벗어났다냥!<br> 다시 선 위에서 시작!');
 if(s.cracks.length===3){finish('break');return}
 snap();flash('쩍!',430)
}
function flash(text,ms){
 let el=$('pop');el.textContent=text;
 if(!reduce.matches)el.animate([{transform:'scale(.65)'},{transform:'scale(1.14)',offset:.25},{transform:'scale(1)'}],{duration:220});
 setTimeout(()=>{if(el.textContent===text)el.textContent=''},ms)
}
function nearest(p){
 let index=0,best=Infinity;
 for(let j=0;j<s.points.length;j++){
  const v=s.points[j],d=(p.x-v.x)**2+(p.y-v.y)**2;
  if(d<best){index=j;best=d}
 }
 return {index,d:Math.sqrt(best)}
}
function coords(e){
 const r=board.getBoundingClientRect();return {x:(e.clientX-r.left)*540/r.width,y:(e.clientY-r.top)*540/r.height}
}
board.oncontextmenu=e=>e.preventDefault();
board.onpointerdown=e=>{
 if(drag||e.button!==0||!e.isPrimary||box.open||!['ready','play'].includes(s.phase))return;
 const p=coords(e);if(Math.hypot(p.x-270,p.y-270)>216)return;
 e.preventDefault();audioInit();clock(now());if(s.phase==='timeout')return;
 if(s.phase==='ready'){s.phase='play';s.end=now()+s.remaining*1000}
 let touch=e.pointerType==='touch';
 drag={id:e.pointerId,p,t:e.timeStamp,limit:(touch?29:20)-s.i*.72,history:[],touch,debt:0};
 if(board.hasPointerCapture(e.pointerId)||e.isTrusted)board.setPointerCapture(e.pointerId);hover=null;
 if(nearest(p).d>drag.limit){crack(p,false);return}
 hint('빨간 칸은 위험해!<br> 손을 떼도 괜찮다냥.');redraw()
};
function trace(e){
 let p=coords(e),a=drag.p,len=dist(p,a);
 if(len<.1)return;
 // Integrate excess distance, so a single noisy event cannot break the candy.
 let dt=Math.max(0,e.timeStamp-drag.t),maxSpeed=525-16*s.i;
 drag.history.push({len,dt:Math.min(dt,100)});
 let sum=0,ms=0;
 for(let j=drag.history.length-1;j>=0;j--){let m=drag.history[j];sum+=m.len;ms+=m.dt;if(ms>=85){drag.history.splice(0,j);break}}
 let speed=sum/Math.max(64,ms)*1000;
 drag.debt=Math.max(0,drag.debt+len-maxSpeed*dt/1000);
 s.force=Math.min(1,.8*speed/maxSpeed);s.last=now();
 if(drag.debt>38&&speed>maxSpeed){crack(p,true);return}
 const steps=Math.ceil(len/3.5);
 for(let k=1;k<=steps;k++){
  let b={x:a.x+(p.x-a.x)*k/steps,y:a.y+(p.y-a.y)*k/steps},hit=nearest(b);
  if(hit.d>drag.limit){crack(b,false);return}
  for(let l=-3;l<=3;l++){
   const j=(hit.index+l+s.points.length)%s.points.length;
   if(!s.hits[j]){
    s.hits[j]=1;s.count++;s.quality+=1-.46*Math.pow(Math.max(0,hit.d-1)/drag.limit,1.25)
   }
  }
 }
 drag.p=p;drag.t=e.timeStamp;scratch(.09+.27*s.force);
 if(Math.random()<.52)scatter(p,2);progress();
 if(s.count/s.points.length>=.975&&longestGap()<12)finish('win');
 else if(s.count/s.points.length>.88)hint('거의 다 됐다냥!<br> 갈색 홈을 마저 긁어봐.')
}
function longestGap(){
 let best=0,gap=0;
 for(let j=0;j<2*s.hits.length;j++){gap=s.hits[j%s.hits.length]?0:gap+1;best=Math.max(best,gap)}
 return best
}
board.onpointermove=e=>{
 if(drag&&drag.id===e.pointerId){
  clock(now());let events=e.getCoalescedEvents?.();for(let move of events?.length?events:[e]){if(!drag)break;trace(move)}
 }else if(!drag&&e.pointerType==='mouse')hover=coords(e);
 redraw()
};
board.onpointerup=e=>{if(drag?.id===e.pointerId){clock(now());if(drag)trace(e);release()}};
board.onpointercancel=board.onlostpointercapture=e=>{if(drag?.id===e.pointerId)release()};
board.onpointerleave=()=>{hover=null;redraw()};
function finish(phase){
 release();hover=null;
 s.phase=phase;s.at=now();s.score=Math.max(0,Math.min(100,s.quality/Math.max(1,s.count)*100-5*s.cracks.length));
 if(phase==='win'){
  record.stars[s.i]=Math.max(record.stars[s.i],3-s.cracks.length);record.total+=s.score;record.wins++;
  flash('톡!',670);hint('성공!<br> 깔끔하게 뽑았다냥.');snap(false,true)
 }else if(phase==='break'){
  record.broken++;flash('와장창!',650);hint('조각도 맛있다냥…');snap(true)
 }else{flash('시간 끝!',520);hint('한 번 더 해보자냥!')}
 save();update();redraw()
}
function paint(t){
 frame=0;clock(now());g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,540,540);
 const ended=s.at!==undefined,age=t-s.at;
 if(ended&&s.phase!=='timeout')split(g,s.path,reduce.matches?1:Math.min(1,Math.max(0,age/480))**.62,s.phase==='win');
 else{
  g.drawImage(base,0,0,540,540);seam(g,s.points,s.hits);
  for(let p of s.cracks){g.lineWidth=7;g.strokeStyle='#ffe18c';g.stroke(p);g.lineWidth=4;g.strokeStyle='#592312';g.stroke(p)}
  if(!ended&&!box.open){
   let tip=drag?.p||hover;
   if(!tip&&s.phase==='ready')tip=s.points[Math.floor(s.points.length*.12)];
   if(tip){
    if(drag?.touch){
     // Magnify the groove away from the finger, preserving one-to-one tracking.
     const x=tip.x>270?74:466,y=tip.y>270?74:466;
     g.save();g.beginPath();g.arc(x,y,62,0,Math.PI*2);g.fillStyle=cream;g.fill();
     g.lineWidth=7;g.strokeStyle=ink;g.stroke();g.clip();
     g.drawImage(board,tip.x*2-56,tip.y*2-56,112,112,x-62,y-62,124,124);
     g.beginPath();g.arc(x,y,10,0,2*Math.PI);g.strokeStyle=ink;g.lineWidth=4;g.stroke();g.fillStyle=cream;g.fill();g.restore()
    }
    needle(g,tip.x,tip.y,drag?1.25:1)
   }
   else if(s.count){let j=s.hits.findIndex(h=>!h);if(j>=0){let a=s.points[j];g.beginPath();g.arc(a.x,a.y,6,0,Math.PI*2);g.fillStyle=cream;g.fill()}}
  }
 }
 particles=particles.filter(o=>(t-o.t)<360);
 for(let p of particles){let n=(t-p.t)/16;g.fillStyle=p.k;g.fillRect(p.x+p.vx*n,p.y+p.vy*n+.22*n*n,p.w,p.w)}
 let force=s.force*Math.max(0,1-Math.max(0,t-s.last-(drag?75:100))/210);
 $('mark').style.left=100*force+'%';
 if(ended&&!s.reported&&age>=(reduce.matches?190:760)){s.reported=true;report();return}
 if(!box.open&&!document.hidden&&((s.phase==='play'&&pausedAt===null)||(ended&&!s.reported)||particles.length||force))redraw()
}
function modal(title,content){
 freeze();
 $('inside').innerHTML='<button class="close" aria-label="닫기">×</button><h2>'+title+'</h2>'+content;
 document.querySelector('.close').onclick=closePanel;
 if(!box.open)box.showModal();
 box.scrollTop=0
}
function closePanel(){
 box.close();
 if(s.at!==undefined)reset(s.i);else thaw()
}
box.oncancel=e=>{e.preventDefault();closePanel()};
function go(i){box.close();reset(i)}
function report(){
 const win=s.phase==='win',last=s.i===9;
 modal(win?(last?'한반도 정복!':'뽑기 성공!'):s.phase==='break'?'달고나가 깨졌어요':'시간이 다 됐어요',
  '<div>STAGE '+pad(s.i+1)+' · '+stamps[s.i][0]+'</div>'+
  (win?'<div class="bigstars">'+starText(3-s.cracks.length)+'</div><p>정밀도 '+s.score.toFixed(2)+'% · 금 '+s.cracks.length+'번</p>':
  '<p>진행도 '+$('percent').textContent+' · 금 '+s.cracks.length+'번<br>'+(s.phase==='break'?'짧게 긁고 손을 떼어 쉬어 가세요.':'갈색으로 남은 홈만 이어서 긁으세요.')+'</p>')+
  '<div class="call"><button id="again" class="'+(win?'':'primary')+'">다시 도전</button>'+(win&&!last?'<button id="next" class="primary">다음 단계 ▶</button>':'<button id="map">단계 선택</button>')+'</div><div class="call"><button id="result" '+(last&&win?'class="primary"':'')+'>인증서 보기</button></div>'+warning());
 $('again').onclick=()=>go(s.i);if($('next'))$('next').onclick=()=>go(s.i+1);if($('map'))$('map').onclick=menu;
 $('result').onclick=certificate
}
const warning=()=>persistent?'':'<p>브라우저 저장이 꺼져 있어요. 이 창에서만 기록이 유지돼요.</p>';
function menu(){
 modal('단계 선택','<div>돌파 '+cleared()+' / 10　★ '+record.stars.reduce((n,a)=>n+a,0)+' / 30</div><div id="grid">'+stamps.map(([name,seconds,d],i)=>
  '<button '+(i>unlocked()?'disabled':i===s.i?'class="primary"':'')+'><svg viewBox="45 45 450 450" aria-hidden="true"><path d="'+d+'" fill="#ffb830" stroke="#703117" stroke-width="24" stroke-linejoin="round"/></svg><span>'+pad(i+1)+' '+name+'<br><em>'+(i>unlocked()?'잠김':record.stars[i]?starText(record.stars[i]):seconds+'초')+'</em></span></button>').join('')+'</div>'+warning());
 document.querySelectorAll('#grid button').forEach((btn,i)=>btn.onclick=()=>go(i))
}
$('stages').onclick=menu;
$('reset').onclick=()=>go(s.i);
$('help').onclick=()=>{
 modal('뽑는 방법','<ol><li>갈색 홈 어디서든 누르면 시간이 가요. 누른 채 천천히 따라가세요.</li><li>민트색으로 바뀐 부분은 끝! 손을 떼고 다른 곳부터 이어도 돼요.</li><li>홈에서 벗어나거나 압력이 빨간 칸에 계속 머물면 금이 가요. 세 번이면 와장창!</li><li>제시간에 뽑으면 다음 단계가 열려요. 금이 갈 때마다 별 하나와 정밀도 5점이 깎여요.</li></ol><div class="call"><button class="primary" id="back">알겠어요</button></div>');
 $('back').onclick=closePanel
};
function card(){
 let c=makeCanvas(960,1160),p=c.getContext('2d'),n=cleared(),avg=record.total/Math.max(1,record.wins);
 const rect=(x,y,w,h,k)=>{p.fillStyle=k;p.fillRect(x,y,w,h)};
 const text=(a,x,y,z,k=ink,align='center')=>{p.fillStyle=k;p.font=z+'px Galm';p.textAlign=align;p.fillText(a,x,y)};
 rect(0,0,960,1160,'#263747');
 for(let x=0;x<960;x+=48)for(let y=0;y<1160;y+=48)rect(x+24*(y/48%2),y,24,24,'#284555');
 for(let [l,k] of [[36,ink],[44,'#ffb94c'],[58,'#fff2c7'],[78,'#a95028'],[83,'#fff2c7']])rect(l,l,960-2*l,1160-2*l,k);
 for(let x=106;x<850;x+=34){rect(x,106,16,16,'#d86c32');rect(x,1038,16,16,'#d86c32')}
 text('★  달고나 정밀 뽑기  ★',480,193,36,'#ad392a');text('달고나 수전증 검정 인증서',480,282,54);
 p.save();p.translate(345,310);p.scale(.5,.5);p.imageSmoothingEnabled=false;p.drawImage(wafer,0,0,540,540);
 groove(p,new Path2D(stamps[Math.max(0,n-1)][2]));p.restore();
 const grade=!n?'미응시':n===10&&avg>=95?'S+  인간 레이저':n>=8&&avg>=87?'S  달고나 명장':n>=5?'A  동네 금손':n>=3?'B  뽑기 고수':'C  설탕 견습생';
 rect(137,583,686,83,'#a53126');text(grade,480,640,43,cream);
 const rows=[['최고 돌파 단계',n?pad(n)+' / 10  '+stamps[n-1][0]:'0 / 10'],['평균 정밀도',record.wins?avg.toFixed(2)+'%':'기록 없음'],['깬 달고나',record.broken+'개'],['뽑기 성공',record.wins+'개']];
 rows.forEach(([a,b],j)=>{let y=744+j*77;text(a,140,y,36,ink,'left');text(b,820,y,37,'#773219','right');for(let i=140;i<820;i+=17)rect(i,y+20,8,3,'#d8ac74')});
 return c.toDataURL('image/png')
}
function certificate(){
 modal('내 인증서','<img id="paper" alt="달고나 수전증 검정 인증서"><p style="font-size:13px">성공한 판의 평균 정밀도와 깨뜨린 개수를 기록해요.</p><div class="call"><button id="save" class="primary">PNG 저장 ↓</button><button id="return">돌아가기</button></div>');
 $('paper').src=card();
 $('save').onclick=()=>{const a=document.createElement('a'),raw=atob($('paper').src.split(',')[1]);
  a.download='달고나-인증서-'+pad(cleared())+'.png';
  a.href=URL.createObjectURL(new Blob([Uint8Array.from(raw,ch=>ch.charCodeAt(0))],{type:'image/png'}));
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};
 $('return').onclick=()=>s.at!==undefined?report():closePanel()
}
$('cert').onclick=certificate;
reset(unlocked());
