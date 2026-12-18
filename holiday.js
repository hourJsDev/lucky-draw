// The evergreen sprays, glass ornaments and trees are drawn at stage resolution.
export function decorate(c){
 let seed=429
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const gold=['#fff7c1','#ffc951','#9f5213'],red=['#ffab95','#ec2634','#7c0717'],mint=['#dbffec','#45cd9a','#036041']
 function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 function line(x,y,u,v,color,w=1){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 function light(x,y,r,color='#ffda78'){
 const g=c.createRadialGradient(x,y,0,x,y,r*5)
 g.addColorStop(0,color);g.addColorStop(1,color+'00')
 dot(x,y,r*5,g);dot(x,y,r,'#fffbd5')
 }
 function bauble(x,y,r,p){
 const g=c.createRadialGradient(x-r*.37,y-r*.55,0,x,y,r)
 p.forEach((v,i)=>g.addColorStop(i/2,v))
 c.fillStyle='#e3ae59';c.fillRect(x-r*.24,y-r*1.15,r*.48,r*.3)
 dot(x,y,r,g);dot(x-r*.32,y-r*.45,r*.16,'#fffbe3d9')
 if(r>10){
 c.strokeStyle='#ffe7a5';c.lineWidth=1.1
 for(let i of [0,4]){c.beginPath();c.arc(x,y-r*1.55+i,r*1.73,1.02,2.12);c.stroke()}
 }
 }
 function twig(x,y,angle,length){
 c.save();c.translate(x,y);c.rotate(angle)
 line(0,0,length,0,'#1a5837',2)
 for(let i=0;i<length;i+=1.6)for(let s of [-1,1]){
 let n=rand()*6+5
 line(i,0,i+n,s*n*(1-i/length*.7),['#06452e','#197048','#378356','#0c5d39','#438e64'][Math.floor(rand()*5)],1.45)
 }
 c.restore()
 }
 function star(x,y,r){
 light(x,y,r*.53);c.beginPath()
 for(let j=0;j<10;j++){
 const a=j*Math.PI/5-Math.PI/2,b=j%2?r*.46:r
 c.lineTo(x+Math.cos(a)*b,y+Math.sin(a)*b)
 }
 c.fillStyle='#ffdb70';c.fill()
 }
 function gift(x,y,w,p){
 c.fillStyle=p[2];c.fillRect(x,y,w,w*.84);c.fillStyle=p[1];c.fillRect(x-1,y,w+2,w*.22)
 c.fillStyle='#ffe295';c.fillRect(x+w*.42,y,w*.16,w*.84)
 for(let s of [-1,1]){c.beginPath();c.ellipse(x+w*(.5+.13*s),y-3,w*.16,2.6,-s*.52,0,Math.PI*2);c.strokeStyle='#ffe295';c.lineWidth=2;c.stroke()}
 }
 function tree(x,y){
 c.save();c.translate(x,y)
 for(let j=0;j<4;j++){
 let w=56-j*10,h=-j*27
 for(let i=0;i<84;i++){
 let t=i/42-1
 twig(t*w*.67,h-35+23*Math.abs(t),Math.PI/2-t*.97,19+rand()*8)
 }
 for(let i=0;i<10;i++){
 let t=i/4.5-1
 light(t*w*.85,h-11-t*t*11,1.7)
 }
 for(let i=0;i<5;i++)bauble((i-2)*w*.36,h-18+rand()*16,3+rand()*2,(i+j)%2?gold:red)
 }
 star(0,-119,13)
 gift(-36,-4,22,gold);gift(-15,-10,31,red);gift(13,-1,19,mint)
 c.restore()
 }
 for(let s of [-1,1]){
 c.save();c.translate(720,0);c.scale(s,1)
 const height=x=>-18+134*Math.sin((x-225)/560*Math.PI)
 for(let x=215;x<763;x+=4){
 let y=height(x)
 twig(x,y,1.5+rand()*1.8,16+rand()*21)
 twig(x,y,-.9+rand()*1.5,14+rand()*17)
 }
 for(let x=258;x<751;x+=17)light(x,height(x)+rand()*24,2+rand()*1.5)
 for(let [x,r,l,p] of [[304,12,40,red],[375,8,53,gold],[470,14,46,red],[534,9,36,gold],[617,12,68,red],[674,9,48,gold],[712,16,119,red]]){
 let y=height(x);line(x,y+14,x,y+l,'#ffd589');bauble(x,y+l+r,r,p)
 }
 c.restore()
 }
 tree(466,175);tree(974,175)
}
export function snow(canvas,reduce){
 const ctx=canvas.getContext('2d')
 let last=0
 function snowFrame(t){
 if(!reduce.matches)requestAnimationFrame(snowFrame)
 if(t-last<33&&!reduce.matches)return
 last=t
 const w=canvas.width,h=canvas.height
 ctx.clearRect(0,0,w,h)
 for(let i=0;i<156;i++){
 const z=(i*53%97)/97,x=(i*.618%1)*w+Math.sin(i+t*.0005)*18,y=(i*.819+t*.000045*(.35+z))%1*h
 ctx.fillStyle='rgba(239,254,255,'+((.23+.6*z)*(y>h*.27&&y<h*.77?.26:1))+')'
 ctx.beginPath();ctx.arc(x,y,.5+z*z*1.8,0,2*Math.PI);ctx.fill()
 }
 }
 reduce.addEventListener('change',()=>snowFrame(0))
 snowFrame(0)
}
