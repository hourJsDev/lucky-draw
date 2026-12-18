import {createChristmasRoom} from './christmas-room.js'
import {createGiftScene,giftCue} from './gift-scene.js'
import {createAudience} from './audience.js'
import {
  WebGLRenderer, Scene, PerspectiveCamera, Matrix4, Object3D, InstancedMesh,
  Mesh, MeshStandardMaterial, MeshBasicMaterial, Color, BoxGeometry,
  PlaneGeometry, CanvasTexture, SRGBColorSpace,
  HemisphereLight, DirectionalLight, SpotLight, Vector3, FogExp2,
  AdditiveBlending, ExtrudeGeometry, Shape, Sprite, SpriteMaterial,
  Points, PointsMaterial, BufferGeometry, Float32BufferAttribute, RepeatWrapping
} from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const sectionColors = ['#176c50', '#9c253c', '#285c95']
const spentColor = '#343944'
const goldColor = '#ffc86e'

export function createAuditorium(canvas, seats, onAvailability) {
  let renderer
  try {
    renderer = new WebGLRenderer({canvas, alpha: true, antialias: true})
  } catch {
    return null
  }

  let available = true
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    available = false
    onAvailability()
  })
  canvas.addEventListener('webglcontextrestored', () => {
    available = true
    onAvailability()
  })

  const world = new Scene()
  const lightRoom=createChristmasRoom(world)
  const view = new PerspectiveCamera()
  const framing = new Matrix4()
  const transform = new Object3D()
  const color = new Color()
  let width, height, appearance = ''
  world.fog = new FogExp2('#0b2424', .00025)

  world.add(new HemisphereLight('#ffecd1', '#385971', 2.05))
  const key = new DirectionalLight('#fff0cf', 2.35)
  key.position.set(-440, 570, 320)
  world.add(key)
  const rim = new DirectionalLight('#8bd1ff', 1.55)
  rim.position.set(510, 240, -600)
  world.add(rim)
  const spot = new SpotLight('#ffd28a', 125000, 640, .49, .73)
  spot.visible = false
  world.add(spot, spot.target)

  const fabric=document.createElement('canvas')
  fabric.width=fabric.height=32
  const weave=fabric.getContext('2d')
  for(let y=0;y<32;y++){
    for(let x=0;x<32;x++){
      const thread=138+25*Math.sin(x*Math.PI*.5)+18*Math.cos(y*Math.PI*.5+x*Math.PI)
      weave.fillStyle='rgb('+[thread,thread,thread].join(',')+')'
      weave.fillRect(x,y,1,1)
    }
  }
  const bump=new CanvasTexture(fabric)
  bump.wrapS=bump.wrapT=RepeatWrapping
  bump.repeat.set(5,5)
  const cloth = new MeshStandardMaterial({roughness: .86,bumpMap:bump,bumpScale:.36})
  const welt = new MeshStandardMaterial({roughness: .74,bumpMap:bump,bumpScale:.25})
  const timber = new MeshStandardMaterial({color: '#533020', roughness: .43})
  const metal = new MeshStandardMaterial({color: '#313538', roughness: .43, metalness: .67})
  const trim = new MeshStandardMaterial({roughness: .33, metalness: .43})
  const rounded = (x,y,z,r) => new RoundedBoxGeometry(x,y,z,2,r)
  function part(geometry, material, offsets, colored = false) {
    const instances = new InstancedMesh(geometry, material, seats.length * offsets.length)
    seats.forEach((seat, i) => offsets.forEach(([x,y,z,tilt=0], j) => {
      transform.position.set(x,y,z).applyAxisAngle(up,seat.yaw).add(seat.pos)
      transform.rotation.set(tilt,seat.yaw,0,'YXZ')
      transform.updateMatrix()
      instances.setMatrixAt(i*offsets.length+j,transform.matrix)
      if(colored)instances.setColorAt(i*offsets.length+j,color.set(sectionColors[seat.s]))
    }))
    world.add(instances)
    return {instances, count: offsets.length}
  }
  const up = new Vector3(0,1,0)
  const upholstery = [
    part(rounded(30,34,7,3.2),cloth,[[0,25,7,-.11]],true),
    part(rounded(29,7,26,3.3),cloth,[[0,13,-8]],true),
    part(rounded(26,28,2.4,1.1),welt,[[0,25,10,-.11],[0,25,4,-.11]],true)
  ]
  const brass = part(rounded(17,12,1.1,.53),trim,[[0,25,12.4],[0,25,1.6]],true)
  part(rounded(4,4,28,1.7),timber,[[-16,20,-7],[16,20,-7]])
  part(rounded(3.2,16,3.6,1.4),metal,[[-14,8,-16],[14,8,-16],[-14,8,7],[14,8,7]])
  part(rounded(31,3.2,4,1.4),metal,[[0,10,-17]])
  part(rounded(7,1.5,7,.65),metal,[[-14,1,-16],[14,1,-16],[-14,1,7],[14,1,7]])

  const numeralPlane = new PlaneGeometry(15.2,10.4)
  for(let number=1;number<=16;number++){
    const matches = seats.filter(seat=>seat.j===number-1)
    if(!matches.length)continue
    const tile = document.createElement('canvas')
    tile.width=128
    tile.height=88
    const pen=tile.getContext('2d')
    pen.fillStyle='#191916'
    pen.beginPath()
    pen.roundRect(0,0,128,88,18)
    pen.fill()
    pen.font='bold 65px Arial'
    pen.textAlign='center'
    pen.textBaseline='middle'
    pen.fillStyle='#fff4ce'
    pen.fillText(number,64,47)
    const map=new CanvasTexture(tile)
    map.colorSpace=SRGBColorSpace
    const labels=new InstancedMesh(numeralPlane,new MeshBasicMaterial({map,alphaTest:.5,toneMapped:false}),matches.length*2)
    matches.forEach((seat,i)=>{
      for(const side of [0,1]){
        transform.position.set(0,25,side?.98:13.02).applyAxisAngle(up,seat.yaw).add(seat.pos)
        transform.rotation.set(0,seat.yaw+side*Math.PI,0)
        transform.updateMatrix()
        labels.setMatrixAt(i*2+side,transform.matrix)
      }
    })
    world.add(labels)
  }

  const architecture=new MeshStandardMaterial({color:'#192a2d',roughness:.83})
  const stageWood=new MeshStandardMaterial({color:'#683223',roughness:.54})
  const lightStrips=sectionColors.map(value=>new MeshBasicMaterial({color:new Color(value).multiplyScalar(1.8)}))
  function box(x,y,z,material,px,py,pz,yaw=0){
    const mesh=new Mesh(new BoxGeometry(x,y,z),material)
    mesh.position.set(px,py,pz)
    mesh.rotation.y=yaw
    world.add(mesh)
    return mesh
  }
  for(let section=0;section<3;section++){
    for(let row=0;row<6;row++){
      const line=seats.filter(seat=>seat.s===section&&seat.r===row)
      if(!line.length)continue
      const first=line[0].pos, last=line.at(-1).pos
      const center=first.clone().add(last).multiplyScalar(.5)
      const yaw=-Math.atan2(last.z-first.z,last.x-first.x)
      const span=first.distanceTo(last)+41
      const depth=section===1?70:64
      box(span,16,depth,architecture,center.x,center.y-8,center.z-4,yaw)
      box(span,1.1,1.3,lightStrips[section],center.x+Math.sin(yaw)*26,center.y-3,center.z+Math.cos(yaw)*26,yaw)
    }
  }

  const stage=new Object3D()
  world.add(stage)
  stage.add(box(550,118,142,stageWood,0,-69,-332))
  stage.add(box(551,2,143,new MeshStandardMaterial({color:'#4c2522',roughness:.7}),0,-10,-332))
  const stageEdge=new MeshBasicMaterial({color:'#ffd48b'})
  for(let i=-8;i<=8;i++)stage.add(box(3.5,3.5,2,stageEdge,i*29,-15,-260))

  const particleTile=document.createElement('canvas')
  particleTile.width=particleTile.height=32
  const particlePen=particleTile.getContext('2d')
  const falloff=particlePen.createRadialGradient(16,16,0,16,16,16)
  falloff.addColorStop(0,'#fff')
  falloff.addColorStop(.28,'#fff9')
  falloff.addColorStop(1,'#fff0')
  particlePen.fillStyle=falloff
  particlePen.fillRect(0,0,32,32)
  const particleMap=new CanvasTexture(particleTile)
  // Center the cross on the stage. Keep the same model visible in the lobby and orbit.
  const cross=new Object3D()
  cross.position.set(0,-11,-370)
  const profile=new Shape()
  const vertices=[[-4.5,0],[4.5,0],[4.5,36],[22,36],[22,45],[4.5,45],
    [4.5,63],[-4.5,63],[-4.5,45],[-22,45],[-22,36],[-4.5,36]]
  vertices.forEach(([x,y],i)=>i?profile.lineTo(x,y):profile.moveTo(x,y))
  profile.closePath()
  const crossBody=new Mesh(new ExtrudeGeometry(profile,{
    depth:5,bevelEnabled:true,bevelThickness:1.2,bevelSize:1.05,bevelSegments:3
  }),[
    new MeshStandardMaterial({color:'#fff2b5',emissive:'#ffbd52',emissiveIntensity:.95,roughness:.38}),
    new MeshStandardMaterial({color:'#a96f24',emissive:'#aa6a1b',emissiveIntensity:.3,metalness:.64,roughness:.33})
  ])
  cross.add(crossBody)
  const base=new Mesh(rounded(30,4,16,1.5),new MeshStandardMaterial({color:'#bb7e3d',metalness:.5,roughness:.42}))
  base.position.set(0,0,2.5)
  cross.add(base)
  const crossGlow=new Sprite(new SpriteMaterial({
    map:particleMap,color:'#ffd27d',blending:AdditiveBlending,transparent:true,depthWrite:false,opacity:.62
  }))
  crossGlow.scale.set(111,100,1)
  crossGlow.position.set(0,40,4)
  cross.add(crossGlow)
  world.add(cross)

  const flakes=new Float32BufferAttribute(new Float32Array(180*3),3)
  const cloud=new Points(new BufferGeometry().setAttribute('position',flakes),new PointsMaterial({
    map:particleMap,color:'#fff2d3',size:8,transparent:true,opacity:.6,depthWrite:false
  }))
  cloud.frustumCulled=false
  world.add(cloud)

  const renderAudience=createAudience(world,seats)
  const renderGiftScene=createGiftScene(world)

  function updateColors(won, selected, active, closeup){
    const signature=[won.join(','),selected?.id,active,closeup].join('/')
    if(appearance===signature)return
    appearance=signature
    const prior=new Set(won)
    seats.forEach((seat,i)=>{
      const highlighted=selected?.id===seat.id
      const dim=active>=0&&active!==3&&active!==seat.s
      color.set(highlighted?goldColor:prior.has(seat.id)?spentColor:sectionColors[seat.s])
      if(!highlighted)color.multiplyScalar(closeup?.28:dim?.76:1)
      for(const {instances,count} of upholstery){
        for(let j=0;j<count;j++)instances.setColorAt(i*count+j,color)
      }
      color.set(highlighted?'#ffcf76':'#aa8350')
      if(!highlighted)color.multiplyScalar(closeup?.27:dim?.67:1)
      for(let j=0;j<brass.count;j++)brass.instances.setColorAt(i*brass.count+j,color)
    })
    for(const {instances} of [...upholstery,brass])instances.instanceColor.needsUpdate=true
  }

  return {
    get available(){return available},
    resize(w,h){
      width=w
      height=h
      renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt(2400000/(w*h))))
      renderer.setSize(w,h,false)
    },
    render(camera, won, selected, active, dx=0, dy=0, time=0, closeup=false,celebrating=false,reduced=false){
      if(!available)return
      updateColors(won,selected,active,closeup)
      const cheer=celebrating?(reduced?1:Math.min(1,Math.max(0,(time-20)/.65))):0
      const cue=celebrating&&selected?giftCue(Math.max(0,time-20),selected,reduced):null
      renderAudience(time,celebrating?selected:null,cheer,reduced,cue)
      renderGiftScene(selected,cue)
      const drawing=!!selected
      lightRoom(time,reduced)
      crossGlow.material.opacity=reduced?.62:.62+.11*Math.sin(time*1.7)
      key.intensity=drawing&&!closeup?2.1:2.35
      rim.intensity=drawing&&!closeup?1.87:1.55
      spot.visible=drawing
      cloud.visible=drawing && time>0
      if(cloud.visible){
        for(let i=0;i<flakes.count;i++){
          flakes.setXYZ(i,i*193%1870-935+17*Math.sin(time+i),360-(i*53+time*(12+i%24))%515,i*137%1260-660)
        }
        flakes.needsUpdate=true
      }
      if(selected){
        spot.target.position.copy(selected.pos)
        spot.position.copy(selected.pos).add(new Vector3(-46,200,70))
        spot.intensity=110000+18500*Math.sin(time*4)
      }
      const sx=Math.min(width/1390,height/780)
      const sy=Math.min(height/820,sx*1.21)
      // Apply the same framing as the HUD so the beams track the 3D chair.
      framing.set(1440*sx/width,0,0,2*dx*sx/width,
        0,820*sy/height,0,-.08+2*(45-dy)*sy/height,
        0,0,1,0,0,0,0,1)
      view.position.copy(camera.position)
      view.quaternion.copy(camera.quaternion)
      view.projectionMatrix.multiplyMatrices(framing,camera.projectionMatrix)
      view.projectionMatrixInverse.copy(view.projectionMatrix).invert()
      renderer.render(world,view)
    }
  }
}
