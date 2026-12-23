import {readCompletion,type Emit} from './stream.ts'
import {validModel} from './settings.ts'
import {adjustmentTool} from '../game/turns.ts'
import type {Game} from '../game/books.ts'
import type {Memory} from '../game/memory.ts'
export function field(v:unknown,max=60){
 if(typeof v!=='string'||!v.trim()||v.length>max) throw Error('请检查必填内容和长度')
 return v.trim()
}
export function model(b:Record<string,string>,stored:()=>string,target?:{game?:Game,memory?:Memory}){
 const m=target?.memory
   return async(messages:{role:string,content:string}[],kind:string,turn:number,emit?:Emit)=>{
    const base=b.provider==='deepseek'?'https://api.deepseek.com':b.provider==='openai'?'https://api.openai.com/v1':''
    if(!base)throw Error('请选择服务商')
    validModel(b.provider,b.model)
    const key=field(b.key?.trim()||stored(),512),model=field(b.model,100)
    const tool=kind==='剧本'&&target?.game?adjustmentTool(target.game):undefined
    const response=await fetch(base+'/chat/completions',{method:'POST',redirect:'error',signal:AbortSignal.timeout(90000),headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model,messages,stream:!!emit,...(emit?{stream_options:{include_usage:true}}:{}),...tool,...(tool&&b.provider==='deepseek'?{thinking:{type:'disabled'}}:{})})})
    if(!response.ok)throw Error('API '+response.status+' · '+({401:'请检查密钥',402:'余额不足',429:'请求受限，请检查额度或稍后再试'}[response.status]||'请检查模型或服务状态'))
    const result=emit?await readCompletion(response,emit,tool?target?.game:undefined):await response.json()
    const u=result.usage
    const usage={turn,kind,model,input:u?.prompt_tokens??null,output:u?.completion_tokens??null}
    if(m&&kind!=='测试')m.usage.push(usage)
    if(tool){
     const calls=result.choices?.[0]?.message?.tool_calls
     if(!Array.isArray(calls)||calls.length!==1||calls[0]?.type!=='function'||calls[0].function?.name!==tool.tool_choice.function.name)throw Error('API 未按要求调用结算工具，本轮未保存')
     return {text:field(calls[0].function.arguments,100000),usage}
    }
    return {text:field(result.choices?.[0]?.message?.content,100000),usage}
   }
}
