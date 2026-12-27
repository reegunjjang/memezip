'use strict';
// Everything in the station is drawn on the same low-resolution pixel grid.
const screenCanvas=document.querySelector('#world'), ctx=screenCanvas.getContext('2d',{alpha:false});
let W,H,ground,unit,art=ctx,sky;
const ink='#11132e', plum='#332955', cream='#fff7dc', gold='#ffcb40', mint='#42efd2';
const rect=(x,y,w,h,c)=>{art.fillStyle=c;art.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
function line(x,y,u,v,c,t=1){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
 for(let i=0;i<=n;i++)rect(x+(u-x)*i/n,y+(v-y)*i/n,t,t,c);
}
function pixelDisc(x,y,r,c){
 for(let i=-r;i<=r;i++){let d=Math.round(Math.sqrt(r*r-i*i));rect(x-d,y+i,d*2+1,1,c)}
}
function box(x,y,w,h,c,b=2){rect(x+b,y,w-2*b,h,c);rect(x,y+b,w,h-2*b,c)}
function local(x,y,s,draw){
 art.save();art.translate(Math.round(x),Math.round(y));art.scale(s,s);draw();art.restore()
}
function label(str,x,y,size,color=cream,align='center'){
 art.fillStyle=color;art.textAlign=align;art.font='900 '+size+'px sans-serif';art.textBaseline='middle';art.fillText(str,x,y)
}
function seed(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
function spark(x,y,r,c){rect(x-r,y,2*r+1,1,c);rect(x,y-r,1,2*r+1,c);if(r>2)rect(x-1,y-1,3,3,c)}
function backdrop(w,g,level){
 let rnd=seed(200+level),mood=Math.min(3,Math.floor(level/3));
 const colors=[['#684697','#ef7090','#ff9868','#ffdb86'],['#513e8e','#bf5696','#f68b7d','#ffd88c'],['#25285d','#784d9e','#db7797','#ffb46b'],['#131638','#37367b','#7c549f','#eb8190']][mood];
 let grad=art.createLinearGradient(0,0,0,g*.92);
 colors.forEach((c,i)=>grad.addColorStop([0,.4,.67,1][i],c));art.fillStyle=grad;art.fillRect(0,0,w,g);
 for(let i=0;i<w/9;i++){
  let x=rnd()*w,y=rnd()*g*.56;if(i%9===0)spark(x,y,2,'#ffe6b9');else rect(x,y,1,1,'#ffd1c588')
 }
 const sunX=Math.round(w*.255),sunY=Math.round(g*.73),r=Math.round(Math.min(w*.084,g*.132));
 pixelDisc(sunX,sunY,r+6,'#ffeb8a33');pixelDisc(sunX,sunY,r+3,'#ffef9044');pixelDisc(sunX,sunY,r,'#fff5ae');
 for(let j=2;j<r;j+=5)rect(sunX-r,sunY+j,2*r,j>r*.45?2:1,colors[2]);
 for(let i=0;i<w/9;i++){
  let x=rnd()*w,y=g*(.19+rnd()*.57),b=rnd()*30+6;
  let c=y>g*.52?'#ffda96aa':'#ff9b9a88';
  rect(x,y,b,1,c);rect(x+6,y-2,b*.44,2,c);
  if(i%3===0){rect(x-8,y+3,b*.46,1,c);rect(x+10,y-4,b*.19,2,c)}
 }
 for(let j=0;j<3;j++){
  let c=['#be6582','#734979','#413868'][j],shade=['#d77080','#955681','#5a487d'][j];
  for(let x=-6;x<w;){
   let b=8+Math.floor(rnd()*20),z=rnd()*.26+(x<w*.15||x>w*.6?.1:0);
   if(Math.abs(x-sunX)<r*1.15)z*=.38;
   let y=Math.round(g*(.95-z-j*-.036));
   rect(x,y,b,g-y,c);rect(x,y,b*.29,g-y,shade);rect(x+b*.2,y-3,b*.42,3,c);
   if(rnd()>.5){rect(x+4,y-12,1,12,c);rect(x+4,y-12,1,1,'#ffec96')}
   for(let a=x+2;a<x+b-2;a+=4)for(let k=y+3;k<g;k+=5)
    if(rnd()>.49)rect(a,k,2,2,rnd()>.62?'#ffbb78':'#fe93937a');
   x+=b+Math.round(rnd()*3);
  }
 }
 for(let i=0;i<4;i++){
  let x=w*.34+i*7,y=g*.63+Math.sin(i*1.8)*4;
  line(x-2,y-1,x,y+1,plum);line(x,y+1,x+3,y-1,plum);
 }
 // Distant elevated railway
 rect(0,g-16,w,4,plum);rect(0,g-17,w,1,'#f99d83');
 for(let i=0;i<w;i+=32){rect(i,g-13,5,13,plum);rect(i-3,g-13,11,3,plum)}
}
function poles(x,y,span){
 for(let n=0;n<3;n++){
  let prev=y+n*5;
  for(let i=1;i<=span;i+=2){
   let b=y+n*5+Math.sin(i*Math.PI/span)*(13+n*4);
   line(x+i-2,prev,x+i,b,plum);prev=b
  }
 }
 rect(x-2,y-15,5,150,ink);rect(x-1,y-13,1,145,'#59416d');
 for(let i=0;i<2;i++){rect(x-10,y+i*9,21,2,ink);line(x-8,y+i*9,x,y+i*9+7,ink);for(let k=-8;k<10;k+=8)rect(x+k,y+i*9-3,2,4,ink)}
 rect(x+3,y+20,4,12,plum);rect(x+3,y+20,3,2,'#c47680');
}
function station(g,dx,playing){
 art.drawImage(sky,0,g-sky.height);
 art.save();art.beginPath();art.rect(0,0,W,g);art.clip();
 const span=Math.round(W*.64);
 for(let x=Math.round(W*.087)-span-Math.floor(dx*.26)%span;x<W;x+=span)poles(x,Math.round(g*.48),span);
 for(let x=-Math.floor(dx*.58)%24;x<W;x+=24){
  rect(x,g-25,2,26,ink);rect(x,g-25,24,2,ink);rect(x,g-26,24,1,'#ffaf89');rect(x,g-16,24,1,plum);rect(x,g-7,24,1,plum);
 }
 art.restore();
 rect(0,g,W,H-g,ink);rect(0,g-4,W,4,'#594669');rect(0,g-5,W,1,'#ffa481');
 if(playing)return;
 rect(0,g,W,9,'#cf8091');rect(0,g+1,W,2,'#ffcb9c');
 for(let x=0;x<W;x+=36)line(x,g,x-5,g+8,'#925478');
 rect(0,g+8,W,5,gold);rect(0,g+13,W,2,'#d46549');
 for(let x=0;x<W;x+=4)rect(x,g+10,2,1,'#c47543');
 rect(0,g+16,W,4,'#47335c');rect(0,g+21,W,H,'#1c1b39');
 for(let x=0;x<W;x+=42){rect(x,g+21,2,H,ink);rect(x+2,g+21,1,H,'#30264a');rect(x+6,g+24,2,2,'#554269')}
 for(let y=g+38;y<H;y+=22)rect(0,y,W,2,'#141630');
 const shadow=art.createLinearGradient(0,g+19,0,H);shadow.addColorStop(0,'#10132c00');shadow.addColorStop(.8,'#0c1028ed');art.fillStyle=shadow;art.fillRect(0,g+19,W,H);
}
function train(x,y,s,open=-1){
 local(x,y,s,()=>{
 // Side windows, light strips, and sliding doors.
 rect(16,-86,840,81,ink);rect(23,-84,827,73,'#a9aaca');rect(30,-81,820,69,'#e1dbdf');
 rect(31,-78,819,3,'#368ca4');rect(37,-39,810,9,'#1695a5');rect(37,-37,810,2,mint);rect(22,-18,830,6,'#78799e');
 for(let i=72;i<850;i+=81){
  box(i,-69,32,26,ink);box(i+2,-67,28,22,'#ffa461');rect(i+3,-66,26,3,'#fff7b6');rect(i+15,-68,2,24,plum);
  for(let k=0;k<2;k++){pixelDisc(i+9+k*14,-53,4,plum);box(i+3+k*14,-50,12,6,plum)}
  const a=i+38;box(a,-72,38,61,ink);rect(a+2,-70,34,58,'#ffbc6a');rect(a+3,-69,32,3,cream);rect(a+2,-18,34,5,'#e38259');
  let slide=Math.round(16*Math.max(0,open));
  for(let k=0;k<2;k++){
   let u=a+2+17*k+(k?slide:0),width=17-slide;
   rect(u,-70,width-1,58,'#adb1ca');rect(u,-39,width-1,9,'#188699');
   if(width>=7){box(u+1,-65,width-3,23,ink,1);rect(u+3,-63,width-7,18,'#574869')}
  }
  rect(a+16,-76,6,2,open>0?mint:'#ff4946')
 }
 box(1,-87,68,80,ink,6);box(3,-85,64,73,'#fff1cd',5);rect(6,-13,55,5,'#9796af');
 box(4,-82,61,49,'#232541',5);box(8,-78,52,11,ink);label('막 차',34,-72,9,'#ffbf58');
 for(let k=0;k<2;k++){
  let a=8+k*27;box(a,-64,25,26,'#50527a',2);rect(a+2,-62,21,3,'#f59689');
  for(let j=0;j<13;j++)line(a+12+j,-59,a+j,-42,j<5?'#756392':'#665e8c');
  rect(a+1,-42,23,3,plum);line(a+6,-45,a+20,-41,ink)
 }
 rect(3,-35,64,12,'#087688');rect(3,-34,64,6,'#27ccc2');rect(5,-22,60,7,'#cbc1d1');
 for(let k=0;k<2;k++){
  let a=8+k*37;box(a,-31,15,9,ink,2);rect(a+2,-29,11,5,gold);rect(a+3,-29,9,4,cream);pixelDisc(a+7,-26,10,'#ffdd7633');
 }
 rect(16,-11,36,7,ink);rect(26,-14,16,6,'#41405b');rect(30,-12,8,3,ink);rect(14,-4,6,4,ink);rect(52,-4,6,4,ink);
 })
}
const pixels=[
'......###........###..',
'.....#wwb#......#bw#..',
'.....#wpwb######bwp#..',
'....#wwwwwwwwwwwwww#..',
'....#wwwwwwwwwwwwwww#.',
'...#wwwwwwwwwwwwwwww#.',
'...#rrrrrrrrrrrrrrrrr#',
'...#rooooooooooooooor#',
'...#rrrrrrrrrrrrrrrrr#',
'..#wwwwwwwwwwwwwwwwww#',
'..#wwwwwwww#wwwwwww#w#',
'.#wwwwwwwww##wwwwww###',
'.#wwwwwwwww##wwwwww###',
'.#wwwwpppww##wwwwww###',
'.#wwwwpppwwwww#ww#www#',
'..#bbwwwwwwwwww##www#.',
'...##bbwwwwwwwwwww##..',
'.....#############....'
];
function sprite(rows,x,y){
 const cols={w:'#fff9e7',b:'#cec4de',p:'#ff9081',r:'#f22e46',o:'#ff7051','#':ink};
 rows.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(row[i]!=='.')rect(x+i,y+j,1,1,cols[row[i]])})
}
const cats=new Map();
function cat(x,y,s,frame,pose='run'){
 const key=pose+Math.floor(frame)%4;
 if(!cats.has(key)){
  let temp=document.createElement('canvas'),old=art;temp.width=48;temp.height=38;
  art=temp.getContext('2d');drawRunner(27,34,1,frame,pose);art=old;cats.set(key,temp)
 }
 art.drawImage(cats.get(key),Math.round(x-27*s),Math.round(y-34*s),Math.round(48*s),Math.round(38*s))
}
function drawRunner(x,y,s,frame,pose){
 local(x,y,s,()=>{
 let f=Math.floor(frame)%4,low=pose==='slide',jump=pose==='jump',bob=low?10:(jump?-1:f%2);
 if(low){art.translate(-3,0);art.rotate(-.18)}
 // Tail and sneakers
 line(-6,-8,-14,-5,ink,4);line(-14,-5,-17,-9,ink,4);line(-6,-7,-14,-4,cream,2);line(-13,-4,-16,-8,cream,2);
 for(let k=0;k<2;k++){
  let end=low?10+k*4:jump?(k?6:-9):[7,-2,-12,-4][(f+2*k)%4],b=low?-1:jump?-4:[-4,-1,-7,-4][(f+2*k)%4];
  line(-4,-8,end,b-2,ink,5);line(-3,-7,end+1,b-1,cream,3);
  box(end-1,b-2,7,4,ink,1);rect(end,b-1,5,2,'#fc4547')
 }
 art.translate(0,bob);
 if(!low){
  box(-8,-13,14,10,ink);box(-6,-12,11,8,cream);
  box(-13,-14,8,10,ink,1);rect(-12,-13,5,7,'#3763ae');rect(-11,-12,4,2,'#53c8e4');rect(-12,-8,3,1,gold);
  let hand=jump||f<2?6:-6;
  line(0,-10,hand,hand>0?-12:-7,ink,5);line(1,-9,hand+1,hand>0?-11:-6,cream,3)
 }
 for(let k=0;k<2;k++){
  let u=-21-k*3,v=-13-k*4+((f+k)%3);
  line(-7,-15,-15,v-1,ink,4);line(-15,v-1,u,v-3,ink,4);line(-7,-14,-14,v, '#f43944',2);line(-14,v,u+1,v-2,'#ff553e',2)
 }
 sprite(pixels,-9,-31);
 box(-7,-15,14,4,ink,1);rect(-6,-14,12,2,'#f32e3c');rect(2,-14,3,1,'#ff9452');
 })
}
function coin(x,y,s,f){
 local(x,y,s,()=>{let w=[7,6,4,2,4,6][Math.floor(f)%6];
 box(-w,-8,w*2+1,17,ink,2);box(1-w,-7,w*2-1,14,'#ff9b16',2);box(2-w,-6,Math.max(1,w*2-3),11,'#ffda39',1);
 if(w>3){rect(-2,-3,4,7,'#ff9224');rect(-1,-3,2,6,'#fff89e');rect(-3,-6,5,1,cream)}
 })
}
// Custom block lettering, each glyph occupies a 15 x 15 cell.
function glyph(ch,c){
 const r=(x,y,w,h)=>rect(x,y,w,h,c);
 const stroke=(x,y,u,v)=>line(x,y,u,v,c,3);
 switch(ch){
  case '막':r(0,0,9,8);art.clearRect(3,2,3,4);r(10,0,3,8);r(13,3,2,3);r(1,10,12,2);r(10,12,3,3);break;
  case '차':r(3,0,4,2);r(0,3,9,2);r(3,5,3,3);stroke(3,7,0,12);stroke(4,7,6,12);r(10,0,3,15);r(13,6,2,3);break;
  case '9':box(0,0,11,10,c,2);art.clearRect(3,3,5,4);r(8,7,3,6);r(1,12,9,3);r(0,11,3,3);break;
  case '0':box(0,0,11,15,c,2);art.clearRect(3,3,5,9);break;
  case '초':r(5,0,5,2);r(1,3,13,2);stroke(6,5,1,7);stroke(6,5,11,7);r(6,9,3,4);r(0,12,15,3);break;
  case '러':r(0,0,9,3);r(6,0,3,8);r(0,6,9,3);r(0,7,3,7);r(0,12,10,3);r(12,0,3,15);r(9,6,4,3);break;
  case '너':r(0,0,3,15);r(0,12,10,3);r(12,0,3,15);r(6,6,6,3);break;
 }
}
function makeLogo(mobile){
 let image=document.createElement('canvas'),old=art;
 image.width=mobile?93:125;image.height=mobile?46:25;
 art=image.getContext('2d');
 const drawRow=(str,y,scale)=>{
  const row=document.createElement('canvas');row.width=125;row.height=15;
  art=row.getContext('2d');let x=0;
  for(let ch of str){
   if(ch===' '){x+=4;continue}
   art.save();art.translate(x,0);glyph(ch,'90초'.includes(ch)?'#ffdc43':'#fffae4');art.restore();x+=('90'.includes(ch)?13:17)
  }
  art=image.getContext('2d');art.imageSmoothingEnabled=false;
  let sx=Math.round((image.width-(x-2)*scale)/2);
  let shape=(col,a,b)=>{
   const tmp=document.createElement('canvas');tmp.width=125;tmp.height=15;let t=tmp.getContext('2d');t.drawImage(row,0,0);
   if(col){t.globalCompositeOperation='source-in';t.fillStyle=col;t.fillRect(0,0,125,15)}
   for(let j=0;j<15;j++)art.drawImage(tmp,0,j,x-2,1,sx+a+1-Math.floor(j/6),y+b+Math.round(j*scale),Math.round((x-2)*scale),Math.round((j+1)*scale)-Math.round(j*scale));
  };
  for(let i=-2;i<=2;i++)for(let j=-2;j<=5;j++)shape(ink,i,j);
  shape('#f28350',0,1);shape(null,0,0);
 };
 if(mobile){drawRow('막차',2,1.24);drawRow('90초 러너',24,1)}else drawRow('막차 90초 러너',2,1);
 art=old;return image
}
const logos=[makeLogo(false),makeLogo(true)];
function homeScene(t){
 station(ground,0,false);
 const narrow=W/H<1.03,logo=logos[+narrow],g=ground;
 const width=Math.round(Math.min(W*(narrow?.94:.79),H*(narrow?.45:1.32)));
 const height=Math.round(width*logo.height/logo.width);
 const logoY=Math.round(g*(narrow?.445:.406)-height*.5);
 art.drawImage(logo,Math.round((W-width)/2),logoY,width,height);
 let scale=2,x=Math.round(W*(narrow?.425:.465));
 let trScale=Math.max(.76,Math.min(H/302,W/240,1.6));
 train(W*.705,g,trScale);
 // Track reflections, speed lines and running dust
 let a=seed(777);
 for(let i=0;i<22;i++){
  let q=(a()+t*.65)%1;
  rect(x-20*scale-q*W*.4,g-a()*23*scale,2+a()*13,1,i%3===0?'#ffc483':'#ffe4ab9c')
 }
 for(let i=0;i<7;i++){
  let q=(i/7+t*.92)%1;
  box(x-16-q*70,g+1-q*8,Math.max(1,8-7*q),Math.max(1,5-4*q),i%2?cream:'#ffd7a6',1)
 }
 rect(x-28,g+3,54,2,'#9f586d');
 cat(x,g+2,scale,t*9);
 for(let j=0;j<3;j++)line(x+scale*(11+j*3),g-29*scale+j*4,x+scale*(13+j*4),g-32*scale+j*4,cream,2);
 let spacing=(W*.68-x-10*scale)/3;
 for(let i=0;i<3&&spacing>12;i++){let cx=x+18*scale+i*spacing,cy=g-18-Math.sin(i)*10;coin(cx,cy,1,t*7+i);if(i===1)spark(cx-6,cy-7,2,cream)}
 for(let s of [-1,1]){
  spark(W/2+s*width*.46,logoY-3,3,'#fff5a6');spark(W/2+s*width*.39,logoY+height+2,2,cream);
 }
}
