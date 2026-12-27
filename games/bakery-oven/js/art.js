// 빵, 손님, 오븐 그림. 모두 캔버스로 직접 그린다
const Art=(()=>{
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),rgb=(a,o=1)=>`rgba(${a.map(v=>Math.max(0,Math.min(255,v|0))).join(',')},${o})`;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),up=(a,v)=>mix(a,[255,246,224],v),dn=(a,v)=>mix(a,[62,24,10],v);
const RAMP=[[0,'#faf0db'],[.6,'#f6dfae'],[.85,'#edbf6c'],[1,'#e09a42'],[1.38,'#cb7a2e'],[1.56,'#7c3f1f'],[1.78,'#2d1c18']].map(([p,c])=>[p,hex(c)]);
const tone=b=>{for(let i=1;i<RAMP.length;i++)if(b<=RAMP[i][0]){const[a,x]=RAMP[i-1],[c,y]=RAMP[i];return mix(x,y,(b-a)/(c-a))}return RAMP[RAMP.length-1][1]};
const E=(c,x,y,a,b,f,r=0)=>{c.beginPath();c.ellipse(x,y,a,b,r,0,7);c.fillStyle=f;c.fill()};
const S=(c,w,f,p)=>{c.beginPath();p(c);c.lineWidth=w;c.strokeStyle=f;c.lineCap=c.lineJoin='round';c.stroke()};
const F=(c,f,p)=>{c.beginPath();p(c);c.fillStyle=f;c.fill()};
const RR=(c,x,y,w,h,r,f)=>{c.beginPath();c.roundRect(x,y,w,h,r);if(f){c.fillStyle=f;c.fill()}};
const dome=(c,col,x,y,r)=>{const g=c.createRadialGradient(x-r*.3,y-r*.5,r*.05,x,y,r*1.15);g.addColorStop(0,rgb(up(col,.5)));g.addColorStop(.42,rgb(col));g.addColorStop(1,rgb(dn(col,.34)));return g};
// 100x80 상자 안에 빵 하나. b는 굽기 정도(1부터 노릇)
const B={
salt(c,b,col){ // 돌돌 만 결이 가운데로 갈수록 커진다
 const L=[[-40,11,11,9,-.55],[40,11,11,9,.55],[-29,6,15,15,-.42],[29,6,15,15,.42],[-15,1,16,22,-.22],[15,1,16,22,.22],[0,-2,17,26,0]];
 for(const[x,y,rx,ry,r]of L){E(c,x,y,rx+1.4,ry+1.2,rgb(dn(col,.5),.8),r);c.save();c.translate(x,y);c.rotate(r);const g=c.createLinearGradient(-rx,-ry,rx*.7,ry);g.addColorStop(0,rgb(up(col,.42)));g.addColorStop(.45,rgb(col));g.addColorStop(1,rgb(dn(col,.36)));E(c,0,0,rx,ry,g);E(c,-rx*.25,-ry*.52,rx*.42,ry*.2,rgb(up(col,.88),b<.4?.35:.55),-.2);c.restore()}
 for(const[x,y,a]of[[-16,-11,.3],[-7,-16,1],[1,-9,.6],[8,-17,.1],[-3,-2,.9],[15,-10,.5],[-11,-2,1.2],[23,-5,.8],[-24,-3,.2],[10,-3,.7]]){c.save();c.translate(x,y);c.rotate(a);c.fillStyle=b>1.6?'#8d8580':'#fff';c.fillRect(-2.2,-2.2,4.4,4.4);c.fillStyle='rgba(40,50,90,.22)';c.fillRect(-2.2,1.1,4.4,1.1);c.restore()}},
pat(c,b,col){
 E(c,0,3,39,27,dome(c,col,0,0,40));E(c,-12,-11,13,6,rgb(up(col,.85),b<.4?.35:.5),-.35);
 for(let i=0;i<15;i++){const a=i*2.4,r=2.7*Math.sqrt(i);c.save();c.translate(2+Math.cos(a)*r,-11+Math.sin(a)*r*.6);c.rotate(a*1.7);E(c,0,0,2.3,1.35,b>1.6?'#0f0a09':'#2c211d');c.restore()}},
sobo(c,b,col){
 E(c,0,4,40,26,dome(c,dn(col,.12),0,2,42));const r=Logic.rng(9);
 for(let i=0;i<34;i++){const a=r()*6.28,d=Math.sqrt(r()),x=Math.cos(a)*d*33,y=-3+Math.sin(a)*d*18,s=3.6+r()*4.2;E(c,x+.8,y+1.8,s,s*.82,rgb(dn(col,.5),.55));E(c,x,y,s,s*.82,rgb(up(col,.1+r()*.32)));E(c,x-s*.25,y-s*.25,s*.42,s*.3,rgb(up(col,.75),.7))}},
cream(c,b,col){
 F(c,'#fff6d5',k=>{k.ellipse(0,12,40,12,0,0,7)});
 const p=k=>{k.moveTo(-43,12);k.bezierCurveTo(-42,-20,-20,-28,0,-28);k.bezierCurveTo(20,-28,42,-20,43,12);for(let i=4;i>=0;i--){const x=-43+i*17.2;k.quadraticCurveTo(x+8.6,23,x,12)}};
 F(c,dome(c,col,0,-2,46),p);for(let i=1;i<5;i++)S(c,3,rgb(dn(col,.45),.8),k=>{const x=-43+i*17.2;k.moveTo(x,12);k.lineTo(x*.86,0)});
 E(c,-11,-15,16,5.5,rgb(up(col,.85),.45),-.2)},
loaf(c,b,col){
 const side=mix(col,[250,232,192],b>1.45?.08:.42);
 RR(c,-42,-8,84,33,[2,2,8,8],rgb(side));c.save();RR(c,-42,-8,84,33,[2,2,8,8]);c.clip();const g=c.createLinearGradient(0,-6,0,25);g.addColorStop(0,rgb(dn(col,.4),.65));g.addColorStop(.4,rgb(dn(col,.4),0));g.addColorStop(1,rgb(dn(col,.4),.35));c.fillStyle=g;c.fillRect(-42,-8,84,33);c.restore();
 for(const x of[-28,28,0]){F(c,dome(c,col,x,-10,22),k=>{k.ellipse(x,-9,17.5,18.5,0,Math.PI,0);k.quadraticCurveTo(x+18,2,x+12,1);k.lineTo(x-12,1);k.quadraticCurveTo(x-18,2,x-17.5,-9)});E(c,x-4,-20,8,3.4,rgb(up(col,.85),.5),-.2)}}};
