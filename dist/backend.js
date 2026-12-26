// All game mutations go through applyCommand on the worker.
export const defaults = () => ({
  schema: 1, rev: 0, coins: 120, theme: 0, reduced: null, art: {}, history: [],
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
export function validateList(input) {
  check(input && typeof input.name==='string' && /^[^<>&"'\x00-\x1f]{1,20}$/u.test(input.name.trim()),'목록 이름은 특수 기호 없이 1~20자로 입력하세요.')
  check(['draw','mixed','choice'].includes(input.kind) && whole(input.cost,0,999))
  check(Array.isArray(input.pool)&&whole(input.pool.length,1,8),'후보를 1~8개 선택해 주세요.')
  const used=new Set()
  const pool=input.pool.map(row=>{
    check(Array.isArray(row)&&row.length===2)
    const [id,weight]=row
    check(ids.includes(id)&&!used.has(id)&&whole(weight,1,1000),'후보와 가중치(1~1000)를 확인하세요.')
    used.add(id)
    return [id,input.kind==='choice'?1:weight]
  })
  const list={name:input.name.trim(),kind:input.kind,cost:input.cost,pool}
  if(input.kind==='mixed'){check(ids.includes(input.bonus));list.bonus=input.bonus}
  return list
}
export function roll(pool,random){
  const total=pool.reduce((s,row)=>s+row[1],0)
  let value=Math.floor(random()*total)
  check(value>=0&&value<total)
  return pool.find(row=>(value-=row[1])<0)[0]
}
export function validateState(s){
  const dictionary=x=>x&&typeof x==='object'&&!Array.isArray(x)
  const counts=x=>dictionary(x)&&Object.entries(x).every(([k,v])=>ids.includes(k)&&whole(v,0,999999999))
  const validArt=dictionary(s?.art)&&Object.entries(s.art).every(([k,v])=>ids.includes(k)&&typeof v==='string'&&/^[0-9a-f]{8192}$/.test(v))
  check(s?.schema===1&&whole(s.rev,0,Number.MAX_SAFE_INTEGER)&&whole(s.coins,0,999999999)&&
    whole(s.theme,0,2)&&(s.reduced===null||typeof s.reduced==='boolean')&&validArt&&counts(s.bag)&&
    Array.isArray(s.lists)&&s.lists.length>=4&&s.lists.length<=16&&
    JSON.stringify(s.lists.slice(0,4))===JSON.stringify(defaults().lists)&&
    Array.isArray(s.history)&&s.history.length<=60&&s.history.every(h=>h&&typeof h.id==='string'&&
      counts(h.rewards)&&Object.keys(h.rewards).length>0&&counts(h.spent)&&typeof h.label==='string'&&
      whole(h.delta,-999,2)&&Number.isSafeInteger(h.at))&&
    Array.isArray(s.claimed)&&s.claimed.every(i=>i===3),
    '가방 데이터를 읽을 수 없어요. 원본을 보존합니다.')
  for(const list of s.lists.slice(4))validateList(list)
  return s
}
export function applyCommand(previous,cmd,random=Math.random) {
  validateState(previous)
  check(cmd && typeof cmd.id==='string' && /^[a-zA-Z0-9_-]{8,96}$/.test(cmd.id))
  const old=previous.history.find(h=>h.id===cmd.id)
  if(old||previous.last===cmd.id)return {state:previous,receipt:old||null,replay:true}
  check(previous.rev===cmd.rev,'가방이 변경되었어요. 최신 내용을 확인해 주세요.')
  const state=structuredClone(previous)
  let receipt=null
  const {kind,index}=cmd
  if(kind==='settings'){
    check(whole(cmd.theme,0,2)&&typeof cmd.reduced==='boolean')
    state.theme=cmd.theme;state.reduced=cmd.reduced
  }else if(kind==='art'){
    check(ids.includes(cmd.item)&&state.bag[cmd.item]>0)
    if(cmd.pixels===null)delete state.art[cmd.item]
    else{
      // An opaque RGB grid or transparent cells. Never persist arbitrary markup.
      check(typeof cmd.pixels==='string'&&/^[0-9a-f]{8192}$/.test(cmd.pixels))
      state.art[cmd.item]=cmd.pixels
    }
  }else if(kind==='list'){
    check(whole(index,4,Math.min(15,state.lists.length)),'사용자 목록은 최대 12개까지 저장할 수 있어요.')
    state.lists[index]=validateList(cmd.list)
  }else{
    let label,delta=0
    const rewards={},spent={}
    const give=(key,n=1)=>{check(ids.includes(key));rewards[key]=(rewards[key]||0)+n}
    if(kind==='gather'){
      check(whole(index,0,sites.length-1))
      const [key,name,n]=sites[index]
      label=name;give(key,n);delta=2
    }else if(kind==='craft'){
      check(whole(index,0,recipes.length-1))
      const [key,ingredients]=recipes[index]
      for(const [id,n] of Object.entries(ingredients)){
        check((state.bag[id]||0)>=n,'재료가 부족해요. 채집 후 다시 시도하세요.')
        spent[id]=n
      }
      label='제작';give(key)
    }else if(kind==='draw'){
      check(whole(index,0,state.lists.length-1))
      const list=state.lists[index]
      check(!list.once||!state.claimed.includes(index),'이미 받은 보상이에요.')
      check(state.coins>=list.cost,'코인이 부족해요. 채집하면 코인을 얻을 수 있어요.')
      label=list.name;delta=-list.cost
      if(list.bonus)give(list.bonus)
      if(list.kind==='choice'||list.kind==='gift'){
        check(list.pool.some(([key])=>key===cmd.pick));give(cmd.pick)
      }else give(roll(list.pool,random))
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


export function start(api,random=Math.random){
  const queues=new Map()
  async function handle(packet,user){
    const id=packet.chatId
    check(typeof user==='string'&&user&&typeof id==='string'&&/^[\w-]{1,128}$/.test(id),'대화를 먼저 열어 주세요.')
    const chat=await api.chats.get(id,user)
    check(chat?.id===id,'현재 대화를 확인할 수 없어요.')
    const store=api.userStorage
    const path='v1/'+Array.from(id,c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('')+'.json'
    const read=async()=>validateState(JSON.parse(await store.read(path,user)))
    const state=await store.exists(path,user)?await read():defaults()
    if(packet.type==='load')return {state}
    check(packet.type==='commit')
    const result=applyCommand(state,packet.command,random)
    if(!result.replay){
      const data=JSON.stringify(result.state)
      const stage=path+'.pending'
      try{
        await store.write(stage,data,user)
        check(await store.read(stage,user)===data)
        await store.move(stage,path,user)
      }catch{
        // An interrupted reply after rename must never cause another draw.
        if(await store.exists(path,user)&& (await read()).last===packet.command.id)return result
        throw Error('저장을 확인하지 못했어요. 기록을 다시 불러오세요.')
      }
    }
    return result
  }
  return api.onFrontendMessage(async(packet,user,session)=>{
    if(!packet||packet.channel!=='mongle-v1'||!user||!session)return
    const key=JSON.stringify([user,packet.chatId])
    const task=(queues.get(key)||Promise.resolve()).catch(()=>{}).then(()=>handle(packet,user))
    queues.set(key,task)
    let payload
    try{payload={ok:true,...await task}}
    catch(error){
      const message=String(error?.message||'')
      payload={ok:false,error:/^[가-힣]/.test(message)?message:'가방을 읽지 못했어요. 대화 권한과 저장소를 확인해 주세요.'}
    }finally{if(queues.get(key)===task)queues.delete(key)}
    api.sendToFrontend({...payload,channel:'mongle-v1',requestId:packet.requestId,chatId:packet.chatId},user,{frontendSessionId:session})
  })
}
if(typeof spindle!=='undefined')start(spindle)
