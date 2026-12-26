let transfer
function saveJSON(file,filename){
 const a=document.createElement('a')
 a.download=filename
 a.href=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function picker(graphic=false){
 return field(graphic?'그래픽 팩 · .mongle-art.json':'콘텐츠 · .mongle.json','<input id="file" type="file" accept=".json,application/json">')+action(graphic?'importPack':'importFile','파일 검사 · 미리보기')
}
async function readJSON(){
 const f=$('#file').files[0]
 check(f&&f.size<=1048576,'1 MB 이하 JSON 파일을 선택하세요.')
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer()))}
 catch{throw Error('UTF-8 JSON 파일을 확인하세요.')}
}
function shelfPage(){
 sheet('프리셋 보관함',picker()+'<small>보관한 항목은 다른 대화에서도 선택할 수 있어요.</small>'+
 shelf.presets.map((p,i)=>row('<b>'+esc(p.name)+' · v'+p.revision+'</b>',action('openFile:'+i,'검토 · 적용'),action('dlFile:'+i,'저장'),action('removeFile:'+i,'삭제'))).join('')+action('export','현재 대화에서 내보내기'))
}
function selectedFile(){
 const {file}=transfer,picks={}
 for(const group of ['guides',...groups])picks[group]=all('input[data-pick^="'+group+'."]:checked').map(el=>el.dataset.pick.split('.')[1])
 return subset({...file,name:byId('fname'),revision:+byId('revision')},picks)
}
function detail(file,g,v){
 const name=k=>file.items.find(a=>a.id===k)?.name
 const qty=r=>esc(name(r.item))+' × '+r.qty
 if(g==='items')return esc(v.description)+(v.appearance?.packId?' · '+esc(packKey(v.appearance)):'')
 if(g==='recipes')return v.ingredients.map(qty).join(' + ')+' → '+qty(v.product)
 if(g==='gathering')return placesOf(v).map(p=>esc(p.name)+' · 확정 '+p.guaranteed.map(qty).join(' + ')+
   (p.extra?' · '+qty(p.extra)+' '+chanceText(p.extra):'')).join('<br>')+' · 장면당 '+(v.turns||1)+'회'
 const total=v.pool.reduce((n,r)=>n+r.weight,0)
 return (v.cost?v.cost.amount+' '+esc(v.cost.currency):'무료')+(v.turns>1?' · 장면당 뽑기 '+v.turns+'회':'')+' / '+(v.bonus?'확정 '+[v.bonus,...v.extras??[]].map(qty).join(' + ')+' + ':'')+
 v.pool.map(r=>qty(r)+(v.kind==='choice'?' 선택':' ('+ +(100*r.weight/total).toFixed(2)+'%)')).join(' · ')
}
function previewFile(input,mode){
 const file=normalizePreset(input),out=mode==='export'
 transfer={file,mode}
 const html=row(field('이름',inputBox(file.name)),field('버전','<input id="revision" type="number" min="1" max="99999" value="'+file.revision+'">'))+
 row(action('select:all','전체'),action('select:guides','지침만'),action('select:content','콘텐츠만'),action('select:none','해제'))+
 '<small>필요한 아이템은 자동 포함돼요. 가방 수량·코인 잔액·수령 기록·연결 정보는 제외됩니다.</small>'+
 (Object.keys(file.guides).length?'<details open><summary>지침 · '+Object.keys(file.guides).length+'</summary>'+
 Object.entries(file.guides).map(([k,v])=>'<section>'+tick('guides.'+k,guideNames[k],out&&k!=='note')+
 (out?'':'<small>현재 · '+guideText(state.guides[k])+'</small>')+'<p>'+guideText(v)+'</p></section>').join('')+'</details>':'')+
 groups.map(g=>file[g].length?'<details '+(file[g].length<8?'open':'')+'><summary>'+groupNames[g]+' · '+file[g].length+'</summary>'+
 file[g].map(v=>'<section>'+tick(g+'.'+v.id,(g==='items'?pic(itemPicture(v),30):'')+esc(v.name)+' <small>'+esc(v.id)+'</small>',true)+
 '<small>'+detail(file,g,v)+'</small></section>').join('')+'</details>':'').join('')+
 '<div id="summary"></div>'+row(action('storeFile','보관함에 저장'),action('downloadFile','파일로 저장'))+
 (out?'':action('applyFile','선택한 내용만 이 대화에 적용','btn'))
 sheet(out?'프리셋 내보내기':'프리셋 검토',html,out?'home':'presets')
 $('.sheetBody').oninput=transferSummary
 transferSummary()
}
function inputBox(value){return input('fname',value)}
function transferSummary(){
 const el=$('#summary')
 try{
  const f=selectedFile()
  const info=mergeFile(structuredClone(state),f,sites,stockRecipes)
  const deps=f.items.filter(v=>!$('[data-pick="items.'+v.id+'"]').checked)
  const packs=[...new Set(f.items.filter(v=>v.appearance?.packId).map(v=>packKey(v.appearance)))]
  el.innerHTML='<b>지침 '+Object.keys(f.guides).length+' · '+groups.map(g=>groupNames[g]+' '+f[g].length).join(' · ')+'</b>'+
  (deps.length?'<p>자동 포함 · '+deps.map(v=>esc(v.name)).join(', ')+'</p>':'')+
  (transfer.mode!=='export'?'<p>신규 '+info.added+' · 재사용 '+info.reused+' · 코인 연결 필요 '+info.locked+'</p>'+
  (info.collisions.length?'<p>동명 항목 별도 추가 · '+info.collisions.map(esc).join(', ')+'</p>':''):'')+
  packs.map(k=>{const i=shelf.packs.findIndex(v=>packKey(v)===k)
   return '<p>필요한 팩 · '+esc(k)+' '+(i<0?'미보관 · 기본 외형 사용':action('dlPack:'+i,'팩 따로 저장'))+'</p>'}).join('')+
  (shelf.presets.some(p=>JSON.stringify(p)===JSON.stringify(f))?'<small>이미 보관한 구성입니다.</small>':'')+
  '<details><summary>파일 내용 확인</summary><pre>'+esc(JSON.stringify(f,null,2))+'</pre></details>'
 }catch(e){el.textContent=e.message}
}
function shelfChange(cmd,cb){
 query({kind:'shelf',...cmd},answer=>{shelf=answer;cb()})
}
function removeEntry(group,i){
 const name=shelf[group][i].name
 sheet('보관함에서 삭제','<p>'+esc(name)+'</p><p>대화에 적용한 목록과 이미 저장된 아이템 그림은 유지됩니다. 삭제한 팩은 다시 불러와야 새로 조합할 수 있어요.</p>'+
 action(group==='packs'?'dropPack:'+i:'dropFile:'+i,'삭제 확인','btn'),group)
}
function creator(){
 sheet('콘텐츠 만들기',row(...groups.map(g=>action('new:'+g,groupNames[g])))+
 '<small>아이템을 먼저 등록하면 채집과 제작법, 뽑기에 사용할 수 있어요. 등록만으로 아이템이 지급되지는 않아요.</small>'+
 '<div class="catalog">'+definitions(state).map(v=>row(img(v.id,32),esc(items[v.id][0]),action('styleItem:'+v.id,'외형 연결'))).join('')+'</div>')
}
function itemSelect(id){return '<select id="'+id+'">'+ids.map(k=>option(k,items[k][0])).join('')+'</select>'}
function placeFields(){
 const extra=suffix=>row(field('추가 발견 · 1개','<select id="extra'+suffix+'">'+option('','없음')+ids.map(k=>option(k,items[k][0])).join('')+'</select>'),
  field('확률 (%)','<input id="chance'+suffix+'" type="number" value="20" min="1" max="100">'))
 return extra('')+field('채팅 장면당 채집 횟수 · 1~5','<input id="turns" type="number" min="1" max="5" value="1">')+
  '<details><summary>다른 장소도 함께 등록</summary>'+field('두 번째 장소 이름',input('place2'))+field('확정 품목 · 1개',itemSelect('main2'))+extra('2')+'</details>'
}
function newContent(g){
 if(g==='draws'){tab=1;render();return editList(true)}
 const icon=field('내장 그림','<select id="baseIcon">'+stockIds.map(k=>option(k,stock[k][0])).join('')+'</select>')
 const qty='<input id="resultQty" type="number" min="1" max="999" value="1">'
 const html=g==='items'?field('분류','<select id="itemKind">'+option('material','재료')+option('product','제작품')+option('collectible','수집품')+'</select>')+icon+field('설명',input('idesc','',280)):
 (g==='recipes'?row(field('완성품',itemSelect('product')),field('수량',qty)):'')+
 '<b>'+(g==='recipes'?'소모 재료':'획득 아이템')+' · 최대 8종</b><div class="amounts">'+ids.map(k=>field(img(k,24)+esc(items[k][0]),'<input type="number" min="0" max="999" value="0" data-qty="'+k+'">')).join('')+'</div>'
 sheet(groupNames[g]+' 등록',field('이름',input('cname'))+html+(g==='gathering'?placeFields():'')+action('add:'+g,'이 대화에 등록','btn'),'create')
}
function addContent(g){
 const name=title(byId('cname'))
 const file={format:'mongle-pocket',schemaVersion:1,revision:1,name}
 if(g==='items')file.items=[{id:'new',name,kind:byId('itemKind'),description:byId('idesc'),icon:byId('baseIcon')}]
 else{
  const rows=all('[data-qty]').filter(el=>el.valueAsNumber!==0).map(el=>({item:el.dataset.qty,qty:el.valueAsNumber}))
  file[g]=[g==='recipes'?{id:'new',name,ingredients:rows,product:{item:byId('product'),qty:+byId('resultQty')}}:{id:'new',name,guaranteed:rows}]
  if(g==='gathering'){
    const first=file.gathering[0]
    first.turns=+byId('turns')
    if(byId('extra'))first.extra={item:byId('extra'),qty:1,chance:+byId('chance')}
    if(byId('place2')){
      first.places=[{name:byId('place2'),guaranteed:[{item:byId('main2'),qty:1}],
        ...(byId('extra2')?{extra:{item:byId('extra2'),qty:1,chance:+byId('chance2')}}:{})}]
    }
  }
  const needed=references(g,file[g][0]).map(v=>v.item)
  file.items=definitions(state).filter(v=>needed.includes(v.id))
 }
 const f=normalizePreset(file)
 send({kind:'apply',file:f},()=>{close();render();creator();report('등록을 마쳤어요. 동일한 정의는 재사용했어요.')})
}
Object.assign(commands,{
 presets:shelfPage,export:()=>previewFile(toFile(state,sites,stockRecipes),'export'),
 importFile:async()=>{const epoch=generation,file=await readJSON();if(epoch===generation&&$('#file'))previewFile(file,'import')},
 openFile:i=>previewFile(shelf.presets[i],'import'),
 dlFile:i=>saveJSON(shelf.presets[i],'preset.mongle.json'),
 downloadFile:()=>saveJSON(selectedFile(),'preset.mongle.json'),
 storeFile:()=>shelfChange({file:selectedFile()},()=>{shelfPage();report('보관했어요. 같은 구성은 한 번만 저장돼요.')}),
 applyFile:()=>{
  const file=selectedFile(),preview=structuredClone(state),pictures={}
  mergeFile(preview,file,sites,stockRecipes)
  for(const item of preview.extra.items.slice(state.extra.items.length)){
    if(item.appearance?.packId)pictures[item.id]=pixelsOf(itemPicture(item))
  }
  send({kind:'apply',file,pictures,libraryRev:shelf.rev},()=>saved('선택한 내용이 적용됐어요.'))
 },
 removeFile:i=>removeEntry('presets',i),
 dropFile:i=>shelfChange({remove:'presets',index:+i},shelfPage),
 select:mode=>{
   for(const el of all('[data-pick]')){
     const isGuide=el.dataset.pick.startsWith('guides.')
     el.checked=(mode==='all'&&el.dataset.pick!=='guides.note')||(mode==='content'&&!isGuide)||(mode==='guides'&&isGuide&&el.dataset.pick!=='guides.note')
   }
   transferSummary()
 },
 create:creator,new:newContent,add:addContent
})
