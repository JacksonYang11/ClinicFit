import {planFit} from './drawing.js'
import {appliedKey,solve,ids} from './dimensions.js'
import {calibration,fitGLB} from './calibrate.js'
import {applyLocalIdentity} from './local-identity.js'
import * as T from 'three'
import { OrbitControls } from './vendor/OrbitControls.js'
import { GLTFLoader } from './vendor/GLTFLoader.js'
const $=s=>document.querySelector(s)
const icons={
 cube:'M12 2 21 7V17L12 22 3 17V7Z M3 7l9 5 9-5M12 12v10',
 walk:'M14 3a1.6 1.6 0 1 0 .01 0M6 12l1-4 5-1 3 4 4 1M12 7l-2 7 4 3 1 5M10 14l-2 5-4 2',
 full:'M4 9V4H9M15 4h5v5M20 15v5h-5M9 20H4v-5',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.2c-1 .8-2 1.3-2 3M12 17h.01',
 reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
 tag:'M3 4h9l10 10-8 8L3 11ZM8 8h.01',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'M6 6l12 12M18 6 6 18'
}
for(const b of document.querySelectorAll('[data-icon]')){
 b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" aria-hidden="true"><path d="'+icons[b.dataset.icon]+'"/></svg>')
 if(b.title)b.ariaLabel=b.title
}
const dialog=$('dialog'),artViewer=$('#artViewer')
$('#help').onclick=()=>{document.exitPointerLock?.();dialog.showModal()}
$('dialog button').onclick=()=>dialog.close()
$('#full').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
if(!document.fullscreenEnabled)$('#full').hidden=true
const touch=matchMedia('(pointer:coarse)').matches
const scene=new T.Scene(),V=T.Vector3
const places=[
 // Region, reference, pin, walking start and look target in plan coordinates
 ['门头','shop',null,[0,-6.00],[0,0],1.92],
 ['前厅候诊区','entry',[2.93,1.27],[1.04,1.275],[3.8,1.275],.918],
 ['中医长廊','hall',null,[.01,2.23],[.01,8.12],1.49],
 ['问诊区','desk',[-2.46,2.74],[-1.525,1.315],[-2.42,3.74],1.073],
 ['针灸区','therapy',[2.42,5.85],[1.27,2.99],[2.75,6.01]],
 ['储藏更衣室','store',[-2.51,5.47],[-1.237,5.893],[-3.45,5.484],1.13],
 ['双床区','twin',[-2.57,8.18],[-.45,6.96],[-2.975,8.15],.208],
 ['卫生间','wc',[-2.86,11.05],[.29,10.23],[-1.35,10.24],1.31],
 ['洗手区','service',[-.08,11.36],[-.08,10.21],[-.27,11.74],1.23],
 ['医疗垃圾处理室','waste',[2.77,11.04],[1.64,10.12],[2.18,11.67],.69],
 ['前机近景','heat1',null],
 ['四床供暖','heat2',null],
 ['双床供暖','heat3',null],

]
let renderer
try {
 renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})
}catch(err){$('#status').textContent='浏览器未能启用 WebGL，请启用硬件加速后刷新。';throw err}
const canvas=renderer.domElement
$('#scene').append(canvas)
const bird=new T.OrthographicCamera(-8,8,8,-8,.05,150)
const eye=new T.PerspectiveCamera(72,1,.025,100)
eye.rotation.order='YXZ'
const orbit=new OrbitControls(bird,canvas)
orbit.maxPolarAngle=1.45;orbit.minPolarAngle=.016
orbit.maxZoom=6;orbit.minZoom=.48;orbit.enableDamping=true;orbit.dampingFactor=.14
orbit.zoomToCursor=true
let indoor=false,zone=0,dirty=true,showTags=true,drag=null
// The drawing is the default for all visitors, independent of older survey drafts.
let fit=calibration(planFit),useDrawing=true
if(new URLSearchParams(location.search).has('survey')){
 try{
  const data=JSON.parse(localStorage.getItem(appliedKey)||'{}')
  const count=ids.filter(k=>data[k]!=null).length
  if(count){
   fit=calibration(solve(data).v)
   useDrawing=false
   $('.brand small').textContent='已应用 '+count+' 项实测'
   $('.survey').textContent='量尺校准'
   $('.survey').href='measure.html'
  }
 }catch{$('.brand small').textContent='校准异常 · 使用图纸'}
}
const {point,L,R,w,d,l,r,s:front,b:back,t:twin,wc,waste,wash,seatX,seatY,curtainX,slide}=fit
async function loadModel(){
 const loader=new GLTFLoader(),url='./ClinicFit.glb'
 if(useDrawing)return loader.loadAsync('./ClinicFit-plan.glb')
 const buffer=await fetch(url).then(r=>r.arrayBuffer())
 return loader.parseAsync(fitGLB(buffer,fit),'./')
}
const [model,layout]=await Promise.all([loadModel(),fetch('./layout.json').then(r=>r.json())]).catch(e=>{$('#status').textContent='模型加载失败，请刷新重试。';throw e})
try{
 const identity=await applyLocalIdentity(model.scene)
 if(identity){
  $('.brand h1').textContent=identity.practitioner+'中医诊所'
  document.title=identity.practitioner+'中医诊所 · 本地预览'
 }
}catch(error){
 $('#status').textContent='本地身份读取失败，请重新启动预览。'
 throw error
}
const blocks=layout.map(fit.block)
scene.add(model.scene)
const parts=[]
// Small surface variations and falloff at the edges of the room.
const shaded=new Set()
function finish(mat){
 if(shaded.has(mat)||mat.transparent||mat.map)return
 shaded.add(mat)
 const wood=['walnut','teak','seat','oak'].includes(mat.name)
 const fabric=['green','sea','yellow','pale','pillow','flax','oat','quilt','pleats','screenCloth','claySilk','sage'].includes(mat.name)
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vRoom;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vRoom = (modelMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader='varying vec3 vRoom;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 q=vRoom;
   float wallDist=max(0.,min(${w.toFixed(4)}-abs(q.x),${d.toFixed(4)}+q.z));
   float h=max(q.y,0.);
   float fade=1.-.22*exp(-4.5*h)-.09*exp(-1.6*h);
   fade*=1.-.075*exp(-1.4*wallDist);
   float rng=fract(sin(dot(floor(q*560.),vec3(4.2,5.3,8.7)))*372.9);
   float surface=${wood?'0.95+.048*sin(q.y*320.+q.z*122.+sin(q.x*4.+q.z*3.)*3.)+.065*rng':fabric?'0.928+.125*rng':'0.984+.026*rng'};
   diffuseColor.rgb*=fade*surface;
  `)
 }
 mat.customProgramCacheKey=()=>wood?'wood':fabric?'cloth':'solid'
}

model.scene.traverse(o=>{
 if(!o.isMesh)return
 const name=o.name.split('_')[0]
 parts.push([o,name]);finish(o.material)
 o.receiveShadow=true
 o.castShadow=!o.material.transparent&&!['Front','Ceiling','Rails','Upper','Gallery'].includes(name)
 if(o.material.transparent)o.material.depthWrite=false
 if(o.material.name==='fascia'){
  o.material.emissiveMap=o.material.map
  o.material.emissive.setScalar(.44)
 }
 if(o.material.map)o.material.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 if(['Drapes','Entry','Consultation'].includes(name)||['pleats','screenCloth'].includes(o.material.name))o.material.side=T.DoubleSide
 if(name==='Ceiling'&&o.material.name==='paper')o.material.emissive.setHex(0xffffff)
})
const artwork=['care','code','apricot','senses','herbs','virtue','seasons'].map(id=>
 parts.find(([mesh,group])=>group==='Gallery'&&mesh.material.name===id)[0])
const titles=['门诊卫生公约','中医门诊准则','杏林春暖','望闻问切','本草拾遗','大医精诚','四时养生']
const ray=new T.Raycaster()
const waiting=parts.filter(([,group])=>group==='Waiting').map(([mesh])=>mesh)
const standUp=$('#standUp')
function pick(e){
 eye.updateMatrixWorld()
 ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),eye)
 ray.far=4
 const hit=ray.intersectObjects(parts.filter(([o])=>o.visible&&(!o.material.transparent||therapyLeaf.includes(o))).map(([o])=>o),false)[0]
 if(!hit)return
 if(therapyLeaf.includes(hit.object)){swingButton.click();return}
 const i=artwork.indexOf(hit.object)
 if(i>=0)showPrint(i)
 else if(waiting.includes(hit.object)&&places[zone]?.[1]==='entry'){
  const z=hit.point.z < -seatY(1.302) ? -seatY(1.617) : -seatY(.927)
  keys.clear()
  eye.position.set(seatX(3.48),1.19,z)
  eye.lookAt(0,1.09,z)
  standUp.hidden=false
  dirty=true
 }
}
function rise(){
 if(standUp.hidden)return
 // Step clear of the bench before restoring walking collisions.
 eye.position.set(seatX(3.1975)-.24,1.56,eye.position.z)
 standUp.hidden=true
 dirty=true
}
standUp.onclick=rise
let artIndex=0
function showPrint(i){
 artIndex=(i+artwork.length)%artwork.length
 const bitmap=artwork[artIndex].material.map.image,target=$('#print')
 target.width=bitmap.width;target.height=bitmap.height
 target.getContext('2d').drawImage(bitmap,0,0)
 target.ariaLabel=titles[artIndex]
 $('#printTitle').textContent=titles[artIndex]+'　'+(artIndex+1)+' / '+artwork.length
 keys.clear()
 if(!artViewer.open)artViewer.showModal()
}
$('#prevPrint').onclick=()=>showPrint(artIndex-1)
$('#nextPrint').onclick=()=>showPrint(artIndex+1)
$('#closePrint').onclick=()=>artViewer.close()
artViewer.onkeydown=e=>{
 if(e.key==='ArrowLeft')showPrint(artIndex-1)
 if(e.key==='ArrowRight')showPrint(artIndex+1)
}
artViewer.onclick=e=>{if(e.target===artViewer)artViewer.close()}
const leaf=parts.filter(([,name])=>name==='Door').map(([mesh])=>mesh)
const doorButton=$('#wcToggle')
let doorOpen=false,travel=0
function updateDoor(){
 const p=eye.position
 doorButton.hidden=!indoor||-p.z<back-.4||p.x>wc+1.74||(-p.z>wash&&p.x>wc+.76)
 doorButton.disabled=doorOpen&&Math.abs(p.x-wc+.04)<.225&&-p.z<wash+.24
 doorButton.textContent=doorButton.disabled?'请先离开门口':(doorOpen?'关闭':'打开')+'卫生间门'+(touch?'':' · E')
 for(const mesh of leaf)mesh.position.z=-travel*slide
}
doorButton.onclick=()=>{
 if(doorButton.hidden||doorButton.disabled)return
 doorOpen=!doorOpen
 dirty=true
}
const screenButton=$('#screenToggle')
const curtain=parts.find(([,group])=>group==='ChangingCurtain')[0]
let drawn=false,extension=0
function updateScreen(){
 const p=eye.position
 screenButton.hidden=!indoor||-p.z<L(4.4)||-p.z>twin||p.x>l+.395||(p.x>l&&Math.sin(eye.rotation.y)<-.55)
 screenButton.disabled=!drawn&&Math.abs(p.x-curtainX)<.24
 screenButton.textContent=screenButton.disabled?'请先离开门口':(drawn?'拉开':'拉上')+'更衣帘'+(touch?'':' · E')
 // Stretch the gathered pleats from 16 cm to 132 cm, keeping the jamb fixed.
 curtain.scale.z=1+extension*(L(6.32)-L(5.16))/(L(6.48)-L(6.32))
 curtain.position.z=L(6.48)*(curtain.scale.z-1)
}
screenButton.onclick=()=>{
 if(screenButton.hidden||screenButton.disabled)return
 drawn=!drawn
 dirty=true
}
// The two video passes show the same glass door swinging to either side.
const therapyLeaf=parts.filter(([,name])=>name==='TherapyDoor').map(([mesh])=>mesh)
const hinge=therapyLeaf[0].position
const leafLength=.91*fit.door
const swingButton=$('#swingToggle')
let swing=0,swingTarget=0
function touchesLeaf(dx,dy,angle){
 const u=Math.sin(angle),v=Math.cos(angle)
 const along=T.MathUtils.clamp(dx*u+dy*v,0,leafLength)
 return Math.hypot(dx-along*u,dy-along*v)<.21 ||
        Math.hypot(dx-.8*fit.door*u,dy-.8*fit.door*v)<.273
}
function inSweep(dx,dy,side){
 return (dx*side>=0&&dy>=0&&Math.hypot(dx,dy)<leafLength+.21)||
  touchesLeaf(dx,dy,0)||touchesLeaf(dx,dy,side*Math.PI/2)
}
function updateSwing(){
 const dx=eye.position.x-hinge.x,dy=-eye.position.z+hinge.z
 for(const mesh of therapyLeaf)mesh.rotation.y=-swing*Math.PI/2
 const side=swingTarget||swing||(dx<0?1:-1)
 swingButton.hidden=!indoor||dx< -1.45||dx>1.26||dy<-.78||dy>leafLength+.72||!screenButton.hidden||eye.position.x<l+.37
 const busy=swing!==swingTarget
 swingButton.disabled=busy||inSweep(dx,dy,side)
 swingButton.textContent=busy?'开合中…':swingButton.disabled?'请先避开门扇':
  (swing?'关闭针灸室门':'打开针灸室门')+(touch?'':' · E')
}
swingButton.onclick=()=>{
 if(swingButton.hidden||swingButton.disabled)return
 swingTarget=swing?0:(eye.position.x<hinge.x?1:-1)
 dirty=true
}
const ambient=new T.HemisphereLight(0xfffdf6,0xe8e3da,1.89)
const sun=new T.DirectionalLight(0xfffaf1,2.02)
sun.position.set(-5,11,1)
sun.target.position.set(0,0,-d/2)
Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.1,far:35})
sun.shadow.mapSize.set(2048,2048)
sun.shadow.normalBias=.012;sun.shadow.bias=-.0002;sun.shadow.radius=3
sun.castShadow=true
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
scene.add(ambient,sun,sun.target)
const fills=[[2.91,1.26],[-2.52,5.47],[0,5.83],[-2.3,2.7],[2.4,4.8],[-1.52,8.65],[1.47,10.65]].map(([x,y])=>{
 const l=new T.PointLight(0xffeacf,1.65,4.8,1.5)
 const [px,py]=point(x,y);l.position.set(px,fit.h-.26,-py);scene.add(l);return l
})
const pendant=new T.PointLight(0xffc279,.54,1.38,1.4)
const [lampX,lampY,lampZ]=fit.vertex('Gallery',3.51,.333,1.55)
pendant.position.set(lampX,lampZ,-lampY)
scene.add(pendant);fills.push(pendant)
const shade=document.createElement('canvas')
shade.width=768;shade.height=1024
const ctx=shade.getContext('2d')
for(const [blur,opacity] of [[48,.28],[17,.21],[5,.12]]){
 ctx.filter='blur('+blur+'px)';ctx.fillStyle='rgba(30,51,46,'+opacity+')'
 ctx.fillRect(124,135,532,790)
}
const under=new T.Mesh(new T.PlaneGeometry(12,16),new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}))
under.rotation.x=-Math.PI/2;under.scale.set(w/4,d/12,1);under.position.set(0,-.28,-d/2);scene.add(under)
const sky=new T.Color(0xf4eee2)
function resize(){
 const w=innerWidth,h=innerHeight,aspect=w/h
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.setSize(w,h)
 let vertical=Math.max(12.3*h/Math.max(230,h-230),(w<650?11.9:15.9)/aspect)
 vertical*=Math.max(fit.w/4,d/12)
 Object.assign(bird,{left:-vertical*aspect/2,right:vertical*aspect/2,top:vertical/2,bottom:-vertical/2})
 bird.updateProjectionMatrix()
 eye.aspect=aspect;eye.fov=aspect<1?Math.min(106,Math.max(88,360/Math.PI*Math.atan(.53/aspect))):72
 eye.updateProjectionMatrix()
 if(indoor&&places[zone]?.[1]==='shop'&&eye.position.z>=5.99&&eye.position.x===0)enter(zone)
 dirty=true
}
function reset(){
 if(indoor){if(zone<0)openView();else enter(zone);return}
 orbit.target.set(0,.24,-d/2)
 bird.position.copy(orbit.target).add(innerWidth<650?new V(4,27,16):new V(14,19,10))
 bird.zoom=1;bird.updateProjectionMatrix();orbit.update();dirty=true
}
function architecture(){
 for(const [o,n] of parts){
  let s=1
  if(!indoor){
   if(n==='OuterLeft')s=bird.position.x<orbit.target.x?.23:.81
   if(n==='OuterRight')s=bird.position.x>orbit.target.x?.23:.81
   if(n==='OuterBack')s=bird.position.z<orbit.target.z?.23:.81
   if(n==='Partition'||n==='TherapyDoor')s=.39
   if(n==='Door'||n==='RearGlass'||n==='RearPier')s=.29
   if(n==='Shop')s=.32
   if(n==='Drapes')s=.84
  }
  // Lower the wall-mounted appliances with the cutaway, keeping their shape.
  if(n.startsWith('Heater'))o.position.y=indoor?0:-1.16
  if(o.scale.y!==s){o.scale.y=s;renderer.shadowMap.needsUpdate=true}
  o.visible=indoor||!['Ceiling','Upper','Rails','Front','Gallery','Changing','ChangingCurtain'].includes(n)
 }
}
function mode(v){
 standUp.hidden=true
 doorOpen=false;travel=0;drawn=false;extension=0;swing=0;swingTarget=0
 indoor=v;orbit.enabled=!v;under.visible=!v
 document.body.classList.toggle('inside',v)
 $('#markers').hidden=v||!showTags
 $('#walk').ariaPressed=String(v);$('#orbit').ariaPressed=String(!v)
 if(!v)$('#hint').textContent=(touch?'滑动旋转　·　双指缩放　·　点击标记进入':'拖动旋转　·　滚轮缩放　·　点击标记进入')
 document.body.classList.toggle('outside',v&&places[zone]?.[1]==='shop')
 scene.background=v?sky:null;fills.forEach(l=>l.visible=v)
 ambient.intensity=v?2.18:1.85;sun.intensity=v?.84:1.94
 renderer.shadowMap.needsUpdate=true
 updateDoor();updateScreen();updateSwing();architecture();dirty=true
 highlight(v?zone:-1)
}
function highlight(index){
 const cards=$('#views').children
 for(const [i,b] of [...cards].entries())b.setAttribute('aria-current',String(i===index))
 cards[index]?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function enter(i){
 zone=i
 const [,id,,start,target]=places[i]
 if(id.startsWith('heat')){
  const [wall,y]=fit.heaters[Number(id.at(-1))-1],side=id==='heat3'?-1:1
  if(id==='heat1'){
   eye.position.set(wall+.58,1.56,-y-.28)
   eye.lookAt(wall+.17,2.12,-y)
  }else{
   const twinRoom=id==='heat3'
   const [x,depth]=fit.heaterViews[twinRoom?1:0]
   eye.position.set(x,1.56,-depth)
   eye.lookAt(wall+side*.18,1.50,twinRoom?-y:-(fit.heaters[0][1]+y)/2)
  }
  mode(true)
  return
 }
 let [x,y]=point(...start),[a,b]=point(...target)
 if(places[i][1]==='hall'){x=a=(l+r)/2;y=front-.32}
 if(places[i][1]==='service'||places[i][1]==='wc')y=(wash+back)/2
 if(useDrawing&&places[i][1]==='wc')x=wc+1.3
 if(useDrawing&&places[i][1]==='desk'){x=l-.68;y=L(1.61);a=l-1.30;b=L(4.4)-.42}
 if(places[i][1]==='entry'){x=r+.27;y=b=seatY(1.275)}
 if(places[i][1]==='twin'){x=l+.32;y=(L(6.54)+L(7.72))/2}
 // Fit the full entrance even in portrait view.
 const depth=places[i][1]==='shop'?Math.max(-y,.9+4.95*w/4/(eye.aspect*Math.tan(eye.fov*Math.PI/360))):-y
 eye.position.set(x,1.56,Math.min(17,depth))
 eye.lookAt(a,places[i][5]??1.04,-b)
 mode(true)
}
const pins=places.map(([label,id,pos],i)=>{
 const pin=document.createElement('button'),card=document.createElement('button')
 pin.textContent=label;pin.className='pin'
 card.innerHTML='<img src="views/'+id+'.jpg" alt=""><span>'+label+'</span>'
 card.dataset.id=id
 card.title=pin.title='进入'+label
 card.onclick=pin.onclick=()=>enter(i)
 $('#views').append(card)
 if(!pos)return null
 const [x,y]=point(...pos)
 $('#markers').append(pin)
 return [pin,new V(x,1.15,-y)]
}).filter(Boolean)
function markers(){
 const occupied=[]
 for(const [pin,p] of pins){
  const v=p.clone().project(bird)
  const x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2-21
  pin.hidden=x<42||x>innerWidth-42||y<90||y>innerHeight-93||occupied.some(([a,b])=>Math.abs(x-a)<82&&Math.abs(y-b)<42)
  if(!pin.hidden){pin.style.left=x+'px';pin.style.top=y+'px';occupied.push([x,y])}
 }
}
const keys=new Set(),stick=$('#stick')
let joyX=0,joyY=0
function blocked(x,y){
 const r=.19
 const dx=x-hinge.x,dy=y+hinge.z
 if(swing===swingTarget?touchesLeaf(dx,dy,swing*Math.PI/2):inSweep(dx,dy,swingTarget||swing))return true
 if(Math.abs(x-curtainX)<r+.046&&y>L(6.32)-r-(L(6.32)-L(5.16))*(drawn?1:extension)&&y<L(6.48)+r)return true
 // The moving panel blocks entry until there is space for the walker.
 if(Math.abs(x-wc+.04)<r+.035&&y>back-r+(doorOpen?slide*travel:0)&&y<wash+.02+r+slide*travel)return true
 return Math.abs(x)>w-r||y< -17.1||y>d-r||blocks.some(([a,b,w,h])=>{
  const dx=Math.max(0,Math.abs(x-a)-w/2),dy=Math.max(0,Math.abs(y-b)-h/2)
  return dx*dx+dy*dy<r*r
 })
}
function step(dt){
 const key=(a,b)=>Number(keys.has(a)||keys.has(b))
 const f=key('KeyW','ArrowUp')-key('KeyS','ArrowDown')-joyY
 const s=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+joyX
 if(!f&&!s)return
 rise()
 const d=dt*2.12/Math.max(1,Math.hypot(f,s)),a=eye.rotation.y,p=eye.position
 const dx=(s*Math.cos(a)-f*Math.sin(a))*d,dy=(s*Math.sin(a)+f*Math.cos(a))*d
 if(!blocked(p.x+dx,-p.z))p.x+=dx
 if(!blocked(p.x,dy-p.z))p.z-=dy
 const current=places.findIndex(place=>place[1]===area(p.x,-p.z))
 if(current!==zone){zone=current;highlight(zone);document.body.classList.toggle('outside',p.z>0)}
 dirty=true
}
function area(x,y){
 if(y<0)return 'shop'
 if(y>back){
  if(x<wc)return 'wc'
  if(x>waste)return 'waste'
  return 'service'
 }
 if(x<l+.37&&y>twin&&y<L(7.72))return 'twin'
 if(x<l+.37&&y>L(5.28)&&y<L(6.32))return 'store'
 if(x<l&&y<L(4.4))return 'desk'
 if(x<l&&y>twin)return 'twin'
 if(x<l)return 'store'
 if(x>r&&y>front)return 'therapy'
 return y<front?'entry':'hall'
}
function map(){
 const c=$('#map').getContext('2d'),p=eye.position,scale=Math.min(192/d,110/w,17)
 c.resetTransform();c.clearRect(0,0,244,336);c.translate(122,213);c.scale(scale,-scale);c.fillStyle='#f2ede4';c.fillRect(-w,-6.4,2*w,6.4)
 c.strokeStyle='#715748';c.lineWidth=.1;c.beginPath();c.moveTo(-w,0);c.lineTo(-w,d);c.lineTo(w,d);c.lineTo(w,0);c.stroke()
 for(const [x,y,w,h,type] of blocks){
  c.fillStyle=type==='wall'?'#715748':'#dacdbf'
  c.fillRect(x-w/2,y-h/2,Math.max(.1,w),Math.max(.1,h))
 }
 for(const [x,y] of fit.heaters){
  c.fillStyle='#c05121';c.fillRect(x+(x>0?.05:-.23),y-.18,.18,.36)
 }
 c.fillStyle='#974927';c.fillRect(wc-.08,back+.01+travel*slide,.115,slide)
 const end=L(6.32)-(L(6.32)-L(5.16))*extension
 c.fillRect(curtainX-.046,end,.115,L(6.48)-end)
 c.beginPath();c.moveTo(hinge.x,-hinge.z)
 c.lineTo(hinge.x+leafLength*Math.sin(swing*Math.PI/2),-hinge.z+leafLength*Math.cos(swing*Math.PI/2))
 c.strokeStyle='#974927';c.lineWidth=.13;c.stroke()
 c.translate(p.x,Math.max(-6.4,-p.z));c.rotate(eye.rotation.y)
 c.beginPath();c.moveTo(0,0);c.arc(0,0,1.75,.92,2.22);c.fillStyle='#bb612d55';c.fill()
 c.beginPath();c.arc(0,0,.28,0,Math.PI*2);c.fillStyle='#9d381e';c.fill();c.strokeStyle='white';c.stroke()
}
let startClick
canvas.onpointerup=e=>{
 if(startClick&&Math.hypot(startClick.clientX-e.clientX,startClick.clientY-e.clientY)<5&&indoor){
  pick(e)
 }
 drag=startClick=null
}
canvas.onpointerdown=e=>{if(indoor){startClick=drag=e;canvas.setPointerCapture(e.pointerId)}}
canvas.onpointermove=e=>{
 if(!indoor||drag?.pointerId!==e.pointerId)return
 eye.rotation.y-=(e.clientX-drag.clientX)*.004
 eye.rotation.x=T.MathUtils.clamp(eye.rotation.x-(e.clientY-drag.clientY)*.004,-1.35,1.35)
 drag=e;dirty=true
}
canvas.onlostpointercapture=canvas.onpointercancel=()=>drag=startClick=null
function joy(e){
 const b=stick.getBoundingClientRect(),dx=e.clientX-b.x-b.width/2,dy=e.clientY-b.y-b.height/2
 const l=Math.max(34,Math.hypot(dx,dy))
 joyX=dx/l;joyY=dy/l;stick.firstChild.style.transform='translate('+joyX*32+'px,'+joyY*32+'px)'
}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);joy(e)}
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))joy(e)}
stick.onlostpointercapture=()=>{joyX=joyY=0;stick.firstChild.style.transform=''}
window.onkeydown=e=>{
 if(dialog.open||artViewer.open)return
 if(e.code==='KeyE'&&!e.repeat)(!swingButton.hidden?swingButton:!screenButton.hidden?screenButton:doorButton).click()
 if(e.code==='Escape'&&indoor)mode(false)
 if(indoor&&/^(Arrow|Key[WASD])/.test(e.code)){keys.add(e.code);e.preventDefault()}
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>{keys.clear();drag=null;stick.onlostpointercapture()}
$('#walk').onclick=()=>enter(places.findIndex(p=>p[1]==='hall'))
$('#orbit').onclick=()=>{if(indoor)mode(false);else reset()}
$('#reset').onclick=reset
$('#tags').onclick=()=>{$('#tags').ariaPressed=String(showTags=!showTags);$('#markers').hidden=!showTags;dirty=true}
function zoom(f){bird.zoom=T.MathUtils.clamp(bird.zoom*f,orbit.minZoom,orbit.maxZoom);bird.updateProjectionMatrix();dirty=true}
$('#plus').onclick=()=>zoom(1.2)
$('#minus').onclick=()=>zoom(1/1.2)
window.onresize=resize
orbit.addEventListener('change',()=>dirty=true)
let last=0
function frame(t){
 const dt=Math.min((t-last)/1000,.05);last=t
 if(indoor)step(dt);else orbit.update()
 if(swing!==swingTarget){
  const gap=swingTarget-swing
  swing=Math.abs(gap)<=dt*1.6?swingTarget:swing+Math.sign(gap)*dt*1.6
  renderer.shadowMap.needsUpdate=true
  dirty=true
 }
 if(extension!==Number(drawn)){
  extension=T.MathUtils.clamp(extension+(drawn?1:-1)*dt*1.85,0,1)
  renderer.shadowMap.needsUpdate=true
  dirty=true
 }
 if(travel!==Number(doorOpen)){
  travel=T.MathUtils.clamp(travel+(doorOpen?1:-1)*dt*1.85,0,1)
  renderer.shadowMap.needsUpdate=true
  dirty=true
 }
 if(dirty){
  if(indoor){
   updateDoor();updateScreen();updateSwing();map()
   const here=places[zone]?.[1]
   $('#hint').textContent=!standUp.hidden?'坐姿视角 · 拖动环顾 · 移动起身':
    here==='heat2'?'四床室 · 前机先试，后机备选 · 现场复核帘距及承重':
    here?.startsWith('heat')?'美的 HFY20Y · 1200 / 2000 W · 承重挂点待现场核实':
    here==='entry'?'点击座椅试坐 · 点击画框放大 · 拖动转向':
    (touch?'摇杆移动 · 滑动转向':'W A S D 移动 · 拖动转向 · Esc 返回')+
    (here==='hall'?' · 点击画框放大':'')
  }
  else{architecture();bird.updateMatrixWorld();markers()}
  renderer.render(scene,indoor?eye:bird)
  dirty=false
 }
 requestAnimationFrame(frame)
}
function openView(){
 const i=places.findIndex(p=>p[1]===location.hash.slice(1))
 if(artViewer.open)artViewer.close()
 if(location.hash==='#therapy-door'){
  zone=places.findIndex(p=>p[1]==='hall')
  eye.position.set(l+.46,1.56,-R(5.29))
  eye.lookAt(hinge.x,1.78,-R(6.33))
  mode(true)
 }else if(location.hash==='#rear'){
  zone=-1
  eye.position.set((l+r)/2,1.56,-R(8.0))
  eye.lookAt((wc+waste)/2,1.13,-L(11.6))
  mode(true)
 }else if(i>=0)enter(i)
 else mode(false)
}
window.addEventListener('hashchange',openView)
resize();reset();openView();frame(0);$('#status').remove()
