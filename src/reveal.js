// Draw only after the worker has committed the receipt. No game state or RNG here.
let stopReveal=()=>{}
function revealReward(receipt){
 const stageEl=$('.result .stage'),prize=$('.result .stage img')
 if(!motion||!stageEl||!prize)return
 const skip=$('[data-action=skipReveal]')
 const {c,g,r,e,b,l,s}=surface(160,92)
 const gather=receipt.kind==='gather',craft=receipt.kind==='craft'
 const shades=gather?['#b4ecbe','#e9ffd0','#62ad83']:craft?['#dcc3ff','#fff2fc','#935adc']:['#ffd493','#fff3c3','#df7158']
 const bits=Object.keys(receipt.spent).slice(0,3).map(k=>{
  const image=document.createElement('img');image.src=url(k);return image
 })
 const prop=sprite(craft?'pot':'capsule')
 const clamp=v=>Math.max(0,Math.min(1,v))
 const stamp=(item,x,y,n)=>{if(item.complete===false||n<1)return;g.drawImage(item,Math.round(x-n/2),Math.round(y-n/2),n,n)}
 let frame=0,prev=-1
 c.setAttribute('aria-hidden','true')
 stageEl.append(c)
 stageEl.classList.add('revealing')
 skip.hidden=false
 const done=()=>{
  win.cancelAnimationFrame(frame)
  c.remove();stageEl.classList.remove('revealing');skip.hidden=true
  stopReveal=()=>{}
 }
 stopReveal=done
 const start=win.performance.now()
 function tick(now){
  if(!c.isConnected||now-start>=1100||!motion)return done()
  frame=win.requestAnimationFrame(tick)
  const t=Math.floor((now-start)/33)
  if(prev===t)return
  prev=t
  r(0,0,160,92,shades[0])
  for(let y=0;y<92;y+=6){
   const w=Math.round(32*Math.sin(y/92*Math.PI))
   r(48-w,y,64+2*w,6,shades[1])
  }
  for(let j=0;j<10;j++)s(7+j*16,6+(j*17)%74,1+(j+t)%3,milk)
  const u=clamp(t/13),v=clamp((t-12)/20)
  e(80,80,22-Math.round(6*Math.sin(v*Math.PI)),3,shades[2])
  if(gather){
   for(let i=0;i<12;i++){
    const x=i*15+2,y=80-(i*13)%8
    l(x,y,x-5,y-7,3,'#3f996d');l(x,y,x+5,y-10,3,'#75c974')
    if(i%3===0)s(x+4,y-11,3,rose)
   }
   if(t<14)stamp(prize,80+Math.round(2*Math.sin(t*1.5)),68-9*u,29)
   for(let i=0;i<6;i++){
    const x=80+(i%2?1:-1)*(12+v*(35+i*5)),y=66-Math.sin(v*Math.PI)*(25+5*i)+28*v
    b(x,y,7,4,1,i%2?'#409464':'#89ca49')
   }
  }else if(craft){
   stamp(prop,80+Math.sin(t*1.7)*1.5,60+38*v,50)
   bits.forEach((item,i)=>{
    const p=clamp((t-i*2)/9)
    const side=i===0?-47:i===1?47:0
    stamp(item,80+side*(1-p),42-25*Math.sin(p*Math.PI)+8*p,Math.round(21*(1-p*p)))
   })
   for(let i=0;i<5;i++){
    const y=44-(t*2+i*9)%42
    e(69+i*6,y,2,2,i%2?milk:'#52deb7')
   }
  }else{
   const y=45-26*Math.abs(Math.cos(u*1.5*Math.PI))*(1-u)
   const dx=Math.round(2*Math.sin(t*1.8))
   g.drawImage(prop,0,0,32,16,56+dx,Math.round(y-24-75*v),48,24)
   g.drawImage(prop,0,16,32,16,56+dx,Math.round(y+50*v),48,24)
  }
  if(t>=12){
   const p=clamp(v*1.9),jump=Math.sin(p*Math.PI)
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6,dist=14+v*54
    s(80+Math.cos(a)*dist,47+Math.sin(a)*dist*.7+12*v*v,Math.round(3-2*v),[gold,rose,milk,shades[2]][i%4])
   }
   stamp(prize,80,46+12*(1-p)-13*jump,Math.round(14+46*p+16*jump))
  }
 }
 tick(start)
}
