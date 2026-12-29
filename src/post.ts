import * as T from 'three'
import {noiseTex} from './atmosphere.ts'
import {damp,Drive,rng,clamp} from './sim.ts'
import {Batch,box,group,lit,mesh,pbr,pipe,TAU} from './art.ts'
const vertexShader=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`
const full=new T.PlaneGeometry(2,2)
export function target(w=1,h=1,depth=true){
 return new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:depth,stencilBuffer:false})
}
export class Finish{
 main=target()
 glow=target(2,2,false);blur=target(2,2,false)
 screen=new T.Scene();cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 plane:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
 bloom=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{img:{value:this.main.texture},axis:{value:new T.Vector2()},first:{value:1}},vertexShader,fragmentShader:`
 varying vec2 vUv;uniform sampler2D img;uniform vec2 axis;uniform float first;
 vec3 s(float d){
  vec3 c=texture2D(img,vUv+axis*d).rgb;
  float m=max(c.r,max(c.g,c.b));
  return min(c,vec3(6.))*mix(1.,smoothstep(.38,1.63,m),first);
 }
 void main(){
  vec3 c=s(0.)*.236+(s(1.31)+s(-1.31))*.218+(s(3.13)+s(-3.13))*.119+(s(5.38)+s(-5.38))*.045;
  gl_FragColor=vec4(c,1.);
 }`})
 final=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{img:{value:this.main.texture},blur:{value:this.blur.texture},inv:{value:new T.Vector2()},post:{value:1},speed:{value:0},hit:{value:0},noise:{value:noiseTex},time:{value:0}},vertexShader,fragmentShader:`
 varying vec2 vUv;uniform sampler2D img,blur,noise;uniform vec2 inv;uniform float post,speed,hit,time;
 float lum(vec3 c){return dot(c,vec3(.28,.56,.16));}
 void main(){
  vec2 u=vUv,dir=u-vec2(.5,.55);
  vec3 c=texture2D(img,u).rgb;
  float rad=dot(dir,dir);
  if(post>.5){
   vec3 a=texture2D(img,u+inv*vec2(-.52,.52)).rgb,b=texture2D(img,u+inv*.52).rgb;
   vec3 e=texture2D(img,u-inv*.52).rgb,f=texture2D(img,u+inv*vec2(.52,-.52)).rgb;
   vec2 edge=vec2(-lum(a+b-e-f),lum(a+e-b-f));
   float m=lum(c);
   float variation=length(edge)/(.16+m);
   if(variation>.35){
    edge=normalize(edge)*inv*.61;
    vec3 smoothC=(texture2D(img,u+edge).rgb+texture2D(img,u-edge).rgb)*.5;
    c=mix(c,smoothC,.52);
   }
   vec2 smear=dir*speed*max(0.,rad-.066)*.047;
   c=mix(c,.5*(texture2D(img,u-smear).rgb+texture2D(img,u+smear).rgb),clamp(speed*rad*1.84,0.,.57));
   c+=texture2D(blur,u).rgb*.234;
   c+=vec3(.0024,.0029,.0049)*smoothstep(.17,.49,rad);
  }
  c*=1.-smoothstep(.11,.52,rad)*.36;
  c=mix(vec3(lum(c)),c,1.089);
  c+=vec3(.37,.026,.009)*hit*smoothstep(.055,.42,rad);
  gl_FragColor=vec4(max(c,vec3(0.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(texture2D(noise,u/inv/512.+fract(time)).r-.5)*.012;
 }`})
 constructor(){this.plane=new T.Mesh(full,this.final);this.plane.frustumCulled=false;this.screen.add(this.plane)}
 resize(w:number,h:number){
  this.main.setSize(w,h)
  this.glow.setSize(w>>2,h>>2);this.blur.setSize(w>>2,h>>2);this.final.uniforms.inv.value.set(1/w,1/h)
 }
 draw(gl:T.WebGLRenderer,d:Drive,post:boolean){
  if(post){
   const b=this.bloom.uniforms;this.plane.material=this.bloom
   b.axis.value.set(1/this.glow.width,0);b.img.value=this.main.texture;b.first.value=1
   gl.setRenderTarget(this.glow);gl.render(this.screen,this.cam)
   b.axis.value.set(0,1/this.glow.height);b.img.value=this.glow.texture;b.first.value=0
   gl.setRenderTarget(this.blur);gl.render(this.screen,this.cam)
  }
  const u=this.final.uniforms;u.post.value=+post;u.hit.value=d.impact;u.speed.value=clamp((d.speed-127)/162);u.time.value=d.time*.23
  this.plane.material=this.final;gl.setRenderTarget(null);gl.render(this.screen,this.cam)
 }
}
export class Rain{
 drops:Batch;rand=rng(862);blade:T.Group[]=[];mat:T.ShaderMaterial
 beads=Array.from({length:2630},()=>({x:0,y:0,size:0,age:0,v:0}))
 streaks:T.LineSegments
 prev=0;enabled=false;phase=0
 constructor(outside:T.Scene,cabin:T.Scene){
  const r=this.rand
  const g=new T.BufferGeometry(),coords=[]
  for(let i=0;i<1100;i++){
   const x=(r()-.5)*32,y=r()*11,z=-r()*36
   coords.push(x,y,z,x+.008,y-.158-r()*.173,z+.007)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  const m=new T.ShaderMaterial({uniforms:{time:{value:0},speed:{value:0},amount:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
    uniform float time,speed; varying float a;
    void main(){
     vec3 p=position;
     float t=mod(time*12.,11.);
     float y=mod(p.y-t+11.,11.);
     vec3 v=vec3(p.x,y-2.,-mod(-p.z-time*speed,36.));
     a=(.095+.147*max(0.,1.-abs(p.x)*.24))*smoothstep(2.,9.,-v.z)*step(.41,y);
     if(mod(float(gl_VertexID),2.)>.5)v.z+=speed*.012;
     gl_Position=projectionMatrix*vec4(v,1.);
    }`,
   fragmentShader:`uniform float amount;varying float a;void main(){gl_FragColor=vec4(.47,.63,.88,a*amount);}`})
  this.streaks=new T.LineSegments(g,m);this.streaks.frustumCulled=false;outside.add(this.streaks)
  this.mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{back:{value:null},res:{value:new T.Vector2()}},vertexShader:`
    varying vec2 local;
    void main(){local=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}
   `,fragmentShader:`
    varying vec2 local;uniform sampler2D back;uniform vec2 res;
    void main(){
     vec2 n=local;n.x*=1.+n.y*.076;
     float q=dot(n,n);if(q>1.)discard;
     vec2 uv=gl_FragCoord.xy/res;
     vec3 c=texture2D(back,uv-n*.018-vec2(0.,.011)).rgb;
     float glint=pow(max(0.,1.-length(n-vec2(-.25,-.57))),5.);
     float rim=smoothstep(.7,.96,q);
     c=c*(.85-rim*.66)+glint*vec3(.68,.81,.99)+vec3(.16,.19,.24)*smoothstep(.34,.94,n.y);
     gl_FragColor=vec4(c,.78*(1.-smoothstep(.76,1.,q)));
    }`})
  this.drops=new Batch(cabin,new T.PlaneGeometry(),this.mat,this.beads.length)
  for(const b of this.beads){this.init(b);b.age=r()*1.7}
  const mat=pbr(0x0d1219,.51,.38),edge=pbr(0x273039,.55,.28)
  for(const x of [.247,1.003]){
   const blade=group(cabin,x,-.186,-.853)
   pipe(blade,edge,[[0,-.025,0],[-.22,.008,0],[-.417,.021,0]],.005,7)
   box(blade,mat,-.458,.028,0,.628,.011,.012,.004)
   box(blade,edge,-.425,.02,0,.076,.015,.018,.004)
   this.blade.push(blade)
  }
 }
 init(b:typeof this.beads[number]){
  const r=this.rand;b.x=r()*2.22-.88;b.y=r()*.93-.213;b.size=.0016+r()**3*.0065;b.age=-r()*.96;b.v=r()
 }
 update(d:Drive,amount:number,quality:number,dt:number,inside:boolean,time:number,rt:T.WebGLRenderTarget){
  const m=(this.streaks.material as T.ShaderMaterial).uniforms
  this.streaks.visible=quality>0&&amount>.01
  this.streaks.geometry.setDrawRange(0,[0,650,1410,2200][quality]);m.time.value=time;m.amount.value=amount*.66;m.speed.value=d.v
  const u=this.mat.uniforms;u.back.value=rt.texture;u.res.value.set(rt.width,rt.height)
  const angle=d.wiper*1.416
  for(const g of this.blade)g.rotation.z=-angle
  if(inside&&quality>0&&d.track.weather===0){
   const count=[0,840,1670,2630][quality]
   for(let i=0;i<count;i++){
    const b=this.beads[i];b.age+=dt
    if(b.age>0){
     const v=(b.size*3+.023*b.v)*(1+d.v*.041)
     b.y+=dt*v*(d.v*.027-.71);b.x+=(b.x-.2)*dt*v*d.v*.028
     let swept=false
     for(const blade of this.blade){
      const xx=blade.position.x-b.x,yy=b.y+.186,a=Math.atan2(yy,xx),len=xx*xx+yy*yy
      if(len>.017&&len<.615&&a>Math.min(this.prev,angle)-.035&&a<Math.max(this.prev,angle)+.055){swept=true;break}
     }
     if(b.age>3.4||swept||b.y<-.24||b.y>.79||amount<.1){this.init(b);continue}
     const size=b.size*clamp(b.age*7)*amount
     this.drops.add(b.x,b.y,-.871,size,size*(1.12+v*1.6),1)
    }
   }
  }
  this.prev=angle;this.drops.flush()
 }
}
