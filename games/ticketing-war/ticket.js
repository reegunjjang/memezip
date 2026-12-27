'use strict';
window.exportTicket=async info=>{
  const sky=document.getElementById('sky'),cat=document.getElementById('cat');
  await Promise.all([document.fonts.ready,sky.decode(),cat.decode()]);
  const canvas=document.createElement('canvas');
  canvas.width=1080;canvas.height=1350;
  const g=canvas.getContext('2d');
  g.imageSmoothingEnabled=false;
  const ink='#0c1735',mint='#67ffe0',paper='#fff1cb',gold='#ffe17a',pink='#ff8b92';
  function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h);}
  function label(text,x,y,size,color=ink){
    g.font=size+'px Pixel,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;
    g.fillText(text,x,y,850);
  }
  function hole(x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
  g.drawImage(sky,0,0,1080,1350);
  rect(56,60,968,1246,ink);rect(68,72,944,1204,paper);
  rect(68,72,944,125,mint);
  label('티켓팅 성공 티켓',540,131,66);
  g.drawImage(sky,68,197,944,408);
  g.drawImage(cat,148,220,784,350);
  rect(68,601,944,10,ink);
  label(info.label+'   /   '+info.kind,540,665,39,'#4c5673');
  label(info.title,540,742,62);
  rect(246,804,588,72,gold);
  label(info.pair+' 연석 확보',540,839,44);
  for(let x=90;x<1000;x+=35)rect(x,921,18,5,ink);
  hole(68,924,36,ink);hole(1012,924,36,ink);
  label('정각 오차',312,981,34,'#4c5673');label('총 소요 시간',768,981,34,'#4c5673');
  label('+'+info.delay+'초',312,1052,61);label(info.elapsed+'초',768,1052,61);
  rect(537,968,6,113,ink);rect(68,1116,944,8,ink);rect(68,1124,944,152,pink);
  label('0.01초 전쟁  /  '+info.stamp,540,1179,44);
  label('게임 기록용 · 실제 입장 및 수강 불가',540,1236,27);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw Error('PNG');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download='ticket-'+info.level+'-'+info.elapsed+'s.png';
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
};
