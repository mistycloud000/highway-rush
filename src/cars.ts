import * as T from 'three'
import {bake,box,canvas,cyl,group,lit,mesh,panel,pbr,pipe,ring,surface,TAU,type XYZ,shadow,additive,Batch} from './art.ts'
import {clamp,dims,Drive,grade,pathX,pathY,tangent} from './sim.ts'

const rubber=pbr(0x0d0f14,.79,.05),black=pbr(0x0b1019,.28,.41),alloy=pbr(0x9da9b7,.23,.88),rims=pbr(0x414853,.34,.86)
const glass=pbr(0x162331,.164,.46,{envMapIntensity:.96,side:T.DoubleSide})
const rimMat=pbr(0x91a2b2,.3,.72)
const lens=pbr(0x680617,.19,.35),red=lit(0xff0a04,3.6),white=lit(0xe6f6ff,4.7),trim=pbr(0x171b22,.44,.45)
const truckSide=pbr(0x99a4b3,.47,.52),yellow=lit(0xffad19,2.1)
const palette=[0x343c52,0x111520,0xcdd3db,0x6a798c,0x541328,0x1a365a,0x25262b,0x234441,0xb9a99a,0xc3c6ce,0xffa51a]
const ao=lit(0x000004,1,{map:shadow,transparent:true,depthWrite:false,opacity:.86})
const plate=lit(0xffffff,.85,{map:canvas(384,86,c=>{
 c.fillStyle='#dfdfd8';c.fillRect(0,0,384,86);c.strokeStyle='#16171b';c.lineWidth=5;c.strokeRect(3,3,378,80)
 c.fillStyle='#14161f';c.font='bold 60px Arial';c.fillText('М 078 НР',17,65);c.fillRect(280,2,3,82)
 c.font='bold 37px Arial';c.fillText('777',298,43);c.font='bold 20px Arial';c.fillText('RUS',291,69)
 for(const [i,col] of ['white','#205ed3','#c72a3f'].entries()){c.fillStyle=col;c.fillRect(338,53+i*5,34,5)}
})})
const taxi=lit(0xffffff,1,{map:canvas(256,64,c=>{
 c.fillStyle='#ffad13';c.fillRect(0,0,256,64);c.fillStyle='#13161c'
 for(let i=0;i<10;i++)c.fillRect(i*26,i%2*32,26,32)
})})
export const heroPaint=new T.MeshPhysicalMaterial({color:0x526683,roughness:.243,metalness:.71,clearcoat:1,clearcoatRoughness:.164,envMapIntensity:1.28,side:T.DoubleSide})
const wetPaint={value:1}
export function paintWetness(wet:number){wetPaint.value=wet}
heroPaint.onBeforeCompile=shader=>{
 shader.uniforms.uWet=wetPaint
 shader.vertexShader='varying vec3 vMetal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vMetal=position;')
 shader.fragmentShader='uniform float uWet; varying vec3 vMetal;\n'+shader.fragmentShader.replace('#include <clearcoat_normal_fragment_maps>',`
  #include <clearcoat_normal_fragment_maps>
  #ifdef USE_CLEARCOAT
   vec2 p=vec2(vMetal.x+vMetal.z*.413,vMetal.y+vMetal.z*.807)*122.;
   vec2 id=floor(p);
   float rand=fract(sin(dot(mod(id,211.),vec2(12.9898,78.233)))*43758.55);
   vec2 bead=fract(p)-.5+vec2(rand-.5,fract(rand*69.)-.5)*.53;
   float coverage=1.-smoothstep(.024,.062,dot(bead,bead));
   float mask=uWet*coverage*step(.69,rand)*(1.-smoothstep(.48,1.6,length(fwidth(p))));
   clearcoatNormal=normalize(clearcoatNormal+vec3(bead*mask*2.1,0.));
  #endif`)
}
const shell=pbr(0xffffff,.29,.64,{side:T.DoubleSide})
const rimFinishes=[alloy,pbr(0x31343e,.3,.74),pbr(0xcd904f,.259,.81)]
function wheel(g:T.Group,x:number,z:number,r:number,hero:boolean,style=0){
 const s=Math.sign(x),h=group(g,x,r,z)
 cyl(h,rubber,0,0,0,r,.235,'x',hero?48:16)
 cyl(h,rims,.122*s,0,0,r*.79,.009,'x',hero?48:16)
 if(!hero){
  ring(h,rimMat,.128*s,0,0,r*.74,.012,TAU,18).rotation.y=Math.PI/2
  for(let j=0;j<5;j++){
   const a=TAU*j/5
   box(h,rimMat,.136*s,r*.39*Math.cos(a),r*.39*Math.sin(a),.014,r*.67,.043).rotation.x=a+.17
  }
  return h
 }
 const finish=rimFinishes[style]
 for(const [rad,thick,mat] of [[.85,.042,rubber],[.78,.014,finish],[.68,.023,black]] as const)
  ring(h,mat,s*.116,0,0,r*rad,thick).rotation.y=Math.PI/2
 cyl(h,trim,.129*s,0,0,r*.61,.01,'x',40)
 const count=[10,5,14][style]
 for(let i=0;i<count;i++){
  const a=i*TAU/count
  box(h,finish,.153*s,Math.cos(a)*r*.46,Math.sin(a)*r*.46,.03,.214,style===1?.073:.023,.007).rotation.x=a+(style===1?.05:.19)
  if(style===0)box(h,rims,.155*s,Math.cos(a+.15)*r*.51,Math.sin(a+.15)*r*.51,.029,.19,.021).rotation.x=a-.05
  cyl(h,black,.14*s,Math.cos(a)*.172,Math.sin(a)*.172,.007,.006,'x',8)
 }
 cyl(h,alloy,.16*s,0,0,.064,.038,'x')
 cyl(h,black,.181*s,0,0,.043,.009,'x')
 for(let i=0;i<5;i++)cyl(h,rims,.185*s,Math.cos(i*1.257)*.052,Math.sin(i*1.257)*.052,.008,.01,'x',8)
 return h
}
function vehicle(type:number,hero=false,low=false){
 const g=new T.Group(),paint=hero?heroPaint:shell
 const van=type===6||type===3,truck=type===5,sport=type===4,suv=type===1
 const h=truck?1.8:van?1.13:suv?1.08:sport?.86:.96
 const high=truck?2.81:type===6?2.36:van?1.89:suv?1.72:sport?1.29:1.465
 const rw=truck?.49:van||suv?.374:.346
 // Sculpt the belt, shoulder, bevels, rocker panel and wheel cutouts together.
 const sections=[[-2.39,.71,-.21],[-2.34,.87,-.139],[-2.22,.957,-.103],[-2.02,.99,-.077],[-1.77,1,-.045],[-1.43,1,-.04],[-1.16,.994,-.018],[-.8,.977,0],[.12,.979,0],[.88,.99,.013],[1.24,1,.024],[1.65,1,.043],[1.97,.99,.042],[2.22,.967,.026],[2.34,.908,.009],[2.392,.801,-.027]]
 if(!low&&!truck){
  for(const side of [-1,1])for(let j=0;j<=16;j++){
   const a=j*Math.PI/16,dist=1.46+(rw+.057)*Math.cos(a)
   const interval=sections.findIndex(([z])=>z>side*dist)
   const prev=sections[interval-1],next=sections[interval]
   const blend=(side*dist-prev[0])/(next[0]-prev[0])
   sections.splice(interval,0,[side*dist,prev[1]+blend*(next[1]-prev[1]),prev[2]+blend*(next[2]-prev[2])])
  }
 }
 const rows=sections.map(([z,w,f])=>{
  const a=Math.abs(z),d=Math.abs(a-1.46),bottom=d<rw+.055?rw+Math.sqrt((rw+.055)**2-d*d):.166
  const half:XYZ[]=[[0,h+f+.062,z],[w*.713,h+f+.041,z],[w*.847,h+f+.012,z],[w*.917,h+f-.033,z],[w*.948,h+f-.115,z],
   [w*.957,Math.max(bottom,h+f-.159),z],[w*.953,Math.max(bottom,h+f-.174),z],[w*.943,Math.max(bottom,h+f-.198),z],
   [w*.919,Math.max(bottom,.482),z],[w*.899,Math.max(bottom,.324),z],[w*.908,Math.max(bottom,.289),z],[w*.884,bottom,z]]
  return [...half.slice(1).reverse().map(([x,y,z])=>[-x,y,z] as XYZ),...half]
 })
 mesh(g,surface(rows),paint)
 for(const dir of [-1,1]){
  const z=dir*2.32
  box(g,paint,0,(h-.2)*.5+.16,z,1.69,h-.218,.133,low?0:.06)
  box(g,black,0,.236,z,1.72,.155,.17,low?0:.045)
  if(!low){
   box(g,paint,0,.416,z-dir*.032,1.79,.298,.218,.073)
   box(g,trim,0,.257,z+.056*dir,1.783,.161,.123,.047)
   box(g,black,0,.153,z+.006*dir,1.824,.039,.184,.017)
  }
 }
 // Curved greenhouse with separate windshield and pillar trims.
 const cab=truck?[[-2.28,h,.78],[-2.12,high-.18,.77],[-1.98,high,.69],[-.43,high,.69],[-.27,h,.84]]:
 sport&&hero?[[-1.28,h,.84],[-.524,high-.104,.703],[-.37,high-.047,.68],[-.074,high-.004,.648],[.32,high,.651],[.58,high-.026,.67],[.84,high-.092,.69],[1.89,h+.061,.835]]:
 van||suv?[[-1.64,h,.85],[-.92,high-.082,.707],[-.68,high-.017,.7],[-.3,high,.696],[1.58,high,.708],[1.95,high-.079,.734],[2.19,h+.008,.86]]:
 [[-1.15,h,.843],[-.49,high-.093,.713],[-.32,high-.035,.674],[-.038,high-.006,.67],[.53,high,.678],[.84,high-.03,.691],[1.04,high-.082,.715],[1.74,h+.05,.855]]
 const roof:XYZ[][]=[]
 for(const [z,y,w] of cab){
  const dh=y-h
  roof.push([[-.87,h+.01,z],[-w-.041,y-.075*dh,z],[-w,y,z],[-w*.8,y+.034*dh,z],[0,y+.062*dh,z],[w*.8,y+.034*dh,z],[w,y,z],[w+.041,y-.075*dh,z],[.87,h+.01,z]])
 }
 mesh(g,surface(roof),glass)
 mesh(g,surface(roof.slice(truck?2:1,-1).map(row=>row.slice(2,-2).map(([x,y,z])=>[x,y+.008,z] as XYZ))),paint)
 if(truck){
  box(g,paint,0,1.1,-1.24,1.86,1.86,1.97,.07)
  box(g,truckSide,0,1.985,.49,1.97,2.93,3.84,.046)
  for(const x of [-.92,0,.92])box(g,rims,x,2,2.421,.032,2.8,.04)
  for(const x of [-.62,.62])box(g,alloy,x,2,2.438,.02,2.62,.03)
  for(const y of [.62,3.34])box(g,red,0,y,2.425,1.83,.029,.01)
 }
 if(type===6){
  box(g,paint,0,1.55,1.1,1.75,1.61,2.56,.13)
  box(g,trim,0,1.63,2.39,.014,1.3,.01)
 }
 if(type===2){box(g,yellow,0,high+.11,0,.576,.16,.18,.025);panel(g,taxi,0,high+.11,.095,.54,.13)}
 for(const k of [-1,1]){
  if(!low){
   const points=cab.map(([z,y,w])=>[k*w,y+.002,z] as XYZ)
   pipe(g,paint,points,.036,hero?26:10)
   pipe(g,alloy,cab.map(([z],i)=>[k*.87,h+.024+(i/(cab.length-1))*.029,z] as XYZ),.012,8)
   const p=points[points.length-2]
   pipe(g,paint,[p,[k*.837,h+.066,cab.at(-1)![0]-.21]],.074)
   if(hero){
    pipe(g,alloy,points.slice(0,-1).map(([x,y,z])=>[x+k*.027,y-.013,z] as XYZ),.007,30)
    const rearPost=suv?1.58:sport?1.54:1.32
    pipe(g,black,[[k*.853,h+.056,rearPost],[k*.736,high-.092,suv?1.53:sport?.754:.871]],.018)
    pipe(g,alloy,[[k*.856,h+.043,rearPost-.025],[k*.714,high-.063,suv?1.517:sport?.733:.837]],.005)
    pipe(g,black,[[k*.828,h+.047,cab[0][0]+.092],[k*.718,high-.092,cab[1][0]]],.011)
    if(suv){
     pipe(g,rims,[[k*.61,high-.012,-.724],[k*.61,high+.075,-.381],[k*.61,high+.086,1.383],[k*.61,high-.046,1.81]],.027,27,10)
     pipe(g,alloy,[[k*.61,high+.085,-.285],[k*.61,high+.098,1.38]],.011)
     box(g,trim,k*.932,.214,0,.147,.106,2.13,.027)
     box(g,alloy,k*.966,.215,0,.094,.035,2.114,.012)
     box(g,black,k*.59,1.018,-2.36,.448,.118,.053,.025)
     box(g,white,k*.61,1.015,-2.402,.366,.022,.012)
     for(const z of [-1.46,1.46]){
      const arch:XYZ[]=[]
      for(let j=0;j<=24;j++){const a=j*Math.PI/24;arch.push([k*(.934+.025*Math.sin(a)),rw+Math.sin(a)*.442,z+Math.cos(a)*.442])}
      pipe(g,trim,arch,.031,26)
     }
    }
    if(sport){
     for(const dz of [0,.063,.126])box(g,trim,k*.739,.862,-1.846+dz,.163,.017,.031,.006)
     box(g,black,k*.941,.477,.77,.048,.224,.375,.022).rotation.x=.255
     for(let j=0;j<4;j++)box(g,rims,k*.97,.4+j*.048,.772,.023,.012,.327,.005)
     box(g,trim,k*.86,.164,2.152,.152,.04,.555,.008)
    }
    pipe(g,paint,[[k*.873,.225,-1.055],[k*.914,.218,.144],[k*.927,.252,.885],[k*.899,.286,1.044]],.026,14)
    pipe(g,rimMat,[[k*.91,.169,-1.059],[k*.938,.175,.288],[k*.944,.19,1.071]],.009,9)
    pipe(g,trim,[[k*.957,h-.19,-1.002],[k*.938,h-.234,-.83],[k*.918,.329,-.884],[k*.901,.215,-.93]],.004,18)
    pipe(g,paint,[[k*.958,h-.116,-1.714],[k*.943,h-.096,-.601],[k*.942,h-.067,.113],[k*.947,h-.074,1.504],[k*.928,h-.111,2.114]],.008,35)
    box(g,black,k*.946,h-.179,-1.03,.024,.069,.185,.012)
    for(const j of [-1,0,1])box(g,rimMat,k*.958,h-.179+j*.016,-1.017,.01,.008,.12)
    box(g,white,k*1.067,h+.031,-.72,.099,.009,.084,.004)
   }
   if(!truck){
    pipe(g,black,[[k*.697,high-.019,sport?.562:.23],[k*.864,h+.03,sport?.663:.29]],.042)
    box(g,black,k*.915,h-.019,-.72,.19,.055,.1).rotation.z=k*.26
    box(g,paint,k*1.008,h+.051,-.744,.226,.106,.153,.044)
    box(g,glass,k*1.009,h+.052,-.669,.16,.065,.009)
    box(g,black,k*.89,.18,0,.093,.109,2.296)
    for(const zz of [-1.46,1.46]){
     cyl(g,rubber,k*.802,rw,zz,rw+.048,.201,'x',20)
     if(hero){
      const lip:XYZ[]=[]
      for(let i=0;i<25;i++){const a=i*Math.PI/24;lip.push([k*(.907+.04*Math.sin(a)),rw+Math.sin(a)*(rw+.046),zz+Math.cos(a)*(rw+.046)])}
      pipe(g,paint,lip,.019,32)
     }
    }
    for(const z of sport?[.553]:[.21,1.014]){
     box(g,black,k*.948,h-.124,z-.117,.012,.043,.184,.006)
     box(g,rimMat,k*.965,h-.115,z-.114,.028,.023,.163,.009)
     if(hero)pipe(g,trim,[[k*.913,h+.015,z],[k*.941,h-.156,z],[k*.928,.433,z-.07],[k*.905,.24,z-.12]],.0045,12)
    }
   }
   if(!hero){wheel(g,k*.818,-1.46,rw,false);wheel(g,k*.818,1.46,rw,false)}
  }
  const sy=truck?.49:h-.157
  box(g,hero&&sport?black:lens,k*.579,sy,2.387,.51,.153,.064,low?0:.03)
  if(!low){
   pipe(g,lens,[[k*.795,sy,2.403],[k*.88,sy+.005,2.272],[k*.924,sy+.022,2.08]],.058,7)
   pipe(g,red,[[k*.778,sy+.044,2.417],[k*.878,sy+.059,2.34],[k*.932,sy+.058,2.226],[k*.96,sy+.072,2.058]],.013,10)
  }
  if(hero&&sport){
   for(const v of [.454,.67]){
    cyl(g,black,k*v,sy,2.424,.099,.034,'z',32)
    ring(g,red,k*v,sy,2.444,.074,.012,TAU,36)
    ring(g,red,k*v,sy,2.444,.047,.004,TAU,30)
   }
  }else if(suv||van){
   box(g,red,k*.781,sy+.06,2.423,.054,.241,.018)
   box(g,red,k*.591,sy-.024,2.424,.398,.041,.018)
  }else{
   const strip:XYZ[]=[[k*.314,sy+.046,2.425],[k*.707,sy+.046,2.425],[k*.815,sy+.036,2.406],[k*.78,sy-.042,2.421],[k*.464,sy-.048,2.426]]
   pipe(g,red,strip,.017,low?5:22)
   box(g,red,k*.588,sy-.001,2.425,.31,.013,.01)
   if(hero)for(let j=0;j<21;j++)box(g,red,k*(.357+j*.019),sy+.018,2.426,.007,.019,.006)
  }
  box(g,black,k*.609,h-.278,-2.374,.485,.133,.056,low?0:.024)
  box(g,white,k*.607,h-.25,-2.408,.408,.03,.025)
  if(!low){
   for(const x of [.521,.689])cyl(g,white,k*x,h-.3,-2.406,.041,.028,'z',12)
   box(g,red,k*.748,.356,2.409,.17,.016,.008)
   box(g,trim,k*.749,.403,2.402,.195,.047,.018,.008)
   if(hero&&suv){
    box(g,alloy,k*.574,.221,2.436,.32,.115,.111,.036)
    box(g,rubber,k*.574,.221,2.489,.278,.086,.016,.024)
   }else if(!truck){
    for(const j of [0,1]){
     cyl(g,alloy,k*(.586+j*.114),.21,2.435,.054,.146,'z',16)
     cyl(g,rubber,k*(.586+j*.114),.21,2.51,.045,.007,'z',16)
    }
   }
  }
 }
 if(!low){
  box(g,black,0,h-.364,-2.389,.686,.303,.062,.025)
  box(g,black,0,.346,-2.403,1.49,.174,.056,.025)
  if(hero){
   for(let j=-8;j<=8;j++)box(g,rims,j*.037,h-.359,-2.423,.014,.268,.013)
   const front=suv?-2.481:-2.447
   const frame=ring(g,alloy,0,h-.346,front,.068,.008);frame.scale.y=.74
   pipe(g,alloy,[[-.045,h-.369,front],[.005,h-.312,front],[.046,h-.369,front]],.009,4)
   for(let j=-2;j<3;j++)box(g,rims,0,.353+j*.028,-2.433,1.44,.005,.009)
   for(const l of [-1,1]){
    box(g,trim,l*.627,.354,-2.434,.292,.172,.022,.018)
    for(let j=-1;j<2;j++)box(g,rimMat,l*.627,.351+j*.033,-2.451,.244,.011,.014)
    pipe(g,white,[[l*.81,h-.249,-2.415],[l*.75,h-.335,-2.419],[l*.417,h-.336,-2.42]],.009,10)
   }
   const tag=panel(g,plate,0,.348,-2.462,.508,.113);tag.rotation.y=Math.PI
   box(g,black,0,.35,-2.448,.544,.139,.014,.006)
  }
  box(g,trim,0,h-.36,2.396,.566,.161,.037,.017)
  panel(g,plate,0,h-.36,2.421,.509,.113)
  const e=ring(g,alloy,0,h-.163,2.417,.055,.008,TAU,hero?32:10);e.scale.y=.69
  pipe(g,alloy,[[-.037,h-.181,2.425],[.008,h-.139,2.425],[.036,h-.18,2.425]],.007,5)
  if(!truck&&!suv&&!sport)box(g,black,0,h+.071,2.227,1.677,.041,.154,hero?.017:0)
  if(hero&&suv){
   box(g,paint,0,h+.035,2.263,1.745,.106,.205,.043)
   box(g,trim,0,high-.027,1.965,1.578,.074,.366,.032)
   box(g,red,0,high-.045,2.149,.81,.022,.008)
   box(g,red,0,h-.107,2.431,1.546,.019,.016)
   box(g,black,0,h-.327,-2.424,1.009,.343,.054,.027)
   for(let j=-10;j<=10;j++)box(g,rimMat,j*.045,h-.312,-2.457,.013,.295,.021)
  }
  if(sport){
   for(const k of [-1,1])box(g,black,k*.526,h+.153,2.18,.033,.204,.074)
   box(g,black,0,h+.261,2.18,1.855,.036,.224)
   if(hero)for(const k of [-1,1])box(g,trim,k*.929,h+.252,2.18,.023,.118,.283,.01)
  }
  if(hero){
   for(let i=-3;i<=3;i++)box(g,trim,.12*i,.187,2.353,.016,.092,.209,.006).rotation.x=-.28
   box(g,rimMat,0,.267,2.433,.929,.011,.015,.004)
   box(g,paint,0,h-.261,2.397,1.673,.04,.036,.018)
   box(g,black,0,h-.449,2.399,1.13,.041,.019,.008)
   box(g,rimMat,0,h-.469,2.407,1.54,.009,.013)
   for(const l of [-1,1])box(g,white,l*.16,h-.278,2.419,.088,.009,.009)
   const word=lit(0xffffff,.82,{map:canvas(196,48,c=>{c.fillStyle='#acbbcc';c.font='italic bold 41px Arial';c.fillText(suv?'X4 T':sport?'GT 6':'R8 S',4,40);c.fillStyle='#d93823';c.fillRect(113,9,14,29)}),transparent:true})
   panel(g,word,.579,h-.329,2.406,.221,.054)
   if(!suv)box(g,red,0,sport?1.075:1.207,sport?1.54:1.538,.48,.014,.016)
   for(const k of [-1,1])pipe(g,paint,[[k*.36,h-.074,-2.253],[k*.44,h+.022,-1.61],[k*.61,h+.033,-1.129]],.009,14)
  }
 }
 bake(g)
 if(truck){
  for(const child of g.children){
   const geo=(child as T.Mesh).geometry,attr=geo.getAttribute('position')
   for(let i=0;i<attr.count;i++){const z=attr.getZ(i);attr.setZ(i,z*1.86)}
   geo.computeVertexNormals()
  }
 }
 g.scale.set(dims[type][0]/1.88,1,truck?1.05:dims[type][1]/4.8)
 return g
}
export function heroCar(parent:T.Object3D,type=0){
 const g=group(parent),body=vehicle(type,true)
 const sy=type===4?.703:type===1?.923:.803,radius=type===1?.374:.346
 g.scale.copy(body.scale);body.scale.setScalar(1);g.add(body)
 const wheels=[0,1,2].map(style=>{
  const set=group(g)
  const one=bake(wheel(set,-.816,-1.46,radius,true,style))
  for(const [x,z] of [[-.816,1.46],[.816,-1.46],[.816,1.46]]){
   const o=one.clone();o.position.set(x,radius,z)
   if(x>0)o.scale.x=-1
   set.add(o)
  }
  return set
 })
 const tail=lit(0xff0e01,1.32,{...additive,opacity:.69})
 for(const k of [-1,1]){
  panel(g,tail,k*.578,sy,2.48,1.24,.72)
  panel(g,tail,k*.578,sy,2.48,2.8,.084)
 }
 const beams=group(g)
 const fog=lit(0xc9e6ff,.98,{...additive,side:T.FrontSide,opacity:.6})
 for(const k of [-1,1]){
  const y=sy-.113
  panel(beams,fog,k*.598,y,-2.457,1.25,1.04).rotation.y=Math.PI
  panel(beams,fog,k*.598,y,-2.472,2.3,.064).rotation.y=Math.PI
 }
 const stop=box(g,red,0,sy+.028,2.452,.47,.025,.006)
 const shade=panel(g,ao,0,.019,0,3.62,6.6);shade.rotation.x=-Math.PI/2
 const turns=[-1,1].map(k=>box(g,yellow,k*.764,sy-.018,2.46,.128,.051,.014))
 return {g,stop,shade,tail,turns,wheels,radius,beams}
}
type Draw={b:Batch,paint:boolean}
const colors=palette.map(c=>new T.Color(c)),redLight=new T.Color(0xff0801),orange=new T.Color(0xff7700),ice=new T.Color(0xcdedff)
export class Fleet{
 models:Draw[][]=[]
 glows:Batch;signals:Batch;shades:Batch;spray:Batch
 constructor(g:T.Group){
  for(let i=0;i<14;i++){
   const model=vehicle(i%7,false,i>=7)
   this.models.push(model.children.map(child=>{
    const o=child as T.Mesh;o.geometry.scale(model.scale.x,1,model.scale.z)
    const b=new Batch(g,o.geometry,o.material as T.Material,48)
    if(![shell,glass,red,white,truckSide,rubber,black,yellow].includes(o.material as any))b.obj.layers.set(1)
    return {b,paint:o.material===shell}
   }))
  }
  this.glows=new Batch(g,new T.PlaneGeometry(),lit(0xffffff,1,additive),210)
  this.signals=new Batch(g,new T.BoxGeometry(),lit(0xffffff,6),140)
  this.shades=new Batch(g,new T.PlaneGeometry(),ao,54)
  this.shades.obj.layers.set(1)
  const mist=canvas(128,128,c=>{
   const grad=c.createRadialGradient(64,83,1,64,83,61);grad.addColorStop(0,'#b9d4ff99');grad.addColorStop(1,'#939aa000');c.fillStyle=grad;c.fillRect(0,0,128,128)
  })
  this.spray=new Batch(g,new T.PlaneGeometry(),lit(0xb6c3d8,.66,{map:mist,transparent:true,blending:T.AdditiveBlending,opacity:.32,depthWrite:false}),80)
 }
 update(d:Drive,vis:number,shadows:boolean,rain:number){
  const seed=d.track.seed
  for(const c of d.cars){
   const dz=c.s-d.s
   if(dz< -85||dz>vis)continue
   const x=pathX(c.s,seed)+c.x,y=pathY(c.s,seed),z=-c.s,angle=-tangent(c.s,seed)-c.signal*Math.sin(clamp(c.change)*Math.PI)*.067,q=grade(c.s,seed)
   const col=colors[c.type===2?10:c.paint]
   for(const {b,paint} of this.models[c.type+(dz>51||dz< -28?7:0)])b.add(x,y,z,1,1,1,angle,q,0,paint?col:undefined)
   const h=c.type===5?.49:c.type===1?.925:c.type===4?.71:c.type===3||c.type===6?.976:.805
   for(const k of [-1,1]){
    const t=c.len*.513,dx=k*c.w*.308,sn=Math.sin(angle)
    const xx=x+dx+t*sn,zz=z+t-dx*sn,yy=y+h-t*q
    this.glows.add(xx,yy,zz+.042,c.braking?2.33:1.28,c.braking?1.48:.89,1,angle,0,0,redLight)
    this.glows.add(x+dx-t*sn,yy-.1+2*t*q,z-t-dx*sn-.1,2,1.6,1,angle,0,0,ice)
    if(c.braking)this.signals.add(xx,yy,zz,.36,.098,.034,angle,0,0,redLight)
    if(c.signal===k&&d.time%1<.53)this.signals.add(xx+k*.179,yy-.062,zz+.033,.09,.074,.031,angle,0,0,orange)
    if(rain>0&&Math.abs(dz)<78&&c.v>4){
     const a=.82+.17*Math.sin(d.time*27+c.id*k)
     this.spray.add(xx,.26+y-t*q,zz+.62,a*1.9,a*rain*1.26,1,angle)
    }
   }
   if(shadows&&Math.abs(dz)<95)this.shades.add(x,y+.058,z,c.w*1.65,c.len*1.31,1,angle,q-Math.PI/2)
  }
  for(const model of this.models)for(const {b} of model)b.flush()
  for(const b of [this.glows,this.signals,this.shades,this.spray])b.flush()
 }
}
