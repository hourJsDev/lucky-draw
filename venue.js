import {
  BoxGeometry, CanvasTexture, Color, CylinderGeometry, InstancedMesh, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, RepeatWrapping, SRGBColorSpace
} from 'three'

export const room={halfWidth:565,front:-605,floor:-126,ceiling:104}
export const rearWallForRows=rowCount=>Math.max(387,(rowCount-4)*65+142)

function surfaceTexture(base,specks,grout=false){
  const tile=document.createElement('canvas')
  const size=tile.width=tile.height=256
  const pen=tile.getContext('2d')
  let seed=181
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  pen.fillStyle=base
  pen.fillRect(0,0,size,size)
  for(let i=0;i<6500;i++){
    pen.fillStyle=specks[i%specks.length]
    pen.fillRect(random()*size,random()*size,.45+random()*1.8,.4+random()*1.4)
  }
  if(grout){
    pen.strokeStyle='#81837f'
    pen.lineWidth=4.5
    pen.strokeRect(2.25,2.25,size-4.5,size-4.5)
    pen.strokeStyle='#d7d5cd'
    pen.lineWidth=1.4
    pen.strokeRect(5,5,size-10,size-10)
  }
  const texture=new CanvasTexture(tile)
  texture.colorSpace=SRGBColorSpace
  texture.wrapS=texture.wrapT=RepeatWrapping
  return texture
}

