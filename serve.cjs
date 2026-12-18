const http = require('node:http')
const {randomBytes} = require('node:crypto')
const {readFileSync} = require('node:fs')
const {networkInterfaces} = require('node:os')
const {join} = require('node:path')
const QRCode = require('qrcode')

const args = process.argv.slice(2)
const portArgument = args.findIndex(arg => arg === '--port')
const port = portArgument < 0 ? 4173 : Number(args[portArgument + 1])
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid --port')

const interfaces = networkInterfaces()
const ipv4 = Object.values(interfaces).flat().filter(Boolean)
  .filter(address => address.family === 'IPv4' && !address.internal)
const lanAddress = process.env.LUCKY_LAN_IP
  || interfaces.en0?.find(address => address.family === 'IPv4' && !address.internal)?.address
  || ipv4.find(address => /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address.address))?.address
  || ipv4[0]?.address
  || '127.0.0.1'
if (!/^(?:\d{1,3}\.){3}\d{1,3}$/.test(lanAddress)) throw new Error('LUCKY_LAN_IP must be an IPv4 address')

const token = () => randomBytes(24).toString('base64url')
const hostToken = token()
const page = readFileSync(join(__dirname, 'Lucky Seat.html'), 'utf8')
const phonePage = readFileSync(join(__dirname, 'phone.html'))
const phoneScript = readFileSync(join(__dirname, 'phone.js'))
const waiting = new Map()
let sessionToken, display, state, hubPort

function send(response, code, data) {
  response.writeHead(code, {'Content-Type': 'application/json; charset=utf-8'})
  response.end(JSON.stringify(data))
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = ''
    request.setEncoding('utf8')
    request.on('data', chunk => {
      if (body.length > 16000) return
      body += chunk
    })
    request.on('end', () => {
      if (body.length > 16000) return reject(new Error('Request too large'))
      try { resolve(JSON.parse(body || '{}')) } catch (error) { reject(error) }
    })
    request.on('error', reject)
  })
}

function revoke() {
  sessionToken = undefined
  state = undefined
  for (const settle of waiting.values()) settle(409, {error:'Pairing ended. Scan a new QR code.'})
}

const server = http.createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store')
  response.setHeader('Referrer-Policy', 'no-referrer')
  response.setHeader('X-Content-Type-Options', 'nosniff')
  response.setHeader('X-Frame-Options', 'DENY')
  const url = new URL(request.url, 'http://localhost')
  const path = url.pathname
  const local = request.socket.remoteAddress === '127.0.0.1'
  const host = local && request.headers.authorization === 'Bearer ' + hostToken

  try {
    if (request.method === 'GET' && path === '/' && local && ['127.0.0.1:' + hubPort,'localhost:' + hubPort].includes(request.headers.host)) {
      response.writeHead(200, {'Content-Type':'text/html; charset=utf-8'})
      const config = '<script>window.luckyRemoteHost=' + JSON.stringify(hostToken) + ';</script>'
      return response.end(page.replace('</head>', config + '</head>'))
    }
    if (request.method === 'GET' && (path === '/phone' || path === '/phone.js')) {
      response.writeHead(200, {'Content-Type': path.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8'})
      return response.end(path.endsWith('.js') ? phoneScript : phonePage)
    }
    if (request.method === 'GET' && path === '/display/events' && local && url.searchParams.get('auth') === hostToken) {
      if (display) return send(response, 409, {error:'Another display is connected.'})
      response.writeHead(200, {'Content-Type':'text/event-stream', Connection:'keep-alive'})
      display = response
      response.write(': connected\n\n')
      const keepAlive = setInterval(() => response.write(': keepalive\n\n'), 15000)
      response.on('close', () => {
        clearInterval(keepAlive)
        if (display === response) {
          display = undefined
          revoke()
        }
      })
      return
    }
    if (request.method === 'POST' && host) {
      if (path === '/display/pair') {
        if (!display) return send(response, 409, {error:'The display connection is still starting. Try again.'})
        revoke()
        sessionToken = token()
        state = (await readJson(request)).state
        const link = 'http://' + lanAddress + ':' + hubPort + '/phone#' + sessionToken
        return send(response, 200, {link, qr:await QRCode.toDataURL(link, {margin:2, width:320})})
      }
      if (path === '/display/revoke') {
        revoke()
        return send(response, 200, {})
      }
      if (path === '/display/state' || path === '/display/result') {
        const update = await readJson(request)
        if (sessionToken) state = update.state
        if (path.endsWith('/result')) waiting.get(update.id)?.(200, {state, message:update.message})
        return send(response, 200, {})
      }
    }
    if (path === '/phone/state' || path === '/phone/action') {
      if (!sessionToken || request.headers.authorization !== 'Bearer ' + sessionToken) {
        return send(response, 401, {error:'Pairing expired. Scan a new QR code on the display.'})
      }
      if (path === '/phone/state' && request.method === 'GET') return send(response, 200, {state})
      if (path === '/phone/action' && request.method === 'POST') {
        const {action} = await readJson(request)
        if (!['1','2','3','4','5','6','7','8','9','cancel'].includes(action)) return send(response, 400, {error:'Unknown control.'})
        if (!display) return send(response, 409, {error:'Open the game on the display computer first.'})
        if (waiting.size) return send(response, 409, {error:'Another command is still being processed.'})
        const id = token()
        const timeout = setTimeout(() => waiting.get(id)?.(504, {error:'The display did not respond.'}), 3000)
        waiting.set(id, (status, result) => {
          clearTimeout(timeout)
          waiting.delete(id)
          send(response, status, result)
        })
        display.write('data: ' + JSON.stringify({id, action}) + '\n\n')
        return
      }
    }
    send(response, 404, {error:'Open the printed display URL on the game computer or scan its QR code.'})
  } catch {
    if (!response.headersSent) send(response, 400, {error:'The request could not be completed.'})
  }
})

server.listen(port, '0.0.0.0', () => {
  hubPort = server.address().port
  console.log('Open the game on this computer at http://127.0.0.1:' + hubPort + '/')
  console.log('Phone network address: ' + lanAddress + '. Use the same Wi-Fi on both devices.')
})
