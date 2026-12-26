const sites = [
  ['herb','풀잎 사이',2],['dew','이슬 웅덩이',2],['flower','꽃이 핀 언덕',1],
  ['berry','열매 덤불',2],['stone','반짝이는 바위',1]
]
const recipes = [
  ['p010',{dew:1,stone:1}],['p121',{herb:2,flower:1}],['p202',{berry:2,dew:1}]
]
const ids = ['herb','dew','flower','berry','stone','mush','wood','shell','rabbit','book','key','star','fish','bell','p010','p121','p202']
function check(ok, message='선택한 항목을 확인해 주세요.') {
  if(!ok) throw new Error(message)
}
const whole=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
function validateList(input) {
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

const items={
 p010:['별빛 물약','제작품','작은 별이 둥둥 떠다녀요.\n흔들면 은은한 보랏빛이 번져요.'],
 herb:['새싹풀','재료','갓 돋아난 부드러운 잎이에요.'],dew:['맑은 이슬','재료','아침 햇살을 머금은 물방울이에요.'],mush:['솜송이','재료','폭신한 갓 아래에 작은 얼굴이 숨어 있어요.'],stone:['보랏빛 결정','재료','빛에 비추면 안쪽에 작은 무늬가 보여요.'],
 flower:['분홍 꽃송이','재료','포근한 봄 향기가 나요.'],berry:['방울열매','재료','볼이 발갛게 물들 만큼 달콤해요.'],wood:['잔가지','재료','연둣빛 새순이 돋아난 가지예요.'],shell:['진주 조개','수집품','열면 아주 작은 파도 소리가 들려요.'],rabbit:['토끼 인형','수집품','긴 귀 끝이 분홍빛인 작은 친구예요.'],
 key:['별의 열쇠','수집품','어떤 보물함에 딱 맞을까요?'],star:['졸린 별','수집품','옆에 두면 좋은 꿈을 꾼대요.'],bell:['노을 방울','수집품','맑고 부드러운 소리가 나요.'],book:['작은 일기장','수집품','기억하고 싶은 순간을 모아 둬요.'],fish:['솜사탕 피쉬','수집품','솜사탕처럼 가벼운 물고기 인형이에요.'],
 p121:['꽃잎 물약','제작품','풀잎과 꽃잎으로 만든 청량한 물약이에요.'],p202:['딸기 달물약','제작품','꼬마 달이 담긴 달콤한 물약이에요.']};

const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 6V4a3 3 0 0 1 6 0v2M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10H4zM4 12h16m-9-1v4h2v-4"/></svg>'
const styles="\n*{box-sizing:border-box}\n:host{--ink:#48334e;--bg:#fff5db;--edge:#d99d7c;--soft:#f7dfbe;--brand:#9165c3;--deep:#654292;--tint:#eee1fc;--muted:#84615d;--line:#e0b995;--shadow:#b87659}\n.screen{margin:0;display:grid;place-items:center;min-height:100%;background:#3c2b62;color:var(--ink);font-family:\"Noto Sans KR\",\"Malgun Gothic\",sans-serif;font-size:14px;font-weight:600;letter-spacing:-.4px}\n.screen[data-t=\"1\"]{--bg:#fff3ea;--brand:#d85883;--deep:#a73866;--tint:#ffdee4;--soft:#ffe0ce;--line:#efb59d;--edge:#ea9879}\n.screen[data-t=\"2\"]{--bg:#fff3d8;--brand:#348276;--deep:#216155;--tint:#d6efe0;--soft:#f3d9af;--edge:#cc8c63;--line:#d9af84}\ncanvas,img{image-rendering:pixelated;vertical-align:middle;max-width:100%;user-select:none}\n#land{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}\n#sky{inset:0;position:absolute;z-index:-1;pointer-events:none;background:radial-gradient(ellipse at 50% 57%,#30214a66,transparent 72%)}\nbutton,select{font:inherit;color:inherit;cursor:pointer;letter-spacing:inherit;touch-action:manipulation}\nbutton{border:none;background:none;padding:0;transition:transform .14s,filter .14s}\nbutton:not(:disabled):hover{filter:brightness(1.045);transform:translateY(-2px)}\nbutton:not(:disabled):active{transform:translateY(2px)}\nbutton:focus-visible,select:focus-visible{outline:3px solid #f5794d;outline-offset:2px}\nbutton:disabled{opacity:.6;cursor:default}\nmain{width:min(790px,95%);padding:24px 0}\n.panel{position:relative;background:var(--bg);border:4px solid var(--ink);border-radius:24px;box-shadow:inset 0 0 0 4px #fffbea,inset 0 -9px var(--edge),0 5px 0 #281a40,0 16px 0 #24134132,0 25px 70px #170e3a40;padding:18px 24px 27px}\nheader,.row,nav,.tools,footer,.stat,.btn,.group,.chip{display:flex;align-items:center}\nheader,footer,.row{justify-content:space-between;gap:8px}\nh1,h2,h3,p{margin:0;word-break:keep-all}\nh1{letter-spacing:-2px;font-size:27px;font-weight:950;line-height:1.12;text-shadow:0 2px #f4c0a2}\nh2{font-size:21px;letter-spacing:-1px;font-weight:900}\nh3{font-size:16px;font-weight:900}\nsmall,.muted{font-size:12px;color:var(--muted);font-weight:700}\n.sub{margin-top:4px;color:var(--deep);font:bold 10px monospace;letter-spacing:2.6px}\n.group,.tools,.stat,.chip{gap:7px}\n.stat{border-radius:24px;background:var(--soft);box-shadow:inset 0 2px 0 var(--line);padding:2px 13px 2px 5px;font:bold 16px monospace}\n.ico{width:34px;height:34px;border:2px solid var(--ink);border-radius:11px;background:#fffbed;box-shadow:0 2px var(--edge);font-size:19px;font-weight:bold}\nnav{margin:16px 0 18px;gap:8px}\nnav button{display:flex;align-items:center;justify-content:center;gap:7px;flex:1;height:51px;background:var(--soft);border:2px solid var(--line);box-shadow:0 3px var(--line),inset 0 3px #ffffff66;border-radius:13px;font-weight:850;font-size:16px}\nnav .on,.btn{background:var(--brand);color:#fff;border:2px solid var(--ink);box-shadow:inset 0 3px #ffffff54,inset 0 -4px #0002,0 3px var(--ink);text-shadow:0 1px 1px #33223866}\n.content{display:grid;grid-template-columns:1.32fr 1fr;gap:18px;min-height:357px}\n.left,.right{min-width:0}\n.left{display:flex;flex-direction:column;gap:12px}\n.right{display:flex;flex-direction:column;align-items:stretch;text-align:center;gap:9px;padding:13px 16px 17px;border:2px solid var(--line);background:#fffbed;border-radius:16px;box-shadow:inset 0 -4px #f2d9ba}\n.chips{display:flex;gap:4px;flex-wrap:wrap}\n.chip{font-size:13px;border-radius:10px;padding:6px 12px;color:#805a57}\n.chip.on,.badge{background:var(--tint);color:var(--deep);border-radius:9px;font-weight:800}\n.badge{display:inline-block;padding:4px 10px;font-size:12px}\n.grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px}\n.slot{position:relative;aspect-ratio:1;display:grid;place-items:center;background:var(--soft);border:2px solid var(--line);box-shadow:inset 0 4px #8c594512,0 2px #fff;border-radius:12px}\n.slot img{width:76%}\n.slot.empty:before{content:'✦';font-size:15px;color:var(--line)}\n.slot.on,.pick.on{border-color:var(--deep);background:var(--tint);box-shadow:0 0 0 2px var(--brand),inset 0 0 0 2px white}\n.qty{position:absolute;bottom:2px;right:5px;font:bold 13px monospace;color:var(--ink);text-shadow:1px 1px white,-1px -1px white,1px -1px white,-1px 1px white}\n.new{position:absolute;top:-6px;left:-4px;font:bold 10px monospace;color:white;background:#ce4e5d;border-radius:6px;padding:3px 5px;z-index:2}\n.stage{position:relative;display:grid;place-items:center;background:radial-gradient(ellipse,#fffaf2 0%,var(--tint) 72%);height:148px;border-radius:12px;overflow:hidden;isolation:isolate}\n.stage:before{content:'';position:absolute;inset:0;background:radial-gradient(#ffffffb0 1.5px,transparent 1.5px) 0 0/13px 13px;z-index:-2}\n.stage:after{content:'';position:absolute;width:35%;height:11%;background:#63337432;bottom:9%;border-radius:50%;z-index:-1}\n.stage img{animation:drift 3.6s infinite ease-in-out}\n.tw{position:absolute;color:#fff58d;text-shadow:0 2px #df8649,0 -1px #e5a54f;font-size:23px;animation:tw 2s ease-in-out infinite}\n.description{font-size:13px;line-height:1.66;color:#785959;min-height:44px;white-space:pre-line}\n.btn{justify-content:center;min-height:45px;border-radius:12px;font-weight:850;font-size:15px;gap:8px;padding:6px 10px;margin-top:auto;width:100%}\n.btn.gold{background:#ffbe51;color:var(--ink);text-shadow:none}\n.scene{position:relative;overflow:hidden;border:3px solid var(--ink);border-radius:16px;isolation:isolate;flex:1;min-height:245px;background:var(--deep)}\n.scene>canvas{position:absolute;width:100%;height:100%;object-fit:cover;z-index:-1}\n.object{position:absolute;bottom:8%;left:50%;transform:translateX(-50%);width:52%;filter:drop-shadow(0 7px #24123450)}\n.object img{width:100%}\n.node{position:absolute;border:2px solid var(--ink);background:#fffff1e8;box-shadow:0 3px var(--ink);padding:4px;border-radius:30px}\n.node.on{background:#ffe58d;outline:3px solid white;animation:drift 2s infinite}\n.pick{border-radius:11px;border:2px solid var(--line);background:var(--bg);display:flex;align-items:center;text-align:left;padding:5px 9px;gap:9px;width:100%;font-size:13px}\n.pick span{flex:1}\n.pick b{font:bold 13px monospace;color:var(--deep)}\n.list{display:flex;flex-direction:column;gap:8px}\n.caption{font-size:13px;line-height:1.5;color:var(--muted);text-align:center}\nfooter{margin:16px 0 0;background:#2c2048e6;color:#fff5e5;border:2px solid #ffefd656;box-shadow:0 3px #2014366e;border-radius:17px;padding:7px 9px 7px 15px}\nfooter button{font-size:13px;padding:7px 14px;border-radius:10px;color:#f4e3fa}\nfooter .on{background:#ffda8c;color:var(--ink);box-shadow:inset 0 -3px #e9a362;font-weight:850}\nfooter small{color:#eee3fb}\n.layer{position:absolute;inset:0;background:#211435a8;display:grid;place-items:center;z-index:6;padding:16px;overflow-y:auto}\n.layer:empty{display:none}\n.dialog{width:min(360px,100%);text-align:center;display:flex;flex-direction:column;gap:13px;animation:pop .38s both}\n.close{position:absolute;right:15px;top:12px;font-size:25px;z-index:5}\n.fx{position:absolute;pointer-events:none;left:50%;top:41%;animation:burst .85s ease-out forwards;color:gold;font-size:23px;text-shadow:0 2px #e48549}\n.popword{font-size:26px;font-weight:950;color:var(--deep);transform:rotate(-5deg)}\n.result .stage{height:185px;background:repeating-conic-gradient(from 20deg,#fff5cd 0 12deg,#ffe6ba 12deg 24deg)}\n.result .stage img{animation:pop .44s both}\n.mini{font-size:13px;color:var(--deep);font-weight:800;padding:6px}\n.swatch{width:30px;height:30px;border-radius:50%;border:2px solid var(--ink)}\n.swatch.on{outline:2px solid var(--ink);outline-offset:3px}\n.edit{display:flex;justify-content:center;gap:12px}\n.edit button:not(.swatch){padding:4px;border-radius:8px}\n.edit .on{background:var(--tint);box-shadow:0 0 0 2px var(--deep)}\n.working .object img{animation:shake .15s 3}\n.toss{position:absolute;left:50%;top:51%;width:55px;z-index:4;pointer-events:none;animation:drop .66s cubic-bezier(.3,0,.5,1) both}\n.toss.ingredient{animation:stir .56s ease-in both}\n.toss.ingredient.second{animation-delay:.12s}\n@keyframes drop{0%,18%{transform:translate(-50%,50%) scale(.15);opacity:0}40%{transform:translate(-50%,95%) rotate(-20deg) scale(.86);opacity:1}75%{transform:translate(-50%,-64%) rotate(12deg) scale(1.18)}100%{transform:translate(-50%,-50%) scale(1.4)}}\n@keyframes stir{0%{transform:translate(var(--side),-20%) rotate(-30deg) scale(.5);opacity:0}48%{transform:translate(calc(var(--side) * .6),-160%) rotate(15deg) scale(1);opacity:1}100%{transform:translate(-50%,-9%) rotate(92deg) scale(.15);opacity:0}}\n.working .node.on{animation:pluck .44s both}\n.working button{pointer-events:none}\n.fly{position:absolute;z-index:10;pointer-events:none;transition:transform .5s cubic-bezier(.36,-.5,.78,.78),opacity .52s}\n@keyframes pluck{50%{transform:translateY(-25px) scale(1.18)}100%{transform:translateY(-45px) scale(.4);opacity:.1}}\n@keyframes shake{25%{transform:rotate(-6deg)}75%{transform:rotate(6deg)}}\n@keyframes drift{50%{transform:translateY(-5px)}}\n@keyframes tw{50%{opacity:.4;transform:scale(.7)}}\n@keyframes pop{0%{transform:scale(.42);opacity:0}64%{transform:scale(1.09)}85%{transform:scale(.96)}100%{transform:scale(1)}}\n@keyframes burst{0%{transform:translate(-50%,-50%) scale(.4)}70%{opacity:1}100%{transform:translate(var(--x),var(--y)) rotate(100deg);opacity:0}}\n.reduced *{animation:none!important;transition:none!important}\n.reduced .fx,.reduced .toss{display:none}\n@media(max-width:680px){\nmain{width:min(96%,470px);padding:10px 0}\n.panel{padding:13px 13px 19px;border-radius:19px;border-width:3px}\nh1{font-size:22px}.sub{font-size:8px;letter-spacing:1.5px}.logo img{width:41px}\n.tools,.group{gap:5px}.stat{font-size:14px;padding:2px 8px 2px 2px}.ico{width:31px;height:31px}\nnav{gap:5px;margin:13px 0}nav button{height:42px;gap:3px;font-size:13px;border-radius:10px}nav img{width:25px}\n.content{grid-template-columns:1fr;gap:12px;min-height:0}.left{gap:8px}.grid{gap:5px}.slot img{width:min(72%,54px)}\n.right{gap:7px;padding:11px 13px 14px}.right.detail{display:grid;grid-template-columns:32% 1fr;text-align:left;column-gap:13px;align-items:center}\n.right.detail .stage{grid-row:span 3;height:110px}.detail .stage img{width:85%}.detail .btn{grid-column:span 2}\nh2{font-size:18px}.description{font-size:12px;min-height:0}.chip{padding:5px 9px}.scene{height:204px;flex:none;min-height:0}.object{width:164px}\n.list{gap:5px}.pick{padding:3px 7px}.pick img{width:32px}.right:not(.detail) .list{display:grid;grid-template-columns:1fr 1fr;gap:7px}.right:not(.detail) .pick{gap:4px;font-size:12px}\nfooter{margin-top:11px;padding:5px;justify-content:center}footer button{padding:7px 9px}footer small{display:none}.tools{gap:5px}\n}\n@media(max-width:365px){.sub{display:none}.logo img{width:34px}.panel{padding-left:9px;padding-right:9px}.chip{padding:5px 6px}footer button{font-size:12px}nav img{width:21px}.stat img{width:23px}}\n\n.layer:has(.workshop){padding:14px}\n.workshop{width:min(790px,100%);gap:15px;max-width:100%;min-width:0;align-self:safe center;animation:none}\n.workhead{display:flex;gap:10px;align-items:center}\n.workhead h2{font-size:24px;letter-spacing:-1.4px}\n.kinds{display:grid;grid-template-columns:repeat(12,1fr);gap:4px}\n.kit,.mark,.shape{display:flex;flex-direction:column;align-items:center;font-size:12px;gap:1px;padding:4px 0 6px;border:2px solid transparent;border-radius:11px;color:var(--ink);min-width:0}\n.kit{background:var(--soft)}\n.kit.on,.mark.on,.shape.on{border-color:var(--deep);background:var(--tint);color:var(--deep);box-shadow:0 2px 0 var(--deep)}\n.workgrid{display:grid;grid-template-columns: .86fr 1.14fr;gap:18px}\n.view,.controls{border:2px solid var(--line);border-radius:16px;background:#fffbef;padding:13px;min-width:0;display:flex;flex-direction:column;gap:12px;justify-content:space-between}\n.view .art{height:214px}\n.view h3{font-size:16px}\n.outputs,.options{display:flex;justify-content:space-between;align-items:center;gap:6px}\n.outputs .mini{flex:1;background:var(--tint);border-radius:8px;font-size:13px;font-weight:850;padding:7px}\n.controls{gap:8px;padding:12px 16px}\n.pickrow h3{font-size:13px;color:var(--muted);text-align:left;margin:0 0 4px}\n.shape,.mark{flex:1;background:var(--bg);font-size:12px;font-weight:750}\n.shape{flex-direction:row;justify-content:center;gap:3px;padding:6px 0}\n.palette{width:32px;height:32px;border:2px solid var(--ink);border-radius:10px;box-shadow:inset 0 3px 0 #ffffff8a,inset 0 -4px #0001;color:white;text-shadow:0 1px 3px #371338;font-size:16px;font-weight:1000}\n.palette.on{outline:2px solid var(--deep);outline-offset:2px}\n.controls .mini{font-size:13px}\n.workbottom .btn{width:53%}\n.importBox{display:grid;text-align:left;gap:4px}\n.importBox textarea{font:12px/1.5 Consolas,monospace;resize:vertical;color:var(--ink);width:100%;height:130px;border:2px solid var(--line);border-radius:7px;padding:6px}\n#message{color:#aa3845;font-size:12px}\n@media(max-width:760px){\n .workshop{width:min(445px,100%);padding:11px 11px 18px;gap:10px}\n .kinds{grid-template-columns:repeat(6,1fr)}\n .kit{font-size:11px;padding:1px 0 3px}.kit img{width:31px}\n .workgrid{grid-template-columns:100%;gap:9px}\n .view{display:grid;grid-template-columns:34% 1fr;align-items:center;gap:4px 8px;padding:7px}\n .view h3{font-size:14px}.view .art{height:102px;grid-row:span 2}.art img{width:92px}\n .controls{padding:7px 10px;gap:5px}\n .shape img,.mark img{width:34px}.shape{padding:1px}.shape,.mark{font-size:11px}\n .palette{width:min(8vw,32px);height:min(8vw,32px)}\n .workbottom .btn{font-size:13px;width:64%}\n .workhead h2{font-size:20px}.workbottom .mini{font-size:12px}\n .layer:has(.workshop){padding:6px}\n .outputs .mini{font-size:11px;padding:6px 1px}\n .importBox textarea{height:105px}\n}\n@media(max-width:360px){.shape img{width:26px}.shape{gap:0}.kit span,.mark span,.shape{font-size:10px}.controls{padding:7px}.workshop{padding:11px 7px 17px}.options{gap:3px}}\n\n:host{display:block;position:relative;width:100%;height:100%;isolation:isolate;color-scheme:light}\n.screen{height:100%;position:relative;isolation:isolate;overflow:hidden;line-height:1.45;border-radius:22px;display:block}\nmain{width:100%;height:100%;overflow:auto;padding:14px;scrollbar-width:thin}\nmain>.panel,footer{max-width:790px;margin-inline:auto}\nfooter{background:#2c2048}\nbutton,input,select{font-family:inherit}\nselect,input{min-width:0;max-width:100%;padding:7px;background:#fff9ec;color:var(--ink);border:2px solid var(--line);border-radius:8px;font-size:14px}\nselect{width:100%;text-overflow:ellipsis}\n.layer{align-items:safe center;overflow:auto}\n.panel.dialog{max-height:100%;overflow-y:auto;box-shadow:inset 0 -6px var(--edge)}\n.dialog.workshop{max-height:none}\n.editor{width:min(470px,100%)}\n.editor label{display:flex;gap:6px;text-align:left;align-items:center;justify-content:space-between}\n.editor label>*{width:65%}\n.editor .weights{display:grid;grid-template-columns:1fr 1fr;gap:3px 10px}\n.weights label{font-size:12px;gap:3px}\n.weights label input{width:52px;padding:4px}\n.weights img{width:23px}\n.weights label span{flex:1}\n.claimed{background:var(--soft);padding:8px;border-radius:8px}\n.loading{color:var(--ink);text-align:center;background:var(--bg);padding:28px;border-radius:18px}\n.working{opacity:.85}\n.right .pick{padding-top:3px;padding-bottom:3px}\n.right .list{max-height:217px;overflow:auto;padding:3px}\n.logitem{display:flex;align-items:center;gap:9px;padding:8px;text-align:left;background:var(--bg);border-radius:10px}\n.logitem{width:100%}\n.logitem span{flex:1}\n.logitem small{display:block}\n@media(max-width:680px){\n main{padding:5px;width:100%}\n footer{flex-wrap:wrap;gap:2px}\n footer button{padding:7px}\n .tools{gap:3px}\n .ico{width:28px;height:30px}\n .stat{font-size:12px;padding-right:5px}\n .logo img{width:33px}\n h1{font-size:19px}\n .sub{display:none}\n .editor .weights{grid-template-columns:1fr}\n .screen{border-radius:0}\n .left>.row>small{margin-right:26px}\n}\n@media(max-width:375px){.stat img{width:21px}.logo img{width:26px}.tools .ico{width:25px}h1{font-size:17px}}\n"
export function setup(ctx){
 const win=document.defaultView
 const getChat=()=>ctx.getActiveChat?.()?.chatId||''
 const tabs=['가방','뽑기','채집','제작'],tabicons=['bag','capsule','herb','pot'],nodes=sites
 const cache=Object.create(null)
 let theme=0,tab=0,filter=0,chosen='p010',spot=0,recipe=0,coins=0,bag={},seen='',motion=true
 let state=null,listIndex=0,choice='',busy=false,opened=false,chat='',generation=0,pending=null,returnFocus=null
 let focusReceipt='',sourceMessage=''
 const dock=ctx.ui.registerDrawerTab({id:'mongle-pocket',title:'몽글포켓',shortName:'가방',iconSvg:icon,description:'픽셀 아이템 수집과 제작'})
 const toggle=ctx.ui.registerInputBarAction({id:'mongle-pocket',label:'몽글포켓',iconSvg:icon})
 function viewport(){
  const scale=Number.parseFloat(win.getComputedStyle(document.documentElement).getPropertyValue('--lumiverse-ui-scale'))||1
  const w=Math.floor(win.innerWidth/scale),h=Math.floor(win.innerHeight/scale)
  const width=Math.min(840,w),height=Math.min(810,h)
  return {width,height,initialPosition:{x:Math.max(0,(w-width)>>1),y:Math.max(0,(h-height)>>1)}}
 }
 const widget=ctx.ui.createFloatWidget({...viewport(),chromeless:true,touchScrollMode:'native',snapToEdge:false,tooltip:'몽글포켓'})
 widget.setVisible(false)
 widget.root.style.width='100%';widget.root.style.height='100%'
 const host=document.createElement('div')
 host.dataset.monglePocket='0.1.0'
 widget.root.append(host)
 const root=host.attachShadow({mode:'open'})
 root.innerHTML='<style>'+styles+'</style><div class="screen"><canvas id="land"></canvas><div id="sky"></div><main><section class="panel" id="app"></section><footer></footer></main><div class="layer" role="dialog" aria-label="몽글포켓" aria-modal="true" aria-live="polite"></div></div>'
 const $=s=>root.querySelector(s),app=$('#app'),foot=$('footer'),layer=$('.layer'),screen=$('.screen')
 const launcher=document.createElement('button')
 launcher.type='button';launcher.textContent='🎒 몽글포켓 열기'
 launcher.style.cssText='padding:14px 24px;margin:18px;background:#774ca4;border:2px solid #452f50;color:white;border-radius:14px;font-weight:bold;cursor:pointer'
 dock.root.append(launcher)
 const makeId=()=>Array.from(win.crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('')
 function clearPending(){
  generation++;if(pending){clearTimeout(pending.timer);pending=null}
  busy=false;app.classList.remove('working')
 }
 function hide(){
  opened=false;clearPending();close();widget.setVisible(false)
  returnFocus?.focus?.();returnFocus=null
 }
 function notice(message){
  close();app.innerHTML='<div class="loading"><h2>몽글포켓</h2><p></p>'+button('reload','다시 불러오기','mini')+button('exit','닫기','mini')+'</div>'
  $('main p').textContent=message;foot.innerHTML=''
 }
 function resize(){
  const v=viewport()
  widget.setFullscreen(v.width<=680)
  widget.setSize?.(v.width,v.height)
  widget.moveTo(v.initialPosition.x,v.initialPosition.y)
 }
 function open(receiptId='',messageId=''){
  sourceMessage=messageId
  focusReceipt=typeof receiptId==='string'?receiptId:''
  if(!opened)returnFocus=document.activeElement
  clearPending();close();opened=true;resize();widget.setVisible(true)
  const next=getChat()
  if(chat!==next){tab=filter=listIndex=recipe=spot=0;chosen='p010';seen=choice=''}
  chat=next;state=null;bag={};coins=0
  for(const key in wardrobe)delete wardrobe[key]
  for(const key in cache)delete cache[key]
  if(!chat)return notice('대화를 먼저 연 뒤 가방을 열어 주세요.')
  notice('가방을 불러오는 중이에요.')
  send()
 }
 function send(command=null,after=null){
  if(busy||!opened)return
  if(getChat()!==chat)return hide()
  const requestId=makeId(),epoch=++generation
  busy=true
  const timer=setTimeout(()=>{
   if(epoch!==generation)return
   clearPending();notice('응답을 확인하지 못했어요. 다시 불러와 획득 기록을 먼저 확인하세요.')
  },12000)
  pending={timer,after,requestId,epoch}
  try{
   ctx.sendToBackend({channel:'mongle-v1',requestId,type:command?'commit':'load',chatId:chat,
    command:command?{...command,id:requestId,rev:state.rev}:null})
  }catch{clearPending();notice('연결을 확인해 주세요.')}
 }
 const offReply=ctx.onBackendMessage(msg=>{
  if(!opened||!pending||msg?.channel!=='mongle-v1'||msg.requestId!==pending.requestId||msg.chatId!==chat)return
  if(getChat()!==chat)return hide()
  const {timer,after,epoch}=pending
  clearTimeout(timer);pending=null
  if(!msg.ok){clearPending();notice(msg.error||'요청을 완료하지 못했어요.');return}
  const apply=()=>{
   if(generation!==epoch||!opened)return
   if(getChat()!==chat)return hide()
   busy=false;app.classList.remove('working')
   const before=bag
   state=msg.state;bag=state.bag;coins=state.coins;theme=state.theme
   motion=!(state.reduced??win.matchMedia('(prefers-reduced-motion: reduce)').matches)
   if(!state.lists[listIndex]){listIndex=0;choice=''}
   for(const id of ids){
    if(!state.art[id]){delete cache[id];continue}
    const u=surface(),pixels=u.g.createImageData(32,32)
    pixels.data.set(state.art[id].match(/../g).map(x=>parseInt(x,16)))
    u.g.putImageData(pixels,0,0)
    const href=u.c.toDataURL()
    if(cache[id]!==href)wardrobe[id]={custom:u.c}
    cache[id]=href
   }
   if(after)after(msg.receipt,before)
   else{
    close();render()
    if(focusReceipt){
     const entry=state.history.find(h=>h.id===focusReceipt)
     if(entry)review(entry)
     else history()
     focusReceipt=''
    }
   }
  }
  setTimeout(apply,msg.receipt&&motion?(tab===2?460:690):0)
 })
 const offSwitch=ctx.events.on('CHAT_SWITCHED',()=>{if(opened)hide();chat='';clearPins()})
 const offClick=toggle.onClick(()=>opened?hide():open())
 const offScene=ctx.ui.registerDomDecorator?.({mount:'message_header',render:(el,info)=>{
  const id=info.scope?.match(/^message:([^:]+):.*header$/)?.[1]
  if(!id)return
  const action=document.createElement('button')
  action.type='button';action.title='몽글포켓 · 이 장면에서 시작'
  action.setAttribute('aria-label',action.title)
  action.innerHTML=icon
  action.style.cssText='display:inline-flex;vertical-align:middle;color:inherit;background:none;border:none;padding:3px;cursor:pointer;width:22px;height:22px'
  action.firstChild.setAttribute('width','16')
  action.firstChild.setAttribute('height','16')
  action.onclick=e=>{e.stopPropagation();open('',id)}
  el.append(action)
  return ()=>action.remove()
 }})
 launcher.onclick=open
 win.addEventListener('resize',resize)
 function keydown(e){
  if(!opened||e.isComposing||e.key!=='Escape')return
  e.stopPropagation();e.preventDefault()
  if(layer.innerHTML&&!busy)close();else hide()
 }
 document.addEventListener('keydown',keydown,true)
 const anchors=new Map()
 function clearPins(){for(const el of anchors.values())el.replaceChildren()}
 const offFooter=ctx.ui.registerDomDecorator?.({mount:'message_footer',render:(el,info)=>{
  if(!info.scope?.startsWith('message:'))return
  const node=document.createElement('span')
  anchors.set(info.scope,node);el.append(node)
  return ()=>{if(anchors.get(info.scope)===node)anchors.delete(info.scope);node.remove()}
 }})
 function pinTarget(){
  const entries=Array.from(anchors).filter(([scope,el])=>el.isConnected&&(!sourceMessage||scope.startsWith('message:'+sourceMessage+':')))
  return entries.map(([,el])=>el).sort((a,b)=>a.compareDocumentPosition(b)&4?-1:1).pop()
 }
 function pinButton(){
  return pinTarget()?button('pin',sourceMessage?'선택한 메시지 아래에 잠시 표시':'마지막 메시지 아래에 잠시 표시','mini'):''
 }
 function pin(receipt){
  const node=pinTarget()
  if(!node)return
  const card=document.createElement('button')
  card.style.cssText='display:flex;align-items:center;gap:6px;background:#fff1d3;color:#452f50;border:2px solid #775478;border-radius:10px;margin:6px 0;padding:4px 9px;cursor:pointer'
  card.innerHTML=img(Object.keys(receipt.rewards)[0],24)
  card.append(document.createTextNode(rewardText(receipt.rewards)))
  const source=sourceMessage
  card.onclick=e=>{e.stopPropagation();open(receipt.id,source)}
  clearPins();node.append(card);hide()
 }
 // Mongle Pocket • Original pixel artwork. Logical size 32 × 32.
const ink='#432f50', milk='#fff9e2', gold='#ffcb54', rose='#f48091';
const swatches=[
 ['#883c73','#cf477e','#ff799d','#ffcfbf'],
 ['#5e439f','#8d65da','#be91ff','#edd1ff'],
 ['#226376','#26988c','#61ddaa','#c4ffd5'],
 ['#335ca0','#418ad9','#6dcff5','#d5ffff'],
 ['#ac5033','#e98035','#ffc755','#fff0a6']
];
function surface(w=32,h=w){
 let c=document.createElement('canvas');c.width=w;c.height=h;let g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;
 function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)}
 function el(x,y,rx,ry,col){for(let j=-ry;j<=ry;j++){let s=Math.round(rx*Math.sqrt(1-j*j/(ry*ry)));rect(x-s,y+j,2*s+1,1,col)}}
 function line(x,y,a,b,w,col){let n=Math.max(Math.abs(a-x),Math.abs(b-y),1);for(let i=0;i<=n;i++)rect(x+(a-x)*i/n,y+(b-y)*i/n,w,w,col)}
 function box(x,y,w,h,k,col){rect(x+k,y,w-2*k,h,col);rect(x,y+k,w,h-2*k,col);if(k>1)rect(x+1,y+1,w-2,h-2,col)}
 function star(x,y,k,col){rect(x-k,y,2*k+1,1,col);rect(x,y-k,1,2*k+1,col);if(k>=2)rect(x-1,y-1,3,3,col)}
 function outline(col=ink){let a=surface(w,h);for(let [x,y] of [[0,1],[0,-1],[-1,0],[1,0]])a.g.drawImage(c,x,y);a.g.globalCompositeOperation='source-in';a.r(0,0,w,h,col);g.globalCompositeOperation='destination-over';g.drawImage(a.c,0,0);g.globalCompositeOperation='source-over'}
 function stamp(img,x,y,scale=1){g.drawImage(img,x,y,img.width*scale,img.height*scale)}
 return {c,g,r:rect,e:el,l:line,b:box,s:star,o:outline,stamp}
}
const bodies=['round','square','flask'],marks=['star','heart','moon','leaf','ribbon'];
function bottle(body=0,tint=1,mark=0,part='all'){
 let {c,g,r,e,l,b,s,o}=surface(),[a,d,f,h]=swatches[tint];
 if(part!=='charm'){
 b(12,3,8,6,1,'#a95742');r(13,3,6,3,'#ffb665');r(14,3,2,2,milk);
 b(11,8,10,9,1,'#9c8abe');r(12,9,6,7,'#fff9ee');
 if(body===0){e(15,20,10,9,'#b599cc');e(15,19,9,8,milk);e(15,21,8,7,a);e(15,20,8,6,d);e(15,18,7,4,f);e(15,17,6,2,h)}
 if(body===1){b(6,13,20,16,2,'#a18eb7');b(7,13,17,15,2,milk);b(8,16,16,11,1,a);b(8,16,15,9,1,d);r(9,16,13,5,f);r(10,16,11,2,h)}
 if(body===2){for(let i=0;i<15;i++){let w=4+Math.floor(i/2); r(15-w,13+i,2*w+1,1,'#a69cce');r(16-w,13+i,w*2-2,1,i<4?milk:i<6?h:i<9?f:i<13?d:a)}r(7,28,17,1,'#b69bc1')}
 r(11,7,10,4,ink);r(10,8,12,2,'#dbcef4');r(11,8,7,1,milk);r(11,12,10,2,'#ad5942');r(11,12,8,1,gold);
 r(10,18,2,4,milk);r(12,16,2,2,'white');r(20,23,2,2,h);r(17,25,2,1,h);o();
 }
 if(part==='all'||part==='charm'){
 let t=surface(),{r,e,l,s,o}=t;
 l(19,13,22,17,1,'#ba713c');
 if(mark===0){s(22,18,4,gold);s(22,18,2,'#fff7a6');r(21,17,2,2,'white')}
 if(mark===1){e(20,17,2,2,rose);e(24,17,2,2,rose);l(19,18,22,21,2,'#f45377');l(24,18,22,21,2,'#f45377');r(20,16,1,2,milk)}
 if(mark===2){e(22,18,4,4,gold);t.g.globalCompositeOperation='destination-out';e(24,16,3,3,ink);t.g.globalCompositeOperation='source-over';r(19,17,1,3,milk)}
 if(mark===3){l(20,19,24,15,3,'#63c48b');l(20,20,25,15,1,'#fffebb')}
 if(mark===4){l(20,18,18,22,2,'#c74770');l(23,18,25,22,2,'#e76081');e(19,16,3,2,rose);e(25,16,3,2,rose);r(21,16,3,3,gold);r(17,15,2,1,milk)}
 o();g.drawImage(t.c,0,0)
 }
 return c
}
function sprite(k){
 if(k[0]==='p'&&k.length===4&&/\d/.test(k[1]))return bottle(+k[1],+k[2],+k[3]);
 const {c,g,r,e,l,b,s,o,stamp}=surface(), mint='#7bda92',green='#398570',tan='#b35c40';
 function eye(x,y){r(x,y,2,3,ink);r(x,y,1,1,'white')}
 function sprout(x,y){l(x,y,x-6,y-5,3,green);l(x,y,x+5,y-6,3,green);l(x,y-1,x-5,y-5,2,mint);l(x+1,y-1,x+5,y-5,2,'#d5f589')}
 function petal(x,y){for(let [u,v] of [[0,-4],[4,-1],[3,3],[-3,3],[-4,-1]])e(x+u,y+v,3,3,rose);e(x,y,3,2,gold);r(x-1,y-1,2,2,milk)}
 switch(k){
 case 'bag':b(10,4,12,9,2,ink);b(12,6,8,6,1,tan);b(14,7,4,6,1,milk);b(3,15,26,12,2,tan);b(5,9,22,20,3,'#b85956');b(6,9,20,17,3,'#ef835a');b(7,15,18,11,2,'#ffb76c');b(5,9,22,10,2,ink);b(5,8,22,9,2,'#ff9566');r(8,9,14,2,'#ffd697');b(13,14,6,7,1,ink);b(14,15,4,5,1,gold);r(15,16,2,2,milk);r(8,21,2,4,tan);r(22,21,2,4,tan);sprout(15,6);break;
 case 'coin':e(15,16,11,12,'#ab5037');e(15,15,11,11,gold);e(15,15,8,8,'#d77834');e(15,16,7,7,'#ffb536');s(15,16,5,'#ffeb82');r(9,7,6,2,milk);r(7,9,2,2,milk);break;
 case 'capsule':e(15,16,12,12,'#aa96c8');e(15,15,11,11,'#e8f9ff');s(15,13,6,gold);e(15,19,11,9,'#ba476b');e(15,17,11,8,rose);r(3,15,25,3,ink);r(4,15,23,1,milk);r(8,19,3,3,milk);b(12,13,7,7,2,ink);b(13,14,5,5,1,gold);break;
 case 'herb':l(10,27,20,8,3,green);l(14,22,5,14,4,green);l(14,21,5,12,3,mint);l(13,24,24,17,4,green);l(14,23,24,16,3,'#a1e77b');l(17,16,12,8,3,'#5cc980');l(18,14,24,4,4,mint);l(19,13,24,5,1,'#ecf391');r(8,24,10,3,gold);break;
 case 'dew':for(let j=0;j<14;j++)r(15-Math.floor(j/1.7),4+j,1+2*Math.floor(j/1.7),1,'#71dafa');e(15,20,9,9,'#4779c7');e(15,18,9,8,'#71dafa');e(15,22,6,4,'#a4faea');l(10,17,14,11,2,milk);s(23,9,3,gold);break;
 case 'mush':b(9,14,14,14,3,'#d79375');b(10,14,11,13,3,'#fff2bf');e(15,13,12,8,ink);e(15,12,12,8,'#c14064');e(14,11,10,7,'#ff776c');e(9,12,3,2,milk);e(16,7,3,2,milk);e(21,13,2,2,milk);eye(12,22);eye(17,22);break;
 case 'flower':l(14,25,16,12,2,green);sprout(14,25);petal(15,11);r(10,8,3,2,'#ffd1d7');break;
 case 'stone':for(let j=0;j<12;j++){let w=Math.min(10,j+1);r(15-w,4+j,2*w+1,2,'#8d6bde');r(15-w,4+j,w,2,'#d3a6ff');r(15-w,27-j,2*w+1,1,'#644bb1');r(15-w,27-j,w,1,'#a585fd')}l(6,14,13,6,1,milk);s(22,8,3,milk);break;
 case 'wood':for(let [x,y] of [[4,16],[9,22]]){l(x,y,x+12,y-11,5,tan);l(x,y,x+12,y-11,2,'#f3ab5d');e(x+2,y+2,4,4,ink);e(x+2,y+2,3,3,'#ffc179');e(x+2,y+2,1,1,tan)}sprout(21,12);break;
 case 'berry':for(let [x,y] of [[11,15],[21,15],[15,22]]){e(x,y,6,6,'#a32e60');e(x,y-1,5,4,'#fd5e80');r(x-2,y-3,2,2,milk)}sprout(15,9);break;
 case 'shell':e(15,16,12,9,'#bc6ca1');for(let i=-2;i<=2;i++){l(14+i,22,14+i*5,6+Math.abs(i)*3,4,'#ffb8ce');l(15+i,22,15+i*5,6+Math.abs(i)*3,1,milk)}b(10,22,12,5,1,rose);e(16,19,4,4,milk);break;
 case 'key':l(5,24,19,10,4,'#d87938');l(5,23,19,9,2,gold);r(6,24,4,4,gold);r(10,20,4,4,gold);e(20,10,7,7,gold);e(20,10,4,4,ink);e(20,10,3,3,'#bf98ff');s(19,9,2,milk);break;
 case 'star':for(let i=0;i<5;i++){let a=i*Math.PI*.4;l(13,13,Math.round(13+10*Math.sin(a)),Math.round(13-10*Math.cos(a)),6,'#e18a36');l(13,12,Math.round(13+10*Math.sin(a)),Math.round(13-10*Math.cos(a)),5,gold)}e(15,15,8,7,gold);eye(12,14);eye(18,14);r(10,17,3,1,rose);r(19,17,3,1,rose);break;
 case 'book':b(6,5,21,23,2,'#8c5078');b(7,7,19,20,2,'#ffe8b6');b(5,4,20,20,2,'#8961ba');r(8,4,2,20,'#d6a7ff');s(17,14,5,gold);r(17,24,4,5,rose);break;
 case 'fish':l(6,15,3,10,4,'#45abae');l(6,17,3,22,4,'#45abae');e(18,16,10,7,'#468bd1');e(18,15,10,6,'#76d9e8');e(19,19,7,3,milk);eye(22,13);r(11,12,2,5,'#4baabd');break;
 case 'bell':b(13,4,6,7,1,gold);e(16,24,3,4,tan);e(16,16,9,9,'#e7893e');e(15,15,8,8,gold);r(6,20,21,4,'#f2a03e');r(6,20,21,2,'#ffeb8e');r(11,12,3,5,milk);break;
 case 'rabbit':for(let x of [7,18]){b(x,3,7,15,3,'#fff6e6');b(x+2,5,3,10,1,'#ffb4b7')}e(15,20,12,9,'#f2bba4');e(15,19,12,8,'#fff8e9');eye(10,17);eye(19,17);r(14,21,3,1,ink);r(7,21,4,2,rose);r(21,21,4,2,rose);break;
 case 'pot':l(19,16,26,4,3,tan);e(15,20,12,9,'#553b73');e(14,18,10,8,'#9069ad');b(2,11,27,6,2,ink);r(4,12,23,3,'#b395d6');r(6,11,19,2,mint);s(15,21,4,gold);e(9,6,3,3,mint);e(16,8,1,1,mint);break;
 default:s(15,16,8,gold)
 }o();return c
}

// Pixel landscapes and interactive props
const themes=[
 {name:'달빛 숲',place:'숲속 공터',draw:'숲속 보물함',station:'숲속 연금 공방',sky:['#392965','#7753ab','#cb80c8','#ffb49b'],far:'#785496',hill:'#493877',base:'#322753',tree:['#3a2c64','#324178','#44638c','#6a95a2'],light:'#ffd883',tag:'마법 판타지'},
 {name:'솜사탕 거리',place:'옥상 정원',draw:'캡슐 기계',station:'소다 공방',sky:['#6685ce','#93c5ef','#ffd3d8','#ffe8c0'],far:'#ad93be',hill:'#7367a2',base:'#493f79',tree:['#413966','#714d89','#b873a1','#fbacca'],light:'#fff3b5',tag:'현대 일상'},
 {name:'매화 정원',place:'달맞이 연못',draw:'복주머니 제비뽑기',station:'꽃향기 약방',sky:['#233452','#4b7189','#ffa591','#ffdbac'],far:'#91637a',hill:'#544263',base:'#30283f',tree:['#632e52','#9b4668','#dd6884','#ff9f9b'],light:'#ffe3a6',tag:'동양 판타지'}
]
function scenery(t=0,small=false){
 const W=small?224:520,H=small?142:310, {g,c,e,l,r,s,b}=surface(W,H),p=themes[t], [dark,mid,leaf,top]=p.tree;
 let seed=120+t, rand=n=>{seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n)}
 let grd=g.createLinearGradient(0,0,0,H*.81);p.sky.forEach((col,i)=>grd.addColorStop(i/3,col));r(0,0,W,H,grd)
 for(let i=0;i<W/2;i++){let x=rand(W),y=rand(H*.49);if(i%15===0)s(x,y,rand(2)+1,milk);else r(x,y,1,1,i%3===0?milk:'#ffffff78')}
 let mx=Math.floor(W*(small?.78:.847)),my=Math.round(H*.235),rad=small?11:22;
 for(let q of [2,1.5,1.25])e(mx,my,Math.floor(rad*q),Math.floor(rad*q),'#fff2c51c')
 e(mx,my,rad,rad,'#ffdbab');e(mx-1,my-2,rad-1,rad-1,'#fff4c9')
 for(let i=0;i<W/26;i++){let x=rand(W),y=rand(H*.4)+Math.floor(H*.13);for(let j=0;j<6;j++){let w=rand(16)+6;r(x+rand(30)-10,y+j*2,w,rand(2)+1,'#fff3dc38')}}
 function hill(col,y,amp,off){for(let i=0;i<W;i+=2){let hh=Math.round(y+Math.sin((i+off)*.044)*amp+Math.sin(i*.136)*amp*.25)+rand(2);r(i,hh,2,H-hh,col)}}
 hill(p.far,H*.53,small?7:16,41);
 function tower(x,y,w,roof,wall){
 r(x,y,w,H-y,wall);for(let j=0;j<roof;j++){let u=Math.floor((w/2+2)*j/roof);r(x+Math.floor(w/2)-u,y-roof+j,u*2+1,1,p.base)}
 r(x-2,y-1,w+4,2,p.base);r(x+Math.floor(w/2),y-roof-5,1,6,p.base);r(x+Math.floor(w/2)+1,y-roof-5,5,2,rose);
 for(let j=0;j<3;j++)for(let i=2;i<w-1;i+=4)r(x+i,y+4+j*8,2,4,rand(3)?p.light:p.base)
 }
 let x=small?36:Math.floor(W*.139),y=Math.floor(H*.44)
 if(t===0){tower(x-16,y+11,13,17,p.hill);tower(x+13,y+8,13,20,p.hill);tower(x-2,y-2,16,24,p.hill);tower(x+2,y+17,14,11,p.base)}
 if(t===1){for(let i=-1;i<W;i+=16){let yy=rand(H*.32)+H*.29,w=rand(9)+11;r(i,yy,w,H,p.hill);r(i+2,yy-4,w/2|0,4,p.hill);r(i+3,yy-12,1,12,p.hill);for(let m=0;m<6;m++) for(let n=2;n<w-2;n+=4)r(i+n,yy+4+m*6,2,3,rand(3)?p.light:'#cca4d2')}}
 if(t===2){for(let j=0;j<3;j++){let xx=x,yy=y+j*15,w=11+j*4;r(xx-w,yy,w*2,16,p.hill);for(let u=-w+2;u<w;u+=4)r(xx+u,yy+3,2,6,p.light);for(let u=-w-5;u<=w+5;u++){let v=Math.abs(u)/(w+5);r(xx+u,yy-11+Math.floor(12*Math.sin(v*2.25)),1,5,p.base)}}}
 hill(p.hill,H*.61,small?6:18,2);
 let hy=Math.floor(H*.693);r(0,hy,W,H-hy,t===0?'#7267ab':t===1?'#bf86bf':'#995b76');
 for(let i=0;i<W;i++){let k=rand(W);r(k,hy+rand(Math.floor(H*.17)),rand(12)+1,1,Math.abs(k-mx)<rad+rand(10)?'#ffcb95':'#ffffff38')}
 function bush(x,y,k,colors=p.tree){for(let j=0;j<12;j++){let u=x+rand(k*3)-k*1.5|0,v=y+rand(k)-k,w=rand(Math.ceil(k*.65))+3;e(u,v,w,w,colors[0]);e(u,v-2,w-1,w-1,colors[1]);e(u-1,v-4,w-2,w-2,colors[2]);r(u-w+3,v-w-1,w,2,colors[3])}}
 for(let i=0;i<W;i+=9){let z=hy-3-rand(6);if(i<W*.24||i>W*.8)bush(i,z,5)}
 for(let side of [0,1]){
  g.save();if(side){g.translate(W,0);g.scale(-1,1)}
  let xx=small?3:13,yy=small?61:117,scale=small?1:2;
  if(t!==1){
   l(xx,hy+32,xx+9,yy,8*scale,p.base);l(xx+8,yy+22,xx+22,yy-27,5*scale,p.base);l(xx+5,yy,xx+24*scale,yy-12*scale,3*scale,mid);
   for(let j=0;j<6;j++)bush(rand(28*scale),yy-rand(35*scale),10*scale)
   for(let j=0;j<14;j++){let u=rand(36*scale),v=yy-rand(30*scale);r(u,v,2,3,side?gold:'#ffc1da');r(u-1,v+1,4,1,side?gold:'#ffc1da')}
  }else{r(9,yy,3,hy,ink);r(2,yy,50,2,ink);for(let j=0;j<6;j++){r(7+j*8,yy,1,8,ink);b(5+j*8,yy+5,5,8,1,j%2?milk:rose)}}
  g.restore()
 }
 hill(p.base,H*.834,small?4:9,21);
 for(let j=0;j<W;j+=14)bush(j,H*.883+rand(5),small?5:9)
 hill(dark,H*.918,small?3:6,7)
 for(let i=0;i<W*.63;i++){let u=rand(W),v=rand(H*.1)+.89*H;r(u,v,rand(3)+1,2,leaf);r(u+1,v-1,2,1,mid);if(i%5===0)s(u,v-2,1,[gold,milk,rose,'#ba94ff'][rand(4)])}
 for(let i=0;i<W/9;i++){let u=rand(W),v=rand(H*.48)+.38*H;e(u,v,2,2,'#ffda5226');r(u,v,1,1,p.light)}
 return c
}
function prop(kind,t){
 let {c,g,r,e,b,l,s,o,stamp}=surface(96,88);
 if(kind==='draw'&&t===1){
 b(19,45,58,37,4,'#b63d6a');b(20,45,56,33,3,'#f87094');b(26,68,44,12,2,'#ffd1b4');b(30,69,36,9,2,ink);
 b(18,11,60,40,6,ink);b(20,12,56,38,5,'#90d9e7');b(22,13,50,34,5,'#dbfafa');
 for(let i=0;i<8;i++){let x=26+(i%4)*14,y=24+((i/4)|0)*15+(i%2)*3;e(x,y,8,8,ink);e(x,y,7,7,swatches[i%5][2]);e(x,y-3,6,4,milk);r(x-7,y,15,2,ink)}
 b(15,8,66,8,2,'#da5075');b(17,6,62,7,2,'#ff96aa');r(21,7,53,2,milk);b(16,48,64,6,1,'#ffa6b6');e(48,59,9,9,ink);e(48,59,7,7,milk);r(42,58,13,3,'#eb9c41');s(28,60,3,milk);s(68,60,3,milk);
 }else if(kind==='draw'&&t===2){
 for(let x of [25,37,49,61]){b(x,6,9,42,1,ink);r(x+1,7,7,35,'#ffca8b');r(x+3,10,3,8,'#b44553')}
 b(16,21,64,12,3,'#c93846');e(48,53,35,28,'#a42746');e(48,50,33,26,'#ef5353');e(45,44,28,17,'#ff7661');r(18,30,60,5,gold);e(48,54,18,18,ink);e(48,54,16,16,'#fff1b4');stamp(sprite('flower'),32,38);
 }else if(kind==='draw'){
 b(10,43,76,37,4,'#70385c');b(12,44,72,32,2,'#ae5d57');for(let i=0;i<4;i++)r(14,50+i*6,68,4,'#d88059');
 b(9,20,78,28,5,'#723e56');b(11,22,74,20,4,'#dc8259');r(15,24,66,5,'#ffb271');
 for(let x of [14,66]){b(x,20,15,60,2,ink);r(x+2,21,11,56,'#e59734');r(x+3,22,7,53,gold);r(x+3,24,7,4,milk);for(let y of [38,65])e(x+6,y,2,2,tanColor())}
 r(10,43,76,6,ink);r(12,44,72,3,gold);b(37,40,22,23,3,ink);b(39,41,18,20,3,gold);s(48,50,6,'#fff5cd');e(48,50,3,3,ink);r(46,51,5,6,ink);stamp(sprite('rabbit'),32,3)
 }else{
 let col=swatches[t===0?1:t===1?0:2];for(let x of [24,62])b(x,63,10,16,2,ink);
 e(48,50,34,25,ink);e(48,49,32,23,col[0]);e(47,45,30,21,col[1]);e(44,45,26,17,col[2]);
 for(let x of [9,77]){e(x,40,7,9,ink);e(x,40,5,6,gold)}l(57,39,78,8,5,'#a15848');l(57,38,78,7,2,'#ffcc90');
 b(10,26,76,14,5,ink);b(12,28,72,9,3,col[0]);e(47,29,33,6,'#bbfbd0');e(47,29,28,4,'#4cceae');s(48,54,9,gold);s(48,54,5,milk);r(24,43,4,8,milk);
 for(let x of [28,43,56]){e(x,x%3*6+9,4,4,'#a4ffdf');r(x-2,x%3*6+7,2,2,milk)}
 }
 function tanColor(){return '#995543'}o();o();return c
}

