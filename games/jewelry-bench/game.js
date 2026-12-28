'use strict';
const $=id=>document.getElementById(id), KEY='jewelry-bench-v1';
const calm=matchMedia('(prefers-reduced-motion:reduce)'), fine=matchMedia('(pointer:fine)');
const fresh=()=>({v:1,stars:Array(10).fill(0),best:Array(10).fill(0),money:0,made:0,tools:[0,0,0,0],mute:false,endless:{n:0,money:0},name:''});
let save=fresh();
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.v===1){save={...save,...s};
  const nums=(a,n,m)=>Array.from({length:n},(_,i)=>clamp(Math.floor(+a?.[i]||0),0,m));
  save.stars=nums(s.stars,10,3);save.best=nums(s.best,10,100);save.tools=nums(s.tools,4,3);save.money=Math.max(0,+s.money||0);save.made=Math.max(0,+s.made||0);save.endless={n:+s.endless?.n||0,money:+s.endless?.money||0};save.name=String(s.name||'').slice(0,8)}}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};
const open=i=>i===0||save.stars[i-1]>0;
const starRow=n=>`<span class="stars" role="img" aria-label="별 ${n}개">${[0,1,2].map(i=>`<svg class="${i<n?'on':''}"><use href="#i-star"/></svg>`).join('')}</span>`;
const total=()=>save.stars.reduce((a,b)=>a+b,0);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function fit(cv){const d=Math.min(2,devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight;if(!w)return null;if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);return[c,w,h]}

/* ═════ 가게 화면 ═════ */
let sel=0;
function home(){
  job=run=null;Snd.quiet();$('work').hidden=true;$('home').hidden=false;
  sel=clamp(sel,0,LAST);if(!open(sel))sel=0;drawTray();drawShop();
}
function drawTray(){
  $('tray').innerHTML=STAGES.map((o,i)=>`<li><button type="button" data-i="${i}" ${open(i)?'':'disabled'} aria-pressed="${i===sel}" aria-label="${i+1}단계 ${o.name}${open(i)?`, 별 ${save.stars[i]}개`:', 잠김'}"><canvas width="184" height="184"></canvas>${open(i)?starRow(save.stars[i]):`<span class="num"><svg><use href="#i-lock"/></svg>${i+1}</span>`}</button></li>`).join('');
  [...$('tray').querySelectorAll('canvas')].forEach((cv,i)=>slot(cv,i));orderCard();
}
function slot(cv,i){
  const c=cv.getContext('2d'),o=STAGES[i];c.scale(1.84,1.84);
  blob(c,50,84,33,8,'#0003',0);
  if(save.stars[i]){pieceIn(c,o,50,47,86)}
  else if(open(i)){c.save();c.beginPath();c.ellipse(50,70,34,15,0,0,TAU);c.fillStyle='#5a0f23';c.fill();ink(c);c.stroke();c.restore();c.fillStyle=CREAM;c.font='800 38px Sign,serif';c.textAlign='center';c.lineWidth=7;c.strokeStyle=INK;c.lineJoin='round';c.strokeText(i+1,50,58);c.fillText(i+1,50,58)}
  else{const m=document.createElement('canvas');m.width=m.height=184;const q=m.getContext('2d');q.save();q.scale(1.84,1.84);pieceIn(q,o,50,47,80);q.restore();q.globalCompositeOperation='source-atop';q.fillStyle='#560e24';q.fillRect(0,0,184,184);c.drawImage(m,0,0,100,100)}
}
function orderCard(){
  const o=STAGES[sel];
  $('order').innerHTML=`<h2>${sel+1}. ${o.name}<span>${METALS[o.metal].n} ${sizeText(o)}</span></h2><p>“${o.say}”</p>`;
  $('start').innerHTML=save.stars[sel]?`다시 만들기<small>최고 ${save.best[sel]}점</small>`:`의뢰 받기<small>${o.time}초 안에</small>`;
  $('endless').innerHTML=`무한 의뢰<small>${save.endless.n?`최고 ${save.endless.n}점 완성`:'손님이 끝없이'}</small>`;
  $('tools').innerHTML=`공구 사기<small>${won(save.money)}</small>`;$('cert').innerHTML=`인증서<small>별 ${total()}/30</small>`;
}
const sizeText=o=>o.kind==='pendant'?`${o.size}mm`:`${o.size}호`;
function drawShop(){
  const f=fit($('shop'));if(!f)return;const[c,W,H]=f,tall=W<=820||W<=H,cs=$('home').querySelector('.case').getBoundingClientRect(),sg=$('home').querySelector('.sign').getBoundingClientRect();
  c.fillStyle='#f6dcae';c.fillRect(0,0,W,H);
  // 벽지: 다이아 무늬
  c.strokeStyle='#eac88f';c.lineWidth=2;for(let y=0,j=0;y<H;y+=46,j++)for(let x=j%2?38:0;x<W;x+=76){c.beginPath();c.moveTo(x,y-9);c.lineTo(x+7,y);c.lineTo(x,y+9);c.lineTo(x-7,y);c.closePath();c.stroke()}
  const cy=tall?Math.max(sg.bottom+96,cs.top+24):$('start').getBoundingClientRect().top-(H<480?16:42);
  if(!tall){ // 간판 줄, 진열창
    for(const x of[.2,.8]){line(c,7,[sg.left+sg.width*x,0],[sg.left+sg.width*x,sg.top+4])}
    rr(c,cs.left-26,26,cs.width+52,cy-30,18,'#bfe0d6',5);c.save();c.beginPath();c.roundRect(cs.left-26,26,cs.width+52,cy-30,18);c.clip();
    c.fillStyle='#ffffff66';for(const x of[.1,.24,.7]){c.beginPath();c.moveTo(cs.left+cs.width*x,20);c.lineTo(cs.left+cs.width*x+60,20);c.lineTo(cs.left+cs.width*x-190,H);c.lineTo(cs.left+cs.width*x-250,H);c.fill()}
    // 줄무늬 어닝
    const aw=(cs.width+52)/9;for(let i=0;i<9;i++){c.beginPath();c.moveTo(cs.left-26+i*aw,20);c.lineTo(cs.left-26+(i+1)*aw,20);c.lineTo(cs.left-26+(i+1)*aw,48);c.arc(cs.left-26+(i+.5)*aw,48,aw/2,0,Math.PI);c.closePath();c.fillStyle=i%2?CREAM:'#d63a2f';c.fill();ink(c,3.5);c.stroke()}c.restore();
  }
  // 사장님
  const bx=tall?W*.5:W*.255,bk=tall?clamp((cy-sg.bottom-6)/118,.5,2):Math.min(2.7,(cy-sg.bottom)/128+.35);
  if(!tall||cy-sg.bottom>70){
    if(tall&&W>330){c.save();c.translate(W*.15,cy-4);bust(c,Math.min(1,bk*.72));c.restore();c.save();c.translate(W*.85,cy-4);ringStand(c,Math.min(1,bk*.72));c.restore()}
    c.save();c.translate(bx,cy-70*bk);c.scale(bk,bk);person(c,'master',total()>=20?'happy':'calm');c.restore();
  }
  // 계산대
  c.fillStyle='#a9653a';c.fillRect(0,cy,W,H-cy);wood(c,0,cy+24,W,H-cy-24,'#b9763f','#8c5228',70);rr(c,-8,cy,W+16,26,0,'#dfa05c',4);
  if(!tall){c.save();c.translate(W*.075,cy+2);bust(c,1.15);c.restore();c.save();c.translate(W*.435,cy+2);ringStand(c,1.15);c.restore();
    c.save();c.translate(W*.13,cy+72);c.rotate(1.2);hammer(c,.8);c.restore();c.save();c.translate(W*.3,cy+80);c.rotate(-1.25);loupe(c,1);c.restore();c.save();c.translate(W*.41,cy+84);dish(c,[[-13,-6,'red'],[7,-11,'blue'],[15,7,'white'],[-4,11,'green',10,'emerald']]);c.restore()}
}
function bust(c,k){c.save();c.scale(k,k);rr(c,-26,-12,52,12,4,WINE2);c.beginPath();c.moveTo(-9,-108);c.lineTo(9,-108);c.quadraticCurveTo(9,-84,30,-74);c.quadraticCurveTo(34,-34,17,-12);c.lineTo(-17,-12);c.quadraticCurveTo(-34,-34,-30,-74);c.quadraticCurveTo(-9,-84,-9,-108);c.closePath();c.fillStyle=WINE;c.fill();ink(c,3.4);c.stroke();
  for(const[w,s]of[[6,INK],[2.6,GOLD]]){c.strokeStyle=s;c.lineWidth=w;c.beginPath();c.moveTo(-13,-86);c.quadraticCurveTo(-8,-50,0,-46);c.quadraticCurveTo(8,-50,13,-86);c.stroke()}c.save();c.translate(0,-38);gem(c,'pear','green',11);c.restore();c.restore()}
