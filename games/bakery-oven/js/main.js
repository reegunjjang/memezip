// 화면 전환, 입력, 저장
const KEY='bakery-oven-v1',$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const blank=()=>({v:1,stars:Array(10).fill(0),best:Array(10).fill(0),name:'',mute:false,life:{baked:0,best:0,served:0,sales:0,burnt:0,streak:0},endless:{served:0,sales:0}});
let S=blank();
try{const r=JSON.parse(localStorage.getItem(KEY)||'null');if(r&&r.v===1){const n=(v,m=1e12)=>Number.isFinite(v)?Math.max(0,Math.min(m,Math.floor(v))):0;for(let i=0;i<10;i++){S.stars[i]=n(r.stars?.[i],3);S.best[i]=n(r.best?.[i])}for(const k in S.life)S.life[k]=n(r.life?.[k]);for(const k in S.endless)S.endless[k]=n(r.endless?.[k]);S.name=typeof r.name==='string'?r.name.slice(0,8):'';S.mute=!!r.mute}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const num=n=>n.toLocaleString('ko-KR'),won=n=>num(n)+'원',total=()=>S.stars.reduce((a,b)=>a+b,0),open_=i=>i===0||S.stars[i-1]>0,calm=matchMedia('(prefers-reduced-motion:reduce)');
let G=null,running=false,paused=false,last=0,scr='title',say_={t:'',until:0},idle=0,frameN=0,opt=null,tickS=0;
const sheet=$('#sheet'),body=$('#sheetBody');
const show=(html,kind='')=>{body.innerHTML=html;sheet.dataset.kind=kind;if(!sheet.open)sheet.showModal();sheet.scrollTop=0},shut=()=>{if(sheet.open)sheet.close()};
const canvasFit=(cv,w,h)=>{const d=Math.min(2,devicePixelRatio||1),W=Math.round(w*d),H=Math.round(h*d);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);return c};

// 첫 화면 오븐
const hero={k:'salt',lv:.15,n:0,t:0,rung:false};
function heroDraw(dt){
 const box=$('#hero').getBoundingClientRect(),w=Math.min(box.width,box.height*2.1),h=Math.min(box.height,w/1.2);if(w<60||h<50)return;
 const cv=$('#hero canvas'),d=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.style.width=w+'px';cv.style.height=h+'px'}
 hero.t+=dt;if(calm.matches)hero.lv=1.15;else if(hero.lv<1.15)hero.lv+=dt*.24*Math.max(.45,1.5-hero.lv);if(hero.lv>=1&&!hero.rung){hero.rung=true;if(hero.n)Snd.play('ding');if(!total()||hero.n)$('#titleLine').textContent='노릇해요. 빵을 눌러 꺼내 보세요'}
 const c=canvasFit(cv,w,h),r=Art.hero(c,w,h,hero.t,hero.k);c.save();c.translate(r.x,r.y);const two=r.h>r.w*.46,b={k:hero.k,p:hero.lv*D.bread[hero.k].t,n:two?3:4};Art.deck(c,r.w,r.h,{T:D.bread[hero.k].T,b},hero.t,{keep:1,tray:.76,big:.95});c.restore()}
$('#hero').onclick=()=>{Snd.init();if(hero.lv<1){Snd.play('no');$('#titleLine').textContent='아직 반죽이에요';return}
 hero.n++;Snd.play('out',{q:3});const r=$('#hero canvas').getBoundingClientRect(),k=hero.k;for(let i=0;i<3;i++)fly(Art.sprite(k),{x:r.left+r.width*(.25+i*.25),y:r.top+r.height*.7},{x:r.left+r.width*(.1+i*.4),y:-60},i*50,110);
 const ks=Object.keys(D.bread);hero.k=ks[(ks.indexOf(k)+1)%5];hero.lv=.1;hero.rung=false;$('#titleLine').textContent=`${hero.n}판째 ${D.bread[k].n}, 명품입니다`};

function go(s){
 scr=s;document.body.dataset.screen=s;Snd.on=false;
 if(s==='title'){const n=S.stars.findIndex(x=>!x),t=total();$('#titleLine').textContent=t?`별 ${t}개, 지금은 ${D.rank(t)[1]}`:'띵 소리 나면 꺼내세요';$('#startBtn').textContent=t?(n<0?'오픈런 다시':`${n+1}일째 문 열기`):'가게 문 열기'}
 if(s==='map')map();if(s==='cert')cert()}
