'use strict';
const city=new Image(),cars=new Image(),dirs=['북쪽','동쪽','남쪽','서쪽'],keys=['↑','→','↓','←'];
let state,traffic,frame,flash,begin;
city.src='street.png?v=411532aa';cars.src='car.png?v=411532aa';
function restart(){
 cancelAnimationFrame(frame);traffic=null;flash=null;
 state=rush(stage,free,free?Math.floor(Math.random()*1e9):stage*700);
 $('unit').textContent=free?'통과 차량':'처리 차량';
 $('pads').replaceChildren(...dirs.map((dir,i)=>{const t=document.createElement('button');t.onclick=()=>go(i);t.id='lane'+i;return t}));
 draw();hud();
}
function colorTime(t){return t===1?'#ff5b4a':t===2?'#ffcd3f':'#fef8dc'}
function hud(){
 const s=state;
 $('score').textContent=free?s.passed+'대':s.passed+s.faults+' / '+s.goal;
 $('life').innerHTML='♥'.repeat(Math.max(0,3-s.faults))+'<span class="dim">'+'♥'.repeat(Math.min(3,s.faults))+'</span>';
 $('future').innerHTML='다음 진입 <b>'+(s.next.map(c=>keys[c.lane]+(c.type===8?' 구급차':c.type===7?' 트럭':dirs[c.lane])).join('　')||'진입 끝')+'</b>';
 const urgent=s.lanes.findIndex(q=>q.length&&q[0].due===s.turn+1);
 $('msg').className=urgent>=0||flash?'warn':'';
 $('msg').textContent=flash?'빵빵! 기다리던 차가 떠났어요':urgent>=0?dirs[urgent]+' 대기 한계! 지금 보내세요':s.turn?'남은 턴이 짧은 쪽부터 보내세요':'신호를 눌러 차를 보내세요';
 s.lanes.forEach((q,i)=>{
  let target=$('lane'+i),time=q[0]?.due-s.turn;
  target.disabled=!q.length;target.className=time<=2?'urgent':'';
  target.innerHTML='<b>'+keys[i]+'</b><span>'+dirs[i]+' 신호<small>'+(q.length?time+'턴 남음':'차량 없음')+'</small></span>';
 });
}
function go(i){
 if(finished||dialog.open||!state.lanes[i].length||traffic)return;
 const {group,honks}=state.move(i);
 flash=honks.length;traffic={i,group};begin=performance.now();
 if(flash)tune(220,165,.35,'square',.04);else{tune(610,840,.12);tune(130,55,.39,'sawtooth',.022)}
 if(free)updateBest(state.passed);
 hud();draw(reduce.matches?begin+600:begin);
}
function draw(now=0){
 g.drawImage(city,0,0);
 const t=traffic?Math.max(0,Math.min(1,(now-begin)/(reduce.matches?60:540))):1;
 for(let i=0;i<4;i++){
  const q=state.lanes[i],active=traffic?.i===i;
  g.save();g.translate(160,160);g.rotate(i*Math.PI/2);g.translate(-160,-160);
  const car=(type,y)=>{g.fillStyle='#21263d82';g.fillRect(135,y+3,20,33);g.drawImage(cars,type*24,0,24,36,131,y,24,36)};
  if(active)traffic.group.forEach((carObj,j)=>car(carObj.type,Math.round(54-35*j+355*t*t*.4+355*t*.6)));
  q.slice(0,3).forEach((obj,j)=>car(obj.type,Math.round(54-j*35-(active?traffic.group.length*35*Math.max(0,1-t*1.5):0))));
  g.fillStyle=ink;g.fillRect(102,92,21,28);g.fillRect(108,117,10,4);
  for(let k=0;k<2;k++){
   g.fillStyle=k?(active?'#30ff97':'#26524c'):active?'#5a414a':'#ff4d44';g.beginPath();g.arc(112,100+12*k,4.6,0,7);g.fill()
  }
  g.restore();
  if(q.length){
   let [x,y]=[[89,56],[264,89],[231,264],[56,231]][i];
   g.fillStyle=ink;g.fillRect(x-21,y-11,42,23);g.fillStyle=colorTime(q[0].due-state.turn);g.fillRect(x-19,y-9,38,18);
   g.fillStyle=ink;g.font='12px Bit';g.textAlign='center';g.fillText(dirs[i][0]+' '+q.length+'대',x,y+5);
  }
 }
 if(traffic){
  if(t>=1){
   traffic=null;
   if(state.won||state.lost){
    const s=state;
    finish(s.won?3-s.faults:0,'통과 '+s.passed+'대 · 경적 '+s.faults+'회<br>'+(free?'무한 최고 '+record+'대':s.won?stage===10?'모든 출퇴근길을 지켰어요!':'다음 교차로가 열렸어요.':'1턴 남은 차를 먼저 보내세요.'));
   }
  }else frame=requestAnimationFrame(draw);
 }
}
function shortcut(e){
 const i=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','KeyW','KeyD','KeyS','KeyA'].indexOf(e.code);
 if(i>=0){e.preventDefault();go(i%4)}
}
canvas.onclick=e=>{
 const box=canvas.getBoundingClientRect(),x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2;
 if(Math.max(Math.abs(x),Math.abs(y))<box.width*.10)return;
 go(Math.abs(x)>Math.abs(y)?x>0?1:3:y>0?2:0);
};
Promise.all([document.fonts.ready,city.decode(),cars.decode()]).then(()=>init({
 key:'rush-junction-1',names:['등교 시간','택배 오는 날','응급 출동','장날 아침','점심 대란','빗길 출근','막차 직전','퇴근 행렬','금요일 밤','연휴 전날'],
 freeName:'끝없는 퇴근길',unit:'대',win:'교통 정리 완료!',lose:'경적 세 번! 정체 발생',explain:'경적이 세 번 울릴 때까지 최대한 많은 차를 보내세요. 시간이 갈수록 대기 여유가 줄어들어요.',
 cert:'교차로 지휘 인증서',color:'#ffd047',ranks:['신입 신호수','교통 정리 달인','출퇴근길 해결사'],note:'막힌 길을 시원하게 뚫은 공로를 인정합니다.',
 help:'<p><b>신호 한 번이 한 턴!</b><br>차가 기다리는 쪽의 신호를 누르면 앞에서 두 대까지 직진해요. 트럭은 단독으로 지나가고 구급차는 대기 시간이 짧아요.</p><p><b>1턴 남으면 지금 보내세요.</b><br>대기 시간이 끝난 차는 경적을 울리고 떠나요. 경적이 0번이면 별 3개, 1번이면 2개, 2번이면 1개예요. 세 번 울리면 실패!</p><p>도로를 직접 눌러도 돼요.<br>방향키 또는 WASD로 신호 선택 · R 재도전</p>'
}));
