// A retry after a lost response must reuse the same receipt.
const pendingTurns=new Map<string,{body:string,id:string}>()
async function streamTurn(action:string,data:any){
 let story=state.stories.find(s=>s.id===data.id)!
 if(action==='chat'){
  const candidates=localDrafts(story.id).filter(d=>canAdopt(story,d))
  if(candidates.length>1)throw Error('本轮有多份缓存，请先选择一份作为本轮回复')
  const pending=candidates[0]
  if(pending){
   const synced=await adoptDraft(story,pending)
   if(pending.input===data.text)return synced
   story=state.stories.find(s=>s.id===data.id)!
  }
 }
 const body=JSON.stringify({...data,revision:story.revision})
 const key=action+story.id
 const prev=pendingTurns.get(key)
 const requestId=prev?.body===body?prev.id:crypto.getRandomValues(new Uint32Array(4)).join('-')
 pendingTurns.set(key,{body,id:requestId})
 const partial:LocalDraft={id:crypto.getRandomValues(new Uint32Array(4)).join('-'),time:Date.now(),turn:(story.lines.length-1)/2+Number(action==='chat'),
  requestId,revision:story.revision,input:action==='retry'?story.lines.at(-2)?.content||'':data.text||'',parts:[]}
 let saved=false
 function finish(result:any){
  saved=!!result?.active&&!result.error
  if(saved)forgetDraft(story.id,partial.id)
  return result
 }
 const panel=$('#choices'),feed=$('.feed')
 const draft=document.createElement('section')
 draft.style.overflowWrap='anywhere'
 panel.hidden=true
 feed.append(draft)
 const add=(cls:string,text='')=>{
  const el=document.createElement('div')
  el.className=cls;el.textContent=text;draft.append(el)
  return el
 }
 if(action==='chat'&&data.text)add('bubble me',data.text)
 const status=add('checkpoint',action==='retry'?'正在重新演绎…':'正在构思…')
 feed.scrollTop=feed.scrollHeight
 let last=-1,block:HTMLElement
 try{
  const res=await fetch('/'+action,{method:'POST',headers:{'Content-Type':'application/json',Accept:'text/event-stream'},body:JSON.stringify({...JSON.parse(body),requestId})})
  if(!res.headers.get('Content-Type')?.includes('text/event-stream'))return finish(await res.json())
  const reader=res.body!.pipeThrough(new TextDecoderStream()).getReader()
  let buffer=''
  while(true){
   const chunk=await reader.read()
   if(chunk.done)throw Error('连接中断，请重新发送相同内容以确认存档')
   buffer+=chunk.value
   let pos
   while((pos=buffer.indexOf('\n\n'))>=0){
    const line=buffer.slice(0,pos)
    buffer=buffer.slice(pos+2)
    if(!line.startsWith('data: '))continue
    const packet=JSON.parse(line.slice(6))
    if(packet.result)return finish(packet.result)
    const {index,who,text}=packet.part
    if(last!==index){
     partial.parts.push({who,text:''})
     status.textContent='生成中 · 尚未结算'
     if(who)add('speaker',who)
     block=add(story.game?(who?'speech':'narration'):'bubble')
     last=index
    }
    partial.parts.at(-1)!.text+=text
    cacheDraft(story.id,partial)
    const chars=Array.from(text as string)
    const step=Math.max(1,Math.ceil(chars.length/90))
    for(let i=0;i<chars.length;i+=step){
     const follow=feed.scrollHeight-feed.clientHeight-feed.scrollTop<70
     block!.append(chars.slice(i,i+step).join(''))
     if(follow)feed.scrollTop=feed.scrollHeight
     if(!document.hidden)await new Promise(r=>setTimeout(r,10))
    }
   }
  }
 }catch(error){
  if(partial.parts.length){
   try{return finish(await adoptDraft(story,partial))}catch{}
   throw Error('回复暂存本机，重新打开存档可核对。联网后发送新消息会先同步本轮。')
  }
  throw error
 }finally{
  panel.hidden=false
  if(!saved&&partial.parts.length){
   const top=feed.scrollTop
   draft.innerHTML=draftMarkup(story,partial,true)
   panel.before(draft)
   feed.scrollTop=top
  }else draft.remove()
 }
}
