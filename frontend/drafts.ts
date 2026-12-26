type LocalDraft={
 id:string,time:number,turn:number,input:string,requestId?:string,revision?:string,
 parts:{who:string,text:string}[]
}
const memoryDrafts=new Map<string,LocalDraft>()
function draftPrefix(storyId:string){
 return 'night:partial:'+JSON.stringify([state.name,storyId])+':'
}
function cacheDraft(storyId:string,d:LocalDraft){
 const key=draftPrefix(storyId)+d.id
 try{
  localStorage.setItem(key,JSON.stringify(d))
  memoryDrafts.delete(key)
 }catch{memoryDrafts.set(key,d)}
}
function localDrafts(storyId:string){
 const prefix=draftPrefix(storyId)
 const found=new Map<string,LocalDraft>()
 try{
  for(let i=0;i<localStorage.length;i++){
   const key=localStorage.key(i)
   if(!key?.startsWith(prefix))continue
   try{
    const d=JSON.parse(localStorage.getItem(key)!)
    if(typeof d?.id==='string'&&/^[0-9-]+$/.test(d.id)&&key===prefix+d.id&&
       typeof d.input==='string'&&Number.isInteger(d.turn)&&Number.isFinite(d.time)&&
       Array.isArray(d.parts)&&d.parts.every((p:any)=>typeof p?.who==='string'&&typeof p.text==='string'))found.set(key,d)
   }catch{}
  }
 }catch{}
 for(const [key,d] of memoryDrafts)if(key.startsWith(prefix))found.set(key,d)
 return [...found.values()].sort((a,b)=>a.time-b.time)
}
function forgetDraft(storyId:string,id:string){
 const key=draftPrefix(storyId)+id
 memoryDrafts.delete(key)
 try{localStorage.removeItem(key)}catch{}
}
function canAdopt(s:Story,d:LocalDraft){
 return d.turn===(s.lines.length+1)/2&&!!d.input.trim()&&(!d.requestId||d.revision===s.revision)
}
async function adoptDraft(s:Story,d:LocalDraft){
 const result=await api('adopt',{id:s.id,text:d.input,turn:d.turn,parts:d.parts,revision:d.requestId?d.revision:s.revision,requestId:d.requestId||d.id})
 forgetDraft(s.id,d.id)
 edits.delete(s.id)
 return result
}
function draftMarkup(s:Story,d:LocalDraft,open=false){
 const temporary=memoryDrafts.has(draftPrefix(s.id)+d.id)
 const body=d.parts.map(p=>p.who?'<div class="speaker">'+esc(p.who)+'</div><div class="speech">'+esc(p.text)+'</div>':
  '<div class="'+(s.game?'narration':'bubble')+'">'+esc(p.text)+'</div>').join('')
 return '<details class="partial" '+(open?'open':'')+'><summary>未确认保存 · 第 '+d.turn+' 轮 · '+new Date(d.time).toLocaleString()+'</summary>'+
  '<p>'+(temporary?'本机存储不可用，刷新前请复制。':'本机缓存。')+(canAdopt(s,d)?'下一次发送前会同步到存档和上下文。多份缓存请先选一份。不需要可删除。':'请核对最新存档，已保存的回合不会被覆盖。')+'</p>'+
  (d.input?'<div class="bubble me">'+esc(d.input)+'</div>':'')+body+
  row((canAdopt(s,d)?btn('adoptPartial','作为本轮回复',d.id,true):'')+btn('copyPartial','复制正文',d.id)+btn('deletePartial','删除草稿',d.id))+'</details>'
}
