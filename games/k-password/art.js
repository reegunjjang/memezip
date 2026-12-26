// A low-resolution Seoul night scene. Redraw only when the viewport changes.
function skyline(){
  const canvas=document.getElementById('sky'), c=canvas.getContext('2d');
  const scale=innerWidth<650?2:3;
  const w=canvas.width=Math.ceil(innerWidth/scale),h=canvas.height=Math.ceil(innerHeight/scale);
  let seed=76114;
  const rnd=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
  function rect(x,y,a,b,color){c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),a,b)}
  const bg=c.createLinearGradient(0,0,0,h);
  ['#100e21','#15102d','#241444','#442063','#19122f'].forEach((v,i)=>bg.addColorStop([0,.36,.65,.86,1][i],v));
  rect(0,0,w,h,bg);
  for(let i=0;i<w*h/730;i++){
    const x=rnd(w),y=rnd(h*.85),color=['#463475','#675194','#9774db','#624b96'][rnd(4)];
    rect(x,y,1,1,color);
    if(i%12===0){rect(x-1,y,3,1,color);rect(x,y-2,1,5,color);rect(x,y,1,1,'#f6c9ff')}
  }
  for(let i=0;i<15;i++){
    const x=rnd(w),y=h*(.47+rnd(35)/100);
    for(let j=0;j<8;j++)rect(x+rnd(55),y-rnd(5)*2,15+rnd(29),2,'#69359429')
  }
  function tower(x,y){
    rect(x-2,y-38,5,42,'#311950');rect(x-1,y-38,2,38,'#794190');
    rect(x-4,y-37,9,2,'#6a327d');rect(x-5,y-43,11,6,'#723887');
    rect(x-6,y-42,13,2,'#b3619b');rect(x-4,y-39,9,1,'#ff986e');
    rect(x-3,y-45,7,2,'#8e4e9f');rect(x-1,y-54,3,9,'#683880');
    rect(x,y-68,1,22,'#c4629b');
    for(let d=47;d<65;d+=4)rect(x,y-d,1,2,'#ffc79f');
    rect(x-1,y-69,3,2,'#fe738b');rect(x-2,y-70,5,4,'#ff67812a')
  }
  const base=h-Math.min(49,Math.floor(h*.18));
  if(w>265){
    const x=Math.floor(w*.107);tower(x,base-8);
    for(let i=-60;i<=60;i++)rect(x+i,base-13+Math.floor(Math.abs(i)*.34)+rnd(2),1,65,'#321950');
    const high=Math.floor(w*.885);
    for(let i=0;i<83;i++){
      const half=2+Math.floor(Math.sqrt(i)*.68);
      rect(high-half,base-76+i,2*half,1,'#261842');
      rect(high-half,base-76+i,1,1,'#794196');
      if(i%3===0)rect(high-half+2,base-76+i,half-1,1,'#522e79');
    }
    rect(high-1,base-77,2,7,'#522973');rect(high+2,base-77,1,9,'#cd678e');
  }
  for(let layer=0;layer<3;layer++){
    let x=-1;
    while(x<w){
      const a=9+rnd(15)+layer*3,b=Math.floor((.11+rnd(12)/100)*Math.min(h,300)*(1-layer*.16));
      const top=h-b+layer*4;
      const col=['#2a184a','#1b1336','#100e22'][layer];
      rect(x,top,a,b,col);rect(x+2,top-2,Math.floor(a/2),3,col);
      rect(x,top,a,1,['#432766','#302050','#25173d'][layer]);
      if(rnd(4)===1){rect(x+4,top-10,1,9,col);rect(x+4,top-11,1,1,'#e06086')}
      for(let y=top+3;y<h;y+=4)for(let j=2;j<a-2;j+=4){
        const light=rnd(19);
        if(light<10)rect(x+j,y,2,2,light<1?'#ffa15e':light<2?'#c06099':light<4?'#67429c':'#382355')
      }
      x+=a+rnd(5)
    }
  }
}
skyline();window.addEventListener('resize',skyline);

const bread='<svg viewBox="0 0 34 20" shape-rendering="crispEdges" aria-hidden="true"><path fill="#be5726" d="M1 7h2V5h3V3h5V1h8v2h3v2h3v2h3V5h2V3h3v5h-1v4h1v5h-3v-2h-2v-2h-3v2h-3v2h-4v2h-8v-2H6v-2H3v-2H1z"/><path fill="#ffb039" d="M2 8h2V6h3V4h5V3h6v2h4v2h2v2h5V7h2v6h-2v-2h-5v2h-2v2h-5v2h-6v-2H7v-1H4v-2H2z"/><path fill="#ffe06a" d="M5 7h3V5h6v2H9v1H5z"/><path fill="#452138" d="M7 8h3v3H7zM2 11h3v1H2z"/><path fill="#db7022" d="M12 6h2v8h-2zm4 1h2v2h-2zm4 0h2v2h-2zm-2 2h2v2h-2zm-2 2h2v2h-2zm4 0h2v2h-2z"/></svg>';
function captchaArt(code){
  const letters=[...code].map((v,i)=>'<text x="'+(25+i*46)+'" y="'+[49,56,49,55][i]+'" transform="rotate('+[-13,11,-9,14][i]+' '+(25+i*46)+' 37)" fill="'+['#2b3b7f','#8a304a','#433385','#17564d'][i]+'">'+v+'</text>').join('');
  return '<svg class="captcha" role="img" aria-label="인증문자 '+code+'" viewBox="0 0 204 72"><defs><pattern id="dots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.5" fill="#634986" opacity=".25"/></pattern></defs><rect width="204" height="72" rx="6" fill="#f8e8ce"/><rect width="204" height="72" fill="url(#dots)"/><g font-size="37" font-weight="900" text-anchor="middle">'+letters+'</g><path d="M0 18Q45 65 103 24T204 51M0 59Q77 15 204 19" fill="none" stroke="#b65779" stroke-width="2" opacity=".7"/></svg>';
}

