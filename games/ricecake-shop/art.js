'use strict';
const Art=(()=>{
let c,seed=71;
const ink='#502b24',cream='#fff6db', gold='#ffcb50',red='#e84835',pine='#11685a',wood='#c5753c';
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function use(ctx){c=ctx;c.lineCap='round';c.lineJoin='round'}
function place(x,y,s,fn,r=0){c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);fn();c.restore()}
function draw(p,f,b,w){if(f){c.fillStyle=f;c.fill(p)}if(b){c.lineWidth=w;c.strokeStyle=b;c.stroke(p)}}
function path(d,f,b=ink,w=4){draw(new Path2D(d),f,b,w)}
function line(d,b=ink,w=4){path(d,null,b,w)}
function box(x,y,w,h,r,f,b=ink,t=4){let p=new Path2D();p.roundRect(x,y,w,h,r);draw(p,f,b,t)}
function oval(x,y,a,h,f,b=ink,w=4,r=0){let p=new Path2D();p.ellipse(x,y,a,h,r,0,Math.PI*2);draw(p,f,b,w)}
function dot(x,y,a,f){oval(x,y,a,a,f,null)}
function grad(y,h,...colors){let g=c.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function label(t,x,y,size,f=ink,b=null,w=0){c.font='900 '+size+'px "Noto Sans CJK KR",sans-serif';c.textAlign='center';c.textBaseline='middle';if(b){c.strokeStyle=b;c.lineWidth=w;c.strokeText(t,x,y)}c.fillStyle=f;c.fillText(t,x,y)}
function glint(x,y,s,f=cream){place(x,y,s,()=>path('M0 -22Q3 -3 16 0Q3 3 0 22Q-3 3 -16 0Q-3 -3 0 -22',f,null))}
function flower(x,y,s,f='#fff3c9'){place(x,y,s,()=>{for(let i=0;i<5;i++)place(0,0,1,()=>oval(0,-9,7,9,f,null),i*Math.PI*.4);dot(0,0,4,gold)})}
function logo(x,y,s){
place(x,y,s,()=>{
 const letters=['M-49 -62H49M-46 -61V-23H48M0 -21V11M-58 11H58M43 63A43 20 0 1 0 -43 63A43 20 0 1 0 43 63',
 'M-60 -54V40L-7 36M5 -61V63M5 -4H50M51 -66V71',
 'M-29 -59H-63V-7H-30M24 -59H-12V-7H24M26 -33H65M66 -68V1M-52 25H60V74',
 'M-69 -60H16M-25 -55Q-27 -19 -72 -4M-24 -46L16 -8M55 -68V-4M-51 18V86H54V18M-48 46H53'];
 for(let [dy,w,f] of [[9,51,'#52241d'],[0,49,'#52241d'],[0,39,'#923f24'],[3,25,'#ea8b43'],[-2,23,''],[-6,8,'#ffffff4d']]){
  letters.forEach((d,i)=>place([-246,-97,90,259][i],[1,-2,0,-1][i]+dy,1,()=>line(d,f||(i<2?'#fff9dc':'#ffda50'),w),[-.07,.025,-.04,.055][i]));
 }
 flower(-332,-61,1.15,'#fa7150');flower(342,32,.97,'#fff9d4');
 glint(9,-79,.84);glint(-350,37,.85);
},-.025)}
function tree(x,y,s){
 place(x,y,s,()=>{
 path('M-54 360Q32 110 -68 18L15 33L32 113L131 38L158 42L35 158L19 360Z','#9d5035','#783f31',6);
 for(let i=0;i<44;i++){let a=i*2.4,u=Math.sqrt(i/44),X=Math.cos(a)*154*u,Y=Math.sin(a)*97*u;let f=['#bc4b24','#df6027','#f38920','#ffae2a','#ffc333'][Math.max(0,Math.min(4,Math.floor(2.4-Y/42+rand())))];
 oval(X,Y,38+rand()*45,35+rand()*21,f,null);
 for(let j=0;j<8;j++)oval(X+rand()*80-40,Y+rand()*56-28,6,12,rand()<.6?'#ffeb763d':'#ae442923',null,0,rand()*5)}
 for(let i=0;i<10;i++){let X=rand()*300-150,Y=rand()*154-60;place(X,Y,.65+rand()*.35,()=>{oval(0,0,18,16,'#f55b1d','#b33b23',2);oval(6,3,10,7,'#e7441c',null);oval(-6,-4,5,3,'#ffce63',null);path('M0 -12Q-6 -26 -16 -15L-7 -13L-11 -8L0 -11L9 -7L6 -14L17 -14Q8 -24 0 -12','#648940',null)})}
 })}
function house(x,y,s){
place(x,y,s,()=>{
 box(-10,0,493,267,0,'#f0b469','#81442f',5);
 for(let i=0;i<6;i++){let X=8+78*i;box(X,15,65,200,2,'#ffd685','#ad643d',7);
 for(let j=1;j<4;j++)box(X+j*16-2,16,4,194,0,'#d9914f',null);
 for(let j=0;j<6;j++)box(X,29+j*31,65,4,0,'#c9864c',null)}
 for(let X of [-10,210,450]){box(X,0,35,270,3,'#ab5030','#77412a',4);box(X+6,0,5,270,0,'#dc8050',null)}
 box(-19,-35,530,55,6,'#88402a','#653827',5);
 for(let i=0;i<13;i++)box(i*39-8,-24,31,33,4,'#258170','#683925',3);
 path('M-83 -148Q-29 -136 33 -171Q302 -100 532 -168L591 -70Q337 13 -84 -68Z','#365264','#49312d',6);
 for(let i=0;i<24;i++){
 let X=-70+i*28,Y=-65+Math.sin(i/23*Math.PI)*38;
 line('M'+X+' '+Y+'l'+(100-i*8)+' -92','#233f50',15);
 line('M'+X+' '+(Y-5)+'l'+(100-i*8)+' -92','#75909a',6);
 oval(X,Y,14,12,'#557488','#303745',4);dot(X,Y,6,'#a5b6ae')}
 path('M-80 -158 Q277 -82 549 -166L540 -184Q280 -115 -70 -180Z','#446477','#343447',5);
 line('M-67 -175Q277 -106 543 -178','#96b5b0',6);
 for(let X of [25,412])place(X,-10,1,()=>{
 line('M0 0V54','#622f24',5);box(-19,43,38,26,4,'#684237');box(-19,142,38,20,5,'#684237');
 oval(0,103,43,50,'#f94424','#822924');oval(-6,95,31,41,'#ff7741',null);oval(-12,91,16,33,'#ffa351',null);
 for(let j of [75,90,105,120,135])line('M-34 '+j+'q34 9 68 0','#cc3e23',2);
 line('M0 162V191','#a33127',10);dot(0,167,7,gold);
 });
})}
function world(w,h){
seed=478;box(-w/2,0,w,h,0,grad(0,525,'#68c8d6','#acf0e3','#fff2b9','#ffda7c'),null);
oval(w*.205,211,114,114,'#fffad747',null);dot(w*.205,211,92,'#fffada');
 for(let i=0;i<19;i++){let x=(rand()-.5)*w,y=28+rand()*290;place(x,y,.35+rand(),()=>{
 path('M-129 8Q-139 0 -122 -3H-72Q-60 -33 -33 -22Q0 -79 31 -28Q74 -37 77 -10H110Q140 -8 132 8Z','#fffdebab',null);
 box(-70,15,119,6,3,'#fffce99e',null)})}
 for(let j=0;j<3;j++)for(let i=-7;i<=7;i++){let X=i*183+rand()*100,Y=230+rand()*90+55*j;
 place(X,Y,1,()=>{path('M-216 285Q-134 158 -77 82Q-9 -44 48 33Q98 106 143 139L247 285Z',['#91cfc1','#79b8a7','#719c72'][j],null);path('M-78 84Q-5 -46 48 33L0 16L-12 51L-21 38Z','#fff6cb57',null)})}
 for(let i=0;i<46;i++){let X=(rand()-.5)*w,Y=400+rand()*120;oval(X,Y,38+rand()*86,50+rand()*77,['#e9ae4c','#fdd36c','#b4b444','#86ac59'][i%4],null)}
 for(let side of [-1,1]){
 c.save();c.scale(side,1);let inner=Math.max(134,w*.245);house(inner,375,.79);
 tree(inner+332,190,1.17);tree(inner+161,366,.65);tree(Math.max(358,w*.49),66,1.16);
 if(w>1250)tree(w*.49,385,1.04);
 for(let j=0;j<93;j++){let x=rand()*w*.53,y=504+rand()*47;oval(x,y,35,25,['#508448','#819d36','#acb742','#e4af39'][j%4],null)}
 box(0,489,w*.52,18,2,'#bc643e','#763628',4);
 for(let i=0;i<w/140;i++)box(i*72+17,507,18,64,1,'#a34830','#71352a',3);
 c.restore()}
 for(let j=0;j<10;j++){let y=536+j*72;
 box(-w*.51,y,w*1.02,73,0,grad(y,72,'#feca76','#f2a350','#e39249'),'#af592d',4);
 box(-w*.51,y+3,w*1.02,4,0,'#ffdf94',null);
 for(let i=0;i<w/17;i++){let x=(rand()-.5)*w,Y=y+12+rand()*51;box(x,Y,18+rand()*140,2+rand()*3,2,rand()>.6?'#ffdf864f':'#b35a262e',null)}
 for(let i=0;i<3;i++)oval((rand()-.5)*w,y+38,45,6,null,'#b459242e',3)}
}
function cake(type,x,y,s){
place(x,y,s,()=>{
 if(type===1){
 path('M-40 -6Q-16 -56 18 -26Q29 -14 39 -12Q50 -6 37 5Q-5 34 -39 7Q-45 1 -40 -6Z','#95c468',ink,4);
 path('M-36 -3Q-8 -38 12 -22Q22 -11 34 -8Q-7 12 -36 -3','#c4e68a',null);
 line('M-27 -10L-17 -15M-8 -19L-2 -20','#edffc3',5)
 }else{
 let bean=type===2;
 box(-36,-26,72,47,9,bean?'#9f4139':'#e59836',ink,4);
 if(bean)box(-34,-10,68,19,3,'#fff0c6',null);
 box(-36,-33,72,32,9,bean?'#be5141':'#ffcb5c',ink,4);
 for(let i=0;i<13;i++)oval((i*43%55)-27,(i*29%19)-26,bean?5:2.5,bean?3:2,bean?(i%2?'#812f35':'#f28a67'):(i%2?'#db8026':'#fff299'),null,0,i)}
})}
function plate(x,y,s,type){
 place(x,y,s,()=>{
 oval(0,20,112,21,'#76301f55',null);oval(0,8,99,32,'#6caaa0',ink,5);oval(0,0,106,29,'#fffcda',ink,5);oval(0,0,85,21,'#b2d9b0',pine,3);
 for(let i=-1;i<=1;i++)cake(type,i*53,-8,.78);
 cake(type,-23,-38,.82);cake(type,28,-40,.78);
 })}
function steamer(x,y,s,t){
place(x,y,s,()=>{
 oval(0,48,130,29,'#85351c5c',null);
 for(let j=0;j<2;j++)place(0,-53*j,1,()=>{
 path('M-114 -9L-114 36C-111 78 111 78 114 36L114 -9Z','#cf7a33',ink,6);
 path('M-104 4L-104 37Q-88 60 47 55L47 7Z','#eca84a',null);
 for(let i=-3;i<=3;i++)box(i*29,17-i*i,3,34,1,'#b9632b',null);
 line('M-111 30C-104 69 104 69 111 30','#fcd570',7);
 oval(0,-9,114,29,'#ffc65b',ink,5);oval(0,-8,98,20,'#9f4b2a',ink,4)});
 for(let i=0;i<14;i++)oval(i*37%146-72,-65-i*17%33,24,15,'#fff8da',null);
 for(let i=0;i<21;i++)oval(i*43%147-74,-63-i*17%33,5,2.5,'#e8cfa7',null,0,i*.7);
 for(let j=-1;j<=1;j++){let p=(t/1620+j*.26+1)%1;c.save();c.globalAlpha=Math.sin(p*Math.PI)*.86;
 place(51*j,-105-p*72,.7+p*.44,()=>line('M0 8Q-21 -10 0 -32T0 -72','#fffbe7',12),Math.sin(p*5)*.1);c.restore()}
 })}
function mallet(){
 box(-13,-144,26,211,12,'#d88039',ink,6);box(-7,-98,6,154,3,'#ffd16c',null);
 box(-81,-185,164,94,19,'#b65d2d',ink,7);box(-77,-181,155,70,16,'#e69746',null);box(-62,-173,102,10,5,'#ffcf6d',null);
 for(let x of [-44,33])box(x,-186,13,94,4,'#835035',ink,4);
 oval(-72,-138,23,46,'#ffd778',ink,6);oval(-72,-138,13,32,null,'#d27835',4);oval(-72,-138,5,19,'#dc893c',null);
 line('M-18 -132H15M-27 -123H-7','#be662e',4)
}
function rabbit(x,y,s,t,hit,blink,wrap){
place(x,y,s,()=>{
 let bob=Math.sin(t*.003)*3+hit*12;
 oval(0,20,176,36,'#7e351955',null);
 box(-103,-121,208,144,53,'#faf2cf',ink,7);
 path('M-83 -120L0 -54L66 -129L75 10H-74Z','#157a67',ink,5);
 place(-15,-160+bob,1,()=>{
 for(let j of [-1,1])place(j*45,-51,1,()=>{
 oval(0,-41,26,66,'#fff9e7',ink,7);oval(0,-44,13,48,'#ffb29a',null)},j*.18);
 path('M-94 -51Q-160 -91 -137 -41Q-134 -28 -104 -27Q-156 -22 -129 2L-88 -28Z',red,ink,6);
 path('M-110 -16C-108 -123 103 -125 111 -17C144 62 60 83 0 82C-93 82 -139 47 -110 -16Z','#fff9e6',ink,7);
 path('M-108 28Q-89 73 18 65Q77 64 108 33Q99 81 -5 78Q-96 76 -108 28','#ffdfb5',null);
 path('M-112 -22Q-20 -57 110 -25L101 -53Q7 -83 -100 -53Z',red,ink,5);
 line('M-92 -46Q-45 -60 1 -56','#ff9670',6);flower(58,-42,.84);
 for(let j of [-1,1]){let X=49*j;
 if(blink||hit>.36)line('M'+(X-10)+' 13q10 -14 20 0',ink,6);
 else {oval(X,9,8,12,ink,null);dot(X-2,5,2.6,'white')}
 oval(74*j,26,18,10,'#ffb29a',null);
 for(let k=-1;k<=1;k++)line('M'+(74*j+k*8-2)+' 29l4 -6','#f88670',2)}
 path('M-7 13Q0 8 7 13L0 19Z',ink,ink,2);line('M-17 22Q-10 33 0 20Q9 32 17 22',ink,4);
 },-.055+hit*.14);
 if(!wrap)place(87,-54,1,mallet,.68-hit*2.41);
 for(let j of [-1,1])oval(95*j,-44+hit*14,26,32,'#fff6db',ink,6,j*.3);
 if(wrap)gift(0,5,1);
 else{
 path('M-96 0L-81 71Q0 110 81 71L96 0Z','#9c5531',ink,7);
 path('M-84 9L-70 68Q-30 83 46 78L65 16Z','#cc7439',null);
 line('M-84 54Q0 87 84 54','#edac50',8);
 for(let i=-2;i<=2;i++)line('M'+i*29+' 33l'+(-i*2)+' 25','#8f4726',4);
 oval(0,0,100,34,'#fec568',ink,6);oval(0,0,81,22,'#97401f',ink,4);
 oval(0,-6+hit*8,68+hit*8,24-hit*8,'#fff9d6',ink,4);
 line('M-44 -11Q-20 -23 8 -20','white',6)
 }
 if(hit>.05)for(let j of [-1,1])place(j*(95+25*(1-hit)),-4-40*(1-hit),hit*.7+.5,()=>glint(0,0,1.4,gold));
})}
function gift(x,y,s){place(x,y,s,()=>{
 box(-107,-36,214,109,15,'#c82f2c',ink,7);box(-116,-52,232,45,10,'#f55839',ink,6);
 box(-20,-51,40,124,2,gold,ink,5);
 for(let j of [-1,1]){c.save();c.scale(j,1);path('M0 -53Q19 -112 62 -90Q97 -49 0 -53Z',gold,ink,6);line('M2 -53Q33 -74 45 -70',wood,5);c.restore()}
 dot(0,-55,23,ink);dot(0,-55,17,'#ffbd3c');flower(65,30,1)
})}
function leaves(w,t){
 for(let i=0;i<18;i++){
 let y=(t*.032*(i%3+1)/2+i*87)%709-52,x=((i*215.4+w*.47)%w-w*.5)+Math.sin(t*.001+i)*60;
 place(x,y,.54+i%5*.12,()=>path('M0 0Q-28 -8 -13 -23L-4 -19L-4 -25Q20 -25 0 0M0 0V8',i%2?'#ff9637':'#ffcd27','#da6a24',1.2),i+t*.0012)
 }}
return {use,place,path,line,box,oval,dot,grad,label,glint,flower,logo,world,cake,plate,steamer,rabbit,gift,leaves};
})();
