// 웍, 불, 날아다니는 재료. 캔버스 하나에 그린다
const View=(()=>{
const {E,RR,B,PL,S}=Art,T=Math.PI*2,L=(a,b,t)=>a+(b-a)*t,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
let puff={},cv,c,W=1,H=1,q=1,bg=null,glow=null,cx,cy,rx,ry,dep,by,time=0,food=[],sparks=[],smoke=[],pops=[],heat=.6,flare=0,kick=1,dip=0,shake=0,mode='play',ring=0,calm=false,sky='day';
function size(w,h,m){mode=m;W=Math.max(1,w);H=Math.max(1,h);q=Math.min(devicePixelRatio||1,W*H>5e5?1:1.6);cv.width=W*q|0;cv.height=H*q|0;
 const title=m==='title';rx=title?Math.min(W*.34,H*.2,230):Math.min(W*.35,H*.4,270);ry=rx*.27;dep=rx*.46;cx=W*(title&&W>H*1.1?.7:.46);cy=title?(W>H*1.1?H*.62:H*(H<620?.53:.6)):H-dep-rx*.36-Math.max(18,H*.05);if(m==='og'){cx=W*.7;cy=H*.6;rx=235;ry=rx*.27;dep=rx*.46}by=cy+dep+rx*.13;back()}
function back(){bg=Art.mk(W*q,H*q);const g=bg.getContext('2d');g.scale(q,q);const k=g.createLinearGradient(0,0,0,H);k.addColorStop(0,'#26343a');k.addColorStop(.62,'#4a5e66');k.addColorStop(1,'#33434a');g.fillStyle=k;g.fillRect(0,0,W,H);
 const pw=Math.max(110,W/4);for(let x=cx-pw*3.5;x<W;x+=pw){g.fillStyle='rgba(255,255,255,.05)';g.fillRect(x,0,2,H);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(x-2,0,2,H);for(const y of[14,cy-14]){E(g,x+10,y,2.2,2.2,'rgba(12,20,23,.5)');E(g,x+9.6,y-.6,1,1,'rgba(255,255,255,.3)')}
  const l=g.createLinearGradient(x,0,x+pw,0);l.addColorStop(.1,'rgba(255,255,255,0)');l.addColorStop(.35,'rgba(255,255,255,.07)');l.addColorStop(.6,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(x,0,pw,H)}
 // 배식구 너머 바깥
 const u=rx/150,wx=cx-rx*1.12,wy=Math.max(10,cy-rx*1.62),ww=rx*.92,wh=rx*.62;if(mode==='play'&&wy+wh<cy-rx*.4){RR(g,wx-7,wy-7,ww+14,wh+14,5,'#8d9da2');RR(g,wx-7,wy+wh+2,ww+14,8,3,'#c4d0d3');g.save();RR(g,wx,wy,ww,wh,2);g.clip();g.fillStyle=sky==='rain'?'#5f7682':'#a7d3df';g.fillRect(wx,wy,ww,wh);
  const R=Logic.rng(3);for(let x=wx-10,i=0;x<wx+ww;i++){const w=ww*(.18+R()*.14),h=wh*(.4+R()*.4),d=sky==='rain'?.72:1;g.globalAlpha=1;RR(g,x,wy+wh-h,w-2,h+4,1,['#d8b48a','#c0705a','#8fa6a8','#e2cfa6','#7d8f9c'][i%5]);for(let a=0;a<3;a++)for(let b=0;b<2;b++)RR(g,x+w*(.16+b*.4),wy+wh-h+7*u+a*13*u,w*.24,6*u,0,'rgba(40,58,66,.55)');if(d<1){g.fillStyle='rgba(48,66,76,.4)';g.fillRect(x,wy+wh-h,w-2,h)}x+=w}g.restore()}
 // 걸어 둔 국자와 뜰채
 if(W>520||mode==='title'){const bx=cx+rx*(W>H*1.1?1.05:.25),y=Math.max(12,cy-rx*1.75);if(mode==='play'){S(g,5,'#9fb0b5',k=>{k.moveTo(bx-20,y);k.lineTo(Math.min(W+10,bx+rx*1.1),y)});for(const[i,x]of[[0,bx+rx*.1],[1,bx+rx*.42],[0,bx+rx*.74]]){S(g,4*u,'#c9d5d8',k=>{k.moveTo(x,y);k.lineTo(x,y+rx*.52)});S(g,6*u,'#7a4a2c',k=>{k.moveTo(x,y+6);k.lineTo(x,y+rx*.16)});if(i){E(g,x,y+rx*.64,rx*.14,rx*.14,'#8b9b9f');for(let a=-2;a<3;a++)for(let b=-2;b<3;b++)if(a*a+b*b<6)E(g,x+a*rx*.045,y+rx*.64+b*rx*.045,rx*.013,rx*.013,'#3b4b51')}else{E(g,x,y+rx*.6,rx*.12,rx*.1,'#dfe8ea');E(g,x,y+rx*.585,rx*.095,rx*.06,'#8b9b9f')}}}}
 // 화구 상판
 const ty=by+rx*.05;const t=g.createLinearGradient(0,ty,0,H);t.addColorStop(0,'#aebcc0');t.addColorStop(.12,'#7d8d92');t.addColorStop(1,'#4c5b60');g.fillStyle=t;g.fillRect(0,ty,W,H-ty);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(0,ty,W,2);
 E(g,cx,by+rx*.12,rx*.74,rx*.17,'#101517');E(g,cx,by+rx*.085,rx*.7,rx*.15,'#2c3639');E(g,cx,by+rx*.085,rx*.55,rx*.11,'#0c1012');for(let i=-3;i<4;i++)RR(g,cx+i*rx*.19-3,by-rx*.03+Math.cos(i*.4)*rx*.13,6,rx*.09,2,'#3d494d');
 if(!glow){glow=Art.mk(256,256);const m=glow.getContext('2d'),r=m.createRadialGradient(128,128,4,128,128,128);r.addColorStop(0,'rgba(255,150,50,.75)');r.addColorStop(.35,'rgba(255,100,24,.32)');r.addColorStop(1,'rgba(255,80,10,0)');m.fillStyle=r;m.fillRect(0,0,256,256)}}
const cloud=d=>{const n=d?'d':'w';if(!puff[n]){const k=puff[n]=Art.mk(64,64),m=k.getContext('2d'),v=d?'24,28,30':'238,244,244',r=m.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,`rgba(${v},.75)`);r.addColorStop(1,`rgba(${v},0)`);m.fillStyle=r;m.fillRect(0,0,64,64)}return puff[n]};
const N=(i,k)=>Math.sin(time*(7+i%3*1.7)*k+i*2.1)*.5+Math.sin(time*(13+i%4*2.3)*k+i*4.7)*.3;
// 불꽃 혀. 한 겹을 한 번에 칠한다
function tongues(n,x0,x1,y,h,w,f,out=.25,seed=0){c.fillStyle=f;c.beginPath();for(let i=0;i<n;i++){const u=n>1?i/(n-1):.5,x=L(x0,x1,u),e=1-Math.pow(Math.abs(u*2-1),3)*.35,k=h*e*(.72+.34*N(i+seed,1)),s=(u*2-1)*h*out+N(i+seed+9,.8)*w*.5,ww=w*(.85+.2*N(i+seed+4,.6));c.moveTo(x-ww,y);c.bezierCurveTo(x-ww*1.15,y-k*.42,x+s-ww*.3,y-k*.55,x+s,y-k);c.bezierCurveTo(x+s+ww*.45,y-k*.5,x+ww*1.2,y-k*.42,x+ww,y);c.quadraticCurveTo(x,y+ww*.5,x-ww,y)}c.fill()}
function fire(back){const p=heat+flare*.9,h=rx*(.5+p*.55);if(back){tongues(11,cx-rx*.62,cx+rx*.62,by,h*1.12,rx*.13,'#e8401c',.42,0);tongues(9,cx-rx*.54,cx+rx*.54,by,h*.86,rx*.115,'#ff8a22',.42,3);tongues(8,cx-rx*.48,cx+rx*.48,by,h*.56,rx*.09,'#ffd65a',.4,7)}
 else{tongues(9,cx-rx*.56,cx+rx*.56,by+rx*.07,h*.42,rx*.08,'rgba(255,122,30,.92)',.3,11);tongues(9,cx-rx*.52,cx+rx*.52,by+rx*.08,h*.26,rx*.065,'#ffe07a',.2,5);tongues(12,cx-rx*.56,cx+rx*.56,by+rx*.09,rx*.13,rx*.045,'#4aa8ff',.1,2)}}
function wokBody(g){const k=g.createLinearGradient(0,0,0,dep);k.addColorStop(0,'#2b3235');k.addColorStop(.55,'#191d1f');k.addColorStop(1,'#5a2413');g.beginPath();g.moveTo(-rx,0);g.bezierCurveTo(-rx*.9,dep*.75,-rx*.45,dep,0,dep);g.bezierCurveTo(rx*.45,dep,rx*.9,dep*.75,rx,0);g.ellipse(0,0,rx,ry,0,0,Math.PI);g.closePath();g.fillStyle=k;g.fill();
 g.save();g.clip();E(g,-rx*.62,dep*.35,rx*.1,dep*.5,'rgba(190,214,222,.16)',.5);E(g,0,dep*1.06,rx*.55,dep*.3,`rgba(255,96,24,${.35+.3*heat})`);g.restore()}
function hand(){ // 나무 손잡이와 장갑 낀 손
 S(c,rx*.075,'#4b5659',k=>{k.moveTo(rx*.93,ry*.1);k.lineTo(rx*1.16,-rx*.03)});S(c,rx*.105,'#8a5230',k=>{k.moveTo(rx*1.12,-rx*.015);k.lineTo(rx*1.62,-rx*.13)});S(c,rx*.035,'#b87a4b',k=>{k.moveTo(rx*1.13,-rx*.045);k.lineTo(rx*1.6,-rx*.155)});
 c.save();c.translate(rx*1.36,-rx*.075);c.rotate(-.23);RR(c,rx*.12,-rx*.13,W,rx*.3,rx*.08,'#f2f5f3');RR(c,rx*.12,rx*.06,W,rx*.11,rx*.04,'#c3cfcf');RR(c,rx*.1,-rx*.15,rx*.1,rx*.34,rx*.03,'#dfe7e6');RR(c,-rx*.13,-rx*.12,rx*.27,rx*.25,rx*.09,'#f0bd92');for(let i=0;i<4;i++)RR(c,-rx*.135+i*rx*.062,-rx*.02,rx*.056,rx*.165,rx*.027,i%2?'#eab384':'#f6c9a2');RR(c,-rx*.1,-rx*.15,rx*.2,rx*.07,rx*.035,'#f8d2ae');c.restore()}
const sauceOf=w=>w.c.chun>0?'chun':w.c.chili>0?'chili':w.c.tang>0?'tang':'none';
function add(k){const p=Art.PIECES[k],n=k==='rice'?8:k==='veg'?6:5;for(let i=0;i<n&&p.length;i++)food.push({k,b:p[i%p.length],x:Math.random()*1.7-.85,z:Math.random()*2-1,nx:0,r:Math.random()*6,vr:Math.random()*8-4,h:.62+Math.random()*.38,d:Math.random()*.1,drop:1+Math.random()*.35});if(!p.length)for(let i=0;i<7;i++)sparks.push({x:cx+(Math.random()-.5)*rx,y:cy,vx:(Math.random()-.5)*rx*1.4,vy:-rx*(1+Math.random()),l:.5,c:Art.SAUCE[k].hi,s:3.4,g:1});for(const f of food)f.nx=f.x;
 food.sort((a,b)=>a.z-b.z);dip=1}
const ev={
 toss(e){kick=0;flare=Math.max(flare,e.j==='perfect'?Math.min(1.25,.5+e.chain*.14):.28);for(const f of food){f.x=f.nx;f.nx=Math.random()*1.7-.85}ring=0;if(e.j==='perfect'){burst(8+Math.min(14,e.chain*2));pop(e.chain>=4?`불쇼 ${e.chain}`:e.chain>1?`착! ${e.chain}`:'착!',e.chain>=4?'#ffd02e':'#fff6df',1+Math.min(.5,e.chain*.06))}else if(e.j==='late')pop('늦음','#c9d6d9',.8);else if(e.j==='good')pop('조금 늦음','#e8eeee',.8)},
 early(){shake=.5;pop('아직 공중!','#ff9b7a',.95);let n=0;for(const f of[...food])if(n<2&&Math.random()<.35){n++;food.splice(food.indexOf(f),1);const p=at(f,cur);sparks.push({x:p[0],y:p[1],vx:(Math.random()<.5?-1:1)*rx*(1+Math.random()),vy:-rx,l:1,b:f.b,sc:cur?sauceOf(cur):'none',g:1,r:0})}},
 land(){dip=1;for(let i=0;i<4;i++)sparks.push({x:cx+(Math.random()-.5)*rx*1.2,y:cy-ry*.2,vx:(Math.random()-.5)*rx,vy:-rx*(.5+Math.random()*.5),l:.35,c:'#ffd9a0',s:2,g:1})},
 plate(e){const keep=e.more?e.more/(e.more+1):0;food=food.filter(()=>Math.random()<keep)},wrong(e){ev.plate({more:0});shake=.6},
 dump(){for(const f of food)sparks.push({x:cx+f.x*rx*.6,y:cy,vx:-rx*(1+Math.random()*1.4),vy:-rx*(.6+Math.random()),l:.9,b:f.b,sc:'none',g:1,r:0});food=[]},
 burn(){flare=1.3;shake=.8;pop('다 탔다','#ff7a55',1.3)},smoke(){pop('타는 냄새!','#ff9b7a',1)},shake(){kick=.3}};
function burst(n){for(let i=0;i<n;i++)sparks.push({x:cx+(Math.random()-.5)*rx*1.7,y:cy+ry*.4,vx:(Math.random()-.5)*rx*1.2,vy:-rx*(1.1+Math.random()*1.7),l:.5+Math.random()*.5,c:Math.random()<.5?'#ffd65a':'#ff8a22',s:1.6+Math.random()*2,g:.5})}
function pop(t,f,s=1){pops=pops.filter(p=>p.t<.35).slice(-1);pops.push({t:0,x:t,f,s})}
let cur=null;
function at(f,w){let x=f.x,y=0,r=f.r,z=f.z;const m=ry*.2+z*ry*.42-(1-f.x*f.x)*ry*.42;y=m;
 if(w&&w.air){const v=cl((w.u/w.T-f.d*(1-w.u/w.T))/(1-f.d*.4)),top=Math.min(cy-26,rx*1.32)*f.h,a=4*v*(1-v);x=L(f.x,f.nx,v)*(1-a*.25)-Math.sin(v*Math.PI)*.3;y=m-a*top;r+=f.vr*v}else{x=f.nx;y=ry*.2+z*ry*.42-(1-x*x)*ry*.42+(calm?0:Math.sin(time*31+f.r*9)*1.1)}
 if(f.drop>0&&f.drop<2){const k=Math.min(1,f.drop);y-=k*k*rx*.9}return[cx+x*rx*.66,cy+y,r]}
function draw(w,dt,o={}){
 cur=w;time+=dt;kick=Math.min(1,kick+dt*2.9);dip=Math.max(0,dip-dt*6);shake=Math.max(0,shake-dt*2.4);flare=Math.max(0,flare-dt*1.5);const th=w.n?(w.air?.62:.8):.42;heat+=(th*(o.heat||1)-heat)*Math.min(1,dt*5);
 c.setTransform(q,0,0,q,0,0);if(shake>0&&!calm)c.translate(Math.sin(time*70)*shake*7,Math.cos(time*57)*shake*4);
 c.drawImage(bg,0,0,W,H);if(sky==='rain'&&mode==='play'&&Math.max(10,cy-rx*1.62)+rx*.62<cy-rx*.4){c.strokeStyle='rgba(214,232,240,.6)';c.lineWidth=1.2;c.beginPath();const wx=cx-rx*1.12,wy=Math.max(10,cy-rx*1.62);for(let i=0;i<14;i++){const x=wx+((i*37.7+time*18)%(rx*.88)),y=wy+((i*53+time*230)%(rx*.5));c.moveTo(x,y);c.lineTo(x-2,y+rx*.09)}c.stroke()}
 c.globalCompositeOperation='lighter';const gl=rx*(3.1+heat*.7+flare*1.1+(calm?0:N(1,1)*.12));c.globalAlpha=cl(.55+flare*.35);c.drawImage(glow,cx-gl/2,by-gl*.56,gl,gl);c.globalAlpha=1;c.globalCompositeOperation='source-over';
 fire(true);
 const s=Math.sin(kick*Math.PI),tilt=-s*.17+Math.sin(kick*T)*.03,oy=-s*rx*.1+Math.sin(dip*Math.PI)*rx*.035,ox=-s*rx*.05;
 const sc=sauceOf(w),SC=Art.SAUCE[sc],fly=w.air?Math.sin(cl(w.u/w.T)*Math.PI):0,b=w.scorch>=1?3:w.scorch>.6?2:w.scorch>.3?1:0;
 c.save();c.translate(cx+ox,cy+oy);c.rotate(tilt);hand();E(c,0,0,rx,ry,'#454f53');E(c,0,ry*.04,rx*.955,ry*.93,'#121618');const ig=c.createRadialGradient(0,ry*.5,rx*.05,0,ry*.3,rx*.95);ig.addColorStop(0,'rgba(120,62,36,.75)');ig.addColorStop(1,'rgba(20,24,26,0)');c.save();c.beginPath();c.ellipse(0,ry*.04,rx*.955,ry*.93,0,0,T);c.clip();c.fillStyle=ig;c.fillRect(-rx,-ry,rx*2,ry*2);S(c,rx*.03,'rgba(210,226,230,.2)',k=>k.ellipse(0,ry*.1,rx*.84,ry*.74,0,3.5,4.6));
 if(w.n){const m=1-fly*.55;if(SC){E(c,0,ry*.3,rx*.74*m,ry*.6*m,b>1?'#1a1210':SC.base);E(c,-rx*.2,ry*.12,rx*.28*m,ry*.1*m,SC.hi+'88')}else if(!w.air)E(c,0,ry*.42,rx*.62,ry*.42,'rgba(10,8,7,.45)')}c.restore();c.restore();
 // 불이 웍 안으로 옮겨붙는 불쇼
 if(w.n&&!w.first&&w.chain>=4){const h=rx*(.55+Math.min(.5,w.chain*.05)+flare*.3);c.save();c.beginPath();c.rect(0,0,W,cy);c.ellipse(cx,cy,rx*.93,ry*.86,0,0,T);c.clip();c.globalAlpha=.9;tongues(8,cx-rx*.6,cx+rx*.6,cy+ry*.62,h,rx*.12,'#ff6a1f',.2,21);tongues(7,cx-rx*.5,cx+rx*.5,cy+ry*.7,h*.66,rx*.1,'#ffc13c',.2,27);c.restore()}
 const fs=rx*.27;for(const f of food){if(f.drop>0)f.drop-=dt*4.4;const p=at(f,w),z=fs*(f.k==='rice'?.95:1.02);c.save();c.translate(p[0]+ox,p[1]+oy);c.rotate(p[2]);c.drawImage(Art.bit(f.b,sc,b),-z/2,-z/2,z,z);c.restore()}
 if(SC&&w.air)for(let i=0;i<9;i++){const v=cl(w.u/w.T),a=4*v*(1-v),x=cx+(Math.sin(i*2.4)*.5-Math.sin(v*3.14)*.3)*rx*.7,y=cy-a*Math.min(cy-30,rx*1.1)*(.35+.6*((i*.37)%1));E(c,x,y,rx*.035*(1+a),rx*.02+a*rx*.035,b>1?'#1a1210':SC.drip,i)}
 c.save();c.translate(cx+ox,cy+oy);c.rotate(tilt);wokBody(c);S(c,rx*.045,'#6b777b',k=>k.ellipse(0,0,rx*.985,ry*.98,0,.02,Math.PI-.02));
 // 웍 테두리가 달아오르는 만큼이 불맛
 if(w.n){const f=w.flavor;S(c,rx*.05,'#0d1112',k=>k.ellipse(0,0,rx*.985,ry*.98,0,.12,Math.PI-.12));if(f>.01)S(c,rx*.05,f>=.99?'#ffd02e':f>=.4?'#ff7a26':'#c23a1c',k=>k.ellipse(0,0,rx*.985,ry*.98,0,Math.PI-.12-(Math.PI-.24)*f,Math.PI-.12));for(const m of[.4,.7]){const a=Math.PI-.12-(Math.PI-.24)*m;S(c,3,f>=m?'#fff6df':'#93a2a7',k=>{k.moveTo(Math.cos(a)*rx*.95,Math.sin(a)*ry*.88-1);k.lineTo(Math.cos(a)*rx*1.03,Math.sin(a)*ry*1.12+2)})}}
 c.restore();fire(false);
 if(w.n&&o.label!==false){const f=w.flavor,t=w.scorch>=1?'숯이 됐어요':w.scorch>.35&&!w.air?'타는 중! 띄우세요':o.tip||(f>=.99?'불맛 최고':f>=.7?'불맛 좋음':f>=.4?'담아도 됨':'더 볶기'),z=Math.max(14,rx*.125);text(t,cx+ox,cy+ry+oy+z*1.05,z,w.scorch>.35?'#ff9b7a':f>=.99?'#ffd02e':'#f4efe0')}
 // 떨어지는 순간을 알려 주는 고리
 if(w.air&&o.ring!==false){const p=cl(w.u/w.T),k=1+(1-p)*.62,a=cl((p-.25)*2);c.globalAlpha=a;S(c,L(2,5,p),p>.86?'#ffffff':'#ffd02e',g=>g.ellipse(cx,cy,rx*k,ry*k*1.05,0,0,T));c.globalAlpha=1;ring=.22}else if(ring>0&&w.n){ring-=dt;c.globalAlpha=cl(ring*4);S(c,5,'#fff',g=>g.ellipse(cx,cy,rx*1.01,ry*1.02,0,0,T));c.globalAlpha=1}
 // 김, 연기, 불티
 if(w.n&&!w.first&&smoke.length<14&&Math.random()<dt*(w.scorch>.35?16:5))smoke.push({x:cx+(Math.random()-.5)*rx*1.1,y:cy-ry*.3,t:0,d:w.scorch>.35,s:.6+Math.random()*.6});
 smoke=smoke.filter(p=>{p.t+=dt*.8;if(p.t>=1)return false;c.globalAlpha=(1-p.t)*(p.d?.9:.5);const z=rx*.36*p.s*(1+p.t*1.8);c.drawImage(cloud(p.d),p.x+Math.sin(p.t*5+p.s*9)*10-z/2,p.y-p.t*rx*1.1-z/2,z,z);return true});c.globalAlpha=1;
 sparks=sparks.slice(-60).filter(p=>{p.l-=dt;if(p.l<=0)return false;p.vy+=rx*4.6*p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.b){p.r+=dt*7;c.save();c.translate(p.x,p.y);c.rotate(p.r);c.globalAlpha=cl(p.l*3);c.drawImage(Art.bit(p.b,p.sc),-fs/2,-fs/2,fs,fs);c.restore()}else{c.globalAlpha=cl(p.l*3);E(c,p.x,p.y,p.s,p.s*1.3,p.c)}c.globalAlpha=1;return true});
 pops=pops.filter(p=>{p.t+=dt;if(p.t>.85)return false;const k=p.t<.12?L(.5,1.15,p.t/.12):L(1.15,1,cl((p.t-.12)*8));c.globalAlpha=cl((.85-p.t)*4);text(p.x,cx+rx*.74,cy-rx*.62-p.t*rx*.16,Math.max(24,rx*.24)*p.s*k,p.f,'WokSign',-.09);c.globalAlpha=1;return true})}
function text(t,x,y,s,f,fam='WokUI',r=0){c.save();const h=(c.font=`800 ${s}px ${fam},sans-serif`,c.measureText(t).width/2);x=cl(x,h+8,W-h-8);c.translate(x,Math.max(s*.7,y));c.rotate(r);c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=Math.max(4,s*.2);c.strokeStyle='rgba(14,18,20,.86)';c.strokeText(t,0,0);c.fillStyle=f;c.fillText(t,0,0);c.restore()}
return{init(el){cv=el;c=el.getContext('2d',{alpha:false});calm=matchMedia('(prefers-reduced-motion:reduce)').matches},size,draw,add,on(e){if(e.e==='add')add(e.k);else ev[e.e]&&ev[e.e](e)},reset(s){food=[];sparks=[];smoke=[];pops=[];sky=s||'day';flare=shake=0;if(bg)back()},wokAt:()=>({x:cx,y:cy,r:rx}),pop}})();
