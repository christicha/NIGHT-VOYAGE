type Bond={key:string,value:number,meaning?:string}
function choices(name:string,items:string[],selected='',values=items){
 return '<div class="pills">'+items.map((x,i)=>'<label><input type="radio" required name="'+name+'" value="'+esc(values[i])+'" '+(values[i]===selected?'checked':'')+'><span>'+esc(x)+'</span></label>').join('')+'</div>'
}
function splitItems(raw:string){return raw.split(/[，,\n]/).map(v=>v.trim()).filter(Boolean)}
function bondRow(b:Bond={key:'',value:0}){
 return '<div class="bondRow"><input required maxlength="12" placeholder="关系名称" aria-label="关系名称" value="'+esc(b.key)+'"><input type="number" required min="-100" max="100" aria-label="初始值" value="'+b.value+'"><input maxlength="120" placeholder="数值升高表示什么？" value="'+esc(b.meaning||'')+'">'+btn('dropBond','移除')+'</div>'
}
function bonds(rows:Bond[]=[{key:'好感',value:0}]){
 return '<div class="bonds"><p>关系指标 · 名称 / 初始值（−100 至 100）/ 含义</p><div class="bondRows">'+rows.map(bondRow).join('')+'</div>'+btn('addBond','＋ 关系指标')+'</div>'
}
function readBonds(card:Element){
 return Array.from(card.querySelectorAll('.bondRow'),row=>{
 const [key,value,meaning]=Array.from(row.querySelectorAll('input'))
 return {key:key.value.trim(),value:Number(value.value),meaning:meaning.value}
 })
}
function readCast(){
 return Object.fromEntries(Array.from(document.querySelectorAll<HTMLInputElement>('.linked input:checked'),el=>[el.value,readBonds(el.closest('.linked')!)]))
}
function identityRow(value=''){
 return '<div class="originRow"><input maxlength="120" required placeholder="身份名称或背景" value="'+esc(value)+'">'+btn('dropOrigin','移除')+'</div>'
}
function identities(){return Array.from(document.querySelectorAll<HTMLInputElement>('#identities input'),i=>i.value.trim()).join('，')}
function editable(name:string,items:string[]){
 return '<div class="picks">'+items.map(x=>btn('fill',esc(x),name)).join('')+'</div>'
}
type Pair={key:string,value:string}
function pairList(raw?:Pair[]|string):Pair[]{
 return typeof raw==='string'?splitItems(raw).map(key=>({key,value:''})):raw||[]
}
function pairRow(p:Pair={key:'',value:''}){
 return '<div class="pairRow"><input required maxlength="120" aria-label="选项名称" placeholder="名称" value="'+esc(p.key)+'"><input maxlength="300" aria-label="选项说明" placeholder="说明或效果（可选）" value="'+esc(p.value)+'">'+btn('removePair','移除')+'</div>'
}
function pairEditor(id:string,label:string,raw?:Pair[]|string){
 return '<h4>'+label+'</h4><div id="'+id+'">'+pairList(raw).map(pairRow).join('')+'</div>'+btn('addPair','＋ 添加'+label,id)
}
function readPairs(id:string){
 return Array.from(document.querySelectorAll('#'+id+' .pairRow'),el=>{
 const [key,value]=Array.from(el.querySelectorAll('input'))
 return {key:key.value,value:value.value}
 })
}
function pairChoices(raw:Pair[]|string|undefined,rule=false){
 const pairs=pairList(raw)
 if(!pairs.length)return ''
 return (rule?'<h4>世界规则</h4>':'')+'<div class="optionCards">'+pairs.map((p,i)=>{
 const body='<b>'+esc(p.key)+'</b>'+(p.value?'<small>'+esc(p.value)+'</small>':'')
 return rule?'<label><input type="radio" name="mode" value="'+esc(p.key)+'" '+(!i?'checked':'')+'><span>'+body+'</span></label>':'<button type="button" data-a="fill" data-id="trait" data-value="'+esc(p.key)+'">'+body+'</button>'
 }).join('')+'</div>'
}
function assetRow(p:Pair={key:'',value:''}){
 return '<div class="pairRow"><input required maxlength="120" aria-label="物品名称" placeholder="物品名称" value="'+esc(p.key)+'"><input maxlength="300" aria-label="物品用途" placeholder="用途或使用条件" value="'+esc(p.value)+'">'+btn('removePair','移除')+'</div>'
}
