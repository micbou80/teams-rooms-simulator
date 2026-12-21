import {official,links} from './sources'
import {calendarIcon,zoomLogo,guestEvent} from './providers'
import {personalDevice,connections,guestChoice,guestConsole} from './practice'
import {openPlanner,showBrief,savePNG,logoOnWall} from './planner'
import {handwritten} from './marker'
import {openRemote,updateRemoteSpeaker} from './remote'
import {sound} from './audio'
import {smallIcons as icons, assets} from './pack'
import {createRoom} from './room'
const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)],I=k=>icons[k]||''
const root=$('#room'),learn=$('#learn'),guide=$('#guide'),dialog=$('#dialog'),device=$('.device')
$$('[data-i]').forEach(n=>n.outerHTML=I(n.dataset.i))
$('.still').src=assets.entry
let page='room',tour=-1,dev=null,labels=true,tipTimer=null,lesson=null
let saved={}
try{saved=JSON.parse(localStorage.getItem('oresund1'))||{}}catch{}
let done=new Set(saved.done||[])
function progress(){
 $('#boardCount').textContent=done.size+' / '+lessons.length+' done'
 $('.boardSpot small').hidden=done.size>0
 const p=$('.progress')
 if(p)p.textContent=done.size+' of '+lessons.length+' complete'
 try{localStorage.setItem('oresund1',JSON.stringify({done:[...done]}))}catch{}
}
function toast(s){
 const t=$('.toast');clearTimeout(tipTimer);t.textContent=s;t.hidden=false
 tipTimer=setTimeout(()=>t.hidden=true,3200)
}
const room=createRoom(root,id=>inspect(id),name=>{root.classList.toggle('frontLooking',name==='front');root.classList.toggle('atConsole',name==='console');tray();$('.toast').hidden=true
 boardMode(name)
 if(name==='console'&&state.waitingForSeat){
    state.waitingForSeat=false
    state.started=Date.now()
    nextLine()
 }
 if(name==='walk')walkMode(true)
 else walkMode(false)
 $$('[data-view]').forEach(n=>n.classList.toggle('active',name===n.dataset.view))})
$('[data-view=room]').classList.add('active')

$$('[data-hold]').forEach(n=>{
 n.onpointerdown=e=>{n.setPointerCapture(e.pointerId);n.classList.add('held');room.down(n.dataset.hold)}
 n.onlostpointercapture=()=>{room.up(n.dataset.hold);n.classList.remove('held')}
 n.onclick=e=>{if(e.detail===0){room.down(n.dataset.hold);setTimeout(()=>room.up(n.dataset.hold),180)}}
})
function walkMode(on){
 root.classList.toggle('walking',on)
 $('[data-action=walk]').setAttribute('aria-pressed',String(on))
 $('.walkTip').hidden=!on
 if(on)root.classList.add('exploring')
}
function changeView(name){
 closePanel()
 if(dev)closeDevice(false)
 root.classList.add('exploring')
 if(name==='table')return approach()
 if(name==='room'){
   if(complete){lesson='free';complete=false;renderPractice()}
   root.classList.remove('exploring')
   walkMode(false)
 }
 room.go(name)
}
const directions={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||dialog.open)return
 if(page!=='room')return
 if(room.view==='approach'){
   if(e.key==='Escape')changeView('board')
   return
 }
 if(!guide.hidden){
   if(e.key==='Escape'){closePanel();return}
   if(e.target.closest('#guide')&&e.target.matches('input,textarea,select'))return
   if(!/^(?:[wasdqerf1234]|Home|Arrow.*)$/i.test(e.key))return
   closePanel()
 }
 if(e.key==='Escape'&&!$('#kit').hidden){tray();return}
 if(e.target.matches('input,textarea,select')&&e.key!=='Escape')return
 if(e.key==='Escape'&&!dev){
   if(room.view==='board')changeView('room')
   else if(menu&&room.view==='console'){simulate('dismiss')}
   else if(room.view==='console')changeView('return')
   return
 }
 const k=directions[e.key]||e.key.toLowerCase()
 if(['w','a','s','d','q','e','r','f'].includes(k)){
   e.preventDefault();if(dev)closeDevice(false);room.down(k)
 }
 if(k==='home'||k==='1')changeView('room')
 if(k==='2')changeView('table')
 if(k==='4')toBoard()
 if(k==='3'){if(room.view==='console')handle({action:'enlarge'});else changeView('front')}
 if(k==='+'||k==='=')room.zoom(.16)
 if(k==='-')room.zoom(-.16)
 if(k==='escape'&&dev)closeDevice()
 if(k==='?')help()
})
window.addEventListener('keyup',e=>room.up(directions[e.key]||e.key.toLowerCase()))
document.addEventListener('fullscreenchange',()=>{$('[data-action=full]').innerHTML=I(document.fullscreenElement?'Minimize':'Maximize')})
// Dragging across the wall should not count as a tap to enlarge it.
let wallPress=null
$('#expandWall').addEventListener('pointerdown',e=>{wallPress=[e.clientX,e.clientY]})
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('header,#learn,#guide,dialog')&&!guide.hidden)closePanel()
},true)
document.addEventListener('click',e=>{
 if(room.view==='approach')return
 const b=e.target.closest('button')
 if(b?.id==='expandWall'&&e.detail&&wallPress&&Math.hypot(wallPress[0]-e.clientX,wallPress[1]-e.clientY)>10)return
 if(b?.dataset.action==='tray'){tray($('#kit').hidden);return}
 tray()
 if(!b){if(e.target.classList.contains('popmask'))simulate('dismiss');return}
 const d=b.dataset
 if(d.nav==='learn')return room.view==='board'?changeView('room'):toBoard()
 if(d.nav){
    if(!$('#'+d.nav).hidden)return closePanel()
    return nav(d.nav)
 }
 if(d.view)return changeView(d.view)
 if(b.closest('#room')||d.action==='tour')closePanel()
 switch(d.action){
   case 'toggle':labels=!labels;b.setAttribute('aria-pressed',String(labels));root.classList.toggle('unlabelled',!labels);return
   case 'dismiss':root.classList.add('exploring');return
   case 'stepBack':return changeView('return')
   case 'walk':if(root.classList.contains('walking'))return changeView('room')
     if(dev)closeDevice(false)
     room.walk();walkMode(true);return
   case 'reset':return changeView('room')
   case 'zoomIn':return room.zoom(.18)
   case 'zoomOut':return room.zoom(-.18)
   case 'full':if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(()=>toast('Full screen is unavailable in this browser.'));else toast('Use your browser’s full-screen control.');return
   default:handle(d,b)
 }
})

const devices={
 touch:{title:'Touch console',icon:'Tablet',view:'table',summary:'The touch console is where you run the meeting. Find the room’s calendar on the right and controls for new meetings on the left.',hint:'If your meeting is on the calendar, tap Join. If it’s missing, check the room name or use Join with an ID.',action:'Try the console',lesson:0},
 display:{title:'Front display',icon:'Monitor',view:'front',summary:'The wall display shows the room schedule before a meeting. During a call it shows people and shared content. Use the table console to control it.',hint:'Choose Scan the room QR code on the whiteboard to practise with a simulated phone.',action:'Try a layout',lesson:3},
 video:{title:'Video bar',icon:'Video',view:'bar',summary:'The bar below the display has a camera, speakers and built-in microphones. Leave a clear line of sight from the camera to every seat.',hint:'Check the camera view before the meeting. Turn the camera off for the whole room using Camera. This does not mute the microphone.',action:'Practice camera controls',lesson:1},
}
const sequence=['touch','display','video']
const lessons=[
 {title:'Join a scheduled meeting',icon:'CalendarCheck',intro:'Join a scheduled meeting, mute and unmute the room, then leave.',steps:[
 ['join','Join Weekly Sync','Find Weekly Sync on the right side of the console. Select Join.'],
 ['mute','Mute the room','Tap Mic to mute the room.'],
 ['unmute','Unmute the room','Tap Mic again to unmute the room.'],
 ['leave','Leave the meeting','Select the red Leave button to disconnect the room.']],
 tip:'Invite the room when you schedule a meeting in Teams or Outlook. Once accepted, the booking appears on this calendar.'},
 {title:'Use the mic and camera',icon:'Mic',intro:'Check what others can hear and see, then restore both devices.',steps:[
 ['mute','Mute the room','A colleague needs a moment of privacy. Tap Mic to silence all room microphones.'],
 ['camOff','Turn off room video','Tap Camera to stop sending the room video. The microphone stays muted.'],
 ['camOn','Turn video back on','Tap Camera again. Open Training tools and select What others see to check the camera.'],
 ['unmute','Unmute the room','Tap Mic again when everyone is ready to speak.'],
 ['leave','Leave the meeting','Disconnect this room from the meeting.']],
 tip:'Mic changes what people on the call hear. The volume buttons change how loud they sound in this room.'},
 {title:'Share a laptop with HDMI',icon:'MonitorUp',intro:'Present a sample slide over HDMI and stop sharing safely.',steps:[
 ['cable','Connect a laptop','Select Connect HDMI. Close sensitive windows before sharing.'],
 ['source','Choose the source','Select Share and choose Connected device.'],
 ['share','Present the laptop','Tap Share on the console and choose the connected HDMI source. Check the front display.'],
 ['stop','Stop presenting','Select Stop sharing on the console. Your meeting continues.'],
 ['unplug','Disconnect the laptop','Use the cable control to unplug the laptop before you leave.'],
 ['leave','Leave the meeting','Disconnect this room from the meeting.']],
 tip:'Some rooms automatically share when a cable is connected. Others require you to select Share. This room uses manual sharing.'},
 {title:'Change the meeting layout',icon:'LayoutGrid',intro:'Switch between Front row and Gallery on the wall display.',steps:[
 ['front','Try Front row','Open View on the console and select Front row. Notice how participants move to the bottom of the display.'],
 ['gallery','Return to Gallery','Open View again and choose Gallery to give each person a tile.'],
 ['leave','Leave the meeting','Disconnect this room from the meeting.']],
 tip:'Changing the view changes this room’s display. Other participants can keep their preferred layout.'},
 {title:'Join with a meeting ID',icon:'Hash',intro:'Use the meeting ID and passcode when a booking is missing.',steps:[
 ['id','Find the alternate join option','The booking is missing. Select Join with an ID on the home screen.'],
 ['idJoin','Enter the practice details','Use meeting ID 123 456 7890 and passcode Room07, then select Join. Use only these sample details.'],
 ['leave','Leave the meeting','Return the room to the home screen.']],
 tip:'In a real meeting, find the meeting ID and passcode in your invitation. These details are different from a phone conference ID.'}
]
/** Extra lessons use the very same mounted controller as free exploration. */
lessons.push(
 {title:'Use Facilitator',icon:'Sparkles',intro:'See the agenda, shared notes and follow-up tasks on the wall.',steps:[
 ['prepare','Review the agenda','Read the organizer’s plan.'],
 ['join','Start Weekly Sync','Join from the room.'],
 ['notes','Open meeting notes','The organizer enabled Facilitator for Weekly Sync. Select the notebook on the console. Look at the right side of the display.'],
 ['chat','Check meeting chat','Select Chat. Facilitator shares an agenda here. The room can read the thread. Send prompts from personal Teams.'],
 ['leave','Leave the meeting','Select Leave.'],
 ['followUp','Read follow-up notes','Check the meeting recap.']],
 tip:'The room shows read-only meeting notes. A licensed organizer or participant can enable Facilitator. Edit notes in Teams on your own device.'},
 {title:'Try voice and face recognition',icon:'ScanFace',intro:'Compare face labels and speaker names in a transcript.',steps:[
 ['profiles','Match a profile','Compare voice and face results.'],
 ['captions','Show speaker names','Select More, then turn on live captions.'],
 ['namesOff','Compare face labels','Open Camera settings and turn People recognition off.'],
 ['namesOn','Identify people','Turn People recognition back on. Priya enrolled in Teams. Lars has no profile.'],
 ['frameOff','Try group framing','Use the arrow beside Camera. Choose Group framing. Look at the single room view. Voice attribution still works.'],
 ['leave','Leave the meeting','Select the red phone to disconnect the room.']],
 tip:'Enrollment happens in personal Teams settings. A compatible room, policy, scheduled invitation and participant consent are required for recognition.'},
 {title:'Take notes in person',icon:'NotebookText',intro:'Capture a room-only discussion, save the notes and review the recap.',steps:[
 ['take','Start with Facilitator','Tap the notes icon at the bottom of the home screen.'],
 ['startLocal','Confirm transcription','Read the notice. Let everyone know before you start. Select Start taking notes.'],
 ['saveLocal','End and save','Watch the meeting notes appear on the wall. Choose Save notes on the console.'],
 ['sendLocal','Give attendees access','Choose a name, then save. Open Recap in personal Teams.']],
 tip:'Save before you leave. Unsaved in-person notes are discarded. The simulator holds only the latest recap until you reload.'}
)
lessons.push({title:'Start an instant meeting',icon:'UserPlus',intro:'Start a call with Meet now and invite a colleague by name.',steps:[
 ['meet','Start a meeting','Choose Meet now.'],
 ['select','Find a colleague','Search for Mia and choose Mia Hansen.'],
 ['request','Invite Mia','Select Request to join.'],
 ['leave','Leave the meeting','Once Mia arrives, leave the meeting.']],
 tip:'Meet now starts the meeting immediately. Invite participants by searching for them.'})
const remoteLesson=lessons.length
lessons.push({title:'Try People Labels remotely',icon:'Monitor',intro:'See the room as a remote attendee and compare people labels, the panorama and the full room.',steps:[
 ['join','Join Weekly Sync','Start at the room console.'],
 ['remote','Look into the room','Open Remote view to see the meeting from a personal Teams client.'],
 ['labelsOff','Hide the labels','Use the training switch to hide People Labels.'],
 ['labelsOn','Compare names','Turn People Labels back on. Priya enrolled in Teams. The other attendee has no face profile.'],
 ['panoOff','Hide the panorama','Right-click the room video or select … and choose Hide panorama.'],
 ['wideView','See the whole room','Use the tile menu to turn off IntelliFrame for your view only.'],
 ['framedView','See individual faces','Turn IntelliFrame back on from the room tile menu.'],
 ['leave','Leave the meeting','Go back to the console and leave Weekly Sync.']],
 tip:'The room sends video. Your desktop view can show individual participants or the whole table.'})
