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

const garden={name:'Garden',places:['Stream','Grove'],items:['Leaf','Drop','Cap','Twig'].map(name=>({name,family:'herb'}))}
const proposals={name:'Crafts',items:['Ink','Brooch','Purse'].map((name,i)=>({
 name,family:['potion','jewel','bag'][i],ingredients:[{item:'M1',qty:1},{item:'M2',qty:1}]
}))}
async function requestBench(f,selected,more={}){
 return f.request('query',{kind:'prepareBench',rev:(await f.get()).rev,selected,...more})
}
test('a two-place scene keeps its remaining uses on restart, and cannot reroll a stale confirmation',async()=>{
 let rolls=0
 const f=fixture(()=>{rolls++;return .2})
 await f.configure()
 f.generate(async()=>JSON.stringify(garden))
 await f.finish(await f.prompt())
 const [card]=(await f.request('cards')).cards
 const event=await f.prepare(card.key)
 assert.equal(event.status,'ready')
 assert.equal(rolls,0)
 const cmd={key:event.key,version:event.version,place:0}
 assert.equal((await f.commit('runScene',{...cmd,place:2})).ok,false)
 const first=await f.commit('runScene',cmd)
 assert.equal(first.receipt.remaining,1)
 assert.deepEqual(first.receipt.rewards,{item0:1})
 assert.equal(first.state.extra.items[0].name,'Leaf')
 f.restart()
 assert.equal((await f.commit('runScene',cmd)).ok,false)
 const again=await f.prepare(card.key,{retry:true})
 assert.equal(again.remaining,1)
 assert.equal(f.calls.length,1)
 const last=await f.commit('runScene',{...cmd,version:again.version,place:1})
 assert.equal(last.state.link.events[0].status,'done')
 assert.deepEqual(last.receipt.rewards,{item1:1,item2:1})
 assert.deepEqual(last.state.extra.items.map(x=>x.name),['Leaf','Cap','Twig'])
 assert.equal((await f.commit('runScene',cmd)).replay,true)
 assert.equal(rolls,2)
})
test('gather → explicit ingredients → one of three recipes → chat sends only confirmed facts once',async()=>{
 const f=fixture()
 await f.configure('auto')
 f.generate(async()=>JSON.stringify(garden))
 await f.finish(await f.prompt())
 const [{key,version}]=(await f.get()).link.events
 const gather=await f.commit('runScene',{key,version})
 f.generate(async()=>JSON.stringify(proposals))
 const opts={receiptId:gather.receipt.id}
 const {answer}=await requestBench(f,['item1','item0'],opts)
 const input=JSON.parse(f.calls[1].messages[1].content)
 assert.deepEqual(input.inventory.map(v=>v.name),['Drop','Leaf'])
 assert.equal(answer.file.recipes.length,3)
 assert.deepEqual((await f.get()).bag,gather.state.bag)
 f.restart()
 const e=(await f.get()).link.bench
 assert.equal(f.calls.length,2)
 const cmd={key:e.key,version:e.version}
 assert.equal((await f.commit('runScene',cmd)).ok,false)
 assert.equal((await f.commit('runScene',{...cmd,recipe:'outside'})).ok,false)
 const r=await f.commit('runScene',{...cmd,recipe:'recipe1'})
 assert.ok(r.ok,r.error)
 assert.deepEqual(r.receipt.spent,{item1:1,item0:1})
 assert.equal(r.state.bag.item2,1)
 assert.equal(r.state.extra.items[2].name,'Brooch')
 assert.equal(r.state.extra.items.length,3)
 assert.equal(r.state.link.events[0].remaining,1)
 assert.equal((await f.commit('runScene',{...cmd,recipe:'recipe2'})).replay,true)
 const next=await f.prompt()
 assert.match(next.text,/Leaf.*Drop.*Brooch/)
 assert.doesNotMatch(next.text,/Ink|Purse/)
 assert.match(next.text,/"held":\[\["Brooch",1\]\]/)
 await f.finish(next,'OK')
 assert.doesNotMatch((await f.prompt()).text,/Brooch/)
})
test('manual bench rejects invalid choices before the call, and invalid output before any debit',async()=>{
 const f=fixture()
 await f.configure('manual',{},false)
 for(const keys of [[],['dew','dew'],['p010'],['herb','dew','wood','berry'],['absent']]){
  assert.equal((await requestBench(f,keys)).ok,false)
 }
 assert.equal(f.calls.length,0)
 f.generate(async()=>JSON.stringify(proposals))
 assert.equal((await requestBench(f,['herb'])).ok,false)
 const prepared=await requestBench(f,['herb','dew'])
 assert.ok(prepared.ok)
 const e=prepared.answer
 const action=await f.commit('runScene',{key:e.key,version:e.version,recipe:'recipe2'})
 assert.ok(action.ok)
 assert.equal(action.state.bag.herb,2)
 assert.equal(action.state.bag.dew,1)
 assert.equal(action.state.link.pending.length,0)
})
test('two concurrent ingredient requests share one call and reject a stale response',async()=>{
 const f=fixture()
 await f.configure()
 let release
 f.generate(()=>new Promise(resolve=>release=resolve))
 const first=requestBench(f,['dew','herb']),other=requestBench(f,['dew','herb'])
 await wait()
 assert.equal(f.calls.length,1)
 await f.commit('gather',{index:0})
 release(JSON.stringify(proposals))
 assert.equal((await first).ok,false)
 assert.equal((await other).ok,false)
 assert.equal((await f.get()).link.bench,undefined)
})

