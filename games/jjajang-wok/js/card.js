// 1080x1350 인증서
const Card=(()=>{
const W=1080,H=1350,{RR,E,S}=Art;
function draw(cv,sv){
 const c=cv.getContext('2d'),sum=sv.stars.reduce((a,b)=>a+b,0),rk=D.rank(sum),L=sv.life,name=sv.name||'이름 없는 주방장';
 const t=(s,x,y,z,f,o={})=>{c.font=`${o.sign?400:800} ${z}px ${o.sign?'WokSign':'WokUI'},sans-serif`;c.textAlign=o.a||'center';c.textBaseline='alphabetic';c.fillStyle=f;let w=c.measureText(s).width;if(o.max&&w>o.max){c.font=c.font.replace(`${z}px`,`${z*o.max/w|0}px`)}c.fillText(s,x,y);return Math.min(w,o.max||w)};
 // 멜라민 테두리
 c.fillStyle='#a9dcc3';c.fillRect(0,0,W,H);const r=Logic.rng(11);for(let i=0;i<1500;i++)E(c,r()*W,r()*H,1+r()*2.6,1+r()*2.2,r()<.6?'rgba(31,107,85,.45)':'rgba(255,255,255,.8)',r()*3);
 const s=54;for(let i=0;i<18;i++){const x=54+i*s;Art.meander(c,x+6,30,42,'#1f6b55');Art.meander(c,x+6,H-72,42,'#1f6b55')}for(let i=0;i<21;i++){const y=108+i*s;Art.meander(c,32,y,42,'#1f6b55');Art.meander(c,W-68,y,42,'#1f6b55')}
 RR(c,92,92,W-184,H-184,14,'#6fb497');RR(c,92,88,W-184,H-184,14,'#fbf5e4');
 t('K-중국집 웍질 마스터',W/2,166,34,'#1f6b55');t('중식 명장 인증서',W/2,280,116,'#22282a',{sign:1,max:820});
 S(c,4,'#c92c1a',k=>{k.moveTo(170,322);k.lineTo(W-170,322)});
 const nw=t(name,W/2-24,436,86,'#22282a',{max:640});t('님',W/2-24+nw/2+44,434,40,'#555d58');
 t(rk[1],W/2,566,118,'#c92c1a',{sign:1});t(rk[2],W/2,624,34,'#555d58');
 // 요리 한 상
 c.save();c.beginPath();c.rect(92,650,W-184,330);c.clip();E(c,W/2,846,400,118,'#8a3a1f');E(c,W/2,834,400,116,'#b5532c');E(c,W/2,828,372,103,'#c4632f');c.restore();
 const d=(k,st,x,y,w)=>c.drawImage(Art.url(120,100,g=>Art.dishes[k](g,{pour:st==='pour',dip:st==='dip'}),w/120),x-w/2,y-w*.42,w,w*.833);
 d('bok','',300,750,232);d('jjam','',W/2,734,236);d('tang',sv.pick==='dip'?'dip':'pour',780,752,246);d('dan','',250,862,150);d('jja','',W/2-10,862,300);
 // 기록
 const rows=[['모은 별',`${sum} / 30`],['내보낸 그릇',L.bowls.toLocaleString()+'그릇'],['최고 연속 박자',L.best+'번'],['무한 영업',sv.endless.bowls?sv.endless.bowls+'그릇':'아직']];
 rows.forEach(([a,b],i)=>{const x=i%2?W/2+20:158,y=1040+(i>>1)*96;t(a,x,y,28,'#555d58',{a:'left'});t(b,x,y+48,46,'#22282a',{a:'left',max:300})});
 // 도장
 c.save();c.translate(852,1118);c.rotate(-.16);c.globalAlpha=.92;S(c,10,'#c92c1a',k=>k.arc(0,0,92,0,7));S(c,4,'#c92c1a',k=>k.arc(0,0,77,0,7));t('불맛',0,-2,58,'#c92c1a',{sign:1});t('보증',0,50,58,'#c92c1a',{sign:1});c.restore();
 const n=new Date();t(`${n.getFullYear()}년 ${n.getMonth()+1}월 ${n.getDate()}일`,W/2,1236,28,'#555d58')}
return{draw}})();
