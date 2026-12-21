import {build} from 'esbuild'
import {readFileSync as read, writeFileSync as write,existsSync} from 'node:fs'
import * as icons from 'lucide'
let names='Delete ArrowUp ArrowDown ArrowLeft ArrowRight ArrowUpRight ChevronLeft ChevronRight ChevronDown ChevronUp X Maximize Minimize Plus Minus Monitor MonitorUp Mic MicOff Video VideoOff Camera Tablet Volume2 Volume1 VolumeX Laptop Cast Cable Phone PhoneOff Play Pause Check CheckCheck CircleCheck CircleHelp CircleAlert Info RotateCcw RotateCw Eye EyeOff MapPin Menu BookOpen GraduationCap PanelLeft Mouse MousePointer2 Keyboard Hand Users User UserPlus LayoutGrid Presentation QrCode Hash MoreHorizontal Settings SlidersHorizontal Languages Search Compass Box Move Move3d MoveRight Scan ScanLine ScanEye Sun Home House Armchair Headphones DoorOpen Sparkles ListChecks CircleDot Dot Lightbulb Link2 Timer Clock Clock3 Calendar CalendarDays BookOpenCheck Smartphone Target List MousePointerClick Radio Share Share2 ScreenShare ScreenShareOff MessageSquare Repeat2 LayoutPanelLeft CirclePlay CirclePause Square Lock KeyRound Copy NotebookText Award Trophy View MousePointer Focus ZoomIn ZoomOut Fullscreen Expand ArrowUpDown CornerDownLeft Rotate3d Waypoints Navigation Map PanelTop Bell HandMetal Grid2X2 CheckCircle2 Accessibility PanelTopOpen HelpCircle Command AudioLines Volume Settings2 Table2 MoveHorizontal Goal Route ArrowRightLeft Fingerprint CalendarCheck Clock4 Book AudioWaveform Blend LayoutDashboard Columns2 RefreshCw Smile ThumbsUp Undo2 ScanFace Captions MoreVertical Ellipsis PersonStanding Wallpaper ChartNoAxesColumn ChartColumn ChartColumnIncreasing Cable Plug LogOut Circle Gauge ListVideo Pointer SwitchCamera Footprints PencilLine StickyNote ArrowUpLeft School'.split(' ')
let svg={}
for(let name of names){if(!icons[name]){console.log('missing',name);continue}svg[name]='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name].map(([el,attr])=>'<'+el+' '+Object.entries(attr).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'}
let assets={}
const examples=[
 'mtrwmeetingview.webp',
 'mtraudiovideosettings.webp',
 'recognition-settings-enrolled-state.webp',
 'cif-with-identity.webp',
 'agenda-timer-front-of-room-display.webp',
 'take-notes-front-of-room.webp',
 'teams-casting-from-desktop-choose-a-device.webp',
 'teams-casting-from-desktop-join.webp',
 'teams-casting-from-desktop-share-options.webp',
 'tap-displays-001.webp',
 'select-an-available-display-001.webp',
 'tap-project-my-screen-001.webp',
 'casting-selectteams.webp',
 'pill-icon-001.webp',
 'mtrhomeqr.webp',
 'mobileqr.webp',
 'count.webp'
]
for(let file of [...examples,'plan4.webp','plan7.webp','plan10.webp','backdrop.webp','mtrwtouchscreenhome.webp','notes-button-on-ubar.webp','searchname2.webp','searchname3.webp','presentcontentcamera.webp','mtr-display.webp','mtrw-original-png.webp','mtr-gallery.webp','intelliframecamerasettings.webp','recognition-settings.webp','notes-panel-front-of-room.webp','facilitator-in-chat.webp','room-console-homescreen.webp','offline-meeting-facilitator-notes-panel.webp','desktop-recap-notes.webp','tabletop.webp','people.webp','inroom.webp','self.jpg','front.webp','table.webp','touch.png','display.webp','park.webp','herringbone_parquet.webp','white_oak_veneer.webp','oak_veneer_01.webp','oak_veneer_03.webp','inter.woff2','entry.webp','board.webp','caveat.woff2']){
 let [key,ext]=file.split('.')
 assets[key]='data:'+(ext==='woff2'?'font':'image')+'/'+ext+';base64,'+read('assets/'+file).toString('base64')
}
assets.speech=Object.fromEntries(Object.entries(JSON.parse(read('vocal/map.json','utf-8'))).map(([words,path])=>[words,read('vocal/'+path).toString('base64')]))
assets.walk='data:video/mp4;base64,'+read('assets/walk.mp4').toString('base64')
assets.mesh=read('assets/room.bin').toString('base64')
write('src/pack.js','export const assets=window.ROOM_ASSETS, smallIcons='+JSON.stringify(svg))
const code=await build({entryPoints:['src/app.js'],bundle:true,minify:true,target:'es2020',format:'iife',write:false,legalComments:'inline'})
let html=read('src/index.html','utf-8').replace('/*styles*/',()=>(read('src/styles.css','utf-8')+read('src/workshop.css','utf-8')).replace('INTERFONT',assets.inter).replace('BOARDTITLE',assets.caveat).replace('TABLETOP',assets.tabletop)).replace('/*bundle*/',()=>('window.ROOM_ASSETS='+JSON.stringify(assets)+';\n'+code.outputFiles[0].text.replaceAll('</script','<\\/script')))
let license=['@fontsource-variable/caveat/LICENSE','three/LICENSE','fflate/LICENSE','lucide/LICENSE','@fontsource-variable/inter/LICENSE','meshoptimizer/LICENSE.md'].filter(x=>existsSync('node_modules/'+x)).map(x=>read('node_modules/'+x,'utf-8')).join('\n')
html=html.replace('</body>',()=>'<script type="text/plain" id="licenses">'+license+'</script></body>')
write('docs/index.html',html)
console.log('Offline app',Math.round(html.length/1024)+'KB')