function ringStand(c,k){c.save();c.scale(k,k);rr(c,-30,-12,60,12,4,WINE2);c.beginPath();c.moveTo(0,-96);c.quadraticCurveTo(9,-92,22,-12);c.lineTo(-22,-12);c.quadraticCurveTo(-9,-92,0,-96);c.closePath();c.fillStyle=CREAM;c.fill();ink(c,3.4);c.stroke();
  for(const[y,w,m]of[[-28,21,'#ffc83d'],[-46,17,'#dfe7e7'],[-64,12.5,'#eda183']]){blob(c,0,y,w,5.5,m,3);c.save();c.translate(0,y+3);gem(c,'round',y===-28?'red':y===-46?'blue':'white',6.5);c.restore()}c.restore()}

$('tray').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;Snd.ui();sel=i;$('tray').querySelectorAll('button').forEach((q,j)=>q.setAttribute('aria-pressed',j===sel));orderCard()};
$('start').onclick=()=>begin(sel);
$('endless').onclick=()=>{run={n:0,money:0,hearts:3};begin(-1)};
$('tools').onclick=shopDlg;$('cert').onclick=()=>certDlg();

/* ═════ 의뢰 ═════ */
let job=null,run=null,F={x:0,y:0,w:1,h:1},cam={x:0,y:0,k:1},clock=0,shake=0,stop=0,fx=[],queue=[],bg=null,bgKey='';
const later=(t,f)=>queue.push({t:clock+t,f,j:job});
function begin(i){
  Snd.boot();const d=i<0?Math.min(14,1+run.n*.9):i,o=i<0?randomOrder(run.n):STAGES[i];
  if(i>=0){run=null;sel=i}
  const t=tune(d,save.tools);
  job={i,d,o,t,phase:0,left:o.time,hearts:run?run.hearts:3,sc:[],lock:false,shrinks:0,miss:0,mood:'calm',
    s:Array.from({length:SEG},()=>1-t.from+(Math.random()*2-1)*t.rough),H:{i:0,on:false,p:0,dir:1,t:0},
    seat:o.gems.map(()=>false),tilt:o.gems.map(()=>false),P:null,wrong:0,cracks:0,
    prongs:o.gems.map(q=>prongAngles(q).map(a=>{const w=t.zone*(q.r<18?1.12:1),c=.64+Math.random()*.2;return{a,b:0,lo:c-w/2,hi:c+w/2,done:false,n:0,q:0}})),
    dirt:null,hits:0,shine:null,heat:null,touch:0,burns:0,cool:0,keyA:.6,off:{x:0,y:0},ptr:null,vis:0};
  queue=[];fx=[];closeDlg();$('home').hidden=true;$('work').hidden=false;
  $('jobName').innerHTML=run?`${run.n+1}번째 의뢰`:`<span class="pc">${i+1}. ${o.name}</span><span class="mo">${i+1}번 의뢰</span>`;
  $('say').textContent=o.say;$('spec').innerHTML=`<dt>금속</dt><dd>${METALS[o.metal].n}</dd><dt>${o.kind==='pendant'?'크기':'호수'}</dt><dd>${sizeText(o)}</dd><div class="stones">${kinds(o).map(q=>`<span><canvas width="68" height="68" data-g="${q.cut},${q.color}"></canvas>${q.m>1?'×'+q.m:''}</span>`).join('')}</div>`;
  $('spec').querySelectorAll('canvas').forEach(cv=>{const[k,q]=cv.dataset.g.split(','),c=cv.getContext('2d');c.translate(34,34);gem(c,k,q,26);cv.setAttribute('role','img');cv.setAttribute('aria-label',CUTS[k]+' '+COLORS[q].n)});
  guest();hud();enter(0,true);$('board').focus({preventScroll:true});
}
const kinds=o=>{const m=new Map();for(const q of o.gems){const k=q.cut+q.color;m.has(k)?m.get(k).m++:m.set(k,{...q,m:1})}return[...m.values()]};
let gb=0;function guest(){const c=$('guest').getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,240,240);c.save();c.beginPath();c.arc(120,120,114,0,TAU);c.fillStyle='#bfe0d6';c.fill();c.clip();c.translate(120,113);c.scale(2.05,2.05);person(c,job.o.who,job.mood,gb);c.restore();c.beginPath();c.arc(120,120,114,0,TAU);ink(c,6);c.stroke()}
function mood(m,txt){job.mood=m;guest();if(txt)$('say').textContent=txt}
function hud(){
  $('hearts').innerHTML=[0,1,2].map(i=>`<svg class="${i<job.hearts?'on':''}"><use href="#i-heart"/></svg>`).join('');$('hearts').setAttribute('aria-label',`남은 실수 ${job.hearts}번`);
  $('steps').innerHTML=STEPS.map((s,i)=>`<li class="${i<job.phase||job.sc[i]!=null?'ok':i===job.phase?'on':''}">${s.n}${job.sc[i]!=null?`<small>${Math.round(job.sc[i])}</small>`:''}</li>`).join('');
}
function say(tip,key){const s=STEPS[job.phase];$('task').textContent=s.t;$('tip').textContent=tip||s.tip;$('keys').textContent=key||s.key}
let doneTxt='';function doneBtn(){if(!job)return;let t='',on=true,ready=false;
  if(job.phase===0){t=job.o.kind==='pendant'?'이 모양으로 확정':'이 호수로 확정';ready=job.s.every(v=>Math.abs(v-1)<=job.t.tol)}
  if(job.phase===2){const v=washed();t=`꺼내기 ${Math.floor(v*100)}%`;on=v>=.7}
  if(job.phase===3){const v=shone();t=`광택 끝 ${Math.floor(v*100)}%`;on=v>=.6}
  on=on&&!job.lock;const k=t+on+ready;if(k===doneTxt)return;doneTxt=k;$('done').textContent=t;$('done').disabled=!on;$('done').classList.toggle('ready',ready&&on)}
function enter(p,snap){
  job.phase=p;job.lock=false;job.ptr=null;
  if(p===1){const q=[];job.o.gems.forEach(x=>q.push({cut:x.cut,color:x.color,r:x.r}));
    const m=job.o.gems[0],other=Object.keys(COLORS).filter(k=>!job.o.gems.some(x=>x.color===k)),oc=Object.keys(CUTS).filter(k=>!job.o.gems.some(x=>x.cut===k));
    const od=shuffle(other);q.push({cut:m.cut,color:od[0],r:m.r});if(job.d>=2)q.push({cut:pick(oc),color:m.color,r:m.r*.92});
    job.P={sub:'place',items:shuffle(q).map(x=>({...x,used:false,dx:0,dy:0})),grab:-1,sel:0,g:0,i:0,on:false}}
  if(p===2){const T=SHAPES[job.o.shape],n=job.t.spots,D=[];for(let i=0;i<n;i++){let a=(i+.3+Math.random()*.4)/n*TAU,r=BASE*T(a);const s=9+Math.random()*5;if(i%4===3){const q=pick(job.o.gems),[x,y]=gemPos(job.o,q);D.push({x:x+(Math.random()-.5)*q.r,y:y+(Math.random()-.5)*q.r,s:Math.min(s,q.r*.6),r:a,v:1,k:i})}else D.push({x:r*Math.cos(a),y:r*Math.sin(a),s,r:a,v:1,k:i})}
    job.dirt=D;job.off={x:0,y:0};job.drag=null;job.jt=Math.random()*9;job.keyV={x:0,y:0}}
  if(p===3){job.shine=Array(CELLS).fill(0);job.heat=Array(CELLS).fill(0);job.dirt=null;job.skip=job.shine.map((_,i)=>{const[x,y]=cellXY(i);return job.o.gems.some(q=>{const[a,b]=gemPos(job.o,q);return Math.hypot(a-x,b-y)<q.r*1.02+5})})}
  $('shrink').hidden=p!==0;$('workActs').hidden=p===1;doneTxt='';doneBtn();say();hud();layout();if(snap)Object.assign(cam,target());
  if(p&&!snap)Snd.step();
}
function sub(){const P=job.P;P.sub='prong';P.g=0;P.i=0;say(STEPS[1].tip2,STEPS[1].key2)}
function finish(sc,msg){
  if(job.lock)return;job.lock=true;Snd.quiet();sc=clamp(sc,0,100);job.sc[job.phase]=sc;hud();doneBtn();
  const word=sc>=95?'장인의 손길!':sc>=85?'아주 좋아요':sc>=70?'괜찮아요':'아슬아슬해요';
  pop(F.x+F.w/2,F.y+F.h*.4,msg||word,1.3,34);pop(F.x+F.w/2,F.y+F.h*.4+42,`${Math.round(sc)}점`,1.3,28,GOLD);burst(F.x+F.w/2,F.y+F.h*.45,18);Snd.sparkle(job.phase);
  mood(sc>=70?'happy':'calm');
  later(1.15,()=>{if(job.phase<3){mood('calm');enter(job.phase+1)}else result()});
}
function hurt(msg,x,y){
  job.hearts--;job.miss++;hud();mood('sad');shake=calm.matches?0:9;pop(x,y,msg,1.3,26,'#ff8a72');if(!calm.matches&&navigator.vibrate)try{navigator.vibrate(60)}catch(e){}
  if(job.hearts<=0){job.lock=true;Snd.quiet();later(.9,()=>result('실수가 세 번 쌓였어요'))}else later(1.3,()=>{if(!job.lock)mood('calm')});
}

