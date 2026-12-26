// Reproducible static GLB for sharing. Keep the pre-survey model intact.
import {readFileSync,writeFileSync} from 'node:fs'
import {calibration,fitGLB} from '../web/calibrate.js'
import {planFit} from '../web/drawing.js'
const base=new URL('../web/',import.meta.url)
const source=readFileSync(new URL('ClinicFit.glb',base))
const fit=calibration(planFit)
const glb=fitGLB(source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength),fit)
writeFileSync(new URL('ClinicFit-plan.glb',base),new Uint8Array(glb))
console.log('Drawing model',fit.w*2,fit.d,fit.h,fit.l,fit.r,fit.t,fit.b,fit.wc,fit.waste,fit.pivot)

// Dimension reference, drawn from the same plan and walkable wall segments.
const walls=JSON.parse(readFileSync(new URL('layout.json',base))).map(fit.block).filter(b=>b[4]==='wall')
const W=planFit.A1*10,D=planFit.A2*10,X=x=>(x+fit.w)*1000,Y=y=>D-y*1000
const [l,r,wc,waste]=[fit.l,fit.r,fit.wc,fit.waste].map(X)
const [back,wash,twin,store,front]=[fit.b,fit.wash,fit.t,fit.L(4.4),fit.s].map(Y)
const ink='#43372d',line='#8c7965',accent='#954323',green='#286258',paper='#fffdf8'
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="970" height="1510" viewBox="-960 -900 9430 14679" font-family="PingFang SC, sans-serif" text-anchor="middle" fill="'+ink+'">'
function rect(x,y,w,h,col){svg+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+col+'"/>'}
function text(x,y,txt,n=290,col=ink,rotate=0){svg+='<text transform="translate('+x+' '+y+') rotate('+rotate+')" dy=".35em" font-size="'+n+'" font-weight="550" fill="'+col+'">'+txt+'</text>'}
function dim(x,y,end,txt,vertical=false){
 const len=end-(vertical?y:x)
 svg+='<g transform="translate('+x+' '+y+') rotate('+(vertical?90:0)+')"><path d="M0 0h'+len+'M-80 80l160 -160M'+(len-80)+' 80l160 -160" stroke="'+line+'" stroke-width="23"/>'
 rect(len/2-468,-210,936,420,paper);text(len/2,0,txt,265,accent,vertical?180:0);svg+='</g>'
}
const sage='#e4eee9',sand='#f3e8d9'
rect(-960,-900,9430,14679,paper)
rect(0,0,wc,back,sand);rect(wc,0,waste-wc,wash,sage);rect(waste,0,W-waste,back,sand)
rect(0,back,l,twin-back,sage);rect(0,twin,l,store-twin,sand);rect(0,store,l,D-store,sage);rect(r,back,W-r,front-back,sage)
for(const [x,y,w,h] of walls){
 const rw=Math.max(68,w*1000),rh=Math.max(68,h*1000)
 rect(X(x)-rw/2,Y(y)-rh/2,rw,rh,ink)
}
svg+='<path d="M0 '+D+'V0H'+W+'V'+D+'" stroke="'+ink+'" stroke-width="96" fill="none"/>'
const door=fit.pivot
svg+='<path d="M'+r+' '+Y(-door[2])+'h'+(fit.door*910)+'" fill="none" stroke="'+accent+'" stroke-width="46"/>'
function room(x,y,name,size){
 text(x,y-175,name,301)
 text(x,y+229,size,249,green)
}
room(wc/2,1020,'卫生间','1702 × 2154')
room((wc+waste)/2,570,'洗手区','2400 × 1232')
room((waste+W)/2,1075,'医废间','3028 × 2154')
room(l/2,(back+twin)/2,'双床区','2800 × 3366')
room(l/2,(twin+store)/2,'储藏更衣','2800 × 2180')
room(l/2,(store+D)/2,'问诊区','2800 × 4900')
room((r+W)/2,(front+back)/2-880,'针灸四床区','3000 × 7767')
text((r+W)/2,(front+D)/2,'前厅候诊区')
text((l+r)/2,7310,'长廊');dim(l,7810,r,'1530')
dim(0,-460,W,W);dim(-520,0,D,D,true)
dim(W+538,back,front,'7767',true)
text(1370,D+362,'室内净高 '+planFit.A3*10,268,green)
text(W-1850,D+362,'↑  临街入口',300,accent)
writeFileSync(new URL('drawing.svg',base),svg+'</svg>\n')
