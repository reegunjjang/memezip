'use strict';
const INK='#2b1a12', CREAM='#fff4da', WINE='#8d1f3a', WINE2='#6b132a', GOLD='#ffc83d', TEAL='#2d8a76';
const PEOPLE={
  master:{skin:'#f6cda4',hair:'#5a3324',style:'perm',cloth:'#2d8a76',visor:1,apron:WINE,age:1},
  student:{skin:'#f8d3ad',hair:'#3a241c',style:'crop',cloth:'#4a86c5',strap:'#f3a93b'},
  dad:{skin:'#efbf93',hair:'#2f211d',style:'part',cloth:'#f3b04a',glasses:1,baby:1},
  daughter:{skin:'#fad6b4',hair:'#5b3021',style:'long',cloth:'#e8705a',pin:1},
  husband:{skin:'#e9b487',hair:'#33261f',style:'part',cloth:'#5c6a87',tie:'#d8432f',age:1},
  mom:{skin:'#f8cfa8',hair:'#6b3a24',style:'pony',cloth:'#7fb069'},
  girl:{skin:'#fbd8b8',hair:'#2c1d1a',style:'bob',cloth:'#fff4da',ribbon:'#d8432f'},
  groom:{skin:'#f0c193',hair:'#33221b',style:'crop',cloth:'#39465e',tie:'#f3a9b8',glasses:1,sweat:1},
  granny:{skin:'#eec39c',hair:'#cfc8c0',style:'bun',cloth:'#c1547a',age:2,flowers:1},
  florist:{skin:'#f6cda4',hair:'#8a4b2a',style:'bun',cloth:'#4f9a63',petal:1},
  chief:{skin:'#e5ae80',hair:'#5a5048',style:'bald',cloth:'#a9743d',tie:'#2d8a76',mus:1,age:1}
};
const ink=(c,w=3)=>{c.strokeStyle=INK;c.lineWidth=w;c.lineJoin=c.lineCap='round'};
const blob=(c,x,y,rx,ry,f,w=3,rot=0)=>{c.beginPath();c.ellipse(x,y,rx,ry||rx,rot,0,TAU);if(f){c.fillStyle=f;c.fill()}if(w){ink(c,w);c.stroke()}};
const rr=(c,x,y,w,h,r,f,lw=3)=>{c.beginPath();c.roundRect(x,y,w,h,r);if(f){c.fillStyle=f;c.fill()}if(lw){ink(c,lw);c.stroke()}};
const line=(c,w,...p)=>{ink(c,w);c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke()};

