import * as T from 'three'

// Only the loopback preview server injects this flag. Static deployments never read local data.
export async function applyLocalIdentity(scene){
 if(!globalThis.__CLINICFIT_LOCAL_PREVIEW__||
    !['127.0.0.1','localhost','[::1]'].includes(location.hostname)||
    new URLSearchParams(location.search).has('public'))return null
 const response=await fetch('./__local__/identity.json',{cache:'no-store'})
 if(!response.ok)throw Error('本地身份贴图不可用，请重新启动本地预览')
 const identity=await response.json(),names=['fascia','care','code','apricot','senses','herbs','virtue','seasons']
 const maps=new Map(await Promise.all(names.map(async name=>{
  // The URL is fixed here; the manifest cannot redirect texture requests off the local server.
  const map=await new T.TextureLoader().loadAsync('./__local__/'+name+'.jpg')
  map.flipY=false
  map.colorSpace=T.SRGBColorSpace
  return [name,map]
 })))
 scene.traverse(o=>{
  if(!o.isMesh)return
  for(const material of Array.isArray(o.material)?o.material:[o.material]){
   const map=maps.get(material.name)
   if(map){material.map=map;material.needsUpdate=true}
  }
 })
 return identity
}
