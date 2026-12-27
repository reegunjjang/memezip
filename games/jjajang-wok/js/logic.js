// 화면 없이 돌아가는 규칙. 시간은 step(g,dt)으로만 흐른다
const Logic=(()=>{
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const PERF=.12,GOOD=.36,NEED=.4,SLOTS=3,MAXP=3;
const fresh=()=>({c:{},n:0,air:0,u:0,T:.76,rest:0,flavor:0,scorch:0,spill:0,chain:0,first:1});
function create(o){
 const st=o.endless?D.endless:D.stages[o.stage-1];
 return{o,st,stage:o.stage||0,endless:!!o.endless,r:rng(o.seed||Math.random()*1e9|0),t:0,left:st.time,next:.6,id:0,tickets:[],wok:fresh(),pack:null,sales:0,bowls:0,missed:0,wrong:0,perfect:0,tosses:0,best:0,burnt:0,deliv:0,nodan:0,maxf:0,over:null,ev:[],queue:0};
}
const pick=(g,m)=>{let s=0;for(const k in m)s+=m[k];let x=g.r()*s;for(const k in m)if((x-=m[k])<=0)return k;return Object.keys(m)[0]};
const pace=g=>g.endless?Math.max(.34,1-g.t/330):1;
function spawn(g){
 const s=g.st,span=g.endless&&g.t>80?[1,3]:s.items,n=span[0]+Math.floor(g.r()*(span[1]-span[0]+1)),items=[];
 for(let i=0;i<n;i++){
  let k=g.id===0&&s.get&&D.dish[s.get]&&i===0?s.get:pick(g,s.menu);
  if(k==='tang'&&items.some(x=>x.k==='tang'))k=Object.keys(s.menu).find(x=>x!=='tang')||k; // 한 팀에 탕수육은 하나
  const it={k,done:false};
  if(k==='tang'){it.pour=g.r()<.5;const w=it.pour?D.pour:D.dip;it.word=s.talk&&g.r()<.7?w[1+Math.floor(g.r()*2)]:w[0]}
  items.push(it)}
 const del=(s.get==='bag'&&g.id===0)||g.r()<s.del,max=(s.pat+(n-1)*9)*(g.endless?Math.max(.42,1-g.t/430):1);
 const t={id:++g.id,items,del,dan:del?1+Math.floor(g.r()*Math.min(3,n+1)):0,put:0,pat:max,max,who:Math.floor(g.r()*6),earn:0,q:0};
 g.tickets.push(t);if(del&&!g.pack)g.pack=t.id;g.ev.push({e:'come',t});
}
const kinds=w=>Object.keys(w.c).filter(k=>w.c[k]>0);
function dishOf(g){const ks=kinds(g.wok);for(const k in g.st.menu){const d=D.dish[k];if(d.ing.length===ks.length&&d.ing.every(i=>g.wok.c[i]>0))return k}return null}
const canBe=(g,k)=>kinds(g.wok).every(i=>D.dish[k].ing.includes(i));
const portions=(g,k)=>k?Math.min(...D.dish[k].ing.map(i=>g.wok.c[i]||0)):0;
const needs=(g,k)=>g.tickets.filter(t=>t.items.some(i=>i.k===k&&!i.done)).sort((a,b)=>a.pat-b.pat);
const bag=g=>g.tickets.find(t=>t.id===g.pack);
function repack(g){if(!bag(g)){const d=g.tickets.filter(t=>t.del).sort((a,b)=>a.pat-b.pat)[0];g.pack=d?d.id:null}}
function gone(g,t){g.tickets=g.tickets.filter(x=>x!==t);repack(g)}
function pay(g,won){g.sales=Math.max(0,g.sales+won)}
function act(g,a,x){
 if(g.over)return false;const w=g.wok,E=g.ev;
 if(a==='add'){
  if(!bins(g).includes(x))return false;
  if((w.c[x]||0)>=MAXP){E.push({e:'full'});return false}
  w.c[x]=(w.c[x]||0)+1;const n=w.n;w.n++;w.flavor*=n/(n+1);w.rest=Math.min(w.rest,0)-.5;if(w.first)w.rest=-2.6;
  E.push({e:'add',k:x});return true}
 if(a==='toss'){
  if(!w.n){E.push({e:'shake'});return false}
  g.tosses++;
  const lift=(gain,j)=>{const p=Math.max(1,Math.min(3,Math.ceil(w.n/3))),k=dishOf(g);w.T=(k?D.dish[k].T:.74)*(1+.07*(p-1));w.air=1;w.u=0;w.first=0;w.flavor=Math.min(1,w.flavor+gain*(g.st.heat||1));E.push({e:'toss',j,chain:w.chain,p,T:w.T})};
  if(w.air){
   const left=w.T-w.u;
   if(left<=PERF){w.chain++;g.perfect++;g.best=Math.max(g.best,w.chain);lift(.135+Math.min(.06,w.chain*.015),'perfect');return true}
   w.chain=0;w.spill=Math.min(1,w.spill+.09);w.flavor=Math.max(0,w.flavor-.05);E.push({e:'early'});return true}
  if(w.first){lift(.05,'first');return true}
  if(w.rest<=PERF){w.chain++;g.perfect++;g.best=Math.max(g.best,w.chain);lift(.135+Math.min(.06,w.chain*.015),'perfect')}
  else if(w.rest<=GOOD){w.chain>>=1;lift(.1,'good')}
  else{w.chain=0;lift(.07,'late')}
  return true}
 if(a==='plate'||a==='pour'||a==='dip'){
  const k=dishOf(g);
  if(!w.n)return false;
  if(!k){E.push({e:'mix'});return false}
  if((k==='tang')!==(a!=='plate'))return false;
  if(w.scorch>=1){E.push({e:'black'});return false}
  if(w.flavor<NEED){E.push({e:'raw'});return false}
  const ls=needs(g,k);if(!ls.length){E.push({e:'none',k});return false}
  let t=ls[0],bad=false;
  if(k==='tang'){const p=a==='pour';const m=ls.find(z=>z.items.some(i=>i.k==='tang'&&!i.done&&i.pour===p));if(m)t=m;else bad=true}
  const f=w.flavor,q=Math.max(.35,1-w.scorch*.55-w.spill*.5);
  for(const i of D.dish[k].ing)w.c[i]--;w.n=Object.values(w.c).reduce((s,v)=>s+v,0);
  const more=portions(g,k);if(!more){const h=w.chain;g.wok=fresh();g.wok.chain=h}// 연속 박자는 다음 그릇까지 이어진다

  if(bad){g.wrong++;t.pat-=t.max*.3;E.push({e:'wrong',t,pour:a==='pour'});return true}
  const it=t.items.find(i=>i.k===k&&!i.done&&(k!=='tang'||i.pour===(a==='pour')));it.done=true;
  const tip=f>=.99?.3:f>=.7?.15:0,won=Math.round(D.dish[k].won*(q+tip)/100)*100;t.earn+=won;t.q+=f>=.99&&q>.85?2:q<.8?-1:1;g.bowls++;if(f>=.99)g.maxf++;
  E.push({e:'plate',t,it,won,f,q,more});
  if(!t.del&&t.items.every(i=>i.done)){pay(g,t.earn);E.push({e:'serve',t,won:t.earn,mood:t.q>=t.items.length*1.5?'great':t.q>0?'ok':'meh'});gone(g,t)}
  return true}
 if(a==='dump'){if(!w.n)return false;if(w.scorch>=1)g.burnt++;g.wok=fresh();E.push({e:'dump'});return true}
 if(a==='pick'){const t=g.tickets.find(z=>z.id===x);if(!t||!t.del)return false;g.pack=t.id;E.push({e:'pick'});return true}
 if(a==='dan'){const t=bag(g);if(!t){E.push({e:'nobag'});return false}if(t.put>=5)return false;t.put++;E.push({e:'dan',t});return true}
 if(a==='go'){
  const t=bag(g);if(!t){E.push({e:'nobag'});return false}
  if(!t.items.every(i=>i.done)){E.push({e:'notyet',t});return false}
  let won=t.earn,mood=t.q>=t.items.length*1.5?'great':'del';
  if(t.put<t.dan){won-=1500*(t.dan-t.put)+1500;mood='nodan';g.nodan++}
  else if(t.put>t.dan){won-=300*(t.put-t.dan);mood='many'}else won+=2000;
  g.deliv++;pay(g,won);E.push({e:'depart',t,won,mood});gone(g,t);return true}
 return false}
const bins=g=>D.order.filter(i=>Object.keys(g.st.menu).some(k=>D.dish[k].ing.includes(i)));
function step(g,dt){
 if(g.over)return;g.t+=dt;if(!g.endless)g.left-=dt;const w=g.wok;
 if(w.air){w.u+=dt;if(w.u>=w.T){w.air=0;w.rest=w.u-w.T;g.ev.push({e:'land'})}}
 else if(w.n){w.rest+=dt;if(w.rest>GOOD+.1&&w.scorch<1){const b=w.scorch;w.scorch=Math.min(1,w.scorch+dt*.105*(g.st.heat||1));if(b<.35&&w.scorch>=.35)g.ev.push({e:'smoke'});if(w.scorch>=1)g.ev.push({e:'burn'})}}
 for(const t of[...g.tickets]){t.pat-=dt*(t.items.every(i=>i.done)?.5:1);if(t.pat<=0){g.missed++;g.ev.push({e:'gone',t});gone(g,t)}}
 g.next-=dt;
 if(g.next<=0&&(g.endless||g.left>6)){if(g.tickets.length<SLOTS){spawn(g);g.next=g.st.gap*pace(g)*(.8+g.r()*.4)}else g.next=.8}
 else if(!g.tickets.length&&g.next>1.2&&(g.endless||g.left>6))g.next=1.2;
 if(g.endless?g.missed>=3:g.left<=0){let s=0;if(!g.endless)for(const m of g.st.marks)if(g.sales>=m)s++;g.over={stars:s};g.ev.push({e:'over',stars:s})}
}
// 다음에 할 일. 첫날 안내와 시험용 봇이 함께 쓴다. aim: 웍질을 언제 치는지(착지 기준 초)
function advise(g,o={}){
 const w=g.wok,b=bag(g);
 if(b&&b.put<b.dan)return{a:'dan'};
 const rd=g.tickets.find(t=>t.del&&t.items.every(i=>i.done));
 if(rd)return rd.id===g.pack?{a:'go'}:{a:'pick',x:rd.id};
 if(w.scorch>=1)return{a:'dump'};
 const ls=[...g.tickets].sort((a,b)=>a.pat-b.pat),want=[];for(const t of ls)for(const i of t.items)if(!i.done)want.push(i);
 let k=dishOf(g);
 if(!w.n||!k){let c=want.find(i=>canBe(g,i.k));if(!c)return w.n?{a:'dump'}:null;
  const m=o.batch===false?1:Math.min(MAXP,want.filter(i=>i.k===c.k).length);
  for(const i of D.dish[c.k].ing)if((w.c[i]||0)<m)return{a:'add',x:i};return null}
 if(!want.some(i=>i.k===k))return w.flavor<.99&&w.scorch<.5?{a:'toss'}:want.length?{a:'dump'}:{a:'toss'};
 const m=o.batch===false?1:Math.min(MAXP,want.filter(i=>i.k===k).length);
 if(w.first)for(const i of D.dish[k].ing)if((w.c[i]||0)<m)return{a:'add',x:i};
 if(w.flavor<(o.f??.99)&&w.scorch<.7)return{a:'toss'};
 if(k==='tang')return{a:want.find(i=>i.k==='tang').pour?'pour':'dip'};
 return{a:'plate'}}
return{create,step,act,advise,bins,dishOf,canBe,portions,bag,rng,NEED,PERF,GOOD,SLOTS}})();
if(typeof module!=='undefined')module.exports=Logic;
