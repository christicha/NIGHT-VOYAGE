import type {Game} from '../game/books.ts'
import {prose} from '../game/turns.ts'
import type {model} from './model.ts'

const count=(text:string)=>text.match(/[\p{L}\p{N}]/gu)?.length??0

// Continue the same turn without giving the model a second settlement tool.
export async function finishStory(reply:string,game:Game|undefined,messages:{role:string,content:string}[],
 ask:ReturnType<typeof model>,turn:number,emit?:(part:unknown)=>void){
 const scene=game?.scenes.at(-1)
 const length=()=>count(scene?scene.parts.map(p=>p.text).join(''):reply)
 for(let attempt=0;length()<1000&&attempt<2;attempt++){
  const format=scene?'仅返回 JSON 数组，每段为 {"who":"已有演员姓名或空字符串","text":"正文"}。旁白用空字符串。':'只输出续写正文，分段自然。'
  const prompt='本轮已写'+length()+'字。紧接末段再写至少'+(1300-length())+'个汉字。以人物反应、线索和场景变化推进，不复述，不替玩家行动，不新增结算。'+format
  const system=messages[0].content.replace(/必须调用一次 apply_stat_changes.*?以下是剧本资料：/s,'以下是剧本资料：')
  const result=await ask([{role:'system',content:system+'\n续写时遵循最后一条格式要求。'},...messages.slice(1),
   {role:'assistant',content:scene?JSON.stringify(scene.parts):reply},{role:'user',content:prompt}],'续写',turn)
  if(!scene){
   const text='\n\n'+result.text
   reply+=text
   emit?.({index:0,who:'',text})
   continue
  }
  try{
   const parts=JSON.parse(result.text.replace(/^```(?:json)?\s*|\s*```$/gi,''))
   if(!Array.isArray(parts)||!parts.length||parts.length>50)throw Error()
   for(const {who,text} of parts){
    if((who!==''&&!game!.actors.some(a=>a.name===who))||typeof text!=='string'||!text.trim()||text.length>3000)throw Error()
    const part={who,text:text.trim()}
    scene.parts.push(part)
    emit?.({...part,index:scene.parts.length-1})
   }
  }catch{throw Error('API 续写格式错误，本轮未保存，请重试')}
 }
 if(length()<1000)throw Error('API 续写后正文仍不足 1000 字，本轮未保存，请重试')
 return scene?prose(scene):reply
}
