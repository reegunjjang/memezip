'use strict';
const reef=new Image();reef.src='reef.png?v=ab4f909d';
const colors=['#ff9340','#41eaff','#ff74af','#a4ef53','#ffe543'];
const fish=['줄무늬','하늘','딸기','연두','레몬'];
let board,active,cursor,historyStack,drag,marked,trip,round=1,roundSeed,points=0,showCursor=false,fx;
const step=()=>320/board.n;
const pos=i=>[(i%board.n+.5)*step(),(Math.floor(i/board.n)+.5)*step()];
const complete=()=>board.paths.every((p,i)=>board.linked(i));
const amount=()=>board.paths.filter((p,i)=>board.linked(i)).length;
function sprite(i,x,y,size,house=false,flip=false){
 g.save();g.translate(Math.round(x),Math.round(y));if(flip)g.scale(-1,1);
 g.drawImage(reef,i*36,house?36:0,36,36,-Math.round(size/2),-Math.round(size/2),size,size);g.restore();
}
function dot(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
function draw(t=0){
 const {n,paths,homes,rocks}=board,s=step();
 g.fillStyle='#062c47';g.fillRect(0,0,320,320);
 for(let i=0;i<n*n;i++){
  const [x,y]=pos(i);
  g.fillStyle=(Math.floor(i/n)+i%n)%2?'#104762':'#104e6b';
  g.fillRect(x-s/2+1,y-s/2+1,s-2,s-2);
  dot(x,y,1.8,'#367490');
  if(i%3===1){dot(x-s*.28,y+s*.24,1,'#286480');dot(x-s*.23,y+s*.30,1.5,'#286480')}
  if(rocks.includes(i))sprite(5,x,y,s*.88);
 }
 paths.forEach((p,i)=>{
  if(p.length>1){
   g.lineJoin=g.lineCap='round';g.beginPath();
   p.forEach((v,j)=>j?g.lineTo(...pos(v)):g.moveTo(...pos(v)));
   for(let [width,c] of [[.45,'#052037'],[.37,colors[i]],[.21,'#08295645']]){
    g.lineWidth=width*s;g.strokeStyle=c;g.stroke()
   }
   for(let k=1;k<p.length;k++){
    const [x,y]=pos(p[k]),[u,v]=pos(p[k-1]);dot((x+u)/2,(y+v)/2,1.9,'#ffffffbe')
   }
  }
  if(i===active&&!trip&&!board.linked(i)){
   const [x,y]=pos(p.at(-1));
   g.strokeStyle=colors[i];g.lineWidth=2;g.strokeRect(x-s*.45,y-s*.45,s*.90,s*.90);
   for(let k of [1,-1,-n,n]){
    const v=p.at(-1)+k;
    if(v<0||v>=n*n||!board.adjacent(p.at(-1),v)||rocks.includes(v)||paths.some(q=>q.includes(v))||homes.includes(v)&&homes[i]!==v)continue;
    dot(...pos(v),s*.08,colors[i]);
   }
  }
 });
 paths.forEach((p,i)=>{
  let [x,y]=pos(homes[i]);sprite(i,x,y,s*.84,true);
  if(board.linked(i)&&!trip){dot(x+s*.3,y-s*.27,7,'#03283d');g.strokeStyle='#8affaa';g.lineWidth=2;g.beginPath();g.moveTo(x+s*.3-3,y-s*.27);g.lineTo(x+s*.3-1,y-s*.27+3);g.lineTo(x+s*.3+4,y-s*.27-3);g.stroke()}
  let dist=t*(p.length-1),j=Math.floor(dist),[u,v]=pos(p[j]),[a,b]=pos(p[j+1]??p[j]);
  let nx=u+(a-u)*(dist-j),ny=v+(b-v)*(dist-j);
  sprite(i,nx,ny,s*.82,false,a<u);
  if(!trip){
   for(let [X,Y] of [[u,v],[x,y]]){
    dot(X-.29*s,Y-.28*s,s*.135,ink);
    g.font=Math.round(s*.20)+'px Bit';g.textAlign='center';g.fillStyle=colors[i];g.fillText(i+1,X-.29*s,Y-.205*s);
   }
  }
 });
 if(marked!==null||showCursor){
  for(let v of [showCursor?cursor:null,marked])if(v!==null){
   let [x,y]=pos(v);g.lineWidth=2;g.strokeStyle=v===marked?'#ffe64b':'#fff';g.strokeRect(x-s*.43,y-s*.43,s*.86,s*.86)
  }
 }
}
function restart(){
 round=1;points=0;roundSeed=free?1+Math.floor(Math.random()*4294967293):0;loadBoard();
}
function loadBoard(){
 cancelAnimationFrame(fx);trip=false;finished=false;drag=null;active=0;showCursor=false;marked=null;historyStack=[];
 board=lagoon(free?round:stage,roundSeed);cursor=board.paths[0][0];
 if(free)$('name').textContent=round+'번째 수조';
 $('roster').style.setProperty('--fish',board.count);
 $('roster').replaceChildren(...board.paths.map((p,i)=>{
  const btn=document.createElement('button');btn.innerHTML='<i style="background-position:'+20*i+'% 0"></i><span></span>';
  btn.setAttribute('aria-label',(i+1)+'번 '+fish[i]+' 물고기 선택');
  btn.onclick=()=>{if(trip)return;active=i;cursor=board.paths[i].at(-1);showCursor=false;marked=null;refresh(board.linked(i)?'물길 중간을 누르면 거기까지 줄어요':'테두리에서 이어 그리세요')};
  return btn;
 }));
 refresh('물고기부터 같은 색 성까지 그리세요');
}
function refresh(msg){
 $('score').textContent=amount()+' / '+board.count;
 $('life').textContent=board.percent()+'%';$('fill').style.width=board.percent()+'%';
 [...$('roster').children].forEach((b,i)=>{
  b.className=board.linked(i)?'done':i===active?'selected':'';
  b.lastChild.textContent=board.linked(i)?'완료':i+1+'번';
 });
 $('undo').disabled=!historyStack.length;
 $('send').disabled=!complete();$('send').textContent=complete()?'이사 시작!':'모든 물길을 이으면 출발';
 $('msg').textContent=msg||(complete()?board.percent()===100?'물길 100% 완성! 출발하세요':'빈칸까지 채우면 별 3개!':active===null?'다음 물고기를 선택하세요':(active+1)+'번 물길 · 옆 칸으로 이어 그리세요');
 draw();
}
function push(){historyStack.push({paths:board.paths.map(p=>p.slice()),active});if(historyStack.length>300)historyStack.shift()}
function undo(){
 if(!historyStack.length||trip)return;
 const log=historyStack.pop();board.paths.splice(0,board.count,...log.paths);
 active=log.active;cursor=board.paths[active??0].at(-1);marked=null;refresh();tune(360,180);
}
function select(v,held=false){
 if(v<0||v>=board.n**2||trip||finished||dialog.open)return false;
 marked=null;cursor=v;
 let idx=board.paths.findIndex(p=>p.includes(v));
 if(held&&idx!==-1&&idx!==active)return false;
 if(idx!==-1){
  active=idx;const p=board.paths[idx],j=p.indexOf(v);
  if(j!==p.length-1){
   if(held&&j!==p.length-2)return false;
   push();p.length=j+1;tune(370,180,.08)
  }
  refresh();return true;
 }
 if(active===null||board.linked(active)){if(!held)refresh('먼저 물고기를 눌러 주세요');return false}
 const end=board.paths[active].at(-1);
 if(!board.adjacent(end,v)){if(!held)refresh('상하좌우로 한 칸씩 이으세요');return false}
 push();
 if(!board.advance(active,v)){historyStack.pop();if(!held)refresh('다른 물길과 산호는 지나갈 수 없어요');return false}
 if(board.linked(active)){tune(550,1350,.25,'sine');active=null;drag=null}
 else tune(260+active*60,460+active*65,.09,'sine');
 refresh();return true;
}
function hint(){
 if(trip)return;
 let i=board.paths.findIndex((p,i)=>p.some((v,j)=>v!==board.solution[i][j]));
 if(i!==-1){
  const p=board.paths[i],at=p.findIndex((v,j)=>v!==board.solution[i][j]);
  marked=p[at-1];refresh((i+1)+'번 물길을 노란 칸까지 줄여 보세요');return
 }
 i=board.paths.findIndex((p,i)=>!board.linked(i));
 if(i===-1){refresh('빈칸 없이 완벽해요!');return}
 active=i;marked=board.solution[i][board.paths[i].length];refresh((i+1)+'번을 노란 칸으로 이으세요');
}
function point(e){
 const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left-canvas.clientLeft)*board.n/canvas.clientWidth,y=(e.clientY-r.top-canvas.clientTop)*board.n/canvas.clientHeight;
 return x<0||x>=board.n||y<0||y>=board.n?-1:Math.floor(y)*board.n+Math.floor(x);
}
canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||trip||!board)return;
 showCursor=false;if(e.isTrusted)canvas.setPointerCapture(e.pointerId);
 const v=point(e);if(select(v)&&active!==null)drag=e.pointerId;
};
canvas.onpointermove=e=>{
 if(drag!==e.pointerId||active===null||trip)return;
 const v=point(e),n=board.n;let a=board.paths[active].at(-1);
 if(v<0||a===v)return;
 if(v%n!==a%n&&Math.floor(v/n)!==Math.floor(a/n))return;
 let delta=Math.sign(v-a)*(v%n===a%n?n:1);
 while(a!==v&&drag!==null){a+=delta;if(!select(a,true))break}
};
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
function shortcut(e){
 if(!board||trip)return;
 if(e.code==='KeyZ'||e.code==='Backspace'){e.preventDefault();undo();return}
 if(e.code==='KeyH'){hint();return}
 if(e.code==='KeyG'){send();return}
 const d=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.code);
 if(d>=0){
  e.preventDefault();canvas.focus({preventScroll:true});showCursor=true;
  const v=cursor+[-board.n,1,board.n,-1][d];
  if(v>=0&&v<board.n**2&&board.adjacent(cursor,v))cursor=v;
  draw();
 }else if((e.code==='Space'||e.code==='Enter')&&document.activeElement===canvas){e.preventDefault();select(cursor)}
}
function send(){
 if(!complete()||trip||finished)return;
 trip=true;marked=null;drag=null;showCursor=false;tune(220,760,.5,'sine');
 const t0=performance.now();
 $('msg').textContent='새집으로 헤엄치는 중!';
 function swim(now){
  const t=reduce.matches?1:Math.min(1,Math.max(0,(now-t0)/1550));
  draw(t);
  if(t<1){fx=requestAnimationFrame(swim);return}
  let pct=board.percent(),score=pct===100?3:pct>=80?2:1;
  if(free){
   points++;updateBest(points);finished=true;modal('이사 완료!','<div class="award">'+stars(score)+'</div><p>수조 '+points+'개 완료 · 물길 '+pct+'%<br>무한 최고 '+record+'개</p>');
   action('다음 수조',()=>{dialog.close();round++;roundSeed=1+Math.floor(Math.random()*4294967293);loadBoard()},true);
   action('인증서 보기',certificate);action('단계 선택',menu);
  }else finish(score,board.count+'마리 이사 완료 · 물길 '+pct+'%<br>'+(pct===100?'빈칸 없이 꽉 채웠어요!':'빈칸까지 채우면 별 3개예요.'));
 }
 swim(t0)
}
$('retry').onclick=()=>loadBoard();$('hint').onclick=hint;$('undo').onclick=undo;$('send').onclick=send;
Promise.all([reef.decode(),document.fonts.ready]).then(()=>init({
 key:'reef-route-v1',unit:'개',win:'이사 완료!',cert:'수족관 이사 인증서',freeName:'무한 수족관',
 names:['첫 이삿날','조개 정원','산호 골목','해초 숲','바다 동굴','버블 터널','다섯 친구','깊은 바다','달빛 바위','산호 왕국'],
 color:'#6df2de',ranks:['물고기 길잡이','산호 마을 설계사','바닷길의 달인'],note:'물고기 친구들을 무사히 새집에 데려다주었어요.',
 explain:'매번 새로운 수조에 도전하세요.<br>한 번에 이어서 이사를 마친 수조 수가 기록돼요.',
 help:'<p><b>물고기와 같은 번호의 성을 이으세요.</b><br>물고기부터 상하좌우로 드래그하거나 한 칸씩 누르세요. 다른 길과 산호는 피하세요.</p><p>물길을 누르면 그 칸까지 줄어요. 모든 물길을 이은 뒤 이사 시작을 누르세요.</p><p><b>물길을 100% 채우면 별 3개</b><br>80% 이상은 2개, 그 아래는 1개예요. 막히면 힌트로 한 가지 풀이를 볼 수 있어요.</p><p>방향키로 이동 · 스페이스로 선택<br>Z 한 칸 취소 · H 힌트 · G 이사 시작</p>'
}));
