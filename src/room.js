import * as T from 'three'
import {inflateSync} from 'fflate'
import groups from './mesh.json'
import {assets,smallIcons as icons} from './pack'
const rad=Math.PI/180, V=(x,y,z)=>new T.Vector3(x,z,-y),clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const center=[-1.94,-2.86,1.57,.675,0,1]
const views={
 room:center,
 board:[-.52,-.85,1.55,Math.PI/2,0,1],
 console:[.012,2.693,.913,0,-.26,1],
 table:[.26,1.895,1.405,-.237,-.553,1.21],
 front:[0,2.4,1.6,0,.005,1.03],
 bar:[.06,3.8,1.55,-.03,-.254,1.3],
 side:[-1.72,2.155,1.64,1.04,-.34,1]
}
const pins=[
 ['display','Front display','Monitor',.97,5.575,1.91,1,-1],
 ['video','Video bar','Video',.41,5.46,.98,1,1],
 ['touch','Touch console','Tablet',-.092,2.77,.814,-1,-1],
]
const blocks=[[-1.28,1.28,1.36,4.35],[-.44,.44,.588,1.36],[1.53,2.5,4.15,5.6]]
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
function decode(){
 let buf=inflateSync(Uint8Array.from(atob(assets.mesh),s=>s.charCodeAt(0)))
 let view=new DataView(buf.buffer,buf.byteOffset,buf.byteLength),off=0
 return groups.map(([key,n,m])=>{
   const geo=new T.BufferGeometry(),positions=new Float32Array(3*n),uv=new Float32Array(2*n),colors=new Float32Array(3*n)
   for(let i=0;i<n;i++,off+=14){
     positions[i*3]=view.getInt16(off,true)/5100
     positions[i*3+1]=view.getInt16(off+4,true)/5100
     positions[i*3+2]=-view.getInt16(off+2,true)/5100
     // Square the controller to the table so both sides are equally reachable.
     if(key==='main'||key==='touch'){
       const x=positions[i*3]-.012,y=-positions[i*3+2]-2.853,z=positions[i*3+1]
       if(Math.abs(x)<.17&&Math.abs(y)<.14&&z>.75&&z<.9){
         positions[i*3]=.012+x*Math.cos(.173)+y*Math.sin(.173)
         positions[i*3+2]=-2.853+x*Math.sin(.173)-y*Math.cos(.173)
       }
     }
     uv[i*2]=view.getInt16(off+6,true)/4096;uv[i*2+1]=view.getInt16(off+8,true)/4096
     for(let j=0;j<3;j++)colors[3*i+j]=buf[off+10+j]/138
   }
   for(const [name,array,size] of [['position',positions,3],['uv',uv,2],['color',colors,3]])geo.setAttribute(name,new T.BufferAttribute(array,size))
   let prev=0,indices=new Uint32Array(m)
   for(let j=0;j<m;j++){
     let r=0,a,s=0
     do{a=buf[off++];r|=(a&127)<<s;s+=7}while(a&128)
     indices[j]=prev+=(r>>>1)^-(r&1)
   }
   geo.setIndex(new T.BufferAttribute(indices,1))
   return [key,geo]
 })
}
export function createRoom(root,onDevice,onView){
 const stage=root.querySelector('.stage'),canvas=root.querySelector('.world'),hero=root.querySelector('.still'),dots=root.querySelector('.dots')
 const camera=new T.PerspectiveCamera(54,1,.022,90),v3=new T.Vector3()
 const scene=new T.Scene(),screens={},keys=new Set(),holds=new Map()
 let software=false,renderer=null,W=0,H=0,cam=[...center],view='room',motion=null,target=null,available=false,drawPending=false,focus=null,drag=null,dist=0,sims=false,glFailed=false,live=true
 const surface=root.querySelector('#surface'),wall=root.querySelector('#wall'),expand=root.querySelector('#expandWall')
 // Screen corners for the cached camera path. On WebGL the mesh
 // supplies these directly, including the tablet's rotation.
 const quads={
   display:[2.358,1.138].flatMap(z=>[-1.084,1.084].map(x=>V(x,5.599,z))),
   touch:[[2.8992,.8535],[2.792,.7833]].flatMap(([y,z])=>[-.102,.126].map(x=>V(x,y,z)))
 }
 // Project a browser surface onto the four physical corners in the Blender mesh.
 // The same perspective transform is used by the browser for pointer hit testing.
 function projectQuad(node,points,w,h){
    const [[a,b],[c,d],[e,f],[j,k]]=points
    const u=c-j,v=e-j,p=d-k,q=f-k,dx=a-c-e+j,dy=b-d-f+k,den=u*q-v*p
    const g=(dx*q-dy*v)/den,t=(u*dy-p*dx)/den
    if(!isFinite(g+t)||Math.abs(den)<1){node.hidden=true;return}
    const m=[(c-a+g*c)/w,(d-b+g*d)/w,0,g/w,(e-a+t*e)/h,(f-b+t*f)/h,0,t/h,0,0,1,0,a,b,0,1]
    node.style.transform='matrix3d('+m.join(',')+')'
    node.hidden=false
 }
 // In the close-up the controller tilts toward the learner. Reserve real space
 // for the display, lesson and console so the controls never cover each other.
 // The writing plane matches the 2.20 x 1.216 m whiteboard in bake.py.
 // Project the ink onto the enamel even when the learner walks freely.
 const board=root.querySelector('#learn'),spot=root.querySelector('.boardSpot')
 const paper=[.25,-1.95].flatMap(y=>[V(2.389,y,2.158),V(2.389,y,.942)])
 const presets={room:'entry',board:'board'}
 const preload=['board','entry'].map(src=>{let img=new Image();img.src=assets[src];return img})
 // Use the same composition for the last frame of an approach and the still image.
 function boardFrame(){
   const short=H<=520
   const tall=W/H<.93
   const pad=short?82:W<700?162:Math.min(242,182+Math.max(0,H-600)*.2)
   const h=Math.max(200,H-pad)
   const w=Math.min(W*(W<700?.936:.9),h*2.2/1.216)
   const bh=tall?Math.min(h,1.53*w):w*1.216/2.2
   const cy=(H+(short?45:-12))/2
   return {w,bh,cy,short,tall}
 }
 function boardProjection(){
   const close=stillView()==='board'
   const {w,bh,cy,short,tall}=boardFrame()
   const bw=2.2/2.9105/1.5
   const imgW=w/bw,imgH=bh*2.9105*1.5*(1180/2080)/1.216
   // Leave the wooden ledge visible below the last row, including on phones.
   const reading=close||motion?.toConsole&&motion.fromBoard
   board.classList.toggle('portrait',reading&&tall)
   board.classList.toggle('short',reading&&short)
   if(close){
      hero.style.cssText='width:'+imgW+'px;height:'+imgH+'px;left:'+((W-imgW)/2)+'px;top:'+(cy-imgH/2)+'px;object-fit:fill'
      const width=tall?660:1320, height=tall?Math.round(bh/w*660):730
      board.style.width=width+'px';board.style.height=height+'px'
      projectQuad(board,[[W/2-w/2,cy-bh/2],[W/2+w/2,cy-bh/2],[W/2-w/2,cy+bh/2],[W/2+w/2,cy+bh/2]],width,height)
      board.inert=false
      board.setAttribute('aria-hidden','false')
      spot.hidden=true
      return
   }
   board.inert=true
   board.setAttribute('aria-hidden','true')
   const bwPx=reading&&tall?660:1320,bhPx=reading&&tall?Math.round(bh/w*660):730
   board.style.width=bwPx+'px';board.style.height=bhPx+'px'
   board.hidden=spot.hidden=true
   if((view!=='walk'&&view!=='room'&&!motion)||focus||view==='console')return
   let pts=[paper[0],paper[2],paper[1],paper[3]].map(project)
   const inside=([x,y,z])=>z>0&&z<1&&x>=0&&x<=W&&y>=0&&y<=H
   const mid=project(V(2.389,-.85,1.55))
   if(pts.every(p=>p[2]>0&&p[2]<1))projectQuad(board,pts,bwPx,bhPx)
   else if(view==='walk'&&pts.some(p=>p[2]<1&&p[2]>0)){
      // Preserve the perspective when only part of the sheet is in front of the camera.
      const [o,u,v]=[paper[0],paper[2],paper[1]].map(p=>{
        const q=new T.Vector4(p.x,p.y,p.z,1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
        return new T.Vector4((q.w+q.x)*W/2,(q.w-q.y)*H/2,0,q.w)
      })
      const m=[...u.sub(o).multiplyScalar(1/1320).toArray(),...v.sub(o).multiplyScalar(1/730).toArray(),0,0,1,0,...o.toArray()]
      board.style.transform='matrix3d('+m.join(',')+')'
      board.hidden=false
   }
   if(motion||(!inside(mid)&&!pts.some(inside)))return
   if(view==='walk'&&!board.hidden&&inside(mid)&&pts.every(inside)&&pts[1][0]-pts[0][0]>Math.max(410,.36*W)){
      board.inert=false
      board.setAttribute('aria-hidden','false')
      return
   }
   const isRoom=view==='room'
   let [x,y]=project(V(2.389,-.85,.94))
   if(!isRoom&&(!inside(mid)||Math.abs(pts[1][0]-pts[0][0])<64))return
   const span=W<720?102:123
   x=clamp(x,span,W-span)
   y=clamp(y+(W<720?40:56),100,H-(short?78:123))
   spot.hidden=false
   spot.style.left=Math.round(x)+'px';spot.style.top=Math.round(y)+'px'
 }
 // Walk enables input without moving the camera. Preserve the Blender lens
 // and off-axis crop, including on narrow screens and on the first drag.
 let walkFrom=null
 function stillView(){
    if(motion)return null
    if(presets[view])return view
    return view==='walk'&&walkFrom&&cam.every((n,i)=>n===views[walkFrom][i])?walkFrom:null
 }
 function framing(name,zoom=1){
    if(name==='board'){
       const {w,cy}=boardFrame()
       return {fov:2*Math.atan(1.1/2.9105*H/w/zoom)/rad,x:0,y:H/2-cy}
    }
    const width=Math.max(W,H*1.5)
    const offset=Math.min(.296*width,(width-W)/2)
    if(stillView()===name){
      hero.style.cssText='width:'+width+'px;height:'+(width/1.5)+'px;left:'+((W-width)/2-offset)+'px;top:'+((H-width/1.5)/2)+'px'
    }
    return {fov:2*Math.atan(18/19.5*H/width/zoom)/rad,x:offset*zoom,y:width*.054*zoom}
 }

 function consoleLayout(H){
    const sideways=W>=520&&H<530&&W/H>=1.43
    const stacked=!sideways&&(W<870||H<525||W/H<1.14)
    const mode=sideways?'wide':stacked?'stacked':'desk'
    if(root.dataset.pose!==mode)root.dataset.pose=mode
    let x=W/2,y=0,scale=H,width,height,top,cx=W/2
    const guide=!document.getElementById('coach').hidden
    if(sideways){
       width=Math.min(W*.585,(H-77)*2.12)
       height=Math.min(H-80,width*.675)
       cx=W-width/2-19
       x=(W-width-34)/2
       scale=Math.min((x*2-34)/.47,(H-162)/.285)
       scale=Math.max(225,scale)
       y=54-.038*scale
       top=59+(H-75-height)/2
    }else if(stacked){
       width=Math.min(W-38,H*1.04)
       height=Math.min(Math.max(222,H*.455),width*.83)
       if(width>580)height=Math.min(height,width*.64)
       const gap=guide?114:72
       height=Math.min(height,Math.max(216,H-92-gap-87))
       const available=H-height-gap-91
       scale=Math.min((W-34)/.465,Math.max(available/.285,215))
       y=56-.04*scale
       top=H-height-22
    }else{
       width=Math.min(W*.72,H*1.035)
       height=Math.min(H*.54,width*.64)
       // Leave a clear band between the wall display and the console bezel.
       // Reserve it across all steps so the user's next target stays still.
       const gap=clamp(H*.119,98,124)
       top=guide?Math.max(.421*H,H-height-28):.421*H
       scale=guide?Math.min(H*1.04,(top-gap)/.325):H*1.04
    }
 
    return {x,y,scale,mode,width:Math.floor(width),height:Math.floor(height),top:Math.round(top),cx:Math.round(cx)}
 }
 function displayCorners(x,y,scale){
    // Calibrated to the close-up camera in tabletop.py, independently of WebGL.
    return [[-1.084,2.358],[1.084,2.358],[-1.084,1.138],[1.084,1.138]].map(([u,z])=>{
       const v=z-.913,d=2.906*Math.cos(.26)-v*Math.sin(.26)
       return [x+scale*(u-.012)/(1.92*d),y+scale*(.5-(v*Math.cos(.26)+2.906*Math.sin(.26))/(1.92*d))]
    })
 }
 function positionConsole(){
    const {x,y,scale,width,height,top,cx}=consoleLayout(H)
    const corners=displayCorners(x,y,scale)
    renderTable(x,y,scale)
    projectQuad(wall,corners,1440,810)
    root.style.setProperty('--wall-right',Math.round(corners[1][0])+'px')
    root.style.setProperty('--wall-top',Math.round(corners[1][1])+'px')
    root.style.setProperty('--side',Math.round(corners[0][0])+'px')
    root.style.setProperty('--station-top',Math.round(top)+'px')
    root.style.setProperty('--gap-start',Math.round(corners[3][1])+'px')
    root.style.setProperty('--rail',Math.round(cx-width/2-28)+'px')
    root.style.setProperty('--reader',Math.floor(width)+'px')
    root.style.setProperty('--console-height',Math.floor(height)+'px');root.style.setProperty('--console-mid',Math.round(cx)+'px')
    Object.assign(expand.style,{left:corners[0][0]+'px',top:corners[1][1]+'px',width:(corners[1][0]-corners[0][0])+'px',height:(corners[3][1]-corners[1][1])+'px'})
    // A real CSS pixel layout keeps text sharp and allows touch-sized controls.
    surface.style.cssText='width:'+Math.floor(width)+'px;height:'+Math.floor(height)+'px;left:'+Math.round(cx-width/2)+'px;top:'+Math.round(top)+'px;'
    surface.hidden=false
    surface.inert=false
    root.classList.add('seated')
 }


 function mount(){
   if(view==='console'&&!motion)return positionConsole()
   if(root.classList.contains('seated')){
      root.classList.remove('seated')
      surface.style.cssText=''
   }
   if(glFailed||!available||stillView()){
     surface.hidden=true
     wall.hidden=true
     if(sims&&stillView()==='room'){
       const pts=quads.display.map(project)
       projectQuad(wall,pts,1440,810)
       // The Cycles camera sees the angled tablet in its original orientation.
       const glass=[]
       for(const y of [.071,-.071])for(const x of [-.114,.114]){
          const oy=y*Math.cos(.58)-.01355*Math.sin(.58)
          glass.push(project(V(.012+x*Math.cos(.173)-oy*Math.sin(.173),2.853+x*Math.sin(.173)+oy*Math.cos(.173),.81+y*Math.sin(.58)+.01355*Math.cos(.58))))
       }
       projectQuad(surface,glass,960,540)
       surface.inert=true
       surface.style.pointerEvents='none'
     }
     return
   }
   for(const [key,el,w,h] of [['display',wall,1440,810],['touch',surface,960,540]]){
     const pts=quads[key].map(project),[a,b,c]=pts
     const width=Math.hypot(a[0]-b[0],a[1]-b[1])
     const facing=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])>0
     const visible=pts.every(p=>p[2]>0&&p[2]<1)&&facing&&(!focus||key==='display')&&(!motion||view!=='room'||sims)
     if(!visible||(!sims&&view==='room')||key==='touch'&&width<19){el.hidden=true;continue}
     projectQuad(el,pts,w,h)
     if(key==='touch'){
       const canUse=width>=460&&!motion&&view!=='console'
       el.inert=!canUse
       el.style.pointerEvents=canUse?'auto':'none'
     }else if(view==='console'){
       expand.style.left=Math.min(b[0]+16,W-51)+'px'
       expand.style.top=Math.max(12,b[1])+'px'
     }
   }
 }
 const photo=new Image(),lean=document.createElement('canvas')
 lean.className='lean'
 lean.hidden=true
 stage.insertBefore(lean,wall)
 photo.onload=request
 photo.src=assets.tabletop||assets.lean
 let previousDesk=''
 function renderTable(x,y,scale){
   if(!photo.naturalWidth)return
   const key=[W,H,x,y,scale].join('/')
   if(previousDesk===key)return
   previousDesk=key
   const px=Math.min(1.75,devicePixelRatio)
   lean.width=Math.round(W*px);lean.height=Math.round(H*px)
   const context=lean.getContext('2d',{alpha:false})
   context.scale(px,px)
   if(y>0){context.fillStyle='#fafafd';context.fillRect(0,0,W,y+1)}
   // Adapt only the peripheral room and near edge of the tabletop to the
   // available viewport. The wall, soundbar and their projection stay fixed.
   const sw=photo.naturalWidth,sh=photo.naturalHeight
   const sx=[0,sw/2-sh*.31,sw/2+sh*.31,sw],sy=[0,sh*.49,sh]
   const dx=[Math.min(0,x-scale*1.1),x-.31*scale,x+.31*scale,Math.max(W,x+scale*1.1)]
   const dy=[y,y+.49*scale,Math.max(H,y+scale)]
   for(let i=0;i<3;i++)for(let j=0;j<2;j++){
     context.drawImage(photo,sx[i],sy[j],sx[i+1]-sx[i],sy[j+1]-sy[j],Math.floor(dx[i]),Math.floor(dy[j]),Math.ceil(dx[i+1])-Math.floor(dx[i]),Math.ceil(dy[j+1])-Math.floor(dy[j]))
   }
 }
 const labels=pins.map(([id,label,icon,x,y,z,dx,dy])=>{
   let el=document.createElement('button');el.className='pin '+id;el.setAttribute('aria-label',label)
   el.innerHTML='<div class="leader"></div><span class="tag">'+icons[icon]+label+'</span><span class="beacon"></span>'
   el.onclick=()=>onDevice(id)
   dots.append(el)
   return {id,label,el,pos:V(x,y,z),dx,dy}
 })
 const textureLoader=new T.TextureLoader()
 function load(){
   try{
     const probe=document.createElement('canvas').getContext('webgl2')
     const ext=probe&&probe.getExtension('WEBGL_debug_renderer_info')
     software=!!ext&&/swiftshader|llvmpipe|software/i.test(probe.getParameter(ext.UNMASKED_RENDERER_WEBGL))
     if(probe)probe.getExtension('WEBGL_lose_context')?.loseContext()
     renderer=new T.WebGLRenderer({canvas,antialias:!software,powerPreference:'high-performance',alpha:false,preserveDrawingBuffer:true})
     const promises=[]
     const texture=name=>{
       let resolve; promises.push(new Promise(r=>resolve=r))
       let tx=textureLoader.load(assets[name],resolve,undefined,resolve)
       tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
       tx.colorSpace=T.NoColorSpace
       return tx
     }
     let sky=texture('park');sky.mapping=T.EquirectangularReflectionMapping;sky.colorSpace=T.SRGBColorSpace
     scene.background=sky;scene.backgroundRotation.y=1.38
     for(let [key,geometry] of decode()){
       let material=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,dithering:false})
       if(assets[key])material.map=texture(key)
       if(key==='curtain'||key==='glass'){material.transparent=true;material.opacity=key==='curtain'?.76:.36;material.depthWrite=false}
       if(key==='display'||key==='touch'){
         const {uv,position}=geometry.attributes, pts=[],best=[1,1,1,1]
         for(let i=0;i<uv.count;i++){
            const u=uv.getX(i),v=uv.getY(i),ix=+(u>.5)+2*+(v<.5),d=Math.abs(u-Math.round(u))+Math.abs(v-Math.round(v))
            if(d<best[ix]){pts[ix]=new T.Vector3().fromBufferAttribute(position,i);best[ix]=d}
         }
         quads[key]=pts
         screens[key]={material,initial:material.map}
       }
       material.onBeforeCompile=shader=>{
         shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',key==='weave'?
          'gl_FragColor.rgb*=0.955+0.094*fract(52.982*fract(dot(vec2(0.06711056,0.00583715),gl_FragCoord.xy)));':'')
       }
       material.customProgramCacheKey=()=>key==='weave'?'weave':'base'
       let obj=new T.Mesh(geometry,material)
       scene.add(obj)
     }
     Promise.all(promises).then(()=>{
       if(glFailed)return
       available=true; resize();root.dataset.loaded='true'
       // Compile and upload while the entrance photo is still on screen.
       if(!software){
          const warm=()=>{if(!glFailed&&stillView()&&!lastPose)render3d()}
          if(window.requestIdleCallback)window.requestIdleCallback(warm,{timeout:1000})
          else setTimeout(warm,100)
       }
     })
   }catch(e){fallback(e)}
 }
 function fallback(e){
   console.warn('Using photographic navigation',e)
   glFailed=true;available=false;root.classList.add('photos');root.dataset.loaded='photos'
   root.querySelector('[data-action=walk]').hidden=true
   request()
   if(!motion?.toConsole)show()
 }
 canvas.addEventListener('webglcontextlost',fallback)
 const project=(point)=>{
   v3.copy(point).project(camera)
   return [(1+v3.x)*W/2,(1-v3.y)*H/2,v3.z]
 }
 function show(){
   const home=presets[stillView()]
   let still=glFailed||!available||home
   lean.hidden=view!=='console'||!!motion
   if(!lean.hidden)still=false
   if(glFailed||home){
     let a=home||((view==='front'||view==='bar')?'front':'table')
     if(!home)hero.style.cssText='' 
     if(hero.dataset.img!==a){hero.src=assets[a];hero.dataset.img=a}
     hero.style.transform='scale('+Math.max(1,cam[5])+')'
   }
   hero.classList.toggle('hidden',!still)
   if(!still&&lean.hidden)render3d()
 }
 let lastPose='',returnPose=null
 function render3d(){
   if(!available||!live||!W||!H)return
   const pose=[...cam,W,H,focus].join('|')
   if(lastPose===pose&&view==='console')return
   renderer.render(scene,camera)
   lastPose=pose
 }
 function draw(){
   drawPending=false
   root.classList.toggle('travelling',!!motion)
   if(!live||!W||!H)return
   if(motion?.toConsole)return approachFrame()
   const [x,y,z,yaw,pitch,zoom]=cam,aspect=W/H
   root.classList.toggle('nearby',view==='walk'&&Math.hypot(x,y-2.846)<2.42&&y<3.36&&z>1.3)
   camera.position.set(x,z,-y)
   camera.rotation.set(pitch,-yaw,0,'YXZ')
   let base=36/31.8
   const span=Math.min(.6666667,1/aspect)*base/zoom
   let shift=-.112*base
   
   let weight=clamp(1-(y+2.9)*.58,0,1)
   let sv=shift*weight/zoom
   let realSpan=span+(Math.max(span,.87/zoom)-span)*(1-weight)
   const proximity=clamp(1-Math.hypot(x-.012,y-2.693,z-.913)/.68,0,1)
   realSpan+=(Math.max(1.92,1.93/aspect)/zoom-realSpan)*proximity
   let dx=0,dy=0
   if(focus){
      const panel=root.querySelector('.device'),narrow=W<=850&&H>440
      if(narrow)dy=panel.offsetHeight*.52
      else dx=(panel.offsetWidth+20)*.50
   }
   if((view==='front'||view==='bar')&&aspect<1.16)realSpan=Math.max(realSpan,(view==='bar'?.78:.89)/aspect)
   const preset=view==='walk'?walkFrom:presets[view]?view:null
   const dest=preset?framing(preset,zoom):{fov:2*Math.atan(realSpan/2)/rad,x:dx,y:dy-H*sv/realSpan}
   const mix=(a,b)=>a+(b-a)*motion.blend
   camera.aspect=aspect
   camera.fov=motion?mix(motion.fov,dest.fov):dest.fov
   camera.setViewOffset(W,H,motion?mix(motion.x,dest.x):dest.x,motion?mix(motion.y,dest.y):dest.y,W,H)
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   show()
   boardProjection()
   mount()
   const occupied=[],labelView=stillView()||view
   // Avoid occluding the equipment with the labels.
   for(let item of labels){
     let {id,el,pos,dx,dy}=item
     let [x,y,q]=project(pos)
     if(glFailed&&!presets[view]){
       const showPin=focus||(view==='front'?'display':view==='bar'?'video':'touch')
       if(id!==showPin){el.hidden=true;continue}
       x=.5*W;y=(id==='video'?.84:.46)*H;q=.5
     }
     if(view==='board'||motion||view==="console"||id==="touch"&&!surface.hidden&&!surface.inert||focus&&id!==focus||q<0||q>1||x<11||x>W-11||y<17||y>H-25||((id==='display'||id==='video')&&cam[1]>5.18)){
       el.hidden=true;continue
     }
     let small=W<670
     let width=item.width||(item.width=({display:141,video:120,touch:149})[id])
     let tx=dx*(small?28:clamp(W*.053,48,98)),ty=dy*(small?35:clamp(H*.07,36,68))
     if(id==='video')tx+=small?0:38
     if(id==='touch'){tx-=small?0:36;if(labelView==='room'){tx=Math.abs(tx);ty=clamp(H*.08,43,78)}}
     if(view!=='room'&&!motion){
        if(x<width+80)tx=Math.abs(tx)
        if(x>W-width-80)tx=-Math.abs(tx)
        if(y<95)ty=Math.abs(ty)
        if(y>H-120)ty=-Math.abs(ty)
     }
     if(small&&(labelView==='room')){
       width=({display:111,video:93,touch:120})[id]
       tx=dx*25
       if(x+tx+width>W-7&&dx>0)tx=-25
       if(x+tx-width<7&&dx<0)tx=25
       if(id==='display')ty=-Math.min(79,H*.10)
       if(id==='video')ty=35
       if(id==='touch')ty=-40
     }
     const x1=tx<0?x+tx-width:x+tx, yy=y+ty
     const clash=occupied.some(([otherX,otherY,w])=>x1<otherX+w&&x1+width>otherX&&Math.abs(yy-otherY)<42)
     const compact=(small&&view!=='room')||x1<6||x1+width>W-6||yy<18||yy>H-28||clash
     if(!compact)occupied.push([x1,yy,width])
     el.hidden=false
     el.classList.toggle('compact',compact)
     el.classList.toggle('left',tx<0)
     el.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)'
     el.style.setProperty('--x',tx+'px');el.style.setProperty('--y',ty+'px')
     el.style.setProperty('--length',Math.hypot(tx,ty)+'px')
     el.style.setProperty('--rot',Math.atan2(ty,tx)+'rad')
   }
 }
 function request(){if(!drawPending){drawPending=true;requestAnimationFrame(draw)}}
 function resize(){
    W=stage.clientWidth;H=stage.clientHeight
    if(!W||!H)return
    if(renderer&&!glFailed){
      const pixelRatio=Math.min(window.devicePixelRatio,1.55,Math.sqrt((software?870000:2350000)/W/H))
      if(pixelRatio!==renderer.getPixelRatio()){renderer.setPixelRatio(pixelRatio);lastPose=''}
      if(renderer.domElement.width!==Math.floor(W*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(H*renderer.getPixelRatio())){
        renderer.setSize(W,H,false);lastPose=''
      }
    }
    // Size the touch targets with the stage before the browser paints the new viewport.
    if(view==='console'&&live&&!motion)positionConsole()
    else request()
 }
 new ResizeObserver(resize).observe(stage)
 function change(name){
    if(view!==name){view=name;onView(view)}
 }
 let navigation=0
 function free(){
   navigation++
   if(view!=='walk')walkFrom=stillView()
   motion=null;target=null;focus=null;change('walk');root.classList.add('exploring')
 }
 // The board, the walk and the seated controller share one clock. Turn
 // early, travel down the table's centre line, then lean in towards the glass.
 const mix=(a,b,t)=>a+(b-a)*t
 function ease(a,b,t){
    const u=clamp((t-a)/(b-a),0,1)
    return u*u*(3-2*u)
 }
 // The muted render follows the same camera path on machines that cannot
 // render the mesh in real time. Only the background is in the video.
 const crossing=document.createElement('video')
 crossing.hidden=true
 crossing.muted=true
 crossing.playsInline=true
 crossing.preload='auto'
 crossing.className='crossing'
 crossing.setAttribute('aria-hidden','true')
 stage.insertBefore(crossing,hero)
 function startApproach(){
    const useMesh=available&&!glFailed&&!software
    const start=cam.slice()
    start[3]=Math.atan2(Math.sin(start[3]),Math.cos(start[3]))
    motion={toConsole:true,useMesh,start,elapsed:0,duration:1600,
       fov:camera.fov,x:camera.view?.offsetX||0,y:camera.view?.offsetY||0,
       fromBoard:stillView()==='board',started:performance.now()}
    if(!useMesh){
       if(!crossing.src)crossing.src=assets.walk
       crossing.currentTime=0
       crossing.hidden=false
       const trip=motion
       crossing.play().catch(()=>{if(motion===trip)endApproach(true)})
    }
    root.classList.add('approaching','travelling')
    change('approach')
    root.inert=true
    board.inert=true
    surface.inert=true
    surface.style.cssText=''
    draw()
    animate()
 }
 function endApproach(arrived){
    motion=null
    root.inert=false
    root.classList.remove('approaching','travelling')
    hero.style.opacity=lean.style.opacity=''
    crossing.hidden=true
    crossing.pause()
    surface.style.cssText=''
    if(!arrived)return
    cam=views.console.slice()
    change('console')
    root.classList.add('arrived')
    resize()
    draw()
 }
 function approachFrame(){
    const m=motion,u=m.elapsed/m.duration
    const move=ease(.06,1,u),turn=ease(0,.55,u),leanIn=ease(.52,1,u)
    // A task can also be selected mid-walk, at an arbitrary viewing angle.
    // Blend that pose into the cached path before the display comes into view.
    const manual=!m.useMesh&&!m.fromBoard
    const start=manual?m.start.map((n,i)=>mix(n,views.board[i],ease(0,.23,u))):m.start
    const end=views.console
    const bar=parseFloat(getComputedStyle(root).getPropertyValue('--console-bar'))
    const {x,y,scale,width,height,top,cx,mode}=consoleLayout(H-bar)
    const corners=displayCorners(x,y+bar,scale)
    const settle=ease(.63,1,u)
    cam=[mix(start[0],end[0],ease(0,.73,u)),mix(start[1],end[1],move),
      mix(start[2],end[2],leanIn),start[3]*(1-turn),
      mix(start[4],-.21,turn)-.05*leanIn,1]
    camera.position.set(cam[0],cam[2],-cam[1])
    camera.rotation.set(cam[4],-cam[3],0,'YXZ')
    // Match the reading view, including its taller board on portrait phones.
    const {w,bh,cy}=boardFrame()
    const stretch=m.fromBoard?mix(bh*2.2/(w*1.216),1,turn):1
    const span0=m.fromBoard?1.216*H/(bh*2.9105):2*Math.tan(m.fov*rad/2)
    let span=mix(mix(span0,Math.max(.93,.8*H/W),turn),1.92*H/scale,leanIn)
    const dx=m.x*(1-turn)+(W/2-x)*leanIn
    const dy=(m.fromBoard?H/2-cy:m.y)*(1-turn)+(H/2-y-bar-scale/2)*leanIn
    const aspect=W/H*stretch
    if(!m.useMesh){
       // The 1152 × 640 render includes margins for responsive cropping.
       const frameSpan=mix(mix(.86,1.08,turn),2.58,leanIn)
       const h=Math.max(H+2*Math.abs(dy),H*frameSpan/span,(W+2*Math.abs(dx))*stretch/1.8)
       const w=1.8*h/stretch
       crossing.style.cssText='width:'+w+'px;height:'+h+'px;left:'+((W-w)/2-dx)+'px;top:'+((H-h)/2-dy)+'px'
       if(manual)crossing.style.opacity=ease(0,.2,u)
       span=frameSpan*H/h
    }
    camera.fov=2*Math.atan(span/2)/rad
    camera.setViewOffset(W,H,dx,dy,W,H)
    camera.aspect=aspect
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    if(m.useMesh)render3d()
    hero.style.opacity=m.fromBoard?1-ease(0,.09,u):0
    boardProjection()
    const blend=mode==='wide'?ease(.67,.84,u):ease(.79,.965,u)
    lean.hidden=false
    renderTable(x,y+bar,scale)
    lean.style.opacity=blend
    const toward=(points,goal,k)=>points.map(([a,b],i)=>[mix(a,goal[i][0],k),mix(b,goal[i][1],k)])
    if(u<.23){surface.hidden=wall.hidden=true;return}
    const display=quads.display.map(project),glass=quads.touch.map(project)
    if(display.every(p=>p[2]>0&&p[2]<1))projectQuad(wall,toward(display,corners,blend),1440,810)
    if(!glass.every(p=>p[2]>0&&p[2]<1))return
    // Match the exact CSS perspective and bezel at the end of the move.
    const tilt=(mode==='desk'?7:3)*rad
    const target=[-height/2,height/2].flatMap(dy=>[-width/2,width/2].map(dx=>{
       const k=2200/(2200-dy*Math.sin(tilt))
       return [cx+dx*k,bar+top+height/2+dy*k*Math.cos(tilt)]
    }))
    surface.style.width=width+'px';surface.style.height=height+'px'
    projectQuad(surface,toward(glass,target,settle),width,height)
 }

 function go(name='room',pin=null,fromBoard=false){
   if(motion?.toConsole)endApproach(false)
   root.classList.remove('arrived')
   if(name==='console'&&view!=='console'){
      returnPose=view==='walk'&&cam[2]>1.35?{pose:cam.slice(),from:walkFrom}:null
   }
   if(name==='return'&&returnPose)views.return=returnPose.pose
   else if(name==='return')name='room'
   if(!views[name])return
   if(name==='board'&&!reduced&&(software||glFailed)&&!crossing.src)crossing.src=assets.walk
   keys.clear()
   if(!['room','front','bar'].includes(name))root.classList.add('exploring')
   target=null;focus=pin
   const end=views[name].slice()
   const ticket=++navigation,from=view,dest=name==='return'?'walk':name
   if(fromBoard&&dest==='console'&&!reduced&&(from==='board'||from==='walk'))return startApproach()
   const closeUp=dest==='console'||from==='console'||from==='approach'||(W/H<.93&&(from==='board'||dest==='board'))
   if(reduced||software||glFailed||!available||closeUp){
      motion=null
      // The console and portrait board have their own calibrated camera.
      // Dissolve the entire scene together, including the interactive surfaces.
      const arrive=()=>{
         if(navigation!==ticket)return
         if(name==='return')walkFrom=returnPose.from
         change(dest)
         cam=end;resize();draw()
      }
      if(!reduced&&from!==dest&&document.startViewTransition&&document.visibilityState==='visible'){
         document.startViewTransition(arrive)
      }else arrive()
      return
   }
   change(dest)
   const start=cam.slice()
   start[3]=end[3]+Math.atan2(Math.sin(cam[3]-end[3]),Math.cos(cam[3]-end[3]))
   motion={start,end,elapsed:0,blend:0,fov:camera.fov,x:camera.view?.offsetX||0,y:camera.view?.offsetY||0,duration:clamp(470+Math.abs(end[1]-start[1])*95+Math.abs(end[3]-start[3])*218,480,1120)}
   root.classList.add('travelling')
   animate()
 }
 function zoom(d){
   if(view==='console'||view==='board'||motion?.toConsole)return
   if(glFailed){if(presets[view])return;cam[5]=clamp(cam[5]+d,1,2.6);request();return}
   free();cam[5]=clamp(cam[5]+d,.72,2.6);request()
 }
 function valid(x,y){return x>=-2.02&&x<=2.19&&y>=-2.95&&y<=5.08&&!blocks.some(([a,b,c,d])=>x>a&&x<b&&y>c&&y<d)}
 function move(dx,dy){
   let [x,y]=cam
   // The table and front presets are seated viewpoints. Stand up in the nearest aisle to walk.
   if(!valid(x,y)&&Math.hypot(dx,dy)>0){
     if(y>4.18)y=4.4
     else if(y>=3.3)y=4.4
     else if(y>1.36){x=dx<0?-1.35:1.35}
     else y=.58
     cam[2]=1.64
   }
   const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.04))
   for(let i=0;i<steps;i++){
     if(valid(x+dx/steps,y)||!valid(x,y))x+=dx/steps
     if(valid(x,y+dy/steps)||!valid(x,y))y+=dy/steps
   }
   cam[0]=clamp(x,-2.02,2.19);cam[1]=clamp(y,-2.95,5.08)
 }
 let frame=0,last=0
 function animate(){if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}}
 function tick(t){
   frame=0
   if(!live)return
   const dt=clamp((t-last)/1000,.004,.065);last=t
   if(motion?.toConsole){
     if(motion.useMesh)motion.elapsed+=Math.min(50,dt*1000)
     else motion.elapsed=crossing.currentTime*1000
     const finishEarly=motion.useMesh?glFailed:crossing.error||crossing.ended||performance.now()-motion.started>4000
     if(finishEarly||motion.elapsed>=motion.duration){endApproach(true);return}
   }else if(motion){
     // A cold GPU or a suspended tab must not skip the opening frames.
     motion.elapsed+=Math.min(dt*1000,48)
     const u=Math.min(1,motion.elapsed/motion.duration),v=u*u*(3-2*u)
     motion.blend=v
     cam=motion.start.map((a,i)=>a+(motion.end[i]-a)*v)
     if(u>=1){
       cam=motion.end.slice();motion=null
     }
   }else if(target){
     let dx=target[0]-cam[0],dy=target[1]-cam[1],d=Math.hypot(dx,dy)
     const scale=Math.min(1,dt*2.7/Math.max(.0001,d))
     move(dx*scale,dy*scale)
     if(d<.05||d-Math.hypot(target[0]-cam[0],target[1]-cam[1])<.001)target=null
   }else if(keys.size){
     let f=Number(keys.has('w'))-Number(keys.has('s')),r=Number(keys.has('d'))-Number(keys.has('a'))
     let v=dt*1.85/Math.max(1,Math.hypot(f,r))
     // Forward follows the middle of the visible crop, not the lens axis.
     const ray=v3.set(0,0,.5).unproject(camera).sub(camera.position)
     const a=walkFrom?Math.atan2(ray.x,-ray.z):cam[3]
     move((Math.sin(a)*f+Math.cos(a)*r)*v,(Math.cos(a)*f-Math.sin(a)*r)*v)
     cam[3]+=((+keys.has('e'))-(+keys.has('q')))*dt*1.64
     cam[4]=clamp(cam[4]+((+keys.has('r'))-(+keys.has('f')))*dt*1.2,-1.4,1.24)
   }
   draw()
   if(motion||target||keys.size)frame=requestAnimationFrame(tick)
 }
 function down(k){
    if(view==='console')return
    if(glFailed){go(k==='w'?'front':k==='s'?'room':'table');return}
    if(!keys.has(k)&&!motion){free();keys.add(k);if(!frame){last=performance.now()-46;tick(performance.now())}animate()}
 }
 function up(k){keys.delete(k)}
 function clear(){keys.clear();holds.clear();drag=null;target=null}
 function floorClick(x,y){
    let pt=v3.set(x/W*2-1,-y/H*2+1,.5).unproject(camera).sub(camera.position).normalize().clone()
    // Ray/plane intersection also works when the board fills the entire walking view.
    if(pt.x>0&&(view==='walk'||view==='room')){
      const distance=(2.389-cam[0])/pt.x
      if(Math.abs(cam[1]-pt.z*distance+.85)<1.12&&Math.abs(cam[2]+pt.y*distance-1.55)<.63)return onDevice('board')
    }
    let candidates=labels.map(i=>[i,project(i.pos)]).filter(([i,p])=>Math.hypot(x-p[0],y-p[1])<(i.id==='display'?66:24)&&p[2]<1)
    for(const id of ['display','touch','video']){
       const points=id==='touch'?[V(-.12,2.77,.779),V(.143,2.91,.854)]:id==='display'?[V(-1.084,5.599,1.14),V(1.084,5.599,2.358)]:[V(-.508,5.493,.915),V(.508,5.493,1.047)]
       if(id==='touch'&&cam[1]>2.77)continue
       const [p,q]=points.map(project)
       if(p[2]>0&&p[2]<1&&q[2]>0&&q[2]<1&&x>=Math.min(p[0],q[0])&&x<=Math.max(p[0],q[0])&&y>=Math.min(p[1],q[1])&&y<=Math.max(p[1],q[1]))return onDevice(id)
    }
    if(view==='console')return
    if(candidates.length)return onDevice(candidates[0][0].id)
    if(glFailed||pt.y>=-.025||focus||!root.classList.contains('walking'))return
    const ratio=cam[2]/-pt.y
    free()
    target=[cam[0]+pt.x*ratio,cam[1]-pt.z*ratio]
    animate()
 }
 const pinch=()=>{let [a,b]=[...holds.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])}
 stage.addEventListener('pointerdown',e=>{
   if(view==='console'||view==='board'||motion||e.target.closest('button')||e.button!==0)return
   stage.setPointerCapture(e.pointerId)
   holds.set(e.pointerId,[e.clientX,e.clientY]);drag={x:e.clientX,y:e.clientY,a:cam[3],b:cam[4],m:false}
   if(holds.size>1)dist=pinch()
 })
 stage.addEventListener('pointermove',e=>{
    if(!holds.has(e.pointerId)||!drag)return
    holds.set(e.pointerId,[e.clientX,e.clientY])
    if(holds.size>1){let d=pinch();zoom((d-dist)/190);dist=d;drag.m=true;return}
    if(glFailed)return
    let x=e.clientX-drag.x,y=e.clientY-drag.y
    if(Math.hypot(x,y)>(e.pointerType==='touch'?10:6)||drag.m){
       drag.m=true;free();cam[3]=drag.a-x*(W<700?.0028:.0026)/cam[5]
       cam[4]=clamp(drag.b+y*.00255/cam[5],-1.4,1.29)
       request()
    }
 })
 stage.addEventListener('pointerup',e=>{
    if(!holds.has(e.pointerId))return
    if(drag&&!drag.m&&holds.size===1&&view!=='board'){
      const hit=document.elementFromPoint(e.clientX,e.clientY)
      if(hit?.closest('#learn')){holds.delete(e.pointerId);drag=null;onDevice('board');return}
      let r=stage.getBoundingClientRect();floorClick(e.clientX-r.left,e.clientY-r.top)
    }
    holds.delete(e.pointerId);drag=null
 })
 stage.addEventListener('pointercancel',clear)
 stage.addEventListener('wheel',e=>{if(!root.classList.contains('walking')||view==='console')return;e.preventDefault();zoom(-e.deltaY*.0012)},{passive:false})
 window.addEventListener('blur',clear)
 function screensChanged(active,images){
    const changed=sims!==active
    sims=active
    // Keep a texture on the mesh for partial views where a corner crosses the near plane.
    const screen=screens.display
    if(screen){
      if(!screen.tex)screen.tex=new T.CanvasTexture(images.display)
      screen.material.map=active?screen.tex:screen.initial
      if(active)screen.tex.needsUpdate=true
    }
    if(changed&&view!=='console'||wall.hidden&&sims&&!glFailed)request()
 }
 resize()
 setTimeout(load,110)
 return {go,walk(){if(!glFailed){free();request()}},down,up,clear,zoom,request,relayout(){if(view==='console'&&live&&W&&H&&!motion)positionConsole()},get view(){return view},get photo(){return glFailed},setFocus(id){focus=id;request()},screensChanged,setLive(on){live=on;clear();if(on){resize();animate()}}}
}

