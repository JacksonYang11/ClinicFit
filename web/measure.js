import {fields,groups,ids,solve,validateInput,draftKey,appliedKey} from './dimensions.js'
import {plan} from './plan.js'
import {fitGLB,calibration} from './calibrate.js'
const offline=document.documentElement.hasAttribute('data-offline')
const $=s=>document.querySelector(s)
let group=0,active='A1',values={},saved=true,solution=null,applied={}
const mobile=()=>matchMedia('(max-width:740px)').matches
const item=id=>fields.find(f=>f.id===id)
const count=()=>ids.filter(k=>values[k]!=null).length
const data=()=>({format:'ClinicFit/1',unit:'cm',values,notes:$('#memo').value})
function restore(record){
 if(record?.format!=='ClinicFit/1'||record.unit!=='cm'||typeof record.notes!=='string')throw Error('请选择本页导出的厘米制 JSON 记录')
 validateInput(record.values)
 values=record.values;$('#memo').value=record.notes
}
try{
 const record=localStorage.getItem(draftKey)
 if(record)restore(JSON.parse(record))
 applied=JSON.parse(localStorage.getItem(appliedKey)||'{}')
}catch{saved=false}
function save(){
 try{localStorage.setItem(draftKey,JSON.stringify(data()));saved=true}catch{saved=false}
}
groups.forEach((name,i)=>{
 const btn=document.createElement('button')
 btn.innerHTML='<b>'+String.fromCharCode(65+i)+'</b>'+name
 btn.onclick=()=>show(i)
 $('nav').append(btn)
})
function show(i,id){
 group=i
 const list=fields.filter(f=>f.group===group)
 active=id||list.find(f=>values[f.id]==null)?.id||list[0].id
 $('h2').textContent=groups[i]
 $('#next').textContent=i===groups.length-1?'返回首组 ↑':'下一组 →'
 $('.list').replaceChildren()
 for(const f of list){
  const row=document.createElement('label')
  row.className='row';row.htmlFor=f.id
  row.innerHTML='<span class="code">'+f.id+'</span><span>'+f.name+'<small></small></span><input type="text" inputmode="decimal" autocomplete="off" enterkeyhint="next" id="'+f.id+'" aria-label="'+f.id+' '+f.name+'"><span class="unit">cm</span>'
  const input=row.querySelector('input')
  input.value=values[f.id]??''
  input.onfocus=()=>select(f.id)
  input.oninput=()=>{
   const raw=input.value.trim().replace(/[，,。]/g,'.')
   if(!raw)delete values[f.id]
   else if(/^\d+(\.\d*)?$/.test(raw)){
    try{validateInput({[f.id]:Number(raw)})}
    catch(e){input.setCustomValidity(e.message);update();return}
    values[f.id]=Number(raw)
   }
   else{input.setCustomValidity('请输入厘米数');update();return}
   input.setCustomValidity('')
   save()
   update()
  }
  input.onkeydown=e=>{
   if(e.key==='Enter'){
    e.preventDefault()
    const next=fields[fields.indexOf(f)+1]
    if(next)focusField(next.id)
    else input.blur()
   }
  }
  $('.list').append(row)
 }
 $('.list').scrollTop=0
 Array.from($('nav').children).forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)))
 const nav=$('nav'),btn=nav.children[i]
 nav.scrollLeft=btn.offsetLeft-nav.offsetLeft-(nav.clientWidth-btn.clientWidth)/2
 select(active);update()
 if(!mobile())reveal($('#'+active))
 else window.scrollTo(0,0)
}
function reveal(input){
 const row=input.closest('.row'),box=$('.list')
 if(mobile()){row.scrollIntoView({block:'nearest'});return}
 const dy=row.getBoundingClientRect().top-box.getBoundingClientRect().top
 if(dy<0||dy+row.offsetHeight>box.clientHeight)box.scrollTop+=dy-box.clientHeight/2+row.offsetHeight/2
}
function focusField(id){
 if(group!==item(id).group)show(item(id).group,id)
 const input=$('#'+id)
 input.focus({preventScroll:true});input.select();reveal(input)
}
function draw(){
 $('#plan').innerHTML=plan(group,active,values)
 $('#viewname').textContent=(typeof item(active).line==='string'?'立面':'平面')+'示意 · 点编号定位'
}
function select(id){
 active=id
 document.querySelectorAll('.row').forEach(row=>row.classList.toggle('current',row.htmlFor===id))
 $('.guide').innerHTML='<b>'+id+'</b><span>'+item(id).guide+'</span>'
 draw()
}
function update(){
 const invalid=$('.row input:invalid')
 let problem=''
 solution=null
 try{
  if(invalid)throw Error(invalid.id+' 请填写有效的厘米数')
  solution=solve(values)
 }catch(e){problem=e.message}
 const n=Object.keys(values).length
 $('#total').textContent=n+' / '+fields.length+' 项'
 $('progress').value=n/fields.length
 Array.from($('nav').children).forEach((btn,i)=>btn.classList.toggle('complete',fields.filter(f=>f.group===i).every(f=>values[f.id]!=null)))
 for(const f of fields.filter(f=>f.group===group)){
  const input=$('#'+f.id),tag=input.closest('label').querySelector('small')
  const value=solution?.v[f.id]??f.base
  input.placeholder=value==null?'—':String(Math.round(value*10)/10)
  tag.textContent=f.base==null?'仅复核':values[f.id]!=null?'实测':solution?.known.has(f.id)?'推算':'参考'
 }
 const pending=ids.some(k=>applied[k]!==values[k])
 $('#apply').disabled=offline?!!invalid:!solution||!count()
 $('#glb').disabled=$('#apply').disabled
 $('#state').className=problem||!saved?'error':''
 $('#state').textContent=problem||(!saved?'本机保存失败，请导出记录':n?'已保存到本机 · '+(pending?'尚未应用':'与模型一致'):'先量 A、B 组，再逐间补充')
 $('#detail').textContent=problem?'可先继续填写，解决冲突后再应用。':solution.warnings.join(' · ')||
  (count()?count()+' 项实测将用于建模，其余按推算或参考值补齐。':'本机自动保存，换设备请导出记录。')
 if(offline&&!problem){
  $('#state').textContent=saved?'离线量尺 · 请导出备份':'请立即导出，本机保存不可用'
  $('#detail').textContent='在电脑量尺页导入记录即可校准模型。'
 }
 draw()
}
$('#next').onclick=()=>show((group+1)%groups.length)
$('#skip').onclick=()=>{
 const start=fields.indexOf(item(active))+1
 const f=[...fields.slice(start),...fields.slice(0,start)].find(f=>values[f.id]==null)
 if(f)focusField(f.id)
 else alert('所有项目都已填写')
}
$('#plan').onclick=e=>{
 const id=e.target.closest('[data-id]')?.dataset.id
 if(id)focusField(id)
}
$('#zoom').onclick=()=>{$('#large div').innerHTML=$('#plan').innerHTML;$('#large').showModal()}
$('#large div').onclick=e=>{
 const id=e.target.closest('[data-id]')?.dataset.id
 $('#large').close()
 if(id)focusField(id)
}
$('#memo').oninput=()=>{save();update()}
$('#more').onclick=()=>$('#menu').showModal()
function download(content,type,file){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type}))
 a.href=url;a.download=file;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}
