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
    await page.waitForSelector('#room.atBoard:not(.travelling) #learn')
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
