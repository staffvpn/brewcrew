import {Stage,titles} from '../tools/bc3/stage.mjs'
import {Shift,clamp,shiftTime,tolerance} from '../tools/bc3/shift.mjs'

const $=id=>document.querySelector(id)
const canvas=$('canvas')
const fingers=new Map()
let stage,mode='home',dirty=true,muted=false,audio,last=0
// The offline copy is self-contained. Only load the Telegram bridge in a Mini App.
if(location.protocol==='https:'&&location.hash.includes('tgWebApp')){
  const api=document.createElement('script')
  api.src='https://telegram.org/js/telegram-web-app.js'
  api.onload=()=>{
    const tg=window.Telegram?.WebApp
    if(!tg)return
    tg.ready();tg.expand()
    if(tg.isVersionAtLeast('7.7'))tg.disableVerticalSwipes()
    tg.BackButton.onClick(back)
    if(mode!=='home')tg.BackButton.show()
  }
  document.head.append(api)
}
function signal(kind){
  if(muted||!audio||audio.state!=='running')return
  const tones={brew:[176,107],ticket:[725,915],lost:[268,190],ready:[479,620],filled:[695,795],paid:[740,1110],waste:[266,170],spill:[175,88],end:[550,830]}
  for(const [i,f] of tones[kind].entries()){
    const t=audio.currentTime+i*.075
    const o=audio.createOscillator(),g=audio.createGain()
    o.connect(g).connect(audio.destination)
    o.frequency.value=f
    g.gain.setValueAtTime(.0001,t)
    g.gain.exponentialRampToValueAtTime(.062,t+.009)
    g.gain.exponentialRampToValueAtTime(.0001,t+.29)
    o.start(t);o.stop(t+.31)
  }
}
const game=new Shift(signal)
const cards=game.lanes.map((s,i)=>{
  const card=$('#lane').content.firstElementChild.cloneNode(true)
  $('#controls').appendChild(card)
  const btn=card.querySelector('button')
  btn.onpointerdown=e=>handle(e,i,'button')
  btn.onkeydown=e=>{
    if([' ','Enter'].includes(e.key)&&!e.repeat){
      e.preventDefault();advance();game.press(s);dirty=true
    }
  }
  btn.onkeyup=e=>{if([' ','Enter'].includes(e.key))release(s)}
  btn.onblur=()=>{if(![...fingers.values()].some(f=>f.s===s))release(s)}
  return {card,btn,label:card.querySelector('.label'),target:card.querySelector('.target'),fill:card.querySelector('.fill'),ahead:card.querySelector('.ahead')}
})
function text(o,value){if(o.textContent!==value)o.textContent=value}
function hud(){
  const t=Math.ceil(shiftTime-game.time)
  text($('#time'),game.practice?'∞':Math.floor(t/60)+':'+String(t%60).padStart(2,'0'))
  text($('#cash'),game.cash+' ₽')
  const queue=$('#queue')
  while(queue.children.length>game.queue.length)queue.lastChild.remove()
  game.queue.forEach((ticket,i)=>{
    let item=queue.children[i]
    if(!item){
      item=document.createElement('div');item.className='ticket'
      item.innerHTML='<small></small><span></span><i></i>';queue.append(item)
    }
    const life=1-(game.time-ticket.when)/ticket.life
    text(item.children[0],'№ '+ticket.id)
    text(item.children[1],ticket.recipe.name)
    item.classList.toggle('urgent',life<.29)
    item.lastChild.style.transform='scaleX('+life.toFixed(3)+')'
  })
  game.lanes.forEach((s,i)=>{
    const {card,btn,label,target,fill,ahead}=cards[i]
    const recipe=s.order?.recipe
    const bad=s.phase==='serve'&&Math.abs(recipe.target-s.level)>tolerance
    const phase=bad?'bad':s.phase==='idle'&&!game.queue.length?'wait':s.phase
    if(card.dataset.phase!==phase)card.dataset.phase=phase
    text(label,recipe?'№ '+s.order.id+' · '+recipe.name:'Свободно')
    text(btn,{idle:'Взять № '+game.queue[0]?.id,brew:'Эспрессо…',wait:'Ожидание',pull:'Готовим…',pour:recipe?.addition+' · держи',serve:'Выдать',done:s.result,bad:'Слить'}[phase])
    target.style.left=recipe?100*(recipe.target-tolerance)+'%':'0'
    target.style.width=recipe?200*tolerance+'%':'0'
    fill.style.width=100*clamp(s.level,0,1)+'%'
    const inAir=s.packets.reduce((n,d)=>n+(d.inside===false?0:d.vol),0)
    ahead.style.width=100*clamp(s.level+inAir,0,1)+'%'
  })
}
function release(s){s.drag=null;s.down=false;dirty=true}
function screen(next){
  fingers.clear();game.lanes.forEach(release)
  mode=next
  for(const id of ['home','play','studio','popup'])$('#'+id).hidden=id!==mode
  if(next==='popup')$('#play').hidden=false
  const backButton=window.Telegram?.WebApp?.BackButton
  if(next==='home')backButton?.hide()
  else backButton?.show()
  dirty=true;last=performance.now()
}
function home(){
  game.restart()
  if(stage.index!==-1)stage.inspect(-1)
  screen('home')
}
function start(practice){
  if(window.AudioContext){
    audio??=new AudioContext()
    audio.resume().catch(()=>{})
  }
  game.restart(practice)
  screen('play');hud()
}
function pause(){
  if(mode!=='play')return
  const end=game.over
  text($('h1'),end?game.cash+' ₽':'Пауза')
  text($('#popup p'),'Выдано '+game.served+' · Потери '+game.lost)
  text($('#resume'),end?'Ещё смена':'Продолжить')
  screen('popup')
}
function back(){
  if(mode==='play')pause()
  else if(mode==='popup'&&!game.over)screen('play')
  else home()
}
function inspect(i){
  const idx=(i+titles.length)%titles.length
  stage.inspect(idx)
  text($('#prop small'),(idx+1)+' / '+titles.length)
  text($('#prop span'),titles[idx])
  screen('studio')
}
function zoom(by){
  stage.camera.zoom=clamp(by,.65,2.6)
  stage.camera.updateProjectionMatrix()
  dirty=true
}
function advance(){
  if(mode!=='play')return
  const now=performance.now()
  game.advance((now-last)/1000)
  last=now
  if(game.over){hud();pause()}
}
function handle(e,i,type){
  if(mode!=='play'||e.button!==0)return
  advance()
  const s=game.lanes[i]
  if(game.over||[...fingers.values()].some(a=>a.s===s&&a.type===type))return
  const drag=s.phase==='pour'&&type==='cup'
  if(!drag&&s.down)return
  e.currentTarget.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,{s,type,x:e.clientX,y:e.clientY,cup:s.body.position.x,drag})
  if(drag)s.drag={x:s.body.position.x,height:.16}
  else game.press(s)
  dirty=true
}
canvas.onpointerdown=e=>{
  if(mode==='studio'){
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  }else if(mode==='play'){
    const hit=stage.hit(e.clientX,e.clientY)
    if(hit&&(!hit.pot||game.lanes[hit.i].phase==='pour'))handle(e,hit.i,hit.pot?'jug':'cup')
  }
}
window.onpointermove=e=>{
  const f=fingers.get(e.pointerId)
  if(!f)return
  const dx=e.clientX-f.x,dy=e.clientY-f.y
  if(mode==='studio'){
    const other=[...fingers.values()].find(v=>v!==f)
    if(other){
      const dist=(x,y)=>Math.max(5,Math.hypot(other.x-x,other.y-y))
      zoom(stage.camera.zoom*dist(e.clientX,e.clientY)/dist(f.x,f.y))
    }else{
      stage.spin.rotation.y+=dx*.011
      stage.spin.rotation.x=clamp(stage.spin.rotation.x+dy*.011,-pi/2,pi/2)
    }
    f.x=e.clientX;f.y=e.clientY
  }else if(mode==='play'){
    advance()
    const unit=stage.width/innerWidth
    if(f.drag&&f.s.phase==='pour'){
      f.s.drag={x:f.cup+dx*unit,height:clamp(.16-dy*unit,.05,.39)}
    }else if(f.type==='jug'&&f.s.down){
      f.s.aim=clamp(dx*unit,-1.23,1.23)
      f.s.strength=clamp(1-dy*unit*.3,.48,1.21)
    }
  }
  dirty=true
}
const pi=Math.PI
function releaseFinger(e){
  const f=fingers.get(e.pointerId)
  if(!f)return
  fingers.delete(e.pointerId)
  if(!f.s)return
  advance()
  if(f.drag)f.s.drag=null
  else f.s.down=false
  dirty=true
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])addEventListener(event,releaseFinger)
canvas.onwheel=e=>{if(mode==='studio')zoom(stage.camera.zoom*Math.exp(-e.deltaY*.0015))}
$('#start').onclick=()=>start(false)
$('#practice').onclick=()=>start(true)
$('#models').onclick=()=>inspect(0)
$('#prev').onclick=()=>inspect(stage.index-1)
$('#next').onclick=()=>inspect(stage.index+1)
$('#close').onclick=home
$('#zoom').onclick=()=>zoom(stage.camera.zoom>1.1?1:1.55)
$('#audio').onclick=()=>{
  muted=!muted
  $('#audio use').setAttribute('href',muted?'#muted':'#speaker')
  $('#audio').setAttribute('aria-pressed',String(!muted))
}
$('#pause').onclick=pause
$('#resume').onclick=()=>game.over?start(game.practice):screen('play')
$('#back').onclick=home
document.onvisibilitychange=()=>{if(document.hidden)pause()}
window.onblur=pause
window.onkeydown=e=>{if(e.key==='Escape'&&!e.repeat&&mode!=='home')back()}
window.onresize=()=>{stage?.resize();dirty=true}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause()})
canvas.addEventListener('webglcontextrestored',()=>{dirty=true})
function frame(){
  if(mode==='play'){
    advance();hud()
    if(game.lanes.some(s=>s.phase!=='idle'||s.age<.2))dirty=true
  }
  if(dirty){stage.draw(game);dirty=false}
  requestAnimationFrame(frame)
}
try{
  stage=new Stage(canvas)
  frame()
  requestAnimationFrame(()=>$('#loading').hidden=true)
}catch(err){
  console.error(err)
  text($('#loading span'),'Для 3D нужен WebGL 2. Открой в обновлённом браузере.')
}
