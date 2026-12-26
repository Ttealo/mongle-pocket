// Mongle Pocket • Original pixel artwork. Logical size 32 × 32.
const ink='#432f50', milk='#fff9e2', gold='#ffcb54', rose='#f48091';
const swatches=[
 ['#883c73','#cf477e','#ff799d','#ffcfbf'],
 ['#5e439f','#8d65da','#be91ff','#edd1ff'],
 ['#226376','#26988c','#61ddaa','#c4ffd5'],
 ['#335ca0','#418ad9','#6dcff5','#d5ffff'],
 ['#ac5033','#e98035','#ffc755','#fff0a6']
];
function surface(w=32,h=w){
 let c=document.createElement('canvas');c.width=w;c.height=h;let g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;
 function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)}
 function el(x,y,rx,ry,col){for(let j=-ry;j<=ry;j++){let s=Math.round(rx*Math.sqrt(1-j*j/(ry*ry)));rect(x-s,y+j,2*s+1,1,col)}}
 function line(x,y,a,b,w,col){let n=Math.max(Math.abs(a-x),Math.abs(b-y),1);for(let i=0;i<=n;i++)rect(x+(a-x)*i/n,y+(b-y)*i/n,w,w,col)}
 function box(x,y,w,h,k,col){rect(x+k,y,w-2*k,h,col);rect(x,y+k,w,h-2*k,col);if(k>1)rect(x+1,y+1,w-2,h-2,col)}
 function star(x,y,k,col){rect(x-k,y,2*k+1,1,col);rect(x,y-k,1,2*k+1,col);if(k>=2)rect(x-1,y-1,3,3,col)}
 function outline(col=ink){let a=surface(w,h);for(let [x,y] of [[0,1],[0,-1],[-1,0],[1,0]])a.g.drawImage(c,x,y);a.g.globalCompositeOperation='source-in';a.r(0,0,w,h,col);g.globalCompositeOperation='destination-over';g.drawImage(a.c,0,0);g.globalCompositeOperation='source-over'}
 function stamp(img,x,y,scale=1){g.drawImage(img,x,y,img.width*scale,img.height*scale)}
 return {c,g,r:rect,e:el,l:line,b:box,s:star,o:outline,stamp}
}
const bodies=['round','square','flask'],marks=['star','heart','moon','leaf','ribbon'];
function bottle(body=0,tint=1,mark=0,part='all'){
 let {c,g,r,e,l,b,s,o}=surface(),[a,d,f,h]=swatches[tint];
 if(part!=='charm'){
 b(12,3,8,6,1,'#a95742');r(13,3,6,3,'#ffb665');r(14,3,2,2,milk);
 b(11,8,10,9,1,'#9c8abe');r(12,9,6,7,'#fff9ee');
 if(body===0){e(15,20,10,9,'#b599cc');e(15,19,9,8,milk);e(15,21,8,7,a);e(15,20,8,6,d);e(15,18,7,4,f);e(15,17,6,2,h)}
 if(body===1){b(6,13,20,16,2,'#a18eb7');b(7,13,17,15,2,milk);b(8,16,16,11,1,a);b(8,16,15,9,1,d);r(9,16,13,5,f);r(10,16,11,2,h)}
 if(body===2){for(let i=0;i<15;i++){let w=4+Math.floor(i/2); r(15-w,13+i,2*w+1,1,'#a69cce');r(16-w,13+i,w*2-2,1,i<4?milk:i<6?h:i<9?f:i<13?d:a)}r(7,28,17,1,'#b69bc1')}
 r(11,7,10,4,ink);r(10,8,12,2,'#dbcef4');r(11,8,7,1,milk);r(11,12,10,2,'#ad5942');r(11,12,8,1,gold);
 r(10,18,2,4,milk);r(12,16,2,2,'white');r(20,23,2,2,h);r(17,25,2,1,h);o();
 }
 if(part==='all'||part==='charm'){
 let t=surface(),{r,e,l,s,o}=t;
 l(19,13,22,17,1,'#ba713c');
 if(mark===0){s(22,18,4,gold);s(22,18,2,'#fff7a6');r(21,17,2,2,'white')}
 if(mark===1){e(20,17,2,2,rose);e(24,17,2,2,rose);l(19,18,22,21,2,'#f45377');l(24,18,22,21,2,'#f45377');r(20,16,1,2,milk)}
 if(mark===2){e(22,18,4,4,gold);t.g.globalCompositeOperation='destination-out';e(24,16,3,3,ink);t.g.globalCompositeOperation='source-over';r(19,17,1,3,milk)}
 if(mark===3){l(20,19,24,15,3,'#63c48b');l(20,20,25,15,1,'#fffebb')}
 if(mark===4){l(20,18,18,22,2,'#c74770');l(23,18,25,22,2,'#e76081');e(19,16,3,2,rose);e(25,16,3,2,rose);r(21,16,3,3,gold);r(17,15,2,1,milk)}
 o();g.drawImage(t.c,0,0)
 }
 return c
}
function sprite(k){
 if(k[0]==='p'&&k.length===4&&/\d/.test(k[1]))return bottle(+k[1],+k[2],+k[3]);
 const {c,g,r,e,l,b,s,o,stamp}=surface(), mint='#7bda92',green='#398570',tan='#b35c40';
 function eye(x,y){r(x,y,2,3,ink);r(x,y,1,1,'white')}
 function sprout(x,y){l(x,y,x-6,y-5,3,green);l(x,y,x+5,y-6,3,green);l(x,y-1,x-5,y-5,2,mint);l(x+1,y-1,x+5,y-5,2,'#d5f589')}
 function petal(x,y){for(let [u,v] of [[0,-4],[4,-1],[3,3],[-3,3],[-4,-1]])e(x+u,y+v,3,3,rose);e(x,y,3,2,gold);r(x-1,y-1,2,2,milk)}
 switch(k){
 case 'bag':b(10,4,12,9,2,ink);b(12,6,8,6,1,tan);b(14,7,4,6,1,milk);b(3,15,26,12,2,tan);b(5,9,22,20,3,'#b85956');b(6,9,20,17,3,'#ef835a');b(7,15,18,11,2,'#ffb76c');b(5,9,22,10,2,ink);b(5,8,22,9,2,'#ff9566');r(8,9,14,2,'#ffd697');b(13,14,6,7,1,ink);b(14,15,4,5,1,gold);r(15,16,2,2,milk);r(8,21,2,4,tan);r(22,21,2,4,tan);sprout(15,6);break;
 case 'coin':e(15,16,11,12,'#ab5037');e(15,15,11,11,gold);e(15,15,8,8,'#d77834');e(15,16,7,7,'#ffb536');s(15,16,5,'#ffeb82');r(9,7,6,2,milk);r(7,9,2,2,milk);break;
 case 'capsule':e(15,16,12,12,'#aa96c8');e(15,15,11,11,'#e8f9ff');s(15,13,6,gold);e(15,19,11,9,'#ba476b');e(15,17,11,8,rose);r(3,15,25,3,ink);r(4,15,23,1,milk);r(8,19,3,3,milk);b(12,13,7,7,2,ink);b(13,14,5,5,1,gold);break;
 case 'herb':l(10,27,20,8,3,green);l(14,22,5,14,4,green);l(14,21,5,12,3,mint);l(13,24,24,17,4,green);l(14,23,24,16,3,'#a1e77b');l(17,16,12,8,3,'#5cc980');l(18,14,24,4,4,mint);l(19,13,24,5,1,'#ecf391');r(8,24,10,3,gold);break;
 case 'dew':for(let j=0;j<14;j++)r(15-Math.floor(j/1.7),4+j,1+2*Math.floor(j/1.7),1,'#71dafa');e(15,20,9,9,'#4779c7');e(15,18,9,8,'#71dafa');e(15,22,6,4,'#a4faea');l(10,17,14,11,2,milk);s(23,9,3,gold);break;
 case 'mush':b(9,14,14,14,3,'#d79375');b(10,14,11,13,3,'#fff2bf');e(15,13,12,8,ink);e(15,12,12,8,'#c14064');e(14,11,10,7,'#ff776c');e(9,12,3,2,milk);e(16,7,3,2,milk);e(21,13,2,2,milk);eye(12,22);eye(17,22);break;
 case 'flower':l(14,25,16,12,2,green);sprout(14,25);petal(15,11);r(10,8,3,2,'#ffd1d7');break;
 case 'stone':for(let j=0;j<12;j++){let w=Math.min(10,j+1);r(15-w,4+j,2*w+1,2,'#8d6bde');r(15-w,4+j,w,2,'#d3a6ff');r(15-w,27-j,2*w+1,1,'#644bb1');r(15-w,27-j,w,1,'#a585fd')}l(6,14,13,6,1,milk);s(22,8,3,milk);break;
 case 'wood':for(let [x,y] of [[4,16],[9,22]]){l(x,y,x+12,y-11,5,tan);l(x,y,x+12,y-11,2,'#f3ab5d');e(x+2,y+2,4,4,ink);e(x+2,y+2,3,3,'#ffc179');e(x+2,y+2,1,1,tan)}sprout(21,12);break;
 case 'berry':for(let [x,y] of [[11,15],[21,15],[15,22]]){e(x,y,6,6,'#a32e60');e(x,y-1,5,4,'#fd5e80');r(x-2,y-3,2,2,milk)}sprout(15,9);break;
 case 'shell':e(15,16,12,9,'#bc6ca1');for(let i=-2;i<=2;i++){l(14+i,22,14+i*5,6+Math.abs(i)*3,4,'#ffb8ce');l(15+i,22,15+i*5,6+Math.abs(i)*3,1,milk)}b(10,22,12,5,1,rose);e(16,19,4,4,milk);break;
 case 'key':l(5,24,19,10,4,'#d87938');l(5,23,19,9,2,gold);r(6,24,4,4,gold);r(10,20,4,4,gold);e(20,10,7,7,gold);e(20,10,4,4,ink);e(20,10,3,3,'#bf98ff');s(19,9,2,milk);break;
 case 'star':for(let i=0;i<5;i++){let a=i*Math.PI*.4;l(13,13,Math.round(13+10*Math.sin(a)),Math.round(13-10*Math.cos(a)),6,'#e18a36');l(13,12,Math.round(13+10*Math.sin(a)),Math.round(13-10*Math.cos(a)),5,gold)}e(15,15,8,7,gold);eye(12,14);eye(18,14);r(10,17,3,1,rose);r(19,17,3,1,rose);break;
 case 'book':b(6,5,21,23,2,'#8c5078');b(7,7,19,20,2,'#ffe8b6');b(5,4,20,20,2,'#8961ba');r(8,4,2,20,'#d6a7ff');s(17,14,5,gold);r(17,24,4,5,rose);break;
 case 'fish':l(6,15,3,10,4,'#45abae');l(6,17,3,22,4,'#45abae');e(18,16,10,7,'#468bd1');e(18,15,10,6,'#76d9e8');e(19,19,7,3,milk);eye(22,13);r(11,12,2,5,'#4baabd');break;
 case 'bell':b(13,4,6,7,1,gold);e(16,24,3,4,tan);e(16,16,9,9,'#e7893e');e(15,15,8,8,gold);r(6,20,21,4,'#f2a03e');r(6,20,21,2,'#ffeb8e');r(11,12,3,5,milk);break;
 case 'rabbit':for(let x of [7,18]){b(x,3,7,15,3,'#fff6e6');b(x+2,5,3,10,1,'#ffb4b7')}e(15,20,12,9,'#f2bba4');e(15,19,12,8,'#fff8e9');eye(10,17);eye(19,17);r(14,21,3,1,ink);r(7,21,4,2,rose);r(21,21,4,2,rose);break;
 case 'pot':l(19,16,26,4,3,tan);e(15,20,12,9,'#553b73');e(14,18,10,8,'#9069ad');b(2,11,27,6,2,ink);r(4,12,23,3,'#b395d6');r(6,11,19,2,mint);s(15,21,4,gold);e(9,6,3,3,mint);e(16,8,1,1,mint);break;
 default:s(15,16,8,gold)
 }o();return c
}
