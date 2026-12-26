// All field values and plan endpoints are in centimetres. Depth increases from the storefront.
export const draftKey='clinicfit.survey.v1', appliedKey='clinicfit.model.v1'
export const groups=['整体与走廊','房间进深','后场与洗手区','入口与左侧门','针灸室与门高','治疗床','问诊与候诊','现场复核']
export const fields=[]
function add(id,name,base,guide,line){
 fields.push({id,name,base,guide,line,group:id.charCodeAt(0)-65})
}
add('A1','室内总宽',800,'左外墙内面到右外墙内面，可分段相加。',[0,0,800,0,-60])
add('A2','室内总进深',1200,'沿侧墙，从临街玻璃内面量到最后方墙内面，可分段相加。',[0,0,0,1200,-65])
add('A3','室内净高',285,'地面装修完成面到吊顶底面，避开灯具。','height')
add('A4','左侧房间宽',323,'左墙内面到走廊左侧玻璃中线。',[0,440,323,440,383])
add('A5','走廊宽',154,'两侧玻璃中线之间的垂直距离，避开把手。',[323,440,477,440,383])
add('A6','右侧房间宽',323,'走廊右侧玻璃中线到右墙内面。',[477,440,800,440,383])
add('B1','问诊区进深',440,'从临街玻璃内面到储藏室前隔墙。',[0,0,0,440,-55])
add('B2','储藏更衣室进深',214,'从问诊区后隔墙到双床区前隔墙。',[0,440,0,654,-55])
add('B3','双床区进深',316,'从储藏室后隔墙到卫生间前隔墙。',[0,654,0,970,-55])
add('B4','后场总进深',230,'从双床区后隔墙到诊所最后方墙内面。',[0,970,0,1200,-55])
add('B5','前厅进深',255,'从临街玻璃内面到四床区前隔墙。',[800,0,800,255,855])
add('B6','四床区进深',715,'从前厅后隔墙到医废间前隔墙。',[800,255,800,970,855])
add('C1','卫生间宽',265,'左墙内面到卫生间右侧移门轨道中线。',[0,1200,265,1200,1260])
add('C2','洗手区宽',267,'洗手区两侧玻璃中线之间。',[265,1200,532,1200,1260])
add('C3','医疗垃圾处理室宽',268,'洗手区右侧玻璃中线到右墙内面。',[532,1200,800,1200,1260])
add('C4','后场横通道宽',108,'从双床区后隔墙延长线到洗手区正面玻璃。两侧入口沿用这个宽度。',[265,970,265,1078,-56])
add('C5','洗手区进深',122,'从洗手区正面玻璃到后墙内面。',[265,1078,265,1200,-56])
add('C6','洗手区门左留边',82,'洗手区左隔断到门洞左框中线。',[265,1078,347,1078,922])
add('C7','洗手区门宽',90,'洗手区入口左右门框中线之间。',[347,1078,437,1078,922])
add('D1','大门右留边',133,'大门右框中线到右墙内面。',[667,0,800,0,-55])
add('D2','大门宽',164,'临街大门两边门框中线之间。',[503,0,667,0,-55])
add('D3','问诊门前留边',118,'临街玻璃内面到问诊门靠前厅一侧门框。',[323,0,323,118,245])
add('D4','问诊门宽',112,'沿走廊，从问诊门前框中线到后框中线。',[323,118,323,230,245])
add('D5','更衣室门前留边',88,'从问诊区后隔墙量到更衣室门前框。',[323,440,323,528,245])
add('D6','更衣室门宽',104,'更衣室门两框中线之间，拉开门帘量。',[323,528,323,632,245])
add('D7','双床区门宽',118,'从储藏室后隔墙量到双床区门后框。',[323,654,323,772,245])
add('E1','四床区前门宽',112,'从四床区前隔墙量到第一个入口的后框。',[477,255,477,367,553])
add('E2','中门距前隔墙',308,'从四床区前隔墙沿走廊量到中门前框，包含前门宽。',[477,255,477,563,401])
add('E3','四床区中门宽',102,'中间玻璃推门两框中线之间，包含转轴。',[477,563,477,665,553])
add('E4','走廊门洞高',230,'地面到针灸室中门上框底边。走廊各门洞按相同高度处理。','door')
for(const [n,room,x,y,w,d,start,wall,next] of [[0,'四床',576,303.5,204,79,255,800,455.5],[5,'双床',5.5,697,194,76,654,0,862]]){
 const a=x+w,b=y+d,side=n?241:533
 add('F'+(n+1),room+' · 床长',w,'同区取一张代表床，从床头到床尾量外沿。',[x,y,a,y,b+35])
 add('F'+(n+2),room+' · 床宽',d,'床垫前沿到后沿，垂直于床长。',[x,y,x,b,side])
 add('F'+(n+3),room+' · 床头离墙',Math.abs(wall-(n?x:a)),'从床头到外墙内面，紧贴可填 0。',[wall,y,n?x:a,y,y-30])
 add('F'+(n+4),room+' · 首床留空',y-start,'前隔墙到第一张床近侧外沿。',[x,start,x,y,n?305:718])
 add('F'+(n+5),room+' · 床间距',next-b,'第一、二床相邻外沿净距。同区按此间距排布。',[x,b,x,next,n?305:718])
}
add('G1','问诊桌长',168,'桌面平行于后墙的一边。',[62,239.5,230,239.5,178])
add('G2','问诊桌深',77,'桌面朝向前厅一侧到医生一侧。',[62,239.5,62,316.5,5])
add('G3','问诊桌左留空',62,'左墙内面到桌面左边。',[0,239.5,62,239.5,105])
add('G4','问诊桌后留空',123.5,'桌面靠医生一侧到储藏室前隔墙，含柜子深度。',[230,316.5,230,440,274])
add('G5','候诊座椅总长',154.7,'沿右墙量，两端扶手外沿之间。',[788,52.85,788,207.55,850])
add('G6','候诊座椅总深',68.5,'靠背外沿到坐垫前沿，含框架。',[719.75,52.85,788.25,52.85,-43])
add('H1','左前至右后对角线',null,'若视线畅通，量两角内侧。用于检查方正度，无法直量可跳过。',[0,0,800,1200])
add('H2','右前至左后对角线',null,'与另一条对角线比较，明显不同时在备注写明。',[800,0,0,1200])
add('H3','玻璃隔墙厚度',null,'量一处典型门框的总厚度，便于复核中线。',[320,474,326,474,390])
add('H4','后场右侧柱宽',null,'医废间右前角柱沿后隔墙方向的宽度。',[762.6,970,800,970,883])
add('H5','后场右侧柱深',null,'柱子从四床区后隔墙向后突出的长度。',[762.6,970,762.6,1031,686])
export const defaults=Object.fromEntries(fields.filter(f=>f.base!=null).map(f=>[f.id,f.base]))
export const ids=Object.keys(defaults)
export function validateInput(v){
 if(!v||typeof v!=='object'||Array.isArray(v))throw Error('尺寸数据格式错误')
 for(const [id,n] of Object.entries(v)){
  if(!fields.some(f=>f.id===id)||!Number.isFinite(n)||n>5000||n<0||(!n&&!['F3','F8','F4','F9','F5','F10','G3','D5','D3','C6'].includes(id)))throw Error(id+' 请填写合理的厘米数')
 }
}
export function solve(values){
 validateInput(values)
 const v={...defaults,...values}, known=new Set(Object.keys(values)), warnings=[]
 const has=k=>known.has(k), sum=ks=>ks.reduce((s,k)=>s+v[k],0)
 function infer(k,n){if(!has(k)){v[k]=n;known.add(k)}}
 function split(total,...ks){
  const free=ks.filter(k=>!has(k)), left=total-sum(ks.filter(has))
  if(!free.length){
   if(Math.abs(left)>2.001)throw Error(ks.join(' + ')+' 与总长相差 '+Math.abs(left).toFixed(1)+' cm，请复量或留空其中一项')
   v[ks.at(-1)]+=left
   if(Math.abs(left)>.001)warnings.push(ks.at(-1)+' 已吸收 '+Math.abs(left).toFixed(1)+' cm 的合计误差')
  }else{
   const weight=sum(free)
   for(const k of free)v[k]=left*v[k]/weight
   if(free.length===1)known.add(free[0])
  }
 }
 const across=['A4','A5','A6'],rear=['C1','C2','C3'],l=['B1','B2','B3'],r=['B5','B6']
 for(const ks of [across,rear])if(ks.every(has))infer('A1',sum(ks))
 if(has('C4')&&has('C5'))infer('B4',v.C4+v.C5)
 for(const ks of [l,r])if(ks.every(has)){
  if(has('A2'))infer('B4',v.A2-sum(ks))
  else infer('A2',sum(ks)+v.B4)
 }
 split(v.A1,...across);split(v.A1,...rear)
 split(v.A2-v.B4,...l);split(v.A2-v.B4,...r);split(v.B4,'C4','C5')
 const check=(ok,msg)=>{if(!ok)throw Error(msg)}
 check(v.A3>=205&&v.A3<700,'A3 净高请按厘米填写')
 if(!has('E4'))v.E4=Math.min(v.E4,v.A3-15)
 check(v.E4>175&&v.A3>v.E4+5,'E4 门高应低于 A3 净高，检查单位')
 check(v.A4>150&&v.A5>60&&v.A6>150,'核对 A1、A4 至 A6，走廊或房间过窄')
 check(v.B1>150&&v.B2>80&&v.B3>120&&v.B5>90&&v.B6>280,'核对 A2 与 B 组进深，分配后的房间过小')
 check(v.C1>80&&v.C2>80&&v.C3>80&&v.C4>55&&v.C5>50,'核对后场宽度和进深，检查 A1、B4 和 C 组')
 function fit(total,ks,space,label){
  const free=ks.filter(k=>!has(k))
  if(sum(ks)>total-space&&free.length){
   const factor=1-(sum(ks)-total+space)/sum(free)
   if(factor>0)for(const k of free)v[k]*=factor
  }
  check(sum(ks)<=total-space+.001,label+' 超出房间范围，请核对 '+ks.join('、'))
 }
 fit(v.C2,['C6','C7'],5,'洗手区门')
 fit(v.A1/2,['D1','D2'],20,'入口大门')
 fit(v.B1,['D3','D4'],5,'问诊门')
 fit(v.B2,['D5','D6'],5,'更衣室门')
 fit(v.B3,['D7'],5,'双床区门')
 fit(v.B6,['E2','E3'],5,'四床区中门')
 check(v.E2>=v.E1+8,'E2 从四床区前隔墙量起，应大于前门宽 E1')
 for(const k of ['C7','D2','D4','D6','D7','E1','E3'])check(v[k]>=50,k+' 门宽不足 50 cm，请核对')
 for(const [n,count,width,depth] of [[0,4,v.A6,v.B6],[5,2,v.A4,v.B3]]){
  const [a,b,c,d,e]=[1,2,3,4,5].map(i=>'F'+(i+n))
  fit(width,[a,c],5,n?'双床区床长':'四床区床长')
  const span=()=>v[d]+count*v[b]+(count-1)*v[e]
  if(span()>depth){
   const slack=(!has(d)?v[d]:0)+(!has(e)?(count-1)*v[e]:0)
   const factor=Math.max(0,1-(span()-depth)/slack)
   if(!has(d))v[d]*=factor
   if(!has(e))v[e]*=factor
  }
  check(span()<=depth+.01,(n?'双床区':'四床区')+' 排不下，请核对床宽、留空与间距')
  if(width-v[a]-v[c]<55)warnings.push((n?'双床区':'四床区')+' 床尾通道较窄')
 }
 fit(v.A4,['G1','G3'],5,'问诊桌')
 fit(v.B1,['G2','G4'],10,'问诊桌')
 fit(v.B5,['G5'],8,'候诊座椅')
 check(v.G6+15<v.A6,'G6 候诊座椅过深')
 if(v.C4>v.C5)warnings.push('卫生间移门收纳长度不足，需复核轨道')
 if(has('H1')&&has('H2')&&Math.abs(v.H1-v.H2)>3)warnings.push('对角线相差超过 3 cm，当前仍按矩形预览')
 return {v,known,warnings}
}
