import {createChristmasRoom} from './christmas-room.js'
import {createGiftScene,giftCue} from './gift-scene.js'
import {createAudience} from './audience.js'
import {createVenue,room} from './venue.js'
import {createStage} from './stage.js'
import {createMcScene} from './mc-scene.js'
import {roundedRect} from './canvas-path.js'
import {createMobileResolution} from './mobile-resolution.mjs'
import {
  WebGLRenderer, Scene, PerspectiveCamera, Matrix4, Object3D, InstancedMesh,
  Mesh, MeshStandardMaterial, MeshBasicMaterial, Color, BoxGeometry,
  PlaneGeometry, CanvasTexture, SRGBColorSpace,
  HemisphereLight, DirectionalLight, SpotLight, Vector3, FogExp2,
  AdditiveBlending, ExtrudeGeometry, Shape, Sprite, SpriteMaterial,
  Points, PointsMaterial, BufferGeometry, Float32BufferAttribute, RepeatWrapping
} from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

const seatBlue = '#235477'
const spentColor = '#343944'
const goldColor = '#ffc86e'

export function createAuditorium(canvas, seats, rearWall, onAvailability,{lightGraphics,touch}) {
  let renderer
  try {
    renderer = new WebGLRenderer({canvas, alpha: true, antialias: !lightGraphics})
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
  const venue=createVenue(world)
  const decorations=createChristmasRoom(world,lightGraphics)
  venue.resize(rearWall)
  decorations.resize(rearWall)
  const view = new PerspectiveCamera()
  const framing = new Matrix4()
  const transform = new Object3D()
  const color = new Color()
  let width, height, appearance = ''
  const mobileResolution=touch?createMobileResolution():null
  let bufferWidth,bufferHeight,bufferRatio
  function resizeBuffer(){
    const pixels=lightGraphics?650000:2400000
    const ratio=mobileResolution?.ratio(width,height,devicePixelRatio)??
      Math.min(devicePixelRatio,lightGraphics?1.1:Infinity,Math.sqrt(pixels/(width*height)))
    if(width===bufferWidth&&height===bufferHeight&&ratio===bufferRatio)return
    renderer.setDrawingBufferSize(width,height,ratio)
    bufferWidth=width
    bufferHeight=height
    bufferRatio=ratio
  }
  world.fog = new FogExp2('#c4c0af', .00014)

  world.add(new HemisphereLight('#fff5e8', '#706758', 1.65))
  const key = new DirectionalLight('#fff3de', 1.9)
  key.position.set(-440, 570, 320)
  world.add(key)
  const rim = new DirectionalLight('#c4dcfb', 1.2)
  rim.position.set(510, 240, -600)
  world.add(rim)
  const spot = new SpotLight('#ffd28a', 125000, 640, .49, .73)
  spot.visible = false
  world.add(spot, spot.target)

  let bump=null
  if(!lightGraphics){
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
    bump=new CanvasTexture(fabric)
    bump.wrapS=bump.wrapT=RepeatWrapping
    bump.repeat.set(5,5)
  }
  const cloth = new MeshStandardMaterial({roughness: .86,bumpMap:bump,bumpScale:.36})
  const welt = new MeshStandardMaterial({roughness: .74,bumpMap:bump,bumpScale:.25})
  const metal = new MeshStandardMaterial({color: '#313538', roughness: .43, metalness: .67})
  const trim = new MeshStandardMaterial({roughness: .33, metalness: .43})
  // The broad upholstery surfaces keep their curved normals and fabric map.
  // Use one bevel segment and share vertices across the triangles of each face.
  function rounded(x,y,z,r){
    const bevel=new RoundedBoxGeometry(x,y,z,1,r)
    const indexed=mergeVertices(bevel)
    bevel.dispose()
    return indexed
  }
  const upholsteredPart=lightGraphics?(x,y,z)=>new BoxGeometry(x,y,z):rounded
  const up = new Vector3(0,1,0)
  const contactTile=document.createElement('canvas')
  contactTile.width=contactTile.height=64
  const contactPen=contactTile.getContext('2d')
  const contactGradient=contactPen.createRadialGradient(32,32,0,32,32,32)
  contactGradient.addColorStop(0,'#1b18159e')
  contactGradient.addColorStop(.48,'#24211b64')
  contactGradient.addColorStop(1,'#24211b00')
  contactPen.fillStyle=contactGradient
  contactPen.fillRect(0,0,64,64)
  const contact=new MeshBasicMaterial({map:new CanvasTexture(contactTile),transparent:true,depthWrite:false})
  const sharedMaterials = new Set([cloth,welt,metal,trim,contact])
  function buildSeating(seats) {
    const group = new Object3D()
    function part(geometry, material, offsets, colored = false) {
      const instances = new InstancedMesh(geometry, material, seats.length * offsets.length)
      seats.forEach((seat, i) => offsets.forEach(([x,y,z,tilt=0], j) => {
        transform.position.set(x,y,z).applyAxisAngle(up,seat.yaw).add(seat.pos)
        transform.rotation.set(tilt,seat.yaw,0,'YXZ')
        transform.updateMatrix()
        instances.setMatrixAt(i*offsets.length+j,transform.matrix)
        if(colored)instances.setColorAt(i*offsets.length+j,color.set(seatBlue))
      }))
      group.add(instances)
      return {instances, count: offsets.length}
    }
    const upholstery = [
      part(upholsteredPart(30,34,7,3.2),cloth,[[0,25,7,-.11]],true),
      part(upholsteredPart(29,7,26,3.3),cloth,[[0,13,-8]],true),
      part(upholsteredPart(26,28,2.4,1.1),welt,[[0,25,10,-.11],[0,25,4,-.11]],true)
    ]
    const brass = part(upholsteredPart(17,12,1.1,.53),trim,[[0,25,12.4],[0,25,1.6]],true)
    part(upholsteredPart(2.4,16,2.6,1.1),metal,[[-14,8,-16],[14,8,-16],[-14,8,7],[14,8,7]])
    part(new BoxGeometry(31,3.2,4),metal,[[0,10,-17]])
    part(new BoxGeometry(3.2,1.5,3.2),metal,[[-14,1,-16],[14,1,-16],[-14,1,7],[14,1,7]])
    if(!lightGraphics)part(new PlaneGeometry(42,48),contact,[[0,room.floor+1.2-seats[0].pos.y,-6,-Math.PI/2]])

    const numeralPlane = new PlaneGeometry(15.2,10.4)
    const columns = Math.max(...seats.map(seat=>seat.n))
    for(let number=1;number<=columns;number++){
      const matches = seats.filter(seat=>seat.j===number-1)
      if(!matches.length)continue
      const tile = document.createElement('canvas')
      tile.width=128
      tile.height=88
      const pen=tile.getContext('2d')
      pen.fillStyle='#191916'
      pen.beginPath()
      roundedRect(pen,0,0,128,88,18)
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
      group.add(labels)
    }
    return {group,upholstery,brass,renderAudience:createAudience(group,seats,lightGraphics)}
  }

  let seating = buildSeating(seats)
  world.add(seating.group)

  const stage=createStage(world,lightGraphics)
  const mc=createMcScene(world)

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
  cross.position.set(0,-106,-322)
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

  const flakes=new Float32BufferAttribute(new Float32Array((lightGraphics?60:180)*3),3)
  const cloud=new Points(new BufferGeometry().setAttribute('position',flakes),new PointsMaterial({
    map:particleMap,color:'#fff2d3',size:8,transparent:true,opacity:.6,depthWrite:false
  }))
  cloud.frustumCulled=false
  world.add(cloud)

  const renderGiftScene=createGiftScene(world)

  const settledColor=new Color()
  function updateColors(won, selected, active, closeup, returnProgress){
    const blend=Math.round(returnProgress*16)/16
    const near=closeup||returnProgress>0
    const signature=[won.join(','),selected?.id,active,near,blend].join('/')
    if(appearance===signature)return
    appearance=signature
    const {upholstery,brass}=seating
    const prior=new Set(won)
    seats.forEach((seat,i)=>{
      const highlighted=selected?.id===seat.id
      const dim=active>=0&&active!==3&&active!==seat.s
      color.set(highlighted?goldColor:prior.has(seat.id)?spentColor:seatBlue)
      if(highlighted&&blend)color.lerp(settledColor.set(spentColor),blend)
      if(!highlighted){
        const brightness=near?.28:dim?.76:1
        color.multiplyScalar(brightness+(1-brightness)*blend)
      }
      for(const {instances,count} of upholstery){
        for(let j=0;j<count;j++)instances.setColorAt(i*count+j,color)
      }
      color.set(highlighted?'#ffcf76':'#aa8350')
      if(highlighted&&blend)color.lerp(settledColor.set('#aa8350'),blend)
      if(!highlighted){
        const brightness=near?.27:dim?.67:1
        color.multiplyScalar(brightness+(1-brightness)*blend)
      }
      for(let j=0;j<brass.count;j++)brass.instances.setColorAt(i*brass.count+j,color)
    })
    for(const {instances} of [...upholstery,brass])instances.instanceColor.needsUpdate=true
  }

  return {
    get available(){return available},
    showMc:mc.show,
    poseMc:mc.pose,
    replaceSeats(nextSeats,rearWall){
      const next=buildSeating(nextSeats)
      const old=seating.group
      world.remove(old)
      const geometries=new Set(),materials=new Set()
      for(const mesh of old.children){
        mesh.dispose()
        geometries.add(mesh.geometry)
        if(!sharedMaterials.has(mesh.material))materials.add(mesh.material)
      }
      for(const geometry of geometries)geometry.dispose()
      for(const material of materials){
        material.map?.dispose()
        material.dispose()
      }
      seating=next
      seats=nextSeats
      appearance=''
      world.add(seating.group)
      venue.resize(rearWall)
      decorations.resize(rearWall)
    },
    resize(w,h){
      width=w
      height=h
      mobileResolution?.reset()
      resizeBuffer()
    },
    render(camera, won, selected, active, dx=0, dy=0, time=0, closeup=false,celebrating=false,reduced=false,returnProgress=0){
      if(!available||!width||!height)return
      const measure=mobileResolution&&!reduced&&!document.hidden
      const started=measure?performance.now():0
      if(mobileResolution)resizeBuffer()
      updateColors(won,selected,active,closeup,returnProgress)
      const cheer=celebrating?(reduced?1:Math.min(1,Math.max(0,(time-20)/.65)))*(1-returnProgress):0
      const cue=celebrating&&selected?giftCue(Math.max(0,time-20),selected,reduced):null
      seating.renderAudience(time,celebrating?selected:null,cheer,reduced,cue)
      renderGiftScene(selected,cue,1-returnProgress)
      const drawing=!!selected
      venue.light(drawing&&!closeup)
      decorations.light(time,reduced)
      stage.light(time,reduced)
      crossGlow.material.opacity=reduced?.62:.62+.11*Math.sin(time*1.7)
      key.intensity=drawing&&!closeup?1.6:1.9
      rim.intensity=drawing&&!closeup?1.4:1.2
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
        spot.intensity=(110000+18500*Math.sin(time*4))*(1-returnProgress)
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
      if(measure)mobileResolution.sample(started,performance.now()-started,!drawing)
    }
  }
}