function bread(c,k,x,y,w,b=1.1,o={}){ // w는 가로 크기
 const s=w/100;c.save();c.translate(x,y);if(o.r)c.rotate(o.r);c.scale(s*(o.sx||1),s*(o.sy||1));if(o.sh!==0)E(c,0,22,40,7,`rgba(20,15,30,${o.sh||.22})`);B[k](c,b,tone(b));c.restore()}
const cache=new Map();
function url(w,h,fn){const v=document.createElement('canvas');v.width=w;v.height=h;fn(v.getContext('2d'));return v}
function sprite(k,b=1.15){const id=k+b;if(!cache.has(id))cache.set(id,url(200,160,c=>bread(c,k,100,86,190,b)).toDataURL());return cache.get(id)}
// 발효 중인 반죽: u는 0..1.6, 넘치면 주저앉는다
function dough(c,w,h,p,t,sel){
 c.clearRect(0,0,w,h);if(!p)return;const R=Logic.RISE,st=Logic.rise(p),f=Math.min(1,p.u/R),over=st==='over'?(p.u-Logic.FULL)/(Logic.SINK-Logic.FULL):0,sunk=st==='sunk';
 const wob=st==='ready'?Math.sin(t*5)*.018:over?Math.sin(t*22)*.02:0,s=(.52+.42*f+over*.2),bw=Math.min(w*.8,h*1.12)*s,y=h*.66;
 E(c,w/2,h*.8,w*.4,h*.1,'rgba(20,38,92,.16)');
 if(sunk){E(c,w/2,h*.76,w*.42,h*.13,'#d9c6a0');E(c,w/2-4,h*.72,w*.3,h*.07,'#eadbb9');for(const[x,r]of[[-14,3],[6,4],[17,2.5]])E(c,w/2+x,h*.73,r,r*.6,'#c4ac80');return}
 const top=y-bw*.36;bread(c,p.k,w/2,y-bw*.12,bw,st==='over'?.22:.05,{sx:1+wob,sy:1-wob*1.6+over*.12,sh:0});
 if(st==='ready'){for(const[x,a]of[[-.38,-.5],[0,0],[.38,.5]])S(c,2.6,'#e2492f',k=>{const X=w/2+x*bw,Y=top-3+Math.abs(x)*12-Math.sin(t*5)*1.5;k.moveTo(X,Y);k.lineTo(X+a*8,Y-6)})}
 if(over){for(let i=0;i<4;i++){const q=(t*1.3+i*.25)%1;c.globalAlpha=1-q;E(c,w/2+(i-1.5)*bw*.2,top+8-q*12,2+q*2.4,2+q*2.4,'#c8a867')}c.globalAlpha=1}}
