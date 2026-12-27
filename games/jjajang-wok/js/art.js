// 그림은 전부 여기서 직접 그린다. 외곽선 없이 면과 불빛으로만
const Art=(()=>{
const T=Math.PI*2,rnd=s=>Logic.rng(s);
const E=(c,x,y,rx,ry,f,r=0)=>{c.fillStyle=f;c.beginPath();c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),r,0,T);c.fill()};
const RR=(c,x,y,w,h,r,f)=>{c.beginPath();c.roundRect(x,y,w,h,r);if(f){c.fillStyle=f;c.fill()}};
// 점들을 부드럽게 잇는 덩어리
const B=(c,p,f)=>{c.beginPath();const n=p.length,m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];let s=m(p[n-1],p[0]);c.moveTo(...s);for(let i=0;i<n;i++)c.quadraticCurveTo(...p[i],...m(p[i],p[(i+1)%n]));c.fillStyle=f;c.fill()};
const PL=(c,p,f)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.closePath();c.fillStyle=f;c.fill()};
const S=(c,w,f,fn,cap='round')=>{c.lineWidth=w;c.strokeStyle=f;c.lineCap=cap;c.lineJoin='round';c.beginPath();fn(c);c.stroke()};
const C={mint:'#a9dcc3',mintD:'#6fb497',mintL:'#d5f1e3',jade:'#1f6b55',steel:'#b9c6c9',steelD:'#75868b',steelL:'#e6eeef',soot:'#15191b',cream:'#fbf5e4',yel:'#ffd02e',yelD:'#e09a10',fire:'#ff6a1f',red:'#d9321f',ink:'#22282a'};

