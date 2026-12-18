import {score,enable,fanfare} from './sound.js'
import {decorate,snow} from './holiday.js'
import {Vector3,PerspectiveCamera} from 'three'
const $=s=>document.querySelector(s), scene=$('#scene'),fx=$('#fx'),ctx=scene.getContext('2d'),overlay=fx.getContext('2d'),dialog=$('dialog')
const names=['Left','Center','Right','All seats'],colors=['#51edb6','#ff7680','#8acfff','#ffda87']
const seats=[],rows=[[7,7,7,7,7],[12,13,14,15,16,16],[7,7,7,7,8]]
rows.forEach((group,s)=>group.forEach((n,r)=>{for(let j=0;j<n;j++) seats.push({s,r,j,n,id:seats.length,label:names[s]+' · Row '+'ABCDEF'[r]+' · Seat '+(j+1)})}))
const buttons=names.map((name,i)=>{
 const b=document.createElement('button')
 b.style.setProperty('--c',colors[i]);b.className=i===3?'gold':''
 b.innerHTML='<svg viewBox="0 0 24 24">'+(i===3?'<path d="M10 3q0 9 8 9-8 0-8 9 0-9-8-9 8 0 8-9ZM19 2v6m-3-3h6m-2 11v4m-2-2h4"/>':'<path d="M5 12V6q0-3 3-3h8q3 0 3 3v6M6 15h12v-3a2 2 0 0 1 4 0v5q0 2-2 2H4q-2 0-2-2v-5a2 2 0 0 1 4 0ZM6 19v2m12-2v2"/>')+'</svg>'+name+'<kbd>Ctrl + '+(i+1)+'</kbd>'
 b.onclick=()=>draw(i);$('nav').append(b);return b
})
let W,H,dpr,c,mode='idle',active=null,history=[],sound=true,frame,stamp
try{history=JSON.parse(localStorage.getItem('starseat.v1')||'[]').filter(i=>seats[i])}catch{}
const store=()=>{try{localStorage.setItem('starseat.v1',JSON.stringify(history))}catch{}}
function grad(x,y,u,v,...cols){let g=c.createLinearGradient(x,y,u,v);cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g}
function path(points,fill,stroke,width=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(fill){c.closePath();c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function glow(x,y,r,col,ratio=1){c.save();c.translate(x,y);c.scale(1,ratio);let g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()}
function text(t,x,y,size,col,weight=700,font='system-ui'){c.fillStyle=col;c.font=weight+' '+size+'px '+font;c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y)}
function sparkle(x,y,r,col){path([[x-r,y],[x-r*.16,y-r*.16],[x,y-r*1.35],[x+r*.16,y-r*.16],[x+r,y],[x+r*.16,y+r*.16],[x,y+r*1.35],[x-r*.16,y+r*.16]],col)}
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
 c.globalAlpha=1;decorate(c)
 // Illuminated lip of the stage, above row A.
 const rim=Array.from({length:65},(_,i)=>[520+i*6.25,198+15*Math.sin(i*Math.PI/64)])
 path([...rim,...rim.slice().reverse().map(([x,y])=>[x,y+19])],grad(0,201,0,233,'#965024','#461c19','#210f11'),'#e9ad59',1.3)
 path([[555,183],[885,183],...rim.slice().reverse()],grad(0,183,0,214,'#74312a','#371517'),'#edbc6f',1.5)
 for(let i=2;i<64;i+=3){const [x,y]=rim[i];glow(x,y+8,8,'#ffbd4dbc');glow(x,y+8,3,'#fffacf')}
 text('S T A G E',720,198,14,'#ffe6ab')
 c.restore()
}
const palette=[
 ['#8bfff2','#11b884','#067755','#04383f','#03232b'],
 ['#ffcebd','#f24855','#b01a34','#740e25','#370413'],
 ['#dcfaff','#67b9ea','#286698','#143c63','#0a1d39'],
 ['#fffbd2','#ffde71','#e99b25','#a1500a','#602804'],
 ['#76788a','#44485c','#282d40','#171a2a','#0b0e18']]
