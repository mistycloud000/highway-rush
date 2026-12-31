import * as T from 'three'
import {mesh,grain,canvas} from './art.ts'
import {clamp,Drive,grade,pathX,pathY,tangent,zone} from './sim.ts'
import type {Settings} from './config.ts'
export const noiseTex=grain()
export const skyColors=[0x324765,0x263d65,0xe0947a]
const vertex=`
 varying vec3 vWorld;
 varying vec2 vUv;
 void main(){
  vUv=uv; vec4 pos=modelMatrix*vec4(position,1.0);vWorld=pos.xyz;
  gl_Position=projectionMatrix*viewMatrix*pos;
 }`
export class Sky{
 obj:T.Mesh;mat:T.ShaderMaterial
 constructor(parent:T.Scene){
  this.mat=new T.ShaderMaterial({depthWrite:false,side:T.BackSide,uniforms:{tex:{value:noiseTex},time:{value:0},dawn:{value:0},rain:{value:0},haze:{value:new T.Color()}},
  vertexShader:vertex,fragmentShader:`
  uniform sampler2D tex;uniform float time,dawn,rain;uniform vec3 haze;
  varying vec3 vWorld;
  float noise(vec2 p){
    vec2 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
    return texture2D(tex,(a+b+.5)/512.).x;
  }
  void main(){
    vec3 ray=normalize(vWorld-cameraPosition);
    float y=max(0.,ray.y);
    vec3 zenith=mix(vec3(.003,.0075,.021),vec3(.024,.088,.224),dawn);
    vec3 col=mix(haze*1.42,zenith,1.-exp(-y*4.5));
    vec2 uv=ray.xz/(y+.105)*1.7;uv.x+=time*.006;
    float n=noise(uv)*.5+noise(uv*2.5)*.28+noise(uv*6.8)*.14+noise(uv*16.)*.08;
    col*=.78+smoothstep(.25,.85,n)*.37;
    col+=vec3(.1,.132,.175)*smoothstep(.42,.87,n)*(.38+rain*.46)*(1.-exp(-y*7.));
    float dist=length(ray-normalize(vec3(.245,.311,-1.)));
    vec3 moon=mix(vec3(.68,.84,1.),vec3(1.,.56,.29),dawn);
    col+=moon*(.11*exp(-dist*10.)+.16*exp(-dist*35.)+1.9*(1.-smoothstep(.022,.023,dist)))*(1.1-n*rain);
    float star=texture2D(tex,ray.xy*2.45).y;
    col+=smoothstep(.968,1.,star)*.32*(1.-rain*.88)*(1.-dawn)*smoothstep(.1,.4,y);
    gl_FragColor=vec4(col,1.);
  }`})
  this.obj=mesh(parent,new T.SphereGeometry(940,48,24),this.mat);this.obj.renderOrder=-100
 }
 update(cam:T.Camera,time:number,weather:number,color:T.Color){
  this.obj.position.copy(cam.position)
  const u=this.mat.uniforms;u.time.value=time;u.dawn.value=weather===2?1:0;u.rain.value=weather===0?1:0;u.haze.value.copy(color)
 }
}
function roadTex(){
 const size=1024
 const t=canvas(size,size,c=>{
  const data=c.createImageData(size,size)
  let a=17
  const rand=()=>{a=(a*16807)%2147483647;return a/2147483647}
  for(let i=0;i<size*size;i++){
   const n=(rand()+rand()+rand())/3,idx=i*4
   data.data[idx]=n*255;data.data[idx+1]=rand()*255;data.data[idx+2]=rand()*255;data.data[idx+3]=255
  }
  c.putImageData(data,0,0)
  for(let i=0;i<160;i++){
   let x=rand()*size,y=rand()*size
   c.beginPath();c.moveTo(x,y);for(let k=0;k<14;k++){x+=rand()*6-3;y+=rand()*6;c.lineTo(x,y)}
   c.lineWidth=rand()*1.56;c.strokeStyle='rgba(24,80,158,.34)';c.stroke()
  }
 },true)
 t.colorSpace=T.NoColorSpace;t.anisotropy=4;return t
}
export class Pavement{
 ground:T.Mesh;mat:T.ShaderMaterial;lot:T.Mesh
 target=new T.WebGLRenderTarget(32,32,{type:T.HalfFloatType})
 camera=new T.PerspectiveCamera()
 start=-1000;key=-1
 constructor(scene:T.Scene){
  const geo=new T.PlaneGeometry(1,1,2,400)
  this.mat=new T.ShaderMaterial({uniforms:{
   grit:{value:roadTex()},ref:{value:this.target.texture},projector:{value:new T.Matrix4()},fogCol:{value:new T.Color()},
   car:{value:new T.Vector3()},axis:{value:0},head:{value:1},wet:{value:1},refl:{value:1},parking:{value:0},mist:{value:.003},tunnel:{value:0},
   taillights:{value:Array.from({length:8},()=>new T.Vector4())}
  },vertexShader:`
   varying vec2 st;varying vec3 vWorld;varying vec4 reflected;
   uniform mat4 projector;
   void main(){
    vWorld=(modelMatrix*vec4(position,1.)).xyz;
    reflected=projector*vec4(vWorld,1.);st=uv;
    gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
   }`,fragmentShader:`
   varying vec2 st;varying vec3 vWorld;varying vec4 reflected;
   uniform sampler2D grit,ref;
   uniform vec3 car,fogCol;
   uniform float head,wet,refl,axis,mist,tunnel,parking;
   uniform vec4 taillights[8];
   float stripe(float x,float r,float spread){return 1.-smoothstep(r-spread,r+spread,abs(x));}
   float grain(vec2 p){return texture2D(grit,p).x;}
   void main(){
    vec2 m=st;
    float x=m.x,s=m.y;
    vec3 delta=vWorld-cameraPosition;
    float dist=length(delta);
    vec2 toCar=(vWorld-car).xz;
    float f=dot(toCar,vec2(sin(axis),-cos(axis)));
    float lateral=dot(toCar,vec2(cos(axis),sin(axis)));
    vec3 n=texture2D(grit,m*.112).rgb;
    float p=grain(m*vec2(.004,.002));
    float pits=grain(m*.019);
    float groove=.5+.5*cos(x*3.342);
    float tyre=abs(abs(mod(x+1.88,3.76)-1.88)-.805);
    float tracks=(1.-smoothstep(.097,.34,tyre))*(1.-parking);
    float puddle=clamp((p-.32)*1.38+.4*pits-.13*groove,.08,1.);
    float spec=mix(.09,.86,wet)*(.34+.75*puddle)*(.54+n.r)*(1.-.24*tracks);
    float aa=max(fwidth(x)*.75,.009);
    float borders=stripe(abs(x)-9.4,.105,aa);
    float dashed=stripe(mod(x,3.76)-1.88,.091,aa)*(1.-smoothstep(2.2,2.45,abs(mod(s,11.8)-5.9)))*(1.-step(8.,abs(x)));
    float paint=max(borders,dashed);
    if(parking>.5){
     float lane=abs(mod(x+2.,4.)-2.);
     paint=max(stripe(lane,.044,aa)*step(abs(s),3.5),stripe(abs(s)-3.5,.043,aa));
    }
    float edge=parking>.5?1.:1.-.6*smoothstep(8.8,10.55,abs(x));
    float a=mod(s+16.,32.)-16.;
    float lamp=exp(-abs(a)*.132)*(.18+.85*smoothstep(.0,10.,abs(x)));
    float sub=.49+.22*cos(s*.98175);
    vec3 amb=mix(vec3(.124,.168,.232)+lamp*vec3(.54,.32,.159),vec3(.63,.45,.29)*sub,tunnel);
    float beam=smoothstep(1.5,5.,f)*(1.-smoothstep(20.,70.,f));
    float cone=1.-smoothstep(.93,2.8+max(f,0.)*.26,abs(lateral));
    float power=beam*cone*head*(2.18+.2*smoothstep(0.,2.8,abs(lateral)));
    vec3 base=mix(vec3(.067,.079,.096)*(.54+n.r*.9+pits*.35),vec3(.60,.644,.674)*(.72+n.r*.51),paint);
    vec3 col=base*(amb+vec3(.64,.8,1.)*power)*edge;
    col*=1.+(n.r-.5)*.88+(p-.5)*.22-.102*tracks;
    // Planar reflection distorted on two scales by the grain and pooled water.
    vec2 uv=reflected.xy/reflected.w*.5+.5;
    vec2 jitter=(n.gb-.5)*vec2(.012,.098)+(texture2D(grit,m*vec2(.023,.062)).gb-.5)*vec2(.006,.033);
    jitter*=mix(1.22,.49,puddle)*smoothstep(0.,5.,dist);
    if(refl>1.5&&reflected.w>0.){
      vec2 coord=uv+jitter;
      vec3 reflection=texture2D(ref,clamp(coord,.001,.999)).rgb;
      reflection+=texture2D(ref,clamp(uv-jitter*.59+vec2(.001,.006),.001,.999)).rgb*.64;
      reflection+=texture2D(ref,clamp(uv+jitter*.26+vec2(-.002,-.015),.001,.999)).rgb*.45;
      float fres=.21+.66*pow(1.-abs(delta.y/dist),5.);
      col+=min(reflection,vec3(4.))*.46*spec*fres*(1.-paint*.64);
    }
    if(refl>.5){
      vec2 eye=cameraPosition.xz;
      for(int i=0;i<8;i++){
       vec4 l=taillights[i];
       if(l.w<=0.)break;
       vec2 v=l.xy-eye,q=vWorld.xz-l.xy;
       float z=dot(q,normalize(-v));
       float dx=length(q+normalize(v)*z);
       float light=exp(-dx*(7.-clamp(z*.36,0.,3.)))*smoothstep(-.5,.52,z)*(1.-smoothstep(0.,min(12.,length(v)),z));
       col+=vec3(1.32,.012,.004)*light*l.w*spec*(.72+n.g);
      }
      if(parking<.5){
       float line=abs(abs(x)-8.03+(pits-.5)*.53);
       float streak=exp(-line*1.88)*(.53+.47*cos(s*.19634));
       col+=vec3(1.,.59,.249)*spec*streak*(.36+n.b)*(1.-tunnel*.72);
       if(f< -2. && f> -8.){
        float band=abs(abs(lateral)-.615+jitter.x*42.);
        col+=vec3(1.,.012,.003)*spec*exp(-band*4.3)*smoothstep(2.1,2.7,-f)*(1.-smoothstep(2.95,7.3,-f));
       }
      }
    }
    float fog=1.-exp(-mist*mist*dist*dist);
    gl_FragColor=vec4(mix(col,fogCol,fog),1.);
   }`})
  this.ground=mesh(scene,geo,this.mat);this.ground.frustumCulled=false;this.ground.renderOrder=-2
  const parking=new T.PlaneGeometry(175,156);parking.rotateX(-Math.PI/2)
  const a=parking.getAttribute('position'),b=parking.getAttribute('uv')
  for(let i=0;i<a.count;i++)b.setXY(i,a.getX(i)+1.95,-a.getZ(i))
  this.lot=mesh(scene,parking,this.mat);this.lot.renderOrder=-2
 }
 update(d:Drive,menu:boolean,cfg:Settings,fog:T.FogExp2,rotation:number){
  this.ground.visible=!menu;this.lot.visible=menu
  const u=this.mat.uniforms,k=d.track.seed
  if(!menu&&(Math.floor(d.s/48)!==this.start||this.key!==k)){
   this.start=Math.floor(d.s/48);this.key=k
   const geo=this.ground.geometry,a=geo.getAttribute('position'),b=geo.getAttribute('uv')
   for(let i=0;i<=400;i++){
    const s=this.start*48-112+(400-i)*2
    const x=pathX(s,k),y=pathY(s,k)
    for(let j=0;j<3;j++){const lateral=(j-1)*10.57;a.setXYZ(i*3+j,x+lateral,y,-s);b.setXY(i*3+j,lateral,s)}
   }
   a.needsUpdate=true;b.needsUpdate=true
  }
  u.parking.value=+menu;u.wet.value=menu||d.track.weather===0?1:d.track.weather===2?.26:.09
  u.fogCol.value.copy(fog.color);u.mist.value=fog.density;u.refl.value=cfg.reflections;u.tunnel.value=menu?0:zone(d.s,k).tunnel
  u.head.value=menu?1:+d.lamps;u.axis.value=menu?0:tangent(d.s,k)+d.side*.011
  const lights:T.Vector4[]=u.taillights.value
  lights.forEach(l=>l.w=0)
  if(menu){
   u.car.value.set(0,0,0)
   const ca=Math.cos(rotation),sa=Math.sin(rotation)
   u.axis.value=-rotation
   const shine=1.89*clamp((ca*.78-sa*.625)*1.5)
   lights[0].set(-.58*ca+2.44*sa,2.44*ca+.58*sa,0,shine)
   lights[1].set(.58*ca+2.44*sa,2.44*ca-.58*sa,0,shine)
  }else{
   u.car.value.set(pathX(d.s,k)+d.x,pathY(d.s,k),-d.s)
   let i=0
   for(const c of d.cars){
    if(c.s<d.s-1||c.s>d.s+90)continue
    for(const l of [-1,1])lights[i++].set(pathX(c.s,k)+c.x+l*c.w*.31,-c.s+c.len*.52,0,c.braking?2.3:1.1)
    if(i>=8)break
   }
  }
 }
 reflect(renderer:T.WebGLRenderer,scene:T.Scene,view:T.PerspectiveCamera,d:Drive,menu:boolean){
  const cam=this.camera
  cam.copy(view,false)
  cam.layers.set(0)
  const pitch=menu?0:grade(d.s,d.track.seed)
  const y=menu?0:pathY(d.s,d.track.seed)
  cam.position.y=2*y-view.position.y
  cam.rotation.set(-view.rotation.x+2*pitch,view.rotation.y,-view.rotation.z,'YXZ')
  cam.updateMatrixWorld()
  this.mat.uniforms.projector.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  const orig=renderer.getRenderTarget()
  this.ground.visible=this.lot.visible=false
  renderer.setRenderTarget(this.target);renderer.render(scene,cam);renderer.setRenderTarget(orig)
  this.ground.visible=!menu;this.lot.visible=menu
 }
}