/* ═════ 자리 잡기 ═════ */
function layout(){
  if(!job||$('work').hidden)return;const f=fit($('board'));if(!f)return;const[,W,H]=f;
  const tk=document.querySelector('.ticket').getBoundingClientRect(),pn=document.querySelector('.panel').getBoundingClientRect(),br=document.querySelector('.bar').getBoundingClientRect(),side=tk.width<W*.5;
  const x=side?tk.right+22:12,y=side?br.bottom+16:tk.bottom+12,r=side?Math.max(22,Math.min(tk.right*.55,W-x-420)):12;
  F={x,y,w:Math.max(200,W-x-r),h:Math.max(170,pn.top-14-y),W,H,side};
  const k=[W,H,F.x,F.y,F.w,F.h,job.phase].map(Math.round).join();if(k!==bgKey){bgKey=k;backdrop(W,H)}
}
function backdrop(W,H){
  const d=Math.min(2,devicePixelRatio||1);bg=document.createElement('canvas');bg.width=W*d;bg.height=H*d;const c=bg.getContext('2d');c.scale(d,d);
  wood(c,0,0,W,H);
  const p=job.phase;
  if(p<2)velvet(c,F.x,F.y,F.w,F.h,24,p?'#2f7f6f':WINE,p?'#a5dccb':'#e9a2ae');
  if(p===3)velvet(c,F.x,F.y,F.w,F.h,24,'#e9a63a','#fff0c2');
  if(p===2){rr(c,F.x+2,F.y+8,F.w,F.h,26,'#0003',0);rr(c,F.x,F.y,F.w,F.h,26,'#c6d1d0',4);rr(c,F.x+13,F.y+13,F.w-26,F.h-26,17,'#5fb9bd',4);
    c.save();c.beginPath();c.roundRect(F.x+13,F.y+13,F.w-26,F.h-26,17);c.clip();c.fillStyle='#4aa4ac';c.beginPath();c.moveTo(F.x,F.y+F.h*.8);for(let i=0;i<=12;i++)c.lineTo(F.x+F.w*i/12,F.y+F.h*.8+Math.sin(i*1.3)*8);c.lineTo(F.x+F.w,F.y+F.h);c.lineTo(F.x,F.y+F.h);c.fill();c.strokeStyle='#d9f3f0';c.lineWidth=5;c.beginPath();c.moveTo(F.x,F.y+24);for(let i=0;i<=16;i++)c.lineTo(F.x+F.w*i/16,F.y+24+(i%2?5:0));c.stroke();
    c.strokeStyle='#3f969f';c.lineWidth=2.5;for(let i=0;i<9;i++){const x=F.x+30+(F.w-60)*((i*.377)%1),y=F.y+60+(F.h-110)*((i*.618)%1);c.beginPath();c.moveTo(x-16,y);c.quadraticCurveTo(x-8,y-7,x,y);c.quadraticCurveTo(x+8,y+7,x+16,y);c.stroke()}c.restore();
    for(const[x,y]of[[8,8],[F.w-8,8],[8,F.h-8],[F.w-8,F.h-8]])blob(c,F.x+x,F.y+y,4,4,'#eef4f3',2)}
  if(F.side){ // 오른쪽 빈 작업대에 공구
    const rx=(F.x+F.w+W)/2,gap=W-F.x-F.w;if(gap>90){c.save();c.translate(rx,F.y+F.h*.2);dish(c,[[-13,-6,'red'],[7,-11,'blue'],[15,7,'white'],[-4,11,'green',10,'emerald']]);c.restore();c.save();c.translate(rx,F.y+F.h*.55);c.rotate(.12);p===0?sizer(c):p===1?loupe(c,1.15):p===2?pliers(c,.9,.5):loupe(c,1.15);c.restore()}
  }
}
function gemBox(){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const q of job.o.gems){const[x,y]=gemPos(job.o,q),r=q.r*1.45+6;a=Math.min(a,x-r);b=Math.min(b,y-r);c=Math.max(c,x+r);d=Math.max(d,y+r)}return{x:(a+c)/2,y:(b+d)/2,w:c-a,h:d-b}}
const GA=54; // 아래 눈금판 높이
const tight=()=>F.h<310, rowH=()=>tight()?52:66, perRow=()=>Math.max(3,Math.floor((F.w-30)/(tight()?44:70)));
function trayRows(){return Math.ceil(job.P.items.length/perRow())}
function target(){
  const b=pieceBox(job.o),cx=F.x+F.w/2;
  if(job.phase===1){const g=gemBox(),low=job.P?.sub==='place'?trayRows()*rowH()+18:GA+14,h=F.h-low-16,k=Math.min((F.w-34)/g.w,h/g.h,3.3);return{k,x:cx-g.x*k,y:F.y+12+h/2-g.y*k}}
  if(job.phase===2){const w=F.w-26,h=F.h-26,k=Math.min(w*.5/b.w,h*.54/b.h,1);return{k,x:cx+job.off.x,y:F.y+F.h/2-b.cy*k+job.off.y}}
  if(!job.phase){const h=F.h-GA-22,k=Math.min(h/284,(F.w-20)/278,2);return{k,x:cx,y:F.y+10+h/2+2*k}}
  const low=20,h=F.h-low-14,k=Math.min(h/(b.h+14),(F.w-24)/(b.w+26),2);return{k,x:cx,y:F.y+10+h/2-b.cy*k}
}
const scr=(x,y)=>[cam.x+x*cam.k,cam.y+y*cam.k], loc=(x,y)=>[(x-cam.x)/cam.k,(y-cam.y)/cam.k];
const itemXY=i=>{const n=job.P.items.length,per=perRow(),rows=trayRows(),row=Math.floor(i/per),m=Math.min(per,n-row*per);return[F.x+F.w/2+(i%per-(m-1)/2)*Math.min(82,(F.w-30)/per),F.y+F.h-14-(rows-row-.5)*rowH()]};
function cellXY(i,off=0){const a=cellA(i),r=BASE*SHAPES[job.o.shape](a)*stretch(job.s,a)+off;return[r*Math.cos(a),r*Math.sin(a)]}

/* ═════ 1 성형 ═════ */
const hit=p=>.02+p*.125*METALS[job.o.metal].soft;
function preview(){const s=job.s.slice(),H=job.H,d=hit(H.p);s[H.i]+=d;for(const k of[1,SEG-1])s[(H.i+k)%SEG]+=d*.3;return s}
function strike(){
  const H=job.H;if(!H.on)return;H.on=false;job.s=preview();H.t=.16;const v=job.s[H.i],a=segA(H.i),R=BASE*SHAPES[job.o.shape](a)*v,[x,y]=scr(R*Math.cos(a),R*Math.sin(a));
  Snd.tap(H.p);shake=calm.matches?0:2+H.p*5;stop=calm.matches?0:.04;spark(x,y,5+H.p*9);
  const e=v-1;if(e>.14){Snd.crack();for(let k=0;k<SEG;k++)job.s[k]=Math.min(job.s[k],1.05);hurt('금이 갔어요!',x,y-30)}
  else if(e>job.t.tol*1.4)pop(x,y-28,'너무 늘었어요',.8,20,'#ffb199');else if(Math.abs(e)<=job.t.tol)pop(x,y-28,'딱!',.7,24,'#bff5cf');
  doneBtn();
}
function shrinkAll(){if(!job||job.phase||job.lock)return;job.shrinks++;job.s=job.s.map(v=>v-.02);Snd.shrink();shake=calm.matches?0:3;doneBtn()}
function shapeScore(){const t=job.t.tol;return 100-job.s.reduce((a,v)=>a+Math.max(0,Math.abs(v-1)-t*.35)/t,0)/SEG*36-job.shrinks*2}
function confirmShape(){const s=shapeScore();if(s<50){Snd.nope();hurt('본이랑 안 맞아요',F.x+F.w/2,F.y+F.h*.45);return}job.s=job.s.map(v=>1+(v-1)*.35);finish(s)}

