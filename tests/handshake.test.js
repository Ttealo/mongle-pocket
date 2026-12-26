// Stage 0 simulation only. No model SDK, credentials or network requests.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {validateList} from '../src/engine.js'

function proposalProbe(api,chatId,connectionId) {
  const seen=new Set()
  return async event=>{
    const {generationId,messageId,generationType,error}=event
    if(error||event.chatId!==chatId||generationType!=='normal'||!generationId||!messageId)return
    if(!connectionId||seen.has(generationId)||seen.has(messageId))return
    seen.add(generationId)
    seen.add(messageId)
    if((await api.connections.get(connectionId))?.id!==connectionId)return
    const result=await api.generate.quiet({
      type:'quiet',connection_id:connectionId,
      messages:[{role:'user',content:'Suggest one item list as JSON. Do not roll or award items.'}]
    })
    return validateList(JSON.parse(result))
  }
}

const event={generationType:'normal',chatId:'demo',generationId:'g1',messageId:'m1'}
test('only one suggestion for a new normal response despite concurrent and repeated events',async()=>{
  const calls=[]
  const api={
    connections:{get:async id=>({id})},
    generate:{quiet:async input=>{
      calls.push(input.connection_id)
      return JSON.stringify({kind:'draw',pool:[['star',1]],cost:0,name:'Example',rewards:{star:50}})
    }}
  }
  const receive=proposalProbe(api,'demo','secondary')
  for(const change of [{chatId:'other'},{messageId:null},{generationType:'swipe'},{generationType:'continue'},{error:'stopped'}, {generationType:undefined}]){
    assert.equal(await receive({...event,...change}),undefined)
  }
  const [first,second]=await Promise.all([receive(event),receive(event)])
  assert.equal(second,undefined)
  assert.equal(first.name,'Example')
  assert.equal(first.rewards,undefined)
  await receive({...event,generationId:'g2'})
  await receive({...event,messageId:'m2'})
  assert.deepEqual(calls,['secondary'])
})
test('no fallback to default connection after deletion, lost permission or request failure',async()=>{
  const calls=[]
  const api={
    connections:{get:async()=>null},
    generate:{quiet:async input=>{calls.push(input.connection_id);throw Error('offline')}}
  }
  const start=()=>proposalProbe(api,'demo','secondary')(event)
  await start()
  api.connections.get=async()=>{throw Error('permission')}
  await assert.rejects(start(),/permission/)
  api.connections.get=async id=>({id})
  await proposalProbe(api,'demo','')(event)
  await assert.rejects(start(),/offline/)
  assert.deepEqual(calls,['secondary'])
})
test('chat integration permissions are declared and only the worker calls the model',()=>{
 const m=JSON.parse(readFileSync('spindle.json','utf8'))
 assert.deepEqual(m.permissions,['chats','ui_panels','world_books','characters','generation','interceptor','chat_mutation'])
 assert.doesNotMatch(readFileSync(m.entry_frontend,'utf8'),/generate\.quiet/)
 assert.match(readFileSync(m.entry_backend,'utf8'),/GENERATION_ENDED/)
})
