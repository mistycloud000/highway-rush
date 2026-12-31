import * as T from 'three'
import {bake,box,canvas,cyl,grain,group,lit,mesh,panel,pbr,pipe,ring,surface,TAU,type XYZ} from './art.ts'
import {Drive,models,zone,clamp,pathX,tangent} from './sim.ts'
import {target} from './post.ts'
const leatherMap=grain(256)
leatherMap.repeat.set(4,4)
const leather=pbr(0x151a23,.66,.07,{bumpMap:leatherMap,bumpScale:.00036,side:T.DoubleSide})
const padded=pbr(0x252934,.52,.18,{bumpMap:leatherMap,bumpScale:.00031,side:T.DoubleSide})
const wheelhide=pbr(0x171a1f,.57,.14,{bumpMap:leatherMap,bumpScale:.0004,side:T.DoubleSide})
const black=pbr(0x05070a,.68,.12,{side:T.DoubleSide}),silver=pbr(0x8995a3,.268,.86),chrome=pbr(0x475461,.34,.86),gloss=pbr(0x0a0e13,.21,.39)
const stripe=lit(0x65c5ff,.84),thread=pbr(0x9da1a7,.61,.17)
const needleMat=lit(0xff2709,3.12),white=lit(0xfffbef,1.28)
const carbon=pbr(0x697480,.31,.62,{map:canvas(128,128,c=>{
 c.fillStyle='#3c424c';c.fillRect(0,0,128,128)
 for(let j=0;j<16;j++)for(let i=0;i<16;i++){c.fillStyle=(i+j)%2?'#9097a2':'#252934';c.fillRect(i*8,j*8,7,7)}
},true)})
carbon.map!.repeat.set(13,3)
function dial(tacho:boolean,car:number){
 const accent=['#88c5f5','#ff753c','#83ffce'][car]
 return canvas(512,512,c=>{
  const bg=c.createRadialGradient(256,256,51,256,256,256)
  bg.addColorStop(0,'#080c13');bg.addColorStop(.64,'#101827');bg.addColorStop(.87,'#111927');bg.addColorStop(1,'#050609')
  c.fillStyle=bg;c.fillRect(0,0,512,512);c.translate(256,256)
  const max=tacho?80:car===1?64:60,first=.74*Math.PI,arc=1.52*Math.PI
  c.lineWidth=car===1?6:3;c.strokeStyle=accent;c.beginPath();c.arc(0,0,236,first,first+arc);c.stroke()
  c.strokeStyle='#344055';c.beginPath();c.arc(0,0,144,first,first+arc);c.stroke()
  if(tacho){
   c.strokeStyle='#ff341d';c.lineWidth=9;c.beginPath();c.arc(0,0,240,first+arc*.82,first+arc);c.stroke()
  }
  c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<=max;i++){
   const a=first+arc*(i/max),cos=Math.cos(a),sin=Math.sin(a)
   const major=i%(tacho?10:4)===0,red=tacho&&i>=66
   const n=major?201:216
   c.strokeStyle=red?'#ff3329':major?'white':'#c2d6f7';c.lineWidth=major?5:2.16
   c.beginPath();c.moveTo(cos*n,sin*n);c.lineTo(cos*232,sin*232);c.stroke()
   if(major){
    c.fillStyle=red?'#ff432e':'white'
    c.font=tacho?'italic bold 38px Arial':'bold 26px Arial'
    c.fillText(''+(tacho?i/10:i*5),cos*173,sin*173)
   }
  }
  c.fillStyle='#bccce3';c.font='bold 21px Arial';c.fillText(tacho?'×1000':'км/ч',0,84)
  c.fillStyle='#7c93b2';c.font='18px Arial';c.fillText(tacho?'об/мин':models[car].name,0,109)
  c.lineWidth=5;c.strokeStyle=accent;c.beginPath();c.arc(0,-20,223,1.13,2.01);c.stroke()
  c.lineWidth=3
  for(let i=-5;i<=5;i++){
   const a=Math.PI*.5+i*.09
   c.strokeStyle=i===5?'#ff4226':'#ddeeff';c.beginPath();c.moveTo(Math.cos(a)*215,Math.sin(a)*215-20);c.lineTo(Math.cos(a)*239,Math.sin(a)*239-20);c.stroke()
  }
  c.fillStyle='white';c.font='bold 21px Arial';c.fillText(tacho?'90°':'½',0,157)
 })
}
function gauge(g:T.Group,x:number,tacho:boolean){
 const r=.088
 cyl(g,chrome,x,0,-.011,r+.004,.029,'z',64)
 cyl(g,black,x,0,.003,r,.007,'z',64)
 const face=lit(0xffffff,1.54,{map:dial(tacho,0)})
 panel(g,face,x,0,.007,r*2,r*2)
 ring(g,silver,x,0,.013,r,.0024)
 ring(g,chrome,x,0,.013,r-.004,.0014)
 const n=group(g,x,0,.016);n.userData.face=face;n.userData.maps=[face.map]
 box(n,needleMat,.031,0,0,.094,.0027,.0018)
 box(n,white,.053,.0008,.0006,.049,.00066,.001)
 cyl(g,gloss,x,0,.02,.012,.009)
 ring(g,chrome,x,0,.026,.0098,.0014)
 return n
}
function vent(g:T.Group,x:number,y:number,z:number,w:number){
 box(g,chrome,x,y,z,w,.083,.051,.014)
 box(g,black,x,y,z+.011,w-.007,.072,.048,.012)
 for(let j=-2;j<=2;j++){
  box(g,chrome,x,y+j*.012,z+.036,w-.018,.0029,.009).rotation.x=-.27
  box(g,leather,x,y+j*.012-.002,z+.036,w-.018,.002,.01)
 }
 box(g,silver,x,y,z+.046,.042,.008,.012,.003)
 for(let j=-1;j<=1;j++)box(g,padded,x+j*.014,y,z+.052,.001,.006,.001)
}
function label(g:T.Object3D,text:string,x:number,y:number,z:number,w:number,h:number,color='#eef8ff'){
 const map=canvas(192,74,c=>{
  c.fillStyle=color;c.font='bold 49px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,96,40,186)
 })
 return panel(g,lit(0xffffff,1.21,{map,transparent:true,depthWrite:false}),x,y,z,w,h)
}
function steering(parent:T.Object3D){
 const root=group(parent,0,-.28,-.453)
 root.rotation.order='XYZ';root.rotation.x=-.207
 const g=group(root)
 const ringPts:XYZ[]=[],seamPts:XYZ[]=[]
 const N=120
 for(let i=0;i<=N;i++){
  const a=i*TAU/N,x=Math.cos(a),y=Math.sin(a),z=.006*Math.max(0,1-y*y*4)
  ringPts.push([x*.186,Math.max(-.168,y*.186),z])
  seamPts.push([x*.174,Math.max(-.156,y*.174),z+.014])
 }
 pipe(g,wheelhide,ringPts,.0188,156,18)
 pipe(g,chrome,seamPts,.00083,130)
 for(let i=0;i<N;i++){
  const [x,y,z]=seamPts[i],next=seamPts[i+1]
  pipe(g,thread,[[x*.988,y*.988,z-.001],[x*.22+next[0]*.782,y*.22+next[1]*.782,z+.0004]],.00052,1,4)
 }
 for(const side of [-1,1]){
  const x=side*.121
  const grips:XYZ[]=[[side*.144,.107,0],[side*.149,.076,.002],[side*.154,.038,.003],[side*.168,-.033,.002],[side*.15,-.098,0]]
  pipe(g,wheelhide,grips,.019,22,12)
  box(g,silver,x,-.009,.001,.109,.064,.036,.015).rotation.z=side*.21
  box(g,gloss,x,-.006,.008,.108,.055,.04,.012).rotation.z=side*.21
  for(let j=0;j<3;j++){
   box(g,padded,x+side*.013,-.018+j*.014,.029,.033,.012,.006,.002)
   label(g,(side===1?['−','ЗВУК','+']:['−','ТЕМП','+'])[j],x+side*.013,-.018+j*.014,.0325,.025,.009)
  }
  cyl(g,chrome,side*.102,-.004,.032,.012,.008)
  cyl(g,black,side*.102,-.004,.036,.009,.003)
  label(g,'ОК',side*.102,-.004,.038,.015,.008)
  pipe(g,silver,[[side*.062,-.051,0],[side*.041,-.089,.002],[side*.031,-.136,.003],[side*.012,-.162,.005]],.01,15)
  pipe(g,padded,[[side*.053,-.056,0],[side*.032,-.101,0],[side*.021,-.14,0],[side*.014,-.155,0]],.013,15)
  const paddle=box(parent,chrome,side*.158,-.34,-.568,.034,.104,.013,.007)
  paddle.rotation.z=-side*.28;label(parent,side<0?'−':'+',side*.168,-.306,-.559,.035,.018)
  const stalk=box(parent,black,side*.165,-.338,-.622,.151,.031,.038,.009)
  stalk.rotation.z=side*.18
 }
 box(g,black,0,0,-.004,.159,.139,.051,.043)
 box(g,leather,0,.002,.021,.153,.132,.051,.046)
 ring(g,silver,0,.008,.047,.028,.0026)
 cyl(g,gloss,0,.008,.046,.026,.006)
 pipe(g,silver,[[-.022,-.002,.05],[.001,.024,.05],[.021,-.002,.05]],.0022,3)
 pipe(g,silver,[[-.014,.001,.05],[.014,.001,.05]],.0016)
 label(g,'AIRBAG',0,-.034,.048,.036,.008,'#728092')
 pipe(g,padded,[[0,-.072,0],[0,-.16,0]],.017)
 box(g,chrome,0,-.12,.014,.047,.021,.008,.004)
 label(g,'R8 S',0,-.12,.019,.039,.017)
 cyl(g,thread,0,.186,.0001,.0194,.012,'x',24)
 bake(g);return root
}
const faceMat=(t:T.Texture)=>lit(0xffffff,1.28,{map:t})
export class Cockpit{
 scene=new T.Scene();cam=new T.PerspectiveCamera(65,1,.025,4)
 wheel:T.Group;rpm:T.Group;speed:T.Group;digital=canvas(288,360);nav=canvas(640,266)
 signals:T.Object3D[]=[]
 mirror=target(512,152);rear=new T.PerspectiveCamera(38,3.37,.4,250)
 fill=new T.DirectionalLight(0xbadcff,1.4)
 flash=new T.PointLight(0xffae62,0,2.2,1.7)
 mirrorMat=lit(0xffffff,.63,{map:this.mirror.texture})
 stamp='';navKey=-1;active=-1
 constructor(env:T.Texture){
  const scene=this.scene;scene.environment=env;scene.environmentIntensity=.405
  scene.add(new T.HemisphereLight(0xd3e3ff,0x748097,1.15));this.fill.position.set(-2,2.5,3.5)
  scene.add(this.fill,this.flash);this.flash.position.set(-.46,.38,-.74)
  const g=group(scene)
  // Dashboard shell, glazing frame and upholstered door cards.
  box(g,leather,.363,-.35,-.928,1.832,.299,.308,.073)
  box(g,padded,.363,-.216,-.971,1.83,.092,.258,.039)
  for(const [x,w] of [[-.35,.232],[.747,.996]]){
   box(g,carbon,x,-.327,-.556,w,.091,.041,.021)
   box(g,chrome,x,-.368,-.532,w,.008,.006)
   box(g,stripe,x,-.374,-.532,w,.003,.006)
  }
  box(g,leather,.383,-.636,-.713,1.76,.551,.32,.058)
  for(const side of [-1,1]){
   const x=side===-1?-.532:1.244,off=side===-1?.108:.14
   pipe(g,leather,[[x-side*.046,-.263,-1.04],[x,-.137,-.818],[x+side*.021,.092,-.497],[x-side*.017,.335,-.245],[x-side*.044,.379,.03]],.062,26,12)
   pipe(g,padded,[[x-side*.084,-.152,-.941],[x-side*.037,-.095,-.736],[x-side*.034,.146,-.45],[x-side*.074,.34,-.228]],.032,21)
   pipe(g,black,[[x+side*.029,-.147,-.829],[x+side*.073,.041,-.545],[x+side*.052,.291,-.288],[x+side*.024,.41,.14]],.015,25)
   box(g,leather,x,-.456,-.019,.139,.48,1.59,.042)
   box(g,chrome,x-side*.072,-.292,-.132,.008,.01,1.049)
   box(g,stripe,x-side*.077,-.304,-.136,.006,.003,1.036)
   box(g,padded,x-side*.057,-.479,-.08,.089,.094,.76,.036)
   box(g,black,x+side*.034,-.181,-.518,.121,.119,.082,.023)
   const mirror=group(scene,x+side*off,-.113,-.547)
   mirror.rotation.y=-side*.34
   box(mirror,gloss,0,0,0,.261,.139,.061,.029)
   box(mirror,chrome,0,0,.025,.248,.122,.031,.023)
   panel(mirror,this.mirrorMat,0,0,.041,.222,.099)
  }
  box(g,leather,.389,.411,-.036,1.91,.105,1.19,.054)
  box(g,padded,.36,.343,-.406,1.72,.078,.191,.031)
  box(g,black,.409,.303,-.688,.041,.165,.039,.011)
  const mirror=group(scene,.382,.194,-.647);mirror.rotation.y=-.214
  box(mirror,black,0,0,0,.328,.099,.04,.018)
  box(mirror,chrome,0,0,.014,.317,.088,.018,.009)
  panel(mirror,this.mirrorMat,0,0,.024,.304,.078)
  box(mirror,stripe,.121,-.042,.023,.006,.002,.003)
  // Instrument binnacle with an overhanging double stitched brow.
  const hood:XYZ[]=[]
  for(let i=0;i<=40;i++){
   const a=i*Math.PI/40;hood.push([-.259*Math.cos(a),-.291+.147*Math.pow(Math.sin(a),.55),-.615-.018*Math.sin(a)])
  }
  mesh(g,surface([hood,hood.map(([x,y])=>[x*.97,y-.003,-.758]),hood.map(([x,y])=>[x*.98,Math.min(y-.018,-.183),-.933])]),padded)
  pipe(g,leather,hood,.011,50)
  pipe(g,thread,hood.map(([x,y,z])=>[x,y+.001,z+.0108]),.00079,50)
  const cluster=group(scene,0,-.273,-.714)
  cluster.scale.set(.953,.953,1)
  cluster.rotation.x=-.297
  box(cluster,black,0,0,-.02,.464,.215,.051,.03)
  this.rpm=gauge(cluster,-.129,true);this.speed=gauge(cluster,.129,false)
  for(const side of [-1,1]){
   const light=group(cluster,.028*side,.025,.015)
   label(light,'➜',0,0,0,.029,.023,'#83fc46')
   light.rotation.z=side===1?0:Math.PI;this.signals.push(light)
  }
  box(cluster,chrome,0,-.006,.002,.086,.112,.014,.006)
  panel(cluster,faceMat(this.digital),0,-.006,.011,.082,.107)
  for(const x of [-.23,.23])cyl(cluster,gloss,x,-.023,.028,.005,.034)
  vent(g,-.342,-.299,-.587,.126)
  const consoleG=group(g,.45,-.238,-.595);consoleG.rotation.y=-.23;consoleG.rotation.x=-.094
  box(consoleG,leather,0,.016,0,.352,.195,.058,.022)
  box(consoleG,chrome,0,.021,.031,.327,.146,.012,.01)
  box(consoleG,gloss,0,.021,.038,.321,.143,.009,.006)
  panel(consoleG,faceMat(this.nav),0,.021,.043,.303,.125)
  vent(consoleG,-.091,-.107,.028,.138);vent(consoleG,.091,-.107,.028,.138)
  box(consoleG,gloss,0,-.105,.062,.039,.068,.018,.004)
  label(consoleG,'△',0,-.097,.072,.034,.024,'#ff3623')
  box(consoleG,gloss,0,-.251,.048,.352,.184,.067,.016)
  for(const side of [-1,1]){
   const x=side*.123
   cyl(consoleG,silver,x,-.215,.087,.032,.025)
   cyl(consoleG,black,x,-.215,.099,.027,.009)
   ring(consoleG,stripe,x,-.215,.102,.026,.001)
   label(consoleG,'21.5°',x,-.215,.105,.046,.02)
   label(consoleG,'AUTO',x,-.241,.105,.036,.009)
  }
  for(let j=0;j<8;j++){
   box(consoleG,padded,(j-3.5)*.039,-.291,.088,.036,.025,.015,.004)
   label(consoleG,['1','2','3','4','5','6','7','8'][j],(j-3.5)*.039,-.291,.097,.025,.016)
  }
  label(consoleG,'A/C      SYNC',0,-.213,.092,.146,.026)
  box(consoleG,silver,0,-.163,.082,.309,.003,.009)
  box(g,leather,.431,-.72,-.243,.351,.232,.792,.058)
  box(g,carbon,.431,-.594,-.26,.32,.026,.669,.021)
  box(g,silver,.386,-.575,-.322,.123,.02,.213,.007)
  box(g,gloss,.386,-.567,-.322,.116,.013,.201,.007)
  cyl(g,chrome,.387,-.521,-.312,.029,.121,'y')
  box(g,wheelhide,.386,-.45,-.312,.065,.105,.107,.026)
  cyl(g,chrome,.514,-.549,-.241,.042,.064,'y')
  box(g,gloss,.27,-.334,-.538,.051,.051,.018,.016)
  cyl(g,silver,.27,-.334,-.524,.022,.013)
  cyl(g,gloss,.27,-.334,-.516,.018,.006)
  label(g,'START',.27,-.333,-.512,.032,.012,'#ff6541')
  bake(g)
  this.wheel=steering(scene)
  this.mirror.texture.wrapS=T.RepeatWrapping;this.mirror.texture.repeat.x=-1
  this.mirror.texture.updateMatrix()
 }
 update(d:Drive,mirror:boolean){
  const car=d.track.car??0
  if(car!==this.active){
   this.active=car;this.stamp='';this.navKey=-1
   stripe.color.setHex(d.spec.accent).multiplyScalar(.96)
   this.fill.color.setHex([0xbadcff,0xffd5bd,0xd1fff5][car])
   this.wheel.scale.setScalar([1,.958,1.027][car])
   for(const gauge of [this.rpm,this.speed]){
    const {face,maps}=gauge.userData
    face.map=maps[car]??(maps[car]=dial(gauge===this.rpm,car))
   }
  }
  this.signals[0].visible=d.blink===-1;this.signals[1].visible=d.blink===1
  this.rpm.rotation.z=-Math.PI*(.74+1.52*d.rpm/8000)
  this.speed.rotation.z=-Math.PI*(.74+1.52*d.speed/(car===1?320:300))
  this.wheel.rotation.z=-d.steer*(1.13-.67*clamp(d.v/78))-d.side*.018
  this.flash.intensity=.046+.33*Math.pow(Math.max(0,Math.cos((d.s-1)*TAU/32)),4)
  this.mirrorMat.color.setScalar(mirror?.69:.048)
  const stamp=[Math.round(d.speed),d.manual,d.gear,d.lamps,Math.floor(d.s/10),d.slip>.5,d.wipers].join('/')
  if(this.stamp!==stamp){
   this.stamp=stamp
   const c=this.digital.image.getContext('2d') as CanvasRenderingContext2D
   c.fillStyle='#060a11';c.fillRect(0,0,288,360);c.textAlign='center'
   c.fillStyle=['#b6d4ed','#ff875b','#90ffd6'][car];c.font='bold 48px Arial';c.fillText((d.manual?'М':'D')+d.gear,144,55)
   c.fillStyle='#fff';c.font='bold 132px Arial';c.fillText(''+Math.round(d.speed),144,188)
   c.fillStyle='#a0c0dc';c.font='bold 30px Arial';c.fillText('км/ч',144,228);c.fillRect(25,250,238,2)
   c.fillStyle='#ebf8ff';c.font='bold 33px Arial';c.fillText((d.s/1000).toFixed(2)+' км',144,298)
   c.fillStyle=d.slip>.5?'#ff923b':'#5ac4ff';c.font='bold 23px Arial';c.fillText(d.slip>.5?'ЗАНОС':(d.lamps?'СВЕТ    ':'')+(d.wipers?'АВТО':''),144,342)
   this.digital.needsUpdate=true
  }
  const key=Math.floor(d.s/8)+d.track.seed*1000000+Math.floor(d.time/60)
  if(key!==this.navKey){
   this.navKey=key
   const c=this.nav.image.getContext('2d') as CanvasRenderingContext2D
   c.fillStyle='#0d1420';c.fillRect(0,0,640,266);c.save();c.beginPath();c.rect(0,0,388,266);c.clip()
   c.translate(192,164);c.rotate(-.32)
   for(let i=-7;i<=7;i++){
    c.strokeStyle=i%4===0?'#405568':'#223548';c.lineWidth=i%4===0?5:3
    c.beginPath();c.moveTo(i*41,-300);c.lineTo(i*41,300)
    c.moveTo(-340,i*48+d.s*.26%48);c.lineTo(340,i*48+d.s*.26%48);c.stroke()
   }
   c.strokeStyle='#557491';c.lineWidth=13;c.beginPath();c.ellipse(44,24,144,114,0,0,TAU);c.stroke()
   c.strokeStyle=['#68d5ff','#ff9d67','#a1ffc3'][car];c.lineWidth=7;c.beginPath()
   for(let j=-18;j<40;j++){
    const x=pathX(d.s+j*22,d.track.seed)-pathX(d.s,d.track.seed)
    c.lineTo(x*2,-j*10)
   }
   c.stroke();c.fillStyle='#ccff34';c.beginPath();c.moveTo(0,-21);c.lineTo(16,14);c.lineTo(0,9);c.lineTo(-16,14);c.closePath();c.fill();c.restore()
   c.fillStyle='#182436';c.fillRect(388,0,252,266)
   c.fillStyle='#8aa9c6';c.font='bold 24px Arial';c.fillText('МОСКВА',410,44)
   c.fillStyle='#edf4ff';c.font='bold 31px Arial';c.fillText(['Москва-Сити','МКАД','Тоннель'][zone(d.s,d.track.seed).type],410,99,219)
   c.fillStyle='#85cbff';c.font='bold 38px Arial';c.fillText((d.s/1000).toFixed(2)+' км',410,160)
   c.fillStyle='#aabed6';c.font='23px Arial';c.fillText(['Дождь   +12°','Ясно   +14°','Рассвет   +9°'][d.track.weather],410,227)
   this.nav.needsUpdate=true
  }
 }
}
