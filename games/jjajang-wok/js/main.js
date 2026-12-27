// 화면 전환, 입력, 저장
const KEY='jjajang-wok-v1',$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const blank=()=>({v:1,stars:Array(10).fill(0),best:Array(10).fill(0),name:'',mute:false,met:[],pick:'pour',life:{bowls:0,tosses:0,perfect:0,best:0,maxf:0,deliv:0,nodan:0,sales:0},endless:{bowls:0,sales:0}});
let S=blank();
try{const r=JSON.parse(localStorage.getItem(KEY)||'null');if(r&&r.v===1){const num=(v,m=1e12)=>Number.isFinite(v)?Math.max(0,Math.min(m,Math.floor(v))):0,b=blank();for(let i=0;i<10;i++){b.stars[i]=num(r.stars?.[i],3);b.best[i]=num(r.best?.[i])}for(const k in b.life)b.life[k]=num(r.life?.[k]);for(const k in b.endless)b.endless[k]=num(r.endless?.[k]);b.name=typeof r.name==='string'?r.name.slice(0,8):'';b.mute=!!r.mute;b.pick=r.pick==='dip'?'dip':'pour';b.met=Array.isArray(r.met)?r.met.filter(x=>D.dish[x]||x==='bag'):[];S=b}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const won=n=>n.toLocaleString('ko-KR')+'원',total=()=>S.stars.reduce((a,b)=>a+b,0),open_=i=>i===0||S.stars[i-1]>0,stars=n=>'★'.repeat(n)+'☆'.repeat(5-n);
let G=null,running=false,paused=false,last=0,screen_='title',tkEls=new Map(),ui={say:0,hint:0,rec:'',key:'',stall:0},demo=null;
const sheet=$('#sheet'),body=$('#sheetBody');

function fit(){
 const cv=$('#cv');let r={left:0,top:0,width:innerWidth,height:innerHeight};
 if(screen_==='play')r=$('#hot').getBoundingClientRect();else if(screen_!=='title')return;
 cv.style.left=r.left+'px';cv.style.top=r.top+'px';cv.style.width=r.width+'px';cv.style.height=r.height+'px';View.size(r.width,r.height,screen_==='play'?'play':'title')}
function go(s){
 screen_=s;document.body.dataset.screen=s;Snd.on=false;
 if(s==='title'){const n=S.stars.findIndex(x=>!x),t=total();$('#titleLine').textContent=t?`별 ${t}개, 지금 직급은 ${D.rank(t)[1]}`:'부먹이요, 찍먹이요?';$('#startBtn').textContent=t?(n<0?'점심 대란 다시':`${n+1}일째 영업`):'영업 시작';$('#endlessBtn').disabled=false;fit();View.reset();demo=mkDemo()}
 if(s==='map')map();if(s==='cert')cert();if(s==='play')fit()}
function mkDemo(){const w={c:{veg:2,pork:1,chun:1},n:4,air:0,u:0,T:1.05,rest:0,flavor:1,scorch:0,spill:0,chain:5,first:0};for(const k of['veg','pork','veg','pork'])View.add(k);return w}
function map(){
 const t=total(),d=S.stars.filter(x=>x).length;$('#mapStars').textContent=`★ ${t} / 30`;$('#mapLine').textContent=d>=10?'열 장 완성. 인증서 받아 가세요':`${10-d}칸 남았어요`;
 $('#cells').replaceChildren(...D.stages.map((s,i)=>{const li=document.createElement('li'),b=document.createElement('button'),o=open_(i),n=S.stars[i];b.type='button';b.disabled=!o;b.dataset.stage=i+1;b.className=n?'done':o?'now':'';b.innerHTML=`<i>${n?'완료':i+1}</i><span>${s.n}${n?`<br><em>${'★'.repeat(n)}<u>${'★'.repeat(3-n)}</u></em>`:''}</span>`;b.setAttribute('aria-label',`${i+1}일째 ${s.n}, ${n?`별 ${n}개`:o?'도전 가능':'잠김'}`);b.onclick=()=>{Snd.play('ui');brief({stage:i+1})};li.append(b);return li}));
 $('#mapEndless').textContent=S.stars[2]?(S.endless.bowls?`무한 영업 (최고 ${S.endless.bowls}그릇)`:'무한 영업'):'무한 영업은 3일째부터'}
function show(html,dis){body.innerHTML=html;if(!sheet.open)sheet.showModal();sheet.dataset.kind=dis||'';sheet.scrollTop=0}
const shut=()=>{if(sheet.open)sheet.close()};
const recs=ks=>`<div class="recs">${ks.map(k=>`<div><img src="${Art.dishURL(k,k==='tang'?'pour':'')}" alt=""><b>${D.dish[k].n}</b><span>${D.dish[k].ing.map(i=>D.ing[i].s).join(' + ')}</span></div>`).join('')}</div>`;
function brief(o){
 if(o.endless&&!S.stars[2]){show(`<h2>아직 수습입니다</h2><p>3일째 영업까지 별을 받으면 무한 영업이 열려요.</p><button class="btn main" type="button" data-x="close">알겠어요</button>`);return}
 const st=o.endless?D.endless:D.stages[o.stage-1];
 show(`<div><h2>${o.endless?st.n:`${o.stage}일째, ${st.n}`}</h2><p class="sub">${st.s}</p></div><ul class="tips">${st.tip.map(t=>`<li>${t}</li>`).join('')}</ul>${recs(Object.keys(st.menu))}${o.endless?`<div class="goal"><span>최고 기록</span><span>${S.endless.bowls}그릇</span></div>`:`<div class="goal">${st.marks.map((m,i)=>`<span><i>${'★'.repeat(i+1)}</i> ${(m/10000).toFixed(1)}만</span>`).join('')}</div>`}<div class="row"><button class="btn main wide" type="button" data-x="go">불 올리기</button></div>`,'brief');
 body.querySelector('[data-x=go]').onclick=()=>begin(o)}
function help(){show(`<h2>웍질 하는 법</h2><ul class="tips"><li>주문서를 보고 재료를 웍에 넣습니다. 순서는 상관없어요.</li><li>웍을 톡 치거나 위로 쓸어 올려 띄웁니다. <b>고리가 웍에 닿는 순간</b> 다시 띄우면 불맛이 크게 오릅니다.</li><li>공중에 있을 때 치면 쏟고, 오래 두면 탑니다.</li><li>웍 테두리가 첫 눈금을 넘으면 담을 수 있고, 가득 차면 웃돈이 붙어요.</li><li>탕수육은 부먹과 찍먹을 확인하고 담으세요.</li><li>배달은 단무지를 적힌 만큼 챙긴 뒤 출발시킵니다.</li></ul>${recs(['jja','bok','tang','jjam'])}<button class="btn main" type="button" data-x="close">알겠어요</button>`)}
function begin(o){
 shut();Snd.init();G=Logic.create(o);running=true;paused=false;ui={say:0,hint:0,rec:'',key:'',stall:0};tkEls.clear();$('#rail').replaceChildren();$('#review').className='';
 const p=$('#play'),ks=Logic.bins(G),del=G.st.del>0;p.classList.toggle('del',del);p.classList.toggle('few',ks.length<=3);$('#stageName').textContent=G.endless?'무한 영업':`${G.stage}일째, ${G.st.n}`;
 $('.bar').style.display='';$('#marks').innerHTML=G.endless?'':G.st.marks.map(m=>`<b style="left:${m/G.st.marks[2]/1.04*100}%">★</b>`).join('');
 const n=ks.length<=5?ks.length:Math.ceil(ks.length/2),B=$('#bins');B.style.setProperty('--n',n);
 B.replaceChildren(...ks.map((k,i)=>{const b=document.createElement('button');b.type='button';b.dataset.a='add';b.dataset.x=k;b.innerHTML=`<canvas></canvas><kbd>${i+1}</kbd><b></b><span>${D.ing[k].s}</span>`;return b}));
 $('#board').innerHTML=Object.keys(G.st.menu).map(k=>`<div><img src="${Art.dishURL(k,k==='tang'?'dip':'')}" alt=""><b>${D.dish[k].n}</b><span>${D.dish[k].ing.map(i=>D.ing[i].s).join(' + ')}</span></div>`).join('')+'<p>웍 띄우기<kbd>Space</kbd></p>';
 go('play');paintBins();View.reset(G.st.rain?'rain':'day');fit();paintDan();boxKey=null;sync();Snd.fast=false;Snd.on=true;last=0;document.activeElement?.blur()}
function paintBins(){for(const b of $$('#bins button')){const w=b.clientWidth,h=b.clientHeight,c=b.firstChild;if(!w)continue;c.width=w*2;c.height=h*2;const k=c.getContext('2d');k.scale(2,2);Art.pan(k,w,h,b.dataset.x)}}
function paintDan(){const c=$('#danBtn canvas'),k=c.getContext('2d');k.setTransform(1,0,0,1,0,0);k.clearRect(0,0,152,112);k.drawImage(Art.dish('dan'),-4,-22,160,133)}
let boxKey='';
function paintBox(){const t=Logic.bag(G),key=t?t.id+':'+t.put+':'+t.items.map(i=>+i.done).join(''):'';if(key===boxKey)return;boxKey=key;const c=$('#goBtn canvas'),k=c.getContext('2d');k.setTransform(1,0,0,1,0,0);k.clearRect(0,0,152,124);Art.box(k,14,26,112,96,1,t?t.items.map(i=>i.done?Art.dish(i.k,i.k==='tang'?(i.pour?'pour':'dip'):''):null):[],t?t.put:0);
 const n=t?t.items.filter(i=>!i.done).length:0;$('#goBtn').classList.toggle('ready',!!t&&!n);$('#goSub').textContent=!t?'배달 주문 없음':n?`요리 ${n}개 남음, 단무지 ${t.put}개`:`단무지 ${t.put}개 넣음`}
function ticket(t){
 const b=document.createElement('button');b.type='button';b.className='tk'+(t.del?' del':'');b.dataset.id=t.id;
 b.innerHTML=`<div class="top"><img src="${Art.faceURL(t.who,0)}" alt=""><b>${t.del?'배달':'홀'}</b></div><div class="pat"><i></i></div><ul>${t.items.map(i=>`<li><img src="${Art.dishURL(i.k,i.k==='tang'&&!G.st.talk?(i.pour?'pour':'dip'):'')}" alt=""><span>${i.word&&i.word.length>3?`<em>${i.word}</em>`:D.dish[i.k].n+(i.word?`<em>${i.word}</em>`:'')}</span></li>`).join('')}</ul>${t.del?`<div class="dan">단무지 ${t.dan}개</div>`:''}`;
 b.onclick=()=>{if(running&&t.del)act('pick',t.id)};b.m=0;return b}
const slots=[null,null,null];
function sync(){ // 주문서를 자리에 맞춰 놓는다
 const rail=$('#rail');for(let i=0;i<3;i++)if(slots[i]&&!G.tickets.includes(slots[i]))slots[i]=null;
 for(const t of G.tickets)if(!slots.includes(t)){const i=slots.indexOf(null);if(i<0)break;slots[i]=t;const e=ticket(t);e.style.gridColumn=i+1;e.style.gridRow=1;tkEls.set(t.id,e);rail.append(e)}
 for(const t of G.tickets){const e=tkEls.get(t.id);if(!e)continue;t.items.forEach((it,i)=>e.querySelectorAll('li')[i].classList.toggle('ok',it.done));e.classList.toggle('sel',t.id===G.pack)}
 paintBox();const k=Logic.dishOf(G);$('#acts').classList.toggle('two',k==='tang');
 for(const b of $$('#bins button')){const n=G.wok.c[b.dataset.x]||0,e=b.querySelector('b');e.textContent=n;e.classList.toggle('on',n>0)}}
function recipe(){
 const ls=[...G.tickets].sort((a,b)=>a.pat-b.pat),want=[];for(const t of ls)for(const i of t.items)if(!i.done)want.push(i.k);let k=Logic.dishOf(G)||want.find(x=>Logic.canBe(G,x));
 const n=k?Logic.portions(G,k):0,key=(k||(G.wok.n?'?':''))+JSON.stringify(G.wok.c);if(key===ui.rec)return;ui.rec=key;
 $('#recipe').innerHTML=k?`<b>${D.dish[k].n}${n>1?` ${n}인분`:''}</b>`+D.dish[k].ing.map(i=>`<span class="${G.wok.c[i]?'in':''}">${D.ing[i].s}</span>`).join(''):G.wok.n?'<b>없는 메뉴예요. 비우기</b>':''}
function review(n,t,bad){const r=$('#review');r.innerHTML=`<i>${n?stars(n):''}</i>${t}`;r.className='on'+(bad?' bad':'');ui.say=2.1}
const line=k=>{const a=D.say[k];return a[Math.random()*a.length|0]};
function fly(src,from,to,ms,then){const i=document.createElement('img');i.className='fly';i.src=src;i.alt='';document.body.append(i);const a=`translate(${from.x-42}px,${from.y-35}px)`,b=`translate(${to.x-42}px,${to.y-35}px)`,m=`translate(${(from.x+to.x)/2-42}px,${Math.min(from.y,to.y)-60}px) scale(1.15)`;i.animate([{transform:a+' scale(.5)'},{transform:m},{transform:b+' scale(.42)'}],{duration:ms,easing:'ease-out'}).onfinish=()=>{i.remove();then&&then()}}
function gain(t,x,y,bad){const g=document.createElement('div');g.className='gain'+(bad?' bad':'');g.textContent=t;document.body.append(g);const w=g.offsetWidth;x=Math.max(6,Math.min(innerWidth-w-6,x-w/2));g.animate([{transform:`translate(${x}px,${y}px) scale(.6)`,opacity:0,left:0,top:0},{transform:`translate(${x}px,${y-8}px)`,opacity:1,offset:.18},{transform:`translate(${x}px,${y-44}px)`,opacity:0}],{duration:1150,fill:'forwards'}).onfinish=()=>g.remove();g.style.left=g.style.top='0'}
const mid=e=>{const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}};
const drop=(t,c)=>{const e=tkEls.get(t.id);tkEls.delete(t.id);const i=slots.indexOf(t);if(i>=0)slots[i]=null;if(e){e.classList.add(c);e.disabled=true;setTimeout(()=>e.remove(),c==='out'?800:500)}return e};
const mood=(e,t,m)=>{if(e.m!==m){e.m=m;e.querySelector('img').src=Art.faceURL(t.who,m)}};
function drain(){
 for(const e of G.ev.splice(0)){
  View.on(e);const el=e.t&&tkEls.get(e.t.id);
  if(e.e==='plate'){Snd.play('plate',e);if(e.it.k==='tang')S.pick=e.it.pour?'pour':'dip';const h=$('#hot').getBoundingClientRect(),w=View.wokAt();if(el)fly(Art.dishURL(e.it.k,e.it.k==='tang'?(e.it.pour?'pour':'dip'):''),{x:h.left+w.x,y:h.top+w.y},mid(el.querySelectorAll('li')[e.t.items.indexOf(e.it)]),380);if(!S.met.includes(e.it.k))S.met.push(e.it.k)}
  else if(e.e==='serve'){Snd.play('serve');if(el){mood(el,e.t,0);const m=mid(el);gain('+'+won(e.won),m.x,m.y+20)}review(e.mood==='great'?5:e.mood==='ok'?4:2,line(e.mood),e.mood==='meh');drop(e.t,'out')}
  else if(e.e==='depart'){Snd.play('depart');const m=mid($('#goBtn'));gain((e.won>=0?'+':'')+won(e.won),m.x,m.y-50,e.mood==='nodan');review({great:5,del:5,many:4,nodan:1}[e.mood],line(e.mood==='great'?'great':e.mood),e.mood==='nodan');if(!S.met.includes('bag'))S.met.push('bag');if(el)mood(el,e.t,e.mood==='nodan'?2:0);drop(e.t,'out')}
  else if(e.e==='gone'){Snd.play('gone');review(1,line('gone'),1);if(el)mood(el,e.t,2);drop(e.t,'bye')}
  else if(e.e==='wrong'){Snd.play('wrong');review(1,line(e.pour?'dip':'pour'),1);if(el){mood(el,e.t,2);el.classList.remove('rage');void el.offsetWidth;el.classList.add('rage')}}
  else if(e.e==='raw'){Snd.play('no');View.pop('덜 볶였어요','#e8eeee',.85)}else if(e.e==='none'){Snd.play('no');View.pop('시킨 사람이 없어요','#e8eeee',.75)}else if(e.e==='mix'){Snd.play('no');View.pop('재료가 안 맞아요','#e8eeee',.8)}else if(e.e==='black'){Snd.play('no');View.pop('이건 못 냅니다','#ff9b7a',.85)}
  else if(e.e==='full'){Snd.play('no');View.pop('웍이 꽉 찼어요','#e8eeee',.8)}else if(e.e==='nobag'){Snd.play('no');review(0,'배달 주문이 아직 없어요')}else if(e.e==='notyet'){Snd.play('no');review(0,'아직 안 담긴 요리가 있어요')}
  else if(e.e==='over')finish();else Snd.play(e.e,e)}
 if(running)sync()}