function map(){
 const t=total(),d=S.stars.filter(Boolean).length,ks=['salt','pat','cream','sobo','salt','cream','salt','loaf','pat','salt'];$('#mapStars').textContent=`★ ${t} / 30`;$('#mapLine').textContent=d>=10?'한 판 다 구웠습니다. 인증서 받아 가세요.':`하루를 버티면 한 칸이 노릇해집니다. ${10-d}칸 남았어요.`;
 $('#cells').replaceChildren(...D.stages.map((s,i)=>{const li=document.createElement('li'),b=document.createElement('button'),o=open_(i),n=S.stars[i];b.type='button';b.disabled=!o;b.className=!n&&o?'now':'';b.innerHTML=`<img src="${Art.sprite(ks[i],n?1.15:o?.7:.05)}" alt=""><span><small>${i+1}일째</small>${s.n}${n?`<br><em>${'★'.repeat(n)}<u>${'★'.repeat(3-n)}</u></em>`:''}</span>`;b.setAttribute('aria-label',`${i+1}일째 ${s.n}, ${n?`별 ${n}개`:o?'도전 가능':'잠김'}`);b.onclick=()=>{Snd.init();Snd.play('ui');brief({stage:i+1})};li.append(b);return li}));
 $('#mapEndless').textContent=S.stars[2]?(S.endless.served?`무한 영업 (최고 ${S.endless.served}명)`:'무한 영업'):'무한 영업은 3일째를 넘기면 열려요'}
const recs=ks=>`<div class="recs">${ks.map(k=>`<div><img src="${Art.sprite(k)}" alt=""><b>${D.bread[k].n}</b><i class="t${D.bread[k].T}">${D.bread[k].T}도</i></div>`).join('')}</div>`;
function brief(o){
 if(o.endless&&!S.stars[2]){show('<h2>아직 수습입니다</h2><p>3일째 영업에서 별을 받으면 무한 영업이 열려요.</p><button class="btn main" type="button" data-x="close">알겠어요</button>');return}
 const st=o.endless?D.endless:D.stages[o.stage-1];
 show(`<div><h2>${o.endless?st.n:`${o.stage}일째, ${st.n}`}</h2><p class="sub">${st.s}</p></div><ul class="tips">${st.tip.map(t=>`<li>${t}</li>`).join('')}</ul>${recs(Object.keys(st.menu))}<div class="goal">${o.endless?`<span>최고 기록 ${S.endless.served}명</span>`:st.marks.map((m,i)=>`<span><i>${'★'.repeat(i+1)}</i> ${num(m/10000)}만</span>`).join('')}</div><button class="btn main" type="button" data-x="go">셔터 올리기</button>`,'brief');
 body.querySelector('[data-x=go]').onclick=()=>begin(o)}
const help=()=>show(`<h2>빵집 하는 법</h2><ul class="tips"><li>반죽을 누르면 발효기에 들어갑니다. 통통해지면 비어 있는 오븐 칸을 누르세요.</li><li>빵마다 맞는 온도가 있어요. 오른쪽 온도 단추로 바꾸고, 도착할 때까지 몇 초 기다립니다.</li><li>막대가 <b>노란 구간</b>일 때 꺼내면 명품 빵, 지나치면 숯입니다.</li><li>진열대 빵을 눌러 봉투에 담고, 맞는 금액을 고르면 끝.</li><li>방금 구운 빵과 빠른 계산은 팁이 붙어요.</li></ul>${recs(Object.keys(D.bread))}<button class="btn main" type="button" data-x="close">알겠어요</button>`);

