const traces=new Map<string,any>()
type Role={bonds?:Bond[],relation?:string,favor?:number,inner?:string,id:string,name:string,bio:string,hello:string,art:number}
import type {Memory} from '../game/memory.ts'
type Story={game?:Game,locked?:boolean,revision?:string,options?:string[],source?:string,memory:Memory,id:string,title:string,time:number,role:Role,lines:{role:string,content:string}[]}
const $=(s:string)=>document.querySelector(s) as HTMLElement
const modal=$('dialog') as HTMLDialogElement
const main=$('main')
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let state:{books:Book[],name:string,roles:Role[],stories:Story[]},page='home',waiting=false
let config={provider:'demo',model:''}
let settingsInfo:{saved:Record<string,string>,catalog:Record<string,string[]>}={saved:{},catalog:{}}
const labels:Record<string,string>={demo:'模拟模式',deepseek:'DeepSeek',openai:'OpenAI'}
const btn=(a:string,t:string,id='',primary=false)=>`<button type="button" data-a="${a}" data-id="${id}" class="${primary?'primary':''}">${t}</button>`
const row=(s:string)=>'<div class="row">'+s+'</div>'
const space='<span></span>'
const repeat=(n:number,f:(i:number)=>string)=>Array.from({length:n},(_,i)=>f(i)).join('')
async function api(action:string,data:object={}){
 const res=await fetch('/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const result=await res.json()
 if(result.error)throw Error(result.error)
 if(result.roles)state=result
 if(result.settings){
  settingsInfo=result.settings
  config={provider:result.settings.provider,model:result.settings.model}
 }
 if(result.active&&result.trace)traces.set(result.active,result.trace)
 if(action==='undo')traces.delete(result.active)
 return result
}
