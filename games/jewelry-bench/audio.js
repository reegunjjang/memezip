'use strict';
/* 모든 소리는 여기서 바로 합성한다 */
const Snd=(()=>{
  let ac,out,noise,mute=false,ultra,rub,timer,beat=0,play=false;
  function boot(){
    if(!ac){
      const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
      ac=new C();out=ac.createGain();out.gain.value=mute?0:.8;
      const lim=ac.createDynamicsCompressor();out.connect(lim).connect(ac.destination);
      noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    }
    if(ac.state==='suspended')ac.resume().catch(()=>{});
  }
  const ok=()=>ac&&!mute;
  function tone(f,t,dur,vol,type='sine',to){
    const o=ac.createOscillator(),a=ac.createGain(),n=ac.currentTime+t;
    o.type=type;o.frequency.setValueAtTime(f,n);if(to)o.frequency.exponentialRampToValueAtTime(to,n+dur);
    a.gain.setValueAtTime(0.0001,n);a.gain.exponentialRampToValueAtTime(Math.max(.0002,vol),n+.004);a.gain.exponentialRampToValueAtTime(.0001,n+dur);
    o.connect(a).connect(out);o.start(n);o.stop(n+dur+.02);
  }
  function hiss(t,dur,vol,f,q=1,type='bandpass'){
    const s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain(),n=ac.currentTime+t;
    s.buffer=noise;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;
    a.gain.setValueAtTime(Math.max(.0002,vol),n);a.gain.exponentialRampToValueAtTime(.0001,n+dur);
    s.connect(b).connect(a).connect(out);s.start(n,Math.random()*.8);s.stop(n+dur+.02);
  }
  /* 계속 나는 소리: 세척기 울림, 버프 문지르기 */
  function loop(make){let v=null;return{level(x){if(!ac)return;if(x>0&&!v)v=make();if(v){v.g.gain.setTargetAtTime(x,ac.currentTime,.06);v.tick&&v.tick(x)}},stop(){if(!v)return;const w=v;v=null;w.g.gain.setTargetAtTime(0,ac.currentTime,.05);setTimeout(()=>w.s.forEach(n=>n.stop()),350)}}}
  ultra=loop(()=>{const g=ac.createGain();g.gain.value=0;const s=[[98,.5,'sawtooth'],[147.5,.22,'sawtooth'],[2950,.05,'sine'],[3010,.05,'sine']].map(([f,v,t])=>{const o=ac.createOscillator(),a=ac.createGain();o.type=t;o.frequency.value=f;a.gain.value=v;o.connect(a).connect(g);o.start();return o});
    const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3400;g.connect(lp).connect(out);return{g,s,tick:x=>s[0].frequency.setTargetAtTime(94+x*90,ac.currentTime,.1)}});
  rub=loop(()=>{const g=ac.createGain();g.gain.value=0;const n=ac.createBufferSource();n.buffer=noise;n.loop=true;const b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=2400;b.Q.value=.8;n.connect(b).connect(g).connect(out);n.start();return{g,s:[n]}});
  /* 태엽 오르골풍 배경 음악 */
  const tune=[76,0,79,83,0,79,81,0,76,0,74,71,0,74,76,0, 72,0,76,79,0,76,78,0,74,0,71,74,69,0,71,0], bass=[52,59,57,54,48,55,50,47];
  const hz=m=>440*2**((m-69)/12);
  function step(){
    if(!play||!ok()||ac.state!=='running'||document.hidden)return;
    const m=tune[beat%32];if(m){tone(hz(m),0,.9,.035);tone(hz(m+12),0,.35,.012)}
    if(beat%4===0)tone(hz(bass[(beat/4|0)%8]),0,1.1,.04,'triangle');beat++;
  }
  return{
    boot,
    get mute(){return mute},
    set mute(v){mute=v;if(out)out.gain.setTargetAtTime(v?0:.8,ac.currentTime,.02)},
    get state(){return ac?ac.state:'none'},
    music(v){play=v;if(v&&!timer)timer=setInterval(step,235);if(!v&&timer){clearInterval(timer);timer=0}},
    tap(p=.5){if(!ok())return;const f=1500+p*500;tone(f,0,.16,.12+.16*p,'triangle');tone(f*2.76,0,.1,.07+.08*p);tone(f*5.4,0,.05,.05);hiss(0,.03,.35*p+.1,3200);tone(170,0,.07,.25*p,'sine',90)},
    shrink(){if(!ok())return;tone(320,0,.18,.12,'square',180);hiss(0,.12,.12,900)},
    click(){if(!ok())return;hiss(0,.018,.5,5200,2);tone(2100,0,.05,.14,'square');hiss(.05,.02,.4,3600,2);tone(1500,.05,.07,.12,'triangle')},
    drop(){if(!ok())return;tone(2600,0,.12,.1);tone(3900,.02,.16,.07);hiss(0,.02,.2,4500)},
    crack(){if(!ok())return;hiss(0,.2,.7,4200,.6);tone(900,0,.12,.2,'sawtooth',180);[0,.05,.09].forEach((t,i)=>tone(4200-i*700,t,.08,.1,'square'))},
    clank(){if(!ok())return;tone(640,0,.3,.15,'triangle');tone(1710,0,.2,.1);hiss(0,.05,.3,2400)},
    burn(){if(!ok())return;hiss(0,.6,.45,5200,.5,'highpass');tone(220,0,.25,.12,'sawtooth',90)},
    nope(){if(!ok())return;tone(240,0,.13,.12,'square',190);tone(190,.12,.16,.12,'square',140)},
    sparkle(i=0){if(!ok())return;const f=hz([88,91,95,98,100,103][i%6]);tone(f,0,.35,.07);tone(f*2,.03,.25,.035)},
    step(){if(!ok())return;[76,83,88].forEach((m,i)=>tone(hz(m),i*.08,.5,.1,'triangle'))},
    chime(){if(!ok())return;[72,76,79,84,88,91].forEach((m,i)=>{tone(hz(m),i*.1,1.3,.11);tone(hz(m)*2.76,i*.1,.5,.025)})},
    coin(){if(!ok())return;tone(hz(83),0,.09,.08,'square');tone(hz(88),.08,.3,.08,'square')},
    fail(){if(!ok())return;[67,64,60,55].forEach((m,i)=>tone(hz(m),i*.17,.35,.12,'triangle'))},
    ui(){if(!ok())return;tone(720,0,.06,.08,'triangle',900)},
    ultra:v=>ultra.level(ok()?v:0),rub:v=>rub.level(ok()?v:0),quiet(){ultra.stop();rub.stop()}
  };
})();
