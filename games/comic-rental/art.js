// Pixel coordinates for the storefront, souvenir prints and game pieces.
function shop(c,w=480,h=320,mode='home'){
 c.width=w;c.height=h
 const p=c.getContext('2d'),D='#39202a',B='#713835',W='#fff2c8',Y='#ffc24a',O='#ee8033',G='#268574',L='#85e1b3'
 let seed=77
 const r=n=>((seed=seed*16807%2147483647)%n)|0
 function box(x,y,a,b,k){p.fillStyle=k;p.fillRect(Math.floor(x),Math.floor(y),a,b)}
 function rect(x,y,a,b,k,t=1,d=D){box(x-t,y-t,a+t*2,b+t*2,d);box(x,y,a,b,k)}
 function line(x,y,x1,y1,k,t=1){let n=Math.max(Math.abs(x1-x),Math.abs(y1-y),1)
 for(let i=0;i<=n;i++)box(x+(x1-x)*i/n,y+(y1-y)*i/n,t,t,k)}
 function shape(points,k){ // scanline rasterization
 let yy=points.map(a=>a[1])
 for(let y=Math.min(...yy);y<Math.max(...yy);y++){
 let xs=[];points.forEach(([x1,y1],i)=>{let [x2,y2]=points[(i+1)%points.length];if((y1>y)!=(y2>y))xs.push(Math.round(x1+(y-y1)*(x2-x1)/(y2-y1)))})
 xs.sort((a,b)=>a-b);for(let j=0;j<xs.length;j+=2)box(xs[j],y,xs[j+1]-xs[j],1,k)}}
 function flip(fn){fn();p.save();p.scale(-1,1);fn();p.restore()}
 function at(x,y,fn){p.save();p.translate(x,y);fn();p.restore()}
 function spark(x,y,k=W){box(x-1,y-3,2,8,k);box(x-3,y,6,2,k);box(x-2,y-1,4,4,k)}
 function cat(){
 // paws, striped ears, whiskers and an open comic
 flip(()=>{
 shape([[0,54],[23,49],[31,59],[36,82],[0,82]],D)
 shape([[0,53],[22,52],[29,60],[33,80],[0,80]],W)
 box(15,58,6,16,G);box(15,60,2,10,L)
 shape([[0,9],[13,10],[26,0],[31,0],[34,4],[35,25],[40,34],[40,47],[35,55],[25,60],[15,63],[0,63]],D)
 shape([[0,12],[14,13],[27,3],[30,3],[31,6],[32,26],[37,34],[37,46],[33,53],[24,57],[13,60],[0,60]],'#e89554')
 shape([[0,12],[14,13],[27,3],[30,3],[31,7],[31,26],[37,34],[37,44],[33,50],[24,55],[12,57],[0,57]],W)
 shape([[0,12],[14,13],[27,3],[30,3],[31,7],[32,25],[35,32],[25,30],[20,25],[16,26],[11,24],[7,25],[0,21]],'#ffab43')
 shape([[20,15],[28,7],[29,21]],B);shape([[22,16],[27,11],[28,20]],'#ff9073')
 box(6,13,4,7,O);box(6,20,2,2,O)
 box(32,31,3,5,O);box(29,33,5,3,O)
 box(32,39,5,3,O)
 box(12,31,5,10,D);box(11,33,7,6,D);box(12,32,2,3,'white')
 box(19,42,9,4,'#ff9981');box(21,41,5,6,'#ff9981')
 line(32,42,44,40,D,2);line(32,46,43,49,D,2)
 box(1,45,5,2,D);box(5,43,2,3,D)
 })
 box(-2,41,4,4,D);box(-3,41,6,2,B)
 rect(-3,61,6,5,Y,1);box(-1,64,2,2,O)
 flip(()=>{
 shape([[0,70],[21,63],[32,63],[29,91],[0,96]],D)
 shape([[0,73],[21,66],[29,66],[26,89],[0,93]],'#279d8c')
 shape([[2,72],[19,65],[26,65],[26,69],[2,76]],W)
 line(3,76,26,69,D,2);line(3,89,24,84,'#135764',2)
 box(0,76,1,17,D);line(4,79,19,75,L,2)
 box(10,80,6,4,Y);box(12,78,2,8,Y)
 shape([[21,73],[24,70],[34,70],[38,74],[38,81],[34,86],[23,86],[20,83]],D)
 rect(23,73,11,10,'#f1b976',0);box(22,76,13,5,W);box(24,73,9,8,W)
 box(25,79,1,3,'#cf8552');box(29,79,1,3,'#cf8552')
 })
 }
 if(mode==='cat'){at(w>>1,2,cat);return}
 let m=w>>1,a=Math.min(110,Math.max(54,Math.floor(w*.245)))
 p.translate(m,0)
 box(-m,0,w,320,D)
 // Evening window
 for(let [y,k] of [[0,'#ea8763'],[46,'#ffa96a'],[90,'#ffc374'],[123,'#ffdb8a'],[150,'#fff2b3']])box(-a,y,a*2,200-y,k)
 for(let i=0;i<36;i++){let x=r(a*2)-a,y=85+r(70);box(x,y,12+r(25),2,'#ffe995');box(x+4,y-2,r(20),2,'#fff1b3')}
 box(a-44,114,22,30,'#fff9ca');box(a-48,118,30,22,'#fff9ca')
 for(let i=-a;i<a;i+=16){let y=144+r(22);box(i,y,17,50,'#ec9761');box(i+4,y-3,7,4,'#ec9761')
 for(let j=0;j<3;j++)box(i+j*5+2,y+4,3,5,'#ffcd79')}
 for(let i=-a;i<a;i+=26){let y=155+r(23);box(i,y,26,41,'#b7604d');box(i,y,26,2,'#8f4643')
 for(let j=0;j<3;j++)box(i+j*7+3,y+5,5,8,j==1?Y:'#874243')}
 for(let i=-a;i<a;i++)for(let j=0;j<2;j++)box(i,121+j*5+Math.round(17*(1-i*i/(a*a))),1,1,'#934c43')
 box(-a+18,117,3,65,'#8b4040');box(-a+13,121,13,2,B)
 flip(()=>{rect(a-5,0,6,186,'#aa4d32',2);box(a-5,0,2,185,Y)
 if(a>69){rect(a-28,0,3,182,B);box(a-29,0,1,182,Y)}})
 rect(-a,177,2*a,11,'#a55739',2);box(-a,178,2*a,3,Y)
 let colors=['#eb7551','#fcc76a','#6fbcaa','#f7de9b','#5996a3','#d74b45','#f6a57b','#8caa79']
 function shelf(x){
 box(x,0,90,201,'#50202a')
 for(let y=24;y<209;y+=44){
 for(let j=x+5;j<x+81;){
 let bw=Math.min(5+r(6),x+85-j),ht=25+r(11),k=colors[r(8)]
 rect(j,y-ht,bw,ht,k)
 box(j,y-ht,1,ht,'#ffe6a788');box(j+bw-2,y-ht,2,ht,'#6a192b4a')
 box(j,y-ht+3,bw,2,W);box(j,y-6,bw,3,W)
 for(let t=0;t<3;t++)box(j+2,y-ht+7+4*t,Math.max(1,bw-4),r(3)+1,B)
 box(j+2,y-5,2,1,B);j+=bw+1
 }
 box(x,y-36,90,36,'#5a162640');box(x,y-36,90,8,'#4015285e')
 rect(x+1,y,88,6,'#aa5234');box(x,y,90,2,'#ffad59');box(x,y+5,90,1,B)
 if(r(3)===0){rect(x+35,y,17,6,W);box(x+38,y+2,10,2,'#c3653b')}
 }
 rect(x,0,5,198,'#9a4530');box(x,0,2,198,'#eb8d44')
 rect(x+85,0,5,198,'#9a4530');box(x+85,0,2,198,'#eb8d44')
 }
 for(let i=a;i<m+1;i+=91){shelf(i);shelf(-i-90)}
 box(-m,0,w,32,'#42122188')
 for(let i=0;i<4;i++)rect(-m,i*7,w,6,i===3?'#a95432':'#7c382e')
 box(-m,24,w,2,'#db7536')
 function lamp(x){at(x,0,()=>{
 box(-1,0,3,40,D);rect(-5,35,10,10,G,2)
 rect(-6,53,12,10,'#fffabe',2);box(-3,63,6,2,Y)
 shape([[-24,58],[-24,52],[-10,41],[10,41],[24,52],[24,58]],D)
 shape([[-21,55],[-21,53],[-9,43],[9,43],[21,53],[21,55]],G)
 line(-14,51,-6,45,L,2);box(-21,55,42,1,Y)
 shape([[-21,58],[-74,166],[74,166],[21,58]],'#ffdc6426')
 })}
 if(w>245){lamp(-Math.floor(m*.68));lamp(Math.floor(m*.68))}
 function plant(x,y){at(x,y,()=>{
 for(let j=0;j<9;j++){let dx=r(42)-21,dy=-17-r(25);line(0,0,dx,dy,D,2);rect(dx-4,dy-4,9,8,'#166355');box(dx-3,dy-6,7,8,G);box(dx-3,dy-5,5,2,'#acce60')}
 rect(-12,-15,24,15,O,2);rect(-14,-18,28,5,'#ee7750',2);box(-11,-10,4,9,Y);box(-14,-18,28,2,Y)
 })}
 plant(-a+7,177)
 if(a>77)plant(a-8,177)
 // Maple counter
 for(let y=185;y<320;y+=28){
 rect(-m,y,w,26,'#b66136');box(-m,y,w,3,'#faac55');box(-m,y+4,w,7,'#dc813c')
 for(let i=0;i<w/4;i++)box(-m+r(w),y+r(22)+3,3+r(28),1,r(2)?'#eb9245':'#9f482d')
 }
 function stack(x,y,n){at(x,y,()=>{
 box(-29,-1,60,5,'#63242a88')
 for(let i=0;i<n;i++){let j=r(8)-4,t=-i*10-10,k=colors[r(8)]
 rect(j-24,t,48,9,k,2);box(j-17,t+2,40,5,W)
 box(j-13,t+5,33,1,'#d79465');box(j-23,t+1,4,2,W);box(j-19,t+8,40,1,B)
 }})}
 let side=Math.min(101,Math.max(68,Math.floor(m*.51)))
 stack(-side,203,4);stack(-side-37,217,2)
 function noodles(x,y){at(x,y,()=>{
 box(-19,0,42,4,'#6c2d2b99')
 line(2,-25,17,-54,D,3);line(9,-25,24,-53,D,3)
 line(3,-25,18,-53,Y);line(10,-25,25,-52,Y)
 shape([[-20,-31],[20,-31],[14,2],[-14,2]],D)
 shape([[-17,-29],[17,-29],[12,0],[-12,0]],W)
 shape([[-16,-23],[16,-23],[13,-6],[-13,-6]],'#e34a32')
 rect(-20,-32,40,5,W,2);box(-17,-31,34,2,'#cb7334')
 box(-6,-18,12,6,Y);box(-3,-21,6,12,Y)
 for(let i=0;i<2;i++){let a=-12+i*9;line(a,-37,a+3,-43,W,2);line(a+3,-43,a,-49,W,2);line(a,-49,a+3,-55,W,2)}
 })}
 noodles(side,205)
 if(w>300){stack(side+62,224,4);plant(-m+26,217);stack(-m+36,264,5);stack(m-35,272,3)}
 box(-44,193,88,11,'#653034aa');box(-32,201,64,7,'#653034aa')
 at(0,110,cat)
 spark(-50,132);spark(43,119);spark(50,134,Y);spark(-44,122,Y)
 if(mode==='og')return
 for(let y=218;y<320;y++)box(-m,y,w,1,'rgba(54,16,23,'+Math.min(.68,(y-218)*.01)+')')
}
function wordmark(c){
 c.width=360;c.height=92
 const ctx=c.getContext('2d')
 ctx.font='76px Books';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round'
 const words=['만화','책방']
 for(let i=0;i<2;i++){
 let x=180+(i?79:-79)
 for(let [y,s,k] of [[46,14,'#421d21'],[41,13,'#421d21'],[45,5,'#bc5729'],[41,3,'#7c3324']]){
 ctx.lineWidth=s;ctx.strokeStyle=k;ctx.strokeText(words[i],x,y)}
 ctx.fillStyle=i?'#ffd04d':'#fff6d4';ctx.fillText(words[i],x,41)
 }
}
