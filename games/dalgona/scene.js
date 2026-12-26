'use strict';
const $=id=>document.getElementById(id),ink='#301e31', cream='#fff1c7';
function rng(n){return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)}
const sprites={
grid:'<path fill="#a04c30" stroke="#402033" stroke-width="1.5" d="M1 1h5v5H1zM10 1h5v5h-5zM1 10h5v5H1zM10 10h5v5h-5z"/>',
award:'<path fill="#cf3436" stroke="#492331" d="M5 7h6l2 8-5-2-5 2z"/><path fill="#ffca30" stroke="#492331" stroke-width="1.5" d="M5 1h6v1h2v2h1v5h-2v2H4V9H2V4h1V2h2z"/><path fill="#fffacc" d="M7 3h2v2h2v2H9v2H7V7H5V5h2z"/>',
heart:'<path fill="#150f20" d="M2 1h5v2h2V1h5v2h2v6h-2v2h-2v2h-2v2H6v-2H4v-2H2V9H0V3h2z"/><path fill="#c62b40" d="M2 3h4v1h1v1h2V4h1V3h4v6h-2v2h-2v2H6v-2H4V9H2z"/><path fill="#ff554e" d="M2 3h4v1h1v1h2V4h1V3h4v4h-2v2h-2v2H6V9H4V8H2z"/><path fill="#ffdec3" d="M3 4h3v1H5v2H3z"/>',
clock:'<path fill="#ffab33" d="M6 0h4v2H6zM5 3h6v1h2v2h2v6h-2v2h-2v1H5v-1H3v-2H1V6h2V4h2z"/><path fill="#fff6cf" d="M5 5h6v1h2v6h-2v1H5v-1H3V6h2z"/><path fill="#492139" d="M7 5h2v4h2v2H7z"/>',
audio:'<path d="M0 5h3V4h2V2h2V1h2v14H7v-1H5v-2H3v-1H0zM11 5h2v6h-2zM13 2h2v2h-2zM14 4h2v8h-2zM13 12h2v2h-2z"/>',
off:'<path d="M0 5h3V4h2V2h2V1h2v14H7v-1H5v-2H3v-1H0zM10 5h2v2h-2zM12 7h2v2h-2zM14 5h2v2h-2zM10 9h2v2h-2zM14 9h2v2h-2z"/>',
reset:'<path d="M1 1h2v3h1V3h2V2h6v1h2v2h1v7h-2v2h-2v1H5v-1H3v-2H2v-2h3v1h1v1h5v-1h1V6h-1V5H6v1H5v1h3v2H1z"/>'
};
function icon(name){return '<svg aria-hidden="true" viewBox="0 0 16 16" fill="'+ink+'">'+sprites[name]+'</svg>'}
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));

