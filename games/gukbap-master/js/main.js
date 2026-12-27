const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const KEY='gukbap-master-v1',won=n=>n.toLocaleString('ko-KR')+'원';
const fresh=()=>({stars:Array(10).fill(0),best:Array(10).fill(0),mute:false,name:'',life:{bowls:0,sales:0,top:0,hot:0,kk:0,spilled:0},endless:{bowls:0,sales:0}});
function load(){const f=fresh();try{const s=JSON.parse(localStorage.getItem(KEY));if(!s||typeof s!=='object')return f;const n=(v,m=1e12)=>Number.isFinite(v)?Math.max(0,Math.min(m,v)):0;
 for(let i=0;i<10;i++){f.stars[i]=n(s.stars?.[i],3)|0;f.best[i]=n(s.best?.[i])}for(const k in f.life)f.life[k]=n(s.life?.[k]);for(const k in f.endless)f.endless[k]=n(s.endless?.[k]);f.mute=!!s.mute;f.name=typeof s.name==='string'?s.name.slice(0,8):''}catch{}return f}
let S=load(),G=null,running=false,last=0,sayT=0;const ui={t:0,press:{},fly:{},say:{},drag:null,coach:null};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const starSvg=(on,c='')=>`<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l3 6.3 6.8.9-5 4.8 1.3 6.8-6.1-3.4L5.9 21l1.3-6.8-5-4.8 6.8-.9z" fill="${on?'#ffc93c':'#d9c9a4'}" stroke="#2a1611" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
const total=()=>S.stars.reduce((a,b)=>a+b,0),unlocked=i=>i===0||S.stars[i-1]>0,nextDay=()=>{const i=S.stars.findIndex(x=>!x);return i<0?10:i+1};
const esc=s=>s.replace(/[&<>"]/g,m=>'&#'+m.charCodeAt()+';');

// 화면 전환
function go(s){closeSheet();if(s!=='play'){running=false;Snd.on=false;Snd.boil=0}document.body.dataset.screen=s;View.reset();
 if(s==='title'){const n=S.stars.filter(Boolean).length;$('#titleLine').textContent=n===10?`별 ${total()}개, ${Card.rank(total())}`:n?`다음 장사는 ${n+1}일차, ${STAGES[n].n}`:'끓기 시작하면 10초. 넘치기 전에 나르세요.';$('#startBtn').textContent=n===10?'마지막 날 다시':n?`${n+1}일차 장사 시작`:'장사 시작'}
 if(s==='map')drawMap();if(s==='cert')drawCert()}
function drawMap(){
 $('#mapStars').textContent=`별 ${total()} / 30`;const now=nextDay();
 $('#strips').innerHTML=STAGES.map((d,i)=>{const o=unlocked(i);return`<button class="strip${o&&i+1===now&&!S.stars[i]?' now':''}" type="button" data-day="${i+1}" ${o?'':'disabled'} aria-label="${i+1}일차 ${d.n}, ${o?`별 ${S.stars[i]}개`:'잠김'}"><time>${d.at}</time><b>${d.n}</b>${o?`<span class="stars">${[0,1,2].map(k=>starSvg(k<S.stars[i])).join('')}</span>`:'<svg viewBox="0 0 24 24" width="24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#75614c" stroke-width="3"/><rect x="4" y="11" width="16" height="10" rx="2" fill="#75614c"/></svg>'}</button>`}).join('');
 $('#mapEndless').textContent=S.endless.bowls?`무한 영업, 최고 ${S.endless.bowls}그릇`:'무한 영업'}
// 창
const sheet=$('#sheet');let onEsc=null;
function openSheet(html,esc,cls=''){$('#sheetBody').innerHTML=html;onEsc=esc;if(!sheet.open)sheet.showModal();sheet.scrollTop=0;$$('#sheetBody canvas[data-who]').forEach(e=>View.portrait(e,e.dataset.who,e.dataset.mood))}
function closeSheet(){if(sheet.open)sheet.close();onEsc=null}
sheet.addEventListener('cancel',e=>{e.preventDefault();onEsc&&onEsc()});
const head=(who,mood,small,big)=>`<div class="top"><canvas data-who="${who}" data-mood="${mood}"></canvas><div><h2><small>${small}</small>${big}</h2></div></div>`;
function brief(day){
 const d=STAGES[day-1],who={group:'banjang',dbl:'gym',apart:'halmae',judge:'judge',dada:'dundun'}[d.add]||'owner';
 openSheet(head(who,'ok',`${day}일차 ${d.at}`,d.n)+`<p class="lead">${d.tip}</p><ul class="goals">${GOALS[day-1].map((g,i)=>`<li><span class="stars">${[0,1,2].map(k=>starSvg(k<=i)).join('')}</span><span>${won(g)}</span></li>`).join('')}</ul>${S.best[day-1]?`<p>내 최고 매출 ${won(S.best[day-1])}</p>`:''}<div class="acts"><button class="btn main" data-x="go" data-v="${day}">문 열기</button><button class="btn" data-x="close">다른 날 고르기</button></div>`,()=>closeAnd('map'));
}
const closeAnd=s=>{closeSheet();go(s)};
function help(back){
 const L=[['broth','<b>육수</b>를 누르면 빈 화구에 뚝배기가 올라갑니다.'],['rice','<b>토렴 밥</b>은 세 번 눌러야 뚝배기에 들어갑니다.'],['meat','주문서에 그려진 재료만 담습니다. 담은 재료에는 체크가 붙습니다.'],['pot','끓으면 <b>10초</b>를 셉니다. 0이 되면 넘쳐서 버려야 합니다.'],['tong','끓는 뚝배기를 고르고 <b>집게</b>, 그다음 손님. 뚝배기를 손님에게 끌어다 놓아도 됩니다.'],['kk','먹던 손님이 찾으면 <b>깍두기</b>를 누르세요. 비면 다시 눌러 채웁니다.']];
 openSheet(`<h2>하는 법</h2><ul class="how">${L.map(([k,t])=>`<li><canvas data-k="${k}" width="162" height="138"></canvas><span>${t}</span></li>`).join('')}</ul><p class="keys"><b>1</b>~<b>4</b> 뚝배기, <b>Q W E R</b> <b>A S D F</b> 재료, <b>Space</b> 집게, <b>Z X C V</b> 손님, <b>G</b> 할매 찬스, <b>B</b> 버리기, <b>Esc</b> 멈춤, <b>M</b> 소리</p><div class="acts"><button class="btn main" data-x="${back}">알겠어요</button></div>`,back==='pause'?pause:closeSheet);
 $$('#sheetBody canvas[data-k]').forEach(e=>{const c=e.getContext('2d'),k=e.dataset.k;k==='pot'?Art.pot(c,81,58,1.18,{c:{rice:1,meat:1,pa:1},boil:1,t:1}):k==='tong'?Art.tongs(c,28,86,1.1):Art.station(c,k,81,70,155,130,{tor:3})});
}
function pause(){if(!G||G.over)return;running=false;Snd.on=false;ui.drag=null;
 openSheet(`<h2><small>${G.endless?'무한 영업':G.stage+'일차 '+G.s.n}</small>잠깐 쉬는 중</h2><div class="acts"><button class="btn main" data-x="resume">이어서 하기</button><div class="two"><button class="btn" data-x="retry">처음부터</button><button class="btn" data-x="help">하는 법</button></div><button class="btn" data-x="quit">장사 접기</button></div>`,resume)}
function resume(){closeSheet();running=true;Snd.on=true;last=performance.now()}

// 영업
const KEYSET={fire:['1','2','3','4'],seat:['Z','X','C','V'],broth:'Q',rice:'W',meat:'E',sun:'R',pa:'A',dada:'S',jeot:'D',kk:'F',tong:'Space',pow:'G',dump:'B'};
function begin(o){
 closeSheet();Snd.init();G=Logic.create(o);View.clear();View.reset();document.body.dataset.screen='play';Object.assign(ui,{press:{},fly:{},say:{},drag:null,coach:null});say('');
 $('#stageName').textContent=G.endless?'무한 영업':G.s.n;
 $('#marks').innerHTML='';$('#marks').className='';if(!G.endless)G.goal.forEach((v,i)=>$('#marks').insertAdjacentHTML('beforeend',starSvg(0).replace('<svg',`<svg data-s="${i}" style="left:${v/(G.goal[2]*1.06)*100}%"`)));
 const h=(a,i,cls,n,k,off)=>`<button type="button" class="${cls}" data-a="${a}" ${i===undefined?'':`data-i="${i}"`} aria-label="${n}" ${off?'disabled':''}><kbd>${k}</kbd></button>`;
 $('#hits').innerHTML=G.seats.map((_,i)=>h('seat',i,'seat',`손님 ${i+1}번 자리`,KEYSET.seat[i])).join('')+[0,1,2,3].map(i=>h('fire',i,'fire',`${i+1}번 화구`,i+1)).join('')+View.STN.map(k=>h(k,undefined,'stn',View.LABEL[k],KEYSET[k],!View.open(G,k))).join('')+h('tong',undefined,'act','집게',KEYSET.tong)+h('pow',undefined,'act','할매 찬스',KEYSET.pow)+h('dump',undefined,'act','버리기',KEYSET.dump);
 place();running=true;last=performance.now();Snd.on=true;Snd.fast=false;hud(true);
}
function place(){if(!G)return;const L=View.layout(G.seats.length);$$('#hits button').forEach(b=>{const r=View.rectOf({a:b.dataset.a,i:+b.dataset.i});b.style.cssText=`left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`});$('#say').style.top=L.bar.y+L.bar.h/2+(L.wide?0:4)+'px'}
const press=(a,i)=>{ui.press[a]=ui.t;Logic.act(G,a,i);drain()};
const hits=$('#hits');let dn=null;
hits.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||!running||e.button)return;Snd.init();const a=b.dataset.a,i=b.dataset.i===undefined?undefined:+b.dataset.i;
 if(a==='fire'){dn={id:e.pointerId,i,x:e.clientX,y:e.clientY};try{b.setPointerCapture(e.pointerId)}catch{}}else press(a,i)});
hits.addEventListener('pointermove',e=>{if(!dn||e.pointerId!==dn.id||!running)return;if(!dn.go&&Math.hypot(e.clientX-dn.x,e.clientY-dn.y)>12){dn.go=true;const p=G.fire[dn.i].pot;if(p&&p.heat>=1){if(G.held!==dn.i){G.held=-1;G.sel=dn.i;press('tong')}dn.on=true}else if(p){G.sel=dn.i;say('아직 안 끓었어요',1)}}if(dn.on){if(G.held===dn.i)ui.drag={x:e.clientX,y:e.clientY};else{dn.on=false;ui.drag=null}}});
const up=e=>{if(!dn||e.pointerId!==dn.id)return;const q=dn,at=ui.drag;dn=null;if(!running){ui.drag=null;return}if(!q.go){press('fire',q.i);return}
 if(q.on&&G.held===q.i){const L=View.L,k=L.seats.findIndex(r=>e.clientX>=r.x&&e.clientX<r.x+r.w&&e.clientY<L.bar.y+L.bar.h+12);if(k>=0&&G.seats[k]?.st==='wait'){ui.from=at;press('seat',k);if(G.held>=0)G.held=-1}else G.held=-1}ui.drag=null};
hits.addEventListener('pointerup',up);hits.addEventListener('pointercancel',e=>{if(dn&&e.pointerId===dn.id){dn=null;ui.drag=null;if(G)G.held=-1}});
hits.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&running&&e.detail===0)press(b.dataset.a,b.dataset.i===undefined?undefined:+b.dataset.i)});
hits.addEventListener('contextmenu',e=>e.preventDefault());

function say(m,bad,ms=1500){const e=$('#say');if(!m){e.classList.remove('on');return}e.textContent=m;e.className='on'+(bad?' bad':'');sayT=ui.t+ms/1000}
function drain(){
 const L=View.L||View.layout(G.seats.length);
 for(const e of G.ev.splice(0)){
  Snd.play(e);const q=e.i!==undefined&&L.seats[e.i],f=e.i!==undefined&&L.fire[e.i];
  if(e.e==='no'){if(e.m!=='')say(e.m,1)}
  if(e.e==='add')View.drops(f.cx,f.cy,5,'#f6e6c4');
  if(e.e==='boil')View.text('팔팔!',f.cx,f.cy+34*L.ps,{z:28,f:'#ffc93c',d:.8});
  if(e.e==='spill'){View.shake(.35);View.drops(f.cx,f.cy,22,'#fff3d6');say('넘쳤어요. 화구를 눌러 닦으세요',1,2200);navigator.vibrate?.(80)}
  if(e.e==='out')say(`${e.i+1}번 화구 불이 꺼졌어요`,1,2200);
  if(e.e==='serve'){const a=ui.from||{x:L.fire[e.from].cx,y:L.fire[e.from].cy-20};ui.from=null;ui.fly[e.i]={x:a.x,y:a.y,u:0,c:e.c};const P=PEOPLE[G.seats[e.i].who];ui.say[e.i]={s:P.ok[G.bowls%2],t:ui.t+2};View.text('+'+won(e.sum),q.x+q.w/2,L.bar.y-L.man*40,{z:L.wide?30:22});if(e.hot>=7)View.text('갓 끓인 맛',q.x+q.w/2,L.bar.y-L.man*4,{z:L.wide?24:17,f:'#ffc93c'})}
  if(e.e==='wrong')say(e.m,1,2200);
  if(e.e==='leave'){ui.say[e.i]={s:PEOPLE[e.who].bad,t:ui.t+1};if(G.endless)View.shake(.25)}
  if(e.e==='kk'){View.cubes(e.i);View.text('+'+won(e.tip),q.x+q.w/2,L.bar.y-L.man*30,{z:20})}
  if(e.e==='kkFill')say('깍두기 채우는 중');
  if(e.e==='group')say('작업반 네 분이요! 같은 걸로 넷',0,2400);if(e.e==='judge')say('심사위원이 앉았습니다. 노란 주문서',0,2600);
  if(e.e==='pow'){View.flash(.3);say('할매가 불을 올렸습니다. 7초 동안 안 넘쳐요',0,2400)}
  if(e.e==='close')say('문 닫습니다. 남은 손님까지만',0,2400);
  if(e.e==='over')finish();
 }
}
const COACH={broth:'육수를 부어 뚝배기를 올리세요',rice:'토렴은 세 번. 밥에 국물을 부었다 따릅니다',meat:'주문서에 있는 고기를 담으세요',sun:'순대를 담으세요',pa:'파도 넣으세요',dada:'다대기를 푸세요',jeot:'새우젓으로 간하세요',tong:'끓었습니다. 집게로 집으세요',seat:'손님에게 가져다주세요',kk:'깍두기를 더 드리세요',fire:'이 뚝배기를 고르세요',dump:'안 맞는 뚝배기는 버리세요'};
let hs={};
function hud(force){
 const v={t:G.endless?0:Math.max(0,Math.ceil(G.s.dur-G.t)),w:G.sales,c:G.combo,m:G.missed,b:G.bowls};if(force)hs={};
 if(G.endless){if(v.b!==hs.b)$('#clock').textContent=v.b+'그릇';if(v.m!==hs.m){$('#marks').className='lives';$('#marks').innerHTML='';$('#combo').textContent='';$('#salesFill').style.width=(3-v.m)/3*100+'%'}}
 else{if(v.t!==hs.t){$('#clock').textContent=v.t?`${v.t/60|0}:${String(v.t%60).padStart(2,'0')}`:'마감';$('.when').classList.toggle('low',v.t<=15);Snd.fast=v.t<=20&&v.t>0}
  if(v.w!==hs.w){$('#salesFill').style.width=Math.min(100,v.w/(G.goal[2]*1.06)*100)+'%';$$('#marks svg').forEach((e,i)=>e.firstElementChild.setAttribute('fill',v.w>=G.goal[i]?'#ffc93c':'#d9c9a4'))}}
 if(v.w!==hs.w)$('#won').textContent=won(v.w);
 if(v.c!==hs.c||v.m!==hs.m)$('#combo').textContent=G.endless?(v.c>1?`${v.c}연속, `:'')+`남은 기회 ${3-v.m}`:v.c>1?`${v.c}연속`:'';
 if(force)$('.when').classList.remove('low');hs=v;
}
function coach(){
 ui.coach=null;if(G.endless||G.stage!==1||S.stars[0]||G.bowls>=3)return;const a=Logic.advise(G);
 if(!a){if(ui.t>sayT)say(G.fire.some(b=>b.pot)?'끓을 때까지 잠깐 기다리세요':'손님이 오고 있습니다');return}ui.coach=a;if(ui.t>sayT-1.3||!$('#say').classList.contains('bad'))say(COACH[a.a],0,1400)}
function finish(){
 running=false;Snd.on=false;Snd.boil=0;ui.drag=null;const l=S.life;l.bowls+=G.bowls;l.sales+=G.sales;l.hot=Math.round((l.hot+G.hot)*10)/10;l.kk+=G.kkDone;l.spilled+=G.spilled;l.top=Math.max(l.top,G.top);
 const n=G.over.stars,i=G.stage-1;let rec=false;if(G.endless){rec=G.bowls>S.endless.bowls;if(rec)S.endless.bowls=G.bowls;S.endless.sales=Math.max(S.endless.sales,G.sales)}else{rec=G.sales>S.best[i];S.stars[i]=Math.max(S.stars[i],n);S.best[i]=Math.max(S.best[i],G.sales)}save();
 const avg=G.bowls?(G.hot/G.bowls).toFixed(1):'0.0',rows=`<ul class="goals"><li><span>나른 뚝배기</span><span>${G.bowls}그릇</span></li><li><span>넘치기 전 평균 여유</span><span>${avg}초</span></li><li><span>최고 연속</span><span>${G.top}그릇</span></li><li><span>넘친 뚝배기</span><span>${G.spilled}개</span></li><li><span>놓친 손님</span><span>${G.missed}명</span></li></ul>`;
 const g=G;setTimeout(()=>{if(G!==g||running)return;Snd.play(n||G.endless&&rec?{e:'win',n:n||3}:{e:'lose'});
 if(g.endless)openSheet(head('owner',rec?'joy':'wait',rec?'새 기록':'무한 영업',`${g.bowls}그릇에서 마감`)+`<p class="sum">${won(g.sales)}</p>${rows}<div class="acts"><button class="btn main" data-x="retry">바로 다시</button><div class="two"><button class="btn" data-x="cert">인증서 보기</button><button class="btn" data-x="quit">나가기</button></div></div>`,()=>go('title'));
 else{const line=['불 앞에 다시 서 봐라. 국밥은 배신 안 한다.','장사는 되네. 국물은 좀 흘렸다만.','손이 빠르구먼. 점심은 맡겨도 되겠어.','이 집 물려줘야 쓰겄다.'][n],end=g.stage===10&&n;
 openSheet(head('owner',['mad','ok','joy','joy'][n],`${g.stage}일차 ${g.s.n}`,n?(end?'명장 심사 통과':'오늘 장사 끝'):'매출이 모자라요')+`<div class="big3" aria-label="별 ${n}개">${[0,1,2].map(k=>starSvg(k<n,k<n?'on':'')).join('')}</div><p class="sum">${won(g.sales)}</p>${n<3?`<p style="text-align:center">별 ${n+1}개까지 ${won(g.goal[n]-g.sales)} 남았어요</p>`:''}<p class="lead" style="text-align:center">${line}</p>${rows}<div class="acts">${n?`<button class="btn main" data-x="${end?'cert':'next'}">${end?'인증서 받기':'다음 장사'}</button>`:''}<div class="${n?'two':'acts'}" style="margin:0"><button class="btn ${n?'':'main'}" data-x="retry">바로 다시</button><button class="btn" data-x="map">영업일 고르기</button></div></div>`,()=>go('map'))}},700);
}
function doX(x,v){Snd.init();Snd.play({e:'ui'});
 if(x==='go')begin({stage:+v});if(x==='close')closeSheet();if(x==='resume')resume();if(x==='pause')pause();if(x==='help')help('pause');if(x==='retry')begin(G.endless?{endless:true}:{stage:G.stage});if(x==='next')brief(Math.min(10,G.stage+1));if(x==='quit')go('title');if(x==='map')go('map');if(x==='cert')go('cert')}
$('#sheetBody').addEventListener('click',e=>{const b=e.target.closest('[data-x]');b&&doX(b.dataset.x,b.dataset.v)});

// 인증서
function drawCert(){Card.draw($('#certCv'),S);$('#nameIn').value=S.name;const t=total(),nx=RANKS.find(r=>r[0]>t);$('#certLine').textContent=nx?`지금은 ${Card.rank(t)}. 별 ${nx[0]-t}개를 더 모으면 ${nx[1]}입니다.`:'별 28개를 넘긴 진짜 명장입니다.';$('#certMsg').textContent='';const f=new File([''],'a.png',{type:'image/png'});$('#shareCert').hidden=!navigator.canShare?.({files:[f]})}
$('#nameIn').addEventListener('input',e=>{S.name=e.target.value.slice(0,8);save();Card.draw($('#certCv'),S)});
$('#saveCert').addEventListener('click',async()=>{Snd.init();Snd.play({e:'serve',hot:9,combo:3});await document.fonts.ready;Card.draw($('#certCv'),S);const b=await Card.blob($('#certCv')),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='국밥명장_인증서.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),9000);$('#certMsg').textContent='인증서를 저장했습니다.'});
$('#shareCert').addEventListener('click',async()=>{const b=await Card.blob($('#certCv'));try{await navigator.share({files:[new File([b],'gukbap-master.png',{type:'image/png'})],title:'국밥 명장 인증서'})}catch{}});

function muteUi(){Snd.mute(S.mute);$$('[data-mute]').forEach(b=>{b.setAttribute('aria-label',S.mute?'소리 켜기':'소리 끄기');b.innerHTML=`<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/>${S.mute?'<path d="M17 9l5 6M22 9l-5 6"/>':'<path d="M17 9c1.6 2 1.6 4 0 6"/>'}</svg>`})}
const mute=()=>{S.mute=!S.mute;save();Snd.init();muteUi()};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.matches('[data-mute]'))mute();if(b.dataset.go){Snd.init();Snd.play({e:'ui'});go(b.dataset.go)}if(b.dataset.day)doDay(+b.dataset.day)});
const doDay=d=>{Snd.init();Snd.play({e:'ui'});brief(d)};
$('#startBtn').onclick=()=>doDay(nextDay());$('#endlessBtn').onclick=$('#mapEndless').onclick=()=>begin({endless:true});$('#helpBtn').onclick=()=>help('close');$('#pauseBtn').onclick=pause;
const CODE={Digit1:['fire',0],Digit2:['fire',1],Digit3:['fire',2],Digit4:['fire',3],KeyZ:['seat',0],KeyX:['seat',1],KeyC:['seat',2],KeyV:['seat',3],KeyQ:['broth'],KeyW:['rice'],KeyE:['meat'],KeyR:['sun'],KeyA:['pa'],KeyS:['dada'],KeyD:['jeot'],KeyF:['kk'],Space:['tong'],KeyG:['pow'],KeyB:['dump']};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.target.matches?.('input'))return;if(e.code==='KeyM'&&!e.repeat)return mute();if(e.repeat){if(CODE[e.code]&&running)e.preventDefault();return}
 if(running){if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();return pause()}const k=CODE[e.code];if(k&&!(k[0]==='seat'&&k[1]>=G.seats.length)&&(k[0]==='seat'||k[0]==='fire'||View.open(G,k[0]))){e.preventDefault();document.activeElement?.blur?.();press(k[0],k[1])}}
 else if(sheet.open&&e.code==='KeyR'&&$('#sheetBody [data-x=retry]')){e.preventDefault();doX('retry')}});
addEventListener('visibilitychange',()=>{if(document.hidden&&running)pause()});
addEventListener('resize',()=>{View.resize();if(document.body.dataset.screen==='play')place()});

function loop(now){
 const dt=Math.min(.25,Math.max(0,(now-last)/1000));last=now;ui.t+=dt;const s=document.body.dataset.screen;
 if(s==='play'&&G){if(running){for(let r=dt;r>0&&running;r-=.05){Logic.step(G,Math.min(.05,r));drain()}if(running){coach();hud();Snd.boil=G.fire.filter(b=>b.pot&&b.pot.heat>=1).length}else{ui.coach=null;hud()}}if(ui.t>sayT)$('#say').classList.remove('on');for(const i in ui.say)if(ui.t>ui.say[i].t||!G.seats[i])delete ui.say[i];View.draw(G,ui,running||G.over?dt:0)}
 else if(s==='title')View.title(ui.t,dt);
 Snd.frame(dt);requestAnimationFrame(loop)}
View.resize();muteUi();go('title');requestAnimationFrame(t=>{last=t;loop(t)});
document.fonts.load('20px GukbapSign').then(()=>View.reset());
