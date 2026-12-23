function enterBook(b:Book){
 popup(b.title,'play',`<small>开场场景</small><div class="opening">${esc(b.opening)}</div>
 <h3>定义你的角色</h3>
 <label>姓名<input required name="player" maxlength="24" placeholder="你在故事中的名字"></label>
 <div class="namebar"><div id="suggestions"></div>${btn('names',config.provider==='demo'?'✧ 推荐姓名':'✧ AI 取名',b.id)}</div>
 <p id="nameTip">${config.provider==='demo'?'按题材推荐，可点选后改写。':'根据剧本和已填身份生成四个名字，调用模型可能计费。'}</p>
 <div class="demographics"><label>年龄<input type="number" required min="1" max="9999" value="20" name="age"></label><div><label>性别<input required name="gender" maxlength="16" placeholder="选择或自定义"></label>
 ${editable('gender',['女','男','未说明'])}</div></div>
 <h4>身份背景 · 选择一项</h4>${choices('background',splitItems(b.origins||'旅人，学徒，调查员'))}
 ${pairChoices(b.modes,true)}
 <label>特长或天赋<input name="trait" required maxlength="120" placeholder="选择或自定义"></label>
 ${pairChoices(b.traits)}
 <label>本局目标<input name="goal" required maxlength="300" placeholder="写下你的目标"></label>
 <div id="goalList"></div>
 ${btn('goals',config.provider==='demo'?'✧ 推荐目标':'✧ AI 生成目标',b.id)}
 <p>点选下方建议或直接修改。生成会参考身份、特长和剧本背景。</p>
  <label>初始属性 · 本局固定</label><div class="statTiles">${b.stats.map(x=>'<div>'+esc(x.key)+'<b>'+x.value+'</b></div>').join('')}</div><p>每次入局创建独立存档，回合结束自动保存。</p>`,'确认设定，入局',b.id)
}