/* 얼굴: 중심 (0,0), 머리 반지름 약 30. mood: calm happy sad */
function person(c,id,mood='calm',blink=0){
  const p=PEOPLE[id];c.save();
  // 뒷머리
  if(p.style==='long'){rr(c,-37,-24,74,72,30,p.hair)}
  if(p.style==='bob'){rr(c,-37,-30,74,55,26,p.hair)}
  if(p.style==='pony'){blob(c,33,2,11,22,p.hair,3,-.35)}
  if(p.style==='bun'){blob(c,0,-41,14,12,p.hair);if(p.petal){for(let i=0;i<5;i++)blob(c,18+6*Math.cos(i*TAU/5),-35+6*Math.sin(i*TAU/5),5,5,'#ff9fb2',2);blob(c,18,-35,3.5,3.5,GOLD,2)}else line(c,3,[-20,-46],[21,-37])}
  if(p.style==='perm')for(const[x,y]of[[-32,-8],[32,-8],[-29,7],[29,7]])blob(c,x,y,12,12,p.hair);
  // 몸
  c.beginPath();c.moveTo(-46,74);c.quadraticCurveTo(-45,37,-15,33);c.lineTo(15,33);c.quadraticCurveTo(45,37,46,74);c.closePath();c.fillStyle=p.cloth;c.fill();ink(c);c.stroke();
  if(p.flowers)for(const[x,y]of[[-27,51],[24,48],[-7,64],[34,66]]){blob(c,x,y,4.5,4.5,'#ffe3ea',0);blob(c,x,y,1.8,1.8,GOLD,0)}
  c.beginPath();c.moveTo(-12,32);c.lineTo(0,46);c.lineTo(12,32);c.fillStyle=p.tie?'#fffaf0':p.skin;c.fill();ink(c,2.5);c.stroke();
  if(p.tie){c.beginPath();c.moveTo(-5,41);c.lineTo(5,41);c.lineTo(7,64);c.lineTo(0,71);c.lineTo(-7,64);c.closePath();c.fillStyle=p.tie;c.fill();ink(c,2.5);c.stroke()}
  if(p.strap){c.strokeStyle=INK;c.lineWidth=11;c.beginPath();c.moveTo(-25,37);c.lineTo(-23,74);c.moveTo(25,37);c.lineTo(23,74);c.stroke();c.strokeStyle=p.strap;c.lineWidth=6;c.stroke()}
  if(p.ribbon){for(const s of[-1,1]){c.beginPath();c.moveTo(0,46);c.lineTo(s*14,39);c.lineTo(s*14,54);c.closePath();c.fillStyle=p.ribbon;c.fill();ink(c,2.5);c.stroke()}blob(c,0,46,3.5,3.5,p.ribbon,2.5)}
  if(p.apron){c.beginPath();c.moveTo(-23,74);c.lineTo(-19,45);c.quadraticCurveTo(0,56,19,45);c.lineTo(23,74);c.closePath();c.fillStyle=p.apron;c.fill();ink(c);c.stroke()}
  // 귀와 얼굴
  blob(c,-31,2,7,8,p.skin);blob(c,31,2,7,8,p.skin);
  c.beginPath();c.moveTo(-31,-6);c.bezierCurveTo(-31,-42,31,-42,31,-6);c.bezierCurveTo(33,22,18,34,0,34);c.bezierCurveTo(-18,34,-33,22,-31,-6);c.fillStyle=p.skin;c.fill();ink(c);c.stroke();
  // 앞머리
  c.beginPath();
  if(p.style==='bald'){c.moveTo(-32,-2);c.quadraticCurveTo(-38,-18,-26,-24);c.quadraticCurveTo(-27,-12,-32,-2);c.moveTo(32,-2);c.quadraticCurveTo(38,-18,26,-24);c.quadraticCurveTo(27,-12,32,-2)}
  else if(p.style==='crop'){c.moveTo(-33,-3);c.bezierCurveTo(-38,-46,38,-46,33,-3);c.quadraticCurveTo(28,-14,24,-17);c.lineTo(17,-13);c.lineTo(9,-19);c.lineTo(1,-13);c.lineTo(-8,-19);c.lineTo(-16,-13);c.lineTo(-24,-17);c.quadraticCurveTo(-29,-12,-33,-3)}
  else if(p.style==='part'){c.moveTo(-33,0);c.bezierCurveTo(-40,-44,36,-50,33,0);c.quadraticCurveTo(30,-16,20,-20);c.quadraticCurveTo(-6,-14,-15,-24);c.quadraticCurveTo(-28,-18,-33,0)}
  else if(p.style==='bob'||p.style==='long'){c.moveTo(-34,8);c.bezierCurveTo(-42,-48,42,-48,34,8);c.quadraticCurveTo(29,-6,26,-13);c.quadraticCurveTo(0,-9,-26,-13);c.quadraticCurveTo(-29,-6,-34,8)}
  else{c.moveTo(-33,0);c.bezierCurveTo(-40,-46,40,-46,33,0);c.quadraticCurveTo(24,-20,0,-22);c.quadraticCurveTo(-24,-20,-33,0)}
  c.closePath();c.fillStyle=p.hair;c.fill();ink(c);c.stroke();
  if(p.style==='bald'){c.strokeStyle='#fff8';c.lineWidth=4;c.beginPath();c.arc(-6,-13,16,-2.3,-1.3);c.stroke()}
  if(p.style==='perm')for(const[x,y]of[[-25,-22],[-13,-32],[2,-35],[16,-31],[26,-21]]){blob(c,x,y,10,9,p.hair);c.strokeStyle='#8b5640';c.lineWidth=2;c.beginPath();c.arc(x,y,4.5,3.4,5.6);c.stroke()}
  if(p.pin){rr(c,14,-23,13,6,3,GOLD,2.2)}
  // 표정
  const bx=c;ink(c,3);
  const e=13,y=2,brow=mood==='sad'?4:mood==='happy'?-2:0;
  line(c,2.8,[-19,-9-brow*.4],[-8,-10-brow]);line(c,2.8,[19,-9-brow*.4],[8,-10-brow]);
  if(mood==='happy'){ink(c,3);for(const s of[-1,1]){c.beginPath();c.arc(s*e,y+3,5,Math.PI*1.08,Math.PI*1.92);c.stroke()}}
  else if(blink){line(c,3,[-17,y+1],[-9,y+1]);line(c,3,[9,y+1],[17,y+1])}
  else for(const s of[-1,1]){blob(c,s*e,y,3.6,4.6,INK,0);blob(c,s*e+1.2,y-1.6,1.4,1.4,'#fff',0)}
  c.globalAlpha=.55;blob(c,-20,12,5.5,3.8,'#f47c6a',0);blob(c,20,12,5.5,3.8,'#f47c6a',0);c.globalAlpha=1;
  if(p.age){ink(c,1.6);c.globalAlpha=.45;c.beginPath();c.moveTo(-10,10);c.quadraticCurveTo(-14,15,-12,20);c.moveTo(10,10);c.quadraticCurveTo(14,15,12,20);if(p.age>1){c.moveTo(-9,-17);c.quadraticCurveTo(0,-20,9,-17)}c.stroke();c.globalAlpha=1}
  line(c,2.2,[-1.5,9],[1.5,10]);
  if(p.mus){c.beginPath();c.moveTo(0,13);c.quadraticCurveTo(13,10,15,19);c.quadraticCurveTo(6,20,0,16);c.quadraticCurveTo(-6,20,-15,19);c.quadraticCurveTo(-13,10,0,13);c.fillStyle=p.hair;c.fill();ink(c,2.2);c.stroke()}
  ink(c,2.8);c.beginPath();const my=p.mus?23:18;
  if(mood==='happy'){c.moveTo(-9,my);c.quadraticCurveTo(0,my+15,9,my);c.closePath();c.fillStyle='#b5322f';c.fill();c.stroke()}
  else if(mood==='sad'){c.moveTo(-6,my+5);c.quadraticCurveTo(-3,my,0,my+4);c.quadraticCurveTo(3,my+7,6,my+3);c.stroke()}
  else{c.moveTo(-6,my);c.quadraticCurveTo(0,my+5,6,my);c.stroke()}
  if(p.glasses){ink(c,2.6);for(const s of[-1,1]){c.beginPath();c.arc(s*e,y,9,0,TAU);c.fillStyle='#ffffff38';c.fill();c.stroke()}line(c,2.6,[-4,y],[4,y])}
  if(p.sweat||mood==='sad'){c.beginPath();c.moveTo(27,-24);c.quadraticCurveTo(35,-12,27,-11);c.quadraticCurveTo(20,-12,27,-24);c.fillStyle='#8fd6ea';c.fill();ink(c,2.2);c.stroke()}
  if(p.visor){c.beginPath();c.roundRect(-36,-23,72,9,4);c.fillStyle='#3b4a52';c.fill();ink(c);c.stroke();for(const s of[-1,1]){blob(c,s*13,-19,11,9.5,'#cdeef0');c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.arc(s*13,-19,6.5,3.4,4.5);c.stroke()}}
  if(p.baby){c.save();c.translate(24,57);blob(c,0,15,17,16,'#8fc9e0');blob(c,0,0,13.5,13,'#fbd9ba');ink(c,2.4);c.beginPath();c.moveTo(0,-13);c.quadraticCurveTo(6,-20,1,-21);c.stroke();blob(c,-5,0,1.8,2.2,INK,0);blob(c,5,0,1.8,2.2,INK,0);if(mood==='sad'){blob(c,0,6,3.5,3,'#b5322f',2)}else{ink(c,2);c.beginPath();c.arc(0,4,3,.2,2.9);c.stroke()}c.restore()}
  c.restore();
}