const el={};
function begin(o){
 opt=o;shut();Snd.init();G=Logic.create(o);running=true;paused=false;last=0;idle=0;tickS=0;say_={t:o.endless?'손님 셋을 놓치면 끝나요':'어서 오세요',until:1.6};
 $('#stageName').textContent=G.endless?'놓친 손님':`${G.stage}일째`;$('.bar').style.visibility=G.endless?'hidden':'';$('#marks').innerHTML=G.st.marks.map(m=>`<b style="left:${m/G.st.marks[2]/1.05*100}%">★</b>`).join('');
 const L=$('#line');L.className=G.st.rain?'rain':G.st.snow?'snow':'';L.replaceChildren();el.cu=[null,null,null];
 $('#oven').innerHTML=[0,1,2].map(i=>`<div class="deck${G.decks[i].blind?' blind':''}"><button class="win" type="button" data-a="deck" data-x="${i}" aria-label="오븐 ${i+1}번 칸"><canvas></canvas><div class="meter"><i class="z"></i><i class="d"></i><i class="m"></i><i class="k"></i></div><span class="tag"></span><kbd>${'ASD'[i]}</kbd></button><button class="temp" type="button" data-a="temp" data-x="${i}"><b></b><span></span><kbd>${'ZXC'[i]}</kbd></button></div>`).join('');
 $('#proof').innerHTML=[0,1,2].map(i=>`<button type="button" data-a="slot" data-x="${i}" aria-label="발효기 ${i+1}번"><canvas></canvas><span></span><kbd>${'QWE'[i]}</kbd></button>`).join('');
 el.win=$$('.win').map(b=>({b,cv:b.querySelector('canvas'),m:b.querySelector('.meter'),z:b.querySelector('.z'),d:b.querySelector('.d'),f:b.querySelector('.m'),k:b.querySelector('.k'),t:b.querySelector('.tag')}));el.temp=$$('.temp');el.slot=$$('#proof button');el.s='';
 bins();go('play');shelf();frameDraw(0);Snd.fast=false;Snd.on=true;document.activeElement?.blur()}
function bins(){const ks=Logic.kinds(G);$('#bins').innerHTML=ks.map((k,i)=>`<button type="button" class="${ks.length<4?'few':''}" data-a="dough" data-x="${k}">${D.bread[k].n}<i class="t${D.bread[k].T}">${D.bread[k].T}도</i><kbd>${i+1}</kbd></button>`).join('')}
function shelf(){
 const ks=Logic.kinds(G),key=ks.map(k=>k+G.shelf[k].length+(G.shelf[k][0]&&G.t-G.shelf[k][0].at<14)).join();if(key===el.s)return;el.s=key;
 const box=$('#shelf');if(box.dataset.k!==ks.join()){box.dataset.k=ks.join();box.innerHTML=ks.map((k,i)=>`<button type="button" data-a="pack" data-x="${k}"><div class="pile"></div><b class="n"></b><span>${num(D.bread[k].p)}원</span><kbd>${'67890'[i]}</kbd></button>`).join('')}
 ks.forEach((k,i)=>{const b=box.children[i],n=G.shelf[k].length,m=Math.max(1,Math.min(3,n));b.querySelector('.pile').innerHTML=Array.from({length:m},(_,j)=>`<img src="${Art.sprite(k,n&&G.shelf[k][0].q===1?1.5:1.15)}" alt="" style="--x:${(j-(m-1)/2)*12}">`).join('');b.querySelector('.n').textContent=n||'품절';b.classList.toggle('out',!n);b.classList.toggle('hot',!!n&&G.t-G.shelf[k][0].at<14);b.setAttribute('aria-label',`${D.bread[k].n} ${n}개`)})}
const mood=c=>c.pat/c.max>.62?0:c.pat/c.max>.3?1:2;
function custs(){
 for(let i=0;i<3;i++){const c=G.cust[i];let e=el.cu[i];
  if(e&&(!c||e.id!==c.id)){const n=e.n;n.classList.add('gone');setTimeout(()=>n.remove(),400);el.cu[i]=e=null}
  if(!c)continue;
  if(!e){const n=document.createElement('button');n.type='button';n.className='cu';n.dataset.a='cust';n.dataset.x=i;n.style.gridColumn=i+1;n.innerHTML=`<img alt=""><div class="tk"></div><kbd>${'UIO'[i]}</kbd>`;n.setAttribute('aria-label',D.who[c.who].n);$('#line').append(n);e=el.cu[i]={id:c.id,n,img:n.firstChild,tk:n.querySelector('.tk'),k:'',m:-1}}
  const m=mood(c);if(m!==e.m){e.m=m;e.img.src=Art.face(c.who,m);e.n.classList.toggle('mid',m===1);e.n.classList.toggle('low',m===2)}
  const key=c.pay?'pay':JSON.stringify(c.got);if(key!==e.k){e.k=key;e.tk.innerHTML=c.pay?`<span class="pay">${c.cash?`${num(c.cash)}원<br>냈어요`:'계산해<br>주세요'}</span>`:Object.keys(c.need).map(k=>{const n=c.need[k]-c.got[k];return`<div class="want${n?'':' ok'}"><img src="${Art.sprite(k)}" alt="${D.bread[k].n}"><span>${n||'✓'}</span></div>`}).join('')}
  e.tk.style.setProperty('--p',Math.max(0,c.pat/c.max).toFixed(3));e.n.classList.toggle('act',G.active===i&&!c.pay||Logic.payer(G)===c)}}
