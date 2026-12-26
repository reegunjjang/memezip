'use strict';
const Pixel=(()=>{
  const ink='#171532', snow='#fffbea', gold='#ffd548';
  function brush(ctx){
    return (x,y,w,h,c=ink)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
  }
  function icon(name){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=24;
    const ctx=canvas.getContext('2d'),r=brush(ctx);
    const box=(x,y,w,h,fill)=>{r(x+2,y,w-4,h);r(x,y+2,w,h-4);r(x+2,y+2,w-4,h-4,fill)};
    const dot=(x,y,c)=>r(x,y,2,2,c);
    switch(name){
      case 'help':r(6,2,12,3,snow);r(4,5,4,4,snow);r(16,5,4,6,snow);r(12,10,6,3,snow);r(10,12,4,4,snow);r(10,18,4,4,gold);break;
      case 'sound':case 'mute':
        r(1,9,5,7,snow);for(let i=0;i<4;i++)r(5+2*i,8-i*2,2,9+4*i,snow);
        if(name==='sound'){for(let i=0;i<3;i++){dot(17+i*2,5+i*2,gold);dot(17+i*2,18-i*2,gold)}r(21,11,2,4,gold);r(15,9,2,7,snow)}
        else for(let i=0;i<5;i++){dot(14+i*2,8+i*2,'#ff6d67');dot(22-i*2,8+i*2,'#ff6d67')}
        break;
      case 'pause':r(5,4,5,16,snow);r(14,4,5,16,snow);break;
      case 'play':for(let i=0;i<5;i++)r(4+i*3,2+i*2,3,20-i*4);break;
      case 'map':
        r(1,16,22,5,'#73caff');r(9,10,14,7,'#73caff');r(17,6,6,5,'#73caff');r(4,2,2,12,snow);r(6,2,8,6,'#ff746a');r(12,2,3,4,gold);r(1,16,8,2,snow);r(9,10,8,2,snow);r(17,6,6,2,snow);break;
      case 'paper':r(4,2,16,19,snow);r(7,5,10,2,'#4488af');r(7,9,10,2,'#4488af');r(7,13,5,2,'#4488af');box(12,12,12,12,gold);r(17,15,2,6,'#b16112');break;
      case 'pc':box(1,2,22,17,snow);r(4,5,16,10,'#7bcfff');r(7,19,10,2);r(5,21,14,2,snow);break;
      case 'clock':box(2,3,20,19,gold);r(5,6,14,13,snow);r(11,7,2,7);r(13,12,4,2);r(9,0,6,3,gold);break;
      case 'swap':for(let i=0;i<2;i++){const c=i?'#282347':'#282347';r(2,6,18,3,c);for(let j=0;j<4;j++)r(15+j*2,2+j,2,11-2*j,c);ctx.translate(24,24);ctx.rotate(Math.PI)}break;
      case 'video':box(0,4,24,16,'#ff4752');r(3,6,17,1,'#ffa292');r(2,16,20,2,'#c02444');for(let i=0;i<4;i++)r(9+i*2,8+i,2,8-i*2,snow);break;
      case 'comic':box(1,3,22,17,'#37d78d');r(4,18,6,4);r(4,19,3,4);r(6,16,3,4,'#37d78d');r(4,6,15,1,'#9dffc1');[6,11,16].forEach(x=>r(x,10,3,3,snow));break;
      case 'pad':
        r(10,2,7,2);r(10,4,2,4);r(16,0,2,2);box(0,6,24,15,'#aaa4fc');r(2,9,20,7,'#dddfff');r(8,18,8,5);r(8,20,8,4,'#f8fcff');r(5,9,2,7);r(3,11,6,3);r(14,12,3,3,'#4a65ce');r(18,9,3,3,'#fe4c50');break;
      case 'stock':box(1,1,22,22,'#253975');for(let i=0;i<4;i++)r(4+i*5,16-i*3,2,4+3*i,'#7094f5');
        for(let i=0;i<7;i++)r(3+i*2,[14,12,10,12,10,8,6][i],3,3,'#ff6257');r(13,4,7,3,'#ff6257');r(17,4,3,7,'#ff6257');break;
    }
    return canvas
  }
  function mount(root=document){root.querySelectorAll('[data-icon]').forEach(e=>e.replaceChildren(icon(e.dataset.icon)))}
  const bg=document.createElement('canvas');bg.width=400;bg.height=90;
  function office(stage){
    const r=brush(bg.getContext('2d')),light=stage<4?['#76c6ea','#94ddff','#ffd49c']:stage<8?['#ef8794','#ffaa74','#ffde8c']:['#273370','#6c609e','#ec8990'];
    r(0,0,400,90,'#5c5777');
    light.forEach((c,i)=>r(0,3+i*14,400,17,c));
    r(291,10,12,20,'#fff2b7');r(287,14,20,12,'#fff2b7');
    for(let i=0;i<35;i++){
      const h=6+(i*73)%22,x=i*12;
      r(x,46-h,11,h,stage<4?'#8898bc':'#72587c');
      for(let j=0;j<h-3;j+=5)for(let k=0;k<3;k++)if((i+j+k)%3)r(x+1+k*3,48-h+j,2,3,(i+j)%4?'#b8b4cb':'#ffcf76')
    }
    for(let i=0;i<11;i++){r(i*40,0,4,50,'#393655');r(i*40+4,0,1,50,'#8793b3')}
    for(let i=0;i<3;i++){r(0,i*4,400,2,'#33325c');r(0,i*4+2,400,1,'#66618b')}
    r(0,46,400,4,'#383653');r(0,50,400,12,'#706682');r(0,62,400,28,'#a18997');
    for(let i=0;i<4;i++)r(0,62+i*8,400,1,'#816977')
    for(const x of [43,118,315]){
      r(x,0,28,64,'#373452');r(x+2,0,23,61,'#9086a1');r(x+4,0,18,61,'#bcb4b8');
      if(x===118){r(x+5,13,16,17,'#4d4261');r(x+6,14,14,15,snow);r(x+12,16,2,7);r(x+12,21,5,2)}
      else{r(x+5,17,17,19,snow);r(x+5,17,17,4,'#bf4a48');for(let j=0;j<3;j++)for(let k=0;k<4;k++)r(x+7+k*4,23+j*4,2,2,k?'#666694':'#c9605c')}
    }
    for(const x of [9,74,277,347]){
      r(x,37,27,22);r(x+2,39,23,17,'#536190');r(x+3,39,14,1,'#a7c6e6');r(x+9,57,8,7);
      r(x-8,62,51,4,'#e6a16f');r(x-8,66,51,14,'#69455e');
      for(let i=0;i<3;i++){r(x+27+i*4,48-i*2,4,14+i*2,['#323462','#bb655d','#526ea5'][i]);r(x+28+i*4,50-i*2,2,4,snow)}
    }
    for(const x of [44,149,305,379]){
      r(x,43,2,21,'#483550');r(x-6,57,14,12,'#89445a');r(x-7,56,16,4,'#ef976c');
      for(let i=0;i<6;i++){r(x+((i%2)?-7:0),37+i*3,9,4,'#26646a');r(x+((i%2)?-9:3),36+i*3,6,3,'#53ab7e')}
    }
  }
  function draw(ctx,t,event,stage){
    const r=brush(ctx);
    ctx.drawImage(bg,0,0);
    if(event){
      const {mode,kind,progress}=event;
      const friend=kind==='cough',leave=mode==='leave',stop=mode==='safe'||mode==='danger';
      let x=stop?245:mode==='turn'?245+progress*22:leave?245+progress*76:(kind==='back'?267-22*progress:288-43*progress);
      if(friend)x=mode==='approach'?288-progress*25:263-progress*115;
      const y=(stop?19:27)+(Math.floor(t/130)%2)*(stop?0:2);
      for(let i=0;i<4;i++)r(x-15-i*4,67+i*2,31,2,'#51415b');
      if(mode==='approach'||(mode==='warn'&&progress<.26&&!friend)){r(x-14,30,19,38,'#51415b');r(x-11,22,13,12,'#51415b')}
      else{
        ctx.save();ctx.translate(Math.round(x),y);if(stage===10&&stop){ctx.translate(4,-7);ctx.scale(1.32,1.32)}if(leave||mode==='turn')ctx.scale(-1,1);
        const face=friend?'#ffcf9f':'#ffad78',suit=friend?'#447aac':'#302c53';
        for(let i=0;i<2;i++){let step=stop?0:((Math.floor(t/120)+i)%2)*3;r(-10+12*i,36,9,14-step);r(-12+12*i,48-step,11,4)}
        r(-15,22,29,19);r(-13,24,25,15,suit);r(-5,24,9,8,snow);r(-2,25,4,12,'#ec4352');
        r(-15,3,30,17);r(-11,0,22,24);r(-13,5,26,14,face);r(-9,2,18,20,face);r(-8,3,13,2,'#ffdcad');
        r(-16,6,4,9);r(10,6,6,9);r(-11,9,23,2);r(-12,10,11,6);r(1,10,11,6);
        r(-11,10,9,4,snow);r(2,10,9,4,snow);
        if(friend){r(-14,-1,28,7);r(-15,1,10,8);r(-9,11,2,3);r(5,11,2,3);r(-3,17,5,2)}
        else{r(-5,18,9,2);r(-7,19,2,2);r(4,19,2,2);r(-12,7,6,2);r(6,7,6,2);r(-8,8,5,2);r(3,8,5,2)}
        r(-14,32,27,6);r(-12,33,21,3,'#514979');r(4,33,6,3,face);
        if(mode==='turn'||leave){r(-14,6,25,13);r(-9,16,19,6);r(-10,8,14,2,'#3c3859');r(-2,25,4,13,suit);r(-8,32,16,6,suit)}
        if(stop){r(17,-4,7,18);r(18,-3,5,11,'#ff483c');r(18,10,5,3,gold)}
        ctx.restore()
      }
    }
    const wall=stage<5?69:stage<10?77:85;
    r(0,wall,400,24,'#464577');r(0,wall,400,2,'#efc092');r(0,wall+2,400,3,'#262341')
    for(let i=0;i<8;i++){r(i*55,wall+4,3,20,'#292746');r(i*55+6,wall+7,10,10,i%2?'#fca99a':'#ffe187')}
  }
  return {icon,mount,office,draw}
})();
