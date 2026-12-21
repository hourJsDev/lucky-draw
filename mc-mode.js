import {Matrix4,Vector3,Vector4} from 'three'
import {mcStart,podium} from './mc-scene.js'
import {stageDeck,stageRigFront} from './stage.js'
import {room} from './venue.js'

const walkKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'])
const unitPerSecond=124
const jumpSpeed=174
const gravity=490
const buttonPanelWidth=280
const buttonPanelHeight=176
const playerRadius=9

const inBox=(x,z,cx,cz,rx,rz)=>Math.abs(x-cx)<rx&&Math.abs(z-cz)<rz

function floorAt(x,z){
  const {top,halfWidth,back,lip,stairX,stairHalfWidth,stepDepths}=stageDeck
  if(Math.abs(x)<=halfWidth&&z>=back&&z<=lip)return top
  if(Math.abs(x-stairX)>stairHalfWidth||z<lip)return room.floor
  let height=room.floor
  for(const [i,depth] of stepDepths.entries()){
    if(z<=lip+depth)height=room.floor+(top-room.floor)*(i+1)/stepDepths.length
  }
  return height
}

export function createMcMode({viewport,camera,setFov,render,mayWalk,draw,reduced,touch,lightGraphics}){
  const layer=viewport.querySelector('#mc-layer')
  const panel=viewport.querySelector('#mc-console')
  const buttons=[...panel.querySelectorAll('[data-mc-draw]')]
  const joystick=viewport.querySelector('#mc-move')
  const stick=viewport.querySelector('#mc-stick')
  const jumpButton=viewport.querySelector('#mc-jump')
  const keys=new Set()
  const spawn={...mcStart,facing:mcStart.yaw,stride:0,pace:0,jumping:false}
  const player={...spawn}
  const aim=new Vector3()
  const viewProjection=new Matrix4()
  const planeOrigin=new Vector4(),planeRight=new Vector4(),planeDown=new Vector4()
  let enabled=false,exploring=false,showConsole=true,frame,lastTime,lastDraw=-Infinity,dirty=false,wasWalking=false
  let chairs=[],rear=0,width=0,height=0,pointer=null,pointerX=0,pointerY=0
  let pitch=0,verticalSpeed=0,jumpQueued=false
  let movePointer=null,moveCenterX,moveCenterY,moveRadius,touchX=0,touchY=0

  function canStand(x,z){
    if(inBox(x,z,podium.x,podium.z,podium.width/2+playerRadius,25))return false
    if(inBox(x,z,0,-321,31,19))return false
    if(inBox(x,z,291,rear-40,89,30)||inBox(x,z,-396,rear-54,85,28))return false
    for(const side of [-1,1]){
      if(inBox(x,z,side*392,-508,40,40)||inBox(x,z,side*516,-481,40,40)||
         inBox(x,z,side*525,rear-47,45,44))return false
    }
    return !chairs.some(({pos})=>inBox(x,z,pos.x,pos.z-3,15+playerRadius,17+playerRadius))
  }

  function endPointer(event){
    if(pointer===null||event&&event.pointerId!==pointer)return
    const captured=pointer
    pointer=null
    if(viewport.hasPointerCapture(captured))viewport.releasePointerCapture(captured)
    viewport.classList.remove('mc-dragging')
  }

  function stopInput(){
    keys.clear()
    jumpQueued=false
    endPointer()
    endMove()
  }

  function endMove(event){
    if(movePointer===null||event&&event.pointerId!==movePointer)return
    const captured=movePointer
    movePointer=null
    touchX=touchY=0
    stick.style.transform=''
    if(joystick.hasPointerCapture(captured))joystick.releasePointerCapture(captured)
  }

  function dragStick(event){
    const x=(event.clientX-moveCenterX)/moveRadius
    const y=(event.clientY-moveCenterY)/moveRadius
    const length=Math.hypot(x,y)
    const strength=length===0?0:Math.max(0,Math.min(1,(length-.12)/.88))/length
    touchX=x*strength
    touchY=y*strength
    stick.style.transform=`translate(${touchX*moveRadius}px,${touchY*moveRadius}px)`
  }

  function move(dt){
    if(!dt)return false
    if(jumpQueued&&!player.jumping&&Math.abs(player.y-floorAt(player.x,player.z))<1){
      player.jumping=true
      verticalSpeed=jumpSpeed
    }
    jumpQueued=false
    const turn=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
    player.yaw-=turn*dt*2
    const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))-touchY
    const right=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+touchX
    const length=Math.max(1,Math.hypot(forward,right))
    const sin=Math.sin(player.yaw),cos=Math.cos(player.yaw)
    const dx=(sin*forward-cos*right)*unitPerSecond*dt/length
    const dz=(cos*forward+sin*right)*unitPerSecond*dt/length
    const oldX=player.x,oldZ=player.z,oldY=player.y,oldPace=player.pace
    const wall=room.halfWidth-playerRadius
    const nextX=Math.max(-wall,Math.min(wall,oldX+dx))
    const nextZ=Math.max(stageRigFront+playerRadius,Math.min(rear-playerRadius,oldZ+dz))
    // Resolve each axis separately so the player can slide along chairs and the walls.
    if(dx&&canStand(nextX,oldZ))player.x=nextX
    if(dz&&canStand(player.x,nextZ))player.z=nextZ
    const traveled=Math.hypot(player.x-oldX,player.z-oldZ)
    const targetFloor=floorAt(player.x,player.z)
    if(player.jumping){
      player.y+=verticalSpeed*dt-.5*gravity*dt*dt
      verticalSpeed-=gravity*dt
      if(player.y<=targetFloor){
        player.y=targetFloor
        player.jumping=false
      }
    }else{
      player.y+=Math.sign(targetFloor-player.y)*Math.min(Math.abs(targetFloor-player.y),dt*125)
    }
    if(traveled>.001){
      const desired=Math.atan2(player.x-oldX,player.z-oldZ)
      const angle=desired-player.facing
      player.facing+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*16)
      player.stride+=traveled*.104
    }
    const pace=Number(traveled>.001)-player.pace
    player.pace+=Math.sign(pace)*Math.min(Math.abs(pace),dt*8)
    return turn||traveled||oldY!==player.y||oldPace!==player.pace
  }

  function placeCamera(){
    setFov(55)
    const sin=Math.sin(player.yaw),cos=Math.cos(player.yaw)
    const rightX=-cos,rightZ=sin
    const edge=room.halfWidth-16
    camera.position.set(
      Math.max(-edge,Math.min(edge,player.x-sin*108+rightX*35)),
      player.y+127,
      Math.max(stageRigFront+17,Math.min(rear-17,player.z-cos*108+rightZ*35))
    )
    aim.set(player.x+sin*49+rightX*16,player.y+53,player.z+cos*49+rightZ*16)
    const reach=Math.hypot(aim.x-camera.position.x,aim.z-camera.position.z)
    const slope=Math.atan2(aim.y-camera.position.y,reach)
    aim.y=camera.position.y+reach*Math.tan(Math.max(-1.25,Math.min(1.13,slope+pitch)))
    camera.lookAt(aim)
    camera.updateMatrixWorld()
  }

  function placeButtons(){
    const byPodium=Math.hypot(player.x-podium.x,player.z-podium.z)<150
    if(!showConsole||!byPodium||!mayWalk()||camera.position.z<podium.faceZ+23){panel.hidden=true;return}
    viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    planeOrigin.set(podium.x-podium.width/2,podium.y+podium.height/2,podium.faceZ,1).applyMatrix4(viewProjection)
    planeRight.set(podium.width/buttonPanelWidth,0,0,0).applyMatrix4(viewProjection)
    planeDown.set(0,-podium.height/buttonPanelHeight,0,0).applyMatrix4(viewProjection)
    const sx=Math.min(width/1390,height/780),sy=Math.min(height/820,sx*1.21)
    const midX=width/2,midY=height*.54-45*sy
    const screenX=point=>midX*point.w+720*sx*point.x
    const screenY=point=>midY*point.w-410*sy*point.y
    const centerW=planeOrigin.w+(planeRight.w*buttonPanelWidth+planeDown.w*buttonPanelHeight)/2
    const centerX=(screenX(planeOrigin)+(screenX(planeRight)*buttonPanelWidth+screenX(planeDown)*buttonPanelHeight)/2)/centerW
    const centerY=(screenY(planeOrigin)+(screenY(planeRight)*buttonPanelWidth+screenY(planeDown)*buttonPanelHeight)/2)/centerW
    if(centerW<32||centerX<0||centerX>width||centerY<0||centerY>height){panel.hidden=true;return}
    // Map the HTML controls onto the console face using the same perspective as the scene.
    if(touch.matches)panel.style.transform=''
    else{
      const column=point=>[screenX(point)/centerW,screenY(point)/centerW,0,point.w/centerW]
      panel.style.transform=`matrix3d(${[...column(planeRight),...column(planeDown),0,0,1,0,...column(planeOrigin)]})`
    }
    panel.hidden=false
  }

  function renderFrame(time){
    if(!width||!height)return
    placeCamera()
    render(time/1000,reduced.matches?{...player,pace:0}:player)
    placeButtons()
    lastDraw=time
    dirty=false
  }

  function tick(time){
    const dt=Math.min(.05,(time-(lastTime??time))/1000)
    lastTime=time
    const walking=mayWalk()
    if(!walking)stopInput()
    if(move(dt))dirty=true
    if((!lightGraphics||time-lastDraw>=30)&&(dirty||!reduced.matches&&time-lastDraw>=32))renderFrame(time)
    else if(walking!==wasWalking)placeButtons()
    wasWalking=walking
    frame=requestAnimationFrame(tick)
  }

  window.addEventListener('keydown',event=>{
    if(!exploring||!mayWalk()||event.ctrlKey||event.metaKey||event.altKey)return
    if(event.code==='Space'&&!document.activeElement?.closest('button')){
      event.preventDefault()
      if(!event.repeat)jumpQueued=true
      return
    }
    if(!walkKeys.has(event.code))return
    event.preventDefault()
    keys.add(event.code)
  })
  window.addEventListener('keyup',event=>keys.delete(event.code))
  window.addEventListener('blur',stopInput)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopInput()})
  viewport.addEventListener('pointerdown',event=>{
    if(!exploring||!mayWalk()||pointer!==null||event.button!==0||event.target.closest('#mc-console, [data-mc-touch]'))return
    pointer=event.pointerId
    pointerX=event.clientX
    pointerY=event.clientY
    viewport.focus({preventScroll:true})
    viewport.setPointerCapture(pointer)
    viewport.classList.add('mc-dragging')
  })
  viewport.addEventListener('pointermove',event=>{
    if(event.pointerId!==pointer||!mayWalk())return
    player.yaw-=(event.clientX-pointerX)*.009
    pointerX=event.clientX
    pitch=Math.max(-.85,Math.min(1.6,pitch+(pointerY-event.clientY)*.006))
    pointerY=event.clientY
    dirty=true
  })
  viewport.addEventListener('pointerup',endPointer)
  viewport.addEventListener('pointercancel',endPointer)
  viewport.addEventListener('lostpointercapture',endPointer)
  joystick.addEventListener('pointerdown',event=>{
    if(!exploring||!mayWalk()||movePointer!==null||event.button!==0)return
    const {left,top,width,height}=joystick.getBoundingClientRect()
    movePointer=event.pointerId
    moveCenterX=left+width/2
    moveCenterY=top+height/2
    moveRadius=width*.31
    joystick.setPointerCapture(movePointer)
    dragStick(event)
  })
  joystick.addEventListener('pointermove',event=>{
    if(event.pointerId===movePointer)dragStick(event)
  })
  for(const event of ['pointerup','pointercancel','lostpointercapture'])joystick.addEventListener(event,endMove)
  jumpButton.addEventListener('click',()=>{if(exploring&&mayWalk())jumpQueued=true})
  reduced.addEventListener('change',()=>{dirty=true})
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{
    if(exploring&&!panel.hidden&&mayWalk())draw(i)
  }))

  return {
    get enabled(){return enabled},
    setEnabled(value){
      enabled=value
      if(value){
        Object.assign(player,spawn)
        pitch=0
      }
    },
    sync(canExplore,disabled,canDraw){
      buttons.forEach((button,i)=>{button.disabled=disabled[i]})
      showConsole=canDraw
      if(!canDraw)panel.hidden=true
      const next=enabled&&canExplore
      if(exploring===next){if(next)dirty=true;return}
      exploring=next
      layer.hidden=!next
      viewport.classList.toggle('mc-exploring',next)
      stopInput()
      if(next){
        lastTime=undefined
        wasWalking=mayWalk()
        if(wasWalking)viewport.focus({preventScroll:true})
        renderFrame(performance.now())
        frame=requestAnimationFrame(tick)
      }else{
        panel.hidden=true
        cancelAnimationFrame(frame)
        render(null,null)
      }
    },
    requestRender(){dirty=true},
    setLayout(seats,rearWall){
      chairs=seats
      rear=rearWall
      player.z=Math.min(player.z,rear-playerRadius)
      if(!canStand(player.x,player.z))Object.assign(player,spawn)
      dirty=true
    },
    resize(w,h){width=w;height=h;dirty=true;stopInput()},
    repaint(){if(exploring)renderFrame(performance.now())}
  }
}
