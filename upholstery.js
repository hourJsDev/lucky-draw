import {roundedRect} from './canvas-path.js'

// Draw one high-resolution fabric surface per color, then reuse it on the 3D seat backs.
const fabrics=new Map()
export function upholstery(colors,number){
 const [light,mid,base,dark,black]=colors
 if(!fabrics.has(colors)){
 const canvas=document.createElement('canvas')
 canvas.width=384;canvas.height=432
 const p=canvas.getContext('2d')
 function gradient(x,y,u,v,...stops){
 const g=p.createLinearGradient(x,y,u,v)
 stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color))
 return g
 }
 function shape(inset){
 const i=inset
 p.beginPath()
 p.moveTo(5+i,85)
 p.bezierCurveTo(5+i,31+i,36+i,15+i,77+i,10+i)
 p.quadraticCurveTo(192,-6+i,307-i,10+i)
 p.bezierCurveTo(348-i,15+i,379-i,31+i,379-i,85)
 p.lineTo(360-i,355-i)
 p.quadraticCurveTo(358-i,395-i,320-i,399-i)
 p.quadraticCurveTo(192,415-i,64+i,399-i)
 p.quadraticCurveTo(26+i,395-i,24+i,355-i)
 p.closePath()
 }
 const metal=gradient(0,0,375,90,'#593928','#fff0b7','#aa7036','#ffe9a4','#945121','#ffe5a0','#724825')
 shape(0);p.fillStyle=gradient(0,0,384,0,'#09070a','#68422a','#201616','#150d09','#885530','#151114');p.fill()
 shape(6);p.strokeStyle=metal;p.lineWidth=6;p.stroke()
 shape(12);p.fillStyle=gradient(0,0,0,392,light,mid,base,dark,black);p.fill()
 p.save();p.clip()
 p.fillStyle=gradient(0,0,380,0,'#000b','#fff2','#0001','#0000','#fff1','#0002','#000b')
 p.fillRect(0,0,384,430)
 // Quilted channels follow the crown of the cushion.
 for(let i=-2;i<=2;i++){
 const x=192+i*65
 p.fillStyle=gradient(x-32,0,x+32,0,'#13070855','#fff2','#fff1','#0000','#0002','#0007')
 p.fillRect(x-32,33,65,324)
 }
 const glow=p.createRadialGradient(130,51,0,183,152,228)
 glow.addColorStop(0,'#fff4');glow.addColorStop(.65,'#fff0');glow.addColorStop(1,'#0006')
 p.fillStyle=glow;p.fillRect(0,0,384,432)
 shape(23);p.lineWidth=18;p.strokeStyle=gradient(0,0,0,365,mid,base,dark);p.stroke()
 shape(32);p.strokeStyle='#12060877';p.lineWidth=6;p.stroke()
 shape(26);p.setLineDash([5,5]);p.lineWidth=2;p.strokeStyle='#fff6d9ad';p.stroke();p.setLineDash([])
 p.restore()
 const pixels=p.getImageData(0,0,384,432)
 let seed=2767
 for(let j=0;j<pixels.data.length;j+=4){
 seed=seed*16807%2147483647
 const grain=24*(seed/2147483647-.5)
 for(let k=0;k<3;k++)pixels.data[j+k]+=grain
 }
 p.putImageData(pixels,0,0)
 for(const x of [53,331]){
 p.fillStyle=metal;p.beginPath();p.arc(x,354,8,0,Math.PI*2);p.fill()
 p.fillStyle='#422612';p.fillRect(x-4,353,8,2)
 }
 // Recessed, brass-edged number plate.
 const w=233
 p.beginPath();roundedRect(p,192-w/2,90,w,180,49)
 p.shadowColor='#000b';p.shadowBlur=17;p.shadowOffsetY=10;p.fillStyle=metal;p.fill()
 p.shadowBlur=p.shadowOffsetY=0
 p.beginPath();roundedRect(p,192-w/2+7,97,w-14,166,43)
 p.fillStyle=gradient(0,97,0,263,'#141518','#343336','#1a1617','#100e11');p.fill()
 p.strokeStyle='#ffefaeaa';p.lineWidth=2;p.stroke()
 fabrics.set(colors,canvas)
 }
 if(!number)return fabrics.get(colors)
 const tile=document.createElement('canvas')
 tile.width=192;tile.height=216
 const p=tile.getContext('2d')
 p.drawImage(fabrics.get(colors),0,0,192,216)
 p.font='bold 68px Arial';p.textAlign='center';p.textBaseline='middle';p.fillStyle='#fff8de'
 p.fillText(number,96,92)
 return tile
}
