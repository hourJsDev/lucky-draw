import {
  BoxGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DodecahedronGeometry, Float32BufferAttribute,
  InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, SRGBColorSpace, TorusGeometry
} from 'three'
import {room} from './venue.js'

const curtainZ=room.front+38
export const stageRigFront=curtainZ+47
export const stageDeck={top:-106,back:curtainZ-22,lip:-262,halfWidth:450,stairX:416,stairHalfWidth:26.5,stepDepths:[43,30,17]}

let stageArtwork
export function screenArtwork(){
  if(stageArtwork)return stageArtwork
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=256
  const pen=canvas.getContext('2d')
  const blue=pen.createLinearGradient(0,0,1024,256)
  blue.addColorStop(0,'#06387b')
  blue.addColorStop(.33,'#1373be')
  blue.addColorStop(.56,'#092451')
  blue.addColorStop(1,'#0872bb')
  pen.fillStyle=blue
  pen.fillRect(0,0,1024,256)

  for(const side of [-1,1]){
    pen.save()
    pen.translate(512,128)
    pen.scale(side,side)
    for(let i=0;i<5;i++){
      pen.strokeStyle=i===1?'#ffe499af':'#73dbff85'
      pen.lineWidth=i===1?3:1.6
      pen.beginPath()
      pen.moveTo(174,116+i*9)
      pen.bezierCurveTo(358,92+i*8,388,-82+i*17,560,-105+i*10)
      pen.stroke()
    }
    for(let i=0;i<27;i++){
      const x=225+(i*83)%280,y=-119+(i*67)%238
      pen.fillStyle=i%4===0?'#ffe6ac':'#abeaff97'
      pen.fillRect(x,y,i%4===0?4:2,2)
    }
    pen.restore()
  }

  pen.textAlign='center'
  pen.textBaseline='middle'
  pen.fillStyle='#b9ebff'
  pen.font='700 27px system-ui, sans-serif'
  pen.fillText('N L F   C C V',512,80)
  pen.fillStyle='#fff0c4'
  pen.shadowColor='#62bcf4'
  pen.shadowBlur=14
  pen.font='bold 82px Georgia,serif'
  pen.fillText('Lucky Draw',512,152)
  pen.shadowBlur=0
  pen.fillStyle='#06122432'
  for(let y=0;y<256;y+=4)pen.fillRect(0,y,1024,1)
  stageArtwork=canvas
  return canvas
}