// 웍 안에서 날아다니는 조각. 40x40 가운데 기준
const bits={
 onion(c){S(c,7,'#fff3d6',k=>k.arc(0,6,13,Math.PI*1.12,Math.PI*1.9));S(c,3,'#ffffff',k=>k.arc(0,6,11,Math.PI*1.18,Math.PI*1.84));S(c,1.6,'#e8cf96',k=>k.arc(0,6,16,Math.PI*1.12,Math.PI*1.9))},
 cab(c){B(c,[[-14,-6],[-4,-13],[10,-10],[15,2],[6,12],[-8,11],[-16,4]],'#b9d98a');B(c,[[-11,-3],[-2,-9],[6,-6],[2,4],[-7,7]],'#d9ecb4');S(c,2.6,'#f3f8df',k=>{k.moveTo(-9,6);k.quadraticCurveTo(0,0,9,-6)})},
 carrot(c){c.beginPath();c.arc(0,4,13,Math.PI,T);c.closePath();c.fillStyle='#f3842a';c.fill();c.beginPath();c.arc(0,4,7.5,Math.PI,T);c.closePath();c.fillStyle='#ffae57';c.fill()},
 scal(c){RR(c,-12,-4,24,8,4,'#5fae4a');RR(c,-12,-4,24,3.4,2,'#8fd06f');E(c,11,0,3,4,'#e9f5cf')},
 pork(c){B(c,[[-12,-9],[8,-12],[14,-2],[11,10],[-6,12],[-15,3]],'#b06a49');B(c,[[-11,-8],[6,-11],[11,-3],[4,3],[-10,2]],'#d99170');B(c,[[-9,-7],[3,-9],[6,-6],[-6,-3]],'#f6d3bd')},
 rice(c){const r=rnd(5);for(let i=0;i<15;i++){const a=r()*T,d=Math.sqrt(r())*13;E(c,Math.cos(a)*d,Math.sin(a)*d*.8,5,2.5,i%3?'#fff8e6':'#f0e2be',r()*3)}},
 egg(c){B(c,[[-14,-3],[-6,-12],[5,-9],[14,-7],[13,6],[3,11],[-9,10]],'#ffc53a');B(c,[[-9,-3],[-3,-8],[5,-6],[8,1],[-1,4]],'#ffe07c')},
 shrimp(c){S(c,9.5,'#f58a5e',k=>k.arc(0,2,9,Math.PI*.75,Math.PI*2.1));S(c,5,'#ffc2a2',k=>k.arc(0,1.6,9,Math.PI*.85,Math.PI*2));PL(c,[[9,3],[18,2],[12,10]],'#e2592f');for(let i=0;i<4;i++){const a=Math.PI*(1+i*.24);S(c,1.6,'#f0774a',k=>{k.moveTo(Math.cos(a)*5.5,2+Math.sin(a)*5.5);k.lineTo(Math.cos(a)*13,2+Math.sin(a)*13)})}},
 squid(c){RR(c,-13,-8,26,16,6,'#fbe9e4');for(let i=-9;i<12;i+=6)S(c,1.7,'#e2b7b2',k=>{k.moveTo(i-3,-6);k.lineTo(i+3,6)});RR(c,-13,-8,26,4,3,'#fff')},
 mussel(c){B(c,[[-16,2],[-6,-10],[10,-10],[17,0],[8,9],[-8,9]],'#28333f');B(c,[[-11,2],[-3,-5],[8,-6],[12,0],[5,5],[-6,6]],'#d8dfe2');B(c,[[-6,2],[0,-3],[8,-3],[8,2],[0,4]],'#f49a3b')},
 pine(c){PL(c,[[-11,8],[-7,-10],[8,-9],[12,8]],'#ffd84c');PL(c,[[-7,-10],[8,-9],[9,-4],[-8,-5]],'#ffec9a')},
 wood(c){B(c,[[-13,-2],[-4,-11],[9,-8],[14,2],[4,10],[-10,8]],'#4a3730');B(c,[[-8,-2],[-2,-7],[6,-5],[4,1],[-5,3]],'#6d5348')}
};
const SAUCE={chun:{base:'#24130d',hi:'#5d3a26',tint:'rgba(38,18,10,.74)',drip:'#2f180f'},chili:{base:'#c42d12',hi:'#ff7a3a',tint:'rgba(205,48,14,.42)',drip:'#dd3c17'},tang:{base:'#d9731a',hi:'#ffc25e',tint:'rgba(226,120,24,.36)',drip:'#ec8d2a'},none:null};
const PIECES={veg:['onion','cab','carrot','onion','scal'],pork:['pork'],rice:['rice'],egg:['egg'],sea:['shrimp','squid','mussel'],tang:['pine','wood'],chun:[],chili:[]};
const cache=new Map(),mk=(w,h)=>{const k=document.createElement('canvas');k.width=Math.max(1,Math.ceil(w));k.height=Math.max(1,Math.ceil(h));return k};
function bit(name,sauce,burn=0){const key=name+sauce+burn;let k=cache.get(key);if(k)return k;k=mk(80,80);const c=k.getContext('2d');c.translate(40,40);c.scale(1.9,1.9);bits[name](c);
 c.globalCompositeOperation='source-atop';if(SAUCE[sauce]){c.fillStyle=SAUCE[sauce].tint;c.fillRect(-21,-21,42,42);c.fillStyle='rgba(255,226,180,.3)';c.beginPath();c.ellipse(-5,-7,6,2.4,-.5,0,T);c.fill()}
 if(burn){c.fillStyle=`rgba(16,12,10,${burn*.3})`;c.fillRect(-21,-21,42,42)}
 cache.set(key,k);return k}

// 멜라민 그릇의 회문 무늬 한 칸
function meander(c,x,y,s,f){S(c,s*.15,f,k=>{k.moveTo(x,y+s*.86);k.lineTo(x,y+s*.1);k.lineTo(x+s*.72,y+s*.1);k.lineTo(x+s*.72,y+s*.66);k.lineTo(x+s*.34,y+s*.66);k.lineTo(x+s*.34,y+s*.4)},'butt')}
function speck(c,n,seed,fn){const r=rnd(seed);for(let i=0;i<n;i++){const[x,y]=fn(r);E(c,x,y,.4+r()*.9,.4+r()*.9,r()<.6?'rgba(31,107,85,.42)':'rgba(255,255,255,.75)')}}
function plate(c,x,y,rx,ry){E(c,x,y+ry*.34,rx*.8,ry*.86,'rgba(10,14,15,.28)');E(c,x,y+ry*.16,rx,ry,C.mintD);E(c,x,y,rx,ry,C.mint);
 c.save();c.beginPath();c.ellipse(x,y,rx,ry,0,0,T);c.clip();speck(c,rx*1.5|0,3,r=>{const a=r()*T,d=.78+r()*.22;return[x+Math.cos(a)*rx*d,y+Math.sin(a)*ry*d]});c.restore();
 S(c,rx*.022,C.jade,k=>k.ellipse(x,y,rx*.95,ry*.94,0,0,T));E(c,x,y+ry*.03,rx*.78,ry*.75,C.mintD);E(c,x,y+ry*.07,rx*.77,ry*.73,C.mintL)}
