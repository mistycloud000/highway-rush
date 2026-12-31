import * as T from 'three'
import {group,envMap,mesh,pbr,box,lit} from './art.ts'
import {Drive,specFor,damp,grade,pathX,pathY,zone,tangent,clamp} from './sim.ts'
import {Pavement,Sky,skyColors} from './atmosphere.ts'
import {heroCar,Fleet,heroPaint,paintWetness} from './cars.ts'
import {World} from './city.ts'
import {Cockpit} from './cabin.ts'
import {Finish,Rain,target} from './post.ts'
import {type Settings,paints,finishFor} from './config.ts'

export class Graphics{
 gl:T.WebGLRenderer
 scene=new T.Scene()
 fog=new T.FogExp2(0x304561,.0037)
 cam=new T.PerspectiveCamera(65,1,.04,1150)
 env=envMap()
 sky=new Sky(this.scene)
 ground=new Pavement(this.scene)
 city=new World(this.scene)
 plaza=new World(this.scene,true)
 traffic=group(this.scene)
 fleet=new Fleet(this.traffic)
 hero=heroCar(this.scene)
 cars=[this.hero];preview?:number;current=-1;appearance:[number,number]=[0,0]
 cabin=new Cockpit(this.env)
 rain=new Rain(this.scene,this.cabin.scene)
 fx=new Finish()
 copy=target(1,1,false)
 key=new T.DirectionalLight(0xc3d8ff,1.35)
 hemi=new T.HemisphereLight(0xadc6ed,0x4c4444,.83)
 rim=new T.DirectionalLight(0xffc784,2.1)
 spot=new T.PointLight(0xffd4a0,2,16,1.8)
 parkingLight=new T.PointLight(0xbde1ff,0,17,2)
 hood=group(this.scene)
 cfg:Settings
 garage=false;angle=0;targetAngle=0
 frame=0;view=0;zoom=0;time=0;auto=1;slow=0;fast=0;sizeKey='';avgFrame=1/60
 yaw=0;look=0;goalYaw=0;goalLook=0;exposure=1;calls=0;tris=0
 constructor(canvas:HTMLCanvasElement,settings:Settings){
  this.cfg=settings
  const gl=this.gl=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',stencil:false})
  gl.toneMapping=T.ACESFilmicToneMapping;gl.info.autoReset=false
  this.scene.environment=this.env;this.scene.environmentIntensity=.72;this.scene.fog=this.fog
  this.scene.add(this.key,this.hemi,this.rim,this.spot,this.parkingLight)
  this.key.position.set(-4,7,2);this.rim.position.set(3,3,-6);this.parkingLight.position.set(-3,3.8,1.6)
  box(this.hood,heroPaint,0,.83,-1.45,1.83,.164,1.8,.081)
  for(const l of [-1,1])box(this.hood,heroPaint,l*.602,.906,-1.414,.129,.024,1.64,.012).rotation.y=-l*.084
  this.cam.rotation.order=this.cabin.cam.rotation.order=this.cabin.rear.rotation.order='YXZ'
  this.cam.layers.enable(1)
  this.resize(true)
 }
 resize(force=false){
  const c=this.cfg,w=Math.max(innerWidth,2),h=Math.max(innerHeight,2)
  const ratio=Math.min(1.5,devicePixelRatio,Math.sqrt(3.7e6/w/h))*c.scale*this.auto
  const width=Math.max(64,Math.round(w*ratio)),height=Math.max(64,Math.round(h*ratio))
  const key=[width,height,c.reflections].join('/')
  if(!force&&key===this.sizeKey)return
  this.sizeKey=key;this.gl.setSize(width,height,false);this.fx.resize(width,height)
  this.copy.setSize(width,height)
  const m=c.reflections===3?.54:.33
  this.ground.target.setSize(Math.max(128,Math.round(width*m)),Math.max(96,Math.round(height*m)))
  this.cam.aspect=this.cabin.cam.aspect=w/h
 }
 adapt(dt:number){
  if(!this.cfg.adaptive){this.auto=1;this.slow=this.fast=0;return}
  const target=1/Math.min(this.cfg.limit||60,60)
  this.avgFrame=damp(this.avgFrame,Math.min(.1,dt),3,dt)
  if(this.avgFrame>target*1.17){this.slow++;this.fast=0}else if(this.avgFrame<target*1.085){this.fast++;this.slow=Math.max(0,this.slow-.83)}
  if(this.slow>23){this.auto=Math.max(.62,this.auto-.08);this.slow=0}
  if(this.fast>235){this.auto=Math.min(1,this.auto+.045);this.fast=0}
 }
 draw(d:Drive,menu:boolean,dt:number){
  this.frame++;this.time+=dt;this.resize()
  const c=this.cfg,gl=this.gl,cam=this.cam,scene=this.scene,k=d.track.seed,s=d.s,t=this.time
  const inside=!menu&&this.view===0,third=!menu&&this.view===2
  const car=menu?(this.preview??c.car):(d.track.car??0),model=specFor(car)
  if(car!==this.current){
   this.hero.g.visible=false
   this.hero=this.cars[car]??(this.cars[car]=heroCar(scene,model.type))
   this.current=car
   this.appearance=finishFor(car,c)
  }
  const tunnel=menu?0:zone(s,k).tunnel,wx=menu?0:d.track.weather,rain=wx===0?1-tunnel:0
  const x=pathX(s,k)+d.x,y=pathY(s,k),z=-s,turn=-tangent(s,k),slope=grade(s,k)
  const steer=turn-d.side*.012
  const fog=this.fog;fog.color.setHex(skyColors[wx]).lerp(new T.Color(0x64534b),tunnel*.73)
  fog.density=menu?.00196:1.88/c.range
  this.zoom=damp(this.zoom,clamp((d.speed-75)/210)*6.7,3,dt)
  this.yaw=damp(this.yaw,this.goalYaw,11,dt);this.look=damp(this.look,this.goalLook,11,dt)
  if(menu){
   const p=Math.sin(t*.094),w=cam.aspect
   const factor=clamp(1.7/w,1,2.15)
   cam.position.set((-4.95+.51*p)*factor,1.28+Math.sin(t*.149)*.16,(5.9+.43*p)*factor)
   cam.fov=w<1.2?51:40
   if(this.garage){
    cam.position.set(-5.42*factor,1.34,6.34*factor)
    cam.lookAt(-1.35,w<1.15?-1.34:.98,-1.05)
    if(w<1.15){cam.position.set(-5.6*factor,1.42,6.5*factor);cam.lookAt(0,-1.13*factor,0)}
   }else cam.lookAt(-1.17,1.095,-.772)
  }else{
   const v=d.v*.000035*c.shake,shake=(Math.sin(t*39)+Math.sin(t*74))*(v+d.impact*.017*c.shake)
   const vp=c.fov+this.zoom+clamp((1.55-cam.aspect)*16,0,17)
   cam.fov=third?vp+1:vp
   if(third){
    const orbit=turn+this.yaw
    cam.position.set(x+Math.sin(orbit)*6.84,y+2.64-slope*6.8+shake,z+Math.cos(orbit)*6.84)
    cam.rotation.set(slope-.184+this.look,orbit-d.side*.005,d.roll*.24)
   }else{
    const side=inside?-.365-d.roll*.74:0
    cam.position.set(x+side,y+(inside?model.eye:model.eye-.134)+shake,z+side*-Math.sin(turn)+(inside?.064:-.59))
    cam.rotation.set(slope-(inside?.132:.044)+this.look+d.pitch*.64+shake*.42,steer+this.yaw,d.roll*.52)
   }
   if(inside){
    const head=this.cabin.cam;head.fov=vp
    head.position.set(-d.roll*.52,shake*.43,d.pitch*.63)
    head.rotation.set(-.132+this.look+d.pitch*.47+shake*.21,this.yaw+d.side*.0026,d.roll*.33)
    head.updateProjectionMatrix();this.cabin.update(d,c.mirror)
   }
  }
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  this.sky.update(cam,t,wx,fog.color)
  this.hemi.intensity=(menu?.86:wx===2?1.53:.79)+.21*tunnel
  this.key.intensity=menu?2.25:wx===2?1.69:.89
  this.rim.intensity=menu?2.65:1.05
  this.spot.position.set(menu?3:x-1,menu?4.3:y+6,menu?-1.5:z-4)
  this.spot.intensity=menu?96:31+Math.cos(s*.19635)*18
  this.parkingLight.intensity=menu?85:0
  this.plaza.root.visible=menu;this.city.root.visible=this.traffic.visible=!menu
  this.hero.g.visible=menu||third;this.hood.visible=!menu&&this.view===1
  const [paint,rim]=car===c.car?[c.paint,c.wheel]:this.appearance
  heroPaint.color.setHex(paints[paint]?.[1]??paints[0][1])
  this.hero.wheels.forEach((set,i)=>{
   set.visible=rim===i
   if(set.visible)for(const wheel of set.children)wheel.rotation.x=menu?0:-s/this.hero.radius
  })
  if(menu){
   this.angle=damp(this.angle,this.garage?this.targetAngle:0,9,dt)
   this.hero.g.position.set(0,0,0);this.hero.g.rotation.set(0,this.angle,0)
   this.plaza.update(d,c.range,fog)
  }else{
   this.city.update(d,c.range,fog);this.fleet.update(d,c.range,c.shadows,rain)
   const vehicle=third?this.hero.g:this.hood
   vehicle.position.set(x,y+.014+(third?0:model.eye-1.254),z);vehicle.rotation.set(slope+d.pitch,steer,d.roll,'YXZ')
  }
  this.hero.beams.visible=menu||d.lamps
  paintWetness(rain)
  this.hero.shade.visible=c.shadows;this.hero.stop.visible=!menu&&d.accel< -3;this.hero.tail.opacity=this.hero.stop.visible?1:.64
  this.hero.turns.forEach((v,i)=>v.visible=!menu&&d.blink===(i?1:-1))
  this.ground.update(d,menu,c,fog,this.angle)
  this.rain.update(d,rain,c.rain,dt,inside,t,this.copy)
  this.exposure=damp(this.exposure,menu?1.18:wx===2?1:1.2-tunnel*.17,2.9,dt)
  gl.toneMappingExposure=this.exposure
  gl.info.reset();gl.autoClear=true
  const streaks=this.rain.streaks,visible=streaks.visible
  streaks.visible=false
  if(c.reflections>=2&&(c.reflections===3||this.frame%2===0||this.frame<=2||!menu))
   this.ground.reflect(gl,scene,cam,d,menu)
  if(inside&&c.mirror&&(this.frame%4===0||this.frame<=2)){
   const rear=this.cabin.rear;rear.position.set(x,y+model.eye+.066,z+1.52);rear.rotation.set(-.074-slope,turn+Math.PI,0)
   rear.updateProjectionMatrix();gl.setRenderTarget(this.cabin.mirror);gl.render(scene,rear)
  }
  streaks.visible=visible
  gl.setRenderTarget(this.fx.main);gl.render(scene,cam)
  if(inside){
   if(rain>.01&&c.rain>0){
    gl.initRenderTarget(this.copy)
    gl.copyTextureToTexture(this.fx.main.texture,this.copy.texture)
    gl.setRenderTarget(this.fx.main)
   }
   gl.autoClear=false;gl.clearDepth()
   gl.render(this.cabin.scene,this.cabin.cam);gl.autoClear=true
  }
  this.fx.draw(gl,d,c.post)
  this.calls=gl.info.render.calls;this.tris=gl.info.render.triangles
 }
}
