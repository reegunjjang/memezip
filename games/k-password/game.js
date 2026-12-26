'use strict';
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const timeText=ms=>pad(Math.floor(ms/60000))+':'+pad(Math.floor(ms/1000)%60);
const lengthOf=s=>[...s].length;
let ctx=startContext(Date.now()),start=null,stage=1,prior=[],mode='play',rounds=0,flips=0;
let cooking='idle',deadline=0,muted=false,sound,mask=false;
let finished=null;
function audioInit(){
  if(muted||!window.AudioContext)return;
  if(!sound)sound=new AudioContext();
  if(sound.state==='suspended')sound.resume().catch(()=>{});
}
function chime(kind){
  if(muted||!sound)return;
  const notes=kind==='bad'?[215,155]:kind==='win'?[523,659,784,1047,1319,1568]:[698,1047];
  notes.forEach((freq,i)=>{
    const t=sound.currentTime+i*.10,o=sound.createOscillator(),v=sound.createGain();
    o.type=kind==='bad'?'square':'sine';o.frequency.value=freq;
    v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(kind==='bad'?.035:.17,t+.009);
    v.gain.exponentialRampToValueAtTime(.0001,t+(kind==='bad'?.1:.35));
    o.connect(v).connect(sound.destination);o.start(t);o.stop(t+.36);
  })
}
for(const name of ['keydown','pointerdown'])document.addEventListener(name,audioInit,{passive:true});
function toggleButton(btn,off,label){
  btn.classList.toggle('toggled',off);btn.title=label;btn.setAttribute('aria-label',label);
}
$('audio').onclick=()=>{
  muted=!muted;toggleButton($('audio'),muted,muted?'효과음 켜기':'효과음 끄기');
  if(!muted){audioInit();chime('ok')}
};
$('help').onclick=()=>$('guide').showModal();
$('reset').onclick=()=>{if(mode==='won')resetGame();else $('restart').showModal()};
$('startover').onclick=()=>{$('restart').close();resetGame()};
$('replay').onclick=resetGame;
function setMask(off){
  mask=off;
  for(const input of [$('code'),$('again')])input.classList.toggle('mask',off);
  toggleButton($('eye'),off,off?'입력 보기':'입력 숨기기');resizeField()
}
$('eye').onclick=()=>setMask(!mask);
$('passed').onclick=()=>{
  $('history').hidden=!$('history').hidden;
  $('passed').setAttribute('aria-expanded',String(!$('history').hidden));
};
function resizeField(){
  if(mode==='play'){
    const area=$('code');area.style.height='auto';area.style.height=area.scrollHeight+'px';
  }
}
window.addEventListener('resize',resizeField);
function resetGame(){
  start=null;stage=1;mode='play';prior=[];rounds=flips=0;cooking='idle';finished=null;
  $('code').value='';$('clock').textContent='00:00';$('saved').textContent='인증서에 비밀번호는 표시되지 않아요.';
  $('end').hidden=true;$('play').hidden=false;$('fireworks').hidden=true;
  $('history').hidden=true;$('passed').setAttribute('aria-expanded','false');
  setMode(false);window.scrollTo(0,0)
}
function setMode(confirming){
  mode=confirming?'confirm':'play';
  $('code').hidden=confirming;$('again').hidden=!confirming;$('again').value='';
  $('label').htmlFor=confirming?'again':'code';
  $('label').textContent=confirming?'비밀번호를 다시 입력하세요':'새 비밀번호를 입력하세요';
  $('notice').textContent=confirming?'붙여넣기 없이 직접 입력해 주세요.':'실제 사용하는 비밀번호는 입력하지 마세요.';
  $('history').hidden=true;$('passed').setAttribute('aria-expanded','false');
  setMask(false);render();
  $(confirming?'again':'code').focus()
}
function tick(){
  if(start===null||mode==='won')return;
  const now=performance.now();
  $('clock').textContent=timeText(now-start);
  if(cooking!=='hot')return;
  if(now>=deadline){
    cooking='burnt';chime('bad');render();
    $('live').textContent='붕어빵이 탔어요. 다시 구워 주세요.';
  }else if($('heat'))$('heat').textContent=((deadline-now)/1000).toFixed(1)+'초'
}
setInterval(tick,100);
function bake(){cooking='hot';deadline=performance.now()+15000}
function render(){
  if(mode==='won')return;
  const value=$('code').value,confirming=mode==='confirm';
  if(!value.includes(token))cooking='idle';
  const rules=tests(value,ctx,cooking==='done');
  const results=rules.map(r=>r[0]);
  if(prior.some((ok,i)=>ok&&!results[i]))chime('bad');
  else if(results.slice(0,stage).some((ok,i)=>ok&&!prior[i]))chime('ok');
  while(stage<16&&results.slice(0,stage).every(Boolean))stage++;
  if(stage>=13&&value.includes(token)&&cooking==='idle')bake();
  const passed=[],failed=[];
  let bar='';
  for(let i=0;i<16;i++){
    const ok=results[i];
    const active=i<stage;
    bar+='<i class="'+(!active?'':ok?'ok':i===stage-1?'now':'bad')+'"></i>';
    if(active)(ok?passed:failed).push(i)
  }
  const n=passed.length;
  if(stage!==prior.length||prior.filter(Boolean).length!==n)$('live').textContent=stage+'단계, '+n+'개 통과. '+failed.map(i=>rules[i][1].replace(/<[^>]+>/g,'')).join(' ');
  prior=results.slice(0,stage);
  $('sum').hidden=stage<5||confirming;
  $('sum').textContent='숫자 합 '+rules[4][2].split(' ')[0];
  $('sum').classList.toggle('invalid',!rules[4][0]);
  $('stage').textContent=pad(stage);$('count').textContent=n;
  $('passed').disabled=!n||confirming;
  $('length').textContent=lengthOf(confirming?$('again').value:value);
  $('segments').innerHTML=bar;
  $('tip').hidden=start!==null&&stage>=13;
  $('tip').querySelector('span').textContent=start===null?'첫 글자를 입력하면 타이머가 시작돼요.':'앞에서 통과한 규칙도 계속 지켜야 해요.';
  $('history').innerHTML=confirming?'':passed.reverse().map(i=>'<article><b>✓ 규칙 '+pad(i+1)+'</b><span>'+rules[i][1]+'</span></article>').join('');
  if(n===0){$('history').hidden=true;$('passed').setAttribute('aria-expanded','false')}
  // Reuse the active nodes so typing does not restart animations or close the station list.
  const box=$('failed');
  const order=failed.sort((a,b)=>a===12?-1:b===12?1:a-b);
  const ids=order.map(i=>'r'+i);
  for(const child of [...box.children])if(!ids.includes(child.id))child.remove();
  order.forEach((i,index)=>{
    let node=$('r'+i);
    const [,desc,metric,detail]=rules[i];
    let extra=detail||'',message=desc;
    if(i===11)extra=captchaArt(ctx.captcha);
    if(i===12){
      const burnt=cooking==='burnt',hot=cooking==='hot';
      extra='<div class="fishRow"><span class="'+(burnt?'burnt':'')+'">'+bread+'</span><span id="heat">'+(hot?Math.max(0,(deadline-performance.now())/1000).toFixed(1)+'초':burnt?'까맣게 탔어요!':'굽기 전')+'</span><button class="primary" data-do="bake">'+(hot?'뒤집기':burnt?'다시 굽기':'붕어빵 넣기')+'</button></div>'
    }
    if(i===15){
      if(confirming){
        message='원문을 가렸습니다. 이제 기억력만 믿으세요.';
        extra='<div class="actions"><button data-do="back">다시 보기</button><button class="primary" data-do="check">최종 확인</button></div><small id="answer" role="status">확인 시도 '+rounds+'회</small>'
      }else extra=failed.length===1?'<button class="primary" data-do="ready">외웠어요 · 확인 시작</button>':'<small>다른 규칙을 모두 해결하면 확인할 수 있어요.</small>'
    }
    if(!node){
      node=document.createElement('article');node.id='r'+i;node.className='rule';
      node.innerHTML='<div class="ruleHead"><span class="cross" aria-hidden="true">×</span>규칙 '+pad(i+1)+'<span class="metric"></span></div><p></p><div class="extra"></div>';
    }
    if(box.children[index]!==node)box.insertBefore(node,box.children[index]||null);
    node.querySelector('.metric').hidden=!metric;node.querySelector('.metric').textContent=metric||'';
    node.querySelector('p').innerHTML=message;
    if(node.dataset.extra!==extra){node.querySelector('.extra').innerHTML=extra;node.dataset.extra=extra}
  });
  resizeField()
}
function changed(){
  if(mode!=='play')return;
  const input=$('code');
  if(input.value.includes('\n'))input.value=input.value.replace(/\n/g,'');
  if(start===null&&input.value){start=performance.now();ctx=startContext(Date.now());audioInit()}
  render()
}
$('code').oninput=e=>{if(!e.isComposing)changed()};
$('code').oncompositionend=changed;
$('code').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)e.preventDefault()};
function noPaste(e){
  e.preventDefault();$('notice').textContent='복붙 적발! 한 글자씩 직접 입력해 주세요.';chime('bad')
}
for(const name of ['paste','drop'])$('again').addEventListener(name,noPaste);
$('again').onbeforeinput=e=>{if(/paste|drop|yank|replacement/i.test(e.inputType))noPaste(e)};
$('again').onkeydown=e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='v'||e.shiftKey&&e.key==='Insert')noPaste(e);
  if(e.key==='Enter'&&!e.isComposing)check()
};
$('again').oninput=()=>{$('length').textContent=lengthOf($('again').value)};
$('failed').onclick=e=>{
  const action=e.target.closest('button')?.dataset.do;
  if(action==='bake'){
    if(cooking==='hot'){
      if(performance.now()>=deadline){tick();return}
      cooking='done';flips++;
    }else{
      if(!$('code').value.includes(token)){
        const input=$('code');
        if(input.value.length+token.length>input.maxLength){$('heat').textContent='5칸을 비워 주세요.';return}
        input.value+=token;
      }
      bake()
    }
    render()
  }
  if(action==='ready'&&stage===16&&prior.slice(0,15).every(Boolean))setMode(true);
  if(action==='back')setMode(false);
  if(action==='check')check()
};
function check(){
  if(mode!=='confirm')return;
  rounds++;
  if($('again').value!==$('code').value){
    chime('bad');$('answer').textContent='일치하지 않아요. 다시 도전하세요! · 확인 시도 '+rounds+'회';
    $('again').focus();return
  }
  const elapsed=performance.now()-start;
  finished={time:timeText(elapsed),len:lengthOf($('code').value),rank:elapsed<=180000&&rounds===1?'보안의 신':'K-회원가입 생존자',rounds,flips};
  mode='won';$('clock').textContent=finished.time;
  $('again').value=$('code').value='';$('play').hidden=true;$('end').hidden=false;
  certificate(finished);chime('win');window.scrollTo(0,0);celebrate();$('save').focus({preventScroll:true})
}
render();
$('save').onclick=()=>{
  const link=document.createElement('a');
  link.download='K-회원가입-생존인증서.png';
  $('card').toBlob(blob=>{
    if(!blob){$('saved').textContent='파일을 만들지 못했어요. 다시 시도해 주세요.';return}
    link.href=URL.createObjectURL(blob);
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  },'image/png');
  $('saved').textContent='저장이 안 되면 인증서를 길게 누르거나 우클릭해 보세요.'
};
