import {kits,hues} from './kits.js'
import {stock} from './items.js'

export const guideDefaults={
  world:'Match the era and place. Use ordinary materials when unsure.',
  currency:{guide:'Use documented currencies only. Omit prices if units are unclear.',name:'',unit:'',reference:''},
  items:'Give each item a short name and one distinctive visual detail.',
  drawReward:'Match local themes. Show rarity through patterns, craftsmanship or lore.',
  gather:'Pick materials available here in this season.',
  craft:'Favor recipes using available materials and tools.',
  note:''
}
export const guideNames={world:'공통 세계관',currency:'재화',items:'아이템',drawReward:'뽑기·보상',gather:'채집',craft:'제작',note:'세계관 한 줄'}
export const groupNames={items:'아이템',draws:'뽑기',gathering:'채집',recipes:'제작법'}
export const groups=Object.keys(groupNames)
export function requireValue(ok,msg='입력한 값을 확인하세요.'){if(!ok)throw Error(msg)}
export function fields(v,keys){
  requireValue(v&&typeof v==='object'&&!Array.isArray(v),'객체 형식이 필요해요.')
  for(const k of Object.keys(v))requireValue(keys.includes(k),'허용되지 않은 필드입니다 · '+k.slice(0,40))
  return v
}
export function short(v,n=40,blank=false){
  requireValue(typeof v==='string'&&v.length<=n&&(blank||v.trim())&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v),'텍스트 길이를 확인하세요 · 최대 '+n+'자')
  return v
}
export function title(v,n=40){
  requireValue(!/[<>&"'\r\n]/.test(short(v,n)),'이름에서 특수 기호를 빼 주세요.')
  return v.trim()
}
export function numberIn(v,max=999,min=1){
  requireValue(Number.isSafeInteger(v)&&v>=min&&v<=max,'정수 범위 오류 · '+min+'~'+max)
  return v
}
export function identifier(v){
  requireValue(typeof v==='string'&&/^[a-zA-Z0-9][\w-]{0,47}$/.test(v)&&!(v in Object.prototype),'ID는 영문·숫자·밑줄·붙임표만 쓸 수 있어요.')
  return v
}
export function unique(rows,max=64,prop='id'){
  requireValue(Array.isArray(rows)&&rows.length<=max,'목록은 최대 '+max+'개까지 허용해요.')
  const names=rows.map(r=>identifier(r?.[prop]))
  requireValue(new Set(names).size===names.length,'중복된 ID 또는 재료가 있어요.')
  return rows
}
export function guidesOf(value){
  fields(value,Object.keys(guideNames))
  const out={}
  for(const key of Object.keys(guideNames)){
    if(!Object.hasOwn(value,key))continue
    const v=value[key]
    if(key==='currency'){
      fields(v,['guide','name','unit','reference','exchange'])
      requireValue(v.exchange==null,'환율은 적용할 수 없어요.')
      out.currency={guide:short(v.guide,600),name:short(v.name??'',40,true),unit:short(v.unit??'',24,true),reference:short(v.reference??'',180,true)}
    }else out[key]=short(v,key==='note'?240:600,key==='note')
  }
  return out
}
export function baseLook(a){
  fields(a,['family','body','mark','color'])
  const k=kits.find(k=>k.id===a.family)
  requireValue(k&&k.b.includes(a.body)&&k.m.includes(a.mark)&&hues.includes(a.color),'내장 외형 ID를 확인하세요.')
  return {family:k.id,body:a.body,color:a.color,mark:a.mark}
}
export function lookOf(a){
  if(!a.packId)return baseLook(a)
  fields(a,['packId','revision','partId','fallback','bodyId'])
  return {packId:identifier(a.packId),revision:numberIn(a.revision,99999),partId:identifier(a.partId),fallback:baseLook(a.fallback),
    ...(a.bodyId?{bodyId:identifier(a.bodyId)}:{})}
}
export function itemOf(v){
  fields(v,['id','name','description','kind','stackable','appearance','icon'])
  requireValue(['material','charm','product','collectible'].includes(v.kind),'아이템 분류를 확인하세요.')
  requireValue(v.stackable===undefined||typeof v.stackable==='boolean','중첩 설정 오류')
  if(v.icon!==undefined)requireValue(Object.hasOwn(stock,v.icon),'내장 아이콘을 찾지 못했어요.')
  return {id:identifier(v.id),name:title(v.name),kind:v.kind,description:short(v.description??'',280,true),stackable:v.stackable??true,
    ...(v.icon?{icon:v.icon}:{}),...(v.appearance?{appearance:lookOf(v.appearance)}:{})}
}
export function normalizePreset(raw){
  fields(raw,['format','schemaVersion','name','revision','guides',...groups])
  requireValue(raw.format==='mongle-pocket'&&raw.schemaVersion===1,'몽글포켓 프리셋 형식과 버전을 확인하세요.')
  const file={format:raw.format,schemaVersion:1,revision:numberIn(raw.revision,99999),name:title(raw.name),guides:guidesOf(raw.guides??{})}
  file.items=unique(raw.items??[],120).map(itemOf)
  const keys=new Set(file.items.map(v=>v.id))
  const ref=(r,weight=false)=>{
    fields(r,weight?['item','qty','weight']:['item','qty'])
    requireValue(keys.has(identifier(r.item)),'연결할 아이템이 없어요 · '+r.item)
    return {item:r.item,qty:numberIn(r.qty),...(weight?{weight:numberIn(r.weight,1000)}:{})}
  }
  function rows(data,weighted=false){
    requireValue(data?.length,'빈 재료나 보상 목록이 있어요.')
    return unique(data,8,'item').map(v=>ref(v,weighted))
  }
  file.draws=unique(raw.draws??[],48).map(v=>{
    fields(v,['id','name','kind','drawCount','withReplacement','cost','pool','bonus','extras','turns'])
    const kind=v.kind??'draw'
    requireValue(['draw','mixed','choice'].includes(kind)&&(v.drawCount??1)===1&&(v.withReplacement??true)===true,'지원하지 않는 뽑기 규칙이에요.')
    requireValue((kind==='mixed')===!!v.bonus,'확정 보상을 확인하세요.')
    requireValue(v.extras===undefined||(v.bonus&&Array.isArray(v.extras)&&v.extras.length>0),'혼합 목록의 확정 보상을 확인하세요.')
    const pool=rows(v.pool,true)
    if(kind==='choice')requireValue(pool.every(r=>r.weight===1),'직접 선택의 가중치는 1이어야 해요.')
    let cost=null
    if(v.cost!=null){
      fields(v.cost,['currency','amount'])
      cost={currency:title(v.cost.currency,32),amount:numberIn(v.cost.amount)}
    }
    const result={id:identifier(v.id),name:title(v.name,20),kind,drawCount:1,withReplacement:true,cost,pool}
    if(v.bonus)result.bonus=ref(v.bonus)
    if(v.extras)result.extras=rows([v.bonus,...v.extras]).slice(1)
    if(v.turns!==undefined)result.turns=numberIn(v.turns,5)
    return result
  })
  file.gathering=unique(raw.gathering??[]).map(v=>{
    fields(v,['id','name','guaranteed','extra','places','turns'])
    const place=p=>{
      const result={name:title(p.name),guaranteed:rows(p.guaranteed)}
      if(p.extra){
        const {chance,...item}=p.extra
        result.extra={...ref(item),chance:numberIn(chance,100)}
      }
      return result
    }
    const row={id:identifier(v.id),...place(v)}
    if(v.turns!==undefined)row.turns=numberIn(v.turns,5)
    if(v.places!==undefined){
      requireValue(Array.isArray(v.places)&&v.places.length<=4,'추가 장소는 최대 4곳이에요.')
      row.places=v.places.map(p=>{fields(p,['name','guaranteed','extra']);return place(p)})
      requireValue(new Set([row.name,...row.places.map(p=>p.name)]).size===row.places.length+1,'장소 이름을 구분해 주세요.')
    }
    return row
  })
  file.recipes=unique(raw.recipes??[]).map(v=>{
    fields(v,['id','name','ingredients','product'])
    return {id:identifier(v.id),name:title(v.name),ingredients:rows(v.ingredients),product:ref(v.product)}
  })
  requireValue(Object.keys(file.guides).length||file.items.length,'선택한 지침이나 아이템이 없어요.')
  return file
}
export function references(g,v){
  if(g==='draws')return v.pool.concat(v.bonus??[],v.extras??[])
  if(g==='gathering')return [v,...v.places??[]].flatMap(p=>p.guaranteed.concat(p.extra??[]))
  if(g==='recipes')return [...v.ingredients,v.product]
  return []
}
export function subset(source,picks){
  const f={...source,guides:{}}
  for(const k of picks.guides??[])if(Object.hasOwn(source.guides,k))f.guides[k]=source.guides[k]
  const needed=new Set(picks.items??[])
  for(const g of groups.slice(1)){
    f[g]=source[g].filter(v=>picks[g]?.includes(v.id))
    for(const v of f[g])for(const ref of references(g,v))needed.add(ref.item)
  }
  f.items=source.items.filter(v=>needed.has(v.id))
  return normalizePreset(f)
}
export function definitions(s){
  const built=Object.entries(stock).map(([id,[name,type,description]])=>({
    id,name,kind:({'재료':'material','제작품':'product','수집품':'collectible'})[type],description,stackable:true,icon:id
  }))
  return [...built,...s.extra.items].map(v=>s.looks[v.id]?{...v,appearance:s.looks[v.id]}:v)
}
export function toFile(s,sites,recipes){
  const draws=s.lists.flatMap((v,i)=>v.once?[]:[{
    id:'d'+i,name:v.name,kind:v.kind,cost:v.cost?{currency:v.currency||'코인',amount:v.cost}:null,
    pool:v.pool.map(([item,weight])=>({item,weight,qty:v.quantities?.[item]??1})),
    ...(v.bonus?{bonus:{item:v.bonus,qty:v.bonusQty??1}}:{}),...(v.extras?{extras:v.extras}:{}),...(v.turns?{turns:v.turns}:{})
  }])
  return normalizePreset({format:'mongle-pocket',schemaVersion:1,revision:1,name:'나의 주머니',guides:s.guides,items:definitions(s),draws,
    gathering:[...sites.map(([item,name,qty],i)=>({id:'g'+i,name,guaranteed:[{item,qty}]})),...s.extra.gathering],
    recipes:[...recipes.map(([item,needs],i)=>({id:'r'+i,name:stock[item][0],ingredients:Object.entries(needs).map(([item,qty])=>({item,qty})),product:{item,qty:1}})),...s.extra.recipes]})
}
export function newSettings(){
  return {guides:structuredClone(guideDefaults),origins:{},extra:{items:[],gathering:[],recipes:[]},looks:{},packs:{},profile:''}
}
const same=(a,b)=>JSON.stringify({...a,id:0})===JSON.stringify({...b,id:0})
export function mergeFile(s,input,sites,recipes,target={}){
  const f=normalizePreset(input),local=toFile(s,sites,recipes),map=new Map(),stats={added:0,reused:0,collisions:[],locked:0}
  for(const v of f.items){
    const old=local.items.find(a=>same(a,v))
    if(old){map.set(v.id,old.id);stats.reused++;continue}
    if(local.items.some(a=>a.name===v.name))stats.collisions.push(v.name)
    const id='item'+s.extra.items.length
    map.set(v.id,id)
    const next={...v,id}
    s.extra.items.push(next);local.items.push(next);stats.added++
  }
  target.map=map
  const remap=a=>({...a,item:map.get(a.item)})
  for(const g of groups.slice(1))for(const v of f[g]){
    const next=structuredClone(v)
    if(g==='draws'){next.pool=v.pool.map(remap);if(v.bonus)next.bonus=remap(v.bonus);if(v.extras)next.extras=v.extras.map(remap)}
    if(g==='recipes'){next.ingredients=v.ingredients.map(remap);next.product=remap(v.product)}
    if(g==='gathering')for(const p of [next,...next.places??[]]){
      p.guaranteed=p.guaranteed.map(remap)
      if(p.extra)p.extra=remap(p.extra)
    }
    const existing=local[g].findIndex(a=>same(a,next))
    if(existing>=0){
      target.index=g==='draws'?Number(local[g][existing].id.slice(1)):existing
      stats.reused++;continue
    }
    target.index=g==='draws'?s.lists.length:local[g].length
    if(local[g].some(a=>a.name===next.name))stats.collisions.push(next.name)
    next.id='u'+local[g].length
    local[g].push(next);stats.added++
    if(g==='draws'){
      const {name,kind,cost,pool,bonus}=next
      if(cost)stats.locked++
      s.lists.push({name,kind,cost:cost?.amount??0,pool:pool.map(r=>[r.item,r.weight]),
        quantities:Object.fromEntries(pool.map(r=>[r.item,r.qty])),imported:true,
        ...(next.turns?{turns:next.turns}:{}),...(bonus?{bonus:bonus.item,bonusQty:bonus.qty,...(next.extras?{extras:next.extras}:{})}:{}),...(cost?{locked:true,currency:cost.currency}:{})})
    }else s.extra[g].push(next)
  }
  for(const [k,v] of Object.entries(f.guides)){s.guides[k]=v;s.origins[k]='프리셋'}
  requireValue(s.lists.length<=48,'저장할 뽑기 목록이 너무 많아요.')
  toFile(s,sites,recipes)
  return stats
}
