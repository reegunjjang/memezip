'use strict';
function rush(level,infinite,seed){
 const s={lanes:[[],[],[],[]],turn:0,passed:0,faults:0,next:[],spawned:0,goal:infinite?Infinity:8+level*2};
 function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
 const difficulty=()=>infinite?Math.min(12,2+Math.floor(s.turn/5)):level;
 function plan(){
  const k=difficulty(),n=1+(rand(100)<12+k*3?1:0),dir=rand(4);
  for(let i=0;i<n&&s.spawned<s.goal;i++){
   const lane=i&&rand(4)===0?rand(4):dir;
   const type=k>=3&&rand(100)<(k+3)?8:k>=2&&rand(100)<10?7:rand(7);
   s.next.push({lane,type});s.spawned++;
  }
 }
 function add(lane,type,limit){
  const list=s.lanes[lane],k=difficulty();
  const due=s.turn+(limit||(type===8?2:k<4?6:k<7?5:4)+Math.floor(list.length/2));
  list.push({type,due:Math.max(due,list.at(-1)?.due||0)});
 }
 [0,1,2,3].forEach((i)=>{add(i,[2,0,4,1][i],(i+level-1)%4+1+(level===1?1:0));s.spawned++});
 if(level>1||infinite){add((5-level%4)%4,level>=3?8:7,level===2?6:4);s.spawned++}
 else {add(1,1,5);add(3,3,6);s.spawned+=2}
 plan();
 s.move=i=>{
  const list=s.lanes[i];if(!list.length)return;
  const group=list.splice(0,list[0].type===7||list[1]?.type===7?1:2);
  s.turn++;s.passed+=group.length;
  const honks=[];
  s.lanes.forEach((q,j)=>{while(q.length&&q[0].due<=s.turn){q.shift();honks.push(j);s.faults++}});
  for(let c of s.next)add(c.lane,c.type);
  s.next=[];plan();
  s.lost=s.faults>=3;
  s.won=!s.lost&&s.passed+s.faults>=s.goal;
  return {group,honks};
 };
 return s;
}
if(typeof module!=='undefined')module.exports=rush;