function scenery(canvas,w,h,cx,cy,size,cover=false){
 const g=canvas.getContext('2d'),rand=rng(524);
 canvas.width=w;canvas.height=h;
 const R=(x,y,a,b,k)=>{g.fillStyle=k;g.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b))};
 const I=n=>Math.floor(rand()*n);
 const line=(x,y,u,v,k,r=1)=>{let d=Math.max(Math.abs(u-x),Math.abs(v-y),1);for(let t=0;t<=d;t++)R(x+(u-x)*t/d,y+(v-y)*t/d,r,r,k)};
 const oval=(x,y,a,b,k)=>{for(let i=-b;i<=b;i++){let j=Math.round(a*Math.sqrt(1-(i/b)**2));R(x-j,y+i,2*j+1,1,k)}};
 const word=(s,x,y,n,k)=>{g.fillStyle=k;g.font=n+'px Galm';g.textAlign='center';g.fillText(s,x,y)};
 const shine=(x,y,r)=>{R(x-r,y,r*2+1,1,'#fffab1');R(x,y-r,1,r*2+1,'#fffab1');R(x-1,y-1,3,3,'#fffceb')};
 let desk=Math.round(cy+size*.055),mid=desk-30;
 let sky=g.createLinearGradient(0,0,0,desk);sky.addColorStop(0,'#3686b6');sky.addColorStop(.48,'#73d5e3');sky.addColorStop(.8,'#ffdf91');sky.addColorStop(1,'#f8955d');R(0,0,w,h,sky);
 for(let i=0;i<w/35;i++){
   let x=I(w),y=42+I(Math.max(5,mid-56));
   for(let j=0;j<7;j++){let a=x+I(52)-26,b=I(9)+3;oval(a,y-b,b+6,b,'#fff2c5');R(a-b,y-b,2*b,b+1,'#fff2c5')}
   R(x-30,y,66,2,'#ffdaaa');R(x-14,y+4,34,1,'#fff2c5')
 }
 for(let i=0;i<w+40;i+=14){
   let y=desk-I(40)-40;
   R(i,y,17,100,'#8399a2');R(i,y-3,8,6,'#8399a2');R(i+9,y+2,7,85,'#b1b1a2');
   for(let j=y+5;j<desk;j+=6)R(i+2,j,5,3,'#b9c2b5')
 }
 for(let i=-25;i<w;i+=32){
   let y=desk-23-I(19);R(i,y-11,34,80,'#c98363');R(i+2,y-9,28,40,'#fece89');
   R(i-1,y-12,35,5,'#486578');R(i,y-12,35,1,'#76a3a9');
   R(i+3,y-3,25,39,'#58445a');
   for(let j=0;j<4;j++)R(i+4+j*6,y,4,25,j%2?'#79b2b6':'#ffb569');
   R(i-1,y+8,34,5,'#3f5061');R(i,y+8,32,2,'#5e8588')
 }
 for(let x=16;x<w+60;x+=133){
   R(x,mid-52,4,90,'#535163');R(x-7,mid-48,18,3,'#535163');R(x,mid-20,1,35,'#de8c5e');
   for(let i=0;i<3;i++){R(x-6+i*7,mid-51,2,5,'#535163');
    for(let j=0;j<133;j++)R(x-6+i*7+j,mid-51+(i*6+14)*Math.sin(Math.PI*j/133),1,1,'#5b5563')}
   for(let j=0;j<22;j++){let a=x+I(45)-22,b=mid+I(20);oval(a,b,10,11,'#34646a');oval(a,b-5,10,9,'#428379');oval(a-2,b-9,7,6,'#91b756');oval(a-4,b-12,4,3,'#c5cd5e')}
 }
 // Shop posts and the string of lights
 let e=Math.max(4,Math.floor(w*.038));
 for(let x of [e,w-e-12]){
  R(x-2,0,16,desk,ink);R(x,0,12,desk,'#863b2a');R(x+2,0,6,desk,'#bd5b32');R(x+2,0,1,desk,'#ed9352');
  for(let j=0;j<24;j++)R(x+I(10),I(desk),1,7+I(12),'#6d302960');
  R(x-2,desk-16,16,15,ink);R(x-1,desk-15,14,12,'#5a4350');R(x+2,desk-13,2,2,'#c3b3a0')
 }
 for(let j=0;j<w;j++)R(j,29+18*Math.sin(Math.PI*(j%143)/143),1,2,'#402a3c');
 for(let j=11;j<w;j+=24){let y=Math.round(29+18*Math.sin(Math.PI*(j%143)/143));R(j-2,y,5,6,ink);oval(j,y+8,4,5,'#68342d');oval(j,y+8,3,4,'#ffbf38');oval(j-1,y+7,2,2,'#fff8b8')}
 R(0,0,w,26,ink);
 for(let j=Math.floor(w/2)%24-36,t=0;j<w;j+=24,t++){
  let a=t%2?['#ffda91','#fff3c8','#db925f']:['#c82e32','#f9503e','#932039'];
  oval(j+12,24,13,11,ink);R(j,0,24,24,a[0]);oval(j+12,23,11,10,a[2]);oval(j+12,22,11,8,a[1]);R(j+1,0,22,24,a[1]);R(j+2,1,20,2,a[0]);R(j,19,24,2,a[0]);R(j+4,24,2,3,t%2?'white':'#ff9171')
 }
 // Wooden workbench
 R(0,desk-4,w,7,ink);R(0,desk-2,w,2,'#ffb05e');
 for(let y=desk;y<h;y+=29){
  R(0,y,w,29,'#522434');R(0,y+2,w,26,'#a5482b');R(0,y+2,w,22,y%2?'#c46635':'#ce703c');R(0,y+2,w,2,'#f5984e');
  for(let j=0;j<w*.31;j++)R(I(w),y+5+I(19),I(42)+3,I(2)+1,['#94432e66','#ffc16b55','#b3542f'][I(3)]);
  for(let x=I(150);x<w;x+=177){R(x,y,2,29,'#743128');R(x+2,y+3,1,21,'#f89a56');R(x+6,y+7,3,2,'#762c2a');R(x-6,y+19,3,2,'#763129')}
 }
 let gap=Math.floor(cx-size*.5);
 if(gap>79&&!cover){
   let x=Math.floor(gap*.58),y=Math.max(49,desk-105);
   for(let i of [-16,16])R(x+i,30,2,y-29,ink);
   R(x-25,y,51,93,ink);R(x-23,y+2,47,88,'#b54227');R(x-21,y+4,43,84,'#ffcd69');R(x-19,y+6,39,80,'#fff0ae');
   for(let i of [-16,16])R(x+i,y+8,2,2,'#994432');
   word('달',x,y+29,19,'#bc362a');word('고',x,y+50,19,'#bc362a');word('나',x,y+71,19,'#bc362a');
   word('★ ★ ★',x,y+83,8,'#d8802e');
 }
 if(gap>67&&!cover){
   let x=Math.round(cx+size*.62+size*.167),y=desk-3;
   if(x>w-34)x=w-34;
   const r=(a,b,d,f,c)=>R(x+a,y+b,d,f,c);
   oval(x,y+5,34,4,'#71352a');
   // Toasted calico shopkeeper
   for(let side of [-1,1]){
    for(let j=0;j<23;j++){let l=side<0?-24-Math.floor(j/5):22-j;r(l,j-50,j+4,1,ink);if(j>=3)r(l+2,j-50,j,1,side<0?'#ec8c37':'#fff0ce');if(j>=7)r(l+4,j-50,j-4,1,'#fc9180')}
   }
   oval(x,y-19,30,22,ink);oval(x,y-19,28,20,'#ffeed2');oval(x-11,y-28,13,9,'#ffaf45');
   r(-29,-34,58,9,ink);r(-27,-33,54,6,'#f54539');r(-26,-33,51,2,'#ff946b');
   oval(x,y-30,6,6,ink);oval(x,y-30,5,5,'#fff0c4');oval(x,y-30,3,3,'#ec4833');
   for(let side of [-1,1]){
    let q=side*12;r(q-2,-21,5,7,ink);r(q-1,-21,2,2,'#fff');r(side*19-4,-14,8,3,'#ff9780');
    for(let j=0;j<2;j++)r(side*29-3,-15+j*4,7,1,ink);
    oval(x+side*17,y+1,9,7,ink);oval(x+side*17,y,7,5,'#ffedcd');
    r(side*17-2,1,1,4,'#c8855c');r(side*17+2,1,1,4,'#c8855c')
   }
   r(-2,-17,4,2,'#ae4836');r(-1,-15,2,3,ink);r(-5,-13,4,2,ink);r(1,-13,4,2,ink);r(-6,-15,2,3,ink);r(5,-15,2,3,ink);
   shine(x-36,y-29,4);shine(x+35,y-22,3)
 }
 // Cookie cutters, caramel crumbs
 for(let i=0;i<w*.22;i++){
   let x=I(w),y=desk+11+I(h-desk-9),a=1+I(3);
   R(x,y,a+1,a+1,'#833226');R(x,y-1,a,a,'#ffb336');R(x,y-1,1,1,'#ffe078')
 }
 function cutter(x,y,s,n,ang){
   for(let j=9;j>=0;j--){
    for(let i=0;i<n*2;i++){
      let p=t=>[x+Math.cos(ang+Math.PI*t/n)*s*(t%2?.54:1),y+Math.sin(ang+Math.PI*t/n)*s*(t%2?.43:.8)+j];
      line(...p(i),...p(i+1),j===9||j===2?'#522632':j<2?'#fff5db':i%3===0?'#637087':i%3===1?'#969fad':'#cbd2d0',j===9?4:2)
    }
   }
 }
 if(gap>70){cutter(gap*.51,desk+(h-desk)*.52,29,5,-1.9);cutter(w-gap*.53,h-36,24,4,-.3)}
}
function resizeScene(){
 const m=document.querySelector('main'),b=$('board').getBoundingClientRect(),z=b.width/224;
 scenery($('street'),Math.round(m.clientWidth/z),Math.round(m.clientHeight/z),m.clientWidth/z/2,(b.top-m.getBoundingClientRect().top)/z+112,224)
}
new ResizeObserver(resizeScene).observe(document.querySelector('main'));
document.fonts.ready.then(resizeScene);
