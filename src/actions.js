function drawTitle(){
 const l=state.lists[listIndex]
 return {draw:'무작위 1개',choice:'직접 선택',mixed:'확정 + 추첨',gift:'확정 + 선택'}[l.kind]
}
const escapeText=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function drawPanel(){
 const l=state.lists[listIndex],direct=['choice','gift'].includes(l.kind),claimed=state.claimed.includes(listIndex)
 const total=l.pool.reduce((v,x)=>v+x[1],0)
 let content='<select id="series" aria-label="뽑기 목록">'+state.lists.map((a,i)=>'<option value="'+i+'" '+(listIndex===i?'selected':'')+'>'+escapeText(a.name)+'</option>').join('')+'</select>'
 content+='<div class="row">'+button('newlist','＋ 목록 만들기','mini')+button('editlist',listIndex<4||l.imported?'복사해 편집':'목록 편집','mini')+'</div>'
 if(l.bonus)content+='<div class="caption">확정 · '+items[l.bonus][0]+' × '+(l.bonusQty||1)+'</div>'
 for(const r of l.extras??[])content+='<div class="caption">확정 · '+items[r.item][0]+' × '+r.qty+'</div>'
 content+='<div class="list">'+l.pool.map(([k,w])=>pick(direct&&!claimed?'select:'+k:'',k,items[k][0]+(l.quantities?' × '+l.quantities[k]:''),direct?(choice===k?'✓':'선택'):+(w*100/total).toFixed(2)+'%',k===choice)).join('')+'</div>'
 if(claimed)return content+'<div class="claimed">이미 받은 보상이에요.</div>'
 if(l.locked)return content+button('link',escapeText(l.currency)+' '+l.cost+' · 가방 코인 연결','btn')
 if(l.cost>coins)return content+button('tab:2','코인 부족 · 채집하러 가기','btn')
 const cost=l.cost?img('coin',22)+l.cost+'개로 ':'무료 · '
 return content+button('run',cost+(direct?'선택한 보상 받기':'1회 뽑기'),'btn gold',direct&&!choice?'disabled':'')
}
function editList(fresh){
 const l=fresh?{name:'새 목록',cost:0,kind:'draw',pool:[]}:state.lists[listIndex]
 const weight=Object.fromEntries(l.pool)
 modal('<h2>목록 편집</h2><label>이름<input id="lname" maxlength="20" value="'+escapeText(l.name)+'"></label>'+
 '<label>코인 비용<input type="number" min="0" max="999" id="cost" value="'+l.cost+'"></label>'+
 '<label>장면당 뽑기 횟수<input type="number" min="1" max="5" id="rounds" value="'+(l.turns||1)+'"></label>'+
 '<label>방식<select id="kind"><option value="draw">무작위</option><option value="choice">직접 선택</option><option value="mixed">확정 + 추첨</option></select></label>'+
 '<label id="bonusRow">확정 품목<select id="bonus">'+ids.map(k=>'<option value="'+k+'">'+items[k][0]+'</option>').join('')+'</select></label>'+
 '<details id="fixedExtras"><summary>확정 품목 더하기 · 최대 7종</summary><div class="weights">'+ids.map(k=>'<label>'+img(k,23)+'<span>'+items[k][0]+'</span><input type="number" min="0" max="999" data-fixed="'+k+'" value="'+(l.extras?.find(r=>r.item===k)?.qty??0)+'"></label>').join('')+'</div></details>'+
 '<small>가중치 0은 제외해요. 최대 8종까지 고를 수 있어요.<br>직접 선택은 1 이상인 품목을 모두 표시해요.</small>'+
 '<div class="weights">'+ids.map(k=>'<label>'+img(k,23)+'<span>'+items[k][0]+'</span><input type="number" min="0" max="1000" data-key="'+k+'" value="'+(weight[k]||0)+'"></label>').join('')+'</div>'+
 '<small id="problem" role="alert"></small>'+button('savelist:'+(fresh||listIndex<4||l.imported?state.lists.length:listIndex),'목록 저장','btn'),'editor')
 $('#kind').value=l.kind==='gift'?'choice':l.kind;$('#bonus').value=l.bonus||'stone'
 $('#kind').onchange=()=>{
  const mixed=$('#kind').value==='mixed'
  $('#bonusRow').style.display=mixed?'flex':'none'
  $('#fixedExtras').hidden=!mixed
 }
 $('#kind').onchange()
}
function saveList(index){
 try{
  check(index<48,'목록이 가득 찼어요. 기존 사용자 목록을 편집하세요.')
  const pool=Array.from(root.querySelectorAll('[data-key]'),input=>[input.dataset.key,input.valueAsNumber]).filter(([,w])=>w!==0)
  const extras=all('[data-fixed]').filter(el=>el.valueAsNumber!==0).map(el=>({item:el.dataset.fixed,qty:el.valueAsNumber}))
  const list=validateList({...(extras.length?{extras}:{}),turns:$('#rounds').valueAsNumber,name:$('#lname').value,cost:$('#cost').valueAsNumber,kind:$('#kind').value,bonus:$('#bonus').value,pool},ids)
  send({kind:'list',index,list},()=>{listIndex=index;choice='';close();render()})
 }catch(e){$('#problem').textContent=e.message}
}
function rewardText(dict){return Object.entries(dict).map(([k,n])=>items[k][0]+' × '+n).join(' · ')}
let latest
function showReceipt(receipt,before){
 latest=receipt
 const k=Object.keys(receipt.rewards).at(-1)
 if(!before[k])seen=k
 chosen=k;filter=0;choice=''
 render()
 modal('<div class="popword">'+['','푱!','뽁!','짜잔!'][tab]+'</div>'+stage(k,128)+'<h2>'+rewardText(receipt.rewards)+'</h2><p class="caption">가방에 담았어요 · 코인 '+coins+'개</p>'+
 receiptActions(receipt)+button('view','가방에서 보기','btn')+button(tab===2?'tocraft':'close',tab===2?'제작하러 가기':'계속 둘러보기','mini')+
 pinButton(),'result')
 if(motion)for(let i=0;i<16;i++){
  const p=document.createElement('i'),a=i*Math.PI/8
  p.className='fx';p.textContent=i%2?'✦':'◆';p.style.cssText='--x:'+Math.cos(a)*159+'px;--y:'+Math.sin(a)*139+'px;color:'+['#fc6c98','#ffce46','#77dfbf'][i%3];$('.result').append(p)
 }
}
function run(){
 if(!tab||busy)return
 const index=[0,listIndex,spot,recipe][tab]
 app.classList.add('working')
 if(motion&&tab!==2){
  const icons=tab===3?Object.keys(recipes[recipe][1]):[['star','capsule','flower'][theme]]
  icons.forEach((k,i)=>{const el=document.createElement('img');el.src=url(k);el.alt='';el.className='toss'+(tab===3?' ingredient':'')+(i?' second':'');el.style.setProperty('--side',i?'112%':'-210%');$('.scene').append(el)})
 }
 send({kind:['','draw','gather','craft'][tab],index,place:localPlace,pick:choice},showReceipt)
}
function fly(){
 const src=$('.result img')
 if(!src||!motion)return
 const x=src.getBoundingClientRect(),y=$('nav img').getBoundingClientRect(),offset=screen.getBoundingClientRect(),el=src.cloneNode()
 el.className='fly';el.style.left=x.left-offset.left+'px';el.style.top=x.top-offset.top+'px'
 screen.append(el);el.offsetWidth
 el.style.transform='translate('+(y.left-x.left-50)+'px,'+(y.top-x.top-50)+'px) scale(.18)';el.style.opacity=.15
 setTimeout(()=>el.remove(),550)
}
function review(entry){
 latest=entry
 modal('<h2>획득 기록</h2>'+stage(Object.keys(entry.rewards).at(-1),100)+
 '<h3>'+rewardText(entry.rewards)+'</h3><small>'+escapeText(entry.label)+' · '+new Date(entry.at).toLocaleString('ko-KR')+'</small>'+
 (Object.keys(entry.spent).length?'<p>소모 '+rewardText(entry.spent)+'</p>':'')+
 (entry.delta?'<p>코인 '+(entry.delta>0?'+':'')+entry.delta+'</p>':'')+
 receiptActions(entry)+button('inspect','가방에서 보기','btn')+button('history','다른 기록 보기','mini')+
 pinButton())
}
function history(){
 modal('<h2>획득 기록</h2><small>최근 60회 · 이 대화에서만 보여요</small>'+
 (state.history.map((h,i)=>button('review:'+i,img(Object.keys(h.rewards)[0],32)+'<span>'+rewardText(h.rewards)+'<small>'+escapeText(h.label)+' · '+new Date(h.at).toLocaleString('ko-KR')+'</small></span>›','logitem')).join('')||'<p>아직 기록이 없어요.</p>')+button('close','닫기','btn'))
}
root.addEventListener('change',event=>{
 if(event.target.id==='location'&&!busy){spot=+event.target.value;localPlace=0;render();return}
 if(event.target.id!=='series'||!state)return
 if(!busy){listIndex=+event.target.value;choice=''}
 render()
})
root.addEventListener('click',event=>{
 const btn=event.target.closest('button[data-action]')
 if(!btn)return
 const [a,v]=btn.dataset.action.split(':'),n=+v
 if(a==='exit')return hide()
 if(a==='close'&&pending?.query){clearPending();close();return}
 if(busy)return
 if(a==='reload')return open()
 if(!state||getChat()!==chat)return hide()
 if(a==='link')return modal('<h2>가방 코인 연결</h2><p>'+escapeText(state.lists[listIndex].name)+' · 매회 '+state.lists[listIndex].cost+' 코인을 사용합니다. 연결해도 지금 차감되지는 않아요.</p>'+button('confirmLink','이 목록에 연결','btn'))
 if(a==='confirmLink')return send({kind:'link',index:listIndex})
 if(a==='settings')return settingsHome()
 if(a==='wear'||a==='undo'){
  if(!chosen)return close()
  const pixels=a==='undo'?null:Array.from(currentArt().getContext('2d').getImageData(0,0,32,32).data,x=>x.toString(16).padStart(2,'0')).join('')
  send({kind:'art',item:chosen,pixels,look:pixels&&(!studio.custom?appearance(studio.f,studio.z,studio.t,studio.m):studio.link||null)},()=>{
   if(pixels)wardrobe[chosen]={...studio,io:false};else delete wardrobe[chosen]
   tab=0;close();render()
  });return
 }
 if(handleArt(a,v))return
 if(a==='help')return modal('<h2>작은 주머니 사용법</h2>'+stage('rabbit',88)+'<p class="description">채집할 때마다 코인 2개를 얻어요. 재료를 모아 물약을 만들고 뽑기 목록도 편집해 보세요.<br>☷ 획득 기록 · ✦ 동작 줄이기<br>각 대화에 가방이 따로 저장돼요.</p>'+button('close','확인','btn'))
 if(a==='run')return run()
 if(a==='pin')return pin(latest)
 if(a==='history')return history()
 if(a==='review')return review(state.history[n])
 if(a==='inspect'){tab=filter=0;chosen=Object.keys(latest.rewards).at(-1);close();render();return}
 if(a==='newlist'||a==='editlist')return editList(a==='newlist')
 if(a==='savelist')return saveList(n)
 if(a==='select')choice=v
 if(a==='close'||a==='view'||a==='tocraft'){
  fly();close()
  if(a==='view')tab=0
  if(a==='tocraft'){tab=3;recipe=Math.max(0,recipes.findIndex(([,r])=>r[chosen]))}
 }
 if(a==='tabDraw'){close();tab=1}
 if(a==='tab')tab=n
 if(a==='theme'||a==='motion')return send({kind:'settings',theme:a==='theme'?n:theme,reduced:a==='motion'?motion:!motion})
 if(a==='filter')filter=n
 if(a==='item'){chosen=v;seen=''}
 if(a==='spot'){spot=n;localPlace=0}
 if(a==='recipe'){recipe=n;tab=3}
 if(a==='explore')tab=items[chosen][1]==='재료'?2:1
 if(a==='refill'){let need=recipes[recipe][1];spot=nodes.findIndex(([k,,,many])=>Object.keys(many||{[k]:1}).some(id=>need[id]>(bag[id]||0)));if(spot<0){spot=0;return modal('<h2>채집 장소가 없어요</h2><p>필요한 재료가 들어 있는 목록을 가져오거나 뽑기에서 선택하세요.</p>'+button('tabDraw','뽑기 보기','btn'))}tab=2}
 render()
})