function till(){
 const p=Logic.payer(G),T=$('#till'),key=p?p.id+':'+p.pay.bad.join():'';if(T.dataset.k!==key){T.dataset.k=key;T.classList.toggle('pay',!!p);if(p)$('#opts').innerHTML=p.pay.opts.map((v,i)=>`<button type="button" data-a="pay" data-x="${v}"${p.pay.bad.includes(v)?' disabled':''}>${num(v)}<kbd>${'JKL'[i]}</kbd></button>`).join('')}
 let s;if(p){s=p.cash?`${num(p.cash)}원 받음, 합계 ${num(p.pay.tot)}원. 거스름돈은?`:Object.keys(p.need).map(k=>`${num(D.bread[k].p)}×${p.need[k]}`).join(' + ')+' = ?'}
 else if(G.t<say_.until)s=say_.t;else{const h=hintText();if(h)s=h;else{const c=G.cust[G.active];s=c&&!c.pay?`${D.who[c.who].n}: ${Object.keys(c.need).map(k=>`${D.bread[k].n} ${c.need[k]}개`).join(', ')}`:G.closing?'셔터 내리는 중이에요':'다음 손님이 오기 전에 빵을 구워 두세요'}}
 const e=$('#say');if(e.textContent!==s)e.textContent=s}
const guide=()=>!G.endless&&(G.stage===1||G.stage===2&&G.t<35||G.stage===3&&G.t<20&&!!Logic.payer(G));
function hintText(){if(!guide())return'';const a=Logic.advise(G,{stock:8});if(!a)return G.proof.some(p=>p&&Logic.rise(p)!=='ready')?'반죽이 통통해지길 기다리는 중':G.decks.some(d=>d.b)?'굽는 중, 노란 구간을 기다리세요':'';const k=typeof a.x==='string'?D.bread[a.x].n:'';return{dough:`${k} 반죽을 발효기에 넣으세요`,slot:'부푼 반죽을 고르세요',deck:a.take?'노릇해요, 지금 꺼내세요!':'부푼 반죽을 오븐 칸에 넣으세요',pack:`진열대 ${k}을 봉투에 담으세요`,temp:'온도 단추를 눌러 빵에 맞추세요',pay:'맞는 금액을 고르세요'}[a.a]}
function hints(){let t=null;if(guide()&&idle>.9){const a=Logic.advise(G,{stock:8});if(a)t=$(`#play [data-a="${a.a}"][data-x="${a.x}"]`)}for(const b of $$('#play .hint'))if(b!==t)b.classList.remove('hint');t?.classList.add('hint')}
function ovens(t){
 G.decks.forEach((d,i)=>{const w=el.win[i],b=d.b,s=b?Logic.phase(b):'',W=w.b.clientWidth,H=w.b.clientHeight;if(W)Art.deck(canvasFit(w.cv,W,H),W,H,d,t,{i,tray:.7,big:.9});
  w.b.className='win '+(d.blind&&s==='gold'?'':s);w.m.style.display=b||d.blind?'':'none';
  if(b){const T=D.bread[b.k].t,A=T+Logic.DARK,p=Math.min(1,b.p/A)*100;w.z.style.left=T/A*100+'%';w.z.style.width=Logic.GOLD/A*100+'%';w.d.style.left=(T+Logic.GOLD)/A*100+'%';w.f.style.transform=`scaleX(${Math.min(p,T/A*100)/100})`;w.k.style.left=p+'%'}
  const g=d.blind?(s==='burnt'?'숯이 됐어요':b?'색을 보세요':''):{raw:'',pale:'거의 다',gold:'꺼내기',dark:'타요!',burnt:'숯이 됐어요'}[s],tx=b?g:G.proof.some(p=>p&&['ready','over'].includes(Logic.rise(p)))?'넣기':'';if(w.t.textContent!==tx)w.t.textContent=tx;w.t.style.display=tx?'':'none';
  const e=el.temp[i],mv=Math.abs(d.T-d.set)>1,cl=`temp t${d.set}${mv?' move':''}`;if(e.className.replace(' hint','')!==cl)e.className=cl+(e.classList.contains('hint')?' hint':'');const n=Math.round(d.T)+'°';if(e.children[0].textContent!==n)e.children[0].textContent=n;const q=mv?`${d.set}도로 ${d.T<d.set?'↑':'↓'}`:`${d.set}도 유지`;if(e.children[1].textContent!==q){e.children[1].textContent=q;e.setAttribute('aria-label',`${i+1}번 칸 온도 ${d.set}도, 눌러서 바꾸기`)}});
 G.proof.forEach((p,i)=>{const b=el.slot[i],W=b.clientWidth,H=b.clientHeight,s=p?Logic.rise(p):'';if(W)Art.dough(canvasFit(b.children[0],W,H),W,H,p,t);const cl=s+(G.sel===i?' sel':''),x={'':'빈칸',raw:'발효 중',soon:'거의 다',ready:'굽기 좋음',over:'넘친다!',sunk:'버리기'}[s];if(b.className.replace(/ ?hint/,'')!==cl)b.className=cl+(b.classList.contains('hint')?' hint':'');if(b.children[1].textContent!==x)b.children[1].textContent=x})}
