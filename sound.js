// Local synthesis. All events share the audio clock, independent of frame rate.
let ctx, bus, noise
export function enable(value){
 if(!ctx)return
 bus.gain.setTargetAtTime(value?.62:0,ctx.currentTime,.012)
}
function note(at,f,h,length,level,type='sine',attack=.008,pan=0){
 const voice=type==='noise'?ctx.createBufferSource():ctx.createOscillator()
 if(type==='noise'){
 voice.buffer=noise;voice.loop=true
 }else{
 voice.type=type
 voice.frequency.setValueAtTime(f,at)
 voice.frequency.exponentialRampToValueAtTime(h,at+length)
 }
 const amp=ctx.createGain(),pos=ctx.createStereoPanner()
 pos.pan.value=pan
 amp.gain.setValueAtTime(0,at)
 amp.gain.linearRampToValueAtTime(level,at+attack)
 amp.gain.exponentialRampToValueAtTime(.00001,at+length)
 voice.connect(amp).connect(pos).connect(bus)
 voice.start(at);voice.stop(at+length)
}
function bell(t,f,vol,pan=0){
 for(const [ratio,level,len] of [[1,1,1.4],[2.01,.3,.7],[3.94,.15,.35]])note(t,f*ratio,f*ratio,len,vol*level,'sine',.005,pan)
}
export function score(enabled,seconds,lockSeconds){
 try{
 if(!ctx){
 ctx=new AudioContext()
 bus=ctx.createGain()
 bus.connect(ctx.destination)
 noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
 const data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 }
 ctx.resume()
 bus.gain.value=enabled?.62:0
 const start=ctx.currentTime
 const chords=[[130.81,329.63,392,523.25],[110,261.63,329.63,440],[87.31,261.63,349.23,440],[98,246.94,392,493.88]]
 for(let bar=0;bar<seconds/2;bar++){
 const t=start+bar*2,notes=chords[bar%4]
 note(t,notes[0],notes[0],2.3,.115,'triangle',.14)
 for(let j=1;j<=3;j++)note(t,notes[j],notes[j],2.1,.037,'sine',.38)
 if(bar%3===0)note(t,0,0,1,.042,'noise',.45)
 for(let j=0;j<8;j++){
 const time=t+j*.25
 if(j%2===0)note(time,155,47,.29,.14)
 if(j%2===0||bar>8)bell(time,notes[[1,3,2,3,1,2,3,2][j]]*(j%2?2:1),.046,j%2?.43:-.43)
 }
 }
 // Mark the winning seat with a low strike and a spreading bell chord.
 const lock=start+lockSeconds
 note(lock,160,42,.65,.23)
 ;[392,523.25,784].forEach((f,i)=>bell(lock+i*.085,f,.095,(i-1)*.45))
 // Accelerating snare roll and rising chime.
 for(let s=seconds-8;s<seconds-.28;s+=s<seconds-5?.25:s<seconds-2?.125:.0625){
 note(start+s,0,0,.112,.035+.009*(s-seconds+8),'noise')
 note(start+s,210,115,.11,.075,'triangle')
 }
 note(start+seconds-2,220,880,2,.066,'sine',1.8)
 }catch{ctx=null}
}
export function fanfare(){
 if(!ctx)return
 const now=ctx.currentTime
 ;[523.25,659.25,784,1046.5,1318.5,1568].forEach((f,i)=>bell(now+i*.115,f,.13))
 for(let f of [130.81,261.63,329.63,392,523.25])note(now+.34,f,f,2.9,.085,'triangle',.1)
}
