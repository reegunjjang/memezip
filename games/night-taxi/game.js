// Distances in metres, time in seconds. Simulation is independent of display rate.
const routes=[
 ['달빛역',1,'P1 $1 R -1 *0 $0'],
 ['도깨비 시장',0,'P0 -0 $1 R *2 -2 $1'],
 ['구름다리',2,'P2 *1 -1 R $0 -0 *2 R'],
 ['밤송이 공원',0,'P0 -0 *2 R -2 $0 -1 R *1'],
 ['오로라 극장',2,'P2 $1 R -12 *0 -0 $2 R -2 *1'],
 ['별사탕 부두',1,'P1 *2 -2 R $0 -01 *2 R -2 $1 R'],
 ['은하수 광장',0,'P0 -0 *1 R -12 $0 -0 *2 R -02 $1 R'],
 ['소원동 언덕',2,'P2 *0 R -02 $1 -1 *2 R -12 $0 -01 R *1'],
 ['새벽 우체국',0,'P0 -01 *2 R -2 $1 -12 R *0 -02 $1 R -1 *2'],
 ['해오름 전망대',2,'P2 *1 -01 R $2 -12 *0 R -02 $1 -01 R *2 -12 $0 R']
]
const laneName=['왼쪽','가운데','오른쪽']
const fmt=n=>Math.floor(n).toLocaleString('ko-KR')+'원'
class Ride {
 constructor(level,loop,notify,finish){
  this.loop=loop;this.done=0;this.cash=0;this.sick=0;this.faults=0;this.lane=this.x=1;this.notify=notify;this.finish=finish;this.ended=false;this.load(level)
 }
 load(level){
  this.level=level
  const [destination,_,pattern]=routes[level-1]
  this.destination=destination;this.boarded=false;this.boost=0
  this.top=20+level*.95+Math.min(4,this.done*.35);this.speed=this.loop&&this.done?this.top:0
  this.distance=0;this.braking=false;this.red=0;this.freeze=0;this.shake=0
  let mirror=this.loop&&Math.random()<.5
  let d=82
  this.events=pattern.split(' ').map((token,i)=>{
   let obj={kind:token[0],lanes:[...token.slice(1)].map(v=>mirror?2-Number(v):Number(v)),at:d}
   let next=pattern.split(' ')[i+1]
   d+=next?.startsWith('R')?100:Math.round(65-level*1.4)
   return obj
  })
  this.length=d;this.remaining=Math.ceil(d/this.top+this.events.filter(e=>e.kind==='R').length*(82/this.top+1.8)+9-level*.37)
  this.startCash=this.cash
 }
 move(delta){if(!this.ended)this.lane=Math.min(2,Math.max(0,this.lane+delta))}
 brake(on){
  if(on&&!this.braking&&this.speed>this.top*.72&&this.boarded){
   let until=this.next.at-this.distance
   if(!this.red||until<21){this.sick+=24;this.notify('급브레이크!  멀미 +24','bad')}
   else{this.sick+=4;this.notify('감속 중 · 초록불에 놓기','tap')}
  }
  this.braking=on
 }
 get next(){return this.events[0]||{kind:'F',at:this.length,lanes:[]}}
 end(ok,why){if(this.ended)return;this.ended=true;this.finish(ok,why)}
 step(dt){
  if(this.ended)return
  this.remaining-=dt
  this.shake=Math.max(0,this.shake-dt);this.boost=Math.max(0,this.boost-dt);this.freeze=Math.max(0,this.freeze-dt)
  if(this.sick>=100)return this.end(false,'손님이 멀미로 내렸어요')
  if(this.remaining<=0)return this.end(false,'도착 시간이 지났어요')
  this.sick=Math.max(0,this.sick-dt*(this.braking?.3:1.55))
  this.x+=Math.sign(this.lane-this.x)*Math.min(Math.abs(this.lane-this.x),dt*5.3)
  let e=this.next,gap=e.at-this.distance
  if(e.kind==='R'&&gap<=82&&!e.lit){e.lit=true;this.red=82/this.top+1.35;this.notify('신호 대기 · 브레이크를 꾹','warn')}
  let old=this.red
  this.red=Math.max(0,this.red-dt)
  if(old&&!this.red)this.notify('출발!  브레이크 놓기','good')
  if(this.freeze>0)this.speed=0
  else if(this.braking)this.speed=Math.max(0,this.speed-dt*38)
  else this.speed=Math.min(this.top,this.speed+dt*20)
  let advance=this.speed*dt
  if(this.braking&&this.red&&advance>=gap-.3){this.speed=0;advance=0}
  this.distance+=advance
  if(this.distance<e.at)return
  this.events.shift()
  let hit=e.lanes.some(i=>Math.abs(i-this.x)<.58)
  switch(e.kind){
   case 'P':
    if(!hit)return this.end(false,'손님이 택시를 놓쳤어요')
    this.boarded=true;this.cash+=3800;this.freeze=.4;this.speed=0;this.notify('탑승 완료!  기본요금 +3,800원','good');break
   case '$':case '*':
    if(hit){
     if(e.kind==='*')this.boost=7
     let gain=this.boost?2000:1000;this.cash+=gain
     this.notify(e.kind==='*'?'심야 할증!  7초간 요금 ×2':'+'+fmt(gain),'good')
    }break
   case '-':case 'R':
    if(e.kind==='R'?this.red>0:hit){
     this.sick+=e.kind==='R'?50:38;this.faults++;this.shake=.42;this.speed=0;this.freeze=.55;this.cash=Math.max(0,this.cash-1500)
     this.notify((e.kind==='R'?'신호 위반':'접촉 사고')+'  −1,500원','bad')
    }
    this.red=0;break
   case 'F':
    this.cash+=Math.round(this.length*5/100)*100*(this.boost?2:1)+Math.ceil(this.remaining)*100
    this.done++
    if(!this.loop)return this.end(true,'')
    this.notify(this.done+'명 도착!  다음 손님을 찾아요','good')
    this.sick=Math.max(0,this.sick-15)
    this.load(Math.min(10,1+this.done));break
  }
 }
}
function drawDrive(ctx,sky,g){
 const {b,l,p,oval,glow,star}=Art
 const w=sky.width,h=sky.height,mid=Math.floor(w/2),Y=Math.floor(h*.405),base=Math.floor(h*.804),lane=Math.min(w*.266,h*.29),size=Math.min(lane/74,h/387)
 Art.use(ctx)
 ctx.drawImage(sky,0,0)
 // Road projection and guardrails
 const projection=d=>1/(1+Math.max(-20,d)/41)
 const yy=z=>Math.round(Y+(base-Y)*z)
 const xx=(z,i)=>Math.round(mid+lane*z*i)

 function strip(a,bx,start,end,color){let z=projection(start),v=projection(end);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(xx(v,a),yy(v));ctx.lineTo(xx(v,bx),yy(v));ctx.lineTo(xx(z,bx),yy(z));ctx.lineTo(xx(z,a),yy(z));ctx.fill()}
 strip(-1.63,1.63,-20,4000,'#252d47')
 for(let side of [-1,1]){
  strip(side*1.46,side*1.50,-20,4000,'#ffb751')
  strip(side*1.58,side*1.64,-20,4000,'#9bcaff')
  strip(side*1.65,side*1.94,-20,4000,'#182849')
  strip(side*1.94,side*2.04,-20,4000,'#071332')
  strip(side*2.04,side*2.07,-20,4000,'#5fbaf1')
  strip(side*2.07,side*2.21,-20,4000,'#102149')
  strip(side*2.20,side*2.26,-20,4000,'#6496ec')
  for(let i=22;i>=-1;i--){
   let d=i*15-g.distance%15
   strip(side*.486,side*.517,d,d+7,'#bfd8ef')
   strip(side*1.58,side*1.64,d,d+8,'#f14368')
  }
  for(let i=12;i>=0;i--){
   let d=i*32-g.distance%32,z=projection(d),x=xx(z,1.84*side),y=yy(z),H=Math.round(lane*z*1.3),X=x-side*Math.round(H*.36)
   b(x,y-H,Math.max(1,z*3),H,'#0a1024');l(x,y-H,X,y-H-Math.round(H*.12),'#16213b',Math.ceil(z*2))
   glow(X,y-H*1.12,15*z,'#ffca5ea6');b(X-6*z,y-H*1.12,Math.max(2,12*z),Math.max(1,z*3),'#ffe9aa')
  }
 }
 function label(x,y,str,color,font){ctx.fillStyle=color;ctx.font='900 '+font+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(str,x,y)}
 const distance=g.length-g.distance
 if(distance<165){
  let z=projection(distance),y=yy(z)
  for(let i=0;i<18;i++)for(let j=0;j<2;j++)b(xx(z,-1.5+i/6),y+j*5*z,Math.ceil(lane*z/6),Math.ceil(5*z),(i+j)%2?'#101324':'#fff')
  label(mid,y-16*z,'도착','#fff',Math.round(17*z))
 }
 for(let e of g.events.slice(0,4).reverse()){
  let d=e.at-g.distance
  if(d>163)continue
  let z=projection(d),y=yy(z),s=z*size
  if(e.kind==='R'){
   let col=!e.lit?'#ffaa22':g.red?'#ff4155':'#52ffb5'
   b(xx(z,-1.48),y,2.96*z*lane,3*z,col)
   for(let j=0;j<11;j++)b(xx(z,-1.41+j*.26),y-6*z,.16*z*lane,4*z,'#f5fffc')
   if(e!==g.next)continue
   let post=Math.min(w*.41,Math.max(60,lane*z*1.55)),top=Math.round(y-Math.max(29,76*s))
   b(mid-post,top,post*2,3,'#0b1120')
   for(let side of [-1,1])b(mid+side*post,top,3,y-top,'#0b1120')
   b(mid-27,top-9,54,19,'#0b1120')
   for(let i=-1;i<=1;i++)oval(mid+i*16,top,6,6,i===(g.red?-1:e.lit?1:0)?col:'#273450')
   glow(mid+(g.red?-16:e.lit?16:0),top,15,col+'88')
  }
  for(let v of e.lanes){
   let x=xx(z,v-1)
   if(e.kind==='-'){Art.rear(ctx,x,y,s,['#d7556a','#bdcedf','#668df4'][v]);continue}
   if(e.kind==='P'){
    let k=Math.max(.65,s);ctx.save();ctx.translate(x,y);ctx.scale(k,k)
    oval(0,-2,17,4,'#49ffcd');b(-7,-12,5,10,'#09193f');b(2,-12,5,10,'#09193f')
    b(-8,-22,16,13,'#48dcbb');b(8,-23,5,6,'#48dcbb');b(11,-31,4,9,'#ffe5aa')
    Art.cat(-1,-28);p('#ffdd30',-9,-48,10,-48,0,-39);ctx.restore()
   }else{
    let bonus=e.kind==='*',r=Math.max(4,Math.round((bonus?15:11)*s)),col=bonus?'#6dfff5':'#ffdc38'
    oval(x,y,r,2,'#0e1635');glow(x,y-r,r*2,col+'66');oval(x,y-r-3,r,r,'#11182c');oval(x,y-r-4,r-1,r-1,col)
    label(x,y-r-4,bonus?'×2':'₩','#192038',Math.max(7,r))
    if(r>=7)star(x+r,y-2*r,'#fff',2)
   }
  }
 }
 let x=xx(1,g.x-1)+(g.shake?Math.sin(g.shake*64)*3:0)
 if(g.boost){glow(x,base,40*size,'#4bebff99');for(let i=0;i<8;i++)b(x+(i-4)*6*size,base+g.distance*2%16+i%3,1,5, '#66ffff')}
 Art.rear(ctx,x,base,size,undefined,g.braking)
}
