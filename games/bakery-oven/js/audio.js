// 효과음과 배경 가락은 전부 그 자리에서 합성한다
const Snd=(()=>{
let a=null,out,noise,hum,muted=false,on=false,next=0,step=0,fast=false;
function init(){
 if(a){if(a.state==='suspended')a.resume().catch(()=>{});return}
 const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{a=new A()}catch{return}
 out=a.createGain();out.gain.value=muted?0:.8;out.connect(a.createDynamicsCompressor()).connect(a.destination);
 noise=a.createBuffer(1,a.sampleRate*2,a.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const s=a.createBufferSource(),q=a.createBiquadFilter();hum=a.createGain();s.buffer=noise;s.loop=true;q.type='lowpass';q.frequency.value=170;hum.gain.value=0;s.connect(q).connect(hum).connect(out);s.start()}
const env=(g,t,v,d,at)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(d,at+.02))};
function T(f,d,v,w=0,k='sine',to=0,at=.004,abs=0){if(!a||muted)return;const t=abs||a.currentTime+w,s=a.createOscillator(),g=a.createGain();s.type=k;s.frequency.setValueAtTime(f,t);if(to)s.frequency.exponentialRampToValueAtTime(to,t+d);env(g,t,v,d,at);s.connect(g).connect(out);s.start(t);s.stop(t+d+.04)}
function N(d,v,f,w=0,k='bandpass',to=0,at=.004,abs=0){if(!a||muted)return;const t=abs||a.currentTime+w,s=a.createBufferSource(),q=a.createBiquadFilter(),g=a.createGain();s.buffer=noise;q.type=k;q.frequency.setValueAtTime(f,t);if(to)q.frequency.exponentialRampToValueAtTime(to,t+d);env(g,t,v,d,at);s.connect(q).connect(g).connect(out);s.start(t,Math.random());s.stop(t+d+.04)}
const bell=(f,v,w=0,d=.9)=>{T(f,d,v,w);T(f*2.76,d*.5,v*.35,w);T(f*5.4,d*.2,v*.16,w)};
const s={
 ui(){T(620,.05,.09,0,'triangle')},no(){T(230,.08,.12,0,'triangle',190);T(200,.1,.1,.09,'triangle',160)},
 dough(){T(150,.13,.32,0,'sine',62);N(.07,.16,480,0,'lowpass');N(.16,.05,3800,.03)},puff(){T(420,.1,.08,0,'sine',640);T(560,.12,.08,.08,'sine',840)},pick(){T(310,.08,.14,0,'sine',470)},
 load(){N(.26,.15,900,0,'bandpass',2400,.05);T(118,.16,.34,.2,'sine',68);N(.05,.24,700,.2);T(1420,.05,.04,.21,'triangle')},ding(){bell(1568,.2);bell(1568,.13,.16)},dark(){N(.35,.09,5200,0,'highpass')},burnt(){for(let i=0;i<3;i++)T(890,.08,.07,i*.14,'square')},
 out({q}){T(96,.12,.26,0,'sine',150);N(.3,.14,2600,0,'bandpass',900);N(.09,.2,1700,.24);if(q===3){T(1047,.13,.1,.18,'triangle');T(1319,.13,.1,.26,'triangle');T(1568,.24,.11,.34,'triangle')}else T(520,.12,.08,.22,'triangle')},trash(){N(.4,.24,900,0,'lowpass',180);T(130,.25,.2,.1,'sine',56)},toss(){s.trash()},sink(){T(380,.42,.12,0,'sine',92)},
 temp({v}){T(v*4,.05,.09,0,'square');N(.03,.12,3200)},pack(){N(.09,.2,3400,0,'highpass');N(.06,.16,2200,.07);T(520,.06,.07,.02,'triangle')},bill(){for(let i=0;i<3;i++)T(980+i*90,.04,.05,i*.055,'square')},payok(){N(.05,.2,2600);bell(2093,.1,.05,.35)},
 paybad(){T(208,.16,.13,0,'sawtooth',165);T(156,.28,.13,.15,'sawtooth',104)},sold({streak}){const b=[1319,1397,1568,1760,1976,2093,2349,2637][Math.min(7,Math.max(0,streak-1))];T(b,.09,.06,.06,'square');T(b*1.335,.22,.06,.14,'square')},come(){bell(1175,.07);bell(988,.06,.14)},miss(){T(349,.2,.12,0,'triangle',262);T(247,.34,.12,.17,'triangle',165)},
 trend(){for(let i=0;i<5;i++)T([784,988,1175,988,1568][i],.12,.1,i*.1,'triangle')},menu(){s.trend()},close(){bell(784,.16);bell(659,.16,.3)},tick(){T(1250,.035,.07,0,'square')},stamp({w=0}={}){T(118,.15,.4,w,'sine',52);N(.05,.25,800,w)},
 win({n}){for(let i=0;i<n;i++){s.stamp({w:.3+i*.32});T([659,784,1047][i],.4,.13,.32+i*.32,'triangle')}},lose(){[440,392,330].forEach((f,i)=>T(f,.3,.1,i*.2,'triangle'))}};
// 배경 가락: 직접 쓴 여덟 마디 왈츠. 한 마디 여섯 칸
const M=[72,0,76,79,0,76, 77,0,74,71,0,0, 72,0,74,76,0,79, 81,79,0,76,0,0, 77,0,81,84,0,81, 79,0,76,72,0,74, 76,0,74,71,0,67, 72,0,0,79,0,0],C=[[48,64,67],[43,62,65],[45,60,64],[41,60,65],[41,60,65],[48,64,67],[43,62,65],[48,64,67]],hz=n=>440*2**((n-69)/12);
function frame(){
 if(!a||a.state!=='running')return;hum.gain.setTargetAtTime(on?.16:0,a.currentTime,.1);if(!on||muted){next=0;return}
 if(!next||next<a.currentTime-.3)next=a.currentTime+.06;const q=fast?.135:.172;
 while(next<a.currentTime+.18){const i=step%48,c=C[i/6|0],b=i%6;if(M[i]){T(hz(M[i]),.3,.042,0,'triangle',0,.008,next);T(hz(M[i]+12),.12,.014,0,'sine',0,.004,next)}if(b===0)T(hz(c[0]),.34,.1,0,'triangle',0,.01,next);if(b===2||b===4){T(hz(c[1]),.14,.026,0,'triangle',0,.006,next);T(hz(c[2]),.14,.026,0,'triangle',0,.006,next);N(.03,.03,6500,0,'highpass',0,.003,next)}step++;next+=q}}
return{init,frame,play(k,o){if(s[k]){init();s[k](o||{})}},get muted(){return muted},set muted(v){muted=v;if(out)out.gain.setTargetAtTime(v?0:.8,a.currentTime,.02)},set on(v){on=v;if(v)step=0},set fast(v){fast=v},hush(){if(a&&a.state==='running')a.suspend().catch(()=>{})}}})();
