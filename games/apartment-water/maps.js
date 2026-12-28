'use strict';
const Districts=(()=>{
const names=['첫 급수 작전','꼬인 골목길','잠긴 밸브','세 갈래 배관','수상한 샛길','언덕 위 아파트','두 개의 밸브','아침 샤워 대란','복잡한 지하실','전 동 급수 작전'];
// A path is a row-major list of adjacent cells. Joined paths share their junction.
const layouts=[
 [2,[[10,11,6,7,2,3,4],[11,16,17,18,23,24]],[],0],
 [3,[[15,16,11,10,5,6,7,2,3,8,9],[16,17,22,23,24]],[],2],
 [2,[[5,6,1,2,3,4],[6,11,16,21,22,17,18,19]],[11],2],
 [4,[[10,11,12,7,6,1,2,3,4],[12,13,14],[11,16,15,20,21,22,23,24]],[22],1],
 [3,[[20,21,16,11,6,7,2,3,4],[11,12,13,8,9],[13,18,23,24]],[16],5],
 [5,[[12,13,7,1,2,3,9,10,11],[13,14,20,21,22,23],[20,19,25,31,32,33,34,35]],[7],3],
 [4,[[18,19,13,14,8,2,3,4,5],[14,15,16,17],[19,25,26,32,33,27,28,29]],[8,15],5],
 [5,[[6,7,8,2,3,4,5],[8,14,13,19,20,21,15,16,17],[21,22,23],[19,18,24,30,31,32,33,34,35]],[14,32],4],
 [4,[[24,25,26,20,19,13,7,8,2,3,4,5],[8,9,10,11],[20,21,22,16,17],[26,32,33,34,35]],[13,9],6],
 [5,[[12,13,7,1,2,3,4,5],[13,14,15,9,10,11],[15,16,17],[14,20,19,25,26,27,21,22,28,29],[25,31,32,33,34,35]],[7,10,32],4]
];
function next(i,d,n){
 const x=i%n+[0,1,0,-1][d],y=Math.floor(i/n)+[-1,0,1,0][d];
 return (x<0||x>=n||y<0||y>=n)?-1:x+y*n;
}
function turn(m){return (m*2&15)|(m>>3)}
function build(stage,seed){
 let z=seed||stage*789;
 function rand(n){z=(Math.imul(z,1664525)+1013904223)>>>0;return Math.floor(z/4294967296*n)}
 const choose=a=>a.splice(rand(a.length),1)[0];
 const n=seed?6:stage<=5?5:6, masks=Array(n*n).fill(0);
 let paths,valves,extra,pressure;
 if(!seed)[pressure,paths,valves,extra]=layouts[stage-1];
 else{
  // Grow an acyclic network from the inlet, routing each outlet back to the tree.
  pressure=2+rand(4);extra=2+rand(6);paths=[];valves=[];
  const root=rand(n)*n,used=new Set([root+1]),ends=[5,11,17,23,29,35],count=Math.min(5,2+Math.floor(stage/2)+rand(2));
  paths.push([root,root+1]);
  for(let j=0;j<count;j++){
   const end=choose(ends),queue=[[end-1]],seen=new Set([end-1]);
   while(queue.length){
    const path=queue.shift(),tail=path.at(-1);
    if(used.has(tail)){path.forEach(x=>used.add(x));paths.push([end,...path]);break}
    const dirs=[0,1,2,3];
    while(dirs.length){
     let x=next(tail,choose(dirs),n);
     if(x>=0&&x%n>0&&x%n<n-1&&!seen.has(x)){
      seen.add(x);queue.push([...path,x]);
     }
    }
   }
  }
 }
 for(let path of paths)for(let k=1;k<path.length;k++){
  const i=path[k-1],j=path[k],d=[-n,1,n,-1].indexOf(j-i);
  masks[i]|=1<<d;masks[j]|=1<<((d+2)%4);
 }
 const indices=masks.map((_,i)=>i),straight=indices.filter(i=>[5,10].includes(masks[i]));
 if(seed)for(let j=0,max=Math.min(straight.length,1+rand(3));j<max;j++)valves.push(choose(straight));
 const empty=indices.filter(i=>!masks[i]),dummy=[];
 while(extra--&&empty.length)dummy.push(choose(empty));
 const root=paths[0][0];
 let target=0,houses=0;
 const cells=masks.map((m,i)=>{
  const cell=(kind,mask=m)=>({kind,mask,correct:m});
  if(i===root)return cell('source');
  if(m===8&&i%n===n-1)return {...cell('house'),id:++houses};
  if(!m)return dummy.includes(i)?cell('pipe',[3,6,9,12,10,5,7][rand(7)]):cell((i+Math.floor(i/n)*2)%3?'tree':'flower');
  if(m===15)return cell('cross');
  if(valves.includes(i)){target++;return {...cell('valve'),on:false}}
  let a=m;
  const rotations=seed||stage>1?rand(m===5||m===10?2:4):({2:3,3:1,16:3,17:1,18:2}[i]||0);
  for(let j=0;j<rotations;j++)a=turn(a);
  for(let j=a;j!==m;j=turn(j))target++;
  return cell('pipe',a);
 });
 if(!target){let p=cells.find(x=>x.kind==='pipe'&&x.correct);p.mask=turn(p.mask);for(let j=p.mask;j!==p.correct;j=turn(j))target++}
 return {cells,root,houses,n,pressure,name:seed?'무한 순환망':names[stage-1],target:target+Math.ceil(target/5)};
}
function scan({cells,root,n}){
 const wet=new Set([root]),leaks=[],blocked=new Set();
 let connected=0;
 for(let i of wet){
  const t=cells[i];
  if(t.kind==='house')connected++;
  if(t.kind==='valve'&&!t.on){blocked.add(i);continue}
  for(let d=0;d<4;d++)if(t.mask&(1<<d)){
   const j=next(i,d,n);
   if(j<0||!(cells[j].mask&(1<<((d+2)%4))))leaks.push({i,d});
   else wet.add(j);
  }
 }
 return {wet,leaks,connected,blocked};
}
return {names,turn,build,scan,next};
})();
if(typeof module!=='undefined')module.exports=Districts;
