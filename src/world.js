// Pixel landscapes and interactive props
const themes=[
 {name:'달빛 숲',place:'숲속 공터',draw:'숲속 보물함',station:'숲속 연금 공방',sky:['#392965','#7753ab','#cb80c8','#ffb49b'],far:'#785496',hill:'#493877',base:'#322753',tree:['#3a2c64','#324178','#44638c','#6a95a2'],light:'#ffd883',tag:'마법 판타지'},
 {name:'솜사탕 거리',place:'옥상 정원',draw:'캡슐 기계',station:'소다 공방',sky:['#6685ce','#93c5ef','#ffd3d8','#ffe8c0'],far:'#ad93be',hill:'#7367a2',base:'#493f79',tree:['#413966','#714d89','#b873a1','#fbacca'],light:'#fff3b5',tag:'현대 일상'},
 {name:'매화 정원',place:'달맞이 연못',draw:'복주머니 제비뽑기',station:'꽃향기 약방',sky:['#233452','#4b7189','#ffa591','#ffdbac'],far:'#91637a',hill:'#544263',base:'#30283f',tree:['#632e52','#9b4668','#dd6884','#ff9f9b'],light:'#ffe3a6',tag:'동양 판타지'}
]
function scenery(t=0,small=false){
 const W=small?224:520,H=small?142:310, {g,c,e,l,r,s,b}=surface(W,H),p=themes[t], [dark,mid,leaf,top]=p.tree;
 let seed=120+t, rand=n=>{seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n)}
 let grd=g.createLinearGradient(0,0,0,H*.81);p.sky.forEach((col,i)=>grd.addColorStop(i/3,col));r(0,0,W,H,grd)
 for(let i=0;i<W/2;i++){let x=rand(W),y=rand(H*.49);if(i%15===0)s(x,y,rand(2)+1,milk);else r(x,y,1,1,i%3===0?milk:'#ffffff78')}
 let mx=Math.floor(W*(small?.78:.847)),my=Math.round(H*.235),rad=small?11:22;
 for(let q of [2,1.5,1.25])e(mx,my,Math.floor(rad*q),Math.floor(rad*q),'#fff2c51c')
 e(mx,my,rad,rad,'#ffdbab');e(mx-1,my-2,rad-1,rad-1,'#fff4c9')
 for(let i=0;i<W/26;i++){let x=rand(W),y=rand(H*.4)+Math.floor(H*.13);for(let j=0;j<6;j++){let w=rand(16)+6;r(x+rand(30)-10,y+j*2,w,rand(2)+1,'#fff3dc38')}}
 function hill(col,y,amp,off){for(let i=0;i<W;i+=2){let hh=Math.round(y+Math.sin((i+off)*.044)*amp+Math.sin(i*.136)*amp*.25)+rand(2);r(i,hh,2,H-hh,col)}}
 hill(p.far,H*.53,small?7:16,41);
 function tower(x,y,w,roof,wall){
 r(x,y,w,H-y,wall);for(let j=0;j<roof;j++){let u=Math.floor((w/2+2)*j/roof);r(x+Math.floor(w/2)-u,y-roof+j,u*2+1,1,p.base)}
 r(x-2,y-1,w+4,2,p.base);r(x+Math.floor(w/2),y-roof-5,1,6,p.base);r(x+Math.floor(w/2)+1,y-roof-5,5,2,rose);
 for(let j=0;j<3;j++)for(let i=2;i<w-1;i+=4)r(x+i,y+4+j*8,2,4,rand(3)?p.light:p.base)
 }
 let x=small?36:Math.floor(W*.139),y=Math.floor(H*.44)
 if(t===0){tower(x-16,y+11,13,17,p.hill);tower(x+13,y+8,13,20,p.hill);tower(x-2,y-2,16,24,p.hill);tower(x+2,y+17,14,11,p.base)}
 if(t===1){for(let i=-1;i<W;i+=16){let yy=rand(H*.32)+H*.29,w=rand(9)+11;r(i,yy,w,H,p.hill);r(i+2,yy-4,w/2|0,4,p.hill);r(i+3,yy-12,1,12,p.hill);for(let m=0;m<6;m++) for(let n=2;n<w-2;n+=4)r(i+n,yy+4+m*6,2,3,rand(3)?p.light:'#cca4d2')}}
 if(t===2){for(let j=0;j<3;j++){let xx=x,yy=y+j*15,w=11+j*4;r(xx-w,yy,w*2,16,p.hill);for(let u=-w+2;u<w;u+=4)r(xx+u,yy+3,2,6,p.light);for(let u=-w-5;u<=w+5;u++){let v=Math.abs(u)/(w+5);r(xx+u,yy-11+Math.floor(12*Math.sin(v*2.25)),1,5,p.base)}}}
 hill(p.hill,H*.61,small?6:18,2);
 let hy=Math.floor(H*.693);r(0,hy,W,H-hy,t===0?'#7267ab':t===1?'#bf86bf':'#995b76');
 for(let i=0;i<W;i++){let k=rand(W);r(k,hy+rand(Math.floor(H*.17)),rand(12)+1,1,Math.abs(k-mx)<rad+rand(10)?'#ffcb95':'#ffffff38')}
 function bush(x,y,k,colors=p.tree){for(let j=0;j<12;j++){let u=x+rand(k*3)-k*1.5|0,v=y+rand(k)-k,w=rand(Math.ceil(k*.65))+3;e(u,v,w,w,colors[0]);e(u,v-2,w-1,w-1,colors[1]);e(u-1,v-4,w-2,w-2,colors[2]);r(u-w+3,v-w-1,w,2,colors[3])}}
 for(let i=0;i<W;i+=9){let z=hy-3-rand(6);if(i<W*.24||i>W*.8)bush(i,z,5)}
 for(let side of [0,1]){
  g.save();if(side){g.translate(W,0);g.scale(-1,1)}
  let xx=small?3:13,yy=small?61:117,scale=small?1:2;
  if(t!==1){
   l(xx,hy+32,xx+9,yy,8*scale,p.base);l(xx+8,yy+22,xx+22,yy-27,5*scale,p.base);l(xx+5,yy,xx+24*scale,yy-12*scale,3*scale,mid);
   for(let j=0;j<6;j++)bush(rand(28*scale),yy-rand(35*scale),10*scale)
   for(let j=0;j<14;j++){let u=rand(36*scale),v=yy-rand(30*scale);r(u,v,2,3,side?gold:'#ffc1da');r(u-1,v+1,4,1,side?gold:'#ffc1da')}
  }else{r(9,yy,3,hy,ink);r(2,yy,50,2,ink);for(let j=0;j<6;j++){r(7+j*8,yy,1,8,ink);b(5+j*8,yy+5,5,8,1,j%2?milk:rose)}}
  g.restore()
 }
 hill(p.base,H*.834,small?4:9,21);
 for(let j=0;j<W;j+=14)bush(j,H*.883+rand(5),small?5:9)
 hill(dark,H*.918,small?3:6,7)
 for(let i=0;i<W*.63;i++){let u=rand(W),v=rand(H*.1)+.89*H;r(u,v,rand(3)+1,2,leaf);r(u+1,v-1,2,1,mid);if(i%5===0)s(u,v-2,1,[gold,milk,rose,'#ba94ff'][rand(4)])}
 for(let i=0;i<W/9;i++){let u=rand(W),v=rand(H*.48)+.38*H;e(u,v,2,2,'#ffda5226');r(u,v,1,1,p.light)}
 return c
}
function prop(kind,t){
 let {c,g,r,e,b,l,s,o,stamp}=surface(96,88);
 if(kind==='draw'&&t===1){
 b(19,45,58,37,4,'#b63d6a');b(20,45,56,33,3,'#f87094');b(26,68,44,12,2,'#ffd1b4');b(30,69,36,9,2,ink);
 b(18,11,60,40,6,ink);b(20,12,56,38,5,'#90d9e7');b(22,13,50,34,5,'#dbfafa');
 for(let i=0;i<8;i++){let x=26+(i%4)*14,y=24+((i/4)|0)*15+(i%2)*3;e(x,y,8,8,ink);e(x,y,7,7,swatches[i%5][2]);e(x,y-3,6,4,milk);r(x-7,y,15,2,ink)}
 b(15,8,66,8,2,'#da5075');b(17,6,62,7,2,'#ff96aa');r(21,7,53,2,milk);b(16,48,64,6,1,'#ffa6b6');e(48,59,9,9,ink);e(48,59,7,7,milk);r(42,58,13,3,'#eb9c41');s(28,60,3,milk);s(68,60,3,milk);
 }else if(kind==='draw'&&t===2){
 for(let x of [25,37,49,61]){b(x,6,9,42,1,ink);r(x+1,7,7,35,'#ffca8b');r(x+3,10,3,8,'#b44553')}
 b(16,21,64,12,3,'#c93846');e(48,53,35,28,'#a42746');e(48,50,33,26,'#ef5353');e(45,44,28,17,'#ff7661');r(18,30,60,5,gold);e(48,54,18,18,ink);e(48,54,16,16,'#fff1b4');stamp(sprite('flower'),32,38);
 }else if(kind==='draw'){
 b(10,43,76,37,4,'#70385c');b(12,44,72,32,2,'#ae5d57');for(let i=0;i<4;i++)r(14,50+i*6,68,4,'#d88059');
 b(9,20,78,28,5,'#723e56');b(11,22,74,20,4,'#dc8259');r(15,24,66,5,'#ffb271');
 for(let x of [14,66]){b(x,20,15,60,2,ink);r(x+2,21,11,56,'#e59734');r(x+3,22,7,53,gold);r(x+3,24,7,4,milk);for(let y of [38,65])e(x+6,y,2,2,tanColor())}
 r(10,43,76,6,ink);r(12,44,72,3,gold);b(37,40,22,23,3,ink);b(39,41,18,20,3,gold);s(48,50,6,'#fff5cd');e(48,50,3,3,ink);r(46,51,5,6,ink);stamp(sprite('rabbit'),32,3)
 }else{
 let col=swatches[t===0?1:t===1?0:2];for(let x of [24,62])b(x,63,10,16,2,ink);
 e(48,50,34,25,ink);e(48,49,32,23,col[0]);e(47,45,30,21,col[1]);e(44,45,26,17,col[2]);
 for(let x of [9,77]){e(x,40,7,9,ink);e(x,40,5,6,gold)}l(57,39,78,8,5,'#a15848');l(57,38,78,7,2,'#ffcc90');
 b(10,26,76,14,5,ink);b(12,28,72,9,3,col[0]);e(47,29,33,6,'#bbfbd0');e(47,29,28,4,'#4cceae');s(48,54,9,gold);s(48,54,5,milk);r(24,43,4,8,milk);
 for(let x of [28,43,56]){e(x,x%3*6+9,4,4,'#a4ffdf');r(x-2,x%3*6+7,2,2,milk)}
 }
 function tanColor(){return '#995543'}o();o();return c
}
