import {grant,inventory,journal} from './journal.ts'
import {links as metrics} from './relationships.ts'
import {initialStats,str,check,type Game,type Scene,type Change} from './books.ts'
export function scores(g:Game){
 const values=new Map(initialStats(g.book.stats))
 for(const actor of g.actors)for(const b of metrics(actor)){check(!values.has(b.field));values.set(b.field,b.value)}
 for(const scene of g.scenes)for(const e of [...scene.events,...scene.bonus||[]])values.set(e.key,e.after)
 return Object.fromEntries(values)
}
export function prose(s:Scene){
 return [s.place,...s.parts.map(p=>p.who?p.who+'：“'+p.text+'”':p.text),...[...s.events,...s.bonus||[]].filter(x=>!x.deleted).map(e=>e.title+' · '+e.detail+'（'+e.key+(e.delta>=0?'+':'')+e.delta+'）')].join('\n')
}
export function adjustmentTool(g:Game){
 const text={type:'string'}
 const obj=(properties:Record<string,unknown>)=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
 const name='apply_stat_changes'
 const parameters=obj({
  place:{...text,minLength:1,maxLength:120},
  parts:{type:'array',minItems:3,maxItems:50,items:obj({who:{type:'string',enum:['',...g.actors.map(a=>a.name)]},text:{...text,minLength:1,maxLength:3000}})},
  items:{type:'array',maxItems:2,items:obj({name:text,detail:text,key:{type:'string',enum:['',...g.book.stats.map(s=>s.key)]},delta:{type:'integer',minimum:-10,maximum:10}})},
  events:{type:'array',minItems:2,maxItems:4,items:obj({
   category:{type:'string',enum:['剧情','关系','发现','战斗','抉择']},priority:{type:'string',enum:['一般','重要','关键']},person:text,effect:text,title:text,detail:text,key:{type:'string',enum:Object.keys(scores(g))},delta:{type:'integer',enum:Array.from({length:21},(_,i)=>i-10).filter(Boolean)}
  })}
 })
 return {tools:[{type:'function',function:{name,description:'提交本回合场景与事件，对指定属性或关系指标执行有符号的增减。只能调用一次。',parameters}}],tool_choice:{type:'function',function:{name}}}
}
export function direction(g:Game){
 return '你是长篇互动小说的导演，负责场景和所有非玩家演员，玩家由用户控制。角色的内心记忆中“我”指该演员，“你”指玩家。根据目标、数值、关系指标与最新行动推进因果，不能代替玩家决定。每轮正文写 1300 至 1600 个汉字，至少 1000 个汉字，仅统计 parts 的 text。重点描写与当下剧情相关的演员，分段推进冲突与线索，交错描写环境、动作、细节与至少两段对白，留出选择。必须调用一次 apply_stat_changes 提交剧情与全部数值变化。正文不得写加减数值，工具参数结构为 {"place":"时间 · 地点","parts":[{"who":"","text":"旁白"},{"who":"演员姓名","text":"对白"}],"events":[{"title":"事件名","detail":"起因和后果","key":"数值名","delta":2}]}。旁白 who 必须为空字符串，对白 who 必须精确匹配演员。每轮结算2至4件不同事件，至少一项玩家属性和一项人物关系指标。key 必须完全匹配当前数值的键，delta 是 -10 至 10 的非零整数，属性范围0至100，关系指标范围-100至100，按各人物关系定义、指标名称和当前数值理解行为后果，数值上升表示该特质增强，警惕与信任不可混淆，依实际行为增减。事件补充类别category、优先级priority、涉及角色person、后续影响effect。若实际获得物品，以items数组返回0到2件，包含name、detail及直接使用时的属性key和delta，纯剧情道具用空键与0，尚未使用不提前加点。以当前背包和事件更正为准。以下是剧本资料：'+JSON.stringify(sceneState(g))
}
export function sceneState(g:Game){
 return {回合:g.scenes.length,上次地点:g.scenes.at(-1)?.place,事件:journal(g),背包:inventory(g).map(x=>[x.name,x.detail,x.key,x.delta]),世界:g.book.world,目标:g.book.goal,玩家:g.player,演员:g.actors.map(a=>({姓名:a.name,关系定义:metrics(a).map(x=>({键:x.field,含义:x.meaning})),与玩家关系:a.relation,设定:a.bio,回忆:a.inner})),当前数值:scores(g)}
}
function demo(g:Game,input:string,retry:boolean){
 const n=g.scenes.length
 const k=(n-1+Number(retry))%3
 const actor=g.actors[(n-1+Number(retry))%g.actors.length].name
 const other=g.actors[(n+Number(retry))%g.actors.length].name
 const cautious=/拒绝|离开|瞒|不信|避开|攻击/.test(input)
 const [key,value]=initialStats(g.book.stats)[(n-1)%initialStats(g.book.stats).length]
 const cue=['一封拆过又重新封好的信','一张背面写满数字的旧照片','一只停在凌晨三点的怀表'][k]
 const detail=['火漆上有两道交错的指纹，下面那一道还沾着未干的墨。','最后一排数字被水洇花，唯独今天的日期清晰得刺眼。','秒针轻轻跳了一格，随后竟开始往回走。'][k]
 const change=cautious?-3:4
 return {place:'第 '+n+' 幕 · '+['暗处的来信','消失的证人','逆行的指针'][k],parts:[
 {who:'',text:'你刚刚做出了选择——「'+input.slice(0,75)+'」。四周安静下来，连远处断断续续的脚步声也停在了拐角。'+actor+'侧过身，让光落在你们之间。一阵风掀起衣角，露出'+cue+'。'},
 {who:actor,text:g.player.name+'，我原本想等你问起。可是再晚一步，恐怕连这点证据也留不住了。'},
 {who:'',text:detail+'凭着「'+g.player.trait+'」，你察觉到一个不寻常的细节。那上面有一枚小小的弯月记号，和你来时看见的一样，只是缺口正对着相反的方向。'},
 {who:other,text:'你还记得我们要做什么吗？'+g.book.goal+'如果这件东西真能指路，为什么有人特意把它留在这里？'},
 {who:'',text:'短暂的沉默中，'+actor+(cautious?'把手缩了回去，眼底多了几分戒备。':'放松了紧绷的肩膀，将东西推到你手边。')+'不远处传来三下轻响。第一下短，后两下长。藏在暗处的人似乎一直在听你们说话。'},
 {who:actor,text:'你留在这里查清楚，还是和我一道，去看看谁在等我们？'},
 {who:'',text:'又是三声。这一次，声音已经近在身后。'}],
 events:[{title:'辨认月纹',detail:'你发现了标记方向的差异。',key,delta:(scores(g)[key]??value)>95||/冒险|奔跑|冲向/.test(input)?-2:3},{title:cautious?'心存芥蒂':'交付线索',detail:actor+(cautious?'对你的选择有所保留。':'开始愿意向你透露更多。'),key:metrics(g.actors.find(a=>a.name===actor)!)[0].field,delta:change}]}
}
export function resolve(g:Game,input:string,retry:boolean,raw?:string){
 try{
  const data=raw===undefined?demo(g,input,retry):JSON.parse(raw)
  function exact(value:unknown,allowed:string[]){
   check(!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(k=>allowed.includes(k)))
  }
  exact(data,['place','parts','items','events'])
  if(data.items!==undefined){
   check(Array.isArray(data.items))
   for(const item of data.items){
    exact(item,['name','detail','key','delta'])
    check(item.delta!==0?typeof item.key==='string':item.key==='')
   }
  }
  const names=g.actors.map(a=>a.name)
  check(Array.isArray(data.parts)&&data.parts.length>=3&&data.parts.length<=50)
  const parts=data.parts.map((p:{who:string,text:string})=>{
   exact(p,['who','text'])
   check(p.who===''||names.includes(p.who))
   return {who:p.who,text:str(p.text,3000)}
  })
  check(parts.some((p:{who:string})=>!p.who)&&parts.filter((p:{who:string})=>p.who).length>=2)
  check(Array.isArray(data.events)&&data.events.length>=2&&data.events.length<=4)
  const values=scores(g)
  const links=g.actors.flatMap(a=>metrics(a).map(x=>x.field))
  const events:Change[]=data.events.map((e:Change)=>{
   check(e.category===undefined||['剧情','发现','战斗','抉择','关系'].includes(e.category))
   check(e.priority===undefined||['一般','重要','关键'].includes(e.priority))
   for(const v of [e.person,e.effect])check(v===undefined||typeof v==='string')
   const key=str(e.key,64)
   check(Object.hasOwn(values,key)&&Number.isInteger(e.delta)&&e.delta!==0&&Math.abs(e.delta)<=10)
   check(Object.keys(e).every(x=>['title','detail','key','delta','category','priority','person','effect'].includes(x)))
   const before=values[key]
   const after=Math.min(100,Math.max(links.includes(key)?-100:0,before+e.delta))
   values[key]=after
   return {category:['剧情','发现','战斗','抉择','关系'].includes(e.category||'')?e.category:links.includes(key)?'关系':'剧情',priority:['重要','关键'].includes(e.priority||'')?e.priority:'一般',person:String(e.person||'').slice(0,60),effect:String(e.effect||'').slice(0,160),status:'未解决',title:str(e.title,80),detail:str(e.detail,500),key,delta:after-before,after}
  })
  check(new Set(events.map(e=>e.title)).size===events.length)
  check(events.some(e=>links.includes(e.key))&&events.some(e=>!links.includes(e.key)))
  const scene={place:str(data.place,120),parts,events}
  grant(g,scene,raw===undefined&&g.scenes.length===1?[{name:'随身补给',detail:'恢复少量状态，也可交给同行者。',key:g.book.stats.find(x=>x.value<90)?.key||g.book.stats[0].key,delta:5}]:data.items)
  g.scenes.push(scene)
  return prose(scene)
 }catch{throw Error('API 剧情或事件格式不完整，本轮未结算，请重试')}
}
