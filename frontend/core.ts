const traces=new Map<string,any>()
type Work={mine?:boolean,owner?:string,visibility?:'private'|'public',id:string}
let scope='all'
function inShelf(w:Work){
 return !state.name||scope==='all'||(scope==='mine'?w.mine:w.visibility==='public')
}
function workTabs(){
 if(!state.name)return ''
 return '<div class="workTabs">'+Object.entries({all:'全部',mine:'我的',public:'公开'}).map(([key,label])=>
  '<button data-a="shelf" data-id="'+key+'" aria-pressed="'+(scope===key)+'">'+label+'</button>').join('')+'</div>'
}
function credit(w:Work){
 if(!state.name)return ''
 return '<div class="credit"><span class="'+(w.visibility==='public'?'published':'')+'">'+(w.visibility==='public'?'公开':'私密')+'</span>'+ (w.mine?'我的作品':'作者 · '+esc(w.owner||''))+'</div>'
}
function manage(w:Work,kind:'book'|'role'){
 return w.mine?btn(kind,'编辑',w.id)+btn(kind==='book'?'removeBook':'removeRole','删除',w.id):''
}
function sharing(w:Work|undefined,book:boolean){
 return '<div class="sharing"><b>可见范围</b>'+choices('visibility',['私密 · 仅自己','公开 · 所有用户'],w?.visibility||'private',['private','public'])+
 '<small>公开后，其他用户可查看'+(book?'剧本设定和专属人物资料并独立开局。引用的角色须先公开。':'角色设定和内心记忆并独立聊天。')+' 你的存档始终私密，收回公开不会删除已有存档。</small></div>'
}
type Role=Work & {bonds?:Bond[],relation?:string,favor?:number,inner?:string,id:string,name:string,bio:string,hello:string,art:number}
import type {Memory} from '../game/memory.ts'
type Story={game?:Game,locked?:boolean,revision?:string,options?:string[],source?:string,memory:Memory,id:string,title:string,time:number,role:Role,lines:{role:string,content:string,partial?:boolean,requestId?:string}[]}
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
 const result=['chat','retry'].includes(action)?await streamTurn(action,data):
  await (await fetch('/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})).json()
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