/* ─── 모양: 각도마다 중심에서 테두리까지의 비율 ─── */
const SHAPES={circle:()=>1};
(function(){
  const sample=(fn,cy)=>{const T=new Float32Array(361),pts=[];for(let i=0;i<=1440;i++){const[x,y]=fn(i/1440*TAU);pts.push([Math.atan2(y-cy,x),Math.hypot(x,y-cy)])}
    pts.sort((a,b)=>a[0]-b[0]);let j=0;for(let i=0;i<=360;i++){const a=-Math.PI+i/360*TAU;while(j<pts.length-1&&pts[j][0]<a)j++;T[i]=pts[j][1]}
    return a=>{a=((a+Math.PI)%TAU+TAU)%TAU/TAU*360;const k=Math.floor(a),f=a-k;return lerp(T[k],T[Math.min(360,k+1)],f)}};
  SHAPES.heart=sample(t=>{const s=Math.sin(t);return[16*s*s*s*.0625*1.02,-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*.0625*1.02]},-.02);
  SHAPES.drop=sample(t=>[Math.sin(t)*(Math.sin(t/2)**1.45)*.93,-Math.cos(t)*1.12],.16);
  SHAPES.flower=a=>.96+.11*Math.cos(5*(a+Math.PI/2));
})();
const SEG=12, BASE=100;
const segA=i=>-Math.PI/2+i/SEG*TAU;
/* 늘어난 정도를 부드럽게 잇는다 */
function stretch(s,a){const u=(((a+Math.PI/2)/TAU*SEG)%SEG+SEG)%SEG,i=Math.floor(u),f=u-i,t=f*f*(3-2*f);return lerp(s[i%SEG],s[(i+1)%SEG],t)}
const gemPos=(o,q)=>{if(o.kind==='pendant')return[q.x,q.y,0];const a=q.a*Math.PI/180-Math.PI/2;return[(BASE+q.lift)*Math.cos(a),(BASE+q.lift)*Math.sin(a),a+Math.PI/2]};
const thick=o=>o.kind==='pendant'?15:o.kind==='dol'?23:o.kind==='band'?25:o.kind==='crown'?21:17;

