import {personalView} from './personalViews'
import {zoomLogo} from './providers'
import {smallIcons as icons, assets} from './pack'

const next=(text,icon='ChevronRight',key='next')=>`<button data-device="${key}">${text} ${icons[icon]}</button>`
const event=next('Weekly Sync · 9:00 AM','Calendar')
const agenda=`<div class="agenda"><b>Agenda</b><div>Room pilot <time>2 min</time></div><div>Launch plan <time>3 min</time></div><div>Wrap-up <time>1 min</time></div></div>`
// These are simulator prompts on personal devices, separate from the room controls.
export function personalDevice({dialog,modal,mode,cast,recap,wall,finish,paired=false}){
 const laptop=['laptop','shareLaptop'].includes(mode==='endCast'?cast:mode)
 const summary=recap?.topics||[]
 const notes=summary.filter(t=>!t.todo).map(t=>t.text).slice(-3)
 const tasks=summary.filter(t=>t.todo).map(t=>t.name+' · '+t.text)
 const follow=`<div class="agenda"><b>Notes</b><p>${notes.join(' ')||'The organizer shared the room pilot agenda.'}</p><b>Follow-up tasks</b>${tasks.length?tasks.map(t=>`<p>□ ${t}</p>`).join(''):'<p>No tasks captured in this short call.</p><p><b>Organizer’s reminder</b><br>□ Confirm the pilot date with the team.</p>'}</div>`
 const flows={
   prepare:[
    ['Teams · Calendar',event,'Before the meeting, open the event on your phone. The organizer has enabled Facilitator.'],
    ['Weekly Sync',agenda+'<p>Bring feedback on the room and agree a launch date.</p>'+next('Ready to join','Check'),'The organizer prepared this agenda. Watch for the same topics and timer on the room display after you join.']
   ],
   followUp:[
    ['Teams · Chat',next('Weekly Sync','MessageSquare'),'After the meeting, open its chat on your phone. The sample recap is ready immediately.'],
    ['Weekly Sync',next('Recap','BookOpen'),'Open Recap to revisit the meeting. Real notes can take a few minutes to appear.'],
    ['Recap',next('Notes','NotebookText'),'Review what Facilitator captured while the room was connected.'],
    ['Weekly Sync',follow+next('Done','Check'),'Confirm actions and owners with your team before sharing AI notes.']
   ],
   scan:[
    ['Phone camera','<div class="viewfinder"><canvas width="410" height="360"></canvas></div>'+next('Scan room code','ScanLine'),'Aim at the QR code on the wall. This practice scan uses the room image and keeps your camera off.'],
    ['Phone camera','<div class="viewfinder"><canvas width="410" height="360"></canvas></div>'+next('Open in Teams','Smartphone'),'Open the link on your phone. The Teams app will confirm the room and show eligible meetings.'],
    'It’s 8:55 AM in this exercise. Pick a current meeting or one starting within ten minutes. The room accepts automatically and your phone joins in companion mode.'
   ],
   laptop:[
    'Open Settings and more (…) at the top of Teams. Bluetooth discovery is enabled in this practice room.',
    'Select Cast to find meeting rooms nearby.',
    'Check the room name before you share anything.',
    'Continue to your casting options.',
    'Choose Just cast for the people here. Cast and join also connects a scheduled online meeting.',
    'Continue to choose what to share.',
    'Choose a single window to keep other apps and notifications private.',
    'Confirm the window and look at the wall display.'
   ],
   phoneCast:[
    'Open More if Cast is missing from the navigation bar. Bluetooth and internet access are on.',
    'Select Cast to find a nearby room in Teams.',
    'Select Conf Room Rainier. Discovery works within about 10 metres.',
    'Tap Project my screen. Silence notifications first because everything on your screen will be visible.',
    'On this example iPhone, choose Teams for your broadcast.',
    'Tap Start Broadcast. Look at the wall display.'
   ],
   shareLaptop:[
    'On a laptop, open the same meeting. Keep the room as your only audio source to prevent echo.',
    'Join on your personal device with its camera off.',
    ['Meeting controls',next('Share','MonitorUp'),'Select Share on your laptop. Presenter permissions are required.'],
    'Share the presentation window. The room and remote attendees can see it.'
   ],
   sharePhone:[
    ['Teams · Weekly Sync',next('Join','Video'),'Open the same meeting on your phone. Use audio off and leave the room microphone in charge.'],
    ['Meeting controls',next('More','Ellipsis'),'Open More in Teams mobile.'],
    ['More',next('Share','MonitorUp'),'Choose Share with presenter permissions.'],
    ['Share',next('Share screen','Smartphone'),'Silence notifications and confirm that the screen can be shared.'],
    'Start presenting your screen from this example iPhone.'
   ],
   endCast:cast?.startsWith('share')?[
    ['Teams · Weekly Sync',next('Stop presenting','ScreenShareOff'),'Stop sharing on the presenting device. The room stays in the meeting.']
   ]:laptop?[
    ['Casting · Room pilot',next('End meeting','PhoneOff'),'End the meeting on the laptop to disconnect both devices. Leaving on the laptop alone can leave the room connected.']
   ]:[
    'Tap the red time indicator at the top of the phone.',
    'Stop the broadcast before opening private apps.'
   ]
 }
 let index=mode==='phoneCast'&&paired?3:0
 const choice={join:false,screen:false,sound:false,slides:false}
 const draw=()=>{
   const stages=flows[mode]
   const stage=stages[index]
   const hint=typeof stage==='string'?stage:stage[2]
   const app=personalView(mode,index,cast,choice)
   const fallback=app?'':`<div>${icons[laptop?'Laptop':'Smartphone']} ${stage[0]}</div>${stage[1]}`
   const message=choice.slides?'Select the sample presentation. Only these slides will be displayed.':
    mode==='laptop'&&index===5&&choice.join?'Next, pick content to share with Weekly Sync and the room.':
    mode==='laptop'&&index===7?'Select Cast to share '+(choice.screen==='deck'?'the presentation':choice.screen?'your entire screen':'the Room pilot window')+(choice.join?' in Weekly Sync.':' in this room.'):hint
   modal(laptop?'Practice on a laptop':'Practice on a phone',`<div class="personal"><div class="handset ${laptop?'computer':''} ${app?'deviceView':''}">${app||fallback}</div>
    <div class="personalText"><small>Device simulation · ${index+1} of ${stages.length}</small><p>${message}</p>${index?'<button data-device="previous">'+icons.ArrowLeft+' Back</button>':''}</div></div>`)
   const canvas=dialog.querySelector('.viewfinder canvas')
   if(canvas)canvas.getContext('2d').drawImage(wall,0,0,wall.width*.23,wall.height*.36,0,0,410,360)
   const body=dialog.querySelector('.personal')
   body.onclick=e=>{
     const action=e.target.closest('button')?.dataset.device
     if(!action)return
     if(action==='close')return dialog.close()
     if(action==='previous'&&choice.slides)choice.slides=false
     else if(action==='previous'&&paired&&index===3)return dialog.close()
     else if(action==='previous')index--
     else if(action==='stageBack')index=index>=6?5:3
     else if(action==='sound')choice.sound=!choice.sound
     else if(action==='slides')choice.slides=true
     else if(action==='castSlides')index=stages.length
     else if(action==='meet'||action==='cast'){
        // Other QR actions leave the scheduled-join exercise.
        modal('Switch to free practice?',`<p>${action==='meet'?'Meet now starts an instant meeting.':'Cast content starts a local presentation.'} To complete the QR exercise, choose Join beside Weekly Sync.</p>
         <div class="actions"><button class="secondary" id="qrStay">Stay in scenario</button><button class="primary" id="qrFree">Try it freely</button></div>`)
        dialog.querySelector('#qrStay').onclick=draw
        dialog.querySelector('#qrFree').onclick=()=>{dialog.close();finish(action==='meet'?'qrMeet':'qrCast')}
        return
     }
     else if(mode==='laptop'&&index>=4&&index<=5&&(action==='withMeeting'||e.target.closest('.castRow'))){
       choice.join=action==='withMeeting'
       index=5
     }
     else if(mode==='laptop'&&index>=6&&action!=='previous'&&!e.target.closest('.castNext')){
       choice.screen=action==='deck'?'deck':action==='screen'
       index=7
     }
     else index++
     if(index===stages.length){dialog.close();finish(mode,choice);return}
     draw()
   }
   dialog.scrollTop=0
 }
 draw()
}