let shownWon=0;
function frameDraw(dt){
 const left=Math.max(0,Math.ceil(G.dur-G.t)),c=$('#clock'),tx=G.endless?`${G.missed} / 3`:G.closing?'마감':String(left);if(c.textContent!==tx)c.textContent=tx;$('.when').classList.toggle('low',G.endless?G.missed>1:left<=10);
 if(!G.endless&&left<=5&&left>0&&tickS!==left){tickS=left;Snd.play('tick')}
 shownWon=G.sales<shownWon||calm.matches?G.sales:Math.min(G.sales,shownWon+Math.max(100,Math.ceil((G.sales-shownWon)*.12/100)*100));const w=G.endless?`${G.served}명, ${won(shownWon)}`:won(shownWon);if($('#won').textContent!==w)$('#won').textContent=w;
 if(!G.endless){const m=G.st.marks[2]*1.05;$('#fill').style.width=Math.min(100,shownWon/m*100)+'%';[...$('#marks').children].forEach((b,i)=>b.classList.toggle('on',G.sales>=G.st.marks[i]))}
 custs();shelf();till();if(frameN%2===0||!dt)ovens(G.t);if(frameN%6===0)hints();frameN++}

const mid=e=>{const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}};
function fly(src,a,b,delay=0,w=56){if(calm.matches||!a||!b)return;const i=new Image();i.src=src;i.className='fly';i.alt='';i.style.width=w+'px';document.body.append(i);const o=w/2,p=(x,y,s)=>`translate(${x-o}px,${y-o*.8}px) scale(${s})`;i.animate([{transform:p(a.x,a.y,.8)},{transform:p((a.x+b.x)/2,Math.min(a.y,b.y)-34,1.12),offset:.5},{transform:p(b.x,b.y,.7)}],{duration:330,delay,easing:'ease-in-out',fill:'backwards'}).onfinish=()=>i.remove();setTimeout(()=>i.remove(),900+delay)}
function pop(e,html,cl=''){if(!e)return;const p=mid(e),d=document.createElement('div');d.className='pop '+cl;d.innerHTML=html;document.body.append(d);const x=Math.max(d.offsetWidth/2+4,Math.min(innerWidth-d.offsetWidth/2-4,p.x))-d.offsetWidth/2;d.animate([{transform:`translate(${x}px,${p.y-10}px) scale(.7)`,opacity:0},{transform:`translate(${x}px,${p.y-26}px) scale(1)`,opacity:1,offset:.2},{transform:`translate(${x}px,${p.y-34}px)`,opacity:1,offset:.75},{transform:`translate(${x}px,${p.y-52}px)`,opacity:0}],{duration:1100});setTimeout(()=>d.remove(),1080)}
const tell=(t,s=1.8)=>say_={t,until:G.t+s},shake=e=>{if(!e)return;e.classList.remove('shake');void e.offsetWidth;e.classList.add('shake');setTimeout(()=>e.classList.remove('shake'),300)};
function events(){
 const at=k=>$(`#shelf [data-x=${k}]`);
 for(const e of G.ev.splice(0)){Snd.play(e.e,e);const D_=el.win[e.i]?.b;
  if(e.e==='no'){tell(e.m,1.4);if(e.deck!=null)shake(el.win[e.deck].b);if(e.sold)shake(at(e.sold))}
  if(e.e==='dough')fly(Art.sprite(e.k,.05),mid($(`#bins [data-x=${e.k}]`)),mid(el.slot[e.i]));
  if(e.e==='load')fly(Art.sprite(e.k,.05),mid(el.slot[e.j]),mid(D_),0,70);
  if(e.e==='out'){shelf();const r=D_.getBoundingClientRect();for(let i=0;i<e.n;i++)fly(Art.sprite(e.k,e.q===1?1.5:1.15),{x:r.left+r.width*(i+.5)/e.n,y:r.top+r.height*.6},mid(at(e.k)),i*45,64);pop(D_,e.q===3?'명품':e.why,e.q===3?'good':'')}
  if(e.e==='trash'){pop(D_,'숯');tell('숯을 버렸어요. 오븐은 다시 쓸 수 있어요')}
  if(e.e==='pack'){const c=el.cu[e.i];if(c)fly(Art.sprite(e.k),mid(at(e.k)),mid(c.tk))}
  if(e.e==='sold')pop(el.cu[e.i]?.n,`+${num(e.amt+e.tip)}${e.tip?`<small>팁 ${num(e.tip)}${e.streak>1?`, ${e.streak}연속 정답`:''}</small>`:''}`,'good');
  if(e.e==='paybad'){tell('다시 세어 볼게요');shake($('#till'));shake(el.cu[e.i]?.n)}
  if(e.e==='miss'){pop(el.cu[e.i]?.n,'그냥 갔어요');tell(`${D.who[e.c.who].n} 손님이 그냥 갔어요`)}
  if(e.e==='sink')tell('반죽이 주저앉았어요');if(e.e==='dark'&&!G.decks[e.i].blind)tell('타기 직전이에요!',1.4);if(e.e==='trend'){tell('소문이 났어요. 다들 소금빵만 찾습니다!',4);Snd.fast=true}
  if(e.e==='menu'){bins();el.s='';shelf();tell(`새 메뉴 ${D.bread[e.k].n}, ${D.bread[e.k].T}도예요`,4)}if(e.e==='close')tell('마감! 남은 손님까지만 받아요',4);if(e.e==='over')finish()}
 if(!G.endless&&G.dur-G.t<20)Snd.fast=true}