function bowlB(c,x,y,rx,ry,d){c.beginPath();c.moveTo(x-rx,y);c.bezierCurveTo(x-rx*.95,y+d*.75,x-rx*.5,y+d,x-rx*.4,y+d);c.lineTo(x+rx*.4,y+d);c.bezierCurveTo(x+rx*.5,y+d,x+rx*.95,y+d*.75,x+rx,y);c.closePath();const g=c.createLinearGradient(x-rx,0,x+rx,0);g.addColorStop(0,C.mintL);g.addColorStop(.35,C.mint);g.addColorStop(1,C.mintD);c.fillStyle=g;c.fill();
 c.save();c.clip();speck(c,rx*1.3|0,9,r=>[x-rx+r()*rx*2,y+r()*d]);const s=rx*.2;for(let i=-6;i<6;i++){const u=(i+.5)/6;meander(c,x+Math.sin(u*1.4)*rx*.99-s*.36,y+ry*.62*Math.cos(u*1.45)+d*.16,s*(1-.35*u*u),C.jade)}c.restore();RR(c,x-rx*.4,y+d-1,rx*.8,d*.1,2,C.mintD)}
function bowlTop(c,x,y,rx,ry){E(c,x,y,rx,ry,C.mintL);E(c,x,y+ry*.05,rx*.92,ry*.88,C.mintD)}
const put=(c,n,x,y,s,r,sauce='none')=>{const k=bit(n,sauce);c.save();c.translate(x,y);c.rotate(r);c.drawImage(k,-20*s,-20*s,40*s,40*s);c.restore()};
function heap(c,list,x,y,rx,ry,n,s,seed,sauce){const r=rnd(seed),a=[];for(let i=0;i<n;i++){const t=r()*T,d=Math.sqrt(r());a.push([x+Math.cos(t)*rx*d,y+Math.sin(t)*ry*d-(1-d)*ry*.9,r()*6,list[r()*list.length|0]])}a.sort((p,q)=>p[1]-q[1]);for(const q of a)put(c,q[3],q[0],q[1],s,q[2],sauce)}

