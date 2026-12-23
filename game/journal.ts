import {randomUUID} from 'node:crypto'
import {str,check,type Game,type Item,type Scene,type Change} from './books.ts'
export function inventory(g:Game){
 const start=(g.book.assets||[]).map((x,i)=>({id:'start'+i,name:x.key,detail:x.value,source:'初始资产',key:'',delta:0}))
 const spent=new Set(g.scenes.flatMap(s=>s.spent||[]))
 return [...start,...g.scenes.flatMap(s=>s.items||[])].filter(x=>!spent.has(x.id))
}
export function grant(g:Game,scene:Scene,items:Item[]=[]){
 check(Array.isArray(items)&&items.length<=2)
 scene.items=items.map(x=>{
  check(Number.isInteger(x.delta)&&Math.abs(x.delta)<=10&&(!x.delta||g.book.stats.some(s=>s.key===x.key)))
  return {name:str(x.name,40),detail:str(x.detail,200),key:x.delta?x.key:'',delta:x.delta,source:'第 '+(g.scenes.length-1)+' 回合',id:randomUUID()}
 })
}
export function consume(g:Game,id:string,mode:string,values:Record<string,number>){
 const item=inventory(g).find(x=>x.id===id)
 if(!item)throw Error('请刷新存档，物品已不存在')
 const scene=g.scenes.at(-1)!
 if(mode==='direct'){
  if(!item.delta)throw Error('请通过剧情使用此物品')
  const before=values[item.key]
  const after=Math.min(100,Math.max(0,before+item.delta))
  if(after===before)throw Error('属性已到边界，未消耗物品')
  ;(scene.bonus??=[]).push({title:'使用 '+item.name,detail:item.detail,key:item.key,after,delta:after-before})
 }else if(mode==='story')scene.used=id
 else check(mode==='discard')
 ;(scene.spent??=[]).push(id)
}
export function annotate(e:Change,b:Record<string,string>){
 if(b.action==='hide'){e.deleted=true;return}
 const {category,priority,status}=b
 check(['剧情','关系','发现','战斗','抉择'].includes(category)&&['一般','重要','关键'].includes(priority)&&['未解决','已解决'].includes(status))
 Object.assign(e,{title:str(b.title,80),detail:str(b.detail,500),category,priority,status,person:b.person?str(b.person,60):'',effect:b.effect?str(b.effect,160):''})
}
export function journal(g:Game){
 const rank=(e:Change)=>({关键:3,重要:2,一般:1}[e.priority||'一般']||1)+(e.status==='已解决'?0:2)
 return g.scenes.flatMap((s,turn)=>s.events.filter(e=>!e.deleted).map(e=>({...e,turn})))
 .sort((a,b)=>rank(b)-rank(a)||b.turn-a.turn).slice(0,8)
 .map(e=>({轮:e.turn,标题:e.title,描述:e.detail.slice(0,160),类别:e.category,优先:e.priority,状态:e.status||'未解决',涉及:e.person,影响:e.effect}))
}
