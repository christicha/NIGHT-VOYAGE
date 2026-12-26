import {assetPairs,optionPairs,people,normalizeStats,check,str,type Script,type Actor} from './books.ts'
const schemas={
 player:{stats:[{key:'属性名',value:60}],traits:[{key:'特长名称',value:'在何种场景发挥作用'}],origins:'3个身份背景选项，逗号分隔'},
 people:{locals:[{name:'姓名',bio:'性格身份动机',relation:'和玩家的关系',bonds:[{key:"信任",value:10,meaning:"愿意向玩家透露秘密的程度"}],inner:'对玩家的第一人称回忆和态度',hello:'出场对白'}]},
 plot:{opening:'结合故事大纲和开场草稿，保留原稿的事件、场景、人物与视角，补充细节和悬念。无草稿时从大纲创作。不指定首位发言人，不预设玩家目标，最多2000字。'},
 items:{assets:[{key:'物品名称',value:'具体用途与使用条件'}]},
 world:{modes:[{key:'规则名称',value:'对世界及玩家行动的影响'}]}
}
export async function design(b:Script&{section:string},roles:Actor[],demo:boolean,ask:(prompt:string,info:string)=>Promise<{text:string,usage:unknown}>){
 const world=str(b.world,9000)
 const draft=b.opening?.trim()?str(b.opening,2000):''
 if(b.section==='plot'&&!demo){
  const answer=await ask('你是互动小说开场编辑。'+schemas.plot.opening+'以用户草稿为底稿，保留关键原句、叙事语气、先后顺序与留白，用故事设定约束时空、世界规则和人物行为。不要把背景资料直接复述给玩家。通过感官细节和正在发生的事情引入冲突，停在玩家可以自由行动的时刻。短稿适当扩写，长稿以润色为主。只返回可直接使用的完整开场正文，不输出标题、解释、JSON 或其他配置。',
   JSON.stringify({故事设定:world,开场草稿:draft}))
  if(answer.text.length>2000)throw Error('API 返回的开场超过 2000 字，原稿已保留')
  return {patch:{opening:str(answer.text,2000)},usage:answer.usage}
 }
 const keys=b.section==='all'?Object.keys(schemas):[b.section]
 check(keys.every(k=>Object.hasOwn(schemas,k)))
 const schema=Object.assign({},...keys.map(k=>schemas[k as keyof typeof schemas]))
 const linked=roles.filter(a=>b.cast?.includes(a.id)).map(a=>({姓名:a.name,设定:a.bio}))
 const drafts=b.locals??[]
 check(Array.isArray(drafts))
 const space=/星际|太空|宇宙|飞船|星球/.test(world)
 const old=/仙|宗门|江湖|修真|古代/.test(world)
 const sample={stats:space?'氧气=80，导航=45，体能=70':old?'灵力=50，剑术=35，体魄=70':'体力=80，观察=45，直觉=35',
 traits:space?'星图记忆，机械维修，急救':old?'听风辨位，炼丹，御剑':'速记，交涉，追踪',
 origins:space?'轮机长，见习领航员，星际旅客':old?'散修，内门弟子，山村医师':'记者，调查员，故地重游的旅客',
 assets:space?'应急氧气瓶：短时补充氧气\n损坏的星图：寻找失联航线':old?'一柄旧剑：防身与试探阵法\n一封未拆的密信：交给守门人查验':'手电筒：探索暗处\n一张旧照片：辨认失踪者',
 modes:space?'通讯中断，跃迁受限，时间错位':old?'灵气复苏，仙门封山，百家争鸣':'暴雨封路，全城停电，午夜重置',
 opening:((draft||world.slice(0,120))+'\n\n'+(space?'舷窗外的星光忽然一暗，通讯器里传来了你自己的声音。':old?'山门外的铜铃无风自鸣，一道陌生的剑痕映出你的名字。':'门外传来三声轻叩。一张写着你名字的纸条从门缝滑了进来，墨迹未干。')).slice(0,2000),
 locals:[{name:'季遥',bio:space?'熟悉航线的领航员':old?'守护禁地的年轻剑修':'熟悉街巷的向导',relation:'旧识',bonds:[{key:'信任',value:18},{key:'默契',value:5}],inner:'我还记得你曾替我保守秘密。',hello:'这条路我只带你走一次。'},{name:'林朔',bio:'负责调查失踪案，谨慎多疑。',relation:'调查者',bonds:[{key:'警惕',value:25},{key:'尊敬',value:0}],inner:'我并不完全相信你。',hello:'你可见过这个印记？'}]}
 let data:any=sample,usage:unknown
 if(!demo){
  const answer=await ask('你是互动小说剧本设计师。严格围绕用户的故事大纲，生成可直接游玩的开局配置。只返回 JSON 对象，严格使用给定字段名和类型。需要 locals 时，若人脉草稿已有角色，按原顺序逐一补全所有角色的空白项，严格保留每个姓名和手填内容，不得增删、合并或改名。没有草稿时按剧情需要设计专属人物，人数由故事决定。不能与角色库已选人物同名，bonds 为每人设计2至3种符合其动机的关系属性，value 是 -100 到 100 的整数，meaning 解释数值升高的含义。stats 应为3至6项键值对数组，key 是12字内的属性名，value 是0到100的整数。traits 和 modes 各提供三种不同选项，分别填写 key 和 value。每个文本字段力求简洁。只输出以下结构：'+JSON.stringify(schema),
  JSON.stringify({故事大纲:world,标题:b.title,简介:b.intro,已选演员:linked,参考草稿:{开场:b.opening,属性:b.stats,人脉:b.locals,资产:b.assets,世界选项:b.modes}}))
  usage=answer.usage
  try{data=JSON.parse(answer.text.slice(answer.text.indexOf('{'),answer.text.lastIndexOf('}')+1))}catch{throw Error('API 未返回有效配置，请重试')}
 }
 const patch:Record<string,unknown>={}
 for(const key of Object.keys(schema)){
  if(key==='assets'){patch.assets=assetPairs(data.assets);check((patch.assets as unknown[]).length)}else if(key==='traits'||key==='modes'){
   const pairs=optionPairs(data[key])
   check(pairs.length)
   if(demo)for(const [i,p] of pairs.entries())p.value=(key==='traits'?['在调查时更容易发现线索','可协助同伴处理危机','危急时提供额外行动选择']:space?['无法向外发送求救信息','跨星区移动需要额外燃料','不同舱室的时间流速不同']:old?['修炼效率提升，异兽也更活跃','未经许可无法离开山门','不同门派可自由切磋交流']:['主要道路中断，只能绕行','照明和电梯均无法使用','每天零点世界恢复到清晨的状态'])[i]
   patch[key]=pairs
  }else if(key==='stats'){patch.stats=normalizeStats(data.stats)}else if(key==='locals'){
   if(drafts.length){
    const rows=Array.isArray(data.locals)?data.locals:[]
    const byName=new Map<string,Actor>(rows.filter((p:Actor)=>typeof p?.name==='string').map((p:Actor)=>[p.name.trim(),p]))
    patch.locals=drafts.map((draft,i)=>{
     const match=demo?sample.locals[i%sample.locals.length]:byName.get(draft.name?.trim())||(!draft.name?.trim()?rows[i]:undefined)
     const next={...draft}
     if(!match)return next
     for(const field of ['name','bio','relation','inner','hello'] as const){
      if(!draft[field]?.trim()&&typeof match[field]==='string')next[field]=match[field]
     }
     if(!draft.bonds?.length)next.bonds=match.bonds
     return next
    })
    continue
   }
   const locals=people(data.locals)
   const names=locals.map(a=>a.name)
   if(!names.length||new Set(names).size!==names.length||linked.some(a=>names.includes(a.姓名)))throw Error('请检查生成的人物是否缺失或重名')
   patch.locals=locals
  }else{
   const limits:Record<string,number>={stats:220,traits:200,origins:300,assets:600,opening:2000,modes:300}
   const value=str(data[key],limits[key])
   
   patch[key]=value
  }
 }
 return {patch,usage}
}