test('paid stored list uses one charge per confirmation and never replenishes on relinking',async()=>{
 const f=fixture()
 await f.commit('list',{index:4,list:{name:'Garden',cost:3,kind:'mixed',bonus:'wood',extras:[{item:'dew',qty:2}],pool:[['star',1]],turns:2}})
 assert.ok((await f.configure('semi',{draw:4})).ok)
 await f.finish(await f.prompt(),tag('draw'))
 const [card]=(await f.request('cards')).cards
 const event=await f.prepare(card.key)
 const cmd={key:event.key,version:event.version}
 const paid=await f.commit('runScene',cmd)
 assert.ok(paid.ok,paid.error)
 assert.equal(paid.state.coins,117)
 assert.deepEqual(paid.receipt.rewards,{wood:1,dew:2,star:1})
 assert.equal(paid.receipt.remaining,1)
 assert.equal((await f.commit('runScene',cmd)).ok,false)
 assert.equal((await f.request('cards')).cards[0].remaining,1)
 await f.configure('semi',{},false)
 await f.configure()
 assert.equal(await f.prepare(null,{manual:true,message:card.message,label:'again',activity:'draw',index:4}),undefined)
 assert.equal((await f.get()).coins,117)
 assert.equal(f.calls.length,0)
})
test('a recipe tied to a gathering receipt cannot commit on a different swipe',async()=>{
 const f=fixture()
 await f.configure('auto',{gather:0})
 await f.finish(await f.prompt())
 const [e]=(await f.get()).link.events
 const got=await f.commit('runScene',{key:e.key,version:e.version})
 f.generate(async()=>JSON.stringify(proposals))
 const {answer}=await requestBench(f,['herb','dew'],{receiptId:got.receipt.id})
 f.rows[0].swipe_id=1
 assert.equal((await f.commit('runScene',{key:answer.key,version:1,recipe:'recipe0'})).ok,false)
 assert.deepEqual((await f.get()).bag,got.state.bag)
 assert.doesNotMatch((await f.prompt()).text,/새싹풀/)
})
test('a suggested recipe using a permitted graphic keeps only the chosen item and frozen pixels',async()=>{
 const f=fixture()
 await f.configure()
 const pack={format:'mongle-art',schemaVersion:1,name:'Garden',packId:'kit',revision:1,parts:[
   {id:'tiny',slot:'icon',family:'jewel',name:'Charm',tags:['pink'],art:{type:'rgba',source:'ff00aaff'.repeat(1024)}}]}
 await f.request('query',{kind:'shelf',file:pack,libraryRev:0,rev:(await f.get()).rev})
 await f.commit('pack',{manual:['tiny'],ai:['tiny'],libraryRev:1,index:0})
 f.generate(async()=>JSON.stringify({...proposals,items:proposals.items.map(v=>({...v,art:'A1'}))}))
 const {answer}=await requestBench(f,['herb','dew'])
 const second=answer.file.items.find(v=>v.name==='Brooch')
 assert.equal(second.appearance.partId,'tiny')
 assert.equal(answer.file.items.find(v=>v.name==='Ink').appearance.packId,undefined)
 const pixels=pack.parts[0].art.source
 assert.ok(!JSON.stringify(f.calls).includes(pixels))
 const action=await f.commit('runScene',{key:answer.key,version:1,recipe:'recipe1',pictures:{[second.id]:pixels},libraryRev:1})
 assert.ok(action.ok,action.error)
 assert.equal(action.state.art.item0,pixels)
 assert.equal(action.state.extra.items.length,1)
})

