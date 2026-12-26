import {test} from 'node:test'
import assert from 'node:assert/strict'
import {applyCommand,defaults,roll,validateList} from '../src/engine.js'
import {start} from '../src/backend.js'
const act=(s,kind,index,extra={},random=()=>0)=>applyCommand(s,{kind,index,id:'action_0'+s.rev,rev:s.rev,...extra},random)
const never=()=>{throw Error('unexpected roll')}
test('integer weighted draw boundaries',()=>{
 const pool=defaults().lists[0].pool
 assert.deepEqual([0,39,40,79,80,94,95,99].map(v=>roll(pool,()=>v/100)),['star','star','bell','bell','key','key','rabbit','rabbit'])
})
test('gather and craft debit only the declared materials',()=>{
 const s=defaults(),g=act(s,'gather',1,{},never).state,c=act(g,'craft',0,{},never)
 assert.equal(s.bag.dew,2);assert.equal(g.bag.dew,4)
 assert.equal(c.state.bag.dew,3);assert.equal(c.state.bag.stone,0)
 assert.equal(c.state.coins,122);assert.equal(c.state.bag.p010,2)
 const snapshot=structuredClone(c.state)
 assert.throws(()=>act(c.state,'craft',0),/재료/)
 assert.deepEqual(snapshot,c.state)
})
test('a choice and a one-time gift never use a random draw',()=>{
 const a=act(defaults(),'draw',1,{pick:'book'},never).state
 assert.equal(a.coins,105);assert.equal(a.bag.book,1)
 assert.throws(()=>act(a,'draw',1,{pick:'star'},never))
 const b=act(a,'draw',3,{pick:'star'},never).state
 assert.equal(b.bag.star,1);assert.equal(b.bag.bell,1)
 assert.throws(()=>act(b,'draw',3,{pick:'rabbit'}),/이미/)
})
test('mixed draw, forged cost and outcome, replay, stale revision',()=>{
 const a=act(defaults(),'draw',2,{cost:-30,pick:'star'})
 assert.deepEqual(a.receipt.rewards,{stone:1,wood:1})
 assert.equal(a.state.coins,100)
 assert.equal(applyCommand(a.state,{id:a.receipt.id,rev:0},never).replay,true)
 assert.throws(()=>applyCommand(a.state,{id:'different',rev:0,kind:'draw',index:0},never),/변경/)
})
test('list validation and editing leave the inventory untouched',()=>{
 const s=defaults(),list={name:'My list',kind:'mixed',bonus:'book',cost:8,pool:[['star',2],['key',4]]}
 const saved=act(s,'list',4,{list},never).state
 assert.deepEqual(saved.bag,s.bag)
 assert.equal(act(saved,'draw',4).state.bag.book,1)
 assert.throws(()=>act(s,'list',0,{list}))
 for(const bad of [{cost:-1},{name:'<img>'},{kind:'gift'},{pool:[['unknown',1]]},{pool:[['star',0]]},{pool:[['star',1],['star',3]]}])assert.throws(()=>validateList({...list,...bad}))
})
test('balance and index checks run before random draw',()=>{
 const s=defaults();s.coins=0
 assert.throws(()=>act(s,'draw',0,{},never),/코인/)
 for(const kind of ['craft','draw','gather'])for(const i of [-1,1.5,'0',42])assert.throws(()=>act(s,kind,i))
})
test('history is bounded and very old requests cannot run again',()=>{
 let s=defaults()
 for(let i=0;i<65;i++)s=act(s,'gather',0).state
 assert.equal(s.history.length,60)
 assert.throws(()=>applyCommand(s,{kind:'gather',id:'action_00',rev:0,index:0}),/변경/)
})
function fake(){
 let handler,files=new Map(),failure='',reads=0
 const storage={
  exists:(p,u)=>files.has(u+'/'+p),
  read:(p,u)=>files.get(u+'/'+p),
  write(p,data,u){if(failure==='write')throw Error();files.set(u+'/'+p,failure==='partial'?'bad':data)},
  move(from,to,u){
   if(failure==='before')throw Error()
   files.set(u+'/'+to,files.get(u+'/'+from));files.delete(u+'/'+from)
   if(failure==='after')throw Error()
  }
 }
 const waiting=new Map()
 const api={userStorage:storage,chats:{get:(id,u)=>id==='foreign'?null:{id}},
 onFrontendMessage(fn){handler=fn},
 sendToFrontend(packet,user,scope){waiting.get(scope.frontendSessionId)(packet)}}
 const restart=()=>start(api,()=>{reads++;return 0})
 restart()
 let seq=0
 function send(command,chatId='room',user='owner'){
  const id='test'+seq++
  return new Promise(resolve=>{waiting.set(id,resolve);handler({requestId:id,channel:'mongle-v1',command,type:command?'commit':'load',chatId},user,id)})
 }
 return {send,restart,files,fault:s=>failure=s,reads:()=>reads}
}
const cmd={kind:'draw',id:'firstDraw',rev:0,index:0}
test('per-account and per-chat isolation, invalid chat blocked',async()=>{
 const {send}=fake()
 assert.equal((await send(cmd)).state.coins,110)
 assert.equal((await send(null,'room','other')).state.coins,120)
 assert.equal((await send(null,'branch')).state.coins,120)
 for(const id of ['foreign','../path',''])assert.equal((await send(cmd,id)).ok,false)
})
test('two tabs with competing commands and retry after worker reload',async()=>{
 const f=fake()
 const [a,b]=await Promise.all([f.send(cmd),f.send({...cmd,id:'secondDraw'})])
 assert(a.ok&&!b.ok);f.restart()
 const again=await f.send(cmd)
 assert(again.replay);assert.equal(again.state.coins,110);assert.equal(f.reads(),1)
})
for(const failure of ['partial','write','before','after'])test('storage interruption: '+failure,async()=>{
 const f=fake();await f.send(cmd);f.fault(failure)
 const res=await f.send({...cmd,rev:1,id:'secondDraw'})
 f.restart();f.fault('')
 const s=(await f.send()).state,committed=failure==='after'
 assert.equal(res.ok,committed);assert.equal(s.coins,committed?100:110)
 assert.equal(s.history.length,committed?2:1);assert.equal(s.bag.star,s.history.length)
})
test('malformed save does not reset data',async()=>{
 const f=fake();await f.send(cmd);const path=Array.from(f.files.keys())[0];f.files.set(path,'broken')
 assert.equal((await f.send()).ok,false);assert.equal(f.files.get(path),'broken')
})
