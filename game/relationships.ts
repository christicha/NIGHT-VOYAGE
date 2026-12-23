export type Bond={key:string,value:number,meaning?:string}
type Person={name:string,bonds?:Bond[],favor?:number}
export function validateBonds(raw:unknown,favor=0):Bond[]{
 if(raw===undefined)raw=[{key:'好感',value:favor}]
 if(!Array.isArray(raw)||!raw.length||raw.length>6)throw Error('请为每个人物配置 1 至 6 项关系属性')
 const keys=new Set<string>()
 return raw.map(item=>{
  const key=typeof item?.key==='string'?item.key.trim():''
  if(!key||key.length>12||keys.has(key)||!Number.isInteger(item.value)||Math.abs(item.value)>100)throw Error('请检查关系属性名、重复项与初始值（-100 至 100）')
  keys.add(key)
  return {key,value:item.value,meaning:String(item.meaning||'').trim().slice(0,120)}
 })
}
export function links(a:Person){
 return validateBonds(a.bonds,a.favor).map(b=>({...b,field:a.name+(b.key==='好感'?'':'·')+b.key}))
}
export function origins(text?:string){
 const items=[...new Set((text||'旅人，学徒，调查员').split(/[，,\n]/).map(x=>x.trim()).filter(Boolean))]
 if(items.length<1||items.length>12||items.some(x=>x.length>120))throw Error('请设置 1 至 12 种身份，每项最多 120 字')
 return items
}