// 완성된 요리. 120x100 판
const dishes={
 jja(c){bowlB(c,60,46,48,17,42);bowlTop(c,60,46,48,17);c.save();c.beginPath();c.rect(0,0,120,46);c.ellipse(60,46,44,15,0,0,T);c.clip();
  E(c,60,48,44,15,'#e8b863');for(let i=0;i<13;i++)S(c,3,i%2?'#ffdf9a':'#f4c878',k=>{k.moveTo(18+i*2.4,50-(i%4)*2);k.bezierCurveTo(40,28+i*2.3,76,30+i*2.2,102-i*2,48-(i%3)*3)});
  B(c,[[28,42],[44,31],[66,29],[88,35],[96,45],[80,55],[52,56],[32,51]],SAUCE.chun.base);B(c,[[36,41],[50,34],[68,33],[72,37],[52,41]],'#4a2a1a');c.restore();
  heap(c,['onion','pork','cab','pork'],60,43,26,8,11,.34,4,'chun');for(let i=0;i<7;i++)S(c,2.4,i%2?'#8fd06f':'#c9ecac',k=>{k.moveTo(50+i*2.4,38-i%3);k.lineTo(58+i*2.6,27+i%2*4)});E(c,46,37,2.6,2.4,'#6fbf4d');E(c,77,42,2.6,2.4,'#6fbf4d');E(c,48,33,7,1.8,'rgba(255,240,220,.4)',-.4)},
 jjam(c){bowlB(c,60,46,48,17,42);bowlTop(c,60,46,48,17);E(c,60,48,43,14.5,'#b52710');E(c,60,49,42,13,'#dd4318');c.save();c.beginPath();c.ellipse(60,48,43,14.5,0,0,T);c.clip();for(let i=0;i<8;i++)S(c,2.6,i%2?'#ffc987':'#ffb165',k=>{k.moveTo(24,52+i%3*2);k.bezierCurveTo(44,38+i*2,74,40+i*2,98,50-i%3*2)});for(const[x,y,r]of[[27,46,2.5],[92,51,3],[70,59,2.2],[40,57,2.6]])E(c,x,y,r*1.5,r*.8,'#ff9550');c.restore();
  put(c,'mussel',36,40,.72,-.4);put(c,'mussel',86,40,.72,.5);put(c,'squid',52,46,.55,.2,'chili');put(c,'cab',72,48,.5,.4,'chili');put(c,'shrimp',62,37,.72,-.2);put(c,'scal',48,37,.42,.6);put(c,'scal',78,51,.42,-.5)},
 bok(c){plate(c,60,62,54,24);B(c,[[24,60],[32,40],[50,28],[72,29],[88,42],[95,60],[78,72],[40,72]],'#f2d48a');heap(c,['rice','rice','rice','egg','carrot','scal'],59,55,30,16,40,.36,8,'none');
  B(c,[[34,37],[48,27],[66,24],[82,31],[84,40],[70,45],[52,43],[38,45]],'#fffdf4');E(c,60,33,10,6.5,'#ffb21c');E(c,57,31,4,2,'#ffe08a');B(c,[[76,66],[88,56],[102,60],[103,70],[90,76]],SAUCE.chun.base);E(c,89,63,5,1.8,'#6b4430')},
 tang(c,o={}){plate(c,60,62,55,25);const r=rnd(12),a=[];for(let i=0;i<13;i++){const t=r()*T,d=Math.sqrt(r());a.push([60+Math.cos(t)*30*d+(o.dip?-7:0),58+Math.sin(t)*12*d-(1-d)*15,r()*3])}a.sort((p,q)=>p[1]-q[1]);
  if(o.pour)E(c,60,64,40,14,'#c9640f');
  for(const[x,y,t]of a){c.save();c.translate(x,y);c.rotate(t);B(c,[[-13,-4],[-5,-8],[7,-7],[14,0],[7,7],[-8,7]],'#c8842c');B(c,[[-11,-4],[-4,-7],[7,-6],[10,-1],[0,1],[-9,1]],'#f4c26a');c.restore();if(o.pour)E(c,x,y-2,11,6,'rgba(226,110,16,.62)',t)}
  if(o.pour){B(c,[[28,52],[44,34],[66,30],[86,44],[96,60],[76,60],[64,70],[50,58],[34,66]],'rgba(224,104,14,.55)');put(c,'pine',44,46,.5,.3,'tang');put(c,'carrot',72,44,.5,.4,'tang');put(c,'wood',58,56,.5,.8,'tang');put(c,'onion',64,37,.5,.2,'tang');E(c,50,38,8,2.2,'rgba(255,244,214,.75)',-.4);E(c,78,50,6,1.7,'rgba(255,244,214,.6)',.3)}
  if(o.dip){bowlB(c,96,64,20,8,20);bowlTop(c,96,64,20,8);E(c,96,65,17.5,6.2,'#d9690f');put(c,'pine',92,63,.32,.3,'tang');put(c,'carrot',101,65,.3,.1,'tang');E(c,91,61,5,1.3,'rgba(255,244,214,.75)')}},
 dan(c){plate(c,60,58,44,22);for(const[x,y,t]of[[42,54,-.3],[74,52,.3],[58,44,0],[52,60,.1],[70,63,-.2]]){c.save();c.translate(x,y);c.rotate(t);c.beginPath();c.arc(0,4,18,Math.PI,T);c.closePath();c.fillStyle='#e8a90c';c.fill();c.beginPath();c.arc(0,1,17,Math.PI,T);c.closePath();c.fillStyle='#ffd93b';c.fill();c.beginPath();c.arc(0,1,11,Math.PI,T);c.closePath();c.fillStyle='#ffe974';c.fill();c.restore()}}
};
// 철가방. 문이 열린 정도 o
function box(c,x,y,w,h,o=1,items=[],dan=0){
 const d=w*.1;S(c,w*.045,C.steelD,k=>{k.moveTo(x+w*.3,y+2);k.lineTo(x+w*.3,y-h*.13);k.lineTo(x+w*.7,y-h*.13);k.lineTo(x+w*.7,y+2)});RR(c,x+w*.34,y-h*.17,w*.32,h*.08,3,'#7a3b22');
 PL(c,[[x,y],[x+d,y-h*.06],[x+w+d,y-h*.06],[x+w,y]],C.steelL);PL(c,[[x+w,y],[x+w+d,y-h*.06],[x+w+d,y+h*.94],[x+w,y+h]],C.steelD);
 const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#dfe8ea');g.addColorStop(.45,'#aebcc0');g.addColorStop(.55,'#d3dde0');g.addColorStop(1,'#8fa0a5');RR(c,x,y,w,h,3,g);
 c.save();c.beginPath();c.rect(x+w*.05,y+h*.07,w*.9,h*.86);c.clip();RR(c,x+w*.05,y+h*.07,w*.9,h*.86,2,'#39474c');RR(c,x+w*.05,y+h*.48,w*.9,h*.035,0,'#93a3a8');
 const n=items.length;items.forEach((k,i)=>{const s=w*.42,px=x+w*(.07+(n===1?.22:i%2*.44)),py=i<2?y+h*.5-s*.8:y+h*.94-s*.8;if(k)c.drawImage(k,px,py,s,s*.833)});
 for(let i=0;i<dan;i++){const px=x+w*(.62+(i%3)*.1),py=y+h*(.9-(i/3|0)*.13);RR(c,px,py-h*.09,w*.12,h*.09,2,'#ffd93b');RR(c,px,py-h*.09,w*.12,h*.03,2,'#fff6c9')}
 if(o<1){const t=y+h*.07-h*.88*o;c.fillStyle='#b8c6ca';c.fillRect(x+w*.05,t,w*.9,h*.86);for(let i=1;i<6;i++){c.fillStyle=i%2?'rgba(255,255,255,.28)':'rgba(50,70,75,.14)';c.fillRect(x+w*.05+i*w*.15,t,w*.05,h*.86)}E(c,x+w*.3,t+h*.55,w*.09,h*.05,'rgba(60,80,86,.25)',.4);RR(c,x+w*.4,t+h*.72,w*.2,h*.05,2,C.steelD)}
 c.restore();E(c,x+w*.02,y+h*.03,1.5,1.5,C.steelD);E(c,x+w*.98,y+h*.97,1.5,1.5,C.steelD)}
