import {setupPhoneRemote} from './remote-display.js'
import {createAuditorium} from './auditorium.js'
import {wash,fountains} from './show.js'
import {upholstery} from './upholstery.js'
import {score,enable,fanfare,unlockSound} from './sound.js'
import {decorate,snow} from './holiday.js'
import {layoutSignature,loadLayout,loadWinners,saveWinners,sections} from './seat-layout.js'
import {setupSeatLayoutEditor} from './seat-layout-editor.js'
import {rearWallForRows,room} from './venue.js'
import {screenArtwork,stageRigFront} from './stage.js'
import {createMcMode} from './mc-mode.js'
import {roundedRect} from './canvas-path.js'
import {Vector3,PerspectiveCamera} from 'three'
const $=s=>document.querySelector(s), scene=$('#scene'),backdrop=$('#backdrop'),fx=$('#fx'),ctx=scene.getContext('2d'),overlay=fx.getContext('2d'),dialog=$('#history-dialog')
const layoutDialog=$('#seat-layout'),phoneDialog=$('#phone-pairing')
const touch=matchMedia('(pointer: coarse)')
const lightGraphics=touch.matches||navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4
const names=[...sections,'All seats'],colors=['#51edb6','#ff7680','#8acfff','#ffda87']
let rows=loadLayout(),seats,order,sectionsGeometry,history
let W,H,c,mode='idle',active=null,sound=true,frame,stamp,lastFlightFrame=-Infinity
const store=()=>saveWinners(rows,history)
function grad(x,y,u,v,...cols){let g=c.createLinearGradient(x,y,u,v);cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g}
function path(points,fill,stroke,width=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(fill){c.closePath();c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
const glows=new Map()
function glow(x,y,r,col,ratio=1){
 if(r<=0)return
 let tile=glows.get(col)
 if(!tile){
   tile=document.createElement('canvas')
   tile.width=tile.height=128
   const pen=tile.getContext('2d')
   const gradient=pen.createRadialGradient(64,64,0,64,64,64)
   gradient.addColorStop(0,col)
   gradient.addColorStop(1,'transparent')
   pen.fillStyle=gradient
   pen.fillRect(0,0,tile.width,tile.height)
   glows.set(col,tile)
 }
 c.drawImage(tile,x-r,y-r*ratio,2*r,2*r*ratio)
}
function text(t,x,y,size,col,weight=700,font='system-ui'){c.fillStyle=col;c.font=weight+' '+size+'px '+font;c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y)}
function sparkle(x,y,r,col){path([[x-r,y],[x-r*.16,y-r*.16],[x,y-r*1.35],[x+r*.16,y-r*.16],[x+r,y],[x+r*.16,y+r*.16],[x,y+r*1.35],[x-r*.16,y+r*.16]],col)}
let animateDecorations,refreshStill,mcMode,mcDrawSeat,mcWinner
function idleLighting(context,t){
 if(mode!=='idle'||mcMode?.enabled){
 context.save()
 context.scale(W/1440,H/820)
 if(!renderIn3D())animateDecorations(context,t)
 context.restore()
 return true
 }
 c=context
 const moving=renderIn3D()&&!reduced.matches
 if(moving){
 lobbyStartedAt??=t
 positionLobbyCamera(t-lobbyStartedAt)
 }
 auditorium?.render(camera,history,null,-1,0,0,t,false,false,reduced.matches)
 lobbyEye.copy(camera.position)
 lobbyAim.copy(moving?sweepAim:homeTarget)
 if(!renderIn3D()){
 c.save();c.scale(W/1440,H/820)
 c.globalCompositeOperation='lighter'
 // Broad sweeps keep the stage moving without singling out a seat.
 for(const side of [-1,1]){
 const source=720+side*191
 for(let j=0;j<3;j++){
 const end=720+side*(322+310*Math.sin(t*.68+j*.39)+j*70)
 const light=grad(source,211,end,675,'#ffde8f32','#ffe1a017','#ffefbb00')
 path([[source-3,210],[source+3,210],[end+90,675],[end-90,675]],light)
 }
 glow(source,211,27,'#ffcd7899')
 for(let i=0;i<29;i++){
 const d=200+i*19,x=720+side*d,y=203-118*(d/735)**3
 const power=(.5+.5*Math.cos(i*.45-t*3))**5
 if(power>.08)glow(x,y,4+13*power,'#ffbb6399')
 }
 }
 for(let i=2;i<64;i+=3){
 const x=520+i*6.25,y=206+15*Math.sin(i*Math.PI/64)
 const v=(.5+.5*Math.cos(Math.abs(32-i)*.38-t*4.2))**4
 glow(x,y,6+13*v,'#ffcb6fac')
 if(v>.5)sparkle(x,y,4*v,'#fffbe6')
 }
 // Drifting sparks at the sides of the stage.
 for(let i=0;i<42;i++){
 const u=(i*.618+t*(.046+(i%5)*.011))%1
 const x=720+(i%2?1:-1)*(205+(i*139)%480+18*Math.sin(i+t))
 const y=266-u*230
 c.globalAlpha=Math.sin(u*Math.PI)**2
 sparkle(x,y,1+3*(.5+.5*Math.sin(i+t*2.6)),'#ffdf98')
 }
 c.globalAlpha=1;c.globalCompositeOperation='source-over'
 animateDecorations(c,t)
 c.restore()
 }
 c.save();layout()
 c.globalCompositeOperation='lighter'
 for(const [section,{aisles}] of sectionsGeometry.entries()){
 for(const [row,chairs] of aisles.entries()){
 const points=chairs.map(seat=>seat.aisle(0,0,28))
 const col=colors[section]
 const phase=(t*.21+row*.08+section*.18)%1
 const u=.5-.5*Math.cos(phase*2*Math.PI)
 c.globalAlpha=.58
 if(points.length===1){
   glow(...points[0],12+6*u,col+'99',.5)
   continue
 }
 const position=u=>{
 const i=u*(points.length-1),j=Math.min(points.length-2,Math.floor(i))
 return points[j].map((v,k)=>v+(i-j)*(points[j+1][k]-v))
 }
 const a=position(Math.max(0,u-.18)),b=position(u),d=position(Math.min(1,u+.18))
 const trail=grad(...a,...d,col+'00',col,col+'00')
 path([a,b,d],null,trail,1.8)
 glow(...b,16,col+'99',.5)
 }
 }
 c.restore()
 resetCamera()
 return true
}
function stage(){
 let seed=305,rand=()=>((seed=seed*16807%2147483647)/2147483647)
 c.save();c.scale(W/1440,H/820)
 for(let side of [-1,1]){
 c.save();c.translate(720,0);c.scale(side,1)
 for(let [x,u,w] of [[450,90,160],[580,415,156],[300,25,100]]){
 let g=grad(x,0,u,380,'#ffedbf44','#ffe4a911','#ffdc8200')
 path([[x-9,-20],[x+9,-20],[u+w,380],[u-w,380]],g)
 glow(x-17,2,95,'#ffde9638')}
 for(let i=0;i<4;i++){
 c.beginPath();c.moveTo(0,211+i*7);c.bezierCurveTo(400,211+i*7,571,171+i*9,760,75+i*14)
 c.strokeStyle=grad(0,0,720,0,'#ffc45600',i===1?'#ffdb85cc':'#ffca6429','#ffbf5230');c.lineWidth=i===1?2:1;c.stroke()
 }
 for(let j=0;j<29;j++){let x=200+j*19,y=203-118*(x/735)**3;glow(x,y,9,'#ffc76f77');glow(x,y,2.7,'#fff4c9')}
 c.restore()}
 for(let i=0;i<400;i++){let x=rand()*1440,y=rand()*720;if(Math.abs(x-720)<200&&y<200)continue;let r=rand();c.globalAlpha=.2+rand()*.7;if(r>.95)sparkle(x,y,2+rand()*3,'#ffdb93');else{c.fillStyle='#ffdc98';c.fillRect(x,y,1+r,1+r)}}
 c.globalAlpha=1
 c.fillStyle='#111823';c.fillRect(500,110,440,78)
 for(let x=504;x<940;x+=7){
   c.fillStyle=x%2?'#1a2331':'#0c111a';c.fillRect(x,112,3,75)
 }
 c.drawImage(screenArtwork(),592,125,256,64)
 for(const x of [530,878]){
   c.fillStyle='#090f16';c.fillRect(x,133,32,41)
   c.fillStyle='#1e2934';c.beginPath();c.arc(x+16,159,9,0,2*Math.PI);c.fill()
 }
 for(let i=0;i<14;i++){
   c.strokeStyle=['#b9d1df','#8ab170','#d6af58','#b16180'][i%4];c.lineWidth=3
   c.beginPath();c.arc(516+i*31.4,116,i%2?6:8,0,2*Math.PI);c.stroke()
 }
 animateDecorations=decorate(c)
 c.restore()
}
function stageFloor(){
 c.save();c.scale(W/1440,H/820)
 // Illuminated lip of the stage, above row A.
 const rim=Array.from({length:65},(_,i)=>[520+i*6.25,198+15*Math.sin(i*Math.PI/64)])
 path([...rim,...rim.slice().reverse().map(([x,y])=>[x,y+19])],grad(0,201,0,233,'#353c46','#171d26','#10141c'),'#626a72',1.3)
 path([[555,183],[885,183],...rim.slice().reverse()],grad(0,183,0,214,'#343945','#282d37'),'#737b86',1.5)
 for(let i=2;i<64;i+=3){const [x,y]=rim[i];glow(x,y+8,8,'#ffbd4dbc');glow(x,y+8,3,'#fffacf')}
 if(!renderIn3D())text('S T A G E',720,198,14,'#ffe6ab')
 c.restore()
}
const palette=[
 ...Array.from({length:3},()=>['#79a3bd','#3c6788','#224964','#16304a','#0d2133']),
 ['#fffbd2','#ffde71','#e99b25','#a1500a','#602804'],
 ['#76788a','#44485c','#282d40','#171a2a','#0b0e18']]
const camera=new PerspectiveCamera(32,1440/820,1,5000)
const D=410/Math.tan(16*Math.PI/180)
const homeTarget=new Vector3(),home=new Vector3()
const lobbyEye=new Vector3(),lobbyAim=new Vector3(),sweepAim=new Vector3()
const hallOrbitTarget=new Vector3()
const pitch=34
let lobbyStartedAt,overviewDistance,rearWall,homeFov
let hallCamera=false
const up=new Vector3(0,1,0)
const projectionPoint=new Vector3()
function project(v){v.project(camera);return [720+720*v.x,410-410*v.y]}
const innerSeatX=()=>(Math.max(...rows[1])-1)*pitch/2+99
function fitCameraToLayout(){
 const rowCount=Math.max(...rows.map(group=>group.length))
 const extraRows=Math.max(0,rowCount-7)
 rearWall=rearWallForRows(rowCount)
 const outerX=innerSeatX()+(Math.max(...rows[0],...rows[2])-1)*pitch
 // Each extra row adds depth behind the stage, so pull back to keep both in view.
 overviewDistance=Math.max(D+extraRows*70,(outerX+20)*2.65)
 if(hallCamera){
   homeFov=51+Math.max(0,outerX-405)*.06
   homeTarget.set(0,-19,-203)
   home.set(0,48,150+extraRows*22)
   hallOrbitTarget.set(0,-52,extraRows*24)
 }else{
   homeFov=32
   homeTarget.set(0,-92,extraRows*32.5)
   home.set(0,homeTarget.y+overviewDistance*.67,homeTarget.z-overviewDistance*Math.sqrt(1-.67**2))
 }
 resetCamera()
 lobbyEye.copy(home)
 lobbyAim.copy(homeTarget)
}
function updateSeatAnchors(){
 for(const seat of seats){
   seat.center=seat.point(0,26,0)
   seat.startPoint=seat.point(0,25,5)
 }
 order=[...seats].sort((a,b)=>a.center[1]-b.center[1])
}
function positionSeats(){
 fitCameraToLayout()
 const innerX=innerSeatX()
 const next=[]
 sectionsGeometry=rows.map((group,s)=>{
   const aisles=group.map((n,r)=>{
     const chairs=[]
     for(let j=0;j<n;j++){
       // Side sections keep straight aisles. Each center row stays centered.
       const x=s===0?innerX+(n-1-j)*pitch:s===1?((n-1)/2-j)*pitch:-innerX-j*pitch
       const y=-125,z=(r-3)*65
       const point=(u,v,w)=>project(projectionPoint.set(x+u,y+v,z+w))
       const seat={s,r,j,n,id:next.length,label:`${names[s]} · Row ${r+1} · Seat ${j+1}`,
         pos:new Vector3(x,y,z),yaw:0,point,aisle:point}
       next.push(seat)
       chairs.push(seat)
     }
     return chairs
   })
   const {front,back,left,right}=sectionBounds(aisles.flat())
   const corners=[[left,front],[right,front],[right,back],[left,back]]
   return {aisles,corners}
 })
 seats=next
 updateSeatAnchors()
 history=loadWinners(rows,seats.length)
}
positionSeats()
function facing(a){
 return (camera.position.x-a.pos.x)*Math.sin(a.yaw)+(camera.position.z-a.pos.z)*Math.cos(a.yaw)
}
function chair(a,p,scale=1,center=a.center,k=1){
 const f=a.point,[light,mid,base,dark,black]=palette[p], [x,y]=center
 c.save();c.translate(x,y);c.scale(scale,scale);c.translate(-x,-y)
 glow(x,y+26*k,34*k,'#000000ec',.47)
 const brass=grad(x-17*k,y,x+17*k,y,'#452914','#fff1ba','#98562f','#ffdf84','#5a3919')
 const [sx,sy]=f(0,2,0)
 glow(sx,sy,26*k,'#000c',.3)
 for(const side of [-1,1]){
 const u=side*12
 path([f(u-1.6,15,7),f(u+1.6,15,7),f(u+1.9,-2,10),f(u-1.9,-2,10)],brass,'#16110b',.5*k)
 path([f(u-2.7,0,5),f(u+2.7,0,5),f(u+2.7,-1,10),f(u-2.7,-1,10)],'#171619',brass,.25*k)
 }
 const z=facing(a)<8?5:12
 const front=z===5
 function seatBase(){
 // The raised front edge and feet show the depth of the seat when facing it.
 for(const side of [-1,1]){
 const u=side*13
 path([f(u-1,12,-16),f(u+1,12,-16),f(u+1,0,-17),f(u-1,0,-17)],brass,'#321707',.24*k)
 path([f(u-2,0,-17),f(u+2,0,-17)],null,'#301904',k)
 }
 const [cx,cy]=f(0,15,-20)
 path([f(-15,15,-20),f(15,15,-20),f(15,9,-20),f(-15,9,-20)],grad(cx,cy,cx,cy+6*k,mid,base,dark),dark,k*.4)
 path([f(-15,15,-20),f(15,15,-20),f(15,15,6),f(-15,15,6)],grad(cx,cy,cx,cy-12*k,mid,base,dark),light,.4*k)
 path([f(-14,14,-20),f(14,14,-20)],null,light,.35*k)

 }
 if(!front)seatBase()
 const left=f(-15,23,5),right=f(15,23,5)
 path([left,f(-13,37,6),f(0,39,6),f(13,37,6),right,f(14,10,12),f(-14,10,12)],dark)

 panelFace(f,upholstery(palette[p]),z)
 if(front)seatBase()
 const [tx,ty]=f(0,25,z),[bx,by]=f(10,25,z)
 c.save();c.translate(tx,ty)
 if(p===3&&(mode==='spin'||Math.abs(bx-tx)<7*k)){
 // Keep the active number upright when the camera sees a seat edge-on.
 c.beginPath();roundedRect(c,-10*k,-8*k,20*k,16*k,5*k)
 c.fillStyle='#231810';c.fill();c.strokeStyle='#ffdb81';c.lineWidth=k;c.stroke()
 }else c.rotate(Math.atan2((front?-1:1)*(by-ty),Math.abs(bx-tx)))
 c.shadowColor='#000';c.shadowBlur=1
 const size=(a.j>=9?10:11.6)*k
 text(a.j+1,0,k*.66,size,p===3?'#532a06':'#120d09',800,'Arial')
 text(a.j+1,0,0,size,p===3?'#ffe6a0':'#fff9e4',800,'Arial')
 c.restore();c.restore()
}
function panelFace(f,tile,z){
 const [tx,ty]=f(0,42,z),[bx,by]=f(0,6,z)
 const [lx,ly]=f(-16,25,z),[rx,ry]=f(16,25,z)
 const [x,y]=f(0,25,z)
 c.save()
 const sign=(rx-lx)*(by-ty)-(ry-ly)*(bx-tx)<0?-1:1
 c.transform(sign*(rx-lx)/32,sign*(ry-ly)/32,(bx-tx)/36,(by-ty)/36,x,y)
 c.imageSmoothingQuality="medium";c.drawImage(tile,-16,-15,32,36)
 c.restore()
}
function layout(){
 
 let sx=Math.min(W/1390,H/780),sy=Math.min(H/820,sx*1.21)

 c.translate(W/2,H*.54);c.scale(sx,sy);c.translate(-720,-455)
}
function sectionBounds(group){
 return {left:Math.min(...group.map(a=>a.pos.x))-19,right:Math.max(...group.map(a=>a.pos.x))+19,
   front:group[0].pos.z-25,back:group.at(-1).pos.z+25}
}
function paint(){
 if(renderIn3D()){
   if(mcMode?.enabled)mcMode.repaint()
   else auditorium.render(camera,history,null,-1)
   refreshStill?.()
   return
 }
 c=ctx;c.clearRect(0,0,W,H);stageFloor();c.save();layout()
 for(const [i,{aisles,corners}] of sectionsGeometry.entries()){
 const col=colors[i]
 const points=corners.map(([x,z])=>project(projectionPoint.set(x,-124,z)))
 let x=[217,720,1223][i]
 glow(x,485,i===1?490:300,col+'28',.83)
 path(points.map(([a,b])=>[a,b+9]),'#090c1d',col+'55',2)
 path(points,grad(0,220,0,680,'#131732','#080b20'),col+'99',1.6)
 for(const row of aisles)path(row.map(a=>a.aisle(0,0,28)),null,col+'55',1.6)
 }
 const winners=new Set(history)
 for(const a of order)chair(a,winners.has(a.id)?4:a.s)
 c.restore()
 for(let i=0;i<3;i++){
 let x=W/2+(i-1)*Math.min(W/1390,H/780)*479,y=H*.818,col=colors[i]
 let size=Math.min(W/88,H/49)
 c.save();c.translate(x,y);c.scale(size/16,size/16)
 for(let sign of [-1,1]){
 path([[sign*78,0],[sign*116,0]],null,grad(sign*78,0,sign*116,0,col+'99',col+'00'),1)
 sparkle(sign*71,0,3,col)
 }
 text(names[i].toUpperCase().split('').join(' '),0,0,14,col,650)
 c.restore()
 }
 refreshStill?.()
}
const auditorium=createAuditorium($('#auditorium'),seats,rearWall,()=>{
 hallCamera=auditorium.available
 scene.hidden=backdrop.hidden=hallCamera
 if(!hallCamera)resizeFallback()
 if(!hallCamera&&mcMode?.enabled){
   mcMode.setEnabled(false)
   auditorium.showMc(false)
 }
 fitCameraToLayout()
 updateSeatAnchors()
 updateControls()
 if(mode==='idle')paint()
 if(mode==='win')redrawWinner?.()
},{lightGraphics,touch:touch.matches})
hallCamera=!!auditorium?.available
const renderIn3D=()=>hallCamera
scene.hidden=backdrop.hidden=hallCamera
fitCameraToLayout()
updateSeatAnchors()
const gameArea=$('main')
const gameShell=gameArea.closest('.game-shell')
function resizeCanvas(canvas,ratio){
 canvas.width=Math.max(1,Math.round(W*ratio))
 canvas.height=Math.max(1,Math.round(H*ratio))
 canvas.getContext('2d').setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
}
function resizeFallback(){
 const ratio=lightGraphics?Math.min(1,Math.sqrt(650000/(W*H))):Math.min(devicePixelRatio*1.5,2.5)
 resizeCanvas(backdrop,ratio)
 resizeCanvas(scene,ratio)
 c=backdrop.getContext('2d');stage()
}
function size(){
 const bounds=gameArea.getBoundingClientRect()
 W=bounds.width;H=bounds.height
 if(!W||!H)return
 // Keep the spotlight and confetti buffer within the device's pixel budget.
 const fxRatio=lightGraphics?Math.min(1,Math.sqrt(650000/(W*H))):Math.min(devicePixelRatio,Math.sqrt(2600000/(W*H)))
 resizeCanvas(fx,fxRatio)
 auditorium?.resize(W,H)
 mcMode?.resize(W,H)
 $('#snow').width=W;$('#snow').height=H
 if(!renderIn3D())resizeFallback()
 paint()
}
new ResizeObserver(()=>{
 const {width,height}=gameArea.getBoundingClientRect()
 if(width===W&&height===H)return
 size()
 if(mode==='win')redrawWinner?.()
}).observe(gameArea)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const pool=i=>seats.filter(a=>(i===3||a.s===i)&&!history.includes(a.id))
const drawControls=[...document.querySelectorAll('[data-draw]')]
const lobbyControl=$('#lobby-control')
const soundControl=$('#sound-control')
const fullscreenControl=$('#fullscreen-control')
const historyControl=$('#history-control')
const resetControl=$('#reset-control')
const layoutControl=$('#seat-layout-control')
const mcControl=$('#mc-control')
const mcContinue=$('#mc-touch-continue')
const mcExit=$('#mc-touch-exit')
const mcWinnerLabel=$('#mc-winner')
function updateControls(){
 const idle=mode==='idle'
 drawControls.forEach((button,i)=>{button.disabled=!idle||dialog.open||layoutDialog.open||!pool(i).length})
 lobbyControl.disabled=mode!=='win'
 historyControl.disabled=!idle||layoutDialog.open
 historyControl.setAttribute('aria-expanded',String(dialog.open))
 historyControl.querySelector('span').textContent=dialog.open?'Close history':'History'
 resetControl.disabled=!idle||layoutDialog.open||!history.length
 layoutControl.disabled=!idle||dialog.open
 mcControl.disabled=!hallCamera||!idle||dialog.open||layoutDialog.open
 mcControl.title=hallCamera?'Walk around the venue and run the draw from the stage':'MC Mode requires WebGL'
 mcControl.setAttribute('aria-pressed',String(mcMode.enabled))
 gameShell.classList.toggle('mc-active',mcMode.enabled)
 mcContinue.hidden=!mcWinner
 mcWinnerLabel.hidden=!mcWinner
 if(mcWinner)mcWinnerLabel.textContent=$('#status').textContent
 mcExit.hidden=!idle
 mcMode.sync(idle||mode==='spin'||!!mcWinner,drawControls.map(button=>button.disabled),idle)
 resetControl.querySelector('span').textContent=resetPending?'Confirm reset':'Reset'
 soundControl.setAttribute('aria-pressed',String(sound))
 soundControl.querySelector('span').textContent=sound?'Sound on':'Sound off'
 const fullscreen=!!document.fullscreenElement
 fullscreenControl.disabled=!document.fullscreenEnabled
 fullscreenControl.setAttribute('aria-pressed',String(fullscreen))
 fullscreenControl.querySelector('span').textContent=fullscreen?'Exit fullscreen':'Fullscreen'
 publishPhoneState?.()
}
function refresh(){
 $('#status').textContent=mode==='spin'?'Drawing from '+(active===3?'all sections':names[active].toLowerCase()+' section')+'…':mode==='win'?'Winner selected':(seats.length-history.length)+' seats remaining'
 updateControls()
}
function pick(n){
 const buf=new Uint32Array(1),limit=2**32-2**32%n
 do{crypto.getRandomValues(buf)}while(buf[0]>=limit)
 return buf[0]%n
}
const duration=20000,zoomLength=4400,lockTime=duration-zoomLength
function flightFrameDue(now){
 if(lightGraphics&&now-lastFlightFrame<30)return false
 lastFlightFrame=now
 return true
}
function draw(i){
 if(mode!=='idle'||dialog.open||layoutDialog.open)return
 const list=pool(i);if(!list.length)return
 active=i;mode='spin';refresh()
 const win=list[pick(list.length)]
 score(sound,duration/1000,lockTime/1000)
 const start=performance.now()
 stamp=start+duration-zoomLength
 lastFlightFrame=-Infinity
 $('main').classList.add('drawing','suspense')
 if(mcMode.enabled){
   mcDraw(list,win,start)
   return
 }
 let highlighted, nextHighlight=0, revealOrigin
 const center=list.reduce((sum,seat)=>sum.add(seat.pos),new Vector3()).divideScalar(list.length)
 const focus=list.reduce((best,seat)=>seat.pos.distanceToSquared(center)<best.distanceToSquared(center)?seat.pos:best,list[0].pos)
 function tick(now){
 const elapsed=Math.max(0,now-start)
 if(now>=stamp){
 mode='zoom'
 $('main').classList.remove('suspense')
 reveal(now,win,revealOrigin)
 return
 }
 if((!reduced.matches||elapsed>=nextHighlight)&&flightFrameDue(now)){
 const target=orbit(elapsed,focus)
 revealOrigin={
   eye:camera.position.clone(),
   target,
   fov:camera.fov,
   anchor:win.point(0,25,facing(win)<8?5:12)
 }
 const due=elapsed>=nextHighlight
 if(due||!seatInView(highlighted)){
   const visible=list.filter(seatInView)
   if(due||visible.length){
     const inFrame=visible.length?visible:list
     const candidates=inFrame.filter(seat=>seat!==highlighted)
     const pool=candidates.length?candidates:inFrame
     highlighted=pool[pick(pool.length)]
     nextHighlight=elapsed+(reduced.matches?1000:elapsed<8000?250:elapsed<14000?160:300)
   }
 }
 fly(elapsed,highlighted)
 }
 frame=requestAnimationFrame(tick)
 }
 frame=requestAnimationFrame(tick)
}

function mcDraw(list,winner,start){
 let nextHighlight=0
 function tick(now){
   const elapsed=now-start
   if(elapsed>=duration){
     mcDrawSeat=null
     mcWinner={seat:winner,at:now/1000}
     declareWinner(winner)
     mcMode.requestRender()
     return
   }
   if(elapsed>=nextHighlight){
     const alternatives=list.filter(seat=>seat!==mcDrawSeat)
     mcDrawSeat=elapsed>=lockTime?winner:alternatives.length?alternatives[pick(alternatives.length)]:winner
     nextHighlight=elapsed+(reduced.matches?850:225)
     mcMode.requestRender()
   }
   frame=requestAnimationFrame(tick)
 }
 frame=requestAnimationFrame(tick)
}

function seatInView(seat){
 if(!seat)return false
 const [x,y]=seat.point(0,26,0)
 return Math.abs(x-720)<540&&y>155&&y<625
}
function orbit(elapsed,focus){
 const progress=reduced.matches?0:Math.min(1,elapsed/lockTime)
 const ramp=.12
 const travel=progress<ramp?progress**2/(2*ramp):
 progress>1-ramp?1-ramp-(1-progress)**2/(2*ramp):progress-ramp/2
 const yaw=(hallCamera?0:Math.PI)+2*Math.PI*travel/(1-ramp)
 const edge=Math.min(1,progress/ramp)
 const amount=edge*edge*(3-2*edge)
 if(hallCamera)return orbitInsideHall(yaw,amount,elapsed,focus)
 const target=homeTarget.clone().lerp(focus,amount)
 const pitch=Math.asin(.67)+amount*(.09-.145*Math.cos(2*yaw))
 // Pull back slightly so more foreground seats stay in frame during the orbit.
 const distance=overviewDistance-amount*(active===3?145:active===1?285:355)
 camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(distance).add(target)
 if(!reduced.matches){
 const blend=1-Math.min(1,elapsed/1150)
 camera.position.lerp(lobbyEye,blend*blend)
 target.lerp(lobbyAim,blend*blend)
 }
 camera.lookAt(target)
 camera.updateMatrixWorld()
 return target
}
function orbitInsideHall(yaw,amount,elapsed,focus){
 const target=hallOrbitTarget.clone().lerp(focus,amount*.38)
 target.y=-59+7*Math.cos(yaw)
 const xDirection=Math.sin(yaw),zDirection=Math.cos(yaw)
 // Keep the orbit in front of the hanging stage fixtures and inside the side walls.
 const side=room.halfWidth-47
 const nearStage=stageRigFront+38
 const nearRear=rearWall-49
 const radius=(nearRear-nearStage)/2
 const centerZ=(nearRear+nearStage)/2
 const x=target.x/side,z=(target.z-centerZ)/radius
 const dx=xDirection/side,dz=zDirection/radius
 const a=dx*dx+dz*dz,b=x*dx+z*dz
 const distance=(-b+Math.sqrt(b*b-a*(x*x+z*z-1)))/a
 camera.position.set(target.x+distance*xDirection,56+13*Math.sin(yaw)**2,target.z+distance*zDirection)
 const blend=reduced.matches?1:Math.max(0,1-elapsed/1150)**2
 camera.position.lerp(lobbyEye,blend)
 target.lerp(lobbyAim,blend)
 const orbitFov=Math.max(64,homeFov)+amount*6
 setCameraFov(orbitFov+(homeFov-orbitFov)*blend)
 camera.lookAt(target)
 camera.updateMatrixWorld()
 return target
}
// Cache the upholstery and numerals once. Project each panel onto the
// chair's local axes so perspective still changes throughout the flight.
const panels=new Map()
function panel(p,number){
 const key=100*p+number
 if(panels.has(key))return panels.get(key)
 const tile=upholstery(palette[p],number)
 panels.set(key,tile)
 return tile
}
function fly(ms,lit,zoom=0,returnProgress=0,originAnchor=lit.startPoint){
 const t=reduced.matches?0:ms/1000
 const pulse=reduced.matches?0:Math.exp(-9*(t%.4))
 c=overlay;c.clearRect(0,0,W,H)
 if(!renderIn3D()){c.fillStyle=grad(0,0,0,H,'#05201b00','#10483c35','#02141355');c.fillRect(0,0,W,H)}
 if(!reduced.matches)wash(c,W,H,t,lightGraphics)
 c.save();layout()
 // Compose the seat along a continuous screen path while perspective changes.
 let dx=0,dy=0
 if(zoom>0){
 const [x,y]=lit.point(0,25,facing(lit)<8?5:12)
 const [sx,sy]=originAnchor
 const pan=1-(1-zoom)**2
 dx=sx+(720-sx)*pan-x;dy=sy+((renderIn3D()?362:335)-sy)*pan-y
 c.translate(dx,dy)
 }
 c.globalAlpha=Math.max(0,1-zoom*1.8)
 if(zoom<.55){
 for(let j=0;j<(lightGraphics?38:100);j++){
 const [x,y]=project(projectionPoint.set(j*137%2000-1000,420-(j*79+t*32)%670,j*97%980-620))
 glow(x,y,3+j%5,'#ffda8766')
 if(j%4===0)sparkle(x,y,3,'#fff3c5')
 }
 for(const [s,{aisles,corners}] of sectionsGeometry.entries()){
 const color=colors[s]
 if(!renderIn3D())path(corners.map(([x,z])=>project(projectionPoint.set(x,-124,z))),'#071c24',color+'77',2)
 for(const [r,row] of aisles.entries()){
 const start=row[0].aisle(-20,0,26),end=row.at(-1).aisle(20,0,26)
 path([start,end],null,color+'66',2)
 if((s===active||active===3)&&!reduced.matches){
 const chase=(t*1.25+r*.135)%1
 const position=u=>[start[0]+(end[0]-start[0])*u,start[1]+(end[1]-start[1])*u]
 const a=position(Math.max(0,chase-.32)),b=position(chase)
 path([a,b],null,grad(...a,...b,color+'00',color,'#fffac9'),2.2)
 glow(...b,12+8*pulse,color+'bd')
 }
 }
 }
 }
 c.globalAlpha=1
 if(renderIn3D())auditorium.render(camera,history,lit,active,dx,dy,t,zoom>.65,(mode==='win'||mode==='returning'),reduced.matches,returnProgress)
 else {
 const ordered=seats.map(a=>({a,depth:-projectionPoint.copy(a.pos).applyMatrix4(camera.matrixWorldInverse).z})).sort((a,b)=>b.depth-a.depth)
 const winners=new Set(history)
 for(const {a,depth} of ordered){
 if(a===lit||depth<75)continue
 const [x,y]=a.point(0,26,0)
 if(Math.abs(x-720)>Math.max(800,W/H*410)+600||y< -450||y>1300)continue
 const p=winners.has(a.id)?4:a.s
 c.globalAlpha=active===3||a.s===active?.92:.32
 const [light,mid,base,dark,black]=palette[p],f=a.point
 // Lower detail during flight keeps the moving rows inexpensive to draw.
 path([f(-17,6,-18),f(17,6,-18),f(17,2,12),f(-17,2,12)],black)
 path([f(-14,38,5),f(0,40,5),f(14,38,5),f(15,14,11),f(-15,14,11)],dark,base,.8)
 const front=facing(a)<8
 const cushion=()=>path([f(-15,15,-20),f(15,15,-20),f(15,15,6),f(-15,15,6)],base,mid)
 if(!front)cushion()
 for(const side of [-1,1]){
 const u=side*15
 path([f(u,38,5),f(u,38,12),f(u,9,12),f(u,9,5)],dark)
 path([f(u-3,13,-17),f(u-3,0,-19)],null,'#24282c',1.8*D/depth)
 }
 if(!lightGraphics)panelFace(f,panel(p,a.j+1),front?5:12)
 if(front)cushion()
 }
 c.globalAlpha=1
 c.fillStyle='rgba(3,16,18,'+(.267+.5*zoom)+')';c.fillRect(-4000,-4000,8000,8000)
 }
 c.globalAlpha=1-returnProgress
 spotlight(lit,zoom,t)
 c.restore()
 resetCamera()
}
// The beam tips, halo and scaling pivot all use the projected seat number.
function spotlight(seat,zoom,flightTime){
 const anchor=seat.point(0,25,facing(seat)<8?5:12)
 const [x,y]=anchor
 const focalLength=410/Math.tan(camera.fov*Math.PI/360)
 const k=focalLength/-projectionPoint.copy(seat.pos).applyMatrix4(camera.matrixWorldInverse).z
 const elapsed=Math.max(0,flightTime-lockTime/1000)
 const scale=1+(.35+(reduced.matches?0:.12*Math.exp(-10*(flightTime%.4))))*(1-zoom)
 const radius=k*scale
 // Freeze both overhead lights at the end of the sweep. Only the camera moves.
 const lightTime=Math.min(flightTime,lockTime/1000)
 for(const sign of [-1,1]){
 const origin=720+sign*355+180*Math.sin(.67*lightTime)
 const top=-250
 const width=10
 const color=renderIn3D()?grad(origin,top,x,y,'#ffe3a306','#ffcf7643','#ffeb9a13'):grad(origin,top,x,y,'#ffe3a305','#ffcf763b','#ffeb9a85')
 path([[origin-width,top],[origin+width,top],[x+26*radius,y],[x-26*radius,y]],color)
 }
 if(zoom>0&&!reduced.matches){
 c.save();c.translate(x,y);c.rotate(elapsed*.36)
 c.globalCompositeOperation='lighter';c.globalAlpha=zoom*(renderIn3D()?.39:.73)
 const rays=c.createRadialGradient(0,0,14*radius,0,0,98*radius)
 if(renderIn3D()){
 rays.addColorStop(0,'#ffd48100');rays.addColorStop(.21,'#ffd48100')
 rays.addColorStop(.41,'#ffd4818c')
 }else rays.addColorStop(0,'#ffd4818c')
 rays.addColorStop(1,'#ffa12400')
 for(let i=0;i<22;i++){
 c.rotate(Math.PI/11)
 path([[0,0],[-6*radius,-99*radius],[6*radius,-99*radius]],rays)
 }
 c.restore()
 }
 glow(x,y,(58+6*Math.sin(elapsed*5))*radius,renderIn3D()?'#ffc35828':'#ffc358bf')
 // Expanding gold rings mark the moment the spotlights find their target.
 if(elapsed>0&&elapsed<1.6){
 for(const delay of [0,.28]){
 const u=(elapsed-delay)/1.25
 if(u<0||u>1)continue
 c.save();c.globalAlpha=(1-u)**2;c.lineWidth=2.8*radius
 c.strokeStyle='#fff1b3';c.beginPath();c.arc(x,y,radius*(23+68*u),0,Math.PI*2);c.stroke();c.restore()
 }
 }
 if(zoom>.5&&!reduced.matches){
 c.save()
 c.globalAlpha=(zoom-.5)*2
 for(let i=0;i<54;i++){
 const phase=(i*.618+elapsed*(.1+.02*(i%5)))%1
 const px=x+(i%2?1:-1)*(26+i*13%60+6*Math.sin(i+elapsed))*radius
 const py=y+(38-78*phase)*radius
 const size=Math.sin(phase*Math.PI)*(1+.45*Math.sin(elapsed*3+i))*radius
 glow(px,py,2.2*size,'#ffd26772')
 sparkle(px,py,.58*size,'#fff3cb')
 }
 c.restore()
 }
 if(!renderIn3D())chair(seat,3,scale,anchor,k)
 else if(mode==='spin'){
 c.beginPath();roundedRect(c,x-10*k,y-8*k,20*k,16*k,4*k)
 c.fillStyle='#271a12';c.fill();c.strokeStyle='#ffe19a';c.lineWidth=k*.7;c.stroke()
 text(seat.j+1,x,y,12*k,'#ffe6a0')
 }
 if(zoom>.8&&!reduced.matches){
 c.save()
 c.translate(x,y);c.scale(scale,scale);c.translate(-x,-y)
 for(const [i,point] of [[0,[-12,37,5]],[1,[14,19,-20]],[2,[10,38,5]],[3,[-14,15,-20]]]){
 const pulse=Math.max(0,Math.cos(elapsed*2.3-i*Math.PI/2))**8
 if(pulse<.01)continue
 const [gx,gy]=seat.point(...point)
 c.globalAlpha=pulse*(zoom-.8)*5
 glow(gx,gy,k*6,'#fff5a5d9')
 sparkle(gx,gy,k*3,'#fff9e0')
 }
 c.restore()
 }
 for(let j=0;j<9;j++){
 const angle=j*2.4+flightTime*2
 const r=radius*(32+zoom*(5+6*Math.sin(3*angle)))
 sparkle(x+Math.cos(angle)*r,y+Math.sin(angle)*r,(2+j%3)*k*(1-.54*zoom),'#fff4bc')
 }
}
function resetCamera(){
 setCameraFov(homeFov)
 camera.position.copy(home)
 camera.lookAt(homeTarget)
 camera.updateMatrixWorld()
}
function setCameraFov(fov){
 if(camera.fov===fov)return
 camera.fov=fov
 camera.updateProjectionMatrix()
}
function positionLobbyCamera(time){
 const sway=Math.sin(time*.37)
 camera.position.set(home.x+68*sway,home.y+5*Math.sin(time*.74),home.z+14*sway*sway)
 sweepAim.copy(homeTarget)
 sweepAim.x=22*sway
 camera.lookAt(sweepAim)
 camera.updateMatrixWorld()
}
function moveCamera(a,t,drift,origin){
 // Orbit the winning seat itself. Finish on its local -Z axis, facing the cushion.
 const aim=a.pos.clone().add(new Vector3(0,25,5).applyAxisAngle(up,a.yaw))
 const initial=(origin?.eye??home).clone().sub(aim)
 const startYaw=Math.atan2(initial.x,initial.z)
 const arc=a.yaw+Math.PI-startYaw
 const turn=Math.atan2(Math.sin(arc),Math.cos(arc))
 const u=Math.min(1,t/.94)
 const angle=startYaw+turn*u*u*(3-2*u)+(origin?0:.54*Math.sin(Math.PI*u))+.145*Math.sin(drift*.81)*(1-Math.exp(-drift*2))
 const pitch=Math.asin(initial.y/initial.length())*(1-t)+(renderIn3D()?.76:.39)*t+(origin?0:.19*Math.sin(Math.PI*t))+.016*(1-Math.cos(drift*1.43))
 const distance=initial.length()*Math.pow(247/initial.length(),t)
 const offset=new Vector3(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(distance)
 camera.position.copy(aim).add(offset)
 if(hallCamera){
   const side=room.halfWidth-21
   camera.position.clamp(new Vector3(-side,room.floor+28,stageRigFront+18),new Vector3(side,room.ceiling-16,rearWall-23))
   setCameraFov((origin?.fov??homeFov)*(1-t)+32*t)
 }
 camera.lookAt((origin?.target??homeTarget).clone().lerp(aim,1-(1-t)**3))
 camera.updateMatrixWorld()
}
function closeup(a,t,elapsed=zoomLength,returnProgress=0,origin){
 moveCamera(a,t,Math.max(0,elapsed-zoomLength)/1000,origin)
 fly(lockTime+elapsed,a,t,returnProgress,origin?.anchor)
}
function drawWinnerCaption(a,enter){
 c.save();c.translate(W/2,H*.5);const unit=Math.min(H/820,W/720);c.scale(unit,unit)
 c.save();c.translate(0,-24*(1-enter));c.globalAlpha=enter
 glow(0,-295,390,'#001716',.32)
 for(const sign of [-1,1])path([[sign*200,-295],[sign*346,-295]],null,grad(sign*200,0,sign*346,0,'#ffda86','#ffda8600'),2)
 text('✦  WINNER  ✦',0,-295,52,grad(0,-325,0,-265,'#fffdea','#ffeeac','#e79d3e'),700,'Georgia')
 c.restore()
 c.globalAlpha=enter;c.translate(0,24*(1-enter))
 c.fillStyle=grad(0,90,0,410,'#00121000','#001210fa','#001210');c.fillRect(-W/unit,90,2*W/unit,320)
 text(names[a.s].toUpperCase()+' SECTION',0,166,23,colors[a.s])
 text('Row '+(a.r+1)+'  ·  Seat '+(a.j+1),0,222,57,'#ffe4a3',700,'Georgia')
 c.restore()}
function declareWinner(a){
 history.push(a.id);store()
 gameArea.classList.remove('drawing','suspense');gameArea.classList.add('reveal')
 mode='win';$('#status').textContent='Winner · '+a.label;updateControls()
 fanfare()
}
function reveal(now,a,origin){
 const raw=Math.min(1,(now-stamp)/zoomLength)
 // Start moving on the very first frame, then ease into the final composition.
 const m=reduced.matches?1:raw+raw*(1-raw)*(1.36*raw-.36)
 if(raw<1&&flightFrameDue(now))closeup(a,m,raw*zoomLength,0,origin)
 if(raw<1){frame=requestAnimationFrame(v=>reveal(v,a,origin));return}
 declareWinner(a)
 const start=now
 let last=-Infinity
 function celebrate(v){
 const t=(v-start)/1000
 if(!reduced.matches)frame=requestAnimationFrame(celebrate)
 // After the confetti, keep a slower, continuous orbit around the front.
 if((lightGraphics||t>4)&&v-last<32)return
 last=v
 closeup(a,1,zoomLength+(reduced.matches?0:v-start))
 if(!reduced.matches&&t<3.7)fountains(c,W,H,t,lightGraphics)
 drawWinnerCaption(a,reduced.matches?1:1-(1-Math.min(1,t/.42))**3)
 if(!reduced.matches&&t<1.1){
 for(let j=0;j<48;j++){
 const angle=j*2.4,r=(.125+.33*(1-(1-t/1.1)**3))*(1+.12*Math.sin(j*13))
 c.globalAlpha=1-t/1.1
 sparkle(W/2+H*r*Math.cos(angle),H*(.42+r*Math.sin(angle)),2+j%4,'#ffda87')
 }
 c.globalAlpha=1
 }
 if(!reduced.matches&&t<4)for(let k=0;k<(lightGraphics?62:160);k++){
 let u=t*(.76+(k%9)*.05),x=W/2+Math.sin(k*37)*W*.55*u,y=H*(.45-(.38+k%11*.07)*u+.34*u*u)
 if(Math.abs(x-W/2)<H*.15)continue
 c.save();c.translate(x,y);c.rotate(k+u*5);c.fillStyle=colors[k%4];c.fillRect(0,0,6*Math.cos(u*7+k),11);c.restore()
 }
 }
 celebrate(now)
 beginWinnerExit=()=>{
 const elapsed=zoomLength+Math.max(0,last-start)
 const initialOpacity=1-(1-Math.min(1,(elapsed-zoomLength)/420))**3
 const started=performance.now()
 const transition=now=>{
 if(mode!=='returning')return
 const p=Math.min(1,(now-started)/1650)
 if(p===1||reduced.matches){finishReturn();return}
 frame=requestAnimationFrame(transition)
 if(!flightFrameDue(now))return
 const eased=p*p*(3-2*p)
 closeup(a,1-eased,elapsed,eased)
 const captionFade=Math.max(0,1-p*2.7)
 if(captionFade>0)drawWinnerCaption(a,captionFade*initialOpacity)
 }
 frame=requestAnimationFrame(transition)
 }
 redrawWinner=()=>{
 cancelAnimationFrame(frame)
 last=-Infinity
 celebrate(performance.now())
 }
}
let redrawWinner,beginWinnerExit
reduced.addEventListener("change",()=>redrawWinner?.())
function finishReturn(){
 redrawWinner=null
 beginWinnerExit=null
 cancelAnimationFrame(frame)
 overlay.clearRect(0,0,W,H)
 lobbyStartedAt=undefined
 lobbyEye.copy(home)
 lobbyAim.copy(homeTarget)
 mode='idle'
 $('main').classList.remove('reveal','returning')
 paint()
 refresh()
}
function returnToLobby(){
 if(mode!=='win')return
 if(mcWinner){
   mcWinner=null
   finishReturn()
   return
 }
 cancelAnimationFrame(frame)
 redrawWinner=null
 if(reduced.matches){finishReturn();return}
 mode='returning'
 updateControls()
 $('main').classList.add('returning')
 beginWinnerExit()
}
function toggleSound(){
 sound=!sound
 enable(sound)
 updateControls()
}
async function toggleFullscreen(){
 delete fullscreenControl.dataset.remoteRequest
 if(!document.fullscreenEnabled)return
 try{
 if(document.fullscreenElement)await document.exitFullscreen()
 else await document.documentElement.requestFullscreen()
 }catch(error){
 console.warn('Fullscreen unavailable',error)
 }
}
let resetPending=false
const historyMessage=$('#history-message')
function showResetPrompt(show){
 resetPending=show
 historyMessage.hidden=!show
 historyMessage.textContent=show?'Clear all winners? Choose Confirm reset or press Enter. Press Esc to cancel.':''
 updateControls()
}
function toggleHistory(){
 if(dialog.open){
 dialog.close()
 return
 }
 if(mode!=='idle')return
 $('ol').innerHTML=history.length?history.map((id,i)=>'<li><b>#'+(i+1)+'</b>'+seats[id].label+'</li>').reverse().join(''):'<li>No winners yet.</li>'
 dialog.show()
 updateControls()
 $('ol').focus()
}
function requestReset(){
 if(mode!=='idle'||!history.length)return
 if(!dialog.open)toggleHistory()
 showResetPrompt(true)
}
function clearHistory(){
 history=[]
 store()
 showResetPrompt(false)
 dialog.close()
 refresh()
 paint()
}
dialog.addEventListener('close',()=>{
 showResetPrompt(false)
 historyControl.focus()
})
document.addEventListener('fullscreenchange',updateControls)
drawControls.forEach((button,i)=>button.addEventListener('click',()=>draw(i)))
lobbyControl.addEventListener('click',returnToLobby)
soundControl.addEventListener('click',toggleSound)
fullscreenControl.addEventListener('click',toggleFullscreen)
historyControl.addEventListener('click',toggleHistory)
resetControl.addEventListener('click',()=>resetPending?clearHistory():requestReset())
mcMode=createMcMode({
 viewport:gameArea,camera,setFov:setCameraFov,draw,reduced,touch,lightGraphics,
 mayWalk:()=>!dialog.open&&!layoutDialog.open&&!phoneDialog.open,
 render(time,player){
   auditorium?.poseMc(player)
   if(player){
     const selected=mcWinner?.seat??mcDrawSeat
     const eventTime=mcWinner?20+Math.max(0,time-mcWinner.at):time
     auditorium.render(camera,history,selected,selected?active:-1,0,0,eventTime,false,!!mcWinner,reduced.matches)
   }
 }
})
mcMode.setLayout(seats,rearWall)
function setMcMode(enabled){
 mcMode.setEnabled(enabled)
 auditorium.showMc(enabled)
 updateControls()
 if(enabled)refreshStill?.()
 else{
   lobbyStartedAt=undefined
   resetCamera()
   paint()
 }
}
mcControl.addEventListener('click',()=>setMcMode(!mcMode.enabled))
mcExit.addEventListener('click',()=>setMcMode(false))
mcContinue.addEventListener('click',returnToLobby)
setupSeatLayoutEditor({
 getLayout:()=>rows,
 isIdle:()=>mode==='idle'&&!dialog.open,
 onChange:updateControls,
 applyLayout(next){
   if(layoutSignature(next)===layoutSignature(rows))return
   rows=next
   positionSeats()
   auditorium?.replaceSeats(seats,rearWall)
   mcMode.setLayout(seats,rearWall)
   lobbyStartedAt=undefined
   paint()
   refresh()
 }
})
window.addEventListener('keydown',event=>{
 if(phoneDialog.open||layoutDialog.open)return
 if(dialog.open&&!event.ctrlKey&&!event.altKey&&!event.metaKey){
 if(event.key==='Escape'){
 event.preventDefault()
 if(resetPending)showResetPrompt(false)
 else dialog.close()
 return
 }
 if(resetPending&&event.key==='Enter'&&!event.repeat){
 event.preventDefault()
 clearHistory()
 return
 }
 }
 if(!event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||!/^[1-9]$/.test(event.key))return
 event.preventDefault()
 if(event.repeat)return
 switch(event.key){
 case '6': toggleSound();return
 case '7': toggleFullscreen();return
 case '8': toggleHistory();return
 case '9': requestReset();return
 default:
   if(dialog.open)return
   if(event.key==='5')returnToLobby()
   else draw(Number(event.key)-1)
 }
})
const remoteControls=[...drawControls,lobbyControl,soundControl,fullscreenControl,historyControl,resetControl]
function phoneState(){
 const controls=Object.fromEntries(remoteControls.map((button,index)=>[
 String(index+1),{label:button.querySelector('span')?.textContent||button.childNodes[0].textContent.trim(),
 enabled:!button.disabled&&!layoutDialog.open}
 ]))
 controls.cancel={label:'Cancel reset',enabled:resetPending}
 return {controls,status:mode==='returning'?'Returning to the lobby…':$('#status').textContent,
 historyOpen:dialog.open,winners:dialog.open?history.map(id=>seats[id].label).reverse():[]}
}
function runPhoneAction(action){
 if(layoutDialog.open)return 'Close Seat layout on the display first.'
 if(action==='cancel'){
 if(resetPending)showResetPrompt(false)
 return ''
 }
 const button=remoteControls[Number(action)-1]
 if(!button||button.disabled)return 'That control is unavailable right now.'
 if(action==='7'&&!document.fullscreenElement){
 fullscreenControl.dataset.remoteRequest=''
 return 'On the display computer, click the highlighted Fullscreen button or press Ctrl+7.'
 }
 if(action==='7'){
 document.exitFullscreen().catch(console.warn)
 return ''
 }
 button.click()
 return ''
}
const publishPhoneState=setupPhoneRemote({snapshot:phoneState,act:runPhoneAction,unlockSound})
size();refresh();refreshStill=snow($('#snow'),reduced,idleLighting,lightGraphics)
