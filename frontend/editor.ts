type Book=Work & {castBonds?:Record<string,Bond[]>,locals?:Local[],origins?:string,modes?:Pair[]|string,assets?:Pair[],intro?:string,id:string,title:string,world:string,goal?:string,opening:string,cast:string[],stats:Stat[],traits:Pair[]|string,art:number}
type Scene={place:string,parts:{who:string,text:string}[],events:{title:string,detail:string,key:string,delta:number,after:number}[]}
type Game={book:Book,player:{traitDetail?:string,modeDetail?:string,mode?:string,name:string,age:number,gender:string,background:string,trait:string},actors:Role[],scenes:Scene[]}
function shelf(){
 main.innerHTML='<small>✦　NIGHT VOYAGE　 /　剧场</small>'+row('<h1>选择你的故事</h1>'+space+btn('book','＋ 创作剧本','',true))+
 '<p>选择剧本，写下你的身份。每一次行动，都会改变后面的故事。</p>'+workTabs()+'<div class="grid">'+state.books.filter(inShelf).map(b=>`<article>${art(b.art,b.id)}<div class="pad">${credit(b)}<small>${b.cast.length+(b.locals?.length||0)} 位演员　·　${b.stats.length} 项属性</small><h2>${esc(b.title)}</h2><p>${esc(b.intro||b.world)}</p><div class="castNames">${[...(b.locals||[]).map(a=>esc(a.name)),...b.cast.map(id=>esc(state.roles.find(a=>a.id===id)?.name||''))].join('　/　')}</div>${row(btn('play','进入剧本　↗',b.id,true)+manage(b,'book'))}</div></article>`).join('')+'</div>'
}
type Local={name:string,bio:string,relation:string,favor?:number,bonds?:Bond[],inner:string,hello:string}
let previousDesign:Record<string,any>|undefined
function localCard(p:Partial<Local>={}){
 return `<div class="localCard">
 ${row('<b>剧本专属人物</b>'+space+btn('removeLocal','移除'))}
 <div class="row"><label>姓名<input required data-k="name" maxlength="24" value="${esc(p.name||'')}"></label></div>${bonds(p.bonds||[{key:'好感',value:p.favor??0}])}
 <label>与玩家的关系<input data-k="relation" maxlength="80" value="${esc(p.relation||'')}" placeholder="师兄、竞争对手、陌生人…"></label>
 <label>人物设定<textarea data-k="bio" required maxlength="600" placeholder="身份、性格与动机">${esc(p.bio||'')}</textarea></label>
 <label>内心记忆<textarea data-k="inner" maxlength="600" placeholder="我对玩家的回忆与态度">${esc(p.inner||'')}</textarea></label>
 <label>出场对白<textarea data-k="hello" maxlength="300">${esc(p.hello||'')}</textarea></label></div>`
}
type Stat={key:string,value:number}
function statRow(stat:Stat={key:'',value:50}){
 return '<div class="statRow"><input required aria-label="属性名称" placeholder="属性名称" maxlength="12" value="'+esc(stat.key)+'"><input aria-label="初始值" type="number" required min="0" max="100" value="'+stat.value+'">'+btn('dropStat','移除')+'</div>'
}
function statData(){
 return Array.from(document.querySelectorAll('.statRow'),r=>{
  const inputs=r.querySelectorAll('input')
  return {key:inputs[0].value.trim(),value:inputs[1].value===''?null:Number(inputs[1].value)}
 })
}
function localRows(){
 return Array.from(document.querySelectorAll('.localCard'),card=>({bonds:readBonds(card),...Object.fromEntries(Array.from(card.querySelectorAll<HTMLInputElement>('[data-k]'),x=>[x.dataset.k!,x.value]))}))
}
function applyDesign(form:HTMLFormElement,patch:Record<string,any>){
 for(const [key,value] of Object.entries(patch)){
  if(key==='assets'||key==='traits'||key==='modes')$('#'+key).innerHTML=pairList(value).map(key==='assets'?assetRow:pairRow).join('')
  else if(key==='origins')$('#identities').innerHTML=splitItems(value).map(identityRow).join('')
  else if(key==='stats')$('#statRows').innerHTML=value.map(statRow).join('')
  else if(key==='locals')$('#locals').innerHTML=value.map(localCard).join('')
  else (form.elements.namedItem(key) as HTMLInputElement).value=value
 }
}
async function generateDesign(section:string,button:HTMLButtonElement){
 const form=$('#book') as HTMLFormElement
 const values=new FormData(form)
 const data={...Object.fromEntries(values),assets:readPairs('assets'),origins:identities(),traits:readPairs('traits'),modes:readPairs('modes'),stats:statData(),locals:localRows(),cast:values.getAll('cast')}
 const status=$('#designStatus')
 if(!String(values.get('world')).trim()){status.textContent='请先写一句故事设定。';(form.elements.namedItem('world') as HTMLTextAreaElement).focus();return}
 const old=button.textContent
 button.textContent='生成中…'
 status.textContent='正在根据大纲设计开局…'
 form.inert=true
 try{
  const {patch,usage}=await api('design',{...data,section,...config})
  previousDesign=Object.fromEntries(Object.keys(patch).map(k=>[k,(data as Record<string,unknown>)[k]]))
  applyDesign(form,patch)
  $('[data-a="restoreDesign"]').hidden=false
  status.textContent='已填入草稿，可直接修改。'+(usage?'输入 '+(usage.input??'—')+' / 输出 '+(usage.output??'—')+' Token':'本地示例')
  $('dialog output').textContent=''
  if(section==='all')$('#playerConfig').scrollIntoView({block:'start'})
 }catch(e){
  status.textContent='生成失败，原稿已保留。'
  throw e
 }finally{button.textContent=old;form.inert=false}
}
function bookForm(b?:Book){
 previousDesign=undefined
 const gen=(part:string)=>btn('design',config.provider==='demo'?'✧ 生成示例':'✧ AI 生成',part)
 popup(b?'编辑剧本':'创作剧本','book',`${sharing(b,true)}
 <label>故事设定<textarea name="world" required rows="5" maxlength="9000" placeholder="从一句话开始，写下世界背景、玩家身份和故事规则。">${esc(b?.world||'')}</textarea></label>
 <div class="designBar">${btn('design',config.provider==='demo'?'✦ 生成开局示例':'✦ AI 生成开局配置','all',true)}<button type="button" data-a="restoreDesign" hidden>恢复上次生成前的内容</button></div>
 <p id="designStatus" role="status">${config.provider==='demo'?'模拟模式按题材套用本地示例。真实生成请先在首页配置模型。':'将大纲、当前配置和已选演员设定发送至 '+labels[config.provider]+'。每次生成单独计费。'} 保存前可自由修改。</p>
 <div class="row"><label>剧本名称<input name="title" maxlength="36" required value="${esc(b?.title||'')}" placeholder="故事的名字"></label>
 <div>封面${choices('art',['月下山林','暮色都市','深空航行'],String(b?.art??0),['0','1','2'])}</div></div>
 <label>简介 · 可选<textarea name="intro" maxlength="600" placeholder="展示在剧本卡片上的一句话">${esc(b?.intro||'')}</textarea></label>
 <fieldset id="playerConfig">${row('<b>玩家属性</b>'+space+gen('player'))}
 <p>属性名称与初始值 · 1–8 项，取值 0–100。入局后锁定名称。</p>
 <div id="statRows">${(b?.stats||[{key:'体力',value:80},{key:'洞察',value:45},{key:'勇气',value:50}]).map(statRow).join('')}</div>
 ${btn('addStat','＋ 添加属性')}
 <p>固定身份 · 入局时只能选一项</p><div id="identities">${splitItems(b?.origins||'旅人，学徒，调查员').map(identityRow).join('')}</div>${btn('addOrigin','＋ 添加身份')}
 ${pairEditor('traits','特长',b?.traits??'过目不忘，善于交涉，身手敏捷')}</fieldset>
 <fieldset>${row('<b>初始人脉</b>'+space+gen('people'))}
 <p>专属人物只存在于此剧本，最多 5 位。生成会替换专属人物，保留角色库勾选。</p>
 <div id="locals">${(b?.locals||[]).map(localCard).join('')}</div>
 ${btn('addLocal','＋ 添加专属人物')}
 <details><summary>从角色库选角 · 可选</summary>
 ${[...new Set([...(b?.cast||[]),...state.roles.filter(x=>x.mine).map(x=>x.id)])].map(id=>state.roles.find(x=>x.id===id)!).map(a=>`<div class="linked"><label class="actor"><input type="checkbox" name="cast" value="${a.id}" ${b?.cast.includes(a.id)?'checked':''}><b>${esc(a.name)}</b> · ${a.visibility==='public'?'公开':'私密'}　${esc(a.hello.slice(0,55))}</label><fieldset ${b?.cast.includes(a.id)?'':'disabled hidden'}>${bonds(b?.castBonds?.[a.id])}</fieldset></div>`).join('')}</details></fieldset>
 <fieldset>${row('<b>初始资产</b>'+space+gen('items'))}
 <p>每行填写物品名称和用途。没有初始物品时可留空。</p>
 <div id="assets">${(b?.assets||[]).map(assetRow).join('')}</div>${btn('addPair','＋ 添加物品','assets')}</fieldset>
 <fieldset>${row('<b>开场场景</b>'+space+gen('plot'))}
 <label>描述玩家入局时看到的情景<textarea name="opening" required maxlength="2000" rows="5">${esc(b?.opening||'')}</textarea></label>
 </fieldset>
 <fieldset>${row('<b>世界观选项</b>'+space+gen('world'))}
 ${pairEditor('modes','世界规则',b?.modes)}</fieldset>
 <p>保存后用于新游戏，已有存档不变。</p>`,'保存剧本',b?.id)
}