function act(a,x){if(!running||paused||!G||G.over)return;if(['deck','slot','temp','cust','pay'].includes(a))x=+x;idle=0;Snd.init();Logic.act(G,a,x);events()}
$('#play').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)act(b.dataset.a,b.dataset.x)});

let lastRes=null;
function finish(){
 running=false;Snd.on=false;const n=G.endless?null:G.st.marks.filter(m=>G.sales>=m).length,L=S.life;L.baked+=G.baked;L.best+=G.best;L.served+=G.served;L.sales+=G.sales;L.burnt+=G.burnt;L.streak=Math.max(L.streak,G.maxStreak);let rec=false;
 if(G.endless){rec=G.served>S.endless.served;if(rec)S.endless={served:G.served,sales:G.sales}}else{const i=G.stage-1;rec=G.sales>S.best[i]&&S.best[i]>0;S.stars[i]=Math.max(S.stars[i],n);S.best[i]=Math.max(S.best[i],G.sales)}save();
 const quip=G.endless?(G.served>=30?'셔터가 안 내려갈 뻔':G.served>=12?'단골이 줄을 섭니다':'내일은 더 일찍 출근'):n===3?'오븐이 제 몸 같아요':n===2?'골목에 냄새가 퍼졌어요':n===1?'일단 문은 닫았습니다':G.burnt>4?'오늘 메뉴는 숯이었어요':'빵보다 손님이 빨랐어요';
 const rows=[['다녀간 손님',G.served+'명'],['구운 빵',G.baked+'개'],['그중 명품',G.best+'개'],[G.st.calc?'연속 정답':'숯이 된 빵',G.st.calc?G.maxStreak+'번':G.burnt+'개'],['놓친 손님',G.missed+'명']];
 lastRes={head:G.endless?'무한 영업 마감 정산':`${G.stage}일째, ${G.st.n}`,kinds:Logic.kinds(G),stars:n,record:rec,big:G.endless?G.served+'명':won(G.sales),rows:[...rows.slice(0,3),[G.endless?'매출':'받은 팁',won(G.endless?G.sales:G.tips)]],quip,stamp:n===3?['완판','빵집']:null};
 const nx=!G.endless&&n&&G.stage<10,all=!G.endless&&G.stage===10&&n;
 setTimeout(()=>{if(running)return;show(`<div class="receipt"><div><h2>${G.endless?'셔터 내렸습니다':n?'오늘 장사 끝':'별이 모자라요'}</h2><p class="sub">${quip}</p></div>${G.endless?'':`<div class="st" role="img" aria-label="별 ${n}개">${[0,1,2].map(i=>`<b class="${i<n?'on':''}" style="animation-delay:${.3+i*.32}s">★</b>`).join('')}</div>`}<div class="big">${lastRes.big}</div>${rec?'<p>최고 기록입니다</p>':!G.endless&&n<3?`<p>별 ${n+1}개까지 ${won(G.st.marks[n]-G.sales)}</p>`:''}<dl>${rows.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div><div class="stack">${nx?'<button class="btn main" type="button" data-x="next">다음 날 문 열기</button>':all?'<button class="btn main" type="button" data-x="cert">인증서 받기</button>':'<button class="btn main" type="button" data-x="again">한 번 더</button>'}<div class="row">${nx||all?'<button class="btn" type="button" data-x="again">다시</button>':''}<button class="btn" type="button" data-x="card">카드 저장</button><button class="btn" type="button" data-x="map">영업일</button></div><p id="cardMsg" role="status"></p></div>`,'over');Snd.play(n===0?'lose':'win',{n:G.endless?1:n})},700)}
