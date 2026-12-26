const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 6V4a3 3 0 0 1 6 0v2M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10H4zM4 12h16m-9-1v4h2v-4"/></svg>'
// @style
const stockRecipes=recipes,stockIds=ids
export function setup(ctx){
 const win=document.defaultView
 const getChat=()=>ctx.getActiveChat?.()?.chatId||''
 const tabs=['가방','뽑기','채집','제작'],tabicons=['bag','capsule','herb','pot']
 let nodes=sites,recipes=stockRecipes,ids=stockIds,items=stock,shelf=newShelf()
 const cache=Object.create(null)
 let theme=0,tab=0,filter=0,chosen='p010',spot=0,recipe=0,coins=0,bag={},seen='',motion=true
 let state=null,listIndex=0,choice='',busy=false,opened=false,chat='',generation=0,pending=null,returnFocus=null
 let focusReceipt='',sourceMessage=''
 const dock=ctx.ui.registerDrawerTab({id:'mongle-pocket',title:'몽글포켓',shortName:'가방',iconSvg:icon,description:'픽셀 아이템 수집과 제작'})
 const toggle=ctx.ui.registerInputBarAction({id:'mongle-pocket',label:'몽글포켓',iconSvg:icon})
 function viewport(){
  const scale=Number.parseFloat(win.getComputedStyle(document.documentElement).getPropertyValue('--lumiverse-ui-scale'))||1
  const w=Math.floor(win.innerWidth/scale),h=Math.floor(win.innerHeight/scale)
  const width=Math.min(840,w),height=Math.min(810,h)
  return {width,height,initialPosition:{x:Math.max(0,(w-width)>>1),y:Math.max(0,(h-height)>>1)}}
 }
 const widget=ctx.ui.createFloatWidget({...viewport(),chromeless:true,touchScrollMode:'native',snapToEdge:false,tooltip:'몽글포켓'})
 widget.setVisible(false)
 widget.root.style.width='100%';widget.root.style.height='100%'
 const host=document.createElement('div')
 host.dataset.monglePocket='0.5.0'
 widget.root.append(host)
 const root=host.attachShadow({mode:'open'})
 root.innerHTML='<style>'+styles+'</style><div class="screen"><canvas id="land"></canvas><div id="sky"></div><main><section class="panel" id="app"></section><footer></footer></main><div class="layer" role="dialog" aria-label="몽글포켓" aria-modal="true" aria-live="polite"></div></div>'
 const $=s=>root.querySelector(s),app=$('#app'),foot=$('footer'),layer=$('.layer'),screen=$('.screen')
 const launcher=document.createElement('button')
 launcher.type='button';launcher.textContent='🎒 몽글포켓 열기'
 launcher.style.cssText='padding:14px 24px;margin:18px;background:#774ca4;border:2px solid #452f50;color:white;border-radius:14px;font-weight:bold;cursor:pointer'
 dock.root.append(launcher)
 const makeId=()=>Array.from(win.crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('')
 function clearPending(){
  if($('.settings'))$('.settings .close').disabled=false
  generation++;if(pending){clearTimeout(pending.timer);pending=null}
  endWait()
 }
 function hide(){
  sessionDraft=null;worldRows=[];available=[];draftResult=null;transfer=null;packDraft=null
  opened=false;clearPending();close();widget.setVisible(false)
  returnFocus?.focus?.();returnFocus=null
 }
 function notice(message){
  close();app.innerHTML='<div class="loading"><h2>몽글포켓</h2><p></p>'+button('reload','다시 불러오기','mini')+button('exit','닫기','mini')+'</div>'
  $('main p').textContent=message;foot.innerHTML=''
 }
 function resize(){
  const v=viewport()
  widget.setFullscreen(v.width<=680)
  widget.setSize?.(v.width,v.height)
  widget.moveTo(v.initialPosition.x,v.initialPosition.y)
 }
 function open(receiptId='',messageId='',key=''){
  sceneRequest=key
  sourceMessage=messageId
  focusReceipt=typeof receiptId==='string'?receiptId:''
  if(!opened)returnFocus=document.activeElement
  clearPending();close();opened=true;resize();widget.setVisible(true)
  const next=getChat()
  if(chat!==next){tab=filter=listIndex=recipe=spot=0;chosen='p010';seen=choice=''}
  sessionDraft=null;chat=next;state=null;bag={};coins=0
  for(const key in wardrobe)delete wardrobe[key]
  for(const key in cache)delete cache[key]
  if(!chat)return notice('대화를 먼저 연 뒤 가방을 열어 주세요.')
  notice('가방을 불러오는 중이에요.')
  send()
 }
 function endWait(){
  busy=false;app.classList.remove('working')
  root.querySelector('.waitNotice')?.remove()
  screen.removeAttribute('aria-busy')
 }
 function send(command=null,after=null,query=false){
  if(busy||!opened)return
  if(getChat()!==chat)return hide()
  const requestId=makeId(),epoch=++generation
  busy=true
  screen.setAttribute('aria-busy','true')
  if(command&&!query&&!$('.settings')){
   app.classList.add('working')
   const waiting=document.createElement('div')
   waiting.className='waitNotice';waiting.setAttribute('role','status')
   waiting.textContent='가방에 저장하는 중…'
   screen.append(waiting)
  }
  const timer=setTimeout(()=>{
   if(epoch!==generation)return
   clearPending();if(query)return report('응답 시간이 지났어요. 자동으로 다시 요청하지 않아요.')
   notice('응답을 확인하지 못했어요. 다시 불러와 획득 기록을 먼저 확인하세요.')
  },query?120000:20000)
  pending={timer,after,requestId,epoch,query}
  if(query)report('불러오는 중이에요…')
  else if($('.settings')){report('저장하는 중이에요…');$('.settings .close').disabled=true}
  try{
   ctx.sendToBackend({channel:'mongle-v1',requestId,type:query?'query':command?'commit':'load',chatId:chat,
    command:command?{...command,id:requestId,rev:state.rev}:null})
  }catch{clearPending();notice('연결을 확인해 주세요.')}
 }
 const offReply=ctx.onBackendMessage(msg=>{
  if(!opened||!pending||msg?.channel!=='mongle-v1'||msg.requestId!==pending.requestId||msg.chatId!==chat)return
  if(getChat()!==chat)return hide()
  const {timer,after,epoch,query}=pending
  clearTimeout(timer);pending=null
  if(!msg.ok){clearPending();if(query||$('.settings'))return report(msg.error);notice(msg.error||'요청을 완료하지 못했어요.');return}
  if(query){endWait();report('');try{after(msg.answer)}catch(e){report(e.message)}return}
  const apply=()=>{
   if(generation!==epoch||!opened)return
   if(getChat()!==chat)return hide()
   endWait()
   const before=bag
   shelf=msg.shelf||shelf;state=msg.state;syncCatalog();bag=state.bag;coins=state.coins;theme=state.theme
   motion=!(state.reduced??win.matchMedia('(prefers-reduced-motion: reduce)').matches)
   if(!state.lists[listIndex]){listIndex=0;choice=''}
   for(const id of ids){
    if(!state.art[id]){delete wardrobe[id];continue}
    const u=surface(),pixels=u.g.createImageData(32,32)
    pixels.data.set(state.art[id].match(/../g).map(x=>parseInt(x,16)))
    u.g.putImageData(pixels,0,0)
    const href=u.c.toDataURL()
    if(cache[id]!==href)wardrobe[id]={custom:u.c}
    cache[id]=href
   }
   if(msg.replay&&msg.receipt){render();review(msg.receipt)}
   else if(after)after(msg.receipt,before)
   else{
    close();render()
    const target=sceneRequest
    sceneRequest=''
    if(target==='manual')manualScene()
    else if(target)fetchScene({key:target})
    else if(focusReceipt){
     const entry=state.history.find(h=>h.id===focusReceipt)
     if(entry)review(entry)
     else history()
     focusReceipt=''
    }
   }
  }
  apply()
 })
 const offSwitch=ctx.events.on('CHAT_SWITCHED',()=>{if(opened)hide();chat='';clearPins();visibleCards=[];paintCards();refreshCards()})
 const offClick=toggle.onClick(()=>opened?hide():open())
 const offScene=ctx.ui.registerDomDecorator?.({mount:'message_header',render:(el,info)=>{
  const id=info.scope?.match(/^message:([^:]+):.*header$/)?.[1]
  if(!id)return
  const action=document.createElement('button')
  action.type='button';action.title='몽글포켓 · 이 장면에서 시작'
  action.setAttribute('aria-label',action.title)
  action.innerHTML=icon
  action.style.cssText='display:inline-flex;vertical-align:middle;color:inherit;background:none;border:none;padding:3px;cursor:pointer;width:22px;height:22px'
  action.firstChild.setAttribute('width','16')
  action.firstChild.setAttribute('height','16')
  action.onclick=e=>{e.stopPropagation();open('',id,'manual')}
  el.append(action)
  return ()=>action.remove()
 }})
 launcher.onclick=open
 win.addEventListener('resize',resize)
 function keydown(e){
  if(!opened||e.isComposing||e.key!=='Escape')return
  e.stopPropagation();e.preventDefault()
  if(layer.innerHTML&&!busy)close();else hide()
 }
 document.addEventListener('keydown',keydown,true)
 const anchors=new Map()
 function clearPins(){for(const el of anchors.values())el.replaceChildren()}
 const offFooter=ctx.ui.registerDomDecorator?.({mount:'message_footer',render:(el,info)=>{
  if(!info.scope?.startsWith('message:'))return
  const node=document.createElement('span')
  anchors.set(info.scope,node);el.append(node)
  const cleanup=sceneMount(el,info.scope)
  return ()=>{cleanup();if(anchors.get(info.scope)===node)anchors.delete(info.scope);node.remove()}
 }})
 function pinTarget(){
  const entries=Array.from(anchors).filter(([scope,el])=>el.isConnected&&(!sourceMessage||scope.startsWith('message:'+sourceMessage+':')))
  return entries.map(([,el])=>el).sort((a,b)=>a.compareDocumentPosition(b)&4?-1:1).pop()
 }
 function pinButton(){
  return pinTarget()?button('pin',sourceMessage?'선택한 메시지 아래에 잠시 표시':'마지막 메시지 아래에 잠시 표시','mini'):''
 }
 function pin(receipt){
  const node=pinTarget()
  if(!node)return
  const card=document.createElement('button')
  card.style.cssText='display:flex;align-items:center;gap:6px;background:#fff1d3;color:#452f50;border:2px solid #775478;border-radius:10px;margin:6px 0;padding:4px 9px;cursor:pointer'
  card.innerHTML=img(Object.keys(receipt.rewards)[0],24)
  card.append(document.createTextNode(rewardText(receipt.rewards)))
  const source=sourceMessage
  card.onclick=e=>{e.stopPropagation();open(receipt.id,source)}
  clearPins();node.append(card);hide()
 }
 // @views
 return ()=>{
  clearPending();stopReveal();opened=false
  win.removeEventListener('resize',resize);document.removeEventListener('keydown',keydown,true)
  clearTimeout(refreshTimer)
  for(const off of [...offSwipes,offTags,offCards,offScene,offFooter,offSwitch,offClick,offReply])if(typeof off==='function')off()
  launcher.remove();host.remove();toggle.destroy();widget.destroy();dock.destroy()
 }
}
