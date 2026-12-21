import {assets} from './pack'
// All spoken lines are packaged with the app. No speech or capture API is used.
let ctx,output,local,current,activeSource=null,level=.6,generation=0,enabled=true
const decoded=new Map()
function unlock(){
 if(!window.AudioContext)return
 if(!ctx){
   ctx=new AudioContext()
   local=ctx.createGain();local.gain.value=.6;local.connect(ctx.destination)
   output=ctx.createGain()
   output.gain.value=level
   output.connect(ctx.destination)
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
}
function stop(){
 generation++
 if(current){current.stop();current=null}
 activeSource=null
}
function volume(percent,test=false){
 level=percent/100
 if(test)unlock()
 if(!ctx)return
 const now=ctx.currentTime
 output.gain.setTargetAtTime(level,now,.012)
 if(!test||!enabled||!level)return
 const osc=ctx.createOscillator(),gain=ctx.createGain()
 osc.frequency.value=620
 gain.gain.setValueAtTime(0,now)
 gain.gain.linearRampToValueAtTime(.12,now+.017)
 gain.gain.exponentialRampToValueAtTime(.001,now+.26)
 osc.connect(gain);gain.connect(output)
 osc.start();osc.stop(now+.27)
}
async function say(id,words){
 stop()
 if(!enabled||!ctx||!assets.speech[words])return
 const serial=generation
 activeSource=id
 try{
    if(!decoded.has(words)){
       const bytes=Uint8Array.from(atob(assets.speech[words]),c=>c.charCodeAt(0))
       decoded.set(words,ctx.decodeAudioData(bytes.buffer))
    }
    const audio=await decoded.get(words)
    if(serial!==generation||!enabled)return
    const node=ctx.createBufferSource()
    node.buffer=audio
    node.connect(id<0?local:output)
    node.onended=()=>{if(current===node){current=null;activeSource=null}}
    current=node
    node.start()
 }catch{decoded.delete(words)}
}
export const sound={unlock,stop,say,volume,get enabled(){return enabled},toggle(){enabled=!enabled;stop();if(enabled)unlock()},get active(){return activeSource}}
