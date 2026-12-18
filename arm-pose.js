import {Vector3} from 'three'

// Keep the upper arm and forearm at fixed lengths, even for out-of-reach poses.
export function bendArm(start,goal,guide,upper,lower){
  const shoulder=new Vector3(...start)
  const target=new Vector3(...goal)
  const axis=target.sub(shoulder)
  const distance=Math.max(Math.abs(upper-lower)+.05,Math.min(upper+lower-.13,axis.length()))
  if(axis.lengthSq()<1e-8)axis.set(0,0,-1)
  axis.normalize()
  const along=(upper*upper-lower*lower+distance*distance)/(2*distance)
  const bend=new Vector3(...guide)
  bend.addScaledVector(axis,-bend.dot(axis))
  if(bend.lengthSq()<1e-8)bend.set(0,0,1).addScaledVector(axis,-axis.z)
  if(bend.lengthSq()<1e-8)bend.set(1,0,0)
  bend.normalize()
  const elbow=shoulder.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along)))
  return {elbow,hand:shoulder.addScaledVector(axis,distance)}
}
