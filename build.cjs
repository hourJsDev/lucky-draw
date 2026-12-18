const fs=require('node:fs')
const bundle=require('esbuild').buildSync({entryPoints:['main.js'],bundle:true,minify:true,write:false})
let source=fs.readFileSync('index.html','utf8')
if(process.env.LUCKY_REMOTE_DISPLAY_URL){
  const url=new URL(process.env.LUCKY_REMOTE_DISPLAY_URL)
  if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash){
    throw new Error('LUCKY_REMOTE_DISPLAY_URL must be an HTTPS origin')
  }
  const origin=url.origin.replaceAll('&','&amp;').replaceAll('"','&quot;')
  source=source.replace('</head>','<meta name="lucky-remote-display" content="'+origin+'">\n</head>')
}
const license=fs.readFileSync('node_modules/three/LICENSE','utf8')
fs.writeFileSync('Lucky Seat.html',source.replace('<script src="game.js"></script>',()=>'<script>/*'+license+'*/\n'+bundle.outputFiles[0].text+'</script>'))

fs.writeFileSync("game.js",bundle.outputFiles[0].text)

// Provide the same self-contained game as the static site's entry point.
fs.mkdirSync('public', { recursive: true })
fs.copyFileSync('Lucky Seat.html', 'public/index.html')
