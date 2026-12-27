'use strict';
// Small integer grids keep the landscape and the lettering on the same pixel scale.
const ink='#101e39', cream='#fff9db', gold='#ffda42', mint='#62f1d1';
function sheet(w,h){let a=document.createElement('canvas');a.width=w;a.height=h;return a}
let c;
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function line(x,y,X,Y,col,t=1){
 let n=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))));
 for(let i=0;i<=n;i++)rect(x+(X-x)*i/n,y+(Y-y)*i/n,t,t,col)
}
function poly(a,col){
 c.fillStyle=col;c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(Math.round(a[i]),Math.round(a[i+1]));c.closePath();c.fill()
}
function label(t,x,y,size,color=cream,align='center'){
 c.textAlign=align;c.textBaseline='middle';c.font='900 '+size+'px sans-serif';c.fillStyle=color;c.fillText(t,x,y)
}
function box(x,y,w,h,bg,edge=ink,t=2){
 rect(x+t,y,w-2*t,h,edge);rect(x,y+t,w,h-2*t,edge);rect(x+t,y+t,w-2*t,h-2*t,bg)
}
function rand(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function stripe(y,h,a,b){let g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function drawLogo(){
 const dest=sheet(121,83);c=dest.getContext('2d')
 const glyphs={
 '톨':[[0,0,17,2],[0,2,3,3],[0,3,16,1],[0,5,17,2],[7,7,3,1],[0,8,17,2],[1,11,15,2],[13,13,3,1],[1,14,15,2],[1,16,3,1],[1,17,15,2]],
 '게':[[0,1,8,3],[5,3,3,12],[5,13,2,3],[3,15,3,2],[0,16,4,2],[8,7,2,3],[10,0,3,18],[14,0,3,19]],
 '이':[[3,1,6,3],[1,3,3,3],[8,3,3,3],[0,5,3,9],[9,5,3,9],[1,13,3,3],[8,13,3,3],[3,15,6,3],[14,0,3,19]],
 '트':[[1,1,15,3],[1,3,4,9],[1,6,15,3],[1,11,15,3],[0,16,17,3]],
 '&':[[3,3,7,3],[1,5,4,5],[8,5,4,4],[5,8,6,3],[3,10,5,2],[1,12,3,5],[3,16,8,3],[10,14,3,3],[12,10,3,5],[6,11,3,2],[8,12,3,2],[10,13,3,2],[12,15,3,2],[14,17,3,2]],
 '휴':[[5,0,7,2],[1,3,15,2],[3,5,3,1],[11,5,3,1],[2,6,3,4],[12,6,3,4],[3,9,3,2],[11,9,3,2],[5,10,7,2],[0,13,17,3],[3,16,3,3],[11,16,3,3]],
 '소':[[7,0,4,6],[6,5,3,3],[9,5,3,3],[4,7,4,3],[10,7,4,3],[2,9,4,2],[12,9,4,2],[0,10,4,3],[14,10,3,3],[7,11,4,6],[0,16,17,3]],
 '질':[[0,0,11,3],[4,2,3,3],[3,4,5,2],[2,5,3,2],[6,5,3,2],[0,7,4,3],[8,7,4,3],[14,0,3,10],[1,11,16,2],[14,13,3,1],[1,14,16,2],[1,16,3,2],[1,17,16,2]],
 '주':[[1,0,15,3],[7,3,3,3],[5,5,7,2],[3,6,4,3],[10,6,4,3],[0,8,5,3],[12,8,5,3],[0,12,17,3],[7,15,3,4]]
 };
 const draw=(s,x,y,fill)=>{
  const mask=sheet(100,19);let back=c;c=mask.getContext('2d');
  [...s].forEach((ch,i)=>{for(let [a,b,w,h] of glyphs[ch]) rect(a+19*i+(i>=3&&s[0]==='휴'?4:0)+(ch==='&'?3:0),b,w,h,fill)})
  c=back;
  let layer=sheet(110,30),ctx=layer.getContext('2d');
  for(let k=0;k<19;k++)ctx.drawImage(mask,0,k,100,1,3+Math.floor((19-k)/5),3+k,100,1);
  for(let a=-2;a<=2;a++)for(let b=-2;b<=5;b++)if(!(Math.abs(a)===2&&(b===-2||b===5)))c.drawImage(layer,x-3+a,y-3+b)
  c.globalCompositeOperation='source-atop';rect(0,y-2,121,26,ink);c.globalCompositeOperation='source-over';
  c.drawImage(layer,x-3,y-3)
 }
 draw('톨게이트&',13,25,stripe(0,18,'#ffffff','#c5edff'))
 draw('휴게소질주',7,50,stripe(0,18,'#fffa75','#ffab19'))
 return dest
}
const logo=drawLogo()
function sign(x,y,w,h,t,sz){
 box(x+1,y+2,w,h,ink,ink,2);box(x,y,w,h,'#007767',ink,2);box(x+2,y+2,w-4,h-4,'#00876a',cream,1);
 label(t,x+w/2,y+h*.51,sz,'white')
}
function title(x,y,w){
 c.save();c.translate(x,y);c.scale(w/121,w/121);c.rotate(-.042);
 c.drawImage(logo,0,0);
 sign(23,1,63,20,'고속도로',11);
 for(let i=0;i<3;i++){
  let ax=89+i*7;poly([ax,4,ax+5,4,ax+8,10,ax+3,16,ax-2,16,ax+3,10],i===1?cream:gold)
 }
 c.restore()
}
const climates=[
 ['#1388e8','#92e0ff','#fff4bd','#91c6c4','#529797','#247772','#15544a','#6fbc42','#354562','#687894'],
 ['#573584','#ff9271','#ffdc86','#dc8378','#a46671','#733f62','#402f54','#b57736','#3b344e','#816170'],
 ['#0c2344','#256b94','#91e4e5','#3c7892','#285776','#183a60','#102846','#216365','#172844','#425778'],
 ['#2583b5','#ffedab','#fffdcf','#bab796','#829887','#567751','#375837','#c5a235','#423f4c','#887975'],
 ['#384f73','#8ea9bf','#dcebec','#91a5b4','#5c7b90','#395a67','#1b3d4f','#426f52','#2d394c','#5a7488']
];
function cloud(x,y,s,col,shade){
 const blocks=[[0,0,67,3],[7,-4,48,5],[13,-8,39,6],[20,-13,21,7],[23,-16,12,4],[38,-10,8,4],[48,-6,11,4],[-8,2,18,1],[61,0,12,2]];
 for(const [a,b,w,h] of blocks)rect(x+s*a,y+s*b,w*s,h*s,col)
 rect(x+17*s,y-4*s,17*s,3*s,shade);rect(x+4*s,y,53*s,2*s,shade);rect(x+29*s,y-7*s,9*s,4*s,shade)
}
function tree(x,y,h,shade,light){
 rect(x-h*.06,y-h*.5,h*.12,h*.5,ink)
 for(let j=0;j<3;j++){
  let r=h*(.16+j*.055),b=y-h*(.57-j*.22)
  for(let i=0;i<h*.41;i+=2){let t=Math.round(r*i/(h*.41));rect(x-t,b-h*.41+i,2*t+1,2,shade);rect(x-t,b-h*.41+i,Math.max(1,t*.6),2,light)}
 }
}
function backdrop(w,h,p,home=false,variant=0){
 const back=c,a=sheet(w,h);c=a.getContext('2d');let r=rand(113+variant),night=p===climates[2]
 rect(0,0,w,h,stripe(0,h*.55,p[0],p[1]))
 rect(0,h*.55,w,h*.45,stripe(h*.55,h*.45,p[1],p[2]))
 let sx=w*(home?.68:.29),sy=h*.43,s=Math.min(w*.075,h*.14)
 for(let i=-s;i<=s;i++){let t=Math.sqrt(s*s-i*i);rect(sx-t,sy+i,2*t,1,night?'#f0feff':'#fffad4')}
 if(night)for(let i=0;i<90;i++)rect(w*r(),h*r()*.78,1,1,cream)
 for(let i=0;i<15;i++)cloud(w*r()-30,h*(.15+r()*.59),(.3+r()*.7)*h/122,night?'#367396':p[2],p[1])
 for(let i=0;i<6;i++){let x=w*(.48+r()*.39),y=h*(.15+r()*.31);line(x,y,x+2,y+2,p[5]);line(x+2,y+2,x+5,y-1,p[5])}
 for(let i=0;i<3;i++){
  let Y=h*.68,noise=0
  for(let x=0;x<w;x+=2){
   noise=noise*.95+r()*2-1;Y=h*(.69+i*.088+.056*Math.sin(x*.045+variant+i*2)+.065*Math.sin(x*.019+i+2))+noise
   rect(x,Y,2,h,p[3+i]);if(r()>.65)rect(x,Y,2,r()*6,p[2+i])
  }
  if(!i)for(let j=0;j<w/5;j++){
   let x=w*r(),y=h*(.68+.17*r()),b=4+r()*11
   rect(x,y,b,h,p[4]);rect(x,y,b*.4,h,p[3]);rect(x+2,y-2,b*.36,2,p[4])
   for(let l=2;l<22;l+=4)if(r()>.42)rect(x+2,y+l,b-5,1,night?gold:p[1])
  }
 }
 if(home||variant%3===0){
  let ax=w*(home?.81:.69),by=h*.87,H=Math.min(h*.66,w*.205),clr=night?'#ffb66a':'#dd5038'
  for(let k=-1;k<2;k++)for(let i=0;i<H;i++){
   let z=i/H,yy=by-H*(.86-2.66*z*(1-z)),x=ax+(i+k*H)
   rect(x,yy,2,2,clr);if(!(i%6))rect(x,yy,1,by-yy,clr)
  }
  for(let k=-1;k<2;k++){let x=ax+k*H;rect(x-3,by-H,7,H*1.3,clr);rect(x-2,by-H,2,H,'#ff9151');rect(x-3,by-H,7,3,cream)}
  rect(ax-2*H,by,H*4,5,ink);rect(ax-2*H,by,H*4,2,clr)
 }
 for(let i=0;i<w/2;i++) {
  let x=r()*w,y=h*(.88+r()*.11),d=r()*12+3
  rect(x-d/2,y,d,h,p[6]);rect(x-d/2+1,y-2,d*.67,3,p[7])
 }
 for(let i=0;i<45;i++){let x=r()*w;tree(x,h+4,Math.pow(Math.abs(x/w-.5)*2,3)*h*(.2+r()*.4)+6,p[6],p[5])}
 c=back;return a
}
function vehicle(color,hero=false,van=false){
 let a=sheet(72,54),prev=c;c=a.getContext('2d')
 const l=ink,glass='#27547c',high='#75c6e8',red=hero?'#ff4126':color,dim=hero?'#a91d27':'#293a55'
 const R=rect
 R(6,40,12,13,l);R(54,40,12,13,l);R(8,49,8,2,'#263552');R(56,49,8,2,'#263552')
 if(hero){
  R(17,9,38,6,l);box(19,3,18,9,'#ec9026');R(22,5,12,2,gold);R(24,3,2,8,l);R(31,3,2,8,l)
  box(37,1,15,11,'#23bfae');R(40,3,9,2,mint);R(43,2,2,9,l);R(17,10,38,1,'#667b97')
 }
 let top=van?0:12;
 box(12,top,48,24,red);R(10,top+4,52,28-top,l);R(12,top+5,48,24-top,red)
 R(9,top+9,54,16,l);R(11,top+9,50,14,red)
 R(15,top+2,42,1,'#ffedd0')
 box(14,top+4,44,26-top,glass,l,2)
 R(16,top+6,40,2,high);R(18,top+8,36,2,'#438fb7')
 for(let j=0;j<Math.min(6,19-top);j++){R(23-j,top+6+j,7,1,'#99e8fa');R(32-j,top+6+j,2,1,'#96d8f5')}
 R(16,25,40,3,'#18304b');R(19,23,9,2,l);R(44,23,9,2,l)
 if(van)R(35,5,2,24,ink)
 R(30,top+4,12,2,'#ff524d')
 for(let x of [1,61]){box(x,23,10,6,red,l,1);R(x+2,24,5,1,cream)}
 box(5,28,62,19,red);R(8,30,56,2,hero?'#ff9062':'#ffffff9c');R(9,32,54,1,red)
 R(7,39,58,6,dim);R(20,33,32,8,red);R(23,40,26,1,dim)
 for(let x of [7,51]){box(x,33,14,7,'#ee1932',l,1);R(x+2,34,10,2,'#ff9896');R(x+1,37,4,2,'#ffce47');R(x+7,37,6,1,'#fe614d')}
 R(33,34,6,2,l);R(34,34,4,1,'#dadeeb')
 box(6,43,60,6,'#485675',l,1);R(9,44,54,1,'#adbecb');R(12,46,7,1,ink);R(53,46,7,1,ink)
 box(27,39,18,8,'#ffdc69',l,1);for(let i of [30,32,35,38,40])R(i,41,i%2+1,4,l)
 R(49,48,7,3,l);R(50,49,5,1,'#b2bacd')
 c=prev;return a
}
const cars=[vehicle(null,true),vehicle('#48aaff'),vehicle('#fbbe23'),vehicle('#f3efdf',false,true),vehicle('#28d2ac')];
function car(x,y,w,id=0){
 rect(x-w*.52,y-w*.11,w*1.04,w*.1,'#0d1a34b0');rect(x-w*.43,y-w*.07,w*.86,w*.09,'#0d1a34b0')
 c.drawImage(cars[id],Math.round(x-w/2),Math.round(y-w*.75),Math.round(w),Math.round(w*.75))
}
function cup(x,y,s){
 c.save();c.translate(x,y);c.scale(s,s)
 rect(-7,-7,14,13,ink);rect(-6,-4,12,13,ink);rect(-5,-6,10,12,cream);rect(-4,4,8,3,cream)
 rect(-6,-2,12,6,'#c16b36');rect(-2,-1,4,4,gold);box(-9,-10,18,5,'#eee9e1',ink,1);rect(-7,-11,14,2,ink)
 c.restore()
}
function star(x,y,s,lit=true){
 const rows=['....##....','....##....','...####...','##########','.########.','..######..','..######..','.###..###.','.##....##.']
 for(let j=0;j<rows.length;j++)for(let i=0;i<10;i++)if(rows[j][i]==='#')rect(x+(i-5)*s,y+(j-4)*s,s,s,lit?(j>5?'#ffab2b':gold):'#52667c')
}
// Perspective is sampled per scanline so corners can move without distorting the sprites.
function road(w,h,hz,p,dist,hero,small,bend=0){
 const L=h-hz,origin=w*(hero&&!small?.635:.5),span=hero?w*.64:Math.min(w*.62,h*.91)
 function mid(t){return origin+((hero&&!small?w*.1:0)*t)+bend*(1-t)**2}
 function half(t){return 9+span*t}
 rect(0,hz,w,L,p[7])
 for(let i=0;i<L;i++){
  let t=i/L,b=half(t),m=mid(t),a=m-b,z=m+b,idx=Math.floor(3/(t+.033)+dist*.13)
  if(idx%2)rect(0,hz+i,w,1,'#101c371e')
  rect(a-b*.12,hz+i,b*2.24,1,p[9])
  rect(a,hz+i,b*2,1,p[8])
  if(idx%2)rect(a,hz+i,b*2,1,'#ffffff0a')
  for(let side of [-1,1]){
   let edge=m+b*side
   rect(edge-b*.025,hz+i,b*.05,1,idx%2?'#fc5734':cream)
   rect(m+side*b*.94-b*.007,hz+i,Math.max(1,b*.013),1,cream)
   if(idx%3!==0)rect(m+side*b/3-b*.012,hz+i,Math.max(1,b*.024),1,'#faf9df')
   rect(m+b*.55*side,hz+i,.045*b,1,'#0f1a382a')
  }
 }
 for(let side of [-1,1]){
  let ex=mid(1)+side*half(1)*1.17,ax=mid(0)+side*10,sy=hz-2
  for(let j=15;j>=0;j--){
   let t=1/(1+(j+1-((dist*.076)%1))*.65),x=ax+(ex-ax)*t,y=hz+L*t
   rect(x-3*t,y-L*t*.15,7*t,L*t*.17,ink)
   rect(x-3*t,y-L*t*.15,4*t,L*t*.17,'#8ea7b4')
   if(j%3===1){rect(x-2*t,y-L*t*.24,4*t,L*t*.1,ink);rect(x-4*t,y-L*t*.24,8*t,5*t,gold)}
  }
  for(let [a,b,col] of [[.78,.9,ink],[.78,.86,'#9eb5c9'],[.78,.81,'#fffee7']])poly([ax,sy,ex,hz+L*a,ex,hz+L*b,ax,sy+2],col)
 }
 return {mid,half}
}
function homeArt(ctx,w,h,withLogo=true){
 c=ctx;c.imageSmoothingEnabled=false;
 let small=w/h<1.03,hor=Math.round(h*(small?.515:.555)),p=climates[0];
 c.drawImage(backdrop(w,hor,p,true),0,0)
 road(w,h,hor,p,5,true,small)
 let scale=Math.min(h/320,w/465)*(small?.81:1)
 let xx=w*(small?.775:.811),yy=hor-h*(small?.068:.161)
 c.save();c.translate(xx,yy);c.scale(scale,scale)
 for(let u of [-41,36]){rect(u,0,5,64,ink);rect(u+1,0,2,63,'#ccd4d5')}
 box(-48,-12,96,33,'#047460');box(-46,-10,92,29,'#02856a',cream,1)
 cup(-34,5,.84);label('휴게소',-1,5,13,'#fff');line(26,10,36,0,'#fff',3);rect(28,0,11,3,'#fff');rect(36,0,3,11,'#fff')
 c.restore();
 let x=w*(small?.5:.713),y=h*(small?.686:.856),cw=Math.min(w*(small?.34:.269),h*.49);
 for(let j of [-1,1])for(let i=0;i<3;i++){
  let u=x+j*cw*(.48+i*.034),v=y-cw*(.07-i*.017)
  line(u,v,u+j*cw*.3,v+cw*.1,i%2?'#d3e2ec77':'#ffffff88',2)
 }
 car(x,y,cw)
 for(let d of [-1,1]){
  for(let j=0;j<4;j++){
   let q=cw*.016*(4-j),fx=x+cw*(.46+j*.05)*d,fy=y+j*cw*.015
   rect(fx-q,fy-q,2*q,q*1.3,j%2?'#e4ebec':'#a3b8c9')
  }
 }
 if(withLogo){
  let tw=Math.min(w*(small?.91:.496),h*(small?.51:.756))
  title(small?(w-tw)/2:w*.048,small?Math.max(h*.087,Math.min(h*.119,h*69/innerHeight)):h*.078,tw)
 }
}
