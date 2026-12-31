export const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const damp=(x:number,y:number,k:number,dt:number)=>y+(x-y)*Math.exp(-k*dt)
export function rng(seed:number){
 let s=seed|0
 return ()=>{s=s+0x6d2b79f5|0; let n=s; n=Math.imul(n^n>>>15,1|n); n^=n+Math.imul(n^n>>>7,61|n);return ((n^n>>>14)>>>0)/4294967296}
}
export const laneX=(n:number)=>(n-2)*3.76
export const STEP=1/120
export const modes=['Свободная езда','Бесконечный заезд','На время','Заезд дня','Вызов друга']
export const weatherNames=['Дождливая ночь','Ясная ночь','Перед рассветом']
export const volumes=['Без машин','Редкий','Обычный','Плотный','Час пик']
export type Track={seed:number,weather:number,density:number,mode:number,car?:number,target?:number,day?:string,rule?:number}
export function today(){
 const day=new Date().toISOString().slice(0,10),seed=Number(day.replaceAll('-',''))
 return {seed,day,weather:Math.floor(rng(seed)()*3),density:3,mode:3,car:seed%3}
}
export const models=[
 {id:'r8s',name:'R8 S',body:'Спортивный седан',type:0,width:1.87,length:4.79,eye:1.254,accent:0x65c5ff,
  gears:[61,102,141,178,211,244,272,307],power:[7.48,6.36,4.9,4.1,3.53,3.24,3.0,2.77],drag:.00038,brake:11.2,grip:1,turn:1,limit:283,sprint:'4,5'},
 {id:'gt6',name:'GT 6',body:'Спортивное купе',type:4,width:1.97,length:4.48,eye:1.102,accent:0xff7848,
  gears:[72,114,156,199,237,270,296,331],power:[8.95,7.34,5.86,4.94,4.21,3.73,3.22,2.91],drag:.00036,brake:12.45,grip:1.09,turn:1.12,limit:300,sprint:'3,6'},
 {id:'x4t',name:'X4 T',body:'Полноприводный кроссовер',type:1,width:1.95,length:4.9,eye:1.495,accent:0x8df5cb,
  gears:[55,94,130,161,190,219,244,275],power:[6.54,5.43,4.25,3.67,3.16,2.99,2.84,2.67],drag:.00046,brake:10.35,grip:.94,turn:.89,limit:252,sprint:'5,5'}
]
export const specFor=(i?:number)=>models[i??0]??models[0]
export const dims=[[1.87,4.79],[1.95,4.9],[1.82,4.62],[1.92,5.04],[1.97,4.48],[2.47,9.5],[2.01,5.9]]
export function linkFor(t:Track,score:number){
 return '#run='+[1,specFor(t.car).id,t.seed,t.weather,t.density,t.rule??t.mode,Math.floor(score)].join('.')
}
export function fromLink(hash:string):Track|null{
 const car=models.findIndex(model=>model.id===hash.split('.')[1])
 if(car<0)return null
 const match=/^#run=1\.[a-z0-9]+\.(\d{1,10})\.([012])\.([0-4])\.([0-3])\.(\d{1,13})$/.exec(hash)
 if(!match||+match[1]>4294967295)return null
 return {car,seed:+match[1],weather:+match[2],density:+match[3],rule:+match[4],target:+match[5],mode:4}
}
export function zone(s:number,seed:number){
 const n=Math.floor(s/5400),p=s-n*5400,r=rng(seed+n*71)
 const a=1510+r()*500,b=3420+r()*640,c=b+620+r()*440
 const type=p<a?0:p<b?1:p<c?2:0
 return {type,tunnel:clamp(Math.min(p-b,c-p)/34+.32),bridge:p>620&&p<1030,forest:p>2430&&p<2980}
}
// Absolute coordinates are sampled for both edges of adjacent road sections.
export const pathX=(s:number,k:number)=>19*Math.sin(s*.005+k%31)+6*Math.sin(s*.0107+(k%5))+44*Math.sin(s*.0021+k%7)
export const pathY=(s:number,k:number)=>2.5*Math.sin(s*.007+k%5)+4.8*Math.sin(s*.00315+k%11)
export const tangent=(s:number,k:number)=>Math.atan((pathX(s+1,k)-pathX(s-1,k))*.5)
export const grade=(s:number,k:number)=>Math.atan((pathY(s+1,k)-pathY(s-1,k))*.5)
export interface Controls {gas:number,brake:number,steer:number,hand:boolean}
export const idle:Controls={gas:0,brake:0,steer:0,hand:false}
export class Motorist{
 id=0;type=0;paint=0;s=0;x=0;v=0;lane=0;dest=0;change=0;cruise=0;next=0;signal=0;braking=false;passed=false;hit=0
 ahead=false
 get w(){return dims[this.type][0]}
 get len(){return dims[this.type][1]}
}
export class Drive{
 track:Track;rand:()=>number;cars:Motorist[]=[];pool:Motorist[]=[]
 s=0;x=0;v=0;side=0;steer=0;rpm=850;gear=1;manual=false;shift=0;slip=0;accel=0;roll=0;pitch=0;time=0
 score=0;combo=1;best=1;passes=0;top=0;hits=0;clean=0;bestClean=0;comboLeft=0;invuln=0;impact=0;end='';serial=0
 lamps=true;wipers=true;wiper=0;wipePhase=0;blink=0;recoveries=0;bringNext=1.8
 message='';msgUntil=0;event:(name:string,x?:number)=>void=()=>{}
 constructor(t:Track){
  this.track=t;this.rand=rng(t.seed);this.wipers=t.weather===0
  if(t.density){
   const start=[[-1,0],[0,2],[1,3],[2,1],[3,4],[4,2],[5,0],[6,3],[7,1],[8,4]]
   for(const [i,l] of start)if(i>=0&&i<2+t.density*2)this.spawn(23+i*(26-4*t.density)+this.rand()*6,l)
   this.fill()
   // Close the initial gap with vehicles already approaching in adjacent lanes.
   for(const [l,s] of [[3,-13],[1,-24],[4,-46],[0,-59],[3,-86]].slice(0,Math.min(t.density+2,5)))this.spawn(s,l)
  }
 }
 get spec(){return specFor(this.track.car)}
 get rule(){return this.track.rule??this.track.mode}
 get timed(){return this.rule>=2}
 get speed(){return this.v*3.6}
 get density(){return this.rule===1?Math.min(4,this.track.density+Math.floor(this.s/1750)):this.track.density}
 say(str:string){this.message=str;this.msgUntil=this.time+1.65}
 spawn(s:number,lane:number){
  const r=this.rand,c=this.pool.pop()??new Motorist()
  c.id=++this.serial;c.lane=c.dest=lane;c.x=laneX(lane);c.s=s;c.passed=false;c.hit=c.signal=c.change=0;c.braking=false
  c.ahead=c.s>this.s
  const a=r();c.type=lane>=3&&a<.2?(r()<.45?5:6):a<.3?1:a<.44?2:a<.56?3:a<.7?4:0
  c.paint=Math.floor(r()*10);c.v=c.cruise=(133-lane*14+r()*20-(c.type===5?10:0))/3.6
  c.next=this.time+3+r()*13;this.cars.push(c)
 }
 fill(){
  const d=this.density
  if(!d)return
  const count=6+d*8
  let front=this.s+205
  for(const c of this.cars)front=Math.max(front,c.s)
  for(let tries=0;tries<45&&this.cars.length<count&&front<this.s+610;tries++){
   const l=Math.floor(this.rand()*5),s=front+6+(5-d)*3+this.rand()*8
   if(!this.cars.some(c=>Math.abs(c.s-s)<48&&c.dest===l)){this.spawn(s,l);front=s}
  }
 }
 change(dir:number){
  if(this.shift>0)return
  const next=clamp(this.gear+dir,1,8)
  if(next===this.gear||this.speed>this.spec.gears[next-1]*1.035)return
  this.gear=next;this.shift=.145;this.event('gear')
 }
 reset(){
  const lanes=[0,1,2,3,4].sort((a,b)=>Math.abs(laneX(a)-this.x)-Math.abs(laneX(b)-this.x))
  const l=lanes.find(l=>!this.cars.some(c=>Math.abs(laneX(l)-c.x)<2.8&&Math.abs(c.s-this.s)<13))??2
  this.x=laneX(l);this.steer=this.side=this.slip=this.roll=this.pitch=0;this.v=Math.min(this.v,20);this.gear=this.v>15?2:1
  this.combo=1;this.comboLeft=this.clean=0;this.invuln=1.35;this.recoveries++;this.say('На трассе')
 }
 crash(force:number,wall:boolean){
  if(this.invuln>0)return
  this.combo=1;this.comboLeft=this.clean=0;this.hits++;this.invuln=1;this.impact=clamp(force/20,.18,1)
  this.score*=.94;this.event('hit',this.impact);this.say('Столкновение')
  if(this.rule===1&&force>(wall?8:10))this.end='Авария'
 }
 traffic(dt:number){
  const cars=this.cars
  for(let i=cars.length-1;i>=0;i--){
   const c=cars[i],delta=c.s-this.s
   if(delta< -100||delta>685){cars.splice(i,1);this.pool.push(c);continue}
   let gap=160,ahead=c.cruise
   for(const other of cars){
    if(other.s<=c.s||Math.abs(other.x-c.x)>2.55&&other.dest!==c.dest)continue
    const g=other.s-c.s-(c.len+other.len)*.5
    if(g<gap){gap=g;ahead=other.v}
   }
   if(delta<0&&Math.abs(this.x-c.x)<2.05&&-delta-c.len*.5-2.4<gap&&c.hit<this.time){
    gap=-delta-c.len*.5-2.4;ahead=this.v
   }
   const target=Math.min(c.cruise,Math.max(0,ahead+(gap-5-c.v*1.02)*.56))
   c.braking=target<c.v-1.4
   c.v+=clamp(target-c.v,-(gap<7?13:5)*dt,2.1*dt)
   if(c.lane===c.dest&&this.time>=c.next){
    c.next=this.time+5+this.rand()*12
    const to=c.lane+(c.braking||this.rand()<.5?-1:1)
    if(to>=0&&to<5&&(c.type!==5||to>=2)&&
     (Math.abs(delta)>60||Math.abs(this.x-laneX(to))>5.7)&&
     !cars.some(o=>o!==c&&(o.lane===to||o.dest===to)&&Math.abs(o.s-c.s)<30+Math.abs(o.v-c.v)*3)){
     c.signal=to-c.lane;c.dest=to;c.change=-.32
    }
   }
   if(c.dest!==c.lane){
    c.change+=dt*.38;const a=clamp(c.change);c.x=laneX(c.lane+(c.dest-c.lane)*a*a*(3-2*a))
    if(a===1){c.lane=c.dest;c.signal=0}
   }
   c.s+=c.v*dt
   const dz=c.s-this.s,w=(c.w+this.spec.width)*.5-.08,len=(c.len+this.spec.length)*.5-.12,dx=this.x-c.x
   if(Math.abs(dz)<len&&Math.abs(dx)<w&&c.hit<this.time){
    const rel=this.v-c.v
    c.passed=true;c.hit=this.time+.75
    if(w-Math.abs(dx)<len-Math.abs(dz)&&Math.abs(dx)>1.1){
     this.crash(Math.abs(this.side)*1.35+Math.abs(rel)*.19,false)
     this.x=c.x+Math.sign(dx)*(w+.025);this.side=Math.sign(dx)*1.5;this.v*=.91
    }else if(dz>=0){
     this.crash(Math.abs(rel),false);this.v=Math.min(this.v,c.v*.79);this.s=c.s-len-.1
    }else{c.v=this.v*.83;c.s=this.s-len-.12}
   }
   if(dz>len)c.ahead=true
   if(!c.passed&&c.ahead&&dz< -len){
    c.passed=true
    if(this.v>c.v&&this.invuln<=0){
     this.passes++;this.combo=this.comboLeft>0?Math.min(10,this.combo+1):1
     this.best=Math.max(this.best,this.combo);this.comboLeft=5
     const near=Math.abs(dx)<w+1.2,bonus=(near?320:130)*this.combo;this.score+=bonus
     this.say((near?'Впритирку':'Обгон')+'  +'+bonus);this.event('pass',dx)
    }
   }
  }
  if(this.density){
   if(cars.length<6+this.density*8)this.fill()
   if(this.v<36&&cars.length<9+this.density*9&&this.time>=this.bringNext){
    this.bringNext=this.time+.47+(4-this.density)*.46+this.rand()*.47
    const lane=Math.floor(this.rand()*5)
    if(!cars.some(c=>c.s<this.s-49&&(c.lane===lane||c.dest===lane)))this.spawn(this.s-96,lane)
   }
  }
 }
 tick(dt:number,u:Controls){
  if(this.end)return
  this.time+=dt;this.invuln=Math.max(0,this.invuln-dt);this.impact*=Math.exp(-dt*5);this.shift=Math.max(0,this.shift-dt)
  const model=this.spec,top=model.gears[this.gear-1],rev=this.speed/top
  if(!this.manual&&this.shift<=0){
   if(rev>.972&&this.gear<8)this.change(1)
   else if(this.gear>1&&this.speed<model.gears[this.gear-2]*(u.gas>.7?.79:.54))this.change(-1)
  }
  this.rpm=damp(this.rpm,clamp(rev*7050,840+u.gas*clamp(1-rev*2)*1600,7300),16,dt)
  const torque=.83+.2*Math.sin(Math.PI*clamp(this.rpm/7900)),power=model.power[this.gear-1]
  const wet=this.track.weather===0?1:0
  const drive=power*torque*u.gas*(this.shift>0?.16:1)*clamp((1.035-rev)*29)*(1-.12*this.slip)
  const acc=drive-.24-model.drag*this.v*this.v-u.brake*(model.brake-wet*1.45)-(u.hand?7.9:0)
  this.v=clamp(this.v+acc*dt,0,model.limit/3.6);this.accel=damp(this.accel,this.v>0?acc:0,9,dt)
  this.steer=damp(this.steer,u.steer,u.steer===0?11:7.8,dt)
  const grip=model.grip-(model.type===1?.035:.13)*wet
  const demand=Math.abs(u.steer-this.steer)*this.v/52+(u.hand?1:0)
  this.slip=damp(this.slip,clamp((demand-grip*.77)*1.8)*clamp(this.v/12),demand>.8?6:2.5,dt)
  const lateral=this.steer*model.turn*clamp(this.v*.46,0,9.1)*(1-.33*clamp(this.v/78))*(1+this.slip*.22)
  this.side=damp(this.side,lateral,grip*(6.1-4*this.slip),dt)
  this.x+=this.side*dt
  this.roll=damp(this.roll,-(lateral-this.side)*.005-this.steer*(model.type===1?.025:model.type===4?.011:.017)*clamp(this.v/18),5,dt)
  this.pitch=damp(this.pitch,this.accel*.002,6,dt)
  if(Math.abs(this.x)>9.42){
   if(this.invuln<=0&&this.v>1){this.crash(Math.abs(this.side)+this.v*.082,true);this.v*=.76}
   this.x=9.40*Math.sign(this.x);this.side*=-.38;this.steer*=.28
  }
  const ds=this.v*dt;this.s+=ds;this.top=Math.max(this.top,this.speed)
  this.comboLeft=Math.max(0,this.comboLeft-dt);if(!this.comboLeft)this.combo=1
  this.clean+=ds;this.bestClean=Math.max(this.bestClean,this.clean)
  this.score+=ds*(1+this.v*.026+Math.min(1,this.clean/1200))*(.7+.3*this.combo)
  this.traffic(dt)
  if(this.wipers||this.wipePhase>0){
   this.wipePhase+=dt*(.54+.0025*this.v)
   if(this.wipePhase>=1)this.wipePhase=0
   const old=this.wiper;this.wiper=.5-.5*Math.cos(2*Math.PI*clamp(this.wipePhase*1.36))
   if((old===0&&this.wiper>0)||(old<.999&&this.wiper>=.999))this.event('wipe')
  }
  if(this.timed&&this.time>=180-1e-7){this.time=180;this.end='Время вышло';this.score+=this.passes>=12?2000:0}
 }
}
