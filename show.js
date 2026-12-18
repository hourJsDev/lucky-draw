// Lighting and pyrotechnics use elapsed time, independent of frame rate.
export function wash(c,w,h,t){
 const beat=Math.exp(-7*(t%.4))
 c.save()
 c.scale(w/1440,h/820)
 c.globalCompositeOperation='lighter'
 for(const side of [-1,1]){
 const x=720+side*595
 for(let j=0;j<4;j++){
 const end=x-side*(520+285*Math.sin(t*1.65)+j*112)
 const g=c.createLinearGradient(x,0,end,740)
 g.addColorStop(0,j%2?'#fff3bc33':'#85f7ff33')
 g.addColorStop(1,'#00000000')
 c.globalAlpha=.52+.34*beat
 c.fillStyle=g;c.beginPath();c.moveTo(x-4,-10);c.lineTo(x+4,-10)
 c.lineTo(end+67,740);c.lineTo(end-67,740);c.fill()
 }
 }
 c.restore()
}
export function fountains(c,w,h,t){
 c.save()
 c.globalCompositeOperation='lighter'
 c.scale(w/1440,h/820)
 for(let side of [-1,1]){
 for(let j=1;j<210;j++){
 const age=t-(j*37%101)/101*1.9
 if(age<0||age>1.75)continue
 const vx=(j*73%307)-248
 const vy=650+(j*127%605)
 const x=720+side*(598+vx*age)
 const y=842-vy*age+586*age*age
 if(y>840||Math.abs(x-720)<242)continue
 const tail=.007+(j%11)*.0011
 c.globalAlpha=Math.max(0,1-age/1.75)
 c.strokeStyle=j%4?'#ffb343':'#fff5ce';c.lineWidth=j%3+1
 c.beginPath();c.moveTo(x,y)
 c.lineTo(x-side*vx*tail,y+(vy-1172*age)*tail);c.stroke()
 c.fillStyle='#fff8cb';c.fillRect(x-1,y-1,2.6,2.6)
 }
 }
 c.restore()
}
export function comet(c,from,to,phase){
 const [x,y]=from,[u,v]=to
 const distance=Math.hypot(u-x,v-y)
 if(distance<55||phase>=1)return
 c.save();c.globalCompositeOperation='lighter'
 const bend=Math.min(100,distance*.23)
 c.beginPath()
 for(let j=0;j<=22;j++){
 const a=phase+(1-phase)*j/22
 c.lineTo(x+(u-x)*a,y+(v-y)*a-bend*4*a*(1-a))
 }
 const g=c.createLinearGradient(x,y,u,v)
 g.addColorStop(0,'#ffd34a00');g.addColorStop(1,'#ffdb72cc')
 c.strokeStyle=g;c.globalAlpha=(1-phase)*.6;c.lineWidth=2.2;c.stroke()
 c.restore()
}
