import * as T from 'three'
import {batch,box,brass,cream,cyl,finish,group,lathe,oval,part,pipe,ring,steel} from './models.mjs'
const pi=Math.PI
export function texture(width,height,paint){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  paint(canvas.getContext('2d'),width,height)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}
// Procedural HDR reflection cards for the enamel, chrome and milk pitcher.
function studioHDR(){
  const w=512,h=256,data=new Uint16Array(w*h*4)
  const half=T.DataUtils.toHalfFloat
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const v=y/h,u=x/w
    const upper=v>.5
    let value=upper?.42+.33*v:.12+v*.36
    let blue=upper?.95:.55
    if((u>.561&&u<.595||u>.602&&u<.625)&&v>.304&&v<.754){value=5;blue=1.14}
    if(u>.823&&u<.91&&v>.43&&v<.81)value=4.7
    if(u>.695&&u<.714&&v>.37&&v<.694)value=2.35
    if(v>.8&&v<.905&&u>.196&&u<.89)value=3.3
    if(v>.48&&v<.52||u>.746&&u<.78&&v>.37&&v<.725)value=.045
    if(u>.192&&u<.227&&v>.525&&v<.845)value=4.0
    const i=4*(x+y*w)
    data[i]=half(value*1.1);data[i+1]=half(value*.955);data[i+2]=half(value*blue);data[i+3]=half(1)
  }
  const env=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType)
  env.mapping=T.EquirectangularReflectionMapping
  env.needsUpdate=true
  return env
}
export function illuminate(scene,renderer) {
  scene.environment=studioHDR()
  scene.environmentIntensity=.47
  scene.background=new T.Color(0x254a3d)
  scene.add(new T.HemisphereLight(0xfff4ee,0xffb584,.29))
  const key=new T.DirectionalLight(0xffecd0,2.11)
  key.position.set(-5,9,4)
  key.castShadow=true
  key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:25})
  key.shadow.bias=-.00023
  key.shadow.normalBias=.021
  key.shadow.radius=4
  key.shadow.camera.updateProjectionMatrix()
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.enabled=true
  scene.add(key)
  const rim=new T.DirectionalLight(0xffd0a2,1.33)
  rim.position.set(4,4,-5)
  scene.add(rim)
  const soft=new T.DirectionalLight(0xd6ebff,.39)
  soft.position.set(4,1,5)
  scene.add(soft)
  renderer.toneMapping=T.NeutralToneMapping
  renderer.toneMappingExposure=1.03
}
let shadow
export function contact(parent,x,y,z,w,d,opacity=.6){
  shadow??=texture(128,128,c=>{
    const grad=c.createRadialGradient(64,64,0,64,64,64)
    grad.addColorStop(0,'#1f0a04');grad.addColorStop(.36,'#220a03d0');grad.addColorStop(.7,'#3117004a');grad.addColorStop(1,'#35150000')
    c.fillStyle=grad;c.fillRect(0,0,128,128)
  })
  const mesh=part(parent,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shadow,transparent:true,opacity,depthWrite:false}),x,y,z)
  mesh.rotation.x=-pi/2
  mesh.receiveShadow=mesh.castShadow=false
  return mesh
}
function randomSequence(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}
function timber(){
  const rand=randomSequence(454)
  const tex=texture(1024,1024,(c,w,h)=>{
    for(let p=0;p<8;p++){
      const y=p*128
      const ramp=c.createLinearGradient(0,y,0,y+128)
      ramp.addColorStop(0,'#a15b32');ramp.addColorStop(.023,'#eca764');ramp.addColorStop(.065,'#d79257')
      ramp.addColorStop(.76,p%2?'#ce8248':'#da8e51')
      ramp.addColorStop(.96,'#cc7c41');ramp.addColorStop(1,'#ad6638')
      c.fillStyle=ramp;c.fillRect(0,y,w,128)
      for(let j=0;j<235;j++){
        const x=rand()*w,a=rand()*128+y
        c.strokeStyle=rand()>.45?'rgba(126,51,17,.13)':'rgba(255,222,143,.16)'
        c.lineWidth=rand()*1.8
        c.beginPath();c.moveTo(x,a)
        c.bezierCurveTo(x-80,a-4*rand(),x-120,a+17*rand()-8,x-210-rand()*330,a)
        c.stroke()
      }
    }
  })
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2,2);tex.anisotropy=4
  return new T.MeshStandardMaterial({map:tex,roughness:.43})
}
function backsplash(g) {
  const tex=texture(1024,1024,(c,w,h)=>{
    c.fillStyle='#22413a';c.fillRect(0,0,w,h)
    const rand=randomSequence(61)
    for(let j=0;j<8;j++)for(let i=-1;i<4;i++){
      const x=i*256+j%2*128,y=j*128
      const f=c.createLinearGradient(0,y,0,y+126)
      f.addColorStop(0,'#89ad91');f.addColorStop(.08,'#45796a');f.addColorStop(.72,'#326958');f.addColorStop(.985,'#245042')
      c.fillStyle=f;c.beginPath();c.roundRect(x+2,y+2,252,124,10);c.fill()
      c.fillStyle='rgba(16,49,47,'+rand()*.35+')';c.fill()
    }
  })
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(5,2.5)
  const wall=part(g,new T.PlaneGeometry(44,22),new T.MeshStandardMaterial({map:tex,roughness:.43}),0,9,-4.85)
  wall.castShadow=false
  const frame=finish('Shelf',0xb96a38,.36)
  const props=group('Pantry',g)
  for(const y of [5.38,8.92]){
    box(props,frame,0,y,-4.043,29,.28,1.57,.065)
    box(props,brass,0,y-.08,-3.25,29,.047,.044,.014,1)
    box(props,cream,0,y-.165,-3.57,29,.055,.162,.022,1)
  }
  const stripe=finish('Sienna',0xc5512d),leaf=finish('Olive',0x658265)
  const tones=[stripe,cream,leaf]
  for(let i=-6;i<=6;i++){
    const h=[1.438,1.79,1.47,1.96][(i+6)%4],x=i*1.51
    const glaze=tones[(i+6)%3]
    const y=5.53
    cyl(props,glaze,x,y+h/2,-4,.625,h,.62,24)
    cyl(props,frame,x,y+h,-4,.647,.149,.653,24)
    cyl(props,brass,x,y+h+.126,-4,.126,.117,.158,24)
    box(props,glaze===cream?leaf:cream,x,y+.55*h,-3.379,.643,.464,.056,.028,1)
    oval(props,brass,x,y+.55*h,-3.337,.099,.139,.019,12).rotation.z=-.48
  }
  batch(props)
}
function succulent(g,x,y,z,scale){
  const flower=group('Jade',g,x,y,z)
  flower.scale.setScalar(scale)
  lathe(flower,cream,0,0,0,[[0,0],[.57,0],[.628,.06],[.815,1.12],[.79,1.18],[.728,1.17],[.64,.88]],32)
  cyl(flower,brass,0,.11,0,.655,.124,.628)
  cyl(flower,finish('Soil',0x41261d),0,1.118,0,.74,.05)
  const greens=[0x2f723a,0x66a035,0xa5bc49].map((n)=>finish('Leaf',n))
  for(let j=0;j<23;j++){
    const a=j*2.4,r=1-j/27,h=j/23
    const l=group('Leaf',flower,0,1.1,0)
    l.rotation.order='YXZ';l.rotation.y=a;l.rotation.x=.15+r*1.23
    oval(l,greens[j%3],0,.718,0,.289,.83+h*.089,.152,12)
  }
}
function grinder(g){
  const walnut=finish('Espresso brown',0x2b1c19),black=finish('Rubber',0x162324)
  const ivory=finish('Oat',0xffdfa0,.26)
  const unit=group('Grinder',g,-5.345,.01,-.4)
  box(unit,black,0,.15,0,2.06,.27,2.675,.132)
  box(unit,ivory,0,1.472,-.484,1.92,2.73,1.566,.297)
  cyl(unit,black,0,2.826,-.304,1.024,.28)
  cyl(unit,brass,0,2.999,-.304,.819,.114)
  cyl(unit,walnut,0,3.92,-.304,1.022,1.621,.688)
  const rand=randomSequence(36)
  for(let row=0;row<9;row++)for(let i=0;i<14;i++){
    const a=(i+row*.38)*pi/14-1.56,r=.692+.039*row
    oval(unit,i%4?walnut:finishBean,r*Math.sin(a),3.18+row*.176+rand()*.068,r*Math.cos(a)-.304,.134,.087,.08,8).rotation.z=rand()*1.9-1
  }
  cyl(unit,black,0,4.827,-.304,1.224,.178)
  cyl(unit,brass,0,4.715,-.304,1.18,.061)
  cyl(unit,steel,0,2.24,.49,.536,.643,.302)
  box(unit,black,0,1.79,.49,.232,.364,.167)
  box(unit,steel,0,1.07,.344,.91,.082,.656)
  oval(unit,brass,0,2.38,.979,.128,.128,.098)
  cyl(unit,steel,0,.585,.601,.478,.672,.347)
}
const finishBean=finish('Roast',0x572d1f,.38)
function bottles(g) {
  const wood=finish('Caddy',0xc47543,.4)
  const dark=finish('Dark',0x293734)
  const flavors=[0x9d381a,0xf99c2e,0x873915]
  box(g,wood,6.56,.252,-1.519,4.451,.497,1.615,.112)
  for(let i=0;i<3;i++){
    const unit=group('Syrup',g,5.146+i*1.39,.384,-1.519)
    const glaze=finish('Syrup',flavors[i],.164,.24)
    lathe(unit,glaze,0,0,0,[[0,0],[.542,0],[.609,.081],[.609,1.722],[.591,1.921],[.535,2.02],[.397,2.14],[.232,2.274],[.218,2.746]],36)
    cyl(unit,cream,0,1.057,0,.614,1.25)
    cyl(unit,brass,0,1.685,0,.617,.053)
    cyl(unit,brass,0,.433,0,.617,.053)
    oval(unit,glaze,0,1.068,.604,.332,.324,.05)
    oval(unit,cream,0,1.07,.657,.113,.181,.02).rotation.z=-.43
    cyl(unit,dark,0,2.712,0,.267,.305)
    cyl(unit,brass,0,3.046,0,.121,.461)
    box(unit,dark,.195,3.318,0,.974,.17,.334,.082)
    cyl(unit,dark,.585,3.217,0,.077,.19)
  }
}
function towel(g,x,z) {
  const unit=group('Cloth',g,x,0,z)
  unit.rotation.y=-.22
  const cloth=finish('Gingham',0xfaedd5,.92)
  for(let i=0;i<3;i++)box(unit,cloth,0,.081+.14*i,0,2.88,.164,2.125,.08)
  for(const d of [-1.02,-.901,.9,1.02])box(unit,finishBean,d,.444,0,.054,.014,1.994,0)
  const spoon=group('Spoon',unit,0,.535,0)
  spoon.rotation.y=.42
  oval(spoon,steel,-.638,.026,0,.474,.071,.302)
  box(spoon,steel,.476,.031,0,1.646,.075,.154,.037)
  oval(spoon,steel,1.047,.031,0,.329,.048,.138)
}
export function buildBar(){
  const g=group('Counter')
  const top=part(g,new T.PlaneGeometry(36,24),timber(),0,0,7.25)
  top.rotation.x=-pi/2;top.castShadow=false
  backsplash(g)
  const props=group('Equipment',g)
  grinder(props)
  bottles(props)
  succulent(props,4.922,0,.729,.956)
  succulent(props,-7.692,0,-.04,1.35)
  towel(props,6.512,3.406)
  const tamper=group('Tamper',props,-5.75,.002,2.846)
  cyl(tamper,steel,0,.163,0,.621,.304)
  cyl(tamper,brass,0,.323,0,.54,.057)
  lathe(tamper,finishBean,0,0,0,[[.399,.31],[.25,.45],[.216,.699],[.314,.849],[.49,.985],[.509,1.131],[.45,1.306],[.294,1.4],[0,1.44]],32)
  const rand=randomSequence(246)
  for(let i=0;i<24;i++){
    const x=(rand()>.5?-1:1)*(3.04+rand()*1.64),z=3.98+rand()*1.13
    const bean=group('Coffee',props,x,.068,z)
    bean.rotation.y=rand()*pi
    oval(bean,finishBean,0,0,0,.155,.074,.103,10)
    box(bean,brass,0,.067,0,.181,.011,.012,0)
    contact(g,x,.008,z,.452,.386)
  }
  const leather=finish('Coaster',0x264941,.84)
  for(const x of [-1.62,1.62]){
    cyl(props,leather,x,.002,3.02,1.016,.016,1.016,64)
    ring(props,brass,x,.008,3.02,.939,.014).rotation.x=pi/2
    const seal=group('Emblem',props,x,.012,3.02)
    seal.rotation.y=-.631
    oval(seal,brass,0,0,0,.182,.012,.291)
    pipe(seal,leather,[[0,.012,-.295],[-.049,.023,-.131],[0,.024,0],[.049,.023,.131],[0,.012,.295]],.018,16)
  }
  batch(props)
  for(const [x,z,w,d] of [[-5.35,0,3.63,4.12],[4.92,.729,2.24,1.864],[6.55,-1.52,6.64,3.4],[-5.75,2.85,2.09,1.92],[6.51,3.42,5.08,3.73],[-7.69,-.04,3.16,2.93]])contact(g,x,.011,z,w,d,.86)
  for(let i=-2;i<=2;i++)contact(g,1.55*i,.013,0,4.09,6.36,.76)
  for(const x of [-3.09,3.09])contact(g,x,.019,1.136,1.57,1.54,.93)
  for(const x of [-1.91,0,1.91])contact(g,x,4.44,-.54,1.98,1.92,.8)
  for(const x of [-1.62,1.62]){
    contact(g,x,.728,-.44,4.45,2.55,.69)
    const upper=contact(g,x,2.91,-.695,5.9,3.57,.87)
    upper.rotation.x=0
  }
  return g
}
