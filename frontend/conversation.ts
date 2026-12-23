function memoryDialog(s:Story){
 const m=s.memory
 const n=(s.lines.length-1)/2
 const last=m.notes.at(-1)
 popup('故事记忆','memory',`<p>已保存 ${n} 轮 · 最近一次选入 ${m.used} 轮原文</p>
 <div class="row"><label>上下文轮数<input required type="number" min="1" max="500" name="rounds" value="${m.rounds}"></label>
 <label>总结间隔（0 关闭）<input required type="number" min="0" max="200" name="interval" value="${m.interval}"></label></div>
 <label>输入预算（按 UTF-8 字节粗估）${choices('budget',['32 KB','64 KB','128 KB'],String(m.budget),['32000','64000','128000'])}</label>
 <p>${m.interval?'下次自动总结：'+(n-(last?.turn||0)>=m.interval?'下一轮':'第 '+((last?.turn||0)+m.interval)+' 轮'):'自动总结已关闭'}</p>
 <label>永久记忆 · 自动总结不会改写<textarea name="pin" rows="3" maxlength="2000" placeholder="例如：我们约定每年初雪时见面。">${esc(m.pins.at(-1)?.text||'')}</textarea></label>
 <label>剧情摘要 · 记录至第 ${last?.turn||0} 轮<textarea name="note" rows="6" maxlength="4000" placeholder="可手动整理，清空后保存即可移除">${esc(last?.text||'')}</textarea></label>
 <p>编辑摘要视为已整理至当前轮。摘要会随下一轮对话发给 AI。每次总结可能单独计费，模拟模式仅摘录原文。</p>
 ${n>(last?.turn||0)?btn('summary','保存并立即总结',s.id):''}`, '保存记忆',s.id)
}
const edits=new Map<string,string[]>()
const choiceSource=()=>config.provider==='demo'?'demo':config.provider+'/'+config.model
function placeReply(){
 const feed=$('.feed')
 const latest=feed.querySelectorAll('.bubble,.scene')
 const reply=latest[latest.length-1]
 if(reply)feed.scrollTop+=reply.getBoundingClientRect().top-feed.getBoundingClientRect().top-8
}
function showChoices(s:Story,refresh=false){
 const panel=$('#choices')
 const options=edits.get(s.id)||s.options||[]
 panel.innerHTML=row((s.game?'<b>接下来，你想怎么做？</b>':'<b>你想怎么回复？</b>')+space+btn('choices',options.length?'换一组':'生成四条'))+
 '<div class="cards">'+options.map((value,i)=>`<div class="choice"><label for="option${i}">0${i+1}</label><textarea maxlength="3000" rows="3" id="option${i}" aria-label="编辑回复 ${i+1}">${esc(value)}</textarea><button form="chat" type="submit" formnovalidate data-index="${i}" aria-label="发送回复 ${i+1}">发送 ↗</button></div>`).join('')+'</div>'+
 '<p>'+(options.length?'点击文字可直接改写，发送只会提交选中的一条。':'选项暂不可用，可以自由输入。')+'</p>'
 panel.oninput=()=>edits.set(s.id,Array.from(panel.querySelectorAll('textarea'),el=>el.value))
 if(refresh)$('.feed').scrollTop=$('.feed').scrollHeight
 else if(!s.game)placeReply()
}
async function generateChoices(s:Story){
 const panel=$('#choices')
 const old=panel.innerHTML
 const submit=$('#chat button') as HTMLButtonElement
 submit.disabled=true
 panel.innerHTML='<p role="status">✧ 正在根据最新对话构思四种回复…</p>'
 if(!old)placeReply()
 try{
  await api('choices',{id:s.id,turn:(s.lines.length-1)/2,...config})
  edits.delete(s.id)
  showChoices(state.stories.find(x=>x.id===s.id)!,!!old)
 }catch(e){
  if(old&&s.options)showChoices(s,true)
  else {edits.delete(s.id);showChoices({...s,options:[]})}
  throw e
 }finally{submit.disabled=false}
}
