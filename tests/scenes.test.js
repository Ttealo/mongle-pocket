import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../src/backend.js'
import {parseCue,sceneFile,scenePlan,newLink} from '../src/scenes.js'
import {defaults} from '../src/engine.js'

const profile={id:'side',model:'test',provider:'custom'}
const tag=(kind='gather')=>'A scene.\n<mp kind="'+kind+'">작은 정원</mp>'
const reply={name:'Flower field',items:[{name:'Petal',description:'A pink petal.',family:'flower'}]}
const wait=()=>new Promise(r=>setTimeout(r,10))
function fixture(random=()=>0,connection=profile){
 const disk=new Map(),handlers={},answers=new Map(),rows=[],calls=[]
 let send,interceptor,seq=0,chat='room',generator=async()=>({content:JSON.stringify(reply)})
 const api={
  userStorage:{
   exists:async p=>disk.has(p),read:async p=>disk.get(p),
   write:async(p,data)=>disk.set(p,data),move:async(a,b)=>{disk.set(b,disk.get(a));disk.delete(a)}
  },
  chats:{get:async id=>({id})},chat:{getMessages:async id=>rows.filter(v=>v.chat_id===id)},
  connections:{get:async()=>connection},generate:{quiet:v=>{calls.push(v);return generator(v)}},
  registerInterceptor:fn=>interceptor=fn,on:(k,fn)=>handlers[k]=fn,
  onFrontendMessage:fn=>send=fn,sendToFrontend:v=>{if(v.requestId)answers.set(v.requestId,v)}
 }
 const restart=()=>start(api,random)
 restart()
 async function request(type,command={}){
  const requestId='request_'+seq++
  await send({channel:'mongle-v1',chatId:chat,type,requestId,command:{id:requestId,...command}},'user','tab')
  return answers.get(requestId)
 }
 const get=async()=> (await request('load')).state
 const commit=async(kind,cmd={})=>request('commit',{rev:(await get()).rev,kind,...cmd})
 const configure=async(mode='semi',sources={},enabled=true)=>commit('configure',{mode,sources,enabled,profile})
 const prepare=async(key,other={})=>(await request('query',{kind:'prepareScene',key,...other})).answer
 const prompt=async(type='normal',dry=false)=>{
  const ctx={generationId:'gen'+seq++,generationType:type,userId:'user',chatId:chat,isDryRun:dry}
  const msgs=await interceptor([{role:'assistant',content:tag()},{role:'user',content:'Next'}],ctx)
  return {ctx,text:msgs.filter(m=>m.role==='system').map(m=>m.content).join(''),msgs}
 }
 const finish=async(p,body=tag(),extra={})=>{
  const id='msg'+seq++
  rows.push({id,chat_id:chat,content:body,role:'assistant',swipe_id:0,swipes:[body]})
  const payload={...p.ctx,messageId:id,content:body,...extra}
  await handlers.GENERATION_ENDED(payload,'user')
  return payload
 }
 return {intercept:(m,c)=>interceptor(m,c),request,restart,configure,get,commit,prepare,prompt,finish,rows,calls,handlers,change:id=>chat=id,generate:fn=>generator=fn}
}
test('cue grammar ignores quotations, hidden reasoning, code and incomplete examples',()=>{
 for(const body of ['before '+tag().split('\n')[1],'example\n~~~xml\n'+tag()+'\n~~~','<think>'+tag()+'</think>','<think>unfinished\n'+tag(),'<mp kind="craft">later','<mp kind="other">word</mp>'])assert.equal(parseCue(body),null)
 assert.equal(parseCue(tag()+'\n<mp kind="draw">second</mp>').kind,'gather')
})
test('semi prepares once on explicit open and a scene can be spent only once',async()=>{
 const f=fixture()
 assert.equal((await f.get()).link.mode,'semi')
 await f.configure()
 const p=await f.prompt()
 assert.match(p.text,/playable opportunity/);assert.equal(p.msgs[1].content,'A scene.')
 await f.finish(p)
 const [card]=(await f.request('cards')).cards
 assert.equal(f.calls.length,0)
 const [a,b]=await Promise.all([f.prepare(card.key),f.prepare(card.key)])
 assert.equal(a.status,'ready');assert.deepEqual(a,b)
 f.restart()
 assert.deepEqual(await f.prepare(card.key),a);assert.equal(f.calls.length,1)
 assert.equal((await f.get()).coins,120)
 const cmd={key:a.key,version:a.version}
 const [r,t]=await Promise.all([f.commit('runScene',cmd),f.commit('runScene',cmd)])
 assert.ok(r.ok&&t.replay)
 assert.equal((await f.get()).coins,122);assert.equal((await f.get()).history.length,1)
 const next=await f.prompt()
 assert.match(next.text,/Petal/);assert.match(next.text,/Flower field/);assert.doesNotMatch(next.text,/appearance|family|pool|weight|candidates/)
 await f.finish(next,'OK')
 assert.doesNotMatch((await f.prompt()).text,/Petal/)
 assert.match((await f.prompt('regenerate')).text,/Petal/)
})
test('automatic requires one intercepted successful live reply, never a dry run or duplicate',async()=>{
 const f=fixture()
 await f.configure('auto')
 for(const type of ['swipe','regenerate','continue','quiet'])await f.finish(await f.prompt(type))
 await f.finish(await f.prompt('normal',true));await f.finish(await f.prompt(),tag(),{error:'failed'})
 await f.finish(await f.prompt(),'Nothing')
 assert.equal(f.calls.length,0)
 const e=await f.finish(await f.prompt())
 await f.handlers.GENERATION_ENDED(e,'user')
 assert.equal(f.calls.length,1);assert.equal((await f.get()).link.events[0].status,'ready')
 assert.equal((await f.get()).history.length,0)
 await f.configure('auto',{gather:1})
 await f.finish(await f.prompt())
 const row=(await f.get()).link.events[0]
 assert.equal(row.index,1);assert.equal(row.status,'ready');assert.equal(f.calls.length,1)
})
test('manual starts from a selected assistant message; edits, hidden messages and branches are isolated',async()=>{
 const f=fixture();await f.configure('manual')
 const p=await f.prompt()
 assert.equal(p.text,'')
 const e=await f.finish(p)
 assert.equal((await f.get()).link.events.length,0)
 const a=await f.prepare(null,{manual:true,message:e.messageId,label:'Collect',activity:'gather',index:0})
 assert.equal(a.index,0);assert.equal(f.calls.length,0)
 f.rows[0].hidden=true;assert.deepEqual((await f.request('cards')).cards,[])
 f.rows[0].hidden=false;f.rows[0].swipe_id=1
 assert.equal((await f.commit('runScene',{key:a.key,version:a.version})).ok,false)
 f.rows[0].swipe_id=0;f.rows[0].content='changed'
 assert.equal((await f.commit('runScene',{key:a.key,version:a.version})).ok,false)
 f.change('branch');assert.deepEqual((await f.request('cards')).cards,[])
})
test('late model response after disable is ignored, failed generation requires explicit retry',async()=>{
 const f=fixture();await f.configure('auto')
 f.generate(async()=>{throw Error('offline')})
 await f.finish(await f.prompt())
 const event=(await f.get()).link.events[0]
 assert.equal((await f.prepare(event.key)).status,'failed');assert.equal(f.calls.length,1)
 let release
 f.generate(()=>new Promise(r=>release=r))
 const job=f.prepare(event.key,{retry:true})
 await wait();await f.configure('auto',{},false)
 release({content:JSON.stringify(reply)});await job
 assert.deepEqual((await f.get()).link.events,[])
 assert.equal((await f.prompt()).text,'')
})
test('failed or canceled turns keep results and newly committed actions survive earlier acknowledgments',async()=>{
 const f=fixture();await f.configure('manual')
 await f.commit('gather',{index:1});await f.commit('craft',{index:0})
 const p=await f.prompt()
 assert.match(p.text,/별빛 물약/);assert.match(p.text,/맑은 이슬/)
 assert.doesNotMatch(p.text.split('"held":')[1],/보랏빛 결정/)
 await f.handlers.GENERATION_STOPPED(p.ctx,'user')
 const again=await f.prompt()
 assert.equal(again.text,p.text)
 await f.finish(again,'oops',{error:'network'})
 const next=await f.prompt()
 assert.equal(next.text,p.text)
 await f.commit('gather',{index:3})
 await f.finish(next,'OK')
 const after=await f.prompt()
 assert.match(after.text,/방울열매/);assert.doesNotMatch(after.text,/별빛 물약/)
})
test('engine owns scene weights and craft quantities cannot exceed selected materials',()=>{
 const s=defaults();s.link=newLink()
 const plan=scenePlan(s,[],{kind:'draw',label:'draw'})
 const data={name:'Box',items:[1,2,3,4].map(i=>({name:'Item'+i,family:'gem'}))}
 assert.deepEqual(sceneFile(data,'draw',plan,s).draws[0].pool.map(v=>v.weight),[40,40,15,5])
 assert.throws(()=>sceneFile({...data,cost:99},'draw',plan,s))
 const craft=scenePlan(s,[],{kind:'craft',label:'새싹풀'})
 assert.equal(craft.materials[0].id,'herb')
 assert.throws(()=>sceneFile({...reply,ingredients:[{item:'M1',qty:5}]},'craft',craft,s))
})

