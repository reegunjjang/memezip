// Original sprites. One unit in the room is one pixel on the 360 x 164 grid.
const Art = (() => {
let ctx, ox, oy, seed
const ink='#171633', dark='#302140', cream='#fff3cc', white='#fff9e6', trim='#d5a0a0', peach='#fdd4a8'
function init(c,x=0,y=0){ctx=c;ox=x;oy=y;seed=91}
function r(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x+ox),Math.round(y+oy),w,h)}
function rand(n){seed=(1664525*seed+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
function ellipse(x,y,a,b,col){
 for(let i=-b;i<=b;i++){
  let t=Math.round(a*Math.sqrt(1-i*i/((b+.3)*(b+.3))))
  r(x-t,y+i,t*2+1,1,col)
 }
}
function oval(x,y,a,b,c,k=2){ellipse(x,y,a,b,ink);ellipse(x,y,a-k,b-k,c)}
function box(x,y,w,h,c,k=2){r(x+k,y,w-2*k,h,c);r(x,y+k,w,h-2*k,c)}
function star(x,y,s,c){r(x-s,y,2*s+1,1,c);r(x,y-s,1,2*s+1,c);if(s>=3)r(x-1,y-1,3,3,c)}
function room(c,x,y,width,hue=0){
 init(c,x,y)
 r(-width,0,width*2,164,'#1b2448')
 const sky=['#172758','#253769','#284680','#355e9e','#567bb5','#827fba','#c289b1']
 for(let j=0;j<7;j++)r(-78,0+j*15,141,16,sky[j])
 if(hue>0)r(-78,0,141,106,'rgba(255,130,86,'+hue+')')
 for(let i=0;i<110;i++)r(rand(136)-76,rand(80),1,1,['#f0edef','#a5bcff','#6683bf'][rand(3)])
 star(-46,27,3,cream);star(18,11,2,white);star(-70,12,2,white);star(49,40,2,white)
 ellipse(36,21,10,10,'#f4b969');ellipse(36,20,10,10,'#fff1a4');ellipse(40,16,9,9,sky[1])
 for(let i=0;i<3;i++){
  for(let xx=-78;xx<60;){
   let w=rand(11)+7,t=rand(25)+54+11*i
   r(xx,t,w,110-t,['#505f96','#313f76','#242d5b'][i])
   if(rand(3)===1)r(xx+4,t-6,1,6,'#435180')
   for(let a=xx+2;a<xx+w-1;a+=4)for(let b=t+3;b<102;b+=5)if(rand(3))r(a,b,2,2,rand(6)?'#8294c0':'#ffdc91')
   xx+=w+1
  }
 }
 for(let i of [-81,-23,59]){r(i,0,6,105,ink);r(i+1,0,2,102,'#3f4670')}
 r(-80,104,144,5,ink);r(-80,105,144,2,'#546292')
 for(let i=0;i<4;i++){
  r(-width,0+i*3,width+65,3,['#161933','#27294a','#30375b','#191c38'][i])
  r(-78,3+i*3,141,3,sky[0])
 }
 for(let n=0;n<2;n++){
  const sx=n?65:-width, end=n?width:-81
  r(sx,0,end-sx,126,'#131832')
  for(let sy=16;sy<144;sy+=35){
   for(let xx=sx;xx<end-3;){
    let w=rand(6)+4,h=rand(12)+17
    let color=['#385074','#464474','#834262','#56577c','#36456f','#457182','#915264','#96634d'][rand(8)]
    r(xx,sy-h,w,h,color);r(xx+1,sy-h,1,h,'#ffffff20')
    r(xx+1,sy-4,w-2,1,'#fbd4a260')
    if(rand(2)){r(xx+1,sy-h+4,w-2,3,'#fff9d04d');r(xx+1,sy-h+9,w-2,1,'#ffe8ab4d')}
    xx+=w+1
   }
   r(sx,sy,end-sx,7,ink);r(sx,sy,end-sx,4,'#473454');r(sx,sy,end-sx,1,'#925968')
  }
  r(n?sx:end-4,0,4,125,'#533857')
 }
 // lamp, jointed arm and warm pool of light
 for(let i=0;i<29;i++){
  r(67+Math.floor(i*.7),28+i*2,7,5,ink);r(69+Math.floor(i*.7),28+i*2,3,5,'#69759a')
  r(85-Math.floor(i*.28),83+i*2,7,4,ink);r(87-Math.floor(i*.28),83+i*2,3,4,'#626884')
 }
 oval(87,85,5,5,'#75678a')
 for(let i=0;i<97;i++)r(43-i*.65,41+i,30+Math.floor(i*.77),1,'rgba(255,193,80,.16)')
 box(53,21,17,14,ink);r(56,23,12,9,'#e5a453')
 for(let i=0;i<14;i++){
  let d=Math.floor(i*.86)
  r(52-d,27+i,18+d*2,3,ink);if(i>1)r(54-d,27+i,14+d*2,2,'#f29945');if(i>1)r(54-d,27+i,9+d,2,'#ffcc59')
 }
 box(38,40,46,9,ink);r(40,42,42,5,'#ffed9d');r(43,42,24,3,white)
 ellipse(60,48,7,3,'#fff5ad')
 // desk
 r(-width,127,width*2,38,ink);r(-width,129,width*2,28,'#a95652');r(-width,129,width*2,2,'#ffca79')
 for(let i=0;i<28;i++){let d=68+Math.floor(1.3*i);r(-d,129+i,d*2,1,i>23?'#dc8154':'#efa463')}
 for(let i=0;i<80;i++)r(rand(width*2)-width,131+rand(25),rand(15)+2,1,rand(2)?'#78324b40':'#ffdc8340')
 r(-width,157,2*width,2,'#ffbe70');r(-width,159,2*width,3,'#7c3946')
 // books with ribbon
 function book(x,y,w,h,col){
  box(x,y,w,h,ink);r(x+2,y+2,w-4,h-4,col);r(x+6,y+3,w-8,h-6,'#ffd89e')
  r(x+6,y+4,w-8,1,'#ffc480');r(x+10,y+h-4,w-12,1,'#d18562');r(x+2,y+2,2,h-5,'#ffffff42')
 }
 book(-114,123,58,13,'#528bb4');book(-119,112,56,11,'#e26360');book(-110,99,52,13,'#69b795')
 r(-77,105,5,12,'#ad3855');r(-76,105,3,10,'#f76d69')
 // succulent
 box(-103,84,21,15,ink);r(-101,86,17,10,'#a45855');r(-100,87,12,9,'#e5825f');r(-104,84,23,4,ink);r(-103,85,21,2,'#ffba71')
 for(let i of [-1,1,0]){oval(-92+i*6,72+Math.abs(i)*5,5,10,'#3c8878',1);r(-94+i*6,66+Math.abs(i)*5,3,10,'#71c688')}
 // chair
 box(-42,79,85,55,ink,8);box(-39,82,79,46,'#743957',7);box(-39,84,79,43,'#462942',7)
}
function bunny(c,x,y,pose,t,motion=true){
 init(c,x,y)
 const blink=motion&&t%4.6>4.38, sleepy=pose==='tired'||pose==='lost', happy=pose==='won'||pose==='stretch'
 let dy=(motion&&Math.sin(t*2.6)>0?1:0)+(sleepy?4:0)-(happy?4:0)
 // hoodie
 oval(0,122,40,24,'#427eb3');oval(0,113,42,14,'#609dda');ellipse(0,112,36,12,'#305686')
 r(-5,118,2,15,'#daf4f8');r(5,118,2,15,'#daf4f8')
 oy+=dy
 // asymmetrical ears
 oval(-21,48,12,29,trim);ellipse(-21,47,10,26,cream);ellipse(-22,47,9,25,white)
 ellipse(-22,47,5,19,'#fa9e91');ellipse(-22,49,4,16,'#ffb4a5')
 oval(22,50,12,25,trim);ellipse(22,49,10,22,cream);ellipse(21,48,9,21,white)
 ellipse(22,50,5,17,'#ffab98')
 // head
 oval(0,84,45,35,trim,3);ellipse(0,82,42,33,peach);ellipse(-1,80,41,31,white)
 ellipse(25,86,16,16,cream);ellipse(-24,86,16,16,white)
 // tied headband
 for(let i=0;i<19;i++){
  let v=Math.floor(i*.45)
  r(36+i,60-v,1,7,ink);r(36+i,62-v,1,3,'#f35d5b')
  r(39+i,62+v,1,7,ink);r(39+i,64+v,1,3,'#fe7967')
 }
 for(let i=-40;i<=40;i++){
  let top=53+Math.floor(i*i/180)
  r(i,top,1,12,dark);r(i,top+2,1,8,'#e14851');r(i,top+2,1,5,'#ff6a57');r(i,top+2,1,1,'#ffab73')
 }
 r(-5,56,10,6,cream);r(-3,58,6,2,'#ee5653')
 for(let i of [-1,1]){
  let ex=i*17
  ellipse(i*27,95,7,4,'#ffa68e')
  for(let a=-1;a<=1;a++) r(i*27+a*4,94,1,3,'#ed796f')
  if(happy){r(ex-6,83,12,3,dark);r(ex-3,81,6,2,dark);r(ex-7,85,3,3,dark);r(ex+4,85,3,3,dark)}
  else if(blink||pose==='lost'){r(ex-6,86,12,3,dark)}
  else{
   let low=sleepy||pose==='idle'
   r(ex-6,low?83:78,12,3,dark);r(ex-4,low?85:80,8,low?5:10,ink)
   r(ex-3,89,6,2,ink);r(ex-2,low?85:80,2,2,white)
   if(low){r(ex-5,93,10,1,'#d59886');r(ex-4,95,7,1,peach)}
   r(ex-4,74,8,2,dark);r(ex-i*4,72,3,3,dark)
  }
 }
 if(happy){ellipse(0,95,5,5,ink);ellipse(0,97,3,2,'#ed7674')}
 else if(sleepy){ellipse(0,98,4,4,dark);r(-2,99,5,2,'#dd8070')}
 else {r(-5,96,4,2,ink);r(2,96,4,2,ink);r(-2,94,5,2,ink)}
 if(!happy){box(31,72,6,10,'#3984ba');r(33,72,2,3,'#a2f4f5');r(32,76,4,4,'#6dcef3')}
 oy-=dy
 // notebook
 for(let i=0;i<20;i++){
  let w=39+Math.floor(i*.8)
  r(-w,132+i,w*2,4,ink)
  for(let s of [-1,1]){
   let start=s<0?-w+3:1
   r(start,131+i,w-4,2,i===19?'#e1a269':cream)
   if(i%4===2)r(start+4,131+i,w-14,1,'#cda68b')
  }
 }
 r(-36,139,24,2,'#ffa67d');r(6,143,28,2,'#f4d34a');r(7,147,5,9,'#e4474c')
 let a=pose==='stretch'?29:0, shift=pose==='write'?5:0
 for(let s of [-1,1]){
  oval(33*s,128-a,15,11,'#3d79be');ellipse(33*s,126-a,12,7,'#7fbfee')
  oval(26*s+(s<0?shift:0),130-a,10,10,peach);ellipse(26*s+(s<0?shift:0),128-a,8,7,white)
 }
 if(!a){
  for(let i=0;i<=27;i++){
   let xx=-37+Math.floor(i*.82)+shift
   r(xx-2,111+i,9,3,ink);r(xx,111+i,5,2,i<5?'#ff7978':i>23?'#ffdda2':'#f7b02c')
   if(i>=5&&i<24)r(xx+1,111+i,2,1,'#fff78c')
  }
  r(-14+shift,140,4,2,ink);ellipse(-26+shift,129,5,5,peach);ellipse(-27+shift,128,5,4,white)
 }
 // cup with heart
 let cy=pose==='coffee'?102:141,cx=pose==='coffee'?9:63
 box(cx+6,cy-19,13,15,ink);box(cx+6,cy-17,11,11,cream);r(cx+10,cy-15,4,6,'#b9674e')
 box(cx-12,cy-22,25,24,ink,3);r(cx-10,cy-19,21,17,'#da8068');r(cx-10,cy-19,17,17,'#ffdc98')
 oval(cx,cy-20,12,4,cream,1);ellipse(cx,cy-20,9,2,'#6f3434')
 for(let i=0;i<4;i++)r(cx-4+i,cy-12+i,8-i*2,1,'#e84b4f')
 r(cx-4,cy-14,3,2,'#e84b4f');r(cx+1,cy-14,3,2,'#e84b4f')
 for(let j=0;j<2;j++)for(let i=0;i<11;i++)r(cx-5+j*8+Math.round(Math.sin(i*.55+t*3+j)),cy-28-i-j*4,2,1,'#fff8ccaa')
 if(pose==='idle'||sleepy){
  for(let j=0;j<3;j++){
   let z=-59+j*8,v=54-j*13+(motion?Math.round(Math.sin(t*2+j)*2):0),s=j===2?2:1
   for(let k=0;k<5;k++)r(z+(4-k)*s,v+k*s,s+1,s+1,'#b3e8ff')
   r(z,v,6*s,s+1,'#b3e8ff');r(z,v+4*s,6*s,s+1,'#b3e8ff')
  }
 }
 star(-54,85,3,'#ffda75');star(48,110,2,cream)
}
return {room,bunny,star,init}
})()