const camera=new PerspectiveCamera(32,1440/820,1,5000)
const D=410/Math.tan(16*Math.PI/180)
camera.position.set(0,D*.6,D*.8);camera.lookAt(0,0,0);camera.updateMatrixWorld()
const up=new Vector3(0,1,0)
function project(v){v.project(camera);return [720+720*v.x,410-410*v.y]}
function place(a){
 const {s,r,j,n}=a,side=s-1,t=j-(n-1)/2
 let z=(r-2.6)*69,y=-r*19+7
 let x=t*39
 if(side){x=side*(458+r*8)+t*39;z+=50-side*t*17;y-=15}
 else z-=t*t*.42
 a.pos=new Vector3(x,y,z)
 // The back faces local +Z. Rotate the seat independently of the aisle.
 a.yaw=Math.atan2(x-side*175,z+885)
 const projectAt=angle=>{
 const cs=Math.cos(angle),sn=Math.sin(angle)
 return (u,v,w)=>project(new Vector3(x+cs*u+sn*w,y+v,z-sn*u+cs*w))
 }
 a.point=projectAt(a.yaw)
 a.aisle=projectAt(-side*.4+t*.012)
 a.center=a.point(0,26,0)
 a.startPoint=a.point(0,25,12)
}
seats.forEach(place)
const order=[...seats].sort((a,b)=>a.center[1]-b.center[1])
function chair(a,p,scale=1,center=a.center,k=1){
 const f=a.point,[light,mid,base,dark,black]=palette[p], [x,y]=center
 c.save();c.translate(x,y);c.scale(scale,scale);c.translate(-x,-y)
 glow(x,y+26*k,34*k,'#000000ec',.47)
 function box(u,v,w,dx,dy,dz,r,top,front,edge){
 const outline=[]
 for(let i=0;i<4;i++)for(let k=0;k<=4;k++){let angle=(i+k/4)*Math.PI/2;outline.push([u+(i===0||i===3?dx/2-r:r-dx/2)+Math.cos(angle)*r,v+(i<2?dy/2-r:r-dy/2)+Math.sin(angle)*r])}
 const face=z=>outline.map(([a,b])=>f(a,b,z))
 const back=face(w-dz/2),near=face(w+dz/2)
 path(back,black)
 for(let i=0;i<20;i++){let j=(i+1)%20;if((back[j][0]-back[i][0])*(near[i][1]-back[i][1])-(back[j][1]-back[i][1])*(near[i][0]-back[i][0])>0)continue
 let col=i<=8?top:dark;path([back[i],back[j],near[j],near[i]],col,col,.55)}
 path(near,front,edge,.7)
 }
 // Seat cushion and armrests extend toward the stage (-Z).
 box(0,4,-2,29,7,20,3,dark,black)
 box(0,11,-10,30,8,23,3,grad(x,y-7*k,x,y+13*k,mid,base,dark),dark,mid)
 for(let side of [-1,1])box(side*16,12,-8,4,15,24,2,mid,dark,base)
 // Numbered upholstered back with piping and a lower support rail.
 box(0,23,7,32,36,7,6,light,grad(x,y-12*k,x,y+22*k,mid,base,dark),light+'aa')
 box(0,25,11,28,26,2,5,mid,grad(x,y-8*k,x,y+16*k,mid,base,dark),light+'77')
 box(0,7,11,27,3,2,1,base,black,dark)
 let [tx,ty]=f(0,25,12);c.save();c.translate(tx,ty);let [bx,by]=f(10,25,12);c.rotate(Math.atan2(by-ty,bx-tx));c.shadowColor='#03102e';c.shadowBlur=2
 text(a.j+1,0,0,13*k,p===3?'#532a06':'#fff');c.restore();c.restore()
}
function layout(){
 
 let sx=Math.min(W/1390,H/780),sy=Math.min(H/820,sx*1.21)

 c.translate(W/2,H*.54);c.scale(sx,sy);c.translate(-720,-455)
}
function paint(){
 c=ctx;c.clearRect(0,0,W,H);stage();c.save();layout()
 for(let i=0;i<3;i++){
 const col=colors[i],group=seats.filter(a=>a.s===i)
 let corners=[group[0],group[rows[i][0]-1],group.at(-1),group.at(-rows[i].at(-1))]
 let points=corners.map((a,j)=>a.aisle(j===0||j===3?-26:26,0,j<2?-22:35))
 let x=[217,720,1223][i]
 glow(x,485,i===1?490:300,col+'28',.83)
 path(points.map(([a,b])=>[a,b+9]),'#090c1d',col+'55',2)
 path(points,grad(0,220,0,680,'#131732','#080b20'),col+'99',1.6)
 for(let r=0;r<rows[i].length;r++){
 let row=group.filter(a=>a.r===r)
 let edge=row.map(a=>a.aisle(0,0,28))
 path(edge,null,col+'55',1.6)
 let [ax,ay]=(i===2?row.at(-1):row[0]).aisle(i===2?26:-26,21,0)
 text('ABCDEF'[r],ax,ay,12,'#e3eaffbb')
 }
 }
 for(let a of order)chair(a,history.includes(a.id)?4:a.s)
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
}
function size(){
 W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio*1.5,2.5)
 for(const el of [scene,fx]){
 // Bound the moving canvas fill cost on Retina displays and 4K projectors.
 const ratio=el===fx?Math.min(devicePixelRatio,Math.sqrt(2600000/(W*H))):dpr
 el.width=Math.round(W*ratio);el.height=Math.round(H*ratio)
 el.getContext('2d').scale(el.width/W,el.height/H)
 }
 $('#snow').width=W;$('#snow').height=H
 paint()
}
window.onresize=()=>{size();if(mode==='win')redrawWinner?.()}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const pool=i=>seats.filter(a=>(i===3||a.s===i)&&!history.includes(a.id))
function refresh(){
 buttons.forEach((b,i)=>b.disabled=mode!=='idle'||!pool(i).length)
 $('#historyBtn').disabled=mode!=='idle'
 $('#status').textContent=mode==='spin'?'Drawing from '+(active===3?'all sections':names[active].toLowerCase()+' section')+'…':mode==='win'?'Winner selected':(157-history.length)+' seats remaining'
}
function pick(n){
 const buf=new Uint32Array(1),limit=2**32-2**32%n
 do{crypto.getRandomValues(buf)}while(buf[0]>=limit)
 return buf[0]%n
}
const duration=20000,zoomLength=4400,lockTime=duration-zoomLength
function draw(i){
 if(mode!=='idle'||dialog.open)return
 const list=pool(i);if(!list.length)return
 active=i;mode='spin';refresh()
 const win=list[pick(list.length)]
 score(sound,duration/1000,lockTime/1000)
 const start=performance.now()
 stamp=start+duration-zoomLength
 $('main').classList.add('drawing')
 let lit,change=0,trail=[]
 const focus=list.reduce((sum,a)=>sum.add(a.pos),new Vector3()).divideScalar(list.length)
 function tick(now){
 const ms=Math.max(0,now-start)
 if(now>=stamp){
 mode='zoom'
 reveal(now,win)
 return
 }
 if(reduced.matches&&ms<change){frame=requestAnimationFrame(tick);return}
 const onScreen=flightCamera(ms,list,focus)
 if(ms>=change||!onScreen.includes(lit)){
 const cadence=ms<lockTime-4100?250:ms<lockTime-1600?125:500
 change=ms+(reduced.matches?1000:cadence-ms%cadence)
 const options=onScreen.filter(a=>!trail.includes(a)&&a!==lit)
 if(lit)trail=[lit,...trail.slice(0,2)]
 lit=options.length?options[pick(options.length)]:onScreen[pick(onScreen.length)]
 }
 fly(ms,lit,trail)
 frame=requestAnimationFrame(tick)
 }
 frame=requestAnimationFrame(tick)
}
// Sweep over the chosen block. Return to the overview before the final dive.
function flightCamera(ms,list,focus){
 const t=ms/1000
 const ramp=Math.min(1,t/2.6,(lockTime/1000-t)/2.6)
 const amount=reduced.matches?0:ramp*ramp*(3-2*ramp)
 const orbit=Math.sin(t*.67),sweep=Math.sin(t*.42)
 const target=new Vector3(focus.x+(active===3?210:45)*sweep,-24,35*sweep).multiplyScalar(amount)
 const yaw=amount*(orbit*.34+(active===3?0:(active-1)*.28))
 const pitch=.644+amount*(.1+.22*Math.cos(.76*t))
 const distance=D-amount*((active===3?305:active===1?420:550)+85*Math.sin(.85*t))
 camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(distance).add(target)
 camera.lookAt(target);camera.updateMatrixWorld()
 // Only the preview highlights depend on the camera. The winner comes from the full pool.
 const near=list.filter(a=>{
 const [x,y]=a.point(0,26,0)
 return Math.abs(x-720)<540&&y>155&&y<625
 })
 if(near.length)return near
 camera.position.copy(home);camera.lookAt(0,0,0);camera.updateMatrixWorld()
 return list
}
// Cache the upholstery and numerals once. Project each panel onto the
// chair's local axes so perspective still changes throughout the flight.
const panels=new Map()
function panel(p,number){
 const key=100*p+number
 if(panels.has(key))return panels.get(key)
 const tile=document.createElement('canvas')
 tile.width=160;tile.height=180
 const pen=tile.getContext('2d')
 const [light,mid,base,dark]=palette[p]
 const fill=pen.createLinearGradient(0,0,0,180)
 fill.addColorStop(0,mid);fill.addColorStop(.56,base);fill.addColorStop(1,dark)
 pen.beginPath();pen.roundRect(2,2,156,176,20)
 pen.fillStyle=fill;pen.fill();pen.lineWidth=3;pen.strokeStyle=light+'99';pen.stroke()
 pen.fillStyle='#fff';pen.textAlign='center';pen.textBaseline='middle'
 pen.font='700 64px system-ui';pen.fillText(number,80,76)
 panels.set(key,tile)
 return tile
}
function fly(ms,lit,trail,zoom=0){
 const t=reduced.matches?0:ms/1000
 c=overlay;c.clearRect(0,0,W,H)
 c.fillStyle=grad(0,0,0,H,'#05201b','#10483c','#021413');c.fillRect(0,0,W,H)
 c.save();layout()
 // Compose the seat along a continuous screen path while perspective changes.
 if(zoom>0){
 const [x,y]=lit.point(0,25,12)
 const [sx,sy]=lit.startPoint
 const pan=1-(1-zoom)**2
 c.translate(sx+(720-sx)*pan-x,sy+(354-sy)*pan-y)
 }
 c.globalAlpha=Math.max(0,1-zoom*1.8)
 if(zoom<.55){
 for(let j=0;j<100;j++){
 const [x,y]=project(new Vector3(j*137%2000-1000,420-(j*79+t*32)%670,j*97%980-620))
 glow(x,y,3+j%5,'#ffda8766')
 if(j%4===0)sparkle(x,y,3,'#fff3c5')
 }
 for(let s=0;s<3;s++){
 const color=colors[s]
 const group=seats.filter(a=>a.s===s)
 const ends=[group[0],group[rows[s][0]-1],group.at(-1),group.at(-rows[s].at(-1))]
 const boundary=ends.map((a,j)=>a.aisle(j===0||j===3?-26:26,0,j<2?-22:35))
 path(boundary,'#071c24',color+'77',2)
 for(let r=0;r<rows[s].length;r++){
 const row=group.filter(a=>a.r===r)
 path([row[0].aisle(-20,0,26),row.at(-1).aisle(20,0,26)],null,color+'66',2)
 }
 }
 }
 c.globalAlpha=1
 const ordered=seats.map(a=>({a,depth:-a.pos.clone().applyMatrix4(camera.matrixWorldInverse).z})).sort((a,b)=>b.depth-a.depth)
 for(const {a,depth} of ordered){
 if(a===lit||depth<75)continue
 const [x,y]=a.point(0,26,0)
 if(Math.abs(x-720)>Math.max(800,W/H*410)+600||y< -450||y>1300)continue
 const p=history.includes(a.id)?4:a.s
 c.globalAlpha=active===3||a.s===active?.92:.32
 const [light,mid,base,dark,black]=palette[p],f=a.point
 // Lower detail during flight keeps the moving rows inexpensive to draw.
 path([f(-16,17,-20),f(16,17,-20),f(16,17,5),f(-16,17,5)],base,mid)
 path([f(-17,6,-18),f(17,6,-18),f(17,2,12),f(-17,2,12)],black)
 path([f(-15,40,3),f(15,40,3),f(16,37,12),f(-16,37,12)],mid,light,.8)
 const [tx,ty]=f(0,40,12),[bx,by]=f(0,4,12)
 const [lx,ly]=f(-16,22,12),[rx,ry]=f(16,22,12)
 c.save()
 c.transform((rx-lx)/160,(ry-ly)/160,(bx-tx)/180,(by-ty)/180,tx,ty)
 c.drawImage(panel(p,a.j+1),-80,0)
 c.restore()
 }
 c.globalAlpha=1
 c.fillStyle='rgba(3,16,18,'+(.267+.5*zoom)+')';c.fillRect(-4000,-4000,8000,8000)
 if(!reduced.matches)for(let j=0;j<trail.length;j++){
 const [x,y]=trail[j].point(0,25,12)
 glow(x,y,68-j*12,['#ffcc6888','#ffcc6844','#ffcc6822'][j])
 }
 spotlight(lit,zoom,t)
 c.restore()
 camera.position.copy(home);camera.lookAt(0,0,0);camera.updateMatrixWorld()
}
// The beam tips, halo and scaling pivot all use the projected seat number.
function spotlight(seat,zoom,flightTime){
 const anchor=seat.point(0,25,12)
 const [x,y]=anchor
 const k=D/-seat.pos.clone().applyMatrix4(camera.matrixWorldInverse).z
 const elapsed=Math.max(0,flightTime-lockTime/1000)
 const scale=1+.23*(1-zoom)
 const radius=k*scale
 // Freeze both overhead lights at the end of the sweep. Only the camera moves.
 const lightTime=Math.min(flightTime,lockTime/1000)
 for(const sign of [-1,1]){
 const origin=720+sign*355+180*Math.sin(.67*lightTime)
 const top=-250
 const width=10
 const color=grad(origin,top,x,y,'#ffe3a305','#ffcf763b','#ffeb9a85')
 path([[origin-width,top],[origin+width,top],[x+26*radius,y],[x-26*radius,y]],color)
 }
 glow(x,y,(58+6*Math.sin(elapsed*5))*radius,'#ffc358bf')
 // Expanding gold rings mark the moment the spotlights find their target.
 if(elapsed>0&&elapsed<1.6){
 for(const delay of [0,.28]){
 const u=(elapsed-delay)/1.25
 if(u<0||u>1)continue
 c.save();c.globalAlpha=(1-u)**2;c.lineWidth=2.8*radius
 c.strokeStyle='#fff1b3';c.beginPath();c.arc(x,y,radius*(23+68*u),0,Math.PI*2);c.stroke();c.restore()
 }
 }
 chair(seat,3,scale,anchor,k)
 for(let j=0;j<9;j++){
 const angle=j*2.4+flightTime*2
 const r=radius*(32+zoom*(5+6*Math.sin(3*angle)))
 sparkle(x+Math.cos(angle)*r,y+Math.sin(angle)*r,(2+j%3)*k*(1-.54*zoom),'#fff4bc')
 }
}
const home=camera.position.clone()
function moveCamera(a,t){
 const aim=a.pos.clone().add(new Vector3(0,25,0).add(new Vector3(0,0,12).applyAxisAngle(up,a.yaw)))
 const target=new Vector3().lerp(aim,1-(1-t)**1.6)
 const distance=D*Math.pow(243/D,t)
 const angle=a.yaw*t+.13*Math.sin(t*Math.PI), pitch=.644-.16*t
 const offset=new Vector3(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(distance)
 camera.position.copy(target).add(offset);camera.lookAt(target);camera.updateMatrixWorld()
}
function closeup(a,t,elapsed=zoomLength){
 moveCamera(a,t)
 fly(lockTime+elapsed,a,[],t)
}
function reveal(now,a){
 const raw=Math.min(1,(now-stamp)/zoomLength)
 // Start moving on the very first frame, then ease into the final composition.
 const m=reduced.matches?1:raw+raw*(1-raw)*(1.36*raw-.36)
 closeup(a,m,raw*zoomLength)
 if(raw<1){frame=requestAnimationFrame(v=>reveal(v,a));return}
 history.push(a.id);store()
 $('main').classList.remove('drawing');$('main').classList.add('reveal')
 mode='win';$('#status').textContent='Winner · '+a.label;$('#next').setAttribute('aria-label',a.label+' won. Continue');$('#next').hidden=false;$('#next').focus()
 fanfare()
 const start=now
 function celebrate(v){
 const t=(v-start)/1000
 c=overlay
 if(c.canvas.width!==snapshot.width||c.canvas.height!==snapshot.height){
 closeup(a,1);capture()
 }
 c.drawImage(snapshot,0,0,W,H)
 const enter=reduced.matches?1:1-(1-Math.min(1,t/.42))**3
 c.save();c.translate(W/2,H*.5);const unit=H/820;c.scale(unit,unit)
 c.save();c.translate(0,-24*(1-enter));c.globalAlpha=enter
 glow(0,-295,390,'#001716',.32)
 text('✦   W I N N E R   ✦',0,-295,39,'#ffe4a0')
 c.restore()
 c.globalAlpha=enter;c.translate(0,24*(1-enter))
 c.fillStyle=grad(0,90,0,410,'#00121000','#001210fa','#001210');c.fillRect(-W/unit,90,2*W/unit,320)
 text(names[a.s].toUpperCase()+' SECTION',0,166,23,colors[a.s])
 text('Row '+'ABCDEF'[a.r]+'  ·  Seat '+(a.j+1),0,222,57,'#ffe4a3',700,'Georgia')
 c.restore()
 if(!reduced.matches&&t<1.1){
 for(let j=0;j<48;j++){
 const angle=j*2.4,r=(.125+.33*(1-(1-t/1.1)**3))*(1+.12*Math.sin(j*13))
 c.globalAlpha=1-t/1.1
 sparkle(W/2+H*r*Math.cos(angle),H*(.42+r*Math.sin(angle)),2+j%4,'#ffda87')
 }
 c.globalAlpha=1
 }
 if(!reduced.matches&&t<4)for(let k=0;k<160;k++){
 let u=t*(.76+(k%9)*.05),x=W/2+Math.sin(k*37)*W*.55*u,y=H*(.45-(.38+k%11*.07)*u+.34*u*u)
 if(Math.abs(x-W/2)<H*.15)continue
 c.save();c.translate(x,y);c.rotate(k+u*5);c.fillStyle=colors[k%4];c.fillRect(0,0,6*Math.cos(u*7+k),11);c.restore()
 }
 if(!reduced.matches&&t<4)frame=requestAnimationFrame(celebrate)
 }
 const snapshot=document.createElement('canvas')
 function capture(){snapshot.width=fx.width;snapshot.height=fx.height;snapshot.getContext('2d').drawImage(fx,0,0)}
 capture();celebrate(now)
 redrawWinner=()=>{closeup(a,1);capture();cancelAnimationFrame(frame);celebrate(start+5000)}
}
let redrawWinner
function next(){
 if(mode!=='win')return
 redrawWinner=null;cancelAnimationFrame(frame);overlay.clearRect(0,0,W,H);mode='idle';$('#next').hidden=true;$('main').classList.remove('reveal');paint();refresh()
}
$('#next').onclick=next
$('#sound').onclick=()=>{sound=!sound;$('#sound').classList.toggle('muted',!sound);$('#sound').setAttribute('aria-pressed',sound);enable(sound)}
if(!document.fullscreenEnabled)$('#full').hidden=true
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('main').requestFullscreen()
function log(){
 $('ol').innerHTML=history.length?history.map((id,i)=>'<li><b>#'+(i+1)+'</b>'+seats[id].label+'</li>').reverse().join(''):'No winners yet.'
 $('#reset').disabled=!history.length;$('#reset').textContent='Reset all draws'
}
$('#historyBtn').onclick=()=>{log();dialog.showModal()}
$('#close').onclick=()=>dialog.close()
$('#reset').onclick=()=>{if($('#reset').textContent==='Reset all draws'){$('#reset').textContent='Confirm reset of all winners';return}history=[];store();refresh();paint();dialog.close()}
window.addEventListener('keydown',e=>{
 if(dialog.open)return
 if(e.ctrlKey&&!e.altKey&&!e.metaKey&&/^[1-4]$/.test(e.key)){e.preventDefault();if(!e.repeat)draw(+e.key-1)}
 if(mode==='win'&&['Enter','Escape',' '].includes(e.key)){e.preventDefault();next()}
})
size();refresh();snow($('#snow'),reduced)
const chooser=$('#choose'),badge=$('#logo img')
function displayLogo(data){if(!data)return;badge.src=data;badge.hidden=false;$('.brand').hidden=true}
try{displayLogo(localStorage.getItem('starseat.logo'))}catch{}
$('#logo').onclick=()=>chooser.click()
chooser.onchange=async()=>{
 const file=chooser.files[0]
 if(!file)return
 try{
 const img=await createImageBitmap(file)
 const canvas=document.createElement('canvas'),scale=Math.min(1,720/Math.max(img.width,img.height))
 canvas.width=Math.max(1,img.width*scale);canvas.height=Math.max(1,img.height*scale)
 canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close()
 const data=canvas.toDataURL()
 displayLogo(data)
 try{localStorage.setItem('starseat.logo',data)}catch{alert('Logo loaded for this session only.')}
 }catch{alert('Please select a PNG, JPEG or WebP image.')}
 chooser.value=''
}
