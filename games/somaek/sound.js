// Short, gesture-initiated Web Audio effects. No samples or background music.
const fx=(()=>{
 let audio,out,noise,stream,enabled=true;
 function unlock(){
  if(!enabled||!window.AudioContext)return;
  if(!audio){
   audio=new AudioContext();out=audio.createGain();out.gain.value=.52;out.connect(audio.destination);
   noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
   let data=noise.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1
  }
  if(audio.state==='suspended')audio.resume().catch(()=>{})
 }
 function tone(start,end,duration,volume,delay=0){
  if(!enabled||!audio)return;
  let osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+delay;
  osc.frequency.setValueAtTime(start,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration);
  gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.005);gain.gain.exponentialRampToValueAtTime(.001,t+duration);
  osc.connect(gain).connect(out);osc.start(t);osc.stop(t+duration+.01)
 }
 function pour(beer){
  unlock();if(!enabled||!audio)return;
  stop();
  const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain(),t=audio.currentTime;
  src.buffer=noise;src.loop=true;filter.type='bandpass';filter.frequency.value=420;filter.Q.value=.74;
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.64,t+.24);
  src.connect(filter).connect(gain).connect(out);
  if(beer){
   let hiss=audio.createBiquadFilter(),hg=audio.createGain();hiss.type='highpass';hiss.frequency.value=5500;
   hg.gain.value=.25;src.connect(hiss).connect(hg).connect(gain)
  }
  src.start();stream={src,gain,filter,last:t}
 }
 function tick(fill){
  if(!stream||!enabled)return;
  let t=audio.currentTime;
  if(t-stream.last>.055+Math.random()*.07){
   stream.last=t;
   stream.filter.frequency.setTargetAtTime(380+Math.random()*550+fill*480,t,.025);
   let f=125+Math.random()*230+fill*230;tone(f,1.9*f,.105,.12)
  }
 }
 function stop(){
  if(!stream)return;
  let t=audio.currentTime;stream.gain.gain.cancelScheduledValues(t);stream.gain.gain.setTargetAtTime(0,t,.028);
  stream.src.stop(t+.15);stream=null
 }
 function clink(){[1050,2102,3281,4109].forEach((v,i)=>{tone(v,v*.999,.82-i*.12,.18/(1+i));tone(v*1.18,v*1.18,.56,.13/(1+i),.09)})}
 function mute(){enabled=!enabled;if(enabled)unlock();if(out)out.gain.value=enabled?.52:0;return enabled}
 return {pour,tick,stop,clink,tone,mute}
})();