// 같은 굽기의 빵은 한 번만 그려 돌려쓴다
const oven=new Map();
function baked(k,lv,w){const z=w>150?480:200,id=k+Math.round(lv*36)+'/'+z;let v=oven.get(id);if(!v){v=url(z,z*.8,c=>bread(c,k,z/2,z*.4,z/1.2,Math.round(lv*36)/36,{sh:.4}));oven.set(id,v);if(oven.size>40)oven.delete(oven.keys().next().value)}return v}
// 오븐 한 칸 안쪽
function deck(c,w,h,d,t,o={}){
 const heat=Math.max(0,Math.min(1,(d.T-120)/110)),b=d.b,lv=b?b.p/D.bread[b.k].t:0,st=b?Logic.phase(b):'';
 if(!o.keep)c.clearRect(0,0,w,h);RR(c,0,0,w,h,Math.min(10,h*.12),'#241a1f');c.save();c.clip();
 let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,`rgba(255,120,40,${.2+heat*.42})`);g.addColorStop(.5,`rgba(214,80,34,${.12+heat*.2})`);g.addColorStop(1,`rgba(255,140,50,${.22+heat*.45})`);c.fillStyle=g;c.fillRect(0,0,w,h);
 const fl=.85+Math.sin(t*3+(o.i||0))*.08;for(const y of[h*.09,h*.86]){S(c,Math.max(3,h*.05),`rgba(255,${100+heat*110|0},${50+heat*60|0},${(.25+heat*.7)*fl})`,k=>{k.moveTo(w*.04,y);k.lineTo(w*.96,y)});S(c,Math.max(8,h*.16),`rgba(255,130,40,${heat*.16*fl})`,k=>{k.moveTo(w*.04,y);k.lineTo(w*.96,y)})}
 const ty=h*(o.tray||.72);F(c,'#15151c',k=>{k.moveTo(w*.05,ty-h*.05);k.lineTo(w*.95,ty-h*.05);k.lineTo(w*.985,ty+h*.07);k.lineTo(w*.015,ty+h*.07)});RR(c,w*.015,ty+h*.055,w*.97,h*.045,3,'#4b4650');
 if(b){const n=b.n,cw=w*.93/n,bw=Math.min(cw*1.04,h*(o.big||.86)),rise=.84+.16*Math.min(1,lv*1.6);for(let i=0;i<n;i++){const x=w*.035+cw*(i+.5),j=st==='burnt'?Math.sin(t*30+i)*.5:0;c.drawImage(baked(b.k,lv,bw*rise),x+j-bw*rise*.6,ty-bw*.17*rise-bw*rise*.48,bw*rise*1.2,bw*rise*.96)}
  if(st==='gold')for(let i=0;i<5;i++){const q=(t*.55+i*.2)%1;c.globalAlpha=Math.sin(q*3.14)*.4;E(c,w*(.14+i*.18)+Math.sin(q*6+i)*5,ty-h*.3-q*h*.35,5+q*5,3+q*5,'#fff4d8')}
  if(st==='dark'||st==='burnt'){const m=st==='burnt'?1:.55;for(let i=0;i<9;i++){const q=(t*.5+i*.111)%1;c.globalAlpha=Math.sin(q*3.14)*.62*m;E(c,w*(.06+i*.11)+Math.sin(q*5+i)*7,ty-h*.12-q*h*.6,9+q*12,7+q*10,st==='burnt'?'#3a3336':'#6b5d58')}}c.globalAlpha=1}
 g=c.createLinearGradient(0,0,w*.6,h);g.addColorStop(0,'rgba(255,255,255,.17)');g.addColorStop(.28,'rgba(255,255,255,.04)');g.addColorStop(.3,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,h);c.restore()}
