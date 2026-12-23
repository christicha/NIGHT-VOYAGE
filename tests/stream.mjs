import {Script} from 'node:vm'
import assert from 'node:assert/strict'
Object.assign(process.env,{PORT:'3796',DATA_FILE:':memory:'})
const http=fetch
let calls=0,mode='ok',cookie=''
const scene={place:'雪夜',parts:[{who:'',text:'风雪❄️「}"」\n窗外'},{who:'沈照夜',text:'快走！'},{who:'林弥',text:'等等。'}],items:[],events:[
 {key:'灵力',delta:2,title:'修炼',detail:'恢复灵力'},
 {key:'沈照夜好感',delta:1,title:'相助',detail:'递出斗篷'}]}
global.fetch=async(url,options)=>{
 const body=JSON.parse(options.body)
 assert.equal(body.stream,true)
 calls++
 const packet=(delta,finish_reason=null)=>'data: '+JSON.stringify({choices:[{delta,finish_reason}]})+'\r\n\r\n'
 const raw=JSON.stringify(mode==='bad'?{...scene,unexpected:true}:scene)
 let wire=body.tools?raw.match(/.{1,9}/gu).map((args,i)=>packet({tool_calls:[{index:0,function:{name:i?'':'apply_stat_changes',arguments:args}}]})).join(''):packet({content:'你'})+packet({content:'好'})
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
 assert.ok((await post('chat',b)).error)
 assert.equal((await post('state')).stories[0].game.scenes.length,1)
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
assert.equal(plain.parts.map(p=>p.text).join(''),'你好')
// Run the shipped browser renderer against an actual local SSE response.
const js=await (await http('http://127.0.0.1:3796/app.js')).text()
const nodes=[]
function element(){
 const node={style:{},textContent:'',append(x){if(typeof x==='string')this.textContent+=x},remove(){}}
 nodes.push(node)
 return node
}
const ui={document:{querySelector:element,createElement:element,hidden:true},crypto,TextDecoderStream,
 fetch:(path,opts)=>http('http://127.0.0.1:3796'+path,{...opts,headers:{...opts.headers,cookie}}),
 input:{...b,revision:(await post('state')).stories.find(s=>s.id===id).revision}}
await new Script(js.slice(0,js.lastIndexOf("run(async()=>{await api('state')"))+
 "state={stories:[{id:input.id,game:true,revision:input.revision}]};api('chat',input)").runInNewContext(ui)
assert.deepEqual(nodes.filter(n=>n.className==='speaker').map(n=>n.textContent),['沈照夜','林弥'])
assert.deepEqual(nodes.filter(n=>n.className==='speech').map(n=>n.textContent),['快走！','等等。'])
assert.equal(nodes.find(n=>n.className==='narration').textContent,scene.parts[0].text)
console.log('SSE and receipts PASS')
process.exit(0)
