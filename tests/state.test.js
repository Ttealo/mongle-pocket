import {test} from 'node:test'
import assert from 'node:assert/strict'
import {applyCommand,defaults,validateState} from '../src/engine.js'
const pixel='f0748cff'.repeat(1024)
const noDraw=()=>assert.fail('preview and settings must not roll')
test('only owned items can be customized and only pixel data survives',()=>{
 const s=defaults()
 const save=pixels=>applyCommand(s,{id:'change_1',rev:0,kind:'art',item:'herb',pixels},noDraw)
 for(const bad of ['<svg/>',pixel.slice(0,-2),{},1])assert.throws(()=>save(bad))
 const result=save(pixel).state
 assert.equal(result.art.herb,pixel)
 assert.deepEqual(result.history,[])
 assert.deepEqual(result.bag,s.bag)
 delete s.bag.herb
 assert.throws(()=>save(pixel))
})
test('incomplete nested state cannot be loaded for editing',()=>{
 for(const patch of [{art:null},{art:{herb:'bad'}},{theme:5},{history:[{}]},{bag:[]},{lists:[...defaults().lists,{}]}]){
   assert.throws(()=>validateState({...defaults(),...patch}))
 }
})
test('editing a saved list invalidates outstanding draw confirmations',()=>{
 const s=defaults()
 const list={kind:'choice',cost:10,name:'Example',pool:[['book',1]]}
 const save=(state,name)=>applyCommand(state,{id:'listSave'+state.rev,rev:state.rev,kind:'list',index:4,list:{...list,name}},noDraw).state
 const first=save(s,'A'),second=save(first,'B')
 assert.throws(()=>applyCommand(second,{id:'staleDraw',rev:first.rev,kind:'draw',index:4,pick:'book'},noDraw))
 assert.deepEqual(second.bag,s.bag)
 assert.equal(second.coins,s.coins)
})