/* ═════ 2 세팅 ═════ */
function tryPlace(k,seat){
  const P=job.P,it=P.items[k],q=job.o.gems[seat];
  if(q&&!job.seat[seat]&&q.cut===it.cut&&q.color===it.color){it.used=true;job.seat[seat]=true;Snd.drop();const[x,y]=scr(...gemPos(job.o,q));burst(x,y,8);
    if(job.seat.every(Boolean)){job.lock=true;later(.35,()=>{job.lock=false;sub()})}else for(let i=0;i<P.items.length;i++)if(P.items[P.sel].used)P.sel=(P.sel+1)%P.items.length;
    return true}
  job.wrong++;Snd.nope();pop(F.x+F.w/2,F.y+F.h*.42,q&&q.cut===it.cut?'의뢰서랑 색이 달라요':'자리랑 모양이 달라요',1.1,24,'#ffd0b8');return false;
}
const prong=()=>job.P&&job.prongs[job.P.g][job.P.i];
const allProngs=()=>job.prongs.flatMap((l,g)=>l.map((p,i)=>({p,g,i})));
function prongXY(g,i,out=1.2){const q=job.o.gems[g],p=job.prongs[g][i],[x,y,r]=gemPos(job.o,q),R=q.r*edge(q,p.a)*out;return[x+Math.cos(p.a+r)*R,y+Math.sin(p.a+r)*R,p.a+r]}
function release(){
  const P=job.P;if(!P?.on)return;P.on=false;const p=prong(),q=job.o.gems[P.g],[x,y]=scr(...prongXY(P.g,P.i));p.n++;
  if(p.b<p.lo){p.b=Math.max(0,p.b-.07);Snd.tap(.1);pop(x,y-26,'조금 더',.6,20);return}
  const c=(p.lo+p.hi)/2,w=(p.hi-p.lo)/2,over=p.b>p.hi;p.done=true;p.bad=over;p.q=(over?clamp(82-(p.b-p.hi)*200,45,80):100-(Math.abs(p.b-c)/w)**2*10)-Math.max(0,p.n-1)*3;
  Snd.click();spark(x,y,6);pop(x,y-26,over?'너무 눌렀어요':p.q>=97?'딸깍!':'고정',.7,over?20:24,over?'#ffb199':'#bff5cf');
  const l=job.prongs[P.g],v=l.filter(z=>z.done).reduce((a,z)=>[a[0]+Math.cos(z.a),a[1]+Math.sin(z.a)],[0,0]);
  if(l.length>=4&&!job.tilt[P.g]&&Math.hypot(...v)>1.25){job.tilt[P.g]=true;pop(F.x+F.w/2,F.y+F.h*.36,'보석이 기울었어요. 마주 보는 발부터!',1.6,22,'#ffd0b8')}
  nextProng();
}
function nextProng(){
  const P=job.P,A=allProngs(),left=A.filter(z=>!z.p.done);
  if(!left.length){const m=A.reduce((a,z)=>a+z.p.q,0)/A.length;return finish(m-job.wrong*5-job.tilt.filter(Boolean).length*5-job.cracks*6)}
  const a0=prong().a,same=left.filter(z=>z.g===P.g),pool=same.length?same:left;
  const n=same.length?pool.reduce((b,z)=>Math.cos(z.p.a-a0)<Math.cos(b.p.a-a0)-.01?z:b):pool[0];P.g=n.g;P.i=n.i;
}
function crackGem(){const P=job.P,q=job.o.gems[P.g],[x,y]=scr(...gemPos(job.o,q)),p=prong();P.on=false;p.b=0;p.n=0;job.cracks++;Snd.crack();for(let i=0;i<14;i++)fx.push({k:'shard',x,y,vx:(Math.random()-.5)*380,vy:-Math.random()*300,t:0,life:.8,c:hsl(COLORS[q.color].h,COLORS[q.color].s,COLORS[q.color].l+10),r:4+Math.random()*5,g:900});hurt('빠직! 금이 갔어요',x,y-34)}

/* ═════ 3 세척 ═════ */
const washed=()=>job.dirt?1-job.dirt.reduce((a,d)=>a+Math.max(0,d.v),0)/job.dirt.length:0;
function jets(){const b=pieceBox(job.o),k=target().k,ax=Math.max(14,(F.w-26)/2-b.w*k-6),ay=Math.max(14,(F.h-26)/2-b.h*k*.92-4),t=job.jt,n=job.d>=6?2:1,r=job.t.jet*k*(n>1?.84:1);
  return Array.from({length:n},(_,i)=>({x:F.x+F.w/2+Math.sin(t+i*2.4)*ax*(i?-.9:1),y:F.y+F.h/2+Math.cos(t*1.37+i*1.8)*ay,r}))}
function moveBath(dx,dy,dt){
  const b=pieceBox(job.o),k=target().k,mx=(F.w-26)/2-b.w*k/2-2,my=(F.h-26)/2-b.h*k/2-2,o=job.off,nx=o.x+dx,ny=o.y+dy,cx=clamp(nx,-mx,mx),cy=clamp(ny,-my,my),v=Math.hypot(dx,dy)/Math.max(dt,.008);
  if((cx!==nx||cy!==ny)&&v>260&&clock>job.cool){job.cool=clock+.9;job.hits++;Snd.clank();shake=calm.matches?0:6;pop(cam.x,cam.y-30,'쨍! 흠집이 났어요',.9,22,'#ffd0b8')}
  o.x=cx;o.y=cy;
}
const washScore=()=>washed()*100-job.hits*6;

/* ═════ 4 광택 ═════ */
function shone(){let a=0,n=0;job.shine.forEach((v,i)=>{if(!job.skip[i]){a+=Math.min(1,v/.93);n++}});return a/n}
function rubAt(x,y,dist){ // 공방 좌표
  let on=false;const T=job.t;
  for(const q of job.o.gems){const[a,b]=gemPos(job.o,q);if(Math.hypot(a-x,b-y)<q.r*.86){if(clock>job.cool){job.cool=clock+.8;job.touch++;Snd.clank();const[u,v]=scr(x,y);spark(u,v,7);pop(u,v-34,'보석에 닿았어요',.8,20,'#8d1f3a')}return false}}
  for(let i=0;i<CELLS;i++){const[a,b]=cellXY(i),d=Math.hypot(a-x,b-y);if(d>33)continue;on=true;if(job.skip[i])continue;const w=1-d/33*.45,o=job.shine[i];
    job.shine[i]=Math.min(1,o+dist*.004*w);job.heat[i]+=dist*T.heat*w;
    if(o<.93&&job.shine[i]>=.93){const[u,v]=scr(a,b);fx.push({k:'star',x:u,y:v,vx:0,vy:0,t:0,life:.55,r:15,g:0});Snd.sparkle(i)}
    if(job.heat[i]>1){for(let j=-2;j<=2;j++){const m=(i+j+CELLS)%CELLS;job.heat[m]=.2;job.shine[m]*=.45}job.burns++;Snd.burn();const[u,v]=scr(a,b);for(let j=0;j<8;j++)fx.push({k:'smoke',x:u,y:v,vx:(Math.random()-.5)*50,vy:-40-Math.random()*50,t:-j*.05,life:1,r:9+Math.random()*8,g:0});hurt('앗 뜨거! 탔어요',u,v-34);return false}}
  return on;
}
function shineScore(){return shone()*100-job.touch*3-job.burns*6}

