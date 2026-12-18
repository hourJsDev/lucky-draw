const fs=require('node:fs')
const bundle=require('esbuild').buildSync({entryPoints:['main.js'],bundle:true,minify:true,write:false})
const source=fs.readFileSync('index.html','utf8')
const license=fs.readFileSync('node_modules/three/LICENSE','utf8')
fs.writeFileSync('Lucky Seat.html',source.replace('<script src="game.js"></script>',()=>'<script>/*'+license+'*/\n'+bundle.outputFiles[0].text+'</script>'))

fs.writeFileSync("game.js",bundle.outputFiles[0].text)
