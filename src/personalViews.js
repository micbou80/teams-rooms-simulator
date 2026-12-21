import {smallIcons as i} from './pack'

const room='Conf Room Rainier'
const button=(body,action='next',style='',extra='')=>`<button class="${style}" data-device="${action}" ${extra}>${body}</button>`
const display=`<span class="displayIcon">${i.Monitor}</span>`
const slide=`<span class="miniSlide"><b>Room pilot</b><span>▂▄▆█</span></span>`

// The desktop Cast dialog keeps each selection in place until Next or Cast.
function desktop(index,choice){
 const title=`<div class="castBar">Cast</div><div class="castHeader">${i.Cast} Cast</div>`
 const row=(icon,title,sub,selected,action='next')=>button(`<span>${i[icon]}</span><div>${title}<small>${sub}</small></div>${selected?i.CircleCheck:i.Circle}`,action,'castRow',`aria-pressed="${selected}"`)
 if(index<2)return `<div class="castWindow desktopStart"><div class="teamsHeader"><b>Microsoft Teams</b>${button(i.Ellipsis,index?'previous':'next','settingsDots','aria-label="Settings and more" title="Settings and more"')}<span>PS</span></div>
 ${index?`<div class="castMenu"><span>${i.Settings} Settings</span>${button(i.Cast+' Cast')}<span>${i.CircleHelp} Help</span></div>`:''}
 <div class="desktopCalendar">${i.Calendar} Calendar<div>Weekly Sync<small>9:00 AM – 10:00 AM</small></div></div></div>`
 const stage=Math.floor(index/2),selected=index%2===1
 const early=stage===1
 const body=early?`<div class="castQuestion">Select a nearby display</div>${row('Monitor',room,'<em>Available</em>',selected,selected?'previous':'next')}`:
 stage===2?`<div class="castQuestion">Cast and join your meeting?</div><p>By joining, you'll also share your screen with everyone in the meeting.</p>
 ${row('Monitor','Just cast','',selected&&!choice.join,selected?'justCast':'next')}
 ${row('Calendar','Cast and join','9:00 AM &nbsp; | &nbsp; Weekly Sync',selected&&choice.join,'withMeeting')}`:
 `<div class="castQuestion">What do you want to cast?</div>
 <div class="shareTargets">
 ${button('Include computer sound <span></span>','sound','soundSwitch',`role="switch" aria-checked="${choice.sound}"`)}
 ${['Screen','Window'].map((name,k)=>button(`${name}${slide}`,k?(selected?'window':'next'):'screen','sourceSample',`aria-label="${name} · Room pilot" aria-pressed="${selected&&choice.screen===!k}"`)).join('')}
 <div class="powerpoint">PowerPoint Live</div>${button('Room pilot.pptx','deck','deck',`aria-pressed="${selected&&choice.screen==='deck'}"`)}
 </div>`
 const back=button(i.ChevronLeft+' Back','stageBack','castBack')
 const forward=button(stage===3?'Cast':'Next',selected?'next':'disabled','castNext',selected?'':'disabled')
 return `<div class="castWindow">${title}<div class="castMain">${body}</div><div class="castFoot">${early?'':back}<span>${early&&!selected?'':room}</span>${forward}</div></div>`
}

