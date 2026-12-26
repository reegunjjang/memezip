'use strict';
const ink='#132039',milk='#fff9e9',red='#ff4332',gold='#ffcf22',mint='#32e5bc',blue='#168ccb';
const view=document.getElementById('view'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
let c=view.getContext('2d'),W,H,D,cover;
function art(w,h,fn,ratio=1){
 const a=document.createElement('canvas'),old=c;a.width=Math.ceil(w*ratio);a.height=Math.ceil(h*ratio);c=a.getContext('2d');c.scale(ratio,ratio);init();fn();c=old;return a
}
function init(){c.lineJoin=c.lineCap='round';c.textBaseline='middle';c.textAlign='center'}
function place(x,y,s=1,r=0){c.save();c.translate(x,y);c.scale(s,s);if(r)c.rotate(r)}
function pop(){c.restore()}
function fill(f,b,t,p){if(f){c.fillStyle=f;p?c.fill(p):c.fill()}if(b){c.strokeStyle=b;c.lineWidth=t;p?c.stroke(p):c.stroke()}}
function path(d,f,b,t=4){fill(f,b,t,new Path2D(d))}
function rect(x,y,w,h,f,r=0,b,t=3){if(!b&&!r){c.fillStyle=f;c.fillRect(x,y,w,h);return}c.beginPath();c.roundRect(x,y,w,h,r);fill(f,b,t)}
function oval(x,y,w,h,f,b,t=4){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);fill(f,b,t)}
function line(x,y,a,d,col,t=3){c.beginPath();c.moveTo(x,y);c.lineTo(a,d);fill(null,col,t)}
function label(str,x,y,size,color,b,t=3,max=2000){c.font='1000 '+size+'px system-ui,"Noto Sans CJK KR",sans-serif';if(b){c.lineWidth=t;c.strokeStyle=b;c.strokeText(str,x,y,max)}c.fillStyle=color;c.fillText(str,x,y,max)}
function grad(y,h,a,b){let g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function spark(x,y,s,f=gold){place(x,y,s);path('M0 -25 Q2 -3 19 0 Q2 2 0 25 Q-3 2 -19 0 Q-2 -2 0 -25',f,ink,3);pop()}
function light(x,y,s,on=2){
 place(x,y,s);rect(-86,-32,172,64,'#425471',18,ink,6);rect(-80,-26,160,49,ink,13)
 for(let i=0;i<3;i++){let x=(i-1)*53;oval(x,0,21,21,on===i?[red,gold,mint][i]:'#35405a');oval(x-6,-7,8,5,on===i?'#fff9':'#ffffff20')}
 pop()
}
function bowl(x,y,s){
 place(x,y,s);path('M-35 -3 Q-30 24 -12 25 L-12 30 H12 V25 Q30 24 35 -3 Z',milk,ink,4)
 oval(0,-4,35,9,red,ink);path('M-18 -6 Q-24 -15 -10 -18 T-9 -34 M3 -9 Q-2 -18 9 -20 T10 -36',null,milk,5)
 line(11,-6,36,-35,ink,4);line(18,-5,44,-29,ink,4);path('M-27 8 Q0 19 27 8',null,red,4);pop()
}
function hero(){
 // Delivery case and rack
 place(369,239,1,.14)
 rect(-71,-75,151,170,'#d82925',18,ink,9);rect(-71,-75,110,165,red,15,ink,6)
 rect(-78,-80,161,33,'#fa5942',10,ink,7);line(-66,-69,23,-69,'#ffb78c',6);rect(37,-80,46,33,'#b92527',8,ink,5)
 rect(53,-28,14,74,gold,5,ink,4);bowl(-11,14,1.08);pop()
 path('M263 327 L442 344 L407 370 L247 359Z','#697592',ink,9)
 oval(359,402,48,63,ink);oval(372,404,26,44,'#47526a');oval(374,405,13,22,ink)
 path('M195 340 Q303 301 390 340 L368 397 L285 448 L182 433 Z',red,ink,9)
 path('M238 403 L343 393 Q353 425 274 447 L191 435 Z','#a52126',ink,6)
 path('M321 357 L358 354 M315 369 L351 366',null,ink,6)
 // Wind-blown scarf
 path('M263 205 Q327 107 405 128 Q460 143 493 86 L486 127 L515 136 Q441 189 376 166 Q337 161 295 227Z',gold,ink,8)
 path('M321 170 Q356 137 409 150 Q459 158 484 130',null,'#ff9320',6)
 path('M163 209 Q267 171 310 235 L340 314 Q331 357 267 356 L197 304Z','#1cc7b3',ink,9)
 path('M281 274 Q305 270 326 253 L343 311 Q306 339 278 322Z','#068792')
 path('M281 325 Q344 316 336 357 L302 407 L243 394 L252 344Z','#43577a',ink,8)
 path('M250 370 L295 385 Q319 411 298 427 L232 411 Q211 387 250 370Z',milk,ink,8)
 line(252,390,279,397,red,6)
 // Ears and racing helmet
 place(198,127,1,-.14)
 path('M-116 -43 Q-145 -123 -124 -126 Q-99 -128 -63 -91 M54 -93 Q110 -146 116 -113 L119 -41', '#ffae45',ink,9)
 path('M-112 -67 L-117 -108 L-81 -84 M73 -83 L102 -110 L107 -62','#ff7959')
 path('M-132 10 Q-139 -100 -32 -115 Q93 -134 128 -47 Q150 -1 127 55 L80 81 L-100 66Z',red,ink,9)
 path('M6 -114 Q102 -80 85 42 L126 40 Q156 -78 42 -111Z','#cf2825')
 path('M-45 -111 Q-79 -86 -71 -27 L-29 -38 Q-35 -83 2 -115Z',milk)
 path('M-97 -71 Q-88 -88 -71 -93 M-102 -58 L-104 -54',null,'#ffbda3',9)
 path('M-119 -10 Q-130 10 -120 41 Q-140 64 -116 83 Q-72 118 20 109 Q94 104 96 55 L85 -22Z','#ffac3a',ink,8)
 path('M-117 52 Q-101 31 -79 41 Q-48 64 -16 39 Q24 12 72 55 Q78 89 24 102 Q-84 118 -114 79Z',milk)
 path('M-114 8 L-91 17 L-116 22 M67 16 L42 25 L73 32 M66 40 L46 46 L65 53','#cf611f')
 oval(103,18,33,47,'#303954',ink,8);oval(108,14,19,29,'#70829e',ink,5)
 path('M-143 -24 Q-29 -63 82 -32 L94 -9 Q-45 -18 -139 9 Q-166 13 -143 -24Z','#cc2528',ink,9)
 path('M-138 -17 Q-82 -39 -33 -37',null,'#ff7760',6)
 path('M-95 12 L-70 19 M-33 17 L-2 6',null,ink,8)
 oval(-79,29,8,15,ink);oval(-20,29,9,16,ink);oval(-81,24,3,4,'white');oval(-22,24,3,4,'white')
 path('M-60 46 Q-50 40 -42 46 L-51 53Z',ink,ink,3)
 path('M-51 53 Q-60 70 -71 59 M-51 53 Q-44 69 -31 58',null,ink,5)
 oval(-98,50,12,6,'#ff8569');oval(9,49,15,7,'#ff8569')
 path('M-105 59 L-145 51 M-102 71 L-143 77 M22 58 L58 51 M24 70 L58 78',null,ink,5)
 pop()
 // handlebars, paws and scooter
 path('M73 290 L42 235 M251 273 L282 196',null,ink,10)
 oval(37,225,23,17,'#a9edff',ink,7);oval(289,190,25,18,'#a9edff',ink,7)
 line(42,278,275,281,ink,20)
 oval(67,273,26,24,'#ffb441',ink,7)
 path('M306 236 Q342 252 316 281 L275 305 L242 265Z','#19c5b0',ink,8)
 oval(260,278,31,26,'#ffb441',ink,8);path('M248 282 l-3 11 M262 284 l-2 12',null,ink,4)
 path('M111 283 Q49 353 80 403 Q94 429 215 420 Q268 414 229 321 L192 270Z',gold,ink,9)
 path('M182 289 Q202 374 166 407 L220 412 Q259 395 210 304Z','#ff9318')
 path('M84 363 Q128 344 163 358',null,milk,8)
 place(140,448,1,.18);oval(0,0,43,64,ink);oval(10,0,21,44,'#556581');oval(12,0,10,25,ink);path('M-28 -15 L-16 -8 M-29 4 L-16 11 M-24 23 L-12 30',null,'#44526a',6);pop()
 path('M75 417 Q83 371 132 370 Q202 365 202 426 Q138 400 75 427Z',red,ink,9)
 path('M96 397 Q117 382 139 385',null,'#ffc5a4',7)
 rect(82,245,137,72,gold,26,ink,8);oval(139,281,48,40,'#ffd856',ink,8);oval(139,281,36,29,'#fffde4',ink,5);oval(126,271,14,8,'white')
 path('M118 340 L142 349 L165 338',null,ink,6)
}
function city(w,h,theme=0){
 let night=theme===2, rainy=theme===3, snow=theme===4;
 let sky=[['#40bdff','#b1f5ff'],['#ff9270','#ffe9a3'],['#183879','#ce8291'],['#467495','#acc9da'],['#799fcb','#fff7eb']][theme]
 rect(0,0,w,h+3,grad(0,h,...sky))
 let s=Math.max(w/1500,h/550);
 place(w*.72,h*.39,s);oval(0,0,79,79,night?'#fff5cd':'#fff9c9');pop()
 for(let i=0;i<8;i++){place(w*(i*.16-.03),h*(.25+(i*7%5)*.117),s*(.85+(i%3)*.3));path('M-132 12 Q-125 -6 -89 -6 Q-72 -51 -36 -37 C-5 -113 84 -69 75 -13 Q113 -21 137 12Z',night?'#6374a2':rainy?'#a5bfce':'#fffbef');pop()}
 let far=night?'#405083':rainy?'#657f99':'#80bdda'
 for(let i=0;i<10;i++)oval(w*i/9,h+12,w*.146,h*(.14+i%3*.045),far)
 for(let i=0;i<37;i++){
 let x=w*i/36,wide=w/35,t=h*(.11+((i*17)%13)/65),y=h-t
 rect(x,y,wide,t,far);rect(x+wide*.7,y,wide*.34,t,night?'#363e69':'#5794ba')
 for(let j=0;j<4;j++)rect(x+wide*.14,y+6+j*t*.2,wide*.4,t*.07,night?'#ffda77':'#c0ecfa')
 }
 place(w*.54,h,h/500)
 path('M-16 0 L-5 -212 H6 L15 0','#eef2f2','#477599',3)
 rect(-4,-329,8,126,'#e85342');for(let y=-315;y<-238;y+=24)rect(-4,y,8,10,milk)
 rect(-23,-224,46,42,milk,6,'#477599');rect(-29,-212,58,17,'#32729d',3);rect(-25,-187,50,7,red);pop()
 if(snow)rect(0,h-5,w,5,milk)
}
const shops=['반점','약국','분식','세탁','김밥','마트','만화','꽃집']
function shop(i,night,snow){
 let h=170+(i*37)%120,paint=['#ff5a3d','#13a997','#f79325','#3a83d1'][i%4], facade=['#ffe0ac','#94d5de','#ffb791','#c2cbe3'][i%4]
 rect(-85,-h,170,h,facade,0,ink,4)
 rect(-85,-h,30,h,'#0002')
 rect(-91,-h-11,182,16,snow?milk:paint,2,ink,4)
 for(let j=0;j<3;j++){
 rect(-72+j*51,-h+14,41,h-122,night?'#ffe591':'#347498',1,ink,4)
 rect(-67+j*51,-h+20,30,10,night?'#ffb151':'#81c5dd')
 }
 rect(-79,-67,158,66,night?'#ffe5ac':'#385579',0,ink,4)
 for(let j=-50;j<76;j+=50)line(j,-65,j,0,ink,5)
 rect(-91,-111,182,48,paint,4,ink,4);label(shops[i%8],0,-89,33,milk,ink,2)
 for(let j=0;j<9;j++)rect(-90+j*20,-63,20,20,j%2?milk:paint,4,ink,2)
 rect(-94,-5,188,10,'#a4abba',1,ink)
}
function title(x,y,s){
 place(x,y,s,-.064);c.transform(1,0,-.14,1,0,0)
 for(let row=0;row<2;row++){
 let text=row?'신호등 질주':'K-배달 라이더',size=row?105:77,Y=row?53:-45,col=row?gold:milk
 for(let [offset,stroke,width] of [[13,milk,28],[0,milk,27],[13,ink,18],[0,ink,18],[3,row?'#ff7325':'#82d8f1',1],[0,col,0.4]])label(text,0,Y+offset,size,stroke,stroke,width,row?523:480)
 }
 pop()
}
function poster(w,h){
 const tall=w<=h,unit=Math.min(w/(tall?420:1200),h/(tall?800:700)),horizon=h*(tall?.59:.62);
 city(w,horizon)
 rect(0,horizon,w,h,grad(horizon,h*.38,'#8495ae','#384967'))
 place(w*.57,horizon,1,-.072)
 for(let i=-8;i<9;i++){if(Math.abs(i)<3)continue;place(i*w*.147,0,w/1090*(tall?2:1));shop((i+8)%8,false,false);pop()}
 for(let j=-6;j<=6;j++){
 let end=j*w*.36;
 path('M0 0 L'+end+' '+h*.61+' h'+w*.05+'Z','#fffbdf')
 }
 path('M0 8 L'+w+' '+h*.29+' v40Z',gold)
 path('M0 6 L-'+w+' '+h*.29+' v34Z',gold);pop()
 // ink speed streaks and exhaust
 let X=w*(tall?.51:.745),Y=h*(tall?.505:.512),a=unit*(tall?.60:1.04)
 if(tall&&h/w<1.55)a*=.87
 place(X,Y,a,-.085);c.translate(-248,-256)
 for(let i=0;i<14;i++){let y=160+(i*29)%332;line(328+i%4*32,y,680+i*10,y-i*6,i%3?milk:gold,i%4+3)}
 oval(230,481,253,29,'#1727477d')
 path('M275 454 Q292 413 332 431 Q338 378 404 383 Q414 348 447 349 Q465 288 540 319 L620 408 L550 445 Q490 463 275 454',milk,ink,6)
 path('M320 456 Q413 430 412 408 Q476 425 532 379 L588 421 Q465 462 320 456','#b5def1')
 hero();spark(29,119,1.2);spark(409,63,1.06);spark(71,453,.73,milk);spark(450,264,.85)
 pop()
 if(tall){
 let t=Math.min(w/620,h/1010)
 title(w*.5,Math.max(109,h*.197),t)
 place(w*.855,h*.351,w/825,.12);light(0,0,1);pop()
 }else{
 let t=unit*1.06
 title(w*.287,h*.356,t)
 place(w*.9,h*.185,unit*.94,.12);line(0,0,w*.3/unit,0,ink,24);light(0,0,1);pop()
 spark(w*.06,h*.245,unit*1.2);spark(w*.508,h*.433,unit*.98)
 }
}
