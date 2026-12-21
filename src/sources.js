import {smallIcons as icons} from './pack'

export const official=[
 ['Console home','mtrwtouchscreenhome',0],
 ['Meeting controls','notes-button-on-ubar',1],
 ['Search for a person','searchname2',0],
 ['Request to join','searchname3',0],
 ['Sharing from HDMI','presentcontentcamera',0],
 ['View settings','mtr-display',0],
 ['One-to-one video','mtrw-original-png',0],
 ['Gallery','mtr-gallery',0],
 ['Camera settings','intelliframecamerasettings',2],
 ['Personal recognition settings','recognition-settings',3],
 ['Meeting notes','notes-panel-front-of-room',1],
 ['Facilitator in chat','facilitator-in-chat',1],
 ['Take notes from the home screen','room-console-homescreen',1],
 ['In-person notes','offline-meeting-facilitator-notes-panel',1],
 ['Recap on a personal device','desktop-recap-notes',1],
 ['Scheduled meeting and roster','mtrwmeetingview',0],
 ['Choose room audio on a laptop','mtraudiovideosettings',0],
 ['Enrolled recognition profiles','recognition-settings-enrolled-state',3],
 ['Remote IntelliFrame with identity','cif-with-identity',4],
 ['Facilitator agenda timer','agenda-timer-front-of-room-display',1],
 ['Take notes on the front display','take-notes-front-of-room',1],
 ['Find a nearby display','teams-casting-from-desktop-choose-a-device',5],
 ['Just cast or Cast and join','teams-casting-from-desktop-join',5],
 ['Choose what to cast','teams-casting-from-desktop-share-options',5],
 ['Find Cast in the mobile app','tap-displays-001',6],
 ['Find a room on a phone','select-an-available-display-001',6],
 ['Project my screen','tap-project-my-screen-001',6],
 ['Select Teams in iOS','casting-selectteams',6],
 ['Stop mobile casting','pill-icon-001',6],
 ['Room QR code on the display','mtrhomeqr',7],
 ['Join with room on a phone','mobileqr',7],
 ['Remote view of the room','count',2],
]
const support='https://support.microsoft.com/en-us/teams/'
const learn='https://learn.microsoft.com/en-us/microsoftteams/'
export const links=[
 support+'calls-devices/microsoft-teams-rooms-windows',
 learn+'rooms/facilitator-teams-rooms',
 support+'calls-devices/enhance-hybrid-meetings-with-microsoft-intelliframe-for-teams-rooms',
 support+'calls-devices/create-your-microsoft-teams-recognition-profile',
 learn+'devices/cloud-intelliframe',
 support+'meetings/cast-content-to-a-microsoft-teams-room',
 support+'calling/cast-content-from-a-mobile-device-to-a-microsoft-teams-room',
 learn+'rooms/teams-rooms-qr-codes',
 learn+'rooms/third-party-join',
 learn+'rooms/rooms-plan',
 learn+'rooms/teams-rooms-people-recognition'
]

// Stable lesson IDs, independent of the order of the handwritten lines.
// A screenshot documents a particular surface, not every transition of an exercise.
const examples=[
 [[0,15,7],0],
 [[1,15,6],0],
 [[4,16],0,'This kit has one HDMI input. The reference room also has a content camera.'],
 [[5,7],0,'Together mode appears in an older image. Microsoft has since retired it.'],
 [[0],0,'The # button is visible on Home. The ID form follows the documented steps. Its exact layout can vary.'],
 [[1,19,10,11,14],1,'The phone agenda and recap are practice summaries. The published recap example is from desktop Teams.'],
 [[8,9,17,18],10,'The profiles you change here are training examples. Enrollment takes place in personal Teams.'],
 [[12,20,13,14],1,'The consent and save prompts follow the preview instructions. Their layouts are illustrative.'],
 [[0,2,3,6],0],
 [[18,31,8],4,'The People Labels comparison switch is a training tool. The room controls recognition.'],
 [[21,22,23],5,'All example sources use the same silent Room pilot presentation.'],
 [[24,25,26,27,28],6,'The example broadcast uses iOS. Android steps differ.'],
 [[29,30],7,'The phone camera uses the simulated wall display. The camera permission stays off.'],
 [[0],8,'This example shows the Teams calendar layout. The Zoom invitation, logo placement and provider controls are reconstructions.'],
 [[4],9,'This is an installer exercise. The screenshot shows the HDMI test. Use the manufacturer’s diagram for physical connections.'],
 [[5,15,7,6],0,'Hide me affects your local preview. The simulator places the preview in the corner for group calls too.']
]
export function scenarioSources(id){
 const [images,source,note]=examples[id]
 const buttons=images.map(n=>`<button data-ref="${n}" data-scenario="${id}">${official[n][0]}</button>`).join('')
 return `<details class="scenarioSources"><summary>Microsoft screenshots and guidance</summary>${note?`<p>${note}</p>`:''}<div>${buttons}</div><a href="${links[source]}" target="_blank" rel="noopener">Read Microsoft’s guidance ${icons.ArrowUpRight}</a></details>`
}
