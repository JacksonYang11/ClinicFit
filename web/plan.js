import {fields} from './dimensions.js'
const red='#993d20',green='#206959',ink='#564c40',paper='#fffcf4'
const path=(points,color=ink,width=7,extra='')=>'<polyline points="'+points.map(([x,y])=>x+','+(-y)).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" '+extra+'/>'
const rect=(x,y,w,h,fill,stroke='none',radius=0)=>'<rect x="'+x+'" y="'+(-y-h)+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'" rx="'+radius+'" stroke-width="2"/>'
const label=(x,y,txt,size=29,color=ink)=>'<text x="'+x+'" y="'+(-y)+'" text-anchor="middle" dy=".35em" fill="'+color+'" font-size="'+size+'" font-weight="550">'+txt+'</text>'
function floor(group){
 let s=rect(0,0,800,1200,paper)
 for(const [x,y,w,h] of [[0,0,323,440],[0,654,323,316],[477,255,323,715],[265,1078,267,122]])s+=rect(x,y,w,h,'#e5eee6')
 for(const [x,y,w,h] of [[0,440,323,214],[0,970,265,230],[532,970,268,230]])s+=rect(x,y,w,h,'#eee6d7')
 for(const [x,y,w,h] of [[62,239.5,168,77],[719.75,52.85,68.5,154.7],[167,394,90,42],[762.6,970,37.4,61],[333,1136,79,62],[23,1102,49,72]])s+=rect(x,y,w,h,'#d6cab4','#b9a687',7)
 for(const y of [303.5,455.5,607.5,759.5,697,862]){
  const left=y===697||y===862,x=left?5.5:576
  s+=rect(x,y,left?194:204,left?76:79,'#f8f7eb','#98ac9e',10)+rect(x+(left?9:161),y+11,33,55,'#dce6db','#a5b6aa',7)
 }
 for(const seg of [[[503,0],[0,0],[0,1200],[800,1200],[800,0],[667,0]],[[0,440],[323,440]],[[0,654],[323,654]],[[323,0],[323,118]],[[323,230],[323,528]],[[323,632],[323,654]],[[323,772],[323,970],[0,970]],[[477,255],[800,255]],[[477,367],[477,563]],[[477,665],[477,970],[800,970]],[[265,1200],[265,1078],[347,1078]],[[437,1078],[532,1078],[532,1200]]])s+=path(seg,ink,seg.length>3?12:6)
 for(const [x,a,b] of [[323,118,230],[323,528,632],[323,654,772],[477,255,367],[477,563,665],[265,970,1078],[532,970,1078]])s+=path([[x,a],[x,b]],'#b68b5c',4,'stroke-dasharray="10 8"')
 s+=path([[477,563],[566,563]],'#9f805c',4)+'<path d="M477 -652 A89 89 0 0 1 566 -563" stroke="#a69279" stroke-dasharray="6 5" stroke-width="2" fill="none"/>'
 for(const [x,y,n] of [[135,110,'问诊区'],[150,550,'储藏更衣'],[158,811,'双床区'],[633,157,'候诊区'],[638,910,'针灸四床区'],[143,1052,'卫生间'],[399,1110,'洗手区'],[658,1113,'医废间'],[399,750,'长廊']]){
  if(group===6&&y<250||group===5&&y===811||group===4&&y===750||group===7&&y===910)continue
  s+=label(x,y,n,group===2?24:28,'#625d4d')
 }
 if(group!==3)s+=label(585,group===0?-101:-43,'↑  入口',30,green)
 return s
}
function badge(f,x,y,color,filled,size){
 const w=size*(f.id.length===3?2.55:2.05)
 return '<g data-id="'+f.id+'"><title>'+f.name+'</title>'+rect(x-w/2-10,y-size,w+20,size*2,'transparent')+rect(x-w/2,y-size*.72,w,size*1.44,filled?color:paper,color,size*.35)+label(x,y,f.id,size,filled?'white':color)+'</g>'
}
function dimension(f,selected,done,size,coords=f.line){
 const color=selected?red:done?green:'#776954'
 let [x,y,a,b,offset]=coords
 const start=[x,y],end=[a,b]
 let s=''
 if(offset!=null){
  if(a===x)x=a=offset
  else y=b=offset
  s+=path([start,[x,y]],color,2,'stroke-dasharray="7 5"')+path([end,[a,b]],color,2,'stroke-dasharray="7 5"')
 }
 s+=path([[x,y],[a,b]],color,selected?6:3)
 for(const [u,v] of [[x,y],[a,b]]){
  s+=path([[u-10,v-10],[u+10,v+10]],color,4)
 }
 if(selected)for(const [u,v] of [start,end])s+='<circle cx="'+u+'" cy="'+(-v)+'" r="10" stroke="white" stroke-width="3" fill="'+red+'"/>'
 let tx=(x+a)/2,ty=(y+b)/2
 if(f.id==='F1')tx-=42
 if(f.id==='F6')tx-=10
 if(f.id==='C6')tx-=8
 if(f.id==='C7')tx+=8
 if(f.id==='H1'){tx=200;ty=300}
 if(f.id==='H2'){tx=600;ty=300}
 if(Math.hypot(x-a,y-b)<size*2){
  const dx=x===a?(x>800?48:-50):0,dy=x===a?0:-48
  s+=path([[tx,ty],[tx+dx,ty+dy]],color,2)
  tx+=dx;ty+=dy
 }
 return s+badge(f,tx,ty,color,selected||done,size)
}
export function plan(group,active,values,print=false){
 const list=fields.filter(f=>f.group===group)
 const elevation=list.find(f=>typeof f.line==='string')
 let box=['-131 -1276 1062 1406','-131 -1276 1062 1406','-135 -1340 1030 530','-75 -845 970 960','-62 -1040 924 1070','-95 -1016 1015 846','-105 -513 1060 651','-131 -1276 1062 1406'][group]
 const small=!print&&matchMedia('(max-width:740px)').matches
 const font=small&&[0,1,7].includes(group)?49:34
 let s=floor(group)
 if(elevation&&elevation.id===active&&!print){
  box='-90 -490 990 621'
  s=rect(0,0,800,285,'#eee8da',ink)+rect(330,0,140,230,'#fffcf4',ink)+rect(8,5,304,272,'#dee8df')+rect(488,5,304,272,'#dee8df')
  for(const x of [0,158,318,482,642,800])s+=path([[x,0],[x,285]])
  s+=path([[-20,0],[820,0]])+path([[-20,285],[820,285]])+label(400,345,'吊顶底面')+label(400,-50,'完成地面')
  s+=dimension(elevation,true,false,32,active==='A3'?[0,0,0,285,95]:[330,0,330,230,400])
 }else{
  for(const f of [...list.filter(f=>f.id!==active),...list.filter(f=>f.id===active)]){
   if(typeof f.line==='string'){
    s+=badge(f,675,group===0?525:740,values[f.id]!=null?green:ink,values[f.id]!=null,font)+label(682,group===0?467:680,group===0?'地面至吊顶':'地面至门楣',25)
   }else s+=dimension(f,active===f.id,values[f.id]!=null,group===2||group===5||group===6?28:font)
  }
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'" role="img" aria-label="量尺示意，临街入口在下方">'+s+'</svg>'
}
