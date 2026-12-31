import {icon,logo,mini,html} from './glyphs.ts'
import {achievements,clock,fmt,km,Profile,type Result,recordId} from './profile.ts'
import {models,specFor,Drive,type Track,weatherNames,volumes,modes,today,clamp,zone} from './sim.ts'
import {type Settings,names,paints,wheelNames} from './config.ts'
import type {AudioSystem} from './audio.ts'
export type Screen='home'|'garage'|'setup'|'challenge'|'options'|'badges'|'stats'|'run'|'pause'|'results'
export interface State {
 screen:Screen
 cfg:Settings
 drive:Drive
 profile:Profile
 audio:AudioSystem
 result?:Result
 friend:Track|null
 tab:number
 mode:number
 paused:boolean
 hide:boolean
}
const descriptions=[
 'Едьте в своём темпе. После столкновения можно сразу продолжить путь.',
 'Заезд до серьёзной аварии. Чем дальше вы проедете, тем плотнее поток.',
 'Наберите максимум очков за 180 секунд. За 12 обгонов получите ещё 2 000 очков.',
 'Одна трасса для всех. У вас 180 секунд. За 12 обгонов получите ещё 2 000 очков.'
]
const mainItems=[['setup','start','Начать заезд'],['garage','garage','Гараж'],['challenge','trophy','Испытания'],['stats','stats','Статистика'],['badges','badge','Достижения'],['options','gear','Настройки']]
const button=(id:string,label:string,glyph='',cls='')=>`<button type="button" class="${cls}" data-do="${id}">${glyph?icon(glyph):''}<span>${label}</span></button>`
const action=(id:string,label:string)=>`<button type="button" class="primary" data-do="${id}"><span>${label}</span>${icon('arrow')}</button>`
const back=button('back','Назад','back','back')
export const controlPairs=[
 ['W','Газ'],['S','Тормоз'],['A  D','Руль'],['Пробел','Ручной тормоз'],['Q  E','Передача − / +'],['M','Автомат / вручную'],['C','Камера'],['ПКМ','Осмотр салона'],['L','Фары'],['V','Дворники'],['B','Сигнал'],['R','Восстановление'],['H','Интерфейс'],['F','На весь экран'],['Esc','Пауза'],['N','Радио'],['[  ]','Смена трека'],['Z  X','Поворотники']
]
const pair=(l:string,r:string)=>`<div class="pair"><span>${l}</span><strong>${r}</strong></div>`
const bits=(text:string)=>`<div class="micro">${text}</div>`
const score=(v?:number)=>v?fmt(v)+' очк.':'—'
function stepper(key:string,title:string,label:string){
 return `<div class="adjust"><span>${title}</span><div class="picker" data-key="${key}"><button data-do="dec:${key}" aria-label="${title}, назад">${icon('prev')}</button><b>${label}</b><button data-do="inc:${key}" aria-label="${title}, вперёд">${icon('next')}</button></div></div>`
}
export const pct=(value:number)=>Math.round(value*100)+'%'
function slider(key:string,title:string,value:number,min=0,max=1,delta=.01){
 return `<label class="adjust"><span>${title}</span><div class="slide"><input type="range" aria-label="${title}" data-slide="${key}" min="${min}" max="${max}" step="${delta}" value="${value}" style="--v:${pct((value-min)/(max-min))}"><output>${key==='fov'?value+'°':pct(value)}</output></div></label>`
}
function check(key:string,title:string,v:boolean){
 return `<button class="adjust" data-do="toggle:${key}" aria-pressed="${v}"><span>${title}</span><i class="switch ${v?'on':''}"></i></button>`
}
const statsBar=(p:Profile)=>`<div class="player"><div class="level"><strong>${p.level}</strong><div>Уровень<i><b style="width:${p.progress*100}%"></b></i></div></div><div class="money">${icon('coin')}${fmt(p.cash)}</div></div>`
const playName=()=>'<div class="brand">'+logo+'<div class="subtitle">MOSCOW NIGHTS</div></div>'
function home(u:State){
 return `<div class="shade"></div>
 <header><div class="location">${icon('pin')} Москва<i></i>${icon('rain')} +12°</div>${statsBar(u.profile)}</header>
 <div class="homeBody">${playName()}
 <nav class="mainNav">${mainItems.map(([id,ico,t],i)=>`<button data-do="${id}" class="mainItem ${i===0?'primary':''}">${icon(ico)}<span>${t}</span>${i===0?icon('next'):''}</button>`).join('')}</nav></div>
 <footer>
 <div class="help"><kbd>↑</kbd><kbd>↓</kbd> Выбор <kbd>Enter</kbd> Подтвердить</div>
 <div class="musicBar">${button('radio',html(u.audio.title),u.cfg.radio?'radio':'mute','radio') }<i></i><button data-do="full" aria-label="На весь экран" title="На весь экран · F">${icon('expand')}</button></div>
 </footer>`
}
function garage(u:State){
 const c=u.cfg,model=specFor(c.car),[badge,series]=model.name.split(' ')
 return `<div class="garageView" aria-label="Осмотр машины"></div>
 <section class="workshop">
 <div class="sheetTop">${back}${mini}</div>
 <div class="workshopBody">
 ${bits('Гараж  /  '+model.body)}
 <h1>${badge} <em>${series}</em></h1>
 <div class="modelTabs">${models.map((m,i)=>`<button data-do="model:${i}" aria-pressed="${c.car===i}">${m.name}</button>`).join('')}</div>
 <div class="specs"><div><b>${model.limit}</b>км/ч</div><div><b>${model.sprint}</b>с до 100</div><div><b>${model.gears.length}</b>передач</div></div>
 <div class="paintTitle">Цвет кузова <strong>${paints[c.paint][0]}</strong></div>
 <div class="swatches">${paints.map(([title,color],i)=>`<button data-do="paint:${i}" title="${title}" aria-label="${title}" aria-pressed="${i===c.paint}" style="--paint:#${color.toString(16).padStart(6,'0')}">${i===c.paint?icon('check'):''}</button>`).join('')}</div>
 ${stepper('wheel','Диски',wheelNames[c.wheel])}
 ${action('setup','Начать заезд')}
 </div></section>
 <div class="orbit">${button('turnLeft','','prev')}<span>Обзор 360°</span>${button('turnRight','','next')}</div>`
}
function setup(u:State,challenge:boolean){
 const c=u.cfg,day=today(),friend=u.friend,t:Track=u.mode===4&&friend?friend:day
 const def=u.mode===4?t.rule??0:u.mode
 const record=recordId(challenge?t:{...day,mode:u.mode})
 return `<div class="modes">${(challenge?[3,4]:[0,1,2]).map(i=>`<button data-do="mode:${i}" class="mode ${u.mode===i?'active':''}">${icon(['road','endless','timer','day','share'][i])}<div><strong>${modes[i]}</strong><small>${i===3?day.day.split('-').reverse().join('.'):i===4?friend?'Входящий вызов':'Создать ссылку':['Без таймера','До аварии','180 секунд'][i]}</small></div>${icon('next')}</button>`).join('')}</div>
 ${u.mode===4&&!friend?`<p class="copy">Завершите любой заезд и нажмите «Поделиться» в результатах. В ссылке сохранятся трасса, машина, погода, трафик и ваши очки.</p>${action('setup','Выбрать заезд')}`:
 `<p class="copy"><b class="carName">${specFor(challenge?t.car:c.car).name}</b>${descriptions[def]}</p>
 <div class="rows">
 ${u.mode===4?pair('Цель',fmt(t.target??0)+' очк.')+pair('Режим',modes[def]):''}
 ${challenge?pair('Погода',weatherNames[t.weather])+pair('Трафик',volumes[t.density]):stepper('weather','Погода',weatherNames[c.weather])+stepper('density','Трафик',volumes[u.mode===1?Math.max(1,c.density):c.density])}
 ${pair('Личный рекорд',score(u.profile.records[record]?.score))}
 </div>
 ${action('go','На трассу')}`}`
}
function options(u:State){
 const c=u.cfg
 const tabs=['Графика','Звук','Управление'].map((name,i)=>button('tab:'+i,name,'','tab '+(u.tab===i?'active':''))).join('')
 let content=''
 if(u.tab===0){
  content=stepper('preset','Качество',names[c.preset]??'Свои настройки')+
   slider('scale','Разрешение рендера',c.scale,.5,1.25,.05)+check('adaptive','Адаптивное разрешение',c.adaptive)+
   stepper('reflections','Отражения',['Выкл.','Блики','Средние','Высокие'][c.reflections])+check('shadows','Контактные тени',c.shadows)+
   stepper('range','Дальность прорисовки',c.range+' м')+stepper('density','Трафик при старте',volumes[c.density])+
   stepper('rain','Детализация дождя',['Выкл.','Низкая','Средняя','Высокая'][c.rain])+check('post','Постобработка',c.post)+
   check('mirror','Зеркала',c.mirror)+slider('fov','Угол обзора',c.fov,52,85,1)+slider('shake','Вибрация камеры',c.shake)+
   stepper('limit','Частота кадров',c.limit?c.limit+' кадр/с':'Без лимита')
 }else if(u.tab===1){
  content=slider('volume','Общая громкость',c.volume)+slider('engine','Двигатель',c.engine)+slider('fx','Окружение',c.fx)+slider('music','Музыка',c.music)+
   stepper('radio','Источник',['Выкл.','Ночная волна','Своя музыка'][c.radio])+
   `<div class="nowPlaying">${icon(c.radio?'radio':'mute')}<span id="trackTitle">${html(u.audio.title)}</span>${u.audio.files.length>1&&c.radio===2?button('previous','Назад','prev','skip')+button('next','Дальше','next','skip'):''}</div>
    ${button('files','Выбрать аудиофайлы','folder','secondary')}<p class="copy minor">Файлы остаются на устройстве и доступны до закрытия вкладки.</p>`
 }else{
  content=`<div class="controls">${controlPairs.map(([k,t])=>`<div><kbd>${k}</kbd><span>${t}</span></div>`).join('')}</div>
   <p class="copy minor">Геймпад · левый стик управляет рулём, RT и LT отвечают за газ и тормоз. A включает ручник, Y меняет камеру, LB и RB переключают передачи. X меняет коробку, Start ставит игру на паузу.</p>
   <a class="by" href="https://artem-kartsev.vercel.app" target="_blank" rel="noopener noreferrer">made by artem kartsev</a>`
 }
 return `<div class="tabs">${tabs}</div><div class="rows">${content}</div>`
}
function stats(u:State){
 const p=u.profile
 return `<div class="mainMetric">${km(p.metres)}</div>${bits('Общий пробег')}
 <div class="rows">${pair('Заезды',fmt(p.count))}${pair('Время в пути',clock(p.time))}${pair('Максимальная скорость',fmt(p.top)+' км/ч')}${pair('Обгоны',fmt(p.passes))}${pair('Лучшая серия','×'+p.combo)}${pair('Без столкновений',km(p.clean))}${pair('Опыт',fmt(p.xp)+' XP')}</div>
 ${bits('Рекорды на этом устройстве')}<div class="rows">
 ${modes.slice(0,3).map((v,i)=>pair(v,score(p.records[i]?.score))).join('')}
 ${pair('Заезд дня',score(p.records[recordId(today())]?.score))}
 ${Object.keys(p.records).filter(k=>k.startsWith('day-')&&k!==recordId(today())).sort().reverse().slice(0,7).map(k=>pair(k.slice(4).split('-').reverse().join('.'),score(p.records[k].score))).join('')}
 ${Object.keys(p.records).some(k=>k.startsWith('friend-'))?pair('Лучший вызов друга',score(Math.max(...Object.entries(p.records).filter(([k])=>k.startsWith('friend-')).map(([,v])=>v.score)))):''}</div>`
}
function badges(u:State){
 return `${bits(u.profile.badges.length+' из '+achievements.length+' открыто')}<div class="badges">${achievements.map(([a,b],i)=>{
  const on=u.profile.badges.includes(i)
  return `<div class="badge ${on?'earned':''}">${icon(on?'badge':'lock')}<div><strong>${a}</strong><small>${b}</small></div>${on?icon('check'):'<i>150 XP</i>'}</div>`
 }).join('')}</div>`
}
function results(u:State){
 const d=u.drive,r=u.result!,track=d.track
 const finished=!d.timed||d.time>=180
 return `${bits(d.spec.name+'  /  '+modes[track.mode]+'  /  '+d.end)}
 <div class="mainMetric">${fmt(r.score)} <em>очков</em></div>
 <div class="record">${finished?r.best?(r.before?'Новый рекорд  +'+fmt(r.score-r.before):'Личный рекорд'):'Рекорд  '+fmt(r.before):'Заезд прерван · вне зачёта'}</div>
 ${track.mode===4?`<div class="notice">${r.challenge?'Вы побили результат друга':'Цель  '+fmt(track.target??0)+' очк.'}</div>`:''}
 <div class="resultGrid">${[['Дистанция',km(r.metres)],['Время',clock(r.duration)],['Макс. скорость',r.top+' км/ч'],['Средняя',r.avg+' км/ч'],['Обгоны',r.passes],['Серия','×'+r.combo],['Заработано','+'+fmt(r.cash)+' ₽'],['Опыт','+'+fmt(r.xp)+' XP']].map(([l,v])=>`<div><small>${l}</small><strong>${v}</strong></div>`).join('')}</div>
 ${r.newBadges.length?`<div class="notice">${icon('badge')}${r.newBadges.map(i=>achievements[i][0]).join(' · ')}</div>`:''}
 ${!r.stored?'<p class="notice">Хранилище браузера недоступно. Результат сохранён до закрытия вкладки.</p>':''}
 ${action('retry','Ещё раз')}<div class="rowBtns">${button('home','В меню','home','secondary')}${finished&&r.metres>=1?button('share','Поделиться','share','secondary'):''}</div><div id="shareArea"></div>`
}
function pause(u:State){
 return `${bits(modes[u.drive.track.mode]+'  /  '+km(u.drive.s))}<nav class="pauseNav">${action('resume','Продолжить')+button('retry','Заново','again','secondary')+button('options','Настройки','gear','secondary')+button('finish','Завершить заезд','start','secondary')}</nav>`
}
function hud(){
 return `<div id="hud"><div class="hudRow"><div class="hudLogo">${mini}<div id="district"></div></div>
 <div class="hudCenter"><div class="time">${icon('timer')}<b id="timer"></b></div><small id="distance"></small></div>
 <div class="hudScore"><div><small>Очки</small><b id="score"></b></div><div class="combo"><b id="combo"></b><i></i></div></div></div>
 <div id="goal"></div><div id="message"></div><div id="speed"></div>
 <div class="hint"><kbd>W</kbd> Газ <kbd>S</kbd> Тормоз <kbd>A</kbd><kbd>D</kbd> Руль <kbd>Esc</kbd> Пауза</div></div>
 <div class="touch"><button data-do="pause" aria-label="Пауза">${icon('pause')}</button>
 <div><button data-hold="KeyA" aria-label="Влево">${icon('prev')}</button><button data-hold="KeyD" aria-label="Вправо">${icon('next')}</button></div>
 <div><button data-hold="KeyS">Тормоз</button><button data-hold="KeyW">Газ</button></div></div>`
}
export function layout(u:State){
 const s=u.screen
 if(s==='run')return hud()
 if(s==='garage')return garage(u)
 if(s==='home')return home(u)
 const title={setup:'Начать заезд',challenge:'Испытания',stats:'Статистика',badges:'Достижения',options:'Настройки',pause:'Пауза',results:'Итоги заезда'}[s]
 const body={setup:()=>setup(u,false),challenge:()=>setup(u,true),stats,badges,options,pause,results}[s](u)
 return `<div class="veil"></div><section class="sheet ${s}"><div class="sheetTop">${s==='results'?button('home','В меню','home','back'):back}${mini}</div>
 <div class="scroll"><h1>${title}</h1>${body}</div></section>`
}
const el=(id:string)=>document.getElementById(id)!
function field(id:string,text:string){const node=el(id);if(node.textContent!==text)node.textContent=text}
export function updateHUD(u:State,view:number){
 const d=u.drive
 el('hud').hidden=u.hide
 if(u.hide)return
 field('timer',clock(d.timed?Math.ceil(180-d.time):d.time))
 field('distance',km(d.s));field('district',['Москва-Сити','МКАД','Тоннель'][zone(d.s,d.track.seed).type])
 field('score',fmt(d.score));field('combo','×'+d.combo)
 el('combo').nextElementSibling!.setAttribute('style','transform:scaleX('+d.comboLeft*.2+')')
 field('message',d.time<d.msgUntil?d.message:'')
 field('speed',view?Math.round(d.speed)+' км/ч  ·  '+(d.manual?'M':'D')+d.gear:'')
 field('goal',d.track.mode===4?'Цель   '+fmt(d.track.target??0):d.timed&&d.passes<12?d.passes+' / 12 обгонов   +2 000':'')
}
