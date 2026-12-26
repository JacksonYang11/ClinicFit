// Piecewise maps pin walls and jambs to the surveyed grid. Furniture uses its own local axes.
// Blender plan (x, depth, height) is stored as (x, height, -depth) in the GLB.
function axis(from,to){
 return x=>{
  let i=1
  while(i<from.length-1&&x>from[i])i++
  return to[i-1]+(x-from[i-1])*(to[i]-to[i-1])/(from[i]-from[i-1])
 }
}
export function calibration(v){
 const m=Object.fromEntries(Object.entries(v).map(([k,n])=>[k,n/100]))
 const w=m.A1/2,d=m.A2,h=m.A3,l=m.A4-w,r=l+m.A5,t=m.B1+m.B2,b=d-m.B4,s=m.B5
 const wc=m.C1-w,waste=w-m.C3,wash=b+m.C4
 const X=axis([-4,-.77,.77,4],[-w,l,r,w])
 const rear=axis([-4,-1.35,1.32,4],[-w,wc,waste,w])
 const glass=axis([-4,-1.35,-.53,.37,1.32,4],[-w,wc,wc+m.C6,wc+m.C6+m.C7,waste,w])
 const shop=axis([-4,0,1.03,2.67,4],[-w,0,w-m.D1-m.D2,w-m.D1,w])
 const left=axis([0,4.4,6.54,9.7,10.78,12],[0,m.B1,t,b,wash,d])
 const right=axis([0,2.55,9.7,10.78,12],[0,s,b,wash,d])
 const L=axis([0,1.18,2.3,4.4,5.28,6.32,6.54,7.72,9.7,10.78,12],
  [0,m.D3,m.D3+m.D4,m.B1,m.B1+m.D5,m.B1+m.D5+m.D6,t,t+m.D7,b,wash,d])
 const R=axis([0,2.55,3.67,5.63,6.65,9.7,10.78,12],[0,s,s+m.E1,s+m.E2,s+m.E2+m.E3,b,wash,d])
 const high=axis([0,1.5,2.30,2.85],[0,1.5,m.E4,h])
 // Ceiling trim and pendant lights keep their drop. Extend the fabric down to its original hem.
 const lift=h-2.85
 const drapeHeight=axis([0,.14,2.72],[0,.14,2.72+lift])
 const door=m.E3/1.02
 const seatX=x=>w-.1175+(x-3.8825)*m.G6/.685
 const seatY=y=>right(1.302)+(y-1.302)*m.G5/1.547
 const deskX=x=>-w+m.G3+(x+3.38)*m.G1/1.68
 const deskY=y=>m.B1-m.G4+(y-3.165)*m.G2/.77
 const beds=Array.from({length:6},(_,i)=>{
  const twin=i>=4,k=twin?i-4:i
  const [length,width,offset,first,gap]=[1,2,3,4,5].map(j=>m['F'+(j+(twin?5:0))])
  const cx=(twin?-1:1)*(w-offset-length/2),cy=(twin?t:s)+first+width/2+k*(width+gap)
  return [x=>cx+(x-(twin?-2.975:2.78))*length/(twin?1.94:2.04),
   y=>cy+(y-(twin?7.35+1.65*k:3.43+1.52*k))*width/(twin?.76:.79)]
 })
 // Keep tracks between the beds as their spacing changes. Retain the original end margins.
 const fourRails=axis([2.55,2.77,4.19,5.71,7.23,8.67,9.7],
  [s,s+m.F4*.22/.485,...[1,2,3].map(i=>s+m.F4+i*(m.F2+m.F5)-m.F5/2),
   b-(m.B6-m.F4-4*m.F2-3*m.F5)*1.03/1.315,b])
 const twinRails=axis([6.54,7.995,9.605,9.7],
  [t,t+m.F9+m.F7+m.F10*.265/.89,b-(m.B3-m.F9-2*m.F7-m.F10)*.095/.32,b])
 // Centre each heater between adjacent curtain tracks. Only its support
 // spans the calibrated frame. The appliance keeps its physical dimensions.
 const heaters=[
  [r,(fourRails(4.19)+fourRails(5.71))/2,4.95],
  [r,(fourRails(7.23)+fourRails(8.67))/2,7.95],
  [l,(twinRails(7.995)+twinRails(9.605))/2,8.8]
 ]
 // Stand in the first inter-bed gap, facing the mounting rail.
 const heaterViews=[
  [beds[0][0](2.78)+.26,(beds[0][1](3.43)+beds[1][1](4.95))/2],
  [beds[4][0](-2.975)-.26,(beds[4][1](7.35)+beds[5][1](9))/2]
 ]
 function point(x,y){
  if(y<0)return [x,y]
  if(y>=9.7)return [y>10.55?glass(x):rear(x),left(y)]
  return [X(x),(Math.abs(x)<1.59?(x<0?L:R):x<0?left:right)(y)]
 }
 const furniture=new Set(['Consultation','Entry','Equipment','TwinCabinet','Wash','Restroom','Waste','Cabinet','Waiting','Changing'])
 function vertex(name,x,y,z){
  if(name.startsWith('Heater')){
   const [wall,center,base]=heaters[Number(name.at(-1))-1]
   const depth=name.startsWith('HeaterRail')?(x<0?L:R)(y):center+y-base
   return [wall+x-Math.sign(x)*.77,depth,z]
  }
  const bed=name.startsWith('Bed')&&beds[Number(name.slice(3))-1]
  if(bed)return [bed[0](x),bed[1](y),z]
  if(name==='TherapyDoor')return [x,y*door,high(z)]
  if(name==='Cabinet')return [l+(x+.77),m.B1+y-4.4,z]
  if(name==='Waiting')return [seatX(x),seatY(y),z]
  if(name==='Consultation'&&((x> -3.30&&y>1.6)||y>2.3))return [deskX(x),deskY(y),z]
  let fx=X,fy=x<0?left:right
  if(name==='Drapes'||name==='Rails'&&(x>0||y>6.53))fy=x<0?twinRails:fourRails
  else if(name==='TwinCabinet')fy=twinRails
  else if(name==='Shop'){fx=shop;fy=n=>n}
  else if(name==='Front'){fx=n=>n*w/4;fy=n=>n}
  else if(name==='Ceiling'||name==='Floor'||name==='Shell'){
   fx=n=>n*w/4;fy=n=>n*d/12
  }else if(['RearGlass','Door','Wash','Restroom','Waste','RearPier'].includes(name)||y>=9.69&&['Gallery','Upper'].includes(name)){
   fx=name==='RearGlass'||name==='Gallery'&&y<11?glass:rear
  }else if(['Partition','Gallery','Upper','ChangingCurtain'].includes(name)||name==='Rails'&&Math.abs(x+.894)<.1&&y<6.53||name==='Changing'&&x>-.95&&y>5.1){
   fy=x<0?L:R
  }
  let height=high(z)
  if(name==='Ceiling'||(name==='Rails'&&z>2.7)||z>2.85)height=z+lift
  else if(name==='Drapes')height=drapeHeight(z)
  else if(furniture.has(name)&&z<2.2)height=z
  return [fx(x),fy(y),height]
 }
 function block([x,y,width,depth,type]){
  let name='Equipment'
  if(type==='wall')name=y===0?'Shop':y>9.71?'RearGlass':'Partition'
  else if(y>=9.7)name='Wash'
  else if(x===-1.88)name='Cabinet'
  else if(x===3.54)name='Waiting'
  else if(x===2.78)name='Bed'+(1+Math.round((y-3.43)/1.52))
  else if(x===-2.975||x===-3.325||x===-3.741)name=y<8?'Bed5':'Bed6'
  else if(x===-3.648)name='TwinCabinet'
  else if(x<0&&y<4.4)name='Consultation'
  const [x0,y0]=vertex(name,x-width/2,y-depth/2,0),[x1,y1]=vertex(name,x+width/2,y+depth/2,0)
  return [(x0+x1)/2,(y0+y1)/2,x1-x0,y1-y0,type]
 }
 return {vertex,block,point,w,d,h,l,r,t,b,s,wc,waste,wash,L,R,door,seatX,seatY,heaters,heaterViews,
  slide:m.C4*1.09/1.08,pivot:[r,0,-R(5.696)],curtainX:X(-.894)}
}

