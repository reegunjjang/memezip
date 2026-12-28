'use strict';
// Pixel scenery. All shapes use the same integer grid as the furniture sprites.
const Art=(()=>{
let c,seed=5;
const rnd=n=>Math.floor(((seed=seed*16807%2147483647)/2147483647)*n);
const ink='#422431',deep='#643239',brown='#904839',tan='#ca7443',gold='#f1a852',light='#ffdc82',ivory='#fff2bc',teal='#265751';
const r=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(Math.round(x),Math.round(y),w,h)};
function oval(x,y,a,b,f){
 for(let i=-b;i<=b;i++){let w=Math.round(a*Math.sqrt(1-i*i/(b*b)));r(x-w,y+i,w*2+1,1,f)}
}
function line(x,y,u,v,f,w=1){let n=Math.max(1,Math.abs(u-x),Math.abs(v-y));for(let i=0;i<=n;i++)r(x+(u-x)*i/n,y+(v-y)*i/n,w,w,f)}
function box(x,y,w,h,f,e=ink){r(x,y,w,h,e);r(x+1,y+1,w-2,h-2,f)}
function wood(x,y,w,h,col=tan){
 box(x,y,w,h,col);r(x+1,y+1,w-2,1,'#ffde8970');r(x+1,y+h-3,w-2,2,'#45213266');
 for(let i=0;i<w*h/66;i++){let a=rnd(w-5)+2;r(x+a,y+2+rnd(h-5),Math.min(w-a-1,2+rnd(14)),1,i%3?'#481d2f36':'#ffcf7a51')}
}
function bloom(x,y,s,f=ivory){r(x-s,y,s*2+1,1,f);r(x,y-s,1,s*2+1,f);r(x-1,y-1,3,3,f)}
function leaves(x,y,size){
 for(let i=0;i<size;i++){let u=x+rnd(29)-14,v=y+rnd(21)-10;
 oval(u,v,4,3,['#254a40','#3f7141','#799337','#b6c849','#e3df64'][Math.floor(i/size*5)]);r(u-2,v-2,3,1,'#ffe87c77')}
}
function pot(x,y){
 leaves(x,y-14,21);box(x-7,y-9,15,11,brown);r(x-5,y-6,7,6,tan);box(x-9,y-11,19,5,tan);r(x-7,y-10,11,1,light)
}
function vine(x,y,n){
 for(let i=0;i<n;i++){
 x+=rnd(5)-2;line(x,y,x+1,y+6,teal,2);
 let a=i%2?3:-3;oval(x+a,y+2,3,3,teal);oval(x+a,y,3,2,i%3?'#779539':'#b4bd4b');r(x+a-1,y-1,3,1,'#e1d952');y+=5;
 }
}
function shop(ctx){
 c=ctx;seed=38;c.save();c.translate(160,0);
 r(-160,0,860,560,ink);
 for(let i=-160;i<700;i+=19){
 let f=['#a15a40','#a85b41','#bd6b43','#ad583d'][rnd(4)];
 r(i,0,18,200,f);r(i+1,0,1,192,'#f59a5066');
 for(let j=0;j<21;j++)r(i+2+rnd(15),rnd(185),1,2+rnd(25),'#6027373d')
 }
 wood(-160,174,860,23,deep);
 for(let i=-130;i<700;i+=184){wood(i,0,16,192,deep);r(i+3,0,3,180,brown)}
 for(let y=194,h=10;y<560;y+=h,h+=2){
 let x=-380+rnd(150);
 while(x<700){let w=100+rnd(131);wood(x,y,w,h+1,['#a3573e','#b56442','#c17749','#b16547'][rnd(4)]);r(x+4,y+4,2,1,deep);r(x+w-6,y+4,2,1,deep);x+=w-1}
 }
 // Open sky, distant roofs, cedars and a timber sash
 wood(58,19,185,150,deep);box(64,24,173,139,'#8adbd9');
 for(let i=0;i<8;i++)r(65,36+i*14,171,14,['#92dcda','#a2e2dc','#abe4db','#c3edda','#d7f0cd','#ffe7a6','#ffd98b','#ffcf74'][i]);
 for(let i=0;i<14;i++){let x=81+rnd(135),y=35+rnd(68);oval(x,y,11,3,ivory);oval(x+6,y-3,7,5,ivory);r(x-13,y,32,3,ivory)}
 for(let i=65;i<=235;i++){
 let h=92+Math.floor(Math.sin(i/14)*13+Math.sin(i/6)*4)+rnd(4);
 r(i,h,1,162-h,'#76b3a1');h=108+Math.floor(Math.sin(i/12)*8)+rnd(4);r(i,h,1,162-h,'#509890')
 }
 for(let i=0;i<16;i++)leaves(80+rnd(140),125+rnd(30),32);
 for(let [x,y] of [[73,133],[117,138],[186,125]]){
 r(x,y,40,30,'#ffd490');for(let i=2;i<39;i+=12)box(x+i,y+4,9,20,brown);
 for(let i=0;i<10;i++)r(x-4+i,y-i,48-2*i,2,i%3?teal:'#47827c');
 r(x-6,y,52,3,ink);r(x-7,y-2,5,2,teal);r(x+42,y-2,5,2,teal)
 }
 for(let i of [69,226])for(let j=0;j<4;j++)leaves(i,103+16*j,18);
 for(let x of [63,107,191,233]){box(x,22,6,144,brown);r(x+1,24,2,138,gold)}
 for(let y of [23,52,109,158]){box(63,y,176,6,brown);r(64,y+1,174,1,light)}
 for(let x of [85,151,214])r(x,28,2,24,brown);
 wood(51,161,198,9,tan);r(53,162,193,2,light);r(59,170,184,5,'#4a203885');
 // Tools, jars and lumber
 for(let dx of [-315,0,166,345]){
 c.save();c.translate(dx,0);
 wood(253,44,119,82,'#844338');r(257,48,110,73,'#6c3b36');
 for(let x=260;x<367;x+=6)for(let y=52;y<120;y+=6)r(x,y,2,2,ink);
 for(let i=0;i<3;i++){let x=262+i*8;box(x,60+i*3,6,21,[gold,tan,'#c45337'][i]);r(x+1,62+i*3,1,14,light);box(x+1,80+i*3,4,23,'#86a1a0');r(x+2,83+i*3,1,18,ivory)}
 wood(301,71,7,40,tan);wood(290,62,29,15,gold);r(293,64,3,10,brown);r(313,64,3,10,brown);
 box(331,60,20,16,gold);box(335,64,12,7,deep);
 for(let i=0;i<38;i++){let w=16-Math.floor(i/5);r(332,75+i,w,1,ink);r(333,75+i,w-2,1,i%3?'#dce1c7':'#a7c0b7');if(i%3==0)r(332+w,75+i,2,1,'#abc6c0')}
 wood(245,133,138,12,tan);wood(250,144,125,53,brown);
 for(let i=0;i<3;i++){wood(254+i*39,148,36,19,tan);box(268+39*i,154,9,6,gold)}
 r(253,169,119,25,ink);for(let i=0;i<7;i++)wood(257+rnd(15),171+i*3,80+rnd(16),5,i%2?brown:tan);
 for(let i=0;i<3;i++){box(255+i*15,119,14,14,i%2?teal:'#b64c32');box(254+i*15,116,16,5,gold);r(257+i*15,123,10,5,ivory)}
 pot(352,131);c.restore()
 }
 for(let x of [-97,392,551])for(let j=0;j<5;j++){let a=x+j*9;line(a,89+rnd(18),a+8,193,ink,11);line(a+1,100+rnd(12),a+9,193,j%2?tan:gold,9);line(a+2,117,a+8,193,brown)}
 wood(-160,0,860,21,deep);wood(-160,17,860,9,brown);
 for(let x of [49,240,365,-91,551]){vine(x,20,10);vine(x-8,20,6);vine(x+6,20,4);leaves(x,23,25)}
 for(let x of [24,277,450,-104]){
 r(x,0,2,29,ink);box(x-4,26,10,9,teal);oval(x+1,45,6,7,light);oval(x+1,45,4,5,ivory);
 for(let i=0;i<12;i++){r(x-5-i,33+i,13+i*2,1,ink);r(x-3-i,33+i,9+i*2,1,i>9?'#68a67c':teal)}
 r(x-17,45,37,2,ink);r(x-16,47,35,1,gold)
 }
 pot(75,159);pot(224,159);
 for(let i=0;i<5;i++){wood(14+rnd(8),196-i*6,69,8,i%2?tan:gold)}
 // Slanting sunlight
 for(let [a,b] of [[66,88],[91,106],[118,176],[182,188],[199,228]]){
 for(let y=54;y<285;y++)r(a+Math.floor((y-54)*.48),y,b-a,1,y<170?'#fffab523':'#ffef8d30')
 }
 for(let i=0;i<100;i++)r(58+rnd(190),56+rnd(175),rnd(2)+1,1,'#fff6bbaa');
 // Indigo handwoven mat
 oval(151,232,96,25,'#46233988');oval(151,229,96,24,ink);oval(151,228,94,23,teal);oval(151,228,88,21,'#70a38a');oval(151,228,85,20,teal);
 oval(151,228,78,18,'#e3ba72');oval(151,228,75,17,'#377471');
 for(let i=0;i<60;i++){let a=Math.PI*i/30;r(150+Math.cos(a)*81,227+Math.sin(a)*19,3,2,i%2?gold:ivory)}
 for(let i=0;i<100;i++)r(103+rnd(92),218+rnd(20),2+rnd(4),1,'#95c89844');
 for(let i=0;i<54;i++){let x=rnd(300),y=206+rnd(69);if(x<55||x>247||y>254){r(x,y,4,2,deep);r(x-1,y-1,4,2,gold)}}
 c.restore()
}
function furniture(ctx,type,level=1){
 c=ctx;seed=type+5;let dark=level>=7,mid=dark?'#b7603b':'#d88542',top=dark?'#ef9b52':'#ffca6a';
 function leg(x,y,dx,h){line(x,y,x+dx,y+h,ink,10);line(x+2,y,x+dx+2,y+h-2,brown,6);line(x+2,y,x+dx+2,y+h-1,mid,4);line(x+2,y+7,x+dx+2,y+h+1,top,1)}
 if(type===1){
 let n=level>5?3:2,h=n*21+8;
 wood(-32,-h,64,h,brown);r(-27,5-h,54,h-10,deep);
 for(let j=0;j<n;j++){let y=-4-j*21;wood(-31,y,62,6,mid);r(-29,y+1,58,1,light);if(j%2===0)for(let i=0;i<5;i++){let x=-25+i*6,a=11+rnd(6);box(x,y-a,6,a,['#e4b75c','#af5039','#488576','#ffdb97','#619996'][i]);r(x+1,y-a+3,4,1,light)}}
 wood(-32,-h,6,h+4,mid);wood(26,-h,6,h+4,mid);wood(-35,-h-3,70,7,top);return
 }
 let stool=type===0,low=type===2,w=stool?30:low?39:52,h=low?23:42;
 let a=w-15;
 const back=a-(stool?6:9);
 for(let u of [-back,back]){
 box(u-4,-h,9,h-10,deep);r(u-2,-h+3,3,h-15,brown);
 }
 wood(-a-5,-h+4,2*a+11,12,brown);
 if(!low)wood(-a-6,-13,2*a+13,6,mid);
 leg(-a-6,-h+9,stool?-6:low?-4:0,h-14);leg(a-4,-h+9,stool?6:low?4:0,h-14);
 if(stool||low){
 oval(0,-h+4,w+1,12,ink);oval(0,-h+4,w-1,10,brown);oval(0,-h+2,w-1,10,mid);oval(0,-h,w+1,11,ink);oval(0,-h,w-1,10,top);oval(-2,-h-1,w-5,8,light);oval(0,-h,w-5,7,top);
 for(let i=0;i<11;i++)r(rnd(w)-w/2,-h+rnd(11)-5,3+rnd(9),1,i%3?mid:ivory)
 if(low){oval(0,-h,w-6,8,brown);oval(0,-h,w-8,7,mid);oval(0,-h,w-12,6,top)}
 }else{
 wood(-w,-h+1,2*w,12,mid);for(let i=0;i<16;i++){let a=w-8+Math.floor(i/2);r(-a,-h-9+i,a*2,1,ink);r(2-a,-h-9+i,a*2-4,1,i%5?top:mid)}r(2-w,-h+6,2*w-4,2,light)
 }
}
function cat(ctx,blink=false){
 c=ctx;oval(0,0,25,4,'#251c2f88');
 for(let [x,y,a,b,f] of [[2,-9,17,10,ink],[2,-9,15,9,tan],[0,-10,15,8,gold],[-1,-8,12,6,ivory]])oval(x,y,a,b,f);
 for(let i=0;i<3;i++)r(i*5,-17+i,2,5,tan);
 for(let x of [-23,-9]){for(let j=0;j<9;j++){r(x-Math.floor(j/3),j-25,j+2,1,ink);if(j>2)r(x+1-Math.floor(j/3),j-25,j-1,1,'#e98962')}}
 oval(-14,-12,12,9,ink);oval(-14,-12,11,8,gold);oval(-14,-9,9,5,ivory);
 for(let x of [-18,-14,-10])r(x,-19,2,4,tan);
 for(let x of [-21,-12]){r(x,-12,4,1,ink);if(blink)r(x+1,-14,2,3,ink)}
 r(-16,-10,2,1,brown);r(-17,-9,1,1,brown);r(-14,-9,1,1,brown);
 for(let x of [-21,-12]){oval(x,-3,5,3,ink);oval(x,-3,4,2,ivory)}
 oval(10,-4,13,5,ink);oval(10,-4,12,4,gold);for(let x of [5,11,17])r(x,-7,2,5,tan);oval(0,-4,4,3,ivory)
}
return {shop,cat,furniture,bloom:(ctx,...args)=>{c=ctx;bloom(...args)}}
})();