// 손님 상반신. mood 0 좋음, 1 보통, 2 화남
function person(c,x,y,s,id,mood=0){
 const p=D.who[id],K='#2b2020';c.save();c.translate(x,y);c.scale(s,s);if(p.small){c.translate(0,9);c.scale(.9,.9)}
 F(c,p.top,k=>{k.moveTo(-45,62);k.bezierCurveTo(-45,34,-28,27,-12,25);k.lineTo(12,25);k.bezierCurveTo(28,27,45,34,45,62)});
 if(p.tie){F(c,'#fff',k=>{k.moveTo(-13,25);k.lineTo(13,25);k.lineTo(0,46)});F(c,p.tie,k=>{k.moveTo(-4,31);k.lineTo(4,31);k.lineTo(6,54);k.lineTo(0,60);k.lineTo(-6,54)})}
 if(p.bag)for(const v of[-1,1])S(c,8,p.bag,k=>{k.moveTo(v*21,29);k.lineTo(v*25,62)});
 RR(c,-10,12,20,18,8,mixc(p.skin,-.12));
 if(p.hair==='bob')RR(c,-33,-33,66,57,[30,30,14,14],p.hc);if(p.hair==='pony'){E(c,30,-14,11,20,p.hc,-.5)}
 if(p.hair==='perm')for(let i=0;i<12;i++){const a=2.6+i*.375;E(c,Math.cos(a)*27,-9+Math.sin(a)*26,11,11,p.hc)}
 E(c,-27,-3,5,7,p.skin);E(c,27,-3,5,7,p.skin);RR(c,-27,-31,54,54,[25,25,24,24],p.skin);
 const h=p.hc;if(p.hair==='side')F(c,h,k=>{k.moveTo(-29,-6);k.bezierCurveTo(-34,-44,32,-48,29,-6);k.bezierCurveTo(25,-18,18,-21,6,-20);k.bezierCurveTo(-6,-19,-20,-18,-29,-6)});
 if(p.hair==='bob')F(c,h,k=>{k.moveTo(-28,-6);k.bezierCurveTo(-32,-42,32,-42,28,-6);k.lineTo(22,-13);k.lineTo(-20,-13)});
 if(p.hair==='perm')for(let i=0;i<6;i++)E(c,-20+i*8,-25-Math.sin(i/5*3.1)*4,8,8,h);
 if(p.hair==='bowl')F(c,h,k=>{k.moveTo(-29,-7);k.bezierCurveTo(-32,-40,32,-40,29,-7);k.lineTo(-29,-7)});
 if(p.hair==='pony')F(c,h,k=>{k.moveTo(-28,-4);k.bezierCurveTo(-32,-44,32,-44,28,-4);k.bezierCurveTo(20,-24,2,-25,-8,-20);k.bezierCurveTo(-18,-16,-24,-14,-28,-4)});
 if(p.hair==='crop')F(c,h,k=>{k.moveTo(-27,-14);k.bezierCurveTo(-26,-40,26,-40,27,-14);k.bezierCurveTo(14,-23,-14,-23,-27,-14)});
 if(p.hair==='thin'){F(c,h,k=>{k.moveTo(-29,-2);k.bezierCurveTo(-33,-18,-26,-26,-20,-28);k.bezierCurveTo(-24,-18,-24,-10,-25,-2)});F(c,h,k=>{k.moveTo(29,-2);k.bezierCurveTo(33,-18,26,-26,20,-28);k.bezierCurveTo(24,-18,24,-10,25,-2)});for(const v of[-8,0,8])S(c,2,h,k=>{k.moveTo(v-3,-31);k.quadraticCurveTo(v,-37,v+7,-34)})}
 if(p.hair==='cap'){F(c,'#1f3f94',k=>{k.moveTo(-29,-14);k.bezierCurveTo(-28,-44,28,-44,29,-14)});RR(c,-32,-18,64,7,3,'#14265c')}
 if(p.cap){F(c,p.cap,k=>{k.moveTo(-29,-17);k.bezierCurveTo(-27,-48,27,-48,29,-17)});RR(c,-35,-20,70,7,4,mixc(p.cap,-.14))}
 if(p.band)RR(c,-28,-22,56,8,2,p.band);
 for(const v of[-1,1]){if(mood===0&&!p.tired)S(c,3.4,K,k=>k.arc(v*11,1,4.2,3.5,5.9));else{E(c,v*11,0,3.2,p.tired?2.2:3.9,K)}if(p.tired)S(c,2,'rgba(80,50,90,.35)',k=>k.arc(v*11,3,5,.4,2.7));
  if(mood===2)S(c,3.4,K,k=>{k.moveTo(v*17,-11);k.lineTo(v*6,-6)});else if(p.brow)S(c,4.5,p.hc,k=>{k.moveTo(v*17,-9);k.lineTo(v*7,-10)})}
 if(p.glass)for(const v of[-1,1])S(c,2.2,'#7b4b8a',k=>k.arc(v*11,0,8,0,7));
 if(mood===0){F(c,'#8c2f2a',k=>{k.moveTo(-8,9);k.quadraticCurveTo(0,22,8,9)});for(const v of[-1,1])E(c,v*19,8,4.5,3,'rgba(235,90,80,.35)')}else if(mood===1)S(c,3,K,k=>{k.moveTo(-5,12);k.lineTo(5,12)});else S(c,3.2,K,k=>{k.moveTo(-7,15);k.quadraticCurveTo(0,7,7,15)});
 c.restore()}
