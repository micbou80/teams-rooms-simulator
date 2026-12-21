// Zoom's 2022 wordmark, rendered in white over dark meeting surfaces.
// https://commons.wikimedia.org/wiki/File:Zoom_Logo_2022.svg
const wordmark='M19,20.33H2.89A2.89,2.89,0,0,1,.31,18.82a2.81,2.81,0,0,1,.51-3.27L12,4.33H4a4,4,0,0,1-4-4H14.85a2.89,2.89,0,0,1,2.58,1.51,2.81,2.81,0,0,1-.51,3.27L5.7,16.33H15A4,4,0,0,1,19,20.33ZM82.81,0A7.8,7.8,0,0,0,77,2.62,7.8,7.8,0,0,0,71.19,0,8,8,0,0,0,63.4,8V20.33a4,4,0,0,0,4-4V7.92A3.87,3.87,0,0,1,71.05,4a3.81,3.81,0,0,1,4,3.8v8.5a4,4,0,0,0,4,4V7.92A3.87,3.87,0,0,1,82.65,4a3.81,3.81,0,0,1,3.95,3.8v8.5a4,4,0,0,0,4,4V8A8,8,0,0,0,82.81,0ZM39.2,10.33A10.3,10.3,0,1,1,28.9,0,10.31,10.31,0,0,1,39.2,10.33Zm-4,0a6.3,6.3,0,1,0-6.3,6.3A6.31,6.31,0,0,0,35.2,10.33Zm26.2,0A10.3,10.3,0,1,1,51.1,0,10.31,10.31,0,0,1,61.4,10.33Zm-4,0a6.3,6.3,0,1,0-6.3,6.3A6.31,6.31,0,0,0,57.4,10.33Z'
export const zoomLogo=`<svg role="img" aria-label="Zoom" class="zoomLogo" viewBox="0 0 90.6 20.6"><path fill="currentColor" d="${wordmark}"/></svg>`

export function calendarIcon(guest){
 return `<div class="platform">${guest?zoomLogo:'<svg role="img" aria-label="Microsoft Teams" viewBox="0 0 38 36" fill="white"><circle cx="31" cy="8" r="4"/><circle cx="20" cy="6" r="5.6"/><path d="M31 14h6v8q0 7-8 6c2-3 2-6 2-14M22 14h7v10c0 10-10 14-17 7h10Z"/><path fill-rule="evenodd" d="M2 9h16q2 0 2 2v16q0 2-2 2H2q-2 0-2-2V11q0-2 2-2M5 13h10v2.5h-3.6V25H8.6v-9.5H5Z"/></svg>'}</div>`
}

// Same bounds and left accent as the native event in the 960 × 540 wall artwork.
export function guestEvent(ctx,text){
 const fill=ctx.createLinearGradient(650,96,855,233)
 fill.addColorStop(0,'#064e56')
 fill.addColorStop(.42,'#15323b')
 fill.addColorStop(1,'#1c212b')
 ctx.save()
 ctx.fillStyle=fill
 ctx.fillRect(647,99,262,170)
 text('Partner review',653,125,16,'#fff','left',640)
 text('9:00 AM – 10:00 AM',653,142,10)
 text('Aaron Buxton',653,156,10)
 ctx.translate(841,111)
 ctx.scale(.63,.63)
 ctx.fillStyle='white'
 ctx.fill(new Path2D(wordmark))
 ctx.restore()
}