/* ─── 보석 ─── */
const hsl=(h,s,l,a=1)=>`hsl(${h} ${s}% ${clamp(l,0,100)}% / ${a})`;
function cutPath(cut,n=16){const P=[];
  if(cut==='emerald')return[[-.62,-1],[.62,-1],[.9,-.72],[.9,.72],[.62,1],[-.62,1],[-.9,.72],[-.9,-.72]];
  for(let i=0;i<n;i++){const t=i/n*TAU+Math.PI/n;let x=Math.cos(t),y=Math.sin(t);
    if(cut==='oval')x*=1,y*=.78;
    if(cut==='marquise'){y=Math.sin(t)*.6;x=Math.sign(Math.cos(t))*Math.abs(Math.cos(t))**.8*1.12}
    if(cut==='pear'){const u=t+Math.PI/2;x=Math.sin(u)*Math.pow(Math.sin(((u%TAU+TAU)%TAU)/2),1.3)*.95;y=-Math.cos(u)*1.08+.08}
    if(cut==='heart'){const u=t+Math.PI/2,s=Math.sin(u);x=s*s*s*1.05;y=-(13*Math.cos(u)-5*Math.cos(2*u)-2*Math.cos(3*u)-Math.cos(4*u))/15.5}
    P.push([x,y])}
  return P;
}
function gem(c,cut,color,r,shine=1,phase=0){
  const k=COLORS[color],P=cutPath(cut,cut==='pear'||cut==='heart'?22:16),n=P.length,w=Math.max(1.4,Math.min(3.2,r*.1));
  const poly=(s,f)=>{c.beginPath();P.forEach(([x,y],i)=>i?c.lineTo(x*r*s,y*r*s):c.moveTo(x*r*s,y*r*s));c.closePath();if(f){c.fillStyle=f;c.fill()}};
  poly(1,hsl(k.h,k.s*lerp(.45,1,shine),k.l*lerp(.8,1,shine)));
  for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],m=Math.atan2(a[1]+b[1],a[0]+b[0]);
    const L=(Math.cos(m+2.2)*.5+(i%2?.3:-.22)+Math.sin(phase+i*1.7)*.12)*26*shine;
    c.beginPath();c.moveTo(a[0]*r,a[1]*r);c.lineTo(b[0]*r,b[1]*r);c.lineTo(b[0]*r*.56,b[1]*r*.56);c.lineTo(a[0]*r*.56,a[1]*r*.56);c.closePath();c.fillStyle=hsl(k.h,k.s,k.l+L,.9);c.fill()}
  const g=c.createLinearGradient(-r*.5,-r*.6,r*.5,r*.6);g.addColorStop(0,hsl(k.h,k.s,k.l+30*shine));g.addColorStop(.48,hsl(k.h,k.s,k.l+7));g.addColorStop(.52,hsl(k.h,k.s,k.l-6));g.addColorStop(1,hsl(k.h,k.s,k.l+14*shine));poly(.56,g);
  c.lineJoin='round';c.strokeStyle=hsl(k.h,k.s,k.l+34,.55);c.lineWidth=Math.max(.6,r*.03);c.stroke();
  if(shine>.5&&r>9){c.fillStyle='#fffffff0';c.beginPath();c.ellipse(-r*.3,-r*.34,r*.17,r*.09,-.7,0,TAU);c.fill()}
  poly(1);ink(c,w);c.stroke();
}
function star4(c,x,y,r,f='#fff',rot=0){c.save();c.translate(x,y);c.rotate(rot);c.beginPath();for(let i=0;i<8;i++){const a=i/8*TAU,q=i%2?r*.2:r;c[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q)}c.closePath();c.fillStyle=f;c.fill();c.restore()}

