// Pixel library v2. A kit defines its three silhouettes and five interchangeable details.
swatches.push(['#90384a','#d55545','#ff935f','#ffe6a7'],['#486153','#73a353','#afdc5c','#edffac'],['#534153','#855249','#c08258','#ffdda1']);
const hues=['pink','violet','mint','sky','gold','coral','lime','cocoa'];
const hueNames=['분홍','보라','민트','하늘','금빛','산호','연두','코코아'];
const kits=[
 ['potion','물약','round square flask','둥근 병|각진 병|플라스크','star heart moon leaf ribbon','별|하트|달|잎|리본',1],
 ['herb','약초','fern sprig clover','고사리|잎가지|클로버','bud berries dew bloom cotton','꽃봉오리|열매|이슬|꽃|솜털',2],
 ['gem','광석','crystal cluster geode','결정|군집|정동석','spark moon vine heart veins','광채|달|덩굴|하트|금맥',3],
 ['weapon','무기','sword staff axe','검|지팡이|도끼','ruby wing bow sun thorn','루비|날개|매듭|태양|가시',1],
 ['jewel','장신구','ring pendant tiara','반지|목걸이|왕관','diamond heart star pearl rose','다이아|하트|별|진주|장미',0],
 ['dessert','디저트','cake donut sundae','케이크|도넛|파르페','cherry cream wafer berry mint','체리|크림|웨이퍼|딸기|민트',5],
 ['plush','인형','bunny bear cat','토끼|곰|고양이','bow bloom crown sprout star','리본|꽃|왕관|새싹|별',0],
 ['fish','물고기','koi puffer angel','비단잉어|복어|열대어','stripes dots heart scale sparkle','줄무늬|물방울|하트|비늘|반짝이',3],
 ['book','책','tome diary scroll','마도서|일기장|두루마리','moon star key sprout seal','달|별|열쇠|새싹|봉인',1],
 ['bag','가방','purse pack basket','복주머니|배낭|바구니','bell ribbon blossom star heart','방울|리본|꽃|별|하트',7],
 ['flower','꽃','daisy tulip lily','데이지|튤립|나리','butterfly bee dew star bow','나비|꿀벌|이슬|별|리본',0],
 ['mushroom','버섯','cap tall twin','둥근 갓|고깔|쌍둥이','spots stars moss bloom crystal','점박이|별빛|이끼|꽃|수정',5]
].map(([id,name,b,ko,m,detail,t])=>({id,name,b:b.split(' '),shapes:ko.split('|'),m:m.split(' '),details:detail.split('|'),t}));
function appearance(f,b,t,m){
 const k=kits[f];return {family:k.id,body:k.b[b],color:hues[t],mark:k.m[m]}
}
function indices(a){
 let f=kits.findIndex(k=>k.id===a?.family),k=kits[f];
 if(!k)return null;
 let v=[f,k.b.indexOf(a.body),hues.indexOf(a.color),k.m.indexOf(a.mark)];
 return v.includes(-1)?null:v
}
function drawPart(f,z,t,m,mode='all'){
 if(!f)return bottle(z,t,m,mode==='detail'?'charm':mode);
 let base=surface(),deco=surface();
 let {e,r,s,b,l,o}=base,[a,d,c,h]=swatches[t],skin='#ffdfaa',brown='#995339',leaf='#4da861',light='#b6ef81',red='#ed476d',cream='#ffedc8';
 const poly=(pts,col)=>{
 for(let y=0;y<32;y++){let xs=[];
 for(let i=0;i<pts.length;i+=2){let j=(i+2)%pts.length,X=pts[i],Y=pts[i+1],u=pts[j],v=pts[j+1];
 if((Y<=y&&v>y)||(v<=y&&Y>y))xs.push(Math.round(X+(u-X)*(y-Y)/(v-Y)))}
 xs.sort((x,y)=>x-y);for(let i=0;i<xs.length;i+=2)r(xs[i],y,xs[i+1]-xs[i]+1,1,col)}
 };
 function face(x,y,w=4){for(let k of [-1,1]){r(x+k*w,y,2,3,ink);r(x+k*w,y,1,1,milk);r(x+k*(w+2),y+3,3,1,rose)}r(x,y+3,2,1,ink)}
 function stem(x,y,u,v){l(x,y,u,v,2,'#37745b');l(x,y,u,v,1,'#91ce66')}
 function sprig(x,y,u,v){l(x,y,u,v,4,a);l(x,y-1,u,v-1,3,c);l(x+1,y,u+1,v,1,h)}
 function crystal(x,y,w,len){
 poly([x,y,x+w,y+5,x+w-1,y+len,x-w,y+len,x-w,y+5],a);
 poly([x,y,x-1,y+len,x-w,y+len-3,x-w,y+5],d);
 poly([x,y,x+w-1,y+5,x,y+len-2,x-2,y+6],c);
 poly([x,y,x+1,y+4,x-w,y+7,x-w,y+5],h);r(x-2,y+4,1,6,milk)}
 function goldLine(x,y,u,v){l(x,y,u,v,3,brown);l(x,y,u,v,2,gold)}
 function bun(x,y,rx,ry){e(x,y,rx,ry,a);e(x,y-1,rx,ry-1,d);e(x-1,y-2,rx-1,ry-2,c)}
 switch(f){
 case 1:
 stem(12,27,17,9);
 if(z===0){for(let i=0;i<3;i++){sprig(12+i,21-i*4,4+i*2,17-i*5);sprig(15+i,21-i*4,23-i,16-i*4)}}
 if(z===1){sprig(12,21,4,13);sprig(15,19,24,11);e(8,15,5,4,c);e(22,14,5,4,c);l(6,13,14,21,1,h);l(16,19,24,11,1,h)}
 if(z===2){for(let [x,y] of [[9,13],[22,13],[10,20],[21,20]]){e(x,y,6,5,d);e(x-1,y-1,5,4,c);l(x-2,y-2,15,16,1,h)}}
 r(9,23,10,3,brown);r(9,23,10,1,gold);break;
 case 2:
 if(z===0){crystal(15,3,9,20);poly([6,19,23,19,15,29],a);poly([6,19,15,21,15,29],d);l(7,19,15,20,1,h)}
 if(z===1){crystal(10,9,6,17);crystal(23,11,5,14);crystal(17,3,6,24);r(9,26,13,2,a)}
 if(z===2){e(15,17,13,11,'#654c69');e(15,15,12,10,'#b1a0aa');e(15,15,10,8,a);for(let i=0;i<3;i++)crystal(10+i*6,10+i%2*3,3,10);r(10,23,12,1,'#ddd5d5')}
 break;
 case 3:
 l(5,24,24,5,4,brown);l(5,24,24,5,1,skin);e(6,26,3,3,gold);
 if(z===0){poly([9,18,22,5,29,2,27,10,14,23],a);poly([9,18,22,5,29,2,13,21],h);l(12,19,26,5,2,c);goldLine(6,15,16,25)}
 if(z===1){goldLine(6,24,22,8);bun(22,9,7,7);s(21,8,3,milk);goldLine(15,10,21,16)}
 if(z===2){poly([10,8,18,3,28,13,24,23,19,16],d);poly([9,8,16,4,13,10,24,21,28,14,26,24,20,23],h);l(16,6,25,15,3,c);r(20,7,3,4,gold)}
 break;
 case 4:
 if(z===0){e(16,19,10,10,brown);e(16,18,10,10,gold);e(16,19,7,7,ink);base.g.globalCompositeOperation='destination-out';e(16,19,6,6,ink);base.g.globalCompositeOperation='source-over';r(8,14,2,5,milk)}
 if(z===1){for(let i of [-1,1]){goldLine(15+i*12,4,15+i*8,13);goldLine(15+i*8,13,15,18)}e(16,21,7,7,brown);e(16,20,7,7,gold)}
 if(z===2){poly([3,9,10,15,16,5,22,15,28,9,26,23,5,23],gold);r(5,20,22,4,brown);r(6,20,20,2,gold);for(let x of [6,24])e(x,17,2,2,c)}
 break;
 case 5:
 if(z===0){b(4,14,24,13,2,brown);r(5,16,22,9,skin);r(5,20,22,3,d);r(5,20,22,1,milk);b(3,11,26,7,2,c);r(5,11,21,2,h);for(let i of [7,18,23])e(i,16,2,3,c)}
 if(z===1){e(16,18,13,10,brown);e(16,16,13,10,skin);bun(16,16,12,9);e(16,16,5,4,brown);base.g.globalCompositeOperation='destination-out';e(16,17,4,2,ink);base.g.globalCompositeOperation='source-over';for(let [x,y] of [[8,12],[11,20],[17,9],[23,18],[20,21]])r(x,y,2,1,milk)}
 if(z===2){r(14,21,4,7,'#97b9e4');r(10,27,12,2,'#8c8bb3');e(16,18,10,6,'#a3cbea');bun(11,14,7,6);bun(20,14,7,6);e(16,10,6,5,h);r(5,17,22,3,milk);r(10,19,2,3,milk)}
 break;
 case 6:
 for(let x of [8,22]){if(z===0){b(x-1,2,7,14,3,d);b(x,3,5,11,2,h);r(x+1,5,3,8,rose)}
 if(z===1){e(x,10,6,6,d);e(x,10,4,4,skin)}
 if(z===2){poly([x-4,14,x-4,4,x+5,12],d);poly([x-2,12,x-2,7,x+3,12],rose)}}
 bun(15,18,12,10);e(15,22,6,4,h);face(14,16);for(let x of [8,21]){e(x,26,4,3,a);e(x,25,4,3,h)}break;
 case 7:
 poly([11,16,3,9,4,16,2,23],d);l(4,13,9,16,2,c);l(4,20,9,16,2,h);
 if(z===0){poly([12,14,13,6,21,11],d);bun(18,17,11,7)}
 if(z===1){bun(18,17,10,10);for(let x of [12,18,24])r(x,5+(x===18?0:2),2,3,c)}
 if(z===2){poly([9,18,15,3,24,9,25,23,13,29],d);bun(18,17,10,8);r(19,10,2,12,h)}
 e(20,20,6,3,h);r(23,13,3,4,ink);r(24,13,1,2,milk);r(24,18,3,1,rose);break;
 case 8:
 if(z<2){b(5,4,22,24,2,a);b(6,7,20,20,2,milk);r(10,25,15,1,skin);b(5,4,21,20,2,d);r(9,5,15,17,c);r(10,6,13,1,h);r(18,24,4,5,rose);if(z===1){for(let y of [6,11,16,21])r(3,y,6,2,gold);r(20,4,2,20,a)}}
 else{b(7,5,18,22,1,skin);r(8,7,15,17,cream);for(let y of [5,23]){b(3,y-1,26,5,2,brown);r(5,y,20,2,c)}r(6,14,20,3,d)}
 break;
 case 9:
 if(z===0){b(8,5,16,9,2,c);bun(16,20,12,9);r(8,11,16,3,brown);r(9,11,14,1,gold);r(8,18,2,4,h)}
 if(z===1){b(10,3,12,9,2,brown);b(12,5,8,8,1,skin);b(3,15,26,11,2,a);b(5,8,22,20,3,d);b(6,8,20,11,2,c);r(8,10,14,1,h);r(9,21,14,4,c)}
 if(z===2){e(16,15,10,11,brown);e(16,15,8,9,skin);base.g.globalCompositeOperation='destination-out';e(16,15,7,8,ink);base.g.globalCompositeOperation='source-over';b(4,14,24,13,3,d);b(3,13,26,5,2,c);for(let i=7;i<27;i+=5)r(i,19,2,6,h)}
 break;
 case 10:
 stem(15,27,15,14);sprig(12,23,6,19);sprig(16,24,22,19);
 if(z===0){for(let [x,y] of [[15,6],[9,9],[21,9],[11,15],[19,15]])bun(x,y,4,4);e(15,11,4,4,gold);r(14,9,2,2,milk)}
 if(z===1){bun(15,12,8,6);poly([7,11,7,4,12,9,15,3,19,9,23,4,23,13],c);l(8,7,13,14,2,h)}
 if(z===2){for(let x of [6,15,24]){l(15,13,x,x===15?4:9,3,d);l(15,13,x,x===15?4:9,2,h)}e(15,14,6,3,c);r(14,10,3,4,gold)}
 break;
 case 11:
 function shroom(x,y,w){b(x-5,y-1,11,12,3,'#d39a74');b(x-4,y,9,10,2,cream);bun(x,y-2,w,Math.floor(w*.64));face(x-1,y+4,2)}
 if(z===2){shroom(20,13,8);shroom(10,18,8)}else{if(z===1)poly([5,16,13,3,19,3,26,16],d);shroom(16,17,z===1?9:13)}
 break;
 }
 o();
 if(mode==='base')return base.c;
 paintMark(deco,f,z,t,m);
 if(mode==='detail')return deco.c;
 base.stamp(deco.c,0,0);return base.c
}
