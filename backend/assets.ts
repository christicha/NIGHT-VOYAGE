import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
const read=(name:string)=>readFileSync(new URL('../frontend/'+name,import.meta.url),'utf8')
const files=['core','drafts','stream','controls','art','conversation','editor','entry','ledger','stage','dialogs','events']
const client=files.map(f=>read(f+'.ts')).join('\n')
export const assets=new Map([['/',['text/html',read('index.html')]],['/app.js',['text/javascript',stripTypeScriptTypes(client)]],['/style.css',['text/css',read('theme.css')]]])
