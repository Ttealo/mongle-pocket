import {newSettings} from './catalog.js'
import {shelfEdit,newShelf} from './library.js'
import {profiles,discover,requestDraft} from './assistant.js'
import {check,defaults,validateState,applyCommand} from './engine.js'

import {newLink,configureLink} from './scenes.js'
import {makeBridge} from './bridge.js'

export function start(api,random=Math.random){
  const queues=new Map(),jobs=new Set()
  async function write(store,path,value,user){
    const data=JSON.stringify(value),stage=path+'.pending'
    check(data.length<=850000,'저장 용량을 초과했어요.')
    try{
      await store.write(stage,data,user)
      check(await store.read(stage,user)===data)
      await store.move(stage,path,user)
    }catch{
      if(await store.exists(path,user)&&await store.read(path,user)===data)return
      throw Error('저장을 확인하지 못했어요. 기록을 다시 불러오세요.')
    }
  }
  function serial(key,fn){
    const task=(queues.get(key)||Promise.resolve()).catch(()=>{}).then(fn)
    queues.set(key,task)
    return task.finally(()=>{if(queues.get(key)===task)queues.delete(key)})
  }
  const bridge=makeBridge(api,access,serial,random)
  async function access(user,id,light=false){
    check(typeof user==='string'&&user&&typeof id==='string'&&/^[\w-]{1,128}$/.test(id),'대화를 먼저 열어 주세요.')
    const chat=await api.chats.get(id,user)
    check(chat?.id===id,'현재 대화를 확인할 수 없어요.')
    const store=api.userStorage
    const path='v2/'+Array.from(id,c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('')+'.json'
    const legacy='v1/'+path.slice(3),shelfPath='v2/library.json'
    const read=async file=>JSON.parse(await store.read(file,user))
    let state
    if(await store.exists(path,user))state=validateState(await read(path))
    else if(await store.exists(legacy,user)){
      const old=await read(legacy)
      check(old.schema===1)
      state=validateState({...old,...newSettings(),schema:2})
    }else state=defaults()
    state.link??=newLink()
    if(light)return {state}
    const shelf=await store.exists(shelfPath,user)?await read(shelfPath):newShelf()
    for(const [key,g] of Object.entries(state.packs)){
      if(shelf.installations[key]!==g.installation)delete state.packs[key]
    }
    return {state,shelf,store,path,chat,read,shelfPath,save:value=>write(store,path,value,user)}
  }
  async function handle(packet,user){
    const id=packet.chatId,cmd=packet.command
    if(packet.type==='cards')return {cards:await bridge.list(user,id)}
    if(packet.type==='query'&&cmd.kind==='prepareBench')return {answer:await bridge.prepareBench(user,id,cmd)}
    if(packet.type==='query'&&cmd.kind==='prepareScene')return {answer:await bridge.prepare(user,id,cmd)}
    const {state,shelf,store,path,chat,read,shelfPath}=await access(user,id)
    if(packet.type==='load')return {state,shelf}
    if(packet.type==='query'){
      check(cmd.rev===state.rev,'가방이 바뀌었어요. 다시 열어 주세요.')
      if(cmd.kind==='books')return {answer:await discover(api,chat,user)}
      if(cmd.kind==='profiles')return {answer:await profiles(api,user)}
      if(cmd.kind==='shelf'){
        const next=shelfEdit(shelf,cmd)
        if(next!==shelf)await write(store,shelfPath,next,user)
        return {answer:next}
      }
      check(['world','suggest'].includes(cmd.kind))
      check(cmd.libraryRev===shelf.rev,'보관함이 변경됐어요. 다시 열어 주세요.')
      const key=JSON.stringify([user,id,cmd.id])
      check(!jobs.has(key),'이미 요청한 초안이에요.')
      jobs.add(key)
      if(jobs.size>500)jobs.delete(jobs.values().next().value)
      const draft=await requestDraft(api,cmd,user,state,shelf.packs)
      const latest=await store.exists(path,user)?await read(path):state
      const current=await store.exists(shelfPath,user)?await read(shelfPath):newShelf()
      if(cmd.kind==='suggest'&&(latest.rev!==state.rev||current.rev!==shelf.rev)){
        for(const v of draft.items)if(v.appearance?.packId)v.appearance=v.appearance.fallback
      }
      check(latest.rev===state.rev,'대화 설정이 변경돼 초안을 적용하지 않았어요. 다시 열어 주세요.')
      return {answer:draft}
    }
    check(packet.type==='commit')
    let result
    if(cmd.kind==='runScene')result=await bridge.execute(state,cmd,shelf,id)
    else if(cmd.kind==='configure'){
      result=applyCommand(state,{...cmd,kind:'settings',theme:state.theme,reduced:state.reduced??false},random,shelf)
      result.state.reduced=state.reduced
      if(!result.replay)configureLink(result.state,cmd)
    }else result=applyCommand(state,cmd,random,shelf)
    if(!result.replay){
      const next=result.state
      if(result.receipt&&next.link.enabled)next.link.pending=[...next.link.pending,result.receipt.id].slice(-60)
      await write(store,path,next,user)
      if(cmd.kind==='configure')bridge.stop(user,id)
      if(cmd.kind==='configure'||cmd.kind==='runScene')bridge.notify(user,id)
    }
    result.shelf=shelf
    return result
  }
  return api.onFrontendMessage(async(packet,user,session)=>{
    if(!packet||packet.channel!=='mongle-v1'||!user||!session)return
    // Model requests may take minutes. They return proposals only and never hold the save queue.
    const independent=packet.type==='query'&&['world','suggest','books','profiles','prepareScene','prepareBench'].includes(packet.command?.kind)
    const key=independent?Symbol():user
    const task=serial(key,()=>handle(packet,user))
    let payload
    try{payload={ok:true,...await task}}
    catch(error){
      const message=String(error?.message||'')
      payload={ok:false,error:/^[가-힣]/.test(message)?message:packet.type==='query'?'연결과 권한, 파일 형식을 확인하세요. 기존 설정은 유지됩니다.':'가방을 읽지 못했어요. 대화 권한과 저장소를 확인해 주세요.'}
    }
    api.sendToFrontend({...payload,channel:'mongle-v1',requestId:packet.requestId,chatId:packet.chatId},user,{frontendSessionId:session})
  })
}
if(typeof spindle!=='undefined')start(spindle)