const statusIcons='<svg width="51" height="12" viewBox="0 0 51 12" aria-hidden="true" fill="currentColor"><path d="M1 11V8h2v3zm4 0V6h2v5zm4 0V4h2v7zm4 0V1h2v10zM23 8q2-2 4 0l-2 2.5zM21 6q4-4 8 0l-1 1q-3-3-6 0zM19 4q6-6 12 0l-1 1q-5-5-10 0z"/><rect x="34" y="2" width="15" height="8" rx="2" fill="none" stroke="currentColor"/><rect x="35.5" y="3.5" width="12" height="5" rx="1"/><path d="M50 5h1v2h-1z"/></svg>'
const top=`<div class="statusline"><b>8:55</b>${statusIcons}</div>`
const chat=`<div class="mobileChat"><b>Chat</b><div>${i.Search} Search</div><span>${i.User} Aaron Buxton</span><span>${i.Users} Weekly Sync</span></div>`
const app=(icon,text)=>`<span>${i[icon]}${text}</span>`
function mobileCast(index){
 if(index<2){
   const menu=`<div class="moreApps">${app('Phone','Calls')}${app('Book','Files')}${app('Calendar','Shifts')}${app('NotebookText','Word')}${button(i.Cast+'Cast')}${app('Camera','Camera')}${app('StickyNote','OneNote')}${app('ListChecks','Polly')}</div>`
   return `<div class="phoneApp">${top}${chat}${index?menu:''}<div class="appNav">${app('Bell','Activity')}${app('MessageSquare','Chat')}${app('Users','Teams')}${app('Calendar','Calendar')}${button(i.Ellipsis+'More',index?'previous':'next')}</div></div>`
 }
 const selector=`<div class="pickRoom">${i.Cast}Select a nearby Teams room to cast to</div><small>Displays</small>${button(display+room)}`
 const source=`<div class="pickRoom">${display}<b>${room}</b><span>Teams Rooms</span></div>
 <small>Options</small><div class="project">${button(i.Presentation+'<span>Project a PowerPoint<small>Select from Teams, OneDrive, or device</small></span>','slides')}
 ${button(i.Smartphone+'<span>Project my screen<small>Show all of your on-screen activity</small></span>')}</div>`
 if(index<4)return `<div class="phoneApp">${top}<div class="appHeading">${button(i.X,'close','','aria-label="Close Cast"')}Cast</div>${index===2?selector:source}</div>`
 return broadcast(index===5)
}
function broadcast(ready){
 return `<div class="phoneApp iosBroadcast"><p>Everything on your screen, including notifications, will be recorded. Enable Do Not Disturb to prevent unexpected notifications.</p>
 <div>${i.CircleDot}<b>Screen Recording</b>
 ${button(`${ready?i.Check:i.Circle}<span class="teamsMark">T</span> Microsoft Teams`,ready?'previous':'next','chooseTeams',`aria-pressed="${ready}"`)}
 ${button('Start Broadcast',ready?'next':'disabled','startBroadcast',ready?'':'disabled')}
 </div></div>`
}

function joinSheet(){
 return `<div class="phoneApp roomQR">${top}${chat}<div class="roomSheet">
 <div>${room}</div><b>Join with room</b>
 <p>Use the room to join one of your meetings happening now or within the next 10 minutes.</p>
 <div class="qrMeeting"><span>Weekly Sync<small>9:00 AM – 10:00 AM</small></span><span>${button('Join')}5 MINS</span></div>
 <b>Other options</b>
 ${button(i.Video+'<span>Meet now<small>Start an ad-hoc meeting</small></span>','meet')}
 ${button(i.Cast+'<span>Cast content<small>Select content to share to the room display</small></span>','cast')}
 </div></div>`
}

export function personalView(mode,index,cast,choice){
 if(choice.slides)return `<div class="phoneApp">${top}<div class="appHeading">PowerPoint</div>${button(i.Presentation+'Room pilot.pptx','castSlides')}</div>`
 if(mode==='laptop')return desktop(index,choice)
 if(mode==='phoneCast')return mobileCast(index)
 if(mode==='scan'&&index===2)return joinSheet()
 if(mode==='endCast'&&cast==='phoneCast')return index===0?
  `<div class="phoneApp"><div class="statusline">${button('8:55','next','pillStop','aria-label="Stop screen recording"')}${statusIcons}</div>${slide}</div>`:
  `<div class="phoneApp iosBroadcast"><div class="stopAlert"><b>Screen Broadcast</b><p>Stop broadcasting your screen with Microsoft Teams?</p>${button('Cancel','previous')}${button('Stop')}</div></div>`
 if(mode==='sharePhone'&&index===4)return broadcast(true)
 if(mode==='shareLaptop'&&index<2)return `<div class="castWindow"><div class="castQuestion">Choose your audio and video settings</div><div class="prejoin"><div>${i.VideoOff}</div><div><span>${i.Headphones} Computer audio</span><span>${i.Phone} Phone audio</span><span>${i.Monitor} Room audio</span>${button(i.VolumeX+' Don’t use audio',index?'previous':'next','',`aria-pressed="${!!index}"`)}</div></div><div class="castFoot">${button('Join now',index?'next':'disabled','castNext',index?'':'disabled')}</div></div>`
 if(mode==='shareLaptop'&&index===3)return `<div class="castWindow"><div class="castHeader">Share content</div><div class="castMain">${button('Window'+slide,'next','sourceSample')}</div></div>`
 return ''
}
