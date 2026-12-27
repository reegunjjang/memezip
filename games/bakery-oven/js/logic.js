// 화면과 무관한 규칙. 시간은 초 단위
const Logic=(()=>{
const RISE=5,FULL=10.5,SINK=16,CAP=12,WAIT=3; // 발효 딱 좋음 시작/끝, 주저앉음, 진열 한도, 줄 길이
const GOLD=4,DARK=6.6; // 노릇 구간 길이, 그 뒤 타기까지
function rng(s){s=(s>>>0)||1;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function create({stage=1,endless=0,seed=Date.now()%1e9}={}){
 const st=endless?{...D.endless,menu:{...D.endless.menu}}:D.stages[stage-1],r=rng(seed),set=st.deck||[220,200,200];
 const g={stage,endless:!!endless,st,r,t:0,dur:st.dur,proof:[null,null,null],decks:set.map((T,i)=>({T,set:T,b:null,blind:st.blind===i})),shelf:{},cust:[null,null,null],sel:-1,active:0,sales:0,tips:0,served:0,missed:0,baked:0,best:0,burnt:0,streak:0,maxStreak:0,wrong:0,next:1.2,id:1,hot:0,over:false,closing:0,ev:[]};
 for(const k in st.menu)g.shelf[k]=Array.from({length:st.stock},()=>({q:2,at:-99}));
 return g}
const ev=(g,e,o={})=>g.ev.push({e,...o});
const kinds=g=>Object.keys(D.bread).filter(k=>k in g.st.menu);
const left=c=>{let n=0;for(const k in c.need)n+=c.need[k]-c.got[k];return n};
const sum=c=>{let n=0;for(const k in c.need)n+=c.need[k]*D.bread[k].p;return n};
function spawn(g){
 const i=g.cust.indexOf(null);if(i<0)return false;const st=g.st,ks=kinds(g),r=g.r,need={},got={};
 const lv=g.endless?Math.min(1,g.t/240):0,maxK=Math.min(ks.length,st.kinds+(lv>.5?1:0)),nk=1+Math.floor(r()*maxK),tr=g.trend&&r()<.72;
 const pool=ks.slice();for(let n=0;n<nk&&pool.length;n++){
  let w=pool.map(k=>st.menu[k]*(g.trend===k?(tr?8:1):1)),x=r()*w.reduce((a,b)=>a+b,0),j=0;while(j<w.length-1&&(x-=w[j])>0)j++;
  const k=pool.splice(j,1)[0];need[k]=k==='loaf'?1:1+Math.floor(r()*(nk>2?2:st.q));got[k]=0}
 let who=Math.floor(r()*D.who.length);while(g.cust.some(c=>c&&c.who===who))who=(who+1)%D.who.length;
 const pat=(st.pat-(g.endless?lv*10:0))*(.92+r()*.16);
 g.cust[i]={id:g.id++,slot:i,who,need,got,pat,max:pat,pay:null,wrong:0,q:[],cash:0};ev(g,'come',{i});return true}
function bill(g,c){ // 금액 보기 세 개
 const tot=sum(c),r=g.r;let ans=tot;
 if(g.st.cash&&r()<g.st.cash){const n=[5000,10000,20000,50000].filter(x=>x>tot);c.cash=n[0]||0;if(c.cash)ans=c.cash-tot}
 const set=new Set([ans]),ds=[500,1000,1500,2000,-500,-1000,-1500,2500,3000];let guard=0;
 while(set.size<3){const v=ans+ds[guard<40?Math.floor(r()*ds.length):guard-40];guard++;if(v>0&&(!c.cash||v<c.cash))set.add(v)}
 c.pay={ans,tot,opts:[...set].sort((a,b)=>a-b),bad:[]}}
function sell(g,c){
 const tot=sum(c);let tip=0,hot=0,best=0;for(const b of c.q){const p=D.bread[b.k].p;tip+=p*(b.q===3?.2:b.q===2?.05:0);if(b.q===3)best++;if(b.hot){tip+=p*.1;hot++}}
 if(g.st.calc&&!c.wrong){g.streak++;g.maxStreak=Math.max(g.maxStreak,g.streak);tip+=100*Math.min(8,g.streak-1)}
 if(c.pat>c.max*.6)tip+=200;
 tip=Math.round(tip/100)*100;g.sales+=tot+tip;g.tips+=tip;g.served++;g.cust[c.slot]=null;ev(g,'sold',{i:c.slot,c,amt:tot,tip,hot,best,streak:g.streak,q1:c.q.some(b=>b.q===1)});
 g.next=Math.min(g.next,g.t+2.2);pickActive(g)}
function pickActive(g){const a=g.cust[g.active];if(a&&!a.pay)return;const o=g.cust.filter(c=>c&&!c.pay).sort((x,y)=>x.pat-y.pat)[0];if(o)g.active=o.slot}
const payer=g=>{const a=g.cust[g.active];if(a&&a.pay)return a;return g.cust.filter(c=>c&&c.pay).sort((x,y)=>x.pat-y.pat)[0]||null};
const rise=p=>p.u<RISE*.6?'raw':p.u<RISE?'soon':p.u<=FULL?'ready':p.u<SINK?'over':'sunk';
const phase=b=>{const t=D.bread[b.k].t;return b.p<t*.72?'raw':b.p<t?'pale':b.p<=t+GOLD?'gold':b.p<t+DARK?'dark':'burnt'};
const speed=(T,k)=>{const d=(T-D.bread[k].T)/20;return Math.max(.25,d>0?1+d*.55:1+d*.35)};
function act(g,a,x){
 if(g.over)return false;const no=(m,o={})=>{ev(g,'no',{m,...o});return false};
 if(a==='dough'){const i=g.proof.indexOf(null);if(!(x in g.st.menu))return false;if(i<0)return no('발효기가 꽉 찼어요');g.proof[i]={k:x,u:0,id:g.id++};ev(g,'dough',{i,k:x});return true}
 if(a==='slot'){const p=g.proof[x];if(!p)return false;const s=rise(p);if(s==='sunk'){g.proof[x]=null;if(g.sel===x)g.sel=-1;ev(g,'toss',{i:x});return true}if(s==='raw')return no('아직 덜 부풀었어요');g.sel=g.sel===x?-1:x;ev(g,'pick',{i:x});return true}
 if(a==='temp'){const d=g.decks[x];d.set=D.temps[(D.temps.indexOf(d.set)+1)%3];ev(g,'temp',{i:x,v:d.set});return true}
 if(a==='deck'){const d=g.decks[x];
  if(d.b){const b=d.b,s=phase(b);if(s==='raw')return no('아직 반죽이에요',{deck:x});
   const sh=g.shelf[b.k];if(s!=='burnt'&&sh.length>=CAP)return no('진열대가 꽉 찼어요',{deck:x});
   d.b=null;d.T-=g.st.drop?g.st.drop*.6:7;
   if(s==='burnt'){g.burnt+=b.n;ev(g,'trash',{i:x,k:b.k});return true}
   let q=3,why='';if(s==='pale'){q--;why='덜 구움'}if(s==='dark'){q--;why='많이 구움'}if(b.pq){q--;why=why||(b.pq>0?'과발효':'덜 부풂')}if(b.mis>b.age*.45){q--;why=why||'온도 안 맞음'}q=Math.max(1,q);
   for(let n=0;n<b.n;n++)sh.push({q,at:g.t});g.baked+=b.n;if(q===3)g.best+=b.n;ev(g,'out',{i:x,k:b.k,q,n:b.n,why});return true}
  let j=g.sel;if(j<0){const c=g.proof.map((p,i)=>({p,i})).filter(o=>o.p&&['ready','over'].includes(rise(o.p))).sort((a,b)=>Math.abs(D.bread[a.p.k].T-d.set)-Math.abs(D.bread[b.p.k].T-d.set)||b.p.u-a.p.u)[0];if(!c)return no(g.proof.some(p=>p)?'반죽이 부풀 때까지 기다려요':'먼저 반죽을 넣어요',{deck:x});j=c.i}
  const p=g.proof[j];if(!p||rise(p)==='sunk'){g.sel=-1;return false}const s=rise(p);
  d.b={k:p.k,p:0,age:0,mis:0,pq:s==='ready'?0:s==='over'?1:-1,n:D.bread[p.k].b,rung:0};d.T-=g.st.drop||10;g.proof[j]=null;g.sel=-1;ev(g,'load',{i:x,j,k:p.k});return true}
 if(a==='cust'){const c=g.cust[x];if(!c)return false;g.active=x;ev(g,'focus',{i:x});return true}
 if(a==='pack'){const sh=g.shelf[x];if(!sh)return false;const want=c=>c&&!c.pay&&c.need[x]>c.got[x];let c=g.cust[g.active];
  if(!want(c))c=g.cust.filter(want).sort((p,q)=>p.pat-q.pat)[0];
  if(!c)return no(g.cust.some(Boolean)?`${D.bread[x].n} 찾는 손님이 없어요`:'손님을 기다려요');if(!sh.length)return no(`${D.bread[x].n} 품절이에요`,{sold:x});
  const b=sh.shift();c.got[x]++;c.q.push({k:x,q:b.q,hot:g.t-b.at<14});g.active=c.slot;ev(g,'pack',{i:c.slot,k:x});
  if(!left(c)){if(g.st.calc){bill(g,c);ev(g,'bill',{i:c.slot})}else sell(g,c)}return true}
 if(a==='pay'){const c=payer(g);if(!c||c.pay.bad.includes(x)||!c.pay.opts.includes(x))return false;
  if(x===c.pay.ans){ev(g,'payok',{i:c.slot});sell(g,c)}else{c.pay.bad.push(x);c.wrong++;g.wrong++;g.streak=0;c.pat-=c.max*.22;ev(g,'paybad',{i:c.slot})}return true}
 return false}
function step(g,dt){
 if(g.over)return;g.t+=dt;const st=g.st;
 for(let i=0;i<3;i++){const p=g.proof[i];if(!p)continue;const a=rise(p);p.u+=dt*(st.rise||1);const b=rise(p);if(a!==b){if(b==='ready')ev(g,'puff',{i});if(b==='sunk'){ev(g,'sink',{i});if(g.sel===i)g.sel=-1}}}
 g.decks.forEach((d,i)=>{const v=d.set-d.T;d.T+=Math.sign(v)*Math.min(Math.abs(v),dt*(v>0?(st.drop?6.5:8):9));const b=d.b;if(!b)return;const a=phase(b);b.p+=dt*speed(d.T,b.k);b.age+=dt;if(Math.abs(d.T-D.bread[b.k].T)>12)b.mis+=dt;const s=phase(b);
  if(a!==s){if(s==='gold'&&!d.blind)ev(g,'ding',{i});if(s==='dark')ev(g,'dark',{i});if(s==='burnt')ev(g,'burnt',{i})}});
 for(const c of g.cust){if(!c)continue;c.pat-=dt*(c.pay?.6:1);if(c.pat<=0){g.cust[c.slot]=null;g.missed++;g.streak=0;ev(g,'miss',{i:c.slot,c});g.next=Math.max(g.next,g.t+1.2);pickActive(g)}}
 if(st.trend&&!g.trend&&g.t>g.dur*st.trend.at){g.trend=st.trend.k;ev(g,'trend',{k:g.trend})}
 if(g.endless){for(const[at,k]of[[45,'sobo'],[95,'cream'],[150,'loaf']])if(g.t>at&&!(k in st.menu)){st.menu[k]=k==='loaf'?.6:1;g.shelf[k]=[{q:2,at:-99},{q:2,at:-99}];ev(g,'menu',{k})}st.q=g.t>70?3:2;if(g.missed>=3){g.over=true;ev(g,'over');return}}
 if(g.t<g.dur){if(g.t>=g.next&&spawn(g)){let gap=g.endless?Math.max(3.1,st.gap-g.t*.0125):st.gap;if(g.trend)gap*=.92;g.next=g.t+gap*(.8+g.r()*.4);pickActive(g)}}
 else{if(!g.closing){g.closing=g.t;ev(g,'close')}if(!g.cust.some(Boolean)||g.t>g.closing+15){g.over=true;ev(g,'over')}}}
// 지금 가장 급한 일. 첫날 안내와 자동 검증이 함께 쓴다
function advise(g,o={}){
 const p=payer(g);if(p)return{a:'pay',x:p.pay.ans};
 for(let i=0;i<3;i++){const b=g.decks[i].b;if(b&&['gold','dark','burnt'].includes(phase(b))&&(phase(b)==='burnt'||g.shelf[b.k].length<CAP))return{a:'deck',x:i,take:1}}
 const cs=g.cust.filter(c=>c&&!c.pay).sort((a,b)=>a.pat-b.pat);for(const c of cs)for(const k in c.need)if(c.need[k]>c.got[k]&&g.shelf[k].length)return{a:'pack',x:k};
 for(let i=0;i<3;i++)if(g.proof[i]&&rise(g.proof[i])==='sunk')return{a:'slot',x:i};
 const rd=g.proof.map((q,i)=>({q,i})).filter(e=>e.q&&['ready','over'].includes(rise(e.q))).sort((a,b)=>b.q.u-a.q.u),free=g.decks.map((d,i)=>({d,i})).filter(e=>!e.d.b);
 for(const e of rd){const m=free.find(f=>f.d.set===D.bread[e.q.k].T);if(m){if(Math.abs(m.d.T-m.d.set)>9){free.splice(free.indexOf(m),1);continue}return g.sel===e.i||rd.length===1?{a:'deck',x:m.i}:{a:'slot',x:e.i}}if(free.length)return{a:'temp',x:free[0].i}}
 if(g.proof.includes(null)&&g.t<g.dur-8){const ks=kinds(g),w=ks.reduce((s,k)=>s+g.st.menu[k],0);let bk=null,bv=0;for(const k of ks){let v=(g.trend===k?9:0)+(o.stock||10)*g.st.menu[k]/w*(k==='loaf'?.6:1)-g.shelf[k].length;for(const c of cs)if(c.need[k])v+=c.need[k]-c.got[k];for(const q of g.proof)if(q&&q.k===k)v-=D.bread[k].b;for(const d of g.decks)if(d.b&&d.b.k===k)v-=d.b.n;if(v>bv){bv=v;bk=k}}if(bk)return{a:'dough',x:bk}}
 return null}
return{rng,create,step,act,advise,kinds,left,sum,payer,rise,phase,speed,RISE,FULL,SINK,GOLD,DARK,CAP}})();
if(typeof module!=='undefined')module.exports=Logic;
