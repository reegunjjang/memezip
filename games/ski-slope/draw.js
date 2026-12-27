"use strict";
const hill=document.querySelector('#hill'),g=hill.getContext('2d',{alpha:false});
let W,H,dpr,topY,foot,R,scale,back,theme=-1;
const ink='#112044',white='#fff',lemon='#ffdf16',red='#ff4a19',pi=Math.PI;
function resize(){
 W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,1.75);
 hill.width=W*dpr;hill.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0);
 topY=H*.277;foot=H*.795;R=Math.min(W*.488,H*.677);scale=Math.min(W/460,H/670,1.65);theme=-1;
}
function path(c,p){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])}
function line(c,s,w,...p){path(c,p);c.strokeStyle=s;c.lineWidth=w;c.stroke()}
function poly(c,s,...p){path(c,p);c.closePath();c.fillStyle=s;c.fill()}
function oval(c,s,x,y,w,h,a=0){c.fillStyle=s;c.beginPath();c.ellipse(x,y,w,h,a,0,pi*2);c.fill()}
function rect(c,s,x,y,w,h){c.fillStyle=s;c.fillRect(x,y,w,h)}
function grad(c,y,h,...colors){const a=c.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a}
function tree(c,x,y,s,night){
 c.save();c.translate(x,y);c.scale(s,s);
 rect(c,ink,-5,-32,10,34);
 for(let i=0;i<3;i++){
  let w=33-6*i,h=-9-i*26;
  poly(c,night?'#11254b':'#154685',-w,h,0,h-55,w,h,8,h-5,0,h+1,-12,h-4);
  poly(c,night?'#8abadf':'#c5e6ff',-w,h-8,0,h-58,w,h-8,9,h-16,11,h-10,-3,h-18,-12,h-10,-13,h-15);
  poly(c,night?'#d7f1ff':white,-w,h-8,0,h-58,5,h-48,-6,h-25,-13,h-25,-11,h-19);
 }
 c.restore();
}
function skyline(k){
 theme=k;back=document.createElement('canvas');back.width=hill.width;back.height=hill.height;
 const c=back.getContext('2d'),n=k===2,r=randomSeed(67),sunX=W*.71;
 c.scale(dpr,dpr);
 rect(c,grad(c,0,topY,...[['#118bf1','#9feaff','#fff9d7'],['#377ad6','#ff9f75','#ffe29d'],['#051434','#17377e','#6cbeef']][k]),0,0,W,H);
 if(n){
 for(let i=0;i<140;i++)oval(c,'#ffffffbc',r()*W,r()*topY,1,1);
 for(let j=0;j<95;j++){
  let x=W*j/95, a=topY*(.5+.12*Math.sin(j*.096));
  rect(c,grad(c,a-topY*.48,topY*.48,'#00ffe600','#00ffc529','#01ffcd66'),x,a-topY*.48,W/95+.4,topY*.48);
 }
 }else for(let j=0;j<10;j++){
  const x=r()*W,y=r()*topY*.74;
  poly(c,'#ffffff69',x-98,y,x-3,y-6,x+21,y-14,x+60,y-5,x+179,y);
 }
 const rad=topY*.115;
 oval(c,'#fff9cf44',sunX,topY*.44,rad*1.39,rad*1.39);
 oval(c,k===1?'#fff19b':white,sunX,topY*.44,rad,rad);
 for(let z=0;z<2;z++){
  for(let x=-100;x<W+topY;x+=topY*.51){
   const y=topY*(.42+.29*r()+.18*z),b=topY*1.14,w=topY*(.42+r()*.69);
   poly(c,n?'#354e96':z?'#3982c8':'#669fd3',x-w,b,x-w*.31,y+35,x,y,x+w*.43,y+44,x+w,b);
   poly(c,n?'#769cda':k?'#ffd7b3':white,x-w*.72,y+(b-y)*.69,x-w*.29,y+31,x,y,x+w*.25,y+24,x+w*.58,y+(b-y)*.65,x+w*.26,y+(b-y)*.43,x+w*.23,y+(b-y)*.55,x,y+21,x-w*.14,y+(b-y)*.64,x-w*.17,y+(b-y)*.43);
   poly(c,n?'#4d79bc':'#abd8f2',x,y+5,x+w*.27,y+24,x+w*.58,y+(b-y)*.65,x+w*.26,y+(b-y)*.43,x+w*.23,y+(b-y)*.55);
  }
 }
 for(let i=0;i<W+12;i+=7){
  const t=Math.abs(i/W-.5)*2;
  tree(c,i,topY+8,(.04+t*(.15+r()*.32))*H/740,n)
 }
 rect(c,grad(c,topY,H-topY,n?'#6d96c6':'#94c7f3',n?'#95b9e3':'#ecf9ff'),0,topY,W,H-topY);
}
function rider(x,y,s,m,other=false){
 const v=other?Math.sin(m.t*2)*.5:m.v*.6,h=other?0:m.height,a=other?0:m.air;
 const jacket=other?'#16c7ba':red,shade=other?'#036384':'#b62012';
 g.save();g.translate(x,y);g.scale(s,s);
 oval(g,'#16355a40',0,2,46-h*15,9);
 g.translate(0,-h*(m.turns?122:74));
 if(m.stun&&!other)g.rotate(Math.sin(m.t*38)*.19);
 if(!other&&a&&m.turns){
  let p=(m.duration-a)/m.duration;
  const rot=2*pi*(p+(m.turns===2?1-a/(m.duration-m.flipAt):0));
  g.scale(Math.cos(rot)*.93+.07,1);g.rotate(.23*h);
 }
 g.rotate(v*.19);
 if(other){
  for(let j of [-1,1]){
   line(g,ink,7,16*j,-21,20*j,9);line(g,lemon,4,16*j,-21,20*j,9);
   line(g,ink,3,28*j,-53,38*j,3);
  }
 }else{
  g.save();g.rotate(.12+v*.19-h*.42);
  line(g,ink,17,-41,-6,-35,-2,37,-2,43,-7);
  line(g,red,10,-41,-7,-35,-4,37,-4,43,-8);line(g,white,4,-7,-4,11,-4);
  g.restore();
 }
 for(let j of [-1,1]){
  line(g,ink,19,j*9,-38,j*20,-24,j*16,-10);
  line(g,'#344674',10,j*8,-37,j*18,-23,j*16,-16);
  line(g,ink,13,j*11,-10,j*22,-10);line(g,white,3,j*13,-12,j*21,-12);
 }
 g.translate(0,4*h+2*Math.sin(m.t*8));
 g.rotate(.19*v);
 for(let j of [-1,1]){
  const tip=-47+j*v*12-h*22,reach=(38+h*9)*j;
  line(g,ink,18,14*j,-63,27*j,-53,reach,tip);
  line(g,jacket,13,14*j,-63,27*j,-53,reach,tip);oval(g,ink,reach+3*j,tip,8,9);
 }
 line(g,ink,42,0,-61,0,-41);
 line(g,jacket,36,0,-61,0,-43);
 line(g,shade,6,-15,-38,2,-34,16,-38);
 poly(g,white,-9,-48,0,-60,10,-48,0,-52);
 oval(g,ink,0,-69,23,11);oval(g,jacket,0,-70,20,9);
 oval(g,ink,0,-86,23,23);oval(g,'#314275',0,-87,20,20);
 poly(g,white,-5,-106,2,-106,-4,-92,-11,-92);
 line(g,ink,10,-18,-85,1,-82,18,-85);
 line(g,'#5672ac',3,-17,-86,1,-84,17,-86);
 oval(g,'#192745',0,-74,16,6);
 if(v>.1||v<-.1)oval(g,lemon,Math.sign(v)*20,-85,3,7);
 g.restore()
}
function item(o,x,y,s,m){
 if(o.type==='skier'){rider(x,y,s*.9,m,true);return}
 g.save();g.translate(x,y);g.scale(s,s);
 const w=R/scale;
 oval(g,'#052a6c33',0,2,34,8);
 switch(o.type){
 case 'man':
  line(g,ink,5,-36,-62,0,-32,34,-60);
  for(const [v,r] of [[-26,28],[-63,21]]){
   oval(g,ink,0,v,r+2,r+2);oval(g,'#b6deff',0,v,r,r);oval(g,white,-3,v-3,r-4,r-4)
  }
  line(g,red,10,-16,-46,14,-46,21,-30);
  oval(g,ink,-8,-66,2.8,3);oval(g,ink,7,-66,2.8,3);oval(g,ink,0,-28,3,3);oval(g,ink,0,-16,3,3);
  poly(g,'#ff7917',0,-64,16,-59,0,-57);
  oval(g,ink,0,-82,21,14);oval(g,red,0,-83,19,11);line(g,ink,8,-20,-77,20,-77);oval(g,lemon,3,-96,6,6);break;
 case 'ice':{
  const q=.33*w;
  poly(g,'#0585ce',-q,7,-q*.7,-28,q*.72,-29,q,4,q*.5,17,-q*.74,17);
  poly(g,'#5eeaff',-q+5,4,-q*.67,-25,q*.68,-26,q-5,2,q*.45,13,-q*.71,14);
  for(let j=-1;j<=1;j++)line(g,white,4,j*q*.4-12,4,j*q*.4+9,-17);
  break}
 case 'bolt':
  g.translate(0,-36+Math.sin(m.t*5)*5);oval(g,'#ec7705',0,0,19,22);oval(g,lemon,0,-2,17,19);oval(g,'#ffac08',0,-2,13,15);
  poly(g,white,5,-15,-9,0,-1,0,-6,12,9,-5,2,-5);break;
 case 'wall':
  for(let j of [-1,1])rect(g,ink,j*.24*w-3,-45,7,45);
  rect(g,ink,-.31*w,-45,.62*w,34);rect(g,white,-.3*w,-42,.6*w,28);
  for(let i=-2;i<3;i++){let k=i*w*.11;poly(g,red,k-11,-15,k+1,-41,k+11,-41,k-1,-15)}break;
 case 'ramp':{
  const q=w*.29;
  poly(g,ink,-q,10,-q*.79,-44,q*.79,-44,q,10);
  poly(g,'#ffad00',-q+5,7,-q*.79+4,-41,q*.79-4,-41,q-5,7);
  for(let i=0;i<2;i++)line(g,ink,7,-q*.5,-22+19*i,0,-34+19*i,q*.5,-22+19*i);
  break}
 }
 g.restore()
}
function render(m){
 if(theme!==m.sky)skyline(m.sky);
 g.drawImage(back,0,0,W,H);g.lineCap=g.lineJoin='round';
 const n=theme===2,turn=Math.sin(m.d/80)*.18,wind=m.level*.004;
 function point(d){
  const f=1/(1+d/32),k=(f-.13)/.87;
  return {x:W*.5+R*((turn+Math.sin((d+m.d)/44)*(.21+wind))*(1-k)-m.x*.23*k),y:topY+(foot-topY)*k,r:R*f,f}
 }
 const snow=grad(g,topY,H-topY,n?'#96bbdf':'#d9f0ff',n?'#ccdff8':'#fff');
 let last=point(210);
 for(let z=205;z>=-10;z-=5){
  const p=point(z);
  poly(g,snow,last.x-last.r,last.y-1,last.x+last.r,last.y-1,p.x+p.r,p.y,p.x-p.r,p.y);
  for(let j of [-1,1]){
   const a=last.x+j*last.r,b=p.x+j*p.r;
   poly(g,n?'#6895ca':'#b6e3ff',a,last.y,b,p.y,b-j*.055*p.r,p.y,a-j*.055*last.r,last.y);
   line(g,n?'#497abb':'#64b4f6',Math.max(p.f*3,1),a,last.y,b,p.y);
   for(let i of [.31,.93])line(g,'#3a83cf21',p.f*1.8,last.x+j*i*last.r,last.y,p.x+j*i*p.r,p.y)
  }
  last=p
 }
 const list=[];
 for(let i=Math.floor((m.d-10)/9);i*9<m.d+208;i++)list.push({d:i*9,type:'side',i});
 for(let o of m.objects)if(!o.taken)list.push(o);
 if(m.info.length-m.d<210)list.push({d:m.info.length,type:'finish'});
 list.sort((a,b)=>b.d-a.d);
 function drawObj(o){
  const z=o.d-m.d;if(z<-10)return;
  const p=point(z),s=p.f*scale;
  if(o.type==='side'){
   const q=point(z+9);
   for(let j of [-1,1]){
    const x=p.x+j*p.r,end=q.x+j*q.r;
    if((o.i+j)%3!==0)tree(g,p.x+j*p.r*(1.28+.23*Math.sin(o.i*4+j)),p.y,s*(1.45+Math.cos(o.i*2)*.5),n);
    poly(g,'#ff471939',x,p.y-24*s,end,q.y-24*q.f*scale,end,q.y,x,p.y);
    line(g,red,3*s,x,p.y-23*s,end,q.y-23*q.f*scale);
    line(g,ink,6*s,x,p.y,x,p.y-35*s);line(g,o.i%2?red:white,4*s,x,p.y,x,p.y-35*s);
    if(o.i%4===0){
     line(g,ink,6*s,x,p.y,x,p.y-86*s);
     if(n){oval(g,'#fff1a536',x,p.y-89*s,26*s,26*s);oval(g,'#fff4be',x,p.y-89*s,10*s,10*s)}
     else poly(g,j===1?red:'#005ce6',x,p.y-87*s,x+j*s*36,p.y-77*s,x,p.y-65*s)
    }
   }
  }else if(o.type==='finish'){
   for(let j of [-1,1])line(g,ink,10*s,p.x+j*p.r,p.y,p.x+j*p.r,p.y-174*s);
   rect(g,ink,p.x-p.r,p.y-181*s,p.r*2,51*s);
   for(let j=0;j<30;j++)for(let k=0;k<2;k++)rect(g,(k+j)%2?white:ink,p.x-p.r+j*p.r/15,p.y-k*s*9,p.r/15+1,9*s);
   g.fillStyle=lemon;g.font='italic 1000 '+34*s+'px system-ui';g.textAlign='center';g.fillText('FINISH',p.x,p.y-144*s)
  }else item(o,p.x+skierX(o,m.t)*p.r,p.y,s,m)
 }
 for(const o of list)if(o.d>=m.d)drawObj(o);
 const player=point(0),x=player.x+m.x*R;
 if(m.boost||Math.abs(m.v)>.3)for(let j of [-1,1])line(g,m.boost?'#ffbd18ab':'#80c4ff5c',5*scale,x+20*j*scale,foot,x+(25*j-m.v*56)*scale,H);
 rider(x,foot,scale,m);
 for(const o of list)if(o.d<m.d)drawObj(o);
 if(!m.air)for(let i=0;i<36;i++){
  const t=(i/36+m.t*2.8)%1,j=i%2?1:-1;
  oval(g,i%3?white:'#9cdcff',x+(j*(18+t*(34+i%9*5))-m.v*t*35)*scale,foot+scale*(t*20-Math.sin(t*pi)*(i%7)*6),scale*(1-t)*6,scale*3)
 }
 if(m.boost||n)for(let i=0;i<68;i++){
  const t=(i*.745+m.t*(m.boost?1.7:.24))%1,s=(i%2?1:-1)*W*(.24+.5*t);
  line(g,'#ffffffa6',1+i%3,W/2+s,H*((i*.37+t*.38)%1),W/2+s*(m.boost?1.14:1.003),H*((i*.37+t*.38)%1)+3)
 }
 if(m.flash)rect(g,'rgba(255,50,15,'+m.flash+')',0,0,W,H);
}
resize();window.addEventListener('resize',resize);
