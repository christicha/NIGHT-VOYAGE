import assert from 'node:assert/strict'
import {Script} from 'node:vm'
Object.assign(process.env,{PORT:'3797',DATA_FILE:':memory:'})
await import('../server.ts')
function client(){
 let cookie=''
 return async (path,body={},status=200)=>{
  const res=await fetch('http://127.0.0.1:3797/'+path,{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})
  const data=await res.json()
  assert.equal(res.status,status,path+' '+data.error)
  if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
  return data
 }
}
const a=client(),b=client()
const {books,roles}=await a('register',{name:'author',password:'test-author'})
await b('register',{name:'reader',password:'test-reader'})
const privateRole=(await a('role',{name:'隐者',bio:'保密内容',hello:'秘密'})).roles[0]
assert.equal(privateRole.visibility,'private')
await b('new',{id:privateRole.id},404)
const script={...books[0],id:'',cast:['moon'],title:'共享故事',visibility:'public'}
await a('book',script,400)
const actor={...roles[0],visibility:'public',name:'独一无二'}
await a('role',actor)
const mine=(await a('book',script)).books[0]
const reader=await b('state')
assert.ok(!JSON.stringify(reader).includes('保密内容'))
const book=reader.books.find(x=>!x.mine),role=reader.roles.find(x=>!x.mine)
assert.equal(book.owner,'author')
assert.deepEqual(book.cast,[role.id])
assert.notEqual(role.id,'moon')
const js=await (await fetch('http://127.0.0.1:3797/app.js')).text()
const stub={showModal(){},classList:{toggle(){}}}
const [home,actors,editor]=new Script(js.slice(0,js.lastIndexOf("run(async()=>{await api('state')"))+`
 state=reader
 scope='public'
 shelf()
 const home=main.innerHTML
 page='actors'
 render()
 const actors=main.innerHTML
 bookForm()
 ;[home,actors,modal.innerHTML]`).runInNewContext({reader,document:{querySelector:()=>stub,querySelectorAll:()=>[]}})
assert.match(home,/进入剧本/)
assert.match(actors,/单独对话/)
assert.doesNotMatch(home+actors,/编辑|删除/)
assert.match(editor,/name="visibility" value="private" checked/)
assert.ok(!editor.includes(role.id))
await b('role',{...role,mine:true,owner:'reader'},403)
await b('book',{...book,title:'修改'},403)
await b('removeBook',{id:book.id},403)
await b('removeRole',{id:role.id},403)
await b('removeBook',{id:mine.id},403)
const player={id:book.id,goal:'归山',player:'甲',age:25,gender:'女',background:'山门弟子',trait:'听风'}
await b('names',{...player,provider:'demo'})
await b('goals',{...player,provider:'demo'})
const story=(await b('play',player)).stories[0]
assert.equal(story.game.actors[0].name,actor.name)
await b('new',{id:role.id})
assert.equal((await a('state')).stories.length,0)
await a('role',{...actor,visibility:'private'},400)
await a('removeRole',{id:actor.id},400)
await a('book',{...mine,visibility:'private'})
await b('play',player,404)
await a('role',{...actor,visibility:'private'})
await b('new',{id:role.id},404)
await a('removeBook',{id:mine.id})
await a('removeBook',{id:'bell'})
await a('removeBook',{id:'light'})
await a('role',actor)
await a('removeRole',{id:actor.id})
const after=await b('state')
assert.ok([...after.books,...after.roles].every(x=>x.mine))
assert.equal(after.stories.length,2)
await b('chat',{requestId:crypto.randomUUID(),id:story.id,provider:'demo',text:'继续'})
console.log('Catalog isolation PASS')
process.exit(0)
