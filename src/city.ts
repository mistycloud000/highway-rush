import * as T from 'three'
import {Batch,box,canvas,group,lit,pbr,mesh,panel,radial,additive,bake,pipe,TAU,type XYZ} from './art.ts'
import {Drive,pathX,pathY,grade,tangent,rng,zone} from './sim.ts'
import {noiseTex} from './atmosphere.ts'

const col=(x:number,p=1)=>new T.Color(x).multiplyScalar(p)
const steel=col(0x425064),dark=col(0x192431),stone=col(0x696a72),pearl=col(0xaab4bd)
const bulb=col(0xffdc9d,7),warm=col(0xffa255,1.04),ice=col(0xa9deff,2.3),ruby=col(0xff1420,2.9),amber=col(0xffae56,2.5),blue=col(0x3e88ff,1.5)
const cube=new T.BoxGeometry(),quad=new T.PlaneGeometry()
function facadeTex(){
 const rand=rng(265)
 return canvas(1024,1024,c=>{
  c.fillStyle='#121d2b';c.fillRect(0,0,1024,1024)
  for(let i=0;i<64;i++){
   const temp=rand(),density=.07+rand()*.62
   c.fillStyle=rand()>.78?'#34465a':'#1c283a';c.fillRect(0,i*16,1024,2)
   let color='',strength=0
   for(let j=0;j<64;j++){
    const x=j*16,y=i*16
    if(j===0||rand()>.62){
     strength=rand()<density?.35+rand()*.65:.06+rand()*.11
     color=rand()<.33+temp*.28?'#94cfff':rand()>.36?'#ffd399':'#f9f5dd'
    }
    c.globalAlpha=strength;c.fillStyle=color;c.fillRect(x+1,y+3,14,10)
    c.globalAlpha=strength*.61;c.fillStyle='white';c.fillRect(x+1,y+3,14,2)
    c.globalAlpha=rand()*.55;c.fillStyle='#071524';c.fillRect(x+rand()*11,y+5,rand()*9,8)
    c.globalAlpha=1;c.fillStyle='#101624';c.fillRect(x+7,y+3,1,10)
   }
  }
 },true)
}
const facade=new T.ShaderMaterial({uniforms:{windows:{value:facadeTex()},fogCol:{value:new T.Color()},mist:{value:.002},night:{value:1}},
 vertexShader:`
 varying vec3 tint; varying vec3 w; varying vec2 tc; varying vec3 n;
 void main(){
  vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  float width=abs(normal.z)>.5?size.x:size.z;
  tc=uv*vec2(ceil(width/2.32),ceil(size.y/3.22))/64.+floor(mod(abs(instanceMatrix[3].xz),64.))/64.;
  n=normalize(mat3(modelMatrix*instanceMatrix)*normal);
  vec4 pos=modelMatrix*instanceMatrix*vec4(position,1.);
  w=pos.xyz;tint=instanceColor;
  gl_Position=projectionMatrix*viewMatrix*pos;
 }`,fragmentShader:`
 varying vec3 tint;varying vec3 w,n; varying vec2 tc;
 uniform sampler2D windows;uniform vec3 fogCol;uniform float mist,night;
 void main(){
  vec3 face=texture2D(windows,tc).rgb;
  vec3 ray=w-cameraPosition;
  float dist=length(ray);
  float spec=pow(1.-abs(dot(n,normalize(ray))),3.);
  float litSide=.51+.48*abs(n.z);
  float grad=.51+.49*smoothstep(0.,52.,w.y);
  vec3 color=(face*mix(.7,1.55,night)*grad+.018+spec*.079)*tint*litSide;
  color+=vec3(.034,.048,.083)*smoothstep(12.,105.,w.y)*litSide;
  color*=1.-abs(n.y)*.86;
  float fog=1.-exp(-mist*mist*dist*dist);
  gl_FragColor=vec4(mix(color,fogCol,fog),1.);
 }`})