// Keep completed task IDs stable across releases.
for(const [title,icon,steps] of [
 ['Cast from a laptop','Laptop',[['laptop','Send a window to the room.'],['endCast','End casting on the laptop.']]],
 ['Cast from a phone','Smartphone',[['phoneCast','Share your phone screen.'],['endCast','Stop sharing on the phone.']]],
 ['Scan the room QR code','QrCode',[['scan','Join from your phone calendar.'],['leave','Leave from the room.']]],
 ['Join a Zoom guest meeting','Video',[['guestJoin','Tap Join for Partner review with the Zoom logo.'],['leave','Leave the guest meeting.'],['byod','Choose how to share content.']]],
 ['Connect the room cables','Plug',[['wire','Connect the room equipment.'],['shareMenu','Present over HDMI.'],['stop','End local sharing.'],['unplug','Disconnect the laptop.']]],
 ['Manage the gallery','LayoutGrid',[['hide','Hide the room preview.'],['show','Restore the preview.'],['muteAll','Mute the other participants.'],['chat','Read the meeting chat.'],['leave','Leave the meeting.']]]
]){
 lessons.push({title,icon,intro:steps[0][1],steps:steps.map(([k,t])=>[k,t,t]),tip:steps[0][1]})
}
progress()
const guideItems=[
 ['ListChecks','Which features does this simulator cover?','Select any of the 16 handwritten tasks on the whiteboard to move to the console. Try casting, QR join, guest meetings, cabling or gallery controls. Enter an ID, start an instant meeting, share content and save notes on the console. People, voices, recaps and meeting content are examples. Recognition and Facilitator are simulated. No live meetings, sign-in, device settings, feedback submission or phone connections are available.'],
 ['Monitor','What can I see as a remote attendee?','During a meeting, open Training tools → Remote view. Right-click the room video to hide its panorama or turn off IntelliFrame just for yourself. The simulator also offers a People Labels comparison. In Teams, names depend on the room settings, invitation and enrollment. A participant without a matching profile can appear as a number.',String(remoteLesson)],
 ['UserPlus','How do I manage people in a meeting?','Choose a name on the console. Pin for me changes only this room’s view. Unpin to restore the gallery. If your role allows, you can remove a participant. To invite someone, type their name, select it, then choose Request to join. Search for Mia in the practice room.','8'],
 ['LayoutGrid','Why is Large gallery unavailable?','Large gallery needs at least nine people with their cameras on. This single-display practice room has four remote video participants. During a presentation, use View → Focus on content to hide the gallery.','3'],
 ['Tablet','How do I use the touch console here?','Select the touch console on the table or press 2. Tap its actual screen to control the meeting. Click the wall display for a closer look. Choose Back to room to walk without ending your call. Press 2 again to return.','free'],
 ['Sparkles','How does Facilitator work?','In Weekly Sync, the organizer has enabled Facilitator. Tap Notes for the shared meeting notes, or Chat for an agenda and questions. Both are read-only in the room. To ask Facilitator a question, use your personal Teams chat. Availability depends on licensing and your organization’s policies.','5'],
 ['ScanFace','How do I set up voice and face recognition?','Opt in on your personal Teams desktop under Settings → Recognition. Create a voice profile first, then a face profile. You can remove profiles later. An invited, enrolled participant can be recognized by a supported Teams Rooms Pro device when the organization permits it. Cloud IntelliFrame shows face labels to remote attendees. Use Training tools → People & recognition here to test fictional profiles. Conference rooms cannot create personal profiles.','6'],
 ['AudioWaveform','What is speaker attribution?','Teams can match room speech to enrolled, invited people in the transcript. Without a match, it can show an anonymous speaker or the room name. Voice recognition works independently of the camera. Turning off the room mic prevents new room speech reaching the meeting.','6'],
 ['NotebookText','Can I take notes without a scheduled meeting?','In supported rooms, use Tap to take notes, notify everyone about transcription, add in-room names and start. Save notes and choose who may access them before leaving. Availability of this preview feature depends on licensing, policies and region. No audio or video is recorded in this simulation.','7'],
 ['CalendarDays','How do I book this room?','In Teams or Outlook, create a Teams meeting. Add the room as a location using the room finder or invite its email address. Send the invitation and check for the room’s acceptance. On arrival, confirm the room name and select Join.','0'],
 ['Hash','My meeting is missing','Check the room name, date and time. If the room wasn’t invited, add it to the invitation and send an update. For a Teams meeting, you can also select Join with an ID on the console and enter the meeting ID and passcode from the invite.','4'],
 ['QrCode','What does the QR code do?','In an equipped room, scan the code using your mobile camera and open Teams. Pick the meeting you want to join with the room or cast from your phone. The options depend on your organization. Use the phone simulation to practise without your camera. The sample code has no live room behind it.','12'],
 ['AudioLines','How do I prevent echo?','Use the room as the only audio source. When joining on another device in the same room, select Don’t use audio or turn off its mic and speakers. Muting only the laptop mic can still cause echo.','1'],
 ['Mic','People can’t hear us','Check the room’s Mic button. A slash means the room is muted. Unmute it, check that the video bar is clear and ask a remote participant to confirm. If you can’t hear them, turn up room speaker volume.','1'],
 ['Video','How do I check the camera?','Turn on Camera and check the self-view on the wall display. Make sure a laptop lid, bag or other object isn’t blocking the bar. On supported equipment, choose a framing mode from camera settings.','1'],
 ['Laptop','How do I present from a laptop?','Connect the room’s HDMI cable. If sharing doesn’t start automatically, select Share and choose Connected device, then Share. Check the wall display. Stop sharing and disconnect the cable when finished.','2'],
 ['Cast','Can I share without a cable?','On a supported Teams desktop client, open Settings and more, then Cast. Select the nearby room, select content and start casting. Check that Bluetooth is enabled if the room doesn’t appear. Availability varies by device and policy.','10'],
 ['Smartphone','How can I present from my phone?','In an available room, use Teams mobile → More → Cast. If the room is already in your meeting, join on the phone with audio off and share from the meeting controls. Use Training tools for the simulation.','11'],
 ['Video','When do I need BYOD?','Direct Guest Join lets the room join a supported meeting such as Zoom using its calendar. The provider controls the guest experience. For features requiring a desktop app, connect the laptop to a compatible USB passthrough system and the display. HDMI alone cannot connect the room camera.','13'],
 ['Plug','Where do the HDMI cables go?','HDMI OUT goes from the room system to a display. HDMI IN receives a presentation from the laptop. Follow the kit manufacturer’s wiring diagram.','14'],
 ['Users','Who does Mute all affect?','Mute all silences the other people currently connected to the meeting. It leaves the room microphone unchanged. A new participant can join with audio, and people can usually unmute themselves. Use Mic to mute the room.','15'],
 ['LayoutDashboard','How do I show a customer a setup?','Select Room planner at the entrance or in Training tools. Choose room size, displays and whiteboard. Use the preview menu and Save room PNG. Add a logo for this session. Use Save display PNG to capture a clean image of the wall screen.'],
 ['Monitor','Which layout should I use?','Open View on the in-meeting console. Gallery gives participants their own tiles. Front row places participants near eye level below the content. Available layouts depend on the room configuration.','3'],
 ['Users','How do I start a quick meeting?','Select Meet now on the console. Use the people list to look up someone by name and invite them. Select their name, then Request to join. To finish, select Leave.','8'],
 ['Volume2','How do I get help in a real room?','Check the room’s posted support instructions. The question mark on compatible consoles provides feedback or problem reporting. If a device is offline, contact your organization’s meeting room support team.'],
 ['DoorOpen','What should I do before I go?','Stop sharing, unplug any devices and choose Leave on the console. Confirm that the room returns to the calendar before your next private conversation.']
]
function button(action,txt,icon='',cls='primary'){return '<button class="'+cls+'" data-action="'+action+'">'+I(icon)+txt+'</button>'}
function closeBtn(action){return '<button class="icon small" aria-label="Close" data-action="'+action+'">'+I('X')+'</button>'}
function closePanel(){
  guide.hidden=true
  root.classList.remove('hasGuide')
  $$('header [data-nav]').forEach(n=>n.setAttribute('aria-expanded','false'))
  room.request()
}
function nav(next){
 if(dialog.open)dialog.close()
 tray();$('.toast').hidden=true
 if(dev)closeDevice(false)
 room.clear()
 closePanel()
 if(next==='learn')return toBoard()
 if(next==='guide'){
   showGuide()
   guide.hidden=false
   root.classList.add('hasGuide')
 }
 $('header [data-nav="'+next+'"]')?.setAttribute('aria-expanded','true')
 room.request()
}
function help(){
 modal('Using the simulator','<p>Select <b>Whiteboard</b> or walk up and tap the board. Tap a handwritten task to move straight to the touch console. Follow the highlighted controls. On the board, an underline marks your current task and a check mark shows each task you finish. To practice freely, choose <b>Touch console</b> at the bottom of the room. Use <b>Back to room</b> to step away while the meeting continues. Tap the wall display to enlarge it.</p><div class="keylist">'+
 [['Walk','W A S D','or arrow keys'],['Look around','Drag','or Q / E to turn'],['Look up or down','R F',''],['Zoom','+ −','or pinch / scroll'],['Switch view','1 2 3','room, console, front'],['Whiteboard','4','pick a scenario'],['Return to start','Home',''],['Close a panel','Esc','']].map(([a,b,c])=>'<div><strong>'+a+'</strong><span><kbd>'+b+'</kbd> '+c+'</span></div>').join('')+
 '</div><p>Select Walk to show movement controls. Follow the step above the console and the yellow arrow pointing to the next control. Quick guide includes Microsoft screenshots. Drag to look around and tap the floor to move. Movement pauses while you use the console.</p><p>Meetings, voices and video tiles are simulated. Your microphone and camera stay private. The speaker beside Training tools silences the training audio.</p>'+(room.photo?'<p class="notice">3D is unavailable in this browser. You can still use the photo views and practice all scenarios. For free movement, enable WebGL 2.</p>':'')+'<div class="actions">'+button('close','Got it')+'</div>')
}
function modal(title,body){
 dialog.innerHTML='<div class="heading"><h2 id="modalTitle">'+title+'</h2>'+closeBtn('close')+'</div>'+body
 dialog.setAttribute('aria-labelledby','modalTitle')
 if(!dialog.open)dialog.showModal()
 room.clear()
}
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}}
function inspect(id,index=-1){
 closePanel()
 if(id==='board')return toBoard()
 if(!devices[id])return
 if(index<0&&id==='touch')return approach()
 if(index<0&&id==='display'&&(active()||room.view==='console'||room.view==='front'))return handle({action:'enlarge'})
 let d=devices[id]
 dev=id;tour=index;device.hidden=false
 root.classList.add('inspecting','exploring')
 const guided=index>=0
 device.innerHTML='<div class="heading"><span class="overline">'+I(guided?'Route':d.icon)+(guided?'Guided tour · '+(index+1)+' of '+sequence.length:'Room device')+'</span>'+closeBtn('closeDevice')+'</div>'+
 (guided?'<div class="stepbar">'+sequence.map((s,i)=>'<span class="'+(i<=index?'filled':'')+'"></span>').join('')+'</div>':'')+
 '<h2>'+d.title+'</h2><p>'+d.summary+'</p><div class="tip">'+I('Lightbulb')+'<span>'+d.hint+'</span></div><div class="actions">'+
 (guided?(index?button('prevDevice','Back','ChevronLeft','secondary'):'')+button('nextDevice',index===sequence.length-1?'Start scenario':'Next device',index===sequence.length-1?'GraduationCap':'ArrowRight','primary reverse'):button('focusDevice',id==='video'?'Camera view':'Zoom in',id==='video'?'Video':'ZoomIn','secondary')+button(id==='touch'?'free':'deviceLesson',d.action,'Play'))+'</div>'
 room.go(d.view,id);device.scrollTop=0
}
function closeDevice(reset=true){
 device.hidden=true;tour=-1;dev=null;root.classList.remove('inspecting')
 room.setFocus(null);if(reset)room.go()
}
function references(){
 return '<details class="evidence"><summary>'+I('Monitor')+'Compare with Microsoft screenshots'+I('ChevronDown')+'</summary><p>Select a published example to enlarge it. For screenshots by task, use the information button next to a scenario. The practice room uses simulated content, a single display and an HDMI cable. Your controls depend on software version, equipment, licensing and policy.</p><p>The console is an interactive reconstruction. Some layouts, including ID entry, dialing and saving in-person notes, are based on documented actions without a matching screenshot. Guidance and fictional recognition profiles belong to the simulator.</p><div class="refs">'+official.map(([title,img],i)=>'<button data-ref="'+i+'"><img loading="lazy" src="'+assets[img]+'" alt="">'+title+'</button>').join('')+'</div></details>'
}
function reference(i,scenario){
 const [title,img,link]=official[i]
 modal(title,'<div class="sourceImage"><img src="'+assets[img]+'" alt="'+title+'"><a href="'+links[link]+'" rel="noopener" target="_blank">Source · Microsoft '+(links[link].includes('learn.microsoft.com')?'Learn':'Support')+' '+I('ArrowUpRight')+'</a>'+(scenario===undefined?'':'<button class="text-btn" data-action="brief" data-return="'+scenario+'">Back to scenario details</button>')+'</div>')
}

