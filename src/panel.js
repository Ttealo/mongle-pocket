function url(k){return cache[k]||=sprite(k).toDataURL()}
function img(k,w=32){return '<img draggable="false" alt="" width="'+w+'" src="'+url(k)+'">'}
function button(cmd,txt,cls='',etc=''){return '<button class="'+cls+'" data-action="'+cmd+'" '+etc+'>'+txt+'</button>'}
function stage(k,w=116){return '<div class="stage">'+[[19,22],[76,62],[22,67],[72,13]].map(([x,y],i)=>'<span class="tw" style="left:'+x+'%;top:'+y+'%;animation-delay:-'+i*.4+'s">✦</span>').join('')+img(k,w)+'</div>'}
function badge(s){return '<span class="badge">'+s+'</span>'}
function pick(cmd,k,text,end,on){let txt=img(k,39)+'<span>'+text+'</span><b>'+end+'</b>';return cmd?button(cmd,txt,'pick '+(on?'on':'')):'<div class="pick">'+txt+'</div>'}
function render(){
 const prevGrid=$('.grid')?.scrollTop||0,prevList=$('.right .list')?.scrollTop||0
 let p=themes[theme],left='',right='';screen.dataset.t=theme;screen.classList.toggle('reduced',!motion);
 let sky=$('#land');if(sky.dataset.id!=theme){let land=scenery(theme);sky.width=land.width;sky.height=land.height;sky.getContext('2d').drawImage(land,0,0);sky.dataset.id=theme}
 if(tab===0){
 let labels=['전체','재료','제작품','수집품'],keys=Object.keys(bag).filter(k=>bag[k]&&(!filter||items[k][1]===labels[filter]));
 if(!keys.includes(chosen))chosen=keys[0];
 left='<div class="row"><div class="chips">'+labels.map((a,i)=>button('filter:'+i,a,'chip '+(filter===i?'on':''))).join('')+'</div><small>'+Object.values(bag).filter(Boolean).length+'종</small></div>';
 left+='<div class="grid">'+Array.from({length:Math.max(keys.length,20)},(_,i)=>keys[i]?button('item:'+keys[i],img(keys[i],64)+(seen===keys[i]?'<span class="new">NEW</span>':'')+'<span class="qty">'+bag[keys[i]]+'</span>','slot '+(chosen===keys[i]?'on':''),'aria-label="'+items[keys[i]][0]+' '+bag[keys[i]]+'개"'):'<div class="slot empty"></div>').join('')+'</div>';
 if(chosen){let [name,type,desc]=items[chosen];
 right=stage(chosen)+'<div class="row">'+badge(type)+'<small>보유 '+bag[chosen]+'개</small></div><h2>'+name+'</h2><p class="description">'+desc+'</p>';
 let n=recipes.findIndex(a=>a[1][chosen]);
 right+=type==='제작품'?button('mix','✦　몽글 공방','btn'):n>=0?button('recipe:'+n,'이 재료로 만들기','btn'):button('explore',type==='재료'?'채집하러 가기':'뽑기 보러 가기','btn')
 if(type==='재료')right+=action('useMaterial','이 재료로 제작법 찾기')
 }else right='<h2>아직 비어 있어요</h2>'+button('tab:2','채집하러 가기','btn')
 }else{
 let head=[null,p.draw,p.place,p.station][tab],tag=[null,drawTitle(),'직접 선택','확정 제작'][tab];
 left='<div class="row"><h2>'+head+'</h2>'+badge(tag)+'</div><div class="scene"><canvas></canvas>';
 if(tab!==2)left+='<div class="object"><img alt="" src="'+prop(tab===1?'draw':'craft',theme).toDataURL()+'"></div>';
 else left+=nodes.slice(0,5).map(([k,n],i)=>button('spot:'+i,img(k,45),'node '+(spot===i?'on':''),'aria-label="'+n+'" style="left:'+([10,64,39,23,73][i])+'%;top:'+([48,59,35,67,19][i])+'%"')).join('');
 left+='</div><div class="caption">'+[null,'후보를 살펴보고 한 번 뽑아 보세요.','풍경 속에서 채집할 장소를 골라 보세요.','원하는 제작법을 고르고 재료를 확인하세요.'][tab]+'</div>';
 if(tab===1){
 right=drawPanel()
 }else if(tab===2){
 let [k,n,q]=nodes[spot];
 right=(nodes.length>5?'<select aria-label="채집 장소" id="location">'+nodes.map((r,i)=>'<option value="'+i+'" '+(i===spot?'selected':'')+'>'+r[1]+'</option>').join('')+'</select>':'')+localGatherPanel()+button('run','채집하기','btn')+action('forest','달빛 숲 채집표 보기')
 }else{
 let [k,needs]=recipes[recipe],ok=Object.keys(needs).every(a=>bag[a]>=needs[a]);
 right=action('pickMaterials',img('herb',28)+' 재료 골라 만들기','btn')+recipeLink()+'<div class="row"><h3>제작법</h3><small>완성품 '+(recipes[recipe][2]||1)+'개</small></div><div class="list">'+recipes.map(([a,,qty,name],i)=>pick('recipe:'+i,a,(name&&name!==items[a][0]?name+' → ':'')+items[a][0],i===recipe?'✓':'',i===recipe)).join('')+'</div><div class="row needs">'+Object.entries(needs).map(([a,q])=>'<div>'+img(a,29)+items[a][0]+' '+(bag[a]||0)+'/'+q+'</div>').join('')+'</div><small>표시한 재료가 소모돼요.</small>'+button(ok?'run':'refill',ok?'제작 시작':'부족한 재료 채집하기','btn')
 }}
 app.innerHTML='<header><div class="group logo">'+img('bag',56)+'<div><h1>몽글포켓</h1><div class="sub">MONGLE POCKET</div></div></div><div class="tools"><div class="stat">'+img('coin',30)+coins+'</div>'+button('motion',motion?'✦':'Ⅱ','ico','title="동작 줄이기" aria-label="동작 줄이기" aria-pressed="'+!motion+'"')+button('history','☷','ico','aria-label="획득 기록"')+button('exit','×','ico','aria-label="닫기"')+'</div></header><nav>'+tabs.map((a,i)=>button('tab:'+i,img(tabicons[i],35)+a,i===tab?'on':'','aria-pressed="'+(tab===i)+'"')).join('')+'</nav><div class="content"><div class="left">'+left+'</div><div class="right '+(!tab?'detail':'')+'">'+right+'</div></div>';
 if($('.grid'))$('.grid').scrollTop=prevGrid
 if($('.right .list'))$('.right .list').scrollTop=prevList
 if(tab){let board=$('.scene canvas'),v=scenery(theme,true);board.width=v.width;board.height=v.height;board.getContext('2d').drawImage(v,0,0)}
 foot.innerHTML=button('settings','⚙ 설정 · 프리셋')+'<div class="group">'+themes.map((t,i)=>button('theme:'+i,t.name,theme===i?'on':'','aria-pressed="'+(theme===i)+'"')).join('')+'</div>'+button('mix','✎ 몽글 공방','','aria-label="몽글 공방"')
}
function modal(html,cls=''){
 stopReveal()
 let isOpen=!!layer.innerHTML;layer.innerHTML='<div class="dialog panel '+cls+'">'+button('close','×','close','aria-label="닫기"')+html+'</div>';root.querySelector('main').inert=true;if(!isOpen)layer.querySelector('button').focus()
}
function close(){stopReveal();layer.innerHTML='';$('main').inert=false}
