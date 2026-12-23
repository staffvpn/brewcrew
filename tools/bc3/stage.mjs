import * as T from 'three'
import { group, makeCup, makeMachine, makePitcher, trayY, trayEnd, headX, lip, part, finish, milk, water } from './models.mjs'
import { surface, clamp, barZ } from './shift.mjs'
import { texture, buildBar, illuminate, contact } from './bar.mjs'

const pi=Math.PI, tau=pi*2
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const coffee=finish('Extraction',0x8b3e0c,.24)
const streamMat={foam:milk,water,coffee}
const disc=new T.CircleGeometry(1,64)

function crema(art) {
  return texture(256,256,c=>{
    const bg=c.createRadialGradient(120,133,0,128,128,129)
    bg.addColorStop(0,art?'#f2b461':'#743113');bg.addColorStop(.82,art?'#cc7124':'#b75d1d')
    bg.addColorStop(.945,'#ec9e43');bg.addColorStop(1,'#873804')
    c.fillStyle=bg;c.fillRect(0,0,256,256)
    c.lineWidth=2
    for(let i=0;i<12;i++){
      c.strokeStyle=i%2?'#ffe0aa5a':'#913e0844'
      c.beginPath();c.arc(126,125,118-i*3,i,tau*.62+i);c.stroke()
    }
    for(let i=0;i<390;i++){
      const a=i*2.38,r=126-(i%31)**2*.026
      c.fillStyle=i%3?'#feeeac80':'#83340988'
      c.beginPath();c.arc(128+Math.cos(a)*r,128+Math.sin(a)*r,.76+Math.sin(i)**4*1.12,0,tau);c.fill()
    }
    if(!art)return
    for(let i=0;i<9;i++){
      c.save()
      c.translate(128,110+i*.6);c.scale(1-i*.071,1-i*.067)
      c.fillStyle=i%2?'#e09c57':'#fff1cf'
      c.beginPath();c.moveTo(0,104)
      c.bezierCurveTo(-20,79,-95,66,-95,-1)
      c.bezierCurveTo(-95,-64,-23,-69,0,-8)
      c.bezierCurveTo(23,-69,95,-64,95,-1)
      c.bezierCurveTo(95,66,20,79,0,104)
      c.fill();c.restore()
    }
    c.fillStyle='#fff5dc'
    c.beginPath();c.moveTo(-1+128,211);c.lineTo(124,111);c.lineTo(131,114);c.fill()
  })
}
function vapor(){
  return texture(64,128,c=>{
    c.filter='blur(5px)'
    c.strokeStyle='#fff5eb';c.lineWidth=10;c.beginPath();c.moveTo(29,118)
    c.bezierCurveTo(67,74,-1,77,32,16);c.stroke()
  })
}
// Continuous skin over the individual, ballistically simulated volume packets.
function streamMesh(g){
  const seg=9, cap=48,geo=new T.BufferGeometry(),idx=[]
  const pos=new T.BufferAttribute(new Float32Array(cap*seg*3),3).setUsage(T.DynamicDrawUsage)
  const normals=new T.BufferAttribute(new Float32Array(cap*seg*3),3)
  for(let i=0;i<cap;i++)for(let j=0;j<seg;j++){
    const a=i*seg+j,b=i*seg+(j+1)%seg,t=tau*j/seg
    normals.setXYZ(a,Math.cos(t),0,Math.sin(t))
    if(i<cap-1)idx.push(a,a+seg,b,b,a+seg,b+seg)
  }
  geo.setIndex(idx);geo.setAttribute('position',pos);geo.setAttribute('normal',normals)
  const tube=part(g,geo,milk)
  tube.castShadow=false;tube.frustumCulled=false
  return s=>{
    const count=Math.min(cap,s.packets.length)
    tube.visible=count>1
    if(!tube.visible)return
    tube.material=streamMat[s.packets[0].kind]
    for(let i=0;i<count;i++){
      const d=s.packets[i]
      const r=clamp(Math.sqrt(d.vol/-d.vy)*3.95,.009,.087)
      for(let j=0;j<seg;j++){
        const t=tau*j/seg
        pos.setXYZ(i*seg+j,d.x+r*Math.cos(t),d.y,d.z+r*Math.sin(t))
      }
    }
    geo.setDrawRange(0,(count-1)*seg*6)
    pos.needsUpdate=true
  }
}
function pitcherFill(g) {
  const geo=new T.BufferGeometry(),idx=[]
  const attr=new T.BufferAttribute(new Float32Array(41*6),3).setUsage(T.DynamicDrawUsage)
  for(let i=0;i<80;i+=2)idx.push(i,i+1,i+2,i+2,i+1,i+3)
  geo.setAttribute('position',attr);geo.setIndex(idx)
  const mat=milk.clone();mat.side=T.DoubleSide
  const liquid=part(g,geo,mat)
  liquid.frustumCulled=false;liquid.castShadow=false
  return s=>{
    const slope=Math.tan(s.angle)
    // The milk stays horizontal in world space. Its footprint narrows as the
    // inclined fluid plane intersects the bottom and the tapered sidewall.
    const h=Math.min(.975-.16*s.level,lip[1]-slope*lip[0])
    const lo=slope>.001?Math.max(-.61,(.065-h)/slope):-.55
    const hi=s.angle>.52?.785:.542
    for(let i=0;i<=40;i++){
      const x=lo+(hi-lo)*i/40,y=h+slope*x
      const rad=clamp(.662-.112*y,.531,.636)
      const z=Math.sqrt(Math.max(0,rad*rad-x*x))
      const spout=s.angle>.52&&x>.5?Math.max(.009,.065*(hi-x)/.28):0
      const width=Math.max(z,spout)
      attr.setXYZ(i*2,x,y,-width);attr.setXYZ(i*2+1,x,y,width)
    }
    attr.needsUpdate=true;geo.computeVertexNormals()
    mat.color.copy(s.order?.recipe.addition==='Вода'?water.color:milk.color)
  }
}
function visuals(parent,side,maps) {
  const cup=makeCup(side)
  parent.add(cup)
  const pool=part(cup,disc,new T.MeshStandardMaterial({map:maps.crema,roughness:.41}))
  const heart=part(cup,disc,new T.MeshStandardMaterial({map:maps.art,transparent:true,roughness:.42,depthWrite:false}))
  for(const m of [pool,heart]){m.rotation.x=-pi/2;m.castShadow=false}
  const steam=[]
  for(let i=0;i<3;i++){
    const puff=new T.Sprite(new T.SpriteMaterial({map:maps.steam,transparent:true,depthWrite:false}))
    cup.add(puff);steam.push(puff)
  }
  const holder=group('Pitch axis',parent)
  holder.rotation.y=side===1?pi:0
  const pivot=group('Pour',holder)
  const pot=makePitcher()
  pivot.add(pot)
  pot.position.set(-lip[0],-lip[1],0)
  const fillJug=pitcherFill(pot)
  const cupShadow=contact(parent,0,0,0,2.24,1.97)
  const potShadow=contact(parent,0,0,0,2.62,2.42)
  const stream=streamMesh(parent)
  const drops=new T.InstancedMesh(new T.SphereGeometry(.031,7,5),new T.MeshStandardMaterial({roughness:.24}),28)
  drops.frustumCulled=false
  parent.add(drops)
  const temp=new T.Object3D()
  const stain=part(parent,disc,new T.MeshStandardMaterial({color:0xf5dcbc,roughness:.21,transparent:true,opacity:.84}))
  stain.rotation.x=-pi/2;stain.castShadow=false
  function draw(s,time,home){
    const p=s.body.position
    cup.position.set(p.x,p.y-.51,p.z+3.12*s.offset*s.offset)
    cup.scale.setScalar(1-Math.pow(s.offset,4))
    const tray=p.z<trayEnd+.5
    cupShadow.position.set(p.x,(tray?trayY:.011)+.016,cup.position.z)
    cupShadow.material.opacity=(1-s.offset)*.94/(1+Math.abs(cup.position.y-cupShadow.position.y)*2.2)
    const surf=surface(s.level)
    pool.visible=s.level>.001
    const milkDrink=s.order?.recipe.addition==='Молоко'
    heart.visible=pool.visible&&milkDrink&&s.level>.26
    if(pool.visible){
      const level=surf.h+Math.sin(time*30)*s.ripple*.3
      pool.position.y=level;heart.position.y=level+.006
      for(const obj of [pool,heart]){
        obj.scale.setScalar(surf.r+.008)
        obj.rotation.y=-s.wave
        obj.rotation.x=-pi/2+Math.cos(time*27)*s.ripple
      }
      heart.material.opacity=clamp((s.level-.26)/.32,0,1)
      heart.rotation.z=clamp((.54-s.level)*4.1,0,2)
    }
    steam.forEach((o,i)=>{
      const f=(i/3+time*.71)%1
      o.visible=s.level>.075
      if(!o.visible)return
      o.position.set((i-1)*.28+.061*Math.sin(6*f+i),surf.h+.37+f*.797,-.05)
      o.scale.set(.43+.267*f,.731+.55*f,1)
      o.material.opacity=.31*Math.sin(pi*f)
    })
    holder.position.set(s.tip.x,s.tip.y+.011,s.tip.z)
    pivot.rotation.z=-s.angle
    fillJug(s)
    potShadow.position.set(s.tip.x+side*(.795+s.tilt*.812),.016,barZ)
    potShadow.material.opacity=.88-s.handle*.57
    stream(s)
    drops.count=s.drops.length
    s.drops.forEach((d,i)=>{
      temp.position.set(d.x,d.y,d.z)
      temp.scale.set(.96,1+Math.abs(d.vy)*.115,.96)
      temp.updateMatrix()
      drops.setMatrixAt(i,temp.matrix);drops.setColorAt(i,streamMat[d.color].color)
    })
    drops.instanceMatrix.needsUpdate=true
    if(drops.instanceColor)drops.instanceColor.needsUpdate=true
    const spill=s.spilled+s.missed
    stain.visible=spill>.0001
    if(stain.visible){
      stain.position.set(side*headX,.033,barZ)
      stain.scale.set(.38+Math.sqrt(spill)*1.68,.276+Math.sqrt(spill)*1.071,1)
      stain.material.color.copy(milkDrink?milk.color:water.color)
    }
  }
  return {cup,pot,draw}
}
export const titles=['Кофемашина','Зелёная чашка','Мандариновая чашка','Питчер']
export class Stage {
  constructor(canvas) {
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
    this.scene=new T.Scene()
    this.camera=new T.OrthographicCamera(-5,5,5,-5,.1,100)
    illuminate(this.scene,this.renderer)
    this.bar=buildBar()
    this.scene.add(this.bar)
    this.machine=makeMachine()
    this.bar.add(this.machine.g)
    const maps={crema:crema(false),art:crema(true),steam:vapor()}
    this.views=[-1,1].map(side=>visuals(this.bar,side,maps))
    this.spin=group('Turntable',this.scene)
    this.assets=[this.machine.g.clone(),makeCup(-1),makeCup(1),makePitcher()]
    this.bg=this.scene.background
    this.studioBg=texture(256,256,c=>{
      const f=c.createRadialGradient(128,132,10,128,132,168)
      f.addColorStop(0,'#ffefd4');f.addColorStop(1,'#ce9566')
      c.fillStyle=f;c.fillRect(0,0,256,256)
    })
    this.index=-1
    this.resize()
  }
  resize(){
    const w=innerWidth,h=innerHeight,a=w/h
    this.renderer.setPixelRatio(Math.min(1.8,devicePixelRatio,Math.sqrt(1850000/(w*h))))
    this.renderer.setSize(w,h,false)
    const studio=this.index>=0
    this.height=studio?Math.max(7.5,8/a):Math.max(9.89,9.82/a)
    this.width=this.height*a
    const c=this.camera
    Object.assign(c,{left:-this.width/2,right:this.width/2,top:this.height/2,bottom:-this.height/2})
    c.zoom=1;c.updateProjectionMatrix()
    if(studio){
      c.position.set(0,0,24)
      c.lookAt(0,0,0)
    }else{
      const t=a<.8?.512:.409,base=a<.8?1.82:1.816
      c.position.set(0,base+Math.sin(t)*24,1+Math.cos(t)*24)
      c.lookAt(0,base,1)
    }
    c.updateMatrixWorld()
  }
  inspect(index){
    this.index=index
    this.spin.clear()
    this.scene.background=index<0?this.bg:this.studioBg
    this.bar.visible=index<0
    if(index>=0){
      const asset=this.assets[index]
      const bounds=new T.Box3().setFromObject(asset)
      const wrap=group('Centre',this.spin)
      wrap.position.copy(bounds.getCenter(vec())).negate()
      wrap.add(asset)
      this.spin.scale.setScalar(Math.min(6.66/bounds.getSize(vec()).x,4.54/bounds.getSize(vec()).y))
      this.spin.rotation.order='XYZ'
      this.spin.rotation.set(.29,-.385,0)
    }
    this.resize()
  }
  hit(x,y){
    const targets=[]
    this.views.forEach(({cup,pot},i)=>{
      for(const obj of [cup,pot]){
        const projected=obj.localToWorld(vec(0,.62,0)).project(this.camera)
        const dx=x-(projected.x+1)*innerWidth/2,dy=y-(1-projected.y)*innerHeight/2
        const distance=Math.hypot(dx,dy)
        if(distance<Math.max(29,innerWidth/this.width*1.27))targets.push({distance,i,pot:obj===pot})
      }
    })
    return targets.sort((a,b)=>a.distance-b.distance)[0]
  }
  draw(game,home){
    if(this.index<0){
      const t=game.time
      this.machine.needle.rotation.z=1.89-game.pressure*(3.36+Math.sin(t*39)*.059)
      game.lanes.forEach((lane,i)=>{
        this.views[i].draw(lane,t,home)
        const lamp=this.machine.lamps[i].material
        lamp.emissive.setHex(lane.phase==='serve'?0x46fe78:lane.phase==='brew'?0xff4902:0xff9700)
        lamp.emissiveIntensity=lane.phase==='idle'?.48:1.8+Math.sin(t*9)*1.6
      })
    }
    this.renderer.render(this.scene,this.camera)
  }
}