function pause(){if(!running||paused||G.over)return;paused=true;Snd.on=false;show('<h2>잠깐 쉬는 중</h2><p>오븐도 같이 멈췄으니 안심하세요.</p><div class="stack"><button class="btn main" type="button" data-x="resume">이어서 하기</button><div class="row"><button class="btn" type="button" data-x="again">처음부터</button><button class="btn" type="button" data-x="quit">그만하기</button></div></div>','pause')}
function resume(){shut();paused=false;last=0;Snd.init();Snd.on=true}
body.addEventListener('click',e=>{const x=e.target.closest('[data-x]')?.dataset.x;if(!x||x==='go')return;if(x!=='card')Snd.play('ui');
 if(x==='close')shut();if(x==='resume')resume();if(x==='again')begin(opt);if(x==='next'){go('map');brief({stage:G.stage+1})}if(x==='map'||x==='quit'){running=paused=false;shut();go('map')}if(x==='cert'){shut();go('cert')}if(x==='card')saveCard()});
sheet.addEventListener('cancel',e=>{e.preventDefault();const k=sheet.dataset.kind;if(k==='pause')resume();else if(k!=='over')shut()});

const blob=cv=>new Promise((r,j)=>cv.toBlob(b=>b?r(b):j(new Error('png')),'image/png'));
async function down(cv,name){const b=await blob(cv),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),20000)}
const fonts=()=>Promise.all([document.fonts.load('400 40px BakeSign','빵'),document.fonts.load('800 40px BakeUI','빵')]).catch(()=>{});
async function saveCard(){const m=$('#cardMsg');try{await fonts();const cv=Art.url(1080,1350,()=>{});Card.result(cv,lastRes);await down(cv,'동네빵집-결과.png');m.textContent='결과 카드를 저장했어요'}catch{m.textContent='저장하지 못했어요. 한 번 더 눌러 주세요'}}
async function cert(){await fonts();Card.cert($('#certCv'),S);const t=total();$('#certLine').textContent=t>=27?'명장입니다. 이제 냄새로 온도를 압니다.':`지금은 ${D.rank(t)[1]}. 별 27개면 제빵 명장이에요.`}
$('#nameIn').value=S.name;$('#nameIn').oninput=e=>{S.name=e.target.value.trim().slice(0,8);save();Card.cert($('#certCv'),S)};
$('#saveCert').onclick=async()=>{const m=$('#certMsg');try{await cert();await down($('#certCv'),'제빵명장-인증서.png');m.textContent='인증서를 저장했어요';Snd.play('stamp')}catch{m.textContent='저장하지 못했어요. 한 번 더 눌러 주세요'}};
try{const f=new File([new Blob(['x'],{type:'image/png'})],'a.png',{type:'image/png'});if(navigator.canShare?.({files:[f]}))$('#shareCert').hidden=false}catch{}
$('#shareCert').onclick=async()=>{try{await cert();const f=new File([await blob($('#certCv'))],'제빵명장-인증서.png',{type:'image/png'});await navigator.share({files:[f],title:'동네 빵집 오븐 타이쿤'})}catch(e){if(e.name!=='AbortError')$('#certMsg').textContent='보내지 못했어요. PNG로 저장해서 보내 주세요'}};

