import {newSettings,mergeFile,guidesOf,lookOf,definitions,toFile,short} from './catalog.js'
import {packKey,selectPack} from './library.js'
// All game mutations go through applyCommand on the worker.
export const defaults = () => ({
  ...newSettings(), schema: 2, rev: 0, coins: 120, theme: 0, reduced: null, art: {}, history: [],
  bag: {p010: 1, herb: 3, dew: 2, mush: 1, stone: 1, flower: 2, berry: 2, wood: 2, shell: 1},
  lists: [
    {name:'작은 행운',kind:'draw',cost:10,pool:[['star',40],['bell',40],['key',15],['rabbit',5]]},
    {name:'선물 바구니',kind:'choice',cost:15,pool:[['book',1],['fish',1],['shell',1]]},
    {name:'탐험 보상',kind:'mixed',cost:20,bonus:'stone',pool:[['wood',60],['book',30],['key',10]]},
    {name:'첫걸음 선물',kind:'gift',cost:0,bonus:'bell',pool:[['rabbit',1],['star',1]],once:true}
  ],
  claimed:[], last:null
})
export const sites = [
  ['herb','풀잎 사이',2],['dew','이슬 웅덩이',2],['flower','꽃이 핀 언덕',1],
  ['berry','열매 덤불',2],['stone','반짝이는 바위',1]
]
export const recipes = [
  ['p010',{dew:1,stone:1}],['p121',{herb:2,flower:1}],['p202',{berry:2,dew:1}]
]
export const ids = ['herb','dew','flower','berry','stone','mush','wood','shell','rabbit','book','key','star','fish','bell','p010','p121','p202']
export function check(ok, message='선택한 항목을 확인해 주세요.') {
  if(!ok) throw new Error(message)
}
const whole=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
export function validateList(input,allowed=ids) {
  check(input && typeof input.name==='string' && /^[^<>&"'\x00-\x1f]{1,20}$/u.test(input.name.trim()),'목록 이름은 특수 기호 없이 1~20자로 입력하세요.')
  check(['draw','mixed','choice'].includes(input.kind) && whole(input.cost,0,999))
  check(Array.isArray(input.pool)&&whole(input.pool.length,1,8),'후보를 1~8개 선택해 주세요.')
  const used=new Set()
  const pool=input.pool.map(row=>{
    check(Array.isArray(row)&&row.length===2)
    const [id,weight]=row
    check(allowed.includes(id)&&!used.has(id)&&whole(weight,1,1000),'후보와 가중치(1~1000)를 확인하세요.')
    used.add(id)
    return [id,input.kind==='choice'?1:weight]
  })
  const list={name:input.name.trim(),kind:input.kind,cost:input.cost,pool}
  if(input.turns!==undefined){
    check(whole(input.turns,1,5),'장면당 1~5회를 선택하세요.')
    list.turns=input.turns
  }
  if(input.kind==='mixed'){
    check(allowed.includes(input.bonus));list.bonus=input.bonus
    if(input.extras){
      const fixed=new Set([list.bonus])
      check(Array.isArray(input.extras)&&input.extras.length<=7)
      list.extras=input.extras.map(({item,qty})=>{
        check(allowed.includes(item)&&!fixed.has(item)&&whole(qty,1,999),'확정 품목과 수량을 확인하세요.')
        fixed.add(item);return {item,qty}
      })
    }
  }
  return list
}
export function roll(pool,random){
  const total=pool.reduce((s,row)=>s+row[1],0)
  let value=Math.floor(random()*total)
  check(value>=0&&value<total)
  return pool.find(row=>(value-=row[1])<0)[0]
}
export function validateState(s){
  const allowed=[...ids,...(s?.extra?.items??[]).map(v=>v.id)]
  const dictionary=x=>x&&typeof x==='object'&&!Array.isArray(x)
  const counts=x=>dictionary(x)&&Object.entries(x).every(([k,v])=>allowed.includes(k)&&whole(v,0,999999999))
  const validArt=dictionary(s?.art)&&Object.entries(s.art).every(([k,v])=>allowed.includes(k)&&typeof v==='string'&&/^[0-9a-f]{8192}$/.test(v))
  check(s?.schema===2&&whole(s.rev,0,Number.MAX_SAFE_INTEGER)&&whole(s.coins,0,999999999)&&
    whole(s.theme,0,2)&&(s.reduced===null||typeof s.reduced==='boolean')&&validArt&&counts(s.bag)&&
    Array.isArray(s.lists)&&s.lists.length>=4&&s.lists.length<=48&&
    JSON.stringify(s.lists.slice(0,4))===JSON.stringify(defaults().lists)&&
    Array.isArray(s.history)&&s.history.length<=60&&s.history.every(h=>h&&typeof h.id==='string'&&
      counts(h.rewards)&&Object.keys(h.rewards).length>0&&counts(h.spent)&&typeof h.label==='string'&&
      whole(h.delta,-999,2)&&Number.isSafeInteger(h.at))&&
    Array.isArray(s.claimed)&&s.claimed.every(i=>i===3),
    '가방 데이터를 읽을 수 없어요. 원본을 보존합니다.')
  for(const list of s.lists.slice(4))validateList(list,allowed)
  check(s.guides&&s.extra&&s.packs&&s.looks&&s.origins)
  guidesOf(s.guides)
  toFile(s,sites,recipes)
  for(const [id,a] of Object.entries(s.looks)){check(allowed.includes(id));lookOf(a)}
  return s
}
export function applyCommand(previous,cmd,random=Math.random,shelf=null) {
  validateState(previous)
  check(cmd && typeof cmd.id==='string' && /^[a-zA-Z0-9_-]{8,96}$/.test(cmd.id))
  const old=previous.history.find(h=>h.id===cmd.id)
  if(old||previous.last===cmd.id)return {state:previous,receipt:old||null,replay:true}
  check(previous.rev===cmd.rev,'가방이 변경되었어요. 최신 내용을 확인해 주세요.')
  const state=structuredClone(previous)
  let receipt=null
  const {kind,index}=cmd
  const allowed=definitions(state).map(v=>v.id)
  if(kind==='guides'){
    const changes=guidesOf(cmd.changes)
    for(const [k,v] of Object.entries(changes)){
      if(JSON.stringify(v)!==JSON.stringify(state.guides[k])||cmd.origins?.[k]==='기본값'){
        state.origins[k]=['세계서','기본값'].includes(cmd.origins?.[k])?cmd.origins[k]:'직접 작성'
      }
      state.guides[k]=v
    }
    state.profile=short(cmd.profile??state.profile,120,true)
  }else if(kind==='apply'){
    const start=state.extra.items.length
    mergeFile(state,cmd.file,sites,recipes)
    for(const item of state.extra.items.slice(start)){
      // Freeze only new external appearances. Existing inventory must keep its picture.
      if(!item.appearance?.packId)continue
      const pixels=cmd.pictures?.[item.id]
      if(pixels){
        check(cmd.libraryRev===shelf?.rev,'그래픽 팩이 바뀌었어요. 다시 열어 주세요.')
        check(typeof pixels==='string'&&/^[0-9a-f]{8192}$/.test(pixels))
        state.art[item.id]=pixels
      }
    }
  }else if(kind==='pack'){
    check(shelf&&shelf.rev===cmd.libraryRev&&shelf.packs[cmd.index],'그래픽 팩 목록을 다시 확인하세요.')
    const p=shelf.packs[cmd.index]
    selectPack(state,p,cmd.manual,cmd.ai,shelf.installations[packKey(p)])
  }else if(kind==='link'){
    check(whole(index,4,state.lists.length-1)&&state.lists[index].locked)
    state.lists[index].locked=false
  }else if(kind==='settings'){
    check(whole(cmd.theme,0,2)&&typeof cmd.reduced==='boolean')
    state.theme=cmd.theme;state.reduced=cmd.reduced
  }else if(kind==='art'){
    check(allowed.includes(cmd.item)&&(state.bag[cmd.item]>0||cmd.look))
    if(cmd.look?.packId)check(shelf?.rev===cmd.libraryRev,'그래픽 팩이 바뀌었어요. 다시 열어 주세요.')
    if(cmd.look)state.looks[cmd.item]=lookOf(cmd.look);else delete state.looks[cmd.item]
    if(cmd.pixels===null)delete state.art[cmd.item]
    else{
      // An opaque RGB grid or transparent cells. Never persist arbitrary markup.
      check(typeof cmd.pixels==='string'&&/^[0-9a-f]{8192}$/.test(cmd.pixels))
      state.art[cmd.item]=cmd.pixels
    }
  }else if(kind==='list'){
    check(whole(index,4,Math.min(47,state.lists.length)),'사용자 목록은 최대 44개까지 저장할 수 있어요.')
    check(!state.lists[index]?.imported,'불러온 목록은 복사해 편집하세요.')
    state.lists[index]=validateList(cmd.list,allowed)
  }else{
    let label,delta=0
    const rewards={},spent={}
    const give=(key,n=1)=>{check(allowed.includes(key));rewards[key]=(rewards[key]||0)+n}
    if(kind==='gather'){
      check(whole(index,0,sites.length+state.extra.gathering.length-1))
      if(index>=sites.length){
        const row=state.extra.gathering[index-sites.length]
        const places=[row,...row.places??[]],slot=cmd.place??0
        check(whole(slot,0,places.length-1),'채집 장소를 다시 선택하세요.')
        const node=places[slot]
        label=node.name
        for(const v of node.guaranteed)give(v.item,v.qty)
        const extra=node.extra
        if(extra&&(extra.chance===100||roll([[true,extra.chance],[false,100-extra.chance]],random)))give(extra.item,extra.qty)
        delta=2
      }else{
        const [key,name,n]=sites[index]
        label=name;give(key,n);delta=2
      }
    }else if(kind==='craft'){
      check(whole(index,0,recipes.length+state.extra.recipes.length-1))
      const extra=state.extra.recipes[index-recipes.length]
      const [key,ingredients]=extra?[extra.product.item,Object.fromEntries(extra.ingredients.map(v=>[v.item,v.qty]))]:recipes[index]
      for(const [id,n] of Object.entries(ingredients)){
        check((state.bag[id]||0)>=n,'재료가 부족해요. 채집 후 다시 시도하세요.')
        spent[id]=n
      }
      label=extra?.name||'제작';give(key,extra?.product.qty)
    }else if(kind==='draw'){
      check(whole(index,0,state.lists.length-1))
      const list=state.lists[index]
      check(!list.once||!state.claimed.includes(index),'이미 받은 보상이에요.')
      check(!list.locked,'가방 코인 연결을 먼저 확인하세요.')
      check(state.coins>=list.cost,'코인이 부족해요. 채집하면 코인을 얻을 수 있어요.')
      label=list.name;delta=list.cost?-list.cost:0
      if(list.bonus)give(list.bonus,list.bonusQty)
      for(const v of list.extras??[])give(v.item,v.qty)
      if(list.kind==='choice'||list.kind==='gift'){
        check(list.pool.some(([key])=>key===cmd.pick));give(cmd.pick,list.quantities?.[cmd.pick])
      }else {const k=roll(list.pool,random);give(k,list.quantities?.[k])}
      if(list.once)state.claimed.push(index)
    }else throw Error('지원하지 않는 요청이에요.')
    for(const [k,n] of Object.entries(spent))state.bag[k]-=n
    for(const [k,n] of Object.entries(rewards))state.bag[k]=(state.bag[k]||0)+n
    state.coins+=delta
    receipt={id:cmd.id,kind,label,rewards,spent,delta,at:Date.now()}
    state.history.unshift(receipt)
    state.history.length=Math.min(state.history.length,60)
  }
  state.rev++;state.last=cmd.id
  return {state:validateState(state),receipt}
}