// Modify the original position buffers once, before Three.js builds bounds or collision geometry.
// The same calibrated binary can be downloaded without loading a WebGL context.
export function fitGLB(buffer,fit){
 const view=new DataView(buffer),n=view.getUint32(12,true)
 const json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)))
 const bin=new Uint8Array(buffer,28+n),seen=new Set()
 for(const node of json.nodes){
  const name=node.name.split('_')[0]
  if(name==='TherapyDoor')node.translation=fit.pivot
  for(const p of json.meshes[node.mesh].primitives){
   const id=p.attributes.POSITION
   if(seen.has(id))continue
   seen.add(id)
   const a=json.accessors[id],bv=json.bufferViews[a.bufferView]
   if(a.componentType!==5126||a.type!=='VEC3'||bv.byteStride&&bv.byteStride!==12)throw Error('模型顶点格式不匹配')
   const xyz=new Float32Array(buffer,bin.byteOffset+(bv.byteOffset||0)+(a.byteOffset||0),a.count*3)
   a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity]
   for(let i=0;i<xyz.length;i+=3){
    const [x,y,z]=fit.vertex(name,xyz[i],-xyz[i+2],xyz[i+1])
    xyz[i]=x;xyz[i+1]=z;xyz[i+2]=-y
    for(let k=0;k<3;k++){
     a.min[k]=Math.min(a.min[k],xyz[i+k]);a.max[k]=Math.max(a.max[k],xyz[i+k])
    }
   }
  }
 }
 const bytes=new TextEncoder().encode(JSON.stringify(json)),len=(bytes.length+3)&~3
 const out=new Uint8Array(28+len+bin.length),header=new DataView(out.buffer)
 out.set(new Uint8Array(buffer,0,20));header.setUint32(8,out.length,true);header.setUint32(12,len,true)
 out.fill(32,20,20+len);out.set(bytes,20);out.set(new Uint8Array(buffer,20+n,8),20+len);out.set(bin,28+len)
 return out.buffer
}