export function createVenue(world){
  const {halfWidth,front,floor,ceiling}=room
  const roomWidth=halfWidth*2
  const wallHeight=ceiling-floor
  const wallY=(ceiling+floor)/2
  const unitBox=new BoxGeometry(1,1,1)
  const flat=color=>new MeshBasicMaterial({color})
  const plaster=flat('#dbd7cc')
  const frame=flat('#242a2d')
  const black=flat('#24272a')
  const metal=new MeshStandardMaterial({color:'#343638',roughness:.6})

  function box(parent,material,width,height,depth,x,y,z){
    const mesh=new Mesh(unitBox,material)
    mesh.scale.set(width,height,depth)
    mesh.position.set(x,y,z)
    parent.add(mesh)
    return mesh
  }

  function boxes(parent,material,pieces){
    const mesh=new InstancedMesh(unitBox,material,pieces.length)
    const transform=new Object3D()
    for(const [i,[width,height,depth,x,y,z,color]] of pieces.entries()){
      transform.scale.set(width,height,depth)
      transform.position.set(x,y,z)
      transform.updateMatrix()
      mesh.setMatrixAt(i,transform.matrix)
      if(color)mesh.setColorAt(i,new Color(color))
    }
    parent.add(mesh)
    return mesh
  }

  const terrazzo=surfaceTexture('#9e998b',['#605e57aa','#d6d0bba8','#827c70ba','#4b49445e','#f3eed1ac'])
  const ceilingTiles=surfaceTexture('#bfbfb7',['#84868155','#d7d9d070','#8b8e8a77'],true)
  const plane=new PlaneGeometry(1,1)
  const slab=new Mesh(plane,new MeshStandardMaterial({map:terrazzo,roughness:.92}))
  slab.rotation.x=-Math.PI/2
  const suspendedCeiling=new Mesh(plane,new MeshBasicMaterial({map:ceilingTiles}))
  suspendedCeiling.rotation.x=Math.PI/2
  world.add(slab,suspendedCeiling)

  // Side wall pieces use a normalized depth so the hall can extend with the seating.
  const sideWalls=new Object3D()
  world.add(sideWalls)
  box(sideWalls,plaster,7,59,1,halfWidth+3,floor+29.5,.5)
  const leftPanels=[],mullions=[],panes=[],returns=[]
  const bays=14
  for(let i=0;i<bays;i++){
    const z=(i+.5)/bays
    leftPanels.push([7,wallHeight-57,1/bays-.0015,halfWidth+3,wallY+28,z,i%4===1?'#2d2e30':'#242629'])
    const column=i%4===0
    const frameDepth=column?.014:.004
    const verticalFrames=column?returns:mullions
    verticalFrames.push([9,wallHeight,frameDepth,-halfWidth+3,wallY,i/bays])
    panes.push([3,139,1/bays,-halfWidth-1,floor+69.5,z,i%5===2?'#a29f86':'#d5cdb5'])
    panes.push([3,wallHeight-139,1/bays,-halfWidth-1,ceiling-(wallHeight-139)/2,z,i%3===0?'#5d6262':'#686e6c'])
    if(i%4===2)mullions.push([4,25,.006,-halfWidth+7,floor+65,z+.018])
  }
  boxes(sideWalls,flat('#ffffff'),leftPanels)
  const glass=surfaceTexture('#d8d7ca',['#bcb9a380','#e6dec7a8','#969a8755'])
  boxes(sideWalls,new MeshBasicMaterial({map:glass}),panes)
  mullions.push([8,4,1,-halfWidth+3,floor+139,.5],[8,5,1,-halfWidth+3,floor+2.5,.5],[8,5,1,-halfWidth+3,ceiling-2.5,.5])
  boxes(sideWalls,frame,mullions)
  boxes(sideWalls,plaster,returns)

  const upstage=box(world,plaster,roomWidth+12,wallHeight,9,0,wallY,front-4)
  box(world,black,710,wallHeight-30,4,0,wallY-12,upstage.position.z+6)
  const rear=new Object3D()
  world.add(rear)
  box(rear,plaster,roomWidth+12,wallHeight,9,0,wallY,4)
  const screens=flat('#131819')
  boxes(rear,screens,[-29,29].map(x=>[56,25,3,x,34,-4]))
  box(rear,flat('#83817b'),.8,75,.8,0,-15,-3)

  // Rear tech booth, tinsel curtain and slatted welcome counter.
  box(rear,flat('#cbc5c0'),157,45,41,291,floor+22.5,-40)
  box(rear,flat('#e3ded8'),161,3,45,291,floor+46,-40)
  box(rear,screens,39,4,18,320,floor+50,-46)
  const strips=Array.from({length:56},(_,i)=>[1.25,102-(i*19%11),1.3,375+i*1.45,-70,-15-(i%4)*.5,
    ['#75263a','#c1434e','#e47365','#9e2438','#ffe0ad'][i*13%5]])
  boxes(rear,flat('#ffffff'),strips)
  box(rear,flat('#c29851'),86,3,5,414,-17,-16)
  box(rear,flat('#795131'),151,48,35,-396,floor+24,-54)
  box(rear,flat('#ca9a5d'),157,4,41,-396,floor+50,-54)
  boxes(rear,flat('#ba8b5a'),Array.from({length:26},(_,i)=>[2.3,44,1.8,-469+i*5.7,floor+24,-72]))

  const troffers=new Object3D()
  world.add(troffers)
  const housings=[],diffusers=[],louvers=[],vents=[]
  for(const fraction of [.12,.29,.47,.65,.83]){
    for(const x of [-385,-128,128,385]){
      housings.push([92,2.5,.035,x,ceiling-1.4,fraction])
      diffusers.push([87,1,.031,x,ceiling-2.7,fraction])
      for(let i=0;i<8;i++)louvers.push([.65,1.2,.032,x-38+i*11,ceiling-3.2,fraction])
    }
  }
  for(const [x,z] of [[0,.21],[-273,.54],[272,.72]]){
    housings.push([55,5,.048,x,ceiling-2.5,z])
    vents.push([40,1,.031,x,ceiling-5.2,z])
    for(let i=0;i<8;i++)louvers.push([.9,.9,.03,x-17.5+i*5,ceiling-5.9,z])
  }
  boxes(troffers,flat('#dedbd0'),housings)
  const lightPanels=boxes(troffers,flat('#fffdf2'),diffusers)
  boxes(troffers,flat('#b3b5b0'),louvers)
  boxes(troffers,flat('#555953'),vents)

  box(world,metal,470,4,4,0,ceiling-15,-382)
  const body=new CylinderGeometry(7.8,9.8,14,14)
  const lensGeometry=new CylinderGeometry(6,6,1.5,14)
  const lensMaterial=flat('#fbebc6')
  for(const x of [-217,-76,76,217]){
    const fixture=new Object3D()
    fixture.position.set(x,ceiling-32,-382)
    fixture.rotation.set(1.03,0,x*.00085)
    fixture.add(new Mesh(body,metal))
    const lens=new Mesh(lensGeometry,lensMaterial)
    lens.position.y=-7
    fixture.add(lens)
    world.add(fixture)
    box(world,metal,2,12,4,x,ceiling-22,-382)
  }

  return {
    resize(back){
      const depth=back-front
      const middle=(back+front)/2
      for(const [surface,y] of [[slab,floor],[suspendedCeiling,ceiling]]){
        surface.position.set(0,y,middle)
        surface.scale.set(roomWidth,depth,1)
      }
      terrazzo.repeat.set(roomWidth/40,depth/40)
      ceilingTiles.repeat.set(roomWidth/50,depth/42)
      for(const group of [sideWalls,troffers]){
        group.position.z=front
        group.scale.z=depth
      }
      rear.position.z=back
    },
    light(drawing){
      lightPanels.material.color.set(drawing?'#e1e0d9':'#fffdf2')
    }
  }
}