function showGuide(){
 guide.innerHTML='<div class="returnBar"><button data-action="closePanel">'+I('ArrowLeft')+'Back to room</button></div><section class="content narrow"><span class="overline">'+I('BookOpen')+'Teams Rooms on Windows</span><h1>Quick guide</h1><p>Find practical answers before, during and after a meeting.</p><label class="search">'+I('Search')+'<input type="search" autocomplete="off" placeholder="Search the guide" aria-label="Search the guide"></label><div class="faq">'+references()+guideItems.map(([ic,name,body,num])=>'<details><summary>'+I(ic)+name+I('ChevronDown')+'</summary><p>'+body+'</p>'+(num!==undefined?'<button class="text-btn" data-lesson="'+num+'">Try it in practice '+I('ArrowRight')+'</button>':'')+'</details>').join('')+'</div><p class="none" hidden>No answers found. Try “audio”, “join” or “camera”.</p><p class="credits">This independent training simulator uses <a target="_blank" rel="noopener" href="https://support.microsoft.com/en-us/teams/calls-devices/microsoft-teams-rooms-windows">Microsoft’s Windows guide</a>, <a target="_blank" rel="noopener" href="https://learn.microsoft.com/en-us/microsoftteams/rooms/facilitator-teams-rooms">Facilitator</a> and <a target="_blank" rel="noopener" href="https://learn.microsoft.com/en-us/microsoftteams/rooms/teams-rooms-people-recognition">recognition guidance</a>. Exact screens vary by device and configuration. Practice meetings stay on this device.</p></section>'
 guide.scrollTop=0
 const input=$('.search input',guide)
 input.oninput=()=>{
   let show=0
   $$('.faq details').forEach(el=>{el.hidden=!el.textContent.toLowerCase().includes(input.value.toLowerCase().trim());if(!el.hidden)show++})
   $('.none').hidden=!!show
 }
}
// Order the checklist by use case, keeping the IDs of saved lessons stable.
const plan=[[0,4,8],[1,2,3],[5,6,remoteLesson,7],[10,11,12,13,14,15]]
const topics=['Join & start','Meeting controls','AI & recognition']
const keywords=['calendar scheduled booking weekly sync leave first','audio video mute privacy microphone','hdmi presentation powerpoint cable laptop','gallery front row view layout','passcode code missing calendar','notes chat ai','attribution face speaker intelliframe voice','facilitator ai recap transcript','meet now invite people add','remote far-end far end desktop video labels intelliframe framing panorama room camera names participant recognition']
topics.push('Devices and setup')
keywords.push('wireless share desktop teams','mobile wireless share smartphone iphone','camera smartphone scan join mobile','direct guest join dgj zoom webex byod','cabling connectivity network hdmi setup','mute all chat hide me preview picture in picture')
const boardTools=$('.boardTools'),find=$('.boardFind'),searchBox=$('.boardTools label'),query=$('input',searchBox)
function showLessons(){
  const continuing=inLesson()&&!complete
  const task=(i,row)=>{
    const l=lessons[i],here=continuing&&lesson===i,passed=done.has(i)
    const status=here?'Resume':passed?'Completed':''
    return '<li><button class="scenario'+(passed?' passed':'')+(here?' here':'')+'" data-lesson="'+i+'" aria-description="'+l.intro+'" aria-label="'+l.title+(status?' · '+status:'')+'">'+
      handwritten(l.title,row,passed)+'</button></li>'
  }
  learn.style.setProperty('--rows',Math.ceil(lessons.length/2))
  learn.innerHTML='<span class="progress"></span><ul class="checklist">'+plan.flat().map(task).join('')+
    '</ul><p class="noPicks" hidden>Try “join”, “notes” or “HDMI”.</p>'
  progress()
  $('[data-action=clearProgress]').hidden=!done.size
  query.oninput()
}
query.oninput=()=>{
  const parts=query.value.toLowerCase().trim().split(/\s+/)
  let count=0
  // Keep the writing in place as search highlights matching tasks.
  for(const b of $$('.scenario',learn)){
    const i=+b.dataset.lesson
    const text=[lessons[i].title,keywords[i],topics[plan.findIndex(g=>g.includes(i))]].join(' ').toLowerCase()
    b.disabled=!parts.every(q=>text.includes(q))
    if(!b.disabled)count++
  }
  $('.noPicks',learn).hidden=!!count
}
find.onclick=()=>{find.hidden=true;searchBox.hidden=false;query.focus()}
function clearFilter(){
  query.value=''
  find.hidden=false;searchBox.hidden=true
  if($('.noPicks',learn))query.oninput()
}
$('button',searchBox).onclick=()=>{clearFilter();find.focus()}
query.onkeydown=e=>{
  if(e.key==='Enter')$('.scenario:enabled',learn)?.click()
  if(e.key==='Escape'){e.stopPropagation();clearFilter();find.focus()}
}
function boardMode(name){
  const at=name==='board'
  root.classList.toggle('atBoard',at)
  root.classList.toggle('atDoor',name==='room')
  boardTools.hidden=!at
  clearFilter()
  const label=at?'Back to room':'Go to scenario whiteboard'
  $('.roomMenu').setAttribute('aria-label',label)
  $('.roomMenu').title=label
  if(at)showLessons()
}
function toBoard(){
  if(dialog.open)dialog.close()
  if(complete){lesson='free';complete=false;renderPractice()}
  closePanel();tray();room.clear()
  if(dev)closeDevice(false)
  if(room.view==='board'){showLessons();room.request();return}
  changeView('board')
}
function choose(n){
  room.clear()
  if(lesson===n&&!complete)approach(true)
  else begin(n,true)
}

// Meeting state is local and is shared by the console, the display and the 3D scene.
const people=['Aaron Buxton','Mia Hansen','Sofia Lind','Alex Chan']
const swatches=['#d9bce9','#ffc893','#9cdfcd','#adbcff']
const initials=s=>s.split(' ').map(v=>v[0]).slice(0,2).join('')
let idx=0,complete=false,menu='',flash=''
const wall=$('#wall'),surface=$('#surface')
const locals=['Priya Shah','Lars Jensen']
const photos={}
for(const key of ['people','inroom','display']){
 const img=photos[key]=new Image()
 img.onload=()=>{if(page==='room')refreshRoom()}
 img.src=assets[key]
}
const brand={logo:null}
let profiles,policies,recap=null
function sampleProfiles(){
 profiles=[{voice:true,face:true},{voice:false,face:false}]
 policies={voice:true,face:true}
}
sampleProfiles()
function defaults(){return {phone:false,danish:false,joined:false,local:false,title:'Weekly Sync',mic:true,camera:true,layout:'Gallery',share:false,cable:false,vol:60,people:[],pending:[],chat:false,raised:false,muted:new Set(),caption:false,system:60,frame:true,activeSpeaker:false,enhanced:true,query:'',source:false,incoming:true,pin:null,hide:false,priority:false,fac:false,notes:false,started:0,turn:0,lines:[],speaker:null,last:0,topics:[],roster:[0,1],access:[],reaction:'',pulse:0,paused:false}}
let state=defaults()
const active=()=>state.joined||state.share||state.local||state.phone
const inLesson=()=>typeof lesson==='number'
const scheduled=()=>state.joined&&state.title==='Weekly Sync'
const elapsed=()=>Math.floor((Date.now()-state.started)/1000)
const clock=n=>[Math.floor(n/60),n%60].map(t=>('0'+t).slice(-2)).join(':')
const spark=()=>'<span class="spark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'
function approach(fromBoard=false){
 closePanel()
 tray();walkMode(false)
 if(dev)closeDevice(false)
 if(lesson===null)lesson='free'
 if(page!=='room')nav('room')
 root.classList.add('exploring')
 renderPractice()
 room.go('console',null,fromBoard)
}
function begin(num,fromBoard=false){
 if(dialog.open)dialog.close()
 $('.toast').hidden=true
 sound.unlock();sound.stop();sound.volume(60)
 lesson=num==='free'?'free':Number(num)
 idx=0;complete=false;flash='';menu=''
 state=defaults()
 sampleProfiles()
 if(lesson===13)state.guestInvite=true
 if([1,2,3,6,15].includes(lesson))connect('Weekly Sync',[0,1,2,3],true,fromBoard)
 approach(fromBoard)
}
function connect(name,ids,ready=false,fromBoard=false,guest=false){
 sound.unlock();sound.stop()
 const weekly=name==='Weekly Sync'
 state={...defaults(),vol:state.vol,system:state.system,danish:state.danish,cable:state.cable,joined:true,guest,title:name,started:Date.now(),fac:weekly,people:ready?ids:[],pending:ready?[]:ids.slice(),roster:weekly?[0,1]:[]}
 if(ready&&fromBoard)state.waitingForSeat=true
 else if(ready)nextLine()
 else if(ids.length)arrivals()
}
function arrivals(){
 const s=state
 if(!s.pending.length)return
 const id=s.pending.shift()
 s.people.push(id)
 if(!s.lines.length)nextLine()
 setTimeout(()=>{
   if(s!==state||!s.pending.length)return
   arrivals()
   updateList()
   refreshRoom()
 },1000)
}
function updateList(){
 const list=$('#surface .roster')
 if(list){
   const scroll=list.scrollTop,typing=document.activeElement?.id==='findPerson'
   list.outerHTML=roster()
   $('#surface .roster').scrollTop=scroll;localize($('#surface .roster'));configureSearch();if(typing)$('#findPerson').focus({preventScroll:true})
 }
}
function canName(i){return policies.voice&&profiles[i].voice&&state.roster.includes(i)}
function speaker(i){return canName(i)?locals[i]:'Speaker '+(i+1)}
function faceName(i){return state.frame&&policies.face?(state.roster.includes(i)&&profiles[i].face?locals[i]:'Participant '+(i+1)):''}
// Scripted agenda. A negative source denotes a speaker at the conference table.
const talk=[
 [0,'Let’s review the pilot for the new meeting rooms.','Review the room pilot and agree on a launch date.'],
 [-1,'We tested all seven seats. Everyone could hear clearly.','All seven seats passed the audio test.'],
 [1,'Can we add instructions for sharing a laptop screen?','Include HDMI sharing in the room guide.'],
 [-2,'I’ll update the guide with the HDMI steps by Thursday.','Update the guide by Thursday.',true],
 [2,'The team would like to try it on Friday.','Friday is the proposed launch day.'],
 [3,'I can run the training at ten on Friday.','Host training on Friday at 10 AM.',true],
 [-1,'Friday at ten works. I’ll send the invitation.','Send the training invitation.',true],
 [0,'Let’s check the new camera framing as well.','Check camera framing before launch.'],
 [-2,'The people in the room have separate tiles now.','Individual camera tiles are available.'],
 [1,'I’ll collect feedback after the first session.','Collect feedback after the session.',true],
 [2,'We should test the captions before people arrive.','Test captions before training.'],
 [3,'I’ll check the captions before we start.','Check live captions.',true],
 [0,'Thanks, everyone. We’re ready for Friday.','The team confirmed the launch plan.']
]
const localTalk=[talk[1],[-2,'Let’s have a quick demo on Friday.','Hold a demo on Friday.'],talk[6],talk[3],[-1,'I’ll check the microphone before the demo.','Check the microphone.',true],talk[8]]
function utter([id,words,summary,todo]){
 const s=state
 if(id<0?!s.mic:s.muted.has(id)||!s.people.includes(id))return false
 const name=id<0?speaker(-1-id):people[id]
 s.last=Date.now();s.speaker=id
 sound.say(id,words)
 s.lines.push({name,words,at:clock(elapsed()),sec:elapsed(),id})
 if(s.fac&&summary&&!s.topics.some(x=>x.text===summary))s.topics.push({text:summary,name,todo})
 return true
}
function nextLine(){
 let s=state,script=s.local?localTalk:talk
 if(!s.local&&(!s.people.length||s.guest))return
 while(s.turn<script.length){
   const line=script[s.turn++]
   if(utter(line))break
 }
}
function repeatScript(){
 state.turn=0
 nextLine()
 refreshRoom();syncOutput()
 if(dialog.open)review()
}
function speak(i){
 if(!state.mic)return
 utter([-(i+1),i?'I’ll test the display before the next meeting.':'I’ll send our meeting notes to the team.',i?'Test the display.':'Send the meeting notes.',true])
 syncOutput();refreshRoom();profileDialog()
}
setInterval(()=>{
 let s=state
 if(s.waitingForSeat||(!s.local&&!s.joined&&!s.phone)||page!=='room')return
 let now=Date.now(),t=elapsed()
 const clockEl=$('#surface .clock')
 if(clockEl)clockEl.textContent=clock(t)
 if(s.reaction&&now>s.pulse+3900)s.reaction=''
 if(!s.phone&&!s.guest&&now-s.last>=7000){
   s.speaker=null
   if(s.joined||s.mic)nextLine()
   if(!s.local&&!s.guest&&s.speaker===null&&s.people.length>1&&s.turn>=talk.length){
     const speaking=s.people.filter(i=>!s.muted.has(i))
     if(speaking.length)s.speaker=speaking[Math.floor(t/7)%speaking.length]
   }
   s.last=now
   syncOutput()
 }
 if(page==='room')refreshRoom()
},1000)

