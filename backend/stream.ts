import type {Game} from '../game/books.ts'
export type Emit=(part:{who:string,text:string,index:number})=>void
const invalid=()=>Error('API 流式回复不完整，本轮未结算，请重试')

// Only preview complete objects directly inside the root parts array.
// Ignore braces and escaped quotes inside JSON strings.
function preview(game:Game,emit:Emit){
 let depth=0,quoted=false,escaped=false,start=-1,parts=false,offset=0,index=0
 return (raw:string)=>{
  for(;offset<raw.length;offset++){
   const c=raw[offset]
   if(quoted){
    if(escaped)escaped=false
    else if(c==='\\')escaped=true
    else if(c==='"')quoted=false
   }else if(c==='"')quoted=true
   else if(c==='{'||c==='['){
    if(depth===1&&c==='[')parts=/"parts"\s*:\s*$/.test(raw.slice(0,offset))
    if(parts&&depth===2&&c==='{')start=offset
    depth++
   }else if(c==='}'||c===']'){
    depth--
    if(depth===1)parts=false
    if(parts&&depth===2&&start>=0){
     const {who,text}=JSON.parse(raw.slice(start,offset+1))
     if(index>=50||typeof text!=='string'||!text.trim()||text.length>3000||
        (who!==''&&!game.actors.some(a=>a.name===who)))throw invalid()
     emit({who,text:text.trim(),index:index++})
     start=-1
    }
   }
  }
 }
}
export async function readCompletion(response:Response,emit:Emit,game?:Game){
 const scan=game?preview(game,emit):undefined
 let buffer='',text='',name='',usage,finished=false
 const reader=response.body!.pipeThrough(new TextDecoderStream()).getReader()
 try{
  while(true){
   const chunk=await reader.read()
   if(chunk.done)throw invalid()
   buffer+=chunk.value
   let pos
   while((pos=buffer.indexOf('\n'))>=0){
    const line=buffer.slice(0,pos).trim()
    buffer=buffer.slice(pos+1)
    if(!line.startsWith('data:'))continue
    const data=line.slice(5).trim()
    if(data==='[DONE]'){
     if(!finished||!text.trim()||(game&&name!=='apply_stat_changes'))throw invalid()
     return {usage,choices:[{message:game?{tool_calls:[{type:'function',function:{name,arguments:text}}]}:{content:text}}]}
    }
    const packet=JSON.parse(data)
    if(packet.error)throw invalid()
    if(packet.usage)usage=packet.usage
    const choice=packet.choices?.[0]
    if(!choice)continue
    const d=choice.delta||{}
    if(choice.finish_reason){
     if(!['stop','tool_calls'].includes(choice.finish_reason))throw invalid()
     finished=true
    }
    if(scan){
     for(const call of d.tool_calls||[]){
      if(call.index!==0||(call.type&&call.type!=='function'))throw invalid()
      name+=call.function?.name??''
      text+=call.function?.arguments??''
      if(text.length>100000)throw invalid()
      if(name==='apply_stat_changes')scan(text)
     }
    }else if(d.content){
     if(typeof d.content!=='string'||text.length+d.content.length>100000)throw invalid()
     text+=d.content
     emit({who:'',text:d.content,index:0})
    }
   }
   if(buffer.length>500000)throw invalid()
  }
 }catch{throw invalid()}finally{await reader.cancel().catch(()=>{})}
}