// 손님 여섯. 64x64, 기분 0 좋음 1 보통 2 화남
const who=[
 {skin:'#f3c49c',sh:'#dba176',hair:'#2b2422',top:'#f3f5f6',top2:'#2d5c86',k:'office'},
 {skin:'#f8d0ac',sh:'#e2ac84',hair:'#43291f',top:'#2f4a63',top2:'#f1f1ec',k:'girl'},
 {skin:'#d99a6b',sh:'#b87a4d',hair:'#1e1b1a',top:'#e2702a',top2:'#ffd34d',k:'mover'},
 {skin:'#f0c39f',sh:'#d6a27c',hair:'#d9dcda',top:'#8c4a7c',top2:'#f3b9d0',k:'granny'},
 {skin:'#eebc92',sh:'#d0956a',hair:'#1f2426',top:'#39796a',top2:'#dff0e8',k:'gym'},
 {skin:'#fbd6b4',sh:'#e8b48d',hair:'#5a3a22',top:'#f2bd2c',top2:'#c9471f',k:'kid'}];
function face(c,i,m){const p=who[i],r=p.k==='kid'?17:18;
 B(c,[[6,66],[10,50],[24,45],[40,45],[54,50],[58,66]],p.top);if(p.k==='office'){PL(c,[[27,45],[37,45],[32,52]],p.skin);PL(c,[[30,51],[34,51],[36,66],[28,66]],p.top2)}else if(p.k==='mover'){RR(c,14,48,8,20,1,p.top2);RR(c,42,48,8,20,1,p.top2)}else if(p.k==='girl'){PL(c,[[22,45],[42,45],[32,57]],p.top2);PL(c,[[30,51],[34,51],[32,62]],'#b8362a')}else if(p.k==='granny'){for(const[x,y]of[[15,56],[26,60],[40,58],[50,57]])E(c,x,y,3,3,p.top2)}else S(c,3,p.top2,k=>k.arc(32,42,10,.35,Math.PI-.35));
 if(p.k==='girl')B(c,[[11,26],[14,8],[32,4],[50,8],[53,26],[54,48],[42,50],[22,50],[10,48]],p.hair);if(p.k==='granny')for(let a=0;a<9;a++)E(c,32+Math.cos(a/8*Math.PI+Math.PI)*18,24+Math.sin(a/8*Math.PI+Math.PI)*17,8,8,p.hair);
 RR(c,27,38,10,10,3,p.sh);E(c,14.5,29,3.6,4.6,p.sh);E(c,49.5,29,3.6,4.6,p.sh);E(c,32,27,r,r+1.5,p.skin);c.save();c.beginPath();c.ellipse(32,27,r,r+1.5,0,0,T);c.clip();E(c,43,33,r,r+4,'rgba(176,84,40,.13)');if(m===2)E(c,32,18,24,15,'rgba(217,50,31,.38)');c.restore();
 if(p.k==='office'){B(c,[[13,24],[13,10],[28,5],[46,7],[52,16],[51,25],[46,17],[34,15],[20,17]],p.hair)}else if(p.k==='girl'){B(c,[[13,27],[14,11],[32,6],[50,11],[51,27],[44,17],[36,18],[24,16]],p.hair);E(c,49,14,4,3,C.yel,.5)}else if(p.k==='mover'){RR(c,14,9,36,12,[14,14,2,2],'#2c6d8f');RR(c,8,18,32,5,2,'#1f5370');E(c,32,14,4,3,'#fff')}else if(p.k==='granny'){B(c,[[14,24],[17,12],[32,8],[47,12],[50,24],[40,16],[26,16]],p.hair)}else if(p.k==='gym'){B(c,[[13,22],[14,10],[32,4],[50,10],[51,22],[42,14],[22,14]],p.hair);RR(c,13,15,38,5.5,2,'#f3f5f0');RR(c,13,17,38,1.7,0,C.red)}else{B(c,[[14,25],[12,10],[32,5],[52,10],[50,25],[45,18],[38,20],[31,17],[24,20],[18,18]],p.hair)}
 const e='#2a1f1c';if(m===0){for(const x of[24,40])S(c,2.6,e,k=>k.arc(x,29,3.4,Math.PI*1.1,Math.PI*1.9));c.beginPath();c.arc(32,34,6,0,Math.PI);c.closePath();c.fillStyle='#8e2a1e';c.fill();E(c,32,38.4,3.4,1.7,'#f58c7a')}
 else if(m===1){E(c,24,28,2.3,2.8,e);E(c,40,28,2.3,2.8,e);S(c,2.4,e,k=>{k.moveTo(28,37);k.lineTo(36,37)})}
 else{E(c,24,29,2.3,2.4,e);E(c,40,29,2.3,2.4,e);S(c,2.8,e,k=>{k.moveTo(19,22);k.lineTo(28,25.5);k.moveTo(45,22);k.lineTo(36,25.5)});S(c,2.6,e,k=>k.arc(32,41,5,Math.PI*1.15,Math.PI*1.85))}
 E(c,20,34,3,1.8,'rgba(226,96,70,.4)');E(c,44,34,3,1.8,'rgba(226,96,70,.4)');if(p.k==='granny'||p.k==='office')for(const x of[24,40])S(c,1.5,p.k==='office'?'#39444a':'#b98a3e',k=>k.arc(x,29,6,0,T))}
