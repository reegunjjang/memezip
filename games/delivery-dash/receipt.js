'use strict';
function buildReceiptCanvas(data){
 const W=1080,H=1350;
 return art(W,H,()=>{
  // Vibrant comic arcade backdrop
  rect(0,0,W,H,grad(0,H,'#46c4ff','#9ef2ff'));
  // Subtle diagonal stripes
  c.save();c.globalAlpha=.14;
  for(let i=-4;i<16;i++){
   path(`M${i*120} 0 L${i*120+55} 0 L${i*120-210} ${H} L${i*120-265} ${H}Z`,'#fff');
  }
  c.restore();
  // Top checkered banner strip
  for(let i=0;i<24;i++)for(let j=0;j<2;j++){
   rect(i*45,j*26,45,26,(i+j)%2?ink:milk);
  }
  // Drop shadow for thermal receipt card
  const rx=92,ry=82,rw=896,rh=1190,teeth=28,tw=rw/teeth;
  function receiptPath(ox,oy){
   const p=new Path2D();
   p.moveTo(rx+ox,ry+oy+18);
   for(let i=0;i<teeth;i++){
    p.lineTo(rx+ox+i*tw+tw*.5,ry+oy);
    p.lineTo(rx+ox+(i+1)*tw,ry+oy+18);
   }
   p.lineTo(rx+ox+rw,ry+oy+rh-18);
   for(let i=teeth-1;i>=0;i--){
    p.lineTo(rx+ox+i*tw+tw*.5,ry+oy+rh);
    p.lineTo(rx+ox+i*tw,ry+oy+rh-18);
   }
   p.closePath();return p;
  }
  fill('#0d1b3660',null,0,receiptPath(14,16));
  fill('#fffdf6',ink,7,receiptPath(0,0));

  // Inner header banner
  rect(rx+38,ry+48,rw-76,124,ink,18);
  label('밈집 오락실 · 공식 배달 영수증',W/2,ry+84,26,gold);
  label('K-배달 라이더 신호등 질주',W/2,ry+134,46,milk,red,3);

  // Cute rider badge + title block
  const badgeX=rx+156,badgeY=ry+286;
  oval(badgeX,badgeY,92,92,gold,ink,6);
  c.save();
  c.beginPath();c.arc(badgeX,badgeY,86,0,Math.PI*2);c.clip();
  place(badgeX-86,badgeY-86,.35);hero();pop();
  c.restore();
  oval(badgeX,badgeY,92,92,null,ink,6);

  // Right side of badge: Rider grade & mode
  c.save();c.textAlign='left';
  const tx=rx+278;
  rect(tx,ry+204,210,38,data.infinite?'#3a83d1':red,99,ink,3);
  c.textAlign='center';
  label(data.infinite?'∞ 무한 배달 모드':`${data.stageNum}단계 배달 완료`,tx+105,ry+224,20,milk);
  c.textAlign='left';
  label(data.rankTitle,tx,ry+282,42,ink);
  label(data.stageLabel,tx,ry+330,24,'#4d5c78');
  if(!data.infinite){
   const starStr='★'.repeat(data.stars)+'☆'.repeat(3-data.stars);
   label(starStr,tx,ry+376,40,'#ffba08',ink,4);
  }else{
   label(`총 ${data.deliveries}건 연속 배달 달성!`,tx,ry+376,28,'#d9381e');
  }
  c.restore();

  // Dashed divider
  const dash=(y)=>{
   c.save();c.setLineDash([12,10]);line(rx+42,y,rx+rw-42,y,'#9aa5b8',3);c.restore();
  };
  dash(ry+418);

  // Order meta row
  c.save();c.textAlign='left';
  label(`주문번호  ${data.orderNo}`,rx+48,ry+454,23,'#4a5872');
  c.textAlign='right';
  label(data.dateStr,rx+rw-48,ry+454,23,'#4a5872');
  c.restore();
  dash(ry+488);

  // Itemized delivery stats
  const rows=[
   ['특선 짬뽕 국물 잔량',`${data.soup}%`,data.soup>=80?'#0d9468':data.soup>=50?ink:'#d62828'],
   ['도착 시 짬뽕 온도',`${data.heat}°C`,data.heat>=80?'#d95b00':ink],
   ['신호등 정지선 준수',data.signalText,data.violations===0?'#0d9468':'#d62828'],
   ['과속방지턱 점프',`${data.jumps}회 성공`,ink],
   ['주행 거리 / 기록',data.distTimeText,ink],
   ['누적 획득 별점',`★ ${data.totalStars} / 30`,'#c97c00']
  ];
  let y=ry+528;
  for(const [k,v,col] of rows){
   c.save();
   c.textAlign='left';label(k,rx+48,y,27,'#27354f');
   c.textAlign='right';label(v,rx+rw-48,y,29,col);
   c.restore();
   y+=54;
  }
  dash(y-8);

  // Score total box
  rect(rx+42,y+12,rw-84,96,'#fff3c4',18,ink,5);
  c.save();
  c.textAlign='left';label('배달 총점',rx+74,y+60,31,ink);
  c.textAlign='right';label(`${data.score.toLocaleString()} PTS`,rx+rw-74,y+60,46,'#d92d20',ink,2);
  c.restore();

  // Red rubber stamp (placed cleanly in top-right open area beside stars)
  place(rx+rw-136,ry+326,1,-.20);
  oval(0,0,74,74,'rgba(255,67,50,.11)','#d92d20',6);
  oval(0,0,62,62,null,'#d92d20',2.5);
  label(data.stampTop||'국물 사수!',0,-14,22,'#d92d20');
  label(data.stampBot||'배달 완료',0,18,24,'#d92d20');
  pop();

  // Funny Korean meme note
  label(`"${data.quote}"`,W/2,y+144,23,'#2b3a55',null,0,rw-90);

  // Barcode
  const bx=rx+176,by=y+176,bw=rw-352,bh=56;
  let cx=bx,seed=data.score+data.soup*17+data.heat*31+7;
  while(cx<bx+bw-8){
   seed=(seed*1664525+1013904223)>>>0;
   const w=2+(seed%5)*2;
   const gap=2+((seed>>>4)%4)*2;
   if(cx+w<=bx+bw)rect(cx,by,w,bh,ink);
   cx+=w+gap;
  }
  label(`MEMEZIP-DELIVERY-${data.orderNo.replace('#','')}`,W/2,by+bh+24,19,'#5d6b84');

  // Bottom sparkles & footer
  spark(62,210,.95,gold);spark(W-62,360,.85,milk);spark(56,1120,.8,gold);spark(W-58,1080,.95,gold);
  label('memezip.me · K-배달 라이더 신호등 질주',W/2,H-36,22,ink,milk,4);
 },1);
}
function downloadReceiptPNG(data){
 const cv=buildReceiptCanvas(data);
 const file=`delivery-dash-receipt-${data.infinite?'endless':'stage'+data.stageNum}.png`;
 const dataUrl=cv.toDataURL('image/png');
 const a=document.createElement('a');
 a.href=dataUrl;
 a.download=file;
 document.body.appendChild(a);
 a.click();
 a.remove();
 return {canvas:cv,dataUrl,filename:file};
}
