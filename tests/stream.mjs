import {Script} from 'node:vm'
import assert from 'node:assert/strict'
Object.assign(process.env,{PORT:'3796',DATA_FILE:':memory:'})
const http=fetch
let calls=0,mode='ok',cookie=''
const scene={place:'雪夜',parts:[{who:'',text:'风雪❄️「}"」\n窗外'.repeat(250)},{who:'沈照夜',text:'快走！'},{who:'林弥',text:'等等。'}],items:[],events:[
 {key:'灵力',delta:2,title:'修炼',detail:'恢复灵力'},
 {key:'沈照夜好感',delta:1,title:'相助',detail:'递出斗篷'}]}
global.fetch=async(url,options)=>{
 const body=JSON.parse(options.body)
 assert.equal(body.stream,true)
 calls++
 const packet=(delta,finish_reason=null)=>'data: '+JSON.stringify({choices:[{delta,finish_reason}]})+'\r\n\r\n'
 const raw=JSON.stringify(mode==='bad'?{...scene,unexpected:true}:scene)
 let wire=body.tools?raw.match(/.{1,9}/gu).map((args,i)=>packet({tool_calls:[{index:0,function:{name:i?'':'apply_stat_changes',arguments:args}}]})).join(''):packet({content:'你'})+packet({content:'好'.repeat(999)})
 wire+=packet({},body.tools?'tool_calls':'stop')
 if(mode!=='cut')wire+='data: [DONE]\n\n'
 const bytes=new TextEncoder().encode(wire)
 return new Response(new ReadableStream({start(c){
  for(let i=0;i<bytes.length;i+=17)c.enqueue(bytes.slice(i,i+17))
  c.close()
 }}))
}
await import('../server.ts')
async function post(path,data={},status=200){
 const r=await http('http://127.0.0.1:3796/'+path,{method:'POST',headers:{cookie,'Content-Type':'application/json',Accept:'text/event-stream'},body:JSON.stringify(data)})
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
 assert.equal(r.status,status)
 if(!r.headers.get('content-type').includes('event-stream'))return r.json()
 const events=(await r.text()).split('\n\n').filter(x=>x.startsWith('data: ')).map(x=>JSON.parse(x.slice(6)))
 const {result}=events.pop()
 return {...result,parts:events.map(x=>x.part)}
}
await post('register',{name:'stream',password:'testpass'})
const {active:id}=await post('play',{id:'bell',goal:'回家',player:'阿雨',gender:'女',age:23,background:'山门弟子',trait:'听风'})
const b={id,text:'出发',provider:'deepseek',key:'test',model:'deepseek-flash',requestId:crypto.randomUUID()}
for(mode of ['bad','cut']){
 const session=await post('play',{id:'bell',goal:'回家',player:'阿雨',gender:'女',age:23,background:'山门弟子',trait:'听风'})
 const req={...b,id:session.active,requestId:crypto.randomUUID()}
 const story=(await post('chat',req)).stories[0]
 assert.equal(story.lines.at(-1).partial,true)
 assert.deepEqual(story.game.scenes[1].events,[])
 assert.deepEqual(story.game.scenes[1].parts,scene.parts)
 assert.equal((await post('adopt',req)).replayed,true)
 const preview=await post('preview',{...req,text:'后来呢'})
 assert.deepEqual(preview.trace.messages.slice(-3,-1),story.lines.slice(-2).map(({role,content})=>({role,content})))
 await post('delete',{id:session.active})
}
mode='ok'
const first=await post('chat',b)
assert.deepEqual(first.parts,scene.parts.map((p,index)=>({...p,index})))
assert.equal(first.stories[0].game.scenes[1].events[0].after,47)
assert.equal((await post('chat',b)).replayed,true)
await post('chat',{...b,text:'换一个'},409)
await post('chat',{...b,requestId:crypto.randomUUID()},409)
assert.equal(calls,3)
const retry={...b,requestId:crypto.randomUUID(),revision:first.stories[0].revision,turn:1}
assert.equal((await post('retry',retry)).stories[0].game.scenes.length,2)
assert.equal((await post('retry',retry)).replayed,true)
const chat=await post('new',{id:'moon'})
const plain=await post('chat',{...b,id:chat.active,requestId:crypto.randomUUID()})
assert.equal(plain.parts.map(p=>p.text).join(''),'你'+'好'.repeat(999))
const cached={id:chat.active,revision:plain.stories[0].revision,text:'问路',parts:[{who:'',text:'山路在北边'}],requestId:crypto.randomUUID(),turn:2}
assert.equal((await post('adopt',cached)).stories[0].lines.at(-1).content,'山路在北边')
assert.equal((await post('adopt',cached)).replayed,true)
assert.equal((await post('preview',{id:chat.active,text:'继续',provider:'demo'})).trace.messages.at(-2).content,'山路在北边')
// Run the shipped browser renderer against an actual local SSE response.
const js=await (await http('http://127.0.0.1:3796/app.js')).text()
const nodes=[]
function element(){
 const node={style:{},textContent:'',append(x){if(typeof x==='string')this.textContent+=x},remove(){},before(){}}
 nodes.push(node)
 return node
}
const ui={document:{querySelector:element,createElement:element,hidden:true},crypto,TextDecoderStream,
 fetch:(path,opts)=>http('http://127.0.0.1:3796'+path,{...opts,headers:{...opts.headers,cookie}}),
 input:{...b,revision:(await post('state')).stories.find(s=>s.id===id).revision}}
const cache=new Map()
ui.localStorage={get length(){return cache.size},key:i=>[...cache.keys()][i],getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)}
const client=js.slice(0,js.lastIndexOf("run(async()=>{await api('state')"))+
 "state={name:'stream',stories:[{id:input.id,game:true,lines:[{}],revision:input.revision}]};"
const send=new Script(client+"api('chat',input)")
mode='cut'
await assert.rejects(send.runInNewContext({...ui,fetch:async path=>{
 if(path==='/adopt')throw Error('offline')
 return new Response(scene.parts.map((p,index)=>'data: '+JSON.stringify({part:{...p,index}})+'\n\n').join(''),{headers:{'content-type':'text/event-stream'}})
}}))
assert.ok(nodes.some(n=>n.innerHTML?.includes('未确认保存')))
assert.equal(cache.size,1)
const recovered=new Script(client+"localDrafts(input.id)").runInNewContext({...ui})
assert.deepEqual(JSON.parse(JSON.stringify(recovered[0].parts)),scene.parts)
assert.equal(new Script(client+"state.name='other';localDrafts(input.id).length").runInNewContext({...ui}),0)
nodes.length=0
mode='ok'
new Script(client+"forgetDraft(input.id,localDrafts(input.id)[0].id)").runInNewContext({...ui})
await send.runInNewContext({...ui})
assert.equal(cache.size,0)
assert.deepEqual(nodes.filter(n=>n.className==='speaker').map(n=>n.textContent),['沈照夜','林弥'])
assert.deepEqual(nodes.filter(n=>n.className==='speech').map(n=>n.textContent),['快走！','等等。'])
assert.equal(nodes.find(n=>n.className==='narration').textContent,scene.parts[0].text)
console.log('SSE and receipts PASS')
process.exit(0)
