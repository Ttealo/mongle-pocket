// The picker and the AI preview are separate. Changing a selection never spends items.
let craftingFrom=null,selectedRecipe=0,selectedPlace=0,localPlace=0
function heldMaterials(){
 return ids.filter(k=>items[k][1]==='재료'&&bag[k]>0)
}
function receiptActions(r){
 if(!['gather','draw'].includes(r.kind))return ''
 const more=r.remaining&&state.link.events.some(e=>e.key===r.source?.key&&e.receipt?.id===r.id&&e.status==='ready')
 return (r.kind==='gather'&&heldMaterials().length?action('fromGather','이 재료로 만들기','btn gold'):'')+
   (more?action('continueGather',(r.kind==='draw'?'뽑기 다시 보기':'채집 다시 보기')+' · 남은 '+r.remaining+'회'):'')
}
function recipeLink(){
 return state.link.bench?.status==='ready'?action('lastSheet',img('book',24)+' 최근 AI 제작법 보기','mini'):''
}
function materialPicker(selected=[],origin=null,wish=''){
 craftingFrom=origin
 const materials=heldMaterials(),profile=state.link.profile
 const suggested=materials.filter(k=>selected.includes(k)).slice(0,3)
 materials.sort((a,b)=>Number(selected.includes(b))-Number(selected.includes(a)))
 const heading=origin&&suggested.length?esc(origin.label)+'에서 가져온 재료를 골라 뒀어요.':'만들고 싶은 물건에 어울리는 재료를 골라 보세요.'
 const cells=materials.map(k=>'<label class="mcell"><input type="checkbox" value="'+k+'" '+(suggested.includes(k)?'checked':'')+'>'+
    img(k,38)+'<span>'+esc(items[k][0])+'<small>보유 '+bag[k]+'</small></span></label>').join('')
 sheet('작은 제작대',
  '<section class="basket">'+row(img('pot',48),'<b>'+heading+'</b>',badge('<span id="countMat"></span> / 3종'))+
  '<div class="materials">'+(cells||'먼저 재료를 채집하세요.')+'</div></section>'+
  field('무엇을 만들까요? · 선택 입력',input('wish',wish,200))+
  (profile?'<small>'+esc(profile.model)+'에 선택한 재료 이름과 보유량, 요청, 관련 지침과 허용된 외형 후보를 보내요. 최대 3가지 중 한 가지를 선택해요.</small>'+
    action('askRecipes','제작법 추천받기 · AI 1회','btn')+
    (state.link.enabled?'':'<small>채팅 연동이 꺼져 있어 결과는 가방에만 남아요.</small>'):
    '<small>AI 추천을 쓰려면 채팅 연동에서 서브 연결을 선택해 저장하세요. 연동을 꺼 둔 채로도 추천받을 수 있어요.</small>'+action('chat','서브 연결 설정'))+
  recipeLink()+'<div id="localRecipes"></div>',null)
 const update=()=>{
   const keys=pickedMaterials()
   $('#countMat').textContent=keys.length
   for(const cell of all('.mcell input'))cell.disabled=keys.length>=3&&!cell.checked
   const ask=$('[data-do=askRecipes]')
   if(ask){
     ask.disabled=!keys.length
     const b=state.link.bench
     const same=b?.status==='ready'&&b.signature===recipeSignature(keys,materialLabel(),origin?.id,state,shelf)
     ask.dataset.reuse=String(!!same)
     ask.textContent=same?'준비된 제작법 보기 · 무료':'제작법 추천받기 · AI 1회'
   }
   const matched=recipes.map(([item,needs,,name],i)=>{
     if(!keys.length||!keys.every(k=>needs[k]))return ''
     const missing=Object.keys(needs).some(k=>!(bag[k]>=needs[k]))
     return action('localRecipe:'+i,img(item,34)+'<span><b>'+esc(name||items[item][0])+'</b><small>'+esc(rewardText(needs))+'</small></span>'+badge(missing?'재료 부족':'가능'),'tile')
   }).join('')
   $('#localRecipes').innerHTML=matched?'<b>저장된 제작법 · AI 호출 없음</b>'+matched:''
 }
 $('#wish').oninput=update
 $('.materials').onchange=update
 update()
}
function pickedMaterials(){return all('.mcell input:checked').map(el=>el.value)}
function materialLabel(){
 return byId('wish')||((craftingFrom?craftingFrom.label+' · ':'')+'선택한 재료로 만들기')
}
function requestRecipes(){
 const selected=pickedMaterials()
 check(selected.length>0&&selected.length<=3,'재료를 1~3종 골라 주세요.')
 askBench(selected,materialLabel(),craftingFrom?.id)
}
function askBench(selected,label,receiptId,fresh=false){
 const reuseOnly=!fresh&&$('[data-do=askRecipes]')?.dataset.reuse==='true'
 query({kind:'prepareBench',selected,receiptId,label,fresh,reuseOnly},event=>{
   state.link.bench=event
   previewScene(event)
 })
}
function choices(file){
 return file.recipes.map((r,i)=>{
   const v=file.items.find(x=>x.id===r.product.item)
   const text=r.ingredients.map(a=>file.items.find(x=>x.id===a.item).name+' × '+a.qty).join(' · ')
   return action('chooseRecipe:'+i,pic(itemPicture(v),48)+'<span><b>'+esc(v.name)+'</b><small>'+esc(text)+'</small></span>'+
     (i===selectedRecipe?'✓':'○'),'tile recipeOption'+(i===selectedRecipe?' selected':''))
 }).join('')
}
function placesOf(v){return [v,...v.places??[]]}
function placeButtons(v,current,cmd){
 return v.places?.length?'<div class="placeRow">'+placesOf(v).map((p,i)=>action(cmd+':'+i,esc(p.name),'mini'+(i===current?' selected':''))).join('')+'</div>':''
}
function chanceText(extra){
 return extra.chance+'%'+(extra.chance<100?' · 추가 없음 '+(100-extra.chance)+'%':'')
}
function localGatherPanel(){
 const [k,n,q]=nodes[spot],v=state.extra.gathering[spot-sites.length]
 if(!v)return '<div class="row"><h3>'+n+'</h3><small>무료 · +2 코인</small></div>'+stage(k,94)+'<h2>'+rewardText({[k]:q})+'</h2><small>현재 보유 '+(bag[k]||0)+'개</small>'
 if(!placesOf(v)[localPlace])localPlace=0
 const p=placesOf(v)[localPlace]
 return placeButtons(v,localPlace,'localPlace')+'<div class="row"><h3>'+esc(p.name)+'</h3><small>무료 · +2 코인</small></div>'+stage(p.guaranteed[0].item,78)+
   p.guaranteed.map(r=>pick('',r.item,esc(items[r.item][0])+' × '+r.qty,'확정')).join('')+
   (p.extra?row(img(p.extra.item,34),'<b>'+esc(items[p.extra.item][0])+' × '+p.extra.qty+'</b>',chanceText(p.extra)):'')
}
function forestPreset(){
 const file={format:'mongle-pocket',schemaVersion:1,revision:1,name:'달빛 숲',
   items:definitions(state).filter(v=>['herb','dew','mush','wood','stone','key','bell','star'].includes(v.id)),
   gathering:[{id:'forest',name:'달빛 숲 · 개울가',turns:2,guaranteed:[{item:'herb',qty:1}],extra:{item:'dew',qty:1,chance:20},
    places:[{name:'나무 밑',guaranteed:[{item:'mush',qty:1}],extra:{item:'wood',qty:1,chance:50}}]}],
   draws:[{id:'chest',name:'숲의 보물함',kind:'mixed',bonus:{item:'key',qty:1},extras:[{item:'stone',qty:2}],
     pool:[{item:'bell',qty:1,weight:80},{item:'star',qty:1,weight:20}]}]}
 previewFile(file,'import')
}
Object.assign(commands,{
 forest:forestPreset,
 fromGather:()=>materialPicker(Object.keys(latest.rewards),latest),
 continueGather:()=>fetchScene({key:latest.source.key}),
 localPlace:i=>{localPlace=+i;render()},
 choosePlace:i=>previewScene(activeScene,0,+i),
 chooseRecipe:i=>previewScene(activeScene,+i),
 useMaterial:()=>materialPicker([chosen]),
 pickMaterials:()=>materialPicker(),
 localRecipe:i=>{tab=3;recipe=+i;close();render()},
 lastSheet:()=>previewScene(state.link.bench),
 askRecipes:requestRecipes,
 editMaterials:()=>materialPicker(activeScene.selected,state.history.find(h=>h.id===activeScene.receiptId),activeScene.label),
 freshRecipes:()=>askBench(activeScene.selected,activeScene.label,activeScene.receiptId,true),
 keepRecipe:()=>{
   const file=activeScene.file,r=file.recipes[selectedRecipe]
   previewFile(subset({...file,name:r.name},{recipes:[r.id]}),'import')
 }
})
