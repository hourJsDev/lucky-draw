export function roundedRect(context,x,y,width,height,radius){
 if(context.roundRect){context.roundRect(x,y,width,height,radius);return}
 const r=Math.min(radius,width/2,height/2)
 context.moveTo(x+r,y)
 context.arcTo(x+width,y,x+width,y+height,r)
 context.arcTo(x+width,y+height,x,y+height,r)
 context.arcTo(x,y+height,x,y,r)
 context.arcTo(x,y,x+width,y,r)
 context.closePath()
}
