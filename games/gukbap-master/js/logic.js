// 규칙만 담은 부분. 화면과 소리는 g.ev에 쌓인 사건을 읽어 그린다.
const Logic=(()=>{
const HOT=10,TOR=3,KK=5,POW=7;
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const blank=()=>({rice:0,meat:0,sun:0,pa:0,dada:0,jeot:0});
function create(o){
 const endless=!!o.endless,s=endless?null:STAGES[o.stage-1],r=rng(o.seed??(Math.random()*1e9|0));
 return{endless,stage:o.stage||0,s,r,t:0,next:.7,seats:Array.from({length:endless?4:s.seats},()=>null),
  fire:Array.from({length:4},()=>({on:true,pot:null,dirty:false,wipe:0})),sel:0,held:-1,tor:0,kk:KK,kkFill:0,
  pow:0,powT:0,sales:0,bowls:0,missed:0,wrong:0,spilled:0,kkDone:0,combo:0,top:0,hot:0,last:'',done:{},outAt:(s&&s.out)||(endless?95:1e9),
  goal:endless?null:GOALS[o.stage-1],closed:false,over:null,ev:[]};
}
// 무한 영업은 시간이 갈수록 빨라진다
function cfg(g){
 if(!g.endless)return g.s;const t=g.t;
 return{dur:1e9,gap:Math.max(1.8,6.6-t/55),pat:Math.max(8,37-t/16),heat:Math.max(3.2,4.5-t/200),kk:t>25?.55:0,out:t>90?13:0,
  f:{pa:.7,dada:t>12?.5:0,jeot:t>24?.5:0,sun:t>40?.45:0,dbl:t>65?.35:0,apart:t>85?.3:0}};
}
function order(g,f){
 const r=g.r,o=blank();o.rice=r()<(f.apart||0)?0:1;
 const k=r();if(f.sun&&k<f.sun*.55)o.sun=1;else if(f.sun&&k<f.sun)o.sun=o.meat=1;else o.meat=1;
 if(r()<(f.dbl||0)){if(o.meat)o.meat=2;else o.sun=2}
 for(const k of['pa','dada','jeot'])o[k]=r()<(f[k]||0)?1:0;return o;
}
const price=o=>8000+(o.meat>1?3000:0)+(o.sun>1?3000:0)+(o.sun&&o.meat?1500:0)+(o.rice?0:1000);
const title=o=>(o.rice?'':'따로 ')+(o.sun&&o.meat?'섞어국밥':o.sun?'순대국밥':'고기국밥');
function sit(g,i,who,ord,mul=1){
 const c=cfg(g),p=c.pat*mul;g.seats[i]={who,o:ord,st:'in',tm:.55,left:p,max:p,ask:-1,kk:null,id:++g.uid||(g.uid=1)};g.ev.push({e:'come',i});
}
function spawn(g){
 const c=cfg(g),free=g.seats.map((s,i)=>s?-1:i).filter(i=>i>=0);if(!free.length)return false;
 if(!g.endless){
  const gi=(c.group||[]).findIndex((t,i)=>g.t>=t&&!g.done['g'+i]);
  if(gi>=0){if(free.length<g.seats.length){return false}g.done['g'+gi]=1;const o=order(g,{...c.f,apart:0});free.forEach(i=>sit(g,i,'banjang',{...o},1.25));g.ev.push({e:'group'});return true}
  const ji=(c.judge||[]).findIndex((t,i)=>g.t>=t&&!g.done['j'+i]);
  if(ji>=0){g.done['j'+ji]=1;sit(g,free[g.r()*free.length|0],'judge',order(g,{pa:1,dada:.7,jeot:.7,sun:1,dbl:.5}),.85);g.ev.push({e:'judge'});return true}
 }
 let pool=CROWD.filter(w=>w!==g.last&&!g.seats.some(s=>s&&s.who===w));const who=pool[g.r()*pool.length|0];g.last=who;
 sit(g,free[g.r()*free.length|0],who,order(g,c.f));return true;
}
const say=(g,m)=>{g.ev.push({e:'no',m});return false};
const same=(a,b)=>KEYS.every(k=>a[k]===b[k]),fits=(a,b)=>KEYS.every(k=>a[k]<=b[k]);
function breakCombo(g){g.combo=0}
function step(g,dt){
 if(g.over)return;g.t+=dt;const c=cfg(g),pw=g.powT>0;if(pw&&(g.powT-=dt)<=0){g.powT=0;g.ev.push({e:'powEnd'})}
 if(g.kkFill>0&&(g.kkFill-=dt)<=0){g.kkFill=0;g.kk=KK;g.ev.push({e:'kkFull'})}
 g.fire.forEach((b,i)=>{
  if(b.wipe>0&&(b.wipe-=dt)<=0){b.wipe=0;b.dirty=false;g.ev.push({e:'clean',i})}
  const p=b.pot;if(!p)return;p.age+=dt;
  if(p.heat<1){if(b.on){p.heat+=dt/c.heat*(pw?4:1);if(p.heat>=1){p.heat=1;p.left=HOT;g.ev.push({e:'boil',i})}}}
  else if(!pw){const a=Math.ceil(p.left);p.left-=dt;if(p.left<=0){b.pot=null;b.dirty=true;g.spilled++;if(g.held===i)g.held=-1;breakCombo(g);g.ev.push({e:'spill',i})}else if(p.left<3&&Math.ceil(p.left)<a)g.ev.push({e:'tick',i})}
 });
 if(c.out&&g.t>g.outAt){const l=g.fire.map((b,i)=>b.on&&b.pot&&b.pot.heat<.75?i:-1).filter(i=>i>=0);if(l.length){const i=l[g.r()*l.length|0];g.fire[i].on=false;g.outAt=g.t+c.out*(.8+g.r()*.5);g.ev.push({e:'out',i})}}
 g.seats.forEach((s,i)=>{
  if(!s)return;
  if(s.st==='in'){if((s.tm-=dt)<=0)s.st='wait'}
  else if(s.st==='wait'){if(!pw)s.left-=dt;if(s.left<=0){s.st='out';s.tm=.9;s.mad=true;g.missed++;breakCombo(g);g.ev.push({e:'leave',i,who:s.who})}}
  else if(s.st==='eat'){
   if(s.kk){if(!pw)s.kk.left-=dt;if(s.kk.left<=0){s.kk=null;breakCombo(g);g.ev.push({e:'kkMiss',i})}}
   else{s.tm-=dt;if(s.ask>0&&s.tm<=s.ask){s.ask=-1;s.kk={left:7,max:7};g.ev.push({e:'ask',i})}else if(s.tm<=0){s.st='out';s.tm=.6}}
  }else if((s.tm-=dt)<=0)g.seats[i]=null;
 });
 if(!g.endless&&g.t>=c.dur&&!g.closed){g.closed=true;g.ev.push({e:'close'})}
 if(!g.closed){g.next-=dt;if(g.seats.every(s=>!s||s.st==='out'))g.next=Math.min(g.next,.9);if(g.next<=0){if(spawn(g))g.next=c.gap*(.75+g.r()*.5);else g.next=.4}}
 if(g.endless?g.missed>=3:g.closed&&g.seats.every(s=>!s||s.st==='out'||(s.st==='eat'&&!s.kk&&s.ask<0)))finish(g);
}
function finish(g){g.over={stars:g.endless?0:g.goal.filter(x=>g.sales>=x).length};g.held=-1;g.ev.push({e:'over'})}
const target=g=>{const p=g.fire[g.sel].pot;return p?g.sel:-1};
function add(g,k){
 let i=target(g);if(i<0)return say(g,g.fire.some(b=>b.pot)?'먼저 뚝배기를 고르세요':'육수부터 부어 주세요');
 const p=g.fire[i].pot;if(p.c[k]>=ITEMS[k].max)return say(g,ITEMS[k].n+(k==='meat'||k==='sun'?'는 두 번까지':', 이미 넣었어요'));
 if(g.held===i)g.held=-1;p.c[k]++;g.ev.push({e:'add',k,i});return true;
}
function diff(o,c){for(const k of KEYS){if(c[k]<o[k])return ITEMS[k].n+(k==='meat'||k==='sun'?(c[k]?' 하나 더요':'가 없어요'):k==='rice'?'을 말아 주세요':'도 넣어 주세요')}
 for(const k of KEYS)if(c[k]>o[k])return k==='rice'?'밥은 따로 달라니까요':ITEMS[k].n+'는 빼 달라니까요';return''}
function giveKk(g,i){
 const s=g.seats[i];if(!s||!s.kk)return false;if(g.kkFill>0)return say(g,'깍두기를 채우는 중이에요');if(!g.kk){g.kkFill=1.4;g.ev.push({e:'kkFill'});return true}
 g.kk--;const tip=500+Math.min(g.combo,10)*50;s.kk=null;g.sales+=tip;g.kkDone++;g.ev.push({e:'kk',i,tip});return true;
}
function act(g,a,i){
 if(g.over)return false;
 if(a==='broth'){
  const e=!g.fire[g.sel].pot&&!g.fire[g.sel].dirty?g.sel:g.fire.findIndex(b=>!b.pot&&!b.dirty);
  if(e<0)return say(g,g.fire.some(b=>b.dirty)?'넘친 화구부터 닦으세요':'화구가 꽉 찼어요');
  g.fire[e].pot={heat:0,left:HOT,c:blank(),age:0};g.sel=e;g.ev.push({e:'broth',i:e});return true}
 if(a==='rice'){
  if(g.tor<TOR){g.tor++;g.ev.push({e:'tor',n:g.tor})}
  if(g.tor>=TOR){const p=g.fire[g.sel].pot;if(p&&!p.c.rice){g.tor=0;return add(g,'rice')}else if(g.ev.at(-1)?.e!=='tor')return say(g,p?'밥은 이미 말았어요':'토렴 끝. 뚝배기를 고르세요')}
  return true}
 if(ITEMS[a])return add(g,a);
 if(a==='fire'){
  const b=g.fire[i];if(b.dirty){if(!b.wipe){b.wipe=.8;g.ev.push({e:'wipe',i})}return true}
  if(!b.on){b.on=true;g.sel=i;g.ev.push({e:'light',i});return true}
  if(g.held>=0&&g.held!==i)g.held=-1;
  if(g.sel===i&&b.pot&&b.pot.heat>=1)return act(g,'tong');
  g.sel=i;g.ev.push({e:'sel',i});return true}
 if(a==='tong'){
  if(g.held>=0){g.held=-1;g.ev.push({e:'down'});return true}
  const p=g.fire[g.sel].pot;if(!p)return say(g,'집을 뚝배기가 없어요');if(p.heat<1)return say(g,'아직 안 끓었어요');
  g.held=g.sel;g.ev.push({e:'tong',i:g.sel});return true}
 if(a==='seat'){
  const s=g.seats[i];if(!s||s.st==='out')return false;
  if(s.st==='eat')return s.kk?giveKk(g,i):false;
  if(g.held<0){return say(g,g.fire[g.sel].pot?.heat>=1?'맨손은 안 돼요. 집게부터':'끓는 뚝배기를 집게로 집으세요')}
  const h=g.held,p=g.fire[h].pot;
  if(!same(p.c,s.o)){s.left=Math.max(1.5,s.left-s.max*.12);g.wrong++;g.held=-1;breakCombo(g);g.ev.push({e:'wrong',i,m:diff(s.o,p.c)});return false}
  const hot=p.left,j=s.who==='judge'?2:1,sum=price(s.o)*j,tip=Math.ceil(hot)*100+Math.min(g.combo,10)*100;
  g.fire[h].pot=null;g.held=-1;s.st='eat';s.c=p.c;s.tm=g.closed?2:5.4+g.r()*1.6;const c=cfg(g);s.ask=!g.closed&&c.kk&&g.r()<c.kk?s.tm*.5:-1;
  g.sales+=sum+tip;g.bowls++;g.hot+=hot;g.combo++;g.top=Math.max(g.top,g.combo);if(!g.powT)g.pow=Math.min(1,g.pow+(hot>=7?.14:.09));
  const n=g.fire.findIndex(b=>b.pot);if(n>=0&&!g.fire[g.sel].pot)g.sel=n;
  g.ev.push({e:'serve',i,from:h,sum:sum+tip,hot,combo:g.combo,c:p.c});return true}
 if(a==='kk'){
  let k=-1;g.seats.forEach((s,n)=>{if(s&&s.kk&&(k<0||s.kk.left<g.seats[k].kk.left))k=n});
  if(k>=0)return giveKk(g,k);if(g.kkFill>0)return false;if(g.kk>=KK)return say(g,'깍두기를 찾는 손님이 없어요');
  g.kkFill=1.4;g.ev.push({e:'kkFill'});return true}
 if(a==='dump'){
  const b=g.fire[g.sel];if(!b.pot)return say(g,'버릴 뚝배기가 없어요');b.pot=null;if(g.held===g.sel)g.held=-1;g.ev.push({e:'dump',i:g.sel});return true}
 if(a==='pow'){if(g.pow<1)return say(g,'제때 나르면 할매 찬스가 차요');g.pow=0;g.powT=POW;g.ev.push({e:'pow'});return true}
 return false;
}
// 지금 할 만한 한 수. 첫 장사 안내와 검증용 봇이 함께 쓴다.
function plan(g){
 const w=g.seats.map((s,i)=>({s,i})).filter(x=>x.s&&(x.s.st==='wait'||x.s.st==='in')).sort((a,b)=>a.s.left-b.s.left),used={},m=[];
 for(const x of w){let b=-1,v=-1;g.fire.forEach((f,i)=>{if(!f.pot||used[i]||!fits(f.pot.c,x.s.o))return;const q=KEYS.reduce((a,k)=>a+f.pot.c[k],0)*10+f.pot.heat*2;if(q>v){v=q;b=i}});if(b>=0){used[b]=1;m.push({seat:x.i,pot:b,o:x.s.o})}else m.push({seat:x.i,pot:-1,o:x.s.o})}
 return{m,used};
}
function advise(g){
 if(g.held>=0){const c=g.fire[g.held].pot.c;let b=-1;g.seats.forEach((s,i)=>{if(s&&s.st==='wait'&&same(s.o,c)&&(b<0||s.left<g.seats[b].left))b=i});if(b>=0)return{a:'seat',i:b};if(!g.seats.some(s=>s&&s.st==='in'&&same(s.o,c)))return{a:'tong'};return null}
 if(g.seats.some(s=>s&&s.kk)&&g.kkFill<=0)return{a:'kk'};
 const{m,used}=plan(g),ready=m.filter(x=>x.pot>=0&&g.fire[x.pot].pot.heat>=1&&same(g.fire[x.pot].pot.c,x.o)&&g.seats[x.seat].st==='wait').sort((a,b)=>g.fire[a.pot].pot.left-g.fire[b.pot].pot.left)[0];
 if(ready)return g.sel===ready.pot?{a:'tong'}:{a:'fire',i:ready.pot};
 let i=g.fire.findIndex(b=>!b.on);if(i>=0)return{a:'fire',i};
 const work=m.filter(x=>x.pot>=0&&!same(g.fire[x.pot].pot.c,x.o));
 const cur=work.find(x=>x.pot===g.sel)||work[0];
 const lone=m.find(x=>x.pot<0);
 const empty=g.fire.some(b=>!b.pot&&!b.dirty);
 if(lone&&empty&&!(cur&&g.fire[cur.pot].pot.heat>=1))return{a:'broth'};
 if(cur){if(g.sel!==cur.pot)return{a:'fire',i:cur.pot};const c=g.fire[cur.pot].pot.c;for(const k of KEYS)if(c[k]<cur.o[k])return{a:k}}
 i=g.fire.findIndex(b=>b.dirty&&!b.wipe);if(i>=0)return{a:'fire',i};
 if(lone&&!empty){i=g.fire.findIndex((b,n)=>b.pot&&!used[n]);if(i>=0)return g.sel===i?{a:'dump'}:{a:'fire',i}}
 if(g.kk<=1&&g.kkFill<=0&&g.seats.some(s=>s&&s.ask>0))return{a:'kk'};
 return null;
}
return{create,step,act,advise,plan,order,price,title,same,fits,rng,HOT,TOR,KK,POW};
})();
if(typeof module!=='undefined')module.exports=Logic;
