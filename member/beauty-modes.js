/* 最惠变美的体验面板。手机底部弹层与电脑预览侧栏共用同一份草稿。 */
(function(){
'use strict';
const fields=[
  ['plans','付款方式',[['once','全额付款'],['installment','分期付款'],['zero','零首付分期']]],
  ['deposit','定金模式',[['none','无定金'],['single','有定金']]],
  ['tiers','定金档位',[['single','单档定金'],['multi','多档定金']]],
  ['refund','定金退还',[['yes','可退'],['no','不可退']]],
  ['gift','附赠内容',[['no','无赠品'],['yes','有赠品']]]
];
function create({projects,flows,read,apply,buildLink,locked,limitedDays,summary}){
  const card=document.getElementById('modeCard');
  const modal=document.getElementById('modeDialog');
  const trigger=document.getElementById('dmFab');
  const home=trigger.parentNode;
  const find=id=>card.querySelector('#'+id);
  let draft,initial,film,dock,timer;
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const choices=(key,opts)=>opts.map(([id,text])=>'<button type="button" data-opt="'+key+'" data-value="'+id+'">'+text+'</button>').join('');
  find('dmKinds').innerHTML=locked?'':projects.map(({id,name})=>
    '<button type="button" data-plan="'+id+'"><i class="care-photo care-'+id+'"></i><span>'+esc(name)+'</span></button>').join('');
  find('dmFlows').innerHTML=flows.map(([id,name])=>'<button type="button" data-flow="'+id+'">'+name+'</button>').join('');
  find('simFields').innerHTML=fields.map(([key,name,opts])=>'<div data-field="'+key+'"><b>'+name+'</b><div class="bm-options" role="group" aria-label="'+name+'">'+choices(key,opts)+'</div></div>').join('');
  card.querySelector('[data-field=refund]').insertAdjacentHTML('afterend',
    '<div data-field="days"><label><b>到店有效期</b><input id="reserveDays" type="number" inputmode="numeric" required min="1" max="36500" step="1" aria-describedby="reserveHint"> 天</label><small id="reserveHint"></small></div>');
  card.querySelector('[data-field=gift]').insertAdjacentHTML('beforeend','<small id="giftHint"></small>');
  const daysInput=find('reserveDays');
  daysInput.oninput=()=>{
    draft.days=daysInput.valueAsNumber;
    find('bmLink').hidden=true;
    find('bmCopy').textContent='复制链接';
    find('simStatus').textContent=daysInput.validity.valid?'待体验 · 仅模拟，不扣款':'请输入 1 至 36500 的整数天数';
  };
  const hasDeadline=()=>draft.method==='zero'||draft.deposit!=='none'||draft.period==='long';
  const valid=()=>locked||!hasDeadline()||daysInput.reportValidity();
  find('bmMap').hidden=locked;
  find('bmMap').onclick=()=>{
    if(locked||!valid())return;
    const target=new URL('beauty-flow.html',location.href);
    const config=buildLink(draft);
    for(const key of ['featured','setup','period','flow','v']){
      if(config.searchParams.has(key))target.searchParams.set(key,config.searchParams.get(key));
    }
    (window.frameElement?.id==='mfFrame'?window.parent:window).location.assign(target.href);
  };
  const pressed=(b,yes)=>b.setAttribute('aria-pressed',String(yes));
  function draw(){
    const zero=draft.method==='zero',split=draft.method!=='once',deposit=split&&draft.deposit!=='none';
    const visible={deposit:split,days:hasDeadline(),tiers:deposit,refund:deposit};
    daysInput.value=Number.isFinite(draft.days)?draft.days:'';
    daysInput.previousElementSibling.textContent=deposit?'成交截止时间':'到店有效期';
    find('reserveHint').textContent=deposit?'付定金起算，逾期未付清且无审核通过、核销等参与记录，视为自动放弃':
      (zero?'免费下单，后续按期付款 · ':'')+'下单起算，逾期未到店视为自动放弃';
    find('giftHint').hidden=draft.gift!=='yes';
    find('giftHint').textContent=zero&&!deposit?'免费下单后可领取赠品':deposit?(zero?'支付定金后可领取赠品':'定金抵首期，支付首期后可领取赠品'):'支付'+(draft.method==='installment'?'首期':'全款')+'后可领取赠品';
    find('bmEstimate').hidden=locked;
    if(!locked)find('bmEstimate').textContent=summary(draft);
    find('simFields').hidden=locked;
    find('bmPeriod').hidden=find('dmKinds').hidden=find('bmCopy').hidden=locked;
    find('dmFlowHint').textContent=flows.find(f=>f[0]===draft.flow)?.[2]||'';
    find('bmProject').textContent=locked?initial.name:'主推项目';
    card.querySelectorAll('[data-field]').forEach(e=>{e.hidden=visible[e.dataset.field]===false});
    card.querySelectorAll('[data-plan]').forEach(e=>pressed(e,e.dataset.plan===draft.plan));
    card.querySelectorAll('[data-period]').forEach(e=>pressed(e,e.dataset.period===draft.period));
    card.querySelectorAll('[data-flow]').forEach(e=>pressed(e,e.dataset.flow===draft.flow));
    const selected={...draft,plans:draft.method,deposit:deposit?'single':'none',tiers:draft.deposit};
    card.querySelectorAll('[data-opt]').forEach(e=>pressed(e,selected[e.dataset.opt]===e.dataset.value));
    const changed=Object.keys(draft).some(k=>draft[k]!==initial[k]);
    const days=limitedDays();
    find('bmDays').textContent=days?'距开始 '+days+' 天':'活动已开始';
    const scene=locked?'门店方案':(draft.period==='long'?'长期':'限时')+' · '+(draft.gift==='yes'?'有赠品':'无赠品');
    find('simStatus').textContent=(changed?'待体验 · ':'当前 · ')+scene+' · 仅模拟，不扣款';
    find('simStatus').classList.toggle('pending',changed);
    find('bmLink').hidden=true;
    find('bmCopy').textContent='复制链接';
    find('bmCommission').hidden=!initial.allowCommission||locked;
    pressed(find('bmCommission'),draft.commission);
    find('bmCommission').textContent='转发佣金 · '+(draft.commission?'已开启':'已关闭');
  }
  function reset(){
    initial=read();
    draft={...initial};
    draw();
    find('bmScroll').scrollTop=0;
  }
  function close(resume=true){
    if(!modal.open)return;
    modal.close();
    trigger.setAttribute('aria-expanded','false');
    if(resume){
      film?.pause(false);
      trigger.focus({preventScroll:true});
    }
  }
  trigger.onclick=()=>{
    if(modal.open||dock)return;
    reset();film?.pause(true);
    trigger.setAttribute('aria-expanded','true');
    modal.showModal();
    find('dmClose').focus({preventScroll:true});
  };
  modal.oncancel=e=>{e.preventDefault();close()};
  modal.onclick=e=>{if(e.target===modal)close()};
  find('dmClose').onclick=()=>close();
  find('bmReset').onclick=()=>{
    draft={...initial,flow:'new'};
    if(!locked)Object.assign(draft,{plan:projects[0].id,period:'limited',method:'once',deposit:'none',refund:'yes',days:90,gift:'yes'});
    draw();find('bmScroll').scrollTop=0;
  };
  find('bmCopy').onclick=async()=>{
    if(!valid())return;
    const text=buildLink(draft).href;
    try{
      await card.ownerDocument.defaultView.navigator.clipboard.writeText(text);
      find('bmCopy').textContent='已复制';
      clearTimeout(timer);timer=setTimeout(()=>{find('bmCopy').textContent='复制链接'},1700);
    }catch{
      const link=find('bmLink');
      link.hidden=false;link.value=text;link.focus();link.select();
      find('bmCopy').textContent='长按复制';
    }
  };
  card.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const d=b.dataset;
    if(d.flow)draft.flow=d.flow;
    else if(d.plan)draft.plan=d.plan;
    else if(d.period)draft.period=d.period;
    else if(d.opt){
      if(d.opt==='tiers')draft.deposit=d.value;
      else if(d.opt!=='deposit'||d.value==='none'||draft.deposit==='none')draft[d.opt==='plans'?'method':d.opt]=d.value;
      if(draft.method==='once')draft.deposit='none';
      if(draft.deposit==='none')draft.refund='yes';
    }else if(b.id==='bmCommission')draft.commission=!draft.commission;
    else if(b.id==='applySim'||b.id==='previewIntro'){
      if(!valid())return;
      if(document.querySelector('.grab-won, #paySheet:not([hidden]), #galleryViewer[open]'))return;
      close(false);
      film?.stop();
      apply(draft,b.id==='previewIntro');
      if(dock)reset();
      return;
    }else return;
    draw();
  });
  function mount(sidebar){
    if(sidebar===dock && (!sidebar||sidebar.contains(card)))return;
    close();
    dock=sidebar;
    trigger.hidden=!!dock;
    (dock||modal).replaceChildren(card);
    if(dock)reset();
  }
  return {
    mount,
    refresh(){if(dock)reset()},
    lock(value){card.inert=value},
    attach(dialog,controller){film=controller;dialog.append(trigger)},
    detach(){film=null;home.append(trigger);close(false)}
  };
}
window.BeautyModes={create};
})();
