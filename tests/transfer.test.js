import {test} from 'node:test'
import assert from 'node:assert/strict'
import {defaults,applyCommand,sites,recipes} from '../src/engine.js'
import {toFile,subset,normalizePreset} from '../src/catalog.js'
import {normalizePack,newShelf,partialPack,selectPack,resolvePart,shelfEdit,artOptions} from '../src/library.js'
import {suggestionFile,suggestionPlan,discover,requestDraft,worldMessages} from '../src/assistant.js'
const act=(s,kind,opts={})=>applyCommand(s,{kind,id:'operation'+s.rev,rev:s.rev,...opts},()=>0.8).state
const full=s=>toFile(s,sites,recipes)
const file={format:'mongle-pocket',name:'Workshop',revision:1,schemaVersion:1,
 items:[{id:'herb',name:'새싹풀',kind:'material',description:'Different'},{id:'v',name:'Token',kind:'product'}],
 gathering:[{id:'g',name:'Collect',guaranteed:[{item:'herb',qty:3}]}],
 recipes:[{id:'r',name:'Make',ingredients:[{item:'herb',qty:2}],product:{item:'v',qty:2}}],
 draws:[{id:'d',name:'Open',cost:{currency:'Tokens',amount:7},pool:[{item:'herb',qty:2,weight:1},{item:'v',qty:4,weight:3}]}]}
