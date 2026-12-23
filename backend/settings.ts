import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import type {DatabaseSync} from 'node:sqlite'

const catalog:Record<string,string[]>={
 deepseek:['deepseek-flash','deepseek-v4-pro'],
 openai:['gpt-4o-mini','gpt-4.1-mini']
}
export function validModel(provider:string,id:string){
 if(!Object.hasOwn(catalog,provider)||!catalog[provider].includes(id))throw Error('请选择列表中的模型')
}
type Selection={provider:string,model:string,key?:string}
export function preferences(db:DatabaseSync,file:string){
 db.exec(`CREATE TABLE IF NOT EXISTS ai_keys(owner TEXT,provider TEXT,model TEXT,secret BLOB NOT NULL,PRIMARY KEY(owner,provider));
 CREATE TABLE IF NOT EXISTS ai_current(owner TEXT PRIMARY KEY,provider TEXT NOT NULL)`)
 const temporary=file===':memory:'?randomBytes(32):null
 function master(){
  if(temporary)return temporary
  const path=process.env.NIGHT_KEY_FILE||file+'.key'
  if(!existsSync(path)){
   if(db.prepare('SELECT 1 FROM ai_keys LIMIT 1').get())throw Error('请恢复原加密文件，或删除失效密钥后重新配置')
   writeFileSync(path,randomBytes(32),{mode:0o600,flag:'wx'})
  }
  const key=readFileSync(path)
  if(key.length!==32)throw Error('请检查加密文件')
  return key
 }
 function status(owner:string){
  const provider=String(db.prepare('SELECT provider FROM ai_current WHERE owner=?').get(owner)?.provider||'demo')
  const saved=Object.fromEntries(db.prepare('SELECT provider,model FROM ai_keys WHERE owner=?').all(owner).map(r=>[String(r.provider),String(r.model)]))
  return {catalog,saved,provider,model:saved[provider]||''}
 }
 function read(owner:string,provider:string){
  const row=db.prepare('SELECT secret FROM ai_keys WHERE owner=? AND provider=?').get(owner,provider)
  if(!row)throw Error('请先填写该服务商的 API Key')
  const packed=Buffer.from(row.secret as Uint8Array)
  try{
   const decipher=createDecipheriv('aes-256-gcm',master(),packed.subarray(0,12))
   decipher.setAAD(Buffer.from(JSON.stringify([owner,provider])))
   decipher.setAuthTag(packed.subarray(12,28))
   return Buffer.concat([decipher.update(packed.subarray(28)),decipher.final()]).toString()
  }catch{throw Error('请恢复原加密文件或重新填写 API Key')}
 }
 function save(owner:string,b:Selection,remove:boolean){
  const {provider,model}=b
  if(remove&&!Object.hasOwn(catalog,provider))throw Error('请选择服务商')
  db.exec('BEGIN IMMEDIATE')
  try{
   if(remove){
    db.prepare('DELETE FROM ai_keys WHERE owner=? AND provider=?').run(owner,provider)
    db.prepare('DELETE FROM ai_current WHERE owner=? AND provider=?').run(owner,provider)
   }else{
    if(provider!=='demo'){
     validModel(provider,model)
     const key=b.key?.trim()||read(owner,provider)
     if(!/^[!-~]{1,512}$/.test(key))throw Error('请检查 API Key 格式')
     const nonce=randomBytes(12)
     const cipher=createCipheriv('aes-256-gcm',master(),nonce)
     cipher.setAAD(Buffer.from(JSON.stringify([owner,provider])))
     const body=Buffer.concat([cipher.update(key,'utf8'),cipher.final()])
     db.prepare('INSERT OR REPLACE INTO ai_keys VALUES(?,?,?,?)').run(owner,provider,model,Buffer.concat([nonce,cipher.getAuthTag(),body]))
    }
    db.prepare('INSERT OR REPLACE INTO ai_current VALUES(?,?)').run(owner,provider)
   }
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  return status(owner)
 }
 return {status,read,save}
}
