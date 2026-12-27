/* Original sprite painter. All coordinates are logical pixels. */
const Art = (()=>{
let c,seed
const ink='#392332',cream='#fff3ce',red='#db4034',gold='#ffc441',leaf='#26946b'
const rand=n=>((seed=seed*16807%2147483647)%n)
function r(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function oval(x,y,a,b,col){
 for(let j=-b;j<=b;j++){
 let w=Math.round(a*Math.sqrt(1-j*j/(b+.35)**2))
 r(x-w,y+j,2*w+1,1,col)
 }}
function box(x,y,w,h,col,k=2){r(x+k,y,w-2*k,h,col);r(x,y+k,w,h-2*k,col)}
function line(x,y,X,Y,width,col){
 const n=Math.max(1,Math.abs(x-X),Math.abs(y-Y))
 for(let i=0;i<=n;i++)r(x+(X-x)*i/n,y+(Y-y)*i/n,width,width,col)
}
function text(s,x,y,size,color){c.font=size+'px Pixel,sans-serif';c.textAlign='center';c.fillStyle=color;c.fillText(s,x,y)}
function star(x,y){r(x-3,y,7,1,gold);r(x,y-4,1,9,gold);r(x-1,y-1,3,3,'#fffbd2')}
function person(x,y,id,mood=0,blink=false){
 c.save();c.translate(x,y)
 const seller=id===0, granny=id===1, hat=id===2,bun=id===3, specs=granny||id===4
 const shirt=['#0d977d','#bc7099','#5685b4','#ffaf41','#3c9f94','#ec6046'][id],skin=id===2?'#f5af76':'#ffcea0',shade='#e9916c',hair=['#593340','#695064','#463444','#934437','#403444','#653947'][id]
 if(seller||bun){oval(18,12,13,12,ink);oval(18,12,11,10,hair);r(9,7,4,3,'#a85a48')}
 // jacket, sleeves and collar
 oval(38,76,33,23,ink);oval(38,76,30,21,shirt)
 r(9,74,58,20,shirt)
 if(granny)for(let i=0;i<22;i++)box(13+rand(50),65+rand(20),4,4,i%2?'#ffbfc5':'#884b75',1)
 for(let i=0;i<10;i++)r(27+i,59+i,22-2*i,1,cream)
 r(34,58,8,6,shade)
 if(seller){r(17,61,6,19,'#ffdfa6');r(53,61,6,19,'#ffdfa6');box(17,69,42,23,cream);r(20,71,3,3,'#b95f37');r(53,71,3,3,'#b95f37');box(32,73,12,7,red)}
 oval(38,32,33,29,ink);oval(38,32,31,27,hair)
 if(granny){
 for(let i=0;i<10;i++){
 const a=i*.39-.2,xx=Math.round(38-30*Math.cos(a)),yy=Math.round(29-19*Math.sin(a))
 oval(xx,yy,10,10,ink);oval(xx,yy-1,8,8,hair);oval(xx-2,yy-5,3,2,'#a18a91')
 }}
 for(let i of [9,67]){oval(i,43,6,7,ink);oval(i,43,4,5,skin);r(i-1,43,3,2,shade)}
 oval(38,41,28,23,ink);oval(38,41,26,21,shade);oval(38,39,26,21,skin)
 if(!hat){
 for(let i=0;i<5;i++){let xx=16+i*11,yy=granny?21+(i%2)*3:18+Math.abs(2-i)*3;oval(xx,yy,8,7,ink);oval(xx,yy-2,8,7,hair);r(xx-5,yy-3,6,2,granny?'#8e7381':'#ac604b')}
 }
 if(seller||hat){
 if(seller){line(11,19,1,11,6,ink);line(11,20,0,24,5,ink);line(10,18,2,13,4,red);line(10,20,2,24,3,red)}
 box(6,12,64,12,ink);box(7,14,62,8,seller?red:leaf);r(12,14,51,2,seller?'#ff8360':'#86e082')
 if(hat){oval(37,13,28,12,ink);oval(37,14,26,11,leaf);box(12,19,64,9,ink);box(14,20,60,6,'#ffb139');r(33,7,9,8,cream)}
 else{box(30,12,16,12,cream);box(35,15,6,6,red,1)}
 }
 for(let i of [26,50]){
 if(specs){box(i-11,35,21,15,ink,3);box(i-9,37,17,11,'#ffe0ba');r(i-7,38,4,2,'#fff');r(34,39,8,2,ink)}
 let d=i===26?1:-1
 line(i-d*4,31+(mood<0?-2:0),i+d*4,30+(mood<0?3:0),2,ink)
 if(blink) r(i-3,42,8,2,ink)
 else if(mood>0||seller){line(i-4,42,i,38,2,ink);line(i,38,i+4,42,2,ink)}
 else {box(i-2,38,5,8,ink,1);r(i-1,38,2,2,cream)}
 oval(i-5*d,50,5,2,'#f68976')
 }
 if(mood<0){r(34,53,9,2,ink);r(33,55,2,2,ink);r(42,55,2,2,ink)}
 else if(seller||mood>0||granny){box(32,50,13,8,ink);r(34,51,9,2,cream);r(36,55,6,2,'#ff7270')}
 else{r(35,51,7,2,ink);r(42,49,2,2,ink)}
 if(seller){
 for(let i of [71,83]){line(63,70,i,37,5,ink);line(64,71,i+1,38,2,'#b2d2cf');box(i-1,34,7,9,ink);box(i,35,5,7,cream,1)}
 }
 const hx=seller?64:10
 oval(hx,71,9,9,ink);oval(hx,71,7,7,shade);oval(hx,69,7,5,skin)
 r(hx-5,69,8,1,shade)
 c.restore()
}
function food(id,x,y,w,h){
 c.save();c.translate(x,y);seed=13+id*75
 const base=['#815033','#a4271d','#91502b','#b4311f','#6d3022'][id]
 oval(0,0,w,h,base)
 for(let i=0;i<w*h*.28;i++){
 const a=rand(w*2)-w,b=rand(h*2)-h
 if(a*a/w/w+b*b/h/h>.85)continue
 let z=rand(7)-3
 if(id===0){line(a,b,a+6,b+z,2,'#684135');line(a,b,a+5,b+z,1,rand(2)?'#ffe197':'#aeb8a1');r(a,b,1,1,ink);r(a+6,b+z-1,1,3,'#e3c973')}
 if(id===1||id===2){let p=(id===1?['#ff8743','#ec4522','#b82016','#ffa446']:['#efa647','#ffc871','#964621','#c47e2e'])[rand(4)]
 line(a-3,b+2,a,b,2,p);line(a,b,a+4,b+z,2,p)}
 if(id===3){box(a-4,b-2,9,6,rand(2)?'#f65a22':'#e73720',1);line(a-3,b-1,a+2,b+z,1,'#ffae50');r(a-3,b,4,1,'#ffcf6f')}
 if(id===4){box(a-2,b-1,7,5,rand(2)?'#ad5325':'#843819',1);r(a-2,b,5,1,'#e68942')}
 }
 if(id===4)for(let a of [-.45,.35]){oval(Math.round(w*a),-2,5,4,'#ffc279');oval(Math.round(w*a),-3,4,3,'#ffe7aa')}
 for(let i=0;i<w/2;i++){
 let a=rand(w*1.5|0)-(w*.75|0),b=rand(h)-h*.6
 if(i%3===0)line(a,b,a+3,b+rand(6)-3,2,i%2?'#32803e':'#8cb73c')
 else r(a,b,2,1,'#fff1ac')
 } c.restore()
}
function tray(id,x,y){
 box(x,y,50,32,ink);box(x+1,y+1,48,29,'#81949c');box(x+2,y+1,46,26,'#fff9e3');box(x+4,y+3,42,22,'#59616b')
 food(id,x+24,y+14,19,10)
 r(x+4,y+27,42,2,'#c9ded7')
}
function scale(x,y){
 box(x-30,y,60,24,ink);box(x-28,y+2,56,20,'#b6ccba')
 r(x-27,y+2,54,3,cream);box(x-23,y+6,34,13,'#19333b');text('100',x-6,y+17,11,'#94fb81')
 r(x+14,y+7,9,5,red);r(x+14,y+14,9,5,gold)
 box(x-32,y-5,64,9,ink);box(x-30,y-4,60,5,'#f1ffef')
 oval(x,y-6,25,5,ink);oval(x,y-8,25,6,cream);food(3,x,y-11,20,8)
}
function market(w,h,mid,base){
 seed=45
 r(0,0,w,h,'#80d4d4')
 for(let i=0;i<50;i++)box(rand(w),rand(94),rand(45)+15,9,'#fff5d6',3)
 for(let layer=0;layer<2;layer++)for(let i=-50;i<w;i+=63){
 let y=base-150+rand(42)+layer*32
 r(i,y,62,180,layer?'#fab67b':'#f8dfad');r(i,y,62,5,'#bc7760')
 for(let j=0;j<3;j++){r(i+5+j*19,y+9,14,25,'#b4765c');r(i+6+j*19,y+10,12,21,'#79adaa');r(i+6+j*19,y+20,12,2,cream)}
 }
 for(let i=-70;i<w;i+=84){
 let y=base-86+rand(20),col=['#228879','#e95939','#277e99'][rand(3)]
 r(i,y,86,110,'#744144');r(i+6,y+10,75,80,'#4a3341')
 for(let j=0;j<3;j++){r(i+12,y+33+j*19,62,3,'#b06647');for(let k=0;k<8;k++)box(i+13+k*8,y+23+j*19,6,10,['#df984b','#935345','#6dad69'][rand(3)],1)}
 for(let j=0;j<7;j++){r(i+j*12,y-8,12,18,j%2?cream:col);box(i+j*12,y+4,12,11,j%2?'#f0cf92':col)}
 r(i,y-11,84,4,'#703738')
 for(let j=0;j<45;j++){let a=i+rand(84),b=base-7-rand(23);oval(a,b,5,6,['#477c43','#76a836','#b7cf45','#e7692a','#fab12a'][rand(5)])}
 }
 for(let side of [-1,1])for(let i=0;i<3;i++){
 let x=mid+side*(137+i*103)-14,y=base-157-rand(23)
 r(x+13,0,3,y,ink);box(x,y,29,61,ink);box(x+2,y+2,25,57,i%2?'#107667':'#bd3830')
 ;['반찬','채소','과일'][i].split('').forEach((s,k)=>text(s,x+14,y+27+k*20,17,cream))
 }
 for(let x=0;x<w;x++){let y=base-163+Math.round(11*Math.cos((x-mid)/58));r(x,y,1,2,ink)
 if((x-mid)%41===0){r(x-2,y,5,6,ink);oval(x,y+9,4,5,'#ee903a');oval(x,y+8,3,4,'#fff5a0')}}
 r(0,base-4,w,h,'#572931')
 r(0,base,w,42,'#eea155')
 for(let i=0;i<90;i++)r(rand(w),base+rand(40),rand(40),1,'#ce783e')
 r(0,base+41,w,h,'#6a322d')
 for(let x=mid%33-33;x<w;x+=33){r(x,base+44,31,h,'#934933');r(x,base+44,2,h,'#b75b33');for(let i=0;i<8;i++)r(x+rand(27),base+48+rand(95),2,rand(40),'#843b30')}
 r(0,base+41,w,5,'#54272b');r(0,base+46,w,2,'#ffc367')
}
function canopy(w,H){
 for(let i=-1;i<w/24;i++){
 let x=i*24,col=i%2?'#ed4531':'#ffeeb2'
 box(x,H-10,24,18,ink,4);r(x,0,24,H,col);box(x,H-10,24,16,i%2?'#b52b2b':'#e8af68',4);box(x,H-12,24,14,col,4);r(x,0,24,4,i%2?'#ff7752':cream);r(x,H-11,24,2,i%2?'#fb6846':'#fffcdc')
 }}
function scene(canvas,w,h,home,blink=false){
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 c=canvas.getContext('2d');let m=w>>1,base=home?(h>>1)+46:Math.round(h*.46)
 market(w,h,m,base)
 if(home){
 person(m-101,base-79,0,0,blink);person(m+25,base-79,1,0,blink)
 for(let i=-Math.ceil(w/102);i<=Math.ceil(w/102);i++)if(i)tray((i+12)%5,m+i*51-25,base+4)
 scale(m,base+10)
 for(const [x,y] of [[-105,-73],[-17,-63],[103,-47],[13,-37],[-100,-120],[98,-147]])star(m+x,base+y)
 }
 canopy(w,home?Math.max(12,Math.min(48,(h>>1)-150)):15)
}
function paint(canvas,type,n,mood=0){
 c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);seed=64
 if(type==='person')person(0,0,n,mood)
 if(type==='tray')tray(n,0,2)
 if(type==='bowl'&&n>=0)food(n,32,16,25,11)
}
return {scene,paint}
})()
