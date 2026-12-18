const pairing = location.hash.slice(1) || sessionStorage.getItem('lucky-pairing')
if (location.hash && pairing) {
  sessionStorage.setItem('lucky-pairing', pairing)
  history.replaceState(null, '', location.pathname)
}
const buttons = [...document.querySelectorAll('[data-action]')]
const status = document.querySelector('#status')
const notice = document.querySelector('#notice')
const historyPanel = document.querySelector('#history')
let currentState, busy = false, revision = 0

function render(state) {
  currentState = state
  status.textContent = state?.status || 'Waiting for the display…'
  for (const button of buttons) {
    const control = state?.controls[button.dataset.action]
    button.disabled = busy || !control?.enabled
    if (control) button.textContent = control.label
    if (button.dataset.action === 'cancel') button.hidden = !control?.enabled
  }
  historyPanel.hidden = !state?.historyOpen
  if (state?.historyOpen) {
    historyPanel.querySelector('ol').replaceChildren(...state.winners.map(winner => {
      const item = document.createElement('li')
      item.textContent = winner
      return item
    }))
  }
}
async function request(path, body) {
  const response = await fetch('/phone/' + path, {
    method: body ? 'POST' : 'GET',
    headers: {Authorization:'Bearer ' + pairing, 'Content-Type':'application/json'},
    body: body ? JSON.stringify(body) : undefined
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}
async function refresh() {
  if (!busy) {
    const observed = revision
    try {
      const result = await request('state')
      if (observed === revision) render(result.state)
    } catch (error) {
      if (observed === revision) {
        render(null)
        status.textContent = error.message
      }
    }
  }
  setTimeout(refresh, 900)
}
for (const button of buttons) button.addEventListener('click', async () => {
  if (busy) return
  busy = true
  revision++
  render(currentState)
  notice.textContent = ''
  try {
    const result = await request('action', {action:button.dataset.action})
    currentState = result.state
    notice.textContent = result.message || ''
  } catch (error) { notice.textContent = error.message }
  finally { busy = false; render(currentState) }
})
if (pairing) refresh()
else status.textContent = 'Scan the QR code on the display to pair this phone.'
