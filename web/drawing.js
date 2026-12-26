// Dimension strings in mm. The photo has the street at the top. Both the model and
// this file use the view from the street looking in (WC on the visitor's left).
import {solve} from './dimensions.js'
export const drawing={
 height:3070, // Finished floor to ceiling, confirmed on site.
 width:7330,room:2800,therapy:3000,therapyDepth:7767,
 consult1:2400,consult2:2400,partition:100,store:2180,twin:3366,
 backWall:169,back:2154,wc:1702,wash:2400,waste:3028,washDepth:1232
}
const p=drawing
const half=p.partition/2
const consult=p.consult1+p.partition+p.consult2
// Right-hand dimension chain, street to rear. The first 100 mm is now open floor.
export const depthSegments=[p.consult1,p.partition,p.consult2,p.partition,p.store,p.partition,p.twin,p.backWall,p.back]
export const depth=depthSegments.reduce((sum,n)=>sum+n,0)
const corridor=p.width-p.room-p.therapy
if(p.wc+p.wash+p.waste+2*p.partition!==p.width||corridor!==1530)throw Error('图纸宽度分段不闭合')
// The runtime layout takes centre lines, in cm. The rear transverse partition
// and each return are counted exactly once. Retain the single consultation room.
const backLine=depth-p.back-p.backWall/2
export const planDimensions={
 A1:p.width/10,A2:depth/10,A3:p.height/10,A4:p.room/10,A5:corridor/10,A6:p.therapy/10,
 B1:(consult+half)/10,B2:(p.store+p.partition)/10,
 B3:(p.twin+half+p.backWall/2)/10,B4:(p.back+p.backWall/2)/10,
 B5:(backLine-p.therapyDepth)/10,B6:p.therapyDepth/10,
 C1:(p.wc+half)/10,C2:(p.wash+p.partition)/10,C3:(p.waste+half)/10,
 C4:(p.back+p.backWall/2-p.washDepth-half)/10,C5:(p.washDepth+half)/10
}
// Approximate positions read from the plan's proportions, not dimension labels.
// Keep the existing desk, sofa, bed and cabinet sizes. Space the beds so the door
// opens into the aisle, and allow the equipment cart to sit between beds.
export const planFit=solve({...planDimensions,
 D1:96,D2:178,D3:155,D4:96,D5:110,D6:96,D7:91,
 E1:93,E2:410,E3:88,
 F3:12,F4:56,F5:91,F9:48,F10:100,G3:48
}).v
