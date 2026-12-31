import './style.css'
import './garage.css'
import {Graphics} from './render.ts'
import {Drive,STEP,clamp,today,linkFor,fromLink,type Track,type Controls} from './sim.ts'
import {chooseCar,newSettings,presets,saveSettings,type Settings} from './config.ts'
import {Profile} from './profile.ts'
import {AudioSystem} from './audio.ts'
import {layout,updateHUD,type Screen,type State,pct} from './ui.ts'
import {logo} from './glyphs.ts'
const canvas=document.querySelector('canvas')!
const app=document.querySelector<HTMLElement>('#app')!
const cfg=newSettings(),audio=new AudioSystem(cfg)
const friend=fromLink(location.hash)
const state:State={screen:friend?'challenge':'home',cfg,drive:new Drive({mode:0,seed:42,density:cfg.density,weather:0}),profile:new Profile(),audio,friend,tab:0,mode:friend?4:0,paused:false,hide:false}
let graphics:Graphics,last=0,rendered=0,accum=0,look=false,startX=0,startY=0,signal=0,signalTime=0,frameCount=0
const keys=new Set<string>(),pointers=new Map<number,string>()
const u:Controls={gas:0,brake:0,hand:false,steer:0}
const padBtns:boolean[]=[]
let pad:Gamepad|undefined
const held=(key:string)=>keys.has(key)||Array.from(pointers.values()).includes(key)
function clear(){
 keys.clear();pointers.clear();look=false
 if(graphics)graphics.goalYaw=graphics.goalLook=0
}
function saved(){saveSettings(cfg)}
function show(screen:Screen,scroll=false){
 const pos=scroll?app.querySelector('.scroll')?.scrollTop??0:0
 state.screen=screen
 graphics.garage=screen==='garage'
 graphics.preview=screen==='challenge'?(state.mode===4?state.friend?.car:today().car):undefined
 if(screen!=='run')clear()
 app.className='state-'+screen;app.innerHTML=layout(state)
 if(pos)app.querySelector('.scroll')!.scrollTop=pos
 if(screen==='run')updateHUD(state,graphics.view)
 if(screen==='home')state.paused=false
 if(scroll){
  app.classList.add('instant')
  requestAnimationFrame(()=>app.classList.remove('instant'))
 }
}
function start(t:Track){
 clear();accum=0
 state.drive=new Drive({...t});state.drive.event=audio.event
 state.paused=false;state.hide=false;signal=0;signalTime=0
 graphics.view=0;graphics.zoom=graphics.yaw=graphics.look=0
 state.result=undefined;frameCount=0
 show('run')
 last=rendered=performance.now()
}
function pause(){
 if(state.screen==='run'){state.paused=true;show('pause')}
}
function resume(){
 if(!state.paused)return
 state.paused=false;show('run');last=rendered=performance.now()
}
function end(){
 if(state.result)return
 const d=state.drive
 if(!d.end)d.end=d.timed?'Досрочный выход':'Финиш'
 state.result=state.profile.finish(d);state.paused=false;show('results')
}
function back(){
 if(state.screen==='pause')resume()
 else if(state.screen==='run')pause()
 else if(state.screen==='options'&&state.paused)show('pause')
 else show('home')
}
function fullscreen(){
 if(document.fullscreenElement){void document.exitFullscreen();return}
 if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>notice('Полный экран недоступен в этом окне'))
 else notice('Полный экран не поддерживается браузером')
}
function notice(text:string){
 const p=document.createElement('div');p.className='toast';p.textContent=text;document.body.append(p);setTimeout(()=>p.remove(),2600)
}
async function share(){
 if(!state.result)return
 const url=location.href.split('#')[0]+linkFor(state.drive.track,state.result.score)
 try{
  await navigator.clipboard.writeText(url);notice('Ссылка на вызов скопирована')
 }catch{
  const area=document.getElementById('shareArea')
  if(area){const input=document.createElement('input');input.readOnly=true;input.value=url;input.setAttribute('aria-label','Ссылка для друга');area.replaceChildren(input);input.select()}
 }
}
const cycles:Record<string,number[]>={wheel:[0,1,2],weather:[0,1,2],density:[0,1,2,3,4],preset:[0,1,2,3],reflections:[0,1,2,3],range:[180,240,340,440,520,600],rain:[0,1,2,3],limit:[30,45,60,90,120,144,0],radio:[0,1,2]}
const change=(name:string,dir:number)=>{
 const k=name as keyof Settings
 const a=name==='density'&&state.mode===1&&state.screen==='setup'?[1,2,3,4]:cycles[name]
 const current=Math.max(0,a.indexOf(Number(cfg[k])))
 const v=a[(current+dir+a.length)%a.length]
 Object.assign(cfg,{[k]:v})
 if(name==='preset'){Object.assign(cfg,presets[v]);graphics.auto=1}
 else if(k in presets[0])cfg.preset=-1
 if(name==='radio')audio.resumeFile()
 saved();show(state.screen,true)
}
function toggleRadio(){
 cfg.radio=cfg.radio?0:audio.files.length?2:1
 audio.resumeFile();saved()
 if(state.screen==='run')state.drive.say(audio.title)
 else show(state.screen,true)
}
const filePicker=document.createElement('input')
filePicker.type='file';filePicker.multiple=true;filePicker.accept='audio/*'
filePicker.addEventListener('change',()=>{
 if(filePicker.files?.length){
  audio.select(Array.from(filePicker.files));saved();show('options',true);filePicker.value=''
 }
})
function act(input:string){
 audio.unlock();audio.event('click')
 const [op,key]=input.split(':')
 switch(op){
  case 'back':back();break
  case 'home':state.paused=false;show('home');break
  case 'model':chooseCar(cfg,+key);show('garage',true);break
  case 'garage':graphics.targetAngle=0;show('garage');break
  case 'paint':cfg.paint=Number(key);saved();show('garage',true);break
  case 'turnLeft':case 'turnRight':graphics.targetAngle+=op==='turnLeft'?-.785:.785;break
  case 'setup':state.mode=0;show('setup');break
  case 'challenge':state.mode=state.friend?4:3;show('challenge');break
  case 'mode':state.mode=+key;show(state.screen,true);break
  case 'options':state.tab=0;show('options');break
  case 'badges':case 'stats':show(op);break
  case 'tab':state.tab=+key;show('options');break
  case 'go':{
   if(state.mode===4&&state.friend)start(state.friend)
   else if(state.mode===3)start(today())
   else start({mode:state.mode,car:cfg.car,weather:cfg.weather,density:state.mode===1?Math.max(1,cfg.density):cfg.density,seed:Math.floor(Math.random()*0xffffffff)})
   break
  }
  case 'resume':resume();break
  case 'pause':pause();break
  case 'retry':start(state.drive.track);break
  case 'finish':end();break
  case 'share':void share();break
  case 'full':fullscreen();break
  case 'radio':toggleRadio();break
  case 'files':filePicker.click();break
  case 'next':case 'previous':audio.skip(op==='next'?1:-1);show('options',true);break
  case 'inc':case 'dec':change(key,op==='inc'?1:-1);break
  case 'toggle':
   Object.assign(cfg,{[key]:!cfg[key as keyof Settings]});if(key in presets[0])cfg.preset=-1;saved();show('options',true);break
 }
}
app.addEventListener('click',e=>{
 const btn=(e.target as Element).closest<HTMLButtonElement>('button[data-do]')
 if(btn?.dataset.do)act(btn.dataset.do)
})
app.addEventListener('input',e=>{
 const input=e.target as HTMLInputElement,key=input.dataset.slide
 if(!key)return
 const value=Number(input.value)
 Object.assign(cfg,{[key]:value})
 if(key==='scale'){
  graphics.auto=1
  cfg.preset=-1;const n=app.querySelector('[data-key="preset"] b');if(n)n.textContent='Свои настройки'
 }
 input.style.setProperty('--v',pct((value-Number(input.min))/(Number(input.max)-Number(input.min))))
 input.nextElementSibling!.textContent=key==='fov'?value+'°':pct(value);saved()
})
function gameKey(code:string){
 const d=state.drive
 switch(code){
  case 'KeyC':graphics.view=(graphics.view+1)%3;graphics.goalLook=graphics.goalYaw=0;d.say(['Салон','Капот','Снаружи'][graphics.view]);break
  case 'KeyH':state.hide=!state.hide;break
  case 'KeyV':d.wipers=!d.wipers;d.say(d.wipers?'Дворники включены':'Дворники выключены');break
  case 'KeyL':d.lamps=!d.lamps;d.say(d.lamps?'Ближний свет':'Свет выключен');break
  case 'KeyR':d.reset();break
  case 'KeyM':d.manual=!d.manual;d.say(d.manual?'Ручной режим':'Автомат');break
  case 'KeyQ':case 'KeyE':if(d.manual)d.change(code==='KeyQ'?-1:1);else d.say('M  ·  Ручной режим');break
  case 'KeyN':toggleRadio();break
  case 'BracketLeft':case 'BracketRight':
   if(audio.files.length){cfg.radio=2;audio.skip(code==='BracketLeft'?-1:1);saved();d.say(audio.title)}
   else d.say('Добавьте музыку в настройках')
   break
  case 'KeyZ':case 'KeyX':{const side=code==='KeyZ'?-1:1;signal=signal===side?0:side;signalTime=0;break}
 }
}
function nav(dir:number){
 const selector=state.screen==='garage'?'.workshop button':state.screen==='home'?'.mainItem':state.screen==='setup'||state.screen==='challenge'?'.mode, .primary':'.scroll button'
 const list=Array.from(app.querySelectorAll<HTMLButtonElement>(selector))
 if(!list.length)return
 const i=list.findIndex(b=>b===document.activeElement)
 const next=i===-1?(state.screen==='home'&&dir===1?1:dir<0?list.length-1:0):(i+dir+list.length)%list.length
 list[next]?.focus()
}
function enter(){
 const focus=document.activeElement as HTMLElement
 if(focus instanceof HTMLButtonElement&&app.contains(focus))focus.click()
 else if(state.screen==='pause')resume()
 else if(state.screen==='home'||state.screen==='garage')act('setup')
 else if(state.screen==='setup'||state.screen==='challenge')act(state.mode===4&&!state.friend?'setup':'go')
 else if(state.screen==='results')act('retry')
}
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey)return
 if(e.key==='Tab'&&state.screen!=='run')return
 if(e.target instanceof HTMLInputElement&&e.code!=='Escape'&&(e.target.type!=='range'||!['ArrowDown','ArrowUp'].includes(e.code)))return
 const code=e.code
 if(code==='Space'||code.startsWith('Arrow')||code==='Enter'||code==='Escape')e.preventDefault()
 if(e.repeat)return
 audio.unlock()
 if(code==='KeyF'){fullscreen();return}
 if(code==='Escape'){back();return}
 if(state.screen!=='run'){
  if(code==='Enter'||code==='Space')enter()
  else if(code==='ArrowDown'||code==='ArrowUp')nav(code==='ArrowDown'?1:-1)
  else if(code==='ArrowRight'||code==='ArrowLeft'){
   if(state.screen==='garage'){graphics.targetAngle+=code==='ArrowLeft'?-.62:.62;return}
   const key=document.activeElement?.closest<HTMLElement>('.picker')?.dataset.key
   if(key)change(key,code==='ArrowRight'?1:-1)
   else nav(code==='ArrowRight'?1:-1)
  }else if(code==='KeyN')toggleRadio()
  return
 }
 keys.add(code);gameKey(code)
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('contextmenu',e=>{if(state.screen==='run')e.preventDefault()})
let spin:number|null=null
window.addEventListener('pointerdown',e=>{
 audio.unlock()
 if(state.screen==='garage'&&(e.target as HTMLElement).classList.contains('garageView')){
  spin=e.clientX
  ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  return
 }
 if(state.screen!=='run')return
 const node=(e.target as HTMLElement).closest<HTMLElement>('[data-hold]')
 if(node){pointers.set(e.pointerId,node.dataset.hold!);node.setPointerCapture(e.pointerId);node.classList.add('pressed');return}
 if(e.button===2){look=true;startX=e.clientX;startY=e.clientY}
})
window.addEventListener('pointermove',e=>{
 if(spin!==null&&state.screen==='garage'){
  graphics.targetAngle+=(e.clientX-spin)*.012;spin=e.clientX;return
 }
 if(look){
  graphics.goalYaw=clamp((startX-e.clientX)*.0038,-1.28,1.28)
  graphics.goalLook=clamp((startY-e.clientY)*.0033,-.58,.52)
 }
})
function release(e:PointerEvent){
 spin=null
 pointers.delete(e.pointerId);(e.target as HTMLElement).closest?.('[data-hold]')?.classList.remove('pressed')
 if(e.button===2||e.type==='pointercancel'){look=false;graphics.goalYaw=graphics.goalLook=0}
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release)
window.addEventListener('blur',()=>{clear();pause()})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){pause();clear();if(audio.ctx)void audio.ctx.suspend()}
 else{last=performance.now();if(audio.ctx)void audio.ctx.resume()}
})
window.addEventListener('hashchange',()=>{
 const t=fromLink(location.hash)
 if(t){state.friend=t;if(state.screen==='home'||state.screen==='challenge'){state.mode=4;show('challenge')}}
})
function controls(){
 pad=navigator.getGamepads?.()?.find(p=>p?.connected)??undefined
 if(pad){
  const commands:Record<number,string>={1:'KeyB',2:'KeyM',3:'KeyC',4:'KeyQ',5:'KeyE',8:'KeyH',10:'KeyR',11:'KeyV'}
  for(const [i,b] of pad.buttons.entries()){
   if(b.pressed&&!padBtns[i]){
    audio.unlock()
    if(i===9)state.screen==='run'?pause():state.paused?resume():enter()
    else if(state.screen==='run'&&commands[i])gameKey(commands[i])
    else if(state.screen!=='run'){
     if(i===0)enter();else if(i===1)back();else if(i>=12&&i<=15)nav(i===12||i===14?-1:1)
    }
   }
   padBtns[i]=b.pressed
  }
  if(!look){graphics.goalYaw=-axis(pad.axes[2])*1.17;graphics.goalLook=-axis(pad.axes[3])*.46}
 }
 u.gas=held('KeyW')||held('ArrowUp')?1:pad?.buttons[7]?.value??0
 u.brake=held('KeyS')||held('ArrowDown')?1:pad?.buttons[6]?.value??0
 u.hand=held('Space')||!!pad?.buttons[0]?.pressed
 u.steer=Number(held('KeyD')||held('ArrowRight'))-Number(held('KeyA')||held('ArrowLeft'))||axis(pad?.axes[0]??0)
}
function axis(value=0){return Math.sign(value)*clamp((Math.abs(value)-.12)/.88)}
function frame(n:number){
 requestAnimationFrame(frame)
 const real=(n-last)/1000
 const menu=!state.paused&&state.screen!=='run'&&state.screen!=='results'
 const limit=menu?Math.min(cfg.limit||60,45):cfg.limit
 const interval=1000/limit
 if(limit&&n<rendered+interval-.76)return
 // Preserve fractional frame time when the display rate isn't divisible by the cap.
 rendered=limit?Math.max(n-interval*.8,rendered+interval):n
 const dt=Math.max(0,Math.min((n-last)/1000,.25));last=n
 controls()
 const d=state.drive,active=state.screen==='run'
 if(active){
  frameCount++
  accum+=dt
  while(accum>=STEP&&!d.end){
   d.tick(STEP,u);accum-=STEP
   if(signal){
    if(signalTime%1<STEP)audio.event('tick')
    signalTime+=STEP;if(signalTime>7)signal=0
    d.blink=signalTime%1<.53?signal:0
   }else d.blink=0
  }
  if(frameCount>35)graphics.adapt(real)
  if(d.end)end()
  else updateHUD(state,graphics.view)
 }
 audio.update(d,active,u.gas,active&&(held('KeyB')||!!pad?.buttons[1]?.pressed))
 if(state.screen==='options'&&state.tab===1){
  const now=document.getElementById('trackTitle')
  if(now&&now.textContent!==audio.title)now.textContent=audio.title
 }
 graphics.draw(d,menu,active||menu?dt:0)
}
function fail(message:string){
 app.className='boot'
 app.innerHTML=`${logo}<p>${message}</p><button class="secondary" data-do="reload">Повторить</button>`
 app.querySelector('button')!.onclick=()=>location.reload()
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();fail('Видеодрайвер приостановил WebGL. Перезапустите игру.')})
function boot(){
 try{
  if(cfg.radio===2)cfg.radio=1
  if(![0,1,2].includes(cfg.car))cfg.car=0
  if(!Number.isInteger(cfg.paint)||cfg.paint<0||cfg.paint>7)cfg.paint=0
  if(!Number.isInteger(cfg.wheel)||cfg.wheel<0||cfg.wheel>2)cfg.wheel=0
  graphics=new Graphics(canvas,cfg)
  graphics.draw(state.drive,true,0)
  show(state.screen)
  if(import.meta.env.DEV)Object.assign(window,{debug:{get drive(){return state.drive},get view(){return graphics},state,start}})
  last=performance.now();requestAnimationFrame(frame)
 }catch(e){console.error(e);fail('Не удалось запустить 3D. Проверьте поддержку WebGL 2 и аппаратное ускорение.')}
}
app.className='boot';app.innerHTML=logo+'<p>Прогреваем двигатель</p>'
requestAnimationFrame(()=>requestAnimationFrame(boot))
