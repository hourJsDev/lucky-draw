import {
  BoxGeometry, CapsuleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, SphereGeometry
} from 'three'
import {stageDeck} from './stage.js'

export const podium={x:92,z:-432,y:stageDeck.top+51,width:84,height:53,faceZ:-425}
export const mcStart={x:62,z:-354,y:stageDeck.top,yaw:Math.PI}

export function createMcScene(world){
  const platform=new Group()
  const avatar=new Group()
  const podiumModel=new Group()
  platform.add(avatar,podiumModel)
  world.add(platform)
  platform.visible=false

  const materials=Object.fromEntries(Object.entries({
    jacket:'#9c2d48',lapel:'#602036',shirt:'#f7ecd6',gold:'#eac27d',skin:'#bd865f',
    hair:'#302426',eye:'#262025',trousers:'#263247',shoe:'#1a1d25',mic:'#252937',
    pedestal:'#172b38',panel:'#11212b'
  }).map(([name,color])=>[name,new MeshStandardMaterial({color,roughness:name==='gold'?.4:.78})]))
  const unitBox=new BoxGeometry(1,1,1)
  const sphere=new SphereGeometry(1,12,9)
  const limb=new CapsuleGeometry(.5,1,4,8)

  function shape(parent,geometry,material,x,y,z,w,h,d){
    const mesh=new Mesh(geometry,materials[material])
    mesh.position.set(x,y,z)
    mesh.scale.set(w,h,d)
    parent.add(mesh)
    return mesh
  }

  shape(podiumModel,unitBox,'pedestal',podium.x,stageDeck.top+2,podium.z,59,4,28)
  shape(podiumModel,unitBox,'pedestal',podium.x,stageDeck.top+25,podium.z,26,46,17)
  shape(podiumModel,unitBox,'gold',podium.x,stageDeck.top+24,podium.z+8.9,4,38,1.2)
  shape(podiumModel,unitBox,'gold',podium.x,podium.y,podium.z,podium.width+5,podium.height+5,12)
  shape(podiumModel,unitBox,'panel',podium.x,podium.y,podium.z+.8,podium.width,podium.height,12)
  const glowRail=new Mesh(new BoxGeometry(podium.width-12,.9,.4),new MeshBasicMaterial({color:'#79ddd5'}))
  glowRail.position.set(podium.x,podium.y-23,podium.faceZ-.05)
  podiumModel.add(glowRail)

  const body=new Group()
  avatar.add(body)
  shape(body,limb,'jacket',0,42,0,21,13,11)
  shape(body,sphere,'trousers',0,31,0,9.6,5.8,5.4)
  shape(body,unitBox,'shirt',0,48,5.2,8.4,15,1.65)
  for(const side of [-1,1]){
    const lapel=shape(body,unitBox,'lapel',side*3.7,46.6,6.3,2.6,15,1.6)
    lapel.rotation.z=side*-.24
  }
  const tie=shape(body,unitBox,'gold',0,47.1,6.75,2.1,10.7,1.2)
  tie.rotation.z=.04
  shape(body,sphere,'skin',0,58.4,.45,6.3,7.6,5.7)
  shape(body,sphere,'hair',0,62.1,-.7,6.5,5.6,5.35)
  shape(body,sphere,'skin',0,58.4,5.7,1.16,1.5,1)
  for(const side of [-1,1])shape(body,sphere,'eye',side*2.25,59.5,5.48,.64,.72,.45)

  const steps=[]
  for(const side of [-1,1]){
    const hip=new Group(),knee=new Group(),shoulder=new Group()
    hip.position.set(side*4.65,31,0)
    knee.position.y=-14.6
    shoulder.position.set(side*10.5,48.6,0)
    body.add(hip,shoulder)
    hip.add(knee)
    shape(hip,limb,'trousers',0,-7.5,0,6.7,8,6.45)
    shape(knee,limb,'trousers',0,-5.9,0,5.75,7.7,5.7)
    shape(knee,sphere,'shoe',0,-13.9,2.21,3.55,2.25,5.4)
    shape(shoulder,limb,'jacket',0,-5.1,0,6,6.1,5.8)
    if(side<0){
      shape(shoulder,limb,'jacket',0,-13.4,.7,5.5,4.65,5.4)
      shape(shoulder,sphere,'skin',0,-18.5,1,2.85,3.6,2.65)
    }else{
      const forearm=shape(shoulder,limb,'jacket',-1.5,-9.14,5.33,5.55,6,5.55)
      forearm.rotation.x=-1.8
      forearm.rotation.z=-.38
      shape(shoulder,sphere,'skin',-3.6,-7.5,10.4,2.85,3.4,2.65)
      const mic=shape(shoulder,new CylinderGeometry(1,1,1,8),'mic',-3.95,-5,10.42,1.19,7.5,1.19)
      mic.rotation.x=-.34
      shape(shoulder,sphere,'mic',-3.95,-1.6,9.23,1.72,1.86,1.72)
    }
    steps.push({hip,knee,shoulder,side})
  }

  return {
    show(enabled){
      platform.visible=enabled
      avatar.visible=false
    },
    pose(player){
      avatar.visible=!!player
      if(!player)return
      const {x,y,z,facing,stride,pace,jumping}=player
      avatar.position.set(x,y,z)
      avatar.rotation.y=facing
      body.position.y=(1-Math.cos(stride*2))*.65*pace
      for(const {hip,knee,shoulder,side} of steps){
        const swing=Math.sin(stride)*side*pace
        hip.rotation.x=jumping?-.39*side-.17:swing*.59
        knee.rotation.x=jumping?.6:Math.max(0,-swing)*.82
        shoulder.rotation.x=side<0?-swing*.48:-.21-swing*.12
      }
    }
  }
}
