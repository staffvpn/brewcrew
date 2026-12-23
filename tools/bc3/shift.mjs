import { World, Vec3, Body, Box, Cylinder } from 'cannon-es'
import { headX, headZ, trayEnd, trayY, cupH, rimR, nozzleY, lip } from './models.mjs'

export const fixed=1/120, shiftTime=90, tolerance=.096, barZ=3.02, gravity=98.1
export const menu=[
  {name:'Капучино',addition:'Молоко',target:.63,price:240},
  {name:'Американо',addition:'Вода',target:.78,price:180},
  {name:'Латте',addition:'Молоко',target:.89,price:260}
]
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const approach=(a,b,speed)=>a+(b-a)*(1-Math.exp(-speed*fixed))

// Invert a table of frustum volumes rather than treating the bowl as a cylinder.
const profile=[[.156,0],[.158,.19],[.177,.37],[.219,.482],[.292,.57],[.42,.663],[.57,.73],[.76,.769],[.94,.773],[1.009,rimR]]
const radii=[],heights=[]
let volume=0
for(let i=1;i<profile.length;i++){
  const [h0,r0]=profile[i-1],[h1,r1]=profile[i]
  for(let j=0;j<32;j++){
    const r=r0+(r1-r0)*j/32
    radii.push(r);heights.push(h0+(h1-h0)*j/32)
    volume+=r*r*(h1-h0)/32
  }
}
const inverse=[]
for(let i=0,v=0,j=0;i<=256;i++){
  while(j<radii.length-1&&v<i/256*volume){
    v+=radii[j]**2*(heights[j+1]-heights[j]);j++
  }
  inverse.push({r:radii[j],h:heights[j]})
}
export function surface(level){return inverse[Math.round(clamp(level,0,1)*256)]}

function block(world,x,y,z,w,h,d){
  world.addBody(new Body({type:Body.STATIC,position:new Vec3(x,y,z),shape:new Box(new Vec3(w/2,h/2,d/2))}))
}
function lane(world,side){
  // Keep the cup upright in the barista's grip. Its bowl still collides with
  // the tray, counter, other cup and side stops, including during a drag.
  const body=new Body({mass:.29,fixedRotation:true,linearDamping:.17,
    shape:new Cylinder(.83,.645,cupH,16),position:new Vec3(side*headX,trayY+cupH/2+.001,headZ)})
  body.addShape(new Box(new Vec3(.241,.26,.085)),new Vec3(1.036*side,.066,0))
  const jug=new Body({type:Body.KINEMATIC,shape:new Cylinder(.548,.665,1.28,16)})
  world.addBody(body)
  world.addBody(jug)
  return {body,jug,side,phase:'idle',age:0,order:null,level:0,tilt:0,flow:0,
    tip:{x:side*(headX+1.28),y:1.33,z:barZ},angle:0,handle:0,down:false,
    aim:0,strength:1,drag:null,packets:[],drops:[],ripple:0,wave:0,waveV:0,
    missed:0,spilled:0,emitted:0,result:'',offset:0}
}
function change(s,phase){s.phase=phase;s.age=0}
function spray(s,x,y,z,n,color,force=1){
  for(let i=0;i<n&&s.drops.length<28;i++){
    const a=i*2.4+s.age*37,f=force*(.57+.43*Math.cos(i*2.76))
    s.drops.push({x,y,z,vx:Math.sin(a)*f*4,vz:Math.cos(a)*f*4,vy:force*3.8+f*2,t:0,color})
  }
}
function spill(s,amount){
  s.spilled+=amount
  const p=s.body.position
  const dir=s.wave>0?1:-1
  spray(s,p.x+dir*.816,p.y+cupH/2,p.z,6,'foam',1.49)
}
function propel(s){
  // A damped virtual hand follows the finger. After release, Y is ballistic.
  const {position:p,velocity:v}=s.body
  const t=s.side*headX
  let x=t,z=headZ,y
  if(s.phase==='pull'){
    const u=clamp(s.age/.42,0,1)
    z=headZ+(barZ-headZ)*u*u*(3-2*u)
    if(p.z<trayEnd+.85)y=trayY+cupH/2+.148*Math.sin(pi*clamp(u,.12,.82))+.06
  }else if(['pour','serve','done'].includes(s.phase)){
    z=barZ
    if(s.drag){
      x=s.side*clamp(s.side*s.drag.x,.64,2.78)
      y=cupH/2+s.drag.height
    }else if(Math.abs(p.x-x)>.045){
      // Lift the foot just off the counter until centred, then let it settle.
      y=cupH/2+.074
    }
  }
  const old=v.x
  v.x+=clamp(265*(x-p.x)-31*v.x,-140,140)*fixed
  v.z+=clamp(514*(z-p.z)-44*v.z,-152,152)*fixed
  if(y!==undefined)v.y+=clamp(476*(y-p.y)-36*v.y+gravity,-50,157)*fixed
  s.waveV+=-(v.x-old)*.49
  if(s.phase==='pull'&&p.y<cupH/2+.035&&v.y<-1.5)s.ripple=.06
}
const pi=Math.PI,zAxis=new Vec3(0,0,1)

