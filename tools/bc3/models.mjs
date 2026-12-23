// Dimensions in decimetres. Y is up, +Z faces the barista.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

export const trayY = .72, headX = 1.62, headZ = .6, trayEnd = 1.65, nozzleY = 2.32
export const cupH = 1.02, rimR = .775, lip = [.798, 1.33, 0]
const pi = Math.PI
export function finish(name, color, roughness = .35, metalness = 0) {
  const m = new T.MeshStandardMaterial({color, roughness, metalness})
  m.name = name
  return m
}
const enamel = finish('Pistachio enamel',0x64a68a,.19,.16)
const inset = finish('Celadon',0x375948,.32,.18)
const espresso = finish('Espresso',0x502010,.34)
const teal = finish('Lagoon glaze',0x128676,.2,.08)
const clay = finish('Mandarin glaze',0xeb6432,.21,.07)
export const brass = finish('Champagne brass',0xffb65c,.235,.87)
export const steel = finish('Polished nickel',0xe0dcd8,.17,.94)
const brushed = finish('Satin stainless',0xdedcd8,.31,.86)
export const cream = finish('Vanilla porcelain',0xffead0,.2,.03)
const rubber = finish('Gaskets',0x20191a,.64)
const groove = finish('Drain',0x211e1c,.46,.35)
const beanBrown = finish('Roasted cocoa',0x4c2718,.44)
const paper = finish('Dial porcelain',0xffebc4,.48)
const wood = finish('Oiled walnut',0xb65d32,.36)
wood.vertexColors=true
export const milk = finish('Microfoam',0xfff2d5,.36)
export const water = finish('Spring water',0x95dcee,.17,.25)
export function group(name,parent,x=0,y=0,z=0) {
  const g = new T.Group()
  g.name=name
  parent?.add(g)
  g.position.set(x,y,z)
  return g
}
export function part(g,geo,mat,x=0,y=0,z=0) {
  const m = new T.Mesh(geo,mat)
  m.position.set(x,y,z)
  m.name=mat.name
  m.castShadow=m.receiveShadow=true
  g.add(m)
  return m
}
export function box(g,m,x,y,z,w,h,d,r=.035,n=2) {
  return part(g,r?mergeVertices(new RoundedBoxGeometry(w,h,d,n,r)):new T.BoxGeometry(w,h,d),m,x,y,z)
}
export function cyl(g,m,x,y,z,r,h,b=r,n=40) {
  return part(g,new T.CylinderGeometry(r,b,h,n),m,x,y,z)
}
export function oval(g,m,x,y,z,w,h,d,n=24) {
  const o=part(g,new T.SphereGeometry(1,n,Math.round(n*.6)),m,x,y,z)
  o.scale.set(w,h,d)
  return o
}
export function lathe(g,m,x,y,z,profile,n=56) {
  return part(g,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n),m,x,y,z)
}
export function pipe(g,m,points,r=.04,n=20,sides=10) {
  const path=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)))
  return part(g,new T.TubeGeometry(path,n,r,sides),m)
}
export function ring(g,m,x,y,z,r,t) {
  return part(g,new T.TorusGeometry(r,t,10,64),m,x,y,z)
}
function coin(g,m,x,y,z,r,d) {
  const o=cyl(g,m,x,y,z,r,d,r,48)
  o.rotation.x=pi/2
  return o
}
// Batch stationary details by material, keeping articulated parts separate.
export function batch(root) {
  const map=new Map()
  root.updateWorldMatrix(true,true)
  const base=root.matrixWorld.clone().invert()
  root.traverse(o=>{
    if(!o.isMesh) return
    const m=o.material
    const geo=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(base,o.matrixWorld))
    if(!geo.index) geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i))
    if(!map.has(m))map.set(m,[])
    map.get(m).push(geo)
    o.geometry.dispose()
  })
  root.clear()
  for(const [m,list] of map){
    const geom=mergeGeometries(list)
    geom.computeBoundingSphere()
    part(root,geom,m)
    for(const geo of list)geo.dispose()
  }
  return root
}
function bean(g,x,y,z,r,angle) {
  const mark=group('Bean',g,x,y,z)
  mark.rotation.z=angle
  oval(mark,brass,0,0,0,r*.68,r,.026)
  oval(mark,beanBrown,0,0,.01,r*.60,r*.91,.023)
  pipe(mark,brass,[[0,-r*.96,.022],[-r*.13,-r*.44,.033],[0,0,.034],[r*.11,r*.46,.033],[0,r*.97,.022]],.011,14,6)
}
function cupShape(g,color,side) {
  lathe(g,color,0,0,0,[[0,0],[.425,0],[.46,.012],[.47,.035],[.48,.083],[.56,.135],[.653,.245],[.73,.389],[.79,.542],[.827,.72],[.84,.92],[.839,.99],[.832,1.006]],64)
  lathe(g,cream,0,0,0,[[.832,1.006],[.819,1.018],[.802,cupH],[.783,1.013],[rimR,.998],[.773,.94],[.769,.76],[.73,.57],[.663,.42],[.57,.292],[.482,.219],[.37,.177],[.19,.158],[0,.156]],64)
  ring(g,brass,0,.975,0,.838,.013).rotation.x=pi/2
  ring(g,brass,0,.047,0,.466,.012).rotation.x=pi/2
  const handle=group('Ear',g)
  handle.rotation.y=side===1?0:pi
  pipe(handle,color,[[.77,.79,0],[.945,.876,0],[1.105,.864,0],[1.204,.737,0],[1.186,.568,0],[1.09,.429,0],[.914,.314,0],[.64,.247,0]],.091,36,14)
  oval(handle,color,.79,.784,0,.1,.12,.112)
  oval(handle,color,.69,.269,0,.116,.09,.104)
}
export function makeCup(side) {
  const g=group(side<0?'Lagoon cup':'Mandarin cup')
  cupShape(g,side<0?teal:clay,side)
  const badge=group('Roast',g,0,.612,.803)
  badge.rotation.x=-.22
  bean(badge,-.064,.021,0,.151,-.61)
  bean(badge,.092,-.036,.004,.118,-.69)
  return batch(g)
}
// Pulled stainless rim, folded pouring lip and hollow shell. Spout points along +X.
export function makePitcher() {
  const g=group('Milk pitcher')
  const pts=[[0,0],[.581,0],[.629,.012],[.666,.046],[.679,.11],[.675,.263],[.636,.63],[.568,1.018],[.559,1.198],[.568,1.285],[.561,1.301],[.541,1.297],[.532,1.279],[.524,1.186],[.533,1.015],[.604,.618],[.641,.252],[.644,.117],[.62,.071],[.52,.057],[0,.057]]
  const pot=lathe(g,steel,0,0,0,pts,96)
  const v=pot.geometry.attributes.position
  for(let i=0;i<v.count;i++){
    const q=Math.pow(Math.max(0,v.getX(i)/.54),.5)*Math.exp(-Math.abs(v.getZ(i))*8)
    const t=Math.max(0,(v.getY(i)-.785)/.516)
    v.setXYZ(i,v.getX(i)+q*t*t*.23,v.getY(i)+q*t*.031,v.getZ(i))
  }
  pot.geometry.computeVertexNormals()
  pipe(g,brushed,[[-.537,1.14,0],[-.729,1.215,0],[-.953,1.18,0],[-1.032,1.071,0],[-1.042,.776,0],[-1.005,.467,0],[-.879,.343,0],[-.64,.299,0]],.073,34,12).scale.z=1.54
  for(let j=0;j<4;j++)box(g,brushed,0,.48+j*.154,.662-j*.025,j%2?.098:.178,.015,.014,.005,1)
  return batch(g)
}
function portafilter(g,sign) {
  const x=sign*headX,z=headZ
  const unit=group('Group',g,x,nozzleY,z)
  lathe(unit,steel,0,0,0,[[.095,0],[.151,0],[.169,.028],[.169,.216],[.222,.234],[.39,.247],[.459,.276],[.489,.325],[.489,.49],[.575,.49],[.604,.515],[.604,.721],[.682,.726],[.691,.766],[.69,.83]],56)
  cyl(unit,rubber,0,.004,0,.095,.009)
  cyl(unit,rubber,0,.688,0,.613,.068)
  cyl(unit,brass,0,.539,0,.612,.027)
  const handle=group('Portafilter',unit,0,.444,0)
  handle.rotation.y=sign*.922
  handle.rotation.x=.096
  const spindle=group('Grip',handle)
  spindle.rotation.x=pi/2
  cyl(spindle,steel,0,.651,0,.157,.44,.186)
  cyl(spindle,brass,0,.8,0,.194,.082)
  const points=[[.143,.826],[.18,.846],[.192,.921],[.182,1.014],[.19,1.22],[.227,1.514],[.234,1.635],[.227,1.706],[.207,1.761],[.162,1.781]]
  const grip=lathe(spindle,wood,0,0,0,points,56)
  const p=grip.geometry.attributes.position,col=[]
  for(let i=0;i<p.count;i++){
    const u=Math.atan2(p.getX(i),p.getZ(i))*21+p.getY(i)*1.94
    const grain=.73+.12*Math.sin(u)+.18*Math.sin(3*u+.24)
    col.push(grain,grain*.93,grain*.75)
  }
  grip.geometry.setAttribute('color',new T.Float32BufferAttribute(col,3))
  cyl(spindle,brass,0,1.785,0,.148,.051,.173)
  oval(spindle,brass,0,1.81,0,.148,.029,.148)
}
function gauge(g) {
  const dial=group('Manometer',g,0,3.762,1.101)
  coin(dial,inset,0,0,-.08,.633,.206)
  coin(dial,brass,0,0,.032,.59,.088)
  coin(dial,paper,0,0,.086,.528,.026)
  ring(dial,brass,0,0,.085,.555,.046)
  ring(dial,espresso,0,0,.1,.51,.008)
  for(let i=-15;i<=15;i++){
    const theta=i*2.23/15,large=i%5===0,r=large?.413:.442
    const bar=box(dial,i>=12?clay:rubber,Math.sin(theta)*r,Math.cos(theta)*r,.104,large?.025:.013,large?.118:.059,.009,0)
    bar.rotation.z=-theta
  }
  for(const a of [0,pi/2,pi,pi*1.5]){
    const x=.555*Math.sin(a),y=.555*Math.cos(a)
    oval(dial,brass,x,y,.13,.039,.039,.016,10)
    box(dial,espresso,x,y,.145,.048,.009,.004,0).rotation.z=.65+a
  }
  bean(dial,0,-.261,.105,.077,-.56)
  coin(dial,brass,0,0,.146,.069,.039)
  coin(dial,rubber,0,0,.17,.031,.022)
}
function rail(g) {
  box(g,inset,0,4.388,-.524,6.86,.081,2.116,.041)
  for(const s of [-1,1]) {
    for(const z of [-1.47,.39]){
      cyl(g,brass,s*3.241,4.561,z,.066,.359)
      cyl(g,brass,s*3.241,4.441,z,.142,.056)
      oval(g,brass,s*3.241,4.735,z,.116,.096,.116)
    }
    pipe(g,brass,[[s*3.24,4.68,-1.46],[s*3.24,4.68,.388]],.046,1)
  }
  for(const z of [-1.47,.39])pipe(g,brass,[[-3.24,4.68,z],[3.24,4.68,z]],.046,1)
  for(const x of [-1.91,0,1.91]){
    const cup=group('Demitasse',g,x,4.43,-.542)
    cup.scale.setScalar(.806)
    cup.rotation.y=x*.092
    cupShape(cup,cream,1)
  }
}
function grateSlot(g,x,z){
  const r=.067,l=.269
  const path=new T.Shape()
  path.absarc(-l,0,r,pi/2,1.5*pi,false)
  path.absarc(l,0,r,1.5*pi,pi/2,false)
  const mesh=part(g,new T.ShapeGeometry(path,5),groove,x,trayY+.003,z)
  mesh.rotation.x=-pi/2
}
export function makeMachine(){
  const g=group('Brew Crew • Doppio')
  for(const x of [-3.09,3.09])for(const z of [-1.436,1.136]){
    cyl(g,rubber,x,.038,z,.352,.076)
    cyl(g,brass,x,.139,z,.399,.196,.362)
  }
  box(g,enamel,0,.416,-.169,7.56,.509,3.62,.215,4)
  box(g,brass,0,.596,-.15,7.529,.142,3.58,.071,3)
  box(g,brushed,0,.664,-.133,7.43,.112,3.54,.056)
  for(let i=-4;i<=4;i++){
    for(let j=0;j<7;j++)grateSlot(g,i*.79,-.601+j*.329)
  }
  box(g,enamel,0,2.147,-1.412,7.534,3.91,1.291,.286,4)
  box(g,inset,0,1.988,-.812,6.87,2.668,.208,.104)
  box(g,enamel,0,3.741,-.57,7.789,1.324,3.077,.411,5)
  box(g,brass,0,3.739,.416,7.811,1.325,1.262,.414,5)
  box(g,enamel,0,3.732,.595,7.658,1.224,1.077,.401,5)
  for(const s of [-1,1]){
    portafilter(g,s)
    for(const x of [1.309,1.932]){
      coin(g,rubber,s*x,3.746,1.116,.25,.048)
      ring(g,brass,s*x,3.746,1.153,.213,.037)
      coin(g,cream,s*x,3.746,1.173,.172,.084)
      oval(g,cream,s*x,3.746,1.211,.173,.173,.037)
    }
    coin(g,brass,s*2.66,3.746,1.11,.144,.069)
    ring(g,inset,s*2.66,3.746,1.144,.111,.015)
    const wand=group('Steam wand',g,s*3.172,3.198,.884)
    wand.rotation.y=s*.58
    coin(wand,brass,0,0,0,.209,.281)
    oval(wand,groove,0,0,.151,.151,.149,.134)
    pipe(wand,steel,[[0,0,.165],[0,-.019,.378],[0,-.113,.605],[0,-.303,.74],[0,-.757,.871],[0,-1.522,1.044]],.064)
    for(const t of [.608,.682,.756,.83])ring(wand,rubber,0,-t,.858+(t-.69)*.239,.079,.027).rotation.x=1.35
    cyl(wand,steel,0,-1.534,1.04,.095,.282,.089).rotation.x=-.216
    for(const t of [0,.138])box(g,brass,s*.663,1.876+t,-.646,.462-t,.048,.084,.023)
  }
  oval(g,brass,0,1.926,-.666,.553,.349,.104)
  oval(g,paper,0,1.926,-.639,.51,.298,.101)
  bean(g,-.11,1.935,-.546,.196,-.615)
  bean(g,.101,1.904,-.544,.15,-.722)
  rail(g)
  gauge(g)
  batch(g)
  const needle=group('Pressure needle',g,0,3.762,1.223)
  box(needle,rubber,0,.122,0,.032,.523,.019,.009)
  box(needle,rubber,0,-.094,0,.065,.078,.024,.009)
  needle.rotation.z=1.91
  const lamps=[-1,1].map(s=>{
    const lamp=finish('Status',0xffb029,.21)
    lamp.emissive.setHex(0xff9900)
    return oval(g,lamp,s*2.66,3.746,1.153,.102,.102,.055,20)
  })
  return {g,needle,lamps}
}
