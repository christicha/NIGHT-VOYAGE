// A retry after a lost response must reuse the same receipt.
const pendingTurns=new Map<string,{body:string,id:string}>()
async function streamTurn(action:string,data:any){
 const story=state.stories.find(s=>s.id===data.id)!
 const body=JSON.stringify({...data,revision:story.revision})
 const key=action+story.id
 const prev=pendingTurns.get(key)
 const requestId=prev?.body===body?prev.id:crypto.getRandomValues(new Uint32Array(4)).join('-')
 pendingTurns.set(key,{body,id:requestId})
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
  if(!res.headers.get('Content-Type')?.includes('text/event-stream'))return await res.json()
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
    if(packet.result)return packet.result
    const {index,who,text}=packet.part
    if(last!==index){
     status.textContent='生成中 · 尚未结算'
     if(who)add('speaker',who)
     block=add(story.game?(who?'speech':'narration'):'bubble')
     last=index
    }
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
 }finally{draft.remove();panel.hidden=false}
}