function check(action,msg=''){
 let expected=inLesson()?lessons[lesson].steps[idx]?.[0]:null
 flash=msg
 if(expected&&expected===action){
    idx++
    // A learner can mute the roster before opening View.
    if(lessons[lesson].steps[idx]?.[0]==='muteAll'&&state.people.length&&state.people.every(id=>state.muted.has(id)))idx++
    if(idx===lessons[lesson].steps.length){
       complete=true;done.add(lesson);showLessons()
    }
 }
 renderPractice()
}
function pill(i){return '<span class="avatar" style="background-image:url('+assets.people+');background-size:355.5% 200%;background-position:'+(i%2?'84.8%':'15.2%')+' '+(i<2?'0':'100%')+'"></span>'}
const homeKeys=[
 ['meet','Meet now','Video'],['call','Call','Phone'],['shareMenu','Share','MonitorUp'],
 ['id','Join with an ID','Hash'],['language','Language','Languages'],['more','More','Ellipsis']
]
function roomTime(){return lesson===12?'8:55 AM':'8:41 AM'}
function homeScreen(){
 const guest=state.guestInvite
 const subject=guest?'Partner review':'Weekly Sync'
 const time=roomTime()
 return '<div class="homeUI" style="background-image:linear-gradient(100deg,#18132652,#1012260d),url('+assets.backdrop+')">'+
 '<div class="homeLeft"><div class="homeInfo"><div class="qrBlock"><div class="sampleQR" title="Sample QR code for illustration"><img alt="Sample QR code" src="'+assets.touch+'"></div><small>Join your meeting<br>with this room</small></div>'+
 '<div><small>MONDAY, JUNE 12</small><strong>'+time+'</strong><span>'+I('Monitor')+' Conf Room Rainier</span><span class="roomNumber">'+I('Grid2X2')+' 555-123-4567</span></div>'+(brand.logo?'<img class="brandMark" alt="Customer logo" src="'+brand.logo.src+'">':'')+'</div>'+
 '<div class="homeGrid">'+homeKeys.map(([key,label,icon])=>'<button data-sim="'+(key==='shareMenu'&&state.share?'stop':key)+'"><span>'+I(key==='shareMenu'&&state.share?'ScreenShareOff':icon)+'</span>'+(key==='shareMenu'&&state.share?'Stop sharing':label)+'</button>').join('')+'</div></div>'+
 '<div class="calendarUI"><section>'+calendarIcon(guest)+'<div class="calText"><b>'+subject+'</b><span>9:00 AM – 10:00 AM</span><span>Aaron Buxton</span></div><button class="joinNow" data-sim="'+(guest?'guestJoin':'join')+'" aria-label="Join '+subject+(guest?' on Zoom':'')+'">Join</button></section>'+
 '<button data-sim="scrum"><span><b>Daily SCRUM</b><small>10:00 AM – 11:00 AM</small></span>'+I('ChevronRight')+'</button>'+
 '<button disabled><span><b>Available</b><small>11:00 AM – 12:00 PM</small></span></button>'+
 '<button data-sim="quarter"><span><b>Quarter Review</b><small>12:00 PM – 1:00 PM</small></span>'+I('ChevronRight')+'</button></div>'+
 '<div class="homeFooter"><button class="take" data-sim="take">'+spark()+'Tap to take notes</button><button data-sim="support" aria-label="Report a problem">'+I('CircleHelp')+'</button></div></div>'
}


function roster(){
 const s=state
 return '<div class="roster"><div class="nameBar"><label class="invite"><input id="findPerson" placeholder="Type a name" aria-label="Type a name" autocomplete="off">'+I('Search')+'</label></div><div class="matches" hidden></div><div class="rosterList"><div class="participants">⌄ &nbsp;In the meeting ('+(s.people.length+1+(s.fac?1:0))+')'+(s.people.length?'<button data-sim="muteAll" '+(s.people.every(i=>s.muted.has(i))?'disabled':'')+'>Mute all</button>':'')+'</div>'+
 (s.fac?'<button class="person agent" data-sim="manage" aria-label="Manage Facilitator">'+spark()+'Facilitator</button>':'')+
 '<button class="person" data-sim="self"><span class="avatar">CR</span>Conf Room Rainier '+(s.raised?I('Hand'):'')+I(s.mic?'Mic':'MicOff')+'</button>'+
 s.people.map(i=>'<button class="person" data-sim="member'+i+'">'+pill(i)+'<span>'+people[i]+(i===0&&scheduled()?'<small>Organizer</small>':'')+'</span>'+'<span class="micState" aria-label="'+(s.muted.has(i)?'Muted':'Unmuted')+'">'+I(s.muted.has(i)?'MicOff':'Mic')+'</span>'+'</button>').join('')+
 s.pending.map(i=>'<div class="person waiting">'+pill(i)+people[i]+' · Joining…</div>').join('')+'</div></div>'
}
function configureSearch(){
 const input=$('#findPerson')
 if(!input)return
 const matches=$('.matches'), list=$('.rosterList')
 input.oninput=()=>{
   const q=input.value.trim().toLowerCase()
   state.query=input.value
   matches.hidden=!q;list.hidden=!!q
   const found=people.map((p,i)=>!state.people.includes(i)&&!state.pending.includes(i)&&p.toLowerCase().includes(q)?'<button class="person" data-sim="select'+i+'">'+pill(i)+p+'</button>':'').filter(Boolean)
   matches.innerHTML=found.length?'<div>Not in this meeting</div>'+found.join(''):'<div>No results</div>'
   localize(matches)
   if(lesson===8&&['select','request'].includes(lessons[lesson].steps[idx]?.[0])){
      const mia=q&&$('[data-sim=select1]',matches)
      $('.invite',surface).classList.toggle('hinted',!mia)
      if(mia){mia.classList.add('hinted');mia.setAttribute('aria-describedby','coach')}
      $('#coach p').innerHTML=mia?'Select <b>Mia Hansen</b>.':hintText('find')
      pointToControl()
   }
 }
 input.onkeydown=e=>{
   if(e.key==='Enter'&&input.value.trim())$('button',matches)?.click()
   if(e.key==='Escape'){input.value='';input.oninput();input.blur();e.stopPropagation()}
 }
 if(state.query){input.value=state.query;input.oninput()}
}
function simButton(id,name,icon,cl=''){
 return '<button class="'+cl+'" data-sim="'+id+'" aria-label="'+name+'" title="'+name+'">'+I(icon)+'</button>'
}
function inMeeting(){
 let s=state
 return '<div class="inmeeting"><div class="inmain"><div class="meetingLogo">'+$('.roomMenu svg').outerHTML+'</div><strong>'+roomTime()+'</strong><small>Conf Room Rainier</small><h2>'+s.title+'</h2>'+(scheduled()?'<p class="eventInfo">9:00 AM – 10:00 AM<br>Aaron Buxton</p>':'')+'<p class="idtext">'+I('Hash')+' Meeting ID: &nbsp;123 456 7890</p></div>'+roster()+
 '<div class="meetingbar">'+simButton('layout','View','LayoutGrid')+'<span class="clock">'+clock(elapsed())+'</span><div class="spacer"></div>'+
 simButton('chat',s.chat?'Hide chat':'Show chat','MessageSquare',s.chat?'on':'')+simButton('hand',s.raised?'Lower hand':'Raise hand','Hand',s.raised?'on':'')+
 simButton('react','Reactions','Smile')+(scheduled()?simButton('notes',s.notes?'Hide meeting notes':'Meeting notes','NotebookText',s.notes?'on':''):'')+simButton('more','More','Ellipsis')+
 '<div class="volume">'+simButton('quieter','Volume down','Minus')+simButton('sound',s.vol?'Mute speakers':'Unmute speakers',s.vol?'Volume2':'VolumeX')+simButton('louder','Volume up','Plus')+'</div>'+
 '<div class="camBtns">'+simButton('cam',s.camera?'Turn camera off':'Turn camera on',s.camera?'Video':'VideoOff',!s.camera?'off':'')+simButton('cameraSettings','Camera settings','ChevronDown')+'</div>'+
 simButton('mic',s.mic?'Mute microphone':'Unmute microphone',s.mic?'Mic':'MicOff',!s.mic?'off':'')+
 simButton(s.share?'stop':'shareMenu',s.share?'Stop sharing':'Share',s.share?'ScreenShareOff':'MonitorUp',s.share?'stop':'')+
 simButton('leave','Leave','PhoneOff','end')+'</div></div>'
}
function menuBody(){
 if(!menu)return ''
 const s=state
 const choice=(k,ic,t,on=false,disabled=false)=>'<button data-sim="'+k+'" '+(disabled?'disabled':'')+' class="choice">'+I(ic)+t+(on?I('Check'):'')+'</button>'
 const opt=(key,name,on,disabled=false)=>'<button data-sim="'+key+'" class="viewOpt" aria-pressed="'+on+'" '+(disabled?'disabled':'')+'><span></span>'+name+'</button>'
 const pop=(cl,body)=>'<div class="popmask"><section class="pop '+cl+'">'+simButton('dismiss','Close console menu','X','closeMenu')+body+'</section></div>'
 switch(menu){
 case 'layout':return pop('viewMenu','<div>'+choice('gallery','LayoutGrid','Gallery',s.layout==='Gallery')+choice('large','Grid2X2','Large gallery',false,true)+choice('front','PanelTop','Front row',s.layout==='Front row')+(s.share?choice('focus','Presentation','Focus on content',s.layout==='Focus'):'')+'</div><div><h3>Customize your view</h3><div class="viewHelp">Choose what and how content is shown in the meeting room.</div>'+opt('priority','Prioritize video',s.priority)+opt('hide','Hide me',s.hide)+opt('chat','Chat',s.chat)+'</div>')
 case 'cameraSettings':{
   const toggle=(key,name,on,hint,disabled=false)=>opt(key,'<div>'+name+'<small>'+hint+'</small></div>',on,disabled)
   const frame=(key,icon,name,on,hint)=>choice(key,icon,'<div>'+name+'</div><small>'+hint+'</small>',on,!s.enhanced)
   return pop('cameraMenu','<h3>Camera settings</h3><div class="cameraGrid"><div>'+cameraFeed()+'<small>Source</small><div class="oneCam">Camera 1</div>'+toggle('recognize','People recognition',policies.face,'Use provided biometrics to recognize and label in-room attendees.')+toggle('farEnd','Far-end camera control',false,'Remote meeting participants can control the camera view.',true)+'</div><div>'+toggle('enhance','Enhanced Framing',s.enhanced,'Enhance focus and framing of in-room attendees.')+frame('frame','LayoutGrid','IntelliFrame',s.frame,'Enhance focus and framing of in-room attendees.')+frame('group','Users','Group framing',!s.frame&&!s.activeSpeaker&&s.enhanced,'Automatically center and focus on everyone in the room.')+frame('speakerFocus','User','Active speaker',s.activeSpeaker,'Automatically center and focus on the person talking.')+'</div></div>')
 }
 case 'shareMenu':return pop('sharePicker','<h3>'+(s.joined?'Share in the meeting':'Share')+'</h3><button data-sim="source" '+(!s.cable?'disabled':'')+' aria-pressed="'+s.source+'"><span>'+I('MonitorUp')+'HDMI '+(s.cable?'connected':'disconnected')+'</span><strong>Connected device</strong><small>Share content with HDMI</small></button><div class="shareFooter"><button class="doJoin" data-sim="share" '+(!s.cable||!s.source?'disabled':'')+'>Share</button></div>')
 case 'request':return pop('contactMenu','<div class="person">'+pill(s.selected)+people[s.selected]+'</div>'+choice('requestJoin','UserPlus','Request to join'))
 case 'member':case 'self':{
   const i=menu==='self'?-1:s.selected
   return pop('contactMenu','<div class="person">'+(i===-1?'Conf Room Rainier':pill(i)+people[i])+'</div>'+choice('pin','MapPin',s.pin===i?'Unpin for me':'Pin for me')+(i===-1||i===0&&scheduled()?'':choice('expel','User','Remove from meeting')))
 }
 case 'manage':return pop('contactMenu','<div class="person">'+spark()+'Facilitator</div>'+choice('remove','User','Remove from meeting'))
 
 }
 return consoleOptions(pop,choice)
}
// The physical controller and wall share state. Guidance is rendered outside #surface.
function deviceButton(k,label,primary=false,attrs=''){
 return '<button class="deviceBtn'+(primary?' ctPrimary':'')+'" data-sim="'+k+'" '+attrs+'>'+label+'</button>'
}
function localPeople(key){
 const ids=state[key]
 return '<div class="localPeople">'+locals.map((name,i)=>'<button data-sim="pick'+i+'" aria-pressed="'+ids.includes(i)+'">'+I(ids.includes(i)?'Check':'UserPlus')+name+'</button>').join('')+'</div>'
}
function keypad(){
 return '<form id="dialer" autocomplete="off"><div class="callLine"><label class="callNumber"><input id="number" aria-label="Phone number" inputmode="tel" autocomplete="off" maxlength="20"><button type="button" aria-label="Backspace" data-digit="back">'+I('Delete')+'</button></label></div><div class="dialpad">'+[...'123456789*0#'].map((digit,i)=>'<button type="button" data-digit="'+digit+'">'+digit+'<small>'+(['','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ','','+',''][i])+'</small></button>').join('')+'</div><button class="deviceBtn ctPrimary" type="submit" data-sim="dial">'+I('Phone')+'Call</button></form>'
}
function speakerControls(s){
 return '<div class="volume">'+simButton('quieter','Volume down','Minus')+simButton('sound',s.vol?'Mute speakers':'Unmute speakers',s.vol?'Volume2':'VolumeX')+simButton('louder','Volume up','Plus')+'</div>'
}
function sessionScreen(){
 const s=state
 return '<div class="deviceSession"><div class="sessionContent">'+(s.local?spark()+'<h2>Facilitator is taking notes</h2><p>Save notes to access them later</p>':'<div class="audioContact">'+I('Phone')+'</div><h2>555 0100</h2>')+'</div><div class="meetingbar sessionBar"><span class="clock">'+clock(elapsed())+'</span><div class="grow"></div>'+
 (s.local?'':speakerControls(s))+simButton('mic',s.mic?'Mute microphone':'Unmute microphone',s.mic?'Mic':'MicOff',!s.mic?'off':'')+
 (s.local?deviceButton('discard','Discard')+deviceButton('saveLocal','Save notes',true):simButton('endCall','Hang up','PhoneOff','end'))+'</div></div>'
}
function consoleOptions(pop,choice){
 const s=state
 const footer=html=>'<div class="deviceActions">'+html+'</div>'
 const cancel=deviceButton('dismiss','Cancel')
 const form=(cls,title,body)=>pop('deviceForm '+cls,'<h3>'+title+'</h3>'+body)
 switch(menu){
 case 'id':return form('joinById','Join with an ID',
   '<form id="joinId" novalidate autocomplete="off"><div class="provider"><span class="teamsLogo" aria-hidden="true"></span><select id="meetingProvider" aria-label="Meeting platform"><option value="teams">Microsoft Teams</option><option value="zoom">Zoom</option></select></div>'+
   '<div class="joinFields"><label>Meeting ID<input id="meetingId" inputmode="numeric" maxlength="16" spellcheck="false" autocomplete="off" required></label>'+
   '<label>Passcode<input id="passcode" maxlength="16" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off" required></label></div>'+
   footer(deviceButton('dismiss','Cancel',false,'type="button"')+deviceButton('idJoin','Join',true,'type="submit"'))+'</form>')
 case 'call':return pop('deviceForm dialConsole','<select aria-label="Call type"><option>Teams call</option></select>'+keypad())
 case 'take':return form('noteForm','<span class="agentHeading">'+spark()+'Take notes with Facilitator</span>',
   '<p>Transcription will start. Everyone in the room should know that their speech will be transcribed.</p>'+
   '<h4>Add people in the room</h4>'+localPeople('roster')+footer(cancel+deviceButton('startLocal','Start taking notes',true)))
 case 'saveLocal':return form('noteForm','Save notes','<p>Who should have access to the meeting notes and transcript?</p>'+localPeople('access')+footer(cancel+deviceButton('sendLocal','Save',true,s.access.length?'':'disabled')))
 case 'discard':return form('noteForm','Discard notes?','<p>Unsaved notes and the transcript will be deleted.</p>'+footer(cancel+deviceButton('delete','Discard',true)))
 case 'react':return pop('reactionMenu','<div class="react">'+reactions.map(([name,symbol],i)=>'<button title="'+name+'" aria-label="'+name+'" data-sim="emoji'+i+'">'+symbol+'</button>').join('')+'</div>')
 case 'scrum':case 'quarter':return form('detailsForm',menu==='scrum'?'Daily SCRUM':'Quarter Review','<div class="whenRow">'+I('CalendarDays')+(menu==='scrum'?'10:00 AM – 11:00 AM':'12:00 PM – 1:00 PM')+'</div><div class="whenRow">'+I('MapPin')+'Conf Room Rainier</div>')
 case 'more':return s.joined?pop('deviceOptions inCallOptions',
    choice('captions','Captions',s.caption?'Turn off live captions':'Turn on live captions')+choice('incoming',s.incoming?'VideoOff':'Video',s.incoming?'Turn off incoming video':'Turn on incoming video')):
    pop('deviceOptions systemOpts','<h3>System volume</h3><div class="volumeRow">'+simButton('sysDown','System volume down','Minus')+'<input type="range" min="0" max="100" step="5" aria-label="System volume" id="systemVolume" value="'+s.system+'">'+simButton('sysUp','System volume up','Plus')+'</div>'+choice('support','CircleHelp','Help'))
 case 'support':return pop('deviceOptions supportOpts',choice('report','CircleAlert','Report a problem')+choice('feedback','MessageSquare','Give feedback'))
 case 'language':return pop('deviceOptions langOpts','<h3>Language</h3>'+choice('english','Languages','English (United States)',!s.danish)+choice('danish','Languages','Dansk (Danmark)',s.danish))
 }
 return ''
}
function setupConsole(){
 const s=state
 function invalid(el,text){
   el.setAttribute('aria-invalid','true')
   el.focus({preventScroll:true})
   el.select()
   const p=$('#coach p')
   if(p){p.textContent=text;p.classList.add('retry')}
 }
 const sys=$('#systemVolume')
 if(sys)sys.oninput=()=>{s.system=Number(sys.value)}
 const phone=$('#dialer')
 if(phone){
   const num=$('#number')
   num.value=s.number||''
   num.oninput=()=>{s.number=num.value;num.removeAttribute('aria-invalid')}
   for(const b of $$('[data-digit]',phone))b.onclick=()=>{
     let key=b.dataset.digit
     num.value=key==='back'?num.value.slice(0,-1):(num.value+key).slice(0,20)
     num.oninput()
   }
   phone.onsubmit=e=>{
     e.preventDefault()
     if(num.value.replace(/\s/g,'')!=='5550100')return invalid(num,'Use the sample number 555 0100.')
     s.phone=true;s.started=Date.now();s.number='';menu='';flash='';s.mic=true
     sound.unlock();sound.volume(s.vol,true);renderPractice()
   }
 }
 const form=$('#joinId')
 if(form){
    const id=$('#meetingId'),pin=$('#passcode')
    const provider=$('#meetingProvider')
    provider.value=s.provider||'teams'
    const showPlatform=()=>$('.teamsLogo',form).innerHTML=provider.value==='zoom'?zoomLogo:$('.roomMenu svg').outerHTML
    provider.onchange=()=>{s.provider=provider.value;showPlatform()}
    showPlatform()
    id.value=s.idValue||'';pin.value=s.pinValue||''
    const guideFields=()=>{
      if(!inLesson()||lessons[lesson].steps[idx]?.[0]!=='idJoin')return
      const next=id.value.replace(/\s/g,'')!=='1234567890'?id:pin.value.trim()!=='Room07'?pin:$('[data-sim=idJoin]',form)
      const old=$('.hinted',form)
      if(old!==next){
        old?.classList.remove('hinted')
        old?.removeAttribute('aria-describedby')
        next.classList.add('hinted')
        next.setAttribute('aria-describedby','coach')
        pointToControl()
      }
      const cue=$('#coach p')
      const message=next===id?hintText('idJoin'):next===pin?'Enter passcode <b>Room07</b>.':'Tap <b>Join</b> to enter the meeting.'
      if(cue.innerHTML!==message){cue.classList.remove('retry');cue.innerHTML=message}
    }
    guideFields()
    id.oninput=()=>{s.idValue=id.value;id.removeAttribute('aria-invalid');guideFields()}
    pin.oninput=()=>{s.pinValue=pin.value;pin.removeAttribute('aria-invalid');guideFields()}
    form.onsubmit=e=>{
      e.preventDefault()
      if(id.value.replace(/\s/g,'')!=='1234567890')return invalid(id,'Enter the sample ID 123 456 7890.')
      if(pin.value.trim()!=='Room07')return invalid(pin,'Use Room07 with a capital R and a zero.')
      if(provider.value==='zoom')return joinZoom('idJoin')
      join('idJoin','Project review')
    }
 }
}

