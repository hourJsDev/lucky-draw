import {
  BackSide, BoxGeometry, CanvasTexture, SRGBColorSpace, Color, CylinderGeometry, DodecahedronGeometry, InstancedMesh,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry,
  SphereGeometry, TorusGeometry, IcosahedronGeometry
} from 'three'

export function createChristmasRoom(world){
  const shell=new MeshStandardMaterial({color:'#123a35',side:BackSide,roughness:.93})
  const walls=new Mesh(new CylinderGeometry(1420,1420,800,72,1,true),shell)
  walls.position.y=273
  world.add(walls)
  const carpet=document.createElement('canvas')
  carpet.width=carpet.height=1024
  const weave=carpet.getContext('2d')
  const field=weave.createRadialGradient(512,512,32,512,512,720)
  field.addColorStop(0,'#274442');field.addColorStop(.54,'#172f31');field.addColorStop(1,'#0b2125')
  weave.fillStyle=field;weave.fillRect(0,0,1024,1024)
  weave.strokeStyle='#ae85473d';weave.lineWidth=1.2
  for(const radius of [287,294,381,388,474,481]){
    weave.beginPath();weave.arc(512,512,radius,0,Math.PI*2);weave.stroke()
  }
  for(let x=22;x<1024;x+=28)for(let y=22;y<1024;y+=28){
    weave.fillStyle='#d9bb7040'
    weave.beginPath();weave.moveTo(x,y-1.6);weave.lineTo(x+1.4,y)
    weave.lineTo(x,y+1.6);weave.lineTo(x-1.4,y);weave.fill()
  }
  const carpetMap=new CanvasTexture(carpet)
  carpetMap.colorSpace=SRGBColorSpace
  const floor=new Mesh(new PlaneGeometry(2860,2860),new MeshStandardMaterial({map:carpetMap,roughness:.95}))
  floor.rotation.x=-Math.PI/2
  floor.position.y=-126
  world.add(floor)

  function batch(geometry,material,items){
    const mesh=new InstancedMesh(geometry,material,items.length)
    const dummy=new Object3D()
    items.forEach(({x,y,z,sx=1,sy=1,sz=1,rotation=0,color},index)=>{
      dummy.position.set(x,y,z)
      dummy.scale.set(sx,sy,sz)
      dummy.rotation.set(0,rotation,0)
      dummy.updateMatrix()
      mesh.setMatrixAt(index,dummy.matrix)
      if(color)mesh.setColorAt(index,new Color(color))
    })
    world.add(mesh)
    return mesh
  }
  const brass=new MeshStandardMaterial({color:'#8e6632',emissive:'#6d4219',emissiveIntensity:.3,metalness:.46,roughness:.43})
  for(const y of [-83,9,170,435]){
    const band=new Mesh(new TorusGeometry(1411,2.5,8,96),brass)
    band.rotation.x=Math.PI/2
    band.position.y=y
    world.add(band)
  }
  const panels=[]
  const trim=[]
  const stars=[]
  const evergreen=[]
  const lights=[]
  const baubles=[]
  const giftBoxes=[]
  const goldRibbon=[]
  for(let section=0;section<28;section++){
    const angle=section/28*Math.PI*2
    const x=Math.sin(angle),z=Math.cos(angle)
    panels.push({x:x*1398,y:90,z:z*1398,rotation:angle})
    trim.push({x:x*1381,y:37,z:z*1381,rotation:angle})
    for(let i=0;i<18;i++){
      const a=angle+i/18*Math.PI*2/28
      const position={x:Math.sin(a)*1375,y:109-30*Math.sin(i/18*Math.PI),z:Math.cos(a)*1375}
      evergreen.push({...position,sx:15,sy:11,sz:12,rotation:a+i,color:i%2?'#1b5133':'#2c6442'})
      if(i%2===0)lights.push({...position,x:position.x*.994,z:position.z*.994,sy:.84,color:'#ffc67a'})
      if(i%6===2)baubles.push({...position,y:position.y-15,color:i%12===2?'#b02033':'#d19b3d'})
    }
    for(let i=0;i<16;i++){
      const a=angle+i/16*Math.PI*2/28
      stars.push({x:Math.sin(a)*1383,y:130+(i*97+section*43)%400,z:Math.cos(a)*1383,sx:1+i%3,sy:1+i%3,sz:1+i%3})
    }
  }
  batch(new BoxGeometry(125,294,14),new MeshStandardMaterial({color:'#17413b',roughness:.96}),panels)
  batch(new BoxGeometry(9,191,12),brass,trim)
  batch(new IcosahedronGeometry(1,0),new MeshBasicMaterial({color:'#f4cc79'}),stars)
  // Downstage garlands hang on either side of the cross, leaving the center open.
  for(const side of [-1,1]){
    for(const [x,z] of [[96,-414],[539,-452]]){
      const support=new Mesh(new CylinderGeometry(2.3,3.7,231,12),brass)
      support.position.set(side*x,-10.5,z)
      world.add(support)
      const finial=new Mesh(new SphereGeometry(4,10,8),brass)
      finial.position.set(side*x,108,z)
      world.add(finial)
    }
    for(let i=0;i<58;i++){
      const t=i/57
      const p={x:side*(96+443*t),y:105-44*Math.sin(Math.PI*t),z:-414-38*t}
      evergreen.push({...p,sx:13,sy:10,sz:12,rotation:i*.77,color:i%2?'#195733':'#326640'})
      if(i%2===0)lights.push({...p,y:p.y+3,z:p.z+9,color:i%6===0?'#fff3c0':'#ffc375'})
      if(i%11===3)baubles.push({...p,y:p.y-15,z:p.z+8,color:i%2?'#bd2639':'#eab247'})
    }
  }
  const treeLocations=[[-238,-350,1],[238,-350,1],[-716,-150,.82],[716,-150,.82],[-605,410,.9],[605,410,.9]]
  for(const [x,z,scale] of treeLocations){
    const base= Math.abs(x)<300?-9:-126
    const trunk=new Mesh(new CylinderGeometry(4,7,38*scale,10),new MeshStandardMaterial({color:'#634023'}))
    trunk.position.set(x,base+19*scale,z)
    world.add(trunk)
    for(let tier=0;tier<7;tier++){
      const y=base+(26+tier*13)*scale
      const radius=(46-tier*5.8)*scale
      for(let i=0;i<24;i++){
        const a=(i+tier*.48)*Math.PI/12
        const p={x:x+Math.cos(a)*radius*.76,y:y+(i%3-1)*3,z:z+Math.sin(a)*radius*.76}
        evergreen.push({...p,sx:radius*.44,sy:11*scale,sz:radius*.43,rotation:a,color:i%2?'#0d3e29':'#1d653c'})
        if(i%3===0){
          lights.push({...p,x:x+Math.cos(a)*radius,y:y+6,z:z+Math.sin(a)*radius, sx:1.3,sy:1.3,sz:1.3,color:'#ffe29d'})
          if(tier<5)baubles.push({...p,x:x+Math.cos(a)*radius*.97,y:y-6,z:z+Math.sin(a)*radius*.97,color:i%2?'#bf2335':'#d6a244'})
        }
      }
    }
    const tip=new Mesh(new IcosahedronGeometry(7*scale,1),new MeshBasicMaterial({color:'#ffe896'}))
    tip.position.set(x,base+112*scale,z)
    world.add(tip)
    for(let i=0;i<4;i++){
      const a=i*Math.PI*.53
      const p={x:x+Math.cos(a)*36*scale,y:base+7+i%2*3,z:z+Math.sin(a)*34*scale,rotation:a}
      giftBoxes.push({...p,color:i%2?'#a12439':'#2a6954'})
      goldRibbon.push({...p,sy:1.05})
    }
  }
  batch(new DodecahedronGeometry(1,0),new MeshStandardMaterial({roughness:.98}),evergreen)
  batch(new SphereGeometry(4.35,10,7),new MeshStandardMaterial({metalness:.28,roughness:.33}),baubles)
  const bulbs=batch(new SphereGeometry(2.25,8,6),new MeshBasicMaterial(),lights)
  batch(new BoxGeometry(16,15,14),new MeshStandardMaterial({roughness:.52}),giftBoxes)
  batch(new BoxGeometry(2.7,15.1,14.2),brass,goldRibbon)
  const runner=new Mesh(new BoxGeometry(265,1,520),new MeshStandardMaterial({color:'#41222c',roughness:.94}))
  runner.position.set(0,-125,-110)
  world.add(runner)
  return (time,reduced)=>bulbs.material.color.setScalar(reduced?1:.94+.12*Math.sin(time*2.6))
}
