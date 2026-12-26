'use strict';
// The lane is 360 units wide. Vertical flight uses a separate scale on tall screens.
class Run {
  static seconds=[20,21,22,23,25,26,28,30,32,35];
  static names=['맑음, 가끔 똥','두 배로 조심','통통 튀는 똥','바운스 주의보','옆바람 습격','돌풍 특보','메가 똥 출현','초대형 소나기','폭풍 속으로','최후의 똥비'];
  constructor(level,emit=()=>{},rng=Math.random){
    this.level=level;
    this.duration=level?Run.seconds[level-1]:Infinity;
    this.emit=emit;this.rand=rng;
    this.t=0;this.avoided=0;this.x=180;this.dir=1;this.walk=0;
    this.roll=0;this.cool=0;this.shield=0;this.items=[];
    this.next=.16;this.gift=4.6;this.big=2.6;this.n=0;
    this.finished=false;this.cleared=false;
  }
  get intensity(){return this.level||Math.min(14,3+this.t/5)}
  dash(dir){
    if(this.cool>0||this.finished)return;
    if(dir)this.dir=dir;
    if(this.x<22)this.dir=1;
    if(this.x>338)this.dir=-1;
    this.cool=1.3;this.roll=.29;
    this.emit('dash',this.x);
  }
  spawn(kind){
    const power=kind==='roll'||kind==='umbrella',mega=kind==='mega';
    const r=mega?31:power?12:kind==='bounce'?12:10;
    let x=r+this.rand()*(360-2*r),vx=0;
    const d=this.intensity;
    if(!power&&this.n%4===1)x=Math.max(r,Math.min(360-r,this.x+(this.rand()-.5)*16));
    if(mega)x=Math.max(36,Math.min(324,this.x+(this.rand()-.5)*74));
    if(kind==='wind')vx=(x<180?1:-1)*(62+this.rand()*35);
    const speed=power?132:(mega?225:138+13*d+this.rand()*46);
    this.items.push({kind,power,x,y:-400-r,vx,vy:speed,r,warning:mega?.85:0,bounced:false});
    if(mega)this.emit('warn',x);
  }
  step(dt,dir,target=null){
    if(this.finished)return;
    const was=this.t;
    this.t=Math.min(this.duration,this.t+dt);
    dt=this.t-was;
    const d=this.intensity;
    this.shield=Math.max(0,this.shield-dt);
    this.cool=Math.max(0,this.cool-dt);
    if(this.roll>0){
      this.x+=this.dir*333*Math.min(this.roll,dt);this.roll=Math.max(0,this.roll-dt);
    }else{
      const v=dt*194;
      const dx=target!==null?Math.max(-v,Math.min(v,target-this.x)):dir*v;
      if(dx){this.dir=Math.sign(dx);this.walk+=dt}else this.walk=0;
      this.x+=dx;
    }
    this.x=Math.max(12,Math.min(348,this.x));
    if(this.t>=this.next){
      let kind='plain';this.n++;
      if(d>=5&&this.n%4===2)kind='wind';
      else if(d>=3&&this.n%4===3)kind='bounce';
      this.spawn(kind);
      this.next+=Math.max(.21,.70-.046*d)*(.8+this.rand()*.38);
    }
    if(this.t>=this.gift){
      this.spawn(this.gift<5||this.rand()<.5?'umbrella':'roll');
      this.gift+=6+this.rand()*3;
    }
    if(d>=7&&this.t>=this.big&&this.duration-this.t>2.6){
      this.spawn('mega');this.big=this.t+Math.max(3.3,8.1-d*.34)+this.rand();
    }
    for(const a of this.items){
      if(a.warning>0){a.warning-=dt;continue}
      a.x+=dt*a.vx;
      if(a.x<a.r||a.x>360-a.r){
        a.x=Math.min(360-a.r,Math.max(a.r,a.x));a.vx*=-1;
      }
      a.y+=a.vy*dt;
      if(a.bounced)a.vy+=720*dt;
      else a.vy+=dt*(a.power?48:112);
      const near=Math.abs(a.x-this.x)<a.r*.92+9;
      if(near&&a.y+a.r*.85>=-22&&a.y-a.r*.76<=0){
        if(a.power){
          this.shield=a.kind==='roll'?2.5:4;this.emit('pickup',this.x);a.dead=true;
        }else if(this.shield>0||this.roll>0){
          this.emit('block',a.x);a.dead=true;this.avoided++;
        }else{
          this.finished=true;this.cause=a.kind;this.emit('hit',this.x);return;
        }
      }
      if(!a.dead&&a.y>=-a.r*.82){
        if(a.kind==='bounce'&&!a.bounced){
          a.bounced=true;a.y=-a.r;a.vy=-295;a.vx=(a.x<180?1:-1)*103;
          this.emit('bounce',a.x);
        }else{
          if(!a.power){this.avoided++;this.emit('splat',a.x)}
          a.dead=true;
        }
      }
    }
    this.items=this.items.filter(a=>!a.dead);
    if(this.t>=this.duration){this.finished=true;this.cleared=true;this.emit('clear',this.x)}
  }
}
