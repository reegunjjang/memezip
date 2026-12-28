'use strict';
// Reverse a section of a full-board walk, preserving adjacency, then split it into routes.
function lagoon(level,seed){
 let initial=seed||level*1341;
 const rng=n=>{initial=(Math.imul(initial,1664525)+1013904223)>>>0;return Math.floor(initial*n/4294967296)};
 const d=seed?Math.min(10,level+1):level,n=d<4?5:d<8?6:7,count=d<=2?3:d<=6?4:5;
 function adjacent(i,j){return Math.abs(i%n-j%n)+Math.abs(Math.floor(i/n)-Math.floor(j/n))===1}
 let solution,rocks;
 if(!seed&&level===1){
  solution=[[0,1,2,7,8,9],[5,10,11,12,13,14],[15,20,21,22,17,18,19,24]];
  rocks=[3,4,6,16,23];
 }else{
  const order=Array.from({length:n*n},(_,i)=>Math.floor(i/n)%2?i+n-1-2*(i%n):i);
  for(let pass=0;pass<140;pass++){
   if(rng(2))order.reverse();
   let options=[];
   for(let j=2;j<order.length;j++)if(adjacent(order[0],order[j]))options.push(j);
   if(options.length){let size=options[rng(options.length)];order.unshift(...order.splice(0,size).reverse())}
  }
  const blocks=rng(count);
  let bestScore=-1;
  for(let trial=0;trial<40;trial++){
   let sizes=Array(count).fill(4),gaps=Array(count-1).fill(0);
   for(let j=0;j<blocks;j++)gaps[rng(gaps.length)]++;
   for(let j=count*4+blocks;j<n*n;j++)sizes[rng(count)]++;
   let t=0,paths=[],reef=[],score=0;
   for(let j=0;j<count;j++){
    const p=order.slice(t,t+sizes[j]);t+=sizes[j];paths.push(p);
    const a=p[0],b=p.at(-1),dist=Math.abs(a%n-b%n)+Math.abs(Math.floor(a/n)-Math.floor(b/n));
    score+=Math.min(dist,5)-(dist===1?20:0);
    if(gaps[j]){reef.push(...order.slice(t,t+gaps[j]));t+=gaps[j]}
   }
   if(score>bestScore){bestScore=score;solution=paths;rocks=reef}
  }
  for(let p of solution)if(rng(2))p.reverse();
 }
 const paths=solution.map(p=>[p[0]]),homes=solution.map(p=>p.at(-1));
 const linked=i=>paths[i].at(-1)===homes[i];
 const capacity=n*n-rocks.length;
 const used=()=>paths.reduce((s,p)=>s+p.length-1,0);
 const percent=()=>Math.floor(used()*100/(capacity-count));
 function advance(i,v){
  let path=paths[i];
  if(v<0||v>=n*n||!adjacent(path.at(-1),v))return false;
  if(v===path.at(-2)){path.pop();return true}
  if(linked(i)||rocks.includes(v)||paths.some(p=>p.includes(v))||(homes.includes(v)&&homes[i]!==v))return false;
  path.push(v);return true;
 }
 return {n,count,solution,rocks,paths,homes,linked,percent,advance,adjacent};
}
if(typeof module!=='undefined')module.exports=lagoon;