export function guestConsole(s){
 const key=(a,title,icon)=>`<button data-sim="${a}">${icons[icon]}${title}</button>`
 return `<div class="guestCall">${zoomLogo}<strong>Partner review</strong><div>${key('mic',s.mic?'Mute':'Unmute',s.mic?'Mic':'MicOff')}${key('cam',s.camera?'Stop Video':'Start Video',s.camera?'Video':'VideoOff')}${key('leave','Leave','PhoneOff')}</div></div>`
}
export function guestChoice({modal,dialog,finish}){
 modal('Guest join or BYOD?',`<div class="decision"><p>With Direct Guest Join you used the room camera and audio to join a Zoom invitation. You can receive content on one display. The room’s HDMI input cannot present into this web meeting.</p>
 <h3>The next host requires a desktop-only tool. How can you use it with the room camera?</h3>
 ${next('Connect only the laptop’s HDMI cable','Cable','hdmi')}
 ${next('Use the laptop app and a compatible BYOD connection','Laptop','usb')}
 <p role="status"></p></div>`)
 const panel=dialog.querySelector('.decision')
 panel.onclick=e=>{
   const action=e.target.closest('button')?.dataset.device
   const response=panel.querySelector('[role=status]')
   if(action==='hdmi')response.innerHTML='HDMI sends picture and sound to a display. It cannot give your laptop access to the camera. Try again.'
   if(action==='usb')response.innerHTML='Use supported USB passthrough for the camera, speakers and mic. Connect video over HDMI or a supported USB-C dock. Select the room devices in the laptop app and keep the room out of the call to avoid echo. For a simple screen share you can often join on a second device with its audio off.'+next('Finish','Check','done')
   if(action==='done'){dialog.close();finish('byod')}
 }
}
const cables=[
 ['Room computer power','Power supply','Power the room computer using its approved adapter.','Plug'],
 ['Wired network','LAN','Connect to the meeting network for calendar and calling services.','Waypoints'],
 ['Camera and audio bar','USB','Connect the video bar to the computer for camera, microphone and sound.','Video'],
 ['Touch console','Console link','Use the manufacturer’s console connection. Some models use a USB extender or a paired network connection.','Tablet'],
 ['Front display','HDMI OUT','Send room video to the display and select that input on the display.','Monitor'],
 ['Guest laptop','HDMI IN','Feed a presentation into the room’s capture input.','Laptop']
]
export function connections({dialog,modal,finish}){
 let index=0
 const draw=()=>{
   const [device,port,help,icon]=cables[index]||[]
   const options=[4,2,1,5,0,3].map(i=>`<button data-port="${i}" ${i<index?'disabled':''}>${i<index?icons.Check:icons.Cable} ${cables[i][1]}</button>`)
   modal('Connect the room',`<div class="wiring"><small>Example Windows kit · ${index} / ${cables.length} connected</small>
    ${device?`<h3>${icons[icon]} ${device}</h3><p>${help}</p>`:'<h3>Ready for a presentation</h3><p>The computer can receive the laptop picture and send it to the front display.</p>'}
    <div class="ports">${options.join('')}</div>
    <p role="status">${device?'Choose a port on the room system.':'All six connections are in place.'}</p>
    ${device?'':next('Test HDMI at the console','MonitorUp')}</div>`)
   dialog.querySelector('.wiring').onclick=e=>{
     const b=e.target.closest('button')
     if(!b)return
     if(b.dataset.device){dialog.close();finish('wire');return}
     if(+b.dataset.port===index){index++;draw();return}
     dialog.querySelector('.wiring [role=status]').textContent='That port is for '+cables[+b.dataset.port][0].toLowerCase()+'. Try '+port+'.'
   }
 }
 draw()
}
