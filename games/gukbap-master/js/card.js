// 국밥 명장 인증서 1080×1350
const Card=(()=>{
const rank=n=>RANKS.filter(r=>n>=r[0]).at(-1)[1];
function draw(cv,S,date=new Date()){
 const c=cv.getContext('2d'),{INK,C}=Art,W=1080,H=1350,stars=S.stars.reduce((a,b)=>a+b,0),name=(S.name||'').trim()||'이름 없는 단골',all=S.stars.every(Boolean);
 const t=(s,x,y,z,f=INK,o={})=>{c.font=`${o.ui?800:400} ${z}px ${o.ui?'GukbapUI':'GukbapSign'},sans-serif`;c.textAlign=o.a||'center';c.textBaseline='alphabetic';c.fillStyle=f;if(o.max&&c.measureText(s).width>o.max)c.font=c.font.replace(/[\d.]+px/,z*o.max/c.measureText(s).width+'px');c.fillText(s,x,y)};
 c.setTransform(1,0,0,1,0,0);c.fillStyle=C.jade;c.fillRect(0,0,W,H);for(let j=0;j<24;j++)for(let i=-1;i<10;i++){const x=i*120-(j%2)*60+60,y=j*60;if((i*7+j*5)%6===0){c.fillStyle='#93c8ae';c.fillRect(x,y,120,60)}c.strokeStyle=C.jadeD;c.lineWidth=3;c.strokeRect(x,y,120,60)}
 Art.rr(c,56,56,W-112,H-112,10,'#fffaea',7);c.strokeStyle=C.red;c.lineWidth=5;c.strokeRect(80,80,W-160,H-160);c.lineWidth=2;c.strokeRect(91,91,W-182,H-182);
 for(const[x,y]of[[80,80],[W-80,80],[80,H-80],[W-80,H-80]]){Art.el(c,x,y,24,24,C.yel,5);Art.ring(c,x,y,2.4)}
 t('국밥 명장 인증서',W/2,214,92,C.red,{max:800});
 t(`제 ${String(Math.max(1,S.life.bowls)).padStart(4,'0')}그릇째 호`,W/2,264,28,INK,{ui:1});
 // 김 오르는 뚝배기
 c.strokeStyle='#d9cba4';c.lineWidth=15;c.lineCap='round';for(const x of[410,540,670]){c.beginPath();c.moveTo(x,362);c.bezierCurveTo(x-34,348,x+34,326,x,298);c.stroke()}
 Art.pot(c,W/2,452,2.4,{c:{rice:1,meat:2,sun:1,pa:1,dada:1,jeot:1},boil:1,t:2.2});Art.tongs(c,W/2+115,459,2.25,-.34);
 for(let i=0;i<3;i++)Art.star(c,W/2+(i-1)*84,652-(i===1?5:0),i===1?38:32,i<(all?3:stars>=10?2:stars?1:0)?C.yel:'#e6d9bd',6);
 t(name,W/2,772,84,INK,{max:760});c.fillStyle=INK;c.fillRect(230,792,620,5);
 t(`위 사람은 ${rank(stars)}`,W/2,846,42,C.red);
 t(all?'열 번의 점심 장사를 끝까지 치러 냈기에':`점심 장사 ${S.stars.filter(Boolean).length}번을 치러 냈기에`,W/2,896,31,INK,{ui:1});t('뜨끈하고 든든한 마음을 담아 이 증서를 드립니다.',W/2,938,31,INK,{ui:1});
 const avg=S.life.bowls?(S.life.hot/S.life.bowls).toFixed(1):'0.0',R=[['나른 뚝배기',S.life.bowls.toLocaleString()+'그릇'],['모은 별',stars+' / 30'],['최고 연속 서빙',S.life.top+'그릇'],['넘치기 전 여유',avg+'초'],['무한 영업 기록',S.endless.bowls+'그릇'],['깍두기 리필',S.life.kk+'번']];
 R.forEach(([k,v],i)=>{const x=i%2?560:150,y=1002+(i>>1)*62;t(k,x,y,27,'#6b5244',{ui:1,a:'left'});t(v,x+370,y,36,INK,{a:'right'});c.fillStyle='#e6d9bd';c.fillRect(x,y+16,370,3)});
 t(`${date.getFullYear()}년 ${date.getMonth()+1}월 ${date.getDate()}일`,150,1222,29,INK,{ui:1,a:'left'});t('K-국밥집 할매 사장',W-292,1222,35,INK,{a:'right'});
 c.save();c.translate(W-204,1196);c.rotate(-.13);c.scale(.86,.86);c.globalAlpha=.92;Art.rr(c,-58,-58,116,116,14,'',9,C.red);t('국밥',0,-6,48,C.red);t('명장',0,44,48,C.red);c.restore();
}
const blob=cv=>new Promise(r=>cv.toBlob(r,'image/png'));
return{draw,blob,rank};
})();