/* ─── 완성품 한 점. st: s 늘어남, set 보석이 자리에, prong 발 굽힘, shine 광택, dirt 때 ─── */
const CELLS=40, cellA=i=>-Math.PI/2+i/CELLS*TAU, ONE=Array(SEG).fill(1);
const DONE={s:ONE,shine:Array(CELLS).fill(1),full:1};
function bandPath(c,o,s,out,from=0,to=TAU,n=120){const T=SHAPES[o.shape];for(let i=0;i<=n;i++){const a=-Math.PI/2+from+(to-from)*i/n,r=BASE*T(a)*stretch(s,a)+out;c[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))}}
function band(c,o,st,t=0){
  const M=METALS[o.metal],h=thick(o)/2,s=st.s;
  const ring=()=>{c.beginPath();bandPath(c,o,s,h);c.closePath();const T=SHAPES[o.shape];for(let i=120;i>=0;i--){const a=-Math.PI/2+TAU*i/120,r=BASE*T(a)*stretch(s,a)-h;c[i<120?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))}c.closePath()};
  c.save();ring();c.fillStyle=M.dull;c.fill();c.clip();
  // 손질 전의 거친 결
  c.globalAlpha=.32;c.lineWidth=1.3;c.strokeStyle=M.c[2];for(let i=0;i<72;i++){const a=i*2.399,r=BASE*(.72+((i*37)%50)/100),d=.05+(i%4)*.03;c.beginPath();c.arc(0,0,r,a,a+d);c.stroke()}c.globalAlpha=1;
  if(st.shine){
    let g;const m=M.c;
    if(c.createConicGradient){g=c.createConicGradient(-.6+Math.sin(t*.7)*.12,0,0);[[0,1],[.07,0],[.14,1],[.27,2],[.36,1],[.45,0],[.52,0],[.6,1],[.74,2],[.83,1],[.9,0],[1,1]].forEach(([p,i])=>g.addColorStop(p,m[i]))}
    else{g=c.createLinearGradient(-100,-100,100,100);[0,1,2,1,0].forEach((i,j)=>g.addColorStop(j/4,m[i]))}
    c.fillStyle=g;
    if(st.full)c.fillRect(-180,-180,360,360);
    else for(let i=0;i<CELLS;i++){const v=st.shine[i];if(v<=.01)continue;const a=cellA(i),d=TAU/CELLS*.53;c.globalAlpha=v;c.beginPath();c.moveTo(0,0);c.arc(0,0,175,a-d,a+d);c.closePath();c.fill()}
    c.globalAlpha=1;
  }
  if(st.heat)for(let i=0;i<CELLS;i++){const v=st.heat[i];if(v<.3)continue;const a=cellA(i),d=TAU/CELLS*.53;c.globalAlpha=(v-.3)*1.1;c.fillStyle='#ff4a1c';c.beginPath();c.moveTo(0,0);c.arc(0,0,175,a-d,a+d);c.closePath();c.fill()}
  c.globalAlpha=1;
  if(o.kind==='band'){ink(c,2.4);c.beginPath();bandPath(c,o,s,0);c.stroke()}
  if(o.kind==='dol'||o.kind==='crown'){c.strokeStyle=M.c[2];c.lineWidth=2;for(const q of[-h+4.5,h-4.5]){c.beginPath();bandPath(c,o,s,q);c.stroke()}}
  c.restore();
  ink(c,3.4);c.beginPath();bandPath(c,o,s,h);c.closePath();c.stroke();c.beginPath();bandPath(c,o,s,-h);c.closePath();c.stroke();
  c.strokeStyle='#fff';c.lineCap='round';c.lineWidth=2.4;c.globalAlpha=st.full?.85:.35;c.beginPath();bandPath(c,o,s,h-5,3.6,4.35,14);c.stroke();c.beginPath();bandPath(c,o,s,h-5,4.45,4.55,4);c.stroke();c.globalAlpha=1;
}
function mount(c,o,st,t=0){
  const M=METALS[o.metal],dull=st.full?0:st.shine?st.shine.reduce((a,b)=>a+b)/CELLS:0,fill=dull>.6||st.full?M.c[1]:M.dull;
  if(o.kind==='pendant'){ // 줄과 고리, 속살
    const top=-BASE*SHAPES[o.shape](-Math.PI/2)*stretch(st.s,-Math.PI/2);
    c.save();c.translate(0,top-12);
    if(!st.nochain){for(const s of[-1,1])for(const[w,k]of[[7,INK],[3,fill]]){c.strokeStyle=k;c.lineWidth=w;c.setLineDash(w>5?[]:[6,4]);c.beginPath();c.moveTo(0,-8);c.quadraticCurveTo(s*44,-34,s*66,-88);c.stroke()}c.setLineDash([])}
    c.beginPath();c.ellipse(0,-4,9,15,0,0,TAU);c.fillStyle=fill;c.fill();ink(c);c.stroke();blob(c,0,-4,3.5,8,'#00000050',2);c.restore();
    for(const q of o.gems){const a=Math.atan2(q.y,q.x),T=SHAPES[o.shape];const spokes=q.x||q.y>25?[a]:o.gems.length>5?[]:[.3,Math.PI-.3,Math.PI/2,-Math.PI/2];
      for(const b of spokes){const R=BASE*T(b)-3;for(const[w,k]of[[9,INK],[4.5,fill]]){c.strokeStyle=k;c.lineWidth=w;c.lineCap='butt';c.beginPath();c.moveTo(q.x,q.y);c.lineTo(R*Math.cos(b),R*Math.sin(b));c.stroke()}}
      if(o.gems.length>5&&q.x+q.y)for(const[w,k]of[[9,INK],[4.5,fill]]){c.strokeStyle=k;c.lineWidth=w;c.beginPath();c.moveTo(0,0);c.lineTo(q.x,q.y);c.stroke()}}
  }
  const seat=st.seat;
  o.gems.forEach((q,i)=>{const[x,y,r]=gemPos(o,q);c.save();c.translate(x,y);c.rotate(r);
    if(o.kind!=='pendant'&&q.lift>12){c.beginPath();c.moveTo(-q.r*.8,0);c.lineTo(-q.r*.38,q.lift-4);c.lineTo(q.r*.38,q.lift-4);c.lineTo(q.r*.8,0);c.closePath();c.fillStyle=fill;c.fill();ink(c);c.stroke();line(c,2.2,[0,0],[0,q.lift-5])}
    if(o.kind==='dol'&&!i){for(let k=0;k<10;k++){const a=k/10*TAU;blob(c,Math.cos(a)*q.r*1.24,Math.sin(a)*q.r*1.24,q.r*.3,q.r*.3,fill,2.6)}blob(c,0,0,q.r*1.26,q.r*1.26,fill,0)}
    if(o.kind==='crown'&&!i){for(const s of[-1,1]){c.beginPath();c.moveTo(s*q.r*.7,q.r*.7);c.quadraticCurveTo(s*q.r*1.75,q.r*.6,s*q.r*1.6,-q.r*.5);c.quadraticCurveTo(s*q.r*1.2,q.r*.05,s*q.r*.9,-q.r*.1);c.closePath();c.fillStyle=fill;c.fill();ink(c);c.stroke();blob(c,s*q.r*1.62,-q.r*.62,4.5,4.5,fill,2.6)}}
    // 난발 자리
    c.beginPath();cutPath(q.cut).forEach(([a,b],k)=>c[k?'lineTo':'moveTo'](a*q.r*1.13,b*q.r*1.13));c.closePath();c.fillStyle=fill;c.fill();ink(c,2.6);c.stroke();
    c.beginPath();cutPath(q.cut).forEach(([a,b],k)=>c[k?'lineTo':'moveTo'](a*q.r*.86,b*q.r*.86));c.closePath();c.fillStyle='#3b2119';c.fill();
    const set=!seat||seat[i],pr=st.prongs?.[i];
    if(set){let dx=0,dy=0;if(pr)for(const p of pr)if(p.done){dx-=Math.cos(p.a)*q.r*.07;dy-=Math.sin(p.a)*q.r*.07}c.save();c.translate(dx,dy);gem(c,q.cut,q.color,q.r,st.dirt?.7:1,t*1.5+i);c.restore()}
    // 발
    const list=pr||prongAngles(q).map(a=>({a,b:.8,done:1}));
    for(const p of list){const b=clamp(p.b,0,1.1),e=edge(q,p.a),R=q.r*e,w=clamp(q.r*.24,4.6,8),x0=Math.cos(p.a)*(R*1.13),y0=Math.sin(p.a)*(R*1.13),R1=lerp(R+q.r*.42+4,R-q.r*.2-1,b),x1=Math.cos(p.a)*R1,y1=Math.sin(p.a)*R1;
      c.lineCap='round';c.strokeStyle=INK;c.lineWidth=w+4;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
      c.strokeStyle=p.sel?'#ffffff':p.bad?'#e5553c':fill;c.lineWidth=w;c.stroke();blob(c,x1,y1,w*.34,w*.34,M.c[0],0)}
    c.restore();
  });
}
const prongAngles=q=>q.cut==='heart'?[-.55,Math.PI/2,Math.PI+.55]:q.n===2?[Math.PI/2,-Math.PI/2].map(a=>a+(q.cut==='marquise'?Math.PI/2:0)):q.n===3?[-Math.PI/2,.55,Math.PI-.55]:q.n===6?[0,1,2,3,4,5].map(i=>i*TAU/6+(q.cut==='oval'?0:Math.PI/6)):[1,3,5,7].map(i=>i*Math.PI/4);
function edge(q,a){let best=1,bd=9;for(const[x,y]of cutPath(q.cut,32)){let d=Math.abs(((Math.atan2(y,x)-a+Math.PI)%TAU+TAU)%TAU-Math.PI);if(d<bd){bd=d;best=Math.hypot(x,y)}}return best}
function piece(c,o,st,t=0){
  if(o.kind==='pendant'){mount(c,o,{...st,gemless:1},t);band(c,o,st,t)}else{band(c,o,st,t);mount(c,o,st,t)}
  if(st.dirt)for(const d of st.dirt){if(d.v<=0)continue;c.save();c.translate(d.x,d.y);c.rotate(d.r);c.globalAlpha=clamp(d.v*1.3);c.beginPath();for(let i=0;i<9;i++){const a=i/9*TAU,r=d.s*(.7+.45*((i*7+d.k)%5)/5)*lerp(.55,1,d.v);c[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r*.8)}c.closePath();c.fillStyle='#5d4a24';c.fill();ink(c,2);c.stroke();blob(c,-d.s*.2,-d.s*.2,d.s*.18,d.s*.12,'#a08a4c',0);c.restore()}
}
/* 반지는 위로, 펜던트는 줄 때문에 위로 길다 */
const pieceBox=o=>o.kind==='pendant'?{cy:-22,h:285,w:225}:{cy:-Math.max(...o.gems.map(q=>q.lift+q.r))/2,h:222+Math.max(...o.gems.map(q=>q.lift+q.r)),w:228};
function pieceIn(c,o,x,y,size,st=DONE,t=0){const b=o.kind==='pendant'?{cy:-52,h:322,w:225}:pieceBox(o),k=size/Math.max(b.h,b.w);c.save();c.translate(x,y);c.scale(k,k);c.translate(0,-b.cy);piece(c,o,st,t);c.restore()}

