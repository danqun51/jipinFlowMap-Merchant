/* 项目活动的开场模板。编辑时只写本地草稿，预览结束时清理临时快照。 */
(() => {
'use strict';
const groups=[
  ['价格展示',[
    ['cut2','活动价标题','原价与现价之间有单独的活动价时显示'],
    ['last','现价上方','从活动价继续降价时显示'],
    ['samePrice','合并价格标题','直接揭晓现价时显示'],
    ['invite','现价下方','全额付款、分期或支付定金时显示'],
    ['freeInvite','零首付提示','零首付且无定金时显示']
  ]],
  ['加赠好礼',[
    ['encore','加赠标题','配置附赠后显示在赠品上方'],
    ['giftLine','加赠副标题','显示在加赠标题下方']
  ]],
  ['项目推荐',[
    ['more','推荐标题','无附赠时显示'],
    ['moreLine','推荐副标题','显示在推荐项目下方']
  ]],
  ['抢单提示',[
    ['readyLine','抢单第一行','显示在抢单按钮上方'],
    ['readyAction','抢单第二行','在第一行下方以金色突出显示']
  ]]
];
function open({plan,preview,save,merchant=false}){
  const device=document.getElementById('device');
  if(device.querySelector('#copy-dialog'))return;
  const {template,limits,accepts,copyOf}=window.BeautyCopy;
  const range=key=>limits(key).min+'～'+limits(key).max;
  const dialog=document.createElement('dialog');
  dialog.id='copy-dialog';
  dialog.setAttribute('aria-labelledby','copy-title');
  dialog.innerHTML=`
    <header class="topbar">
      <button type="button" class="back-button" aria-label="返回项目活动">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m15 18-6-6 6-6M9 12h11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
      <h1 id="copy-title" tabindex="-1" autofocus>模板设置</h1>
      <button type="button" id="copy-reset">恢复默认</button>
    </header>
    <div class="copy-tabs" role="group" aria-label="文案位置"></div>
    <div class="copy-content">
      <div class="copy-note">
        <b></b>
        <p>每句可比默认文案多写或少写 2 个字，标点计入字数。价格、时间和赠品随项目设置更新。</p>
      </div>
      <div class="copy-sections"></div>
    </div>
    <footer class="copy-footer">
      <p role="status">${merchant?'仅修改本项目文案，随项目和活动一起保存。':'仅用于交互图演示，不会改动商户端。'}</p>
      <div><button type="button" id="copy-preview" class="secondary">预览开场</button>
      <button type="button" id="copy-save" class="primary">${merchant?'保存模板':'应用文案'}</button></div>
    </footer>
    <div class="copy-player" hidden>
      <div><b>会员端预览</b><button type="button" id="copy-return">返回修改</button></div>
    </div>`;
  const find=s=>dialog.querySelector(s);
  const player=find('.copy-player'),status=find('[role=status]');
  const hint=status.textContent;
  const inputs=new Map();
  let snapshot;
  find('.copy-note b').textContent=plan.name.trim()||plan.items[0]?.name||'当前项目';
  const tabs=groups.map(([title,rows],index)=>{
    const tab=document.createElement('button');
    tab.type='button';tab.textContent=title;
    tab.onclick=()=>select(index);
    find('.copy-tabs').append(tab);
    const section=document.createElement('section');
    section.className='section-card';
    section.id='copy-part-'+index;
    tab.setAttribute('aria-controls',section.id);
    find('.copy-sections').append(section);
    for(const [key,label,note] of rows){
      const field=document.createElement('label');
      field.className='field';
      field.innerHTML=`<span><b>${label}</b><small>${range(key)} 字</small><output></output></span>
        <input class="control" type="text" autocomplete="off" data-copy="${key}" aria-label="${label}" aria-describedby="note-${key}">
        <small id="note-${key}">${note}</small>`;
      const input=field.querySelector('input');
      input.placeholder=template[key];
      input.oninput=()=>validate(input);
      inputs.set(key,input);
      section.append(field);
    }
    return {tab,section};
  });
  function select(index){
    tabs.forEach(({tab,section},i)=>{
      tab.setAttribute('aria-pressed',String(index===i));
      section.hidden=index!==i;
    });
    find('.copy-content').scrollTop=0;
  }
  function validate(current){
    let first;
    for(const [key,input] of inputs){
      const ok=accepts(key,input.value);
      if(!ok&&!first)first=input;
      input.setAttribute('aria-invalid',String(!ok));
      input.parentElement.querySelector('output').textContent=[...input.value.trim()].length+' / '+limits(key).max;
    }
    tabs.forEach(({tab,section})=>tab.classList.toggle('has-error',!!section.querySelector('[aria-invalid=true]')));
    const bad=current?.getAttribute('aria-invalid')==='true'?current:first;
    const msg=bad&&(!/[<>&\u0000-\u001f\u2028\u2029]/.test(bad.value)
      ?bad.getAttribute('aria-label')+'请填写 '+range(bad.dataset.copy)+' 个字'
      :'请删去换行、<、> 或 & 符号');
    status.classList.toggle('error',!!bad);
    status.textContent=msg||hint;
    return first;
  }
  function fill(values){
    for(const [key,input] of inputs)input.value=values[key];
    validate();
  }
  function collect(){
    const bad=validate();
    if(bad){
      select(tabs.findIndex(({section})=>section.contains(bad)));
      bad.focus();
      return null;
    }
    const copy={version:2};
    for(const [key,input] of inputs)copy[key]=input.value.trim();
    return copy;
  }
  function stop(){
    player.querySelector('iframe')?.remove();
    snapshot?.dispose();
    snapshot=null;
    player.hidden=true;
    for(const el of dialog.children)el.inert=false;
  }
  find('#copy-return').onclick=()=>{stop();find('#copy-preview').focus()};
  find('#copy-preview').onclick=()=>{
    const copy=collect();
    if(!copy)return;
    try{
      snapshot=preview(copy);
      const frame=document.createElement('iframe');
      if(!merchant)frame.setAttribute('data-member-flow','');
      frame.title='会员端开场预览';
      frame.src=snapshot.url;
      for(const el of dialog.children)el.inert=el!==player;
      player.hidden=false;
      player.append(frame);
      find('#copy-return').focus();
    }catch(error){
      stop();
      status.classList.add('error');
      status.textContent=error.name==='Error'?error.message:'无法预览，请检查浏览器存储空间';
    }
  };
  find('#copy-save').onclick=()=>{
    const copy=collect();
    if(copy){save(copy);dialog.close()}
  };
  find('#copy-reset').onclick=()=>{
    fill(template);
    status.textContent=merchant?'已恢复本项目默认文案，保存模板后生效。':'已恢复原文，点「应用文案」后生效。';
  };
  find('.back-button').onclick=()=>dialog.close();
  dialog.oncancel=e=>{if(!player.hidden){e.preventDefault();find('#copy-return').click()}};
  dialog.onclose=()=>{stop();dialog.remove()};
  window.addEventListener('pagehide',stop,{once:true});
  dialog.addEventListener('close',()=>window.removeEventListener('pagehide',stop),{once:true});
  fill(copyOf({...plan.payment.introCopy,version:2}));
  select(0);
  device.append(dialog);
  dialog.showModal();
}
window.ProjectCopy={open};
})();