/* ═════ 입력 ═════ */
const B=$('board'), at=e=>{const r=B.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const segAt=(x,y)=>{const[a,b]=loc(x,y);return((Math.round((Math.atan2(b,a)+Math.PI/2)/TAU*SEG)%SEG)+SEG)%SEG};
B.addEventListener('pointerdown',e=>{
  if(!job||job.lock||dlg.open||job.ptr||(e.button>0))return;e.preventDefault();B.focus({preventScroll:true});Snd.boot();
  const[x,y]=at(e);job.ptr={id:e.pointerId,x,y,type:e.pointerType,d:0};try{B.setPointerCapture(e.pointerId)}catch(_){}
  if(job.phase===0){const[a,b]=loc(x,y);if(Math.hypot(a,b)<18||y>F.y+F.h-GA+4)return;Object.assign(job.H,{i:segAt(x,y),on:true,p:0,dir:1})}
  if(job.phase===1){const P=job.P;
    if(P.sub==='place'){let b=-1,d=44;P.items.forEach((it,i)=>{const[u,v]=itemXY(i),q=Math.hypot(u-x,v-y);if(!it.used&&q<d){d=q;b=i}});if(b>=0){P.grab=P.sel=b;P.items[b].dx=P.items[b].dy=0;Snd.ui()}}
    else{let b=null,d=74;for(const z of allProngs()){if(z.p.done)continue;const[u,v]=scr(...prongXY(z.g,z.i)),q=Math.hypot(u-x,v-y);if(q<d){d=q;b=z}}if(b){P.g=b.g;P.i=b.i;P.on=true}}}
  if(job.phase===3)job.rub=clock;
});
B.addEventListener('pointermove',e=>{
  if(!job)return;const[x,y]=at(e);job.mouse=e.pointerType==='mouse'?[x,y]:null;const p=job.ptr;
  if(!p){if(job.phase===0&&job.mouse&&!job.lock)job.H.i=segAt(x,y);return}
  if(p.id!==e.pointerId||job.lock)return;const dx=x-p.x,dy=y-p.y,t=performance.now(),dt=Math.min(.05,(t-(p.t||t-16))/1000);p.t=t;
  if(job.phase===1&&job.P.grab>=0){const it=job.P.items[job.P.grab];it.dx+=dx;it.dy+=dy}
  if(job.phase===2)moveBath(dx,dy,dt);
  if(job.phase===3){const len=Math.hypot(dx,dy),n=Math.max(1,Math.ceil(len/(12*cam.k)));for(let i=1;i<=n&&!job.lock;i++)if(rubAt(...loc(p.x+dx*i/n,p.y+dy*i/n),len/n/cam.k))job.rub=clock}
  p.x=x;p.y=y;
});
function lift(e){
  if(!job?.ptr||job.ptr.id!==e.pointerId)return;const p=job.ptr,ok=e.type==='pointerup';job.ptr=null;
  if(job.lock){job.H.on=false;if(job.P)job.P.on=false,job.P.grab=-1;return}
  if(job.phase===0){if(ok)strike();else job.H.on=false}
  if(job.phase===1){const P=job.P;if(P.grab>=0){const k=P.grab,it=P.items[k];P.grab=-1;const[u,v]=itemXY(k),x=u+it.dx,y=v+it.dy;let b=-1,d=1e9;job.o.gems.forEach((q,i)=>{if(job.seat[i])return;const[a,c]=scr(...gemPos(job.o,q)),m=Math.hypot(a-x,c-y)-q.r*cam.k;if(m<d){d=m;b=i}});if(ok&&d<24)tryPlace(k,b);it.dx=it.dy=0}else if(ok)release();else P.on=false}
}
B.addEventListener('pointerup',lift);B.addEventListener('pointercancel',lift);B.addEventListener('pointerleave',()=>{if(job)job.mouse=null});B.addEventListener('contextmenu',e=>e.preventDefault());
const held={};
addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='KeyM'&&!e.repeat)return toggleMute();
  if(!job||dlg.open||$('work').hidden)return;
  if((e.code==='Escape'||e.code==='KeyP')&&!e.repeat){e.preventDefault();return pauseDlg()}
  if(e.target.tagName==='BUTTON'&&(e.code==='Enter'||e.code==='Space'))return;
  const L=e.code==='ArrowLeft'||e.code==='KeyA',R=e.code==='ArrowRight'||e.code==='KeyD',D=e.code==='ArrowDown'||e.code==='KeyS',U=e.code==='ArrowUp'||e.code==='KeyW',S=e.code==='Space',N=e.code==='Enter';
  if(!(L||R||D||U||S||N))return;e.preventDefault();Snd.boot();if(job.lock)return;held[L?'l':R?'r':D?'d':U?'u':S?'s':'n']=true;const dir=R?1:L?-1:0;
  if(job.phase===0){if(dir&&!job.H.on)job.H.i=(job.H.i+dir+SEG)%SEG;if(e.repeat)return;if(S)Object.assign(job.H,{on:true,p:0,dir:1});if(D)shrinkAll();if(N&&!job.H.on)confirmShape()}
  else if(job.phase===1){const P=job.P;
    if(P.sub==='place'){if(dir)do P.sel=(P.sel+dir+P.items.length)%P.items.length;while(P.items[P.sel].used);if((N||S)&&!e.repeat){const it=P.items[P.sel],m=job.o.gems.findIndex((q,i)=>!job.seat[i]&&q.cut===it.cut&&q.color===it.color);tryPlace(P.sel,m>=0?m:job.seat.indexOf(false))}}
    else{if(dir&&!P.on){const A=allProngs().filter(z=>!z.p.done),k=A.findIndex(z=>z.g===P.g&&z.i===P.i),z=A[(k+dir+A.length)%A.length];P.g=z.g;P.i=z.i}if(S&&!e.repeat)P.on=true}}
  else if(N&&!e.repeat&&!$('done').disabled)$('done').click();
});
addEventListener('keyup',e=>{const k={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowDown:'d',KeyS:'d',ArrowUp:'u',KeyW:'u',Space:'s',Enter:'n'}[e.code];if(!k||!held[k])return;held[k]=false;if(k==='s'&&job&&!job.lock&&!dlg.open){if(job.phase===0)strike();if(job.phase===1)release()}});
const letGo=()=>{for(const k in held)held[k]=false;if(job){job.ptr=null;job.H.on=false;if(job.P){job.P.on=false;job.P.grab=-1}}};
$('shrink').onclick=()=>{shrinkAll();B.focus({preventScroll:true})};
$('done').onclick=()=>{if(!job||job.lock)return;B.focus({preventScroll:true});if(job.phase===0)confirmShape();else if(job.phase===2)finish(washScore());else if(job.phase===3)finish(shineScore())};
$('pause').onclick=()=>pauseDlg();

