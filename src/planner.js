import {scenarioSources} from './sources'
import {assets,smallIcons as icons} from './pack'

// IDs match the whiteboard so a brief can open directly at the current task.
const guidance=[
 ['Get everyone into the same meeting with one tap.','Book the room’s resource account and confirm it accepted the calendar invitation.'],
 ['Control what leaves the room. Hide me changes only the local preview.','Check privacy shutters and device permissions. Mic mutes the room and volume adjusts playback.'],
 ['Share a laptop without joining it to the call.','Use a supported HDMI capture input and an adapter that outputs video. Check auto-share settings before connecting.'],
 ['Keep remote colleagues visible beside shared work.','Check available layouts and display count. Focus needs shared content and Large gallery needs at least nine active video feeds.'],
 ['Recover when an invitation is missing from the room calendar.','Find the Teams meeting ID and passcode in the invitation. Lobby and access rules still apply.'],
 ['Carry the organizer’s plan through live notes and follow-up.','Enable Facilitator for the scheduled meeting. Check organizer Microsoft 365 Copilot licensing, meeting policy and consent. Add the agenda to the invite or Loop notes.'],
 ['Attribute a quote to a speaker and put names on camera tiles.','Check Teams Rooms Pro, supported microphones and camera, admin policies, invitation and consent. Create a voice profile in personal Teams, then a face profile. Use IntelliFrame and People recognition for the camera example.'],
 ['Capture in-person decisions without inviting remote participants.','Check Teams Rooms Pro, preview availability, policy and the home-screen setting. Notify participants and add names before transcription. Save for named recipients.'],
 ['Start a discussion without a booking.','Use a signed-in room with network access and a searchable directory. The people you request must accept.'],
 ['Help remote colleagues see who is speaking.','Use a supported camera, Cloud IntelliFrame and recognition settings. Invited users opt in with matching profiles. Remote layout controls affect that viewer alone.'],
 ['Present a single app without connecting a cable.','Use Teams desktop, an available nearby room, internet and Bluetooth beaconing. Check proximity and network discovery. During a call, join with audio off and share as a presenter.'],
 ['Share a mobile screen with the room.','Use Teams mobile with Bluetooth and internet within ten metres of the room. Allow screen broadcasting and silence notifications.'],
 ['Bring a meeting from a personal calendar to an available room.','Enable the room QR code and use Teams mobile. Current meetings and those within ten minutes qualify. After two minutes or with automatic acceptance disabled, accept at the room device.'],
 ['Enter a supported external meeting without setting up a laptop.','Enable the provider, allow network access and retain the original join link in the room mailbox. Direct Guest Join uses WebRTC and one display. Use a second device for presenting or compatible BYOD gear for native desktop features.'],
 ['Verify local display and presentation paths before handing over a room.','Follow the device wiring diagram. Distinguish HDMI output to the display from HDMI capture for the laptop. Check power, LAN, camera, audio and console links.'],
 ['Keep the gallery visible and reduce remote noise.','Use a role with mute permissions. Mute all affects other current participants. They may unmute themselves. The room mic is separate.']
]
export function showBrief({dialog,modal,lessons,lesson,expand}){
 const selected=Number.isInteger(lesson)?lesson:0
 modal('Features & requirements',`<div class="brief"><label>Choose a scenario<select>${lessons.map((l,i)=>`<option value="${i}" ${i===selected?'selected':''}>${l.title}</option>`).join('')}</select></label><article aria-live="polite"></article>
 <div class="actions"><button class="secondary" data-action="planner">Room planner</button><button class="primary" data-action="close">Done</button></div></div>`)
 const select=dialog.querySelector('select')
 select.onchange=()=>{
   const [benefit,needs]=guidance[select.value]
   dialog.querySelector('article').innerHTML=`<h3>${icons.Target} What it helps you do</h3><p>${benefit}</p><h3>${icons.ListChecks} What to set up</h3><p>${needs}</p>${scenarioSources(+select.value)}`
 }
 select.onchange()
 if(expand){const panel=dialog.querySelector('.scenarioSources');panel.open=true;panel.scrollIntoView({block:'nearest'})}
}

export function savePNG(canvas,name){
 canvas.toBlob(blob=>{
    if(!blob)return
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download=name+'.png'
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 },'image/png')
}
const surface=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
export function logoOnWall(ctx,image){
 const scale=Math.min(172/image.width,68/image.height)
 const w=image.width*scale,h=image.height*scale
 ctx.fillStyle='#fffc'
 ctx.beginPath();ctx.roundRect(45,302,w+28,h+22,8);ctx.fill()
 ctx.drawImage(image,59,313,w,h)
}

