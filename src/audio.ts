import {Drive,rng,zone,clamp} from './sim.ts'
import type {Settings} from './config.ts'
type Loop={gain:GainNode,filter:BiquadFilterNode,source:AudioBufferSourceNode}
type Voice={gain:GainNode,osc:OscillatorNode}
const set=(p:AudioParam,n:number,a:AudioContext,t=.066)=>p.setTargetAtTime(n,a.currentTime,t)
export class AudioSystem{
 ctx!:AudioContext;master!:GainNode;motor!:GainNode;fx!:GainNode;music!:GainNode;send!:GainNode;bus!:GainNode
 noise!:AudioBuffer;voices:Voice[]=[];loops:Loop[]=[]
 passers:{wind:Loop,tone:Voice,pan:StereoPannerNode}[]=[]
 files:File[]=[];index=0;url='';player=new Audio()
 next=0;beat=0;tock=0;playing=false;localError='';cfg:Settings
 constructor(cfg:Settings){
  this.cfg=cfg
  this.player.addEventListener('ended',()=>this.skip(1))
  this.player.addEventListener('error',()=>{if(this.url)this.localError='Формат не поддерживается'})
 }
 gain(dest:AudioNode,value=0){
  const n=this.ctx.createGain();n.gain.value=value;n.connect(dest);return n
 }
 voice(dest:AudioNode,hz:number,type:OscillatorType='sine'){
  const osc=this.ctx.createOscillator(),gain=this.gain(dest)
  osc.type=type;osc.frequency.value=hz;osc.connect(gain);osc.start();return {osc,gain}
 }
 loop(dest:AudioNode,hz:number,type:BiquadFilterType='lowpass',q=.72):Loop{
  const a=this.ctx,source=a.createBufferSource(),filter=a.createBiquadFilter(),gain=this.gain(dest)
  filter.type=type;filter.frequency.value=hz;filter.Q.value=q
  source.buffer=this.noise;source.loop=true;source.connect(filter).connect(gain);source.start(0,Math.random()*2)
  return {gain,source,filter}
 }
 unlock(){
  if(this.ctx){if(this.ctx.state==='suspended')void this.ctx.resume();return}
  const a=this.ctx=new AudioContext({latencyHint:'interactive'})
  const safe=a.createDynamicsCompressor()
  safe.threshold.value=-12;safe.ratio.value=6;safe.attack.value=.009;safe.release.value=.16
  safe.connect(a.destination)
  this.master=this.gain(safe,this.cfg.volume)
  this.bus=this.gain(this.master,1);this.fx=this.gain(this.bus);this.motor=this.gain(this.bus);this.music=this.gain(this.master)
  this.send=this.gain(this.master)
  const random=rng(1546)
  this.noise=a.createBuffer(1,a.sampleRate*3,a.sampleRate)
  const data=this.noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=random()*2-1
  const ir=a.createBuffer(2,Math.round(a.sampleRate*1.6),a.sampleRate)
  for(let ch=0;ch<2;ch++){
   const arr=ir.getChannelData(ch)
   for(let i=0;i<arr.length;i++)arr[i]=(random()*2-1)*(1-i/arr.length)**3
  }
  const conv=a.createConvolver(),low=a.createBiquadFilter(),echo=a.createDelay()
  conv.buffer=ir;echo.delayTime.value=.048;low.frequency.value=3400
  this.bus.connect(echo).connect(low).connect(conv).connect(this.send)
  // Cross-plane V8 firing orders with differently weighted octave bands.
  const wave=a.createPeriodicWave(new Float32Array(17),new Float32Array([0,.27,.53,.12,.84,.24,.31,.092,.21,.06,.11,.08,.12,.06,.045,.02,.025]))
  this.voices=[this.voice(this.motor,25),this.voice(this.motor,47,'triangle'),this.voice(this.motor,850),this.voice(this.fx,390,'sawtooth'),this.voice(this.fx,489,'triangle')]
  this.voices[0].osc.setPeriodicWave(wave)
  this.loops=[this.loop(this.motor,250),this.loop(this.fx,430),this.loop(this.fx,1540,'bandpass'),this.loop(this.fx,4900,'bandpass'),this.loop(this.fx,670,'bandpass',2),this.loop(this.fx,1650,'bandpass',2)]
  for(let i=0;i<4;i++){
   const pan=a.createStereoPanner();pan.connect(this.fx)
   this.passers.push({pan,wind:this.loop(pan,940,'bandpass'),tone:this.voice(pan,145,'triangle')})
  }
  a.createMediaElementSource(this.player).connect(this.music)
  if(a.state==='suspended')void a.resume()
 }
 select(files:File[]){
  if(!files.length)return
  this.unlock();this.files=files;this.index=0;this.cfg.radio=2;this.loadTrack()
 }
 skip(dir:number){
  if(!this.files.length)return
  this.index=(this.index+dir+this.files.length)%this.files.length;this.loadTrack()
 }
 loadTrack(){
  this.player.pause();if(this.url)URL.revokeObjectURL(this.url)
  this.localError='';this.url=URL.createObjectURL(this.files[this.index]);this.player.src=this.url
  if(this.cfg.radio===2)this.resumeFile()
 }
 resumeFile(){
  if(this.cfg.radio===2&&this.url&&this.player.paused)void this.player.play().catch(e=>{if(e.name!=='AbortError')this.localError='Не удалось воспроизвести файл'})
 }
 get title(){
  return this.cfg.radio===2?this.localError||(this.files[this.index]?.name.replace(/\.[^.]+$/,'')??'Выберите аудиофайлы'):this.cfg.radio===1?'Ночная волна  /  98.8 FM':'Радио выключено'
 }
 burst(hz:number,len:number,power:number,at=0,dest=this.fx,type:BiquadFilterType='bandpass'){
  const a=this.ctx,t=at||a.currentTime,source=a.createBufferSource(),filter=a.createBiquadFilter(),gain=this.gain(dest)
  filter.type=type;filter.frequency.value=hz
  source.buffer=this.noise;source.connect(filter).connect(gain)
  gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(power,t+Math.min(len*.22,.043));gain.gain.exponentialRampToValueAtTime(.0001,t+len)
  source.start(t,Math.random());source.stop(t+len+.01)
 }
 note(hz:number,len:number,power:number,at:number,type:OscillatorType,dest:AudioNode,end=hz,attack=.01){
  const a=this.ctx,o=a.createOscillator(),g=this.gain(dest);o.type=type;o.frequency.setValueAtTime(hz,at)
  if(end!==hz)o.frequency.exponentialRampToValueAtTime(end,at+len*.69)
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(power,at+attack);g.gain.exponentialRampToValueAtTime(.0001,at+len)
  o.connect(g);o.start(at);o.stop(at+len+.03)
 }
 event=(name:string,n=1)=>{
  if(!this.ctx)return
  const t=this.ctx.currentTime
  if(name==='gear'){this.burst(186,.13,.82);this.burst(2750,.32,.085);this.note(114,.13,.18,t,'sine',this.motor,51)}
  if(name==='hit'){this.burst(360,.81,n*2.3);this.burst(3140,.4,n*.67);this.note(142,.41,n*.67,t,'triangle',this.fx,21)}
  if(name==='wipe'){this.burst(1320,.48,.078);this.note(420,.127,.02,t,'sine',this.fx,215)}
  if(name==='click')this.note(781,.087,.067,t,'sine',this.master,528)
  if(name==='tick')this.burst(1580,.088,.27)
  if(name==='pass')this.burst(585,.61,.28/(.2+Math.abs(n)/6))
 }
 // Original, locally sequenced instrumental. All notes use the Web Audio clock.
 sequence(){
  const a=this.ctx,t=a.currentTime,step=60/102/4
  if(this.next<t)this.next=t+.024
  const hz=(m:number)=>440*2**((m-69)/12)
  while(this.next<t+.17){
   const n=this.beat%16,bar=Math.floor(this.beat/16)%8,time=this.next
   const chord=[[42,49,57,61],[38,45,54,61],[45,52,59,64],[40,47,56,62],[42,49,57,64],[38,45,54,61],[37,44,56,61],[40,47,54,59]][bar]
   if(n===0)for(const m of chord.slice(1)){
    this.note(hz(m),3.6,.105,time,'triangle',this.music,hz(m),.44)
    this.note(hz(m)*1.003,3.25,.072,time,'sine',this.music,hz(m)*1.003,.58)
   }
   if([0,3,6,10,12].includes(n))this.note(hz(chord[0]-(n===10?0:12)),.68,.48,time,'triangle',this.music)
   if(n%4===0)this.note(144,.37,.89,time,'sine',this.music,29,.005)
   if(n%8===4){this.burst(2600,.28,.34,time,this.music);this.note(202,.16,.24,time,'triangle',this.music,114)}
   if(n%2===0)this.burst(8500,n%4===2?.14:.071,n%4===2?.09:.034,time,this.music,'highpass')
   if([2,5,7,11,14].includes(n)){
    const p=hz(chord[[1,2,3,2,1][(Math.floor(n/3)+bar)%5]]+(bar>3?12:0))
    this.note(p,.67,.156,time,'sine',this.music,p,.017)
    this.note(p,1,.045,time+step*3,'sine',this.music,p,.034)
   }
   this.next+=step;this.beat++
  }
 }
 update(d:Drive,active:boolean,gas:number,horn:boolean){
  if(!this.ctx)return
  const cfg=this.cfg,a=this.ctx,r=d.rpm/60,f=d.v/78,load=gas*(d.shift>0?.16:1)
  const tunnel=zone(d.s,d.track.seed).tunnel
  set(this.master.gain,cfg.volume,a);set(this.fx.gain,cfg.fx*(active?1:.25),a);set(this.motor.gain,active?cfg.engine:0,a)
  set(this.music.gain,cfg.radio===0?0:cfg.music,a);set(this.send.gain,tunnel*.89,a)
  if(cfg.radio!==2&&!this.player.paused)this.player.pause()
  if(cfg.radio===1)this.sequence()
  const rev=clamp(d.rpm/7000)
  const volumes=[.118+rev*.18+load*.16,.025+.096*load+.05*rev,.013*load*rev,horn&&active?.105:0,horn&&active?.118:0]
  const voice=d.spec.type===4?r*1.24:d.spec.type===1?r*.79:r
  const freq=[voice,voice*1.996,590+voice*12,392,491]
  this.voices.forEach(({gain,osc},i)=>{set(gain.gain,volumes[i],a,.024);set(osc.frequency,freq[i],a,.032)})
  const rain=d.track.weather===0?1-tunnel:0
  const env=[.19+.44*rev*load,active?f*.32:0,active?f*.112*(1+rain):0,.058*rain,.088*rain,active?d.slip*.22:0]
  this.loops.forEach(({gain},i)=>set(gain.gain,env[i],a))
  set(this.loops[0].filter.frequency,84+rev*487,a)
  set(this.loops[1].filter.frequency,200+f*500,a)
  let j=0,signal=false
  if(active)for(const c of d.cars){
   const dx=c.x-d.x,dz=c.s-d.s,dist=Math.hypot(dx,dz)
   if(dist>32||j===4)continue
   const {wind,tone,pan}=this.passers[j++],p=clamp(1-dist/32)**2
   const doppler=343/(343-(d.v-c.v)*dz/Math.max(.01,dist))
   set(wind.gain.gain,p*.19,a);set(wind.filter.frequency,1010*doppler,a)
   set(tone.gain.gain,p*.076,a);set(tone.osc.frequency,(65+c.v*2.8)*doppler,a)
   set(pan.pan,clamp(dx/6,-1,1),a)
   if(c.signal&&dist<14)signal=true
  }
  for(;j<4;j++){set(this.passers[j].wind.gain.gain,0,a);set(this.passers[j].tone.gain.gain,0,a)}
  if(signal&&a.currentTime>this.tock){this.burst(1390,.083,.105);this.tock=a.currentTime+.5}
 }
}
