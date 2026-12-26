'use strict';
const Jobs=['재택급 인턴석','복사기 옆 신입','창가 막내 사원','탕비실 앞 사원','낮은 파티션 대리','복도 쪽 대리','팀장 옆 과장','회의실 유리벽 앞','임원실 문 앞','부장님 앞 오픈오피스'];
class Shift{
  constructor(level,random=Math.random){
    this.level=level;
    this.duration=(17+level)*1000;
    this.goal=[3200,4200,5000,5700,6400,7100,7700,8300,9000,9800][level-1];
    this.elapsed=this.cash=this.hides=this.clicks=0;
    this.working=false;
    this.last=-500;
    this.bonus=Math.floor(random()*4);
    this.events=[];
    const types=['check','cough','return','check','cough','return','check','check','return'];
    const count=3+Math.floor(level*.6);
    const slot=(this.duration-1950)/count;
    if(level>3){
      // Keep the opening cue familiar, mix the later patrols.
      for(let i=count-1;i>1;i--){
        const j=1+Math.floor(random()*i);
        [types[i],types[j]]=[types[j],types[i]]
      }
    }
    const warn=1150-70*level;
    for(let i=0;i<count;i++){
      const k=types[i];
      let start=Math.round(1750+slot*(i+random()*.08));
      const add=(mode,length,kind=k)=>{
        this.events.push({mode,kind,start,end:start+length,index:i});start+=length
      };
      if(k==='cough'){add('approach',345);add('cough',1050);continue}
      add('warn',warn);
      if(k==='return'){add('turn',430);add('warn',340,'back')}
      add('danger',300);add('safe',530+Math.floor(random()*170));add('leave',300);
    }
    this.cursor=0;this.event=null;this.result=null
  }
  tick(dt){
    if(this.result)return;
    this.elapsed=Math.min(this.duration,this.elapsed+dt);
    let ev=this.events[this.cursor];
    while(ev&&this.elapsed>=ev.end){
      if(ev.mode==='danger'){
        if(!this.working){this.result='caught';return}
        this.hides++;
      }
      ev=this.events[++this.cursor]
    }
    this.event=ev&&this.elapsed>=ev.start?ev:null;
    if(this.event?.mode==='safe'&&!this.working){this.result='caught';return}
    if(this.elapsed>=this.duration)this.result=this.cash>=this.goal?'win':'short'
  }
  swap(){
    if(this.result)return;
    this.working=!this.working;
    if(!this.working&&this.event?.mode==='safe')this.result='caught'
  }
  earn(app){
    if(this.result||this.working||this.elapsed-this.last<125)return 0;
    this.last=this.elapsed;
    const gain=app===this.bonus?150:100;
    this.cash+=gain;
    if(++this.clicks%5===0)this.bonus=(this.bonus+1+(this.clicks%3))%4;
    return gain
  }
  get stars(){return this.result!=='win'?0:this.cash>=this.goal*1.5?3:this.cash>=this.goal*1.2?2:1}
}
