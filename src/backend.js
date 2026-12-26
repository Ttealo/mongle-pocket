import {check,defaults,validateState,applyCommand} from './engine.js'

export function start(api,random=Math.random){
  const queues=new Map()
  async function handle(packet,user){
    const id=packet.chatId
    check(typeof user==='string'&&user&&typeof id==='string'&&/^[\w-]{1,128}$/.test(id),'대화를 먼저 열어 주세요.')
    const chat=await api.chats.get(id,user)
    check(chat?.id===id,'현재 대화를 확인할 수 없어요.')
    const store=api.userStorage
    const path='v1/'+Array.from(id,c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('')+'.json'
    const read=async()=>validateState(JSON.parse(await store.read(path,user)))
    const state=await store.exists(path,user)?await read():defaults()
    if(packet.type==='load')return {state}
    check(packet.type==='commit')
    const result=applyCommand(state,packet.command,random)
    if(!result.replay){
      const data=JSON.stringify(result.state)
      const stage=path+'.pending'
      try{
        await store.write(stage,data,user)
        check(await store.read(stage,user)===data)
        await store.move(stage,path,user)
      }catch{
        // An interrupted reply after rename must never cause another draw.
        if(await store.exists(path,user)&& (await read()).last===packet.command.id)return result
        throw Error('저장을 확인하지 못했어요. 기록을 다시 불러오세요.')
      }
    }
    return result
  }
  return api.onFrontendMessage(async(packet,user,session)=>{
    if(!packet||packet.channel!=='mongle-v1'||!user||!session)return
    const key=JSON.stringify([user,packet.chatId])
    const task=(queues.get(key)||Promise.resolve()).catch(()=>{}).then(()=>handle(packet,user))
    queues.set(key,task)
    let payload
    try{payload={ok:true,...await task}}
    catch(error){
      const message=String(error?.message||'')
      payload={ok:false,error:/^[가-힣]/.test(message)?message:'가방을 읽지 못했어요. 대화 권한과 저장소를 확인해 주세요.'}
    }finally{if(queues.get(key)===task)queues.delete(key)}
    api.sendToFrontend({...payload,channel:'mongle-v1',requestId:packet.requestId,chatId:packet.chatId},user,{frontendSessionId:session})
  })
}
if(typeof spindle!=='undefined')start(spindle)