// Pixel library v2. A kit defines its three silhouettes and five interchangeable details.
swatches.push(['#90384a','#d55545','#ff935f','#ffe6a7'],['#486153','#73a353','#afdc5c','#edffac'],['#534153','#855249','#c08258','#ffdda1']);
const hues=['pink','violet','mint','sky','gold','coral','lime','cocoa'];
const hueNames=['분홍','보라','민트','하늘','금빛','산호','연두','코코아'];
const kits=[
 ['potion','물약','round square flask','둥근 병|각진 병|플라스크','star heart moon leaf ribbon','별|하트|달|잎|리본',1],
 ['herb','약초','fern sprig clover','고사리|잎가지|클로버','bud berries dew bloom cotton','꽃봉오리|열매|이슬|꽃|솜털',2],
 ['gem','광석','crystal cluster geode','결정|군집|정동석','spark moon vine heart veins','광채|달|덩굴|하트|금맥',3],
 ['weapon','무기','sword staff axe','검|지팡이|도끼','ruby wing bow sun thorn','루비|날개|매듭|태양|가시',1],
 ['jewel','장신구','ring pendant tiara','반지|목걸이|왕관','diamond heart star pearl rose','다이아|하트|별|진주|장미',0],
 ['dessert','디저트','cake donut sundae','케이크|도넛|파르페','cherry cream wafer berry mint','체리|크림|웨이퍼|딸기|민트',5],
 ['plush','인형','bunny bear cat','토끼|곰|고양이','bow bloom crown sprout star','리본|꽃|왕관|새싹|별',0],
 ['fish','물고기','koi puffer angel','비단잉어|복어|열대어','stripes dots heart scale sparkle','줄무늬|물방울|하트|비늘|반짝이',3],
 ['book','책','tome diary scroll','마도서|일기장|두루마리','moon star key sprout seal','달|별|열쇠|새싹|봉인',1],
 ['bag','가방','purse pack basket','복주머니|배낭|바구니','bell ribbon blossom star heart','방울|리본|꽃|별|하트',7],
 ['flower','꽃','daisy tulip lily','데이지|튤립|나리','butterfly bee dew star bow','나비|꿀벌|이슬|별|리본',0],
 ['mushroom','버섯','cap tall twin','둥근 갓|고깔|쌍둥이','spots stars moss bloom crystal','점박이|별빛|이끼|꽃|수정',5]
].map(([id,name,b,ko,m,detail,t])=>({id,name,b:b.split(' '),shapes:ko.split('|'),m:m.split(' '),details:detail.split('|'),t}));
function appearance(f,b,t,m){
 const k=kits[f];return {family:k.id,body:k.b[b],color:hues[t],mark:k.m[m]}
}
function indices(a){
 let f=kits.findIndex(k=>k.id===a?.family),k=kits[f];
 if(!k)return null;
 let v=[f,k.b.indexOf(a.body),hues.indexOf(a.color),k.m.indexOf(a.mark)];
 return v.includes(-1)?null:v
}
function drawPart(f,z,t,m,mode='all'){
 if(!f)return bottle(z,t,m,mode==='detail'?'charm':mode);
 let base=surface(),deco=surface();
 let {e,r,s,b,l,o}=base,[a,d,c,h]=swatches[t],skin='#ffdfaa',brown='#995339',leaf='#4da861',light='#b6ef81',red='#ed476d',cream='#ffedc8';
 const poly=(pts,col)=>{
 for(let y=0;y<32;y++){let xs=[];
 for(let i=0;i<pts.length;i+=2){let j=(i+2)%pts.length,X=pts[i],Y=pts[i+1],u=pts[j],v=pts[j+1];
 if((Y<=y&&v>y)||(v<=y&&Y>y))xs.push(Math.round(X+(u-X)*(y-Y)/(v-Y)))}
 xs.sort((x,y)=>x-y);for(let i=0;i<xs.length;i+=2)r(xs[i],y,xs[i+1]-xs[i]+1,1,col)}
 };
 function face(x,y,w=4){for(let k of [-1,1]){r(x+k*w,y,2,3,ink);r(x+k*w,y,1,1,milk);r(x+k*(w+2),y+3,3,1,rose)}r(x,y+3,2,1,ink)}
 function stem(x,y,u,v){l(x,y,u,v,2,'#37745b');l(x,y,u,v,1,'#91ce66')}
 function sprig(x,y,u,v){l(x,y,u,v,4,a);l(x,y-1,u,v-1,3,c);l(x+1,y,u+1,v,1,h)}
 function crystal(x,y,w,len){
 poly([x,y,x+w,y+5,x+w-1,y+len,x-w,y+len,x-w,y+5],a);
 poly([x,y,x-1,y+len,x-w,y+len-3,x-w,y+5],d);
 poly([x,y,x+w-1,y+5,x,y+len-2,x-2,y+6],c);
 poly([x,y,x+1,y+4,x-w,y+7,x-w,y+5],h);r(x-2,y+4,1,6,milk)}
 function goldLine(x,y,u,v){l(x,y,u,v,3,brown);l(x,y,u,v,2,gold)}
 function bun(x,y,rx,ry){e(x,y,rx,ry,a);e(x,y-1,rx,ry-1,d);e(x-1,y-2,rx-1,ry-2,c)}
 switch(f){
 case 1:
 stem(12,27,17,9);
 if(z===0){for(let i=0;i<3;i++){sprig(12+i,21-i*4,4+i*2,17-i*5);sprig(15+i,21-i*4,23-i,16-i*4)}}
 if(z===1){sprig(12,21,4,13);sprig(15,19,24,11);e(8,15,5,4,c);e(22,14,5,4,c);l(6,13,14,21,1,h);l(16,19,24,11,1,h)}
 if(z===2){for(let [x,y] of [[9,13],[22,13],[10,20],[21,20]]){e(x,y,6,5,d);e(x-1,y-1,5,4,c);l(x-2,y-2,15,16,1,h)}}
 r(9,23,10,3,brown);r(9,23,10,1,gold);break;
 case 2:
 if(z===0){crystal(15,3,9,20);poly([6,19,23,19,15,29],a);poly([6,19,15,21,15,29],d);l(7,19,15,20,1,h)}
 if(z===1){crystal(10,9,6,17);crystal(23,11,5,14);crystal(17,3,6,24);r(9,26,13,2,a)}
 if(z===2){e(15,17,13,11,'#654c69');e(15,15,12,10,'#b1a0aa');e(15,15,10,8,a);for(let i=0;i<3;i++)crystal(10+i*6,10+i%2*3,3,10);r(10,23,12,1,'#ddd5d5')}
 break;
 case 3:
 l(5,24,24,5,4,brown);l(5,24,24,5,1,skin);e(6,26,3,3,gold);
 if(z===0){poly([9,18,22,5,29,2,27,10,14,23],a);poly([9,18,22,5,29,2,13,21],h);l(12,19,26,5,2,c);goldLine(6,15,16,25)}
 if(z===1){goldLine(6,24,22,8);bun(22,9,7,7);s(21,8,3,milk);goldLine(15,10,21,16)}
 if(z===2){poly([10,8,18,3,28,13,24,23,19,16],d);poly([9,8,16,4,13,10,24,21,28,14,26,24,20,23],h);l(16,6,25,15,3,c);r(20,7,3,4,gold)}
 break;
 case 4:
 if(z===0){e(16,19,10,10,brown);e(16,18,10,10,gold);e(16,19,7,7,ink);base.g.globalCompositeOperation='destination-out';e(16,19,6,6,ink);base.g.globalCompositeOperation='source-over';r(8,14,2,5,milk)}
 if(z===1){for(let i of [-1,1]){goldLine(15+i*12,4,15+i*8,13);goldLine(15+i*8,13,15,18)}e(16,21,7,7,brown);e(16,20,7,7,gold)}
 if(z===2){poly([3,9,10,15,16,5,22,15,28,9,26,23,5,23],gold);r(5,20,22,4,brown);r(6,20,20,2,gold);for(let x of [6,24])e(x,17,2,2,c)}
 break;
 case 5:
 if(z===0){b(4,14,24,13,2,brown);r(5,16,22,9,skin);r(5,20,22,3,d);r(5,20,22,1,milk);b(3,11,26,7,2,c);r(5,11,21,2,h);for(let i of [7,18,23])e(i,16,2,3,c)}
 if(z===1){e(16,18,13,10,brown);e(16,16,13,10,skin);bun(16,16,12,9);e(16,16,5,4,brown);base.g.globalCompositeOperation='destination-out';e(16,17,4,2,ink);base.g.globalCompositeOperation='source-over';for(let [x,y] of [[8,12],[11,20],[17,9],[23,18],[20,21]])r(x,y,2,1,milk)}
 if(z===2){r(14,21,4,7,'#97b9e4');r(10,27,12,2,'#8c8bb3');e(16,18,10,6,'#a3cbea');bun(11,14,7,6);bun(20,14,7,6);e(16,10,6,5,h);r(5,17,22,3,milk);r(10,19,2,3,milk)}
 break;
 case 6:
 for(let x of [8,22]){if(z===0){b(x-1,2,7,14,3,d);b(x,3,5,11,2,h);r(x+1,5,3,8,rose)}
 if(z===1){e(x,10,6,6,d);e(x,10,4,4,skin)}
 if(z===2){poly([x-4,14,x-4,4,x+5,12],d);poly([x-2,12,x-2,7,x+3,12],rose)}}
 bun(15,18,12,10);e(15,22,6,4,h);face(14,16);for(let x of [8,21]){e(x,26,4,3,a);e(x,25,4,3,h)}break;
 case 7:
 poly([11,16,3,9,4,16,2,23],d);l(4,13,9,16,2,c);l(4,20,9,16,2,h);
 if(z===0){poly([12,14,13,6,21,11],d);bun(18,17,11,7)}
 if(z===1){bun(18,17,10,10);for(let x of [12,18,24])r(x,5+(x===18?0:2),2,3,c)}
 if(z===2){poly([9,18,15,3,24,9,25,23,13,29],d);bun(18,17,10,8);r(19,10,2,12,h)}
 e(20,20,6,3,h);r(23,13,3,4,ink);r(24,13,1,2,milk);r(24,18,3,1,rose);break;
 case 8:
 if(z<2){b(5,4,22,24,2,a);b(6,7,20,20,2,milk);r(10,25,15,1,skin);b(5,4,21,20,2,d);r(9,5,15,17,c);r(10,6,13,1,h);r(18,24,4,5,rose);if(z===1){for(let y of [6,11,16,21])r(3,y,6,2,gold);r(20,4,2,20,a)}}
 else{b(7,5,18,22,1,skin);r(8,7,15,17,cream);for(let y of [5,23]){b(3,y-1,26,5,2,brown);r(5,y,20,2,c)}r(6,14,20,3,d)}
 break;
 case 9:
 if(z===0){b(8,5,16,9,2,c);bun(16,20,12,9);r(8,11,16,3,brown);r(9,11,14,1,gold);r(8,18,2,4,h)}
 if(z===1){b(10,3,12,9,2,brown);b(12,5,8,8,1,skin);b(3,15,26,11,2,a);b(5,8,22,20,3,d);b(6,8,20,11,2,c);r(8,10,14,1,h);r(9,21,14,4,c)}
 if(z===2){e(16,15,10,11,brown);e(16,15,8,9,skin);base.g.globalCompositeOperation='destination-out';e(16,15,7,8,ink);base.g.globalCompositeOperation='source-over';b(4,14,24,13,3,d);b(3,13,26,5,2,c);for(let i=7;i<27;i+=5)r(i,19,2,6,h)}
 break;
 case 10:
 stem(15,27,15,14);sprig(12,23,6,19);sprig(16,24,22,19);
 if(z===0){for(let [x,y] of [[15,6],[9,9],[21,9],[11,15],[19,15]])bun(x,y,4,4);e(15,11,4,4,gold);r(14,9,2,2,milk)}
 if(z===1){bun(15,12,8,6);poly([7,11,7,4,12,9,15,3,19,9,23,4,23,13],c);l(8,7,13,14,2,h)}
 if(z===2){for(let x of [6,15,24]){l(15,13,x,x===15?4:9,3,d);l(15,13,x,x===15?4:9,2,h)}e(15,14,6,3,c);r(14,10,3,4,gold)}
 break;
 case 11:
 function shroom(x,y,w){b(x-5,y-1,11,12,3,'#d39a74');b(x-4,y,9,10,2,cream);bun(x,y-2,w,Math.floor(w*.64));face(x-1,y+4,2)}
 if(z===2){shroom(20,13,8);shroom(10,18,8)}else{if(z===1)poly([5,16,13,3,19,3,26,16],d);shroom(16,17,z===1?9:13)}
 break;
 }
 o();
 if(mode==='base')return base.c;
 paintMark(deco,f,z,t,m);
 if(mode==='detail')return deco.c;
 base.stamp(deco.c,0,0);return base.c
}