/* ═════ 진행 ═════ */
function update(dt){
  clock+=dt;for(let i=0;i<queue.length;i++){const q=queue[i];if(clock>=q.t){queue.splice(i--,1);if(q.j===job)q.f();if(!job||dlg.open)return}}
  if(!job)return;const T=job.t;
  if(!job.lock){job.left-=dt;if(job.left<=0){job.left=0;$('left').textContent=0;$('leftBar').style.transform='scaleX(0)';job.lock=true;Snd.quiet();letGo();mood('sad');later(.3,()=>result('손님이 가실 시간이에요'))}}
  const w=target(),e=job.phase===2&&job.vis>.6?1:1-Math.exp(-dt*9);job.vis=job.phase===2?job.vis+dt:0;for(const k of['x','y','k'])cam[k]=lerp(cam[k],w[k],e);
  if(job.lock)return;
  if(job.phase===0){const H=job.H;if(H.on){H.p+=T.ham*dt*H.dir;if(H.p>=1){H.p=1;H.dir=-1}if(H.p<=0){H.p=0;H.dir=1}}}
  if(job.phase===1&&job.P.on){const p=prong();p.b+=T.press*dt*(.75+p.b*.6);if(p.b>=1.06)crackGem()}
  if(job.phase===2){job.jt+=dt*T.drift;
    const K=job.keyV,ax=(held.r?1:0)-(held.l?1:0),ay=(held.d?1:0)-(held.u?1:0);K.x=lerp(K.x,ax*250,1-Math.exp(-dt*10));K.y=lerp(K.y,ay*250,1-Math.exp(-dt*10));if(Math.hypot(K.x,K.y)>4)moveBath(K.x*dt,K.y*dt,dt);
    let power=0;for(const j of jets()){for(const d of job.dirt){if(d.v<=0)continue;const[x,y]=scr(d.x,d.y),q=Math.hypot(x-j.x,y-j.y);if(q<j.r){power=1;d.v-=T.wash*dt*(1.15-q/j.r*.6);if(d.v<=0){d.v=0;Snd.sparkle(job.dirt.filter(z=>z.v<=0).length);burst(x,y,5)}}}
      if(Math.random()<dt*34){const a=Math.random()*TAU,r=Math.sqrt(Math.random())*j.r;fx.push({k:'bub',x:j.x+Math.cos(a)*r,y:j.y+Math.sin(a)*r,vx:0,vy:-46,t:0,life:.8,r:3+Math.random()*6,g:0})}}
    Snd.ultra(power?.15:.055);if(washed()>=.9999)finish(washScore(),'속까지 깨끗!')}
  if(job.phase===3){for(let i=0;i<CELLS;i++)job.heat[i]=Math.max(0,job.heat[i]-dt*.55);
    const d=(held.r?1:0)-(held.l?1:0);if(d){job.keyA+=d*dt*2.7;const a=job.keyA,near=job.o.kind!=='pendant'&&job.o.gems.some(q=>{const g=q.a*Math.PI/180-Math.PI/2;return Math.cos(a-g)>Math.cos((q.r+7)/100)}),r=BASE*SHAPES[job.o.shape](a)-(near?26:0);job.kp=[r*Math.cos(a),r*Math.sin(a)];if(rubAt(...job.kp,dt*290))job.rub=clock}
    Snd.rub(clock-(job.rub??-9)<.12&&(d||job.ptr)?.16:0);if(!job.lock&&shone()>=.9999)finish(shineScore(),'얼굴이 비쳐요!')}
  if(job.phase>1)doneBtn();
  $('left').textContent=Math.ceil(job.left);$('leftBar').style.transform=`scaleX(${job.left/job.o.time})`;$('clock').classList.toggle('hurry',job.left<20);
}
function pop(x,y,t,life=1,size=24,c='#fff4da'){fx=fx.filter(f=>f.k!=='txt'||Math.abs(f.y0-y)>16||f.t>f.life*.5);fx.push({k:'txt',x,y,y0:y,vx:0,vy:0,t:0,life,size,txt:t,c,g:0})}
function spark(x,y,n){for(let i=0;i<n;i++){const a=Math.random()*TAU,v=90+Math.random()*260;fx.push({k:'sp',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,life:.3+Math.random()*.2,r:3,g:500})}}
function burst(x,y,n){for(let i=0;i<n;i++){const a=i/n*TAU,v=70+Math.random()*(n*13);fx.push({k:'star',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,life:.6+Math.random()*.4,r:7+Math.random()*8,g:120})}}