export function createStage(world,lightGraphics){
  const stage=new Object3D()
  world.add(stage)
  const {top:deckY,lip,halfWidth,stairX,stairHalfWidth,stepDepths}=stageDeck
  const back=curtainZ
  const width=halfWidth*2
  const deck=new MeshStandardMaterial({color:'#2a2d32',roughness:.89})
  const fascia=new MeshStandardMaterial({color:'#11151a',roughness:.85})
  const frame=new MeshStandardMaterial({color:'#202832',metalness:.42,roughness:.48})
  const unitBox=new BoxGeometry(1,1,1)
  const transform=new Object3D()
  const tint=new Color()

  function box(material,w,h,d,x,y,z){
    const mesh=new Mesh(unitBox,material)
    mesh.position.set(x,y,z)
    mesh.scale.set(w,h,d)
    stage.add(mesh)
    return mesh
  }

  function batch(geometry,material,parts){
    const mesh=new InstancedMesh(geometry,material,parts.length)
    parts.forEach(({x,y,z,sx=1,sy=1,sz=1,rotation=0,color},i)=>{
      transform.position.set(x,y,z)
      transform.scale.set(sx,sy,sz)
      transform.rotation.set(0,0,rotation)
      transform.updateMatrix()
      mesh.setMatrixAt(i,transform.matrix)
      if(color)mesh.setColorAt(i,tint.set(color))
    })
    stage.add(mesh)
    return mesh
  }

  const platformDepth=lip-stageDeck.back
  const platformCenter=lip-platformDepth/2
  const rise=deckY-room.floor
  box(fascia,width,rise-2,platformDepth,0,room.floor+(rise-2)/2,platformCenter)
  box(deck,width+1,2,platformDepth+1,0,deckY-1,platformCenter)
  for(const [i,depth] of stepDepths.entries()){
    const height=(i+1)*rise/stepDepths.length
    box(deck,stairHalfWidth*2,height,depth,stairX,room.floor+height/2,lip+depth/2)
  }

  const curtainHeight=room.ceiling-deckY-2
  const folds=new PlaneGeometry(width-14,curtainHeight,216,1)
  const xyz=folds.getAttribute('position')
  const velvet=[]
  for(let i=0;i<xyz.count;i++){
    const pleat=Math.cos(xyz.getX(i)*.55)
    const center=Math.abs(xyz.getX(i))<4
    xyz.setZ(i,2.9*pleat+(center?-1.3:0))
    tint.set(center?'#101319':pleat>0?'#222a36':'#0b1119')
    velvet.push(tint.r,tint.g,tint.b)
  }
  folds.setAttribute('color',new Float32BufferAttribute(velvet,3))
  folds.computeVertexNormals()
  const drape=new Mesh(folds,new MeshStandardMaterial({vertexColors:true,roughness:1}))
  drape.position.set(0,deckY+curtainHeight/2,back)
  stage.add(drape)

  // The wide LED wall, speaker cabinets and wreaths hang from a face truss.
  const texture=new CanvasTexture(screenArtwork())
  texture.colorSpace=SRGBColorSpace
  const screen=new MeshBasicMaterial({map:texture,toneMapped:false})
  box(fascia,430,112,9,0,2,back+9)
  const panel=new Mesh(new PlaneGeometry(422,106),screen)
  panel.position.set(0,2,back+14)
  stage.add(panel)

  const rails=[]
  for(const y of [66,90])rails.push({x:0,y,z:back+20,sx:864,sy:2.8,sz:5})
  for(const x of [-431,431])rails.push({x,y:-8,z:back+20,sx:4,sy:199,sz:7})
  for(let i=0;i<29;i++)rails.push({x:-420+i*30,y:78,z:back+20,sx:2.1,sy:32,sz:3,rotation:(i%2?1:-1)*.79})
  batch(unitBox,frame,rails)

  const cabinets=new MeshStandardMaterial({color:'#252b34',roughness:.91})
  const grille=new MeshBasicMaterial({color:'#131920'})
  const driver=new CircleGeometry(1,18)
  const driverParts=[]
  for(const x of [-344,344]){
    box(frame,2,30,2,x,73,back+23)
    box(cabinets,66,61,28,x,37,back+32)
    box(grille,61,56,1,x,37,back+46)
    driverParts.push({x,y:27,z:back+46.7,sx:17,sy:17,color:'#1d252e'},
      {x,y:27,z:back+46.9,sx:7,sy:7,color:'#0d131b'},
      {x,y:52,z:back+46.7,sx:8,sy:5,color:'#0d141c'})
  }
  batch(driver,new MeshBasicMaterial(),driverParts)

  const palettes=[['#5c7789','#a4bcc9','#e9f3fa'],['#756229','#c29732','#f6d56b'],
    ['#244a34','#427f46','#84b96c'],['#632b46','#b94e68','#eb93a7']]
  const rings=[]
  for(let i=0;i<16;i++)rings.push({x:-401+i*53.5,y:88+(i%3===0?1:-2),rx:14,ry:13,palette:i*3%palettes.length})
  for(let i=0;i<14;i++)rings.push({x:-374+i*57.6,y:65+(i%4===0?1:-3),rx:12.5,ry:11.5,palette:(i+2)%palettes.length})
  for(const side of [-1,1]){
    for(let i=0;i<6;i++)rings.push({x:side*418,y:69-i*28,rx:13,ry:15,palette:i%palettes.length})
    rings.push({x:side*275,y:1,rx:13.5,ry:22,palette:side>0?0:3},
      {x:side*317,y:-42,rx:12,ry:22,palette:1})
  }
  const bases=[],tinsel=[]
  const strands=lightGraphics?12:26
  for(const [i,{x,y,rx,ry,palette}] of rings.entries()){
    const colors=palettes[palette]
    bases.push({x,y,z:back+29,sx:rx,sy:ry,sz:rx,color:colors[0]})
    for(let k=0;k<strands;k++){
      const angle=(k/strands)*Math.PI*2
      const radius=1+.12*Math.sin(i*2.7+k*8.2)
      tinsel.push({x:x+rx*radius*Math.cos(angle),y:y+ry*radius*Math.sin(angle),z:back+30+(k%3)*1.2,
        sx:3+(k%3),sy:1.5+(k%4)*.6,sz:2.2,rotation:k*2.4,color:colors[(i+k*5)%3]})
    }
  }
  batch(new TorusGeometry(1,.15,lightGraphics?4:5,lightGraphics?12:18),new MeshStandardMaterial({roughness:.63,metalness:.2}),bases)
  batch(new DodecahedronGeometry(1,0),new MeshStandardMaterial({roughness:.56,metalness:.23}),tinsel)

  const fixtures=[],leds=[]
  for(const [y,count,spacing] of [[90,10,83],[64,9,88]]){
    for(let i=0;i<count;i++){
      const x=(i-(count-1)/2)*spacing
      fixtures.push({x,y,z:back+26,sx:7.8,sy:7.8,sz:5})
      leds.push({x,y,z:back+28.7,sx:1.5,sy:1.5,color:'#e5f9ff'})
      for(let j=0;j<6;j++){
        const angle=j*Math.PI/3
        leds.push({x:x+4.3*Math.sin(angle),y:y+4.3*Math.cos(angle),z:back+28.8,sx:1.05,sy:1.05,color:'#a3dcff'})
      }
    }
  }
  const housing=new CylinderGeometry(1,1,1,14)
  housing.rotateX(Math.PI/2)
  batch(housing,cabinets,fixtures)
  const lamps=new MeshBasicMaterial({toneMapped:false})
  batch(new CircleGeometry(1,8),lamps,leds)

  return {
    light(time,reduced){
      lamps.color.setScalar(reduced?1:.9+.1*Math.sin(time*2.8))
    }
  }
}
