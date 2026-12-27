// 모든 그림은 캔버스에 직접 그린다. 굵은 먹선에 단색 면, 빛은 한 방향(왼쪽 위).
const Art=(()=>{
const INK='#2a1611',C={cream:'#f7e8cb',red:'#cc2f1f',jade:'#7db89b',jadeD:'#5c9a7e',yel:'#ffc93c',steel:'#c5ccca',steelD:'#98a3a1',steelL:'#e4e8e4',pot:'#3b2f2b',potL:'#6e5b50',potD:'#231a17'};
const PC=new Map(),pa=d=>{let p=PC.get(d);if(!p)PC.set(d,p=new Path2D(d));return p};
const fs=(c,p,f,w=3,s=INK)=>{if(f){c.fillStyle=f;p?c.fill(p):c.fill()}if(w){c.lineWidth=w;c.strokeStyle=s;p?c.stroke(p):c.stroke()}};
const d=(c,s,f,w,st)=>fs(c,pa(s),f,w,st);
const el=(c,x,y,rx,ry,f,w,rot=0,s)=>{c.beginPath();c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,6.2832);fs(c,null,f,w,s)};
const rr=(c,x,y,w,h,r,f,lw,s)=>{c.beginPath();c.roundRect(x,y,w,h,r);fs(c,null,f,lw,s)};
const at=(c,x,y,s,fn,rot=0,sy)=>{c.save();c.translate(x,y);if(rot)c.rotate(rot);c.scale(s,sy??s);c.lineJoin=c.lineCap='round';fn(c);c.restore()};
const mix=(a,b,t)=>{const h=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),p=h(a),q=h(b);return`rgb(${p.map((v,i)=>v+(q[i]-v)*t|0)})`};
// 재료 조각
const slice=(c,x,y,s,r=0)=>at(c,x,y,s,c=>{d(c,'M-12 3C-13-6-4-9 3-8S13-4 12 3 4 9-3 8-11 8-12 3Z','#c98468',2.2);d(c,'M-9.5 1C-9-5-3-6.5 3-6S10-3 10 0C5-3-4-3-9.5 1Z','#fbe9d6',0);d(c,'M-6 4C-2 2 3 2 7 4','',1.6,'#f3cdb4')},r);
const disc=(c,x,y,s,r=0)=>at(c,x,y,s,c=>{el(c,0,1.8,10,8,'#3a1d1b',2.2);el(c,0,0,10,8,'#6b3230',2.2);for(const[a,b]of[[-4,-2],[1,-4],[5,0],[-1,2],[-5,2],[3,4]])el(c,a,b,1.5,1,'#ecd2bd',0,a)},r);
const ring=(c,x,y,s,r=0)=>at(c,x,y,s,c=>{el(c,0,0,5.6,4.2,'#4f9a3a',1.7);el(c,0,0,2.6,1.7,'#e4f2bb',1)},r);
const shrimp=(c,x,y,s,r=0)=>at(c,x,y,s,c=>{d(c,'M-6 2C-6-5 3-7 6-2','',5.4);d(c,'M-6 2C-6-5 3-7 6-2','',2.8,'#ff9f94');el(c,5.6,-2.4,.9,.9,INK,0)},r);
const blob=(c,x,y,s)=>at(c,x,y,s,c=>{d(c,'M-11 2C-12-5-5-9 1-8S12-5 11 2 5 8-1 8-10 7-11 2Z','#c5260f',2.2);d(c,'M-6-2C-4-5 0-6 3-5','',2,'#ff8a5c');el(c,4,2,1.1,.8,'#ffc46b',0);el(c,-3,3,1,.8,'#ffc46b',0)});
const cube=(c,x,y,s,r=0)=>at(c,x,y,s,c=>{d(c,'M-7-3L0-7 7-3 7 4 0 8-7 4Z','#e2492c',2.1);d(c,'M-7-3L0-7 7-3 0 1Z','#ff9268',1.4);d(c,'M0 1V8','',1.4)},r);
const grain=(c,n,rx,ry,seed)=>{for(let i=0;i<n;i++){const a=i*2.4+seed,q=Math.sqrt((i+.5)/n);el(c,Math.cos(a)*rx*q,Math.sin(a)*ry*q,2.3,1.3,'#d9c7a3',0,a)}};
const icon=(c,k,x,y,s)=>at(c,x,y,s/26,c=>{
 if(k==='rice'){d(c,'M-10 1C-10-7-4-10 0-10S10-7 10 1Z','#fffdf4',2.2);for(const[a,b]of[[-5,-3],[0,-6],[4,-3],[-1,-2]])el(c,a,b,1.6,.9,'#d8c49c',0,a);d(c,'M-12 1H12C11 8 7 11 0 11S-11 8-12 1Z','#a9b5b3',2.2);d(c,'M-8 5C-6 7-4 8-2 8','',1.6,'#eef3f0')}
 if(k==='apart'){at(c,-5,0,.62,c=>{d(c,'M-10 1C-10-7-4-10 0-10S10-7 10 1Z','#fffdf4',3);d(c,'M-12 1H12C11 8 7 11 0 11S-11 8-12 1Z','#a9b5b3',3)});at(c,7,2,.5,c=>{d(c,'M-12-4H12C12 8 7 11 0 11S-12 8-12-4Z',C.pot,3.4);el(c,0,-4,12,5,'#f2dfba',3)})}
 if(k==='meat'){slice(c,0,0,1)}if(k==='sun'){disc(c,0,0,1.1)}
 if(k==='pa'){ring(c,-4,3,1.25,.3);ring(c,5,-3,1.25,-.4)}if(k==='dada')blob(c,0,0,1);if(k==='jeot'){shrimp(c,-2,-3,1.05,-.2);shrimp(c,3,5,1,.5)}
 if(k==='kk'){cube(c,-5,3,1);cube(c,5,2,1);cube(c,0,-4,1)}
});
// 뚝배기. 원점은 아가리 가운데, 반지름 50
function pot(c,x,y,s,o={}){
 const t=o.t||0,ct=o.c||{},boil=o.boil||0,rot=o.rot||0;
 at(c,x,y,s,c=>{
  if(o.shadow!==false)el(c,0,58,40,9,'#2a161133',0);
  d(c,'M-49 4C-66 0-66 20-46 19ZM49 4C66 0 66 20 46 19Z',C.pot,3.4);
  d(c,'M-50 0C-50 34-37 54-25 60 -12 65 12 65 25 60 37 54 50 34 50 0Z',C.pot,3.6);
  d(c,'M-31 51C-12 60 12 60 31 51L25 60C12 65-12 65-25 60Z','#8a6f5e',0);
  d(c,'M-42 28C-38 40-33 46-29 50','',4.5,C.potL);d(c,'M41 22C38 36 33 44 27 51','',7,'#0003');
  d(c,'M-50 0C-50 34-37 54-25 60 -12 65 12 65 25 60 37 54 50 34 50 0Z','',3.6);
  el(c,0,0,50,30,'#584840',3.4);el(c,0,1,43,25,C.potD,2.6);
  if(o.empty)return;
  c.save();c.beginPath();c.ellipse(0,1.5,42,24,0,0,7);c.clip();
  const red=ct.dada?Math.min(1,.25+boil*.75):0,b=mix('#f6e6c4','#e2673a',red),hi=mix('#fff8e6','#f39a62',red);
  el(c,0,4,43,24,b,0);
  for(let i=0;i<5;i++){const a=i*1.3+t*.35;el(c,Math.cos(a)*24,3+Math.sin(a)*13,9,3,hi,0,a*.2)}
  const wob=(i,m=1)=>boil?Math.sin(t*9+i*1.9)*1.3*m*boil:0;
  if(ct.rice)at(c,-17,-5+wob(1,.6),1,c=>{d(c,'M-19 5C-19-6-9-12 1-12S19-6 19 4C12 11-13 11-19 5Z','#fffdf5',2);c.translate(0,-2);grain(c,14,14,7,1)});
  if(ct.meat){slice(c,15,-9+wob(2),1.12,.2);slice(c,25,0+wob(3),1.12,-.3);slice(c,11,1+wob(4),1.12,.1)}
  if(ct.meat>1){slice(c,22,9+wob(5),1.12,.3);slice(c,5,-12+wob(6),1.05,-.2);slice(c,4,8+wob(7),1.1,-.15)}
  if(ct.sun){disc(c,-20,11+wob(8),.98);disc(c,-5,14+wob(9),.98,.4)}
  if(ct.sun>1){disc(c,-31,5+wob(10),.92,.2);disc(c,9,17+wob(11),.95,-.3)}
  if(boil)for(let i=0;i<12;i++){const u=(t*1.5+i*.37)%1,a=i*2.51+Math.floor(t*1.5+i*.37)*1.7,R=.35+(i%4)*.2,q=(2+5.5*u)*boil;el(c,Math.cos(a)*40*R,3+Math.sin(a)*21*R,q,q*.72,u>.86?'':hi,u>.86?1.2:1.7,0,mix('#b8935a','#8e2c12',red))}
  if(ct.dada)blob(c,-2,-4+wob(12),boil>.5?.72:.95);
  if(ct.pa)for(const[a,q,z]of[[-9,-13,.2],[4,-1,.9],[-10,5,1.3],[14,6,.4],[27,-8,.7],[-27,0,.5],[0,9,2]])ring(c,a,q+wob(a),.92,z);
  if(ct.jeot)for(const[a,q,z]of[[8,-7,.2],[-13,1,1.4],[19,2,-.5],[-3,17,.3]])shrimp(c,a,q+wob(a+3),.85,z);
  c.restore();
  if(boil>=1&&o.foam){for(let i=0;i<9;i++){const a=.35+i*.3,q=4+o.foam*6+Math.sin(t*11+i)*1.4;el(c,Math.cos(a)*44,3+Math.sin(a)*25,q,q*.8,hi,2)}for(const[a,l]of[[-26,16],[8,24],[30,14]])d(c,`M${a} 26C${a} ${30+l*o.foam|0} ${a-1} ${32+l*o.foam|0} ${a} ${30+l*o.foam|0}`,'',6*o.foam,hi)}
  el(c,0,1,43,25,'',2.6);d(c,'M-46-7C-42-17-30-24-16-27','',3,'#a08a7b');
 },rot);
}
// 집게: 원점은 집는 자리(뚝배기 가장자리)
const tongs=(c,x,y,s,r=0)=>at(c,x,y,s,c=>{
 d(c,'M-2-3C20-14 52-22 92-26','',11);d(c,'M-2-3C20-14 52-22 92-26','',5.4,C.steelL);
 d(c,'M-2 9C22 6 56-4 92-20','',11);d(c,'M-2 9C22 6 56-4 92-20','',5.4,C.steel);
 rr(c,-10,-10,16,10,3,C.steelL,3);rr(c,-10,5,16,10,3,C.steel,3);
 d(c,'M62-24C80-32 100-32 108-27S100-9 84-10 70-14 62-14Z',C.red,3.6);d(c,'M76-24C86-27 94-28 101-26','',3,'#ff8c72')
},r);
// 불꽃과 화구
const burner=(c,x,y,s,hot)=>at(c,x,y,s,c=>{el(c,0,66,60,25,'#3a3431',3.4);el(c,0,63,60,25,'#6a615c',3.4);el(c,0,63,42,16,'#2b2522',2.4);for(const a of[.5,1.57,2.64,3.67,4.71,5.76]){c.beginPath();c.moveTo(Math.cos(a)*24,62+Math.sin(a)*9);c.lineTo(Math.cos(a)*58,62+Math.sin(a)*23);fs(c,null,'',7);c.beginPath();c.moveTo(Math.cos(a)*24,61+Math.sin(a)*9);c.lineTo(Math.cos(a)*57,61+Math.sin(a)*22);fs(c,null,'',3.2,'#a39890')}});
const flame=(c,x,y,s,t,k=1,big=0)=>at(c,x,y,s,c=>{for(let i=0;i<8;i++){const a=i/7*Math.PI,px=-Math.cos(a)*47,py=60+Math.sin(a)*19,h=(19+Math.sin(t*17+i*2.3)*4+big*10)*k,w=7.5;
 d2(c,px,py,w,h,'#2f7fd0');d2(c,px,py,w*.62,h*.66,big?'#ffb02e':'#8fd6ff')}});