// Selected labels are localized for the Danish practice room. Meetings retain their own language.
const deskDa={
 'MONDAY, JUNE 12':'MANDAG DEN 12. JUNI','8:41 AM':'08.41','Meet now':'Møde nu','Call':'Ring op','Share':'Del','Join with an ID':'Deltag med et id','Language':'Sprog','More':'Mere','Join':'Deltag','Available':'Ledig','Tap to take notes':'Tryk for at tage noter',
 '9:00 AM – 10:00 AM':'09.00 – 10.00','10:00 AM – 11:00 AM':'10.00 – 11.00','11:00 AM – 12:00 PM':'11.00 – 12.00','12:00 PM – 1:00 PM':'12.00 – 13.00','Meeting ID':'Møde-id','Meeting ID:':'Møde-id:','Passcode':'Adgangskode','Cancel':'Annuller','Teams call':'Teams-opkald','Phone number':'Telefonnummer','Backspace':'Slet','Give feedback':'Giv feedback','Report a problem':'Rapportér et problem','System volume':'Systemlydstyrke','Help':'Hjælp','Type a name':'Skriv et navn','Mute all':'Slå lyd fra for alle','Organizer':'Arrangør','View':'Vis','Show chat':'Vis chat','Hide chat':'Skjul chat','Raise hand':'Ræk hånden op','Lower hand':'Sænk hånden','Reactions':'Reaktioner','Meeting notes':'Mødenoter','Turn camera off':'Slå kamera fra','Turn camera on':'Slå kamera til','Turn off live captions':'Slå liveundertekster fra','Turn on live captions':'Slå liveundertekster til','Turn off incoming video':'Slå indgående video fra','Turn on incoming video':'Slå indgående video til','Camera settings':'Kameraindstillinger','People recognition':'Persongenkendelse','Enhanced Framing':'Forbedret indramning','Source':'Kilde','Camera 1':'Kamera 1','Group framing':'Gruppeindramning','Active speaker':'Aktiv taler','Far-end camera control':'Fjernstyring af kamera','Mute microphone':'Slå mikrofon fra','Unmute microphone':'Slå mikrofon til','Leave':'Forlad','Hang up':'Læg på','Request to join':'Anmod om at deltage','Pin for me':'Fastgør for mig','Unpin for me':'Frigør for mig','Remove from meeting':'Fjern fra mødet','Stop sharing':'Stop deling','Share in the meeting':'Del i mødet','Connected device':'Tilsluttet enhed','Share content with HDMI':'Del indhold med HDMI','HDMI connected':'HDMI tilsluttet','HDMI disconnected':'HDMI ikke tilsluttet','Customize your view':'Tilpas din visning','Large gallery':'Stort galleri','Gallery':'Galleri','Front row':'Forreste række','Focus on content':'Fokus på indhold','Hide me':'Skjul mig','Prioritize video':'Prioriter video','Take notes with Facilitator':'Tag noter med Facilitator','Start taking notes':'Begynd at tage noter','Save notes':'Gem noter','Save':'Gem','Discard':'Slet','Discard notes?':'Slet noter?','Facilitator is taking notes':'Facilitator tager noter','Save notes to access them later':'Gem noter for at tilgå dem senere','Add people in the room':'Tilføj personer i lokalet','Transcription will start. Everyone in the room should know that their speech will be transcribed.':'Transskriptionen starter. Alle i lokalet skal vide, at deres tale transskriberes.','Who should have access to the meeting notes and transcript?':'Hvem skal have adgang til mødenoter og transskription?','Unsaved notes and the transcript will be deleted.':'Ikke-gemte noter og transskriptionen slettes.',
 'Not in this meeting':'Ikke i dette møde','No results':'Ingen resultater','Camera off':'Kamera slået fra'
}
function localize(node){
 if(!state.danish||!node)return
 const it=document.createTreeWalker(node,NodeFilter.SHOW_TEXT)
 let a
 while(a=it.nextNode()){
   const v=a.nodeValue.trim()
   if(Object.hasOwn(deskDa,v))a.nodeValue=a.nodeValue.replace(v,deskDa[v])
   else if(v.includes('In the meeting ('))a.nodeValue=a.nodeValue.replace('In the meeting','I mødet')
 }
 for(const el of $$('[aria-label],[title],[placeholder]',node)){
   for(const attr of ['aria-label','title','placeholder']){
     const v=el.getAttribute(attr)
     if(Object.hasOwn(deskDa,v))el.setAttribute(attr,deskDa[v])
   }
 }
}

