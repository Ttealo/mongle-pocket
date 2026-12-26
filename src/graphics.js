function fromHex(source,size){
 const {c,g}=surface(size),data=g.createImageData(size,size)
 data.data.set(source.match(/../g).map(x=>parseInt(x,16)))
 g.putImageData(data,0,0)
 return c
}
function pixelsOf(c){
 const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
 for(let i=3;i<data.length;i+=4){
  if(data[i]<128)data.fill(0,i-3,i+1)
  else data[i]=255
 }
 return Array.from(data,x=>x.toString(16).padStart(2,'0')).join('')
}
function partImage(p){return fromHex(p.art.source,p.slot==='mark'?12:32)}
function itemPicture(v){
 const a=v.appearance
 if(!a)return sprite(v.icon||'star')
 const args=indices(a.fallback||a),match=a.packId&&resolvePart(state,shelf.packs,a)
 if(!match)return drawPart(...args)
 if(match.part.slot!=='mark')return partImage(match.part)
 const c=match.body?partImage(match.body):drawPart(...args,'base')
 c.getContext('2d').drawImage(partImage(match.part),match.target.x,match.target.y)
 return c
}
async function readPixels(art,size){
 fields(art,['type','source'])
 let c
 if(art.type==='svg')c=safeVector(short(art.source,24576))
 else if(art.type==='png'){
  const bytes=Uint8Array.from(atob(short(art.source,90000)),c=>c.charCodeAt(0))
  const d=new DataView(bytes.buffer)
  check(bytes.length>=33&&d.getUint32(0)===0x89504e47&&d.getUint32(4)===0x0d0a1a0a&&d.getUint32(12)===0x49484452&&d.getUint32(16)===size&&d.getUint32(20)===size,'PNG 크기나 파일 헤더 오류 · '+size+'×'+size)
  const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}))
  check(bitmap.width===size&&bitmap.height===size,'PNG 크기를 확인하세요.')
  const tmp=surface(size)
  tmp.g.drawImage(bitmap,0,0);bitmap.close();c=tmp.c
 }else{check(art.type==='rgba','PNG 또는 제한된 SVG를 선택하세요.');return art}
 check(c.width===size,'도안 크기를 확인하세요 · '+size+'×'+size)
 return {type:'rgba',source:pixelsOf(c)}
}
async function parsePack(raw){
 check(raw.format==='mongle-art'&&raw.schemaVersion===1,'그래픽 팩 파일을 선택하세요.')
 for(const p of unique(raw.parts,32))p.art=await readPixels(p.art,p.slot==='mark'?12:32)
 return normalizePack(raw)
}
function exportPack(pack){
 const file=structuredClone(pack)
 for(const part of file.parts)part.art={type:'png',source:partImage(part).toDataURL().split(',')[1]}
 saveJSON(file,file.packId+'-v'+file.revision+'.mongle-art.json')
}
let packDraft,styleTarget,styleOptions
function packList(){
 for(const [k,g] of Object.entries(state.packs))if(shelf.installations[k]!==g.installation)delete state.packs[k]
 sheet('그래픽 팩',row(action('newPack','＋ 새 팩 만들기'),action('relink','외형 다시 연결'))+
 picker(true)+'<small>보관 후 이 대화에서 쓸 부품과 AI에 허용할 부품을 따로 선택하세요.</small>'+
 shelf.packs.map((p,i)=>'<section>'+row(pic(partImage(p.parts[0]),40),'<b>'+esc(p.name)+' · v'+p.revision+'</b>',state.packs[packKey(p)]?'사용 중':'보관 중')+
 row(action('manage:'+i,'사용 설정'),action('editPack:'+i,'새 버전 만들기'),action('dlPack:'+i,'저장'),action('removePack:'+i,'삭제'))+'</section>').join(''))
}
function packForm(){
 const p=packDraft
 sheet('그래픽 팩 만들기',row(field('팩 ID',input('packId',p.packId,48)),field('이름',input('pname',p.name)),field('버전',input('pr',p.revision,5)))+
 row(field('제작자',input('author',p.author,60)),field('사용 조건',input('license',p.license,200)))+
 p.parts.map((v,i)=>row(pic(partImage(v),36),esc(v.name),esc(v.slot),action('discardPart:'+i,'제외'))).join('')+
 '<section><b>부품 추가</b>'+row(field('부품 ID',input('pid','part'+(p.parts.length+1),48)),field('이름',input('partName','새 부품')),field('종류','<select id="slot">'+option('icon','완성 아이콘')+option('body','몸체')+option('mark','장식')+'</select>'))+
 row(field('품목','<select id="family">'+kits.map(k=>option(k.id,k.name)).join('')+'</select>'),field('태그 · 쉼표로 구분',input('tags','',160)))+
 '<div id="targets"></div>'+field('PNG 또는 SVG · 몸체·아이콘 32×32 / 장식 12×12','<input type="file" id="drawing" accept=".svg,.png">')+
 '<small>파일을 선택하지 않으면 내장 예시 그림을 사용해요.</small>'+action('addPart','부품 추가 · 미리보기')+'</section>'+
 action('reviewPack','팩 검토','btn'),'packs')
 $('#slot').onchange=$('#family').onchange=targets
 targets()
}
function targets(){
 const slot=byId('slot')
 $('#targets').innerHTML=(slot==='mark'?'<small>연결할 몸체를 고르세요. 여러 품목을 선택할 수 있어요.</small><div class="targets">'+
 kits.map(k=>k.b.map((b,i)=>tick(k.id+'.'+b,k.name+' · '+k.shapes[i],byId('family')===k.id&&!i)).join('')).join('')+
 packDraft.parts.filter(v=>v.slot==='body').map(v=>tick(v.family+'.local:'+v.id,esc(v.name))).join('')+'</div>':'')+
 (slot!=='icon'?row(field('가로 위치 0~20',input('x','10',2)),field('세로 위치 0~20',input('y','10',2))):'')
}
function packMeta(){
 Object.assign(packDraft,{packId:byId('packId'),name:byId('pname'),author:byId('author'),license:byId('license'),revision:+byId('pr')})
}
async function addPart(){
 packMeta()
 const slot=byId('slot'),family=byId('family'),size=slot==='mark'?12:32
 const part={slot,id:byId('pid'),name:byId('partName'),tags:byId('tags').split(',').map(v=>v.trim()).filter(Boolean)}
 const point=()=>({x:+byId('x'),y:+byId('y')})
 if(slot==='mark')part.targets=all('[data-pick]:checked').map(el=>{
  const [family,body]=el.dataset.pick.split('.')
  return {family,body,...(body.startsWith('local:')?packDraft.parts.find(p=>'local:'+p.id===body).anchor:point())}
 })
 else part.family=family
 if(slot==='body')part.anchor=point()
 const file=$('#drawing').files[0],draft=packDraft,epoch=generation
 if(file){
  check(file.size<=64000,'부품 한 개는 64 KB 이하여야 해요.')
  const raw=/\.svg$/i.test(file.name)?{type:'svg',source:await file.text()}:{type:'png',source:btoa(String.fromCharCode(...new Uint8Array(await file.arrayBuffer())))}
  part.art=await readPixels(raw,size)
 }else{
  const canvas=slot==='mark'?safeVector(sampleSVG):drawPart(kits.findIndex(k=>k.id===family),0,1,0,slot==='body'?'base':'all')
  part.art={type:'rgba',source:pixelsOf(canvas)}
 }
 if(epoch!==generation||draft!==packDraft||!$('#drawing'))return
 packDraft=normalizePack({...draft,parts:[...draft.parts,part]})
 packForm()
}
function inspectPack(pack,index=-1){
 packDraft=pack
 const key=packKey(pack),saved=index>=0,match=shelf.packs.find(v=>packKey(v)===key)
 const conflict=match&&JSON.stringify(pack)!==JSON.stringify(match)
 sheet(esc(pack.name)+' · v'+pack.revision,'<small>'+[key,pack.author,pack.license].filter(Boolean).map(esc).join(' · ')+'</small>'+
 (saved?'<small>AI 허용 시 별칭과 품목, 태그만 보냅니다. 변경 시 같은 팩의 다른 버전은 이 대화에서 꺼집니다.</small>':'')+
 pack.parts.map((p,i)=>'<section>'+row(pic(partImage(p),48),'<b>'+esc(p.name)+'</b>',badge(({mark:'장식',body:'몸체',icon:'완성 아이콘'})[p.slot]),esc(p.tags.join(' · ')))+
 '<small>'+esc(p.targets?.map(t=>t.family+' / '+t.body+' ('+t.x+', '+t.y+')').join(', ')||p.family)+'</small>'+
 (saved?row(tick('m'+i,'직접 사용',usable(state,pack,p.id)),tick('a'+i,'AI 허용',usable(state,pack,p.id,true)),tick('e'+i,'내보내기',true)):'')+'</section>').join('')+
 (saved?row(action('saveGrant:'+index,'이 대화에 적용','btn'),action('exportParts','선택 부품 저장')):conflict?'<p>같은 ID와 버전의 내용이 달라요. 새 버전으로 보관하세요.</p>'+action('bump','버전 변경'):match?'<p>이미 보관한 팩입니다.</p>'+action('manage:'+shelf.packs.indexOf(match),'사용 설정'):action('storePack','보관함에 저장','btn')),'packs')
}
function stylesFor(id){
 check(id&&items[id],'대상 아이템을 선택하세요.')
 styleTarget=id;styleOptions=artOptions(state,shelf.packs)
 const current=definitions(state).find(v=>v.id===id)
 sheet('외형 연결',row(img(id,48),'<b>'+esc(items[id][0])+'</b>',action('packs','팩 설정'))+
 (current.appearance?.packId?'<p>필요한 팩 · '+esc(packKey(current.appearance))+'</p>':'')+
 '<small>적용한 품목만 변경됩니다. 다른 아이템과 획득 기록은 유지돼요.</small>'+
 '<div class="tiles">'+styleOptions.map(({part,pack,look},i)=>action('previewStyle:'+i,pic(itemPicture({appearance:look}),52)+'<span>'+esc(part.name)+'<small>'+esc(pack.name)+' · '+esc(look.fallback.body)+'</small></span>','tile')).join('')+'</div>'+
 (styleOptions.length?'':'<p>그래픽 팩에서 직접 사용할 부품을 선택하세요.</p>'),'create')
}
function previewStyle(i){
 const {part,look}=styleOptions[i]
 sheet('적용 미리보기',row(img(styleTarget,80),'→','<div id="newIcon"></div>')+
 (part.slot==='mark'&&!look.bodyId?field('몸체 색상','<select id="shade">'+hues.map((h,j)=>option(h,hueNames[j])).join('')+'</select>'):'')+
 action('connectStyle:'+i,esc(items[styleTarget][0])+'에 적용','btn'),'styleItem:'+styleTarget)
 const paint=()=>{if($('#shade'))look.fallback.color=byId('shade');$('#newIcon').innerHTML=pic(itemPicture({appearance:look}),108)}
 if($('#shade'))$('#shade').onchange=paint
 paint()
}
Object.assign(commands,{
 packs:packList,newPack:()=>{packDraft={format:'mongle-art',schemaVersion:1,packId:'my-pack',revision:1,name:'내 그래픽 팩',parts:[]};packForm()},
 addPart,discardPart:i=>{packMeta();packDraft.parts.splice(+i,1);packForm()},
 reviewPack:()=>{packMeta();inspectPack(normalizePack(packDraft))},
 importPack:async()=>{const epoch=generation,p=await parsePack(await readJSON());if(epoch===generation&&$('#file'))inspectPack(p)},
 editPack:i=>{packDraft=structuredClone(shelf.packs[i]);commands.bump()},
 bump:()=>{packDraft.revision++;packForm()},
 storePack:()=>shelfChange({file:packDraft},()=>{packList();report('보관했어요. 사용 설정에서 부품을 켜 주세요.')}),
 manage:i=>inspectPack(shelf.packs[i],+i),
 saveGrant:i=>{
  const selected=key=>packDraft.parts.filter((p,j)=>$('[data-pick="'+key+j+'"]').checked).map(p=>p.id)
  send({kind:'pack',index:+i,libraryRev:shelf.rev,manual:selected('m'),ai:selected('a')},()=>saved('그래픽 팩 사용 설정을 저장했어요.'))
 },
 exportParts:()=>exportPack(partialPack(packDraft,packDraft.parts.filter((p,i)=>$('[data-pick="e'+i+'"]').checked).map(p=>p.id))),
 dlPack:i=>exportPack(shelf.packs[i]),
 removePack:i=>removeEntry('packs',i),dropPack:i=>shelfChange({remove:'packs',index:+i},()=>{packList();render()}),
 styleItem:stylesFor,relink:creator,previewStyle,
 connectStyle:i=>{
  const look=styleOptions[i].look
  send({kind:'art',item:styleTarget,look,libraryRev:shelf.rev,pixels:pixelsOf(itemPicture({appearance:look}))},()=>saved('선택한 아이템에 연결했어요.'))
 }
})