// 재료통. 버튼 하나가 통 하나
function pan(c,w,h,k){const s=Math.min(w,h);RR(c,0,0,w,h,s*.12,'#8b9a9f');RR(c,0,0,w,h*.96,s*.12,'#dbe5e7');RR(c,s*.05,s*.05,w-s*.1,h-s*.12,s*.09,'#aab8bc');RR(c,s*.08,s*.08,w-s*.16,h-s*.18,s*.07,'#5f6f74');c.save();RR(c,s*.08,s*.08,w-s*.16,h-s*.18,s*.07);c.clip();
 const sc=SAUCE[k];if(sc){const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,sc.hi);g.addColorStop(.4,sc.base);g.addColorStop(1,sc.base);c.fillStyle=sc.base;c.fillRect(0,s*.16,w,h);E(c,w*.5,s*.18,w*.6,s*.1,sc.base);E(c,w*.34,s*.32,w*.16,s*.05,'rgba(255,240,215,.38)',-.15);
   if(k==='tang')heap(c,['pine','carrot','wood','onion'],w*.5,h*.5,w*.36,h*.2,9,s/150,3,'tang');else if(k==='chili'){const r=rnd(4);for(let i=0;i<26;i++)E(c,r()*w,s*.2+r()*h*.7,1.6,1,i%3?'#ffb04a':'#7c1506',r()*3)}else for(let i=0;i<3;i++)S(c,s*.03,'#56321f',q=>q.arc(w*.55,h*.46,s*(.1+i*.09),.3+i,4+i));
   c.save();c.translate(w*.7,h*.44);c.rotate(-.5);RR(c,-s*.035,-h*.7,s*.07,h*.7,s*.03,'#e8eff1');E(c,0,0,s*.17,s*.11,'#c8d4d7');E(c,0,-s*.015,s*.13,s*.075,sc.base);c.restore()}
 else{const L=PIECES[k],q=s/(k==='rice'?92:78),r=rnd(7),gx=q*(k==='rice'?17:21),gy=q*(k==='rice'?11:14);c.fillStyle={veg:'#8fae62',pork:'#7c4630',rice:'#e6d6ac',egg:'#d99515',sea:'#8f6a63'}[k];c.fillRect(0,0,w,h);
   for(let y=0,j=0;y<h+gy;y+=gy,j++)for(let x=(j%2)*gx*.5-gx*.2;x<w+gx;x+=gx)put(c,L[r()*L.length|0],x+(r()-.5)*gx*.4,y+(r()-.5)*gy*.4+Math.abs(x/w-.5)*gy,q,r()*6)}
 const g=c.createLinearGradient(0,0,0,h*.3);g.addColorStop(0,'rgba(12,18,20,.5)');g.addColorStop(1,'rgba(12,18,20,0)');c.fillStyle=g;c.fillRect(0,0,w,h*.3);c.restore()}
function url(w,h,fn,q=2){const k=mk(w*q,h*q),c=k.getContext('2d');c.scale(q,q);fn(c);return k}
const ds=new Map();
function dish(k,style){const id=k+(style||'');let v=ds.get(id);if(!v){v=url(120,100,c=>dishes[k](c,{pour:style==='pour',dip:style==='dip'}));ds.set(id,v)}return v}
const src=new Map();const png=(id,fn)=>{if(!src.has(id))src.set(id,fn().toDataURL());return src.get(id)};
return{E,RR,B,PL,S,C,bit,PIECES,SAUCE,dish,dishes,box,face,pan,mk,url,meander,plate,put,heap,
 dishURL:(k,s)=>png('d'+k+(s||''),()=>dish(k,s)),faceURL:(i,m)=>png('f'+i+m,()=>url(64,64,c=>face(c,i,m)))}})();