const reactions=[['Like','👍'],['Love','❤️'],['Applause','👏'],['Laugh','😆'],['Surprised','😮']]
const readyImg=img=>img.complete&&img.naturalWidth
function cover(ctx,img,x,y,w,h,src=[0,0,img.width,img.height]){
 if(!readyImg(img))return
 const [sx,sy,sw,sh]=src
 const ratio=Math.max(w/sw,h/sh)
 ctx.drawImage(img,sx+(sw-w/ratio)*.5,sy+(sh-h/ratio)*.42,w/ratio,h/ratio,x,y,w,h)
}
function paintDisplay(canvas,s=state){
 const ctx=canvas.getContext('2d')
 ctx.setTransform(canvas.width/960,0,0,canvas.height/540,0,0)
 ctx.imageSmoothingEnabled=true
 ctx.imageSmoothingQuality='high'
 const box=(x,y,w,h,c,r=0)=>{ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
 const text=(str,x,y,size,c='#fff',align='left',weight=500)=>{if(s.danish&&Object.hasOwn(deskDa,str))str=deskDa[str];ctx.fillStyle=c;ctx.textAlign=align;ctx.font=weight+' '+size+'px Inter, sans-serif';ctx.fillText(str,x,y)}
 const para=(str,x,y,w,size,c='#eee')=>{
   let line=''
   ctx.font='500 '+size+'px Inter, sans-serif'
   for(let word of str.split(' ')){
     if(line&&ctx.measureText(line+' '+word).width>w){text(line,x,y,size,c);y+=size*1.35;line=''}
     line+=(line?' ':'')+word
   }
   text(line,x,y,size,c)
   return y+size*1.35
 }
 const person=(n,x,y,w,h)=>{
   const img=photos.people,a=img.width/2,b=img.height/2,sz=Math.min(17,(w-28)/(s.muted.has(n)?10.8:7))
   ctx.save()
   box(x,y,w,h,'#34343c',5)
   ctx.clip()
   if(s.incoming)cover(ctx,img,x,y,w,h,[a*(n%2)+2,b*Math.floor(n/2)+2,a-4,b-4])
   else text(initials(people[n]),x+w/2,y+h*.55,Math.min(w,h)*.23,swatches[n],'center',600)
   let label=people[n]+(s.muted.has(n)?' · muted':'')
   ctx.font='500 '+sz+'px Inter, sans-serif'
   box(x+8,y+h-sz-17,ctx.measureText(label).width+14,sz+9,'#17171bcc',4)
   text(label,x+15,y+h-15,sz)
   if(s.speaker===n&&!s.muted.has(n)){ctx.strokeStyle='#9997ff';ctx.lineWidth=7;ctx.strokeRect(x,y,w,h)}
   ctx.restore()
 }
 const emblem=(x,y,n)=>{
   for(let i=0;i<4;i++){
     ctx.save();ctx.translate(x,y);ctx.rotate(i*Math.PI/2)
     box(-n*.46,-n*.46,n*.52,n*.52,['#63aeff','#8270f7','#5c5ce3','#566fef'][i],n*.21)
     ctx.restore()
   }
 }
 const self=(x,y,w,h)=>{
   ctx.save()
   box(x,y,w,h,'#343441',5);ctx.clip()
   if(s.camera)cover(ctx,photos.inroom,x,y,w,h)
   else text('CR',x+w/2,y+h*.54,Math.min(w,h)*.2,'#ddd','center')
   const sz=Math.max(8,Math.min(w*.075,16))
   box(x+5,y+h-2*sz-2,sz*10,1.7*sz,'#16161cc9',3)
   text('Conf Room Rainier',x+8,y+h-sz*.8,sz)
   ctx.restore()
 }
 box(0,0,960,540,'#171719')
 if(s.phone){
   box(0,0,960,540,'#242426')
   ctx.fillStyle='#504d7d';ctx.beginPath();ctx.arc(480,224,70,0,Math.PI*2);ctx.fill()
   text('#',480,245,58,'#eeeeff','center')
   text('555 0100',480,350,28,'white','center')
   text(clock(elapsed()),480,389,20,'#dfdfdf','center')
   return
 }
 if(!s.joined&&!s.local&&!s.share){
   cover(ctx,photos.display,0,0,960,540)
   if(s===state&&lesson===12){
     box(173,68,162,43,'#79554f',4)
     text('8:55 AM',177,100,30,'white','left',640)
   }
   if(s.guestInvite)guestEvent(ctx,text)
   if(brand.logo)logoOnWall(ctx,brand.logo)
   emblem(480,500,24)
   text('Take notes with Facilitator',480,527,11,'#fff','center')
   return
 }
 const side=s.notes||s.chat||s.local,w=side?665:960,front=s.layout==='Front row'
 const base=s.caption?453:540
 const strip=s.people.length&&(front||s.share)&&s.layout!=='Focus'?Math.min(126,w*.2):0
 const top=s.fac&&!s.local?31:0
 const area=base-top-strip
 const visible=s.people
 const solo=visible.length===1
 const focus=s.pin!==null?s.pin:visible.includes(s.speaker)?s.speaker:visible[0]
 if(s.local){
   box(0,0,w,540,'#292929')
   emblem(w/2,219,38)
   text('Facilitator is taking notes',w/2-21,277,19,'white','center',550)
   box(w/2+101,263,47,16,'white',9);text('Preview',w/2+124,275,10,'#252526','center')
   text('Save notes to access them later',w/2,309,14,'#e5e5e5','center')
   text('Unsaved notes will be deleted after the meeting.',w/2,329,10,'#d7d7de','center')
 }else{
   if(s.fac){
     const t=elapsed(),topic=t<120?'Room pilot':t<300?'Launch plan':'Wrap-up'
     box(0,0,w,top,'#29292b')
     emblem(18,15,16)
     text(topic+'    '+clock(Math.max(0,(t<120?120:t<300?300:360)-t)),34,21,14,'#edecff')
   }
   if(s.share){
     ctx.save()
     const scale=Math.min(w/960,area/540)
     ctx.translate((w-960*scale)/2,top+(area-540*scale)/2)
     ctx.scale(scale,scale)
     box(0,0,960,540,'#f1ede5',5)
     box(40,55,7,425,'#5d56bf')
     text('NORTH   /   STUDIO',93,124,21,'#5d56bf','left',720)
     text('Room pilot',87,256,68,'#252137','left',670)
     text('Design review      •      Weekly sync',92,310,25,'#554e65')
     for(let i=0;i<4;i++)box(570+i*85,380-84-i*66,60,84+i*66,['#c4bddf','#c89e7c','#6a659f','#5b55c6'][i],4)
     ctx.restore()
   }else if(!visible.length){
     if(!s.hide)self(0,top,w,area)
     else text('Waiting for others to join…',w/2,top+area/2,23,'#efeff6','center')
   }else if(front||s.pin!==null){
     if(focus===-1)self(0,top,w,area-2)
     else person(focus,0,top,w,area-2)
   }else{
     let cols=solo?1:2,rows=Math.ceil(visible.length/cols)
     const cw=w/cols,ch=area/rows
     visible.forEach((n,i)=>person(n,i%cols*cw+(i===2&&visible.length===3?cw/2:0),top+Math.floor(i/cols)*ch,cw-3,ch-3))
   }
   if(!s.hide&&visible.length&&!s.share&&s.pin!==-1){
     const sw=Math.min(w*(solo||front||s.pin!==null ? .21 : .155),s.priority?94:188),sh=sw*9/16
     const x=w-sw-12,y=top+area-sh-12
     ctx.save()
     ctx.shadowColor='#080812b0';ctx.shadowBlur=15
     box(x-2,y-2,sw+4,sh+4,'#dedee8',7)
     ctx.restore()
     self(x,y,sw,sh)
   }
   if(strip){
     let cw=Math.min(248,(w-5)/visible.length)
     visible.forEach((n,i)=>person(n,(w-cw*visible.length)/2+i*cw,base-strip,cw-4,strip-3))
   }
 }

 if(side){
   const x=w+21
   box(w,0,960-w,540,'#252527')
   text(s.chat?'Chat':'Meeting notes',x,36,21,'#fff','left',640)
   box(w,53,960-w,1,'#404045')
   if(s.chat){
     text('Meeting started',x,91,16,'#bcbcc4')
     if(s.title==='Weekly Sync'){
       text('✦   Facilitator',x,132,17,'#b8b6ff')
       para('Here’s the agenda for our meeting.',x,163,242,16)
       text('•   Room pilot  (2 min)',x,225,16)
       text('•   Launch plan  (3 min)',x,257,16)
       text('•   Wrap-up  (1 min)',x,289,16)
       if(elapsed()>=8&&s.fac&&s.people.includes(1)){
         text('Mia Hansen',x,350,17,'#b8b6ff')
         para('@Facilitator, what have we decided?',x,378,250,16)
         text('✦   Facilitator',x,439,17,'#b8b6ff')
         para(s.topics.at(-1)?.text||'We’re reviewing the pilot.',x,466,250,16)
       }
     }else para('No messages yet',x,142,245,17)
   }else{
     text('Meeting notes',x,94,18,'#fff','left',600)
     let y=129
     if(!s.topics.length)para('Listening for discussion points…',x,y,240,16)
     for(const a of s.topics.filter(a=>!a.todo).slice(-3))y=para('•  '+a.text,x,y,245,16)+10
     text('Follow-up tasks',x,330,18,'#fff','left',600)
     y=366
     const tasks=s.topics.filter(a=>a.todo).slice(-2)
     if(!tasks.length)text('No tasks yet',x,y,16,'#adadb5')
     for(const a of tasks)y=para('□  '+a.name+' · '+a.text,x,y,247,16)+10
     if(s.fac)emblem(x+5,511,14)
   }
 }
 const last=s.lines.at(-1)
 if(s.caption){
   const message=last&&s.speaker===last.id&&elapsed()-last.sec<7?last.name+'   '+last.words:''
   para(message,15,484,w-30,18)
 }
 if(s.reaction){
   box(w-202,base-104,189,90,'#141420e5',14)
   text(s.reaction,w-107,base-54,40,'#ffb62b','center')
   text('Conf Room Rainier',w-107,base-26,15,'#fff','center')
 }
 if(!s.mic||s.raised){
    box(6,base-49,42,42,'#20202be0',7)
    if(s.raised)text('✋',27,base-19,25,'#ffb43b','center')
    else{
      ctx.save();ctx.translate(14,base-39);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.lineCap='round'
      ctx.beginPath();ctx.roundRect(8,0,10,16,5);ctx.stroke()
      ctx.beginPath();ctx.arc(13,10,10,0,Math.PI);ctx.moveTo(13,20);ctx.lineTo(13,25);ctx.moveTo(0,0);ctx.lineTo(26,26);ctx.stroke();ctx.restore()
    }
 }
}
function copyDisplay(){
 const canvas=$('#wallDetail')
 if(!dialog.open||!canvas)return
 canvas.width=wall.width;canvas.height=wall.height
 canvas.getContext('2d').drawImage(wall,0,0)
}
function refreshRoom(){
 paintDisplay(wall)
 copyDisplay()
 room.screensChanged(active()||!!brand.logo,{display:wall})
 root.classList.toggle('inCall',active())
 const status=$('.callstatus')
 const guiding=inLesson()&&!complete
 root.classList.toggle('pendingStep',guiding)
 const statusKey=[lesson,active(),state.share,state.local,state.mic,guiding,idx].join(',')
 if(status.dataset.state===statusKey)return
 status.dataset.state=statusKey
 status.hidden=!active()&&!guiding
 status.innerHTML='<span></span>'+(guiding?'Step '+(idx+1)+' of '+lessons[lesson].steps.length:state.share?'Sharing screen':state.phone?'Call in progress':state.local?'Taking notes':state.mic?'Meeting in progress':'Room muted')+' '+button('resume',guiding?'Resume scenario':'Use console','Tablet','primary')
}

const remoteSteps=['remote','labelsOff','labelsOn','panoOff','wideView','framedView']
function guideTarget(a){
 // Help the learner restore room settings if they explored during this task.
 if(remoteSteps.includes(a)){
    if(menu&&menu!=='cameraSettings')return 'dismiss'
    if(!state.camera)return menu?'dismiss':'cam'
    if(!state.frame||!policies.face){
      if(!menu)return 'cameraSettings'
      return !state.enhanced?'enhance':!state.frame?'frame':'recognize'
    }
    return menu?'dismiss':'remote'
 }
 if(menu){
    const paths={layout:['gallery','front','hide','show'],id:['idJoin'],shareMenu:['share','source','cable'],take:['startLocal'],saveLocal:['sendLocal'],cameraSettings:['frameOff','namesOff','namesOn'],more:['captions'],request:['request']}
    if(!paths[menu]?.includes(a))return 'dismiss'
    if(a==='show')return 'hide'
    if(a==='sendLocal'&&!state.access.length)return 'pick0'
    if(a==='startLocal'&&!state.roster.length)return 'pick0'
    if(a==='namesOff'||a==='namesOn')return !state.enhanced?'enhance':!state.frame?'frame':'recognize'
    if(a==='frameOff')return state.enhanced?'group':'enhance'
    if(a==='request')return 'requestJoin'
    if(menu==='shareMenu'&&!state.cable)return 'cable'
    if(a==='share'&&!state.source)return 'source'
    return a
 }
 if(a==='startLocal')return 'take'
 if(a==='sendLocal')return 'saveLocal'
 if(a==='captions')return 'more'
 if(['namesOff','namesOn','frameOff'].includes(a))return state.camera?'cameraSettings':'cam'
 if(a==='select'||a==='request')return 'find'
 
 if(a==='shareMenu'&&lesson===14&&!state.cable)return 'cable'
 if(a==='source'||a==='share')return !state.cable?'cable':'shareMenu'
 if(a==='idJoin')return 'id'
 if(['front','gallery','hide','show'].includes(a))return 'layout'
 return {mute:'mic',unmute:'mic',camOn:'cam',camOff:'cam',unplug:'cable'}[a]||a
}
// Describe the next available control. A step may include opening a menu,
// choosing an option and confirming it, each with a different target.
function hintText(target){
 const hints={
    hide:state.hide?'Switch <b>Hide me</b> off to restore your preview.':'Turn on <b>Hide me</b>. Watch the room preview.',
    muteAll:'Tap <b>Mute all</b> above the guest list.',
    join:'Tap <b>Join</b> next to Weekly Sync.',
    leave:'Tap <b>Leave</b> to disconnect the room.',
    mic:state.mic?'Tap <b>Mic</b> to mute the room.':'Tap <b>Mic</b> to unmute the room.',
    cam:state.camera?'Tap <b>Camera</b> to stop your video.':'Tap <b>Camera</b> to turn video back on.',
    cable:state.cable?'Unplug the laptop.':'Connect the laptop.',
    shareMenu:'Tap <b>Share</b> on the console.',
    source:'Select <b>Connected device</b>.',
    share:'Tap <b>Share</b> to present your screen.',
    stop:'Tap <b>Stop sharing</b> to end the presentation.',
    layout:'Tap <b>View</b> to change the wall layout.',
    front:'Choose <b>Front row</b>.',
    gallery:'Choose <b>Gallery</b> to restore the tiles.',
    id:'Tap <b>Join with an ID</b>.',
    idJoin:'Enter meeting ID <b>123 456 7890</b>.',
    notes:'Tap <b>Notes</b> to see them on the wall.',
    chat:state.chat?'Close <b>Chat</b>, then reopen it.':'Tap <b>Chat</b> to read the agenda.',
    more:'Tap <b>More</b> to find live captions.',
    captions:'Select <b>Turn on live captions</b>.',
    cameraSettings:'Tap the arrow beside <b>Camera</b>.',
    enhance:'Turn on <b>Enhanced Framing</b>.',
    frame:'Choose <b>IntelliFrame</b>.',
    recognize:policies.face?'Turn off <b>People recognition</b>.':'Turn on <b>People recognition</b>. Look for Priya.',
    group:'Select <b>Group framing</b> for one room view.',
    meet:'Tap <b>Meet now</b> to start a meeting.',
    find:'Type <b>Mia</b> in the search box.',
    requestJoin:'Select <b>Request to join</b>.',
    take:'Select <b>Tap to take notes</b>.',
    pick0:menu==='take'?'Add a name for speaker attribution.':'Choose who should get the recap.',
    startLocal:'Notify everyone, then tap <b>Start taking notes</b>.',
    saveLocal:'Tap <b>Save notes</b> to choose who gets a copy.',
    sendLocal:'Tap <b>Save</b> to share the notes.',
    remote:'See the room as an attendee.',
    dismiss:'Close this panel to continue.'
 }
 return hints[target]||lessons[lesson]?.steps[idx]?.[2]||''
}
function task(){
 const needsCable=menu==='shareMenu'&&!state.cable
 if(!inLesson()){
    if(menu==='id')return '<div class="task miniCue"><p>Use ID <b>123 456 7890</b> and passcode <b>Room07</b>.</p></div>'
    if(menu==='call')return '<div class="task miniCue"><p>Dial <b>555 0100</b> and select <b>Call</b>.</p></div>'
    if(needsCable)return '<div class="task miniCue"><p>Plug in the laptop.</p><button class="extraStep" data-sim="cable">'+I('Cable')+'Connect HDMI</button></div>'
    return ''
 }
 const l=lessons[lesson]
 if(complete){
    return '<div class="task complete"><span class="overline">'+I('CircleCheck')+'Scenario complete</span><div class="actions">'+button('back','Whiteboard','Presentation')+(lesson===7?button('review','Recap','','secondary'):button('restart','Replay','','secondary'))+'</div></div>'
 }
 const target=guideTarget(l.steps[idx][0])
 const side={prepare:'Agenda',followUp:'Recap',profiles:'Profiles',laptop:'Laptop',phoneCast:'Phone',scan:'Scan QR',endCast:state.cast==='phoneCast'?'Phone':'Laptop',wire:'Cables',byod:'Compare',remote:'Remote view',cable:state.cable?'Disconnect HDMI':'Connect HDMI'}
 const extra=needsCable?'cable':!menu&&side[target]?target:null
 const footer=extra?'<button class="extraStep" data-sim="'+extra+'">'+I(({profiles:'ScanFace',remote:'Monitor',cable:'Cable',wire:'Plug',byod:'Laptop',laptop:'Laptop',endCast:state.cast==='laptop'?'Laptop':'Smartphone'})[extra]||'Smartphone')+side[extra]+'</button>':''
 const ticks=l.steps.map((_,i)=>'<span class="'+(i<=idx?'filled':'')+'"></span>').join('')
 return '<div class="task"><div class="stepCount">Step '+(idx+1)+' of '+l.steps.length+
        '<div class="stepbar" aria-hidden="true">'+ticks+'</div></div><p>'+hintText(extra||target)+'</p>'+footer+'</div>'
}
// Place the marker in the training layer. It never receives clicks, and
// remains separate from the Teams surface even when the console is tilted.
function pointToControl(){
 const arrow=$('#pointer'),el=$('.hinted',surface)
 arrow.hidden=true
 if(!el||!root.classList.contains('seated')||$('#coach').hidden)return
 const box=el.getBoundingClientRect(),base=root.getBoundingClientRect()
 const edge=(el.closest('.pop,.matches')||surface).getBoundingClientRect()
 if(!box.width||box.bottom<=edge.top||box.top>=edge.bottom)return
 // Aim from outside the row for menus so the arrow cannot hide a label.
 const first=el.closest('.meetingbar')?.querySelector('button')
 const lowerRow=first&&box.top>first.getBoundingClientRect().bottom
 let x=box.left+box.width/2,y=box.top,angle=0
 if(el.closest('.pop,.matches,.invite')){
    const left=el.matches('.invite')||el.dataset.sim!=='source'&&x<edge.left+edge.width/2+1
    x=left?box.left:box.right
    y=box.top+box.height/2
    angle=left?-90:90
 }else if(lowerRow||box.top-surface.getBoundingClientRect().top<35){
    y=box.bottom;angle=180
 }
 arrow.style.left=(x-base.left)+'px'
 arrow.style.top=(y-base.top)+'px'
 arrow.style.setProperty('--angle',angle+'deg')
 arrow.hidden=false
}
const markerLayout=new ResizeObserver(pointToControl)
markerLayout.observe(root)
markerLayout.observe(surface)
surface.addEventListener('scroll',pointToControl,true)
function roomTools(){
 const kit=$('#kit')
 const tool=(key,name,icon)=>'<button data-sim="'+key+'">'+I(icon)+name+'</button>'
 const idle=!active()
 const wireless=state.cast?tool('endCast','Stop wireless sharing','Cast'):
   (idle||state.joined&&!state.share)&&!inLesson()?
   tool(idle?'laptop':'shareLaptop',idle?'Cast from laptop':'Share from laptop','Laptop')+
   tool(idle?'phoneCast':'sharePhone',idle?'Cast from phone':'Share from phone','Smartphone')+
   (idle?tool('scan','Scan room QR','QrCode'):''):''
 kit.innerHTML=(state.guest?tool('byod','Guest join or BYOD?','Laptop'):
   ((!state.local&&!state.phone&&!state.cast?'<button data-sim="cable">'+I('Cable')+(state.cable?'Disconnect HDMI':'Connect HDMI')+'</button>':'')+
 '<button data-sim="profiles">'+I('ScanFace')+'People & recognition</button>'+
 '<button data-sim="recap">'+I('NotebookText')+(state.joined||state.local?'Notes & transcript':'Recap')+'</button>'+
 (state.joined?button('remote','Remote view','Monitor',''):'')+wireless))+
 button('enlarge','Enlarge wall display','Maximize','')+button('capture','Save display PNG','Camera','')+
 button('planner','Room planner','LayoutDashboard','')+button('brief','Features & requirements','ListChecks','')
 const audio=$('#sampleSound')
 audio.innerHTML=I(sound.enabled?'Volume2':'VolumeX')
 audio.setAttribute('aria-pressed',String(sound.enabled))
 audio.setAttribute('aria-label',audio.title=sound.enabled?'Mute training audio':'Turn training audio on')
}
function tray(open=false){
 $('#kit').hidden=!open
 $('[data-action=tray]').setAttribute('aria-expanded',String(open))
}
function renderPractice(){

 const l=inLesson()?lessons[lesson]:null
 const desk=state.guest?guestConsole(state):state.local||state.phone?sessionScreen():state.joined?inMeeting():homeScreen()
 surface.innerHTML=desk+menuBody()
 surface.lang=state.danish?'da':'en'
 localize(surface)
 if(menu)for(const child of surface.children)if(!child.classList.contains('popmask'))child.inert=true
 const coach=$('#coach'),controls=$('#lessonControls')
 controls.hidden=!l||complete
 $('span',controls).textContent=l?.title||''
 coach.innerHTML=task()
 coach.hidden=!coach.innerHTML
 root.classList.toggle('guided',!!l)
 root.classList.toggle('finished',complete)
 root.classList.toggle('showCamera',state.joined&&!state.hide&&!state.guest&&(!l||lesson===1||lesson===6))
 roomTools()
 room.relayout()
 configureSearch()
 if(!l&&flash&&flash!==root.dataset.msg&&!dialog.open&&!menu)toast(flash)
 root.dataset.msg=flash
 syncOutput();refreshRoom()
 if(l&&!complete){
    const target=guideTarget(l.steps[idx][0])
    const scope=$('.pop',surface)||surface
    const el=target==='find'?$('.matches .hinted',surface)||$('.invite',surface):$('[data-sim="'+target+'"]',scope)||$('.extraStep',coach)
    if(el){el.classList.add('hinted');el.setAttribute('aria-describedby','coach')}
 }
 setupConsole()
 pointToControl()
}
function cameraFeed(){
 if(!state.camera)return '<div class="selfView">'+I('VideoOff')+'Camera off</div>'
 if(state.activeSpeaker){
   const i=state.speaker===-2?1:0
   return '<div class="selfView solo" style="background-image:url('+assets.inroom+');background-position:'+(i?'72%':'29%')+' 42%"></div>'
 }
 if(!state.frame)return '<div class="selfView"><img src="'+assets.inroom+'" alt="Wide room camera"><small>Conf Room Rainier</small></div>'
 return '<div class="selfView split">'+locals.map((n,i)=>'<div class="tileCam" style="background-image:url('+assets.inroom+');background-position:'+(i?'72%':'29%')+' 42%"><small>'+(faceName(i)||'Room')+'</small></div>').join('')+'</div>'
}
function lineHTML(line){
 return line?'<article class="utter"><strong>'+line.name+'</strong><time>'+line.at+'</time><p>'+line.words+'</p></article>':''
}
function syncOutput(){
 if(dialog.open)updateRemoteSpeaker(dialog,state)
 const out=$('#output'),s=state
 out.hidden=!s.joined&&!s.local
 if(!out.hidden){
   out.innerHTML=(s.joined?'<button data-action="remote" class="yourCam"><span class="heading">Trainer preview '+I(s.mic?'Mic':'MicOff')+'</span>'+cameraFeed()+'</button>':'')+
    '<button data-action="review" class="latest"><span class="heading">Sample transcript '+I('ArrowUpRight')+'</span>'+ (s.local&&!s.mic?'<p>Microphone muted</p>':lineHTML(s.lines.at(-1))||'<p>Waiting for speech…</p>')+'</button>'
 }
 const live=$('#liveLog')
 if(dialog.open&&live)live.innerHTML=lineHTML(s.lines.at(-1))
 const report=$('#record')
 if(dialog.open&&report&&report.dataset.live==='true')report.innerHTML=reportBody(s)
}
function preview(){
 if(!state.joined)return
 const guided=()=>lesson===remoteLesson&&!complete
 const step=()=>guided()?lessons[lesson].steps[idx]:null
 const advance=action=>{if(step()?.[0]===action)check(action)}
 if(state.camera&&state.frame&&policies.face)advance('remote')
 room.clear()
 openRemote({dialog,state,photo:photos.inroom,faceName,recognition:policies.face,advance,
   guidance:()=>guided()?{step:step(),index:idx+1,total:lessons[lesson].steps.length}:null})
}
function setProfile(i,feature){
 const profile=profiles[i]
 profile[feature]=!profile[feature]
 if(!profile.voice)profile.face=false
 if(menu==='cameraSettings')renderPractice()
 syncOutput();profileDialog()
}
function personalExample(i){
 const [title,img]=official[i]
 return '<details class="personalExample"><summary>See '+title.toLowerCase()+' in Teams</summary><img loading="lazy" alt="'+title+'" src="'+assets[img]+'"><small>Microsoft screenshot · Personal Teams</small></details>'
}
function profileDialog(){
 const s=state
 const switches=locals.map((name,i)=>{
    const row=['voice','face'].map(feature=>{
      const disabled=feature==='face'&&!profiles[i].voice
      return '<button class="opt" data-action="speaker" data-index="'+i+'" data-feature="'+feature+'" aria-label="'+name+' '+feature+' profile" aria-pressed="'+profiles[i][feature]+'" '+(disabled?'disabled title="Enable a voice profile first"':'')+'>'+I(feature==='voice'?'AudioWaveform':'ScanFace')+(feature==='voice'?'Voice':'Face')+I(profiles[i][feature]?'CircleCheck':'Circle')+'</button>'
    }).join('')
    return '<div class="profile"><div class="heading"><b>'+name+'</b>'+((s.local||s.joined)?'<button data-action="talk" data-index="'+i+'" class="text-btn" '+(!s.mic?'disabled':'')+'>'+I('MessageSquare')+'Say sample line</button>':'')+'</div><div class="profileOpts">'+row+'</div>'+((s.joined||s.local)?'<p>Transcript · '+speaker(i)+(s.joined?' &nbsp; / &nbsp; Video · '+(!s.camera?'Off':faceName(i)||'Room'):'')+'</p>':'')+'</div>'
 }).join('')
 const status=s.local?'Only people added before starting are eligible for voice attribution.':scheduled()?'Both people were invited. Face labels require Cloud IntelliFrame and an active camera.':s.joined?'This meeting has no matched room invitees. Join Weekly Sync to try recognition.':'Join Weekly Sync to compare names with anonymous speakers.'
 const compare=lesson===6&&idx===0
 const enabled=['voice','face'].map(feature=>'<button class="opt" data-action="roomRecognition" data-feature="'+feature+'" aria-pressed="'+policies[feature]+'">'+I(policies[feature]?'CircleCheck':'Circle')+(feature==='voice'?'Voice':'Face')+' '+(policies[feature]?'on':'off')+'</button>').join('')
 modal('People & recognition','<div class="profiles"><span class="overline">Training example</span><p>In personal Teams, use <b>Settings → Recognition</b>. Voice identifies speakers in the transcript. Add a face profile to show names on video. Try changing Lars’s profile below. These examples use no biometrics.</p>'+
 '<strong>Room settings</strong><div class="profileOpts">'+enabled+'</div>'+
 (s.joined?'<div class="profileFeed">'+cameraFeed()+'</div>':'')+switches+
 ((s.joined||s.local)?'<div id="liveLog">'+lineHTML(s.lines.at(-1))+'</div>':'')+
 '<p>'+(s.mic?status:'Unmute the room microphone to try a sample line.')+'</p><p>Teams Rooms Pro admins can configure <b>Rooms → Settings → Recognition</b> in Pro Management. In the meeting, compare <b>Camera → People recognition</b> with <b>More → Live captions</b>.</p></div>'+personalExample(9)+'<div class="actions">'+button('profileDone',compare?'Continue with only Priya enrolled':'Back to console','Check')+'</div>')
}
function reportBody(r){
 let notes=r.topics.filter(x=>!x.todo),tasks=r.topics.filter(x=>x.todo)
 return '<div class="reportHead">'+I('NotebookText')+r.title+'</div>'+
 (r.access.length?'<p>Saved for '+r.access.map(i=>locals[i]).join(' and ')+' · example only</p>':'')+
 '<h3>Notes</h3>'+(notes.length?'<ul>'+notes.map(n=>'<li>'+n.text+'</li>').join('')+'</ul>':'<p>'+(r.fac?'Waiting for the discussion to begin.':'No Facilitator notes for this meeting.')+'</p>')+
 (tasks.length?'<h3>Follow-up tasks</h3><ul>'+tasks.map(a=>'<li>'+a.name+' · '+a.text+'</li>').join('')+'</ul>':'')+
 '<h3>Transcript</h3>'+(r.lines.map(lineHTML).join('')||'<p>No sample speech yet.</p>')
}
function review(){
 const live=state.local||state.joined,r=live?state:recap
 const note=live?'Scripted example. The wall display shows shared notes and chat. Open Teams on a personal device to review the transcript.':'In personal Teams, open the meeting chat, then Recap → Notes. The latest example stays here until you reload.'
 modal(live?'Notes & transcript':'Recap','<span class="overline">Training example</span><p>'+note+'</p>'+(r?'<div id="record" data-live="'+live+'">'+reportBody(r)+'</div>':'<div class="notice">No saved meeting yet. Join Weekly Sync or use Tap to take notes and save the discussion.</div>')+personalExample(14)+'<div class="actions">'+(live?button('again','Replay discussion','Repeat2','secondary'):'')+button('close','Done')+'</div>')
}
function join(action,name,peopleIds=[0,1,2,3]){
 connect(name,peopleIds)
 menu=''
 check(action,'Connected to '+name+'.')
}
function joinZoom(action){
 connect('Partner review',[0,1,2,3],true,false,true)
 menu=''
 check(action)
}
function finish(action,save=true){
 sound.stop()
 let s=state
 if(save&&!s.guest)recap=s
 state={...defaults(),vol:s.vol,system:s.system,danish:s.danish,cable:s.cable}
 menu=''
 check(action,action==='leave'?'You left the meeting.':save?'Notes saved to the sample recap.':'Unsaved notes discarded.')
}
function simulate(action){
 if(['idJoin','dial'].includes(action))return
 const expected=inLesson()?lessons[lesson].steps[idx]?.[0]:null
 if(action==='remote')return preview()
 if(action==='profiles')return profileDialog()
 if(action==='recap')return review()
 if(action==='wire')return connections({dialog,modal,finish:()=>{state.cable=true;menu='';check('wire')}})
 if(action==='byod')return guestChoice({dialog,modal,finish:check})
 if(['laptop','phoneCast','scan','prepare','followUp','endCast','shareLaptop','sharePhone'].includes(action)){
    const cast=state.cast
    const practice=(mode,paired=false)=>personalDevice({dialog,modal,mode,cast,recap,wall,paired,finish:(mode,choice)=>{
       menu=''
       if(mode==='qrMeet'||mode==='qrCast'){
          lesson='free';complete=false
          if(mode==='qrMeet')return join('meet','Meeting with Conf Room Rainier',[])
          renderPractice()
          return practice('phoneCast',true)
       }
       if(mode==='scan'){
          join('scan','Weekly Sync')
          toast('Room connected. Your phone joined in companion mode.')
          return
       }
       if(mode==='endCast'){
          if(cast==='laptop'&&state.joined)return finish('endCast')
          state.cast=null;state.share=false
          if(state.layout==='Focus')state.layout='Gallery'
       }else if(['laptop','phoneCast','shareLaptop','sharePhone'].includes(mode)){
          if(mode==='laptop'&&choice.join)connect('Weekly Sync',[0,1,2,3],true)
          state.cast=mode;state.share=true
       }
       check(mode)
    }})
    return practice(action)
 }
 if(complete){lesson='free';complete=false}
 let s=state
 
 if(action==='dismiss'){
    if(menu==='call')s.number=''
    if(menu==='id'){s.idValue='';s.pinValue='';s.provider='teams'}
    menu='';flash='';renderPractice();return
 }
 if(action==='report'||action==='feedback'){
   menu='';flash='';renderPractice()
   toast('This offline room can’t send reports or feedback.');return
 }
 if(action==='english'||action==='danish'){
    s.danish=action==='danish';menu='';flash='';renderPractice();return
 }
 if(inLesson()&&!s.joined&&!s.local&&['join','meet','id','call','take','shareMenu','guestJoin'].includes(action)){
    const path={idJoin:'id',startLocal:'take'}[expected]||expected
    if(action!==path){
      modal('Switch to free practice?', '<p>That opens a different activity. You can stay with this scenario or switch to free practice to try it.</p><div class="actions">'+button('close','Stay in scenario','','secondary')+'<button class="primary" data-detour="'+action+'">Try it freely</button></div>')
      return
    }
 }
 if(s.cast&&!s.joined&&['join','meet','call','take','id'].includes(action))return simulate('endCast')
 if(action==='guestJoin')return joinZoom(action)
 if(action==='join')return join('join','Weekly Sync')
 if(action==='meet')return join('meet','Meeting with Conf Room Rainier',[])
 if(/^member/.test(action)){s.selected=+action.slice(-1);menu='member';renderPractice();return}
 if(/^select/.test(action)){
   s.selected=+action.slice(-1);s.query='';menu='request'
   check('select');return
 }
 if(action==='requestJoin'){
   let id=s.selected
   if(s.pending.includes(id)||s.people.includes(id)){menu='';renderPractice();return}
   s.pending.push(id);menu='';check('request')
   setTimeout(()=>{
     if(s!==state||!s.pending.includes(id))return
     s.people.push(id);s.pending=s.pending.filter(v=>v!==id)
     if(!s.lines.length)nextLine()
     updateList();syncOutput();refreshRoom();if(page==='room')toast(people[id]+' joined.')
   },1000)
   return
 }
 if(/^pick/.test(action)){
    let j=+action.slice(-1),k=menu==='take'?'roster':'access'
    s[k]=s[k].includes(j)?s[k].filter(i=>i!==j):[...s[k],j]
    renderPractice();return
 }
 if(action==='shareMenu'){
   if(s.cast)return simulate('endCast')
   if(!s.cable){menu='shareMenu';s.source=false;renderPractice();return}
   if(!s.joined){s.share=true;return check('shareMenu','Sharing in this room.')}
   s.source=false
 }
 if(action==='id'||action==='take'||action==='saveLocal'){
   if(action==='take'&&expected!=='startLocal')s.roster=[]
   menu=action
   if(expected===action)check(action)
   else renderPractice()
   return
 }
 if(['more','system','scrum','quarter','support','language','shareMenu','layout','call','manage','discard','react','cameraSettings','self'].includes(action)){
    menu=action;renderPractice();return
 }
 if(expected&&((action==='leave'&&expected!=='leave')||action==='delete'||action==='remove')){
    if(action==='leave'){
       const resumeId=lesson
       lesson='free';finish('leave')
       modal('You left the meeting','<p>That ended the practice call before you finished the scenario. You can try it again or choose another task.</p><div class="actions">'+button('back','Whiteboard','','secondary')+'<button class="primary" data-lesson="'+resumeId+'">Try again</button></div>')
       return
    }
    if(action==='delete'){lesson='free';return finish('delete',false)}
    if(action==='remove'&&lesson===5){lesson='free';toast('Guidance off. Facilitator has left the meeting.')}
 }
 const closingMenu=menu;menu=''
 if(/^emoji/.test(action)){
    s.reaction=reactions[+action.slice(-1)][1];s.pulse=Date.now();flash='Reaction sent.'
 }
 switch(action){
 case 'startLocal':
   sound.unlock()
   state={...defaults(),local:true,fac:true,notes:true,started:Date.now(),roster:s.roster,title:'Meeting with Conf Room Rainier',vol:s.vol,system:s.system,danish:s.danish,cable:s.cable}
   nextLine();return check('startLocal','Transcription started.')
 case 'sendLocal':if(s.access.length)return finish('sendLocal');break
 case 'delete':return finish('delete',false)
 case 'leave':return finish('leave')
 case 'mic':
   s.mic=!s.mic
   if(!s.mic&&s.speaker<0){s.speaker=null;sound.stop()}
   if(s.mic&&s.local&&s.turn>=localTalk.length)s.turn=0
   if(s.mic&&s.local)nextLine()
   return check(s.mic?'unmute':'mute',s.mic?'Room microphone on.':'Room microphones muted.')
 case 'cam':s.camera=!s.camera;return check(s.camera?'camOn':'camOff',s.camera?'Room camera on.':'Room camera off.')
 case 'source':s.source=true;menu='shareMenu';return check('source')
 case 'endCall':s.phone=false;s.started=0;s.mic=true;flash='Call ended.';break
 case 'sysUp':case 'sysDown':s.system=Math.max(0,Math.min(100,s.system+(action==='sysUp'?10:-10)));menu='more';break
 case 'incoming':s.incoming=!s.incoming;flash='Incoming video '+(s.incoming?'on':'off');break
 case 'pin':{const i=closingMenu==='self'?-1:s.selected;s.pin=s.pin===i?null:i;if(s.pin===-1)s.hide=false;flash=s.pin===null?'Unpinned.':'Pinned for this room.';break}
 case 'expel':s.muted.delete(s.selected);s.people=s.people.filter(i=>i!==s.selected);if(s.pin===s.selected)s.pin=null;if(s.speaker===s.selected){s.speaker=null;sound.stop()};flash='Participant removed.';break
 case 'cable':if(s.cast)return simulate('endCast');s.cable=!s.cable;s.source=false;if(closingMenu==='shareMenu'&&s.cable&&s.joined)menu='shareMenu';if(!s.cable){s.share=false;if(s.layout==='Focus')s.layout='Gallery';if(expected==='stop'){idx++;return check('unplug')}};return check(s.cable?'cable':'unplug',s.cable?'Practice laptop connected.':'Laptop disconnected.')
 case 'share':if(s.cable){s.share=true;check('share','Sharing the sample slide.')}return
 case 'stop':if(s.cast)return simulate('endCast');s.share=false;if(s.layout==='Focus')s.layout='Gallery';return check('stop','Screen sharing stopped.')
 case 'priority':case 'hide':
   s[action]=!s[action]
   if(action==='hide'&&s.hide&&s.pin===-1)s.pin=null
   menu='layout'
   if(action==='hide')toast(s.hide?'Room preview hidden. Your camera setting is unchanged.':'Room preview restored.')
   return check(action==='hide'&&!s.hide?'show':action)
 case 'focus':s.layout='Focus';break
 case 'front':case 'gallery':s.layout=action==='front'?'Front row':'Gallery';return check(action,s.layout+' on the front display.')
 case 'muteAll':
   s.muted=new Set(s.people)
   if(s.muted.has(s.speaker))s.speaker=null
   if(s.muted.has(sound.active))sound.stop()
   toast('Muted '+s.muted.size+' remote participant'+(s.muted.size===1?'':'s')+'. Room mic '+(s.mic?'still on.':'off.'))
   return check('muteAll')

 case 'sound':if(s.vol){s.backup=s.vol;s.vol=0}else s.vol=s.backup||60;sound.volume(s.vol,true);flash='Room volume '+s.vol+'%';break
 case 'louder':case 'quieter':s.vol=Math.min(100,Math.max(0,s.vol+(action==='louder'?10:-10)));sound.volume(s.vol,true);flash='Room volume '+s.vol+'%';break
 case 'notes':s.notes=!s.notes;s.chat=false;if(s.notes&&expected==='notes')return check('notes');flash=s.notes?'Meeting notes on the wall display.':'Notes hidden.';break
 case 'chat':s.chat=!s.chat;s.notes=false;if(s.chat&&expected==='chat')return check('chat');flash=s.chat?'Meeting chat on the wall display.':'Chat hidden.';break
 case 'captions':s.caption=!s.caption;
   if(s.caption&&expected==='captions'){
     if(s.mic){utter(talk[1]);setTimeout(()=>{if(s===state&&s.caption&&s.mic){utter(talk[3]);refreshRoom();syncOutput()}},3800)}
     return check('captions')
   }
   flash='Captions '+(s.caption?'on':'off');break
 case 'hand':s.raised=!s.raised;flash=s.raised?'Hand raised.':'Hand lowered.';break
 case 'enhance':s.enhanced=!s.enhanced;s.activeSpeaker=false;s.frame=s.enhanced;menu='cameraSettings';break
 case 'recognize':policies.face=!policies.face;menu='cameraSettings'
   return check(policies.face?'namesOn':'namesOff')
 case 'frame':case 'speakerFocus':case 'group':
   s.frame=action==='frame';s.activeSpeaker=action==='speakerFocus'
   if(action==='group'&&expected==='frameOff')return check('frameOff')
   flash=s.frame?'IntelliFrame on.':s.activeSpeaker?'Active speaker.':'Group framing.';break
 case 'remove':s.fac=false;flash='Facilitator left the meeting.';break
 }
 renderPractice()
}

function handle(d,b){
 if(d.ref!==undefined)return reference(+d.ref,d.scenario)
 if(d.detour){dialog.close();lesson='free';menu='';complete=false;return simulate(d.detour)}
 if(d.sim)return simulate(d.sim)
 if(d.lesson!==undefined)return b.closest('#learn')?choose(+d.lesson):begin(d.lesson)
 switch(d.action){
 case 'capture':savePNG(wall,'teams-rooms-display');break
 case 'planner':
   closePanel()
   openPlanner({dialog,modal,brand,wall,paintDisplay,defaults,refresh:renderPractice,context:state,guest:state.guest||state.guestInvite})
   break
 case 'brief':showBrief({modal,dialog,lessons,lesson:d.return===undefined?lesson:+d.return,expand:d.return!==undefined});break
 case 'roomRecognition':
   policies[d.feature]=!policies[d.feature]
   renderPractice()
   profileDialog()
   break
 case 'profileDone':
   dialog.close()
   if(lesson===6&&idx===0){
     sampleProfiles()
     check('profiles')
   }
   break
 case 'audio':sound.toggle();roomTools();toast(sound.enabled?'Training audio on':'Training audio off');break
 case 'close':dialog.close();break
 
 case 'closePanel':closePanel();break
 case 'help':help();break
 case 'tour':inspect(sequence[0],0);break
 case 'focusDevice':{
    if(dev==='display')return handle({action:'enlarge'})
    if(dev==='video'&&state.joined)return preview()
    let id=dev
    const name=devices[id].title
    const photo=id==='video'?assets.self:id==='display'?assets.front:assets.table
    modal(id==='video'?'Room camera view':name,'<div class="big-monitor zoom-'+id+'"><img alt="'+name+'" src="'+photo+'"></div>')
    break
 }
 case 'closeDevice':closeDevice();break
 case 'prevDevice':inspect(sequence[tour-1],tour-1);break
 case 'nextDevice':if(tour===sequence.length-1)begin(0);else inspect(sequence[tour+1],tour+1);break
 case 'deviceLesson':begin(devices[dev].lesson);break
 case 'free':lesson='free';complete=false;approach();break
 case 'profiles':profileDialog();break
 case 'review':review();break
 case 'talk':speak(+d.index);break
 case 'speaker':setProfile(+d.index,d.feature);break
 
 case 'again':repeatScript();break
 case 'quit':{
   const finished=complete
   lesson='free';complete=false;flash='';renderPractice()
   if(finished)changeView('room')
   else toast('Guidance off. Keep practicing or go back to the room.')
   break
 }
 
 case 'remote':preview();break
 case 'explore':changeView('room');break
 case 'resume':approach();break
 case 'back':toBoard();break
 case 'restart':begin(lesson);break
 
 case 'clearProgress':modal('Reset scenario progress?','<p>This clears your completed scenarios on this browser.</p><div class="actions">'+button('close','Cancel','','secondary')+button('confirmReset','Reset progress')+'</div>');break
 case 'confirmReset':dialog.close();done.clear();showLessons();room.request();break
 case 'enlarge':modal('Front display','<div class="big-monitor"><canvas id="wallDetail"></canvas></div><div class="actions">'+button('capture','Save display PNG','Camera')+'</div>');copyDisplay();break
 }
}
room.setLive(true)
renderPractice()
root.classList.add('atDoor')
showLessons()
room.request()