function act(a,x){if(!running||paused)return;Logic.act(G,a,x);drain()}
function hud(dt){
 const s=Math.ceil(G.left);if(G.endless)$('#clock').innerHTML=`${G.bowls}<small>그릇</small>`;else{const k=$('#clock');if(ui.sec!==s){ui.sec=s;k.textContent=s;k.classList.toggle('late',s<=10);if(s<=5&&s>0)Snd.play('tick');Snd.fast=s<=20}}
 if(ui.won!==G.sales||ui.miss!==G.missed){ui.won=G.sales;ui.miss=G.missed;$('#won').textContent=won(G.sales);if(G.endless){$('#fill').style.width=(3-G.missed)/3*100+'%';$('#stageName').textContent=`놓친 팀 ${G.missed} / 3`}else{$('#fill').style.width=Math.min(100,G.sales/G.st.marks[2]/1.04*100)+'%';$$('#marks b').forEach((b,i)=>b.classList.toggle('on',G.sales>=G.st.marks[i]))}}
 for(const t of G.tickets){const e=tkEls.get(t.id);if(!e)continue;const k=t.pat/t.max,p=e.p||(e.p=e.querySelector('.pat')),f=e.f||(e.f=p.firstChild);f.style.transform=`scaleX(${k.toFixed(3)})`;const m=k<.28?2:k<.6?1:0;if(e.lv!==m){e.lv=m;p.className='pat'+['',' mid',' low'][m];mood(e,t,m)}}
 if(ui.say>0&&(ui.say-=dt)<=0)$('#review').classList.remove('on');recipe();
 const w=G.wok,b=$('#acts');const rd=w.n&&w.flavor>=Logic.NEED&&w.scorch<1&&Logic.dishOf(G);if(ui.rd!==!!rd){ui.rd=!!rd;b.querySelectorAll('.main').forEach(x=>x.classList.toggle('off',!rd))}
 // 처음 해 보는 메뉴에서만 다음 손을 짚어 준다
 const learn=G.stage===1&&G.bowls<3||(G.st.get&&!G.endless&&!S.met.includes(G.st.get))||w.scorch>=1;let h=null;if(learn){const a=Logic.advise(G,{f:.72,batch:false});if(a&&a.a!=='toss')h=a.a==='add'?`#bins [data-x=${a.x}]`:a.a==='pick'?null:`.side [data-a=${a.a}]`;ui.toss=!!a&&a.a==='toss'}else ui.toss=false;
 if(ui.h!==h){ui.h=h;$$('.hint').forEach(x=>x.classList.remove('hint'));if(h)$(h)?.classList.add('hint')}}