$('#save').onclick=()=>{
 try{validateInput(values);if($('.row input:invalid'))throw Error('请修正当前输入')
 download(JSON.stringify(data(),null,2),'application/json','诊所量尺记录.json')}catch(e){alert(e.message)}
}
$('#load').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 e.target.value=''
 try{
  const incoming=JSON.parse(await file.text())
  if((Object.keys(values).length||$('#memo').value)&&!confirm('将替换当前填写和备注，是否继续？'))return
  restore(incoming);save();$('#menu').close();show(0)
 }catch(e){alert('导入失败。'+e.message)}
}
$('#glb').onclick=async()=>{
 const btn=$('#glb'),label=btn.textContent
 btn.disabled=true;btn.textContent='正在生成模型…'
 try{
  const response=await fetch('./ClinicFit.glb')
  if(!response.ok)throw Error('请检查原始模型文件')
  download(fitGLB(await response.arrayBuffer(),calibration(solution.v)),'model/gltf-binary','诊所校准模型.glb')
  $('#menu').close()
 }catch(e){alert('生成失败。'+e.message)}
 finally{btn.disabled=false;btn.textContent=label}
}
$('#apply').onclick=()=>{
 if(!solution||!count())return
 if(!confirm('应用 '+count()+' 项实测并查看 3D？其余尺寸按推算或参考值补齐。可随时恢复估算模型。'))return
 try{
  localStorage.setItem(appliedKey,JSON.stringify(Object.fromEntries(ids.filter(k=>values[k]!=null).map(k=>[k,values[k]]))))
  location.href='./?survey'
 }catch{alert('无法写入当前浏览器，请允许本地存储或导出 GLB。')}
}
$('#reset').onclick=()=>{
 if(!confirm('恢复图纸模型？表单和备注会保留。'))return
 localStorage.removeItem(appliedKey);location.href='./'
}
$('#clear').onclick=()=>{
 if(!confirm('清空全部量尺记录和备注？已应用的模型不变。'))return
 values={};$('#memo').value='';save();$('#menu').close();show(0)
}
function pages(){
 $('#pages').replaceChildren()
 groups.forEach((g,i)=>{
  const page=document.createElement('article')
  page.innerHTML='<h2>诊所量尺　'+String.fromCharCode(65+i)+' · '+g+'</h2><p>入口在下，面朝室内。外墙量内面，隔断与门框取中线。单位为厘米。</p>'+plan(i,'',values,true)
  for(const f of fields.filter(f=>f.group===i)){
   page.insertAdjacentHTML('beforeend','<div><b>'+f.id+' '+f.name+'</b><span>'+f.guide+'</span><span>'+(values[f.id]??'________')+' cm</span></div>')
  }
  if(i===groups.length-1){
   const note=document.createElement('p');note.textContent='复核项只供人工校对。现场备注　'+$('#memo').value;page.append(note)
  }
  $('#pages').append(page)
 })
}
window.onbeforeprint=pages
$('#print').onclick=()=>{$('#menu').close();pages();window.print()}
if(offline){
 $('.brand a').hidden=$('#glb').hidden=$('#reset').hidden=true
 $('#apply').textContent='导出量尺记录 ↓'
 $('#apply').onclick=()=>$('#save').click()
}
window.onpageshow=e=>{if(e.persisted)location.reload()}
show(0)
