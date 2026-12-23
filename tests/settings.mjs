import {preferences} from '../backend/settings.ts'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'night-test-'))
const file=join(dir,'check.db')
process.env.NIGHT_KEY_FILE=join(dir,'check.key')
let db=new DatabaseSync(file)
try{
 const key='test-only-placeholder-98765'
 preferences(db,file).save('alice',{provider:'deepseek',model:'deepseek-flash',key},false)
 assert.equal(db.prepare('SELECT secret FROM ai_keys').get().secret instanceof Uint8Array,true)
 assert.ok(!Buffer.from(db.prepare('SELECT secret FROM ai_keys').get().secret).includes(key))
 db.close()
 db=new DatabaseSync(file)
 const saved=preferences(db,file)
 assert.equal(saved.read('alice','deepseek'),key)
 assert.throws(()=>saved.read('bob','deepseek'))
 assert.throws(()=>saved.read('alice','openai'))
 console.log('Key persistence PASS')
}finally{
 db.close()
 rmSync(dir,{recursive:true,force:true})
}
