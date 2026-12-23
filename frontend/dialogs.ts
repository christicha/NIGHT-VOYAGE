const innerOutline=['#我和你的关系','#我对你的看法','#我们一起经历过的重要事','#我们最近一次见面/交流时…','#和你相处的小习惯'].join('\n\n')+'\n'
function popup(title:string,action:string,fields:string,submit:string,id=''){
 modal.innerHTML=row('<h2>'+esc(title)+'</h2>'+space+btn('close','×'))+`<form id="${action}" data-id="${id}">${fields}<output></output><button class="primary">${submit}</button></form>`
 if(!modal.open)modal.showModal()
}
function auth(reg=false){
 popup(reg?'注册账号':'登录夜航',reg?'register':'login',`<label>用户名<input required name="name" maxlength="24"></label><label>密码<input required type="password" name="password" minlength="8" maxlength="128" placeholder="至少 8 位"></label>${btn(reg?'login':'register',reg?'已有账号，去登录':'新用户注册')}`,reg?'注册并登录':'登录')
}
function settings(selected=config.provider){
 popup('API 设置','config','服务商'+choices('provider',Object.values(labels),selected,Object.keys(labels))+'<div id="details"></div>','保存并应用')
 const refresh=()=>{
  const v=($('#config input:checked') as HTMLInputElement).value
  const saved=settingsInfo.saved[v]
  const models=settingsInfo.catalog[v]||[]
  $('#details').innerHTML=v==='demo'?'<p>本地预设回复，不调用 AI。已保存的服务商密钥会保留。</p>':`
   <label>模型<select name="model" required>${models.map(id=>'<option value="'+esc(id)+'" '+(id===saved?'selected':'')+'>'+esc(id)+'</option>').join('')}</select></label>
   <label>API Key · ${saved?'已加密保存':'未配置'}<input name="key" type="password" maxlength="512" autocomplete="off" ${saved?'':'required'} placeholder="${saved?'留空沿用，输入新密钥可替换':'输入 '+labels[v]+' API Key'}"></label>
   <p>密钥按账号加密保存在服务器。下次登录自动恢复模型。使用时会向 ${labels[v]} 发送相关设定、记忆和对话。测试连接、生成选项与总结可能单独计费。</p>
   ${row(btn('test','测试连接')+space+(saved?btn('forget','删除密钥',v):''))}`
  $('dialog output').textContent=''
 }
 $('#config .pills').onchange=refresh
 refresh()
}