/* ─── 배경 ─── */
function rand(seed){return()=>{seed=seed*16807%2147483647;return seed/2147483647}}
function wood(c,x,y,w,h,base='#b9763f',dark='#8c5228',ph=92){
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle=base;c.fillRect(x,y,w,h);const R=rand(77);
  for(let j=0,yy=y;yy<y+h;j++,yy+=ph){c.fillStyle=['#c38149','#b8743d','#bd7b43'][j%3];c.fillRect(x,yy,w,ph);
    c.strokeStyle=dark;c.globalAlpha=.3;c.lineWidth=2;for(let i=0;i<5;i++){const q=yy+10+i*17+R()*6;c.beginPath();c.moveTo(x,q);for(let u=0;u<=w+60;u+=60)c.lineTo(x+u,q+Math.sin(u*.006+j*2+i)*5);c.stroke()}
    const kx=x+R()*w;c.lineWidth=2.5;for(const r of[6,13,21]){c.beginPath();c.ellipse(kx,yy+ph*.5,r*2.2,r,0,0,TAU);c.stroke()}
    c.globalAlpha=1;ink(c,3);c.beginPath();c.moveTo(x,yy);c.lineTo(x+w,yy);c.stroke();const sx=x+((j*433+190)%w);c.beginPath();c.moveTo(sx,yy);c.lineTo(sx,yy+ph);c.stroke()}
  c.restore();
}
function velvet(c,x,y,w,h,r=26,f=WINE,st='#e9a2ae'){
  c.fillStyle='#00000038';c.beginPath();c.roundRect(x+3,y+9,w,h,r);c.fill();rr(c,x,y,w,h,r,f,4);
  c.save();c.beginPath();c.roundRect(x,y,w,h,r);c.clip();const g=c.createRadialGradient(x+w*.5,y+h*.38,10,x+w*.5,y+h*.45,Math.max(w,h)*.62);g.addColorStop(0,'#ffffff2e');g.addColorStop(1,'#00000030');c.fillStyle=g;c.fillRect(x,y,w,h);c.restore();
  c.setLineDash([9,8]);c.strokeStyle=st;c.lineWidth=2.4;c.lineCap='round';c.beginPath();c.roundRect(x+11,y+11,w-22,h-22,Math.max(4,r-9));c.stroke();c.setLineDash([]);
}
function hammer(c,k=1){c.save();c.scale(k,k);rr(c,-7,8,14,104,6,'#d9964f');c.fillStyle='#a9672c';c.fillRect(1.5,14,3,90);rr(c,-9,78,18,30,6,WINE);
  c.beginPath();c.moveTo(-30,-11);c.lineTo(17,-14);c.quadraticCurveTo(34,-7,36,2);c.quadraticCurveTo(30,4,18,13);c.lineTo(-30,10);c.closePath();c.fillStyle='#b9c4c6';c.fill();ink(c,3.4);c.stroke();rr(c,-39,-15,13,29,4,'#dfe7e7',3.4);c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.moveTo(-20,-6);c.lineTo(12,-8);c.stroke();c.restore()}