function frame(ts){
 requestAnimationFrame(frame);const dt=Math.min(.05,last?(ts-last)/1000:0);last=ts;
 if(screen_==='title'&&demo){const w=demo;if(w.air){w.u+=dt;if(w.u>=w.T){w.air=0;w.rest=0}}else if((w.rest+=dt)>.03){w.air=1;w.u=0;View.on({e:'toss',j:'x',chain:5})}View.draw(w,dt,{label:false,ring:false,heat:1.1});return}
 if(screen_!=='play'||!G)return;
 if(running&&!paused){Logic.step(G,dt/2);Logic.step(G,dt/2);drain();if(running)hud(dt)}
 if(!paused)View.draw(G.wok,dt,{heat:G.st.heat,tip:ui.toss?(G.wok.air?'고리가 닿을 때 톡':'웍을 톡!'):null});Snd.frame(dt,running&&!paused?G.wok:null)}
function finish(){
 running=false;Snd.on=false;slots.fill(null);const n=G.over.stars,L=S.life;L.bowls+=G.bowls;L.tosses+=G.tosses;L.perfect+=G.perfect;L.best=Math.max(L.best,G.best);L.maxf+=G.maxf;L.deliv+=G.deliv;L.nodan+=G.nodan;L.sales+=G.sales;
 const before=D.rank(total())[1],o=G.o,i=G.stage-1;let rec=false;if(G.endless){rec=G.bowls>S.endless.bowls;S.endless.bowls=Math.max(S.endless.bowls,G.bowls);S.endless.sales=Math.max(S.endless.sales,G.sales)}else{rec=n&&G.sales>S.best[i];S.stars[i]=Math.max(S.stars[i],n);S.best[i]=Math.max(S.best[i],G.sales)}save();
 const rk=D.rank(total())[1],up=rk!==before,next=!G.endless&&n&&G.stage<10,done=!G.endless&&n&&G.stage===10;
 const head=G.endless?(rec?'최고 기록':'영업 종료'):n===3?'불맛 만점':n===2?'장사 잘됐다':n===1?'겨우 본전':'오늘은 적자',sub=G.endless?`${G.bowls}그릇을 내보냈어요`:n===3?won(G.sales):n?`별 하나 더까지 ${won(G.st.marks[n]-G.sales)}`:`첫 별까지 ${won(G.st.marks[0]-G.sales)}`;
 const acc=G.tosses?Math.round(G.perfect/G.tosses*100):0,main=next?'<button class="btn main wide" type="button" data-x="next">다음 날</button>':done?'<button class="btn main wide" type="button" data-x="cert">인증서 받기</button>':'<button class="btn main wide" type="button" data-x="again">다시 하기</button>';
 setTimeout(()=>{if(screen_!=='play'||running)return;show(`<div><h2>${head}</h2><p class="sub">${sub}</p></div>${G.endless?'':`<div class="stamp">${[0,1,2].map(k=>`<i style="--i:${k}" class="${k<n?'on':''}">★</i>`).join('')}</div>`}<div class="big3"><div><b>${G.bowls}</b>그릇</div><div><b>${acc}%</b>박자 정확도</div><div><b>${G.best}</b>최고 연속</div></div>${G.nodan||G.wrong||G.missed?`<p>${[G.missed&&`놓친 팀 ${G.missed}`,G.wrong&&`부먹 찍먹 사고 ${G.wrong}`,G.nodan&&`단무지 빠뜨림 ${G.nodan}`].filter(Boolean).join(', ')}</p>`:''}${up?`<p>직급이 <b style="color:var(--red)">${rk}</b>으로 올랐어요</p>`:''}<div class="row">${main}${main.includes('again')?'':'<button class="btn" type="button" data-x="again">다시 하기</button>'}<button class="btn${main.includes('again')?' wide':''}" type="button" data-x="map">쿠폰판</button></div>`,'over');
  if(G.endless?rec:n)Snd.play('win',G.endless?3:n);else Snd.play('lose');
  body.onclick=null;const q=k=>body.querySelector(`[data-x=${k}]`);q('again').onclick=()=>begin(o);if(q('next'))q('next').onclick=()=>brief({stage:o.stage+1});if(q('cert'))q('cert').onclick=()=>{shut();go('cert')}},500)}
