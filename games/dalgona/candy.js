'use strict';
// Closed stamps in a shared 540-unit work space. The same paths drive drawing and hit testing.
const stamps=[
 ['동그라미',30,'M270 128a142 142 0 1 1 0 284a142 142 0 1 1 0 -284Z'],
 ['세모',30,'M270 101L425 365H115Z'],
 ['네모',28,'M148 148H392V392H148Z'],
 ['하트',29,'M270 423C238 390 101 303 101 214C101 124 211 98 270 180C329 98 439 124 439 214C439 303 302 390 270 423Z'],
 ['별',33,'M270 90L322 204L443 218L352 304L378 424L270 364L162 424L188 304L97 218L218 204Z'],
 ['우산',34,'M251 132V102H289V132Q412 147 446 280Q407 228 365 280Q328 228 289 280V363C289 457 167 449 167 368H207C207 400 251 403 251 363V280Q212 228 175 280Q133 228 94 280Q128 147 251 132Z'],
 ['고양이',35,'M138 221L152 122L233 177Q270 165 307 177L388 122L402 221Q472 301 389 363L408 398L343 380Q270 413 197 380L132 398L151 363Q68 301 138 221Z'],
 ['붕어빵',37,'M105 263Q128 204 200 184L238 135L299 151L286 184Q346 204 368 231L434 190L415 267L434 344L363 305Q326 346 272 350L225 399L192 340Q130 324 105 281L127 272Z'],
 ['왕관',36,'M135 342L100 210Q76 182 113 167Q150 163 144 207L207 252L256 143Q224 99 270 90Q316 99 284 143L333 252L396 207Q390 163 427 167Q464 182 440 210L405 342V390H135Z'],
 ['한반도',45,'M344 88L380 123L355 138L348 183L308 201L272 237Q295 244 309 269L352 322L344 348L355 366L320 415L289 411L275 431L249 416L218 447L199 413L221 373L196 346L235 321L218 302L183 316L157 286L192 257L186 229L139 210L199 176L241 129L285 148L300 116L323 123Z']
];
const makeCanvas=(s,h=s)=>{let c=document.createElement('canvas');c.width=s;c.height=h;return c};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function stamp(i){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','path');svg.setAttribute('d',stamps[i][2]);
 const length=svg.getTotalLength(),count=Math.ceil(length/2);
 return Array.from({length:count},(_,j)=>svg.getPointAtLength(length*j/count))
}
const tin=makeCanvas(270),wafer=makeCanvas(270),base=makeCanvas(1080);
function bake(){
 const rand=rng(437),t=tin.getContext('2d'),g=wafer.getContext('2d');
 const metal=['#8393a5','#ccd5d4','#fffaea','#b1c0c6','#748094','#59617a','#fff7d8','#bbc6d0'];
 for(let y=0;y<270;y++)for(let x=0;x<270;x++){
   let u=x-135,v=y-135,r=Math.hypot(u,v),a=Math.atan2(v,u),z=Math.sin(a*6+.2)+Math.sin(17*a)*.35;
   let face=metal[Math.max(0,Math.min(7,Math.floor((z+1.4)*2.8)))],k='';
   if(Math.hypot(u,v-5)<128)k='#703227';
   if(Math.hypot(u,v-3)<127)k=ink;
   if(Math.hypot(u,v-3)<125)k='#5c5366';
   if(r<128)k=ink;
   if(r<125)k=face;
   if(r<123)k=v>52?'#8794a0':'#fffee7';
   if(r<121)k=face;
   if(r<117)k='#51495c';
   if(r<115)k=v<-20?'#757185':'#c5cdd1';
   if(r<110)k=(v>0?'#fff6da':'#9c9bad');
   if(Math.hypot(u,v-3)<107)k='#67332a';
   if(k){t.fillStyle=k;t.fillRect(x,y,1,1)}
   let edge=r+.75*Math.sin(a*9)+.4*Math.cos(a*21)+.48*Math.sin(a*57)+rand()*.6;
   if(edge>106)continue;
   let n=rand(),f=Math.sin(x*.11)+Math.cos(y*.16)+Math.cos(x*.23-y*.21);
   let lit= .58*u+.68*v+f*3+(rand()-.5)*18;
   k=lit<-49?'#ffce55':lit<-5?'#ffbd38':lit<38?'#ffaf2a':'#f5991e';
   if(edge>93+f)k=lit<10?'#ffb12b':'#ee8418';
   if(edge>98)k=lit<0?'#ffe073':'#d76a15';
   if(edge>101)k=lit<0?'#ffad26':'#aa4012';
   if(edge>103)k='#a44514';
   if(edge>104)k='#622610';
   if(n<.023&&edge<99)k=rand()>.5?'#d5741580':'#ffe478';
   g.fillStyle=k;g.fillRect(x,y,1,1)
 }
 for(let i=0;i<490;i++){
   let a=rand()*Math.PI*2,r=99*Math.sqrt(rand()),x=Math.round(135+r*Math.cos(a)),y=Math.round(135+r*Math.sin(a)),b=rand()>.93?2:1;
   g.fillStyle='#ffed8e90';g.fillRect(x,y+1,b,b);g.fillStyle=rand()>.1?'#c2581060':'#a54212aa';g.fillRect(x,y,b,b)
 }
 for(let [x,y,s] of [[71,68,4],[61,78,2],[94,53,2],[202,163,2],[178,202,3],[183,194,1]]){
   g.fillStyle='#fff3a1';g.fillRect(x-s,y,2*s+1,1);g.fillRect(x,y-s,1,2*s+1);g.fillRect(x-1,y-1,3,3)
 }
}
bake();
function groove(ctx,d){
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 for(let [dy,w,k] of [[3,18,'#ffe072'],[0,17,'#d47613'],[-1,12,'#77320e'],[1,7,'#a54610'],[2,4,'#ba520f']]){
  ctx.save();ctx.translate(0,dy);ctx.strokeStyle=k;ctx.lineWidth=w;ctx.stroke(d);ctx.restore()
 }
 ctx.restore()
}
function prepare(path){
 const g=base.getContext('2d');g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,540,540);g.imageSmoothingEnabled=false;
 g.drawImage(tin,0,0,540,540);g.drawImage(wafer,0,0,540,540);groove(g,path)
}
function needle(g,x,y,shine=1){
 g.save();g.translate(x,y);g.rotate(.70);
 const p=(k,...coords)=>{g.beginPath();for(let i=0;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);g.closePath();g.fillStyle=k;g.fill()};
 p('#7c351866',-2,6,-7,-92,9,-92,5,6);p(ink,-2,2,-8,-116,8,-116,2,2);p('#9096a5',0,-6,-5,-112,5,-112);p('white',-1,-14,-5,-111,0,-111);
 const r=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x,y,w,h)};
 r(-11,-172,22,74,ink);r(-16,-166,32,59,ink);r(-12,-162,24,51,'#b52d32');r(-11,-166,17,51,'#fa4935');r(-8,-161,5,23,'#ffae6a');r(-8,-107,16,6,'#ed9e35');r(-8,-119,16,6,'#ffd154');
 g.restore();
 g.fillStyle='#fffed6';let l=Math.round(shine*8);g.fillRect(x-l,y-1.5,l*2,3);g.fillRect(x-1.5,y-l,3,l*2)
}
function seam(g,points,hits){
 g.save();g.lineCap='round';g.lineJoin='round';g.beginPath();
 for(let j=0;j<hits.length;j++)if(hits[j]){
   const a=points[j],b=points[(j+1)%hits.length];if(!hits[j-1])g.moveTo(a.x,a.y);g.lineTo(b.x,b.y)
 }
 for(let [k,w] of [['#45212a',13],['#30b391',8],['#b6ffcb',4]]){g.strokeStyle=k;g.lineWidth=w;g.stroke()}
 g.restore()
}
function fracture(at){
 const p=new Path2D(),r=rng(Math.floor(at.x*123+at.y)),a=Math.atan2(at.y-270,at.x-270);
 for(let j=0;j<2;j++){
  let x=at.x,y=at.y;p.moveTo(x,y);
  for(let i=0;i<(j?4:20);i++){
   let f=a+r()*1.65-.825+(j?2.4:0);x+=Math.cos(f)*16;y+=Math.sin(f)*16;
   if(Math.hypot(x-270,y-270)>210)break;p.lineTo(x,y);
   if(i===2){p.lineTo(x-14,y-9);p.lineTo(x-18,y-20);p.moveTo(x,y)}
  }
 }
 return p
}
function split(g,path,q,win){
 g.imageSmoothingEnabled=false;g.drawImage(tin,0,0,540,540);
 for(let j=0;j<10;j++){
  let a=j*Math.PI/5,b=a+Math.PI/5;
  g.save();g.translate(170*q*Math.cos(a+.31),170*q*Math.sin(a+.31)+q*q*165);
  g.beginPath();g.moveTo(270,270);g.arc(270,270,225,a,b);g.closePath();g.clip();
  if(win){let ring=new Path2D(path);ring.rect(0,0,540,540);g.clip(ring,'evenodd')}
  g.globalAlpha=1-q;g.drawImage(wafer,0,0,540,540);groove(g,path);g.restore()
 }
 if(win){
  g.save();g.translate(270,270-12*q);g.rotate(-.08*q);let z=1+q*.16;g.scale(z,z);g.translate(-270,-270);
  g.lineWidth=11;g.strokeStyle='#773611';g.stroke(path);g.clip(path);g.drawImage(wafer,0,0,540,540);groove(g,path);g.restore()
 }
}