const facades=[col(0xaed5ff),col(0x708ad1),col(0xf6d9a6),col(0x93add0),col(0x76a9bb),col(0xb6bed1)]
const treeTex=canvas(256,384,c=>{
 const r=rng(396);c.fillStyle='#141e23';c.fillRect(119,148,17,236)
 function limb(x:number,y:number,l:number,a:number,n:number){
  const xx=x+Math.sin(a)*l,yy=y-Math.cos(a)*l
  c.strokeStyle='#0b1219';c.lineWidth=n*1.24;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke()
  if(n>1)for(let i=0;i<3;i++)limb(xx,yy,l*(.59+r()*.2),a+(i-1)*.76+r()*.52-.26,n-1)
  else for(let k=0;k<22;k++){
   c.fillStyle=['#0b161e','#102125','#182c2f','#09121b'][Math.floor(r()*4)]
   c.beginPath();c.arc(xx+r()*24-12,yy+r()*27-12,1+r()*5,0,TAU);c.fill()
  }
 }
 for(let i=0;i<14;i++)limb(127,300-r()*130,51+r()*16,r()*2.3-1.15,5)
})
function signMap(top:string,bottom:string,number:number,led=false,bill=false){
 return canvas(768,256,c=>{
  const color=bill?'#12192a':led?'#0f1318':'#074398'
  c.fillStyle=color;c.fillRect(0,0,768,256)
  c.strokeStyle=led?'#373a3a':'#e6ecff';c.lineWidth=6;c.strokeRect(6,6,756,244)
  c.fillStyle=led?'#ffc04b':'white';c.font='bold 58px Arial';c.fillText(top,36,92,650)
  c.font='bold 42px Arial';c.fillText(bottom,36,173,502)
  if(bill){c.fillStyle='#c6ff00';c.fillRect(36,203,206,9);return}
  c.font='bold 108px Arial';c.fillText(number%2?'↗':'↑',629,204)
  if(!led){
   c.fillStyle='#268a64';c.fillRect(38,193,100,43);c.fillStyle='#fff';c.font='bold 31px Arial';c.fillText(number%3?'М-11':'М-1',49,226)
   c.fillText((number%4+1)*500+' м',167,226)
  }
 })
}
const boards=[
 ['ЦЕНТР','Москва-Сити'],['СЕВЕР','Ленинградское ш.'],['МКАД','Внутреннее кольцо'],['ШЕРЕМЕТЬЕВО','Химки'],['КУТУЗОВСКИЙ','Садовое кольцо'],['ВОСТОК','Шоссе Энтузиастов'],['ТТК','Пресненская наб.'],['ЮГ','Внуково'],['МОКРАЯ ДОРОГА','Соблюдайте дистанцию'],['ТОННЕЛЬ','Включите ближний свет'],['НОЧНАЯ ВОЛНА','98.8   /   МОСКВА'],['ВЕКТОР','Топливо нового поколения'],['МОСКВА','Движение без границ']
].map(([a,b],i)=>lit(0xffffff,i<8?.96:1.5,{map:signMap(a,b,i,i===8||i===9,i>9)}))
const lampMaterial=lit(0xffffff,1,{...additive})
const neon=lit(0xffffff)
const wall=pbr(0xffffff,.68,.09)
const tree=lit(0xffffff,.91,{map:treeTex,alphaTest:.4,side:T.DoubleSide})
const win=new T.BoxGeometry()
const ceramic=lit(0xffffff,.82,{map:canvas(1024,768,c=>{
 const r=rng(968)
 c.fillStyle='#18202a';c.fillRect(0,0,1024,768)
 for(let row=0;row<32;row++)for(let j=0;j<20;j++){
  const band=row===19||row===20,lower=row>=25
  const p=.73+.18*Math.cos(j*.314)+.085*r()
  const tone=band?[31,75,97]:lower?[39,44,55]:[127,126,126]
  c.fillStyle='rgb('+tone.map(n=>Math.floor(p*n)).join(',')+')'
  c.fillRect(j*51.2,row*24,50,23)
  c.fillStyle='rgba(255,244,198,.22)';c.fillRect(j*51.2,row*24,50,1)
 }
 const shade=c.createLinearGradient(0,0,0,768)
 shade.addColorStop(0,'#050d18db');shade.addColorStop(.33,'#21160a1a');shade.addColorStop(.56,'#09152730');shade.addColorStop(.8,'#0d131b89');shade.addColorStop(1,'#080d19dd')
 c.fillStyle=shade;c.fillRect(0,0,1024,768)
 const pool=c.createRadialGradient(515,315,14,515,315,440)
 pool.addColorStop(0,'#f9c77859');pool.addColorStop(1,'#ffb04a00')
 c.fillStyle=pool;c.fillRect(0,0,1024,768)
})})
const roofPanel=lit(0xffffff,.79,{map:canvas(1024,512,c=>{
 c.fillStyle='#1b2029';c.fillRect(0,0,1024,512)
 for(let j=0;j<64;j++){
  c.fillStyle='#32343b';c.fillRect(j*16,0,13,512)
  c.fillStyle='#47464b';c.fillRect(j*16,0,2,512)
 }
 for(const x of [198,826]){
  const gr=c.createLinearGradient(x-164,0,x+164,0)
  gr.addColorStop(0,'#ffc07500');gr.addColorStop(.5,'#ffca85a8');gr.addColorStop(1,'#ffc07500')
  c.fillStyle=gr;c.fillRect(x-164,0,328,512)
 }
 for(const y of [0,250,506]){c.fillStyle='#101828';c.fillRect(0,y,1024,7)}
})})
const arrowMat=lit(0xffffff,2.1,{map:canvas(128,128,c=>{
 c.fillStyle='#020609';c.fillRect(0,0,128,128)
 c.strokeStyle='#27eb7e';c.lineWidth=11;c.beginPath();c.moveTo(64,20);c.lineTo(64,104);c.moveTo(23,61);c.lineTo(64,104);c.lineTo(105,61);c.stroke()
})})
export class World{
 root:T.Group
 solid:Batch;light:Batch;glow:Batch;blocks:Batch;trees:Batch;signs:Batch[];walls:Batch;roof:Batch;arrows:Batch
 last=NaN;seed=-1;lastRange=0;menu:boolean
 constructor(parent:T.Scene,menu=false){
  const root=this.root=group(parent);this.menu=menu
  const size=menu?.25:1
  this.solid=new Batch(root,cube,wall,Math.ceil(4600*size))
  this.walls=new Batch(root,cube,ceramic,224)
  this.roof=new Batch(root,cube,roofPanel,112)
  this.arrows=new Batch(root,quad,arrowMat,66)
  this.light=new Batch(root,cube,neon,Math.ceil(2500*size))
  this.glow=new Batch(root,quad,lampMaterial,menu?120:520)
  this.blocks=new Batch(root,win,facade,menu?290:480)
  this.trees=new Batch(root,quad,tree,menu?20:600)
  this.signs=boards.map(m=>new Batch(root,quad,m,14))
  if(menu)this.parking()
 }
 flush(){for(const b of [this.solid,this.light,this.glow,this.blocks,this.trees,this.roof,this.walls,this.arrows,...this.signs])b.flush()}
 tower(x:number,z:number,w:number,h:number,t:number,base=0,depth=w*.86){
  const tone=facades[t%6]
  if(t===6){
   for(let i=0;i<23;i++){
    const angle=i*.063,y=base+(i+.5)*h/23
    this.blocks.add(x,y,z,w,h/23+.1,w,angle,0,0,facades[0])
    this.light.add(x,y+h/46,z,w+.18,.28,w+.18,angle,0,0,ice)
   }
  }else{
   const steps=t===7?5:t===8?3:1
   for(let i=0;i<steps;i++){
    const topW=w*(1-i*.145),xx=x+(t===7?-1:1)*i*w*.0725
    this.blocks.add(xx,base+(i+.5)*h/steps,z,topW,h/steps+.015,depth,0,0,0,tone)
    if(h>52)this.light.add(xx,base+(i+1)*h/steps,z,topW+.3,.45,depth+.32,0,0,0,t===8?amber:t===1?blue:ice)
   }
   if(h>50){
    for(const side of [-1,1])this.light.add(x+side*(w*.489),base+h*.48,z+depth*.51,.31,h*.96,.32,0,0,0,t===2?amber:ice)
    if(t===7||t===1){
     this.solid.add(x,base+h+6,z,.43,12,.43,0,0,0,dark)
     this.light.add(x,base+h+12,z,.76,.87,.8,0,0,0,ruby)
    }
   }
  }
  this.light.add(x,base+h+.76,z,.78,.92,.8,0,0,0,ruby)
  this.glow.add(x,base+h+.8,z+.42,6,5,1,0,0,0,col(0xe92123,.42))
 }
 skyline(x:number,z:number,scale=1){
  for(const [dx,dz,w,h,t] of [[-86,-15,30,66,3],[-61,8,20,101,8],[-42,-11,22,125,2],[-21,7,18,81,6],[1,0,21,149,7],[23,-6,19,116,1],[40,8,22,92,0],[67,-9,29,138,8],[92,9,20,76,4],[109,-4,22,53,1]]){
   this.tower(x+dx*scale,z+dz*scale,w*scale,h*scale,t,-11)
  }
 }
 // A floodlit, stepped post-war high-rise on the opposite bank.
 riverside(x:number,z:number){
  const tone=col(0xffd0a0,1.35),cornice=col(0xffb360,1.16)
  const tier=(cx:number,w:number,y:number,h:number,depth:number)=>{
   this.blocks.add(cx,y+h/2,z,w,h,depth,0,0,0,tone)
   this.light.add(cx,y+h,z,w+.8,.36,depth+.72,0,0,0,cornice)
   for(const l of [-1,1]){
    this.light.add(cx+l*w*.437,y+h*.482,z+depth*.51,.43,h*.95,.3,0,0,0,cornice)
    this.solid.add(cx+l*w*.5,y+h*.5,z+.1,.88,h+.86,depth+.72,0,0,0,pearl)
   }
  }
  tier(x,96,-12,28,21);tier(x,46,16,19,24);tier(x,28,35,27,19)
  for(const l of [-1,1]){
   tier(x+36*l,13,16,10,16)
   tier(x+18*l,7,35,7,11)
   this.light.add(x+18*l,45,z,.68,6,.68,0,0,0,cornice)
  }
  for(let i=0;i<5;i++)tier(x,22-i*4,62+i*3,3,14-i*2.7)
  this.light.add(x,87,z,.69,22,.69,0,0,0,bulb)
  this.light.add(x,98,z,1.83,1.98,1.8,0,0,0,ruby)
  this.glow.add(x,98,z+1,12,12,1,0,0,0,col(0xff1a19,1.5))
 }
 parking(){
  this.root.rotation.y=-.59
  const r=rng(97)
  for(let i=0;i<110;i++){
   const x=(r()-.5)*510,z=-136-r()*263,w=6+r()*21,h=12+r()*53
   this.blocks.add(x,h*.5-11,z,w,h,w*.85,0,0,0,facades[i%6])
   if(i%4===0)this.light.add(x,h-10.7,z,w+.15,.49,w*.85,0,0,0,i%8===0?ice:amber)
  }
  this.skyline(19,-249,.71)
  this.riverside(-59,-207)
  for(let i=-20;i<=20;i++){
   const x=i*2.1
   this.solid.add(x,.47,-12,.067,.94,.078,0,0,0,steel)
   this.solid.add(x,.083,-12,2.11,.16,.49,0,0,0,dark)
   if(i%5===0){
    this.light.add(x,.19,-11.74,1.8,.034,.04,0,0,0,ice)
    this.glow.add(x,.22,-11.71,2,.96,1,0,0,0,col(0x6ab7ff,.48))
   }
  }
  for(let j=-19;j<=19;j++){
   const h=7+r()*9
   this.blocks.add(j*7.8,h*.5-5,-82-r()*5,7,h,9,0,0,0,facades[Math.abs(j)%6])
   this.light.add(j*7.8,h-4.9,-80,6,.11,4,0,0,0,j%3?amber:ice)
  }
  for(const y of [.35,.58,.93])this.solid.add(0,y,-12,84,.055,.067,0,0,0,steel)
  for(const x of [-11,7.3,16]){
   this.solid.add(x,3.5,-9,.112,7,.12,0,0,0,steel)
   this.solid.add(x-.81,7,-9,1.9,.08,.128,0,0,0,steel)
   this.light.add(x-1.39,6.94,-9,.95,.102,.38,0,0,0,bulb)
   this.glow.add(x-1.39,6.87,-8.98,5.7,5.7,1,0,0,0,warm)
  }
  this.flush()
 }
 update(d:Drive,range:number,fog:T.FogExp2){
  const u=facade.uniforms;u.mist.value=fog.density;u.fogCol.value.copy(fog.color);u.night.value=d.track.weather===2?.36:1
  if(this.menu)return
  const id=Math.floor(d.s/32),k=d.track.seed
  if(id===this.last&&this.seed===k&&range===this.lastRange)return
  this.last=id;this.seed=k;this.lastRange=range
  const solid=this.solid,light=this.light,glow=this.glow
  const count=Math.ceil(range/32)+2
  for(let i=id-4;i<=id+count;i++){
   const s=i*32,z=-s,x=pathX(s,k),y=pathY(s,k),a=-tangent(s,k),b=grade(s,k),r=rng(k+i*3727),area=zone(s+16,k)
   const tunnel=area.type===2
   for(let j=0;j<4;j++){
    const q=s+j*8+4,mx=pathX(q,k),my=pathY(q,k),yaw=-tangent(q,k),pitch=grade(q,k),len=8.052/Math.cos(yaw)
    for(const l of [-1,1]){
     const xx=mx+l*10.54
     solid.add(xx,my+.38,-q,.39,.78,len,yaw,pitch,0,stone)
     solid.add(xx,my+.862,-q,.238,.114,len,yaw,pitch,0,pearl)
     light.add(xx-l*.209,my+.53,-q,.033,.1,.26,yaw,pitch,0,l===1?amber:ruby)
     if(tunnel){
      this.walls.add(xx+l*.42,my+3.49,-q,.68,7.3,len+.05,yaw,pitch)
      solid.add(xx-l*.255,my+5.61,-q,1.82,3.14,len+.19,yaw,pitch,l*.63,steel)
      solid.add(xx-l*.091,my+3.93,-q,.417,.33,len+.075,yaw,pitch,0,dark)
      if(j===2&&i%2===0){
       solid.add(xx-l*.11,my+2.01,-q,.257,2.48,1.16,yaw,0,0,dark)
       solid.add(xx-l*.28,my+1.93,-q,.108,2.24,1.01,yaw,0,0,col(0x075546))
       light.add(xx-l*.28,my+3.37,-q,.13,.26,1.17,yaw,0,0,col(0x51ff98,1.63))
       glow.add(xx-l*.32,my+3.3,-q+.63,1.7,1.29,1,yaw,0,0,col(0x42ff9c,.34))
      }
      solid.add(xx,my+1.31,-q,.251,.249,len,yaw,pitch,0,dark)
      light.add(xx-l*.17,my+1.65,-q,.18,.086,len,yaw,pitch,0,amber)
      solid.add(xx-l*.076,my+3.5,-q,.19,5.8,.16,yaw,0,0,steel)
      light.add(mx+l*6.73,my+6.02,-q,1.2,.16,5.78,yaw,pitch,0,bulb)
      glow.add(mx+l*6.73,my+5.97,-q+2.9,4,2.26,1,yaw,0,0,warm)
      solid.add(mx+l*2.4,my+6.1,-q,.22,.41,len,yaw,pitch,0,dark)
     }else{
      solid.add(xx,my+1.046,-q,.083,.35,.095,yaw,0,0,steel)
      solid.add(xx,my+1.207,-q,.13,.1,len,yaw,pitch,0,steel)
      if(area.type===1&&i%9>=3&&!area.forest){
       solid.add(xx+l*.35,my+2.11,-q,.22,3.75,len,yaw,pitch,0,steel)
       solid.add(xx+l*.12,my+2.11,-q,.15,3.84,.13,yaw,0,0,pearl)
       for(let z=0;z<3;z++)solid.add(xx+l*.19,my+1.8+z*.68,-q,.086,.057,len,yaw,pitch,0,dark)
      }
     }
    }
    if(tunnel){
     this.roof.add(mx,my+6.53,-q,22.1,.71,len+.2,yaw,pitch)
     if(j===1&&i%3===0){
      solid.add(mx,my+5.48,-q,20,.164,.16,yaw,0,0,dark)
      for(let lane=-2;lane<=2;lane++){
       const off=lane*3.76
       this.arrows.add(mx+off,my+5.16,-q-off*Math.sin(yaw)+.15,.84,.84,1,yaw)
      }
     }
     solid.add(mx,my+6.07,-q,21,.18,.28,yaw,0,0,steel)
    }
   }
   if(tunnel){
    if(i%4===0&&i%3!==0)this.signs[6].add(x,y+4.82,z,5,1.58,1,a)
    if(zone(s-16,k).type!==2){
     solid.add(x,y+8.7,z,67,5.2,4,a,0,0,stone)
     for(const l of [-1,1])solid.add(x+l*22,y+4,z,22,9,4,a,0,0,stone)
     this.signs[9].add(x,y+7.62,z+2.41,8,2.2,1,a)
    }
    continue
   }
   for(const side of [-1,1]){
    const xx=x+side*10.27
    solid.add(xx,y+4.94,z,.137,9.87,.147,a,0,0,steel)
    solid.add(xx-side*1.23,y+9.98,z,2.86,.123,.123,a,0,side*.126,steel)
    solid.add(xx-side*.48,y+9.53,z,1.4,.073,.074,a,0,-side*.639,steel)
    const lx=xx-side*2.34
    solid.add(lx,y+9.907,z,1.38,.169,.57,a,0,0,dark)
    light.add(lx,y+9.806,z,1.19,.145,.533,a,0,0,bulb)
    glow.add(lx,y+9.742,z+.23,7.4,7.3,1,a,0,0,warm)
    glow.add(lx,y+9.726,z+.27,10.7,.318,1,a,0,0,col(0xffce86,.52))
    if(area.bridge){
     if(i%4===0){
      solid.add(xx+side*1.8,y+13,z,1.9,29,2.6,a,0,0,pearl)
      light.add(xx+side*.82,y+13,z,.073,28.1,2.04,a,0,0,ice)
      for(const dir of [-1,1])for(let j=0;j<7;j++){
       const len=12+j*7.92
       solid.add(xx+side*1.2+Math.sin(-a)*dir*len*.5,y+12,z-dir*len*.5,.092,.092,Math.hypot(len,22),a,-dir*Math.atan2(22,len),0,pearl)
      }
     }
    }else if(area.forest||r()<.21){
     for(let j=0;j<17;j++){
      const h=7+r()*11
      this.trees.add(xx+side*(3+r()*28),y+h*.41,z-r()*32,h*.82,h,1,r()*.63)
     }
    }
    if(!area.bridge&&!area.forest){
     const city=area.type===0
     if(city){
      for(let j=0;j<5;j++){
       const w=12+r()*16,h=13+r()**2*72,dx=side*(24+j*32+r()*9)
       this.blocks.add(x+dx,y+h*.5-5,z-r()*17,w,h,w*.86,a,0,0,facades[Math.floor(r()*6)])
       if(h>42){
        light.add(x+dx,y+h-4.7,z-7,w,.17,w*.93,a,0,0,i%4?ice:amber)
        light.add(x+dx,y+h-4.2,z,.58,.56,.58,a,0,0,ruby)
       }
      }
     }else{
      const h=5+r()*9
      solid.add(xx+side*27,y+h*.5-2,z,23,h,30,a,0,0,steel)
      light.add(xx+side*15.34,y+h*.63,z,.21,.67,25,a,0,0,ice)
      if(i%6===0){
       solid.add(xx+side*9,y+4.9,z,10,.64,22,a,0,0,pearl)
       light.add(xx+side*9,y+4.77,z,10.23,.257,22.16,a,0,0,amber)
       for(const j of [-1,0,1])solid.add(xx+side*9,y+2,z+j*6,1.06,5,1.39,a,0,0,stone)
      }
     }
    }
   }
   if(!area.bridge&&(i===2||i%7===0&&i!==0||i%11===5)){
    for(const l of [-1,1])solid.add(x+10.1*l,y+3.57,z,.246,7.14,.23,a,0,0,steel)
    for(const height of [5.77,6.95])solid.add(x,y+height,z,20.55,.22,.23,a,0,0,steel)
    const n=i===2?0:Math.floor(r()*8)
    this.signs[n].add(x-3.33,y+6.11,z+.66,6.36,2.13,1,a)
    this.signs[i%11===5?8:(n+1)%8].add(x+3.33,y+6.11,z+.66,6.36,2.13,1,a)
   }else if(i%5===3){
    const l=i%2?1:-1
    solid.add(x+l*16,y+3.9,z,.4,8,.4,a,0,0,dark)
    this.signs[10+Math.floor(3*r())].add(x+l*16,y+7.2,z+.66,10.7,3.61,1,-l*.47)
   }
   if(area.bridge){
    for(const l of [-1,1]){
     const px=x+l*(63+r()*34)
     this.blocks.add(px,y+3,z,32,14+r()*9,31,0,0,0,facades[Math.abs(i)%6])
     light.add(px,y+.1,z,.23,.54,31,0,0,0,bulb)
     for(let j=0;j<3;j++){
      light.add(px-l*16.1,y+1,z+j*9,.52,.57,.53,0,0,0,amber)
      glow.add(px-l*16.6,y+1,z+j*9+1,5,4,1,a,0,0,warm)
     }
    }
   }
   if(area.bridge&&i%4===0){
    for(const l of [-1,1]){
     light.add(x+l*11.8,y+27.65,z,.52,.48,.52,a,0,0,ruby)
     glow.add(x+l*11.8,y+27.65,z+1.5,4,4,1,a,0,0,ruby)
     light.add(x+l*10.34,y+1.25,z-16,.074,.044,32.15,a,b,0,ice)
    }
   }
   if(!area.bridge&&(i%16===10||area.type===1&&i%8===4)){
    solid.add(x,y+7.1,z,110,1.39,10,.32,0,0,stone)
    for(const l of [-1,1]){
     solid.add(x+l*13,y+2.32,z-l*4,2.32,11,4,0,0,0,steel)
     solid.add(x,y+8.21,z+l*4.83,110,1.029,.23,.32,0,0,steel)
    }
    light.add(x,y+6.34,z+.79,23,.131,1,.32,0,0,bulb)
   }
  }
  const shore=Math.floor((d.s+900)/5400)*5400+1008
  if(shore>d.s-116&&shore<d.s+range+160)this.riverside(pathX(shore,k)-79,-shore)
  for(let i=Math.floor(d.s/720)-1;i<=Math.floor(d.s/720)+1;i++){
   const s=i*720+376
   if(s<d.s-160||s>d.s+range+220||zone(s,k).type===2)continue
   this.skyline(pathX(s,k)+(i%2?-1:1)*129,-s,.94)
  }
  this.flush()
 }
}