const setup={size:7,dual:false,digital:false,capture:false}
const choices=[['size','Room size',[[4,'Small'],[7,'Medium'],[10,'Large']]],['dual','Front displays',[[false,'One'],[true,'Two']]],['digital','Whiteboard',[[false,'Marker'],[true,'Digital']]]]
const previews=['Current room','Home','Gallery','Presentation','Whiteboard']
const roomPhotos={}
function photo(size){
 if(!roomPhotos[size]){
   const img=new Image()
   img.src=assets['plan'+size]
   roomPhotos[size]=img
 }
 return roomPhotos[size]
}
function writeBoard(digital){
 const pad=surface(960,540),c=pad.getContext('2d')
 c.fillStyle=digital?'#f9fcff':'#f1eeea';c.fillRect(0,0,960,540)
 if(digital){
   c.fillStyle='#d2d3e2'
   for(let x=10;x<960;x+=19)for(let y=10;y<540;y+=19)c.fillRect(x,y,2,2)
 }
 c.strokeStyle=digital?'#5252b9':'#312932';c.lineWidth=4;c.lineCap='round'
 c.beginPath();c.moveTo(98,143);c.quadraticCurveTo(402,136,626,142);c.stroke()
 c.fillStyle='#343342';c.font='600 80px Marker';c.fillText('Room pilot',100,105)
 c.font='500 65px Marker';c.fillText('1. Test audio',105,245);c.fillText('2. Invite the team',102,344);c.fillText('3. Launch on Friday',100,440)
 c.strokeStyle='#287368';c.beginPath();c.moveTo(542,211);c.lineTo(568,232);c.lineTo(612,173);c.stroke()
 return pad
}
// Project the board onto the right wall with the same horizon as the Blender camera.
function sideBoard(c,pad,scale){
 const left=864+625*scale, width=270*scale
 const horizon=540-1728*.082
 c.save()
 c.shadowColor='#22102055';c.shadowBlur=18;c.shadowOffsetX=4;c.shadowOffsetY=6
 c.beginPath()
 const top=x=>horizon-(x-864)*.285,bottom=x=>horizon+(x-864)*.43
 c.moveTo(left,top(left));c.lineTo(left+width,top(left+width));c.lineTo(left+width,bottom(left+width));c.lineTo(left,bottom(left));c.closePath()
 c.fillStyle=setup.digital?'#181922':'#8b7b68';c.fill()
 c.shadowColor='transparent'
 const frame=setup.digital?13:6
 for(let i=0;i<width-10;i++){
   const k=i/(width-10),source=960*k*895/(625+270*k),x=left+i+5
   c.drawImage(pad,source,0,6,540,x,top(x)+frame,1.3,bottom(x)-top(x)-2*frame)
 }
 if(setup.capture&&!setup.digital){
   // The camera is suspended from a short arm above the marker board.
   const x=left+width*.48,y=top(x)
   c.strokeStyle='#333339';c.lineWidth=7*scale;c.lineJoin='round'
   c.beginPath();c.moveTo(x,y);c.lineTo(x,y-38*scale);c.lineTo(x-72*scale,y-29*scale);c.stroke()
   c.fillStyle='#24232a'
   c.beginPath();c.roundRect(x-91*scale,y-37*scale,35*scale,23*scale,6);c.fill()
   c.fillStyle='#c0fff3';c.fillRect(x-68*scale,y-26*scale,5*scale,3*scale)
 }
 c.restore()
}
function mount(c,img,x,y,w){
 const h=w*9/16
 c.save()
 c.shadowColor='#20161089';c.shadowBlur=18;c.shadowOffsetY=6
 c.fillStyle='#171618';c.beginPath();c.roundRect(x-5,y-5,w+10,h+10,5);c.fill()
 c.shadowColor='transparent';c.drawImage(img,x,y,w,h)
 c.fillStyle='#dfffff';c.fillRect(x+w-16,y+h+1,3,1)
 c.restore()
}
function configText(single){
 const size={4:'Check that a wide-angle bar can see the nearest seats.',7:'Test the camera and microphone from the far chair.',10:'Verify long-range framing, sightlines and microphone coverage. Add a supported audio system if needed.'}
 return [
  size[setup.size],
  single?'Guest join uses one display, even in a two-display room.':setup.dual?'A second output and Teams Rooms Pro let people and content stay on separate displays.':'One display combines shared content and participant video.',
  setup.digital?'A paired touch device with Microsoft Whiteboard enabled lets remote participants co-edit with permission.':setup.capture?'A supported content camera shares the marker board as video. Remote attendees can read it.':'Only people in the room can read the marker board. Add a content camera to share it.'
 ]
}
export function openPlanner({dialog,modal,brand,wall,defaults,paintDisplay,refresh,guest,context}){
 let view=0,revision=0
 const fields=choices.map(([key,label,values])=>`<fieldset><legend>${label}</legend><div class="segments">${values.map(([value,name])=>`<button data-config="${key}" data-value="${value}">${name}${key==='size'?'<small>'+value+' seats</small>':''}</button>`).join('')}</div></fieldset>`).join('')
 modal('Room planner',`<section class="planner"><div class="concept">
   <div class="scene"><canvas width="1728" height="1080" aria-label="Room design preview"></canvas></div>
   <div class="previewBar"><label>Preview <select aria-label="Preview scenario">${previews.map((v,i)=>`<option value="${i}">${v}</option>`).join('')}</select></label>
   <button class="primary" data-plan="save" disabled>${icons.Camera} Save room PNG</button></div>
   <ul aria-live="polite"></ul>
 </div><aside>${fields}
   <label class="cameraAdd"><input type="checkbox"> Add a content camera</label>
   <div class="branding"><strong>Home screen logo</strong><div><button data-plan="logo">${icons.Wallpaper} Choose logo</button><button data-plan="remove">Remove</button></div>
   <input type="file" accept="image/png,image/jpeg,image/webp" hidden><p role="status"></p>
   <small>PNG, JPG or WebP. Shown in this session on the room and console home screens. Stays on this device.</small></div>
   <button class="fieldGuide" data-action="brief">${icons.BookOpen} Features & requirements</button>
 </aside></section><p class="planNotice">Layout changes stay in this preview. Practice uses the seven-seat room. Real hardware and cabling vary by kit.</p>`)
 const root=dialog.querySelector('.planner'),q=k=>root.querySelector(k)
 const canvas=q('canvas'),c=canvas.getContext('2d')
 const display=surface(1920,1080),second=surface(1920,1080)
 const save=q('[data-plan=save]'),file=q('input[type=file]')
 const draw=async()=>{
    const version=++revision
    save.disabled=true
    const single=guest&&view===0, dual=setup.dual&&!single
    const boardVisible=setup.digital||setup.capture
    q('select').value=view
    q('.cameraAdd').hidden=setup.digital
    q('input[type=checkbox]').checked=setup.capture
    q('[data-plan=remove]').hidden=!brand.logo
    for(const b of root.querySelectorAll('[data-config]'))b.setAttribute('aria-pressed',String(setup[b.dataset.config])===b.dataset.value)
    const details=configText(single)
    q('ul').innerHTML=details.map(t=>'<li>'+t+'</li>').join('')
    const img=photo(setup.size)
    await Promise.all([img.decode(),document.fonts.load('500 65px Marker')])
    if(version!==revision||!root.isConnected)return
    const scale=setup.size===10?30/36:1
    c.drawImage(img,0,0)
    const board=writeBoard(setup.digital)
    sideBoard(c,board,scale)
    const home=defaults(),gallery={...defaults(),joined:true,people:[0,1,2,3],title:'Room pilot',speaker:1}
    const blank=surface(960,540)
    blank.getContext('2d').fillRect(0,0,960,540)
    paintDisplay(display,view===1?home:gallery)
    let first=view===0?wall:display,other=blank
    if(view===0&&dual){
       if(context.share){
         paintDisplay(display,{...context,share:false,layout:'Gallery'})
         paintDisplay(second,{...context,layout:'Focus',chat:false,notes:false,caption:false,fac:false})
         first=display;other=second
       }else if(!context.joined&&!context.local&&!context.phone)other=wall
    }
    if(view===1)other=display
    if(view===3){
       paintDisplay(second,{...gallery,share:true,layout:dual?'Focus':'Gallery'})
       if(dual)other=second
       else first=second
    }
    if(view===4&&boardVisible){
       if(dual)other=board
       else first=board
    }
    const w=(dual?340:456)*scale
    const y=398+(dual?107:131)*scale-w*9/16
    mount(c,first,864-(dual?w+8:w/2),y,w)
    if(dual)mount(c,other,872,y,w)
    save.disabled=false
 }
 root.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.dataset.config){
     setup[b.dataset.config]=JSON.parse(b.dataset.value)
     if(b.dataset.config==='digital')view=4
     if(b.dataset.config==='dual'&&(view===2||view===0&&!context.share&&!context.joined&&!context.phone&&!context.local&&!guest))view=3
     draw()
   }
   if(b.dataset.plan==='save')savePNG(canvas,'teams-rooms-'+setup.size+'-seats')
   if(b.dataset.plan==='logo')file.click()
   if(b.dataset.plan==='remove'){brand.logo=null;file.value='';q('[role=status]').textContent='';view=1;refresh();draw()}
 }
 q('select').onchange=e=>{view=+e.target.value;draw()}
 q('input[type=checkbox]').onchange=e=>{setup.capture=e.target.checked;view=4;draw()}
 file.onchange=async()=>{
   const chosen=file.files[0]
   if(!chosen)return
   const msg=q('[role=status]')
   if(!['image/png','image/jpeg','image/webp'].includes(chosen.type)||chosen.size>10*1024*1024){msg.textContent='Choose a PNG, JPG or WebP up to 10 MB.';return}
   const url=URL.createObjectURL(chosen)
   try{
     const img=new Image();img.src=url;await img.decode()
     const scale=Math.min(1,768/img.width,420/img.height)
     const clean=surface(Math.max(1,Math.round(img.width*scale)),Math.max(1,Math.round(img.height*scale)))
     clean.getContext('2d').drawImage(img,0,0,clean.width,clean.height)
     const logo=new Image();logo.src=clean.toDataURL();await logo.decode()
     if(!root.isConnected||file.files[0]!==chosen)return
     brand.logo=logo;view=1;msg.textContent='Applied to both home screens.'
     refresh();draw()
   }catch{msg.textContent='Unable to open this image. Try another file.'}
   finally{URL.revokeObjectURL(url)}
 }
 draw()
}
