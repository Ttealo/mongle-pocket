function paintMark(layer,f,z,t,m){
 const {e,r,l,s,b,o,g}=layer,[a,d,c,h]=swatches[t],red='#ff5072',leaf='#5dc176',shine='#fff29c',cream='#ffedc8';
 let [x,y]=[[0,0],[16,7],[20,16],[11,20],[16,[10,20,15][z]],[18,8],[22,9],[14,16],[16,14],[16,18],[23,17],[13,12]][f];
 const mark=kits[f].m[m];
 function bud(X,Y,C){e(X,Y,3,3,C);r(X-1,Y-2,2,1,milk)}
 function petal(C){for(let [i,j] of [[0,-3],[-3,-1],[-2,2],[2,2],[3,-1]])e(x+i,y+j,2,2,C);e(x,y,2,2,gold);r(x-1,y-1,1,1,milk)}
 function sprout(){l(x-1,y,x-5,y-4,3,'#26885f');l(x,y,x+3,y-4,3,leaf);l(x,y,x+3,y-3,1,shine);r(x,y,1,4,leaf)}
 function diamond(){for(let j=-5;j<=5;j++){let w=5-Math.abs(j);r(x-w,y+j,2*w+1,1,a);r(x-w,y+j,w,1,c);if(j<0)r(x-w,y+j,w+2,1,h)}s(x-1,y-1,2,milk)}
 function star(){s(x,y,5,gold);s(x,y,3,shine);r(x-1,y-1,2,2,milk)}
 if(f===4){e(x,y,6,6,'#c17c36');e(x,y,6,5,gold);e(x,y,5,5,a)}
 switch(mark){
 case 'heart':{let q=f===4?c:red;for(let i of [-2,2])e(x+i,y-2,3,2,q);for(let j=0;j<5;j++)r(x-4+j,y+j,9-j*2,1,q);r(x-3,y-3,2,2,milk);break}
 case 'bloom':case 'rose':case 'blossom':petal(f===4?c:rose);break;
 case 'spark':case 'sparkle':star();s(x-7,y-5,2,milk);break;
 case 'star':star();break;
 case 'stars':s(x-3,y,3,gold);s(x+6,y+1,2,milk);break;
 case 'moon':e(x,y,5,5,gold);g.globalCompositeOperation='destination-out';e(x+2,y-2,4,4,milk);g.globalCompositeOperation='source-over';r(x-4,y-2,1,3,milk);s(x+3,y,1,milk);break;
 case 'bow':case 'ribbon':l(x-2,y,x-4,y+4,2,red);l(x+1,y,x+3,y+4,2,red);for(let i of [-3,3]){e(x+i,y-1,3,3,rose);r(x+i-1,y-3,2,1,milk)}b(x-1,y-2,3,4,1,gold);break;
 case 'sprout':case 'mint':sprout();break;
 case 'dew':l(x,y-4,x,y,2,'#92f6fb');bud(x,y+1,'#50c3ff');break;
 case 'bud':e(x,y,3,4,red);r(x-1,y-3,2,4,rose);r(x-3,y+3,6,2,leaf);break;
 case 'berries':bud(x-3,y-1,rose);bud(x+3,y-1,red);bud(x,y+3,'#c84983');break;
 case 'cotton':for(let i of [-3,3])bud(x+i,y,'#fff6dc');bud(x,y-2,milk);break;
 case 'vine':l(x-6,y+6,x+5,y-3,1,leaf);for(let i of [-3,1,4])e(x+i,y-i,2,1,'#86ee88');break;
 case 'veins':l(x+1,y-7,x-3,y,1,gold);r(x-3,y,5,1,gold);l(x+1,y,x-4,y+7,1,gold);break;
 case 'ruby':bud(x,y,red);break;
 case 'wing':for(let i=0;i<3;i++)l(x-i,y+1,x-6+i,y-6+3*i,2,milk);bud(x,y,'#8bc2fb');break;
 case 'sun':s(x,y,5,gold);bud(x,y,'#ff9850');break;
 case 'thorn':l(x-3,y-2,x+3,y+2,2,leaf);r(x-3,y-5,2,4,leaf);r(x+2,y+1,2,5,leaf);break;
 case 'diamond':case 'crystal':diamond();break;
 case 'pearl':e(x,y,4,4,c);e(x-1,y-1,3,3,h);r(x-2,y-3,2,2,milk);break;
 case 'cherry':l(x-2,y+1,x+2,y-5,1,leaf);l(x+3,y+1,x+2,y-5,1,leaf);bud(x-3,y+1,red);bud(x+3,y+1,'#dc395b');break;
 case 'cream':e(x,y+2,5,2,milk);e(x,y-1,3,2,cream);e(x+1,y-3,2,2,milk);break;
 case 'wafer':l(x-3,y+2,x+1,y-5,4,'#985031');for(let i=0;i<3;i++)l(x+2-i,y-4+i*3,x+4-i,y-3+i*3,1,cream);break;
 case 'berry':bud(x,y,red);r(x-2,y-4,5,2,leaf);r(x+1,y+1,1,1,gold);break;
 case 'crown':r(x-5,y,11,4,gold);for(let i of [-4,0,4])r(x+i-1,y-3,3,5,gold);r(x-1,y,3,2,red);break;
 case 'stripes':for(let i of [-2,2])l(x+i,y-3,x+i-1,y+3,2,cream);break;
 case 'dots':for(let i of [-3,3])e(x+i,y+1,1,1,milk);e(x,y-2,1,1,milk);break;
 case 'scale':for(let i of [-3,1]){r(x+i,y-2,1,3,gold);r(x+i+1,y-1,1,1,gold)}r(x,y+1,2,2,gold);break;
 case 'key':l(x-4,y+3,x+2,y-3,2,gold);e(x+2,y-3,2,2,gold);r(x-2,y+3,2,2,gold);break;
 case 'seal':e(x,y,5,5,'#a93052');e(x,y-1,4,4,red);s(x,y,2,gold);break;
 case 'bell':e(x,y,4,4,gold);r(x-4,y+2,9,2,'#f7ac39');r(x-2,y-2,2,3,milk);r(x,y+4,1,2,gold);break;
 case 'bee':e(x-1,y-3,2,2,milk);e(x+2,y-3,2,2,milk);e(x,y,4,2,gold);r(x-2,y-2,2,5,ink);r(x+2,y-1,1,1,ink);break;
 case 'butterfly':for(let i of [-1,1]){e(x+i*3,y-2,2,3,'#92dcff');e(x+i*2,y+2,2,2,'#9e86fb')}r(x,y-2,1,6,ink);break;
 case 'spots':e(x-3,y+1,2,2,milk);e(x+3,y-2,2,2,milk);e(x+7,y+2,1,1,milk);break;
 case 'moss':sprout();e(x-4,y+3,3,2,leaf);break;
 default:throw Error('Missing mark: '+mark)
 }
 o(f===7||f===11?'#6a4161':ink)
}
// Encode opaque pixels as same-color horizontal runs. No embedded raster image.
function pixelSVG(canvas){
 const size=canvas.width,g=canvas.getContext('2d'),pixels=g.getImageData(0,0,size,size).data,paths=new Map();
 for(let y=0;y<size;y++)for(let x=0;x<size;){
  let i=4*(y*size+x),u=x+1;
  if(!pixels[i+3]){x++;continue}
  let color='#'+[0,1,2].map(k=>pixels[i+k].toString(16).padStart(2,'0')).join('');
  while(u<size&&[0,1,2,3].every(k=>pixels[i+k]===pixels[4*(y*size+u)+k]))u++;
  paths.set(color,(paths.get(color)||'')+'M'+x+' '+y+'h'+(u-x)+'v1H'+x+'Z');x=u
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+' '+size+'" width="'+size+'" height="'+size+'" shape-rendering="crispEdges">'+Array.from(paths,([fill,d])=>'<path fill="'+fill+'" d="'+d+'"/>').join('')+'</svg>'
}
