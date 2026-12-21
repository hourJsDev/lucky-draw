import {bendArm} from './arm-pose.js'
import {
  CapsuleGeometry, Color, DynamicDrawUsage, InstancedMesh, MeshStandardMaterial, Object3D,
  QuadraticBezierCurve3, SphereGeometry, TubeGeometry, Vector3
} from 'three'

const skinTones=['#ecc1a0','#bc795c','#8b523e','#d69c70','#6a4235','#f0ccb1','#a86d4d']
const jackets=['#aa363e','#31598d','#784e86','#488169','#dcb275','#a75b3b','#c6d3cf','#374d54','#783b56']
const trousers=['#252c3b','#374451','#534735','#332b39']
const easeHands=t=>t*t*(3-2*t)
const hairColors=['#251b18','#583524','#2e2220','#8a5d40','#17181d','#424147']

export function createAudience(world,seats,lightGraphics){
  const material=new MeshStandardMaterial({roughness:.86})
  const sphere=lightGraphics?new SphereGeometry(1,7,5):new SphereGeometry(1,10,7)
  const capsule=lightGraphics?new CapsuleGeometry(.5,1,2,5):new CapsuleGeometry(.5,1,3,6)
  const faceDetail=lightGraphics?new SphereGeometry(1,5,3):sphere
  const count=seats.length
  const transform=new Object3D()
  const point=new Vector3()
  const direction=new Vector3()
  const up=new Vector3(0,1,0)
  const parts=[]

  function batch(geometry,perPerson){
    const mesh=new InstancedMesh(geometry,material,count*perPerson)
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    world.add(mesh)
    parts.push({mesh,perPerson})
    return mesh
  }

  const torso=batch(capsule,1)
  const hips=batch(sphere,1)
  const head=batch(sphere,1)
  const hair=batch(sphere,1)
  const nose=batch(faceDetail,1)
  const eyes=batch(faceDetail,2)
  const smileShape=new QuadraticBezierCurve3(
    new Vector3(-1.15,0,.22),new Vector3(0,-1.15,-.11),new Vector3(1.15,0,.22)
  )
  const smile=batch(new TubeGeometry(smileShape,lightGraphics?5:9,.17,lightGraphics?3:5,false),1)
  const sleeves=batch(capsule,2)
  const forearms=batch(capsule,2)
  const hands=batch(sphere,2)
  const legs=batch(capsule,4)
  const shoes=batch(sphere,2)
  const people=seats.map(seat=>{
    const i=seat.id
    const pick=(palette,seed)=>new Color(palette[Math.floor(Math.abs(Math.sin(seed)*13971.58)%1*palette.length)])
    const skin=pick(skinTones,5.17*i+12)
    const jacket=pick(jackets,9.3*i+36)
    const pants=pick(trousers,14.7*i+8)
    const hairColor=pick(hairColors,3.57*i+1)
    torso.setColorAt(i,jacket)
    hips.setColorAt(i,pants)
    head.setColorAt(i,skin)
    hair.setColorAt(i,hairColor)
    nose.setColorAt(i,skin.clone().multiplyScalar(.87))
    smile.setColorAt(i,skin.clone().multiplyScalar(.36))
    for(let side=0;side<2;side++){
      sleeves.setColorAt(i*2+side,jacket)
      forearms.setColorAt(i*2+side,skin)
      hands.setColorAt(i*2+side,skin)
      shoes.setColorAt(i*2+side,new Color('#211c1b'))
      eyes.setColorAt(i*2+side,new Color('#271e1a'))
      legs.setColorAt(i*4+side*2,pants)
      legs.setColorAt(i*4+side*2+1,pants)
    }
    return {seat,sine:Math.sin(seat.yaw),cosine:Math.cos(seat.yaw),
      build:.86+.24*Math.abs(Math.sin(i*3.43+2)),phase:i*2.39996}
  })
  function local(person,x,y,z,target){
    const {seat,sine,cosine}=person
    return target.set(seat.pos.x+x*cosine+z*sine,seat.pos.y+y,seat.pos.z-x*sine+z*cosine)
  }
  function ellipsoid(mesh,index,person,x,y,z,width,height,depth){
    local(person,x,y,z,transform.position)
    transform.rotation.set(0,person.seat.yaw,0)
    transform.scale.set(width,height,depth)
    transform.updateMatrix()
    mesh.setMatrixAt(index,transform.matrix)
  }
  function segment(mesh,index,person,start,end,radius){
    local(person,...start,transform.position)
    local(person,...end,point)
    direction.subVectors(point,transform.position)
    transform.position.addScaledVector(direction,.5)
    const length=direction.length()
    transform.quaternion.setFromUnitVectors(up,direction.normalize())
    transform.scale.set(radius*2,length*.62,radius*2)
    transform.updateMatrix()
    mesh.setMatrixAt(index,transform.matrix)
  }

  function pose(person,winner,time,cheer,reduced,cue){
    const {seat,build,phase}=person
    const i=seat.id
    const isWinner=winner?.id===i
    const nearby=winner&&seat.s===winner.s&&seat.pos.distanceToSquared(winner.pos)<24500
    const blend=isWinner?cheer:0
    const gesture=isWinner?cue:null
    const bounce=gesture&&!reduced?1.3*Math.sin(time*7)*gesture.party:0
    const breath=reduced?0:.62*Math.sin(time*1.7+phase)
    const step=-27*blend
    const sidestep=(gesture?.winnerX??0)*blend
    const base=21+8*blend+bounce
    const shoulder=base+15*build
    const z=2+step
    const headY=shoulder+7*build+breath
    segment(torso,i,person,[sidestep,base,z],[sidestep,shoulder,z-.4],6.1*build)
    ellipsoid(hips,i,person,sidestep,base-1,z,7*build,4.7,4.9)
    ellipsoid(head,i,person,sidestep,headY,z-.8,4.65*build,5.8*build,4.65*build)
    ellipsoid(hair,i,person,sidestep,headY+2.1,z+.35,4.84*build,4.3*build,4.45*build)
    ellipsoid(nose,i,person,sidestep,headY-.5,z-5.2*build,1.05,1.12,1.08)

    ellipsoid(smile,i,person,sidestep,headY-2.15,z-4.99*build,1+blend*.18,1+blend*.85,1)

    for(let side=0;side<2;side++){
      const sign=side?1:-1
      const sideIndex=i*2+side
      const hip=[sidestep+sign*4.3,base,z]
      const knee=[sidestep+sign*4.3,19-4*blend,-16-11*blend]
      const ankle=[sidestep+sign*(4.7+blend),2.6,-17-10*blend]
      segment(legs,i*4+side*2,person,hip,knee,2.6*build)
      segment(legs,i*4+side*2+1,person,knee,ankle,2.1*build)
      ellipsoid(shoes,sideIndex,person,ankle[0],1.85,ankle[2]-1.5,2.45,1.75,4.1)
      ellipsoid(eyes,sideIndex,person,sidestep+sign*1.75,headY+.1,z-4.9*build,.53,.53,.4)
      const joint=[sidestep+sign*6.7*build,shoulder-1,z]
      const clap=nearby&&!isWinner&&!reduced?cheer:0
      const opening=1.55+2.3*(.5+.5*Math.cos(time*10+phase))
      const wave=reduced?0:Math.sin(time*7+side*1.7)
      let elbow=[sidestep+sign*(8.1+6.4*blend-.9*clap),
        shoulder-8+19*blend+5*clap,z-2-5*clap]
      const palm=[sidestep+sign*(6+12*blend+(opening-6)*clap),
        shoulder-12+34*blend+12*clap+3*blend*wave,z-10-4*clap]
      if(gesture){
        const {handoff,hug,party,approach,side,jesusX,giftX,giftY,giftZ}=gesture
        const carrying=handoff===0?.72*easeHands(Math.max(0,(approach-.78)/.22)):.72+.28*handoff
        palm[0]=(sidestep+sign*7)*(1-carrying)+(giftX+sign*5.5)*carrying
        palm[1]=shoulder-9+(giftY-shoulder+9)*carrying
        palm[2]=z-4+(giftZ-z+4)*carrying
        if(sign!==side){
          palm[0]+=(jesusX+side*3-palm[0])*hug*handoff
          palm[1]+=(shoulder+1.8-palm[1])*hug
          palm[2]+=(z+2-palm[2])*hug
          palm[0]+=(sidestep+sign*13-palm[0])*party
          palm[1]+=(shoulder+12+wave*2-palm[1])*party
        }else{
          palm[0]+=(giftX-side*4.7-palm[0])*party
          palm[1]+=(giftY-2-palm[1])*party
          palm[2]+=5*party
        }
        const bend=bendArm(joint,palm,[sign*.62,-1,.25],10.3*build,10.1*build)
        elbow=bend.elbow.toArray()
        palm.splice(0,3,...bend.hand.toArray())
      }
      segment(sleeves,sideIndex,person,joint,elbow,2.12*build)
      segment(forearms,sideIndex,person,elbow,palm,1.49*build)
      ellipsoid(hands,sideIndex,person,...palm,1.65,2.05,1.65)
    }
  }

  // Every seated pose starts with fully populated instance buffers. For most
  // people, breathing only changes the vertical translation of the face.
  for(const person of people)pose(person,null,0,0,true,null)
  const faces=[head,hair,nose,eyes,smile]
  const breathingParts=parts.filter(({mesh})=>faces.includes(mesh)).map(({mesh,perPerson})=>{
    const matrix=mesh.instanceMatrix
    const restY=Float32Array.from({length:mesh.count},(_,i)=>matrix.array[i*16+13])
    return {matrix,perPerson,restY}
  })
  const bodyParts=parts.filter(({mesh})=>!faces.includes(mesh))
  const breath=new Float32Array(count)
  let lastWinner=null,lastTime=-1,lastCheer=-1,lastReduced,celebrants=[]

  function updateBody(person,winner,time,cheer,reduced,cue){
    pose(person,winner,time,cheer,reduced,cue)
    for(const {mesh,perPerson} of bodyParts){
      const size=perPerson*16
      mesh.instanceMatrix.addUpdateRange(person.seat.id*size,size)
      mesh.instanceMatrix.needsUpdate=true
    }
  }

  return function renderAudience(time,winner,cheer,reduced,cue){
    if(lastWinner===winner&&time===lastTime&&cheer===lastCheer&&reduced===lastReduced)return
    if(lastWinner!==winner){
      for(const person of celebrants)updateBody(person,null,0,0,true,null)
      celebrants=winner?people.filter(({seat})=>seat.s===winner.s&&seat.pos.distanceToSquared(winner.pos)<24500):[]
      lastWinner=winner
    }
    lastTime=time
    lastCheer=cheer
    lastReduced=reduced
    for(const {seat,phase} of people)breath[seat.id]=reduced?0:.62*Math.sin(time*1.7+phase)
    for(const {matrix,perPerson,restY} of breathingParts){
      for(let i=0;i<restY.length;i++)matrix.array[i*16+13]=restY[i]+breath[Math.floor(i/perPerson)]
      matrix.needsUpdate=true
    }
    for(const person of celebrants)updateBody(person,winner,time,cheer,reduced,cue)
  }
}