function certificate({time,len,rank,rounds,flips}){
  const card=document.getElementById('card'),c=card.getContext('2d');
  const gold='#ffca5e',lavender='#c2adff',mint='#61f3bc',white='#faf7ff';
  const face=' "Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",sans-serif';
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function label(text,x,y,size,color,mono=false){
    c.fillStyle=color;c.font='bold '+size+'px'+(mono?' "Courier New",monospace':face);
    c.textAlign='center';c.fillText(text,x,y)
  }
  const bg=c.createLinearGradient(0,0,0,1200);
  bg.addColorStop(0,'#32225a');bg.addColorStop(.48,'#201736');bg.addColorStop(1,'#130f26');
  box(0,0,1080,1200,bg);
  for(const [offset,color,width] of [[6,'#b79aff',9],[29,'#7459b8',3]]){
    c.strokeStyle=color;c.lineWidth=width;c.strokeRect(offset,offset,1080-2*offset,1200-2*offset)
  }
  for(const x of [30,1050])for(const y of [30,1170]){
    box(x-15,y-15,30,30,lavender);box(x-6,y-6,12,12,'#65489e')
  }
  for(const [x,y,r] of [[127,148,10],[215,240,7],[334,166,8],[889,197,11],[738,232,6],[956,112,5],[135,291,4],[782,129,5]]){
    box(x-r*2,y-r/2,4*r,r,r>7?gold:lavender);box(x-r/2,y-r*2,r,4*r,r>7?gold:lavender)
  }
  label('K - P A S S W O R D   H E L L',540,111,32,lavender,true);
  const mascot=document.getElementById('lock');
  if(mascot.complete&&mascot.naturalWidth)c.drawImage(mascot,436,131,208,208);
  label('K-회원가입 생존 인증서',540,431,78,white);
  label('16개 규칙을 모두 통과했습니다',540,505,39,mint);
  box(100,562,880,135,'#45304a');box(100,562,880,4,'#89604c');box(100,693,880,4,'#89604c');
  label('등급',216,644,36,'#ffdca5');box(302,605,3,50,'#976474');
  label(rank,637,651,59,gold);
  for(const [i,[title,value]] of [['통과 시간',time],['확인 시도',rounds+'회'],['붕어빵 뒤집기',flips+'회'],['비밀번호 길이',len+'자']].entries()){
    const x=i%2?760:320,y=i<2?785:950;
    label(title,x,y,34,lavender);label(value,x,y+76,59,white);
  }
  box(538,754,3,282,'#4c386e');box(138,868,804,3,'#4c386e');
  for(let i=0;i<16;i++)box(208+i*42,1097,34,14,mint);
  label('지옥오락실   /   K-비밀번호 지옥',540,1160,26,'#ad9ed0');
  card.setAttribute('aria-label','K-회원가입 생존 인증서. '+rank+' · 통과 시간 '+time+' · 확인 시도 '+rounds+'회 · 붕어빵 뒤집기 '+flips+'회 · 길이 '+len+'자')
}
function celebrate(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const canvas=document.getElementById('fireworks'),c=canvas.getContext('2d');
  canvas.hidden=false;
  const w=canvas.width=innerWidth,h=canvas.height=innerHeight;
  const colors=['#ff7557','#fec958','#ff71bb','#6dfadd','#b8a4ff','#fff'];
  const particles=[];
  const start=performance.now();
  for(let i=0;i<11;i++){
    const x=(i%2?.82:.18)*w+Math.random()*100-50,y=h*(.1+.57*Math.random());
    for(let j=0;j<72;j++){
      const a=j*Math.PI/36,r=50+Math.random()*200;
      particles.push({x,y,vx:Math.cos(a)*r,vy:Math.sin(a)*r,delay:i*.21,color:colors[(i+j%3)%colors.length]})
    }
  }
  function frame(now){
    if(canvas.hidden)return;
    const elapsed=(now-start)/1000;
    c.clearRect(0,0,w,h);
    for(const p of particles){
      const t=elapsed-p.delay;
      if(t<0||t>1.4)continue;
      c.fillStyle=p.color;
      for(let i=0;i<4;i++){
        const a=t-.023*i;
        c.globalAlpha=Math.max(0,(1-t/1.4)*(1-i*.23));
        c.fillRect(p.x+p.vx*a,p.y+p.vy*a+155*a*a,5-i,5-i)
      }
    }
    if(elapsed<3.6)requestAnimationFrame(frame);else canvas.hidden=true
  }
  requestAnimationFrame(frame)
}
