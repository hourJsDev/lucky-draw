// Original 150 BPM arrangement. One clock drives the drums, melody and lock cue.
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
export function score(enabled,seconds,lockSeconds){
 try{
 if(!ctx)init()
 for(const src of voices)src.stop()
 voices.clear()
 ctx.resume()
 bus.gain.cancelScheduledValues(ctx.currentTime);bus.gain.value=enabled?.76:0
 const start=ctx.currentTime+.02
 const chords=[[38,57,62,65],[34,53,58,62],[41,57,60,65],[36,55,60,64],
 [38,57,62,65],[34,53,58,62],[43,58,62,67],[33,57,61,64],
 [34,58,62,65],[36,60,64,67],[38,57,62,65],[33,57,61,64],[33,57,61,64]]
 const melody=[69,74,77,76,74,72,70,74,69,72,77,81,79,76,72,67]
 for(let b=0;b<50;b++){
 const t=start+b*.4,[root,...chord]=chords[b>>2]
 if(b%4===0){
 brass(t,chord,.96,b<16?.049:.075)
 if(b%8===0)crash(t,.115)
 }
 if(b<39||b%2===0)drum(t,b%4===0?.46:.34)
 if(b%2&&b<32)snare(t,.27)
 const f=hz(root)
 voice(t+.018,f,f,.47,.21,'triangle',.012)
 voice(t+.21,f*2,f*2,.18,.11,'sawtooth',.007,0,740,240)
 if(b<39){
 bell(t,melody[b%16],.078,b%2?.22:-.22)
 if(b%4===3)brass(t+.20,chord,.32,.067)
 }
 const divisions=b>=20&&b<35?4:2
 for(let j=0;j<divisions;j++){
 const n=chord[(j+b)%3],s=t+j*.4/divisions
 voice(s,0,0,.115,j?.115:.06,'noise',.002,j?.33:-.33,8500,5750)
 if(b<39)voice(s,hz(n),hz(n),.23,.071,'triangle',.006,(j%2-.5)*.7,0,0,true)
 }
 }
 for(const beat of [7,15,23,31,38]){
 const t=start+beat*.4
 voice(t-.4,0,0,.86,.15,'noise',.72,0,390,7200,true)
 for(let j=0;j<4;j++)voice(t+j*.1,175-j*22,80-j*11,.33,.18,'sine',.003,j*.32-.5)
 }
 const lock=start+lockSeconds
 drum(lock,.55);crash(lock,.25)
 brass(lock,[50,57,62,65,69],1.6,.115)
 ;[74,77,81,86].forEach((n,i)=>bell(lock+i*.1,n,.11,(i-1.5)*.35))
 for(let s=lockSeconds+.4;s<seconds-.27;s+=s<17.6?.2:s<19.2?.1:.05){
 snare(start+s,.085+(s-16)*.038,Math.sin(s*13)*.22)
 }
 voice(start+seconds-3.2,0,0,3.15,.26,'noise',2.95,0,250,7800,true)
 voice(start+seconds-2.8,146.83,587.33,2.65,.066,'triangle',2.45)
 }catch(error){console.warn('Audio unavailable',error)}
}
export function fanfare(){
 if(!ctx)return
 const t=ctx.currentTime
 for(const [dt,chord] of [[0,[50,57,62,66,69]],[.39,[55,59,62,67,71]],[.78,[57,61,64,69,73]],[1.2,[50,57,62,66,69,74]]]){
 drum(t+dt,.44);brass(t+dt,chord,dt>1?3.7:.86,.105)
 bell(t+dt,chord.at(-1)+12,.118)
 }
 crash(t,.32);crash(t+1.2,.25)
 // A stereo cascade of short, irregular handclaps.
 for(let j=0;j<112;j++){
 const s=.15+Math.random()*3.1
 voice(t+s,0,0,.13,(1-s/3.5)*.24,'noise',.002,Math.random()*1.8-.9,900+Math.random()*1200,850,true)
 }
}
