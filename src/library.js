import {kits} from './kits.js'
import {fields,title,short,identifier,numberIn,unique,requireValue,normalizePreset} from './catalog.js'

export const packKey=p=>p.packId+'@'+p.revision
export function normalizePack(p){
  fields(p,['format','schemaVersion','packId','revision','name','author','license','parts'])
  requireValue(p.format==='mongle-art'&&p.schemaVersion===1,'그래픽 팩 형식이나 버전을 확인하세요.')
  const out={format:p.format,schemaVersion:1,packId:identifier(p.packId),revision:numberIn(p.revision,99999),
    name:title(p.name),author:short(p.author??'',60,true),license:short(p.license??'',200,true)}
  requireValue(p.parts?.length,'그래픽 팩이 비어 있어요.')
  const parts=unique(p.parts,32)
  out.parts=parts.map(v=>{
    fields(v,['id','slot','name','tags','targets','art','family','anchor'])
    const {slot,id,art}=v
    requireValue(['mark','icon','body'].includes(slot),'부품 종류가 잘못됐어요.')
    const size=slot==='mark'?12:32
    fields(art,['type','source'])
    requireValue(art.type==='rgba'&&typeof art.source==='string'&&art.source.length===size*size*8&&/^[a-f0-9]+$/.test(art.source),'픽셀 크기나 형식 오류 · '+id)
    const pixels=art.source.match(/.{8}/g)
    requireValue(pixels.every(c=>c.endsWith('ff')||c==='00000000')&&pixels.some(c=>c.endsWith('ff')),'빈 그림 또는 반투명 픽셀 · '+id)
    requireValue(Array.isArray(v.tags)&&v.tags.length<=8,'태그는 최대 8개까지 허용해요.')
    const part={id,slot,name:title(v.name),tags:v.tags.map(t=>title(t,24)),art:{type:'rgba',source:art.source}}
    const point=t=>({x:numberIn(t.x,20,0),y:numberIn(t.y,20,0)})
    if(slot==='mark'){
      requireValue(Array.isArray(v.targets)&&v.targets.length&&v.targets.length<=48,'장식의 대상 몸체를 지정하세요.')
      const seen=new Set()
      part.targets=v.targets.map(t=>{
        fields(t,['family','body','x','y'])
        const family=kits.find(k=>k.id===t.family),key=t.family+'-'+t.body
        const body=parts.find(b=>b.slot==='body'&&'local:'+b.id===t.body&&b.family===t.family)
        requireValue(family&&(body||family.b.includes(t.body))&&!seen.has(key),'호환되지 않거나 중복된 몸체 · '+id)
        seen.add(key)
        return {family:t.family,body:t.body,...point(t.x===undefined&&t.y===undefined&&body?body.anchor:t)}
      })
    }else{
      requireValue(kits.some(k=>k.id===v.family),'부품의 품목을 확인하세요.')
      part.family=v.family
      if(slot==='body')part.anchor=point(v.anchor)
    }
    return part
  })
  return out
}
export function partialPack(pack,ids){
  const set=new Set(ids)
  for(const p of pack.parts)if(set.has(p.id))for(const t of p.targets??[])if(t.body.startsWith('local:'))set.add(t.body.slice(6))
  return normalizePack({...pack,parts:pack.parts.filter(p=>set.has(p.id))})
}
export function newShelf(){return {rev:0,presets:[],packs:[],installations:{}}}
export function shelfEdit(shelf,cmd){
  requireValue(shelf.rev===cmd.libraryRev,'보관함이 변경됐어요. 다시 열어 주세요.')
  const next=structuredClone(shelf)
  if(cmd.remove){
    requireValue(['presets','packs'].includes(cmd.remove))
    const all=next[cmd.remove]
    const target=all.splice(numberIn(cmd.index,all.length-1,0),1)[0]
    if(cmd.remove==='packs')delete next.installations[packKey(target)]
  }else{
    const graphic=cmd.file?.format==='mongle-art'
    const list=graphic?next.packs:next.presets
    const file=graphic?normalizePack(cmd.file):normalizePreset(cmd.file)
    const duplicate=list.find(v=>JSON.stringify(v)===JSON.stringify(file))
    if(duplicate)return shelf
    if(graphic)requireValue(!list.some(p=>packKey(p)===packKey(file)),'같은 팩 ID와 버전에 다른 내용이 있어요. 새 버전을 지정하세요.')
    requireValue(list.length<32,'보관함이 가득 찼어요.')
    list.push(file)
    if(graphic)next.installations[packKey(file)]=next.rev+1
  }
  next.rev++
  requireValue(JSON.stringify(next).length<=650000,'보관함 용량을 초과했어요. 다른 팩을 파일로 보관한 뒤 다시 시도하세요.')
  return next
}
export function usable(s,p,id,ai=false){
  const grant=s.packs[packKey(p)]
  return grant?.manual.includes(id)&&(!ai||grant.ai.includes(id))
}
export function selectPack(s,p,manual,ai,installation=0){
  const valid=a=>Array.isArray(a)&&a.length<=32&&a.every(id=>p.parts.some(v=>v.id===id))
  requireValue(valid(manual)&&valid(ai)&&ai.every(id=>manual.includes(id)),'직접 사용하는 부품만 AI 후보로 허용할 수 있어요.')
  for(const key of Object.keys(s.packs))if(key.startsWith(p.packId+'@'))delete s.packs[key]
  if(manual.length)s.packs[packKey(p)]={manual,ai,installation}
}
export function resolvePart(s,packs,look,ai=false){
  const p=packs.find(v=>packKey(v)===packKey(look))
  if(!p||!usable(s,p,look.partId,ai))return null
  const part=p.parts.find(v=>v.id===look.partId),base=look.fallback
  if(!part||!base)return null
  if(part.slot!=='mark')return part.family===base.family&&!look.bodyId?{part}:null
  const body=look.bodyId&&p.parts.find(v=>v.slot==='body'&&v.id===look.bodyId&&usable(s,p,v.id,ai))
  if(look.bodyId&&!body)return null
  const target=part.targets.find(t=>t.family===base.family&&t.body===(body?'local:'+body.id:base.body))
  return target?{part,body,target}:null
}
// Prefer related parts before limiting the prompt. Keep aliases tied to this request.
export function artHints(state,packs,topic){
  const text=topic.toLowerCase()
  const rank=o=>o.part.tags.reduce((n,t)=>n+Number(text.includes(t.toLowerCase())),0)
  const options=artOptions(state,packs,true)
  if(options.length>12)options.sort((a,b)=>rank(b)-rank(a))
  const allowed=options.slice(0,12)
  const candidates=allowed.length?allowed.map(({part,look},i)=>({
    alias:'A'+(i+1),family:look.fallback.family,
    tags:[...new Set(part.tags)].sort((a,b)=>Number(text.includes(b.toLowerCase()))-Number(text.includes(a.toLowerCase()))).slice(0,4)
  })):undefined
  return {allowed,candidates}
}
export function artOptions(s,packs,ai=false){
  const options=[]
  for(const pack of packs)for(const part of pack.parts){
    if(!usable(s,pack,part.id,ai))continue
    for(const t of part.targets??[{family:part.family}]){
      const k=kits.find(k=>k.id===t.family)
      const bodyId=t.body?.startsWith('local:')?t.body.slice(6):null
      const fallback={family:k.id,body:bodyId?k.b[0]:t.body||k.b[0],color:'pink',mark:k.m[0]}
      const look={packId:pack.packId,revision:pack.revision,partId:part.id,fallback,...(bodyId?{bodyId}:{})}
      if(resolvePart(s,packs,look,ai))options.push({look,part,pack})
    }
  }
  return options
}
