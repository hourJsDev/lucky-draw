import {bendArm} from './arm-pose.js'
import {
  AdditiveBlending, CanvasTexture, MeshBasicMaterial, PointLight, Sprite, SpriteMaterial,
  BoxGeometry, CapsuleGeometry, ConeGeometry, Group, Mesh, MeshStandardMaterial,
  SphereGeometry, TorusGeometry, Vector3
} from 'three'

const ease=value=>{
  const t=Math.min(1,Math.max(0,value))
  return t*t*(3-2*t)
}

// Both characters and the box use the same time and seat-local coordinates.
export function giftCue(elapsed,seat,reduced){
  const t=reduced?6:elapsed
  const side=seat.s===2?-1:1
  const approach=ease(t/1.65)
  const handoff=ease((t-1.58)/.68)
  const hug=ease((t-2.4)/.5)*(1-ease((t-3.55)/.44))
  const party=ease((t-3.9)/.5)
  const winnerX=side*(16-7*hug)
  const jesusX=side*(-56+55*approach+3*hug-10*party)
  const giftX=jesusX*(1-handoff)+(winnerX+side*(8*hug+12*party))*handoff
  const giftY=35+handoff*(1+party*(9+1.3*Math.sin(t*5)*(reduced?0:1)))
  return {t,side,approach,handoff,hug,party,winnerX,jesusX,giftX,giftY,giftZ:-35, reduced}
}

