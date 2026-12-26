// Offline editor. The same entry accepts an AI-supplied appearance or a constrained SVG.
const sampleSVG='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12">\n<path fill="#583954" d="M1 2H4V3H8V2H11V7H9V9H7V11H5V9H3V7H1Z"/>\n<path fill="#ffc053" d="M2 3H3V4H9V3H10V6H8V8H6V10H5V8H4V6H2Z"/>\n<rect x="4" y="4" width="4" height="2" fill="#fff6cb"/>\n</svg>';
function safeVector(text){
 function check(ok){if(!ok)throw Error('32×32 아이콘이나 12×12 장식용 SVG만 지원해요. 형식 안내를 확인하세요.')}
 check(text.length<=24576&&!/[&!?]/.test(text));
 const doc=new DOMParser().parseFromString(text,'image/svg+xml'),root=doc.documentElement;
 check(root.nodeName==='svg'&&root.children.length>0&&root.children.length<=128&&root.textContent.trim()==='');
 const size=root.getAttribute('viewBox')==='0 0 12 12'?12:32;
 check(root.getAttribute('viewBox')==='0 0 '+size+' '+size);
 for(const a of root.attributes)check(['xmlns','width','height','viewBox','shape-rendering'].includes(a.name));
 const tmp=surface(size),g=tmp.g;
 for(let el of root.children){
  const tag=el.nodeName, attrs=new Map([['rect',['x','y','width','height']],['circle',['cx','cy','r']],['path',['d']]]).get(tag);
  check(attrs&&el.children.length===0&&/^#[0-9a-f]{6}$/i.test(el.getAttribute('fill')));
  for(let a of el.attributes)check(a.name==='fill'||attrs.includes(a.name));
  g.fillStyle=el.getAttribute('fill');
  if(tag==='path'){
   let str=el.getAttribute('d')||'';
   check(/^[Mm]/.test(str)&&/^[MmLlVvHhZz0-9,. +\s-]+$/.test(str)&&!/[0-9]{4}/.test(str));
   // Rebuild exported run-length paths as integer spans, without path antialiasing.
   if(/^(?:M\d+ \d+h\d+v1H\d+Z)+$/.test(str)){
    for(const match of str.matchAll(/M(\d+) (\d+)h(\d+)v1H(\d+)Z/g)){
     const [,x,y,w,end]=match.map(Number);
     check(end===x&&x+w<=size&&y<size&&w>0);g.fillRect(x,y,w,1)
    }
   }else g.fill(new Path2D(str))
  }else{
   let args=attrs.map(k=>{let raw=el.getAttribute(k)??(['x','y','cx','cy'].includes(k)?'0':'');check(/^\d{1,2}$/.test(raw)&&+raw<=size);return +raw});
   if(tag==='rect')g.fillRect(...args);else{g.beginPath();g.arc(...args,0,2*Math.PI);g.fill()}
  }
 }
 // Discard the input tree. Convert anti-aliased edges to an opaque pixel grid.
 let data=g.getImageData(0,0,size,size),count=0;
 for(let i=3;i<data.data.length;i+=4){data.data[i]=data.data[i]>=128?255:0;if(data.data[i])count++}
 check(count>0);g.putImageData(data,0,0);return tmp.c
}
const wardrobe={},studio={f:0,z:0,t:1,m:0,custom:null,io:false};
// A small language-independent contract for a list generator. Pass the relevant families only.
function appearanceGuide(families=kits.map(k=>k.id)){
 const rows=kits.filter(k=>families.includes(k.id)).map(k=>k.id+': '+k.b.join('/')+' | '+k.m.join('/'));
 return [
 'For each new item, choose an appearance matching its name, material, use and setting. Preserve existing IDs and art.',
 'Return appearance: {family, body, color, mark}. Use exact IDs from one row. Never infer stats from visuals.',
 'Colors: '+hues.join('/'),
 'family: body | mark',...rows
 ].join('\n')
}
function decodeArt(data){
 const a=data?.appearance??data;
 if(a?.family==='svg'&&typeof a.svg==='string'){
  let custom=safeVector(a.svg);
  if(custom.width!==32)throw Error('전체 아이콘은 32×32로 만들어 주세요.');
  return {f:0,z:0,t:0,m:0,custom}
 }
 const ids=indices(a);
 if(!ids)throw Error('품목과 부품 ID를 확인해 주세요.');
 const [f,z,t,m]=ids;
 let custom=a.overlay!==undefined?safeVector(a.overlay):null;
 if(custom&&custom.width!==12)throw Error('장식은 12×12로 만들어 주세요.');
 return {f,z,t,m,custom}
}
function currentArt({f,z,t,m,custom}=studio){
 if(custom?.width===32)return custom;
 let icon=drawPart(f,z,t,m,custom?'base':'all');
 if(custom){let [x,y]=[[16,11],[10,1],[13,10],[5,14],[10,[4,14,9][z]],[11,2],[15,3],[9,10],[10,8],[10,12],[16,10],[9,6]][f];icon.getContext('2d').drawImage(custom,x,y)}
 return icon
}
function openWorkshop(){
 const defaults={herb:[1,0,2,1],stone:[2,0,1,0],flower:[10,0,0,0],mush:[11,0,5,0],fish:[7,0,3,0],rabbit:[6,0,0,0],book:[8,1,1,0]};
 const [f,z,t,m]=defaults[chosen]||(/^p\d{3}$/.test(chosen)?[0,...chosen.slice(1).split('').map(Number)]:[0,0,1,0]);
 Object.assign(studio,{f,z,t,m,custom:null,io:false},wardrobe[chosen]);mix()
}
function pic(c,size=40){return '<img alt="" width="'+size+'" src="'+c.toDataURL()+'">'}
function selected(cmd,text,on,cls=''){return button(cmd,text,cls+(on?' on':''),'aria-pressed="'+on+'"')}
function mix(){
 const {f,z,t,m,custom,io}=studio,kit=kits[f],icon=currentArt(),target=items[chosen]?.[0];
 const familyButtons=kits.map((q,i)=>selected('kit:'+i,pic(drawPart(i,0,q.t,0),43)+'<span>'+q.name+'</span>',f===i,'kit')).join('');
 const large='<div class="stage art">'+pic(icon,163)+'<i class="tw" style="top:12%;left:13%">✦</i><i class="tw" style="top:65%;right:12%">✦</i></div>';
 const label=custom?.width===32?'직접 불러온 아이콘':hueNames[t]+' '+kit.shapes[z]+' · '+(custom?'내 장식':kit.details[m]);
 const row=(title,content,cls='')=>'<div class="pickrow"><h3>'+title+'</h3><div class="options '+cls+'">'+content+'</div></div>';
 const shapes=kit.shapes.map((n,i)=>selected('body:'+i,pic(drawPart(f,i,t,m,'base'),42)+n,i===z,'shape')).join('');
 const palette=swatches.map((u,i)=>button('color:'+i,t===i?'✓':'','palette'+(i===t?' on':''),'aria-pressed="'+(i===t)+'" aria-label="'+hueNames[i]+'" title="'+hueNames[i]+'" style="background:'+u[2]+'"')).join('');
 const details=kit.details.map((n,i)=>selected('mark:'+i,pic(drawPart(f,z,t,i),41)+'<span>'+n+'</span>',!custom&&i===m,'mark')).join('');
 const options=row('모양',shapes)+row('색상',palette,'colors')+row('장식',details);
 const editBox='<div class="importBox"><b>AI 외형 JSON 또는 SVG</b><textarea spellcheck="false" aria-label="외형 소스"></textarea><small>SVG는 32×32 전체 또는 12×12 장식으로 읽어요. viewBox와 단색 #RRGGBB 채우기, rect·circle·직선 path만 지원해요.</small><div class="row">'+button('sample','장식 예시','mini')+button('read','미리보기','mini')+'</div><div role="status" id="message"></div></div>';
 const html='<div class="workhead"><h2>몽글 공방</h2>'+(chosen?action('styleItem:'+chosen,'그래픽 팩 연결'):badge('픽셀 아이템'))+'</div><div class="kinds">'+familyButtons+'</div><div class="workgrid"><div class="view">'+large+'<h3>'+label+'</h3><div class="outputs">'+['PNG','SVG','JSON'].map((n,i)=>button('download:'+i,n,'mini')).join('')+'</div></div><div class="controls">'+(io?editBox:options)+'<div class="row">'+button('shuffle','✦ 랜덤 조합','mini')+button('io',io?'부품으로 돌아가기':'JSON · SVG 입력','mini')+'</div></div></div><div class="row workbottom">'+button('undo','원래 그림으로','mini')+button('wear',target?'「'+target+'」에 적용':'완료','btn')+'</div>';
 let pos=layer.scrollTop;modal(html,'workshop');layer.scrollTop=pos;
 if(io)$('.importBox textarea').value=custom&&custom.width===32?pixelSVG(icon):JSON.stringify({...appearance(f,z,t,m),...(custom?{overlay:pixelSVG(custom)}:{})},null,2);
}
function downloadArtwork(index){
 let {f,z,t,m,custom}=studio,k=kits[f],a=appearance(f,z,t,m),canvas=currentArt(),link=document.createElement('a');
 if(custom)a=custom.width===32?{family:'svg',svg:pixelSVG(canvas)}:{...a,overlay:pixelSVG(custom)};
 let ext=['png','svg','json'][index];
 link.download='mongle-'+[k.id,k.b[z],hues[t],custom?'custom':k.m[m]].join('-')+'.'+ext;
 if(!index)link.href=canvas.toDataURL();else link.href=URL.createObjectURL(new Blob([index===1?pixelSVG(canvas):JSON.stringify(a,null,2)],{type:index===1?'image/svg+xml':'application/json'}));
 link.click();if(index)setTimeout(()=>URL.revokeObjectURL(link.href),1500)
}
function handleArt(a,v){
 if(a==='mix'){openWorkshop();return true}
 if(!$('.workshop'))return false;
 let n=+v;
 if(a==='kit')Object.assign(studio,{f:n,z:0,t:kits[n].t,m:0,custom:null,io:false});
 else if(['body','color','mark'].includes(a)){
   studio[{body:'z',color:'t',mark:'m'}[a]]=n;
   if(a==='mark'||studio.custom?.width===32)studio.custom=null
 }else if(a==='shuffle'){Object.assign(studio,{z:Math.floor(Math.random()*3),t:Math.floor(Math.random()*8),m:Math.floor(Math.random()*5),custom:null,io:false})}
 else if(a==='download'){downloadArtwork(n);return true}
 else if(a==='io')studio.io=!studio.io;
 else if(a==='sample'){$('.importBox textarea').value=sampleSVG;return true}
 else if(a==='read'){
  const text=$('.importBox textarea').value.trim();
  try{
   if(text.length>26000)throw Error('소스가 너무 길어요.');
   if(text.startsWith('<'))studio.custom=safeVector(text);
   else{
    Object.assign(studio,decodeArt(JSON.parse(text)))
   }
   studio.io=false;
  }catch(e){$('#message').textContent=e instanceof SyntaxError?'JSON 형식을 확인해 주세요.':e.message;return true}
 }else return false;
 mix();return true
}
