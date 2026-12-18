// Original percussion score. One clock drives the buildup and reveal cue.
let ctx,bus,noise,room,master,voices=new Set()
const hz=m=>440*2**((m-69)/12)
export function enable(value){
 if(!ctx)return
 bus.gain.cancelScheduledValues(ctx.currentTime)
 bus.gain.setTargetAtTime(value?.76:0,ctx.currentTime,.012)
}
function init(){
 ctx=new AudioContext()
 bus=ctx.createGain()
 bus.connect(ctx.destination)
 master=ctx.createDynamicsCompressor()
 master.threshold.value=-13;master.ratio.value=4;master.knee.value=8
 master.attack.value=.003;master.release.value=.16
 master.connect(bus)
 noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
 const data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 room=ctx.createConvolver()
 const impulse=ctx.createBuffer(2,Math.floor(ctx.sampleRate*1.55),ctx.sampleRate)
 for(let ch=0;ch<2;ch++){
 const ir=impulse.getChannelData(ch)
 for(let i=0;i<ir.length;i++)ir[i]=(Math.random()*2-1)*Math.pow(1-i/ir.length,3)
 }
 room.buffer=impulse
 const wet=ctx.createGain();wet.gain.value=.26
 room.connect(wet).connect(master)
}
export function unlockSound(){
 try{
 if(!ctx)init()
 ctx.resume().catch(()=>{})
 }catch(error){console.warn('Audio unavailable',error)}
}
function voice(t,f,end,len,amp,type='sine',attack=.006,pan=0,cut=0,to=cut,space=false){
 const src=f?ctx.createOscillator():ctx.createBufferSource()
 if(f){
 src.type=type;src.frequency.setValueAtTime(f,t);src.frequency.exponentialRampToValueAtTime(end,t+len)
 }else{src.buffer=noise;src.loop=true}
 const env=ctx.createGain(),pos=ctx.createStereoPanner()
 pos.pan.value=pan
 env.gain.setValueAtTime(0,t)
 env.gain.linearRampToValueAtTime(amp,t+attack)
 env.gain.exponentialRampToValueAtTime(.00005,t+len)
 if(cut){
 const filter=ctx.createBiquadFilter()
 filter.type=f?'lowpass':'bandpass';filter.Q.value=f?.55:1.3
 filter.frequency.setValueAtTime(cut,t)
 filter.frequency.exponentialRampToValueAtTime(to,t+len)
 src.connect(filter).connect(env)
 }else src.connect(env)
 env.connect(pos).connect(master)
 if(space)pos.connect(room)
 voices.add(src);src.onended=()=>voices.delete(src)
 if(f)src.start(t);else src.start(t,Math.random())
 src.stop(t+len)
}
function bell(t,n,v,pan=0){
 for(const [ratio,g,len] of [[1,1,1.35],[2.01,.36,.76],[3.94,.13,.34]]){
 const f=hz(n)*ratio
 voice(t,f,f,len,v*g,'sine',.004,pan,0,0,true)
 }
}
function drum(t,v){
 voice(t,165,43,.39,v,'sine',.003)
 voice(t,82,49,.48,v*.55,'triangle')
 voice(t,0,0,.063,v*.5,'noise',.001,0,3400,850)
}
function snare(t,v,pan=0){
 voice(t,232,132,.22,v*.52,'triangle',.003,pan)
 voice(t,0,0,.29,v,'noise',.003,pan,2200,1100,true)
 voice(t+.014,0,0,.14,v*.62,'noise',.003,-pan,5200,2600)
}
function brass(t,notes,len,v){
 notes.forEach((n,i)=>{
 const f=hz(n),pan=(i%3-1)*.43
 voice(t,f*.995,f,len,v,'sawtooth',.042,pan,2100,510,true)
 voice(t+.008,f*1.006,f*1.003,len,v*.74,'triangle',.058,-pan,0,0,true)
 })
}
function crash(t,v){
 voice(t,0,0,2.7,v,'noise',.004,-.35,8800,5000,true)
 voice(t+.02,0,0,2.1,v*.76,'noise',.01,.36,6200,2400,true)
}
function bass(time,note,length,volume){
 const frequency=hz(note)
 voice(time,frequency,frequency,length,volume,'triangle',.009)
 voice(time,frequency*2,frequency*2,length*.72,volume*.37,'sawtooth',.006,0,580,180)
}

function guitar(time,chord,volume){
 for(const [index,note] of chord.entries()){
 const frequency=hz(note)
 voice(time+index*.017,frequency,frequency*.998,.28,volume,'sawtooth',.006,-.42,2350,420,true)
 voice(time+.02+index*.017,frequency*1.004,frequency,.32,volume*.51,'triangle',.009,-.53)
 }
}

function keys(time,chord,length,volume){
 for(const note of chord){
 const frequency=hz(note)
 voice(time,frequency,frequency,length,volume,'sine',.009,.43,0,0,true)
 voice(time,frequency*2.01,frequency*2.01,length*.39,volume*.57,'triangle',.004,.48)
 }
}

