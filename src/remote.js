import {savePNG} from './planner'
import {assets,smallIcons as icons} from './pack'

const icon=k=>icons[k]||''

// The remote attendee's framing choices never change what the room sends.
export function updateRemoteSpeaker(dialog,s){
  const tile=dialog.querySelector('.remoteTile')
  if(!tile)return
  const active=s.mic&&s.speaker<0?-s.speaker-1:-1
  for(const person of tile.querySelectorAll('[data-face]')){
    person.classList.toggle('speaking',Number(person.dataset.face)===active)
  }
  if(s.activeSpeaker&&active>=0)tile.dataset.speaker=active
}

// Export the visible framing and labels without the training prompts or menu.
function captureTile(tile,photo){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.width=1920;canvas.height=1080
 ctx.fillStyle='#202021';ctx.fillRect(0,0,1920,1080)
 const bounds=tile.getBoundingClientRect(),scale=1920/bounds.width
 ctx.scale(scale,scale)
 for(const el of tile.querySelectorAll('.remoteFace,.wholeRoom,.panorama,.remoteSolo,.remoteName,.remoteOff')){
    const {left,top,width,height}=el.getBoundingClientRect(),x=left-bounds.left,y=top-bounds.top
    const style=getComputedStyle(el)
    ctx.save()
    ctx.beginPath();ctx.rect(x,y,width,height);ctx.clip()
    if(el.matches('.remoteName,.remoteOff')){
      ctx.fillStyle=style.backgroundColor;ctx.fillRect(x,y,width,height)
      ctx.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily
      ctx.fillStyle='#fff';ctx.textBaseline='middle'
      const name=el.textContent
      ctx.fillText(name,x+8,y+height/2,width-16)
    }else{
      const kx=width/photo.width,ky=height/photo.height
      const k=style.backgroundSize==='cover'?Math.max(kx,ky):style.backgroundSize==='contain'?Math.min(kx,ky):kx*parseFloat(style.backgroundSize)/100
      const w=photo.width*k,h=photo.height*k
      ctx.drawImage(photo,x+(width-w)*parseFloat(style.backgroundPositionX)/100,y+(height-h)*parseFloat(style.backgroundPositionY)/100,w,h)
      if(el.classList.contains('speaking')){ctx.strokeStyle='#a6a7ff';ctx.lineWidth=6;ctx.strokeRect(x,y,width,height)}
    }
    ctx.restore()
 }
 savePNG(canvas,'teams-rooms-remote')
}
export function openRemote({dialog,state:s,faceName,recognition,advance,guidance,photo}){
  const pref=s.viewer??={frame:true,panorama:true,labels:true}
  const camera=s.camera,canFrame=camera&&s.frame
  const labels=[faceName(0),faceName(1)]
  const root=document.createElement('section')
  root.className='remoteViewer'
  root.style.setProperty('--video','url('+assets.inroom+')')
  dialog.replaceChildren(root)
  dialog.setAttribute('aria-labelledby','remoteHeading')
  const get=selector=>root.querySelector(selector)
  const focus=action=>get('[data-far="'+action+'"]')?.focus({preventScroll:true})
  const options=()=>get('.remoteOptions')
  let timer
  function menu(open){
    if(!options())return
    options().hidden=!open
    get('[data-far=options]').setAttribute('aria-expanded',String(open))
    if(open)options().querySelector('button').focus({preventScroll:true})
    else focus('options')
  }
  function draw(){
    const framed=canFrame&&pref.frame
    const names=framed&&recognition&&pref.labels
    const panorama=framed&&pref.panorama
    const guide=guidance()
    const step=guide?.step[0]
    const showLabels=framed&&recognition
    const frameTarget=pref.frame?'wideView':'framedView'
    const panoTarget=pref.panorama?'panoOff':'panoOn'
    const labelTarget=pref.labels?'labelsOff':'labelsOn'
    const target=()=>{
      if(!guide)return ''
      if(step==='leave'||!canFrame||!recognition)return 'back'
      if(step==='framedView'||!framed)return frameTarget
      if(step==='labelsOff'||step==='labelsOn')return labelTarget
      if(step==='panoOff')return panoTarget
      return frameTarget
    }
    const next=target()
    const marked=action=>next===action?' aim':''
    const pointMenu=['framedView','wideView','panoOff','panoOn'].includes(next)
    const note=()=>{
      if(!camera)return 'The room camera is off. Turn it on at the console to send room video.'
      if(!s.frame)return (s.activeSpeaker?'Active speaker framing is on.':'The room is sending a single wide view.')+' Choose IntelliFrame in Camera settings on the console for individual views.'
      if(!recognition)return 'People recognition is off in the room. Open Camera settings on the console to enable it.'
      if(step==='leave')return 'Your changes affect only your view. Go back to the console and leave Weekly Sync.'
      if(next==='framedView')return 'You’re seeing the whole table. Open the room tile menu and choose Turn on IntelliFrame.'
      if(next==='panoOn')return 'Choose Show panorama in the tile menu to restore the wide strip.'
      if(next==='wideView')return 'Open the room tile menu and choose Turn off IntelliFrame to see the whole room.'
      if(next==='labelsOn')return 'Turn People Labels back on. Compare the name with the participant number.'
      if(next==='labelsOff')return 'Compare the two tiles. Hide People Labels with the training switch.'
      if(next==='panoOff'){
        const comparison=names&&labels[0]==='Priya Shah'&&labels[1]==='Participant 2'?'Priya opted in. Participant 2 has no matching profile. ':''
        return comparison+'Right-click the video or tap … and choose Hide panorama.'
      }
      if(!framed)return 'This wide view is just for you. Open the room tile menu to turn IntelliFrame back on.'
      if(!names)return 'The training switch hides labels for comparison. The room’s recognition setting is unchanged.'
      return 'Names depend on enrollment, invitation and room settings. Right-click the video or tap … for view options.'
    }
    const face=(name,i)=>`<div class="remoteFace" data-face="${i}">${names&&name?`<span class="remoteName">${name}</span>`:''}</div>`
    const picture=!camera?`<div class="remoteOff">${icon('VideoOff')}Room camera off</div>`:
      framed?`<div class="remoteFaces">${labels.map(face).join('')}</div>${panorama?'<div class="panorama" role="img" aria-label="Whole room panorama"></div>':''}`:
      s.activeSpeaker?'<div class="remoteSolo"></div>':'<div class="wholeRoom" role="img" aria-label="Wide view from the room camera"></div>'
    const option=(action,symbol,text)=>`<button data-far="${action}" class="remoteChoice${marked(action)}">${icon(symbol)}${text}</button>`
    root.innerHTML=`<div class="remoteTop">
       <div id="remoteHeading">${icon('Monitor')}Remote view <span>${s.title}</span></div>
       <button class="remoteCapture" data-far="capture" title="Save remote PNG" aria-label="Save remote PNG">${icon('Camera')}</button>
       <button class="remoteBack${marked('back')}" data-far="back">${icon('ArrowLeft')}Back to ${document.querySelector('#room.atConsole')?'console':'room'}</button>
      </div>
      <div class="remoteTile revealName${framed?' framed':''}" data-speaker="0" aria-label="Conf Room Rainier video">
       ${picture}
       <div class="roomBadge" tabindex="0" aria-label="Conf Room Rainier, ${s.mic?'microphone on':'muted'}"><span>Conf Room Rainier</span>${icon(s.mic?(framed?'ScanFace':'Video'):'MicOff')}</div>
       ${canFrame?`<button data-far="options" class="remoteMore${pointMenu?' aim':''}" aria-label="Room video options" aria-expanded="false" aria-controls="remoteChoices">${icon('Ellipsis')}</button>
       <div id="remoteChoices" class="remoteOptions" hidden>
        ${option(frameTarget,'ScanFace',pref.frame?'Turn off IntelliFrame':'Turn on IntelliFrame')}
        ${framed?option(panoTarget,'PanelTop',pref.panorama?'Hide panorama':'Show panorama'):''}
       </div>`:''}
      </div>
      <div class="remoteBottom${guide?' guidedRemote':''}">
        <div class="remoteHint" aria-live="polite">
         <strong>${guide?`Step ${guide.index} of ${guide.total} · ${guide.step[1]}`:'Remote attendee · Training preview'}</strong>
         <span>${note()}</span>
        </div>
        ${showLabels?`<button class="remoteLabels${marked(labelTarget)}" data-far="labels" role="switch" aria-label="People Labels" aria-checked="${pref.labels}"><span>People Labels<small>Training comparison</small></span><i></i></button>`:''}
      </div>`
    clearTimeout(timer)
    timer=setTimeout(()=>get('.remoteTile')?.classList.remove('revealName'),3000)
    updateRemoteSpeaker(dialog,s)
  }
  root.oncontextmenu=e=>{
    if(e.target.closest('.remoteTile')&&canFrame){e.preventDefault();menu(true)}
  }
  root.onclick=e=>{
    e.stopPropagation()
    const action=e.target.closest('button')?.dataset.far
    if(!action){if(options()&&!options().hidden)menu(false);return}
    if(action==='capture')return captureTile(get('.remoteTile'),photo)
    if(action==='back'){dialog.close();return}
    if(action==='options'){menu(options().hidden);return}
    if(action==='labels')pref.labels=!pref.labels
    else if(action==='wideView'||action==='framedView')pref.frame=action==='framedView'
    else if(action==='panoOn'||action==='panoOff')pref.panorama=action==='panoOn'
    else return
    advance(action==='labels'?(pref.labels?'labelsOn':'labelsOff'):action)
    draw()
    focus(action==='labels'?'labels':'options')
  }
  root.onkeydown=e=>{
    if(e.key==='Escape'&&options()&&!options().hidden){e.preventDefault();menu(false)}
    if(e.target.closest('.remoteOptions')&&['ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault()
      const items=Array.from(options().querySelectorAll('button'))
      items[(items.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus()
    }
  }
  dialog.addEventListener('close',()=>clearTimeout(timer),{once:true})
  draw()
  dialog.showModal()
  focus(get('.remoteLabels.aim')?'labels':get('.remoteMore')?'options':'back')
}
