// All sprites use the same low-resolution coordinate system, centred on the glass.
const scene=document.querySelector('#scene'), ctx=scene.getContext('2d',{alpha:false});
const backdrop=document.createElement('canvas'), bar=document.createElement('canvas');
let g=ctx,W,H,half,base,compact,seed;
const ink='#180f27',cream='#fff3ce',pi=Math.PI,sin=Math.sin,cos=Math.cos;
const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
const pick=a=>a[Math.floor(rnd()*a.length)];
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function grad(y,h,...colors){let a=g.createLinearGradient(0,y,0,y+h);colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));return a}
function line(x,y,x2,y2,c,k=1){
 let n=Math.ceil(Math.max(Math.abs(x2-x),Math.abs(y2-y)));
 for(let j=0;j<=n;j++)rect(x+(x2-x)*j/(n||1),y+(y2-y)*j/(n||1),k,k,c)
}
function oval(x,y,w,h,c){
 for(let i=-h;i<=h;i++){let a=Math.round(w*Math.sqrt(1-(i/(h+.35))**2));rect(x-a,y+i,a*2+1,1,c)}
}
function glow(x,y,r,c){let a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,c);a.addColorStop(1,'transparent');rect(x-r,y-r,2*r,2*r,a)}
function star(x,y,s,c){rect(x-s,y,2*s+1,1,c);rect(x,y-s,1,2*s+1,c);if(s>=3)rect(x-1,y-1,3,3,c)}
function type(s,x,y,size,color,bold=true){
 g.font=(bold?'bold ':'')+size+'px Gal,sans-serif';g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.fillText(s,Math.round(x),Math.round(y))
}
function resizeArt(){
 let box=document.querySelector('#game'),u=Math.min(box.clientHeight/420,box.clientWidth/218);
 document.documentElement.style.setProperty('--u',u+'px');
 half=Math.round(box.clientWidth/u/2);W=half*2;H=Math.round(box.clientHeight/u);
 compact=W<360;box.classList.toggle('compact',compact);
 base=313+Math.round((H-420)*.63);
 scene.width=W;scene.height=H;ctx.setTransform(1,0,0,1,half,0);ctx.imageSmoothingEnabled=false;
 seed=5726;
 for(let layer of [backdrop,bar]){
  layer.width=W;layer.height=H;g=layer.getContext('2d');g.translate(half,0);
  if(layer===backdrop){city();awning()}else furnishings();
 }
 g=ctx;
}
function city(){
 const water=base-91,road=water-9;
 rect(-half,0,W,H,grad(45,water-45,'#15122f','#2e2661','#714186','#f17985'));
 for(let i=0;i<W*.33;i++){let x=rnd()*W-half,y=rnd()*(water-65)+40;rect(x,y,rnd()<.08?2:1,1,pick(['#fff4bf','#ed98b2','#bd93e1','#8169bb']))}
 for(let i=0;i<22;i++){
  let x=rnd()*W-half,y=water-25-rnd()*77;
  for(let j=0;j<5;j++)rect(x+rnd()*38,y+rnd()*5,rnd()*40,2,'#ec80a125')
 }
 let tx=-Math.min(half*(compact?.62:.72),181),ty=water-61;
 // Namsan lookout, with a tiny red beacon
 rect(tx-2,ty-27,5,32,'#31224c');rect(tx-1,ty-28,1,31,'#dd749c');
 rect(tx-5,ty-28,11,4,'#241f4b');rect(tx-7,ty-34,15,6,'#2b1b4b');
 rect(tx-6,ty-32,13,2,'#ffbd87');rect(tx-4,ty-37,9,3,'#302553');
 rect(tx-1,ty-49,3,12,'#29234b');rect(tx,ty-60,1,13,'#fdbab4');
 for(let i=0;i<4;i++)rect(tx-1,ty-59+i*5,3,2,'#ff476f');
 glow(tx,ty-59,9,'#ff315cbb');
 for(let x=-half;x<half;x+=3){
  let h=32+32*Math.exp(-(((x-tx)/45)**2))+sin(x/24)*3+sin(x/11)*2+rnd()*3;
  rect(x,water-h,3,h+1,'#453064')
 }
 for(let l=0;l<3;l++){
  for(let x=-half;x<half;){
   let w=7+Math.floor(rnd()*13),h=6+Math.floor(rnd()*(l===0?45:35-l*7)),y=water-h;
   let c=['#51336b','#362355','#211e43'][l];
   rect(x,y,w,h,c);rect(x,y,2,h,'#f891ae20');
   if(rnd()>.5)rect(x+2,y-3,4,4,c);
   if(rnd()>.8){rect(x+3,y-7,1,9,c);rect(x+3,y-7,1,1,'#ff5367')}
   for(let v=3;v<h-1;v+=4)for(let u=2;u<w-1;u+=4)
    if(rnd()>.5)rect(x+u,y+v,2,2,pick(['#e7858b','#ffbb72','#7969ad','#a587da','#606db0']));
   x+=w+Math.floor(rnd()*3)
  }
 }
 rect(-half,water,W,70,grad(water,52,'#513875','#202359','#321c46'));
 for(let x=-half;x<half;x+=5){
  let c=pick(['#fa936c66','#ff739066','#ad7eef88','#8484ee88']);
  for(let i=0;i<12;i++)rect(x+rnd()*6,water+rnd()*38,2+rnd()*7,1,c)
 }
 for(let x=-half;x<half;x+=86){
  for(let j=0;j<86;j++){
   let y=road-19*(1-sin(pi*j/86));
   rect(x+j,y,1,2,'#ff876b');if(j%6===0)rect(x+j,y,1,road-y+1,'#a85671')
  }
  rect(x-2,road-23,5,39,'#2b1b44');rect(x-1,road-22,2,24,'#fb6e60')
 }
 rect(-half,road,W,5,'#211733');rect(-half,road,W,1,'#fe7361');
 for(let x=-half;x<half;x+=8)rect(x,road-2,2,1,'#ffda8e');
 rect(-half,water+27,W,5,'#211228');rect(-half,water+27,W,1,'#ac4c57');
 for(let x=-half;x<half;x+=37)rect(x,water+32,3,22,'#181225');
 // Edge posts
 for(let s of [-1,1]){
  let x=s*(half-(compact?6:18));
  rect(x-7,50,14,base,ink);rect(x-5,50,10,base,'#512039');rect(x-s*5,50,2,base,'#ae4539')
 }
}
function awning(){
 for(let i=-Math.ceil(half/31)-1;i<=half/31+1;i++){
  let x=i*31-15,w=31,red=i%2===0;
  rect(x,37,w,21,ink);rect(x+2,57,w-4,4,ink);rect(x+5,61,w-10,2,ink);
  rect(x+1,37,w-2,19,red?'#d23b33':'#ffad60');
  rect(x+3,54,w-6,4,red?'#b52734':'#ea7840');
  rect(x+6,57,w-12,3,red?'#ab2636':'#d95738');
  rect(x+1,37,w-2,4,red?'#882237':'#cc5935');
  rect(x+1,47,w-2,3,red?'#941d2d':'#d96734');
  rect(x+1,50,w-2,2,red?'#fc5a38':'#ffd685');
  rect(x+3,52,3,4,red?'#f45837':'#ffce70')
 }
 for(let side of [-1,1]){
  let dist=Math.min(245,half-36);
  if(half<157&&side===1){g.save();g.translate(half-17,126);g.scale(.66,.66);rect(-1,-140,3,144,ink);lantern(0,0,'포차');g.restore()}
  if(half>156)lantern(side*dist,compact?76:83,side===1?'포차':'소맥');
  for(let x=0;x<half;x++){
   let y=60+20*Math.abs(sin((x-48)/54));
   rect(x*side,y,1,2,ink);
   if((x-19)%36===0){
    rect(x*side-2,y+1,5,6,ink);oval(x*side,y+9,4,5,'#a44038');
    glow(x*side,y+9,20,'#ff8120bb');oval(x*side,y+9,3,4,'#ffb92f');oval(x*side,y+8,2,3,'#fffee4')
   }
  }
 }
}
function lantern(x,y,text){
 let h=57;
 rect(x-1,51,3,y-51,ink);rect(x-10,y-3,21,h+7,ink);
 glow(x,y+28,66,'#ff572696');
 oval(x,y+28,19,29,ink);rect(x-20,y+14,41,29,ink);
 for(let j=0;j<55;j++){
  let w=Math.min(18,Math.round(Math.sqrt(1-((j-27)/28)**2)*21));
  rect(x-w,y+j+1,2*w+1,1,'#b62236');
  rect(x-w+3,y+j+1,2*w-5,1,'#ff4c33');rect(x-w+6,y+j+1,2*w-11,1,'#ff853c');
  if(j%5===2)rect(x-w,y+j+1,2*w+1,1,'#940e283d')
 }
 rect(x-10,y+55,21,5,ink);rect(x-2,y+60,5,9,'#ed3535');rect(x-4,y+62,9,2,'#fe9b43');
 type(text[0],x,y+19,15,'#49112a');type(text[1],x,y+37,15,'#49112a')
}
function furnishings(){
 let top=base-41;
 // Rear shelf
 rect(-half,top-5,W,6,'#1a1022');rect(-half,top-3,W,2,'#b44637');
 if(half>143)for(let side of [-1,1]){
  for(let j=0;j<Math.min(6,(half-130)/14);j++){
   let x=(half-12-j*15)*side;
   g.save();g.translate(x,top-5);let k=.35+rnd()*.16;g.scale(k,k);g.translate(0,-106);bottle(j%3===1,false);g.restore()
  }
 }
 // Wide varnished wooden boards
 rect(-half,top,W,H-top,grad(top,H-top,'#d96a39','#a64430','#652236','#3e182e'));
 for(let j=0;j<W*1.8;j++){
  let x=rnd()*W-half,y=top+rnd()*(H-top),w=rnd()*38;
  rect(x,y,w,1,pick(['#ffac5038','#480e252e','#64172944']));
  if(rnd()<.2)rect(x+6,y-2,w*.6,1,'#360e2533')
 }
 for(let j of [1,17,40,70,110,157]){
  let y=top+j;
  rect(-half,y,W,2,'#4b1626');rect(-half,y+2,W,1,'#ffad545f');
  for(let x=-half+j*3%110;x<half;x+=170){rect(x,y-4,3,2,'#471425');rect(x,y-2,3,1,'#ffc06788')}
 }
 glow(0,base-8,113,'#ff8d313f');
 if(half>144){
  let x=Math.min(half-29,206);
  g.save();g.translate(x,base-1);utensils();g.restore();
  g.save();g.translate(-Math.min(half-32,188),base-2);dish();g.restore()
 }
 if(half>230){
  for(let i=0;i<2;i++){
   g.save();g.translate(-260+i*24,base-2+i*13);shot();g.restore()
  }
  for(let i=0;i<3;i++){
   g.save();g.translate(265+i*2,base-1-i*10);
   oval(0,1,29,6,'#501529');rect(-16,-8,33,9,'#d46d54');rect(-22,-11,45,7,'#f6b184');oval(0,-12,25,6,'#ffe7bc');oval(0,-12,22,4,'#7a3536');g.restore()
  }
 }
}
function shot(){
 oval(0,0,15,4,'#43172888');rect(-10,-21,21,18,'#947e8c');rect(-8,-18,16,14,'#663844');rect(-8,-11,16,9,'#dab696');rect(-10,-22,21,2,'#ffdfb1');rect(-9,-4,19,3,'#ebcab3');rect(-7,-18,2,11,cream);rect(6,-12,2,6,cream)
}
function utensils(){
 oval(3,1,32,6,'#39132999');
 for(let i=0;i<7;i++){
  let x=i*5-15,y=-56-rnd()*23;
  line(x*.4,-19,x,y,ink,4);line(x*.4+1,-19,x+1,y+1,'#e28a55',2);
  if(i===0||i===6){oval(x+1,y,6,10,ink);oval(x+1,y,5,9,'#9187a1');oval(x,y,3,7,'#fbe0b5')}
 }
 rect(-17,-40,35,41,ink);rect(-15,-38,31,37,'#55506c');rect(-13,-37,20,35,'#9889a0');rect(-10,-37,7,35,'#ffe1b8');rect(10,-37,2,34,'#ffa667');
 for(let j of [-37,-8,-5])rect(-15,j,31,1,'#e9b29d')
}
function dish(){
 oval(1,6,58,10,'#45132799');oval(0,0,49,13,ink);oval(0,-2,48,12,'#b57977');oval(0,-5,48,11,'#ffdfa8');oval(0,-5,42,8,'#bf6250');
 for(let j=0;j<3;j++){
  let y=-24+j*10;
  line(-54,y-4,32,y+3,'#592531',4);line(-54,y-4,32,y+3,'#ffe599',2);
  for(let i=-30;i<=28;i+=10){
   let a=y+i*.08;
   rect(i-1,a-5,12,11,'#682027');rect(i,a-4,10,8,i===0?'#7b9733':'#c03a20');
   rect(i+1,a-4,8,4,i===0?'#bdda30':'#ff8129');rect(i+2,a-4,3,2,'#fff193')
  }
 }
}
function cat(t,x,y,k,face){
 g.save();g.translate(Math.round(x),y);g.scale(k,k);
 const fur='#fff0c9',shade='#efaf77',orange='#ff9136',rust='#bf492b',red='#e7333d';
 // Bandana tails 
 for(let j=0;j<15;j++){
  rect(29+j,-54-j,6,14,ink);rect(28+j,-51+j*.12,6,10,ink)
 }
 for(let j=0;j<13;j++){
  rect(30+j,-51-j,4,9,red);rect(30+j,-49+j*.12,4,6,'#cb2137')
 }
 rect(-28,-17,56,20,ink);rect(-26,-15,52,16,shade);oval(0,-10,19,10,fur);
 g.save();g.translate(0,Math.round(sin(t*3)*1.4));
 for(let s of [-1,1]){
  g.save();g.scale(s,1);
  for(let i=0;i<25;i++){
   let left=24-i*.94;
   rect(left,-71+i,32-left,1,ink);
   if(i>3)rect(left+2,-71+i,28-left-2,1,orange);
   if(i>9)rect(left+6,-71+i,22-left,1,'#e6604e')
  }
  g.restore()
 }
 oval(0,-32,36,28,ink);rect(-35,-45,71,24,ink);
 oval(0,-32,33,25,shade);rect(-33,-45,67,24,fur);oval(0,-34,33,24,fur);
 for(let j=0;j<29;j++){
  rect(-32,-51+j,Math.max(0,34-j*1.18),1,orange);
  rect(2+j*.82,-51+j,Math.max(0,31-j*.95),1,orange)
 }
 for(let s of [-1,1]){
  rect(s*29-3,-35,7,3,rust);rect(s*28-3,-29,7,2,orange);
  let ex=14*s;
  if(face==='oops'){rect(ex-5,-35,11,11,ink);rect(ex-3,-33,7,7,'#fff')}
  else if(face==='yay'||t%4<.17){
   line(ex-4,-29,ex,-33,ink,2);line(ex,-33,ex+4,-29,ink,2)
  }else{rect(ex-3,-34,6,9,ink);rect(ex-2,-34,2,3,'white')}
  rect(s*22-4,-23,9,4,'#ff8871');
  rect(s*31-6,-25,11,2,ink);line(s*28,-20,s*37,-18,ink,2)
 }
 rect(-3,-28,7,3,'#862a31');rect(-1,-25,3,2,ink);
 if(face==='oops')oval(0,-19,4,4,ink);
 else{for(let s of [-1,1]){rect(s*4-3,-22,7,2,ink);rect(s*7-1,-24,2,3,ink)}
 rect(-4,-20,9,4,ink);rect(-2,-20,5,3,'#f85856')}
 rect(-35,-55,71,13,ink);rect(-33,-53,67,9,red);rect(-31,-53,63,2,'#ff7250');
 rect(-6,-54,13,11,cream);rect(-3,-52,7,7,red);rect(-1,-50,3,3,cream);
 g.restore();
 for(let s of [-1,1]){
  let a=s*22;oval(a,1,13,8,ink);oval(a,1,10,6,shade);oval(a,0,10,5,fur);rect(a-4,2,2,4,shade);rect(a+2,2,2,4,shade)
 }
 if(face==='oops')type('!!',0,-78,15,cream);
 else if(face==='yay'||face==='beer'){
  let y=-82+Math.round(2*sin(t*5));
  rect(-7,y,6,4,red);rect(2,y,6,4,red);for(let j=0;j<8;j++)rect(-7+j,y+j+3,15-j*2,1,'#ff4356');rect(-5,y+1,3,2,cream)
 }
 g.restore()
}
function bottle(beer,label=true){
 let [dark,mid,light,hi]=beer?['#5c1e19','#ac4817','#e48b1d','#ffcf58']:['#004537','#00744a','#11aa55','#67f174'];
 for(let i=0;i<110;i++){
  let w=i<37?9:i<52?9+Math.floor((i-37)*.84):i<105?21:Math.round(21-(i-105)*.85);
  if(i<8)w=11;
  rect(-w,i,2*w+1,1,ink);
  if(i<2||i>=107)continue;
  rect(2-w,i,2*w-3,1,dark);rect(4-w,i,2*w-9,1,mid);
  rect(5-w,i,Math.max(3,w*.62),1,light);
  if((i>10&&i<32)||(i>37&&i<62)||(i>91&&i<101))rect(5-w,i,3,1,hi)
 }
 rect(-9,2,19,4,light);rect(-10,6,21,2,ink);rect(-8,2,6,2,'#f1ffc2');rect(-8,11,17,2,dark);
 rect(-7,24,15,8,beer?'#ffd257':'#b5fa85');rect(-7,27,15,3,beer?'#a8431c':'#f4fff1');
 rect(-18,103,37,2,dark);
 rect(-19,58,39,34,dark);rect(-18,59,36,32,beer?'#ffb727':'#9bdaac');rect(-18,60,31,30,cream);
 if(label){
  g.save();g.translate(-1,75);g.rotate(-pi/2);
  rect(-14,-15,28,3,beer?'#ee7135':'#13a767');rect(-14,10,28,3,beer?'#ee7135':'#13a767');
  type(beer?'맥주':'소주',0,-1,12,beer?'#86341e':'#02543d');g.restore()
 }
}
function pourBottle(t,state,geo){
 let {beer,tilt}=state;
 let k=Math.min(1,(half-8)/145);
 let x=Math.round((-43+30*tilt)*k),y=geo.top-18+Math.round(2*sin(t*2)*(1-tilt));
 if(k<1)y-=1;
 g.save();g.translate(x,y);g.rotate(1.13+tilt*.58);g.scale(k,k);bottle(beer);g.restore();
 if(tilt>.05&&state.hold){
  let end=(state.order.paper||state.dark)?geo.top-2:geo.bottom-state.total*geo.h;
  for(let i=y;i<=end+2;i++){
   let f=(i-y)/(end-y+2),cx=x+Math.min(1,f*3)*12+sin(i*.17-t*16);
   let w=2+Math.floor(3*state.rate/.32+sin(i*.3-t*27)*.7);
   rect(cx-w/2,i,w,1,beer?'#ffac18':'#78dbffcc');rect(cx-w/2,i,1,1,'#fff9d9');
   if((i-t*175)%15>9)rect(cx+1,i,2,1,beer?'#ffdf6e':'#dafcff')
  }
 }
}
function geometry(s,t){
 let h=s.order.pitcher?125:117, w=s.order.pitcher?56:43;
 let dx=Math.round((s.order.sway||0)*sin(4.8*t));
 return {bottom:base-13,top:base-13-h,h,w,dx}
}
function vessel(t,s,a){
 let {w,h,top,bottom,dx}=a;
 let paper=s.order.paper, black=s.dark, pitcher=s.order.pitcher;
 let side=i=>Math.round(w-i*(pitcher?.025:paper?.13:.069));
 g.save();g.translate(dx,top);
 oval(3,h+14,w+22,8,'#410f24aa');
 oval(0,h+11,w+12,8,ink);oval(0,h+10,w+10,7,'#ae552e');oval(0,h+8,w+10,6,'#ffb454');oval(0,h+8,w+6,4,'#732333');
 if(pitcher)for(let i=0;i<3;i++){
  let c=(black?[ink,'#7da2e1','#121024']:[ink,'#e0fbff','#6999bd'])[i],k=[13,9,5][i];
  for(let [x,y,X,Y] of [[50,22,77,22],[77,22,77,87],[77,87,49,87]])line(x-k/2,y-k/2,X-k/2,Y-k/2,c,k)
 }
 // Glass thickness, rim and base
 let border=black?'#7da2e1':ink;
 for(let j=0;j<h+10;j++){
  let v=side(j)-(j>h+6?j-h-6:0);
  rect(-v-3,j,3,1,border);rect(v+1,j,3,1,border);
  rect(-v,j,v*2+1,1,black?'#0b0b18':paper?'#ffcfa3':'#a0e4ff52')
 }
 oval(0,h+5,side(h)+2,6,border);oval(0,h+4,side(h),5,black?ink:paper?'#e9b188':'#8aafce');
 if(!black&&!paper){
  rect(-side(h)+2,h,side(h)*2-4,5,'#a6cfe0');rect(-side(h)+4,h+5,side(h)*2-8,2,'#ecffff');
  oval(0,h-1,side(h)-3,4,'#58648a');oval(0,h-2,side(h)-5,2,'#a5bfd3');
  oval(0,0,w+3,6,ink);oval(0,0,w+1,5,'#91bccf');oval(0,0,w-1,4,'#474377');
  rect(-w+6,0,w*2-12,2,'#7294b1')
 }
 let surface=h-h*s.total, foam=surface-s.foam*h, amp=(s.order.sway||0)*.3;
 let wave=x=>amp*sin(t*4.8)*x/w+(s.hold?1.3:.4)*sin(t*10+x*.18);
 if(!paper&&!black&&s.total>0){
  let b=s.beerVol>0, blend=Math.min(1,s.beerVol*.82+s.mix*1.55);
  let fill=b?grad(surface,Math.max(1,h-surface),'#ffdd4c','#ffa90e','#fa7516','#fece45') : grad(surface,h-surface,'#92faffbe','#55b0ebb0','#8fddfccc');
  // Integrate a variable width liquid column with a sloshing free surface.
  for(let j=Math.max(0,Math.floor(surface)-5);j<h;j++){
   let v=side(j)-3;
   if(j>surface+5)rect(-v,j,v*2+1,1,fill);
   else for(let x=-v;x<=v;x++)if(j>=surface+wave(x))rect(x,j,1,1,fill)
  }
  if(b){
   let boundary=h-s.soju*h;
   for(let j=Math.max(Math.ceil(surface)+3,Math.ceil(boundary)-8);j<h;j++){
    g.globalAlpha=(1-blend)*Math.min(.86,(j-boundary+8)*.041);
    rect(-side(j)+3,j,side(j)*2-5,1,'#b6ebff');
   }
   g.globalAlpha=1
  }
  for(let p of s.bubbles){
   let y=h-p.y*h,x=p.x+sin(t*5+p.y*33)*2;
   if(y<surface+2||Math.abs(x)>side(y)-6)continue;
   rect(x,y,p.size,p.size,'#fffad0ba');if(p.size>2)rect(x+1,y+1,2,2,'#f7a716')
  }
  if(!b)for(let x=-side(surface)+3;x<=side(surface)-3;x++)rect(x,surface+wave(x),1,2,'#dfffff');
  if(s.mix>0){
   for(let i=0;i<5;i++){
    let py=surface+(h-surface)*(.12+i*.17),r=(w-7)*(1-.13*i);
    for(let j=0;j<32;j++){
     let ang=t*18+j*.1+i*2;
     rect(r*cos(ang),py+4*sin(ang)+j*.25,3,2,'#fffaa68a')
    }
   }
  }
  if(s.foam>.002){
   for(let j=Math.max(0,Math.floor(foam));j<surface+3;j++){
    let v=side(j)-3;rect(-v,j,v*2+1,1,j>surface-1?'#ffcd62':'#fff5cc')
   }
   seed=910;
   for(let x=-side(foam)+7;x<=side(foam)-6;x+=6){
    let size=Math.min(Math.ceil(h*s.foam/2),3+Math.floor(rnd()*4));
    let y=foam+wave(x)+2+sin(t*6+x);
    oval(x,y,size,size,'#fffef0')
   }
   for(let j=0;j<34;j++){
    let y=foam+rnd()*(s.foam*h-2),x=(rnd()*2-1)*(side(y)-5);
    rect(x,y,2,2,j%2?'#fff':'#ffd987')
   }
  }
 }
 if(paper&&!black){
  for(let j=0;j<=h;j++){
   let v=side(j);rect(-v,j,2*v-8,1,'#fff2d4');rect(-v+4,j,5,1,'#fffdf0');
   if((j>20&&j<25)||(j>89&&j<94))rect(-v,j,v*2,1,'#ed513e')
  }
  oval(0,56,24,24,'#dc4931');type('포차',0,55,15,cream)
 }
 if(!paper&&!black){
  for(let j=2;j<h+3;j++){
   let v=side(j);
   rect(-v,j,3,1,'#c2f5ff');rect(v-2,j,3,1,'#83c5e4');
   rect(3-v,j,2,1,'#699acf99');rect(v-5,j,2,1,'#efffffaa');
   if(j>7&&j<h-5)rect(8-v,j,5,1,'#eefaff38');
   if(j>10&&j<45||j>49&&j<57||j>h-24&&j<h-11)rect(8-v,j,3,1,'#ffffffcc');
   if(j>h-49&&j<h-8)rect(v-10,j,2,1,'#fff8e783')
  }
 }
 let rim=black?'#adccff':paper?'#fff7d8':'#d7faff';
 rect(-w-2,0,2*w+5,5,rim);rect(-w+4,3,2*w-8,2,black?'#58719e':paper?'#eaa977':'#78aec8');
 rect(-w+5,0,19,2,cream);rect(w-13,0,9,2,cream);
 if(!black&&s.total===0){star(-w+6,12,4,cream);star(w-2,79,3,cream)}
 g.restore();
 if(s.mix>0){
  g.save();g.translate(dx,top+31);g.rotate(.68+.21*cos(s.mix*11));
  line(0,-114,0,0,ink,7);line(2,-114,2,2,'#e9fbff',3);oval(3,2,10,15,ink);oval(3,2,8,13,'#a5aec9');oval(1,0,4,9,'#fafdff');g.restore();
  if(s.mix<.7){type('톡!',dx+w+14,top-10,18,ink);type('톡!',dx+w+13,top-12,18,'#fff472')}
 }
}
function draw(t,s){
 let a=geometry(s,t), offset=Math.round(a.dx*.5);
 g.drawImage(backdrop,-half,0);
 if(!s.dark)for(let j=0;j<6;j++){
  star((j%2?1:-1)*(104+((j*61)%(half-87))),105+j*13,Math.round(1+sin(t*3+j)),'#ffefb9')
 }
 g.drawImage(bar,-half,offset);
 let k=Math.min(1,(half-48)/92);
 cat(t,Math.min(119,half-46*k),base-39+offset,k,s.face);
 if(s.dark)rect(-half,0,W,H,'#05051af7');
 if(!s.dark&&s.phase==='pour'&&!s.hold){
  star(a.dx+a.w+14,a.top+12,Math.round(4+sin(t*4)), '#ffe458');star(a.dx+a.w+24,a.top+3,2,cream);
  star(a.dx-a.w-16,a.top+64,3,'#ffec77')
 }
 vessel(t,s,a);
 if(s.phase==='pour'||s.tilt>.01)pourBottle(t,s,a);
 if(s.phase==='spill'){
  let v=s.beerVol>0,age=s.elapsed;
  for(let j=0;j<7;j++){
   let x=a.dx+(a.w-1)*cos(j*1.25),y=a.top;
   let h=Math.min(130,age*360*(.55+j%3*.28));
   rect(x-3,y,7,h,v?'#ffb11d':'#95daff');rect(x-2,y,2,h,'#fff9e4');
   oval(x,y,6,4,cream);if(h>=127)oval(x,y+130,Math.min(42,age*35),8,v?'#ffb527':'#9eddff')
  }
 }
 if(!s.dark||s.phase==='spill')for(let p of s.drops)oval(p.x,p.y,p.r,p.r,p.c);
}
