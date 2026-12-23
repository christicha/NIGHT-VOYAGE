import {links,validateBonds,origins,type Bond} from './relationships.ts'
import {randomUUID} from 'node:crypto'
export type Actor={pinned?:boolean,bonds?:Bond[],favor?:number,relation?:string,id:string,name:string,bio:string,inner?:string,hello:string}
type Option={key:string,value:string}
export function optionPairs(input:unknown):Option[]{
 const rows=typeof input==='string'?input.split(/[，,\n]/).map(x=>x.trim()).filter(Boolean).map(key=>({key,value:''})):input??[]
 if(!Array.isArray(rows)||rows.length>24)throw Error('请将每组备选控制在 24 项以内')
 const keys=new Set<string>()
 return rows.map(x=>{
  const key=str(x?.key,120)
  if(keys.has(key))throw Error('请勿重复填写选项名称')
  keys.add(key)
  return {key,value:optional(x.value,300)}
 })
}
export function assetPairs(raw:unknown):Option[]{
 if(typeof raw==='string'){
  return raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(line=>{
   const pos=line.search(/[：:]/)
   return pos>0?{key:line.slice(0,pos).trim(),value:line.slice(pos+1).trim()}:{key:line,value:''}
  })
 }
 return optionPairs(raw)
}
export type Script={castBonds?:Record<string,Bond[]>,locals?:Actor[],assets?:Option[],origins?:string,modes?:Option[]|string,intro?:string,id:string,title:string,world:string,opening:string,cast:string[],stats:Stat[],traits:Option[]|string,art:number}
export type Change={deleted?:boolean,category?:string,priority?:string,person?:string,effect?:string,status?:string,title:string,detail:string,key:string,delta:number,after:number}
export type Item={id:string,name:string,detail:string,key:string,delta:number,source:string}
export type Scene={items?:Item[],spent?:string[],used?:string,bonus?:Change[],place:string,parts:{who:string,text:string}[],events:Change[]}
export type Game={book:Script & {goal:string},player:{traitDetail?:string,modeDetail?:string,mode?:string,name:string,age:number,gender:string,background:string,trait:string},actors:Actor[],scenes:Scene[]}
export function library():Script[]{
 return [
 {id:'bell',origins:'山门弟子，游方医者，守灯人后裔',title:'归山听雪',world:'仙门每年初雪都会抹去一个人的名字。掌灯人守在山门，失踪者的旧物却在夜里低语。',opening:'子夜 · 听雪关\n雪从檐角簌簌落下，长阶上只留着一行向山外走的足迹。你循着铃音登上最后一级石阶，怀中玉佩却忽然发烫。\n守门人抬起灯笼。灯下，一块木牌上竟然刻着你的名字。',stats:normalizeStats('灵力=45，洞察=30，体力=80'),traits:'听风辨物，剑心通明，过目不忘',cast:['moon','city'],art:0},
 {id:'track',origins:'电台主持，唱片修复师，调查记者',title:'第十三轨',world:'城市每天午夜重置一次。只有旧唱片店的一台留声机保留了昨天的声音。',opening:'夜雨 · 留声巷\n你推开唱片店的门，街上的雨声戛然而止。柜台上放着一个被雨浸湿的纸袋，收件栏的笔迹与你一模一样。',stats:normalizeStats('专注=65，直觉=42，精力=70'),traits:'绝对音感，速记，旧物修复',cast:['city','sea'],art:1},
 {id:'light',origins:'见习领航员，船医，轮机长',title:'无人星海',world:'一艘远航船在没有坐标的海域漂流。每隔七分钟，船上都会收到一段来自未来的讯息。',opening:'航行日 17 · 观测舱\n蓝色的光带从舷窗外缓缓掠过。雷达屏幕上多出了一个亮点，它正按照与你们完全相同的航线前进，快了整整一天。',stats:normalizeStats('导航=40，专注=60，体力=85'),traits:'星图记忆，机械亲和，危险预感',cast:['sea','moon'],art:2}
 ]
}
export function check(ok:unknown):asserts ok{if(!ok)throw Error('请检查剧本、演员及属性格式')}
export function str(x:unknown,n:number){check(typeof x==='string'&&x.trim()&&x.length<=n);return x.trim()}
type Stat={key:string,value:number}
export function normalizeStats(raw:unknown):Stat[]{
 if(typeof raw==='string')return legacy(raw).map(([key,value])=>({key,value}))
 if(!Array.isArray(raw)||!raw.length||raw.length>8)throw Error('请设置 1 至 8 个属性')
 const names=new Set<string>()
 return raw.map(x=>{
  const key=str(x?.key,12)
  if(names.has(key)||/[=，,\n]/.test(key))throw Error('请检查属性名称，不能重复或包含逗号、等号')
  if(!Number.isInteger(x.value)||x.value<0||x.value>100)throw Error('请填写 0 到 100 的整数初始值')
  names.add(key)
  return {key,value:x.value}
 })
}
export function initialStats(raw:Stat[]):[string,number][]{
 return normalizeStats(raw).map(({key,value})=>[key,value])
}
function legacy(stats:string):[string,number][]{
 const items=stats.split(/[，,\n]/).map(s=>s.trim()).filter(Boolean)
 check(items.length>=1&&items.length<=8)
 const seen=new Set()
 return items.map(item=>{
  const match=/^([^=]{1,12})\s*=\s*(\d{1,3})$/.exec(item)
  check(match&&match[1].trim()&&!seen.has(match[1].trim())&&Number(match[2])<=100)
  seen.add(match[1].trim())
  return [match[1].trim(),Number(match[2])]
 })
}
export function cast(book:Script,roles:Actor[]){
 check(Array.isArray(book.cast)&&book.cast.length<=5)
 const actors=[...(book.locals||[]),...book.cast.map(id=>roles.find(r=>r.id===id)!)]
 if(!actors.length)throw Error('请添加剧本人物，或从角色库选择一位演员')
 if(actors.length>10)throw Error('请将总人数控制在 10 人以内')
 check(actors.every(Boolean)&&new Set(actors.map(a=>a.name)).size===actors.length)
 return actors.map(a=>({...a,bonds:validateBonds(book.cast.includes(a.id)?book.castBonds?.[a.id]:a.bonds,a.favor)}))
}
function optional(x:unknown,max:number){return x?str(x,max):''}
export function people(rows:Actor[]=[]){
 check(Array.isArray(rows)&&rows.length<=5)
 return rows.map(p=>{
  const favor=Number(p.favor??0)
  check(Number.isInteger(favor)&&favor>=-100&&favor<=100)
  return {id:randomUUID(),name:str(p.name,24),bio:str(p.bio,600),relation:optional(p.relation,80),inner:optional(p.inner,600),bonds:validateBonds(p.bonds,favor),hello:optional(p.hello,300)||'你来了。我们还有些事得谈谈。'}
 })
}
export function writeBook(b:Script,roles:Actor[],old?:Script){
 check(Array.isArray(b.cast))
 const castBonds=Object.fromEntries(b.cast.map(id=>[id,validateBonds(b.castBonds?.[id])]))
 const book={castBonds,locals:people(b.locals),intro:optional(b.intro,600),modes:optionPairs(b.modes),origins:origins(optional(b.origins,1500)).join('，'),assets:assetPairs(b.assets),id:old?.id||randomUUID(),title:str(b.title,36),world:str(b.world,9000),opening:str(b.opening,2000),stats:normalizeStats(b.stats),traits:optionPairs(b.traits),cast:b.cast,art:[1,2].includes(Number(b.art))?Number(b.art):0}
 const names=cast(book,roles).flatMap(a=>links(a).map(x=>x.field))
 check(new Set(names).size===names.length)
 check(!initialStats(book.stats).some(([key])=>names.includes(key)))
 return book
}
export function startGame(book:Script,roles:Actor[],b:Record<string,string>):Game{
 if(!origins(book.origins).includes(b.background))throw Error('请从剧本指定的身份中选择一项')
 const sessionBook={...book,goal:str(b.goal,300)}
 const rules=optionPairs(book.modes)
 const mode=optional(b.mode,120)||rules[0]?.key||''
 if(mode&&!rules.some(x=>x.key===mode))throw Error('请选择剧本已有的世界规则')
 const player={mode,modeDetail:rules.find(x=>x.key===mode)?.value,traitDetail:optionPairs(book.traits).find(x=>x.key===b.trait?.trim())?.value,name:str(b.player,24),age:Number(b.age),gender:str(b.gender,16),background:str(b.background,600),trait:str(b.trait,120)}
 check(Number.isInteger(player.age)&&player.age>0&&player.age<=9999)
 const actors=cast(book,roles)
 const scene={place:'序章 · '+book.title,parts:[{who:'',text:book.opening}],events:[]}
 return {book:sessionBook,actors,player,scenes:[scene]}
}
