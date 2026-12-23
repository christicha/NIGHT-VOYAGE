let mapping=false
function contacts(g:Game,fields:any,meter:any){
 const sorted=[...g.actors].sort((a:any,b:any)=>Number(!!b.pinned)-Number(!!a.pinned))
 return row(btn('map','人物', 'list',!mapping)+btn('map','关系图','graph',mapping)+space+'<small>'+sorted.length+'/18</small>')+
 (mapping?'<div class="network"><b>你 · '+esc(g.player.name)+'</b>'+sorted.map(a=>'<div><em>'+esc(a.relation||'相识')+'</em><b>'+esc(a.name)+'</b></div>').join('')+'</div>':
 sorted.map((a:any)=>{
 const seen=g.scenes.flatMap(t=>t.parts).reverse().find(p=>p.who===a.name)
 return `<div class="folio">${row('<i class="stamp">'+esc(a.name[0])+'</i><b>'+esc(a.name)+'</b>'+space+btn('pin',a.pinned?'取消置顶':'置顶',a.id))}
 <small>${esc(a.relation||'相识')}</small>${fields(a).map((x:any)=>meter(x.field)+(x.meaning?'<p>'+esc(x.meaning)+'</p>':'')).join('')}
 <p>${esc(a.bio)}</p>${seen?'<q>'+esc(seen.text.slice(0,100))+'</q>':''}</div>`
 }).join(''))+btn('contact','＋ 添加人脉')
}
function eventsView(g:Game){
 const cards=g.scenes.flatMap((sc,t)=>sc.events.map((e:any,i)=>e.deleted?'':`<div class="folio">
 <small>第 ${t} 回合 · ${esc(e.category||'剧情')} · ${esc(e.priority||'一般')}</small>
 <h4>${esc(e.title)}</h4><p>${esc(e.detail)}</p>
 ${e.person?'<p>涉及 '+esc(e.person)+'</p>':''}${e.effect?'<p>影响 '+esc(e.effect)+'</p>':''}
 ${row('<small>'+esc(e.status||'未解决')+'</small>'+space+btn('editEvent','编辑',t+'-'+i)+btn('hide','删除',t+'-'+i))}</div>`)).filter(Boolean).reverse()
 return '<b>关键事件 · '+cards.length+'</b>'+cards.join('')+(cards.length?'':'<p>行动后自动记录。</p>')
}
function pack(g:Game){
 const start=(g.book.assets||[]).map((x,i)=>({id:'start'+i,name:x.key,detail:x.value,source:'初始资产'}))
 const spent=new Set(g.scenes.flatMap((s:any)=>s.spent||[]))
 return [...start,...g.scenes.flatMap((s:any)=>s.items||[])].filter(x=>!spent.has(x.id))
}
function assetsView(g:Game){
 const items=pack(g)
 return '<b>随身资产 · '+items.length+'</b>'+items.map((x:any)=>`<details class="folio"><summary>◇　${esc(x.name)}</summary>
 <p>${esc(x.detail)}</p><small>来源 · ${esc(x.source)}</small>
 ${x.delta?'<p>'+esc(x.key)+' '+(x.delta>0?'+':'')+x.delta+'</p>':''}
 <div class="picks">${(x.delta?btn('direct','直接使用',x.id):'')+btn('storyUse','剧情使用',x.id)+btn('discard','丢弃',x.id)}</div></details>`).join('')+(items.length?'':'<p>本局暂无物品。</p>')
}
function showEvent(e:any,id:string){
 popup('编辑事件','eventForm',`<label>事件标题<input required name="title" maxlength="80" value="${esc(e.title)}"></label>
 <label>事件描述<textarea name="detail" required maxlength="500" rows="4">${esc(e.detail)}</textarea></label>
 事件类别${choices('category',['剧情','关系','发现','战斗','抉择'],e.category||'剧情')}
 重要程度${choices('priority',['一般','重要','关键'],e.priority||'一般')}
 <label>涉及角色<input name="person" maxlength="60" value="${esc(e.person||'')}"></label>
 <label>后续影响<input name="effect" maxlength="160" value="${esc(e.effect||'')}"></label>
 状态${choices('status',['未解决','已解决'],e.status||'未解决')}
 <p>编辑记录不会重新结算数值。已有剧情正文和历史摘要保留。</p>`,'保存修改',id)
}
async function ledgerAction(data:Record<string,unknown>){
 const s=state.stories.find(x=>x.id===page)!
 const draft=($('#chat textarea') as HTMLTextAreaElement).value
 if(data.action==='storyUse'){
 await api('chat',{id:page,item:data.item,...config});edits.delete(page)
 }else await api('ledger',{...data,id:page,revision:s.revision})
 modal.close();modal.innerHTML='';render();($('#chat textarea') as HTMLTextAreaElement).value=draft
}
async function inspectContext(){
 const draft=($('#chat textarea') as HTMLTextAreaElement).value.trim()
 const {trace}=await api('preview',{id:page,text:draft||'（当前输入框为空）',provider:config.provider,model:config.model})
 const last=traces.get(page)
 const view=(x:any)=>'<p>'+esc(x.source)+' · '+((x.messages.length-2)/2)+' 轮历史</p>'+x.messages.map((m:any)=>'<small>'+esc(m.role)+'</small><pre>'+esc(m.content)+'</pre>').join('')+(x.tool?'<details><summary>结算工具与允许修改的键</summary><pre>'+esc(JSON.stringify(x.tool,null,2))+'</pre></details>':'')
 modal.innerHTML=row('<h2>对话上下文</h2>'+space+btn('close','×'))+'<section id="trace"><p>预览仅在本地组装，不请求模型。模拟模式只运行本地模板。选项和总结为独立请求。</p>'+(last?'<details><summary>本页最近成功的一轮</summary>'+view(last)+'</details>':'')+'<details open><summary>下一轮预览</summary>'+view(trace)+'</details></section>'
 modal.showModal()
}