function mute(v){S.mute=Snd.muted=v;for(const b of $$('[data-mute]')){b.innerHTML=`<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path d="${v?'M16 9.5l5 5M21 9.5l-5 5':'M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11'}"/></svg>`;b.setAttribute('aria-label',v?'소리 켜기':'소리 끄기');b.setAttribute('aria-pressed',v)}}
for(const b of $$('[data-mute]'))b.onclick=()=>{mute(!S.mute);save();Snd.init()};mute(S.mute);
for(const b of $$('[data-go]'))b.onclick=()=>{Snd.play('ui');go(b.dataset.go)};
$('#startBtn').onclick=()=>{Snd.init();Snd.play('ui');const n=S.stars.findIndex(x=>!x);brief({stage:n<0?10:n+1})};$('#endlessBtn').onclick=$('#mapEndless').onclick=()=>{Snd.play('ui');brief({endless:1})};$('#helpBtn').onclick=()=>{Snd.play('ui');help()};$('#pauseBtn').onclick=pause;
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.target.matches?.('input'))return;const c=e.code;if(c==='KeyM'&&!e.repeat){mute(!S.mute);save();return}
 if(scr!=='play'||!running||paused||sheet.open)return;if(c==='Escape'||c==='KeyP'){e.preventDefault();pause();return}if(e.repeat)return;
 const ks=Logic.kinds(G),d=/^(?:Digit|Numpad)(\d)$/.exec(c),k=c.startsWith('Key')?c[3]:'';let i;
 if(d){const n=+d[1];if(n>=1&&n<=5&&ks[n-1])act('dough',ks[n-1]);else{i=[6,7,8,9,0].indexOf(n);if(ks[i])act('pack',ks[i])}return}
 if((i='ASD'.indexOf(k))>=0&&k)act('deck',i);else if((i='ZXC'.indexOf(k))>=0&&k)act('temp',i);else if((i='QWE'.indexOf(k))>=0&&k)act('slot',i);else if((i='UIO'.indexOf(k))>=0&&k)act('cust',i);else if((i='JKL'.indexOf(k))>=0&&k){const p=Logic.payer(G);if(p)act('pay',p.pay.opts[i])}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();Snd.hush()}else if(S&&!paused)Snd.on&&Snd.init()});
function loop(t){
 const dt=last?Math.min(.1,(t-last)/1000):0;last=t;
 if(scr==='title'&&!sheet.open)heroDraw(dt);
 if(scr==='play'&&running&&!paused){idle+=dt;let r=dt;while(r>0&&!G.over){const s=Math.min(1/30,r);Logic.step(G,s);r-=s}events();frameDraw(dt)}
 Snd.frame();requestAnimationFrame(loop)}
go('title');fonts();requestAnimationFrame(loop);