function drive(s){
  const open=s.down&&s.phase==='pour'
  const aim=open?s.strength:0
  s.tilt=approach(s.tilt,aim,open?15:23)
  s.angle=s.tilt*1.04
  const reach=clamp(s.tilt/.56,0,1)
  const atRest=s.phase==='pour'||s.phase==='serve'||s.phase==='pull'
  s.handle=approach(s.handle,atRest?1:0,12)
  const x=s.side*(headX+1.28-1.047*reach)
  s.tip.x=x+s.aim*reach
  s.tip.y=1.33+.29*s.handle+reach*.405+.265*Math.sin(pi*reach)
  s.tip.z=barZ
  // The collision shell shares the same local pivot at the spout as the model.
  s.jug.quaternion.setFromAxisAngle(zAxis,s.side*s.angle)
  s.jug.position.set(
    s.tip.x+s.side*(lip[0]*Math.cos(s.angle)+(lip[1]-.64)*Math.sin(s.angle)),
    s.tip.y+lip[0]*Math.sin(s.angle)-(lip[1]-.64)*Math.cos(s.angle),
    barZ)
  s.jug.aabbNeedsUpdate=true
  // The lip starts flowing only once the free surface reaches the spout.
  const head=Math.max(0,Math.sin(s.angle)-.494)
  s.flow=approach(s.flow,1.22*head,32)
  if(s.phase==='brew' && s.age<=1.92+1e-8){
    const quantity=.239*fixed/1.92
    s.packets.push({x:s.side*headX,y:nozzleY,z:headZ,vx:0,vy:-1.64,vol:quantity,kind:'coffee'})
    s.emitted+=quantity
  }else if(s.phase==='pour'&&s.flow>.007){
    const quantity=s.flow*fixed
    const kind=s.order.recipe.addition==='Вода'?'water':'foam'
    s.packets.push({x:s.tip.x,y:s.tip.y,z:s.tip.z,vx:-s.side*(1.51+head),vy:-1.01,vol:quantity,kind})
    s.emitted+=quantity
  }
}
function liquids(s){
  const {position:p}=s.body,low=p.y-cupH/2,high=low+cupH
  const surf=low+surface(s.level).h
  let remaining=0
  for(const d of s.packets){
    d.x+=d.vx*fixed
    d.y+=fixed*(d.vy-.5*gravity*fixed)
    d.vy-=gravity*fixed
    if(d.y<=high&&d.inside===undefined){
      d.inside=(d.x-p.x)**2+(d.z-p.z)**2<rimR**2
    }
    if(d.inside&&d.y<=surf){
      s.level+=d.vol
      s.waveV+=d.vol*(p.x-d.x)*51
      s.ripple=Math.min(.031,s.ripple+d.vol*.56)
      if(++s.dropCount%9===0)spray(s,d.x,surf,d.z,2,d.kind,.73)
    }else if(!d.inside&&d.y<.035){
      s.missed+=d.vol
      if(++s.dropCount%4===0)spray(s,d.x,.02,d.z,4,d.kind)
    }else s.packets[remaining++]=d
  }
  s.packets.length=remaining
  remaining=0
  for(const d of s.drops){
    d.t+=fixed;d.vy-=gravity*fixed;d.x+=d.vx*fixed;d.y+=d.vy*fixed;d.z+=d.vz*fixed
    if(d.t<.49&&d.y>0&&(d.vy>0||d.y>=surf||(d.x-p.x)**2+(d.z-p.z)**2>rimR**2))s.drops[remaining++]=d
  }
  s.drops.length=remaining
  s.ripple*=Math.exp(-5*fixed)
  s.waveV-=(s.wave*268+s.waveV*8.8)*fixed
  s.wave=clamp(s.wave+s.waveV*fixed,-.19,.19)
  const excess=surface(s.level).h+Math.abs(s.wave)*.74-1.033
  if(s.level>0&&excess>.005) {
    const loss=Math.min(s.level,excess*.102)
    s.level-=loss
    spill(s,loss)
  }
}
export class Shift {
  constructor(signal=()=>{},random=Math.random){
    this.signal=signal;this.random=random
    this.world=new World({gravity:new Vec3(0,-gravity,0)})
    const w=this.world
    w.defaultContactMaterial.restitution=.075
    w.defaultContactMaterial.friction=.17
    w.solver.iterations=8
    block(w,0,-.3,1,14,.6,12)
    block(w,0,trayY/2,trayEnd-1.8,7.56,trayY,3.6)
    block(w,0,2.15,-1.36,7.76,3.02,1.31)
    for(const x of [-3.87,3.87])block(w,x,.642,3.04,.24,1.28,2.55)
    this.lanes=[lane(w,-1),lane(w,1)]
    this.restart()
  }
  restart(practice=false){
    Object.assign(this,{time:0,rest:0,next:4.75,cash:0,lost:0,served:0,count:0,queue:[],over:false,practice,pressure:0})
    for(const s of this.lanes)this.resetCup(s)
    this.order();this.order()
  }
  resetCup(s){
    Object.assign(s,{order:null,level:0,flow:0,tilt:0,aim:0,strength:1,drag:null,down:false,
      missed:0,spilled:0,emitted:0,dropCount:0,ripple:0,wave:0,waveV:0,offset:0})
    s.body.position.set(s.side*headX,trayY+cupH/2+.001,headZ)
    s.body.velocity.setZero()
    s.body.mass=.29;s.body.updateMassProperties()
    s.packets.length=0;s.drops.length=0
    change(s,'idle')
    drive(s)
  }
  order(){
    if(this.queue.length>=4){this.lost++;this.signal('lost');return}
    const id=++this.count,idx=id<=3?id-1:Math.floor(this.random()*3)
    const life=this.practice?Infinity:Math.max(9.6,18-this.time*.104)
    this.queue.push({id,recipe:menu[idx],life,when:this.time})
    if(id>2)this.signal('ticket')
  }
  press(s){
    if(this.over||s.down)return
    switch(s.phase){
      case 'idle':
        if(!this.queue.length)return
        s.order=this.queue.shift()
        if(this.practice)this.order()
        change(s,'brew');this.signal('brew')
        break
      case 'pour':
        s.down=true;s.strength=1;s.aim=0
        break
      case 'serve':{
        const ok=Math.abs(s.level-s.order.recipe.target)<=tolerance
        this.finish(s,ok?'paid':'waste')
        break
      }
    }
  }
  finish(s,status){
    if(status==='paid'){
      this.cash+=s.order.recipe.price;this.served++
      s.result='+'+s.order.recipe.price+' ₽'
    }else{
      this.lost++
      s.result=status==='spill'?'Перелив':'Слито'
    }
    this.signal(status)
    s.down=false;s.drag=null
    change(s,'done')
  }
  tick(){
    this.time+=fixed
    if(!this.practice){
      if(this.time>=shiftTime-1e-8){
        this.over=true;this.time=shiftTime
        this.signal('end');return
      }
      while(this.queue.length&&this.time-this.queue[0].when>=this.queue[0].life){
        this.queue.shift();this.lost++;this.signal('lost')
      }
      if(this.time>=this.next){
        this.order()
        this.next+=Math.max(1.53,4.93-this.time*.048)
      }
    }
    if(this.lanes.every(s=>s.phase==='idle'&&s.age>.5)){
      this.pressure=0
      return
    }
    let load=0
    for(const s of this.lanes){
      s.age+=fixed
      propel(s);drive(s)
      if(s.phase==='brew')load+=.5
    }
    this.pressure=approach(this.pressure,load,6)
    this.world.step(fixed)
    for(const s of this.lanes){
      liquids(s)
      if(Math.abs(s.body.mass-(.29+s.level*.32))>.012){
        s.body.mass=.29+s.level*.32;s.body.updateMassProperties()
      }
      switch(s.phase){
        case 'brew':
          if(s.age>=2.12)change(s,'pull')
          break
        case 'pull':
          if(s.age>.72){change(s,'pour');this.signal('ready')}
          break
        case 'pour':
          if(s.level>=1){
            spill(s,Math.max(.015,s.level-1))
            s.level-=Math.max(.015,s.level-1)
            this.finish(s,'spill')
          }else if(!s.down&&!s.packets.length&&s.flow<.007&&s.tilt<.03&&s.level>=s.order.recipe.target-tolerance){
            change(s,'serve')
            this.signal('filled')
          }
          break
        case 'done':
          s.offset=clamp((s.age-.21)/.52,0,1)
          if(s.age>.744)this.resetCup(s)
          break
      }
    }
  }
  advance(seconds){
    this.rest+=clamp(seconds,0,shiftTime)
    while(this.rest+1e-9>=fixed&&!this.over){
      this.rest-=fixed
      this.tick()
    }
  }
}
