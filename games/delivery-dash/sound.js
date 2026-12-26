'use strict';
const SFX=(()=>{
 let ctx=null,muted=false,engOsc=null,engGain=null,engFilter=null;
 try{muted=localStorage.getItem('deliveryDashMute')==='1'}catch{}
 function ensure(){
  if(muted)return null;
  if(!ctx){
   const AC=window.AudioContext||window.webkitAudioContext;
   if(!AC)return null;
   ctx=new AC();
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  return ctx;
 }
 function tone(freq,dur,type='triangle',vol=.12,slideTo=null,delay=0){
  const a=ensure();if(!a)return;
  const now=a.currentTime+delay;
  const o=a.createOscillator(),g=a.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,now);
  if(slideTo)o.frequency.exponentialRampToValueAtTime(Math.max(30,slideTo),now+dur);
  g.gain.setValueAtTime(.0001,now);
  g.gain.linearRampToValueAtTime(vol,now+.012);
  g.gain.exponentialRampToValueAtTime(.0001,now+dur);
  o.connect(g);g.connect(a.destination);
  o.start(now);o.stop(now+dur+.02);
 }
 function noise(dur,vol=.14,cutoff=900,delay=0){
  const a=ensure();if(!a)return;
  const now=a.currentTime+delay;
  const buf=a.createBuffer(1,Math.floor(a.sampleRate*dur),a.sampleRate);
  const data=buf.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length);
  const src=a.createBufferSource();src.buffer=buf;
  const f=a.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(cutoff,now);
  const g=a.createGain();g.gain.setValueAtTime(vol,now);g.gain.exponentialRampToValueAtTime(.001,now+dur);
  src.connect(f);f.connect(g);g.connect(a.destination);
  src.start(now);src.stop(now+dur+.02);
 }
 function startEngine(){
  const a=ensure();if(!a||engOsc)return;
  engOsc=a.createOscillator();engFilter=a.createBiquadFilter();engGain=a.createGain();
  engOsc.type='sawtooth';engOsc.frequency.value=62;
  engFilter.type='lowpass';engFilter.frequency.value=210;
  engGain.gain.value=.0001;
  engOsc.connect(engFilter);engFilter.connect(engGain);engGain.connect(a.destination);
  engOsc.start();
 }
 function setEngine(speedRatio,active){
  if(muted||!active){
   if(engGain&&ctx)engGain.gain.setTargetAtTime(.0001,ctx.currentTime,.06);
   return;
  }
  if(!engOsc)startEngine();
  if(!engOsc||!ctx)return;
  const now=ctx.currentTime;
  const freq=54+Math.max(0,speedRatio)*68;
  engOsc.frequency.setTargetAtTime(freq,now,.06);
  engFilter.frequency.setTargetAtTime(170+speedRatio*220,now,.08);
  engGain.gain.setTargetAtTime(.032+speedRatio*.028,now,.06);
 }
 function stopEngine(){setEngine(0,false)}
 function setMuted(m){
  muted=!!m;
  try{localStorage.setItem('deliveryDashMute',muted?'1':'0')}catch{}
  if(muted)stopEngine();
 }
 return{
  get muted(){return muted},
  toggle(){setMuted(!muted);if(!muted)this.click();return muted},
  setEngine,stopEngine,
  click(){tone(520,.055,'triangle',.08,680)},
  lane(){tone(240,.06,'sine',.07,340)},
  jump(){tone(260,.16,'triangle',.13,620)},
  land(){tone(130,.08,'sine',.09,75)},
  rev(){tone(95,.22,'sawtooth',.08,210);tone(142,.24,'triangle',.06,290,.03)},
  horn(){
   // Classic Korean scooter / taxi double horn
   tone(440,.11,'sawtooth',.09,440,0);tone(554,.11,'sawtooth',.08,554,0);
   tone(440,.15,'sawtooth',.09,440,.14);tone(554,.15,'sawtooth',.08,554,.14);
  },
  bumpHit(){
   tone(135,.22,'sawtooth',.16,48);noise(.2,.16,750);
  },
  crash(){
   tone(160,.24,'sawtooth',.17,42);noise(.26,.18,1100);this.horn();
  },
  coin(){
   tone(880,.08,'triangle',.11,880,0);tone(1174,.14,'triangle',.12,1318,.07);
  },
  stopOk(){
   tone(659,.09,'sine',.11,659,0);tone(880,.14,'sine',.11,880,.08);
  },
  greenBell(){
   tone(784,.1,'triangle',.12,784,0);tone(1046,.18,'triangle',.13,1046,.09);
  },
  violation(){
   tone(680,.13,'square',.1,680,0);tone(460,.2,'square',.1,440,.14);
  },
  slip(){
   noise(.18,.1,2200);tone(390,.16,'sine',.07,230);
  },
  doorbell(){
   // Delivery complete ding-dong + fanfare
   tone(784,.2,'triangle',.14,784,0);tone(659,.3,'triangle',.14,659,.18);
   tone(523,.14,'triangle',.1,523,.44);tone(659,.14,'triangle',.1,659,.54);
   tone(784,.16,'triangle',.12,784,.64);tone(1046,.34,'triangle',.14,1046,.74);
  },
  checkpoint(){
   tone(784,.14,'triangle',.13,784,0);tone(659,.2,'triangle',.13,659,.13);
   tone(1046,.22,'triangle',.12,1046,.28);
  },
  fail(){
   tone(340,.18,'sawtooth',.1,260,0);tone(250,.22,'sawtooth',.1,180,.18);tone(175,.34,'sawtooth',.1,115,.38);
  }
 };
})();