/* ═════ 그리기 ═════ */
function gauge(c,v,lo,hi,left,right,on){ // 손가락에 가리지 않는 아래 눈금판
  const w=Math.min(420,F.w-36),x=F.x+(F.w-w)/2,y=F.y+F.h-GA-2,h=26;rr(c,x-8,y-4,w+16,GA-6,10,'#fffaf0',3);
  c.font='700 13px Txt,sans-serif';c.fillStyle='#6d5140';c.textAlign='left';c.textBaseline='alphabetic';c.fillText(left,x+2,y+40);c.textAlign='right';c.fillText(right,x+w-2,y+40);
  rr(c,x,y+3,w,h-4,7,'#e6d3ab',2.5);c.fillStyle='#e5553c';c.fillRect(x+w*hi,y+4.5,w*(1-hi)-3,h-7);c.fillStyle='#43a866';c.fillRect(x+w*lo,y+4.5,w*(hi-lo),h-7);line(c,2.5,[x+w*lo,y+4],[x+w*lo,y+h-2]);line(c,2.5,[x+w*hi,y+4],[x+w*hi,y+h-2]);
  const m=x+w*clamp(v,.01,.99);c.beginPath();c.moveTo(m,y+h-2);c.lineTo(m-9,y+h+12);c.lineTo(m+9,y+h+12);c.closePath();c.fillStyle=on?GOLD:'#fff';c.fill();ink(c,2.6);c.stroke();line(c,3.4,[m,y+2],[m,y+h]);
}
function draw(){
  const f=fit(B);if(!f||!job)return;const[c,W,H]=f,o=job.o,p=job.phase,t=calm.matches?0:clock;
  c.save();if(shake>.2){c.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake)}
  if(bg)c.drawImage(bg,0,0,W,H);
  const st={s:job.s,seat:job.seat,prongs:job.prongs,shine:job.shine,heat:job.heat,dirt:job.dirt};
  job.prongs.forEach((l,g)=>l.forEach((z,i)=>z.sel=p===1&&job.P.sub==='prong'&&job.P.g===g&&job.P.i===i&&!job.lock));
  const world=()=>{c.save();c.translate(cam.x,cam.y);c.scale(cam.k,cam.k)};
  if(p===0){world();const h=thick(o)/2;
    // 종이 본
    c.save();c.rotate(-.02);rr(c,-132,-132,264,264,8,'#00000030',0);rr(c,-134,-138,268,268,8,'#fffaf0',3);c.restore();
    c.beginPath();bandPath(c,o,ONE,h);c.closePath();c.fillStyle='#f6cfd2';c.fill();c.beginPath();bandPath(c,o,ONE,-h);c.closePath();c.fillStyle='#fffaf0';c.fill();
    {const m=job.s.reduce((a,v)=>a+v,0)/SEG,pd=o.kind==='pendant',n=pd?o.size*m:Math.max(0,o.size+(m-1)*50),u=pd?'mm':'호';c.fillStyle='#8d1f3a';c.textAlign='center';c.textBaseline='middle';c.font=`800 ${pd?25:34}px Sign,serif`;c.fillText(n.toFixed(1)+u,0,-6);c.font='700 14px Txt,sans-serif';c.fillStyle='#6d5140';c.fillText(`목표 ${o.size}${u}`,0,22)}
    band(c,o,{s:job.s},t);
    c.setLineDash([9,7]);c.lineCap='butt';c.strokeStyle='#fffaf0';c.lineWidth=6;c.beginPath();bandPath(c,o,ONE,h);c.closePath();c.stroke();c.strokeStyle='#d63a2f';c.lineWidth=3.2;c.stroke();c.setLineDash([]);
    const G=job.H,near=G.on||fine.matches;if(G.on){const s=preview(),e=s[G.i]-1;c.strokeStyle=INK;c.lineWidth=6.5;c.beginPath();const a0=(G.i-1.4)/SEG*TAU,a1=(G.i+1.4)/SEG*TAU;bandPath(c,o,s,h,a0,a1,24);c.stroke();c.strokeStyle=Math.abs(e)<=job.t.tol?'#5fe08c':e>0?'#ff6a4d':GOLD;c.lineWidth=3.6;c.stroke()}
    for(let i=0;i<SEG;i++){const a=segA(i),e=job.s[i]-1,R=BASE*SHAPES[o.shape](a)+h+13,x=R*Math.cos(a),y=R*Math.sin(a),ok=Math.abs(e)<=job.t.tol;
      blob(c,x,y,ok?6.5:5.5,ok?6.5:5.5,ok?'#43a866':e>0?'#e5553c':'#fffaf0',2.6);if(ok)line(c,2.2,[x-2.8,y],[x-.6,y+2.4],[x+3,y-2.4])}
    if(near){const a=segA(G.i),R=BASE*SHAPES[o.shape](a)*job.s[G.i];c.beginPath();c.arc(R*Math.cos(a),R*Math.sin(a),h+5,0,TAU);c.strokeStyle=INK;c.lineWidth=6;c.stroke();c.strokeStyle='#fff';c.lineWidth=3;c.stroke();
      c.save();const lift=G.on?18+G.p*34:G.t>0?0:22,D=R+h+lift;c.translate(D*Math.cos(a),D*Math.sin(a));const flip=Math.cos(a)<-.01?-1:1;c.rotate(a+Math.PI/2+(flip<0?.0:0));c.scale(flip,1);c.rotate(-Math.PI/2);c.scale(.62,.62);c.translate(39,0);c.rotate(0);hammer(c,1);c.restore()}
    c.restore();
    const v=(G.on?preview():job.s)[G.i],lo=.78,hi=1.1,n=z=>(z-lo)/(hi-lo);gauge(c,n(v),n(1-job.t.tol),n(1+job.t.tol),'작다','크다',G.on)}
  if(p===1){c.save();c.beginPath();c.roundRect(F.x+2,F.y+2,F.w-4,F.h-4,22);c.clip();world();if(o.kind==='pendant'){mount(c,o,{...st,nochain:1},t);band(c,o,st,t)}else{band(c,o,st,t);mount(c,o,st,t)}c.restore();c.restore();const P=job.P;
    if(P.sub==='place'){const rows=trayRows(),ty=F.y+F.h-14-rows*rowH();rr(c,F.x+12,ty,F.w-24,rows*rowH()+4,14,'#fffaf0',3);
      P.items.forEach((it,i)=>{if(it.used)return;const[x,y]=itemXY(i),g=P.grab===i,ox=x+it.dx,oy=y+it.dy;if(!g){blob(c,x+1,y+20,17,4,'#0002',0)}if(i===P.sel&&fine.matches&&!g){c.beginPath();{const z=tight()?21:29;c.roundRect(x-z,y-z,z*2,z*2,12)};c.fillStyle='#f6cfd2';c.fill();ink(c,2.5);c.stroke()}
        c.save();c.translate(ox,oy);gem(c,it.cut,it.color,g?it.r*cam.k:clamp(it.r*.8,13,tight()?18:24),1,t);c.restore();
        if(g&&job.ptr?.type==='mouse')tweezers(c,ox,oy-it.r*cam.k*.3)})}
    else{const q=prong();if(!job.lock){const[x,y,a]=prongXY(P.g,P.i,1.0),[u,v]=scr(x,y),R=o.gems[P.g].r*.42*cam.k;c.save();c.translate(u+Math.cos(a)*R*lerp(1.5,.75,q.b),v+Math.sin(a)*R*lerp(1.5,.75,q.b));c.rotate(a-Math.PI/2);c.translate(0,54);c.globalAlpha=P.on?1:.82;pliers(c,1.05,lerp(.9,.15,clamp(q.b)));c.restore()}
      const m=1.06;gauge(c,q.b/m,q.lo/m,q.hi/m,'헐겁다','깨진다',P.on)}}
  if(p===2){for(const j of jets()){c.save();c.translate(j.x,j.y);const g=c.createRadialGradient(0,0,j.r*.1,0,0,j.r);g.addColorStop(0,'#ffffffd8');g.addColorStop(.75,'#ffffff70');g.addColorStop(1,'#ffffff30');c.beginPath();for(let i=0;i<=40;i++){const a=i/40*TAU,r=j.r*(1+Math.sin(a*8+t*9)*.05);c[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}c.fillStyle=g;c.fill();c.strokeStyle='#fff';c.lineWidth=4;c.stroke();for(let i=0;i<10;i++){const a=i*2.4+t*.7,r=j.r*(.2+((i*.37+t*.35)%1)*.72);c.beginPath();c.arc(Math.cos(a)*r,Math.sin(a)*r,3+i%4*1.6,0,TAU);c.fillStyle='#fff';c.fill();c.strokeStyle='#3f969f';c.lineWidth=1.8;c.stroke()}c.restore()}
    world();const b=t*60;c.translate(Math.sin(b)*.7,Math.cos(b*1.3)*.7);piece(c,o,st,t);c.restore()}
  if(p===3){world();c.save();c.translate(3,9);c.globalAlpha=.22;c.beginPath();bandPath(c,o,job.s,thick(o)/2);c.closePath();c.fillStyle='#000';c.fill();c.restore();piece(c,o,st,t);c.restore();
    const kb=held.l||held.r,m=kb&&job.kp?scr(...job.kp):job.ptr?[job.ptr.x,job.ptr.y]:job.mouse;if(m&&!job.lock){c.save();c.translate(...m);if(job.ptr&&job.ptr.type!=='mouse')c.globalAlpha=.8;buff(c,34*clamp(cam.k,.7,1.25),clock-(job.rub??-9)<.12?clock*22:0);c.restore()}
    const h=Math.max(...job.heat);if(h>.45&&!job.lock){const w=150,x=F.x+F.w/2-w/2,y=F.y+16;rr(c,x-62,y-7,w+74,30,9,'#fffaf0',3);c.font='700 14px Txt,sans-serif';c.fillStyle=h>.75?'#d63a2f':INK;c.textAlign='left';c.textBaseline='middle';c.fillText(h>.75?'뜨거워!':'따끈',x-53,y+9);rr(c,x,y+1,w,14,5,'#e6d3ab',2.2);c.fillStyle=h>.75?'#e5402a':'#f4a236';c.fillRect(x+1.5,y+2.5,(w-3)*clamp(h),11)}}
  c.restore();
  for(const q of fx){if(q.t<0)continue;const a=1-q.t/q.life;c.save();
    if(q.k==='txt'){c.font=`800 ${q.size}px Sign,serif`;let half=c.measureText(q.txt).width/2+10;const k=Math.min(1,(W-16)/(half*2));half*=k;c.translate(clamp(q.x,half+4,W-half-4),q.y-Math.min(1,q.t*4)*12);const z=(q.t<.12&&!calm.matches?lerp(.7,1,q.t/.12):1)*k;c.scale(z,z);c.globalAlpha=Math.min(1,a*3);c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.strokeStyle=INK;c.lineWidth=q.size*.3;c.strokeText(q.txt,0,0);c.fillStyle=q.c;c.fillText(q.txt,0,0)}
    else if(q.k==='star'){c.globalAlpha=Math.min(1,a*2);star4(c,q.x,q.y,q.r+3,INK,q.t*2);star4(c,q.x,q.y,q.r,'#fff6c8',q.t*2)}
    else if(q.k==='sp'){c.globalAlpha=a;c.strokeStyle='#ffe26a';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(q.x,q.y);c.lineTo(q.x-q.vx*.035,q.y-q.vy*.035);c.stroke()}
    else if(q.k==='bub'){c.globalAlpha=a;blob(c,q.x,q.y,q.r,q.r,'#ffffffb0',0);c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(q.x,q.y,q.r,0,TAU);c.stroke()}
    else if(q.k==='shard'){c.globalAlpha=Math.min(1,a*2);c.translate(q.x,q.y);c.rotate(q.t*9);c.beginPath();c.moveTo(-q.r,q.r);c.lineTo(q.r,q.r*.4);c.lineTo(0,-q.r);c.closePath();c.fillStyle=q.c;c.fill();ink(c,2);c.stroke()}
    else if(q.k==='smoke'){c.globalAlpha=a*.7;blob(c,q.x,q.y,q.r*(1+q.t),q.r*(1+q.t),'#7b6a60',2.2)}
    c.restore()}
}
function tweezers(c,x,y){c.save();c.translate(x,y);c.rotate(.5);for(const s of[-1,1]){c.beginPath();c.moveTo(s*3,0);c.quadraticCurveTo(s*15,-50,0,-118);c.strokeStyle=INK;c.lineWidth=9;c.stroke();c.strokeStyle='#dfe7e7';c.lineWidth=4;c.stroke()}c.restore()}
let last=0,blinkT=3;
function frame(n){
  requestAnimationFrame(frame);const dt=Math.min(.05,(n-last)/1000||0);last=n;if(!job||dlg.open)return;
  if(stop>0){stop-=dt;draw();return}
  shake*=Math.exp(-dt*12);job.H.t-=dt;for(const q of fx){q.t+=dt;if(q.t>0){q.vy+=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt}}fx=fx.filter(q=>q.t<q.life);
  blinkT-=dt;if(blinkT<0){gb=gb?0:1;blinkT=gb?.12:2+Math.random()*3;if(job.mood==='calm')guest()}
  update(dt);if(job)draw();
}

