import test from 'node:test'
import assert from 'node:assert/strict'
import {Shift, fixed, shiftTime, menu, surface} from './shift.mjs'
import {headX, cupH, trayY} from './models.mjs'

function ready(shift,lane) {
  shift.press(lane)
  shift.advance(3)
  assert.equal(lane.phase,'pour')
  assert.ok(Math.abs(lane.body.position.y-cupH/2)<.01)
  assert.ok(Math.abs(lane.level-.239)<.002)
}
test('two simultaneous orders and the third recipe pay only once each',()=>{
  const g=new Shift()
  g.restart(true)
  const [a,b]=g.lanes
  g.press(a);g.press(b)
  g.advance(1)
  assert.ok(Math.abs(a.body.position.y-trayY-cupH/2)<.01)
  assert.equal(a.order.recipe,menu[0])
  assert.equal(b.order.recipe,menu[1])
  g.advance(2)
  g.press(a);g.press(b)
  g.advance(.96);a.down=false
  const previous=a.level
  assert.ok(a.packets.length>0)
  g.advance(.34);b.down=false
  assert.ok(a.level>previous)
  g.advance(.42)
  for(const s of [a,b]){
    assert.equal(s.phase,'serve')
    assert.ok(Math.abs(s.level-s.order.recipe.target)<.014)
    assert.ok(Math.abs(s.level+s.missed+s.spilled-s.emitted)<1e-7)
    g.press(s);g.press(s)
  }
  assert.equal(g.cash,420)
  g.advance(.8)
  ready(g,a)
  g.press(a);g.advance(1.54);a.down=false;g.advance(.5)
  g.press(a);assert.equal(g.cash,680)
  assert.equal(g.served,3)
})
test('streams can miss, overflow cannot earn money',()=>{
  const g=new Shift(),s=g.lanes[0]
  ready(g,s);g.press(s);s.aim=-1.2;g.advance(.9)
  assert.ok(s.missed>.24)
  assert.ok(s.level<.25)
  s.aim=0;g.advance(1.96)
  assert.equal(s.phase,'done')
  assert.ok(s.spilled>0)
  assert.equal(g.lost,1)
  assert.equal(g.cash,0)
})
test('the pitcher obstructs the cup and both cups have rigid contact',()=>{
  const g=new Shift(),[a,b]=g.lanes
  g.press(a);g.press(b);g.advance(3)
  a.drag={x:-2.9,height:.15}
  g.advance(.45)
  assert.ok(a.body.position.x> -1.94)
  a.drag={x:-.6,height:.19}
  b.drag={x:.6,height:.19}
  g.advance(.35)
  assert.ok(b.body.position.x-a.body.position.x>1.59)
  a.drag=b.drag=null
  g.advance(.7)
  assert.ok(Math.abs(b.body.position.x-headX)<.08)
})
test('deadlines advance in fixed steps. Practice and restart are independent',()=>{
  const g=new Shift(()=>{},()=>0)
  g.advance(shiftTime)
  assert.ok(g.over&&g.lost>0)
  g.restart(true)
  assert.equal(g.time,0)
  assert.equal(g.lost,0)
  assert.equal(g.cash,0)
  g.advance(35);g.advance(60)
  assert.equal(g.over,false)
  assert.equal(g.queue.length,2)
  assert.equal(g.lost,0)
  const a=g.lanes[0]
  g.press(a)
  for(let i=0;i<120;i++)g.advance(fixed)
  const g2=new Shift()
  g2.press(g2.lanes[0]);g2.advance(1)
  assert.equal(a.level,g2.lanes[0].level)
  assert.ok(surface(.5).h>surface(1).h/2)
})
