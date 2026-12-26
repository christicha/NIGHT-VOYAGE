import {design} from '../game/design.ts'
import {cast,people} from '../game/books.ts'
import {finishStory} from '../backend/longform.ts'
import {scores} from '../game/turns.ts'
import assert from 'node:assert/strict'
import {Script} from 'node:vm'
process.env.PORT='3799'
process.env.DATA_FILE=':memory:'
const real=fetch
let sceneFail='',director=''
let malformed=false,choicePrompt
let checked=false,failSummary=false,lastPayload
global.fetch=async(url,opts)=>{
 assert.equal(url,'https://api.deepseek.com/chat/completions')
 assert.equal(opts.headers.Authorization,'Bearer test')
 const payload=JSON.parse(opts.body)
 if(payload.model==='bad')return new Response('',{status:401})
 assert.equal(payload.model,'deepseek-flash')
 if(payload.messages[0].content.startsWith('根据剧本与玩家身份')){
  assert.match(payload.messages[1].content,/船员/)
  return Response.json({choices:[{message:{content:'["救援","探路","搜集线索","返航"]'}}]})
 }
 if(payload.messages[0].content.startsWith('你是小说取名师')){
  assert.match(payload.messages[1].content,/返航/)
  return Response.json({choices:[{message:{content:'["程星","林风","江岚","方宁"]'}}]})
 }
 if(/^(你是互动小说选项编辑|你是单聊回复助手)/.test(payload.messages[0].content)){
  choicePrompt=JSON.parse(payload.messages[1].content)
  return Response.json({choices:[{message:{content:malformed?'["A","A","B","C"]':'["追问","离开","接受","拒绝"]'}}],usage:{prompt_tokens:51,completion_tokens:20}})
 }
 if(payload.messages[0].content.startsWith('你是互动小说开场编辑')){
  const input=JSON.parse(payload.messages[1].content)
  assert.equal(input.故事设定,'荒芜的星球上只剩下一座灯塔。')
  return Response.json({choices:[{message:{content:input.开场草稿+'塔顶传来微弱的电流声。'}}]})
 }
 if(payload.messages[0].content.startsWith('你是互动小说的故事设定编辑')){
  assert.equal(payload.messages.length,2)
  assert.equal(payload.messages[1].content,'荒芜的星球上只剩下一座灯塔。')
  assert.equal(payload.tools,undefined)
  return Response.json({choices:[{message:{content:'守塔人每晚都收到来自海底的回信。'}}]})
 }
 if(payload.messages[0].content.startsWith('你是互动小说剧本设计师')){
  assert.match(payload.messages[1].content,/星球/)
  return Response.json({choices:[{message:{content:JSON.stringify({stats:[{key:'燃料',value:65},{key:'洞察',value:30}],traits:'测绘，飞行',origins:'领航员，医生',goal:'不应覆盖'})}}],usage:{prompt_tokens:30,completion_tokens:20}})
 }
 if(payload.messages[0].content.startsWith('你是长篇互动小说')){
  director=payload.messages[0].content
  const scene={place:'雪夜',parts:[{who:'',text:'飞船缓缓驶入港口。'.repeat(150)},{who:sceneFail==='actor'?'陌生人':'pilot',text:'看到灯光了吗？'},{who:'pilot',text:'该返航了。'}],events:[{title:'观察',detail:'看清灯塔',key:'视力',delta:sceneFail==='delta'?999:5},{title:'戒备',detail:'犹豫',key:'pilot好感',delta:-4}]}
  assert.equal(payload.tool_choice.function.name,'apply_stat_changes')
  if(payload.model==='deepseek-flash'||payload.tools)assert.equal(payload.thinking.type,'disabled')
  else assert.equal(payload.thinking,undefined)
  assert.deepEqual(payload.tools[0].function.parameters.properties.events.items.properties.key.enum,['视力','耐力','pilot好感','沈照夜好感'])
  if(sceneFail==='unknown')scene.events[1].key='隐藏属性'
  const tool={type:'function',function:{name:'apply_stat_changes',arguments:JSON.stringify(scene)}}
  const message=sceneFail==='text'?{content:JSON.stringify(scene)}:{content:null,tool_calls:sceneFail==='double'?[tool,tool]:[tool]}
  return Response.json({choices:[{message}],usage:{prompt_tokens:10,completion_tokens:20}})
 }
 if(payload.messages[0].content.startsWith('请为虚构角色')){
  assert.match(payload.messages[1].content,/草稿线索/)
  return Response.json({choices:[{message:{content:'我记得与你修好过飞船。'}}],usage:{prompt_tokens:120,completion_tokens:16}})
 }
 if(payload.messages[0].content.startsWith('你是剧情记录员')){
  if(failSummary)return new Response('',{status:429})
  return Response.json({choices:[{message:{content:'剧情摘要测试'}}],usage:{prompt_tokens:99,completion_tokens:5}})
 }
 lastPayload=payload
 if(payload.messages.length>1){
 assert.match(payload.messages[0].content,/pilot/)
 assert.equal(payload.messages.at(-1).role,'user')
 checked=true
 }
 return Response.json({choices:[{message:{content:'远航'.repeat(500)}}],usage:{prompt_tokens:123,completion_tokens:6}})
}
await import('../backend/api.ts')
const base='http://127.0.0.1:3799/'
let cookie=''
async function call(path,data={},status=200){
 if(['chat','retry'].includes(path)){
  const current=await call('state')
  data={requestId:crypto.randomUUID(),revision:current.stories.find(s=>s.id===data.id)?.revision,...data}
 }
 const r=await real(base+path,{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(data)})
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
 const json=await r.json()
 assert.equal(r.status,status,JSON.stringify(json))
 return json
}
try{
 {
 const manual=Array.from({length:4},(_,i)=>({name:'演员'+i,bio:'原设定'+i,inner:''}))
 const {patch}=await design({section:'people',world:'雪夜',locals:manual},[],false,async()=>({
  text:JSON.stringify({locals:manual.slice(0,3).reverse().map(a=>({...a,bio:'改写',inner:a.name+'的回忆'}))})
 }))
 assert.deepEqual(patch.locals.map(a=>a.bio),manual.map(a=>a.bio))
 assert.equal(patch.locals[0].inner,'演员0的回忆')
 assert.deepEqual(patch.locals[3],manual[3])
 const group=people(Array.from({length:20},(_,i)=>({name:'同行'+i,bio:'旅人'})))
 assert.equal(cast({cast:group.slice(0,8).map(a=>a.id),locals:group.slice(8)},group).length,20)
 const game={actors:manual,scenes:[{place:'河边',parts:[{who:'',text:'雨'}],events:[]}]}
 const history=[{role:'system',content:'讲故事'}]
 const out=await finishStory('雨',game,history,async()=>({text:JSON.stringify([{who:'演员0',text:'雪'.repeat(999)}])}),1)
 assert.ok(out.includes('雪'.repeat(999)))
 assert.equal(game.scenes.length,1)
 let attempts=0
 await assert.rejects(finishStory('雨',undefined,history,async()=>{attempts++;return {text:'……'}},1),/不足/)
 assert.equal(attempts,2)
 }
 const browserCode=await (await real(base+'app.js')).text()
 new Script(browserCode)
 const user={name:'A',password:'password123'}
 await call('register',user)
 const role=(await call('role',{name:'pilot',bio:'test',hello:'hello',art:1})).roles[0]
 assert.equal(role.inner,'')
 const demoInner=await call('inner',{...role,provider:'demo'})
 assert.equal(demoInner.text.match(/^#/gm).length,5)
 const generated=await call('inner',{...role,provider:'deepseek',model:'deepseek-flash',key:'test',inner:'草稿线索'})
 assert.equal(generated.usage.output,16)
 const written=generated.text+'我总给你留靠窗的位置。'
 await call('role',{...role,inner:written})
 await call('role',{...role,inner:'字'.repeat(3001)},400)
 const id=(await call('new',{id:role.id})).active
 await call('chat',{id,provider:'demo',text:'test'})
 const params={id,provider:'deepseek',key:'test',model:'deepseek-flash',text:'hi'}
 await call('test',params)
 await call('chat',{...params,model:'bad'},400)
 assert.equal((await call('state')).stories[0].lines.length,3)
 await call('chat',params)
 assert(checked)
 assert.match(lastPayload.messages[0].content,/亲身经历过的事.*修好过飞船.*靠窗的位置/s)
 await call('role',{...role,inner:'新版本'})
 assert.equal((await call('state')).stories[0].role.inner,written)
 await call('rename',{id,title:'saved'})
 await call('logout')
 await call('state',{},401)
 await call('register',{...user,name:'B'})
 await call('delete',{id},400)
 assert.equal((await call('state')).stories.length,0)
 await call('logout')
 const saved=(await call('login',user)).stories[0]
 assert.equal(saved.role.inner,written)
 assert.equal(saved.title,'saved')
 assert.equal(saved.game,undefined)
 assert.equal(lastPayload.tools,undefined)
 const oneToOne=new Script(browserCode.slice(0,browserCode.lastIndexOf("run(async()=>{await api('state')"))+`
 state=example
 page='actors';render()
 const rolesPage=main.innerHTML
 page=state.stories[0].id;render()
 const chatPage=main.innerHTML
 showChoices({...state.stories[0],options:['一','二','三','四']})
 ;[rolesPage,chatPage,main.innerHTML]`)
 const node={classList:{toggle(){}},querySelectorAll:()=>[],focus(){},innerHTML:''}
 const screens=oneToOne.runInNewContext({document:{querySelector:()=>node,querySelectorAll:()=>[]},example:await call('state')})
 assert.match(screens[0],/单独对话/)
 assert.match(screens[1],/发送消息/)
 assert.match(screens[1],/id="choices"/)
 assert.doesNotMatch(screens[1],/class="ledger"/)
 assert.equal(screens[2].match(/aria-label="编辑回复/g).length,4)
 assert.equal(screens[2].match(/data-index=/g).length,4)
 assert.equal(saved.lines[4].content,'远航'.repeat(500))
 assert.equal(saved.memory.rounds,50)
 assert.equal(saved.memory.usage[0].input,123)
 for(let i=3;i<=30;i++)await call('chat',{id,provider:'demo',text:i===3?'星桥初遇':'走路'+i})
 const current=async()=> (await call('state')).stories.find(x=>x.id===id)
 assert.equal((await current()).memory.notes[0].turn,30)
 const pref={id,rounds:2,interval:2,budget:64000,pin:'固定偏好',note:'手动摘要'}
 await call('memory',pref)
 await call('chat',{...params,text:'星桥初遇在哪里'})
 assert.equal(lastPayload.messages.length,6)
 assert.match(lastPayload.messages[0].content,/固定偏好.*手动摘要.*星桥初遇/s)
 await call('chat',params)
 assert.equal((await current()).memory.notes.at(-1).text,'剧情摘要测试')
 assert.equal((await current()).memory.usage.at(-1).input,99)
 const original=await current()
 const latest={...params,turn:32,revision:original.revision}
 await call('branch',{id,turn:29},400)
 await call('retry',{...latest,turn:31},400)
 await call('undo',{...latest,turn:31},400)
 await call('retry',{...latest,model:'bad'},400)
 assert.deepEqual(await current(),original)
 const retry=(await call('retry',latest)).stories[0]
 assert.equal(retry.id,id)
 assert.equal(retry.lines.length,65)
 assert.equal(retry.memory.usage.length,original.memory.usage.length+2)
 assert.doesNotMatch(lastPayload.messages[0].content,/剧情摘要测试/)
 assert.match(lastPayload.messages[0].content,/手动摘要/)
 await call('undo',latest,400)
 await call('undo',{id,turn:32,revision:retry.revision})
 const undone=await current()
 assert.equal(undone.lines.length,63)
 assert.equal(undone.memory.notes.at(-1).text,'手动摘要')
 assert.equal(undone.memory.pins.at(-1).text,'固定偏好')
 assert.deepEqual(undone.memory.usage,retry.memory.usage)
 await call('undo',{id,turn:31,revision:undone.revision},400)
 await call('retry',{...params,turn:31,revision:undone.revision},400)
 await call('chat',params)
 assert.equal((await current()).memory.notes.at(-1).turn,32)
 assert.equal((await call('state')).stories.length,1)
 await call('memory',{...pref,note:'剧情摘要测试',interval:1})
 failSummary=true
 await call('chat',params)
 assert.match(lastPayload.messages[0].content,/剧情摘要测试/)
 assert.match((await current()).memory.warning,/失败/)
 assert.equal((await current()).lines.length,67)
 failSummary=false
 await call('summary',params)
 assert.equal((await current()).memory.warning,'')
 await call('memory',{...pref,pin:'',note:'',interval:0})
 await call('chat',params)
 assert.doesNotMatch(lastPayload.messages[0].content,/固定偏好|剧情摘要测试/)
 await call('branch',{id,turn:100},400)
 const turn=((await current()).lines.length-1)/2
 const choices={...params,turn}
 const before=await current()
 await call('choices',choices)
 assert.equal(choicePrompt.角色视角的内心记忆,written)
 assert.deepEqual(choicePrompt.最新剧情.at(-1),['pilot',before.lines.at(-1).content])
 assert.deepEqual((await current()).options,['追问','离开','接受','拒绝'])
 assert.equal((await current()).memory.usage.at(-1).kind,'选项')
 malformed=true
 await call('choices',choices,400)
 assert.deepEqual((await current()).options,['追问','离开','接受','拒绝'])
 assert.deepEqual((await current()).lines,before.lines)
 await call('chat',{...params,text:'追问：你是从哪里来的？'})
 assert.equal((await current()).lines.at(-2).content,'追问：你是从哪里来的？')
 assert.equal((await current()).options,undefined)
 await call('choices',choices,400)
 const local={id,turn:turn+1,provider:'demo'}
 await call('choices',local)
 const first=(await current()).options
 assert.equal(new Set(first).size,4)
 await call('choices',local)
 assert.notDeepEqual((await current()).options,first)
 await call('delete',{id})
 const books=(await call('state')).books
 assert.equal(books.length,3)
 const book={...books[0],id:'',title:'返航',origins:'船员，医生',cast:[role.id,'moon'],stats:'视力=98，耐力=30'}
 await call('book',{...book,cast:[]},400)
 await call('book',{...book,stats:'力量=999'},400)
 const created=(await call('book',book)).books[0]
 const player={goal:'寻找航标',id:created.id,player:'云舟',age:22,gender:'女',background:'船员',trait:'观察'}
 assert.deepEqual(created.stats,[{key:'视力',value:98},{key:'耐力',value:30}])
 const firstNames=(await call('names',{...player,provider:'demo'})).names
 const secondNames=(await call('names',{...player,provider:'demo',exclude:firstNames})).names
 assert.equal(new Set([...firstNames,...secondNames]).size,8)
 assert.equal((await call('names',{...params,...player})).names.length,4)
 await call('book',{...book,stats:[{key:'A',value:2},{key:'A',value:3}]},400)
 await call('play',{...player,background:'未定义'},400)
 assert.equal((await call('goals',{...player,provider:'demo'})).goals.length,4)
 assert.equal((await call('goals',{...params,...player})).goals[0],'救援')
 assert.equal(created.goal,undefined)
 assert.equal(created.first,undefined)
 const opened=await call('play',player)
 assert.deepEqual(opened.stories[0].game.scenes[0].parts,[{who:'',text:created.opening}])
 assert.equal(opened.stories[0].game.book.goal,player.goal)
 const gameId=opened.active
 const read=async()=> (await call('state')).stories.find(s=>s.id===gameId)
 const baseState=scores((await read()).game)
 await call('book',{...created,title:'另一条船'})
 assert.equal((await read()).game.book.title,'返航')
 const sendGame={...params,id:gameId,text:'观察前方'}
 for(sceneFail of ['actor','delta','unknown','text','double']){
  await call('chat',sendGame,400)
  assert.deepEqual(scores((await read()).game),baseState)
 }
 sceneFail=''
 await call('chat',sendGame)
 assert.match(director,/云舟/)
 const firstRound=await read()
 assert.equal(scores(firstRound.game).视力,100)
 assert.equal(scores(firstRound.game).pilot好感,-4)
 assert.equal(firstRound.game.scenes[1].events[0].delta,2)
 await call('retry',{...sendGame,turn:1,revision:firstRound.revision})
 const replayed=await read()
 assert.deepEqual(scores(replayed.game),scores(firstRound.game))
 await call('undo',{id:gameId,turn:1,revision:replayed.revision})
 assert.deepEqual(scores((await read()).game),baseState)
 await call('chat',{id:gameId,text:'拒绝同行',provider:'demo'})
 const game=(await read()).game
 assert.equal(game.scenes[1].events.length,2)
 assert.equal(scores(game).pilot好感,-3)
 await call('logout')
 await call('login',user)
 assert.deepEqual((await read()).game,game)
 const view=new Script(browserCode.slice(0,browserCode.lastIndexOf('run(async()=>{await api(\'state\')'))+`
 state=example
 shelf()
 const home=main.innerHTML
 bookForm(state.books[0])
 const edit=modal.innerHTML
 enterBook(state.books[0])
 const enter=modal.innerHTML
 const item=state.stories[0]
 ;[home,edit,enter,line(item,2),profile(item.game)]`)
 const stub={showModal(){},innerHTML:''}
 const ui=view.runInNewContext({document:{querySelector:()=>stub},example:await call('state')})
 assert.match(ui[0],/创作剧本/)
 assert.match(ui[1],/添加专属人物/)
 assert.match(ui[1],/开局示例/)
 assert.doesNotMatch(ui[1],/name="(first|goal)"|首位演员/)
 assert.match(ui[2],/name="goal"/)
 assert.match(ui[1],/statRow/)
 assert.match(ui[2],/statTiles/)
 assert.match(ui[2],/推荐姓名/)
 assert.match(ui[2],/确认设定/)
 assert.match(ui[3],/class="speech"/)
 assert.match(ui[3],/本回合事件/)
 assert.match(ui[4],/云舟/)
 const outline={world:'荒芜的星球上只剩下一座灯塔。',section:'all',provider:'demo',cast:[]}
 const originalBooks=(await call('state')).books
 for(const opening of ['雨停了。','']){
  const result=await call('design',{...outline,...params,section:'plot',opening})
  assert.deepEqual(result.patch,{opening:opening+'塔顶传来微弱的电流声。'})
 }
 await call('polishWorld',{world:' ',provider:'demo'},400)
 assert.ok((await call('polishWorld',outline)).text.startsWith(outline.world))
 assert.deepEqual(await call('polishWorld',{...outline,...params,opening:'不应发送',locals:[{name:'隐藏人物'}]}),{text:'守塔人每晚都收到来自海底的回信。'})
 assert.deepEqual((await call('state')).books,originalBooks)
 const draft=(await call('design',outline)).patch
 assert.equal(draft.goal,undefined)
 assert.equal(draft.locals.length,2)
 assert.deepEqual(draft.assets[0],{key:'应急氧气瓶',value:'短时补充氧气'})
 const {assetPairs}=await import('../game/books.ts')
 assert.deepEqual(assetPairs('纸笔：记事，画图\n剑'),[{key:'纸笔',value:'记事，画图'},{key:'剑',value:''}])
 assert.equal(draft.stats[0].key,'氧气')
 const custom=(await call('design',{...outline,...params,section:'player'})).patch
 assert.equal(custom.goal,undefined)
 assert.equal(custom.stats[0].key,'燃料')
 assert.equal(draft.modes[0].key,'通讯中断')
 assert.equal(custom.traits[0].key,'测绘')
 assert.match(ui[1],/pairRow/)
 assert.match(ui[2],/name="gender"[^>]*><\/label>\s*<div class="picks">/)
 const spec={...outline,...draft,...custom,traits:[{key:'观察',value:'判断微小的航向变化'}],title:'灯塔',art:2}
 const prior=await call('state')
 const fresh=await call('book',spec)
 assert.deepEqual(fresh.roles,prior.roles)
 const localId=fresh.books[0].id
 const localRun=(await call('play',{...player,background:'医生',goal:'我的目标',id:localId,mode:'通讯中断'})).stories[0]
 assert.equal(localRun.game.actors.length,2)
 assert.equal(localRun.game.book.assets[0].value,'短时补充氧气')
 assert.equal(localRun.game.book.goal,'我的目标')
 assert.equal(scores(localRun.game)['季遥·默契'],5)
 assert.equal(scores(localRun.game)['林朔·警惕'],25)
 assert.equal(scores(localRun.game)['季遥·信任'],18)
 assert.equal(localRun.game.player.mode,'通讯中断')
 assert.equal(localRun.game.player.traitDetail,'判断微小的航向变化')
 const detail=(await call('preview',{id:localRun.id,provider:'demo',text:'前进'})).trace.messages[0].content
 assert.match(detail,/判断微小的航向变化/)
 assert.match(detail,/无法向外发送求救信息/)
 await call('book',{...spec,traits:[...spec.traits,...spec.traits]},400)
 const result=(await call('chat',{id:localRun.id,provider:'demo',text:'坦白'})).stories[0]
 assert.equal(scores(result.game)['季遥·信任'],22)
 await call('book',{...spec,locals:[...draft.locals,draft.locals[0]]},400)
 const mixed=await call('book',{...spec,cast:['moon'],castBonds:{moon:[{key:'敌意',value:22,meaning:'愈高愈敌视'}]}})
 const multi=(await call('play',{...player,background:'医生',id:mixed.books[0].id})).stories[0].game
 assert.equal(multi.actors.length,3)
 assert.equal(scores(multi)['沈照夜·敌意'],22)
 assert.equal(scores(multi)['沈照夜好感'],undefined)
 const {direction,adjustmentTool}=await import('../game/turns.ts')
 assert.match(direction(multi),/愈高愈敌视/)
 assert.ok(adjustmentTool(multi).tools[0].function.parameters.properties.events.items.properties.key.enum.includes('沈照夜·敌意'))
 assert.doesNotMatch(ui[2],/<select|<datalist/)
 assert.match(ui[2],/type="radio" required name="background"/)
 const {inventory}=await import('../game/journal.ts')
 const item=inventory(game).find(x=>x.delta)
 const ledger=async(data)=>call('ledger',{id:gameId,revision:(await read()).revision,...data})
 await ledger({action:'edit',turn:1,index:0,title:'修改后',detail:'灯塔出现了',effect:'检查航线',person:'pilot',status:'未解决',priority:'关键',category:'发现'})
 await ledger({action:'pin',actor:game.actors[0].id})
 assert.equal((await read()).game.actors[0].pinned,true)
 await ledger({action:'contact',actor:{name:'副手',bio:'同行者',bonds:[{key:'警觉',value:18}]}})
 const preview=await call('preview',{id:gameId,text:'查看灯塔',provider:'deepseek',model:'deepseek-flash'})
 assert.match(preview.trace.messages[0].content,/检查航线/)
 assert.match(preview.trace.messages[0].content,/副手·警觉/)
 assert.match(preview.trace.messages[0].content,/随身补给/)
 assert.equal(preview.trace.messages.at(-1).content,'查看灯塔')
 const acted=await call('chat',{id:gameId,item:item.id,provider:'demo'})
 assert.equal(acted.trace.source.includes('未发送'),true)
 assert.ok(!inventory((await read()).game).some(x=>x.id===item.id))
 await call('undo',{id:gameId,turn:2,revision:(await read()).revision})
 assert.ok(inventory((await read()).game).some(x=>x.id===item.id))
 const value=scores((await read()).game)[item.key]
 await ledger({action:'direct',item:item.id})
 assert.equal(scores((await read()).game)[item.key],Math.min(100,value+5))
 await ledger({action:'hide',turn:1,index:0})
 assert.doesNotMatch((await call('preview',{id:gameId,text:'新问题',provider:'demo'})).trace.messages[0].content,/检查航线/)
 const sel={provider:'deepseek',model:'deepseek-flash'}
 const settings=(await call('settings',{...sel,key:'test'})).settings
 assert.deepEqual(settings.catalog.deepseek,['deepseek-flash','deepseek-v4-pro'])
 assert.equal(settings.saved.deepseek,sel.model)
 assert.equal(JSON.stringify(settings).includes('test'),false)
 await call('logout')
 await call('login',{name:'B',password:user.password})
 await call('test',sel,400)
 await call('logout')
 assert.equal((await call('login',user)).settings.provider,'deepseek')
 await call('test',sel)
 await call('settings',{...sel,model:'deepseek-v4-pro',key:''})
 assert.equal((await call('state')).settings.model,'deepseek-v4-pro')
 await call('settings',{provider:'demo'})
 assert.equal((await call('state')).settings.saved.deepseek,'deepseek-v4-pro')
 await call('settings',sel)
 await call('settings',{...sel,model:'bad'},400)
 await call('forget',{provider:'deepseek'})
 assert.equal((await call('state')).settings.provider,'demo')
 await call('test',sel,400)
 console.log('PASS')
 process.exit(0)
}catch(e){console.error(e);process.exit(1)}