/* ═════ 창 ═════ */
const dlg=$('dlg');let onCancel=null;
function show(html,cancel,cls=''){letGo();Snd.quiet();dlg.className=cls;dlg.innerHTML=html;onCancel=cancel;if(!dlg.open)dlg.showModal();dlg.scrollTop=0;(dlg.querySelector('[data-first]')||dlg.querySelector('button')).focus({preventScroll:true})}
function closeDlg(){if(dlg.open)dlg.close()}
dlg.addEventListener('cancel',e=>{e.preventDefault();onCancel&&onCancel()});
dlg.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;Snd.boot();Snd.ui();ACT[b.dataset.a](b)});
const resume=()=>{closeDlg();B.focus({preventScroll:true})};
const ACT={
  resume,home(){closeDlg();home()},close(){closeDlg();if(!$('home').hidden)drawTray()},
  retry(){begin(job.i)},next(){begin(job.i<0?-1:Math.min(LAST,job.i+1))},again(){run={n:0,money:0,hearts:3};begin(-1)},
  buy(b){const i=+b.dataset.i,p=PRICES[save.tools[i]];if(save.money<p)return;save.money-=p;save.tools[i]++;store();Snd.coin();shopDlg(i)},
  cert(){certDlg()},save(){saveCert()}
};
function pauseDlg(){if(!job||dlg.open||job.over)return;show(`<h2>잠깐 손 풀기</h2><p style="text-align:center">시간도 같이 멈췄어요.</p><div class="acts"><button class="btn main" data-a="resume" data-first>이어서 하기</button>${run?'':'<button class="btn" data-a="retry">처음부터 다시</button>'}<button class="btn" data-a="home">의뢰 그만두기</button></div>`,resume)}
function result(fail){
  const o=job.o,avg=fail?0:clamp(job.sc.reduce((a,b)=>a+b,0)/4-job.miss*4,0,100),n=fail?0:starsOf(avg),win=n>0,pt=Math.round(avg);job.over=true;job.lock=true;let pay=0,extra='';
  if(win){pay=Math.round(((9000+3500*job.d)*avg/100+Math.floor(job.left)*60)/100)*100;save.money+=pay;save.made++;if(!run){save.stars[job.i]=Math.max(save.stars[job.i],n);save.best[job.i]=Math.max(save.best[job.i],pt)}}
  if(run){run.hearts=job.hearts;if(win){run.n++;run.money+=pay;if(n===3&&run.hearts<3){run.hearts++;extra='별 셋! 실수 한 번을 되돌렸어요.'}}
    if(run.n>save.endless.n||(run.n===save.endless.n&&run.money>save.endless.money)){save.endless={n:run.n,money:run.money}}}
  store();win?Snd.chime():Snd.fail();
  const last=!run&&job.i===LAST,bill=job.sc.length?`<dl class="bill">${STEPS.map((s,i)=>`<div><dt>${s.n}</dt><dd>${job.sc[i]==null?'–':Math.round(job.sc[i])}</dd></div>`).join('')}</dl>`:'';
  const why=fail||'손님이 다시 해 달래요';
  let acts;
  if(run)acts=win?`<button class="btn main wide" data-a="next" data-first>다음 손님</button><button class="btn wide" data-a="home">오늘은 여기까지</button>`:`<button class="btn main wide" data-a="again" data-first>처음부터 다시</button><button class="btn wide" data-a="home">가게로</button>`;
  else acts=(win?(last?`<button class="btn main wide" data-a="cert" data-first>인증서 받기</button>`:`<button class="btn main wide" data-a="next" data-first>다음 의뢰</button>`):`<button class="btn main wide" data-a="retry" data-first>바로 다시 하기</button>`)+(win?`<button class="btn" data-a="retry">다시 만들기</button>`:'')+`<button class="btn ${win?'':'wide'}" data-a="home">가게로</button>`;
  show(`<div class="res"><canvas class="show" width="768" height="432" role="img" aria-label="${o.name}"></canvas>${starRow(n)}<h2>${win?(pt>=92?'명품이 나왔어요':pt>=80?'솜씨 좋네요':'무사히 납품했어요'):why}</h2><q>“${win?o.ok:o.bad}”</q>${bill}${win?`<p class="sum"><span>평균 ${pt}점</span><span>공임 +${won(pay)}</span></p>`:''}${run?`<p class="sum"><span>완성 ${run.n}점, 공임 ${won(run.money)}</span><span>최고 ${save.endless.n}점</span></p>`:''}${extra?`<p>${extra}</p>`:''}</div><div class="acts two">${acts}</div>`,()=>ACT.home());
  const c=dlg.querySelector('.show').getContext('2d');showcase(c,768,432,o,win,job.o.who,win?null:job);
}
function showcase(c,W,H,o,win,who,j){
  c.fillStyle='#f6dcae';c.fillRect(0,0,W,H);c.fillStyle='#eac88f';for(let y=20;y<H;y+=52)for(let x=(y/52|0)%2?20:60;x<W;x+=80)star4(c,x,y,8,'#eac88f');
  c.fillStyle='#a9653a';c.fillRect(0,H*.72,W,H);rr(c,-6,H*.72,W+12,20,0,'#dfa05c',5);
  c.save();c.translate(W*.2,H*.72-132);c.scale(1.9,1.9);person(c,who,win?'happy':'sad');c.restore();rr(c,-6,H*.72,W*.42,20,0,'#dfa05c',5);
  rr(c,W*.42,H*.62,W*.5,H*.26,26,WINE,5);c.fillStyle='#ffffff20';c.beginPath();c.ellipse(W*.67,H*.67,W*.2,16,0,0,TAU);c.fill();
  const st=j?{s:j.s,seat:j.seat,prongs:j.prongs,shine:j.shine,dirt:j.dirt}:DONE;
  if(o.kind==='ring'&&win&&o.gems.length<3&&!o.gems.some(q=>q.a>0&&q.a<10)){pieceIn(c,o,W*.565,H*.42,250);pieceIn(c,o,W*.79,H*.45,218)}else pieceIn(c,o,W*.67,H*.42,300,st);
  if(win)for(const[x,y,r]of[[.47,.2,20],[.87,.18,26],[.92,.5,15],[.44,.52,13]]){star4(c,W*x,H*y,r+6,INK);star4(c,W*x,H*y,r,'#fff6c8')}
}
function shopDlg(focus=-1){
  show(`<h2>공구 사기</h2><p class="wallet">가진 공임 <b>${won(save.money)}</b></p><ul class="shopping">${TOOLS.map((t,i)=>{const l=save.tools[i],p=PRICES[l];return`<li><div><b>${t.n}</b><span class="lv" role="img" aria-label="${l}단계">${[0,1,2].map(k=>`<i class="${k<l?'on':''}"></i>`).join('')}</span><br>${t.d}</div><button class="btn" data-a="buy" data-i="${i}" ${focus===i?'data-first':''} ${l>2||save.money<p?'disabled':''}>${l>2?'최고급':won(p)}</button></li>`}).join('')}</ul><div class="acts"><button class="btn main" data-a="close" ${focus<0?'data-first':''}>닫기</button></div>`,ACT.close);
}
function certDlg(){
  if(!total()){show('<h2>아직 빈 액자예요</h2><p style="text-align:center">의뢰를 한 건 마치면 세공 인증서를 드려요.</p><div class="acts"><button class="btn main" data-a="close">알겠어요</button></div>',ACT.close);return}
  show(`<h2>세공 인증서</h2><div class="paper" style="margin-top:12px"><img id="certImg" alt="세공 인증서 미리보기" width="1080" height="1350"><label>장인 이름<input id="who" maxlength="8" autocomplete="off" placeholder="이름 없는 장인" value="${esc(save.name)}"></label></div><div class="acts two"><button class="btn main" data-a="save" data-first>PNG로 저장</button><button class="btn" data-a="home">가게로</button></div>`,ACT.home);
  const upd=()=>{$('certImg').src=certificate(save).toDataURL('image/png')};upd();document.fonts?.ready.then(()=>{if($('certImg'))upd()});
  let w;$('who').oninput=e=>{save.name=e.target.value.trim().slice(0,8);store();clearTimeout(w);w=setTimeout(()=>$('certImg')&&upd(),160)};
}
function saveCert(){certificate(save).toBlob(b=>{if(!b)return;const a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download='귀금속공방-세공인증서.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)},'image/png')}

/* ═════ 소리, 시작 ═════ */
function soundBtn(){document.querySelectorAll('.sound').forEach(b=>{b.innerHTML=`<svg><use href="#i-${save.mute?'off':'on'}"/></svg>`;b.setAttribute('aria-label',save.mute?'소리 켜기':'소리 끄기');b.setAttribute('aria-pressed',save.mute)})}
function toggleMute(){save.mute=!save.mute;Snd.boot();Snd.mute=save.mute;if(save.mute)Snd.quiet();store();soundBtn();if(!save.mute)Snd.ui()}
document.querySelectorAll('.sound').forEach(b=>b.onclick=()=>{toggleMute();if(job)B.focus({preventScroll:true})});
addEventListener('pointerdown',()=>{Snd.boot();Snd.music(true)},{once:true});addEventListener('keydown',()=>{Snd.boot();Snd.music(true)},{once:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&job&&!job.over)pauseDlg()});
addEventListener('blur',letGo);
const resize=()=>{layout();if(!$('home').hidden)drawShop()};addEventListener('resize',resize);new ResizeObserver(()=>layout()).observe(document.querySelector('.panel'));new ResizeObserver(()=>layout()).observe(document.querySelector('.ticket'));
Snd.mute=save.mute;soundBtn();sel=Math.max(0,STAGES.findIndex((_,i)=>open(i)&&!save.stars[i]));home();
document.fonts?.ready.then(()=>{if(!$('home').hidden)home()});
requestAnimationFrame(frame);
