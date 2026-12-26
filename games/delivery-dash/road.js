'use strict';
function resize(){
 W=Math.round(view.clientWidth||innerWidth);H=Math.round(view.clientHeight||innerHeight);D=Math.min(devicePixelRatio,2,2200/Math.max(W,H));view.width=Math.round(W*D);view.height=Math.round(H*D);c.setTransform(D,0,0,D,0,0);init()
 cover=art(W,H,()=>poster(W,H),D);c.drawImage(cover,0,0,W,H)
}
resize()
if(typeof ResizeObserver!=='undefined'){new ResizeObserver(()=>{const nw=Math.round(view.clientWidth||innerWidth),nh=Math.round(view.clientHeight||innerHeight);if(nw&&nh&&(nw!==W||nh!==H)){resize();if(typeof run!=='undefined'&&run){scene();drawRace()}}}).observe(view)}
function rider(){
 oval(0,-14,11,20,ink);line(0,-11,0,1,'#4e5c71',4)
 path('M-26 -51 H26 L20 -15 H-20Z',gold,ink)
 rect(-24,-37,48,18,red,7,ink);rect(-13,-32,26,7,milk,3,ink,2)
 for(let sign of [-1,1]){
  place(0,0);c.scale(sign,1)
  path('M16 -86 L44 -77 L39 -43 L18 -35Z','#19c9bb',ink)
  oval(40,-76,7,9,gold,ink,3);oval(30,-32,7,10,ink);line(29,-25,35,-25,milk,5)
  line(41,-78,47,-96,ink,4);oval(47,-96,8,6,'#c9f9ff',ink,3)
  path('M16 -124 L36 -145 Q41 -145 38 -113Z','#ffb444',ink,4);pop()
 }
 rect(-39,-86,78,54,red,8,ink,5);rect(-40,-86,80,10,'#ff6450',4,ink)
 line(-29,-68,-29,-41,gold,4);line(29,-68,29,-41,gold,4);bowl(0,-54,.49)
 oval(0,-104,42,36,red,ink,5)
 path('M-9 -138 H9 L12 -76 H-12Z',milk)
 path('M-34 -87 Q0 -79 34 -87 L27 -75 Q0 -66 -27 -75Z','#45516d',ink)
 path('M-29 -114 Q-26 -123 -18 -125',null,milk,6)
 rect(-12,-109,24,13,gold,5,ink,3)
}
function cab(i){
 let paint=[gold,'#ff644b','#5f9cff'][i]
 path('M-52 -40 L-39 -74 Q-36 -82 -24 -82 H24 Q36 -82 39 -74 L52 -40Z',paint,ink,5)
 rect(-19,-93,38,13,milk,4,ink);label('택시',0,-87,11,ink)
 path('M-42 -47 L-32 -74 H32 L42 -47Z','#255170',ink)
 path('M-24 -71 H-6 L-22 -49 H-37Z M5 -71 H14 L-2 -49 H-10Z','#66b9e7')
 for(let j of [-1,1]){rect(j*39-11,-25,22,27,ink,5);oval(j*55,-50,9,6,paint,ink)}
 rect(-55,-47,110,39,paint,9,ink,5);rect(-50,-18,100,9,'#42526a',3,ink)
 rect(-16,-32,32,17,milk,2,ink);label('8282',0,-24,11,ink)
 for(let j of [-1,1])rect(j*37-12,-39,24,13,red,5,ink)
}
function trafficCone(){
 rect(-34,-11,68,12,'#df4c26',4,ink,4);path('M-25 -11 L-8 -70 Q0 -77 8 -70 L25 -11Z','#ff552d',ink,5)
 path('M-10 -53 H10 L14 -40 H-14Z M-17 -30 H17 L20 -19 H-20Z',milk)
}
function coin(){
 oval(0,0,26,26,gold,ink,4);oval(0,0,20,20,'#ff9427','#fff38a',3)
 path('M0 -16 Q18 -2 10 9 Q3 17 -9 10 Q-16 4 -10 -7 L-5 -2Z',milk)
}
const spr=(fn)=>art(160,160,()=>{place(80,154);fn();pop()},1.75)
const bike=spr(rider),cars=[0,1,2].map(i=>spr(()=>cab(i))),cone=spr(trafficCone),bonus=art(60,60,()=>{place(30,30);coin();pop()},2)
let sky,stores,hy,lane,foot
function scene(){
 hy=H*(H<480?.29:W<H?.265:.255);foot=H*(W<H?.795:.825)
 lane=Math.min(W*.298,H*.272)
 sky=art(W,hy+2,()=>city(W,hy,run.theme),D)
 stores=shops.map((_,i)=>art(200,330,()=>{place(100,320);shop(i,run.theme===2,run.theme===4);pop()},1.25))
}
function drawRace(){
 const g=run,wet=g.theme===3,ice=g.theme===4,night=g.theme===2;
 const range=g.baseSpeed*3.6;
 const k=d=>1-d/range, Y=q=>hy+(foot-hy)*q*(.56+.44*q), L=q=>lane*(.12+.88*q);
 const bend=q=>W/2+lane*(1-q)*Math.sin(g.m/49)*(.28+Math.min(g.level,10)*.045);
 c.save();
 if(g.shake>0&&!reduce.matches){
  const amp=g.shake*18;
  c.translate((Math.random()-.5)*amp,(Math.random()-.5)*amp);
 }
 function strip(q,u,from,to,f){
  if(u<0||q>1.85)return;
  c.beginPath();c.moveTo(bend(q)+L(q)*from,Y(q));c.lineTo(bend(q)+L(q)*to,Y(q));c.lineTo(bend(u)+L(u)*to,Y(u));c.lineTo(bend(u)+L(u)*from,Y(u));c.closePath();fill(f)
 }
 c.drawImage(sky,0,0,W,hy+2);rect(0,hy,W,H-hy+4,ice?'#eef8ff':night?'#67728a':'#c1bbad')
 strip(0,1.8,-1.59,1.59,ice?'#8aa4b9':night?'#263450':wet?'#3c5572':'#566079')
 for(let side of [-1,1]){
  strip(0,1.8,side*1.48,side*1.53,gold);strip(0,1.8,side*1.57,side*1.65,ink)
 }
 for(let i=0;i<22;i++){
  let q=(i+(g.m/6)%1)*6/range;if(q>1.58)break;
  for(let j of [-1,1]){
   strip(q,q+3.2/range,j*.5-.018,j*.5+.018,'#fff8de')
   strip(q,q+3/range,j*1.57,j*1.65,milk)
   if(ice||wet)strip(q,q+.025,j*.83,j*1.33,ice?'#ffffff48':'#ccefff42')
  }
 }
 for(let i=0;i<12;i++){
  let q=(i+(g.m/12)%1)*12/range;if(q>1.47)break
  let n=1000+Math.floor(g.m/12)-i,l=L(q)
  for(let side of [-1,1]){
   let x=bend(q)+side*l*2.35,y=Y(q)
   if(x<-l||x>W+l)continue
   c.drawImage(stores[(n+side+200)%8],x-l*.765,y-l*2.42,l*1.53,l*2.52)
   if(n%3===0){
    let pole=bend(q)+side*l*1.73
    line(pole,y,pole,y-l*1.66,ink,Math.max(1.5,l*.057));line(pole,y-l*1.66,pole-side*l*.32,y-l*1.66,ink,Math.max(1.5,l*.07))
    oval(pole-side*l*.29,y-l*1.61,l*.11,l*.05,night?'#ffe96a':'#fff398',ink,Math.max(1,l*.02))
   }
  }
 }
 // Finish / checkpoint banner
 const goalAt=g.infinite?g.nextGoal:g.length;
 if(goalAt-g.m<range&&goalAt-g.m>-range*.25){
  let q=k(goalAt-g.m);
  for(let i=0;i<16;i++)for(let j=0;j<3;j++)strip(q+j*.021,q+(j+1)*.021,i*3/16-1.5,(i+1)*3/16-1.5,(j+i)%2?ink:milk)
  const l=L(q),x=bend(q),y=Y(q);
  for(let side of [-1,1])line(x+side*l*1.48,y,x+side*l*1.48,y-l*1.35,ink,Math.max(2,l*.07));
  rect(x-l*1.48,y-l*1.38,l*2.96,l*.46,g.infinite?gold:red,8,ink,Math.max(2,l*.04));
  label(g.infinite?(g.deliveries+1)+'호 배달 체크!':'배달 도착!',x,y-l*1.15,Math.max(12,l*.28),g.infinite?ink:milk,g.infinite?milk:ink,Math.max(1.5,l*.045))
 }
 for(let i=g.events.length-1;i>=0;i--){
  const e=g.events[i],d=e.at-g.m;if(d>range||d<-range*.32)continue
  let q=k(d),y=Y(q),l=L(q),x=bend(q),s=l/150
  if(e.kind==='signal'){
   const phase=e.phase!==undefined?e.phase:(e.done?2:0);
   if(phase===0&&d>0){
    const pulse=.18+.12*Math.sin(g.sec*12);
    strip(q+.025,Math.min(1.5,q+.22),-1.46,1.46,'rgba(255,67,50,'+pulse+')')
   }
   strip(q,q+.026,-1.48,1.48,milk)
   for(let j=0;j<12;j++)strip(q-.14,q-.038,j*.245-1.45,j*.245-1.31,'#fff9')
   for(let j of [-1,1]){
    let xx=x+l*1.41*j;line(xx,y,xx,y-l*1.46,ink,Math.max(2,8*s));line(xx,y-l*1.46,xx-j*l*.32,y-l*1.46,ink,Math.max(2,8*s))
    light(xx-j*l*.32,y-l*1.46,s*.62,phase)
   }
  }else if(e.kind==='bump'){
   strip(q-.033,q+.052,-1.49,1.49,ink)
   strip(q-.045,q+.03,-1.49,1.49,gold)
   for(let j=0;j<12;j++)strip(q-.045,q+.03,-1.49+j*.25,-1.37+j*.25,ink)
   for(let j=-1;j<=1;j++){place(x+j*l,y,s);path('M-24 -14 L0 -31 L24 -14 L0 -21Z',milk,ink,3);pop()}
  }else if(e.kind==='puddle'){
   for(let j of e.lanes){
    let xx=x+l*j;
    oval(xx,y,l*.42,l*.12,ice?'rgba(210,245,255,.72)':'rgba(95,195,255,.55)',ice?'#ffffffaa':'#b8ecff88',Math.max(1,2.5*s))
    oval(xx-l*.1,y-l*.02,l*.14,l*.035,'rgba(255,255,255,.55)')
   }
  }else if(!e.done){
   for(let j of e.lanes){
    let xx=x+l*j
    oval(xx,y,l*.39,l*.063,'#101d3455')
    if(e.kind==='coin'){
     const bob=Math.sin(g.sec*8+i)*l*.06;
     c.drawImage(bonus,xx-l*.2,y-l*.54+bob,l*.4,l*.4)
    }else c.drawImage(e.kind==='cone'?cone:cars[(i+g.level)%3],xx-80*s,y-154*s,160*s,160*s)
   }
  }
 }
 // Rider
 const xx=bend(1)+g.x*lane,jump=jumpHeight(g),size=lane*.94;
 oval(xx,foot,lane*(.36-jump*.08),lane*.066,'#101d34aa')
 if(!g.wait&&g.curSpeed>4&&!reduce.matches){
  for(let side of [-1,1])for(let j=0;j<5;j++){
   let t=(g.sec*2.4+j*.19)%1;
   oval(xx+side*lane*(.13+t*.29),foot+lane*(.14*t-.065),lane*(.05+.08*t),lane*(.04+.05*t),wet||ice?'#cdeeff70':'#f9ffff5c')
  }
 }
 const tilt=Math.max(-.32,Math.min(.32,(g.target-g.x)*.2+g.vx*.06));
 const bounce=(reduce.matches||g.wait)?0:Math.sin(g.sec*24)*1.5*(g.curSpeed/Math.max(1,g.baseSpeed));
 place(xx,foot-lane*jump*.78+bounce,1,tilt)
 if(g.stun>0)c.globalAlpha=.55+.4*Math.sin(g.sec*32)
 c.drawImage(bike,-size/2,-size*.961,size,size);
 // Brake glow
 if(g.braking||g.wait){
  oval(0,-size*.22,size*.2,size*.07,'rgba(255,40,30,.72)')
 }
 // Hot steam puffs from delivery box
 if(g.heat>68&&!reduce.matches){
  c.globalAlpha=.55;
  for(let k=0;k<2;k++){
   const st=(g.sec*1.4+k*.5)%1;
   oval((k?1:-1)*size*.08,-size*.64-st*size*.24,size*(.05+st*.04),size*(.03+st*.03),'#ffffffcc')
  }
 }
 // Soup splash droplets on hit
 if(g.splash>0){
  c.globalAlpha=Math.min(1,g.splash*2.2);
  for(let k=0;k<6;k++){
   const ang=(k/6)*Math.PI*2+g.sec*4,dist=(1-g.splash*1.8)*size*.42;
   oval(Math.cos(ang)*dist,-size*.48+Math.sin(ang)*dist*.6,size*.055,size*.045,'#ff3b22',ink,1.5)
  }
 }
 pop()
 // Weather overlay
 if(wet||ice){
  for(let j=0;j<(reduce.matches?30:112);j++){
   let t=reduce.matches?0:g.sec,yy=(j*83.7+t*H*(wet?1.35:.25))%H,rx=(W+(j*117.2-t*(wet?145:55))%W)%W
   if(wet)line(rx,yy,rx-7,yy+24,'#d9fbff78',1.8);else oval(rx,yy,2+j%3,2+j%3,'#ffffffcc')
  }
 }
 // Speed streaks on high speed
 if(!g.wait&&g.curSpeed>g.baseSpeed*.88&&!reduce.matches){
  c.globalAlpha=.22;
  for(let j=0;j<6;j++){
   const side=j%2?1:-1,sy=hy+((j*97+g.sec*420)%(H-hy));
   line(side>0?W:0,sy,side>0?W-36:36,sy-12,milk,2.5)
  }
  c.globalAlpha=1;
 }
 // Floating feedback pops
 if(g.pops&&g.pops.length){
  for(const p of g.pops){
   const a=Math.min(1,p.life*2.2),lift=(1-p.life/p.max)*54;
   c.save();c.globalAlpha=a;
   label(p.text,xx+p.ox,foot-size*1.05-lift,Math.max(16,Math.min(24,W*.036)),p.color,ink,4);
   c.restore();
  }
 }
 c.restore();
}
window.addEventListener('resize',()=>{resize();if(typeof run!=='undefined'&&run){scene();drawRace()}})
