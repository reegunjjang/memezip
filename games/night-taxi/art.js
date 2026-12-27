// Pixel scenery and taxi sprites. All coordinates are artwork pixels.
const Art=(()=>{
const dark='#090d25',blue='#263963',cyan='#69edff',gold='#ffb20a',pink='#ff5577',white='#fff7da'
let c,seed
function use(ctx){c=ctx;c.imageSmoothingEnabled=false}
function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
function b(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function l(x,y,X,Y,color,w=1){let n=Math.max(1,Math.abs(X-x),Math.abs(Y-y));for(let i=0;i<=n;i++)b(x+i*(X-x)/n,y+i*(Y-y)/n,w,w,color)}
function p(col,...pts){
 let ys=pts.filter((_,i)=>i%2),n=pts.length
 for(let y=Math.min(...ys);y<Math.max(...ys);y++){
  let a=[]
  for(let i=0;i<n;i+=2){let j=(i+2)%n,y1=pts[i+1],y2=pts[j+1]
   if((y1<=y&&y2>y)||(y2<=y&&y1>y))a.push(Math.round(pts[i]+(y-y1)*(pts[j]-pts[i])/(y2-y1)))}
  a.sort((x,z)=>x-z);for(let i=0;i<a.length;i+=2)b(a[i],y,a[i+1]-a[i],1,col)
 }
}
function oval(x,y,rx,ry,col){for(let i=-ry;i<=ry;i++){let w=Math.round(rx*Math.sqrt(1-i*i/(ry*ry)));b(x-w,y+i,w*2+1,1,col)}}
function grad(y,h,...colors){let g=c.createLinearGradient(0,y,0,y+h);colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g}
function glow(x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');b(x-r,y-r,2*r,2*r,g)}
function check(x,y,n,s,col){for(let i=0;i<n;i++)b(x+i*s,y+i%2*s,s,s,col)}
function star(x,y,col,s=2){b(x-s,y,s*2+1,1,col);b(x,y-s,1,s*2+1,col);b(x,y,1,1,'#fff')}
function taxiLabel(x,y,col){['111011101010111','010010101010010','010011100100010','010010101010010','010010101010111'].forEach((row,i)=>[...row].forEach((v,j)=>{if(v=='1')b(x+j,y+i,1,1,col)}))}
function city(ctx,w,h,horizon,night=0){
 use(ctx);seed=245+night*29
 let mid=w>>1,H=horizon
 b(0,0,w,h,grad(0,H,'#060d27','#102559','#1c5092','#e3678b'))
 for(let i=0;i<w*.45;i++){let x=rand(w),y=rand(H*.72);if(i%27===0)star(x,y,'#a6eaff',1+rand(2));else b(x,y,1,1,['#76a6ee','#4772ae','#e8ffff'][rand(3)])}
 let moonX=mid+Math.round(Math.min(w*.33,H*.87)),moonY=Math.round(H*.22)
 glow(moonX,moonY,31,'#59caff66')
 for(let y=-10;y<=10;y++)for(let x=-10;x<=10;x++)if(x*x+y*y<105&&(x-5)**2+(y+4)**2>94)b(moonX+x,moonY+y,1,1,white)
 for(let i=0;i<w/15;i++){
 let x=rand(w),y=H-rand(H*.53),cw=rand(46)+9
 for(let j=0;j<6;j++)b(x+rand(cw)-cw/2,y+rand(5),rand(cw),rand(3)+1,'#74bbff1c')
 }
 for(let k=0;k<3;k++){
 for(let x=-12;x<w;){
 let W=rand(12+k*8)+6+k*4,Y=H-5-rand(20)-Math.round((.06+.14*Math.min(1,Math.abs(x-mid)/(w*.32)))*H*rand(150)/100)
 if(k===2)Y+=10
 let col=['#614d83','#293f72','#111e44'][k]
 b(x,Y,W,H-Y,col);b(x+1,Y-2,W*.55,2,col)
 if(rand(3)===0){b(x+3,Y-8,1,8,col);b(x+3,Y-9,1,1,pink)}
 b(x,Y,1,H-Y,['#ae698d','#676da1','#1f4574'][k])
 for(let yy=Y+3;yy<H;yy+=3)for(let xx=x+2;xx<x+W-2;xx+=3)if(rand(4)===0)b(xx,yy,rand(2)+1,1,['#ffa878','#f47088','#67d5ef','#3884ce','#41629c'][rand(5)])
 x+=W+rand(3)-1
 }}
 // Radio tower
 let t=mid-Math.round(Math.min(w*.32,H*.9)),ty=H-Math.round(H*.58)
 p('#172046',t-7,H,t-1,ty+14,t+2,ty+14,t+7,H)
 l(t+1,ty+16,t+5,H,'#f06286');b(t-1,ty-14,2,26,'#25417a')
 for(let j=0;j<4;j++)b(t-1,ty-12+j*5,2,2,'#ff915f')
 b(t-4,ty+6,8,13,'#122247');b(t-7,ty+8,14,7,blue);b(t-7,ty+9,14,2,pink);b(t-6,ty+13,12,1,cyan)
 glow(t,ty-14,6,'#ff365dac');star(t,ty-14,pink,1)
 // Near buildings, neon signs and roof details
 for(let flip=0;flip<2;flip++){
 c.save();if(flip){c.translate(w,0);c.scale(-1,1)}
 let x=-7
 while(x<w*.23){
 let W=19+rand(22),Y=H-Math.round((.23+rand(25)/100+.35*(1-x/(w*.23)))*H)
 let accent=[cyan,'#fd578c','#398aff','#ff9b6e'][rand(4)]
 b(x,Y,W,H-Y,'#0b1331');b(x,Y,W,2,'#274681');b(x+W-5,Y,5,H-Y,'#172c54')
 b(x+3,Y-5,8,5,'#0c1739');b(x+W-6,Y,1,H-Y,accent)
 if(rand(3)){b(x+6,Y-14,1,11,dark);b(x+6,Y-14,1,1,pink)}
 for(let j=Y+5;j<H-3;j+=5){
 if(rand(5)===0)b(x+2,j,W-10,1,accent)
 else for(let i=x+3;i<x+W-9;i+=4)b(i,j,2,2,rand(5)?'#233964':rand(2)?'#519cec':'#fcb78d')
 }
 if(x+W<w*.24&&W>24){
 let xx=x+W-12,yy=Y+8
 b(xx-1,yy-1,13,33,dark);b(xx,yy,11,31,accent);b(xx+1,yy+1,9,29,'#131d41')
 c.save();c.translate(xx+5,yy+7);if(flip)c.scale(-1,1)
 c.fillStyle=accent;c.font='bold 8px sans-serif';c.textAlign='center';c.textBaseline='middle'
 ;[...['별빛길','밤식당','달다방','야시장'][rand(4)]].forEach((v,i)=>c.fillText(v,0,i*9));c.restore()
 glow(xx+5,yy+15,23,accent+'38')
 }
 x+=W-1
 }
 c.restore()
 }
 for(let i=0;i<w;i+=3)b(i,H-1-rand(4),2,1,rand(3)?'#65b3ff':'#ffb453')
}
function river(ctx,w,h,Y){
 use(ctx);seed=4
 b(0,Y,w,h-Y,grad(Y,h-Y,'#123665','#071431','#050e20'))
 for(let x=0;x<w;x+=rand(11)+3){
  let col=['#fc7e8a','#58c1f9','#ffad5b','#568fff'][rand(4)]
  for(let j=0;j<26;j++){
   let z=rand(100)/100
   b(x+rand(8)-4,Y+z*z*(h-Y),2+rand(7),1,col+(j<6?'85':'32'))
  }
 }
}
function avenue(ctx,w,h,Y){
 use(ctx);seed=203
 b(0,Y,w,h-Y,grad(Y,h-Y,'#212e57','#0d1838','#080e22'))
 b(0,Y,w,8,'#0c1434');b(0,Y,w,1,'#92cfff');b(0,Y+3,w,1,'#235b98');b(0,Y+7,w,1,'#f5689c')
 for(let x=0;x<w;x+=23)b(x,Y-1,2,9,'#161b3a')
 for(let i=0;i<140;i++){
 let x=rand(w),y=Y+9+rand(h-Y)
 b(x,y,rand(45)+3,1,['#36529b55','#339bee36','#fe477d26'][rand(3)])
 }
 for(let side of [-1,1]){let x=w/2+side*Math.min(w*.385,154)
 b(x,Y-55,2,55,dark);l(x,Y-55,x-side*11,Y-62,dark,2);b(x-side*11-(side==1?10:0),Y-62,11,3,dark)
 glow(x-side*15,Y-59,19,'#74d7ff99');b(x-side*15-4,Y-60,9,2,'#e1ffff')
 }
 for(let x=-10;x<w;x+=62)b(x,Y+18,42,2,'#6797d8')
 for(let x=-18;x<w;x+=113)p('#4a72aa',x,Y+47,x+64,Y+47,x+59,Y+50,x-5,Y+50)
}
function wheel(x,y,r){
 oval(x+4,y,r+1,r+1,dark);oval(x,y,r,r+1,'#070b1e')
 oval(x,y,r-2,r-2,'#344467');oval(x,y,r-3,r-3,'#0a1026')
 oval(x,y,r-5,r-5,'#9db6cf');oval(x,y,r-6,r-6,'#2e4066')
 for(let i=0;i<6;i++){let a=i*Math.PI/3;l(x,y,x+Math.round((r-6)*Math.cos(a)),y+Math.round((r-6)*Math.sin(a)),'#e2edf4',2)}
 oval(x,y,3,3,dark);b(x-1,y-1,3,3,gold)
}
function cat(x,y,s=1){
 c.save();c.translate(x,y);c.scale(s,s)
 p(dark,-9,1,-9,-9,-4,-6,4,-6,9,-10,9,4,5,8,-6,8,-10,4)
 p(white,-8,1,-8,-7,-4,-5,4,-5,8,-8,8,4,4,7,-5,7,-9,4)
 b(-7,-5,2,2,pink);b(5,-5,2,2,pink)
 b(-7,-1,16,2,dark);b(-6,0,6,3,dark);b(2,0,6,3,dark);b(-5,0,2,1,cyan);b(3,0,2,1,cyan)
 b(0,3,2,1,'#ab4c38');b(-2,5,2,1,dark);b(2,5,2,1,dark);c.restore()
}
function car(ctx,x,y,scale){
 use(ctx);c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale)
 oval(85,72,86,7,'#05081a');oval(145,61,10,13,dark)
 // silhouette
 p(dark,1,43,4,29,12,28,32,14,40,12,96,10,108,13,130,31,161,37,170,44,172,62,166,68,118,71,9,63,0,56)
 p('#df520e',2,43,6,30,14,30,36,14,95,12,106,14,129,32,160,39,168,44,169,62,163,66,117,68,9,61,2,55)
 p(gold,3,42,6,31,14,31,38,14,98,12,106,15,128,32,159,39,167,44,168,54,116,61,4,52)
 p('#ffdf36',5,32,33,16,45,13,99,12,106,14,125,32,158,38,165,42,114,45)
 p('#fff38a',17,29,35,15,42,14,98,12,105,14,43,16,34,18)
 // windshield
 p(dark,17,31,36,17,49,16,101,15,107,18,125,34,80,35)
 p('#174273',23,30,39,18,48,18,43,31)
 p('#142b53',48,31,53,18,66,18,74,32)
 p('#215886',74,17,101,17,120,32,83,32)
 p('#102648',77,20,103,19,117,31,84,32)
 p('#359ec4',24,30,40,18,45,18,30,30)
 p('#3f96b6',55,18,61,18,50,31,48,31)
 p('#54c8d5',79,18,85,18,91,29,88,29)
 p('#387398',104,19,118,31,115,31,103,20)
 cat(98,25)
 b(99,30,11,2,dark);b(102,29,5,1,dark);b(97,30,3,2,white);b(109,30,3,2,white)
 // roof lamp
 b(53,10,28,3,dark);b(56,1,23,10,dark);b(55,4,25,7,dark);b(57,3,21,7,'#fffca9');b(57,3,4,7,gold);taxiLabel(62,4,dark)
 l(19,27,10,14,dark);b(9,13,2,2,pink)
 // paintwork
 p('#ff8611',5,39,82,42,111,50,112,61,5,53)
 p('#ffba09',4,36,81,37,104,42,102,55,4,49)
 l(5,33,80,36,'#fffca9',2);l(7,53,78,59,'#ffcd18',2);l(39,59,77,62,dark,2)
 for(let X of [44,77])l(X,36,X-2,58,'#b9531a')
 for(let X of [28,52])b(X,37,7,2,dark)
 for(let i=0;i<18;i++)b(7+i*4,40+Math.floor(i*.26)+i%2*4,4,4,'#171629')
 b(73,31,11,5,dark);b(74,31,8,2,'#ffe948')
 p(dark,1,36,12,36,16,43,1,42);b(2,37,9,4,'#ff254d');b(2,37,8,1,'#ffddd3')
 for(let [X,Y,r] of [[25,59,12],[94,64,14]]){
 oval(X,Y-2,r+2,r+2,'#bf4a18');oval(X,Y-1,r+1,r+1,dark);wheel(X,Y,r)
 }
 p('#fff381',90,36,127,35,156,39,165,43,117,44)
 l(112,42,159,42,'#fffde5');l(116,45,166,44,'#ea7812')
 // chrome, lamps and grille
 p(dark,109,46,168,45,170,53,115,56)
 b(114,48,15,5,white);b(158,47,10,4,white)
 b(114,48,3,4,'#ffad28');b(133,48,22,1,'#6599b8');b(133,51,22,1,'#43709c')
 b(142,48,4,3,'#b3dbea')
 p(dark,111,58,170,55,169,62,164,65,118,68,110,65)
 l(113,58,166,56,'#95bbd7',2);l(114,65,165,62,'#485e82')
 b(134,57,19,8,dark);b(136,58,15,5,'#ffd548')
 for(let i=0;i<5;i++)b(138+i*2,59,1,3,dark)
 b(117,60,6,2,'#ffad34');b(160,58,5,2,'#ffad34')
 for(let X of [122,163]){
 glow(X,49,16,'#fff282bb');star(X,49,'#ffffe7',4)
 p('#fffdbc25',X,48,X+89,39,X+93,59,X,51)
 }
 glow(6,38,11,'#ff07448c')
 c.restore()
}
function lettering(text,x,y,unit,colors){
 let width=0
 const pixels=[]
 function rect(a,d,w,h){for(let i=0;i<w;i++)for(let j=0;j<h;j++)pixels.push([width+a+i,d+j])}
 function diag(a,d,n,dir){for(let i=0;i<n;i++)rect(a+i*dir,d+i,3,2)}
 for(let ch of text){
  switch(ch){
   case 'K':rect(0,0,4,15);for(let i=0;i<15;i++)rect(3+Math.abs(i-7),i,4,1);break
   case '-':rect(0,6,8,3);width-=7;break
   case '택':rect(0,0,3,9);for(let i of [0,3,7])rect(1,i,6,2);rect(8,0,3,9);rect(10,3,3,2);rect(12,0,3,9);rect(1,10,14,2);rect(12,12,3,3);break
   case '시':rect(4,0,3,9);diag(4,7,5,-1);diag(5,7,5,1);rect(0,12,3,2);rect(9,12,3,2);rect(12,0,3,15);break
   case '심':rect(4,0,3,4);diag(4,3,5,-1);diag(5,3,5,1);rect(12,0,3,8);rect(1,9,14,2);rect(1,13,14,2);rect(1,11,3,2);rect(12,11,3,2);break
   case '야':rect(11,0,3,15);rect(13,2,3,3);rect(13,9,3,3);rect(2,1,6,3);rect(2,11,6,3);rect(0,3,3,9);rect(7,3,3,9);break
   case '할':rect(3,0,5,1);rect(0,1,10,2);rect(1,4,3,3);rect(6,4,3,3);rect(2,3,6,1);rect(2,7,6,1);rect(11,0,3,8);rect(13,3,3,2);rect(1,9,13,1);rect(11,10,3,2);rect(1,11,13,1);rect(1,12,3,2);rect(1,13,14,2);break
   case '증':rect(1,0,13,2);for(let i=0;i<4;i++){rect(5-i,2+i,4,1);rect(6+i,2+i,4,1)}rect(0,6,15,2);rect(3,9,9,2);rect(1,10,3,4);rect(11,10,3,4);rect(3,13,9,2);break
   case '질':rect(0,0,11,2);diag(4,2,5,-1);diag(5,2,5,1);rect(12,0,3,8);rect(1,9,14,1);rect(12,10,3,2);rect(1,11,14,1);rect(1,12,3,2);rect(1,13,14,2);break
   case '주':rect(1,0,13,3);for(let i=0;i<5;i++){rect(5-i,3+i,4,1);rect(6+i,3+i,4,1)}rect(0,9,15,3);rect(6,11,3,4);break
   default:width-=13
  }width+=18
 }
 width-=3
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(unit,unit)
 for(let [off,pad,col] of [[1.6,1.2,dark],[1,.12,colors[2]],[0,.05,colors[1]],[0,0,null]]){
 for(let [a,d] of pixels){c.fillStyle=col||colors[d>=10?1:0];let x=a-width/2+Math.floor((15-d)/5)-1
 let L=Math.round((x-pad)*unit),T=Math.round((d+off-pad)*unit)
 c.fillRect(L/unit,T/unit,(Math.round((x+1+pad)*unit)-L)/unit,(Math.round((d+1+off+pad)*unit)-T)/unit)}
 }
 c.restore()
}
function logo(ctx,x,y,s){
 use(ctx);c.save();c.translate(x,y);c.scale(s,s)
 for(let dir of [1,-1]){
 c.save();c.scale(dir,1)
 for(let i=0;i<6;i++)for(let j=0;j<4;j++)if((i+j)%2===0)b(73+i*4-j,9+j*4-Math.floor(i/2),4,4,j<2?'#fffbdf':'#8cb8da')
 b(117,39,14,3,'#ff6a27');b(119,34,20,3,'#ffcf30');b(114,44,10,3,'#e93a28')
 c.restore()
 }
 lettering('K-택시',0,-7,2,['#ffffff','#bfebff','#194475'])
 lettering('심야 할증 질주',0,32,2,['#ffe03b','#ffb318','#9e3610'])
 star(-63,-7,white,3);star(114,31,white,3);star(-113,57,white,2)
 c.restore()
}
function cover(ctx,w,h){
 use(ctx);let Y=Math.round(h*.608)
 city(ctx,w,h,Y);avenue(ctx,w,h,Y)
 let scale=Math.min(h/300,w/256)
 let x=Math.round(w/2),y=Math.round(h*.584-29*scale)
 for(let i=0;i<20;i++){let xx=rand(w*.34),yy=y+rand(40*scale)+22*scale;b(xx,yy,rand(w*.26),1,rand(2)?'#ff4669aa':'#459dff88')}
 glow(x,Y,77,'#f8784455')
 car(ctx,x-88*scale,y,scale)
 logo(ctx,x,Math.round(h*.277-29*scale),scale)
}
function rear(ctx,x,y,s,color=gold,brake=false){
 use(ctx);c.save();c.translate(Math.round(x),Math.round(y));c.scale(s,s)
 oval(0,-1,33,4,'#06091caa')
 b(-25,-11,9,12,dark);b(16,-11,9,12,dark)
 p(dark,-27,-4,-27,-20,-22,-22,-17,-32,17,-32,23,-22,27,-20,27,-4)
 p(color,-25,-6,-25,-20,-20,-22,-16,-30,16,-30,21,-22,25,-20,25,-6)
 p('#101c3a',-18,-21,-15,-29,15,-29,18,-21)
 p('#28507b',-16,-23,-14,-28,4,-28,-3,-23)
 b(-24,-19,48,2,'#ffffff80');b(-27,-10,54,4,dark);b(-26,-10,52,1,'#a6c8dd')
 b(-7,-12,14,6,dark);b(-6,-11,12,4,'#ffdc64')
 for(let X of [-24,13]){b(X,-16,11,5,dark);b(X+1,-15,9,3,brake?'#ffded9':'#ff2746');glow(X+5,-14,brake?16:8,brake?'#ff2146e0':'#ff1e4844')}
 if(color===gold){b(-10,-39,20,9,dark);b(-9,-38,18,7,'#ffffc6');taxiLabel(-7,-37,dark);check(-9,-16,9,2,dark)}
 c.restore()
}
return {cover,river,city,avenue,car,rear,cat,logo,check,glow,star,use,b,l,p,oval,grad}
})()