export function createGiftScene(world){
  const scene=new Group()
  const jesus=new Group()
  const gift=new Group()
  scene.add(jesus,gift)
  world.add(scene)

  const sphere=new SphereGeometry(1,18,12)
  const capsule=new CapsuleGeometry(.5,1,4,10)
  const vertical=new Vector3(0,1,0)
  const axis=new Vector3()
  const materials={
    linen:'#fff0d1',fold:'#dfcaab',sash:'#bb343a',skin:'#bc815c',hair:'#36241d',
    sandal:'#613d29',eyes:'#231912',paper:'#be203c',ribbon:'#f6ce66'
  }
  const palette=Object.fromEntries(Object.entries(materials).map(([name,color])=>
    [name,new MeshStandardMaterial({color,roughness:name==='ribbon'?.46:.83})]
  ))
  function mesh(parent,geometry,material){
    const item=new Mesh(geometry,palette[material])
    parent.add(item)
    return item
  }
  function ellipsoid(parent,material,x,y,z,sx,sy,sz){
    const item=mesh(parent,sphere,material)
    item.position.set(x,y,z)
    item.scale.set(sx,sy,sz)
    return item
  }

  const robe=mesh(jesus,new ConeGeometry(10.5,35,24), 'linen')
  robe.position.y=19.4
  robe.scale.z=.67
  ellipsoid(jesus,'linen',0,32.5,0,7.2,10,5.1)
  const sash=ellipsoid(jesus,'sash',.2,28.3,-3.7,2.65,13,1.41)
  sash.rotation.z=-.52
  for(const side of [-1,1]){
    const edge=ellipsoid(jesus,'ribbon',sash.position.x+side*1.78,28.3,-4.42,.35,12.1,.63)
    edge.rotation.z=sash.rotation.z
  }
  const hem=mesh(jesus,new TorusGeometry(10,.47,8,36),'ribbon')
  hem.rotation.x=Math.PI/2
  hem.scale.y=.67
  hem.position.y=2.7
  ellipsoid(jesus,'fold',0,22,-4.1,7.9,1.5,1.62)
  const head=new Group()
  head.position.y=46.7
  jesus.add(head)
  ellipsoid(head,'hair',0,.5,1.4,6.15,7.6,5.2)
  for(const side of [-1,1])ellipsoid(head,'hair',side*4.4,-2.8,1.45,2.25,6.9,3.65)
  ellipsoid(head,'skin',0,0,-1.4,4.9,6,4.45)
  ellipsoid(head,'hair',0,3.6,-1.1,5,3.6,4.6)
  ellipsoid(head,'hair',0,-3.9,-3.2,3.6,3.4,2.55)
  ellipsoid(head,'skin',0,-.6,-5.9,1,1.34,.8)
  for(const side of [-1,1])ellipsoid(head,'eyes',side*1.8,.84,-5.2,.52,.57,.45)
  const halo=new Group()
  halo.position.set(0,49,6.5)
  jesus.add(halo)
  const gildedLight=new MeshBasicMaterial({color:'#fff0a2'})
  for(const [radius,tube] of [[9.7,.36],[11,.18]]){
    halo.add(new Mesh(new TorusGeometry(radius,tube,8,60),gildedLight))
  }
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6
    const ray=new Mesh(new BoxGeometry(.36,i%3===0?3.2:1.8,.3),gildedLight)
    ray.position.set(-Math.sin(angle)*13.6,Math.cos(angle)*13.6,0)
    ray.rotation.z=angle
    halo.add(ray)
  }
  const lightTexture=document.createElement('canvas')
  lightTexture.width=lightTexture.height=96
  const pen=lightTexture.getContext('2d')
  const glowFill=pen.createRadialGradient(48,48,1,48,48,48)
  glowFill.addColorStop(0,'#ffd395a0')
  glowFill.addColorStop(.32,'#ffdc7768')
  glowFill.addColorStop(1,'#ffad2600')
  pen.fillStyle=glowFill
  pen.fillRect(0,0,96,96)
  const glow=new Sprite(new SpriteMaterial({
    map:new CanvasTexture(lightTexture),blending:AdditiveBlending,transparent:true,depthWrite:false,opacity:.73
  }))
  glow.scale.set(45,45,1)
  glow.position.z=2.2
  halo.add(glow)
  const blessing=new PointLight('#ffd79b',1450,82,2)
  blessing.position.set(0,45,-21)
  jesus.add(blessing)
  const feet=[-1,1].map(side=>ellipsoid(jesus,'sandal',side*3.2,1,-2,2.8,1.6,4.25))
  const arms=[-1,1].map(()=>({
    sleeve:mesh(jesus,capsule,'linen'),
    forearm:mesh(jesus,capsule,'linen'),
    hand:ellipsoid(jesus,'skin',0,0,0,1.75,2,1.65)
  }))

  function box(material,x,y,z,sx,sy,sz){
    const item=mesh(gift,new BoxGeometry(sx,sy,sz),material)
    item.position.set(x,y,z)
  }
  box('paper',0,0,0,12,10,10)
  box('paper',0,5.05,0,12.7,1.9,10.7)
  box('ribbon',0,.75,0,2.2,10.7,10.8)
  box('ribbon',0,5.45,0,12.8,1.25,2)
  for(const side of [-1,1]){
    const bow=mesh(gift,new TorusGeometry(2.05,.55,7,18),'ribbon')
    bow.position.set(side*2.25,7.3,0)
    bow.rotation.set(.45,0,side*.52)
    bow.scale.y=.62
  }
  ellipsoid(gift,'ribbon',0,6.25,0,1.35,.98,1.04)

  function link(item,start,end,radius){
    axis.subVectors(end,start)
    item.position.copy(start).addScaledVector(axis,.5)
    item.quaternion.setFromUnitVectors(vertical,axis.clone().normalize())
    item.scale.set(2*radius,axis.length()*.63,2*radius)
  }

  return function renderGiftScene(seat,cue,opacity=1){
    scene.visible=!!cue
    if(!cue)return
    for(const material of Object.values(palette)){
      material.opacity=opacity
      material.transparent=opacity<1
      material.depthWrite=opacity>=1
    }
    gildedLight.transparent=opacity<1
    gildedLight.depthWrite=opacity>=1
    gildedLight.opacity=opacity
    scene.position.copy(seat.pos)
    scene.rotation.y=seat.yaw
    const {t,side,approach,handoff,hug,party,winnerX,jesusX,giftX,giftY,giftZ,reduced}=cue
    const gait=reduced?0:Math.sin(t*12)*(1-approach)
    jesus.position.set(jesusX,Math.abs(gait)*1.1,-27+9*(1-approach)+4*hug)
    jesus.rotation.y=side*(-.49*(1-approach)-.58*hug)
    head.rotation.y=-side*.21*(1-party)
    head.rotation.z=-side*.14*hug
    feet.forEach((foot,i)=>{
      foot.position.z=-2+(i?1:-1)*gait*3.8
      foot.position.y=1+Math.max(0,(i?1:-1)*gait)*1.5
    })
    gift.position.set(giftX,giftY,giftZ+5*party)
    gift.rotation.y=.16*(1-handoff)-side*.18*party
    gift.rotation.z=.16*party
    glow.material.opacity=(reduced?.73:.72+.11*Math.sin(t*1.7))*opacity
    blessing.intensity=(1350+430*(hug+party))*opacity
    // Animate the sleeves from the gift-carrying pose into the embrace.
    for(let i=0;i<2;i++){
      const sign=i?1:-1
      const {sleeve,forearm,hand}=arms[i]
      const shoulder=new Vector3(sign*6.4,36.5,0)
      const carryX=(giftX-jesusX)*Math.cos(jesus.rotation.y)-Math.sin(jesus.rotation.y)*(giftZ-jesus.position.z)
      const carryZ=(giftX-jesusX)*Math.sin(jesus.rotation.y)+Math.cos(jesus.rotation.y)*(giftZ-jesus.position.z)
      const palm=new Vector3(carryX+sign*5.4,giftY-2,carryZ)
      palm.lerp(new Vector3(sign*7.4,27,-2),handoff)
      palm.lerp(new Vector3((winnerX-jesusX)*.92+sign*3,37+sign*2,-2+sign*4),hug)
      const wave=reduced?0:Math.sin(t*6+i*.5)
      palm.lerp(new Vector3(sign*13.4,49+2*wave,-4),party)
      const bend=bendArm(shoulder.toArray(),palm.toArray(),[sign*.75,-1,.25],10.8,10.2)
      link(sleeve,shoulder,bend.elbow,2.85)
      link(forearm,bend.elbow,bend.hand,2.25)
      hand.position.copy(bend.hand)
    }
  }
}
