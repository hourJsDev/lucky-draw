import {
  BoxGeometry, Color, CylinderGeometry, DodecahedronGeometry, InstancedMesh,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, SphereGeometry, IcosahedronGeometry
} from 'three'

export function createChristmasRoom(world,lightGraphics){
  const rearTrees=new Object3D()
  world.add(rearTrees)
  function batch(parent,geometry,material,items){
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
    parent.add(mesh)
    return mesh
  }
  const brass=new MeshStandardMaterial({color:'#8e6632',emissive:'#6d4219',emissiveIntensity:.3,metalness:.46,roughness:.43})
  const foreground={evergreen:[],lights:[],baubles:[],giftBoxes:[],goldRibbon:[]}
  const background={evergreen:[],lights:[],baubles:[],giftBoxes:[],goldRibbon:[]}
  const treeLocations=[[-392,-508,.76],[392,-508,.76],[-516,-481,.75],[516,-481,.75],[-525,0,.85],[525,0,.85]]
  const branches=lightGraphics?12:24
  for(const [i,[x,z,scale]] of treeLocations.entries()){
    const parent=i<4?world:rearTrees
    const {evergreen,lights,baubles,giftBoxes,goldRibbon}=i<4?foreground:background
    const base=i<2?-106:-126
    const trunk=new Mesh(new CylinderGeometry(4,7,38*scale,10),new MeshStandardMaterial({color:'#634023'}))
    trunk.position.set(x,base+19*scale,z)
    parent.add(trunk)
    for(let tier=0;tier<7;tier++){
      const y=base+(26+tier*13)*scale
      const radius=(46-tier*5.8)*scale
      for(let i=0;i<branches;i++){
        const a=(i+tier*.48)*2*Math.PI/branches
        const p={x:x+Math.cos(a)*radius*.76,y:y+(i%3-1)*3,z:z+Math.sin(a)*radius*.76}
        evergreen.push({...p,sx:radius*(lightGraphics?.53:.44),sy:11*scale,sz:radius*(lightGraphics?.53:.43),rotation:a,color:i%2?'#0d3e29':'#1d653c'})
        if(i%3===0){
          lights.push({...p,x:x+Math.cos(a)*radius,y:y+6,z:z+Math.sin(a)*radius, sx:1.3,sy:1.3,sz:1.3,color:'#ffe29d'})
          if(tier<5)baubles.push({...p,x:x+Math.cos(a)*radius*.97,y:y-6,z:z+Math.sin(a)*radius*.97,color:i%2?'#bf2335':'#d6a244'})
        }
      }
    }
    const tip=new Mesh(new IcosahedronGeometry(7*scale,1),new MeshBasicMaterial({color:'#ffe896'}))
    tip.position.set(x,base+112*scale,z)
    parent.add(tip)
    for(let i=0;i<4;i++){
      const a=i*Math.PI*.53
      const p={x:x+Math.cos(a)*36*scale,y:base+7+i%2*3,z:z+Math.sin(a)*34*scale,rotation:a}
      giftBoxes.push({...p,color:i%2?'#a12439':'#2a6954'})
      goldRibbon.push({...p,sy:1.05})
    }
  }
  const bulbs=new MeshBasicMaterial()
  const needle=new DodecahedronGeometry(1,0)
  const evergreenMaterial=new MeshStandardMaterial({roughness:.98})
  const ornament=new SphereGeometry(4.35,lightGraphics?6:10,lightGraphics?4:7)
  const ornamentMaterial=new MeshStandardMaterial({metalness:.28,roughness:.33})
  const bulb=new SphereGeometry(2.25,lightGraphics?5:8,lightGraphics?3:6)
  const box=new BoxGeometry(16,15,14)
  const wrapping=new MeshStandardMaterial({roughness:.52})
  const ribbon=new BoxGeometry(2.7,15.1,14.2)
  for(const [parent,items] of [[world,foreground],[rearTrees,background]]){
    batch(parent,needle,evergreenMaterial,items.evergreen)
    batch(parent,ornament,ornamentMaterial,items.baubles)
    batch(parent,bulb,bulbs,items.lights)
    batch(parent,box,wrapping,items.giftBoxes)
    batch(parent,ribbon,brass,items.goldRibbon)
  }
  return {
    resize(back){rearTrees.position.z=back-47},
    light(time,reduced){bulbs.color.setScalar(reduced?1:.94+.12*Math.sin(time*2.6))}
  }
}
