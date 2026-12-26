import type {Game} from '../game/books.ts'

export type Fragment={who:string,text:string}
export function saveFragments(game:Game|undefined,raw:Fragment[]){
 const invalid=()=>Error('请检查缓存中的正文和人物')
 if(!Array.isArray(raw)||!raw.length||raw.length>150)throw invalid()
 const parts=raw.map(p=>{
  if(typeof p?.text!=='string'||typeof p.who!=='string'||(p.who&&!game?.actors.some(a=>a.name===p.who)))throw invalid()
  return {who:p.who,text:p.text}
 })
 const content=parts.map(p=>p.who?p.who+'：“'+p.text+'”':p.text).join(game?'\n':'').trim()
 if(!content||content.length>100000)throw invalid()
 if(game)game.scenes.push({place:game.scenes.at(-1)?.place||'剧情延续',parts,events:[]})
 return content
}
