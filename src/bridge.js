import {parseCue,cleanHistory,sceneTag,summaryOf,sceneList,generateScene,sceneKinds} from './scenes.js'
import {check,applyCommand,sites,recipes} from './engine.js'
import {mergeFile,short} from './catalog.js'

const sourceKey=async m=>{
  const bytes=new TextEncoder().encode(JSON.stringify([m.id,m.chat_id,m.branch_id,m.swipe_id,m.content]))
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
}
const validId=x=>typeof x==='string'&&/^[\w-]{1,128}$/.test(x)
const jobKey=(user,id)=>JSON.stringify([user,id])
const pendingView=(event,busy)=>({...event,status:event.status==='loading'&&!busy?'failed':event.status})
export function makeBridge(api,access,serial,random){
  const inflight=new Map(),turns=new Map(),started=new Map()
  const transaction=(user,id,fn)=>serial(user,async()=>fn(await access(user,id)))
  const notify=(user,id)=>api.sendToFrontend({channel:'mongle-scenes',chatId:id},user)
  async function recent(id){
    const rows=await api.chat.getMessages(id,{tail:80,light:true,includeExtra:false,ownMetadataOnly:true})
    return rows.filter(m=>m.chat_id===id&&m.role==='assistant'&&!m.hidden&&m.content?.trim()&&Number.isInteger(m.swipe_id))
  }
  async function validSource(event,rows){
    const m=rows.find(v=>v.id===event.message)
    return !!m&&await sourceKey(m)===event.key
  }
  async function list(user,id){
    const {state}=await access(user,id),link=state.link
    if(!link?.enabled||!link.events.length)return []
    const rows=await recent(id),cards=[]
    for(const e of link.events){
      if(!await validSource(e,rows))continue
      const {key,label,message,kind,status,index}=pendingView(e,inflight.has(jobKey(user,e.key)))
      cards.push({key,label,message,kind,status,index,ai:status==='new'&&link.sources[kind]==null&&!!link.profile})
    }
    return cards
  }
  function append(link,event){
    link.events.unshift(event)
    link.events.length=Math.min(20,link.events.length)
    return event
  }
  function stop(user,id){
    for(const job of inflight.values())if(job.user===user&&job.id===id)job.controller.abort()
  }
  async function prepare(user,id,cmd){
    const task=await transaction(user,id,async({state,shelf,save})=>{
      const link=state.link
      check(link?.enabled,'이 대화의 채팅 연동을 켜 주세요.')
      const rows=await recent(id)
      let event=link.events.find(e=>e.key===cmd.key)
      if(cmd.manual){
        const m=rows.find(v=>v.id===cmd.message)
        check(m&&Object.hasOwn(sceneKinds,cmd.activity),'최근 답변의 가방 버튼에서 시작해 주세요.')
        const key=await sourceKey(m)
        event=link.events.find(e=>e.key===key)
        if(event&&event.status!=='new'&&!inflight.has(jobKey(user,event.key)))return {answer:pendingView(event,false)}
        if(!event){
          check(!link.used.includes(key),'이미 처리한 장면이에요.')
          event=append(link,{key,message:m.id,kind:cmd.activity,label:short(cmd.label,300),status:'new'})
        }
      }
      check(event&&await validSource(event,rows),'원본이 바뀌었거나 최근 80개 메시지 범위 밖이에요.')
      const key=jobKey(user,event.key)
      if(event.status==='done')return {answer:event}
      if(cmd.auto&&(link.mode!=='auto'||cmd.epoch!==link.epoch||event.status!=='new'))return {answer:event}
      if(inflight.has(key))return {promise:inflight.get(key).promise}
      if(cmd.index===undefined&&!cmd.retry&&event.status!=='new')return {answer:pendingView(event,false)}
      const index=cmd.retry?null:cmd.index!==undefined?cmd.index:link.sources[event.kind]
      event.version=(event.version||0)+1
      delete event.file;delete event.error
      event.index=index??null
      if(event.index!==null){
        event.file=sceneList(state,event.kind,index)
        event.status='ready'
        await save(state)
        return {answer:event}
      }
      if(!link.profile){
        event.status='failed';event.error='서브 연결을 지정하거나 저장 목록을 고르세요.'
        await save(state)
        return {answer:event}
      }
      event.status='loading'
      await save(state)
      const controller=new AbortController()
      const run=async()=>{
        const timer=setTimeout(()=>controller.abort(),90000)
        let file,error
        try{file=await generateScene(api,user,state,shelf,event,controller.signal)}
        catch(e){error=/^[가-힣]/.test(e.message)?e.message:'목록을 만들지 못했어요. 연결이나 응답 형식을 확인하세요.'}
        finally{clearTimeout(timer)}
        return transaction(user,id,async latest=>{
          const next=latest.state.link,live=next.events.find(e=>e.key===event.key)
          check(next.enabled&&live&&live.version===event.version&&next.epoch===link.epoch&&
            await validSource(live,await recent(id)),'장면이나 설정이 변경되어 요청을 중단했어요.')
          if(latest.shelf.rev!==shelf.rev||JSON.stringify(state.packs)!==JSON.stringify(latest.state.packs)){
            for(const v of file?.items??[])if(v.appearance?.packId)v.appearance=v.appearance.fallback
          }
          if(file&&!controller.signal.aborted){live.file=file;live.status='ready'}
          else{live.status='failed';live.error=error||'준비 시간이 지났어요.'}
          await latest.save(latest.state)
          return live
        })
      }
      const promise=run().finally(()=>{inflight.delete(key);notify(user,id)})
      inflight.set(key,{id,user,controller,promise})
      return {promise}
    })
    const answer=task.promise?await task.promise:task.answer
    notify(user,id)
    return answer
  }
  async function execute(state,cmd,shelf,id){
    const link=state.link,event=link.events.find(e=>e.key===cmd.key)
    check(link.enabled&&event&&await validSource(event,await recent(id)),'현재 장면에서만 실행할 수 있어요.')
    if(event.status==='done')return {state,receipt:event.receipt,replay:true}
    check(event.status==='ready'&&cmd.version===event.version&&!link.used.includes(event.key),'최신 목록을 다시 열어 주세요.')
    const kind=event.kind==='reward'?'draw':event.kind
    let index=event.index,pick=cmd.pick
    const work=structuredClone(state)
    if(index===null){
      const target={}
      mergeFile(work,event.file,sites,recipes,target)
      index=target.index
      if(kind==='draw'&&work.lists[index].kind==='choice')pick=work.lists[index].pool[0][0]
      for(const item of event.file.items){
        const local=target.map.get(item.id)
        if(!item.appearance?.packId||work.art[local])continue
        const data=cmd.pictures?.[item.id]
        check(cmd.libraryRev===shelf.rev&&typeof data==='string'&&/^[0-9a-f]{8192}$/.test(data),'외형을 다시 확인해 주세요.')
        work.art[local]=data
      }
    }else{
      check(JSON.stringify(sceneList(state,kind,index))===JSON.stringify(event.file),'목록이 바뀌었어요. 다시 선택해 주세요.')
    }
    const result=applyCommand(work,{kind,index,pick,id:cmd.id,rev:cmd.rev},random,shelf)
    check(!result.replay,'실행 기록을 다시 확인하세요.')
    const after=result.state
    if(event.index===null){
      // Unchosen prizes are preview-only. Keep the awarded item under a stable local ID.
      const base=state.extra.items.length
      const earned=after.extra.items.slice(base).filter(v=>result.receipt.rewards[v.id])
      for(const v of after.extra.items.slice(base))if(!result.receipt.rewards[v.id])delete after.art[v.id]
      after.extra.items.length=base
      for(const v of earned){
        const old=v.id,id='item'+after.extra.items.length
        if(old!==id){
          after.bag[id]=after.bag[old];delete after.bag[old]
          if(after.art[old]){after.art[id]=after.art[old];delete after.art[old]}
          result.receipt.rewards[id]=result.receipt.rewards[old];delete result.receipt.rewards[old]
        }
        after.extra.items.push({...v,id})
      }
      after.lists.length=state.lists.length
      after.extra.gathering.length=state.extra.gathering.length
      after.extra.recipes.length=state.extra.recipes.length
    }
    const done=after.link.events.find(e=>e.key===cmd.key)
    done.status='done';done.receipt=result.receipt;delete done.file
    after.link.used.push(event.key)
    result.receipt.source={message:event.message,key:event.key}
    if(event.kind==='reward')result.receipt.kind='reward'
    return result
  }
  async function intercept(messages,ctx){
    const {chatId:id,userId:user,generationType:type}=ctx
    // Some 1.3 hosts supply dryRun and no generationId on the interceptor.
    // Only bind an unambiguous live turn from the same account and chat.
    const active=[...started.values()].filter(t=>t.user===user&&t.id===id&&(!t.session||!ctx.frontendSessionId||t.session===ctx.frontendSessionId))
    const gen=ctx.generationId||(active.length===1?active[0].gen:null)
    if(!validId(id)||!user||type==='quiet')return messages
    const clean=cleanHistory(messages)
    const {state}=await access(user,id,true)
    const link=state?.link
    if(!link?.enabled||!['normal','regenerate','swipe'].includes(type))return clean
    const normal=type==='normal'
    let pending=normal?link.pending:link.delivered?.ids??[]
    if(!normal&&ctx.excludeMessageId&&ctx.excludeMessageId!==link.delivered?.message)pending=[]
    let facts=state.history.filter(r=>pending.includes(r.id)).reverse()
    if(facts.some(r=>r.source)||!normal){
      const rows=await recent(id)
      if(!normal&&rows.at(-1)?.id!==link.delivered?.message)facts=[]
      const allowed=[]
      for(const r of facts)if(!r.source||await validSource(r.source,rows))allowed.push(r)
      facts=allowed
    }
    const prompt=[normal&&link.mode!=='manual'?sceneTag:'',summaryOf(state,facts)].filter(Boolean).join('\n')
    if(!prompt)return clean
    if(normal&&!ctx.isDryRun&&!ctx.dryRun&&gen){
      turns.set(jobKey(user,gen),{id,epoch:link.epoch,pending:[...pending],sent:facts.map(r=>r.id)})
      if(turns.size>256)turns.delete(turns.keys().next().value)
    }
    return [{role:'system',content:prompt},...clean]
  }
  async function ended(payload,user){
    const {chatId:id,messageId,generationId:gen,generationType:type}=payload
    const key=jobKey(user,gen),turn=turns.get(key)
    turns.delete(key);started.delete(key)
    if(!turn||id!==turn.id||!validId(messageId)||type!=='normal'||payload.error||payload.impersonateDraft)return
    const cmd=await transaction(user,id,async({state,save})=>{
      const link=state.link
      if(!link.enabled||turn.epoch!==link.epoch)return
      const rows=await recent(id),m=rows.find(v=>v.id===messageId)
      if(!m||m.swipe_id!==0||m.swipes?.length>1||!m.content.replace(/<mp\b[^>]*>[^<]*<\/mp>/gi,'').trim())return
      const cue=link.mode!=='manual'&&parseCue(m.content)
      if(!cue&&!turn.pending.length&&!link.delivered)return
      link.pending=link.pending.filter(v=>!turn.pending.includes(v))
      link.delivered=turn.sent.length?{message:messageId,ids:turn.sent}:null
      let auto
      if(cue&&!link.events.some(e=>e.message===messageId)){
        const digest=await sourceKey(m)
        if(!link.used.includes(digest)){
          append(link,{...cue,message:messageId,key:digest,status:'new'})
          if(link.mode==='auto')auto={auto:true,key:digest,epoch:link.epoch}
        }
      }
      await save(state)
      return auto
    })
    notify(user,id)
    if(cmd)await prepare(user,id,cmd)
  }
  api.frontendCapabilities?.declare?.('message_tag_interceptor')
  api.registerInterceptor?.(async(messages,ctx)=>{
    try{return await intercept(messages,ctx)}catch{return cleanHistory(messages)}
  },90)
  api.on?.('GENERATION_STARTED',(p,user)=>{
    if(!user||p.generationType!=='normal'||!p.generationId||!validId(p.chatId)||p.backgroundSwipe||p.extensionId)return
    started.set(jobKey(user,p.generationId),{id:p.chatId,user,gen:p.generationId,session:p.frontendSessionId})
    if(started.size>256)started.delete(started.keys().next().value)
  })
  api.on?.('GENERATION_ENDED',(p,u)=>ended(p,u).catch(()=>{}))
  api.on?.('GENERATION_STOPPED',(p,u)=>{const k=jobKey(u,p.generationId);turns.delete(k);started.delete(k)})
  return {list,prepare,execute,notify,stop}
}
