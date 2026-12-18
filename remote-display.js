export function setupPhoneRemote({snapshot, act, unlockSound}){
  const button=document.querySelector('#phone-control')
  const panel=document.querySelector('#phone-pairing')
  const qr=document.querySelector('#phone-qr')
  const link=document.querySelector('#phone-link')
  const status=document.querySelector('#phone-status')
  const disconnect=document.querySelector('#phone-disconnect')
  const auth=window.luckyRemoteHost
  const online=auth?.online===true
  let events, paired=false, generation=0

  function request(action,data={}){
    return fetch('/display/'+action,{
      method:'POST',
      headers:online?{'Content-Type':'application/json'}:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},
      body:JSON.stringify(data)
    }).then(async response=>{
      const result=await response.json()
      if(!response.ok)throw new Error(result.error)
      return result
    })
  }

  if(auth){
    events=new EventSource(online?'/display/events':'/display/events?auth='+encodeURIComponent(auth))
    events.onmessage=event=>{
      const {action,id}=JSON.parse(event.data)
      const message=paired?act(action):'Open Phone remote on the display to pair a phone.'
      request('result',{id,message,state:snapshot()}).catch(console.warn)
    }
    events.onerror=()=>{
      if(!paired)return
      paired=false
      qr.hidden=link.hidden=disconnect.hidden=true
      status.textContent='Display connection lost. Reopen Phone remote to pair again.'
    }
  }

  button.addEventListener('click',async()=>{
    if(panel.open){panel.close();return}
    panel.showModal()
    if(!auth){
      status.textContent='Start the local remote server with npm start, then open the display address printed in Terminal.'
      return
    }
    unlockSound()
    if(paired)return
    const attempt=++generation
    status.textContent='Preparing the QR code…'
    try{
      const result=await request('pair',{state:snapshot()})
      if(attempt!==generation)return
      paired=true
      qr.src=result.qr
      link.href=result.link
      qr.hidden=link.hidden=disconnect.hidden=false
      status.textContent=online?'Scan with your phone’s camera. Both devices need internet access.':'Scan with your phone’s camera while both devices are on the same Wi-Fi.'
    }catch(error){
      if(attempt===generation)status.textContent=error.message
    }
  })
  document.querySelector('#phone-close').addEventListener('click',()=>panel.close())
  disconnect.addEventListener('click',()=>{
    ++generation
    paired=false
    qr.hidden=link.hidden=disconnect.hidden=true
    status.textContent='Phone access ended. Reopen Phone remote to pair again.'
    request('revoke').catch(console.warn)
  })
  return function publishPhoneState(){
    if(paired)request('state',{state:snapshot()}).catch(console.warn)
  }
}
