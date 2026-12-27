"use strict";
const courses=[
  // name, distance, cruising speed, seconds, spacing, sky
  ['첫눈 언덕',350,16,29,34,0],
  ['솔잎 고개',440,17,32,32,0],
  ['빙하 계곡',510,18,34,31,1],
  ['구름 능선',590,19,37,29,0],
  ['노을 협곡',660,20,39,28,1],
  ['달빛 숲',710,21,40,27,2],
  ['은하수 길',770,22,41,26,2],
  ['새벽 절벽',840,23,43,25,1],
  ['칼바람 봉',900,24,43,24,0],
  ['폭풍 정상',1000,25,45,23,2]
].map(([name,length,speed,time,gap,sky],i)=>({name,length,speed,time,gap,sky,id:i,rank:['초급','초급','중급','중급','중급','야간','야간','상급','최상급','최상급 보스'][i]}));
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const pad=n=>String(n).padStart(2,'0');
function randomSeed(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
function skierX(o,t){return o.x+(o.type==='skier'?Math.sin(o.phase+t*1.64)*.19:0)}
class Run{
 constructor(id,noise){
  this.free=id===-1;
  this.info=this.free?{id:-1,name:'무한 활강',length:Infinity,speed:18,time:Infinity,sky:0}:courses[id];
  this.noise=noise;this.rng=randomSeed(this.free?Math.floor(Math.random()*1e7):331+id*37);
  this.objects=[];this.next=64;this.row=0;this.t=0;this.x=0;this.v=0;this.d=0;this.speed=7;
  this.left=this.info.time;this.hits=0;this.tricks=0;this.bonus=0;this.boost=0;
  this.air=0;this.duration=0;this.turns=0;this.cool=0;this.ice=0;this.stun=0;this.flash=0;this.msg='';this.until=0;
  this.generate();
 }
 get level(){return this.free?Math.min(12,Math.floor(this.d/260)+1):this.info.id}
 get sky(){return this.free?Math.floor(this.d/650)%3:this.info.sky}
 get height(){return this.air>0?4*(this.air/this.duration)*(1-this.air/this.duration):0}
 get score(){return Math.floor(this.d)*10+this.bonus}
 get stars(){return this.win?1+Number(!this.hits)+Number(this.tricks>0):0}
 generate(){
  while(this.next<this.d+210&&this.next<this.info.length-23){
   const i=this.row++,d=this.next,r=this.rng,L=this.level;
   const add=(type,x)=>this.objects.push({type,x,d,phase:r()*6.28,done:false});
   const lane=[-.62,0,.62],a=(i===0||i%4===0)?1:Math.floor(r()*3);
   const b=(a+(r()<.5?1:2))%3,c=3-a-b;
   if(i%5===1){
    add('ramp',i===1?0:lane[a]);
    if(L>=4)add('man',lane[b]);
   }else{
    let main=i%4===0?'man':i%4===2?'skier':i%3===0?'ice':'man';
    if(L>=8&&i%7===5)main='wall';
    add(main,lane[a]);
    if(L>=3&&i>1&&(L>=8||i%3===0||r()<.33))add(r()<.35?'skier':'man',lane[b]);
    if(i%2===0||L>=6)add('bolt',lane[c]);
   }
   this.next+=this.free?Math.max(22,32-L):this.info.gap;
  }
  while(this.objects.length&&this.objects[0].d<this.d-16)this.objects.shift();
 }
 say(msg,color='#fff',seconds=.84){this.msg=msg;this.color=color;this.until=this.t+seconds}
 jump(){
  if(this.air>0&&this.turns===1&&this.air>this.duration*.39&&this.air<this.duration-.09){
   this.turns=2;this.flipAt=this.duration-this.air;this.noise('air');this.say('720° 회전!','#ffe240');return
  }
  if(this.cool>0||this.stun>.4||this.air>0)return;
  this.air=this.duration=.78;this.turns=0;this.noise('air');
 }
 contact(o){
  o.done=true;
  const dx=Math.abs(this.x-skierX(o,this.t)),type=o.type;
  const reach={man:.205,skier:.205,wall:.32,ice:.31,bolt:.19,ramp:.27}[type];
  if(dx>reach)return;
  if(type==='bolt'){
   o.taken=true;this.boost=Math.max(this.boost,1.55);this.bonus+=150;this.noise('bolt');this.say('가속!  +150','#ffec43',.66);
  }else if(type==='ramp'){
   if(this.height>.48)return;
   this.air=this.duration=1.37;this.turns=1;this.ice=0;
   this.noise('ramp');this.say('360°  ·  한 번 더 점프!','#ffea38',.88);
  }else if(this.height<(type==='ice'?.06:.27)&&!this.stun){
   this.hits++;this.boost=0;this.speed*=.35;this.stun=.68;this.flash=.34;this.left-=1.5;
   if(type==='ice'){this.ice=1.2;this.v=this.v|| (this.x>0?-.7:.7)}
   this.say((type==='ice'?'미끌!':'쿵!')+(this.free?'  ♥ −1':'  −1.5초'),'#ff9470');
   this.noise('hit');
  }
 }
 update(dt,axis){
  if(this.done)return;
  this.t+=dt;this.left-=dt;
  for(const key of ['boost','ice','stun','flash','cool'])this[key]=Math.max(0,this[key]-dt);
  if(this.air>0){
   this.air=Math.max(0,this.air-dt);
   if(!this.air){
    if(this.turns){
     this.tricks++;this.bonus+=this.turns*500;this.boost=1.1;this.noise('bolt');
     this.say(this.turns*360+'° 착지!  +'+this.turns*500,'#fff275',.68)
    }else this.noise('land');
    this.turns=0;this.cool=.24;
   }
  }
  const cruise=this.free?Math.min(29,18+this.d/260):this.info.speed;
  this.speed+=((this.boost?1.27:1)*cruise-this.speed)*dt*(this.stun?.74:2.3);
  this.v+=(axis*1.65-this.v)*dt*(this.ice?1.6:this.air?6:12);
  this.x=clamp(this.x+this.v*dt,-.88,.88);
  this.d=Math.min(this.info.length,this.d+dt*this.speed);
  this.generate();
  for(const o of this.objects){if(o.d>this.d)break;if(!o.done)this.contact(o)}
  if(this.left<=0||this.free&&this.hits>=3||this.d>=this.info.length){
   this.done=true;this.win=!this.free&&this.left>0;this.noise(this.win?'win':'hit')
  }
 }
}
