'use strict';
const Art=(()=>{
let c;
const ink='#0b1024',hi='#fff7d5',gold='#ffd048',red='#ef503c',sea='#78f3e0';
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function line(x,y,u,v,k,s=1){let n=Math.max(1,Math.abs(x-u),Math.abs(y-v));for(let i=0;i<=n;i++)rect(x+(u-x)*i/n,y+(v-y)*i/n,s,s,k)}
function path(k,s,...a){for(let i=0;i<a.length-2;i+=2)line(a[i],a[i+1],a[i+2],a[i+3],k,s)}
function oval(x,y,w,h,k){for(let j=-h;j<=h;j++){let t=Math.round(Math.sqrt(1-j*j/(h*h))*w);rect(x-t,y+j,t*2+1,1,k)}}
function box(x,y,w,h,k,b=ink){rect(x,y,w,h,b);rect(x+1,y+1,w-2,h-2,k)}
function star(x,y,k=hi,n=2){rect(x,y-n,1,n*2+1,k);rect(x-n,y,n*2+1,1,k);if(n>2)rect(x-1,y-1,3,3,k)}
function flip(f){c.save();f();c.scale(-1,1);f();c.restore()}
function stamp(rows,pal,x=0,y=0){rows.forEach((row,j)=>[...row].forEach((p,i)=>{if(pal[p])rect(x+i,y+j,1,1,pal[p])}))}
const icons={
star:['.....kk.....','....kyyk....','....kyyk....','...khyoyk...','kkkhyyyookkk','khyyyyyyyook','.kyyyyyyook.','..kyyyyyook.','..kyyyyyook.','..kyykkyook.','.kyyk..kyok.','.kkk....kkk.'],
heart:['.kkk...kkk.','krrrkkkrrrk','krhrrrrrrrk','khrrrrrrrrk','krrrrrrrrdk','.krrrrrddk.','..krrrddk..','...krddk...','....kdk....','.....k.....'],
can:['....kkkkkk....','....khhrrk....','....krrrdk....','.....kwwk.....','...kkwwwwkk...','..khhhhhhwwk..','..kkkkkkkkkk..','..khmmmmmtbk..','..khmmmmmtbk..','..khmhhmmtbk..','..khmhhhmtbk..','..khhhhmmtbk..','..khmhmhmtbk..','..khmmmmmtbk..','..khmmmmmtbk..','..kkkkkkkkkk..','..khwwwwwbbk..','...kkkkkkkk...'],
cup:['.kkkkkkkkkkkkkk.','khhhhhhhhhhhhhhk','kwwwwwwwwwwwwwbk','.kkkkkkkkkkkkkk.','.khhhhhhhhhhwbk.','.khhhhhhhhhhwbk.','..khhhhhhhhwbk..','..krrrrrrrrddk..','..krrrrrrrrddk..','..khhhhhhhhwbk..','..khhhhhhhhwbk..','...khhhhhhwbk...','...khhhhhhwbk...','...kwwwwwwbbk...','....kkkkkkkk....'],
shoe:['........kkkkkk...','......kkhhrrrdk..','.....khhrrrrrrdk.','....khrrrrrrrrdk.','...khrrrhhrrrrdk.','...krrhhrrhhrrdk.','...krhrrddrrhdk..','...khrrkkkkrrdk..','...krrkhhhhkdk...','..krdkhwwwhhk....','..kdkhwwwwhk.....','.krkhwwwwhk......','.krkhwwwhk.......','krrkhwwhk........','kdrrkhhk.........','.kddrrk..........','..kkkk...........'],
lock:['...kkkkk...','..khhhwhk..','..khk.kwk..','..khk.kwk..','.kkkkkkkkk.','khwwwwwwwbk','kwwwwkwwwbk','kwwwkkkwwbk','kwwwwkwwwbk','kbbbbbbbbbk','.kkkkkkkkk.'],
sound:['.....h.....','....hh..h..','...hhh...h.','..hhhh.h..h','hhhhhh..h.h','hhhhhh..h.h','hhhhhh..h.h','..hhhh.h..h','...hhh...h.','....hh..h..','.....h.....'],
mute:['.....h......','....hh......','...hhh......','..hhhh.r...r','hhhhhh..r.r.','hhhhhh...r..','hhhhhh..r.r.','..hhhh.r...r','...hhh......','....hh......','.....h......'],
grid:['yyyy..yyyy','yyyy..yyyy','yyyy..yyyy','yyyy..yyyy','..........','..........','yyyy..yyyy','yyyy..yyyy','yyyy..yyyy','yyyy..yyyy'],
pause:['hhh...hhh','hhh...hhh','hhh...hhh','hhh...hhh','hhh...hhh','hhh...hhh','hhh...hhh','hhh...hhh','hhh...hhh'],
infinity:['..mmm.....mmm..','.mm.mm...mm.mm.','mm...mm.mm...mm','mm....mmm....mm','mm...mm.mm...mm','.mm.mm...mm.mm.','..mmm.....mmm..'],
play:['kk........','kkkk......','kkkkkk....','kkkkkkkk..','kkkkkkkkkk','kkkkkkkk..','kkkkkk....','kkkk......','kk........']
}
function icon(name){let dim=name.startsWith('off'),a=icons[name.replace('off','')],el=document.createElement('canvas');el.width=el.height=Math.max(a[0].length,a.length);c=el.getContext('2d');stamp(a,{k:ink,h:dim?'#637190':hi,y:dim?'#425373':gold,o:dim?'#293658':'#f59122',w:'#d3e6f5',b:'#789abf',m:sea,t:'#10afaf',r:dim?'#425373':red,d:dim?'#293658':'#a32c39'},(el.width-a[0].length)>>1,(el.height-a.length)>>1);return el}
function boss(el,frame=0,decor=false){
 c=el.getContext('2d');c.clearRect(0,0,112,70);c.save();c.translate(56,0);
 if(decor){for(let [x,y,n] of [[-45,43,3],[40,15,2],[36,56,3],[-28,7,2],[-51,13,1],[49,39,1]])star(x,y,frame?hi:gold,n)}
 flip(()=>{
 // Iridescent wings
 c.save();c.translate(14,34);c.scale(1,frame?.52:1);
 for(let i=0;i<2;i++){
 let a=i?[0,3,20,0,27,5,25,9,16,11,1,6]:[0,1,9,-14,23,-23,31,-24,34,-19,31,-11,21,-4,3,3];
 for(let x=0;x<=(i?27:34);x++){
 let ys=[];for(let j=0;j<a.length;j+=2){let z=(j+2)%a.length;if((x-a[j])*(x-a[z])<=0&&a[j]!=a[z])ys.push(a[j+1]+(a[z+1]-a[j+1])*(x-a[j])/(a[z]-a[j]))}
 if(ys.length){let u=Math.round(Math.min(...ys)),v=Math.round(Math.max(...ys));rect(x-1,u-1,3,v-u+4,ink);}}
 for(let x=1;x<(i?27:34);x++){
 let ys=[];for(let j=0;j<a.length;j+=2){let z=(j+2)%a.length;if((x-a[j])*(x-a[z])<=0&&a[j]!=a[z])ys.push(a[j+1]+(a[z+1]-a[j+1])*(x-a[j])/(a[z]-a[j]))}
 if(ys.length){let u=Math.round(Math.min(...ys)),v=Math.round(Math.max(...ys));rect(x,u,1,v-u,x<9?'#6099cc':i?'#91d6ec':'#c6f8ff');if(!i&&x>9)rect(x,u,1,3,'#fffdef')}
 }
 }
 path('#76b5de',1,3,1,16,-10,25,-14);path('#76b5de',1,16,-10,17,-16);c.restore();
 path(ink,3,7,25,12,13,20,7,26,7,28,10);path('#ba642f',1,9,24,13,14,21,8,26,8)
 path(ink,3,10,49,17,55,21,62,25,61);path('#804129',1,10,49,18,56,22,62)
 path(ink,3,14,45,22,46,26,52,30,51)
 })
 oval(0,43,16,20,ink);oval(0,43,14,18,'#612e29');oval(0,43,11,17,'#b55a2d')
 for(let y of [52,56]){let w=y===56?8:11;rect(-w,y,2*w+1,2,'#6b3024');rect(-w+1,y+2,2*w-2,1,'#dc7933')}
 oval(0,34,21,18,ink);oval(0,34,19,16,'#7d3726');oval(0,31,18,13,'#bb5628');oval(0,28,15,9,'#da782f')
 flip(()=>{
 path(ink,3,15,42,21,38,27,39);oval(27,37,6,6,ink);oval(27,36,4,4,'#a24927');rect(24,33,6,2,'#f89239');rect(25,36,1,3,'#65231f');rect(28,36,1,3,'#65231f')
 // pointed eyes
 for(let j=0;j<=15;j++){let t=33-Math.floor(j*.55);rect(1+j,t,1,39-t-Math.floor(Math.abs(j-8)/3),ink);if(j>2&&j<15)rect(1+j,t+3,1,34-t-Math.floor(Math.abs(j-8)/3),hi)}
 rect(6,33,5,4,red);rect(6,32,3,4,ink);rect(9,33,1,1,hi)
 rect(14,39,4,2,'#fa6440')
 })
 rect(-11,40,23,4,ink);rect(-9,43,19,3,ink);rect(-6,46,13,2,ink);rect(-9,41,19,2,hi);rect(-7,43,15,1,hi);rect(-4,42,1,2,ink);rect(5,41,1,2,ink);rect(-4,46,9,1,red)
 // crown
 stamp(['.........kkk.........','........kyhyk........','kkk.....kyyyk.....kkk','khykk...koyok...kkyhk','kyyyk..kyyyoyk..kyyyk','.koyykkyyyyoyykkyyok.','.kyyyyyyyhhyyyyyyyok.','.kyhyyyyhrrhyyyyhyok.','..kyyyyyhrrhyyyyyok..','..kyyyyyyhhyyyyyyok..','..koooooooooooooook..','..khhhyyyyyyyyyyyok..','..kkkkkkkkkkkkkkkkk..'],{k:ink,h:hi,y:gold,o:'#f28b1f',r:red},-10,5)
 c.restore()
}
function bug(el,type,frame=0){
 if(type==='boss')return boss(el,frame)
 c=el.getContext('2d');c.clearRect(0,0,36,36);c.save();c.translate(18,17)
 let fly=type==='fly';
 flip(()=>{
 if(fly){let y=frame?-3:-8;oval(10,y,6,6,ink);oval(10,y,5,5,'#9ae9ff');rect(9,y-4,4,2,hi);line(7,y+3,10,y,'#5aaaef')}
 else{path(ink,2,3,-8,8,-14,13,-15);path(ink,2,5,1,10,-3,12,-2-frame);path(ink,2,6,4,12,3,14,6+frame);path(ink,2,5,7,11,9+frame*2,12,12+frame)}
 })
 oval(0,3,8,fly?9:12,ink);oval(0,3,6,fly?8:10,fly?'#5560b8':'#b04925')
 rect(-5,7,11,2,fly?'#24265e':'#622222');rect(-3,10,7,1,fly?'#24265e':'#ee8c35')
 oval(0,-3,9,7,ink);oval(0,-4,7,5,fly?'#807cdf':'#f48235')
 flip(()=>{oval(4,-3,4,4,ink);oval(4,-3,3,3,fly?'#fc5681':hi);rect(2,-4,3,4,ink);rect(5,-5,1,1,'white')})
 rect(-2,2,5,1,hi);c.restore()
}
function room(el,playing=false,stage=1){
 let W=el.clientWidth||el.width,H=el.clientHeight||el.height,d=Math.max(1,Math.min(H/260,W/174)),w=el.width=Math.round(W/d),h=el.height=Math.round(H/d);
 c=el.getContext('2d');let seed=516;function rand(n){seed=(seed*16807)%2147483647;return Math.floor(seed/2147483647*n)}
 let mid=w>>1,base=Math.round(h*.63),narrow=w<295,night=stage%3;
 let wall=night===1?'#314672':night===2?'#34546c':'#4a4060';
 rect(0,0,w,h,wall)
 for(let x=0;x<w;x+=13){rect(x,0,1,base,'#081b382a');rect(x+1,0,1,base,'#b0edff0b')}
 for(let i=0;i<120;i++)rect(rand(w),rand(base),rand(4)+1,1,'#0e1d391e')
 rect(0,0,w,8,'#172342');rect(0,8,w,2,'#496488');rect(0,10,w,3,'#253454')
 rect(0,base-9,w,9,'#13233e');rect(0,base-8,w,2,'#607697')
 // window, skyline
 let ww=Math.min(w-24,Math.max(142,Math.round(w*.43))),wx=mid-(ww>>1),wy=base-30,top=Math.max(12,Math.round((base-142)*.42)),wh=wy-top;
 box(wx-6,top-5,ww+12,wh+12,'#192947');box(wx-3,top-3,ww+6,wh+6,'#768bb2')
 c.save();c.beginPath();c.rect(wx,top,ww,wh);c.clip()
 for(let y=0;y<wh;y++){let t=y/wh;rect(wx,top+y,ww,1,'rgb('+Math.floor(15+34*t)+','+Math.floor(26+85*t)+','+Math.floor(67+106*t)+')')}
 for(let i=0;i<60;i++){let x=wx+rand(ww),y=top+rand(wh);if(i%9===0)star(x,y,'#9bc9ff',1);else rect(x,y,1,1,hi)}
 let mx=wx+Math.round(ww*.84),my=top+22
 oval(mx,my,13,13,'#dafaff17');oval(mx,my,9,9,'#fff0ab');oval(mx-3,my-3,8,8,'#1b3460')
 for(let i=0;i<10;i++){let x=wx+rand(ww),y=top+20+rand(wh/2);rect(x,y,rand(27)+15,2,'#9cd8ff21');rect(x+6,y-2,rand(16)+4,2,'#9cd8ff21')}
 for(let j=0;j<2;j++)for(let x=wx;x<wx+ww;){let bw=12+rand(20),y=wy-10-rand(wh*.46)-(!j?Math.round(wh*.15):0);let k=j?'#18244a':'#273f71';rect(x,y,bw,wh,k);rect(x+3,y-4,6,4,k);if(rand(2)){rect(x+5,y-11,1,9,k);rect(x+5,y-12,1,1,'#ff8271')}
 for(let xx=x+2;xx<x+bw-2;xx+=5)for(let yy=y+3;yy<wy;yy+=7)rect(xx,yy,3,4,rand(5)?rand(3)?'#426095':'#243666':rand(2)?'#ffd579':'#7ad6ff')
 x+=bw+rand(3)}
 for(let x=wx+ww/3;x<wx+ww-3;x+=ww/3){rect(x,top,5,wh,'#111d39');rect(x+1,top,2,wh,'#6984a7')}
 rect(wx,wy-22,ww,3,'#12213c');rect(wx,wy-23,ww,1,'#647ea1')
 c.restore()
 box(wx-8,wy,ww+16,6,'#687292');rect(wx-6,wy+1,ww+12,1,'#9bb1ca')
 // curtains
 c.save();c.translate(mid,0);flip(()=>{let l=(ww>>1)-6;rect(l,top-6,16,wh+16,'#111c3a');for(let j=0;j<4;j++){rect(l-7+j*6,top-3,7,wh+rand(9),'#1c3454');rect(l-7+j*6,top-3,3,wh+rand(6),'#375e87')}rect(l-7,wy-34,24,5,'#192a45');rect(l-7,wy-34,24,2,'#a18765')});c.restore()
 // floorboards
 rect(0,base,w,h-base,'#32273d')
 for(let y=base,dy=8;y<h;y+=dy,dy=Math.min(dy+1,18)){
 let t=dy*7;
 for(let x=-rand(t);x<w;x+=t){let v=rand(10);rect(x,y,t-1,dy-1,'rgb('+(128+v)+','+(79+v)+','+(65+v)+')');rect(x+1,y,t-3,1,'#bb8461');rect(x+1,y+dy-2,t-3,1,'#724640');for(let i=0;i<7;i++)rect(x+rand(t-19),y+2+rand(dy-4),2+rand(17),1,rand(2)?'#46253b38':'#ffc57727')}
 }
 rect(0,base,w,6,'#26112989')
 // woven rug
 let rw=Math.round(Math.min(w*.62,224)),ry=base+Math.round((h-base)*.32),rh=Math.round((h-base)*.55),rx=mid-(rw>>1)
 for(let y=ry+1;y<ry+rh;y+=3)rect(rx-4,y,rw+8,2,'#bd9473')
 box(rx,ry,rw,rh,'#296072','#502f3b')
 for(let j of [2,6]){rect(rx+j,ry+j,rw-2*j,rh-2*j,'#86b3ad');rect(rx+j+1,ry+j+1,rw-2*j-2,rh-2*j-2,'#345871')}
 for(let j=10;j<rw-10;j+=8)for(let k=11;k<rh-9;k+=9)star(rx+j,ry+k,'#507584',1)
 function bottle(x,y,a,b){box(x,y-9,6,10,a);box(x+1,y-13,4,5,b);rect(x+1,y-6,4,4,hi);rect(x+1,y-8,1,2,'#caf3ff')}
 function plant(x,y){box(x-6,y-8,13,9,'#b4523a');box(x-8,y-10,17,4,'#f69753');for(let i=0;i<8;i++){let dx=rand(20)-10,dy=-rand(13)-11;line(x,y-10,x+dx,y+dy,'#154949',2);oval(x+dx,y+dy,3,4,'#163844');oval(x+dx,y+dy-1,2,3,i%2?'#56b178':'#8bc964')}}
 // left kitchenette
 let sink=Math.round(Math.min(w*.23,110)),fr=narrow?39:51,sx=sink-104,sy=base+4;
 oval(sink-8,sy,fr+32,6,'#281a3199')
 c.save();c.translate(sx,sy)
 for(let j=0;j<6;j++)for(let i=0;i<10;i++){rect(i*11,j*10-94,11,10,'#4f5e7a');rect(i*11,j*10-94,10,9,(i+j)%2?'#7f94a7':'#8b9fb1')}
 box(-3,-107,112,14,'#5d413d');rect(0,-107,107,3,'#d59b5d');rect(0,-97,107,2,'#33283b')
 for(let j of [9,33,55]){box(j,-120,11,13,'#b8d7da');rect(j+1,-119,9,3,'#db524c');box(j+12,-116,7,9,'#fda350')}
 plant(90,-108)
 box(0,-43,104,43,'#745547');rect(0,-5,104,5,'#12172a')
 for(let j=0;j<3;j++){let x=j*34;box(x,-40,34,35,'#b38461','#422f39');rect(x+2,-39,30,2,'#e5b77d');rect(x+3,-34,28,27,'#935d4b');box(x+9,-36,15,4,'#44394a')}
 rect(71,-8,24,9,ink);rect(74,-11,18,4,ink)
 box(-2,-48,109,8,'#819ba8');rect(0,-47,105,2,'#f6dbad');rect(58,-49,41,2,'#2d405c')
 path(ink,5,67,-51,67,-66,70,-70,79,-70,82,-66,82,-62);path('#cdebed',2,68,-50,68,-65,71,-68,79,-68,83,-65,83,-62)
 for(let j=0;j<3;j++){box(27+j,-52-4*j,31-j*2,4,'#dee5d6','#414550')}
 bottle(10,-49,'#7ca66b',red);bottle(18,-49,'#23aab4',hi);bottle(93,-49,'#55beb3',gold)
 c.restore()
 // fridge, magnets and late-night bills
 let fx=sink+1,fy=base+3,fh=narrow?83:100;
 c.save();c.translate(fx,fy);rect(2,-9,fr-3,10,ink);box(0,-fh,fr,fh-5,'#49617a')
 for(let [y,t] of [[-fh,31],[-fh+32,fh-37]]){box(0,y,fr-4,t,'#a2bacc');rect(2,y+1,fr-8,2,'#e5eee5');rect(2,y+3,4,t-5,'#c6dde0');rect(fr-8,y+4,3,t-5,'#8296b3');box(5,y+(t>32?5:14),4,11,'#455c70')}
 box(14,-fh+9,14,16,'#ffe198','#6a4b46');rect(17,-fh+13,8,1,'#ba755c');rect(17,-fh+16,5,1,'#ba755c');oval(21,-fh+8,2,2,red)
 box(fr-22,-fh+41,12,15,hi,'#657185');rect(fr-20,-fh+44,8,6,'#489ca4');oval(fr-16,-fh+41,2,2,'#f6826a')
 box(4,-fh-12,fr-12,12,'#a26b44');rect(6,-fh-11,fr-16,2,'#dda86c');rect(17,-fh-11,5,6,'#e8c484')
 c.restore()
 // right bed
 let bw=Math.min(Math.round(w*.31),148),bx=w-bw,by=base+12;
 c.save();c.translate(bx,by)
 rect(2,-5,bw+3,10,'#311c3288');rect(4,-19,bw,18,ink)
 box(bw-15,-64,18,64,'#855245');rect(bw-13,-61,4,55,'#cb8854')
 box(1,-37,bw-11,20,'#fcdeaf');rect(2,-31,bw-12,11,'#c09582')
 box(0,-22,bw,11,'#764332');rect(1,-21,bw,3,'#d69957');box(4,-14,9,15,'#a15e3a');box(bw-15,-14,9,15,'#a15e3a')
 let px=Math.round(bw*.54);box(px,-49,bw-px-14,13,'#ffd697');rect(px+3,-48,bw-px-20,3,hi)
 for(let x=1;x<bw*.65;x++){let hh=Math.round(Math.sin(x*.15)*2),v=Math.round(Math.cos(x*.11)*3);rect(x,-42+hh,1,28+v,ink);rect(x,-40+hh,1,24+v,x%18<4?'#369caa':'#24748c');rect(x,-40+hh,1,4,'#64c5ba');rect(x,-21+v,1,2,'#80d3c9')}
 // calendar
 let cal=bw-46;box(cal,-115,29,33,'#f2ddb5');rect(cal+1,-114,27,7,'#d55045')
 for(let j=0;j<5;j++)for(let i=0;i<6;i++)rect(cal+3+i*4,-105+j*4,2,2,i?'#788096':red)
 path(red,1,cal+16,-99,cal+20,-95);path(red,1,cal+16,-95,cal+20,-99)
 if(!narrow){
 box(-31,-30,29,21,'#935645');rect(-29,-29,25,3,'#edb76a');box(-22,-39,19,10,'#283049')
 for(let j=0;j<4;j++)rect(-19+j*4,-36,2,4,'#fa775f')
 rect(-30,-11,3,10,ink);rect(-6,-11,3,10,ink)
 rect(8,-71,3,31,ink);box(3,-45,14,4,'#d57d44')
 for(let i=0;i<16;i++)rect(-1-(i>>2),-82+i,22+(i>>2)*2,1,i===15?ink:i<3?'#fa9536':'#ffd479')
 for(let j=4;j>0;j--)oval(10,-70,9+j*7,8+j*7,'#ffc84113')
 }
 c.restore()
 // discarded noodles & laundry
 function cup(x,y){box(x-8,y-14,16,15,'#d74637');box(x-10,y-16,20,4,'#ffcf87');rect(x-6,y-10,12,4,'#fadb8f');rect(x-7,y-3,14,2,'#f5aa56');line(x+2,y-17,x+9,y-29,'#dc9355');line(x+4,y-17,x+13,y-27,'#ffc67b')}
 cup(Math.round(w*.085),base+28);bottle(Math.round(w*.085)+13,base+29,'#759f7f','#93c350')
 for(let j=0;j<3;j++){let x=w-32-j*5,y=base+31-j*5;box(x-8,y-6,32,9,['#c08c79','#daa556','#678cc3'][j]);rect(x-7,y-5,28,2,'#e4c5a4')}
 for(let j=0;j<22;j++){let x=rand(w),y=base+rand(h-base);if((x<rx||x>rx+rw)&&y>base+35){rect(x,y,3,2,'#5f3735');rect(x,y,2,1,'#ffb36b')}}
 if(!playing){
 rect(0,0,w,h,'#0b10333d');let g=c.createRadialGradient(mid,h*.44,15,mid,h*.44,Math.min(w*.55,h*.65));g.addColorStop(0,'#080e2ada');g.addColorStop(.75,'#0b143120');g.addColorStop(1,'#0b143130');c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let [x,y] of [[.15,.79],[.83,.7],[.92,.9],[.23,.91]]){let cc=c,b=document.createElement('canvas');b.width=b.height=36;bug(b,'fast');c=cc;c.save();c.translate(Math.round(w*x),Math.round(h*y));c.rotate(x>.5?.7:-.6);c.imageSmoothingEnabled=false;c.drawImage(b,-10,-10,20,20);c.restore()}
 }
 return [[(sink-22)/w,(sy-3)/h],[(bx+bw*.35)/w,(by-7)/h],[(fx+fr-3)/w,(fy-4)/h]]
}
return {room,icon,boss,bug}
})();
