import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../src/backend.js'
import {applyCommand,defaults} from '../src/engine.js'
import {newSettings} from '../src/catalog.js'
const template={format:'mongle-pocket',schemaVersion:1,revision:1,name:'Shared',guides:{craft:'Use local tools.'}}
function host(){
 const files=new Map()
 let receive,reply,serial=0,fail=false
 const api={
  onFrontendMessage(fn){receive=fn},
  sendToFrontend(v){reply=v},
  chats:{get:async id=>({id})},
  userStorage:{
   exists:(p,u)=>files.has(u+'/'+p),
   read:(p,u)=>files.get(u+'/'+p),
   write:(p,data,u)=>files.set(u+'/'+p,data),
   move:(from,to,u)=>{
    if(fail)throw Error('interrupted')
    files.set(u+'/'+to,files.get(u+'/'+from));files.delete(u+'/'+from)
   }
  }
 }
 start(api)
 const send=async(type='load',cmd,chatId='a',user='user')=>{
   const id='operation'+serial++
   await receive({type,channel:'mongle-v1',chatId,requestId:id,command:{rev:0,...cmd,id}},user,'tab')
   return reply
 }
 return {files,send,fault:value=>fail=value}
}
test('v1 upgrade preserves inventory, receipt, claim, settings and original file across failure',async()=>{
 const h=host(),s=applyCommand(defaults(),{kind:'draw',rev:0,id:'firstGift',index:3,pick:'rabbit'}).state
 for(const k in newSettings())delete s[k]
 s.schema=1;s.theme=2;s.art.herb='ffffffff'.repeat(1024)
 const original=JSON.stringify(s)
 h.files.set('user/v1/61.json',original)
 const a=await h.send()
 assert.equal(a.state.schema,2);assert.deepEqual(a.state.history,s.history)
 assert.deepEqual(a.state.claimed,[3]);assert.equal(a.state.theme,2);assert.equal(a.state.art.herb,s.art.herb)
 h.fault(true)
 const cmd={kind:'apply',file:template,rev:1}
 assert.equal((await h.send('commit',cmd)).ok,false)
 assert.equal((await h.send()).state.rev,1)
 h.fault(false)
 assert.equal((await h.send('commit',cmd)).state.guides.craft,template.guides.craft)
 assert.equal(h.files.get('user/v1/61.json'),original)
 assert.deepEqual((await h.send()).state.bag,s.bag)
 assert.equal((await h.send('commit',{kind:'draw',index:3,pick:'rabbit',rev:2})).ok,false)
})
test('library is separate from application, shared across own chats and isolated between users',async()=>{
 const h=host()
 const cmd={kind:'shelf',libraryRev:0,file:template}
 const saved=await h.send('query',cmd)
 assert.equal(saved.answer.presets.length,1)
 assert.notEqual((await h.send()).state.guides.craft,template.guides.craft)
 assert.equal((await h.send('load',{},'b')).shelf.presets.length,1)
 assert.equal((await h.send('load',{},'b','other')).shelf.presets.length,0)
 assert.equal((await h.send('query',cmd)).ok,false)
 h.fault(true)
 assert.equal((await h.send('query',{...cmd,libraryRev:1,file:{...template,name:'Another'}})).ok,false)
 assert.deepEqual((await h.send()).shelf,saved.answer)
})
test('external appearance snapshot cannot change existing items through preset replay',()=>{
 const appearance={packId:'kit',revision:1,partId:'flower',fallback:{family:'flower',body:'tulip',color:'pink',mark:'dew'}}
 const file={...template,items:[{id:'f',kind:'material',name:'Flower',appearance}]}
 const pixels='ff77bbff'.repeat(1024)
 const cmd={kind:'apply',file,rev:0,id:'picture01',libraryRev:1,pictures:{item0:pixels}}
 const saved=applyCommand(defaults(),cmd,Math.random,{rev:1}).state
 assert.equal(saved.art.item0,pixels)
 const again=applyCommand(saved,{...cmd,rev:1,id:'picture02',pictures:{item0:'ff99ccff'.repeat(1024)}}).state
 assert.equal(again.art.item0,pixels)
 assert.deepEqual(again.bag,defaults().bag)
})
