// Run after npm run build with Playwright and Chromium available.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const { resolve } = require('node:path')

async function test(){
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: process.env.PHOTO ? ['--disable-webgl'] : ['--enable-unsafe-swiftshader']
  })
  try {
    const page = await browser.newPage({offline:true,viewport:{width:1366,height:850}})
    const errors=[]
    page.on('pageerror', e=>errors.push(e.message))
    const click = selector => page.locator(selector+':visible').first().click()
    const sim = key => click('[data-sim="'+key+'"]')
    const action = key => click('[data-action="'+key+'"]')
    const countMuted = () => page.locator('.micState[aria-label=Muted]').count()
    const press = async n=>{for(let i=0;i<n;i++)await click('[data-device=next]')}
    const url='https://training.test/teams-rooms-simulator/'
    await page.route(url,r=>r.fulfill({path:resolve(__dirname,'../docs/index.html'),contentType:'text/html; charset=utf-8'}))
    await page.goto(url)
    await page.waitForSelector('#room[data-loaded]',{timeout:80000})
    const mode=await page.locator('#room').getAttribute('data-loaded')
    console.log('Room renderer',mode)
    if(!process.env.PHOTO)assert.notEqual(mode,'photos')
    await click('.roomMenu')
    await page.waitForSelector('#room.atBoard:not(.travelling) #learn:not([inert])')
    const board=page.locator('#learn [data-lesson]:visible')
    assert.equal(await board.count(),16)
    // Wait for the room-to-board dissolve to finish before checking hit targets.
    await board.first().click({trial:true})
    if(process.env.CAPTURES)await page.screenshot({path:resolve(process.env.CAPTURES,'whiteboard.jpg'),quality:95})
    const misses=await board.evaluateAll(tasks=>tasks.map(task=>{
      const r=task.getBoundingClientRect()
      const center=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
      if(r.top<0||r.left<0||r.right>innerWidth||r.bottom>innerHeight||!task.contains(center))
        return {task:task.dataset.lesson,x:r.x,y:r.y,obstruction:center?.className}
    }).filter(Boolean))
    assert.deepEqual(misses,[])
    await click('#learn [data-lesson="13"]')
    await page.waitForSelector('#room.seated:not(.travelling)')
    assert(await page.locator('.calendarUI [aria-label="Zoom"]').isVisible())
    const providerPixels=()=>page.locator('#wall').evaluate(el=>{
      const data=el.getContext('2d').getImageData(1680,220,116,29).data
      let n=0
      for(let i=0;i<data.length;i+=4)if(data[i]>200&&data[i+1]>200&&data[i+2]>200)n++
      return n
    })
    const zoomPixels=await providerPixels()
    await action('brief')
    await click('.scenarioSources summary')
    await click('.scenarioSources [data-ref]')
    await page.locator('.sourceImage img').evaluate(img=>img.decode())
    await click('[data-return="13"]')
    assert.equal(await page.locator('.brief select').inputValue(),'13')
    await click('dialog [data-action=close]')
    await sim('guestJoin')
    for(const action of ['mic','cam','cam','mic','leave'])await sim(action)
    assert(await page.locator('.calendarUI [aria-label="Microsoft Teams"]').isVisible())
    assert(zoomPixels>await providerPixels(),'Guest and native platform marks must differ on the wall')
    await click('.roomMenu')
    await page.waitForSelector('#room.atBoard:not(.travelling) #learn:not([inert])')
    await click('#learn [data-lesson="4"]')
    await page.waitForSelector('#room.seated:not(.travelling)')
    await sim('id')
    assert.equal(await page.locator('#meetingProvider').inputValue(),'teams')
    await page.selectOption('#meetingProvider','zoom')
    await page.fill('#meetingId','123 456 7890')
    await page.fill('#passcode','Room07')
    await sim('idJoin')
    assert(await page.locator('.guestCall .zoomLogo').isVisible())
    await sim('leave')
    await action('back')
    await page.waitForSelector('#room.atBoard:not(.travelling) #learn:not([inert])')
    console.log('Whiteboard, scenario references and Zoom joins passed')
    await click('.boardFind')
    await page.locator('.boardTools input').fill('gallery')
    await click('#learn [data-lesson="15"]')
    await page.waitForSelector('#room.seated:not(.travelling)')
    await action('quit')
    await sim('self')
    await sim('pin')
    await sim('layout')
    await sim('hide')
    assert.equal(await page.locator('[data-sim=hide]').getAttribute('aria-pressed'),'true')
    assert.equal(await page.locator('#output .yourCam').isVisible(),false)
    const preview = ()=>page.locator('#wall').evaluate(el=>el.getContext('2d').getImageData(1650,918,225,96).data.reduce((sum,c)=>sum+c,0))
    const hidden=await preview()
    await sim('hide')
    assert.notEqual(await preview(),hidden)
    await sim('dismiss')
    await sim('muteAll')
    assert.equal(await countMuted(),4)
    assert.equal(await page.locator('[data-sim=mic]').getAttribute('aria-label'),'Mute microphone')
    await sim('member1')
    await sim('expel')
    await page.locator('#findPerson').fill('Mia')
    await sim('select1')
    await sim('requestJoin')
    await page.locator('[data-sim=member1]').waitFor()
    assert.equal(await countMuted(),3)
    await sim('muteAll')
    assert.equal(await countMuted(),4)
    console.log('Gallery, pin, Hide me and participant mute checks passed')
    await action('tray')
    await sim('profiles')
    await click('[data-action=speaker][data-index="1"][data-feature=voice]')
    assert.match(await page.locator('.profiles .profile').last().innerText(),/Transcript · Lars Jensen/)
    await click('[data-action=speaker][data-index="1"][data-feature=face]')
    assert.match(await page.locator('.profiles .profile').last().innerText(),/Video · Lars Jensen/)
    await click('[data-action=roomRecognition][data-feature=voice]')
    assert.match(await page.locator('.profiles .profile').last().innerText(),/Transcript · Speaker 2.*Video · Lars Jensen/)
    await action('profileDone')
    await action('tray')
    await action('remote')
    assert.deepEqual(await page.locator('.remoteName').allTextContents(),['Priya Shah','Lars Jensen'])
    const download=page.waitForEvent('download')
    await click('[data-far=capture]')
    const png=await download
    assert.equal(await png.failure(),null)
    assert.equal(png.suggestedFilename(),'teams-rooms-remote.png')
    if(process.env.CAPTURES)await png.saveAs(resolve(process.env.CAPTURES,'remote.png'))
    await click('[data-far=back]')
    console.log('Recognition and remote export passed')
    for(const [device,n] of [['shareLaptop',4],['sharePhone',5]]){
      await action('tray')
      await sim(device)
      await press(n)
      await sim('chat')
      // Measure the warm white background of the entire slide in physical pixels.
      const bounds=await page.locator('#wall').evaluate(el=>{
        const {width:w,height:h}=el
        const data=el.getContext('2d').getImageData(0,0,w,h).data
        let l=w,r=0,t=h,b=0
        for(let y=0;y<h*.767;y++)for(let x=0;x<w;x++){
          const i=4*(y*w+x)
          if(data[i]===241&&data[i+1]===237&&data[i+2]===229){
            l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
          }
        }
        return [r-l+1,b-t+1]
      })
      assert(Math.abs(bounds[0]/bounds[1]-16/9)<.02,'Slide dimensions '+bounds)
      console.log(device,'slide pixels',bounds)
      await sim('stop')
      await press(1)
      assert(await page.locator('[data-sim=leave]').isVisible())
    }
    await sim('leave')
    assert.deepEqual(errors,[])
  } finally {await browser.close()}
}
test().catch(error=>{console.error(error);process.exitCode=1})
