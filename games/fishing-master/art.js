'use strict';
// All sprites and scenery are drawn on a small, integer pixel grid.
const art=(()=>{
const ink='#102941',cream='#fff9d9',white='#ffffef';
const R=Math.round, sin=Math.sin, cos=Math.cos, PI=Math.PI;
let c,seed;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function sheet(w,h){let a=document.createElement('canvas');a.width=w;a.height=h;use(a);return a}
function use(a){c=a.getContext('2d');c.imageSmoothingEnabled=false}
function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(R(x),R(y),R(w),R(h))}
function oval(x,y,a,b,col){
 for(let j=-Math.floor(b);j<=b;j++){let r=R(a*Math.sqrt(1-j*j/(b*b)));box(x-r,y+j,2*r+1,1,col)}
}
function line(x,y,X,Y,d,col){let n=Math.max(1,Math.abs(X-x),Math.abs(Y-y));for(let i=0;i<=n;i++)box(x+(X-x)*i/n,y+(Y-y)*i/n,d,d,col)}
function poly(col,...p){
 let top=1e4,bottom=-1e4;
 for(let k=1;k<p.length;k+=2){top=Math.min(top,p[k]);bottom=Math.max(bottom,p[k])}
 for(let y=Math.ceil(top);y<bottom;y++){
  let s=[];
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
   if((p[i+1]>y)!=(p[j+1]>y))s.push(p[i]+(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1]))
  }
  s.sort((a,b)=>a-b);
  for(let i=0;i<s.length;i+=2)box(s[i],y,R(s[i+1])-R(s[i])+1,1,col)
 }
}
function star(x,y,r,col=white){box(x-r,y,r*2+1,1,col);box(x,y-r,1,2*r+1,col);if(r>=3)box(x-1,y-1,3,3,col)}
function blit(a,x,y,w=a.width,h=a.height){c.drawImage(a,R(x),R(y),R(w),R(h))}
function grad(y,h,a,b){let g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
const palettes=[
 ['#497793','#95beda','#bfe6ef','#f4ffff','#e88843','#a44832'],
 ['#477d63','#8ebd61','#c4dc79','#ffffcb','#f0a336','#c54823'],
 ['#455c82','#628db7','#97d8dd','#efffed','#df6e36','#952e37'],
 ['#246e73','#44b79a','#95ebbd','#fffbd1','#ff9d38','#d44426'],
 ['#ae4252','#ee6962','#ffa78a','#fff0c0','#fa652c','#9b3341'],
 ['#326095','#569fce','#94e3f4','#ffffed','#5c91e8','#37478b'],
 ['#80453c','#c27246','#faac5d','#ffedaa','#f2602e','#993235'],
 ['#3b394e','#616688','#9fa3bd','#e2e4e2','#f69253','#ba4937'],
 ['#993356','#d73d5d','#ff8267','#ffefad','#fb562d','#9f2948'],
 ['#d45315','#ff9823','#ffcf3e','#fff5a1','#ff7123','#b6371b']
];
function fish(id){
 const a=sheet(110,76),[sh,mid,lit,pale,fin,dark]=palettes[id],edge='#122842';
 seed=id+18;
 // Far fins and split tail.
 poly(edge,36,24,41,14,54,8,70,10,66,16,77,19,74,24,83,28,74,35,48,27);
 poly(dark,39,24,43,15,54,10,66,11,62,17,74,20,71,25,80,28,73,31);
 for(let k=0;k<5;k++)line(43+k*6,22+k,52+k*5,12+k*3,2,fin);
 poly(edge,73,40,90,32,105,33,98,40,95,48,89,53,96,60,98,71,88,69,77,62,73,54);
 poly(dark,76,41,91,34,101,35,96,39,93,48,85,53,94,61,96,69,88,67,79,61,75,54);
 poly(fin,77,44,91,35,99,35,91,42,89,47,79,51,88,56,94,65,85,62,76,55);
 line(79,48,92,38,1,lit);line(79,53,90,61,1,lit);
 poly(edge,43,48,63,53,61,60,53,65,41,63,35,56);
 poly(fin,44,51,61,54,58,60,51,63,43,61,38,56);
 // Curved body with a sweeping belly.
 poly(edge,7,25,12,20,21,16,33,14,46,15,59,18,70,24,78,33,83,44,80,53,74,55,65,51,52,53,41,59,25,59,14,55,7,48,5,39,3,35,3,30);
 poly(sh,8,26,15,21,26,17,38,16,54,19,68,25,76,34,81,44,78,52,67,48,53,50,39,57,26,57,15,53,9,47,6,32);
 poly(mid,6,31,16,21,29,17,44,17,58,21,68,27,76,36,79,43,73,42,58,43,40,53,20,53,10,46);
 poly(lit,6,30,16,22,30,17,44,18,58,22,68,28,75,36,61,33,48,38,36,46,17,46,8,40);
 poly(pale,8,43,23,46,36,48,49,46,57,43,71,44,64,46,51,51,39,57,26,57,15,53,9,48);
 // Scales and species markings.
 for(let j=0;j<5;j++)for(let k=0;k<6;k++){
  let x=38+k*6+(j%2)*3,y=23+j*5+R(k*k/3);
  if(y>=45||x>73)continue;
  box(x,y,2,1,sh);box(x+2,y-2,1,2,sh);
  box(x-1,y-2,2,1,rand()>.58?cream:pale);
  if(id%3==2&&k%2===0&&j<3)box(x-1,y-3,3,3,sh);
  if(id%3==1&&j===2)box(x-2,y,6,2,sh)
 }
 poly(pale,12,26,21,20,32,18,44,19,49,21,30,21,21,23);
 box(22,21,7,2,white);box(48,21,4,1,white);
 // Smile, cheek, gill and eye.
 line(34,33,36,40,1,sh);line(36,40,30,47,2,sh);
 oval(24,40,5,2,fin);
 poly(edge,2,26,6,24,11,26,15,32,18,35,12,41,6,44,2,42,1,38,6,36,2,32);
 poly(fin,4,26,9,27,13,32,6,31,4,30);poly('#6f2431',5,32,15,34,10,39,7,37);
 box(8,36,4,2,'#ff8970');poly(fin,3,39,11,39,16,35,11,41,5,42,3,41);
 oval(23,30,7,7,edge);oval(23,30,5,5,white);oval(21,30,4,4,edge);box(20,27,3,3,white);box(23,32,1,1,white);
 poly(edge,39,40,49,35,61,35,59,43,52,49,44,50,39,46);
 poly(dark,41,41,50,37,59,37,56,43,51,47,44,48,41,45);
 poly(fin,41,41,51,37,58,37,51,42,45,46,41,45);
 line(42,41,52,38,1,lit);line(46,45,56,40,1,lit);
 if(id===3){
  for(let k=0;k<5;k++){
   const x=36+k*6,y=24+Math.round(k*k/3);
   poly(sh,x,y,x+5,y,x+2,y+9,x,y+6)
  }
 }
 if(id===5){
  for(let k=0;k<36;k++)box(30+rand()*30,22+rand()*8,2,1,edge);
  line(33,34,62,34,3,'#ff9898');line(62,34,74,40,3,'#ff9898')
 }
 if(id===6||id===7){
  const L=id===7?24:13;
  line(11,41,2,48,2,edge);line(2,48,4,40+L,2,edge);
  line(14,41,12,45+L*.5,2,edge);line(12,45+L*.5,22,42+L,2,edge)
 }
 if(id===8){
  oval(42,26,7,6,white);oval(48,29,5,5,white);
  oval(66,36,6,5,white);oval(60,34,4,3,edge);
  oval(26,46,5,3,white);oval(30,48,4,2,white)
 }
 if(id===9){
  line(17,14,11,4,3,edge);poly(edge,10,3,20,8,23,0,29,7,37,1,34,14,17,18);
  poly('#ffb316',14,7,21,11,23,4,28,10,34,6,32,12,18,16);
  line(18,14,31,11,2,'#ffef72');box(24,10,3,3,'#f53629')
 }
 if([0,2,4,5,7].includes(id)){
  let slender=sheet(110,76),h=[50,0,57,0,66,62,0,54][id];blit(a,0,(76-h)/2,110,h);return slender
 }
 return a
}
const sprites=palettes.map((_,i)=>fish(i));
function logo(){
 let a=sheet(108,62),rects=[];
 function b(x,y,w,h){rects.push([x,y,w,h])}
 function ring(x,y,w,h,d){b(x+2,y,w-4,d);b(x+2,y+h-d,w-4,d);b(x,y+2,d,h-4);b(x+w-d,y+2,d,h-4)}
 ring(14,3,14,10,3);b(12,14,18,3);b(19,16,4,6); // 우
 b(32,3,11,4);b(39,6,4,5);b(32,10,11,3);b(32,12,4,6);b(32,17,12,3);b(46,3,4,19);
 b(57,2,15,2);b(57,3,4,5);b(57,7,15,2);b(63,10,3,4);b(55,13,19,2);ring(58,17,13,7,2);
 b(76,4,4,16);b(77,17,7,3);b(85,3,4,19);b(89,10,3,3);b(92,3,4,19);
 // 낚
 b(5,29,6,15);b(6,39,15,5);b(23,28,6,17);b(28,33,6,5);b(5,47,14,5);b(21,47,8,5);b(13,50,6,8);b(23,50,6,8);
 // 시
 b(45,29,7,12);for(let i=0;i<9;i++){b(44-i,40+i*1.4,7,5);b(47+i,40+i*1.4,7,5)}
 b(63,28,7,30);
 // 터
 b(75,29,15,5);b(75,31,6,24);b(77,39,12,5);b(76,50,15,5);b(91,39,6,5);b(97,28,6,30);
 for(let [d,dy,col] of [[3,2,ink],[3,0,ink],[1,1,'#365470'],[0,2,'#58849a'],[0,0,cream]]){
  for(let [x,y,w,h] of rects)box(x-d,y+dy-d,w+2*d,h+2*d,y<28&&dy===2&&d===0?ink:y>=28&&d===0?(dy?'#e06918':grad(28,28,'#fff981','#ffad17')):col)
 }
 box(5,29,6,1,white);box(23,28,6,1,white);box(45,29,7,1,white);box(63,28,7,1,white);box(75,29,15,1,white);box(97,28,6,1,white);
 star(5,14,4,ink);star(5,14,3,'#fff56b');star(103,10,4,ink);star(103,10,3,'#fff56b');return a
}
const title=logo();
function pine(x,y,h,d,l){
 box(x-1,y-h*.6,3,h*.6,d);
 for(let j=0;j<4;j++){
 let v=R(y-h+h*j*.19),r=R(h*(.10+j*.042)),b=R(v+h*.33);
 poly(d,x,v,x+r,b,x,b-1,x-r,b);
 poly(l,x,v,x-1,b-4,x-r,b);
 if(h>20)line(x-1,v+2,x-r+1,b-2,1,l)
 }
}
function house(x,y){
 for(let k=0;k<6;k++)box(x-23+k*10,y-3,2,8,'#4b3850');
 box(x-25,y-2,56,3,ink);box(x-25,y-3,56,2,'#e89a4d');
 box(x-16,y-21,33,18,'#693d36');box(x-14,y-21,18,17,'#ffc16b');
 for(let i=0;i<4;i++)box(x-14,y-5-i*4,18,1,'#df7c46');
 box(x+9,y-34,5,12,ink);box(x+10,y-33,2,9,'#ac6651');
 poly(ink,x-22,y-17,x-7,y-34,x+10,y-34,x+22,y-17);
 poly('#bc3b29',x-18,y-19,x-6,y-32,x+9,y-32,x+19,y-19);
 poly('#ff7741',x-18,y-19,x-6,y-32,x+8,y-32,x+14,y-24,x-6,y-24);
 poly('#ffcf81',x-15,y-18,x-7,y-28,x+1,y-18);
 line(x-20,y-18,x-7,y-32,2,'#ffeb9d');line(x-7,y-32,x+4,y-19,2,'#ffac5b');
 box(x-9,y-15,7,12,ink);box(x-8,y-14,5,6,'#ffa736');
 box(x+7,y-15,8,8,ink);box(x+8,y-14,5,5,'#ffe37e');box(x+10,y-14,1,5,ink);
 line(x+23,y-19,x+23,y-3,1,ink);box(x+24,y-19,7,4,'#fa5640')
}
function landscape(w,h,level){
 const a=sheet(w,h),y=R(h*.46),sunset=level>=7;
 seed=289+level;
 box(0,0,w,y,grad(0,y,sunset?'#f88465':'#36b7f1',sunset?'#fff098':'#d3fff1'));
 for(let i=0;i<Math.max(4,w/53);i++){
  let x=R(rand()*w),v=R(y*(.14+rand()*.65)),r=R(5+rand()*11);
  let shadow=sunset?'#ffda9b':'#abdef1';
  for(let j=-2;j<3;j++){
   let b=R(r*(1-Math.abs(j)*.31)),u=x+j*r;
   oval(u,v,b+4,b,shadow);
  }
  c.save();c.beginPath();c.rect(0,0,w,v+1);c.clip();
  for(let j=-2;j<3;j++){
   let b=R(r*(1-Math.abs(j)*.31));oval(x+j*r,v,b+4,b,white)
  }
  c.restore();
  box(x-3*r,v,6*r,2,white);box(x-2*r,v+2,4*r,2,shadow);
  box(x-3*r+5,v+5,r,1,white)
 }
 for(let k=0;k<3;k++){
  let shade=['#8bced9','#56acbc','#348ba0'][k];
  for(let x=0;x<w;x++){
   let m=(sin(x*.046+level+k*21)*.12+cos(x*.12)*.035+Math.abs(x/w-.5)*.18+.30-.095*k)*y;
   box(x,y-m,1,m+1,shade)
  }
 }
 for(let k=0;k<2;k++)for(let x=0;x<w;x+=2+R(rand()*3)){
  let h1=(.08+rand()*.12+Math.abs(x/w-.5)*.25+.04*sin(x/9))*y*(k?.7:1);
  pine(x,y,h1,k?'#175c60':'#26837a',k?'#278858':'#49aa72')
 }
 for(let x=0;x<w;x+=4){let r=2+rand()*5;oval(x,y-2,r+2,r,'#1a6956');oval(x,y-4,r,r*.7,rand()>.5?'#71bd42':'#aacc46')}
 box(0,y,w,h-y,grad(y,h-y,sunset?'#f1cb77':'#61e3df','#076392'));
 box(0,y,w,2,'#ffe594');
 for(let x=0;x<w;x+=3){
  let m=(.06+rand()*.06+Math.abs(x/w-.5)**3*.9)*y;
  box(x,y+2,3,m,'#289598')
 }
 for(let i=0;i<w*1.7;i++){
  let v=rand()**1.8*(h-y);
  box(rand()*w,y+4+v,2+rand()*12,1+rand()*.6,rand()>.5?'#dcffff55':'#005f8c4a')
 }
 let left=w/h>1.15;
 for(let s of [0,1]){
  for(let j=0;j<9;j++){
   let x=(s?w:0)+(s?-1:1)*rand()*w*.12;
   pine(x,y+5,(.19+rand()*.48)*y,'#10474a','#247147')
  }
  let e=s?w:0;
  oval(e,y+4,w*.19,6,'#175d59');oval(e,y+1,w*.19,4,'#8cbf37')
 }
 if(left||level)house(R(w*(level?.12:.075)),y+7);
 for(let j=0;j<3;j++){
  let x=R(w*(.59+j*.044)),v=R(y*(.22+.05*sin(j*3.8)));
  line(x-3,v-1,x,v+1,1,'#246381');line(x,v+1,x+3,v-1,1,'#246381')
 }
 // Water lilies.
 for(let i=0;i<w/11;i++){
  let x=rand()*w*.24;if(i%2)x=w-x;
  let b=y+(h-y)*(.31+rand()*.66),r=3+rand()*6;
  oval(x,b+2,r+2,2,'#085273');oval(x,b,r,2,'#489b3d');box(x-r+2,b-1,r*1.6,1,'#c1e751');
  if(i%4===0){oval(x,b-3,3,2,'#ffacc2');box(x-1,b-6,3,3,white);box(x-1,b-3,3,1,'#ffc339')}
 }
 // Wooden pier.
 let base=h*.865;
 for(let j=0;j<6;j++){
  let v=base+j*10,d=w*.28+j*9;
  box(w/2-d,v,d*2,11,'#422e35');box(w/2-d+2,v+1,d*2-4,8,'#ba653c');
  box(w/2-d+2,v+1,d*2-4,2,'#ffb964');
  for(let i=0;i<d/4;i++)box(w/2-d+rand()*(d*2-16)+3,v+4+rand()*4,rand()*12,1,rand()>.5?'#894237':'#e78b4a');
  for(let s of [-1,1])box(w/2+s*(d-7),v+4,2,2,'#562f34')
 }
 for(let s of [-1,1]){
  let x=w/2+s*(w*.28-3);
  box(x-7,base-12,15,22,'#442b35');box(x-5,base-11,11,19,'#925439');box(x-4,base-11,4,19,'#d48044');
  oval(x,base-12,7,3,'#492e30');oval(x,base-12,5,2,'#ffc06d');box(x-2,base-12,5,1,'#b7633e');
  for(let i=0;i<2;i++){box(x-8,base-6+i*3,17,3,'#653839');box(x-7,base-6+i*3,15,2,'#f6c370')}
 }
 for(let i=0;i<w*.65;i++){
  let x=rand()**2*w*.27,s=i%2?1:-1;
  let v=h-(1-x/(w*.27))*(rand()*.15+.035)*h;
  if(s<0)x=w-x;
  let col=['#123e42','#146453','#329242','#78bb32','#b9de47'][i%5];
  line(x,h,x+s*(rand()-.5)*17,v,2+rand()*3,col);
  if(i%12===0){line(x,h,x,v-11,1,'#364729');box(x-1,v-14,3,10,'#8f4427');box(x-1,v-13,1,8,'#ec932f')}
 }
 return a
}
function splash(x,y,r,t){
 for(let i=0;i<4;i++){
  let k=(t*.8+i*.25)%1;
  for(let j=0;j<90;j++){
   let a=j*.07;
   if(sin(a*5+t*2)>.2)box(x+cos(a)*r*k,y+sin(a)*r*k*.16,3,1,'#c7fffb')
  }
 }
 for(let i=0;i<17;i++){
  let d=sin(i*73.9),b=(.17+Math.abs(cos(i*16))*.32)*r*(.91+.09*sin(t*5+i));
  let u=x+d*r*.68,v=y-b;
  poly('#74e5ff',x+d*r*.4,y,u,v,x+d*r*.72,y+2);
  line(u,v,u-d*r*.11,v+b*.42,2,white);
  oval(x+d*r*.6,y,r*.14,2,white);
  oval(u+4*d,v-5+2*sin(t*4+i),1.6,2,white)
 }
}
function scene(out,back,time,state){
 use(out);let w=out.width,h=out.height,t=time;
 blit(back,0,0);
 for(let j=0;j<w*.25;j++){
  let x=(j*87.54+t*2)%w,v=h*(.51+.325*(cos(j*421)+1)/2);
  if(sin(t*2+j*5)>.81)star(x,v,j%4?1:2)
 }
 if(state.phase==='home'){
  let wide=w/h>1.15,fw=wide?Math.min(w*.415,h*.82):Math.min(w*.78,h*.422);
  let x=w*(wide?.72:.5),y=h*(wide?.46:.50)+sin(t*2.25)*2;
  splash(x+fw*.07,y+fw*.29,fw*.57,t);
  blit(sprites[9],x-fw/2,y-fw*.345,fw,fw*.69);
  for(let i=0;i<8;i++)star(x+fw*cos(i*2.34)*.49,y+fw*sin(i*2.34)*.29,2+R(sin(i+t*3)),'#fff780');
  return
 }
 let fight=state.phase==='fight',bite=state.phase==='bite',cast=state.phase==='cast'?Math.min(1,state.elapsed/.46):1;
 let x=w*(state.side?.28:.5)+(fight?sin(t*2.8)*w*(state.side?.11:.12+state.remaining*.05):0),y=h*(fight?.505+(1-state.remaining)*.07:.54);
 let tipX=w*(state.side?.47:.75),tipY=h*(fight?.34+state.tension*.001:.32);
 x=tipX+(x-tipX)*cast;y=tipY+(y-tipY)*cast-4*cast*(1-cast)*h*.28;
 if(fight||bite)splash(x,y,Math.min(37,w*.22),t);
 else for(let i=0;i<60;i++)box(x+cos(i*.105)*16,y+sin(i*.105)*4,1,1,white);
 if(fight){let fw=R(Math.min(w*.36,h*.29)*(1.1-state.remaining*.48));blit(sprites[state.id],x-fw*.5,y-fw*.48,fw,fw*.69)}
 if(!fight){
  let v=y+sin(t*4)*(bite?4:1)-(bite?0:7);
  box(x-1,v-11,3,20,ink);box(x,v-10,1,8,'#ff4a21');
  oval(x,v,5,7,ink);oval(x,v,4,6,white);oval(x,v-2,4,4,'#ff4824');box(x-2,v-5,2,3,white);
  if(bite){box(x-4,y-37,9,17,ink);box(x-4,y-19,9,8,ink);box(x-2,y-35,5,13,'#ffda32');box(x-2,y-17,5,4,'#ffda32')}
 }
 line(x,y-3,tipX,tipY,1,white);
 for(let j=0;j<25;j++){
  let p=j/25,q=p+.04,X=u=>tipX+w*.26*u,Y=u=>tipY+(h*.91-tipY)*u**1.7;
  let d=R(2+p*4);
  line(X(p),Y(p),X(q),Y(q),d,ink);
  line(X(p),Y(p)+1,X(q),Y(q)+1,Math.max(1,d-3),j%5===0?'#ffdf8a':'#ff5730')
 }
}
return{title,sprites,landscape,scene};
})();