function pliers(c,k=1,open=.3){c.save();c.scale(k,k);for(const s of[-1,1]){c.save();c.rotate(s*open*.32);
  c.beginPath();c.moveTo(s*2,0);c.quadraticCurveTo(s*30,36,s*17,104);c.strokeStyle=INK;c.lineWidth=17;c.stroke();c.strokeStyle=s<0?'#e5553c':'#e5553c';c.lineWidth=10.5;c.stroke();
  c.beginPath();c.moveTo(-s*9,4);c.lineTo(-s*13,-15);c.lineTo(-s*1.5,-52);c.lineTo(s*2,-52);c.lineTo(s*2,4);c.closePath();c.fillStyle='#aab7ba';c.fill();ink(c);c.stroke();c.restore()}blob(c,0,-3,6,6,'#dfe7e7');c.restore()}
function loupe(c,k=1){c.save();c.scale(k,k);rr(c,-6,26,12,56,5,'#4b3a33');blob(c,0,0,30,30,'#cfeeee',7);c.strokeStyle=GOLD;c.lineWidth=5;c.beginPath();c.arc(0,0,29,0,TAU);c.stroke();ink(c,2.5);c.beginPath();c.arc(0,0,25,0,TAU);c.stroke();c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.arc(0,0,17,3.4,4.5);c.stroke();c.restore()}
function buff(c,r,spin){c.save();c.rotate(spin);c.beginPath();for(let i=0;i<=36;i++){const a=i/36*TAU,q=r*(i%2?1:.92);c[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q)}c.closePath();c.fillStyle='#fff0cf';c.fill();ink(c);c.stroke();c.strokeStyle='#d9b887';c.lineWidth=2;for(let i=0;i<12;i++){const a=i/12*TAU;c.beginPath();c.moveTo(Math.cos(a)*r*.36,Math.sin(a)*r*.36);c.quadraticCurveTo(Math.cos(a+.25)*r*.6,Math.sin(a+.25)*r*.6,Math.cos(a+.3)*r*.84,Math.sin(a+.3)*r*.84);c.stroke()}blob(c,0,0,r*.26,r*.26,'#e5553c',2.6);blob(c,0,0,r*.09,r*.09,'#dfe7e7',2);c.restore()}
function dish(c,cols){blob(c,2,6,46,42,'#0003',0);blob(c,0,0,46,42,'#e8f2ee',3.4);blob(c,0,0,35,31,'#c5dcd6',2.4);cols.forEach(([x,y,k,r,cut])=>{c.save();c.translate(x,y);c.rotate(x);gem(c,cut||'round',k,r||9);c.restore()})}
function sizer(c){ // 호수 막대
  rr(c,-12,-118,24,236,8,'#d9964f');for(let i=0;i<11;i++){line(c,2.4,[-12,-100+i*20],[i%5?-3:4,-100+i*20])}rr(c,-15,104,30,22,7,TEAL)}
function shelfTray(c,x,y,w,h){rr(c,x,y,w,h,8,WINE)}