function pause(){if(!running||paused)return;paused=true;Snd.on=false;show(`<h2>잠깐 불 껐어요</h2><div class="row"><button class="btn main wide" type="button" data-x="resume">이어서 볶기</button><button class="btn" type="button" data-x="again">처음부터</button><button class="btn" type="button" data-x="map">쿠폰판</button></div>`,'pause');body.querySelector('[data-x=again]').onclick=()=>begin(G.o)}
function resume(){shut();if(running){paused=false;last=0;Snd.init();Snd.on=true}}
body.addEventListener('click',e=>{const x=e.target.closest('[data-x]')?.dataset.x;if(!x)return;Snd.play('ui');if(x==='close')shut();if(x==='resume')resume();if(x==='map'){shut();running=false;paused=false;slots.fill(null);go('map')}});
sheet.addEventListener('cancel',e=>{e.preventDefault();const k=sheet.dataset.kind;if(k==='pause')resume();else if(k==='over'){shut();go('map')}else shut()});
sheet.addEventListener('click',e=>{if(e.target===sheet&&['','brief'].includes(sheet.dataset.kind))shut()});

// 인증서
const drawCert=()=>Card.draw($('#certCv'),S);
function cert(){const t=total(),r=D.rank(t),n=D.ranks.find(x=>x[0]>t);$('#nameIn').value=S.name;$('#certLine').textContent=n?`지금은 ${r[1]}. 별 ${n[0]-t}개 더 모으면 ${n[1]}`:'중식 명장에 올랐습니다';$('#certMsg').textContent='';drawCert();document.fonts.ready.then(drawCert)}
const blob=()=>new Promise(r=>{drawCert();$('#certCv').toBlob(r,'image/png')}),fname=()=>`중식명장_인증서_${(S.name||'주방장').replace(/[\\/:*?"<>|\s]/g,'')||'주방장'}.png`;
$('#nameIn').addEventListener('input',e=>{S.name=e.target.value.trim().slice(0,8);save();drawCert()});
$('#saveCert').onclick=async()=>{const k=$('#saveCert');if(k.disabled)return;k.disabled=true;$('#certMsg').textContent='인증서를 만들고 있어요';const b=await blob();k.disabled=false;if(!b){$('#certMsg').textContent='저장에 실패했어요. 인증서를 길게 눌러 저장해 주세요';return}const a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download=fname();document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);Snd.play('stamp');$('#certMsg').textContent='인증서를 저장했어요'};
try{if(navigator.canShare&&navigator.canShare({files:[new File([''],'a.png',{type:'image/png'})]}))$('#shareCert').hidden=false}catch{}
$('#shareCert').onclick=async()=>{const b=await blob();try{await navigator.share({files:[new File([b],fname(),{type:'image/png'})],text:'부먹이요, 찍먹이요?'})}catch(e){if(e.name!=='AbortError')$('#certMsg').textContent='보내기가 막혀 있어요. PNG로 저장해 주세요'}};

