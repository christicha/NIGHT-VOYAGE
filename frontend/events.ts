document.onchange=e=>{
 const el=e.target as HTMLInputElement
 if(el.matches('.linked [name=cast]')){
  const fields=el.closest('.linked')!.querySelector('fieldset')!
  fields.disabled=fields.hidden=!el.checked
 }
}
async function run(job:()=>Promise<void>){
 if(waiting)return
 waiting=true
 try{
 await job()
 const current=state?.stories.find(x=>x.id===page)
 if(current&&!modal.open&&$('#choices')&&!$('#choices').childElementCount)await generateChoices(current)
 }catch(e){
 const message=e instanceof Error?e.message:'请求失败'
 if(modal.open)$('dialog output').textContent=message
 else{const el=$('aside');el.hidden=false;el.textContent=message;setTimeout(()=>el.hidden=true,4500)}
 }finally{waiting=false}
}
modal.oncancel=e=>{if(waiting)e.preventDefault()}
document.onclick=e=>{
 const button=(e.target as Element).closest('button[data-a]') as HTMLButtonElement
 if(!button)return
 const {a,id}=button.dataset
 if(a==='map'){mapping=id==='graph';tabIndex=1}
 if(a==='panel'||a==='map'){
 if(a==='panel')tabIndex=Number(id)
 $('.ledger').outerHTML=profile(state.stories.find(x=>x.id===page)!.game!)
 return
 }
 run(async()=>{
 if(a==='close'){modal.close();modal.innerHTML='';return}
 if(a==='register'||a==='login')return auth(a==='register')
 if(a==='home'||a==='actors'){page=a;if(state.name)await api('state');return render()}
 if(!state.name)return auth()
 if(a==='copyPartial'||a==='deletePartial'||a==='adoptPartial'){
  const d=localDrafts(page).find(x=>x.id===id)
  if(!d)throw Error('草稿不存在，请重新打开存档')
  if(a==='adoptPartial'){
   const input=($('#chat textarea') as HTMLTextAreaElement).value
   await adoptDraft(state.stories.find(s=>s.id===page)!,d)
   render()
   if(input!==d.input)($('#chat textarea') as HTMLTextAreaElement).value=input
  }else if(a==='copyPartial'){
   await navigator.clipboard.writeText(d.parts.map(p=>p.who?p.who+'：“'+p.text+'”':p.text).join('\n\n'))
   button.textContent='已复制'
  }else if(confirm('删除这份本地草稿？正式存档不受影响。')){
   forgetDraft(page,d.id)
   button.closest('.partial')?.remove()
  }
  return
 }

 const book=state.books.find(x=>x.id===id)
 if(a==='addPair'){
  const list=$('#'+id)
  if(list.children.length>=24)throw Error('最多 24 个选项')
  list.insertAdjacentHTML('beforeend',id==='assets'?assetRow():pairRow())
  list.lastElementChild!.querySelector('input')!.focus();return
 }
 if(a==='removePair'){button.closest('.pairRow')!.remove();return}
 if(a==='fill'){
  const input=($('#play') as HTMLFormElement).elements.namedItem(id!) as HTMLInputElement
  input.value=button.dataset.value??button.textContent??'';input.focus();return
 }
 if(a==='addOrigin'){
  if($('#identities').children.length>=12)throw Error('最多 12 种身份')
  $('#identities').insertAdjacentHTML('beforeend',identityRow());return
 }
 if(a==='dropOrigin'){
  if($('#identities').children.length<=1)throw Error('至少保留一种身份')
  button.closest('.originRow')!.remove();return
 }
 if(a==='addBond'){
  const list=button.closest('.bonds')!.querySelector('.bondRows')!
  if(list.children.length>=6)throw Error('每人最多六项关系指标')
  list.insertAdjacentHTML('beforeend',bondRow());return
 }
 if(a==='dropBond'){
  if(button.closest('.bondRows')!.children.length===1)throw Error('至少保留一项关系指标')
  button.closest('.bondRow')!.remove();return
 }
 if(a==='goals'){
  const form=$('#play') as HTMLFormElement
  const exclude=Array.from(document.querySelectorAll('#goalList button'),x=>x.textContent)
  button.textContent='正在生成…';button.disabled=true
  try{
   const result=await api('goals',{...Object.fromEntries(new FormData(form)),id,exclude,...config})
   $('#goalList').innerHTML=editable('goal',result.goals)
   $('dialog output').textContent=''
  }finally{button.disabled=false;button.textContent='换一批目标'}
  return
 }
 if(a==='inspect')return inspectContext()
 if(a==='contact')return popup('添加本局人脉','contactForm',localCard()+'<p>保存后人物将参与当前剧本，可在后续剧情出场。</p>','加入人脉')
 if(a==='pin')return ledgerAction({action:'pin',actor:id})
 if(a==='editEvent'||a==='hide'){
  const [turn,index]=id!.split('-').map(Number)
  const e=state.stories.find(x=>x.id===page)!.game!.scenes[turn].events[index]
  if(a==='editEvent')return showEvent(e,id!)
  if(confirm('删除这条事件记录？属性结算、历史正文和已有摘要会保留。'))await ledgerAction({action:'hide',turn,index})
  return
 }
 if(['storyUse','discard','direct'].includes(a!)){
  const item=pack(state.stories.find(x=>x.id===page)!.game!).find(x=>x.id===id)
  if(confirm((a==='storyUse'?'消耗物品并推进一个剧情回合，真实模式会调用模型':a==='direct'?'消耗物品并直接应用属性变化':'确定丢弃物品')+'「'+item.name+'」？'))await ledgerAction({action:a,item:id})
  return
 }
 if(a==='addStat'){
  if(statData().length>=8)throw Error('最多设置八个属性')
  $('#statRows').insertAdjacentHTML('beforeend',statRow())
  $('#statRows .statRow:last-child input').focus()
  return
 }
 if(a==='dropStat'){
  if(statData().length===1)throw Error('至少保留一个属性')
  button.closest('.statRow')!.remove();return
 }
 if(a==='pickName'){
  const input=$('#play input[name=player]') as HTMLInputElement
  input.value=button.textContent||'';input.focus();return
 }
 if(a==='names'){
  const form=$('#play') as HTMLFormElement
  const exclude=Array.from(document.querySelectorAll('#suggestions button'),x=>x.textContent)
  button.disabled=true;button.textContent='取名中…'
  try{
   const result=await api('names',{...Object.fromEntries(new FormData(form)),id,exclude,...config})
   $('#suggestions').innerHTML=result.names.map((n:string)=>btn('pickName',esc(n))).join('')
   $('#nameTip').textContent='点击姓名填入，仍可自由改写。'+(result.usage?' 输入 '+result.usage.input+' / 输出 '+result.usage.output+' Token':'')
   $('dialog output').textContent=''
  }finally{button.disabled=false;button.textContent='换一批'}
  return
 }
 if(a&&/^(polish|restore|accept|dismiss)(World|Opening)$/.test(a))return polishDraft(a,button)
 if(a==='design')return generateDesign(id!,button)
 if(a==='restoreDesign'&&previousDesign){
  applyDesign($('#book') as HTMLFormElement,previousDesign)
  previousDesign=undefined;button.hidden=true;$('#designStatus').textContent='已恢复上次生成前的内容。';return
 }
 if(a==='addLocal'){
  $('#locals').insertAdjacentHTML('beforeend',localCard())
  ;($('#locals .localCard:last-child input') as HTMLInputElement).focus()
  return
 }
 if(a==='removeLocal'){button.closest('.localCard')?.remove();return}
 if(a==='shelf'){scope=id!;await api('state');return render()}
 if(a==='removeBook'||a==='removeRole'){
  const title=a==='removeBook'?book?.title:state.roles.find(x=>x.id===id)?.name
  return popup('删除作品',a,'<p>确定删除「'+esc(title||'')+'」？删除后无法恢复，已有存档仍可继续。</p>','确认删除',id)
 }
 if(a==='book')return bookForm(book)
 if(a==='play'&&book)return enterBook(book)
 if(a==='account')return popup('我的账号','logout','<p>'+esc(state.name)+'</p>','退出登录')
 if(a==='api')return settings()
 if(a==='forget'){
  if(!confirm('从此账号删除 '+labels[id!]+' 的密钥？若正在使用，将切换为模拟模式。'))return
  await api('forget',{provider:id})
  const draft=($('#chat textarea') as HTMLTextAreaElement|null)?.value
  render()
  if(draft)($('#chat textarea') as HTMLTextAreaElement).value=draft
  settings(id)
  return
 }
 if(a==='test'){
 const form=$('#config') as HTMLFormElement
 if(!form.reportValidity())return
 $('dialog output').textContent='正在连接…'
 const {usage}=await api('test',Object.fromEntries(new FormData(form)))
 $('dialog output').textContent='连接成功 · 输入 '+(usage?.input??'—')+' / 输出 '+(usage?.output??'—')
 return
 }
 const r=state.roles.find(x=>x.id===id)
 const s=state.stories.find(x=>x.id===id)
 if(a==='choices'){
 const current=state.stories.find(x=>x.id===page)!
 if(edits.has(page)&&!confirm('换一组会替换当前编辑的四条回复，继续吗？'))return
 return generateChoices(current)
 }
 if(a==='memory'&&s)return memoryDialog(s)
 if(a==='usage'&&s){
 const log=s.memory.usage
 modal.innerHTML=row('<h2>Token 用量</h2>'+space+btn('close','×'))+'<p>本存档调用 · 输入 / 输出<br>累计已报告 '+log.reduce((sum,u)=>sum+(u.input||0)+(u.output||0),0)+' tokens</p>'+(log.length?[...log].reverse().map(u=>'<div class="bill">第 '+u.turn+' 轮 · '+u.kind+' · '+esc(u.model)+'<br>'+ (u.input??'—')+' / '+(u.output??'—')+'</div>').join(''):'<p>暂无真实 API 调用。模拟模式不消耗 Token。</p>')
 modal.showModal();return
 }
 if(a==='summary'){
 const f=$('#memory') as HTMLFormElement
 if(!f.reportValidity())return
 const values=Object.fromEntries(new FormData(f))
 if(String(values.note).trim()!==(s!.memory.notes.at(-1)?.text||''))throw Error('摘要已编辑，请直接保存记忆。')
 await api('memory',{id,...values})
 $('dialog output').textContent='正在整理剧情…'
 await api('summary',{id,...config})
 const pending=($('#chat textarea') as HTMLTextAreaElement).value
 modal.close();render();($('#chat textarea') as HTMLTextAreaElement).value=pending
 return memoryDialog(state.stories.find(x=>x.id===page)!)
 }
 if(a==='undo'||a==='retry'){
 const current=state.stories.find(x=>x.id===page)!
 const draft=($('#chat textarea') as HTMLTextAreaElement).value
 if(a==='undo'&&!confirm('撤回最新一轮并将你的原话放回输入框？撤回后不能再往前撤。'+(draft?'当前草稿会保留在原话下方。':'')))return
 const pending=a==='undo'?[current.lines.at(-2)!.content,draft].filter(Boolean).join('\n'):draft
 const prev=button.textContent
 button.textContent='处理中…'
 try{page=(await api(a,{id:page,turn:Number(id),revision:current.revision,...(a==='retry'?config:{})})).active;edits.delete(page)}
 finally{button.textContent=prev}
 render();($('#chat textarea') as HTMLTextAreaElement).value=pending
 return
 }
 if(a==='inner'||a==='outline'||a==='restore'){
  const form=$('#role') as HTMLFormElement
  const area=$('#inner') as HTMLTextAreaElement
  const status=$('#innerStatus')
  const restore=$('[data-a="restore"]')
  if(a==='restore'){
   area.value=area.dataset.previous||''
   restore.hidden=true;status.textContent='已恢复原稿。';return
  }
  const data=Object.fromEntries(new FormData(form))
  if(a==='inner'&&(!String(data.name).trim()||!String(data.bio).trim()))throw Error('请先填写名字和角色设定')
  if(a==='outline'&&area.value.trim()&&!confirm('将当前内容替换为五个标题？可恢复原稿。'))return
  $('dialog output').textContent=''
  status.textContent='正在整理回忆…'
  area.readOnly=true
  button.disabled=true
  try{
   const result=a==='outline'?{text:innerOutline}:await api('inner',{...data,...config})
   area.dataset.previous=area.value
   restore.hidden=false
   area.value=result.text
   area.scrollTop=0
   status.textContent=(a==='outline'?'已填入提纲':result.usage?'生成完成 · 输入 '+(result.usage.input??'—')+' / 输出 '+(result.usage.output??'—')+' Token':'已填入模拟示例')+'，可直接修改。'
  }catch(e){status.textContent='原稿已保留。';throw e}
  finally{area.readOnly=false;button.disabled=false}
  return
 }
 if(a==='role')return popup(r?'编辑角色':'创建角色','role',`${sharing(r,false)}<label>名字<input required name="name" maxlength="24" value="${esc(r?.name||'')}"></label><div>封面${choices('art',['月下山林','暮色都市','深空航行'],String(r?.art??0),['0','1','2'])}</div><label>角色设定<textarea required name="bio" maxlength="2000" rows="4">${esc(r?.bio||'')}</textarea></label><label>开场白<textarea required name="hello" maxlength="1000">${esc(r?.hello||'')}</textarea></label><section class="innerBox">
 <b>内心记忆 <small>可选</small></b>
 <p>描述这个角色对你的回忆与态度。聊天时，AI 会把这段当成“亲身经历过的事”。你可以保留 AI 生成的结果，也可以自己改写。</p>
 <div class="row">${btn('inner',config.provider==='demo'?'✧ 生成示例':'✧ AI 生成')}${btn('outline','填入提纲')}<button type="button" data-a="restore" hidden>恢复原稿</button></div>
 <textarea id="inner" name="inner" aria-label="内心记忆" maxlength="3000" rows="10" placeholder="${innerOutline}">${esc(r?.inner||'')}</textarea>
 <p id="innerStatus" role="status">${config.provider==='demo'?'当前为模拟模式。切换到真实模型后可使用 AI 生成。':'生成会将名字、设定、开场白和草稿发给 '+labels[config.provider]+'，可能计费。'}</p>
 </section><p>保存角色后对新对话生效，已有存档保持原设定。</p>`,'保存角色',id)
 if(a==='rename'&&s)return popup('存档名称','rename',`<input name="title" required maxlength="60" value="${esc(s.title)}">`,'保存',id)
 if(a==='delete'&&s)return popup('删除存档','delete','<p>确认永久删除「'+esc(s.title)+'」和所有对话？</p>','确认删除',id)

 if(a==='new'){page=(await api('new',{id})).active;tabIndex=0}
 if(a==='open'){page=id!;tabIndex=0}
 if(a==='saves')page='saves'
 render()
 })
}
document.onkeydown=e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&(e.target as Element).matches('#chat textarea')){
 e.preventDefault();($('#chat') as HTMLFormElement).requestSubmit()
 }
}
document.onsubmit=e=>{
 e.preventDefault()
 const form=e.target as HTMLFormElement
 const data=Object.fromEntries(new FormData(form)) as Record<string,string>
 const action=form.id
 run(async()=>{
 if(action==='contactForm')return ledgerAction({action:'contact',actor:localRows()[0]})
 if(action==='eventForm'){
 const [turn,index]=form.dataset.id!.split('-').map(Number)
 return ledgerAction({...data,action:'edit',turn,index})
 }
 if(action==='book'||action==='role')scope='all'
 if(action==='book'||action==='play'){
 const result=await api(action,{...data,id:form.dataset.id,assets:readPairs('assets'),origins:identities(),traits:readPairs('traits'),modes:readPairs('modes'),castBonds:readCast(),stats:statData(),cast:new FormData(form).getAll('cast'),locals:action==='book'?localRows():[]})
 page=action==='play'?result.active:'home'
 tabIndex=0
 modal.close();modal.innerHTML='';render();return
 }
 if(action==='config'){
 await api('settings',data)
 modal.close();modal.innerHTML=''
 $('#mode').textContent=labels[config.provider]
 if($('.chat')){
 const draft=($('#chat textarea') as HTMLTextAreaElement).value
 render();($('#chat textarea') as HTMLTextAreaElement).value=draft
 }
 return
 }
 if(action==='logout'){await api('logout');location.reload();return}
 let pendingText=''
 if(action==='chat'){
 const index=(e.submitter as HTMLButtonElement|null)?.dataset.index
 if(index!==undefined){
  pendingText=data.text
  data.text=($('#option'+index) as HTMLTextAreaElement).value
  if(!data.text.trim())throw Error('请先填写这条回复')
 }
 const panel=$('#choices')
 if(panel)panel.inert=true
 const button=$('#chat button') as HTMLButtonElement
 const input=$('#chat textarea') as HTMLTextAreaElement
 input.disabled=button.disabled=true;button.textContent=state.stories.find(x=>x.id===page)?.game?'演绎中…':'回复中…'
 try{await api('chat',{id:page,...data,...config});edits.delete(page)}
 finally{if(panel)panel.inert=false;input.disabled=button.disabled=false;button.textContent='发送 ↑'}
 }else {
  await api(action,{...data,id:form.dataset.id,art:Number(data.art)})
  if(action==='delete')for(const d of localDrafts(form.dataset.id!))forgetDraft(form.dataset.id!,d.id)
 }
 const draft=action==='memory'?($('#chat textarea') as HTMLTextAreaElement).value:''
 modal.close();modal.innerHTML='';render()
 if(draft||pendingText)($('#chat textarea') as HTMLTextAreaElement).value=draft||pendingText
 })
}
run(async()=>{await api('state');render()})