const mixc=(h,v)=>rgb(v<0?dn(hex(h),-v):up(hex(h),v));
function face(id,m){const k='p'+id+m;if(!cache.has(k))cache.set(k,url(200,200,c=>person(c,100,86,1.85,id,m)).toDataURL());return cache.get(k)}
// 첫 화면: 문이 열린 오븐 한 칸이 화면을 채운다
function hero(c,w,h,t,k='salt'){
 const R=Math.min(26,w*.05),pad=Math.min(w*.035,20);let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#eef2f6');g.addColorStop(1,'#bcc6d2');RR(c,0,0,w,h,R,g);S(c,3,'#14265c',q=>q.roundRect(1.5,1.5,w-3,h-3,R));
 const bh=Math.max(34,h*.15);RR(c,pad,pad*.8,bh*2.3,bh-pad*.1,8,'#1a1420');c.font=`400 ${bh*.6}px BakeSign,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ff9b3d';c.fillText(D.bread[k].T+'°',pad+bh*1.17,pad*.8+bh*.48);
 RR(c,w*.4,pad*.8+bh*.32,w*.6-pad*2,bh*.3,bh*.15,'#8895a8');RR(c,w*.4,pad*.8+bh*.26,w*.6-pad*2,bh*.24,bh*.12,'#f8fafc');
 const y=pad*1.4+bh,H=h-y-pad;return{x:pad,y,w:w-pad*2,h:H}}
return{bread,sprite,dough,deck,person,face,hero,url,E,S,F,RR,tone}})();