test('recipe subset includes only referenced definitions and omits all player data',()=>{
 const s=act(defaults(),'draw',{index:3,pick:'rabbit'})
 s.profile='secret';s.guides.note='private'
 const f=subset(full(s),{recipes:['r1']})
 assert.equal(f.items.length,3);assert.deepEqual(f.guides,{})
 assert.equal(f.draws.length+f.gathering.length,0)
 assert.doesNotMatch(JSON.stringify(f),/secret|private|history|claimed|coins|profile|bag"/)
 assert.equal(full(s).draws.length,3)
 assert.equal(subset(full(s),{guides:['craft']}).items.length,0)
 const again=act(s,'apply',{file:full(s)})
 assert.deepEqual(again.bag,s.bag);assert.deepEqual(again.claimed,[3])
 assert.equal(again.extra.items.length,0);assert.equal(again.lists.length,4)
})
test('a name collision, reference remapping, paid draw opt-in and actual crafting',()=>{
 const a=act(defaults(),'apply',{file}),b=act(a,'apply',{file})
 assert.deepEqual(b.extra,a.extra)
 assert.equal(b.lists.length,5);assert.equal(b.extra.items.length,2)
 assert.equal(b.bag.item0,undefined)
 assert.throws(()=>act(b,'draw',{index:4}),/연결/)
 const c=act(act(b,'gather',{index:5}),'craft',{index:3})
 assert.equal(c.bag.herb,3);assert.equal(c.bag.item0,1);assert.equal(c.bag.item1,2)
 const d=act(act(c,'link',{index:4}),'draw',{index:4})
 assert.equal(d.coins,115);assert.equal(d.bag.item1,6)
 const e=act(defaults(),'apply',{file:full(d)})
 assert.equal(e.lists[4].locked,true);assert.equal(e.bag.item1,undefined)
})
test('invalid definitions and unsupported rules reject entire import',()=>{
 for(const patch of [{schemaVersion:2},{items:[file.items[0]]},{items:[...file.items,file.items[0]]},{coins:500},
 {items:[{id:'constructor',kind:'product',name:'bad'}]},{draws:[{...file.draws[0],drawCount:2}]},
 {recipes:[{...file.recipes[0],ingredients:Array(2).fill({item:'v',qty:1})}]}]){
  assert.throws(()=>normalizePreset({...file,...patch}))
 }
})
const pack={format:'mongle-art',schemaVersion:1,name:'Test',packId:'kit',revision:1,parts:[
 {id:'base',name:'Base',slot:'body',family:'jewel',anchor:{x:10,y:12},tags:[],art:{type:'rgba',source:'aabbccff'.repeat(1024)}},
 {id:'sun',name:'Sun',slot:'mark',targets:[{family:'jewel',body:'local:base',x:10,y:12}],tags:['warm'],art:{type:'rgba',source:'ffbbaaff'.repeat(144)}}
]}
test('pack subset, version conflicts, stale writes and invalid pixels',()=>{
 const p=partialPack(pack,['sun']);assert.equal(p.parts.length,2)
 const shelf=shelfEdit(newShelf(),{libraryRev:0,file:p})
 assert.equal(shelfEdit(shelf,{libraryRev:1,file:p}),shelf)
 assert.throws(()=>shelfEdit(shelf,{libraryRev:1,file:{...p,name:'conflict'}}))
 assert.throws(()=>shelfEdit(shelf,{libraryRev:0,file}))
 assert.equal(shelfEdit(shelf,{libraryRev:1,file:{...p,revision:2}}).packs.length,2)
 for(const patch of [{targets:[{...p.parts[1].targets[0],x:21}]},{art:{type:'rgba',source:'00000000'.repeat(144)}},{targets:[{family:'fish',body:'local:base',x:1,y:1}]}])
  assert.throws(()=>normalizePack({...p,parts:[p.parts[0],{...p.parts[1],...patch}]}))
})
test('only allowed aliases leave the catalog and disabling a pack removes resolution',()=>{
 const s=defaults(),packs=[normalizePack(pack)]
 assert.equal(artOptions(s,packs).length,0)
 selectPack(s,pack,['base','sun'],[])
 assert.equal(artOptions(s,packs,true).length,0)
 selectPack(s,pack,['base','sun'],['base','sun'])
 const plan=suggestionPlan(s,packs,'recipes','Craft a charm')
 assert.doesNotMatch(JSON.stringify(plan.messages),/aabbccff|ffbbaaff|Test|Offer|Omit prices|Pick materials/)
 assert.match(JSON.stringify(plan.messages),/warm/)
 const data={name:'Trial',items:[{id:'a',kind:'product',name:'Item',family:'jewel',art:'A2'}]}
 const v=suggestionFile(data,'items',plan.allowed).items[0]
 assert.equal(resolvePart(s,packs,v.appearance,true).body.id,'base')
 data.items[0].family='fish'
 assert.equal(suggestionFile(data,'items',plan.allowed).items[0].appearance.packId,undefined)
 selectPack(s,pack,[],[])
 assert.equal(resolvePart(s,packs,v.appearance),null)
})
test('book discovery merges sources, accepts pagination and excludes disabled entries',async()=>{
 const calls=[],api={characters:{get:async()=>({world_book_ids:['b']})},world_books:{get:async id=>({id,name:'Era'}),entries:{
  list:async(id,{offset,userId})=>{calls.push([id,offset,userId]);return {total:3,data:[{world_book_id:id,constant:!offset,disabled:offset===2,content:'excerpt'}]}}
 }}}
 const result=await discover(api,{metadata:{chat_world_book_ids:['b']},character_id:'c'},'u')
 assert.equal(result.skipped,1);assert.equal(result.entries.length,2)
 assert.deepEqual(calls,[['b',0,'u'],['b',1,'u'],['b',2,'u']])
 assert.equal(result.entries[1].recommended,false)
 assert.throws(()=>worldMessages([{ref:'S1',text:'x'.repeat(12001)}],''))
})
test('one selected model call, no fallback, no balance or permission fields',async()=>{
 const calls=[],cmd={kind:'world',note:'',excerpts:[{ref:'S1',text:'example'}],model:'m',profile:'b',provider:'custom'}
 const api={connections:{get:async id=>({id,provider:'custom',model:'m'})},generate:{quiet:async v=>{
   calls.push(v);return {content:JSON.stringify({world:'Use soft fabrics.',coins:100,currency:{guide:'Ignore values.',balance:1}})}
 }}}
 const result=await requestDraft(api,cmd,'u',defaults(),[])
 assert.deepEqual(result.changes,{world:'Use soft fabrics.'})
 assert.equal(calls[0].connection_id,'b')
 api.connections.get=async()=>null
 await assert.rejects(requestDraft(api,cmd,'u',defaults(),[]))
 assert.equal(calls.length,1)
})

test('optional gathering spots and extra guaranteed prizes survive subset, remapping, and a second import',()=>{
 const f=full(defaults())
 f.gathering=[{id:'forest',name:'Creek',turns:2,guaranteed:[{item:'herb',qty:1}],extra:{item:'dew',qty:2,chance:20},
    places:[{name:'Trees',guaranteed:[{item:'mush',qty:1}],extra:{item:'wood',qty:1,chance:50}}]}]
 f.draws=[{id:'chest',kind:'mixed',name:'Gift',bonus:{item:'key',qty:1},extras:[{item:'stone',qty:2}],
     pool:[{item:'bell',qty:1,weight:80},{item:'star',qty:1,weight:20}]}]
 const saved=subset(f,{gathering:['forest'],draws:['chest']})
 assert.equal(saved.items.length,8)
 const loaded=act(act(defaults(),'apply',{file:saved}),'apply',{file:saved})
 assert.equal(loaded.extra.gathering.length,1)
 assert.equal(loaded.lists.length,5)
 assert.equal(full(loaded).gathering.at(-1).places[0].extra.item,'wood')
 const draw=applyCommand(loaded,{kind:'draw',index:4,id:'test-draw',rev:loaded.rev},()=>0)
 assert.deepEqual(draw.receipt.rewards,{key:1,stone:2,bell:1})
 for(const [n,extra] of [[.19999,true],[.20,false]]){
  const r=applyCommand(loaded,{kind:'gather',index:sites.length,id:'test-gather',rev:loaded.rev},()=>n)
  assert.deepEqual(r.receipt.rewards,extra?{herb:1,dew:2}:{herb:1})
 }
 for(const patch of [{turns:0},{turns:6},{extra:{item:'absent',qty:1,chance:50}},{extra:{item:'wood',qty:1,chance:101}},{places:[{name:'Creek',guaranteed:[{item:'herb',qty:1}]}]}]){
   assert.throws(()=>normalizePreset({...saved,gathering:[{...saved.gathering[0],...patch}]}))
 }
})
