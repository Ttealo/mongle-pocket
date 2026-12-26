const modeNames={semi:'반자동',manual:'수동',auto:'자동'}
const symbols={draw:'capsule',craft:'pot',gather:'herb',reward:'star'}
let sceneRequest='',cardRevision='',refreshTimer=null,activeScene=null,visibleCards=[]
const mounts=new Map()
function refreshCards(){
 clearTimeout(refreshTimer)
 refreshTimer=setTimeout(()=>{
  if(!getChat()||!mounts.size)return
  cardRevision=makeId()
  ctx.sendToBackend({channel:'mongle-v1',requestId:cardRevision,type:'cards',chatId:getChat()})
 },120)
}
function paintCards(){
 for(const [scope,el] of mounts){
  const card=visibleCards.find(v=>scope.startsWith('message:'+v.message+':'))
  el.replaceChildren()
  if(!card)continue
  const b=document.createElement('button')
  b.type='button'
  b.dataset.mongleScene=card.kind
  b.style.cssText='display:flex;align-items:center;gap:9px;margin:8px 0 2px;max-width:100%;padding:8px 12px;border:2px solid #735080;box-shadow:0 3px #583c63;border-radius:14px;background:#fff4d5;color:#482e50;font:600 13px/1.5 sans-serif;cursor:pointer;text-align:left;overflow-wrap:anywhere'
  const icon=document.createElement('img')
  icon.src=sprite(symbols[card.kind]).toDataURL();icon.width=30;icon.alt='';icon.style.imageRendering='pixelated'
  const detail=document.createElement('span'),status=document.createElement('small')
  detail.textContent=card.label
  status.style.cssText='display:block;color:#84529a;font-weight:bold'
  status.textContent=sceneKinds[card.kind]+' · '+({loading:'준비 중',ready:'목록 보기',failed:'다시 확인',done:'결과 보기'}[card.status]||(card.ai?'열면 서브 AI 1회':'열기'))+' ›'
  if(card.remaining)status.textContent+=' · '+card.remaining+'회 남음'
  detail.append(status);b.append(icon,detail)
  b.onclick=e=>{e.stopPropagation();open('',card.message,card.key)}
  el.append(b)
 }
}
function sceneMount(el,scope){
 const host=document.createElement('span')
 el.append(host);mounts.set(scope,host);refreshCards()
 return ()=>{if(mounts.get(scope)===host)mounts.delete(scope);host.remove()}
}
const offTags=ctx.messages?.registerTagInterceptor?.({tagName:'mp',removeFromMessage:true},refreshCards)
const offCards=ctx.onBackendMessage(msg=>{
 if(msg?.chatId!==getChat())return
 if(msg.channel==='mongle-scenes')return refreshCards()
 if(msg.channel==='mongle-v1'&&msg.requestId===cardRevision){
  visibleCards=msg.cards||[]
  paintCards()
 }
})
const offSwipes=['MESSAGE_SWIPED','SWIPE_EDITED','MESSAGE_DELETED'].map(name=>ctx.events.on(name,refreshCards))
function sourceSelector(kind,id,value,allowAI=true){
 const f=toFile(state,sites,stockRecipes),g=sceneGroup(kind)
 const entries=f[g].map((v,i)=>{
  const index=g==='draws'?Number(v.id.slice(1)):i
  const l=state.lists[index]
  return option(index,v.name+(g==='draws'&&l.cost?' · '+l.cost+' 코인'+(l.locked?' (연결 필요)':''):''),index===value)
 })
 return '<select id="'+id+'">'+(allowAI?option('','지침으로 생성 · AI 1회',value==null):'')+entries.join('')+'</select>'
}
function linkSettings(){
 const link=state.link
 sheet('채팅 연동',tick('enabled','이 대화에서 연동하기',link.enabled)+
 '<div class="modes">'+Object.entries(modeNames).map(([k,n])=>'<label><input type="radio" name="mode" value="'+k+'" '+(k===link.mode?'checked':'')+'><b>'+n+'</b><small>'+({semi:'제안을 열 때',manual:'직접 시작할 때',auto:'새 답변이 끝날 때'})[k]+'</small></label>').join('')+'</div>'+
 '<small>자동도 목록까지만 준비해요. 뽑기·채집·제작·수령은 직접 확인해야 합니다.</small>'+
 '<section><b>활동별 목록</b><div class="sourceGrid">'+Object.keys(sceneKinds).map(k=>field(img(symbols[k],22)+sceneKinds[k],sourceSelector(k,'source-'+k,link.sources[k]))).join('')+'</div></section>'+
 '<section><b>서브 연결</b><select id="sub">'+option('','사용 안 함')+'</select>'+action('loadSub','연결 목록 불러오기')+
 tick('fast','Vertex 3.8 Flash 활동 추천은 낮은 추론 사용',link.fast!==false)+
 '<small>저장 목록은 호출하지 않아요. 즉석 생성은 지정한 연결에 장면 단서·관련 지침·허용한 외형 후보와 제작 시 재료 최대 8종을 보냅니다. 자동에서는 추가 비용이 발생할 수 있어요.</small></section>'+
 '<small>연동 중에는 확정 결과를 다음 일반 답변에 전합니다. 끄면 미전달 결과와 제안이 지워지고 가방과 기록은 유지돼요.</small>'+
 action('saveLink','이 대화에 저장','btn'))
 available=link.profile?[{...link.profile,name:'현재 연결'}]:[]
 if(link.profile)$('#sub').innerHTML+=option(0,link.profile.provider+' / '+link.profile.model,true)
 if(!link.profile&&state.profile)commands.loadSub()
}
function manualScene(){
 if(!state.link.enabled)return
 const existing=visibleCards.find(v=>v.message===sourceMessage)
 if(existing)return fetchScene({key:existing.key})
 sheet('이 장면에서 시작',field('활동','<select id="sceneKind">'+Object.keys(sceneKinds).map(k=>option(k,sceneKinds[k])).join('')+'</select>')+
 field('장면 한 줄 · 원문 전체는 보내지 않아요',input('manualCue','',300))+'<section id="manualList"></section>'+
 '<small>남은 기회는 실행 전에 확인할 수 있어요.</small>'+action('startManual','목록 준비','btn'))
 const update=()=>{
  const k=byId('sceneKind')
  $('#manualList').innerHTML=sourceSelector(k,'manualIndex',state.link.sources[k])
  const caption=()=>{ $('[data-do="startManual"]').textContent=byId('manualIndex')===''?'목록 준비 · 서브 AI 1회':'저장 목록 보기' }
  $('#manualIndex').onchange=caption;caption()
 }
 $('#sceneKind').onchange=update;update()
}
function fetchScene(opts){
 sheet('장면 준비',stage('bag',82)+'<small>후보를 확인하는 동안에는 재료와 코인을 쓰지 않아요.</small>')
 query({kind:'prepareScene',...opts},previewScene)
}
function usageLine(u){
 const count=Number.isInteger(u.prompt_tokens)&&Number.isInteger(u.completion_tokens)?' · 입력 '+u.prompt_tokens+' / 출력 '+u.completion_tokens+'토큰':''
 return '<small class="usage">첫 생성 '+(u.ms/1000).toFixed(1)+'초'+count+' · 다시 열기 무료</small>'
}
function previewScene(event,recipeIndex=0,placeIndex=0){
 selectedRecipe=recipeIndex;selectedPlace=placeIndex
 activeScene=event
 if(event.status==='done')return review(event.receipt)
 const {kind,file,index}=event
 const bench=event.key.startsWith('bench_')
 const alternatives=bench?row(action('editMaterials','재료 다시 고르기'),action('freshRecipes','새 추천 · AI 1회')):event.remaining?'':'<details '+(file?'':'open')+'><summary>다른 목록 선택</summary>'+sourceSelector(kind,'replace',index,false)+
 row(action('useStored','저장 목록 사용'),action('retryScene','다시 만들기 · AI 1회'),action('chat','연동 설정'))+'</details>'
 if(!file)return sheet(sceneKinds[kind],'<p>'+esc(event.error||'준비가 중단됐어요. 직접 다시 시도해 주세요.')+'</p>'+alternatives)
 const group=sceneGroup(kind),v=file[group][recipeIndex]
 const item=k=>file.items.find(x=>x.id===k)
 const picture=k=>index===null&&!(kind==='craft'&&k!==v.product.item)?pic(itemPicture(item(k)),45):img(k,45)
 const name=r=>esc(item(r.item).name)+' × '+r.qty
 const line=(r,info)=>row(picture(r.item),'<b>'+name(r)+'</b>',info)
 const cost=v.cost?.amount||0,locked=index!==null&&v.cost&&state.lists[index]?.locked
 let html='<section>'+row(img(symbols[kind],35),'<b>'+esc(event.label)+'</b>',badge(index===null?'즉석 목록':'저장 목록'))+'<h3>'+esc(v.name)+'</h3>'
 let enabled=true
 if(group==='draws'){
  if(v.bonus)html+=line(v.bonus,badge('확정'))
  for(const bonus of v.extras??[])html+=line(bonus,badge('확정'))
  const total=v.pool.reduce((n,r)=>n+r.weight,0)
  if(v.kind==='choice'&&v.pool.length>1)html+=field('받을 아이템','<select id="pickScene">'+v.pool.map(r=>option(r.item,item(r.item).name+' × '+r.qty)).join('')+'</select>')
  for(const r of v.pool)html+=line(r,v.kind==='choice'?(v.pool.length>1?'직접 선택':'확정'):+(100*r.weight/total).toFixed(2)+'%')
  html+='<p>'+(cost?'비용 '+cost+' 코인 · 보유 '+coins+' 코인':'무료')+'</p>'
  enabled=!locked&&coins>=cost
  if(kind==='draw'&&v.turns>1)html+='<small>남은 뽑기 '+(event.remaining??v.turns)+'회 · 한 번씩 확인해요.</small>'
  if(locked)html+=action('unlockScene','뽑기에서 코인 연결')
  else if(!enabled)html+='<small>코인이 부족해요.</small>'
 }else if(kind==='gather'){
  const p=placesOf(v)[placeIndex]
  html+=placeButtons(v,placeIndex,'choosePlace')+p.guaranteed.map(r=>line(r,'확정')).join('')+
    (p.extra?line(p.extra,chanceText(p.extra)):'')+'<small>무료 · 코인 +2 · 남은 채집 '+(event.remaining??v.turns??1)+'회</small>'
 }else{
  if(file.recipes.length>1)html+=choices(file)
  html+='<small>소모할 재료</small>'
  for(const r of v.ingredients){
   const n=bag[r.item]||0
   if(n<r.qty)enabled=false
   html+=line(r,'보유 '+n)
  }
  html+=line(v.product,badge('완성품'))+'<p>'+esc(item(v.product.item).description)+'</p>'
  if(!enabled)html+='<small>재료가 부족해요. 채집 후 다시 열어 주세요.</small>'
 }
 const label=kind==='craft'?'제작 시작':kind==='gather'?'채집하기':v.kind==='choice'?'보상 받기':cost?cost+'코인으로 1회 뽑기':'1회 뽑기'
 html+='</section><small>'+(state.link.enabled?'확정 결과는 다음 일반 답변에 반영돼요.':'결과는 이 가방에만 저장돼요.')+'</small>'
 if(event.usage)html+=usageLine(event.usage)
 if(event.receipt)html+='<small>직전 결과 · '+esc(rewardText(event.receipt.rewards))+'</small>'
 sheet(sceneKinds[kind]+' 확인',html+(enabled?action('confirmScene',label,'btn gold'):'')+
 (index===null&&kind==='craft'?action('keepRecipe','선택한 제작법 저장 · 적용'):'')+
 (index===null?action('keepScene',kind==='craft'?'전체 제작법 프리셋으로 보관':'프리셋으로 보관'):'')+alternatives,null)
}
Object.assign(commands,{
 chat:linkSettings,manualScene,
 loadSub:()=>query({kind:'profiles'},p=>{
  available=p
  const selected=state.link.profile?.id||state.profile
  $('#sub').innerHTML=option('','사용 안 함')+p.map((v,i)=>option(i,v.name+' · '+v.provider+' / '+v.model,v.id===selected)).join('')
  if(!p.length)report('사용 가능한 단일 모델 연결이 없어요. 저장 목록을 선택할 수 있어요.')
 }),
 saveLink:()=>{
  const mode=$('[name=mode]:checked').value,enabled=$('[data-pick=enabled]').checked
  const profile=byId('sub')===''?null:available[+byId('sub')]
  const sources=Object.fromEntries(Object.keys(sceneKinds).map(k=>[k,byId('source-'+k)===''?null:+byId('source-'+k)]))
  send({kind:'configure',mode,enabled,profile,sources,fast:$('[data-pick=fast]').checked},()=>{
    saved(enabled?modeNames[mode]+' 연동을 켰어요.'+(profile?'':' 즉석 생성에는 서브 연결이 필요해요.'):'연동을 껐어요.')
    refreshCards()
  })
 },
 startManual:()=>{
  const activity=byId('sceneKind'),index=byId('manualIndex'),label=byId('manualCue')
  check(label||index!=='','생성할 장면을 한 줄로 적어 주세요.')
  fetchScene({manual:true,message:sourceMessage,activity,label:label||sceneKinds[activity],index:index===''?undefined:+index,retry:index===''})
 },
 useStored:()=>fetchScene({key:activeScene.key,index:+byId('replace')}),
 retryScene:()=>fetchScene({key:activeScene.key,retry:true}),
 keepScene:()=>shelfChange({file:activeScene.file},()=>report('보관함에 저장했어요.')),
 unlockScene:()=>{listIndex=activeScene.index;tab=1;choice='';close();render()},
 confirmScene:()=>{
   const {key,version,file,kind,index}=activeScene
   const pictures={}
   if(index===null)for(const v of file.items)if(v.appearance?.packId)pictures[v.id]=pixelsOf(itemPicture(v))
   const pick=$('#pickScene')?.value||file.draws[0]?.pool[0].item
   tab=kind==='gather'?2:kind==='craft'?3:1
   send({kind:'runScene',key,version,recipe:file.recipes[selectedRecipe]?.id,place:selectedPlace,pick,pictures,libraryRev:shelf.rev},(receipt,before)=>{
    refreshCards();showReceipt(receipt,before)
   })
 }
})
refreshCards()
