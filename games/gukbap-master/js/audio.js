// 소리는 모두 그 자리에서 합성한다
const Snd=(()=>{
let a=null,out,noise,simG,muted=false,boil=0,acc=0,on=false,next=0,step=0,fast=false;
function init(){
 if(a){if(a.state==='suspended')a.resume().catch(()=>{});return}
 const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{a=new A()}catch{return}
 out=a.createGain();out.gain.value=muted?0:.8;const cp=a.createDynamicsCompressor();out.connect(cp).connect(a.destination);
 noise=a.createBuffer(1,a.sampleRate*2,a.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const s=a.createBufferSource(),f=a.createBiquadFilter();s.buffer=noise;s.loop=true;f.type='lowpass';f.frequency.value=420;simG=a.createGain();simG.gain.value=0;s.connect(f).connect(simG).connect(out);s.start();
}
const env=(g,t,v,d,at=.004)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0001,t+d)};
function tone(f,d,v,o={}){if(!a||muted)return;const t=o.t||a.currentTime+(o.w||0),s=a.createOscillator(),g=a.createGain();s.type=o.k||'sine';s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+d);env(g,t,v,d,o.at);s.connect(g).connect(out);s.start(t);s.stop(t+d+.02)}
function hiss(d,v,f,o={}){if(!a||muted)return;const t=o.t||a.currentTime+(o.w||0),s=a.createBufferSource(),q=a.createBiquadFilter(),g=a.createGain();s.buffer=noise;q.type=o.k||'bandpass';q.frequency.setValueAtTime(f,t);if(o.to)q.frequency.exponentialRampToValueAtTime(o.to,t+d);q.Q.value=o.q||1;env(g,t,v,d,o.at);s.connect(q).connect(g).connect(out);s.start(t,Math.random());s.stop(t+d+.02)}
const clay=(v=.3,w=0)=>{tone(196,.16,v,{w,to:150});tone(612,.1,v*.45,{w});tone(1390,.06,v*.3,{w});hiss(.035,v*.7,1800,{w})};
const metal=(v=.12,w=0)=>{for(const[f,d]of[[2310,.12],[3470,.09],[5120,.06]])tone(f,d,v,{w,k:'triangle'})};
const S={
 broth(){clay(.22);hiss(.42,.2,700,{to:1500,w:.05,at:.05})},tor({n}){hiss(.2,.24,900+n*220,{to:1900,at:.03});tone(300+n*90,.08,.08,{w:.1,to:420+n*90})},
 add({k}){if(k==='pa'){for(let i=0;i<3;i++)hiss(.03,.22,3600,{w:i*.045})}else if(k==='dada'){tone(260,.13,.2,{to:120});hiss(.08,.12,500)}else if(k==='rice'){tone(240,.14,.2,{to:130});hiss(.12,.16,1000)}else if(k==='jeot'){tone(700,.06,.12,{to:380});metal(.03,.05)}else{hiss(.07,.26,620);tone(190,.1,.18,{to:110})}},
 boil(){tone(520,.12,.13,{k:'triangle'});tone(780,.2,.13,{w:.1,k:'triangle'})},tick(){tone(1180,.05,.12,{k:'square'})},sel(){tone(420,.04,.07,{k:'triangle'})},tong(){metal(.1);metal(.07,.07);clay(.1,.05)},down(){clay(.18)},
 serve({hot,combo}){clay(.34);const b=[523,587,659,784,880][Math.min(4,combo-1)];tone(b,.12,.12,{w:.1,k:'triangle'});tone(b*1.5,.22,.12,{w:.18,k:'triangle'});if(hot>=7)metal(.07,.28)},
 wrong(){tone(190,.16,.14,{k:'sawtooth',to:140});tone(150,.24,.14,{w:.15,k:'sawtooth',to:95})},spill(){hiss(1,.36,3200,{to:900,k:'highpass',at:.03});clay(.25,.05)},wipe(){for(let i=0;i<3;i++)hiss(.16,.13,1700,{w:i*.23,at:.05})},clean(){tone(980,.12,.09,{k:'triangle'})},
 out(){hiss(.35,.2,900,{to:200});tone(330,.3,.1,{to:130})},light(){for(let i=0;i<3;i++)hiss(.02,.3,5000,{w:i*.07});hiss(.4,.22,300,{w:.22,to:700,at:.08})},
 come(){tone(1320,.3,.06,{k:'triangle'});tone(1760,.4,.05,{w:.09,k:'triangle'})},leave(){tone(330,.2,.12,{to:240,k:'triangle'});tone(247,.35,.12,{w:.18,to:165,k:'triangle'})},group(){for(let i=0;i<4;i++)tone(440,.08,.12,{w:i*.11,k:'square'})},judge(){tone(196,.5,.16,{k:'triangle'});tone(294,.6,.12,{w:.2,k:'triangle'})},
 ask(){tone(660,.08,.1,{k:'triangle'});tone(880,.1,.1,{w:.1,k:'triangle'})},kk(){for(let i=0;i<4;i++)hiss(.045,.28,2300+i*160,{w:.2+i*.075});tone(880,.1,.08,{w:.1,k:'triangle'})},kkFill(){for(let i=0;i<7;i++)tone(240+i*26,.06,.11,{w:i*.16,k:'triangle'})},kkMiss(){tone(260,.2,.1,{to:180})},
 dump(){hiss(.4,.24,1200,{to:250});clay(.12,.1)},pow(){for(let i=0;i<6;i++)tone([392,494,587,784,988,1175][i],.16,.12,{w:i*.06,k:'triangle'});hiss(.8,.2,400,{to:3000})},no(){tone(210,.07,.1,{k:'triangle'})},close(){for(const w of[0,.35])tone(988,.5,.12,{w,k:'triangle'})},
 win({n}){for(let i=0;i<n;i++){tone([659,784,1047][i],.3,.16,{w:.25+i*.34,k:'triangle'});clay(.2,.25+i*.34)}},lose(){[392,349,311,262].forEach((f,i)=>tone(f,.28,.12,{w:i*.2,k:'triangle'}))},ui(){clay(.14)}
};
// 배경 가락: 직접 쓴 여덟 마디 뽕짝
const M=[69,0,72,74,76,0,74,72, 69,0,67,69,64,0,0,0, 62,0,65,67,69,0,72,69, 67,0,64,62,64,0,0,0, 69,0,72,74,76,0,79,76, 74,0,72,69,72,0,0,0, 74,72,69,67,64,0,67,69, 71,0,68,71,69,0,0,0],B=[45,45,38,45,45,41,38,45],hz=n=>440*2**((n-69)/12);
function frame(dt){
 if(!a||a.state!=='running')return;simG.gain.setTargetAtTime(on?Math.min(.12,boil*.034):0,a.currentTime,.2);
 if(on&&boil){acc+=dt*boil*6.5;while(acc>1){acc--;const f=170+Math.random()*420;tone(f,.05+Math.random()*.05,.035+Math.random()*.035,{to:f*1.8})}}
 if(!on||muted){next=0;return}if(!next||next<a.currentTime-.3)next=a.currentTime+.06;const q=60/(fast?158:134)/2;
 while(next<a.currentTime+.14){const i=step%64,n=M[i],b=B[i>>3];if(n)tone(hz(n),q*.95,.035,{t:next,k:'square',at:.012});if(i%2===0)tone(hz(b+(i%4?7:0)),q*.9,.1,{t:next,k:'triangle'});else{const m=[4,6].includes(b%12)?4:3;tone(hz(b+24),.06,.018,{t:next,k:'sawtooth'});tone(hz(b+24+m),.06,.018,{t:next,k:'sawtooth'});hiss(.03,.035,6500,{t:next,k:'highpass'})}step++;next+=q}
}
return{init,frame,play(e){const f=S[e.e];if(f&&a)f(e)},set boil(v){boil=v},set on(v){if(v&&!on)step=0;on=v},set fast(v){fast=v},get muted(){return muted},mute(v){muted=v;if(out)out.gain.setTargetAtTime(v?0:.8,a.currentTime,.02)}};
})();
