export type Quality={scale:number,reflections:number,shadows:boolean,range:number,rain:number,post:boolean,adaptive:boolean}
export const presets:Quality[]=[
 {scale:.72,reflections:1,shadows:true,range:240,rain:1,post:false,adaptive:true},
 {scale:.85,reflections:2,shadows:true,range:340,rain:2,post:true,adaptive:true},
 {scale:1,reflections:2,shadows:true,range:440,rain:2,post:true,adaptive:true},
 {scale:1,reflections:3,shadows:true,range:600,rain:3,post:true,adaptive:false}
]
export const paints=[['Стальной синий',0x526683],['Графит',0x252833],['Ледяной белый',0xdce3ed],['Гранат',0x991829],['Британский зелёный',0x165548],['Медный закат',0xce5424],['Электрик',0x194fbb],['Лайм',0xb7eb19]] as const
export const wheelNames=['Серебро · 10 спиц','Графит · 5 спиц','Бронза · 14 спиц']
export const defaults={...presets[2],car:0,paint:0,wheel:0,preset:2,fov:65,limit:60,density:3,weather:0,volume:.65,engine:.7,fx:.65,music:.26,radio:1,mirror:true,shake:.52}
export type Settings=typeof defaults
export const names=['Низкие','Средние','Высокие','Ультра']
export function newSettings(){
 const data:Settings={...defaults}
 try{
  const raw=JSON.parse(localStorage.getItem('hr:options')??'null')
  for(const [k,v] of Object.entries(defaults)){
   if(raw&&typeof raw[k]===typeof v&&(typeof v==='boolean'||Number.isFinite(raw[k])))Object.assign(data,{[k]:raw[k]})
  }
 }catch{}
 return data
}
export function saveSettings(s:Settings){
 try{
  localStorage.setItem('hr:options',JSON.stringify(s))
  localStorage.setItem('hr:finish:'+s.car,JSON.stringify([s.paint,s.wheel]))
 }catch{}
}
export function finishFor(index:number,s:Settings):[number,number]{
 if(index===s.car)return [s.paint,s.wheel]
 try{
  const a=JSON.parse(localStorage.getItem('hr:finish:'+index)??'null')
  if(a&&paints[a[0]]&&wheelNames[a[1]])return [a[0],a[1]]
 }catch{}
 return index===1?[3,1]:index===2?[2,2]:[0,0]
}
export function chooseCar(s:Settings,index:number){
 if(![0,1,2].includes(index))return
 saveSettings(s)
 const [paint,wheel]=finishFor(index,s)
 Object.assign(s,{car:index,paint,wheel});saveSettings(s)
}