test('only a matching pending bench sheet is free and refresh requires an explicit user action',async()=>{
 const f=fixture()
 await f.configure()
 f.generate(async()=>({content:JSON.stringify(proposals),usage:{prompt_tokens:251,completion_tokens:196,provider_raw:{private:'hidden'}}}))
 const first=await requestBench(f,['herb','dew'])
 const saved=first.answer
 assert.equal(saved.usage.prompt_tokens,251)
 assert.equal(saved.usage.completion_tokens,196)
 assert.ok(saved.usage.ms>=0)
 assert.doesNotMatch(JSON.stringify(saved),/provider_raw|hidden/)
 f.restart()
 const cached=await requestBench(f,['dew','herb'],{reuseOnly:true})
 assert.deepEqual(cached.answer,saved)
 assert.equal(f.calls.length,1)
 const reroll=await requestBench(f,['herb','dew'],{fresh:true})
 assert.notEqual(reroll.answer.key,saved.key)
 assert.equal(f.calls.length,2)
 await f.commit('gather',{index:0})
 assert.equal((await requestBench(f,['herb','dew'],{reuseOnly:true})).ok,false)
 assert.equal(f.calls.length,2)
 const changed=await requestBench(f,['herb','dew'])
 assert.equal(f.calls.length,3)
 assert.ok(changed.ok)
 assert.equal((await f.commit('runScene',{key:saved.key,version:1,recipe:'recipe0'})).ok,false)
})
test('Vertex low reasoning is limited to scene requests on the exact model and can be disabled',async()=>{
 for(const [provider,model,fast,expected] of [
  ['google_vertex','gemini-3.8-flash',undefined,'low'],
  ['google_vertex','gemini-3.8-flash',false,undefined],
  ['custom','gemini-3.8-flash',true,undefined],
  ['google_vertex','another-model',true,undefined]
 ]){
  const side={id:'sub',provider,model}
  const f=fixture(()=>0,side)
  await f.commit('configure',{mode:'auto',enabled:true,profile:side,fast})
  await f.finish(await f.prompt())
  assert.equal(f.calls[0].parameters.thinkingConfig?.thinkingLevel,expected)
  assert.equal(f.calls.length,1)
  const scene=(await f.get()).link.events[0]
  assert.equal(scene.status,'ready')
  assert.ok(scene.usage.ms>=0)
  assert.equal(scene.usage.prompt_tokens,undefined)
  assert.equal((await f.prepare(scene.key)).status,'ready')
  assert.equal(f.calls.length,1)
 }
})
test('no unused art, unrelated guides, inventory or prices in a compact draw request',()=>{
 const state=defaults()
 state.guides.craft='secret workshop'
 const plan=scenePlan(state,[],{kind:'draw',label:'마을 캡슐'})
 assert.doesNotMatch(JSON.stringify(plan.messages),/secret workshop|inventory|candidates|optional matching alias|새싹풀/)
 const input=JSON.parse(plan.messages[1].content)
 assert.ok(input.instructions.includes(state.guides.drawReward))
 assert.equal(input.cue,'마을 캡슐')
})

test('art hints prioritize a relevant late part, cap tags and respect AI permissions',async()=>{
 const f=fixture()
 await f.configure()
 const parts=Array.from({length:14},(_,i)=>({
   id:'charm'+i,slot:'icon',family:'jewel',name:'Charm '+i,
   tags:i===13?['forbidden','garden']:i===12?['red','blue','gold','silver','garden']:['red'],
   art:{type:'rgba',source:'ff00aaff'.repeat(1024)}
 }))
 const pack={format:'mongle-art',schemaVersion:1,name:'Garden',packId:'kit',revision:1,parts}
 const ids=parts.map(p=>p.id)
 const sync=await f.request('query',{kind:'shelf',file:pack,libraryRev:0,rev:(await f.get()).rev})
 assert.ok(sync.ok,sync.error)
 const grant=await f.commit('pack',{manual:ids,ai:ids.slice(0,13),libraryRev:1,index:0})
 assert.ok(grant.ok,grant.error)
 const state=await f.get()
 const plan=scenePlan(state,[pack],{kind:'reward',label:'GARDEN'})
 const {candidates}=JSON.parse(plan.messages[1].content)
 assert.equal(candidates.length,12)
 assert.equal(candidates[0].tags[0],'garden')
 assert.equal(candidates[0].tags.length,4)
 assert.equal(plan.allowed[0].part.id,'charm12')
 assert.doesNotMatch(JSON.stringify(candidates),/forbidden/)
 const make=art=>sceneFile({name:'Charm',items:[{name:'Leaf',family:'jewel',description:'Green leaf',art}]},'reward',plan,state)
 assert.equal(make('A1').items[0].appearance.partId,'charm12')
 assert.equal(make('A13').items[0].appearance.packId,undefined)
})
