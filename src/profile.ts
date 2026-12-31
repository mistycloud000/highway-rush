import {type Track,Drive} from './sim.ts'
export const storageKey='hr:career:v1'
export const achievements=[
 ['Первый выезд','Завершите заезд длиной не менее 1 км.'],
 ['Ночная смена','Проедьте суммарно 25 км.'],
 ['Точная траектория','Проедьте 5 км подряд без столкновений.'],
 ['В потоке','Совершите 50 чистых обгонов.'],
 ['На пределе','Разгонитесь до 260 км/ч.'],
 ['В десятку','Доведите серию обгонов до ×10.'],
 ['Три минуты','Завершите заезд на время.'],
 ['День за днём','Завершите три разных ежедневных испытания.'],
 ['На шаг впереди','Побейте результат по ссылке друга.']
]
export const fmt=(n:number)=>Math.floor(n).toLocaleString('ru-RU')
export const km=(m:number)=>(m/1000).toFixed(2).replace('.',',')+' км'
export const clock=(n:number)=>{
 const v=Math.max(0,Math.floor(n))
 return String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0')
}
export type Stats={score:number,top:number,avg:number,metres:number,passes:number,combo:number,cash:number,xp:number,duration:number,hits:number}
export type Result=Stats&{before:number,newBadges:number[],best:boolean,challenge:boolean,stored:boolean}
export function recordId(t:Track){
 if(t.mode===3)return 'day-'+t.day
 if(t.mode===4)return ['friend',t.seed,t.weather,t.density,t.rule,...(t.car?[t.car]:[])].join('-')
 return ''+t.mode
}
export class Profile{
 metres=0;top=0;cash=0;xp=0;passes=0;count=0;clean=0;combo=1;time=0;badges:number[]=[];records:Record<string,Stats>={}
 constructor(){
  try{
   const data=JSON.parse(localStorage.getItem(storageKey)??'null')
   if(data){
    for(const k of Object.keys(this) as (keyof this)[])if(typeof this[k]==='number'&&Number.isFinite(data[k]))Object.assign(this,{[k]:Math.max(0,data[k])})
    if(Array.isArray(data.badges))this.badges=data.badges.filter((n:unknown)=>Number.isInteger(n))
    if(data.records&&typeof data.records==='object'){
     for(const [key,v] of Object.entries(data.records))if(/^([012]|day-[\d-]+|friend-[\d-]+)$/.test(key)&&v&&Number.isFinite((v as Stats).score))this.records[key]=v as Stats
    }
   }
  }catch{}
 }
 get level(){return 1+Math.floor(Math.sqrt(this.xp/850))}
 get progress(){
  const base=(this.level-1)**2*850
  return (this.xp-base)/(this.level*this.level*850-base)
 }
 finish(d:Drive):Result{
  const t=d.track
  const challenge=t.mode===4&&d.score>(t.target??0)&&(d.timed?d.time>=180:d.rule===0||d.end==='Авария')
  const score=Math.floor(d.score),cash=Math.floor(score/17),xp=Math.floor(score/23)
  const stat:Stats={score,top:Math.round(d.top),avg:+(d.s/Math.max(.01,d.time)*3.6).toFixed(1),metres:d.s,passes:d.passes,combo:d.best,cash,xp,duration:d.time,hits:d.hits}
  const key=recordId(t),before=this.records[key]?.score??0
  const ranked=(!d.timed||d.time>=180)&&d.s>=1
  this.metres+=d.s;this.time+=d.time;this.top=Math.max(this.top,stat.top)
  this.passes+=d.passes;this.cash+=cash;this.xp+=xp;this.clean=Math.max(this.clean,d.bestClean)
  this.combo=Math.max(this.combo,d.best)
  if(d.s>=1)this.count++
  const best=ranked&&score>before
  if(best)this.records[key]=stat
  const newBadges:number[]=[]
  const tests=[d.s>=1000,this.metres>=25000,this.clean>=5000,this.passes>=50,this.top>=260,this.combo>=10,d.rule===2&&ranked,Object.keys(this.records).filter(k=>k.startsWith('day-')).length>=3,challenge]
  tests.forEach((ok,i)=>{if(ok&&!this.badges.includes(i)){this.badges.push(i);newBadges.push(i);this.xp+=150;stat.xp+=150}})
  let stored=true
  try{localStorage.setItem(storageKey,JSON.stringify(this))}catch{stored=false}
  return {...stat,before,newBadges,best,challenge,stored}
 }
}
