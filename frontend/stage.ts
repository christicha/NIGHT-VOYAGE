function eventList(scene:Scene){
 return [...scene.events,...(scene as any).bonus||[]].map(e=>`<div class="change"><strong class="${e.delta<0?'loss':'gain'}">${esc(e.key)} ${e.after-e.delta} → ${e.after}（${e.delta>0?'+':''}${e.delta}）</strong><b>${e.deleted?'事件记录已删除':esc(e.title)}</b><p>${e.deleted?'':esc(e.detail)}</p></div>`).join('')
}
function line(s:Story,i:number){
 const l=s.lines[i]
 const notice='<small>已保留中断前的回复 · 已计入上下文</small>'
 if(!s.game||i%2)return `<div class="bubble ${i%2?'me':''}">${esc(l.content)}</div>`+(l.partial?notice:'')
 const scene=s.game.scenes[i/2]
 const gained=((scene as any).items||[]).map((x:any)=>'<p>◇ 获得资产 · '+esc(x.name)+'</p>').join('')
 return `<section class="scene"><small>${i?'第 '+i/2+' 回合　/　':''}${esc(scene.place)}</small>
 ${scene.parts.map(p=>p.who?`<div class="speaker">${esc(p.who)}</div><div class="speech">${esc(p.text)}</div>`:`<div class="narration">${esc(p.text)}</div>`).join('')}
 ${l.partial?notice+'<small> · 未结算事件</small>':''}
 ${i&&(!l.partial||scene.bonus?.length)?'<div class="settle"><small>本回合事件　·　'+scene.events.length+'</small>'+eventList(scene)+gained+'</div>':''}</section>`
}
let tabIndex=0
function profile(g:Game){
 const p=g.player
 const values=new Map<string,number>()
 for(const {key,value} of g.book.stats)values.set(key,value)
 const fields=(a:Role)=>(a.bonds||[{key:'好感',value:a.favor??0}]).map(x=>({...x,field:a.name+(x.key==='好感'?'':'·')+x.key}))
 for(const a of g.actors)for(const x of fields(a))values.set(x.field,x.value)
 for(const scene of g.scenes)for(const e of [...scene.events,...(scene as any).bonus||[]])values.set(e.key,e.after)
 const meter=(key:string)=>`<div class="meter"><b>${esc(key)}</b><i>${values.get(key)}</i><progress max="100" value="${Math.abs(values.get(key)!)}"></progress></div>`
 const names=g.actors.flatMap(a=>fields(a).map(x=>x.field))
 const panels=[
 [...values.keys()].filter(x=>!names.includes(x)).map(meter).join('')+'<h4>身份背景</h4><p>'+esc(p.background)+'</p><h4>特长</h4><p>'+esc([p.trait,p.traitDetail].filter(Boolean).join(' · '))+'</p>',
 contacts(g,fields,meter),
 '<h4>当前目标</h4><p>'+esc(g.book.goal)+'</p><h4>世界观</h4><p>'+esc(g.book.world)+'</p><h4>开局规则</h4><p>'+esc([p.mode||'默认',p.modeDetail].filter(Boolean).join(' · '))+'</p>',
 eventsView(g),
 assetsView(g)
 ]
 return `<section class="ledger"><small>主角档案　/　${g.scenes.length-1} 回合</small><h2>${esc(p.name)}</h2><p>${p.age} 岁　·　${esc(p.gender)}</p><div class="tabs">${['属性','人脉','目标','事件','资产'].map((label,i)=>btn('panel',label,String(i),i===tabIndex)).join('')}</div><div class="sheet">${panels[tabIndex]}</div></section>`
}
function render(){
 $('#user').textContent=state.name?state.name.slice(0,6):'登录'
 $('#mode').textContent=labels[config.provider]
 document.querySelectorAll('nav button').forEach(el=>el.classList.toggle('selected',el.getAttribute('data-a')===page))
 const s=state.stories.find(x=>x.id===page)
 main.classList.toggle('playing',!!s?.game)
 if(page==='home')return shelf()
 if(s){
 main.innerHTML=`<section class="chat">${row(btn('saves','‹ 存档')+'<b>'+esc(s.title)+'</b>'+space+btn('api',labels[config.provider]))}
 <div class="metrics">${btn('memory','✧ 故事记忆',s.id)}${btn('inspect','上下文')}${btn('usage','Token 用量',s.id)}<span>已存 ${(s.lines.length-1)/2} 轮 · 上下文 ≤ ${s.memory.rounds} 轮 · ${s.memory.interval?'每 '+s.memory.interval+' 轮总结':'自动总结已关'}</span></div>
 <p>${esc(s.game?.book.title||s.role.name)} · ${config.provider==='demo'?'模拟回复与摘录':esc(config.model)+' · 正文至少 1000 字，过短会自动续写，最多额外调用两次'} · 仅最新一轮可撤回或重生成</p>
 ${s.memory.warning?'<output>'+esc(s.memory.warning)+'</output>':''}
 <div class="feed">${s.lines.map((l,i)=>line(s,i)+(i%2?'':`<div class="checkpoint">${i?'第 '+i/2+' 轮':'开场'} ${i>0&&i===s.lines.length-1&&!s.locked?btn('undo','撤回本轮',String(i/2))+btn('retry','重新生成',String(i/2)):''}</div>`)).join('')}<section id="choices"></section></div>
 <form id="chat">${row('<textarea name="text" required maxlength="3000" rows="2" placeholder="'+(s.game?'输入你的行动或对白…':'发送消息…')+'"></textarea><button class="primary">发送 ↑</button>')}</form></section>`
 if(s.game)main.insertAdjacentHTML('beforeend',profile(s.game))
 const drafts=localDrafts(s.id).filter(d=>{
  if(!d.requestId||!s.lines.some(l=>l.requestId===d.requestId))return true
  forgetDraft(s.id,d.id)
  return false
 })
 if(drafts.length)$('#choices').insertAdjacentHTML('beforebegin',drafts.map((d,i)=>draftMarkup(s,d,i===drafts.length-1)).join(''))
 placeReply()
 if(drafts.length)$('.feed .partial:last-of-type')?.scrollIntoView({block:'nearest'})
 if(s.options&&s.source===choiceSource())showChoices(s)
 if(!s.game)$('#chat textarea').focus({preventScroll:true})
 }else if(page==='saves'){
 main.innerHTML='<small>ARCHIVE</small><h1>我的存档</h1>'+(state.stories.length?[...state.stories].sort((a,b)=>b.time-a.time).map(x=>`<div class="panel row"><span><b>${esc(x.title)}</b><br><time>${x.game?'剧本':'单聊'} · ${esc(x.game?.book.title||x.role.name)} · ${(x.lines.length-1)/2} 轮 · ${new Date(x.time).toLocaleString()}</time></span>${btn('rename','改名',x.id)+btn('delete','删除',x.id)+btn('open','继续',x.id,true)}</div>`).join(''):'<p>还没有存档，选择一个剧本开始吧。</p>'+btn('home','浏览剧本'))
 }else{
 main.innerHTML=`<small>✦　NIGHT VOYAGE</small>${row('<h1>角色库</h1>'+space+btn('role','＋ 创建角色','',true))}<p>可以直接与角色聊天，也可以邀请他们出演剧本。每次新对话都会独立存档。</p>${workTabs()}<div class="grid">${state.roles.filter(inShelf).map(r=>`<article>${art(r.art,r.id)}<div class="pad">${credit(r)}<h2>${esc(r.name)}</h2><p>${esc(r.bio)}</p>${row(btn('new','单独对话',r.id,true)+manage(r,'role'))}</div></article>`).join('')}</div>`
 }
}