// 입력
function mute(){for(const b of $$('[data-mute]')){b.innerHTML=`<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.500v-13L7.500 9.500z"/>${S.mute?'<path d="M16 9.500l5 5M21 9.500l-5 5"/>':'<path d="M15.500 9a4.200 4.200 0 010 6M18.300 6.500a8 8 0 010 11"/>'}</svg>`;b.setAttribute('aria-label',S.mute?'소리 켜기':'소리 끄기');b.setAttribute('aria-pressed',S.mute)}Snd.muted=S.mute}
const flip=()=>{S.mute=!S.mute;save();mute();if(!S.mute)Snd.play('ui')};
$$('[data-mute]').forEach(b=>b.onclick=flip);$$('[data-go]').forEach(b=>b.onclick=()=>{Snd.play('ui');go(b.dataset.go)});
$('#startBtn').onclick=()=>{Snd.play('ui');const n=S.stars.findIndex(x=>!x);brief({stage:n<0?10:n+1})};$('#endlessBtn').onclick=$('#mapEndless').onclick=()=>{Snd.play('ui');brief({endless:1})};$('#helpBtn').onclick=()=>{Snd.play('ui');help()};$('#pauseBtn').onclick=pause;
$('#hot').addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();act('toss')});
// 버튼은 누르는 순간 반응하고, 뒤따라오는 click은 한 번 거른다
let eat=0;const press=e=>{const b=e.target.closest('[data-a]');if(!b)return;if(e.type==='pointerdown'){if(e.button)return;eat=performance.now()+700;b.eat=eat}else if(b.eat>performance.now()&&e.detail){b.eat=0;return}act(b.dataset.a,b.dataset.x)};
$('.side').addEventListener('pointerdown',press);$('.side').addEventListener('click',press);
addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey||e.altKey)return;const c=e.code;if(c==='KeyM'&&!e.repeat){flip();return}
 if(screen_!=='play'||sheet.open){if(c==='KeyP'&&sheet.dataset.kind==='pause')resume();return}
 if(e.repeat){if(c==='Space'||c==='Enter')e.preventDefault();return}
 const m=/^(?:Digit|Numpad)([1-8])$/.exec(c);if(m){const b=$$('#bins button')[m[1]-1];if(b)act('add',b.dataset.x);return}
 const two=Logic.dishOf(G)==='tang',k={Space:['toss'],ArrowUp:['toss'],Enter:[two?null:'plate'],KeyF:[two?null:'plate'],KeyQ:['pour'],KeyE:['dip'],KeyX:['dump'],KeyD:['dan'],KeyG:['go']}[c];
 if(c==='Escape'||c==='KeyP'){e.preventDefault();pause()}else if(k){e.preventDefault();if(k[0])act(k[0]);else View.pop('부먹 Q, 찍먹 E','#fff6df',.8)}});
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{fit();if(screen_==='play')paintBins()},80)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();Snd.hush()}else if(Snd.ctx)Snd.init()});
document.addEventListener('contextmenu',e=>{if(e.target.closest('#play'))e.preventDefault()});
View.init($('#cv'));mute();go('title');document.fonts.ready.then(()=>{if(screen_==='title')fit()});requestAnimationFrame(frame);
