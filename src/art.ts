import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {rng} from './sim.ts'
export type XYZ=[number,number,number]
export type Mat=T.Material
export const V=(...a:XYZ)=>new T.Vector3(...a)
export const TAU=Math.PI*2
export const pbr=(color:number,roughness=.54,metalness=.18,o:T.MeshStandardMaterialParameters={})=>new T.MeshStandardMaterial({color,roughness,metalness,...o})
export function lit(color:number,strength=1,extra:T.MeshBasicMaterialParameters={}){return new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(strength),...extra})}
export function group(parent:T.Object3D,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
export function mesh(g:T.Object3D,geo:T.BufferGeometry,m:Mat,x=0,y=0,z=0){
 const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o
}
const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
export function box(g:T.Object3D,m:Mat,x:number,y:number,z:number,w:number,h:number,d:number,rad=0){
 const o=mesh(g,rad?new RoundedBoxGeometry(w,h,d,2,rad):cube,m,x,y,z)
 if(!rad)o.scale.set(w,h,d);return o
}
export function panel(g:T.Object3D,m:Mat,x:number,y:number,z:number,w:number,h:number){
 const o=mesh(g,plane,m,x,y,z);o.scale.set(w,h,1);return o
}
export function cyl(g:T.Object3D,m:Mat,x:number,y:number,z:number,r:number,len:number,axis='z',seg=32,rt=r){
 const o=mesh(g,new T.CylinderGeometry(rt,r,len,seg),m,x,y,z)
 if(axis==='z')o.rotation.x=Math.PI/2;else if(axis==='x')o.rotation.z=Math.PI/2
 return o
}
export function ring(g:T.Object3D,m:Mat,x:number,y:number,z:number,r:number,thick:number,arc=TAU,n=64){
 return mesh(g,new T.TorusGeometry(r,thick,9,n,arc),m,x,y,z)
}
export function pipe(g:T.Object3D,m:Mat,pts:XYZ[],r:number,smooth=0,sides=6){
 const points=pts.map(p=>V(...p))
 const curve=smooth?new T.CatmullRomCurve3(points):new T.CurvePath<T.Vector3>()
 if(curve instanceof T.CurvePath)for(let i=1;i<points.length;i++)curve.add(new T.LineCurve3(points[i-1],points[i]))
 return mesh(g,new T.TubeGeometry(curve,smooth||Math.max(1,pts.length-1),r,sides,false),m)
}
export function surface(rows:XYZ[][],reverse=false){
 const vertices:number[]=[],uv:number[]=[],idx:number[]=[],cols=rows[0].length
 rows.forEach((row,j)=>row.forEach((p,i)=>{
  vertices.push(...p);uv.push(i/(cols-1),1-j/(rows.length-1))
  if(i&&j){const a=j*cols+i,b=a-cols;idx.push(a-1,a,b,b,b-1,a-1)}
 }))
 if(reverse)idx.reverse()
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx);geo.computeVertexNormals();return geo
}
export function bake(g:T.Group){
 g.updateWorldMatrix(true,true)
 const inv=g.matrixWorld.clone().invert(),batches=new Map<Mat,T.BufferGeometry[]>()
 g.traverse(obj=>{
  if(!(obj instanceof T.Mesh))return
  const a=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone()
  a.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,obj.matrixWorld))
  for(const key of Object.keys(a.attributes))if(!['position','uv','normal'].includes(key))a.deleteAttribute(key)
  const list=batches.get(obj.material)??[];list.push(a);batches.set(obj.material,list)
 })
 g.clear()
 for(const [m,geos] of batches){const buf=mergeGeometries(geos);mesh(g,buf,m);for(const geo of geos)geo.dispose()}
 return g
}
export function canvas(w:number,h:number,draw?:(c:CanvasRenderingContext2D)=>void,repeat=false){
 const a=document.createElement('canvas');a.width=w;a.height=h;const c=a.getContext('2d',{willReadFrequently:true})!
 draw?.(c)
 const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
 t.anisotropy=4
 return t
}
export function grain(size=512){
 const r=rng(423)
 const t=canvas(size,size,c=>{
  const a=c.createImageData(size,size)
  for(let i=0;i<a.data.length;i+=4){
   a.data[i]=r()*255;a.data[i+1]=r()*255;a.data[i+2]=r()*255;a.data[i+3]=255
  }
  c.putImageData(a,0,0)
 },true)
 t.colorSpace=T.NoColorSpace
 return t
}
export const radial=canvas(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64)
 for(const [n,a] of [[0,1],[.09,.72],[.25,.36],[.55,.11],[1,0]])g.addColorStop(n,'rgba(255,255,255,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
export const shadow=canvas(128,256,c=>{
 c.fillStyle='white';c.filter='blur(8px)';c.fillRect(16,25,96,206)
})
export const additive={map:radial,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}
export function envMap(){
 const r=rng(241)
 const tex=canvas(1024,512,c=>{
  const g=c.createLinearGradient(0,0,0,512)
  for(const [p,col] of [[0,'#293b5c'],[.22,'#617da6'],[.44,'#88b6e1'],[.51,'#121823'],[.64,'#262837'],[1,'#060810']] as const)g.addColorStop(p,col)
  c.fillStyle=g;c.fillRect(0,0,1024,512)
  for(let i=0;i<85;i++){
   const x=r()*1024,y=116+r()*134,w=6+r()*50
   c.fillStyle=r()<.5?'#0e1624':'#182335';c.fillRect(x,y,w,265-y)
   for(let j=y+3;j<259;j+=5){
    c.fillStyle=r()<.7?'#6485a3':'#fff2d1'
    if(r()>.56)c.fillRect(x+2,j,w*.9,r()*2)
   }
  }
  for(let i=0;i<8;i++){
   c.fillStyle=i%2?'#ffe6bc':'#d7eeff';c.fillRect(i*128,138+r()*60,50+45*r(),9)
  }
 })
 tex.mapping=T.EquirectangularReflectionMapping;return tex
}
// Reuse one buffer per material, even when the objects cross road section boundaries.
export class Batch{
 obj:T.InstancedMesh
 dummy=new T.Object3D()
 n=0
 constructor(parent:T.Object3D,geo:T.BufferGeometry,mat:Mat,count:number){
  this.obj=new T.InstancedMesh(geo,mat,count);this.obj.frustumCulled=false
  this.obj.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(this.obj)
 }
 add(x:number,y:number,z:number,w:number,h:number,d:number,ry=0,rx=0,rz=0,color?:T.Color){
  if(this.n>=this.obj.instanceMatrix.count)return
  const tmp=this.dummy;tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix()
  this.obj.setMatrixAt(this.n,tmp.matrix)
  if(color)this.obj.setColorAt(this.n,color)
  this.n++
 }
 flush(){
  const m=this.obj;m.count=this.n;m.instanceMatrix.needsUpdate=true
  if(m.instanceColor)m.instanceColor.needsUpdate=true
  this.n=0
 }
}