test('host legacy dryRun field and absent generation ID require a matching start',async()=>{
 const f=fixture();await f.configure('auto')
 const ctx={chatId:'room',userId:'user',generationType:'normal'}
 const begin=generationId=>f.handlers.GENERATION_STARTED({...ctx,generationId},'user')
 begin('one')
 await f.intercept([],{...ctx,dryRun:true})
 await f.finish({ctx:{...ctx,generationId:'one'}})
 assert.equal(f.calls.length,0)
 begin('two')
 await f.intercept([],{...ctx,dryRun:false})
 await f.finish({ctx:{...ctx,generationId:'two'}})
 assert.equal(f.calls.length,1)
 begin('three');begin('four')
 await f.intercept([],ctx)
 await f.finish({ctx:{...ctx,generationId:'four'}})
 assert.equal(f.calls.length,1)
})
test('generated craft debits existing IDs and generated reward is guaranteed only once',async()=>{
 const f=fixture();await f.configure('auto')
 f.generate(async()=>({content:JSON.stringify({...reply,ingredients:[{item:'M1',qty:1}]})}))
 await f.finish(await f.prompt(),tag('craft'))
 const e=(await f.get()).link.events[0]
 const result=await f.commit('runScene',{key:e.key,version:e.version})
 assert.ok(result.ok,result.error)
 assert.equal(result.state.bag.herb,2)
 assert.equal(result.state.bag.item0,1)
 assert.equal(result.state.extra.recipes.length,0)
 f.generate(async()=>({content:JSON.stringify(reply)}))
 await f.finish(await f.prompt(),tag('reward'))
 const reward=(await f.get()).link.events[0]
 const got=await f.commit('runScene',{key:reward.key,version:reward.version})
 assert.ok(got.ok,got.error)
 assert.equal(got.state.bag.item1,1);assert.equal(got.state.lists.length,4)
 assert.equal((await f.commit('runScene',{key:reward.key,version:reward.version})).replay,true)
})

