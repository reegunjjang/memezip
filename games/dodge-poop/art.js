'use strict';
// Draw the park and its inhabitants on a low-resolution pixel grid.
const Art = (() => {
const ink='#281c32', white='#fffef1', yellow='#ffce2e';
function box(c,x,y,w,h,color){
  c.fillStyle=color; c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function oval(c,x,y,w,h,color){
  for(let j=-h;j<=h;j++){
    const a=Math.round(w*Math.sqrt(1-j*j/((h+.35)**2)));
    box(c,x-a,y+j,a*2+1,1,color);
  }
}
function stamp(c,x,y,k,rows,swatch,flip=false){
  const colors={X:ink,W:white,Y:yellow,...swatch};
  rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++){
      if(colors[row[i]]) box(c,x+(flip?row.length-i-1:i)*k,y+j*k,k,k,colors[row[i]]);
    }
  });
}
function star(c,x,y,k=1,color=white){
  box(c,x-k,y-2*k,k,k*5,color);box(c,x-3*k,y,k*5,k,color);
  box(c,x-2*k,y-k,k*3,k*3,color);box(c,x-k,y,k,k,white);
}
const poopRows=[
'..........XXX.........',
'..........XooXX.......',
'.........XXooboX......',
'.......XXoohhboX......',
'......XohhooooobX.....',
'......XoooooooobX.....',
'.....XXbbboooobbXX....',
'....XohhbbbbbbboobX...',
'...XohhooooooooobbbX..',
'...XoooooobbbbbbbbX...',
'....XbbbbbbbooooooXX..',
'..XXohhoooooooooooobX.',
'.XohooooooooooooooobX.',
'XohhoooooooooooooooobX',
'XbooooooooooooooooobbX',
'XbbooooooooooooooobbbX',
'.XbbbooooooooobbbbbdX.',
'..XddbbbbbbbbbbdddXX..',
'...XXXXXXXXXXXXXXXX...'];
function poop(c,x,y,k=1,type='plain',flip=false){
  const sw={plain:['#b76232','#823322','#58252a','#ffb667'],bounce:['#f36a57','#c4314a','#8e1c40','#ffcc80'],wind:['#9558dd','#5a39a8','#411e6d','#edbaff'],mega:['#854335','#572635','#411d2b','#f19750']}[type];
  const p=(u,v,w,h,a)=>box(c,x+(flip?11-u-w:u-11)*k,y+(v-9)*k,w*k,h*k,a);
  stamp(c,x-11*k,y-9*k,k,poopRows,{o:sw[0],b:sw[1],d:sw[2],h:sw[3]},flip);
  for(const i of [6,14]){
    p(i,10,2,4,ink);p(i,10,1,1,white);p(i+(i===6?-2:2),14,2,1,'#ff967e');
    if(type==='mega'){p(i-1,i===6?8:9,2,1,ink);p(i+1,i===6?9:8,2,1,ink);p(i,11,1,2,'#ff5a45')}
  }
  p(9,13,1,1,ink);p(10,14,2,1,ink);p(12,13,1,1,ink);
  if(type==='wind'){p(3,9,16,1,'#83fff6');p(3,8,16,1,'#2786c1');p(0,6,4,2,'#83fff6')}
  if(type==='bounce'){p(8,7,6,1,white);p(9,6,4,1,white);p(10,5,2,1,white)}
}
function duck(c,x,y,k=1,dir=1,frame=0,hit=false){
  const rows=[
    '.........XXXX...XXXX....',
    '.........XllsXXXsllX....',
    '.........XgllsXsllgX....',
    '..........XXggXggXX.....',
    '............XXX.X.......',
    '.........XXXXXXXXX......',
    '.......XXWWYYYYYYYXX....',
    '......XWWYYYYYYYYYYYX...',
    '.....XWWYYYYYYYYYYYYYX..',
    '.....XWYYYYYYYYYYYYYYX..',
    '....XYYYYYYXXYYYYYYXXYX.',
    '....XYYYYYYXXYYYYYYXXYX.',
    '....XYYYYYYXXYXXXXYXXYX.',
    '....XYYYrrrYYXaaaaXYYX..',
    '.....XoYrrrYYYXXXXYYoX..',
    '......XXoYYYYYYYYYoXX...',
    'XXXXXXRRXXXXXXXXXXXX....',
    'XRrrRRRXXRrrrrrrRRX.....',
    '.XRRRXXoYXXXXXXXXXX.....',
    'XXXXXYYYoXYYYYYWWWYX....',
    '..XYXYYYXYYYYYWWWWWX....',
    '..XooXXXYYYYYYWWWWoX....',
    '...XXooYYYYYYYYYYoX.....',
    '.....XXXXXXXXXXXXX......',
    frame===1?'....XaaX........XaaX....':frame===2?'.........XaaXXaaX.......':'......XaaX....XaaX......',
    frame===1?'....XXXX........XXXX....':frame===2?'.........XXXXXXXX.......':'......XXXX....XXXX......'
  ];
  if(hit){rows.splice(10,3,'....XYYYYYXYXYYYYYXYXYX.','....XYYYYYYXYYYYYYYXYYX.','....XYYYYYXYXYXXXXXYXYX.')}
  stamp(c,x-12*k,y-26*k,k,rows,{l:'#98f23b',g:'#139548',s:'#5bd23a',o:'#f89719',a:'#ff772c',R:'#ca2438',r:'#ff6250'},dir<0);
}
function umbrella(c,x,y,k=1){
  stamp(c,x-10*k,y-8*k,k,[
    '.........XX.........','......XXXXXXXX......','....XXccWWWWccXX....','...XcccWWWWWWcccX...',
    '..XcccWWWWWWWWcccX..','.XccccWWWWWWWWccccX.','.XbbbXbbbbbbbbXbbbX.','XXXXX.XXXXXXXX.XXXXX',
    '.........XX.........','.........XX.........','.........XX.........','.........XX..XX.....','.........XX..XX.....','..........XXXX......'
  ],{c:'#28eccb',b:'#1487ad'});
}
function roll(c,x,y,k=1){
  stamp(c,x-8*k,y-7*k,k,[
    '...XXXXXXXXXX...','..XWbbbbbbbbbX..','.XWbWWWWWWWbbX..','.XWWWWWWWWXbbX..',
    '.XWWWWWWWWWXbX..','.XWWbbWWWWWXbX..','.XWbXXbWWWWXbX..','.XWbXXbWWWWXbX..',
    '.XWWbbWWWWWXbX..','.XbWWWWWWWXbbX..','..XbbbbbXXWWWWX.','...XXXXX.WWWWWX.','.......XWWWWWWWX','.......XXXXXXXXX'
  ],{b:'#84c5f8'});
}
function landscape(c,w,h,f,playing=false){
  let state=9465;
  function rand(n){state=(state*16807)%2147483647;return Math.floor(state/2147483647*n)}
  const b=(...args)=>box(c,...args),o=(...args)=>oval(c,...args);
  const sky=c.createLinearGradient(0,0,0,f);
  sky.addColorStop(0,'#3aabfa');sky.addColorStop(.53,'#73dcff');sky.addColorStop(1,'#fff3be');
  b(0,0,w,h,sky);
  function cloud(x,y,s){
    for(const [dy,a] of [[3,'#b6e9ff'],[0,'#faffff']]){
      for(const [xx,yy,r] of [[-29,-3,10],[-16,-6,14],[0,-11,20],[14,-5,12],[25,-3,9],[33,-2,5]])
        o(x+xx*s,y+yy*s+dy,Math.ceil(r*s),Math.ceil(.78*r*s),a);
      b(x-44*s,y+dy,87*s,4*s,a);
    }
    b(x-29*s,y+7*s,24*s,1*s,'#d5f8ff');b(x+32*s,y+10*s,14*s,1*s,white)
  }
  for(let j=0;j<3;j++){
    for(let x=-30+rand(55);x<w+35;x+=80+rand(70)) cloud(x,Math.floor(f*(.24+.23*j))+rand(18),.45+rand(70)/100);
  }
  for(let x=-25;x<w+50;x+=60) cloud(x,f-36+rand(12),1.35);
  for(let x=0;x<w;x+=7+rand(6)){
    const t=16+rand(26);
    b(x,f-t,10,t,'#94d5e6');b(x+1,f-t+2,2,t,'#d5f1df');
    if(rand(2))b(x+5,f-t-4,2,5,'#94d5e6')
  }
  const tx=Math.floor(w*.81),ty=f-73;
  b(tx,ty-27,1,27,'#5474ae');b(tx,ty-22,1,4,'#ef6667');
  b(tx-1,ty-12,3,12,'#f4ffff');b(tx-1,ty-9,3,3,'#f68060');
  b(tx-5,ty,11,6,'#608bbb');b(tx-6,ty+1,13,1,'#fffbe8');b(tx-4,ty+5,9,3,'#95c3da');
  b(tx-2,ty+7,5,61,'#71b6d2');b(tx-2,ty+7,2,61,'#fffadf');
  for(let x=-4;x<w;x+=13+rand(9)){
    const t=rand(20)+20;
    b(x,f-t,15,t,'#68b3d5');b(x+1,f-t+1,11,t,'#b5e6ef');b(x+3,f-t-3,6,3,'#93cde4');
    for(let j=3;j<t;j+=5)for(let i=2;i<11;i+=4)b(x+i,f-t+j,2,3,rand(4)?'#79b8da':'#fff9bb');
  }
  const greens=['#247c78','#38aa72','#7ada65','#b2f273'];
  function bush(x,y,r,pal=greens){
    o(x,y,r,r,pal[0]);o(x,y-2,r-1,r-1,pal[1]);o(x,y-r*.45,r-2,Math.ceil(r*.62),pal[2]);
    for(let i=0;i<r;i++){const xx=x+rand(r)-r/2,yy=y-r*.8+rand(Math.ceil(r/2));b(xx,yy,2,1,pal[3]);b(xx+1,yy-1,2,1,pal[3])}
  }
  for(let x=0;x<w+12;x+=10)bush(x,f-12,7+rand(10));
  // white park fence
  b(0,f-12,w,4,'#649eaa');b(0,f-13,w,3,'#fffcdb');
  for(let x=3;x<w;x+=12){b(x-1,f-15,6,15,'#699eab');b(x,f-16,4,15,'#fff9df');b(x+1,f-17,2,2,white);b(x+3,f-15,1,14,'#c0d7e3')}
  function tree(x,y,r){
    b(x-4,y-36,9,37,'#463752');b(x-2,y-36,5,36,'#9b4c43');b(x-2,y-35,2,35,'#dc8952');
    y-=r+17;
    for(const [a,d,s] of [[0,0,1],[-.6,.18,.63],[.6,.2,.61],[-.29,-.48,.71],[.38,-.38,.59],[0,.26,.62]])bush(x+a*r,y+d*r,Math.round(s*r),['#155570','#138767','#42be61','#acf05a'])
  }
  const edge=w>330?Math.round(w*.10):0;
  for(const x of [edge,w-edge]){tree(x-19,f-3,18);tree(x+18,f-3,20);tree(x,f-3,27)}
  for(let x=0;x<w+6;x+=7)bush(x,f,4+rand(4));
  b(0,f-3,w,6,'#7ee44e');b(0,f-1,w,3,'#c6ff69');b(0,f+2,w,3,'#429e4d');
  for(let x=0;x<w;x+=3+rand(6)){
    if(rand(4)===1){const y=f-rand(5)-3;b(x,y,1,4,'#218572');o(x,y,2,2,rand(2)?white:'#ff6965');b(x,y,1,1,yellow)}
    b(x,f+3,2,rand(4),'#429e4d')
  }
  b(0,f+6,w,h,'#9c634b');b(0,f+8,w,h,'#f9bb70');
  for(let j=f+8;j<h;j+=10){
    for(let x=-(j%20);x<w;x+=23){
      b(x,j,22,9,['#ffd680','#ffca77','#ffde97','#ffcc7b'][rand(4)]);b(x,j,22,1,'#fff1b2');b(x+1,j+8,21,1,'#e69458');b(x+2+rand(13),j+rand(5)+2,3,1,'#ffe6a0')
    }
  }
  if(playing)b(0,0,w,f,'rgba(255,255,245,.10)');
}
function logo(c){
  const mask=document.createElement('canvas');mask.width=208;mask.height=94;
  const m=mask.getContext('2d');
  function glyph(ch,x,y){
    function r(a,b,w,h){m.fillRect(x+a,y+b,w,h)}
    function ring(a,b,w,h){
      r(a+3,b,w-6,5);r(a+3,b+h-5,w-6,5);r(a,b+3,6,h-6);r(a+w-6,b+3,6,h-6);
      for(let px of [a+1,a+w-6])for(let py of [b+1,b+h-6])r(px,py,5,5)
    }
    function a(){r(23,0,6,32);r(28,12,5,6)}
    function eo(){r(24,0,6,32);r(16,11,10,6)}
    function ieung(){ring(0,2,20,27)}
    switch(ch){
      case '하':r(7,0,7,4);r(0,4,21,5);ring(1,10,19,20);a();break;
      case '늘':r(3,0,6,5);r(3,5,25,4);r(0,11,31,4);r(3,17,25,4);r(22,20,6,4);r(3,23,25,3);r(3,26,6,4);r(3,28,25,4);break;
      case '에':ring(0,2,15,27);r(15,11,4,6);r(18,1,5,30);r(26,0,5,32);break;
      case '서':r(7,1,6,14);for(let i=0;i<8;i++){r(7-i,13+i*2,6,3);r(7+i,13+i*2,6,3)}eo();break;
      case '똥':for(const u of [2,16]){r(u,0,13,4);r(u,3,5,5);r(u,7,13,4)}r(12,11,6,4);r(0,14,31,4);ring(3,19,25,14);break;
      case '이':ieung();r(24,0,6,32);break;
      case '내':r(0,2,6,26);r(1,22,13,6);r(16,1,5,30);r(20,12,7,5);r(25,0,5,32);break;
      case '려':r(0,2,16,5);r(10,6,6,8);r(0,13,16,5);r(0,17,6,10);r(0,24,17,5);r(18,6,8,5);r(18,18,8,5);r(24,0,6,32);break;
      case '와':ring(0,1,19,18);r(7,18,6,7);r(0,24,21,5);a();break;
    }
  }
  Array.from('하늘에서').forEach((g,i)=>glyph(g,33+37*i,6));
  Array.from('똥이내려와').forEach((g,i)=>glyph(g,[7,44,90,128,165][i],48));
  const data=m.getImageData(0,0,208,94).data;
  for(const [radius,d,fill] of [[5,3,white],[5,0,white],[4,3,ink],[4,0,ink],[1,3,'#9d4125'],[0,2,'#d05b28'],[0,0,null]]){
    for(let j=0;j<94;j++)for(let i=0;i<208;i++)if(data[(j*208+i)*4+3]){
      const top=!data[((j-1)*208+i)*4+3];
      const a=fill||(j<44?(j<26?'#fffef5':'#afeaff'):(top?'#fff7a7':j<65?'#ffe740':j<75?'#ffcb1f':'#ffa222'));
      box(c,i-radius,j+d-radius,1+2*radius,1+2*radius,a);
    }
  }
}
return {landscape,box,star,oval,stamp,poop,duck,umbrella,roll,logo,ink,white,yellow};
})();
