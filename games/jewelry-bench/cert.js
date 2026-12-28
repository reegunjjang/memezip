'use strict';
/* 1080×1350 세공 인증서 */
function certificate(sv){
  const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d'),sum=sv.stars.reduce((a,b)=>a+b,0),done=sv.stars.filter(Boolean).length;
  const rank=sum>=30?'동네의 보물':sum>=24?'명장':sum>=16?'숙련 세공사':sum>=8?'세공사':'견습 세공사';
  const T=(t,x,y,s,f=INK,w=700,al='center',font='Txt')=>{c.font=`${w} ${s}px ${font},serif`;c.textAlign=al;c.textBaseline='alphabetic';c.fillStyle=f;c.fillText(t,x,y)};
  c.fillStyle=WINE;c.fillRect(0,0,W,H);c.strokeStyle='#a83552';c.lineWidth=3;for(let i=-H;i<W;i+=54){c.beginPath();c.moveTo(i,0);c.lineTo(i+H,H);c.moveTo(i+H,0);c.lineTo(i,H);c.stroke()}
  rr(c,44,44,W-88,H-88,14,'#fffaf0',6);c.strokeStyle='#c98a2c';c.lineWidth=5;c.strokeRect(68,68,W-136,H-136);c.lineWidth=2;c.strokeRect(80,80,W-160,H-160);
  for(const[x,y,k]of[[74,74,'red'],[W-74,74,'blue'],[74,H-74,'green'],[W-74,H-74,'yellow']]){c.save();c.translate(x,y);gem(c,'round',k,25);c.restore()}
  T('동네 귀금속 공방',W/2,158,34,'#6d5140');T('세공 인증서',W/2,258,96,WINE,800,'center','Sign');
  const name=sv.name||'이름 없는 장인';T(name,W/2,352,56,INK,800,'center','Sign');const nw=Math.max(300,c.measureText(name).width+60);line(c,4,[W/2-nw/2,372],[W/2+nw/2,372]);
  T(`위 사람을 우리 동네 ${rank}${/[장]$/.test(rank)?'으로':'로'} 인정합니다.`.replace('동네 동네의','동네의'),W/2,430,32,INK,500);
  // 벨벳 진열대
  rr(c,120,466,W-240,430,24,WINE,5);c.strokeStyle='#c98a2c';c.lineWidth=5;c.beginPath();c.roundRect(132,478,W-264,406,16);c.stroke();
  STAGES.forEach((o,i)=>{const x=208+(i%5)*166,y=566+Math.floor(i/5)*200;if(sv.stars[i]){pieceIn(c,o,x,y,o.kind==='pendant'?142:132);}else{c.beginPath();c.ellipse(x,y+22,50,22,0,0,TAU);c.fillStyle='#5a0f23';c.fill();ink(c,4);c.stroke()}
    for(let k=0;k<3;k++){c.save();c.translate(x-27+k*27,y+92);c.beginPath();for(let q=0;q<10;q++){const a=q/10*TAU-Math.PI/2,r=q%2?5.5:12;c[q?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}c.closePath();c.fillStyle=k<sv.stars[i]?GOLD:'#5a0f23';c.fill();ink(c,2.6);c.stroke();c.restore()}});
  // 기록
  [['완성한 의뢰',`${done}/10`],['모은 별',`${sum}/30`],['납품',`${sv.made}점`],['무한 의뢰 최고',`${sv.endless.n}점`]].forEach(([a,b],i)=>{const x=216+i*216;T(a,x,958,26,'#6d5140',500);T(b,x,1012,46,INK,800,'center','Sign');if(i)line(c,2,[x-108,936],[x-108,1016])});
  // 사장님과 도장
  c.save();c.beginPath();c.rect(100,1040,300,H-1040-83);c.clip();c.translate(238,1166);c.scale(2,2);person(c,'master','happy');c.restore();
  const say=sum>=30?['이제 공방 열쇠는','네가 가져라.']:sum>=16?['손끝이 야무지네.','내 돋보기 빌려줄게.']:['처음엔 다','손 떨리는 거야.'];
  rr(c,384,1086,330,122,20,'#ffe9b8',4);c.beginPath();c.moveTo(388,1132);c.lineTo(356,1150);c.lineTo(388,1162);c.closePath();c.fillStyle='#ffe9b8';c.fill();line(c,4,[386,1131],[356,1150],[386,1163]);T(say[0],549,1138,31);T(say[1],549,1182,31);
  const d=new Date();T(`${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일`,549,1246,27,'#6d5140',500);
  c.save();c.translate(844,1150);c.rotate(-.1);c.strokeStyle='#d63a2f';c.lineWidth=9;c.strokeRect(-76,-76,152,152);T('공방',0,-8,58,'#d63a2f',800,'center','Sign');T('보증',0,54,58,'#d63a2f',800,'center','Sign');c.restore();
  return cv;
}
