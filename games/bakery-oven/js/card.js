// 1080x1350 결과 영수증과 제빵 명장 인증서
const Card=(()=>{
const W=1080,H=1350,{RR,E,S,F,bread}=Art,INK='#14265c',BLUE='#1f3f94',RED='#d63f27',MUTE='#54618c';
const txt=c=>(s,x,y,z,f,o={})=>{const set=v=>c.font=`${o.sign?400:800} ${v}px ${o.sign?'BakeSign':'BakeUI'},sans-serif`;set(z);c.textAlign=o.a||'center';c.textBaseline='alphabetic';c.fillStyle=f;let w=c.measureText(s).width;if(o.max&&w>o.max){set(z*o.max/w);w=o.max}c.fillText(s,x,y);return w};
const day=()=>{const n=new Date();return`${n.getFullYear()}년 ${n.getMonth()+1}월 ${n.getDate()}일`};
const star=(c,x,y,r,on)=>{c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.46:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.closePath();c.lineJoin='round';c.lineWidth=r*.22;c.strokeStyle=c.fillStyle=on?'#ffc531':'#d5dcec';c.stroke();c.fill()};
// 빵 봉투에 찍힌 밀 이삭 무늬
function wheat(c,x,y,s,r,col){c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);S(c,3,col,k=>{k.moveTo(0,40);k.lineTo(0,-22)});for(let i=0;i<4;i++)for(const v of[-1,1])E(c,v*8,-14+i*12,5,9,col,v*.6);E(c,0,-32,5,10,col);c.restore()}
function pattern(c,bg,col){c.fillStyle=bg;c.fillRect(0,0,W,H);for(let y=0;y<11;y++)for(let x=0;x<9;x++)wheat(c,(x+(y%2?.5:0))*135,y*135+20,.9,(x+y)%2?.35:-.35,col)}
const stamp=(c,t,x,y,a,b,col=RED)=>{c.save();c.translate(x,y);c.rotate(-.16);S(c,10,col,k=>k.arc(0,0,92,0,7));S(c,4,col,k=>k.arc(0,0,77,0,7));t(a,0,-4,54,col,{sign:1,max:128});t(b,0,50,54,col,{sign:1,max:128});c.restore()};
function result(cv,r){
 const c=cv.getContext('2d'),t=txt(c);pattern(c,BLUE,'#2c50ad');
 F(c,'rgba(10,20,60,.35)',k=>k.rect(134,96,824,1176));
 F(c,'#fffdf6',k=>{k.moveTo(128,82);for(let i=0;i<32;i++){k.lineTo(128+i*25.75+12.9,64);k.lineTo(128+(i+1)*25.75,82)}k.lineTo(952,1262);for(let i=32;i>0;i--){k.lineTo(128+i*25.75-12.9,1280);k.lineTo(128+(i-1)*25.75,1262)}});
 t('동네 빵집',540,196,92,INK,{sign:1});t(r.head,540,252,36,MUTE,{max:720});
 const dash=y=>{c.setLineDash([14,12]);S(c,4,'#b9c3dc',k=>{k.moveTo(178,y);k.lineTo(902,y)});c.setLineDash([])};dash(290);
 r.kinds.slice(0,5).forEach((k,i,a)=>bread(c,k,540+(i-(a.length-1)/2)*Math.min(230,690/a.length),420,a.length<3?250:Math.min(230,740/a.length),1.12,{sh:.12}));
 if(r.stars!=null)for(let i=0;i<3;i++)star(c,540+(i-1)*128,580+(i===1?0:10),50,i<r.stars);else t(r.record?'신기록':'무한 영업',540,600,76,RED,{sign:1});
 t(r.big,540,770,128,INK,{sign:1,max:730});dash(820);
 r.rows.forEach(([a,b],i)=>{const y=884+i*62;t(a,186,y,36,MUTE,{a:'left'});t(b,894,y,40,INK,{a:'right',max:430})});
 dash(1118);t(r.quip,540,1186,42,BLUE,{sign:1,max:700});t(day(),540,1238,28,MUTE);
 if(r.stamp)stamp(c,t,836,716,...r.stamp)}
function cert(cv,sv){
 const c=cv.getContext('2d'),t=txt(c),sum=sv.stars.reduce((a,b)=>a+b,0),rk=D.rank(sum),L=sv.life;pattern(c,'#ffd15c','#f3bd3d');
 RR(c,64,64,W-128,H-128,20,BLUE);RR(c,82,82,W-164,H-164,10,'#fffdf6');c.lineWidth=4;c.strokeStyle=BLUE;c.beginPath();c.roundRect(100,100,W-200,H-200,4);c.stroke();
 for(const[x,y,r]of[[158,176,-.5],[W-158,176,.5]])wheat(c,x,y,1.5,r,'#e0a23c');
 t('동네 빵집 오븐 타이쿤',540,186,34,BLUE);t('제빵 명장 인증서',540,308,112,INK,{sign:1,max:700});
 const nw=t(sv.name||'이름 없는 제빵사',516,440,84,INK,{max:620});t('님',516+nw/2+42,438,40,MUTE);S(c,4,'#b9c3dc',k=>{k.moveTo(180,474);k.lineTo(900,474)});
 t(rk[1],540,592,96,RED,{sign:1,max:760});t(rk[2],540,650,34,MUTE);
 // 식힘망 위의 빵
 c.save();S(c,7,'#8c98b3',k=>{k.moveTo(150,948);k.lineTo(930,948);k.moveTo(172,948);k.lineTo(172,978);k.moveTo(908,948);k.lineTo(908,978)});c.restore();
 bread(c,'loaf',318,790,250,1.12,{sh:0});bread(c,'sobo',560,806,196,1.1,{sh:0});bread(c,'cream',770,802,214,1.12,{sh:0});bread(c,'pat',262,898,214,1.15,{sh:.12});bread(c,'salt',540,884,304,1.15,{sh:.12});bread(c,'pat',806,898,214,1.2,{sh:.12});
 [['모은 별',`${sum} / 30`],['구운 빵',L.baked.toLocaleString()+'개'],['명품 빵',L.best.toLocaleString()+'개'],['무한 영업',sv.endless.served?sv.endless.served+'명':'아직']].forEach(([a,b],i)=>{const x=i%2?520:176,y=1040+(i>>1)*92;t(a,x,y,28,MUTE,{a:'left'});t(b,x,y+44,44,INK,{a:'left',max:280})});
 stamp(c,t,844,1086,'오븐','보증');t(day()+'. 우리 동네에서만 통합니다.',540,1226,27,MUTE)}
return{result,cert}})();