test('a generated draw saves the awarded item only and a later replay cannot roll again',async()=>{
 const f=fixture(()=>0.99)
 await f.configure('auto')
 f.generate(async()=>({content:JSON.stringify({name:'Draw',items:[1,2,3,4].map(i=>({name:'Option '+i,family:'flower'}))})}))
 await f.finish(await f.prompt(),tag('draw'))
 const e=(await f.get()).link.events[0]
 const result=await f.commit('runScene',{key:e.key,version:e.version})
 assert.equal(result.ok,true)
 assert.equal(result.state.extra.items.length,1)
 assert.equal(result.state.extra.items[0].name,'Option 4')
 assert.equal(result.state.extra.items[0].id,'item0')
 assert.deepEqual(result.receipt.rewards,{item0:1})
 assert.equal((await f.get()).history.length,1)
})
test('a saved draw cannot run with a modified price or a changed source message',async()=>{
 const f=fixture()
 const list={name:'List',kind:'draw',cost:1,pool:[['herb',1]]}
 await f.commit('list',{index:4,list})
 await f.configure('auto',{draw:4})
 await f.finish(await f.prompt(),tag('draw'))
 const e=(await f.get()).link.events[0]
 await f.commit('list',{index:4,list:{...list,cost:11}})
 assert.equal((await f.commit('runScene',{key:e.key,version:e.version})).ok,false)
 assert.equal((await f.get()).coins,120)
 assert.equal(f.calls.length,0)
})
test('stored scene results in inactive swipes do not leak into a later prompt',async()=>{
 const f=fixture()
 await f.configure('auto',{gather:1})
 await f.finish(await f.prompt())
 const e=(await f.get()).link.events[0]
 await f.commit('runScene',{key:e.key,version:e.version})
 f.rows[0].swipe_id=1
 assert.doesNotMatch((await f.prompt()).text,/맑은 이슬/)
})

test('Vertex 3.8 allows room for reasoning and never commits a truncated prize pool',async()=>{
 const vertex={id:'vertex',provider:'google_vertex',model:'gemini-3.8-flash'}
 const f=fixture(Math.random,vertex)
 await f.commit('configure',{mode:'semi',enabled:true,sources:{},profile:vertex})
 f.generate(async()=>({finish_reason:'MAX_TOKENS',content:'{"items":['}))
 await f.finish(await f.prompt(),tag('draw'))
 const [card]=(await f.request('cards')).cards
 const result=await f.prepare(card.key)
 assert.equal(f.calls[0].parameters.max_tokens,4096)
 assert.equal(result.status,'failed')
 assert.match(result.error,/한도/)
 assert.equal((await f.get()).history.length,0)
 assert.equal((await f.get()).link.pending.length,0)
})

test('activity generation keeps the original budget for other profiles and rejects length stops before parsing',async()=>{
 for(const connection of [
  {...profile,model:'gemini-3.8-flash'},
  {...profile,provider:'google_vertex',model:'other-model'},
  {...profile,provider:'google_vertex',model:'publishers/google/models/gemini-3.8-flash'}
 ]){
  const f=fixture(()=>0,connection)
  await f.commit('configure',{mode:'semi',enabled:true,sources:{},profile:connection})
  f.generate(async()=>({finish_reason:'length',content:JSON.stringify(reply)}))
  await f.finish(await f.prompt())
  const [card]=(await f.request('cards')).cards
  const result=await f.prepare(card.key)
  assert.equal(f.calls[0].parameters.max_tokens,connection.model.startsWith('publishers/')?4096:1500)
  assert.equal(result.status,'failed')
  assert.match(result.error,/한도/)
  assert.equal(f.calls.length,1)
  f.generate(async()=>({finish_reason:'stop',content:JSON.stringify(reply)}))
  assert.equal((await f.prepare(card.key,{retry:true})).status,'ready')
  assert.equal(f.calls.length,2)
  assert.equal((await f.get()).history.length,0)
 }
})