const d2=(c,x,y,w,h,f)=>{c.beginPath();c.moveTo(x-w,y);c.quadraticCurveTo(x-w,y-h*.5,x,y-h);c.quadraticCurveTo(x+w,y-h*.5,x+w,y);c.quadraticCurveTo(x,y+w*.6,x-w,y);fs(c,null,f,0)};
const puff=(c,x,y,r,a,col='#fffaf0')=>{c.globalAlpha=a;el(c,x,y,r,r*.86,col,0);c.globalAlpha=1};
// 손님. 원점은 가슴 아래 가운데, 키 약 122
const SK={a:'#f3c39b',b:'#e0a279',c:'#ffd6b4',d:'#c98d64'};
const P={
 daeri:{sk:SK.c,top:'#e9edf0',col:'shirt',hair:'#33241f'},banjang:{sk:SK.d,top:'#f08a24',col:'vest',hair:'#4a3a33'},halmae:{sk:SK.a,top:'#b0486d',col:'floral',hair:'#d9d5cf'},
 gym:{sk:SK.b,top:'#2f6fb5',col:'tank',hair:'#2a1c17'},student:{sk:SK.c,top:'#6d8a4a',col:'hood',hair:'#2c1f1b'},gisa:{sk:SK.a,top:'#36588a',col:'vest2',hair:'#77706b'},
 dundun:{sk:SK.b,top:'#8a3b2c',col:'puffer',hair:'#2a1c17'},night:{sk:SK.a,top:'#59b3a4',col:'scrub',hair:'#6a3f28'},judge:{sk:SK.a,top:'#23232b',col:'suit',hair:'#8d8a88'},owner:{sk:SK.a,top:'#f7efdf',col:'apron',hair:'#c9c4be'}
};
function person(c,who,x,y,s,o={}){
 const p=P[who],t=o.t||0,m=o.mood||'ok',br=Math.sin(t*2.1+x)*.8,chew=m==='eat'?Math.sin(t*13):0,sh=m==='mad'&&!o.calm?Math.sin(t*38)*.9:0;
 at(c,x+sh*s,y,s,c=>{
  const W=who==='gym'||who==='dundun'?54:46;
  // 뒤쪽 머리와 모자
  if(who==='night'){el(c,0,-107+br,13,11,p.hair,3.2)}if(who==='student')d(c,'M-34-30C-40-58-30-66-20-62L20-62C30-66 40-58 34-30Z','#56703a',3.4);
  // 몸통
  if(p.col==='tank'){d(c,`M-${W} 2C-${W}-26-40-37-17-40L17-40C40-37 ${W}-26 ${W} 2Z`,p.sk,3.4);d(c,'M-31 2C-31-18-25-30-21-39L-11-38C-9-26 9-26 11-38L21-39C25-30 31-18 31 2Z',p.top,3.2);d(c,'M-40-14C-38-8-38-4-39 0M40-14C38-8 38-4 39 0','',2.4)}
  else d(c,`M-${W} 2C-${W}-26-34-36-15-40L15-40C34-36 ${W}-26 ${W} 2Z`,p.top,3.4);
  d(c,'M-9-52H9V-37C5-30-5-30-9-37Z',p.sk,3);
  if(p.col==='shirt'){d(c,'M-10-41L0-28-14-26ZM10-41L0-28 14-26Z','#fff',2.6);d(c,'M-1-28L6-24 9 2H-1L1-24Z','#3f6fae',2.6)}
  if(p.col==='vest'){d(c,'M-31 2L-26-34-15-39-6-8V2ZM31 2L26-34 15-39 6-8V2Z','#f08a24',2.8);d(c,'M-29-16L-8-12M29-16L8-12','',6,'#fff1a6');d(c,'M-6-8L-15-39-9-41 0-28 9-41 15-39 6-8V2H-6Z','#d8d2c5',2.6)}
  if(p.col==='floral'){for(const[a,b]of[[-31,-12],[-18,-24],[-12,-6],[14,-22],[30,-14],[17,-5],[0,-16]]){el(c,a,b,4.4,4.4,'#ffd2dc',0);el(c,a,b,1.6,1.6,C.yel,0)}d(c,'M-11-40L0-27 11-40','',3)}
  if(p.col==='hood'){d(c,'M-17-41C-15-28 15-28 17-41L22-36C18-19-18-19-22-36Z','#56703a',2.8);d(c,'M-7-26V-12M7-26V-14','',2.4,'#f2ead6')}
  if(p.col==='vest2'){d(c,'M-14-40L0-14 14-40 7-42 0-30-7-42Z','#eef2f4',2.6);d(c,'M0-14V2M-26-12H-14','',2.4)}
  if(p.col==='puffer'){d(c,`M-${W}-4C-30 1-20 0 0-2S38 1 ${W}-4M-50-18C-30-13-16-14 0-15S38-12 50-18`,'',2.8);d(c,'M-18-42C-14-34 14-34 18-42L20-33C14-26-14-26-20-33Z','#6d2c20',2.8)}
  if(p.col==='scrub'){d(c,'M-13-41L0-22 13-41 8-43 0-31-8-43Z','#3e8d80',2.6);rr(c,14,-20,13,13,2,'#4aa092',2.2);d(c,'M20-24V-15','',3,C.cream)}
  if(p.col==='suit'){d(c,'M-12-41L0-8 12-41 6-43 0-34-6-43Z','#fff',2.6);d(c,'M-15-40L-22-26-15-24 0-6 15-24 22-26 15-40','',3,'#5b5b69');d(c,'M-3-34H3L5-14 0-8-5-14Z',C.red,2.2);el(c,-26,-16,5,5,C.yel,2.2)}
  if(p.col==='apron'){d(c,'M-24 2V-24C-10-18 10-18 24-24V2Z',C.red,3);d(c,'M-24-24L-13-41M24-24L13-41','',4.6,C.red)}
  c.save();c.translate(0,br);
  // 귀, 얼굴
  el(c,-26,-70,6,7.5,p.sk,3);el(c,26,-70,6,7.5,p.sk,3);
  const pf=m==='eat'?3+chew*1.3:0;
  d(c,`M-26-78C-26-98-14-104 0-104S26-98 26-78C27-${64+pf|0} ${22+pf|0}-44 0-43S-27-${64+pf|0}-26-78Z`,p.sk,3.4);
  d(c,'M17-51C25-58 25-72 24-84','',4,'#0000001c');
  // 앞머리
  if(who==='daeri'){d(c,'M-28-74C-32-100-18-112 2-110S32-96 28-74C24-84 20-88 14-90L17-83C8-86 2-90-2-95-6-88-16-86-21-86-25-82-26-78-28-74Z',p.hair,3.2);d(c,'M4-110C6-118 12-119 15-116M-9-109C-13-115-18-115-20-112','',3.6);d(c,'M-27-88C-10-95 10-95 27-88','',8);d(c,'M-27-88C-10-95 10-95 27-88','',4.4,'#3f6fae');d(c,'M26-88L36-80 32-68 27-82Z','#3f6fae',2.6)}
  if(who==='banjang'){d(c,'M-30-84C-32-112-14-119 0-119S32-112 30-84Z',C.yel,3.4);d(c,'M-36-84C-20-91 20-91 36-84 24-79-24-79-36-84Z','#ffe08a',3.2);d(c,'M-6-118C-7-106-7-98-6-89M6-118C7-106 7-98 6-89','',2.8);d(c,'M-20-105C-23-100-24-95-24-92','',3.4,'#fff3c4')}
  if(who==='halmae'||who==='owner'){for(const[a,b,r]of[[-27,-78,8],[-26,-91,10],[-15,-103,11],[0,-108,11],[15,-103,11],[26,-91,10],[27,-78,8]])el(c,a,b,r,r,p.hair,3);d(c,'M-24-84C-22-96-10-102 0-102S22-96 24-84C12-94-12-94-24-84Z',p.hair,0);if(who==='owner'){d(c,'M-27-90C-12-101 12-101 27-90L25-82C12-92-12-92-25-82Z','#fff',3);d(c,'M-11-93L-5-90M2-94L7-91','',2.6,C.red)}}
  if(who==='gym'){d(c,'M-26-86C-24-104-12-110 0-110S24-104 26-86C12-94-12-94-26-86Z',p.hair,3.2);d(c,'M-27-86C-12-93 12-93 27-86L26-79C12-86-12-86-26-79Z','#fff',2.8);d(c,'M-26-83C-12-89 12-89 26-83','',2.2,C.red)}
  if(who==='student'){d(c,'M-28-72C-32-100-16-110 0-110S32-100 28-72L23-85 13-78 11-88 0-80-6-89-15-79-19-87Z',p.hair,3.2)}
  if(who==='gisa'){d(c,'M-26-82C-28-74-27-68-25-66L-22-80ZM26-82C28-74 27-68 25-66L22-80Z',p.hair,2.4);d(c,'M-27-86C-30-110-12-112 0-112S30-110 27-86Z','#2b466f',3.4);d(c,'M-28-87C-12-94 14-94 30-86 36-82 34-78 28-80 14-86-12-86-27-80Z','#1f3453',3);el(c,0,-100,6,5,C.yel,2.4)}
  if(who==='dundun'){d(c,'M-26-80C-27-104-12-108 0-108S27-104 26-80C22-92 12-96 0-96S-22-92-26-80Z',p.hair,3.2);d(c,'M-23-62C-20-46-10-42 0-42S20-46 23-62C16-54 8-55 0-55S-16-54-23-62Z',p.hair,2.6)}
  if(who==='night'){d(c,'M-28-74C-31-98-16-108 0-108S31-98 28-74C24-88 14-94 4-98-2-90-18-86-28-74Z',p.hair,3.2)}
  if(who==='judge'){d(c,'M-26-78C-29-98-22-106-14-104-16-96-22-90-26-78ZM26-78C29-100 14-112-4-107-14-104-16-98-14-95 2-101 20-98 26-78Z',p.hair,3)}
  // 표정
  const y=-70,E=(x,f)=>f(x);
  if(m==='eat'||m==='joy'){d(c,`M-17-69C-14-75-8-75-5-69M5-69C8-75 14-75 17-69`,'',3.2)}
  else if(m==='wait'){el(c,-11,y,3,3.4,INK,0);el(c,11,y,3,3.4,INK,0);d(c,'M-17-73H-5M5-73H17','',3)}
  else if(m==='mad'){d(c,'M-19-81L-5-75M19-81L5-75','',4);el(c,-11,y+1,3.2,3.2,INK,0);el(c,11,y+1,3.2,3.2,INK,0);el(c,-15,-58,6,3.6,'#e8442c66',0);el(c,15,-58,6,3.6,'#e8442c66',0)}
  else{el(c,-11,y,3.3,4.2,INK,0);el(c,11,y,3.3,4.2,INK,0);el(c,-10,y-1.5,1.1,1.1,'#fff',0);el(c,12,y-1.5,1.1,1.1,'#fff',0);if(who!=='gym')d(c,'M-16-80C-13-83-9-83-6-81M16-80C13-83 9-83 6-81','',2.6)}
  if(who==='daeri'||who==='night')if(m!=='joy')d(c,'M-16-63C-13-61-9-61-6-63M16-63C13-61 9-61 6-63','',2.2,'#9a5f6b');
  if(who==='halmae'||who==='student'||who==='judge'){const r=who==='student'?9.5:8.5;el(c,-11,y,r,r,'#ffffff30',2.6,0,who==='halmae'?'#8c5a24':INK);el(c,11,y,r,r,'#ffffff30',2.6,0,who==='halmae'?'#8c5a24':INK);d(c,'M-3-71C-1-73 1-73 3-71','',2.4)}
  d(c,'M-2-62C0-60 2-60 3-62','',2.4,'#8a4a33');
  if(who==='gym')d(c,'M-19-80H-5M5-80H19','',4.4);
  if(who==='owner'||who==='halmae')d(c,'M-20-58L-17-55M20-58L17-55','',2,'#b57550');
  if(m==='eat'){el(c,0,-54,5+chew*1.5,3.6-chew,'#8f2a1c',2.6);el(c,-18,-58,5,3.4,'#ff836866',0);el(c,18,-58,5,3.4,'#ff836866',0)}
  else if(m==='joy'){d(c,'M-9-58C-5-57 5-57 9-58 8-48-8-48-9-58Z','#8f2a1c',2.8);el(c,0,-51,4,2,'#ff8d7a',0);el(c,-18,-59,5,3.4,'#ff836877',0);el(c,18,-59,5,3.4,'#ff836877',0)}
  else if(m==='mad')d(c,'M-9-51C-5-58 5-58 9-51Z','#fff',2.8);
  else if(m==='wait')d(c,'M-6-54C-2-56 3-56 7-53','',3);
  else d(c,'M-7-56C-3-52 3-52 7-56','',3);
  if(who==='gisa')d(c,'M-12-61C-8-65-2-64 0-61 2-64 8-65 12-61 6-57 2-58 0-59-2-58-6-57-12-61Z',p.hair,2);
  if(m==='mad')at(c,24,-104,1,c=>d(c,'M-7-2C-3-2-2-3-2-7M2-7C2-3 3-2 7-2M7 2C3 2 2 3 2 7M-2 7C-2 3-3 2-7 2','',3,C.red));
  c.restore();
  if(m==='eat'){const u=(Math.sin(t*4.2)+1)/2;at(c,20-u*13,-26-u*22,1,c=>{d(c,'M4 4L24 26','',7);d(c,'M4 4L24 26','',3,C.steelL);el(c,0,0,8,5.5,C.steelL,2.6,.7);el(c,0,-1,5,3,'#fff8e2',0,.7)});el(c,42-u*13,-4-u*20,8,7,p.sk,3)}
 });
}
// 재료 통. w,h 안에 맞춰 그리고 원점은 가운데
function station(c,k,x,y,w,h,o={}){
 const s=Math.min(w/112,h/92);at(c,x,y,s,c=>{
 if(k==='broth'){d(c,'M-46-14H46V28C46 40-46 40-46 28Z',C.steel,3.6);d(c,'M-46-14H-28V35C-40 33-46 32-46 28Z',C.steelL,0);d(c,'M28-14H46V28C46 32 40 34 28 36Z',C.steelD,0);d(c,'M-46-14H46V28C46 40-46 40-46 28Z','',3.6);d(c,'M-46 0H-55V12H-46M46 0H55V12H46','',5);el(c,0,-14,46,17,C.steelL,3.6);el(c,0,-12,39,12.5,'#f6e6c4',2.6);el(c,-13,-11,11,3,'#fff8e6',0);el(c,14,-8,9,2.4,'#fff8e6',0);
  d(c,'M10-13C15-24 28-42 40-46','',9);d(c,'M10-13C15-24 28-42 40-46','',4,C.steelL);d(c,'M-4-15C-4-4 22-4 22-15Z',C.steelD,3)}
 if(k==='rice'){const n=o.tor||0;d(c,'M-44-8C-44 28-24 38 0 38S44 28 44-8Z',C.steel,3.6);d(c,'M-36 4C-33 20-25 29-16 32','',5,C.steelL);el(c,0,-8,44,17,C.steelL,3.6);el(c,0,-6,37,12.5,n?'#f6e6c4':'#aab5b3',2.6);
  d(c,'M-30-6C-30-24-14-32 0-32S30-24 30-6C20 4-20 4-30-6Z','#fffdf5',3);c.save();c.translate(0,-15);grain(c,20,22,10,2);c.restore();
  if(o.pour>0)at(c,0,-4-o.pour*8,1,c=>{d(c,'M22-20C6-22 2-10 3 0','',12,'#f6e6c4');d(c,'M22-36C24-22 50-20 52-34Z',C.steelD,3.2);d(c,'M50-34L64-48','',6)});
  }
 if(k==='meat'){d(c,'M-52 10L-40-26H40L52 10V22H-52Z','#a76a3c',3.6);d(c,'M-52 10L-40-26H40L52 10Z','#d79a5f',3.2);d(c,'M-38-6H-10M6-16H34M-20 3H20','',2,'#b67a45');for(const[a,b,r]of[[-26,-12,.1],[-10,-15,-.1],[7,-14,.2],[24,-13,0],[-18,-1,.2],[1,-1,-.15],[20,-1,.1]])slice(c,a,b,1.25,r)}
 if(k==='sun'){d(c,'M-52 10L-40-26H40L52 10V22H-52Z','#a76a3c',3.6);d(c,'M-52 10L-40-26H40L52 10Z','#d79a5f',3.2);d(c,'M-34-8C-34-24-6-25 0-15S26-8 30-19','',19);d(c,'M-34-8C-34-24-6-25 0-15S26-8 30-19','',13,'#5a2a29');d(c,'M-30-13C-26-19-12-20-6-15','',3,'#935755');for(const[a,b]of[[-20,3],[-2,5],[16,3],[32,-1]])disc(c,a,b,1.05)}
 if(k==='pa'){d(c,'M-46-6C-42 26-22 34 0 34S42 26 46-6Z',C.jade,3.6);d(c,'M-37 6C-33 18-26 24-18 27','',5,'#b5dcc6');el(c,0,-6,46,17,'#a5d2ba',3.6);el(c,0,-5,38,12.5,C.jadeD,2.4);for(let i=0;i<19;i++){const a=i*2.4,q=Math.sqrt(i/19);ring(c,Math.cos(a)*30*q,-11+Math.sin(a)*10*q-(1-q)*9,1.35,a)}}
 if(k==='dada'){d(c,'M-27-14C-48-4-46 34-22 38H22C46 34 48-4 27-14Z','#7a4327',3.6);d(c,'M-33 2C-37 14-33 26-27 31','',5.5,'#b0714b');d(c,'M-38 17C-14 23 14 23 38 17','',2.6);el(c,0,-14,30,12,'#94553a',3.6);el(c,0,-13,23,8,'#5a2c18',2.4);d(c,'M-22-14C-20-26-8-29 1-28S21-24 22-14C12-6-12-6-22-14Z','#cf2a12',2.8);d(c,'M-11-20C-6-24 2-24 7-22','',2.6,'#ff8a5c');d(c,'M6-22C16-34 26-42 40-46','',8);d(c,'M6-22C16-34 26-42 40-46','',3.6,'#d79a5f')}
 if(k==='jeot'){d(c,'M-30-12V26C-30 36 30 36 30 26V-12Z','#dfe9e4',3.6);d(c,'M-26 0V24C-24 31 24 31 26 24V0Z','#ffc2b4',0);for(const[a,b,r]of[[-14,8,.2],[4,6,1],[16,16,-.4],[-6,20,.6],[-18,20,2],[10,24,.1]])shrimp(c,a,b,1.15,r);d(c,'M-22-4V20','',4,'#ffffffb0');el(c,0,-12,30,10,'#eef4f0',3.6);el(c,0,-12,24,7,'#ffb3a5',2.4);shrimp(c,-8,-15,1.3,.1);shrimp(c,8,-13,1.3,-.5);d(c,'M12-14C18-28 24-36 32-42','',7);d(c,'M12-14C18-28 24-36 32-42','',3.2,C.steelL)}
 if(k==='kk'){d(c,'M-50-10H50L42 30C40 36-40 36-42 30Z',C.steel,3.6);d(c,'M-42 0L-37 26','',5,C.steelL);d(c,'M-50-10L-42-22H42L50-10Z',C.steelL,3.4);d(c,'M-43-11L-37-19H37L43-11Z','#7d8a88',2.2);const n=o.kk??5;if(n)for(let i=0;i<n*3;i++)cube(c,-30+(i*13)%62,-15+(i%3)*4-(i>8?6:0),1.15,(i%5)*.1);
  if(o.fill>0){d(c,'M-34-26H34','',7);d(c,`M-34-26H${-34+68*o.fill|0}`,'',4,C.yel)}}
 });
}
const star=(c,x,y,r,f,w=3)=>{c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.48:r;c[i?'lineTo':'moveTo'](x+Math.cos(a)*q,y+Math.sin(a)*q)}c.closePath();c.lineJoin='round';fs(c,null,f,w)};
return{INK,C,at,d,el,rr,fs,mix,icon,pot,tongs,burner,flame,puff,person,station,star,cube,ring,slice,disc,shrimp,blob};
})();
