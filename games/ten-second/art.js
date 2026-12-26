'use strict';
// Tiny sprites share the same grid on screen and on the downloadable certificate.
const ink='#110b29', gold='#ffdf47', snow='#fff9ff', mint='#55ffcf';
const palette={x:ink,a:'#4d238d',p:'#8640de',v:'#af5bff',l:'#de9bff',w:snow,r:'#ff3965',d:'#be2051',o:'#ff852a',y:gold,g:'#59ef8b',h:'#18ac61',m:mint,b:'#aaa3db',c:'#ffd8ab'};
const sprites={
 flag:['wwwwww      ','wwyyyywwwwww','wwyyyyyyyyyy','wwyyyyyyyyyy','wwwwwwyyyyyy','ww    wwwwww','ww          ','ww          ','ww          ','ww          ','ww          ','ww          '],
 lock:['  bbbbb  ',' bb   bb ',' bb   bb ',' bb   bb ','bbbbbbbbb','bbbbbbbbb','bbb   bbb','bbbb bbbb','bbbbbbbbb','bbbbbbbbb'],

 imp:[
 '   xx                      xx   ',
 '  xwx                      xwx  ',
 '  xwwx                    xwwx  ',
 ' xwcwwx                  xwwcwx ',
 ' xwcwcxx   xxxxxxxxxx   xxcwcwx ',
 ' xwcccwxxxxllllllllllxxxxwcccwx ',
 ' xcccccxllvvvvvvvvvvvvllxcccccx ',
 '  xcccxlvvvvvvvvvvvvvvvvlxcccx  ',
 '  xxxxlvvvvvvvvvvvvvvvvvvlxxxx  ',
 '   xplvvvvvvvvvvvvvvvvvvvvlpx   ',
 '  xpvvvvvvvvvvvvvvvvvvvvvvvvpx  ',
 '  xpvvvxxxvvvvvvvvvvvvxxxvvvpx  ',
 ' xvvvvvxwwxxvvvvvvvvxxwwxvvvvvx ',
 ' xpvvvvxwwwxxxvvvvxxxwwwxvvvvpx ',
 ' xpvvvvxwwwwxxxxxxxxwwwwxvvvvpx ',
 ' xpvvvvvxxxxxxxvvxxxxxxxvvvvvpx ',
 ' xpvrrrvvvvvvvvvvvvvvvvvvrrrvpx ',
 ' xpprrrvvxxvvvvvvvvvvxxvvrrrppx ',
 '  xppvvvvxwxxxxxxxxxxwxvvvvppx  ',
 '  xappvvvxxwwxxxxxxwwxxvvvppax  ',
 '   xappvvvxxwxxxxxxwxxvvvppax   ',
 '    xapppvvxxxxxxxxxxvvpppax    ',
 '     xaapppvxrrrrrrxvpppaax     ',
 '      xxxappxrrrdrrxppaxxx      ',
 '      xllxaxxrrrrrrxxaxllx      ',
 '     xlvvlxppxxxxxxppxlvvlx     ',
 '    xlvlvvlxxxxxxxxxxlvvlvlx    ',
 '    xvpvppvx        xvppvpvx    ',
 '     xxxxxx          xxxxxx     '],
 cup:['   yyyyyyyy   ','   ywyyyyyy   ','yyywyyyyyyyyyy','y  ywyyyyyy  y','oy ywyyyyyo yo',' ooyyyyyyyooy ','   oyyyyyo    ','    oyyyo     ','     oyo      ','     oyo      ','   oyyyyyo    ','  oooooooo o  '.replace('o o','oo ')],
 speaker:['      w        ','     ww   w    ','    www    w   ','   wwww w   w  ','wwwwwww  w   w ','wwwwwww   w  w ','wwwwwww   w  w ','wwwwwww   w  w ','wwwwwww  w   w ','   wwww w   w  ','    www    w   ','     ww   w    ','      w        '],
 muted:['      b       ','     bb       ','    bbb       ','   bbbb       ','bbbbbbb r   r ','bbbbbbb  r r  ','bbbbbbb   r   ','bbbbbbb  r r  ','bbbbbbb r   r ','   bbbb       ','    bbb       ','     bb       ','      b       '],
 help:[' wwwwww ','wwwwwwww','ww    ww','      ww','    www ','   www  ','   ww   ','        ','   ww   ','   ww   '],
 play:['xx        ','xxxx      ','xxxxxx    ','xxxxxxxx  ','xxxxxxxxxx','xxxxxxxxxx','xxxxxxxx  ','xxxxxx    ','xxxx      ','xx        '],
 stop:['wwwwwwww','wwwwwwww','wwwwwwww','wwwwwwww','wwwwwwww','wwwwwwww','wwwwwwww','wwwwwwww'],
 leaf:['         ggggg','       ggggggg','gggg   ggggghh','gggggg gggghh ',' hgggghgghhh  ','  hhhhhh      ','      h       ','      h       ','     hh       ','   oooooyy    ','  ooooooooo   '],
 pepper:['           gg ','          gh  ','       ggghh  ','      rrhgggh ','     rwwrrgh  ','     rwrrrd   ','    rwrrrrd   ','    rrrrrd    ','   rrrrrdd    ',' rrrrrddd     ','rrrdddd       ','ddd           '],
 fire:['      r      ','      rr     ','     ror r   ','   r roorr   ','   rroooor r ','  roooooyorr ',' rrooooyyoor ',' rrooyoyyoorr',' rooyyyyyyoor',' roy yywyyoor'.replace(' ',' ').replace('y y','yyy'),'  oyywwwyyo  ','   oyyyyo    ','    oooo     '],
 low:['rrrrrrrrrrrrrr  ','r            r  ','r rr         rrr','r rr         r r','r rr         rrr','r            r  ','rrrrrrrrrrrrrr  '],
 download:['     www     ','     www     ','     www     ','  wwwwwwwww  ','   wwwwwww   ','    wwwww    ','     www     ','      w      ','ww         ww','ww         ww','wwwwwwwwwwwww'],
 retry:['    xxxxxx   ','   xxxxxxxx  ','x xx      xx ','xxxx       xx','xxxx       xx','xxxxx      xx','           xx',' xx        xx','  xx      xx ','   xxxxxxxx  ','    xxxxxx   '],
 bolt:['    yyyy','   yyyy ','  yyyy  ',' yyyy   ','yyyyyyyy','  oyyyy ','   yyy  ','  yyy   ','  yy    ',' y      '],
 star:['   w   ','   w   ','  www  ','wwwwwww','  www  ','   w   ','   w   ']
};
function rect(ctx,color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function sprite(ctx,name,x,y,s=1,color){
 sprites[name].forEach((row,j)=>[...row].forEach((k,i)=>{if(palette[k])rect(ctx,color||palette[k],x+i*s,y+j*s,s,s)}))
}
function icon(el,name){
 const a=sprites[name];el.width=Math.max(...a.map(r=>r.length));el.height=a.length;
 sprite(el.getContext('2d'),name,0,0);
}
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
const nums=['0111110/1100011/1100011/1100011/1100011/1100011/1100011/1100011/0111110','0011100/0111100/0001100/0001100/0001100/0001100/0001100/0001100/0111111','0111110/1100011/0000011/0000011/0111110/1100000/1100000/1100000/1111111','1111110/0000011/0000011/0000011/0011110/0000011/0000011/0000011/1111110','1100011/1100011/1100011/1100011/1111111/0000011/0000011/0000011/0000011','1111111/1100000/1100000/1100000/1111110/0000011/0000011/0000011/1111110','0111110/1100000/1100000/1100000/1111110/1100011/1100011/1100011/0111110','1111111/0000011/0000011/0000110/0001100/0011000/0011000/0011000/0011000','0111110/1100011/1100011/1100011/0111110/1100011/1100011/1100011/0111110','0111110/1100011/1100011/1100011/0111111/0000011/0000011/0000011/0111110'];
function number(c,str,x,y,s,color){
 for(const n of str){
 if(n==='.'){rect(c,color,Math.round(x),y+s*7,2*s,2*s);x+=3.5*s;continue}
 nums[n].split('/').forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='1')rect(c,color,Math.round(x+i*s),y+j*s,s,s)}));x+=8.5*s
 }
}
function dial(c,str,color=mint){
 c.clearRect(0,0,125,33);
 number(c,str,1,3,3,color);
 rect(c,color,116,20,8,2);rect(c,color,115,21,2,4);rect(c,color,116,24,7,2);rect(c,color,122,25,2,4);rect(c,color,115,28,8,2);
}
function title(){
 const c=document.getElementById('logo').getContext('2d');
 const layer=document.createElement('canvas');layer.width=152;layer.height=54;
 const t=layer.getContext('2d');
 function lift(side){
 for(let y=-2;y<=5;y++)for(let x=-2;x<=2;x++)c.drawImage(layer,x,y);
 c.globalCompositeOperation='source-in';c.fillStyle=ink;c.fillRect(0,0,152,54);
 c.globalCompositeOperation='source-over';
 t.globalCompositeOperation='source-in';t.fillStyle=side;t.fillRect(0,0,152,54);
 t.globalCompositeOperation='source-over';
 for(let i=3;i>0;i--)c.drawImage(layer,0,i);
 t.clearRect(0,0,152,54)
 }
 function top(){
 number(t,'10.00',15,7,2,gold);
 const p=(...a)=>rect(t,gold,a[0]-3,...a.slice(1));
 p(99,7,8,3);p(93,10,20,3);p(100,13,6,2);
 for(let i=0;i<4;i++){p(98-i*2,14+i,5,2);p(103+i*2,14+i,5,2)}
 p(101,18,4,4);p(92,22,22,3);
 }
 top();lift('#ef722d');top();c.drawImage(layer,0,0);t.clearRect(0,0,152,54);
 sprite(c,'imp',111,1);
 sprite(c,'bolt',3,10);sprite(c,'bolt',8,21,1,'#ff668f');sprite(c,'star',144,13,1,gold);
 // Draw the Hangul lettering on a separate layer to preserve the top row.
 const saved=c.getImageData(0,0,152,54);c.clearRect(0,0,152,54);
 function bottom(){
 let x=11,col=snow;
 const p=(i,j,w,h)=>rect(t,col,x+i,30+j,w,h);
 function ring(i,j,w,h){
 p(i+1,j,w-2,2);p(i,j+1,3,h-2);p(i+w-3,j+1,3,h-2);p(i+1,j+h-2,w-2,2)
 }
 function fork(){p(0,0,10,3);p(4,3,3,2);for(let j=0;j<4;j++){p(3-j,4+j,3,2);p(5+j,4+j,3,2)}}
 p(0,0,3,9);p(7,0,3,9);p(0,3,10,2);p(0,7,10,2);p(11,0,3,10);p(14,3,2,3);ring(2,10,12,7);
 x+=18;p(3,0,4,2);p(0,3,10,2);ring(0,6,10,10);p(11,0,2,17);p(14,0,2,17);p(13,7,1,3);
 x+=18;p(1,0,14,3);p(12,2,3,4);p(5,4,3,4);p(0,7,16,2);ring(2,10,12,7);
 x+=18;fork();p(11,0,3,10);p(14,3,2,3);p(1,11,13,3);p(11,13,3,4);
 x+=22;col='#ff76bc';p(3,0,4,2);p(0,3,10,2);p(4,5,3,2);for(let j=0;j<3;j++){p(2-j,6+j,3,2);p(5+j,6+j,3,2)}
 p(10,0,2,10);p(14,0,2,10);p(12,4,2,2);p(1,10,15,2);p(13,11,3,3);p(1,13,15,1);p(1,13,3,4);p(1,15,15,2);
 x+=18;p(0,0,10,3);p(7,1,3,5);p(0,5,10,2);p(0,6,3,5);p(0,9,11,2);p(12,0,3,12);p(1,12,3,5);p(1,14,15,3);
 x+=18;p(0,0,11,3);p(4,3,3,7);for(let j=0;j<5;j++){p(4-j,8+j,3,4);p(4+j,8+j,3,4)}p(13,0,3,17)
 }
 bottom();lift('#8362c6');bottom();c.drawImage(layer,0,0);c.globalCompositeOperation='destination-over';c.putImageData(saved,0,0,0,0,152,28);c.globalCompositeOperation='source-over';
}
title();
function skyline(c,w,h){
 let seed=18237;
 function random(n){seed=(seed*16807)%2147483647;return Math.floor(seed*n/2147483647)}
 const bg=c.createLinearGradient(0,0,0,h);
 ['#090922','#161341','#33206a','#883698','#eb5893'].forEach((v,i)=>bg.addColorStop([0,.34,.6,.83,1][i],v));
 rect(c,bg,0,0,w,h);
 for(let i=0;i<w*h/185;i++){
  const x=random(w),y=random(h*.78);
  const col=['#665292','#baa3ff','#5d56a0','#d37cd8','#454573'][random(5)];
  if(random(35)===2)sprite(c,'star',x,y,1,col);
  else rect(c,col,x,y,1,1)
 }
 for(const [fx,fy] of [[.15,.22],[.79,.43],[.89,.12],[.23,.54],[.06,.49],[.7,.17]]){
 let x=Math.floor(fx*w),y=Math.floor(fy*h);
 for(let j=0;j<9;j++)rect(c,'rgba(167,128,255,'+(9-j)/12+')',x+j*2,y-j,2,1);
 rect(c,'#ffdefd',x,y,2,1)
 }
 for(let i=0;i<24;i++){
 let x=random(w),y=random(h*.27)+Math.floor(h*.49);
 for(let j=0;j<5;j++)rect(c,'#bc76ed12',x+random(30)-23,y+j*2,random(60)+10,2)
 }
 for(let z=0;z<3;z++){
 let x=-5;
 while(x<w){
 const bw=random(9+z*6)+6+z*5;
 const edge=Math.pow(Math.abs(x+bw/2-w/2)/(w*.5),1.5);
 const bh=Math.floor(h*(.24-z*.075+edge*(.13+.07*z))+random(20+z*4)-12);
 const y=h-bh,body=['#51277b','#2a1b59','#100f32'][z],side=['#68338a','#382269','#201847'][z];
 const a=random(6);
 if(a<3){
 rect(c,body,x+2,y-4,bw-5,5);
 if(a<2){rect(c,body,x+4,y-11,2,11);rect(c,body,x+4,y-18,1,8);rect(c,'#ff649f',x+4,y-19,1,2)}
 }else if(a===3){for(let j=1;j<=4;j++)rect(c,body,x+j,y-2*j,bw-j*2,2)}
 rect(c,body,x,y,bw,bh);rect(c,side,x,y,Math.floor(bw*.24),bh);
 rect(c,['#834198','#6b369b','#4b2986'][z],x,y,bw,1);
 const gap=z===2?5:3;
 for(let xx=2;xx<bw-2;xx+=gap)for(let yy=3;yy<bh;yy+=gap){
 const k=random(18);
 if(k<7)rect(c,k===0?['#c458aa','#e85ca6','#ff80af'][z]:k===1?['#9859c9','#9d64fa','#745ad6'][z]:['#724198','#483580','#272457'][z],x+xx,y+yy,z?2:1,z+1)
 }
 if(z===2&&a===2){
 rect(c,'#703d9a',x+1,y+4,12,15);rect(c,'#251447',x+2,y+5,10,13);
 sprite(c,'bolt',x+3,y+6,1,'#ff70ae')
 }
 x+=bw+random(3);
 }
 }
}
function sky(){
 const canvas=document.getElementById('sky'),scale=Math.max(2,Math.round(innerHeight/300));
 canvas.width=Math.ceil(innerWidth/scale);canvas.height=Math.ceil(innerHeight/scale);
 skyline(canvas.getContext('2d'),canvas.width,canvas.height)
}
sky();window.addEventListener('resize',sky);
