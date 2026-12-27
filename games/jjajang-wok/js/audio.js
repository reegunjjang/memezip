// 소리는 모두 그 자리에서 합성한다
const Snd=(()=>{
let a=null,out,noise,roar,siz,rf,muted=false,on=false,next=0,step=0,crack=0,fast=false;
function init(){
 if(a){if(a.state==='suspended')a.resume().catch(()=>{});return}
 const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{a=new A()}catch{return}
 out=a.createGain();out.gain.value=muted?0:.8;const cp=a.createDynamicsCompressor();out.connect(cp).connect(a.destination);
 noise=a.createBuffer(1,a.sampleRate*2,a.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const loop=(type,f,q)=>{const s=a.createBufferSource(),k=a.createBiquadFilter(),g=a.createGain();s.buffer=noise;s.loop=true;k.type=type;k.frequency.value=f;k.Q.value=q;g.gain.value=0;s.connect(k).connect(g).connect(out);s.start();return[g,k]};
 [roar,rf]=loop('lowpass',240,.8);[siz]=loop('highpass',4200,.5)}
const env=(g,t,v,d,at=.004)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(d,at+.01))};
function tone(f,d,v,o={}){if(!a||muted)return;const t=o.t||a.currentTime+(o.w||0),s=a.createOscillator(),g=a.createGain();s.type=o.k||'sine';s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+d);env(g,t,v,d,o.at);s.connect(g).connect(out);s.start(t);s.stop(t+d+.03)}
function hiss(d,v,f,o={}){if(!a||muted)return;const t=o.t||a.currentTime+(o.w||0),s=a.createBufferSource(),q=a.createBiquadFilter(),g=a.createGain();s.buffer=noise;q.type=o.k||'bandpass';q.frequency.setValueAtTime(f,t);if(o.to)q.frequency.exponentialRampToValueAtTime(o.to,t+d);q.Q.value=o.q||1;env(g,t,v,d,o.at);s.connect(q).connect(g).connect(out);s.start(t,Math.random());s.stop(t+d+.03)}
const wok=(v,w=0)=>{tone(318,.24,v,{w,to:300});tone(871,.18,v*.5,{w});tone(1640,.1,v*.3,{w});hiss(.03,v,2600,{w})};
const P=[523,587,659,784,880,1047,1175,1319,1568,1760];
const s={
 add({k}){if(D.ing[k].sauce){tone(230,.16,.2,{to:110});hiss(.5,.2,5200,{k:'highpass',at:.03})}else if(k==='rice'||k==='veg'){for(let i=0;i<3;i++)hiss(.04,.2,2400+i*300,{w:i*.035});hiss(.35,.12,5200,{k:'highpass',w:.05})}else{tone(190,.09,.2,{to:120});hiss(.4,.17,5000,{k:'highpass',w:.03})}},
 toss({j,chain}){hiss(.16,.26,900,{to:2600,at:.03});wok(.1);hiss(.42,j==='perfect'?.42:.22,190,{k:'lowpass',to:620,at:.06});if(j==='perfect'){const f=P[Math.min(9,chain-1)];tone(f,.18,.15,{k:'triangle'});tone(f*2,.12,.05,{k:'triangle',w:.02});if(chain>=4)hiss(.7,.3,300,{to:1500,at:.08})}},
 land(){wok(.13);hiss(.32,.2,4600,{k:'highpass',at:.01})},early(){wok(.2);for(let i=0;i<3;i++)tone(700-i*140,.07,.1,{w:.05+i*.07,k:'triangle'})},shake(){wok(.1)},
 smoke(){tone(740,.09,.09,{k:'square'});tone(740,.09,.09,{k:'square',w:.15})},burn(){hiss(.9,.35,1600,{to:260});tone(150,.5,.18,{to:70,k:'sawtooth'})},
 plate({f}){wok(.12);wok(.12,.09);hiss(.14,.2,1300,{to:700,w:.12});tone(1180,.14,.1,{w:.2});if(f>=.99){tone(1568,.2,.09,{w:.28,k:'triangle'});tone(2093,.3,.08,{w:.36,k:'triangle'})}},
 serve(){tone(1568,.5,.12,{w:.12});tone(3136,.3,.04,{w:.12});coin(.26)},depart(){metal(.16);hiss(.2,.24,1800,{to:800});metal(.2,.18);for(let i=0;i<5;i++)tone(92+i*7,.1,.17,{w:.42+i*.085,k:'sawtooth'});coin(.5)},
 dan(){tone(620,.06,.16,{to:880,k:'triangle'});hiss(.05,.12,3200)},pick(){metal(.06)},come({t}){if(t.del)for(const w of[0,.42])for(let i=0;i<7;i++)tone(i%2?1040:840,.045,.05,{w:w+i*.045,k:'square'});else{tone(1320,.35,.06,{k:'triangle'});tone(1760,.45,.05,{w:.1,k:'triangle'})}},
 wrong(){tone(196,.18,.15,{k:'sawtooth',to:140});tone(147,.3,.15,{w:.16,k:'sawtooth',to:92})},gone(){tone(330,.2,.12,{to:240,k:'triangle'});tone(247,.36,.12,{w:.18,to:160,k:'triangle'})},dump(){hiss(.4,.24,1200,{to:260});wok(.14,.1)},no(){tone(210,.07,.1,{k:'triangle'})},
 ui(){tone(520,.05,.08,{k:"triangle"})},stamp(w){w=+w||0;tone(120,.16,.4,{w,to:55});hiss(.06,.3,700,{w})},win(n){for(let i=0;i<n;i++){s.stamp(.35+i*.36);tone([659,784,1047][i],.34,.13,{w:.37+i*.36,k:'triangle'})}},lose(){[392,349,311,262].forEach((f,i)=>tone(f,.28,.11,{w:i*.2,k:'triangle'}))},tick(){tone(1180,.04,.09,{k:'square'})}};
