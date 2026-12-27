// 배치 계산과 장면 그리기
const View=(()=>{
const{INK,C}=Art,SIGN='GukbapSign,sans-serif',UI='GukbapUI,sans-serif';
const cv=document.getElementById('scene'),c=cv.getContext('2d');
const STN=['broth','rice','meat','sun','pa','dada','jeot','kk'],LABEL={broth:'육수',rice:'토렴 밥',meat:'고기',sun:'순대',pa:'파',dada:'다대기',jeot:'새우젓',kk:'깍두기'};
const FROM={dada:2,jeot:3,kk:4,sun:5};
const open=(g,k)=>g.endless||!(FROM[k]>g.stage);
let W=0,H=0,dpr=1,L=null,bg=null,fx=[],steam=[],shake=0,flash=0;
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
function resize(){W=innerWidth;H=innerHeight;dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';bg=null;L=null}
function layout(n){
 const wide=W>H*1.05,hud=wide&&H<460?46:58,A=H-hud,o={wide,hud,n,seats:[],fire:[],st:{},act:{}};
 const hallH=wide?A*(H<460?.46:.53):A*.36,bar=wide?cl(hallH*.17,24,54):cl(hallH*.17,28,46);
 o.hall={x:0,y:hud,w:W,h:hallH};o.bar={y:hud+hallH-bar,h:bar};
 const sw=Math.min(W/n,wide?270:W/3),sx=(W-sw*n)/2;for(let i=0;i<n;i++)o.seats.push({x:sx+sw*i,y:hud,w:sw,h:hallH});
 const y=hud+hallH,g=wide?10:6,cw=Math.min(W,1320),x0=(W-cw)/2;
 const cells=(x,y,w,h)=>{const a=w/4,b=h/2;STN.forEach((k,i)=>o.st[k]={x:x+(i%4)*a,y:y+(i>>2)*b,w:a,h:b})};
 const acts=(x,y,w,h)=>{const q=(w-g*2)/10;o.act={tong:{x,y,w:q*4.4,h},pow:{x:x+q*4.4+g,y,w:q*3.4,h},dump:{x:x+q*7.8+g*2,y,w:q*2.2,h}}};
 if(wide){const lw=(cw-g*3)*.55,rw=cw-g*3-lw,hh=H-y-g*2,ah=cl(hh*.24,44,66);o.range={x:x0+g,y:y+g,w:lw,h:hh-ah-g};for(let i=0;i<4;i++)o.fire.push({x:x0+g+lw/4*i,y:y+g,w:lw/4,h:hh-ah-g});acts(x0+g,H-g-ah,lw,ah);o.prep={x:x0+g*2+lw,y:y+g,w:rw,h:hh};cells(x0+g*2+lw,y+g,rw,hh)}
 else{const bh=A*.2,ah=cl(A*.078,46,64);o.range={x:g,y:y+g,w:W-g*2,h:bh};for(let i=0;i<4;i++)o.fire.push({x:g+(W-g*2)/4*i,y:y+g,w:(W-g*2)/4,h:bh});acts(g,y+bh+g*2,W-g*2,ah);const py=y+bh+ah+g*3;o.prep={x:g,y:py,w:W-g*2,h:H-py-g};cells(g,py,W-g*2,H-py-g)}
 const f=o.fire[0];o.ps=Math.min(f.w*.92/118,f.h/178);o.fire.forEach(f=>{f.cx=f.x+f.w/2;f.cy=f.y+f.h-108*o.ps});
 o.tk={y:hud+(H<460?4:8),h:hallH*(wide?.4:.37)};const bh=o.bar.y-o.tk.y-o.tk.h+(H<460?6:0);o.man=Math.min(bh/118,sw/104);
 return L=o;
}
const txt=(s,x,y,z,f=INK,o={})=>{c.font=`${o.w||800} ${z}px ${o.f||UI}`;c.textAlign=o.a||'center';c.textBaseline=o.b||'middle';if(o.s){c.lineJoin='round';c.lineWidth=o.lw||z*.24;c.strokeStyle=o.s;c.strokeText(s,x,y)}c.fillStyle=f;c.fillText(s,x,y)};
const sign=(s,x,y,z,f,o={})=>txt(s,x,y,z,f,{f:SIGN,w:400,...o});
function sky(k,b,x,y,w,h){ // 창밖 골목
 const S={day:['#a9dcea','#fff'],rain:['#8fa9b3','#aebfc4'],dusk:['#f2b277','#ffd9a0'],snow:['#b9c9d6','#fff']}[k];
 b.save();b.beginPath();b.rect(x,y,w,h);b.clip();b.fillStyle=S[0];b.fillRect(x,y,w,h);
 const u=h/100;for(let i=0,p=x-10*u;p<x+w;i++){const bw=(38+(i*17)%26)*u,bh=(42+(i*29)%34)*u;b.fillStyle=['#c96f4b','#d9b98a','#8d9c8f','#b98f7a'][i%4];b.fillRect(p,y+h-bh,bw,bh);b.strokeStyle=INK;b.lineWidth=2;b.strokeRect(p,y+h-bh,bw,bh+4);b.fillStyle=['#2f6fb5',C.red,'#3d8a63','#6a4a8a'.replace('6a4a8a','8a5a2a')][i%4];b.fillRect(p+4*u,y+h-22*u,bw-8*u,9*u);b.strokeRect(p+4*u,y+h-22*u,bw-8*u,9*u);b.fillStyle=k==='dusk'?'#ffe08a':'#dfeef0';for(let q=0;q<2;q++)b.fillRect(p+(8+q*14)*u,y+h-bh+8*u,8*u,9*u);p+=bw}
 b.restore();
}
function wall(b,x,y,w,h,k){
 b.fillStyle=C.cream;b.fillRect(x,y,w,h);
 const ty=y+h*.56,ts=cl(h*.085,15,30);b.fillStyle=C.jade;b.fillRect(x,ty,w,y+h-ty);
 for(let j=0,q=ty;q<y+h;j++,q+=ts)for(let i=-1,p=x-(j%2)*ts;p<x+w;i++,p+=ts*2){if((i*7+j*5)%6===0){b.fillStyle='#93c8ae';b.fillRect(p,q,ts*2,ts)}b.strokeStyle='#5c9a7e';b.lineWidth=1.5;b.strokeRect(p,q,ts*2,ts)}
 b.fillStyle=INK;b.fillRect(x,ty-3,w,3);b.fillStyle='#e9d6b0';b.fillRect(x,ty-9,w,6);
 // 벽 메뉴와 창
 const m=[['고기국밥','8,000'],['순대국밥','8,000'],['섞어국밥','9,500'],['따로국밥','+1,000'],['깍두기','리필 됨'],['곱빼기','+3,000']],mh=h*.42,mw=cl(mh*.36,24,56),ww=cl(w*.3,120,380);
 sky(k,b,x+w/2-ww/2,y+h*.05,ww,h*.43);b.strokeStyle=INK;b.lineWidth=10;b.strokeRect(x+w/2-ww/2,y+h*.05,ww,h*.43);b.strokeStyle='#e4e8e4';b.lineWidth=5;b.strokeRect(x+w/2-ww/2,y+h*.05,ww,h*.43);b.strokeStyle=INK;b.lineWidth=5;b.beginPath();b.moveTo(x+w/2,y+h*.05);b.lineTo(x+w/2,y+h*.48);b.stroke();
 const side=(w-ww)/2-14,per=Math.min(3,Math.floor(side/(mw+8)));
 for(let q=0;q<per*2;q++){const l=q<per,i=q%per,t=m[q%6],px=l?x+(side-(mw+8)*per)/2+i*(mw+8)+8:x+w/2+ww/2+(side-(mw+8)*per)/2+i*(mw+8)+12,py=y+h*.05+(q%2)*3;
  b.fillStyle='#fffdf2';b.strokeStyle=INK;b.lineWidth=2.4;b.fillRect(px,py,mw,mh);b.strokeRect(px,py,mw,mh);b.fillStyle=q%2?'#24508f':C.red;b.font=`400 ${Math.min(mw*.6,mh*.17)}px ${SIGN}`;b.textAlign='center';b.textBaseline='middle';[...t[0]].forEach((ch,n)=>b.fillText(ch,px+mw/2,py+mh*(.13+n*.19)));b.font=`800 ${mw*.27}px ${UI}`;b.fillStyle=INK;b.fillText(t[1],px+mw/2,py+mh*.9)}
}
const steelBox=(b,r,R=14)=>{Art.rr(b,r.x,r.y,r.w,r.h,R,C.steel,3.4);b.save();b.beginPath();b.roundRect(r.x+2,r.y+2,r.w-4,r.h-4,R-2);b.clip();b.fillStyle='#d6dcd9';b.beginPath();b.moveTo(r.x+r.w*.08,r.y);b.lineTo(r.x+r.w*.42,r.y);b.lineTo(r.x+r.w*.22,r.y+r.h);b.lineTo(r.x-r.w*.12,r.y+r.h);b.fill();b.fillStyle=C.steelD;b.fillRect(r.x,r.y+r.h-7,r.w,7);b.restore()};
function paintBg(k){
 const o=document.createElement('canvas');o.width=cv.width;o.height=cv.height;const b=o.getContext('2d');b.scale(dpr,dpr);b.lineJoin='round';
 b.fillStyle='#8f2a1c';b.fillRect(0,0,W,H);wall(b,0,L.hud,W,L.bar.y-L.hud+4,k);
 // 주방 바닥 타일
 const ky=L.bar.y+L.bar.h;b.fillStyle='#8c3a2a';b.fillRect(0,ky,W,H-ky);b.strokeStyle='#74291d';b.lineWidth=2;for(let y=ky;y<H;y+=26)for(let x=((y-ky)/26%2)*-26;x<W;x+=52)b.strokeRect(x,y,52,26);
 const r=L.range;Art.rr(b,r.x,r.y,r.w,r.h,14,'#4b4440',3.4);Art.rr(b,r.x+5,r.y+5,r.w-10,r.h*.8,10,'#5d5550',0);
 L.fire.forEach(f=>{Art.burner(b,f.cx,f.cy,L.ps);Art.el(b,f.cx,r.y+r.h-9*L.ps-4,8*L.ps+2,8*L.ps+2,C.steelL,2.4)});
 steelBox(b,L.prep);b.strokeStyle='#98a3a1';b.lineWidth=2;for(const k in L.st){const s=L.st[k];b.beginPath();b.roundRect(s.x+5,s.y+5,s.w-10,s.h-13,10);b.fillStyle='#b4bdba88';b.fill();b.stroke()}
 bg={o,k,n:L.n};
}
function drawBar(){const y=L.bar.y,h=L.bar.h;c.fillStyle='#b87338';c.fillRect(0,y,W,h);c.fillStyle='#d8954f';c.fillRect(0,y,W,h*.62);c.strokeStyle='#b87338';c.lineWidth=1.6;for(let i=0;i<W/150;i++){c.beginPath();c.moveTo(i*150+20,y+h*.2+(i%3)*4);c.bezierCurveTo(i*150+60,y+h*.1,i*150+80,y+h*.45,i*150+140,y+h*.3);c.stroke()}c.fillStyle=INK;c.fillRect(0,y-1.5,W,3);c.fillRect(0,y+h*.62,W,2);c.fillRect(0,y+h-3,W,3)}
function weather(k,t){if(k!=='rain'&&k!=='snow')return;const ww=cl(W*.3,120,380),hh=L.bar.y-L.hud+4,x=W/2-ww/2,y=L.hud+hh*.05,h=hh*.43;c.save();c.beginPath();c.rect(x+3,y+3,ww-6,h-6);c.clip();c.strokeStyle='#e6f2f5cc';c.fillStyle='#fff';c.lineWidth=2;for(let i=0;i<26;i++){const px=x+(i*61.7)%ww,v=k==='rain'?2.6:.35,py=y+((t*v+i*.137)%1)*h;if(k==='rain'){c.beginPath();c.moveTo(px,py);c.lineTo(px-3,py+11);c.stroke()}else{c.beginPath();c.arc(px+Math.sin(t*2+i)*6,py,2.6,0,7);c.fill()}}c.restore()}
function ticket(g,s,q,pc){
 const w=Math.min(q.w-6,190),h=L.tk.h,x=q.x+(q.w-w)/2,y=L.tk.y,o=s.o,list=[];if(!o.rice)list.push(['apart',1,!pc||!pc.rice?1:0]);for(const k of KEYS)if(o[k])list.push([k,o[k],pc?pc[k]:0]);
 const full=pc&&Logic.same(pc,o),late=s.left/s.max,tilt=late<.25&&!calm.matches?Math.sin(g.t*22)*.02:0;
 c.save();c.translate(x+w/2,y);c.rotate(tilt);c.translate(-w/2,0);
 Art.rr(c,0,0,w,h,5,'#fffdf2',full?5:3,full?'#2f8f5b':INK);if(s.who==='judge'){c.fillStyle=C.yel;c.fillRect(2,2,w-4,h*.24)}
 const tz=cl(Math.min(h*.18,w*.17),11,21);sign(Logic.title(o),w/2,h*.14+1,tz,s.who==='judge'?INK:o.rice?C.red:'#24508f');
 const bh=cl(h*.08,5,9),T=h*.27,Bt=h-bh-8;let bs=0,bc=3;for(let k=2;k<=6;k++){const z=Math.min((w-8)/k,(Bt-T)/Math.ceil(list.length/k));if(z>bs+.5){bs=z;bc=k}}bs=Math.min(bs,46);
 const rows=Math.ceil(list.length/bc);list.forEach(([k,n,have],i)=>{const r=i/bc|0,inRow=Math.min(bc,list.length-r*bc),ix=w/2+(i%bc-(inRow-1)/2)*bs,iy=(T+Bt)/2+(r-(rows-1)/2)*bs;Art.icon(c,k,ix,iy,bs*.92);
  if(n>1)txt('×2',ix+bs*.2,iy+bs*.3,Math.max(11,bs*.36),C.red,{s:'#fff',lw:3.5,w:800});
  if(pc&&have>=n&&pc.fit){Art.el(c,ix+bs*.27,iy-bs*.24,bs*.2+1,bs*.2+1,'#2f8f5b',0);c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(ix+bs*.17,iy-bs*.24);c.lineTo(ix+bs*.25,iy-bs*.15);c.lineTo(ix+bs*.38,iy-bs*.34);c.stroke()}});
 c.fillStyle='#e6d9bd';c.fillRect(6,h-bh-5,w-12,bh);c.fillStyle=late>.5?'#3d9a64':late>.25?'#f0a020':C.red;c.fillRect(6,h-bh-5,(w-12)*cl(late,0,1),bh);
 c.fillStyle='#e8d48fcc';c.fillRect(w/2-15,-6,30,11);c.restore();
}
function bubble(x,y,w,h,col='#fff'){Art.d(c,`M${x-w/2+9} ${y}H${x+w/2-9}Q${x+w/2} ${y} ${x+w/2} ${y+9}V${y+h-9}Q${x+w/2} ${y+h} ${x+w/2-9} ${y+h}H${x+7}L${x} ${y+h+10}L${x-7} ${y+h}H${x-w/2+9}Q${x-w/2} ${y+h} ${x-w/2} ${y+h-9}V${y+9}Q${x-w/2} ${y} ${x-w/2+9} ${y}Z`.replace(/(\d+\.\d)\d+/g,'$1'),col,3)}
function wrap(s,w,z){c.font=`800 ${z}px ${UI}`;const out=[];let a='';for(const k of s.split(' ')){const n=a?a+' '+k:k;if(c.measureText(n).width>w&&a){out.push(a);a=k}else a=n}out.push(a);return out}
function speech(s,q){const w=Math.min(q.w-8,170),z=cl(q.w*.13,12,17),l=wrap(s,w-12,z),h=l.length*z*1.25+12,y=L.tk.y+L.tk.h-h-10;bubble(q.x+q.w/2,Math.max(L.tk.y,y),w,h);l.forEach((a,i)=>txt(a,q.x+q.w/2,Math.max(L.tk.y,y)+6+z*.62+i*z*1.25,z))}
const seatPot=q=>({x:q.x+q.w*.42,y:L.bar.y-L.man*4,s:L.man*.5});
function drawPot(g,i,ui,t){
 const b=g.fire[i],f=L.fire[i],s=L.ps,p=b.pot;
 if(i===g.sel){const z=5;c.save();c.shadowColor='transparent';Art.rr(c,f.x+z,f.y+z,f.w-z*2,f.h-z*2,10,'#ffc93c40',4,C.yel);c.restore()}
 if(b.on&&p)Art.flame(c,f.cx,f.cy,s,t+i,g.powT>0?1.5:1,g.powT>0);
 if(b.dirty){Art.el(c,f.cx,f.cy+58*s,54*s,20*s,'#f1dfb8',3);for(let k=0;k<6;k++)Art.el(c,f.cx+Math.cos(k*1.1)*38*s,f.cy+(56+Math.sin(k*1.1)*12)*s,9*s,7*s,'#fff3d6',2);
  if(b.wipe){const u=Math.sin(t*22)*26*s;Art.rr(c,f.cx+u-20*s,f.cy+42*s,40*s,22*s,6,'#f7f7f2',3);c.fillStyle='#3f6fae';c.fillRect(f.cx+u-14*s,f.cy+49*s,28*s,4)}else badge('닦기',f.cx,f.cy+6*s,C.red,t);return}
 if(!p){if(g.held!==i&&i===g.sel){}return}
 const held=g.held===i,boil=p.heat>=1?1:Math.max(0,(p.heat-.72)/.28)*.5,foam=p.heat>=1?cl((3.2-p.left)/3.2,0,1):0;
 if(!held){Art.pot(c,f.cx,f.cy+Math.max(0,.18-p.age)*-90,s,{c:p.c,t:t+i*3,boil,foam});
  const tx=f.cx,ty=Math.max(f.y+16,f.cy-52*s),R=cl(17*s+5,14,24);
  if(p.heat<1){Art.el(c,tx,ty,R*.8,R*.8,'#2a1611',2.4);c.beginPath();c.moveTo(tx,ty);c.arc(tx,ty,R*.66,-Math.PI/2,-Math.PI/2+p.heat*6.283);c.fillStyle='#f08a24';c.fill()}
  else timer(tx,ty,R*1.12,p.left,t,g.powT>0);
  if(!b.on)badge('불 붙이기',f.cx,f.cy+34*s,'#24508f',t)}
}
function timer(x,y,R,left,t,frozen){const n=Math.ceil(left),hot=left<=3,k=hot&&!calm.matches?1+Math.max(0,.22-(1-left%1)*.5):1;Art.el(c,x,y,R*k,R*k,frozen?'#8fd6ff':hot?C.red:C.yel,3);c.beginPath();c.arc(x,y,R*k*.82,-Math.PI/2,-Math.PI/2+left/10*6.283);c.strokeStyle=hot?'#ffb9a8':'#fff';c.lineWidth=3;c.stroke();sign(n,x,y+1,R*1.2*k,hot?'#fff':INK)}
function badge(s,x,y,col,t){const z=cl(L.ps*19,12,20);c.font=`400 ${z}px ${SIGN}`;const w=c.measureText(s).width+16,k=calm.matches?0:Math.sin(t*7)*2;Art.rr(c,x-w/2,y-z*.8+k,w,z*1.6,7,col,3);sign(s,x,y+k+1,z,'#fff')}
function heldPot(g,ui,t){if(g.held<0)return;const f=L.fire[g.held],p=g.fire[g.held].pot;let x=f.cx,y=f.cy-20*L.ps;if(ui.drag){x=ui.drag.x;y=ui.drag.y-24*L.ps}const r=calm.matches?0:Math.sin(t*6)*.035,s=L.ps*1.06;Art.pot(c,x,y,s,{c:p.c,t,boil:1,foam:cl((3.2-p.left)/3.2,0,1),rot:r,shadow:false});Art.tongs(c,x+48*s,y+2*s,s*.95,-.25+r);timer(x,y-50*s,cl(20*s+4,17,28),p.left,t,g.powT>0)}
function stationCell(g,k,ui,t){
 const s=L.st[k],on=open(g,k),pr=ui.press[k]>t-.12?.94:1,lh=cl(s.h*.2,17,26),h=s.h-lh-18;c.save();if(!on)c.globalAlpha=.35;
 const cy=s.y+9+h/2+(k==='broth'||k==='rice'||k==='dada'?5:0);
 Art.station(c,k,s.x+s.w/2,cy,(s.w-16)*pr,h*.9*pr,{tor:g.tor,pour:k==='rice'?Math.max(0,1-(t-(ui.press.rice??-9))/.22):0,kk:g.kk,fill:g.kkFill>0?1-g.kkFill/1.4:0});c.restore();
 const z=cl(Math.min(lh*.82,s.w*.17),13,20),y=s.y+s.h-lh/2-13;c.font=`400 ${z}px ${SIGN}`;const lab=on?LABEL[k]:'준비 중',tw=c.measureText(lab).width+14;
 Art.rr(c,s.x+s.w/2-tw/2,y-lh/2,tw,lh,3,on?'#fffdf2':'#c9cfcc',on?2.2:0);sign(lab,s.x+s.w/2,y+1,z,on?INK:'#5b6462');
 if(k==='rice'){for(let i=0;i<3;i++)Art.el(c,s.x+s.w/2+(i-1)*15,s.y+13,5.5,5.5,i<g.tor?C.yel:'#fff8',2.2)}
 if(k==='kk'&&on&&g.kkFill<=0&&!g.kk)badge('채우기',s.x+s.w/2,s.y+s.h*.4,C.red,t);
}
function actCell(g,k,ui,t){
 const r=L.act[k],dn=ui.press[k]>t-.12?3:0,can=k==='tong'?g.held>=0||g.fire[g.sel].pot?.heat>=1:k==='pow'?g.pow>=1:!!g.fire[g.sel].pot;
 const col=k==='tong'?(g.held>=0?'#fff':C.yel):k==='pow'?C.red:C.steelD;
 Art.rr(c,r.x,r.y+4,r.w,r.h-4,11,INK,0);Art.rr(c,r.x+1.5,r.y+dn+1.5,r.w-3,r.h-8,10,can?col:'#7a6a60',3);
 if(k==='pow'){const w=(r.w-10)*(g.powT>0?g.powT/Logic.POW:g.pow);if(g.pow<1){c.save();c.beginPath();c.roundRect(r.x+4,r.y+dn+4,r.w-8,r.h-13,7);c.clip();c.fillStyle='#cc2f1f';c.fillRect(r.x+5,r.y,w,r.h);c.restore()}}
 const z=cl(Math.min(r.h*.4,r.w*.17),14,24),my=r.y+dn+r.h/2-2,ink=can&&k!=='pow'?INK:'#fff';
 if(k==='tong'){sign(g.held>=0?'내려놓기':'집게',r.x+r.w*(g.held>=0?.5:.36),my,z*1.15,ink);if(g.held<0)Art.tongs(c,r.x+r.w*.56,my+6,Math.min(r.h/70,r.w/330))}
 else sign(k==='pow'?(g.powT>0?'팔팔 끓는 중':'할매 찬스'):'버리기',r.x+r.w/2,my,k==='dump'?Math.min(z,r.w*.24):Math.min(z,r.w*.18),ink);
}
function ring(r,t){const k=calm.matches?0:(Math.sin(t*7)+1)*3;c.save();c.strokeStyle='#fff';c.lineWidth=9;c.beginPath();c.roundRect(r.x+2-k,r.y+2-k,r.w-4+k*2,r.h-4+k*2,13);c.stroke();c.strokeStyle=C.red;c.lineWidth=5;c.stroke();c.restore()}
function draw(g,ui,dt){
 const n=g.seats.length;if(!L||L.n!==n)layout(n),bg=null;const k=g.endless?['day','rain','dusk','snow'][(g.bowls/12|0)%4]:g.s.sky;if(!bg||bg.k!==k)paintBg(k);
 const t=ui.t;c.setTransform(dpr,0,0,dpr,0,0);c.save();if(shake>0){shake-=dt;if(!calm.matches)c.translate(Math.sin(t*90)*shake*14,Math.cos(t*80)*shake*9)}
 c.drawImage(bg.o,0,0,W,H);weather(k,t);const pot=g.fire[g.held>=0?g.held:g.sel].pot;
 c.save();c.beginPath();c.rect(0,L.hud,W,L.bar.y-L.hud+2);c.clip();
 g.seats.forEach((s,i)=>{if(!s)return;const q=L.seats[i],cx=q.x+q.w/2,sc=L.man;let y=L.bar.y+2,a=1;if(s.st==='in')y+=130*sc*Math.max(0,s.tm/.55)**2;if(s.st==='out')y+=130*sc*(1-Math.max(0,s.tm)/(s.mad?.9:.6))**2;
  const late=s.left/s.max,m=s.st==='eat'?(s.kk?'wait':ui.say[i]?'joy':'eat'):s.st==='out'?(s.mad?'mad':'joy'):late>.55?'ok':late>.27?'wait':'mad';Art.person(c,s.who,cx,y,sc,{t:t+i,mood:m,calm:calm.matches})});
 c.restore();drawBar();
 g.seats.forEach((s,i)=>{const q=L.seats[i];if(!s)return;
  if(s.st==='wait'||s.st==='in'&&s.tm<.2){const fit=pot&&Logic.fits(pot.c,s.o);ticket(g,s,q,pot?{...pot.c,fit}:null)}
  if(s.st==='eat'&&!ui.fly[i]){const p=seatPot(q);Art.pot(c,p.x,p.y,p.s,{c:s.c,t,boil:.6,shadow:false});Art.at(c,q.x+q.w*.76,L.bar.y+4*sc(),L.man*.62,c=>{Art.el(c,0,8,20,9,C.jadeD,3);Art.el(c,0,4,20,9,'#a5d2ba',3);if(!s.kk)for(const[a,b]of[[-7,2],[6,3],[0,-3]])Art.cube(c,a,b,.95)})}
  if(s.kk){const w=Math.min(q.w-10,120),h=L.tk.h*.8,x=q.x+q.w/2+(calm.matches?0:Math.sin(t*16)*2),y=L.tk.y+L.tk.h-h-8;bubble(x,y,w,h,'#ffe9a8');Art.icon(c,'kk',x,y+h*.36,Math.min(h*.52,w*.5));sign('깍두기!',x,y+h*.76,cl(Math.min(w*.2,h*.2),12,20),C.red);c.fillStyle=C.red;c.fillRect(x-w/2+8,y+h-7,(w-16)*cl(s.kk.left/s.kk.max,0,1),4)}
  else if(ui.say[i])speech(ui.say[i].s,q)});
 function sc(){return L.man}
 for(let i=0;i<4;i++)drawPot(g,i,ui,t);
 // 김
 g.fire.forEach((b,i)=>{if(b.pot&&b.pot.heat>=1&&g.held!==i&&steam.length<46&&Math.random()<dt*(calm.matches?2:7))steam.push({x:L.fire[i].cx+(Math.random()-.5)*50*L.ps,y:L.fire[i].cy-8*L.ps,r:7*L.ps,l:0})});
 steam=steam.filter(p=>(p.l+=dt*.9)<1);for(const p of steam)Art.puff(c,p.x+Math.sin(p.l*5+p.x)*5,p.y-p.l*62*L.ps,p.r*(1+p.l*1.7),.42*(1-p.l));
 for(const k of STN)stationCell(g,k,ui,t);for(const k in L.act)actCell(g,k,ui,t);
 for(const i in ui.fly){const f=ui.fly[i];f.u+=dt/.24;const p=seatPot(L.seats[i]),u=Math.min(1,f.u),e=u*(2-u);Art.pot(c,f.x+(p.x-f.x)*e,f.y+(p.y-f.y)*e-Math.sin(u*3.14)*30,L.ps+(p.s-L.ps)*e,{c:f.c,t,boil:1,shadow:false});if(u>=1)delete ui.fly[i]}
 heldPot(g,ui,t);
 if(ui.coach)ring(rectOf(ui.coach),t);
 fx=fx.filter(f=>(f.l+=dt)<f.d);for(const f of fx){const u=f.l/f.d;if(f.k==='text'){c.globalAlpha=u>.7?(1-u)/.3:1;sign(f.s,cl(f.x,60,W-60),f.y-u*34-(u<.12?0:4),f.z*(u<.12?.7+u*3:1),f.f,{s:INK,lw:f.z*.28})}else if(f.k==='cube'){const p=1-(1-u)**2;Art.cube(c,f.x+(f.tx-f.x)*p,f.y+(f.ty-f.y)*p-Math.sin(u*3.14)*60,1.3,u*7+f.r)}else if(f.k==='drop'){Art.el(c,f.x+f.vx*f.l,f.y+f.vy*f.l+520*f.l*f.l,f.r,f.r,f.f,2)}c.globalAlpha=1}
 if(g.powT>0){c.strokeStyle='#ffb02e';c.lineWidth=8+Math.sin(t*12)*3;c.strokeRect(4,L.hud+4,W-8,H-L.hud-8)}
 if(flash>0){c.fillStyle=`rgba(255,240,205,${flash*1.6})`;c.fillRect(0,0,W,H);flash-=dt}
 c.restore();
}
const rectOf=a=>a.a==='fire'?L.fire[a.i]:a.a==='seat'?L.seats[a.i]:L.st[a.a]||L.act[a.a];
const text=(s,x,y,o={})=>fx.push({k:'text',s,x,y,z:o.z||26,f:o.f||'#fff',l:0,d:o.d||1.1});
const drops=(x,y,n,f)=>{if(calm.matches)n=n/3|0;for(let i=0;i<n;i++)fx.push({k:'drop',x,y,vx:(Math.random()-.5)*230,vy:-60-Math.random()*170,r:2.5+Math.random()*3.5,f,l:0,d:.55})};
const cubes=i=>{const a=L.st.kk,q=L.seats[i];for(let n=0;n<3;n++)fx.push({k:'cube',x:a.x+a.w/2,y:a.y+a.h*.3,tx:q.x+q.w*.76+(n-1)*7,ty:L.bar.y,r:n,l:0,d:.34+n*.05})};
function clear(){fx=[];steam=[];shake=flash=0}
// 첫 화면: 10초를 세며 끓는 뚝배기 한 그릇
function title(t,dt){
 c.setTransform(dpr,0,0,dpr,0,0);const wide=W>H*1.05,ty=wide?H*.72:H*.6,ts=wide?44:34;
 if(!bg||bg.k!=='title'){const o=document.createElement('canvas');o.width=cv.width;o.height=cv.height;const b=o.getContext('2d');b.scale(dpr,dpr);b.fillStyle=C.jade;b.fillRect(0,0,W,H);for(let j=0,q=0;q<ty;j++,q+=ts)for(let i=0,p=-(j%2)*ts;p<W;i++,p+=ts*2){if((i*7+j*5)%6===0){b.fillStyle='#93c8ae';b.fillRect(p,q,ts*2,ts)}b.strokeStyle='#5c9a7e';b.lineWidth=2;b.strokeRect(p,q,ts*2,ts)}
  b.fillStyle='#d8954f';b.fillRect(0,ty,W,H-ty);b.strokeStyle='#b87338';b.lineWidth=2.5;for(let y=ty+26,i=0;y<H;y+=34,i++){b.beginPath();b.moveTo(0,y);b.bezierCurveTo(W*.3,y-14+(i%3)*9,W*.6,y+16-(i%2)*12,W,y);b.stroke()}b.fillStyle=INK;b.fillRect(0,ty-2,W,5);bg={o,k:'title'}}
 c.drawImage(bg.o,0,0,W,H);const s=wide?Math.min(W*.4/118,H*.74/150):Math.min(W*.8/118,H*.36/118),x=wide?W*.71:W*.5,y=wide?H*.5:H*.485,cy=t%11.5,left=10-cy,foam=left<3?cl((3-left)/3,0,1):0;
 const beat=calm.matches?0:Math.sin(t*8)*.6;Art.pot(c,x,y+beat,s,{c:{rice:1,meat:2,pa:1,dada:1,jeot:1,sun:1},t,boil:1,foam});Art.tongs(c,x+48*s,y+3*s+beat,s*.95,wide?-.32:-.5);
 if(steam.length<26&&Math.random()<dt*6)steam.push({x:x+(Math.random()-.5)*60*s,y:y-10*s,r:9*s,l:0});steam=steam.filter(p=>(p.l+=dt*.5)<1);for(const p of steam)Art.puff(c,p.x+Math.sin(p.l*5+p.x)*8,p.y-p.l*66*s,p.r*(1+p.l*1.3),.4*(1-p.l));
 timer(x-46*s,y-31*s,17*s,Math.max(.01,left),t,false);
}
function portrait(el,who,mood='ok'){const k=2,z=el.clientWidth||110;el.width=el.height=z*k;const b=el.getContext('2d');Art.person(b,who,z*k/2,z*k,z*k/126,{mood,calm:1,t:0})}
return{resize,layout,draw,title,text,drops,cubes,clear,portrait,open,rectOf,STN,LABEL,get L(){return L},shake(v){shake=Math.max(shake,v)},flash(v){flash=v},reset(){bg=null;L=null}};
})();
