let sessionDraft=null
const esc=v=>escapeText(v??'').replaceAll("'","&#39;")
const all=selector=>Array.from(root.querySelectorAll(selector))
const action=(key,text,cls='mini')=>'<button type="button" class="'+cls+'" data-do="'+key+'">'+text+'</button>'
const input=(id,value='',max=40)=>'<input type="text" maxlength="'+max+'" id="'+id+'" value="'+esc(value)+'">'
const option=(v,label,on=false)=>'<option value="'+esc(v)+'" '+(on?'selected':'')+'>'+esc(label)+'</option>'
const field=(label,body)=>'<label class="field"><span>'+label+'</span>'+body+'</label>'
const row=(...parts)=>'<div class="line">'+parts.join('')+'</div>'
const tick=(id,text,on=false)=>'<label class="tick"><input type="checkbox" data-pick="'+id+'" '+(on?'checked':'')+'>'+text+'</label>'
const byId=id=>$('#'+id).value.trim()
const query=(cmd,callback)=>send({...cmd,libraryRev:shelf.rev},callback,true)
function report(text){const el=$('#status');if(el)el.textContent=text}
function sheet(name,body,back='home'){
 modal('<div class="sheetHead">'+(back?action(back,'‹ 뒤로'):'')+'<h2>'+name+'</h2></div><div class="sheetBody">'+body+'</div><div id="status" role="status"></div>','settings')
 $('.settings').scrollTop=0
}
function settingsHome(){
 worldRows=[];draftResult=null;sessionDraft=null
 const section=(k,icon,name,detail)=>action(k,img(icon,46)+'<span><b>'+name+'</b><small>'+detail+'</small></span>›','tile')
 sheet('주머니 설정',action('chat',img('capsule',36)+'<span><b>채팅 연동</b><small>'+modeNames[state.link.mode]+' · '+(state.link.enabled?'사용 중':'꺼짐')+' · 활동별 목록과 서브 연결</small></span>›','tile')+'<div class="tiles">'+
 section('guides','book','세계관 · 지침','한 줄 설정과 서브 AI 초안')+
 section('create','herb','콘텐츠 만들기','아이템 · 채집 · 제작법 · 뽑기')+
 section('export','bag','프리셋 내보내기','필요한 재료를 자동으로 포함')+
 section('presets','key','프리셋 보관함','파일 불러오기 · '+shelf.presets.length+'개 보관')+
 section('packs','flower','그래픽 팩','부품 등록 · 가져오기 · 사용 설정')+
 section('suggest','star','목록 초안 만들기','저장된 지침으로 서브 AI 1회')+'</div>'+
 row(button('help','? 도움말','mini'),button('mix','몽글 공방','mini'))+'<small>설정과 적용은 이 대화에만, 보관함은 내 계정에 저장돼요.</small>','')
}
function readGuides(){
 const guides={}
 for(const k in guideNames)guides[k]=byId('g-'+k)
 guides.currency={guide:guides.currency,name:byId('currencyName'),unit:byId('unit'),reference:byId('reference')}
 const origins={...sessionDraft.origins}
 for(const k in guides)if(JSON.stringify(sessionDraft.guides[k])!==JSON.stringify(guides[k]))origins[k]='직접 작성'
 sessionDraft={guides:guidesOf(guides),origins,profile:sessionDraft.profile}
}
function guideEditor(reset=false){
 if(reset)sessionDraft=structuredClone({guides:state.guides,origins:state.origins,profile:state.profile})
 const d=sessionDraft.guides
 sheet('세계관 · 지침',row(action('books','연결된 세계관으로 설정'),action('defaults','기본값으로 채우기'))+
 field('세계관 한 줄 · 선택',input('g-note',d.note,240))+
 Object.entries(guideNames).filter(([k])=>k!=='note').map(([k,n])=>'<section>'+row('<b>'+n+'</b>','<small>'+esc(sessionDraft.origins[k]||'기본값')+'</small>',action('reset:'+k,'초기화'))+
 '<textarea aria-label="'+n+'" id="g-'+k+'" maxlength="600">'+esc(k==='currency'?d[k].guide:d[k])+'</textarea>'+
 (k==='currency'?row(field('화폐명',input('currencyName',d.currency.name)),field('단위',input('unit',d.currency.unit,24)))+field('가격 예시 · 참고용',input('reference',d.currency.reference,180)):'')+'</section>').join('')+
 '<small>재화 지침을 바꿔도 코인과 비용은 그대로예요. 적용 전에는 저장되지 않아요.</small>'+action('saveGuides','이 대화에 적용','btn'))
}
function profileBox(profiles){
 return field('서브 연결 · 직접 선택','<select id="profile">'+option('','연결 선택')+profiles.map((p,i)=>option(i,p.name+' · '+p.provider+' / '+p.model,p.id===state.profile)).join('')+'</select>')+
 '<small>선택한 연결로만 요청합니다. 호출 비용이 발생할 수 있어요.</small>'
}
function selectedProfile(){
 const v=byId('profile'),p=v!==''&&available[+v]
 check(p,'단일 모델 서브 연결을 선택해 주세요.')
 return {profile:p.id,model:p.model,provider:p.provider}
}
let available=[],worldRows=[]
function loadBooks(){
 readGuides()
 query({kind:'books'},result=>{
  worldRows=result.entries
  if(!worldRows.length)return report(result.warnings.join(' ')||'읽을 수 있는 연결 항목이 없어요. 직접 작성할 수 있어요.')
  query({kind:'profiles'},profiles=>{
   available=profiles
   sheet('전송할 항목 선택',profileBox(profiles)+
    '<small>채팅과 캐릭터의 연결 자료만 표시해요. 전역 자료는 가져오지 않아요. 비활성·빈 항목·한도 초과 '+result.skipped+'개 제외. '+esc(result.warnings.join(' '))+'</small>'+
    (sessionDraft.guides.note?'<p>함께 보낼 한 줄 · '+esc(sessionDraft.guides.note)+'</p>':'')+
    worldRows.map((v,i)=>'<section>'+tick('src'+i,esc(v.ref+' · '+v.source+' / '+v.book+' · '+v.label)+(v.conditional?' (조건부)':''),v.recommended)+
    '<textarea id="source'+i+'" aria-label="발췌 '+v.ref+'">'+esc(v.text)+'</textarea></section>').join('')+
    '<small id="count"></small>'+action('makeWorld','지침 만들기 · 서브 AI 1회','btn'),'draft')
   $('.sheetBody').oninput=countWorld
   countWorld()
  })
 })
}
function excerpts(){
 return worldRows.flatMap(({ref},i)=>$('[data-pick="src'+i+'"]').checked?[{ref,text:byId('source'+i)}]:[])
}
function countWorld(){
 const data=excerpts()
 $('#count').textContent='전송 '+data.length+'개 · 제외 '+(worldRows.length-data.length)+'개 · '+data.reduce((n,v)=>n+v.text.length,0)+' / 12,000자'
}
let draftResult
function makeWorld(){
 const cmd={kind:'world',excerpts:excerpts(),note:sessionDraft.guides.note,...selectedProfile()}
 query(cmd,data=>{
  worldRows=[]
  draftResult=data
  sessionDraft.profile=cmd.profile
  sheet('초안 비교','<small>'+data.warnings.map(esc).join('<br>')+'</small>'+
    Object.entries(data.changes).map(([k,v])=>'<section>'+tick(k,guideNames[k]+' · '+esc(data.sources[k].join(', ')),!sessionDraft.origins[k]||sessionDraft.origins[k]==='기본값')+
    '<p>현재 · '+guideText(sessionDraft.guides[k])+'</p><p>초안 · '+guideText(v)+'</p></section>').join('')+
    action('useDraft','선택한 칸을 편집기에 넣기','btn'),'draft')
 })
}
function guideText(v){return esc(typeof v==='object'?Object.values(v).filter(Boolean).join(' · '):v)}
function startSuggest(){
 query({kind:'profiles'},profiles=>{
  available=profiles
  sheet('목록 초안',profileBox(profiles)+field('종류','<select id="activity">'+groups.map(g=>option(g,groupNames[g])).join('')+'</select>')+
  field('요청 내용',input('topic','',200))+'<section id="context"></section>'+
  '<small id="artPreview"></small>'+
  '<small>세계서 원문과 가방은 보내지 않아요. 결과는 검토 후 직접 적용하세요.</small>'+action('makeList','목록 만들기 · 서브 AI 1회','btn'))
  const preview=()=>{const group=byId('activity'),g=state.guides
   const key=({items:'items',draws:'drawReward',gathering:'gather',recipes:'craft'})[group]
   const {candidates}=artHints(state,shelf.packs,[g.world,g.note,byId('topic'),g[key]].join(' '))
   $('#artPreview').textContent='전송할 부품 별칭 · '+(candidates?.map(c=>[c.alias,c.family,...c.tags].join(' ')).join(' / ')||'없음')
   $('#context').innerHTML='<b>함께 보낼 지침</b>'+[...new Set(['world','note','items',group==='draws'?'drawReward':group==='gathering'?'gather':group==='recipes'?'craft':'items',...(group==='draws'?['currency']:[])])].map(k=>'<p>'+guideText(state.guides[k])+'</p>').join('')
  }
  $('#activity').onchange=preview;$('#topic').oninput=preview;preview()
 })
}
function saved(text){
 close();render();settingsHome();report(text)
}
const commands={
 home:settingsHome,guides:()=>guideEditor(true),draft:()=>guideEditor(),books:loadBooks,makeWorld,suggest:startSuggest,
 reset:k=>{
   const d=guideDefaults[k]
   $('#g-'+k).value=d.guide||d
   if(k==='currency')for(const id of ['currencyName','unit','reference'])$('#'+id).value=''
   sessionDraft.guides[k]=structuredClone(d);sessionDraft.origins[k]='기본값'
 },
 defaults:()=>{for(const k of Object.keys(guideDefaults))commands.reset(k)},
 useDraft:()=>{
   for(const [k,v] of Object.entries(draftResult.changes))if($('[data-pick="'+k+'"]').checked){
     sessionDraft.guides[k]=v;sessionDraft.origins[k]='세계서'
   }
   guideEditor()
 },
 saveGuides:()=>{readGuides();send({kind:'guides',changes:sessionDraft.guides,origins:sessionDraft.origins,profile:sessionDraft.profile},()=>saved('지침을 저장했어요.'))},
 makeList:()=>query({kind:'suggest',group:byId('activity'),topic:byId('topic'),...selectedProfile()},file=>previewFile(file,'import'))
}
root.addEventListener('click',async e=>{
 const b=e.target.closest('[data-do]')
 if(!b||busy||!state||getChat()!==chat)return
 const [key,arg]=b.dataset.do.split(':')
 try{await commands[key](arg)}catch(error){report(error.message)}
})
function syncCatalog(){
 items={...stock}
 for(const v of state.extra.items){
  const dup=Object.values(items).some(a=>a[0]===v.name)
  items[v.id]=[v.name+(dup?' · '+v.id:''),v.kind==='material'?'재료':v.kind==='product'?'제작품':'수집품',esc(v.description)]
 }
 ids=[...stockIds,...state.extra.items.map(v=>v.id)]
 nodes=[...sites,...state.extra.gathering.map(v=>[v.guaranteed[0].item,v.name,v.guaranteed[0].qty,Object.fromEntries(v.guaranteed.map(r=>[r.item,r.qty]))])]
 recipes=[...stockRecipes,...state.extra.recipes.map(r=>[r.product.item,Object.fromEntries(r.ingredients.map(v=>[v.item,v.qty])),r.product.qty,r.name])]
 for(const key of ids)delete cache[key]
 for(const v of definitions(state))if(!state.art[v.id]&&(v.appearance||!Object.hasOwn(stock,v.id)))cache[v.id]=itemPicture(v).toDataURL()
}
