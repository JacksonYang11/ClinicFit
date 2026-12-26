import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fields,defaults,solve} from '../web/dimensions.js'
import {calibration,fitGLB} from '../web/calibrate.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b)
assert.equal(new Set(fields.map(f=>f.id)).size,51)
assert.deepEqual(solve({}).v,defaults)
assert.deepEqual(solve(defaults).v,defaults)
assert.throws(()=>solve({A1:800,A4:310,A5:140,A6:310}),/相差/)
assert.throws(()=>solve({A1:-10}))
assert.throws(()=>solve({E1:100,E2:75}),/E2/)
assert.throws(()=>solve({B6:500,F2:80,F4:45,F5:70}),/排不下/)
assert.equal(solve({A1:812.5,A4:312.5,A5:160}).v.A6,340)
assert.equal(solve({B1:440,B2:240,B3:350,B4:200}).v.A2,1230)
const blocks=JSON.parse(readFileSync(new URL('../web/layout.json',import.meta.url)))
const base=calibration(defaults)
for(const block of blocks)base.block(block).slice(0,4).forEach((n,i)=>close(n,block[i]))
const test=solve({A1:860,A2:1340,A3:310,A4:350,A5:160,B1:460,B2:240,B3:375,B5:290,
 C1:286,C2:300,C4:118,C6:100,C7:101,D7:104,E2:335,E3:112,F1:199,F2:82,F5:68,G1:175})
const fit=calibration(test.v)
close(fit.r-fit.l,1.6)
close(fit.L(7.72)-fit.t,1.04)
close(fit.R(6.65)-fit.R(5.63),1.12)
close(fit.pivot[2],-6.25-.066*1.12/1.02)
close(fit.wash-fit.b,1.18)
close(fit.block(blocks.find(b=>b[0]===-1.88))[2],.9)
close(fit.block(blocks.find(b=>b[0]===-2.54))[2],1.75)
close(fit.block(blocks.find(b=>b[0]===2.78))[2],1.99)
const bytes=readFileSync(new URL('../web/ClinicFit.glb',import.meta.url))
const glb=Buffer.from(fitGLB(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),fit))
assert.equal(glb.readUInt32LE(8),glb.length)
const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
const bounds=(name,doc=json)=>{
 const mesh=doc.nodes.find(n=>n.name===name).mesh
 return doc.accessors[doc.meshes[mesh].primitives[0].attributes.POSITION]
}
const floor=bounds('Floor_ceramic')
close(floor.max[0]-floor.min[0],8.6)
close(floor.max[2]-floor.min[2],13.4)
close(bounds('OuterLeft_wall').max[1],3.1)
for(const node of json.nodes.filter(n=>n.name.startsWith('TherapyDoor_')))assert.deepEqual(node.translation,fit.pivot)
console.log('PASS · 量尺约束、推算、碰撞、门轴和 GLB 尺寸')

// Test the published plan independently of the original survey template.
const {planFit,drawing:plan}=await import('../web/drawing.js')
const drawn=calibration(planFit)
close(drawn.r-drawn.l,1.53)
close(drawn.w*2,7.33)
close(drawn.d,12.969)
close(drawn.h,3.07)
close(drawn.L(4.4)-plan.partition/2000,4.9)
close(drawn.b-drawn.s,7.767)
close(drawn.wc+drawn.w-.05,1.702)
close(drawn.waste-drawn.wc-.1,2.4)
close(drawn.w-drawn.waste-.05,3.028)
close(drawn.d-drawn.wash-.05,1.232)
const exported=readFileSync(new URL('../web/ClinicFit-plan.glb',import.meta.url))
assert.deepEqual(exported,Buffer.from(fitGLB(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),drawn)))
const published=JSON.parse(exported.toString('utf8',20,20+exported.readUInt32LE(12)))
const extent=name=>bounds(name,published)
const slab=extent('Floor_ceramic')
close(slab.max[2]-slab.min[2],12.969)
close(extent('Ceiling_parchment').min[1]-slab.max[1],3.07)
for(const name of ['OuterLeft_wall','OuterBack_wall','OuterRight_wall','Partition_trim'])close(extent(name).max[1],3.07)
close(extent('Ceiling_glow').min[1],2.60)
close(extent('Drapes_yellow').max[1],2.94)
close(extent('TherapyDoor_doorFrost').max[1],2.287)
const original=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
for(const name of ['Rails_steel','Ceiling_glow','Ceiling_teak']){
 for(const edge of ['min','max'])close(extent(name)[edge][1]-bounds(name,original)[edge][1],.22)
}
const planBlocks=blocks.map(drawn.block)
const acrossLeft=planBlocks.filter(([x,y,w,h,type])=>x<drawn.l&&y<drawn.L(4.4)-.01&&y>0&&type==='wall'&&w>h)
assert.equal(acrossLeft.length,0)
console.log('PASS · 图纸版的总尺寸、单间问诊、后场分隔和导出模型')

// Use exported geometry, including the dial, wire stand and mounting screws.
for(const [i,[wall,centre]] of drawn.heaters.entries()){
 const name='Heater'+(i+1)
 const meshes=published.nodes.filter(n=>n.name.startsWith(name+'_')).map(n=>extent(n.name))
 const min=[0,1,2].map(k=>Math.min(...meshes.map(m=>m.min[k])))
 const max=[0,1,2].map(k=>Math.max(...meshes.map(m=>m.max[k])))
 close(max[1]-min[1],.253)
 assert.ok(Math.abs(max[2]-min[2]-.342)<.0001)
 assert.ok(max[0]-min[0]<.14)
 assert.ok(min[1]>2 && drawn.h-max[1]>.60)
 assert.ok(wall>0?min[0]>wall:max[0]<wall)
 const rail=extent('HeaterRail'+(i+1)+'_rail')
 assert.ok(rail.min[2]<min[2]&&rail.max[2]>max[2])
 const [before,after]=[[4.19,5.71],[7.23,8.67],[7.995,9.605]][i]
 const curtain=y=>drawn.vertex('Drapes',wall,y,1)[1]
 close((curtain(before)+curtain(after))/2,centre)
 // Allow for the folds on either side of each track. Actual curtain swing
 // and mounting strength must be checked independently on site.
 const clearance=Math.min(-max[2]-curtain(before+.049),curtain(after-.049)+min[2])
 assert.ok(clearance>.50)
 const pivot=-drawn.pivot[2]
 if(i<2)assert.ok(-min[2]<pivot-.1||-max[2]>pivot+drawn.door*1.02)
 else assert.ok(-max[2]>drawn.L(7.72)+.5)
 console.log(name,'帘布静态侧距约',Math.round(clearance*100),'cm')
}