function playBand(start,lockSeconds){
 const progression=[
   {root:38,chord:[50,57,62],lead:[74,77,81,77]},
   {root:34,chord:[53,58,62],lead:[74,77,82,81]},
   {root:41,chord:[53,57,60],lead:[72,77,81,84]},
   {root:36,chord:[55,60,64],lead:[79,76,74,72]}
 ]
 const beatLength=.36
 for(let beat=0;beat*beatLength<lockSeconds-.68;beat++){
   const {root,chord,lead}=progression[Math.floor(beat/4)%progression.length]
   const time=start+beat*beatLength
   const buildup=beat*beatLength/lockSeconds
   bass(time,root+(beat%4===3?7:0),.31,.16+.075*buildup)
   if(beat%2===0)keys(time,chord.map(note=>note+12),.66,.052+.036*buildup)
   if(beat%2===1)guitar(time+.08,chord,.064+.038*buildup)
   if(beat>=8)voice(time,hz(lead[beat%4]),hz(lead[beat%4]),.24,.055+.043*buildup,'triangle',.024,.16,1400,730,true)
   if(beat>=16&&beat%4===0)brass(time,chord.map(note=>note+12),.40,.079)
   if(beat>=20&&beat%4===2)bell(time+.18,lead[beat%4],.058,.35)
 }
}

export function score(enabled,seconds,lockSeconds){
 try{
 if(!ctx)init()
 for(const src of voices)src.stop()
 voices.clear()
 ctx.resume()
 bus.gain.cancelScheduledValues(ctx.currentTime);bus.gain.value=enabled?.76:0
 const start=ctx.currentTime+.02
 const tom=(t,frequency,strength,pan)=>{
   voice(t,frequency,frequency*.53,.46,strength,'sine',.004,pan,0,0,true)
   voice(t,frequency*2.32,frequency*.89,.19,strength*.42,'triangle',.003,pan)
   voice(t,0,0,.12,strength*.27,'noise',.002,pan,2700,640)
 }
 // Low double hits establish the pulse. The toms and snares answer in stereo.
 for(let beat=0;beat*.72<lockSeconds-.85;beat++){
   const when=start+beat*.72
   const power=.20+.23*beat*.72/lockSeconds
   drum(when,power)
   if(beat>2)tom(when+.24,108-(beat%3)*10,power*.67,(beat%2?.48:-.48))
   if(beat%4===3)snare(when+.47,power*.67)
 }
 for(let s=lockSeconds-6.1,index=0;s<lockSeconds-.25;index++){
   const build=1-(lockSeconds-s)/6.1
   const pan=index%2?.32:-.32
   snare(start+s,.075+build*.25,pan)
   if(index%4===0)tom(start+s,86+index%5*9,.15+build*.28,-pan)
   s+=.26-.205*build
 }
 voice(start+lockSeconds-3.25,0,0,2.96,.23,'noise',2.72,0,270,7100,true)
 playBand(start,lockSeconds)
 const lock=start+lockSeconds
 drum(lock,.68);crash(lock,.34)
 brass(lock,[50,57,62,65,69],1.34,.12)
 keys(lock,[62,65,69,74],1.45,.086)
 guitar(lock,[50,57,62],.09)
 bass(lock,38,1.22,.26)
 ;[74,77,81].forEach((n,i)=>bell(lock+i*.085,n,.14,(i-1)*.45))
 for(let s=lockSeconds+.62,index=0;s<seconds-.32;index++){
   const build=(s-lockSeconds)/(seconds-lockSeconds)
   tom(start+s,94+index%4*13,.19+build*.19,index%2?.38:-.38)
   if(index%2===0)snare(start+s,.15+build*.19)
   s+=.36-.21*build
 }
 voice(start+seconds-1.72,0,0,1.58,.32,'noise',1.44,0,450,8500,true)
 }catch(error){console.warn('Audio unavailable',error)}
}
export function fanfare(){
 if(!ctx)return
 const t=ctx.currentTime
 for(const [dt,chord] of [[0,[50,57,62,66,69]],[.39,[55,59,62,67,71]],[.78,[57,61,64,69,73]],[1.2,[50,57,62,66,69,74]]]){
 const sustain=dt>1?3.7:.86
 drum(t+dt,.44);brass(t+dt,chord,sustain,.105)
 bass(t+dt,chord[0]-12,dt>1?2.2:.42,.26)
 if(dt>1)keys(t+dt,chord,sustain,.083)
 guitar(t+dt,chord.slice(0,3),.10)
 bell(t+dt,chord.at(-1)+12,.118)
 }
 crash(t,.32);crash(t+1.2,.25)
 // A stereo cascade of short, irregular handclaps.
 for(let j=0;j<112;j++){
 const s=.15+Math.random()*3.1
 voice(t+s,0,0,.13,(1-s/3.5)*.24,'noise',.002,Math.random()*1.8-.9,900+Math.random()*1200,850,true)
 }
}
