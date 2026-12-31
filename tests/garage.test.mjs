import test from 'node:test'
import assert from 'node:assert/strict'
import {Drive,STEP,models,fromLink,linkFor,today,idle} from '../src/sim.ts'
import {recordId} from '../src/profile.ts'
import {chooseCar,newSettings,saveSettings} from '../src/config.ts'

const track={seed:4321,weather:0,density:0,mode:2}
test('all garage cars reach their stated performance under identical conditions',()=>{
 for(const [car,model] of models.entries()){
  const d=new Drive({...track,car}),controls={...idle,gas:1}
  while(d.speed<100&&d.time<10)d.tick(STEP,controls)
  assert.equal(d.time.toFixed(1),model.sprint.replace(',','.'))
  for(let i=0;i<12000;i++)d.tick(STEP,controls)
  assert.equal(Math.round(d.speed),model.limit)
  assert.equal(d.gear,8)
 }
})
test('links preserve the exact model and rules, old sedan links stay valid',()=>{
 const keys=new Set()
 for(const car of [0,1,2]){
  const t=fromLink(linkFor({...track,car},5137))
  assert.equal(t.car,car)
  assert.equal(t.rule,2);assert.equal(t.target,5137)
  keys.add(recordId(t))
 }
 assert.equal(keys.size,3)
 assert.equal(fromLink('#run=1.r8s.4321.0.0.2.5137').car,0)
 assert.equal(fromLink('#run=1.unlisted.4321.0.0.2.5137'),null)
 assert.ok(models[today().car])
})
test('the original garage save migrates without losing per-model paint and rims',()=>{
 const mem=new Map([['hr:options','{"paint":6,"wheel":1}']])
 Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)},configurable:true})
 const s=newSettings()
 assert.equal(s.car,0);chooseCar(s,2)
 s.paint=5;s.wheel=2;saveSettings(s);chooseCar(s,1);chooseCar(s,0)
 assert.deepEqual([s.paint,s.wheel],[6,1]);chooseCar(s,2)
 const next=newSettings();assert.deepEqual([next.car,next.paint,next.wheel],[2,5,2])
})