function paintMark(layer,f,z,t,m){
 const {e,r,l,s,b,o,g}=layer,[a,d,c,h]=swatches[t],red='#ff5072',leaf='#5dc176',shine='#fff29c',cream='#ffedc8';
 let [x,y]=[[0,0],[16,7],[20,16],[11,20],[16,[10,20,15][z]],[18,8],[22,9],[14,16],[16,14],[16,18],[23,17],[13,12]][f];
 const mark=kits[f].m[m];
 function bud(X,Y,C){e(X,Y,3,3,C);r(X-1,Y-2,2,1,milk)}
 function petal(C){for(let [i,j] of [[0,-3],[-3,-1],[-2,2],[2,2],[3,-1]])e(x+i,y+j,2,2,C);e(x,y,2,2,gold);r(x-1,y-1,1,1,milk)}
 function sprout(){l(x-1,y,x-5,y-4,3,'#26885f');l(x,y,x+3,y-4,3,leaf);l(x,y,x+3,y-3,1,shine);r(x,y,1,4,leaf)}
 function diamond(){for(let j=-5;j<=5;j++){let w=5-Math.abs(j);r(x-w,y+j,2*w+1,1,a);r(x-w,y+j,w,1,c);if(j<0)r(x-w,y+j,w+2,1,h)}s(x-1,y-1,2,milk)}
 function star(){s(x,y,5,gold);s(x,y,3,shine);r(x-1,y-1,2,2,milk)}
 if(f===4){e(x,y,6,6,'#c17c36');e(x,y,6,5,gold);e(x,y,5,5,a)}
 switch(mark){
 case 'heart':{let q=f===4?c:red;for(let i of [-2,2])e(x+i,y-2,3,2,q);for(let j=0;j<5;j++)r(x-4+j,y+j,9-j*2,1,q);r(x-3,y-3,2,2,milk);break}
 case 'bloom':case 'rose':case 'blossom':petal(f===4?c:rose);break;
 case 'spark':case 'sparkle':star();s(x-7,y-5,2,milk);break;
 case 'star':star();break;
 case 'stars':s(x-3,y,3,gold);s(x+6,y+1,2,milk);break;
 case 'moon':e(x,y,5,5,gold);g.globalCompositeOperation='destination-out';e(x+2,y-2,4,4,milk);g.globalCompositeOperation='source-over';r(x-4,y-2,1,3,milk);s(x+3,y,1,milk);break;
 case 'bow':case 'ribbon':l(x-2,y,x-4,y+4,2,red);l(x+1,y,x+3,y+4,2,red);for(let i of [-3,3]){e(x+i,y-1,3,3,rose);r(x+i-1,y-3,2,1,milk)}b(x-1,y-2,3,4,1,gold);break;
 case 'sprout':case 'mint':sprout();break;
 case 'dew':l(x,y-4,x,y,2,'#92f6fb');bud(x,y+1,'#50c3ff');break;
 case 'bud':e(x,y,3,4,red);r(x-1,y-3,2,4,rose);r(x-3,y+3,6,2,leaf);break;
 case 'berries':bud(x-3,y-1,rose);bud(x+3,y-1,red);bud(x,y+3,'#c84983');break;
 case 'cotton':for(let i of [-3,3])bud(x+i,y,'#fff6dc');bud(x,y-2,milk);break;
 case 'vine':l(x-6,y+6,x+5,y-3,1,leaf);for(let i of [-3,1,4])e(x+i,y-i,2,1,'#86ee88');break;
 case 'veins':l(x+1,y-7,x-3,y,1,gold);r(x-3,y,5,1,gold);l(x+1,y,x-4,y+7,1,gold);break;
 case 'ruby':bud(x,y,red);break;
 case 'wing':for(let i=0;i<3;i++)l(x-i,y+1,x-6+i,y-6+3*i,2,milk);bud(x,y,'#8bc2fb');break;
 case 'sun':s(x,y,5,gold);bud(x,y,'#ff9850');break;
 case 'thorn':l(x-3,y-2,x+3,y+2,2,leaf);r(x-3,y-5,2,4,leaf);r(x+2,y+1,2,5,leaf);break;
 case 'diamond':case 'crystal':diamond();break;
 case 'pearl':e(x,y,4,4,c);e(x-1,y-1,3,3,h);r(x-2,y-3,2,2,milk);break;
 case 'cherry':l(x-2,y+1,x+2,y-5,1,leaf);l(x+3,y+1,x+2,y-5,1,leaf);bud(x-3,y+1,red);bud(x+3,y+1,'#dc395b');break;
 case 'cream':e(x,y+2,5,2,milk);e(x,y-1,3,2,cream);e(x+1,y-3,2,2,milk);break;
 case 'wafer':l(x-3,y+2,x+1,y-5,4,'#985031');for(let i=0;i<3;i++)l(x+2-i,y-4+i*3,x+4-i,y-3+i*3,1,cream);break;
 case 'berry':bud(x,y,red);r(x-2,y-4,5,2,leaf);r(x+1,y+1,1,1,gold);break;
 case 'crown':r(x-5,y,11,4,gold);for(let i of [-4,0,4])r(x+i-1,y-3,3,5,gold);r(x-1,y,3,2,red);break;
 case 'stripes':for(let i of [-2,2])l(x+i,y-3,x+i-1,y+3,2,cream);break;
 case 'dots':for(let i of [-3,3])e(x+i,y+1,1,1,milk);e(x,y-2,1,1,milk);break;
 case 'scale':for(let i of [-3,1]){r(x+i,y-2,1,3,gold);r(x+i+1,y-1,1,1,gold)}r(x,y+1,2,2,gold);break;
 case 'key':l(x-4,y+3,x+2,y-3,2,gold);e(x+2,y-3,2,2,gold);r(x-2,y+3,2,2,gold);break;
 case 'seal':e(x,y,5,5,'#a93052');e(x,y-1,4,4,red);s(x,y,2,gold);break;
 case 'bell':e(x,y,4,4,gold);r(x-4,y+2,9,2,'#f7ac39');r(x-2,y-2,2,3,milk);r(x,y+4,1,2,gold);break;
 case 'bee':e(x-1,y-3,2,2,milk);e(x+2,y-3,2,2,milk);e(x,y,4,2,gold);r(x-2,y-2,2,5,ink);r(x+2,y-1,1,1,ink);break;
 case 'butterfly':for(let i of [-1,1]){e(x+i*3,y-2,2,3,'#92dcff');e(x+i*2,y+2,2,2,'#9e86fb')}r(x,y-2,1,6,ink);break;
 case 'spots':e(x-3,y+1,2,2,milk);e(x+3,y-2,2,2,milk);e(x+7,y+2,1,1,milk);break;
 case 'moss':sprout();e(x-4,y+3,3,2,leaf);break;
 default:throw Error('Missing mark: '+mark)
 }
 o(f===7||f===11?'#6a4161':ink)
}
// Encode opaque pixels as same-color horizontal runs. No embedded raster image.
function pixelSVG(canvas){
 const size=canvas.width,g=canvas.getContext('2d'),pixels=g.getImageData(0,0,size,size).data,paths=new Map();
 for(let y=0;y<size;y++)for(let x=0;x<size;){
  let i=4*(y*size+x),u=x+1;
  if(!pixels[i+3]){x++;continue}
  let color='#'+[0,1,2].map(k=>pixels[i+k].toString(16).padStart(2,'0')).join('');
  while(u<size&&[0,1,2,3].every(k=>pixels[i+k]===pixels[4*(y*size+u)+k]))u++;
  paths.set(color,(paths.get(color)||'')+'M'+x+' '+y+'h'+(u-x)+'v1H'+x+'Z');x=u
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+' '+size+'" width="'+size+'" height="'+size+'" shape-rendering="crispEdges">'+Array.from(paths,([fill,d])=>'<path fill="'+fill+'" d="'+d+'"/>').join('')+'</svg>'
}

// Offline editor. The same entry accepts an AI-supplied appearance or a constrained SVG.
const sampleSVG='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12">\n<path fill="#583954" d="M1 2H4V3H8V2H11V7H9V9H7V11H5V9H3V7H1Z"/>\n<path fill="#ffc053" d="M2 3H3V4H9V3H10V6H8V8H6V10H5V8H4V6H2Z"/>\n<rect x="4" y="4" width="4" height="2" fill="#fff6cb"/>\n</svg>';
function safeVector(text){
 function check(ok){if(!ok)throw Error('32×32 아이콘이나 12×12 장식용 SVG만 지원해요. 형식 안내를 확인하세요.')}
 check(text.length<=24576&&!/[&!?]/.test(text));
 const doc=new DOMParser().parseFromString(text,'image/svg+xml'),root=doc.documentElement;
 check(root.nodeName==='svg'&&root.children.length>0&&root.children.length<=128&&root.textContent.trim()==='');
 const size=root.getAttribute('viewBox')==='0 0 12 12'?12:32;
 check(root.getAttribute('viewBox')==='0 0 '+size+' '+size);
 for(const a of root.attributes)check(['xmlns','width','height','viewBox','shape-rendering'].includes(a.name));
 const tmp=surface(size),g=tmp.g;
 for(let el of root.children){
  const tag=el.nodeName, attrs=new Map([['rect',['x','y','width','height']],['circle',['cx','cy','r']],['path',['d']]]).get(tag);
  check(attrs&&el.children.length===0&&/^#[0-9a-f]{6}$/i.test(el.getAttribute('fill')));
  for(let a of el.attributes)check(a.name==='fill'||attrs.includes(a.name));
  g.fillStyle=el.getAttribute('fill');
  if(tag==='path'){
   let str=el.getAttribute('d')||'';
   check(/^[Mm]/.test(str)&&/^[MmLlVvHhZz0-9,. +\s-]+$/.test(str)&&!/[0-9]{4}/.test(str));
   // Rebuild exported run-length paths as integer spans, without path antialiasing.
   if(/^(?:M\d+ \d+h\d+v1H\d+Z)+$/.test(str)){
    for(const match of str.matchAll(/M(\d+) (\d+)h(\d+)v1H(\d+)Z/g)){
     const [,x,y,w,end]=match.map(Number);
     check(end===x&&x+w<=size&&y<size&&w>0);g.fillRect(x,y,w,1)
    }
   }else g.fill(new Path2D(str))
  }else{
   let args=attrs.map(k=>{let raw=el.getAttribute(k)??(['x','y','cx','cy'].includes(k)?'0':'');check(/^\d{1,2}$/.test(raw)&&+raw<=size);return +raw});
   if(tag==='rect')g.fillRect(...args);else{g.beginPath();g.arc(...args,0,2*Math.PI);g.fill()}
  }
 }
 // Discard the input tree. Convert anti-aliased edges to an opaque pixel grid.
 let data=g.getImageData(0,0,size,size),count=0;
 for(let i=3;i<data.data.length;i+=4){data.data[i]=data.data[i]>=128?255:0;if(data.data[i])count++}
 check(count>0);g.putImageData(data,0,0);return tmp.c
}
const wardrobe={},studio={f:0,z:0,t:1,m:0,custom:null,io:false};
// A small language-independent contract for a list generator. Pass the relevant families only.
function appearanceGuide(families=kits.map(k=>k.id)){
 const rows=kits.filter(k=>families.includes(k.id)).map(k=>k.id+': '+k.b.join('/')+' | '+k.m.join('/'));
 return [
 'For each new item, choose an appearance matching its name, material, use and setting. Preserve existing IDs and art.',
 'Return appearance: {family, body, color, mark}. Use exact IDs from one row. Never infer stats from visuals.',
 'Colors: '+hues.join('/'),
 'family: body | mark',...rows
 ].join('\n')
}
function decodeArt(data){
 const a=data?.appearance??data;
 if(a?.family==='svg'&&typeof a.svg==='string'){
  let custom=safeVector(a.svg);
  if(custom.width!==32)throw Error('전체 아이콘은 32×32로 만들어 주세요.');
  return {f:0,z:0,t:0,m:0,custom}
 }
 const ids=indices(a);
 if(!ids)throw Error('품목과 부품 ID를 확인해 주세요.');
 const [f,z,t,m]=ids;
 let custom=a.overlay!==undefined?safeVector(a.overlay):null;
 if(custom&&custom.width!==12)throw Error('장식은 12×12로 만들어 주세요.');
 return {f,z,t,m,custom}
}
function currentArt({f,z,t,m,custom}=studio){
 if(custom?.width===32)return custom;
 let icon=drawPart(f,z,t,m,custom?'base':'all');
 if(custom){let [x,y]=[[16,11],[10,1],[13,10],[5,14],[10,[4,14,9][z]],[11,2],[15,3],[9,10],[10,8],[10,12],[16,10],[9,6]][f];icon.getContext('2d').drawImage(custom,x,y)}
 return icon
}
function openWorkshop(){
 const defaults={herb:[1,0,2,1],stone:[2,0,1,0],flower:[10,0,0,0],mush:[11,0,5,0],fish:[7,0,3,0],rabbit:[6,0,0,0],book:[8,1,1,0]};
 const [f,z,t,m]=defaults[chosen]||(/^p\d{3}$/.test(chosen)?[0,...chosen.slice(1).split('').map(Number)]:[0,0,1,0]);
 Object.assign(studio,{f,z,t,m,custom:null,io:false},wardrobe[chosen]);mix()
}
function pic(c,size=40){return '<img alt="" width="'+size+'" src="'+c.toDataURL()+'">'}
function selected(cmd,text,on,cls=''){return button(cmd,text,cls+(on?' on':''),'aria-pressed="'+on+'"')}
function mix(){
 const {f,z,t,m,custom,io}=studio,kit=kits[f],icon=currentArt(),target=items[chosen]?.[0];
 const familyButtons=kits.map((q,i)=>selected('kit:'+i,pic(drawPart(i,0,q.t,0),43)+'<span>'+q.name+'</span>',f===i,'kit')).join('');
 const large='<div class="stage art">'+pic(icon,163)+'<i class="tw" style="top:12%;left:13%">✦</i><i class="tw" style="top:65%;right:12%">✦</i></div>';
 const label=custom?.width===32?'직접 불러온 아이콘':hueNames[t]+' '+kit.shapes[z]+' · '+(custom?'내 장식':kit.details[m]);
 const row=(title,content,cls='')=>'<div class="pickrow"><h3>'+title+'</h3><div class="options '+cls+'">'+content+'</div></div>';
 const shapes=kit.shapes.map((n,i)=>selected('body:'+i,pic(drawPart(f,i,t,m,'base'),42)+n,i===z,'shape')).join('');
 const palette=swatches.map((u,i)=>button('color:'+i,t===i?'✓':'','palette'+(i===t?' on':''),'aria-pressed="'+(i===t)+'" aria-label="'+hueNames[i]+'" title="'+hueNames[i]+'" style="background:'+u[2]+'"')).join('');
 const details=kit.details.map((n,i)=>selected('mark:'+i,pic(drawPart(f,z,t,i),41)+'<span>'+n+'</span>',!custom&&i===m,'mark')).join('');
 const options=row('모양',shapes)+row('색상',palette,'colors')+row('장식',details);
 const editBox='<div class="importBox"><b>AI 외형 JSON 또는 SVG</b><textarea spellcheck="false" aria-label="외형 소스"></textarea><small>SVG는 32×32 전체 또는 12×12 장식으로 읽어요. viewBox와 단색 #RRGGBB 채우기, rect·circle·직선 path만 지원해요.</small><div class="row">'+button('sample','장식 예시','mini')+button('read','미리보기','mini')+'</div><div role="status" id="message"></div></div>';
 const html='<div class="workhead"><h2>몽글 공방</h2>'+badge('픽셀 아이템')+'</div><div class="kinds">'+familyButtons+'</div><div class="workgrid"><div class="view">'+large+'<h3>'+label+'</h3><div class="outputs">'+['PNG','SVG','JSON'].map((n,i)=>button('download:'+i,n,'mini')).join('')+'</div></div><div class="controls">'+(io?editBox:options)+'<div class="row">'+button('shuffle','✦ 랜덤 조합','mini')+button('io',io?'부품으로 돌아가기':'JSON · SVG 입력','mini')+'</div></div></div><div class="row workbottom">'+button('undo','원래 그림으로','mini')+button('wear',target?'「'+target+'」에 적용':'완료','btn')+'</div>';
 let pos=layer.scrollTop;modal(html,'workshop');layer.scrollTop=pos;
 if(io)$('.importBox textarea').value=custom&&custom.width===32?pixelSVG(icon):JSON.stringify({...appearance(f,z,t,m),...(custom?{overlay:pixelSVG(custom)}:{})},null,2);
}
function downloadArtwork(index){
 let {f,z,t,m,custom}=studio,k=kits[f],a=appearance(f,z,t,m),canvas=currentArt(),link=document.createElement('a');
 if(custom)a=custom.width===32?{family:'svg',svg:pixelSVG(canvas)}:{...a,overlay:pixelSVG(custom)};
 let ext=['png','svg','json'][index];
 link.download='mongle-'+[k.id,k.b[z],hues[t],custom?'custom':k.m[m]].join('-')+'.'+ext;
 if(!index)link.href=canvas.toDataURL();else link.href=URL.createObjectURL(new Blob([index===1?pixelSVG(canvas):JSON.stringify(a,null,2)],{type:index===1?'image/svg+xml':'application/json'}));
 link.click();if(index)setTimeout(()=>URL.revokeObjectURL(link.href),1500)
}
function handleArt(a,v){
 if(a==='mix'){openWorkshop();return true}
 if(!$('.workshop'))return false;
 let n=+v;
 if(a==='kit')Object.assign(studio,{f:n,z:0,t:kits[n].t,m:0,custom:null,io:false});
 else if(['body','color','mark'].includes(a)){
   studio[{body:'z',color:'t',mark:'m'}[a]]=n;
   if(a==='mark'||studio.custom?.width===32)studio.custom=null
 }else if(a==='shuffle'){Object.assign(studio,{z:Math.floor(Math.random()*3),t:Math.floor(Math.random()*8),m:Math.floor(Math.random()*5),custom:null,io:false})}
 else if(a==='download'){downloadArtwork(n);return true}
 else if(a==='io')studio.io=!studio.io;
 else if(a==='sample'){$('.importBox textarea').value=sampleSVG;return true}
 else if(a==='read'){
  const text=$('.importBox textarea').value.trim();
  try{
   if(text.length>26000)throw Error('소스가 너무 길어요.');
   if(text.startsWith('<'))studio.custom=safeVector(text);
   else{
    Object.assign(studio,decodeArt(JSON.parse(text)))
   }
   studio.io=false;
  }catch(e){$('#message').textContent=e instanceof SyntaxError?'JSON 형식을 확인해 주세요.':e.message;return true}
 }else return false;
 mix();return true
}

function url(k){return cache[k]||=sprite(k).toDataURL()}
function img(k,w=32){return '<img draggable="false" alt="" width="'+w+'" src="'+url(k)+'">'}
function button(cmd,txt,cls='',etc=''){return '<button class="'+cls+'" data-action="'+cmd+'" '+etc+'>'+txt+'</button>'}
function stage(k,w=116){return '<div class="stage">'+[[19,22],[76,62],[22,67],[72,13]].map(([x,y],i)=>'<span class="tw" style="left:'+x+'%;top:'+y+'%;animation-delay:-'+i*.4+'s">✦</span>').join('')+img(k,w)+'</div>'}
function badge(s){return '<span class="badge">'+s+'</span>'}
function pick(cmd,k,text,end,on){let txt=img(k,39)+'<span>'+text+'</span><b>'+end+'</b>';return cmd?button(cmd,txt,'pick '+(on?'on':'')):'<div class="pick">'+txt+'</div>'}
function render(){
 let p=themes[theme],left='',right='';screen.dataset.t=theme;screen.classList.toggle('reduced',!motion);
 let sky=$('#land');if(sky.dataset.id!=theme){let land=scenery(theme);sky.width=land.width;sky.height=land.height;sky.getContext('2d').drawImage(land,0,0);sky.dataset.id=theme}
 if(tab===0){
 let labels=['전체','재료','제작품','수집품'],keys=Object.keys(bag).filter(k=>bag[k]&&(!filter||items[k][1]===labels[filter]));
 if(!keys.includes(chosen))chosen=keys[0];
 left='<div class="row"><div class="chips">'+labels.map((a,i)=>button('filter:'+i,a,'chip '+(filter===i?'on':''))).join('')+'</div><small>'+Object.values(bag).filter(Boolean).length+' / 20</small></div>';
 left+='<div class="grid">'+Array.from({length:20},(_,i)=>keys[i]?button('item:'+keys[i],img(keys[i],64)+(seen===keys[i]?'<span class="new">NEW</span>':'')+'<span class="qty">'+bag[keys[i]]+'</span>','slot '+(chosen===keys[i]?'on':''),'aria-label="'+items[keys[i]][0]+' '+bag[keys[i]]+'개"'):'<div class="slot empty"></div>').join('')+'</div>';
 if(chosen){let [name,type,desc]=items[chosen];
 right=stage(chosen)+'<div class="row">'+badge(type)+'<small>보유 '+bag[chosen]+'개</small></div><h2>'+name+'</h2><p class="description">'+desc+'</p>';
 let n=recipes.findIndex(a=>a[1][chosen]);
 right+=type==='제작품'?button('mix','✦　몽글 공방','btn'):n>=0?button('recipe:'+n,'이 재료로 만들기','btn'):button('explore',type==='재료'?'채집하러 가기':'뽑기 보러 가기','btn')
 }else right='<h2>아직 비어 있어요</h2>'+button('tab:2','채집하러 가기','btn')
 }else{
 let head=[null,p.draw,p.place,p.station][tab],tag=[null,drawTitle(),'직접 선택','확정 제작'][tab];
 left='<div class="row"><h2>'+head+'</h2>'+badge(tag)+'</div><div class="scene"><canvas></canvas>';
 if(tab!==2)left+='<div class="object"><img alt="" src="'+prop(tab===1?'draw':'craft',theme).toDataURL()+'"></div>';
 else left+=nodes.map(([k,n],i)=>button('spot:'+i,img(k,45),'node '+(spot===i?'on':''),'aria-label="'+n+'" style="left:'+([10,64,39,23,73][i])+'%;top:'+([48,59,35,67,19][i])+'%"')).join('');
 left+='</div><div class="caption">'+[null,'후보를 살펴보고 한 번 뽑아 보세요.','풍경 속에서 채집할 장소를 골라 보세요.','원하는 제작법을 고르고 재료를 확인하세요.'][tab]+'</div>';
 if(tab===1){
 right=drawPanel()
 }else if(tab===2){
 let [k,n,q]=nodes[spot];
 right='<div class="row"><h3>'+n+'</h3><small>무료 · +2 코인</small></div>'+stage(k,94)+'<h2>'+items[k][0]+' × '+q+'</h2><small>현재 보유 '+(bag[k]||0)+'개</small>'+button('run','채집하기','btn')
 }else{
 let [k,needs]=recipes[recipe],ok=Object.keys(needs).every(a=>bag[a]>=needs[a]);
 right='<div class="row"><h3>제작법</h3><small>완성품 1개</small></div><div class="list">'+recipes.map(([a],i)=>pick('recipe:'+i,a,items[a][0],i===recipe?'✓':'',i===recipe)).join('')+'</div><div class="row">'+Object.entries(needs).map(([a,q])=>'<div>'+img(a,29)+items[a][0]+' '+(bag[a]||0)+'/'+q+'</div>').join('')+'</div><small>표시한 재료가 소모돼요.</small>'+button(ok?'run':'refill',ok?'제작 시작':'부족한 재료 채집하기','btn')
 }}
 app.innerHTML='<header><div class="group logo">'+img('bag',56)+'<div><h1>몽글포켓</h1><div class="sub">MONGLE POCKET</div></div></div><div class="tools"><div class="stat">'+img('coin',30)+coins+'</div>'+button('motion',motion?'✦':'Ⅱ','ico','title="동작 줄이기" aria-label="동작 줄이기" aria-pressed="'+!motion+'"')+button('history','☷','ico','aria-label="획득 기록"')+button('exit','×','ico','aria-label="닫기"')+'</div></header><nav>'+tabs.map((a,i)=>button('tab:'+i,img(tabicons[i],35)+a,i===tab?'on':'','aria-pressed="'+(tab===i)+'"')).join('')+'</nav><div class="content"><div class="left">'+left+'</div><div class="right '+(!tab?'detail':'')+'">'+right+'</div></div>';
 if(tab){let board=$('.scene canvas'),v=scenery(theme,true);board.width=v.width;board.height=v.height;board.getContext('2d').drawImage(v,0,0)}
 foot.innerHTML=''+button('help','? 도움말')+'<div class="group">'+themes.map((t,i)=>button('theme:'+i,t.name,theme===i?'on':'','aria-pressed="'+(theme===i)+'"')).join('')+'</div>'+button('mix','✎ 몽글 공방','','aria-label="몽글 공방"')
}
function modal(html,cls=''){
 let isOpen=!!layer.innerHTML;layer.innerHTML='<div class="dialog panel '+cls+'">'+button('close','×','close','aria-label="닫기"')+html+'</div>';root.querySelector('main').inert=true;if(!isOpen)layer.querySelector('button').focus()
}
function close(){layer.innerHTML='';$('main').inert=false}

function drawTitle(){
 const l=state.lists[listIndex]
 return {draw:'무작위 1개',choice:'직접 선택',mixed:'확정 + 추첨',gift:'확정 + 선택'}[l.kind]
}
const escapeText=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function drawPanel(){
 const l=state.lists[listIndex],direct=['choice','gift'].includes(l.kind),claimed=state.claimed.includes(listIndex)
 const total=l.pool.reduce((v,x)=>v+x[1],0)
 let content='<select id="series" aria-label="뽑기 목록">'+state.lists.map((a,i)=>'<option value="'+i+'" '+(listIndex===i?'selected':'')+'>'+escapeText(a.name)+'</option>').join('')+'</select>'
 content+='<div class="row">'+button('newlist','＋ 목록 만들기','mini')+button('editlist',listIndex<4?'복사해 편집':'목록 편집','mini')+'</div>'
 if(l.bonus)content+='<div class="caption">확정 · '+items[l.bonus][0]+' × 1</div>'
 content+='<div class="list">'+l.pool.map(([k,w])=>pick(direct&&!claimed?'select:'+k:'',k,items[k][0],direct?(choice===k?'✓':'선택'):+(w*100/total).toFixed(2)+'%',k===choice)).join('')+'</div>'
 if(claimed)return content+'<div class="claimed">이미 받은 보상이에요.</div>'
 if(l.cost>coins)return content+button('tab:2','코인 부족 · 채집하러 가기','btn')
 const cost=l.cost?img('coin',22)+l.cost+'개로 ':'무료 · '
 return content+button('run',cost+(direct?'선택한 보상 받기':'1회 뽑기'),'btn gold',direct&&!choice?'disabled':'')
}
function editList(fresh){
 const l=fresh?{name:'새 목록',cost:0,kind:'draw',pool:[]}:state.lists[listIndex]
 const weight=Object.fromEntries(l.pool)
 modal('<h2>목록 편집</h2><label>이름<input id="lname" maxlength="20" value="'+escapeText(l.name)+'"></label>'+
 '<label>코인 비용<input type="number" min="0" max="999" id="cost" value="'+l.cost+'"></label>'+
 '<label>방식<select id="kind"><option value="draw">무작위</option><option value="choice">직접 선택</option><option value="mixed">확정 + 추첨</option></select></label>'+
 '<label id="bonusRow">확정 품목<select id="bonus">'+ids.map(k=>'<option value="'+k+'">'+items[k][0]+'</option>').join('')+'</select></label>'+
 '<small>가중치 0은 제외해요. 최대 8종까지 고를 수 있어요.<br>직접 선택은 1 이상인 품목을 모두 표시해요.</small>'+
 '<div class="weights">'+ids.map(k=>'<label>'+img(k,23)+'<span>'+items[k][0]+'</span><input type="number" min="0" max="1000" data-key="'+k+'" value="'+(weight[k]||0)+'"></label>').join('')+'</div>'+
 '<small id="problem" role="alert"></small>'+button('savelist:'+(fresh||listIndex<4?state.lists.length:listIndex),'목록 저장','btn'),'editor')
 $('#kind').value=l.kind==='gift'?'choice':l.kind;$('#bonus').value=l.bonus||'stone'
 $('#kind').onchange=()=>$('#bonusRow').style.display=$('#kind').value==='mixed'?'flex':'none'
 $('#kind').onchange()
}
function saveList(index){
 try{
  check(index<16,'목록이 가득 찼어요. 기존 사용자 목록을 편집하세요.')
  const pool=Array.from(root.querySelectorAll('[data-key]'),input=>[input.dataset.key,input.valueAsNumber]).filter(([,w])=>w!==0)
  const list=validateList({name:$('#lname').value,cost:$('#cost').valueAsNumber,kind:$('#kind').value,bonus:$('#bonus').value,pool})
  send({kind:'list',index,list},()=>{listIndex=index;choice='';close();render()})
 }catch(e){$('#problem').textContent=e.message}
}
function rewardText(dict){return Object.entries(dict).map(([k,n])=>items[k][0]+' × '+n).join(' · ')}
let latest
function showReceipt(receipt,before){
 latest=receipt
 const k=Object.keys(receipt.rewards).at(-1)
 if(!before[k])seen=k
 chosen=k;filter=0;choice=''
 render()
 modal('<div class="popword">'+['','푱!','뽁!','짜잔!'][tab]+'</div>'+stage(k,128)+'<h2>'+rewardText(receipt.rewards)+'</h2><p class="caption">가방에 담았어요 · 코인 '+coins+'개</p>'+
 button('view','가방에서 보기','btn')+button(tab===2?'tocraft':'close',tab===2?'제작하러 가기':'계속 둘러보기','mini')+
 pinButton(),'result')
 if(motion)for(let i=0;i<16;i++){
  const p=document.createElement('i'),a=i*Math.PI/8
  p.className='fx';p.textContent=i%2?'✦':'◆';p.style.cssText='--x:'+Math.cos(a)*159+'px;--y:'+Math.sin(a)*139+'px;color:'+['#fc6c98','#ffce46','#77dfbf'][i%3];$('.result').append(p)
 }
}
function run(){
 if(!tab||busy)return
 const index=[0,listIndex,spot,recipe][tab]
 app.classList.add('working')
 if(motion&&tab!==2){
  const icons=tab===3?Object.keys(recipes[recipe][1]):[['star','capsule','flower'][theme]]
  icons.forEach((k,i)=>{const el=document.createElement('img');el.src=url(k);el.alt='';el.className='toss'+(tab===3?' ingredient':'')+(i?' second':'');el.style.setProperty('--side',i?'112%':'-210%');$('.scene').append(el)})
 }
 send({kind:['','draw','gather','craft'][tab],index,pick:choice},showReceipt)
}
function fly(){
 const src=$('.result img')
 if(!src||!motion)return
 const x=src.getBoundingClientRect(),y=$('nav img').getBoundingClientRect(),offset=screen.getBoundingClientRect(),el=src.cloneNode()
 el.className='fly';el.style.left=x.left-offset.left+'px';el.style.top=x.top-offset.top+'px'
 screen.append(el);el.offsetWidth
 el.style.transform='translate('+(y.left-x.left-50)+'px,'+(y.top-x.top-50)+'px) scale(.18)';el.style.opacity=.15
 setTimeout(()=>el.remove(),550)
}
function review(entry){
 latest=entry
 modal('<h2>획득 기록</h2>'+stage(Object.keys(entry.rewards).at(-1),100)+
 '<h3>'+rewardText(entry.rewards)+'</h3><small>'+escapeText(entry.label)+' · '+new Date(entry.at).toLocaleString('ko-KR')+'</small>'+
 (Object.keys(entry.spent).length?'<p>소모 '+rewardText(entry.spent)+'</p>':'')+
 (entry.delta?'<p>코인 '+(entry.delta>0?'+':'')+entry.delta+'</p>':'')+
 button('inspect','가방에서 보기','btn')+button('history','다른 기록 보기','mini')+
 pinButton())
}
function history(){
 modal('<h2>획득 기록</h2><small>최근 60회 · 이 대화에서만 보여요</small>'+
 (state.history.map((h,i)=>button('review:'+i,img(Object.keys(h.rewards)[0],32)+'<span>'+rewardText(h.rewards)+'<small>'+escapeText(h.label)+' · '+new Date(h.at).toLocaleString('ko-KR')+'</small></span>›','logitem')).join('')||'<p>아직 기록이 없어요.</p>')+button('close','닫기','btn'))
}
root.addEventListener('change',event=>{
 if(event.target.id!=='series'||!state)return
 if(!busy){listIndex=+event.target.value;choice=''}
 render()
})
root.addEventListener('click',event=>{
 const btn=event.target.closest('button[data-action]')
 if(!btn)return
 const [a,v]=btn.dataset.action.split(':'),n=+v
 if(a==='exit')return hide()
 if(busy)return
 if(a==='reload')return open()
 if(!state||getChat()!==chat)return hide()
 if(a==='wear'||a==='undo'){
  if(!chosen)return close()
  const pixels=a==='undo'?null:Array.from(currentArt().getContext('2d').getImageData(0,0,32,32).data,x=>x.toString(16).padStart(2,'0')).join('')
  send({kind:'art',item:chosen,pixels},()=>{
   if(pixels)wardrobe[chosen]={...studio,io:false};else delete wardrobe[chosen]
   tab=0;close();render()
  });return
 }
 if(handleArt(a,v))return
 if(a==='help')return modal('<h2>작은 주머니 사용법</h2>'+stage('rabbit',88)+'<p class="description">채집할 때마다 코인 2개를 얻어요. 재료를 모아 물약을 만들고 뽑기 목록도 편집해 보세요.<br>☷ 획득 기록 · ✦ 동작 줄이기<br>각 대화에 가방이 따로 저장돼요.</p>'+button('close','확인','btn'))
 if(a==='run')return run()
 if(a==='pin')return pin(latest)
 if(a==='history')return history()
 if(a==='review')return review(state.history[n])
 if(a==='inspect'){tab=filter=0;chosen=Object.keys(latest.rewards).at(-1);close();render();return}
 if(a==='newlist'||a==='editlist')return editList(a==='newlist')
 if(a==='savelist')return saveList(n)
 if(a==='select')choice=v
 if(a==='close'||a==='view'||a==='tocraft'){
  fly();close()
  if(a==='view')tab=0
  if(a==='tocraft'){tab=3;recipe=Math.max(0,recipes.findIndex(([,r])=>r[chosen]))}
 }
 if(a==='tab')tab=n
 if(a==='theme'||a==='motion')return send({kind:'settings',theme:a==='theme'?n:theme,reduced:a==='motion'?motion:!motion})
 if(a==='filter')filter=n
 if(a==='item'){chosen=v;seen=''}
 if(a==='spot')spot=n
 if(a==='recipe'){recipe=n;tab=3}
 if(a==='explore')tab=items[chosen][1]==='재료'?2:1
 if(a==='refill'){let need=recipes[recipe][1];spot=nodes.findIndex(([k])=>need[k]>(bag[k]||0));tab=2}
 render()
})

 return ()=>{
  clearPending();opened=false
  win.removeEventListener('resize',resize);document.removeEventListener('keydown',keydown,true)
  for(const off of [offScene,offFooter,offSwitch,offClick,offReply])if(typeof off==='function')off()
  launcher.remove();host.remove();toggle.destroy();widget.destroy();dock.destroy()
 }
}
