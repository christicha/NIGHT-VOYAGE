import {randomUUID} from 'node:crypto'
import type {DatabaseSync} from 'node:sqlite'
import type {Script} from '../game/books.ts'

type Publication={publicId?:string}
export type Role=Publication & {inner?:string,id:string,name:string,bio:string,hello:string,art:number}
type Works={books:(Script & Publication)[],roles:Role[]}

export function visibility(item:Publication,choice:unknown){
 if(choice===undefined)return
 if(choice==='private')delete item.publicId
 else if(choice==='public')item.publicId??=randomUUID()
 else throw Error('请重新选择可见范围')
}

export function catalog(db:DatabaseSync){
 db.exec('CREATE TABLE IF NOT EXISTS publications(owner TEXT PRIMARY KEY, works TEXT NOT NULL)')
 function others(name:string):Works{
  const result:Works={books:[],roles:[]}
  for(const row of db.prepare('SELECT works FROM publications WHERE owner<>?').all(name)){
   const works=JSON.parse(String(row.works))
   result.books.push(...works.books)
   result.roles.push(...works.roles)
  }
  return result
 }
 function view(name:string,state:Works){
  const shared=others(name)
  const own=(item:Publication)=>({...item,owner:name,mine:true,visibility:item.publicId?'public':'private'})
  return {...state,name,books:[...state.books.map(own),...shared.books],roles:[...state.roles.map(own),...shared.roles]}
 }
 function save(name:string,state:Works){
  // Built-in actor IDs repeat across accounts. Publish references in a separate ID space.
  const shared=(item:Publication)=>({...item,id:item.publicId,owner:name,mine:false,visibility:'public'})
  const roles=state.roles.filter(r=>r.publicId).map(shared)
  const books=state.books.filter(b=>b.publicId).map(book=>{
   const cast=book.cast.map(id=>{
    const actor=state.roles.find(r=>r.id===id)
    if(!actor?.publicId)throw Error('请先将「'+(actor?.name||'未找到的角色')+'」公开，或将《'+book.title+'》设为私密。')
    return actor.publicId
   })
   const castBonds=Object.fromEntries(cast.map((id,i)=>[id,book.castBonds?.[book.cast[i]]]))
   return {...shared(book),cast,castBonds}
  })
  db.exec('BEGIN IMMEDIATE')
  try{
   db.prepare('UPDATE users SET data=? WHERE name=?').run(JSON.stringify(state),name)
   if(books.length||roles.length)db.prepare('INSERT OR REPLACE INTO publications VALUES(?,?)').run(name,JSON.stringify({books,roles}))
   else db.prepare('DELETE FROM publications WHERE owner=?').run(name)
   db.exec('COMMIT')
  }catch(error){db.exec('ROLLBACK');throw error}
 }
 return {view,others,save}
}
