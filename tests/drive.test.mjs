import test from 'node:test'
import assert from 'node:assert/strict'
import {Drive,idle,STEP,linkFor,fromLink,today,zone,pathX,pathY} from '../src/sim.ts'
import {Profile,storageKey} from '../src/profile.ts'
const track={seed:22,weather:0,density:0,mode:0}
const gas={...idle,gas:1}
function run(d,t,input=gas){for(let i=0;i<Math.round(t/STEP);i++)d.tick(STEP,input)}
test('8-speed acceleration and braking',()=>{
 const d=new Drive(track)
 while(d.speed<100&&d.time<9)d.tick(STEP,gas)
 assert.ok(Math.abs(d.time-4.5)<.21)
 run(d,85)
 assert.equal(d.gear,8)
 assert.ok(d.speed>277&&d.speed<285)
 run(d,10,{...idle,brake:1})
 assert.equal(d.v,0)
 assert.equal(d.gear,1)
})
test('analogue steering, grip on wet road and self-centering',()=>{
 const wet=new Drive(track),dry=new Drive({...track,weather:1})
 for(const d of [wet,dry]){
  run(d,20);run(d,.35,{...gas,steer:.8});assert.ok(d.x>.3&&d.x<3)
 }
 assert.ok(wet.slip>dry.slip)
 run(wet,1);assert.ok(wet.steer<.001)
 run(wet,4,{...gas,steer:1});assert.ok(wet.hits>=1&&wet.x<=9.43)
 wet.reset();assert.ok(wet.invuln>0&&wet.side===0)
})
test('manual shift, lockout and rev protection',()=>{
 const d=new Drive(track);d.manual=true;run(d,8);assert.equal(d.gear,1)
 d.change(1);d.change(1);assert.equal(d.gear,2)
 run(d,2);d.change(-1);assert.equal(d.gear,2)
})
test('serious collision ends endless mode and breaks the combo',()=>{
 const d=new Drive({...track,mode:1,density:3})
 run(d,22);assert.equal(d.end,'Авария');assert.equal(d.hits,1);assert.equal(d.combo,1)
 const s=d.s;run(d,1);assert.equal(d.s,s)
})
test('free drive continues, timer ends after precisely 180 seconds',()=>{
 const d=new Drive({...track,density:3});run(d,20)
 assert.ok(d.hits>0&&!d.end)
 const t=new Drive({...track,mode:2});run(t,181)
 assert.equal(t.time,180);assert.equal(t.end,'Время вышло')
})
test('replay of UTC challenge from its URL matches the original',()=>{
 const t=today(),friend=fromLink(linkFor(t,75835)),a=new Drive(t),b=new Drive(friend)
 assert.equal(friend.target,75835)
 for(let i=0;i<21600;i++){
  const input={...gas,steer:Math.sin(i/337)*.17}
  a.tick(STEP,input);b.tick(STEP,input)
 }
 assert.deepEqual([a.score,a.s,a.hits,a.top],[b.score,b.s,b.hits,b.top])
 assert.deepEqual(a.cars,b.cars)
 for(const x of ['#run=1.r8s.111.0.7.4.5','#run=1.r8s.1.0.1.2.<script>','#run=1.r8s.9999999999.0.3.2.123'])assert.equal(fromLink(x),null)
})
test('clean passes raise multiplier to ten and expire',()=>{
 const d=new Drive(track);d.v=47
 for(let i=0;i<13;i++){d.spawn(d.s+3,1);d.cars.at(-1).v=19;run(d,.5);d.cars=[]}
 assert.equal(d.best,10);assert.equal(d.passes,13)
 run(d,5.1);assert.equal(d.combo,1)
})
test('local record persists on reload, empty finish cannot replace it',()=>{
 const mem=new Map()
 Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)},configurable:true})
 const d=new Drive(track);run(d,74)
 const p=new Profile(),r=p.finish(d)
 assert.ok(r.newBadges.length>0&&r.best&&r.stored);p.finish(new Drive(track))
 const q=new Profile()
 assert.equal(q.records[0].score,r.score);assert.equal(q.xp,r.xp);assert.ok(q.level>1)
 mem.set(storageKey,'broken');assert.equal(new Profile().count,0)
})
test('continuous track and all districts over 250 km',()=>{
 const found=new Set()
 for(let i=0;i<250000;i+=2){
  found.add(zone(i,222).type)
  assert.ok(Math.abs(pathX(i,222)-pathX(i+2,222))<.54)
  assert.ok(Math.abs(pathY(i,222)-pathY(i+2,222))<.08)
 }
 assert.equal(found.size,3)
})