const coin=w=>{tone(1319,.09,.08,{w,k:'square'});tone(1760,.2,.07,{w:w+.07,k:'square'})},metal=(v,w=0)=>{for(const[f,d]of[[412,.2],[1130,.16],[2470,.1]])tone(f,d,v,{w,k:'triangle'});hiss(.05,v,3000,{w})};
// 배경 가락. 직접 쓴 여덟 마디, 다섯 음만 쓴다
const M=[69,0,76,74,72,0,69,0, 67,69,0,72,74,0,0,0, 76,0,79,76,74,0,72,0, 69,72,0,67,69,0,0,0, 81,0,79,0,76,74,0,76, 72,0,74,72,69,0,0,0, 67,0,69,72,74,0,76,0, 72,69,0,67,69,0,0,0],Q=[45,43,41,45,41,45,43,45],hz=n=>440*2**((n-69)/12);
function frame(dt,w){
 if(!a||a.state!=='running')return;const t=a.currentTime;roar.gain.setTargetAtTime(on?(w&&w.air?.3:.2):0,t,.08);rf.frequency.setTargetAtTime(w&&w.air?420:240,t,.1);siz.gain.setTargetAtTime(on&&w&&w.n&&!w.air?.035+Math.min(.05,w.scorch*.06):0,t,.05);
 if(on&&!muted){crack+=dt;if(crack>.09){crack=0;if(Math.random()<.5)hiss(.012,.1+Math.random()*.14,1500+Math.random()*2500,{k:'highpass'})}}
 if(!on||muted){next=0;return}if(!next||next<t-.3)next=t+.06;const q=60/(fast?150:124)/2;
 while(next<t+.16){const i=step%64,m=M[i];if(m){tone(hz(m),.22,.036,{t:next,k:'triangle'});tone(hz(m+12),.1,.012,{t:next,k:'triangle'})}if(i%2===0)tone(hz(Q[i>>3]+(i%4?7:0)),.17,.06,{t:next,k:'triangle'});if(i%4===2)hiss(.03,.05,6000,{t:next,k:'highpass'});if(i%8===4)tone(180,.06,.05,{t:next,to:120});step++;next+=q}}
return{init,frame,play(k,o){if(s[k]){init();s[k](o??{})}},get muted(){return muted},set muted(v){muted=v;if(out)out.gain.setTargetAtTime(v?0:.8,a.currentTime,.02)},set on(v){on=v;if(!v&&a){roar.gain.setTargetAtTime(0,a.currentTime,.08);siz.gain.setTargetAtTime(0,a.currentTime,.05)}if(v)step=0},set fast(v){fast=v},hush(){if(a&&a.state==='running')a.suspend().catch(()=>{})},get ctx(){return a}}})();
